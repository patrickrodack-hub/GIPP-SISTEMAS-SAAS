import React from 'react';
import { Code2, Headset } from 'lucide-react';

export type SpecialSessionRole = 'desenvolvedor' | 'suporte';

export interface SpecialSessionInfo {
  role: SpecialSessionRole;
  roleLabel: string;
  userName: string;
}

const normalize = (value: unknown): string =>
  typeof value === 'string'
    ? value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
    : '';

/**
 * Identifica exclusivamente sessões dos perfis oficiais "Desenvolvedor" ou "Suporte".
 * Para qualquer outro usuário (pastor, secretário, tesoureiro, ADM, membro, etc.) retorna null.
 */
export const resolveDevOrSupportSession = (user: any): SpecialSessionInfo | null => {
  if (!user || user.tipo === 'membro') return null;

  const id = normalize(user.id);
  const nivel = normalize(user.nivel);
  const usuario = normalize(user.usuario);
  const nome = normalize(user.nome);
  const funcao = normalize(user.funcao_administrativa || user.cargo);

  const isDeveloper =
    id === 'dev' ||
    nivel === 'dev' ||
    nivel === 'desenvolvedor' ||
    usuario === 'desenvolvedor' ||
    usuario === 'dev' ||
    usuario === 'patrick pessoa' ||
    nome === 'desenvolvedor' ||
    nome === 'patrick pessoa' ||
    funcao === 'desenvolvedor';

  if (isDeveloper) {
    const rawName = String(user.nome || user.usuario || 'Desenvolvedor').trim();
    return {
      role: 'desenvolvedor',
      roleLabel: 'Desenvolvedor',
      userName: rawName,
    };
  }

  const isSupport =
    id === 'usr-mary' ||
    nivel === 'suporte' ||
    nivel === 'virtual_assistant' ||
    usuario === 'suporte' ||
    usuario === 'mary' ||
    nome === 'suporte' ||
    nome.startsWith('suporte ') ||
    funcao === 'suporte' ||
    funcao === 'suporte tecnico';

  if (isSupport) {
    const rawName = String(user.nome || user.usuario || 'Suporte').trim();
    return {
      role: 'suporte',
      roleLabel: 'Suporte',
      userName: rawName,
    };
  }

  return null;
};

interface DevSupportPresenceBadgeProps {
  user: any;
  variant?: 'inline' | 'floating';
}

export const DevSupportPresenceBadge: React.FC<DevSupportPresenceBadgeProps> = ({
  user,
  variant = 'inline',
}) => {
  const session = resolveDevOrSupportSession(user);

  // Para qualquer usuário diferente de Desenvolvedor ou Suporte, oculta completamente o LED e a informação
  if (!session) return null;

  const RoleIcon = session.role === 'desenvolvedor' ? Code2 : Headset;
  const showUserName =
    Boolean(session.userName) &&
    normalize(session.userName) !== normalize(session.roleLabel);

  const tooltipText = showUserName
    ? `Sessão oficial ativa: ${session.roleLabel} (${session.userName})`
    : `Sessão oficial ativa: ${session.roleLabel}`;

  const ledElement = (
    <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center" aria-hidden="true">
      <span className="gipp-led-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
      <span className="gipp-led-core relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
    </span>
  );

  if (variant === 'floating') {
    return (
      <div
        role="status"
        aria-live="polite"
        title={tooltipText}
        className="fixed bottom-16 left-4 z-[8500] print:hidden select-none inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-950/90 text-emerald-50 border border-emerald-500/40 shadow-[0_10px_28px_-8px_rgba(6,78,59,0.55)] backdrop-blur-xl"
      >
        {ledElement}
        <RoleIcon size={14} className="text-emerald-400 shrink-0" />
        <div className="flex items-center gap-1.5 text-xs leading-none">
          <span className="font-bold tracking-tight text-emerald-300">
            {session.roleLabel} logado
          </span>
          {showUserName && (
            <>
              <span className="text-emerald-500/50 hidden sm:inline">·</span>
              <span className="text-slate-200 font-semibold hidden sm:inline max-w-[160px] truncate">
                {session.userName}
              </span>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      title={tooltipText}
      className="print:hidden select-none inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50/95 dark:bg-emerald-950/60 border border-emerald-300/80 dark:border-emerald-500/35 text-emerald-900 dark:text-emerald-200 shadow-xs shrink-0 max-w-full"
    >
      {ledElement}
      <RoleIcon size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
      <span className="text-xs font-bold tracking-tight whitespace-nowrap">
        {session.roleLabel} logado
      </span>
      {showUserName && (
        <>
          <span className="hidden lg:inline text-emerald-400/70 dark:text-emerald-500/50 text-xs">·</span>
          <span className="hidden lg:inline text-xs font-semibold text-emerald-700 dark:text-emerald-300/90 truncate max-w-[150px]">
            {session.userName}
          </span>
        </>
      )}
    </div>
  );
};

export default DevSupportPresenceBadge;
