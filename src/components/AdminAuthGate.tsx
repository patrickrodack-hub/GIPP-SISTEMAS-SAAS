import React from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';

interface AdminAuthGateProps {
  compact?: boolean;
  onAuthenticated?: () => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({ compact = false, onAuthenticated }) => {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-sm'
      }`}
    >
      <div className="flex items-center gap-2">
        <ShieldCheck className={compact ? 'w-4 h-4 shrink-0' : 'w-5 h-5 shrink-0'} />
        <span className="font-semibold">
          Sessão administrativa ativa — comunicação segura com o backend.
        </span>
      </div>
      {onAuthenticated && (
        <button
          type="button"
          onClick={onAuthenticated}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Atualizar
        </button>
      )}
    </div>
  );
};

export default AdminAuthGate;
