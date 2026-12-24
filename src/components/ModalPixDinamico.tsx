import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  QrCode, Copy, Check, AlertCircle, RefreshCw, X, ShieldCheck,
  CheckCircle2, Clock, Upload, ShieldAlert
} from 'lucide-react';

export interface ModalPixDinamicoProps {
  isOpen: boolean;
  onClose: () => void;
  valor: number;
  descricao?: string;
  categoria?: 'dizimo' | 'oferta' | 'loja' | 'carne' | 'ebd' | 'geral';
  membroId?: string;
  membroNome?: string;
  referenciaId?: string;
  financeiroDocId?: string;
  chavePix?: string;
  beneficiario?: string;
  cidade?: string;
  appId?: string;
  bankApiKey?: string;
  bankSandbox?: boolean;
  /** Disparado EXCLUSIVAMENTE quando o gateway bancário real (Asaas) confirma liquidação */
  onSuccess?: (paymentData: {
    txid: string;
    valor: number;
    comprovante: string;
    paidAt: string;
    confirmedByGateway: boolean;
  }) => void;
  /** Disparado quando o PIX é por chave direta (sem gateway) e precisa ir para pendência de conciliação */
  onPendingRegistration?: (pendingData: {
    txid: string;
    valor: number;
    payload: string;
    comprovanteBase64?: string;
    codigoE2E?: string;
  }) => Promise<void> | void;
}

