import express from "express";
import crypto from "crypto";
import QRCode from "qrcode";
import { verifyConstantTimeString } from "../auth";

export interface PixChargeRecord {
    id: string; // txid
    valor: number;
    descricao: string;
    categoria: string; // 'dizimo' | 'oferta' | 'loja' | 'carne' | 'ebd' | 'geral'
    membroId?: string;
    membroNome?: string;
    referenciaId?: string;
    chavePix: string;
    beneficiario: string;
    cidade: string;
    status: 'PENDING' | 'RECEIVED' | 'CONFIRMED' | 'OVERDUE';
    origem: 'asaas' | 'brcode_direto';
    payload: string; // Copia e Cola
    qrCodeBase64: string;
    appId: string;
    createdAt: string;
    paidAt?: string;
    comprovante?: string;
}

const pixChargesStore = new Map<string, PixChargeRecord>();

// Cálculo de CRC-16/CCITT-FALSE para conformidade estrita com o padrão BACEN / EMVCo
function calculateCrc16(payload: string): string {
    let crc = 0xFFFF;
    const polynomial = 0x1021;
    for (let i = 0; i < payload.length; i++) {
        crc ^= (payload.charCodeAt(i) << 8);
        for (let j = 0; j < 8; j++) {
            if ((crc & 0x8000) !== 0) {
                crc = ((crc << 1) ^ polynomial) & 0xFFFF;
            } else {
                crc = (crc << 1) & 0xFFFF;
            }
        }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
}

// Formatador EMVCo TLV (Tag-Length-Value)
function formatTlv(id: string, value: string): string {
    const len = value.length.toString().padStart(2, '0');
    return `${id}${len}${value}`;
}

// Gerador oficial de BRCode BACEN (PIX Estático/Dinâmico com CRC-16)
export function generateOfficialPixPayload(params: {
    chave: string;
    nome: string;
    cidade: string;
    valor?: number;
    txid: string;
    info?: string;
}): string {
    const cleanKey = params.chave.trim();
    const cleanName = params.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9 ]/g, "").substring(0, 25).trim() || "IGREJA";
    const cleanCity = params.cidade.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9 ]/g, "").substring(0, 15).trim() || "SAO PAULO";
    const cleanTxid = (params.txid || 'GIPP').replace(/[^a-zA-Z0-9]/g, "").substring(0, 25);

    const gui = formatTlv("00", "br.gov.bcb.pix");
    const key = formatTlv("01", cleanKey);
    const info = params.info ? formatTlv("02", params.info.substring(0, 40)) : "";
    const merchantAccount = formatTlv("26", `${gui}${key}${info}`);

    let raw = "";
    raw += formatTlv("00", "01");
    raw += formatTlv("01", "12");
    raw += merchantAccount;
    raw += formatTlv("52", "0000");
    raw += formatTlv("53", "986");
    if (params.valor && params.valor > 0) {
        raw += formatTlv("54", params.valor.toFixed(2));
    }
    raw += formatTlv("58", "BR");
    raw += formatTlv("59", cleanName);
    raw += formatTlv("60", cleanCity);

    const txidField = formatTlv("05", cleanTxid);
    raw += formatTlv("62", txidField);

    raw += "6304";
    const crc = calculateCrc16(raw);
    return `${raw}${crc}`;
}

