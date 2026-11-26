import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, KeyRound, LogOut, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  AdminSessionStatus,
  claimInitialAdminPasscode,
  getAdminSessionStatus,
  loginAdminSession,
  logoutAdminSession,
  onAdminAuthChange,
} from '../services/adminSession';

interface AdminAuthGateProps {
  onAuthenticated?: () => void;
  compact?: boolean;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({ onAuthenticated, compact = false }) => {
  const [status, setStatus] = useState<AdminSessionStatus | null>(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const refreshStatus = async () => {
    const next = await getAdminSessionStatus();
    setStatus(next);
  };

  useEffect(() => {
    refreshStatus();
    const unsub = onAdminAuthChange((authed) => {
      setStatus((prev) => (prev ? { ...prev, authenticated: authed, configured: prev.configured || authed } : prev));
      if (authed && onAuthenticated) {
        onAuthenticated();
      }
    });
    return unsub;
  }, [onAuthenticated]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!passcode.trim()) {
      setErrorMsg('Informe a senha administrativa do servidor.');
      return;
    }

    if (status && !status.configured) {
      if (passcode.trim().length < 8) {
        setErrorMsg('A senha administrativa inicial deve ter pelo menos 8 caracteres.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setErrorMsg('As senhas digitadas não coincidem.');
        return;
      }
      setSubmitting(true);
      const res = await claimInitialAdminPasscode(passcode);
      setSubmitting(false);
      if (res.success) {
        setPasscode('');
        setConfirmPasscode('');
        setInfoMsg('Senha administrativa registrada no servidor e sessão liberada.');
        await refreshStatus();
      } else {
        setErrorMsg(res.error || 'Falha ao configurar a senha inicial.');
      }
      return;
    }

    setSubmitting(true);
    const res = await loginAdminSession(passcode);
    setSubmitting(false);
    if (res.success) {
      setPasscode('');
      setInfoMsg('Sessão administrativa autenticada.');
      await refreshStatus();
    } else {
      setErrorMsg(res.error || 'Senha administrativa incorreta.');
    }
  };

  const handleLogout = async () => {
    await logoutAdminSession();
    setInfoMsg(null);
    await refreshStatus();
  };

  if (!status) {
    return null;
  }

  if (status.authenticated) {
    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/30 text-emerald-200 ${
          compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-3 text-xs'
        }`}
      >
        <div className="flex items-center gap-2 font-semibold">
          <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
          <span>Sessão administrativa do servidor autenticada (token protegido em memória).</span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-900/40 px-3 py-1.5 text-[11px] font-bold text-emerald-100 hover:bg-emerald-800/60 transition-colors cursor-pointer"
        >
          <LogOut size={13} />
          Encerrar Sessão
        </button>
      </div>
    );
  }

  const isFirstRunSetup = !status.configured;

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-slate-900/95 p-4 sm:p-5 text-slate-100 shadow-lg">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
            {isFirstRunSetup ? <KeyRound size={20} /> : <Lock size={20} />}
          </div>
          <div>
            <h4 className="text-sm font-black text-white">
              {isFirstRunSetup
                ? 'Configuração Inicial da Senha Administrativa do Servidor'
                : 'Autenticação Administrativa do Servidor Necessária'}
            </h4>
            <p className="text-xs text-slate-400 mt-0.5 max-w-2xl">
              {isFirstRunSetup
                ? 'Defina a senha mestra do servidor para liberar gestão de igrejas (tenants), diagnóstico de APIs, disparos push e homologação PIX. Ela é armazenada apenas com hash criptográfico no servidor.'
                : 'Informe a senha administrativa do servidor para acessar telemetria, gestão multi-igrejas, testes de API e ações privilegiadas.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder={isFirstRunSetup ? 'Nova senha (mín. 8 dígitos)' : 'Senha administrativa'}
            autoComplete="current-password"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none min-w-[200px]"
          />
          {isFirstRunSetup && (
            <input
              type="password"
              value={confirmPasscode}
              onChange={(e) => setConfirmPasscode(e.target.value)}
              placeholder="Confirmar senha"
              autoComplete="new-password"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none min-w-[180px]"
            />
          )}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-4 py-2 text-xs font-black text-white transition-colors cursor-pointer"
          >
            {submitting ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
            {isFirstRunSetup ? 'Definir e Liberar' : 'Autenticar'}
          </button>
        </form>
      </div>

      {errorMsg && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
          <AlertCircle size={14} className="shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}
      {infoMsg && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-200">
          <CheckCircle2 size={14} className="shrink-0 text-emerald-400" />
          <span>{infoMsg}</span>
        </div>
      )}
    </div>
  );
};
