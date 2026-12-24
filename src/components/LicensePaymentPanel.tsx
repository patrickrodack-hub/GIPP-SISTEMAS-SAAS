import React, { useState, useEffect } from 'react';
import {
  RefreshCw, Loader2, Copy, Check, Upload, ShieldCheck, Clock,
  AlertCircle, CheckCircle2, FileText
} from 'lucide-react';
import { copyToClipboard } from '../utils/sharedHelpers';

export interface LicensePaymentPanelProps {
  appId: string;
  churchName: string;
  saasPixKey?: string;
  saasOwnerName?: string;
  saasValor?: number;
  userName?: string;
  pagamentoPendenteFlag?: boolean;
  addToast: (msg: string, type?: string) => void;
  onUnlocked?: () => void;
  compact?: boolean;
}

export const LicensePaymentPanel: React.FC<LicensePaymentPanelProps> = ({
  appId,
  churchName,
  saasPixKey,
  saasOwnerName = 'PATRICK PESSOA',
  saasValor = 99.9,
  userName = 'Administrador',
  pagamentoPendenteFlag = false,
  addToast,
  onUnlocked,
  compact = false
}) => {
  const resolvedPixKey = saasPixKey || '4d9868d2-88f7-4fed-ad87-6dfc3c4ae698';
  const [loadingPix, setLoadingPix] = useState(true);
  const [pixCharge, setPixCharge] = useState<{
    txid: string;
    payload: string;
    qrCodeBase64: string;
    supportsAutoConfirmation: boolean;
    valor: number;
  } | null>(null);
  const [verificando, setVerificando] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [statusTone, setStatusTone] = useState<'info' | 'warning' | 'success' | 'error'>('info');

  // Envio real de comprovante quando sem gateway automático
  const [showProofForm, setShowProofForm] = useState(false);
  const [codigoE2E, setCodigoE2E] = useState('');
  const [comprovanteBase64, setComprovanteBase64] = useState('');
  const [comprovanteFileName, setComprovanteFileName] = useState('');
  const [enviandoComprovante, setEnviandoComprovante] = useState(false);
  const [comprovanteEnviado, setComprovanteEnviado] = useState(pagamentoPendenteFlag);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setComprovanteEnviado(Boolean(pagamentoPendenteFlag));
  }, [pagamentoPendenteFlag]);

  useEffect(() => {
    let active = true;
    const gerarCobrancaLicenca = async () => {
      setLoadingPix(true);
      try {
        const resp = await fetch('/api/licenca/gerar-pix', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            appId,
            churchName,
            valor: saasValor,
            chavePix: resolvedPixKey,
            beneficiario: saasOwnerName,
            cidade: 'RIO DE JANEIRO'
          })
        });
        const data = await resp.json().catch(() => ({}));
        if (active && resp.ok && data.success) {
          setPixCharge({
            txid: data.txid,
            payload: data.payload,
            qrCodeBase64: data.qrCodeBase64,
            supportsAutoConfirmation: Boolean(data.supportsAutoConfirmation),
            valor: Number(data.valor) || saasValor
          });
        }
      } catch {
        // Fallback silencioso: usuário ainda consegue ver a chave PIX oficial e enviar comprovante
      } finally {
        if (active) setLoadingPix(false);
      }
    };
    gerarCobrancaLicenca();
    return () => {
      active = false;
    };
  }, [appId, churchName, resolvedPixKey, saasOwnerName, saasValor]);

  // Polling real APENAS quando existe gateway Asaas ativo
  useEffect(() => {
    if (!pixCharge?.supportsAutoConfirmation || !pixCharge.txid) return;
    const interval = setInterval(async () => {
      try {
        const resp = await fetch('/api/licenca/verificar-pagamento', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ appId, txid: pixCharge.txid })
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok && data.confirmed) {
          addToast(data.message || 'Pagamento confirmado pelo banco! Licença liberada.', 'success');
          if (onUnlocked) onUnlocked();
        }
      } catch {}
    }, 6000);
    return () => clearInterval(interval);
  }, [pixCharge?.supportsAutoConfirmation, pixCharge?.txid, appId]);

  const handleVerificarReal = async () => {
    setVerificando(true);
    setStatusMessage('');
    try {
      const resp = await fetch('/api/licenca/verificar-pagamento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appId, txid: pixCharge?.txid })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.success) {
        setStatusTone('error');
        setStatusMessage(data.error || 'Falha ao consultar confirmação no servidor.');
        addToast(data.error || 'Erro ao verificar pagamento no servidor.', 'error');
        return;
      }

      if (data.confirmed) {
        setStatusTone('success');
        setStatusMessage(data.message || 'Pagamento confirmado! Licença ativa.');
        addToast(data.message || 'Pagamento confirmado! Licença liberada.', 'success');
        if (onUnlocked) onUnlocked();
      } else {
        setStatusTone('warning');
        setStatusMessage(
          data.message ||
            'Pagamento ainda não confirmado pelo banco. Envie o comprovante para validação da controladoria.'
        );
        addToast('Nenhuma confirmação bancária localizada ainda.', 'warning');
        if (!pixCharge?.supportsAutoConfirmation) {
          setShowProofForm(true);
        }
      }
    } catch (err: any) {
      setStatusTone('error');
      setStatusMessage(err?.message || 'Erro de comunicação com o servidor.');
      addToast('Erro de comunicação ao verificar pagamento.', 'error');
    } finally {
      setVerificando(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 800 * 1024) {
      addToast('O comprovante deve ter no máximo 800 KB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setComprovanteBase64(String(reader.result || ''));
      setComprovanteFileName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleEnviarComprovante = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comprovanteBase64 && !codigoE2E.trim()) {
      addToast('Anexe o comprovante bancário ou informe o código E2E do PIX.', 'warning');
      return;
    }
    setEnviandoComprovante(true);
    try {
      const resp = await fetch('/api/licenca/enviar-comprovante', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appId,
          churchName,
          valor: pixCharge?.valor || saasValor,
          txid: pixCharge?.txid,
          codigoE2E: codigoE2E.trim(),
          comprovanteBase64,
          usuarioNome: userName
        })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.success) {
        addToast(data.error || 'Erro ao enviar comprovante.', 'error');
        return;
      }
      setComprovanteEnviado(true);
      setShowProofForm(false);
      setStatusTone('info');
      setStatusMessage(
        data.message ||
          'Comprovante enviado! O acesso será liberado assim que o recebimento for confirmado no extrato bancário.'
      );
      addToast('Comprovante enviado para validação da controladoria!', 'success');
    } catch {
      addToast('Falha ao enviar comprovante ao servidor.', 'error');
    } finally {
      setEnviandoComprovante(false);
    }
  };

  const handleCopyPayload = () => {
    const textToCopy = pixCharge?.payload || resolvedPixKey;
    copyToClipboard(textToCopy);
    setCopied(true);
    addToast(pixCharge?.payload ? 'Código PIX Copia e Cola copiado!' : 'Chave PIX copiada!', 'success');
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className={`w-full text-slate-900 dark:text-slate-100 ${compact ? 'space-y-4' : 'space-y-5'}`}>
      {/* QR Code */}
      <div className="flex flex-col items-center">
        <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs mb-3 flex items-center justify-center min-w-[168px] min-h-[168px]">
          {loadingPix ? (
            <Loader2 size={28} className="animate-spin text-emerald-600" />
          ) : pixCharge?.qrCodeBase64 ? (
            <img
              src={pixCharge.qrCodeBase64}
              alt="QR Code PIX Licença"
              className="w-40 h-40 object-contain rounded-lg"
            />
          ) : (
            <div className="text-xs text-slate-500 p-4 text-center">Use a chave PIX abaixo</div>
          )}
        </div>

        <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full ${
          pixCharge?.supportsAutoConfirmation
            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
        }`}>
          <ShieldCheck size={12} />
          {pixCharge?.supportsAutoConfirmation
            ? 'Baixa Bancária Automática (Gateway Real)'
            : 'Liberação somente após confirmação real no extrato'}
        </span>
      </div>

      {/* Chave PIX / Copia e Cola */}
      <div className="bg-slate-50 dark:bg-slate-800/70 p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-left space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Chave PIX Oficial
          </span>
          <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
            R$ {(pixCharge?.valor || saasValor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono font-semibold text-xs text-slate-800 dark:text-slate-100 break-all">
            {resolvedPixKey}
          </span>
          <button
            type="button"
            onClick={handleCopyPayload}
            className="text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 bg-indigo-50 dark:bg-indigo-950/40 px-3 py-1.5 rounded-lg font-bold text-xs transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? 'Copiado' : 'Copiar PIX'}
          </button>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Titular: <strong>{saasOwnerName}</strong>
          {pixCharge?.txid ? <> · Ref: <span className="font-mono">{pixCharge.txid}</span></> : null}
        </p>
      </div>

      {/* Banner de comprovante em análise */}
      {comprovanteEnviado && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-left flex items-start gap-2.5">
          <Clock size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            <strong>Comprovante em análise pela controladoria:</strong> assim que o crédito for conferido no extrato bancário oficial, sua licença será renovada automaticamente. Clique em "Verificar Confirmação" para atualizar o status.
          </p>
        </div>
      )}

      {/* Mensagem de status real retornada pelo servidor */}
      {statusMessage && (
        <div
          className={`p-3 rounded-xl border text-xs text-left flex items-start gap-2 ${
            statusTone === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : statusTone === 'warning'
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
              : statusTone === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              : 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200'
          }`}
        >
          {statusTone === 'success' ? (
            <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
          ) : (
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
          )}
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Botões de Ação Real */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={handleVerificarReal}
          disabled={verificando}
          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer shadow-sm"
        >
          {verificando ? <Loader2 size={17} className="animate-spin" /> : <RefreshCw size={17} />}
          {verificando ? 'Consultando confirmação real no servidor...' : 'Verificar Confirmação Bancária'}
        </button>

        {!pixCharge?.supportsAutoConfirmation && (
          <button
            type="button"
            onClick={() => setShowProofForm((prev) => !prev)}
            className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 text-xs cursor-pointer border border-slate-200 dark:border-slate-700"
          >
            <Upload size={15} />
            {showProofForm ? 'Ocultar envio de comprovante' : 'Já paguei via Chave PIX — Enviar Comprovante'}
          </button>
        )}
      </div>

      {/* Formulário de envio real de comprovante para auditoria do Desenvolvedor */}
      {showProofForm && (
        <form
          onSubmit={handleEnviarComprovante}
          className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3 text-left"
        >
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <FileText size={14} className="text-indigo-500" />
            Envio de Comprovante Bancário para Liberação
          </p>
          <input
            type="text"
            placeholder="Código E2E / ID da transação PIX (opcional se anexar arquivo)"
            value={codigoE2E}
            onChange={(e) => setCodigoE2E(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
          />
          <label className="flex items-center justify-center gap-2 w-full py-2.5 px-3 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-600 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
            <Upload size={14} className="text-emerald-600" />
            <span className="truncate">{comprovanteFileName || 'Selecionar comprovante (PNG, JPG ou PDF)'}</span>
            <input type="file" accept="image/*,application/pdf" onChange={handleFileChange} className="hidden" />
          </label>
          <button
            type="submit"
            disabled={enviandoComprovante}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {enviandoComprovante ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
            {enviandoComprovante ? 'Enviando comprovante...' : 'Enviar Comprovante para Controladoria'}
          </button>
        </form>
      )}
    </div>
  );
};