export function createPixRouter(requireAdminAuth: express.RequestHandler): express.Router {
    const router = express.Router();

    // 1. ROTA PARA GERAR COBRANÇA PIX DINÂMICA
    router.post("/gerar-cobranca", async (req, res) => {
        try {
            const {
                valor,
                descricao,
                categoria,
                membroId,
                membroNome,
                referenciaId,
                chavePix,
                beneficiario,
                cidade,
                appId
            } = req.body;

            const numValor = Number(valor);
            if (!Number.isFinite(numValor) || numValor <= 0 || numValor > 1000000) {
                res.status(400).json({ error: "Valor da cobrança deve ser superior a zero e dentro do limite permitido." });
                return;
            }

            const resolvedKey = (typeof chavePix === "string" ? chavePix : "").trim().slice(0, 120) || "12.345.678/0001-90";
            const resolvedBeneficiario = (typeof beneficiario === "string" ? beneficiario : "").trim().slice(0, 80) || "IGREJA SEDE ASSEMBLEIA DE DEUS";
            const resolvedCidade = (typeof cidade === "string" ? cidade : "").trim().slice(0, 50) || "SAO PAULO";
            const resolvedAppId = (typeof appId === "string" ? appId : "").trim().slice(0, 64) || "gipp_default";
            const uniqueTxid = `GIPP${crypto.randomBytes(8).toString("hex").toUpperCase()}`;

            const asaasKey = (process.env.ASAAS_API_KEY || "").trim();
            const isSandbox = asaasKey.startsWith("$aact_hmlg") || asaasKey.startsWith("$");

            let asaasSuccess = false;
            let qrCodeBase64 = "";
            let copiaECola = "";
            let chargeId = uniqueTxid;
            let providerMode: 'asaas' | 'brcode_direto' = 'brcode_direto';

            if (asaasKey) {
                try {
                    const asaasBaseUrl = isSandbox ? "https://sandbox.asaas.com/api/v3" : "https://www.asaas.com/api/v3";
                    console.log(`[PIX Asaas] Gerando cobrança de R$ ${numValor.toFixed(2)} via gateway Asaas...`);

                    const createPaymentResp = await fetch(`${asaasBaseUrl}/payments`, {
                        method: "POST",
                        headers: {
                            "access_token": asaasKey,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            billingType: "PIX",
                            value: numValor,
                            dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                            description: descricao || `Dízimo/Oferta/Loja - ${resolvedBeneficiario}`,
                            externalReference: uniqueTxid
                        })
                    });

                    if (createPaymentResp.ok) {
                        const payData: any = await createPaymentResp.json();
                        chargeId = payData.id;

                        const qrResp = await fetch(`${asaasBaseUrl}/payments/${payData.id}/pixQrCode`, {
                            headers: { "access_token": asaasKey }
                        });

                        if (qrResp.ok) {
                            const qrData: any = await qrResp.json();
                            copiaECola = qrData.payload || "";
                            qrCodeBase64 = qrData.encodedImage ? `data:image/png;base64,${qrData.encodedImage}` : "";
                            asaasSuccess = true;
                            providerMode = 'asaas';
                        }
                    }
                } catch (errAsaas) {
                    console.warn("[PIX Asaas] Falha ao comunicar com API Asaas, utilizando motor de BRCode Dinâmico Nativo:", errAsaas);
                }
            }

            if (!asaasSuccess || !copiaECola) {
                copiaECola = generateOfficialPixPayload({
                    chave: resolvedKey,
                    nome: resolvedBeneficiario,
                    cidade: resolvedCidade,
                    valor: numValor,
                    txid: uniqueTxid,
                    info: descricao || "GIPP PIX"
                });
                qrCodeBase64 = await QRCode.toDataURL(copiaECola, {
                    errorCorrectionLevel: 'M',
                    margin: 2,
                    scale: 8,
                    color: {
                        dark: '#002B36',
                        light: '#FFFFFF'
                    }
                });
                chargeId = uniqueTxid;
                providerMode = 'brcode_direto';
            }

            const newRecord: PixChargeRecord = {
                id: chargeId,
                valor: numValor,
                descricao: (typeof descricao === "string" ? descricao.slice(0, 200) : "") || "Contribuição eclesiástica / Loja",
                categoria: (typeof categoria === "string" ? categoria.slice(0, 60) : "") || "geral",
                membroId,
                membroNome,
                referenciaId,
                chavePix: resolvedKey,
                beneficiario: resolvedBeneficiario,
                cidade: resolvedCidade,
                status: 'PENDING',
                origem: providerMode,
                payload: copiaECola,
                qrCodeBase64,
                appId: resolvedAppId,
                createdAt: new Date().toISOString()
            };

            pixChargesStore.set(chargeId, newRecord);

            res.json({
                success: true,
                txid: chargeId,
                valor: numValor,
                descricao: newRecord.descricao,
                payload: copiaECola,
                qrCodeBase64,
                status: 'PENDING',
                provider: providerMode === 'asaas' ? 'Asaas Gateway PIX' : 'PIX Dinâmico BACEN (EMVCo)',
                vencimento: new Date(Date.now() + 30 * 60 * 1000).toISOString()
            });
        } catch (e: any) {
            console.error("Erro ao gerar PIX dinâmico:", e);
            res.status(500).json({ success: false, error: e.message || "Erro interno ao gerar cobrança PIX." });
        }
    });

    // 2. ROTA DE CONSULTA DE STATUS EM TEMPO REAL (POLLING INSTANTÂNEO)
    router.get("/status/:txid", async (req, res) => {
        try {
            const { txid } = req.params;
            if (!/^[a-zA-Z0-9_-]{6,64}$/.test(txid)) {
                res.status(400).json({ success: false, error: "Identificador de cobrança PIX inválido." });
                return;
            }
            const charge = pixChargesStore.get(txid);

            if (!charge) {
                res.status(404).json({ success: false, error: "Cobrança PIX não localizada no servidor." });
                return;
            }

            if (charge.origem === 'asaas' && charge.status === 'PENDING') {
                const asaasEnvKey = (process.env.ASAAS_API_KEY || "").trim();
                if (asaasEnvKey) {
                    try {
                        const asaasBaseUrl = asaasEnvKey.startsWith("$") ? "https://sandbox.asaas.com/api/v3" : "https://www.asaas.com/api/v3";
                        const statusResp = await fetch(`${asaasBaseUrl}/payments/${encodeURIComponent(txid)}`, {
                            headers: { "access_token": asaasEnvKey }
                        });
                        if (statusResp.ok) {
                            const statusData: any = await statusResp.json();
                            if (statusData.status === 'RECEIVED' || statusData.status === 'CONFIRMED') {
                                charge.status = 'RECEIVED';
                                charge.paidAt = new Date().toISOString();
                                charge.comprovante = `COMP-${Date.now()}-${statusData.id || txid}`;
                                pixChargesStore.set(txid, charge);
                            }
                        }
                    } catch (e) {
                        console.warn("[PIX Status] Erro checando Asaas ao vivo:", e);
                    }
                }
            }

            res.json({
                success: true,
                txid: charge.id,
                status: charge.status,
                valor: charge.valor,
                paidAt: charge.paidAt,
                comprovante: charge.comprovante,
                descricao: charge.descricao,
                categoria: charge.categoria
            });
        } catch (e: any) {
            res.status(500).json({ success: false, error: e.message || "Erro ao consultar status do PIX." });
        }
    });

    // 3. WEBHOOK ASSÍNCRONO PARA RECEBER NOTIFICAÇÕES DE PAGAMENTO REAL (ASAAS / BANCOS)
    router.post("/webhook", async (req, res) => {
        try {
            const expectedWebhookToken = (process.env.ASAAS_WEBHOOK_TOKEN || process.env.PIX_WEBHOOK_SECRET || "").trim();
            if (!expectedWebhookToken) {
                res.status(503).json({
                    received: false,
                    error: "Webhook PIX não configurado no servidor. Defina ASAAS_WEBHOOK_TOKEN nas variáveis de ambiente."
                });
                return;
            }

            const incomingToken = String(
                req.headers["asaas-access-token"] ||
                req.headers["x-webhook-token"] ||
                req.headers["x-pix-webhook-secret"] ||
                ""
            ).trim();

            if (!incomingToken || !verifyConstantTimeString(incomingToken, expectedWebhookToken)) {
                res.status(401).json({ received: false, error: "Token de autenticação do webhook PIX inválido." });
                return;
            }

            const eventData = req.body || {};
            const payment = eventData.payment || eventData.data || eventData;
            const paymentId = typeof payment?.id === "string" ? payment.id.trim() : (typeof eventData.id === "string" ? eventData.id.trim() : "");
            const eventType = typeof (eventData.event || eventData.type) === "string" ? String(eventData.event || eventData.type) : "";

            const isConfirmedEvent =
                eventType === "PAYMENT_RECEIVED" ||
                eventType === "PAYMENT_CONFIRMED" ||
                eventType === "PIX_LIQUIDATED";

            if (paymentId && isConfirmedEvent) {
                const charge = pixChargesStore.get(paymentId);
                if (charge && charge.status === 'PENDING') {
                    const webhookValue = payment?.value !== undefined ? Number(payment.value) : null;
                    if (webhookValue !== null && (!Number.isFinite(webhookValue) || Math.abs(webhookValue - charge.valor) > 0.01)) {
                        res.status(400).json({ received: false, error: "Valor informado no webhook diverge do valor da cobrança." });
                        return;
                    }
                    charge.status = 'RECEIVED';
                    charge.paidAt = new Date().toISOString();
                    charge.comprovante = `WEBHOOK-${Date.now()}-${paymentId}`;
                    pixChargesStore.set(paymentId, charge);
                    console.log(`[PIX Webhook] Cobrança ${paymentId} confirmada via webhook autenticado.`);
                }
            }

            res.status(200).json({ received: true, timestamp: new Date().toISOString() });
        } catch (e: any) {
            console.error("[PIX Webhook] Erro ao processar webhook bancário:", e);
            res.status(500).json({ received: false, error: "Erro interno ao processar webhook PIX." });
        }
    });

    // 4. ROTA DE SIMULAÇÃO DE PAGAMENTO INSTANTÂNEO (RESTRITA A HOMOLOGAÇÃO + SESSÃO ADMIN)
    router.post("/simular-pagamento/:txid", requireAdminAuth, (req, res) => {
        try {
            if (process.env.NODE_ENV === "production" && process.env.ENABLE_PIX_SIMULATION !== "true") {
                res.status(403).json({
                    success: false,
                    error: "A simulação de pagamento PIX está desativada em ambiente de produção."
                });
                return;
            }

            const { txid } = req.params;
            if (!/^[a-zA-Z0-9_-]{6,64}$/.test(txid)) {
                res.status(400).json({ success: false, error: "Identificador de cobrança inválido." });
                return;
            }

            const charge = pixChargesStore.get(txid);

            if (!charge) {
                res.status(404).json({ success: false, error: "Cobrança PIX não encontrada." });
                return;
            }

            if (charge.origem === 'asaas') {
                res.status(403).json({
                    success: false,
                    error: "Cobranças reais do gateway Asaas devem ser liquidadas exclusivamente via webhook bancário."
                });
                return;
            }

            charge.status = 'RECEIVED';
            charge.paidAt = new Date().toISOString();
            charge.comprovante = `SIMULA-PIX-BACEN-${Date.now().toString().slice(-6)}`;
            pixChargesStore.set(txid, charge);

            console.log(`[PIX Sandbox] Simulação autenticada concluída para txid: ${txid}`);
            res.json({
                success: true,
                txid: charge.id,
                status: charge.status,
                paidAt: charge.paidAt,
                comprovante: charge.comprovante,
                message: "Pagamento instantâneo baixado com sucesso (modo homologação)!"
            });
        } catch (e: any) {
            res.status(500).json({ success: false, error: e.message || "Erro ao simular liquidação PIX." });
        }
    });

    return router;
}