export const ModalPixDinamico: React.FC<ModalPixDinamicoProps> = ({
  isOpen,
  onClose,
  valor,
  descricao = 'Contribuição eclesiástica',
  categoria = 'geral',
  membroId,
  membroNome,
  referenciaId,
  financeiroDocId,
  chavePix,
  beneficiario,
  cidade,
  appId,
  bankApiKey,
  bankSandbox,
  onSuccess,
  onPendingRegistration
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pixData, setPixData] = useState<{
    txid: string;
    payload: string;
    qrCodeBase64: string;
    provider: string;
    providerMode: 'asaas' | 'brcode_direto';
    supportsAutoConfirmation: boolean;
    warning?: string;
    vencimento: string;
  } | null>(null);

  const [copied, setCopied] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'PENDING' | 'RECEIVED' | 'REGISTERED_PENDING' | 'FAILED'>('PENDING');
  const [comprovante, setComprovante] = useState<string | null>(null);
  const [checkingNow, setCheckingNow] = useState(false);
  const [submittingPending, setSubmittingPending] = useState(false);
  const [codigoE2E, setCodigoE2E] = useState('');
  const [comprovanteFileBase64, setComprovanteFileBase64] = useState<string>('');
  const [comprovanteFileName, setComprovanteFileName] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(1800);

  const pollIntervalRef = useRef<any>(null);

  // 1. Gera a cobrança PIX real ao abrir o modal
  useEffect(() => {
    if (!isOpen || valor <= 0) return;

    let isMounted = true;
    setLoading(true);
    setError(null);
    setPaymentStatus('PENDING');
    setComprovante(null);
    setCopied(false);
    setCodigoE2E('');
    setComprovanteFileBase64('');
    setComprovanteFileName('');
    setTimeLeft(1800);

    const gerarCobranca = async () => {
      try {
        const resp = await fetch('/api/financeiro/pix/gerar-cobranca', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            valor,
            descricao,
            categoria,
            membroId,
            membroNome,
            referenciaId,
            financeiroDocId,
            chavePix,
            beneficiario,
            cidade,
            appId,
            bankApiKey,
            bankSandbox
          })
        });

        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !data.success) {
          throw new Error(data.error || `Erro ${resp.status} ao gerar cobrança PIX.`);
        }

        if (isMounted) {
          setPixData({
            txid: data.txid,
            payload: data.payload,
            qrCodeBase64: data.qrCodeBase64,
            provider: data.provider || 'Chave PIX Direta EMVCo',
            providerMode: data.providerMode === 'asaas' ? 'asaas' : 'brcode_direto',
            supportsAutoConfirmation: Boolean(data.supportsAutoConfirmation),
            warning: data.warning,
            vencimento: data.vencimento
          });
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'Não foi possível gerar a cobrança PIX.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    gerarCobranca();

    return () => {
      isMounted = false;
    };
  }, [isOpen, valor, descricao, categoria, chavePix, beneficiario, cidade, appId]);

  const consultarStatusReal = async (silent = true) => {
    if (!pixData?.txid || !pixData.supportsAutoConfirmation) return;
    if (!silent) setCheckingNow(true);
    try {
      const qs = appId ? `?appId=${encodeURIComponent(appId)}` : '';
      const resp = await fetch(`/api/financeiro/pix/status/${encodeURIComponent(pixData.txid)}${qs}`);
      if (resp.ok) {
        const data = await resp.json();
        if (data.success && data.confirmedByGateway && (data.status === 'RECEIVED' || data.status === 'CONFIRMED')) {
          setPaymentStatus('RECEIVED');
          const compId = data.comprovante || `ASAAS-${pixData.txid}`;
          setComprovante(compId);
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);

          if (onSuccess) {
            onSuccess({
              txid: pixData.txid,
              valor,
              comprovante: compId,
              paidAt: data.paidAt || new Date().toISOString(),
              confirmedByGateway: true
            });
          }
        }
      }
    } catch {
      // Silencioso durante polling
    } finally {
      if (!silent) setCheckingNow(false);
    }
  };

  // 2. Polling real SOMENTE quando há gateway bancário ativo (Asaas)
  useEffect(() => {
    if (!pixData?.txid || !pixData.supportsAutoConfirmation || paymentStatus !== 'PENDING' || !isOpen) {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      return;
    }

    pollIntervalRef.current = setInterval(() => {
      consultarStatusReal(true);
    }, 4000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [pixData?.txid, pixData?.supportsAutoConfirmation, paymentStatus, isOpen]);

  // Timer regressivo de 30 min
  useEffect(() => {
    if (!isOpen || paymentStatus !== 'PENDING') return;
    const timer = setInterval(() => {
      setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, paymentStatus]);

  const handleCopy = () => {
    if (!pixData?.payload) return;
    navigator.clipboard.writeText(pixData.payload);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 600 * 1024) {
      setError('O comprovante deve ter no máximo 600 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setComprovanteFileBase64(String(reader.result || ''));
      setComprovanteFileName(file.name);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleRegistrarPendenteConciliacao = async () => {
    if (!pixData || submittingPending) return;
    setSubmittingPending(true);
    setError(null);
    try {
      if (onPendingRegistration) {
        await onPendingRegistration({
          txid: pixData.txid,
          valor,
          payload: pixData.payload,
          comprovanteBase64: comprovanteFileBase64 || undefined,
          codigoE2E: codigoE2E.trim() || undefined
        });
      }
      setPaymentStatus('REGISTERED_PENDING');
    } catch (err: any) {
      setError(err?.message || 'Erro ao registrar lançamento na fila de conciliação.');
    } finally {
      setSubmittingPending(false);
    }
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeFormatted = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  return createPortal(
    <div
      className="fixed inset-0 z-[999999] bg-slate-950/85 backdrop-blur-sm overflow-y-auto p-3 sm:p-5 flex justify-center items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget && paymentStatus !== 'RECEIVED') onClose();
      }}
    >
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col my-auto transition-all">

        {/* Top Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
              <QrCode size={22} />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800 dark:text-white flex items-center gap-2">
                Cobrança PIX Oficial
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  pixData?.supportsAutoConfirmation
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                }`}>
                  {pixData?.supportsAutoConfirmation ? 'Gateway Real' : 'Conciliação Bancária'}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{descricao}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto max-h-[82vh] flex flex-col items-center text-center">

          {/* Loading State */}
          {loading && (
            <div className="py-16 flex flex-col items-center gap-3">
              <RefreshCw size={36} className="text-teal-600 dark:text-teal-400 animate-spin" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Gerando cobrança PIX oficial com QR Code...</p>
              <p className="text-xs text-slate-400">Registrando identificador único no servidor</p>
            </div>
          )}

          {/* Error State */}
          {!loading && error && !pixData && (
            <div className="py-10 flex flex-col items-center gap-3">
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-2xl border border-rose-200 dark:border-rose-900">
                <AlertCircle size={32} />
              </div>
              <h4 className="text-base font-bold text-slate-800 dark:text-white">Não foi possível gerar a cobrança</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">{error}</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 px-5 py-2.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white text-xs font-bold rounded-xl transition-all"
              >
                Fechar
              </button>
            </div>
          )}

          {/* SUCESSO REAL - CONFIRMADO PELO GATEWAY BANCÁRIO */}
          {!loading && paymentStatus === 'RECEIVED' && (
            <div className="py-6 flex flex-col items-center gap-4 w-full">
              <div className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500 flex items-center justify-center text-emerald-500 shadow-lg shadow-emerald-500/20">
                <CheckCircle2 size={44} />
              </div>

              <div>
                <span className="text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950 px-3 py-1 rounded-full">
                  Confirmado pelo Banco (Gateway Real)
                </span>
                <h4 className="text-2xl font-black text-slate-800 dark:text-white mt-2">
                  R$ {valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Liquidação bancária real confirmada e validada na planilha financeira!
                </p>
              </div>

              <div className="w-full bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 text-left space-y-2 mt-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Autenticação Gateway:</span>
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{comprovante || pixData?.txid}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Data e Horário:</span>
                  <span className="font-medium text-slate-700 dark:text-slate-200">{new Date().toLocaleString('pt-BR')}</span>
                </div>
                {membroNome && (
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Contribuinte:</span>
                    <span className="font-medium text-slate-700 dark:text-slate-200">{membroNome}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Destinatário:</span>
                  <span className="font-medium text-slate-700 dark:text-slate-200">{beneficiario || 'Igreja Sede'}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <Check size={16} /> Concluir e Voltar
              </button>
            </div>
          )}

          {/* REGISTRADO COMO PENDENTE DE CONCILIAÇÃO BANCÁRIA (PIX DIRETO SEM GATEWAY) */}
          {!loading && paymentStatus === 'REGISTERED_PENDING' && (
            <div className="py-6 flex flex-col items-center gap-4 w-full">
              <div className="w-20 h-20 rounded-full bg-amber-500/10 border-2 border-amber-500 flex items-center justify-center text-amber-500">
                <Clock size={42} />
              </div>

              <div>
                <span className="text-xs font-black uppercase tracking-widest text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950 px-3 py-1 rounded-full">
                  Aguardando Confirmação Bancária
                </span>
                <h4 className="text-2xl font-black text-slate-800 dark:text-white mt-2">
                  R$ {valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                  Lançamento enviado para a fila de <strong>Conciliação Bancária</strong>. Ele só entrará na planilha e no saldo validado após a confirmação real no extrato bancário.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold text-xs rounded-xl transition-all cursor-pointer mt-2"
              >
                Fechar
              </button>
            </div>
          )}

          {/* AGUARDANDO PAGAMENTO (QR CODE + COPIA E COLA) */}
          {!loading && paymentStatus === 'PENDING' && pixData && (
            <div className="w-full flex flex-col items-center space-y-4">
              {error && (
                <div className="w-full p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 font-medium text-left">
                  {error}
                </div>
              )}

              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Valor a transferir</p>
                <div className="text-3xl font-black text-teal-600 dark:text-teal-400 tracking-tight tabular-nums">
                  R$ {valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>

              <div className="relative p-4 bg-white rounded-2xl shadow-md border-2 border-teal-500/30 flex flex-col items-center">
                <img
                  src={pixData.qrCodeBase64}
                  alt="QR Code PIX Oficial"
                  className="w-52 h-52 object-contain"
                />
                <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                  <ShieldCheck size={14} className="text-teal-600" />
                  PIX Banco Central do Brasil (EMVCo)
                </div>
              </div>

              {/* Status Banner — Honesto conforme provedor real */}
              {pixData.supportsAutoConfirmation ? (
                <div className="w-full flex items-center justify-between px-4 py-2.5 bg-teal-50 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-900 rounded-xl text-xs">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-teal-500"></span>
                    </span>
                    <span className="font-bold text-teal-800 dark:text-teal-200">
                      Aguardando liquidação real no gateway...
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-500 font-mono text-[11px]">
                    <Clock size={12} />
                    <span>{timeFormatted}</span>
                  </div>
                </div>
              ) : (
                <div className="w-full p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl text-left flex items-start gap-2.5">
                  <ShieldAlert size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                    <strong>Modo Chave PIX Direta (Auditoria Obrigatória):</strong> Sem gateway bancário ativo (Asaas), o sistema não confirma a transferência automaticamente. Após pagar, registre abaixo como <strong>Pendente</strong> para validação real na Conciliação Bancária.
                  </div>
                </div>
              )}

              {/* Copia e Cola */}
              <div className="w-full space-y-1.5 text-left">
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Código Copia e Cola (BRCode)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={pixData.payload}
                    className="flex-1 p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-600 dark:text-slate-300 select-all truncate outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`px-4 py-2.5 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                      copied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-teal-600 hover:bg-teal-700 text-white shadow-teal-600/20'
                    }`}
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    {copied ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
              </div>

              {/* Ações Reais conforme modo */}
              {pixData.supportsAutoConfirmation ? (
                <button
                  type="button"
                  onClick={() => consultarStatusReal(false)}
                  disabled={checkingNow}
                  className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw size={14} className={checkingNow ? 'animate-spin' : ''} />
                  {checkingNow ? 'Consultando gateway bancário...' : 'Verificar Confirmação no Banco Agora'}
                </button>
              ) : (
                <div className="w-full space-y-2.5 pt-1 text-left bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Após realizar o PIX no seu banco:
                  </p>
                  <input
                    type="text"
                    placeholder="Código E2E / ID da transação bancária (opcional)"
                    value={codigoE2E}
                    onChange={(e) => setCodigoE2E(e.target.value)}
                    className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-700 dark:text-slate-200 outline-none focus:border-teal-500"
                  />
                  <label className="flex items-center justify-center gap-2 w-full py-2 px-3 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-600 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer transition-colors">
                    <Upload size={14} className="text-teal-600" />
                    <span className="truncate">{comprovanteFileName || 'Anexar comprovante bancário (imagem ou PDF)'}</span>
                    <input type="file" accept="image/*,application/pdf" onChange={handleProofFileChange} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={handleRegistrarPendenteConciliacao}
                    disabled={submittingPending}
                    className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Clock size={14} />
                    {submittingPending ? 'Registrando pendência...' : 'Já Paguei — Enviar para Conciliação Bancária'}
                  </button>
                </div>
              )}

              <div className="text-left w-full text-[11px] text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-3 space-y-0.5">
                <p><strong>Destinatário:</strong> {beneficiario || 'Igreja Sede'}</p>
                <p><strong>Identificador:</strong> <span className="font-mono">{pixData.txid}</span></p>
                <p><strong>Provedor:</strong> {pixData.provider}</p>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>,
    document.body
  );
};
