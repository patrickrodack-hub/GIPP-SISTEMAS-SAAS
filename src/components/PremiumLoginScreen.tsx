import React, { useState, useEffect } from 'react';
import {
  Building2,
  User,
  Lock,
  ChevronRight,
  CheckCircle,
  DownloadCloud,
  Smartphone,
  ShieldCheck,
  Star,
  Eye,
  EyeOff,
  Crown,
  X,
} from 'lucide-react';

export interface PremiumLoginScreenProps {
  db: any;
  loginVerse: { text: string; ref: string };
  systemVersion: string;
  isMobileDevice: boolean;
  loginMode: 'admin' | 'membro';
  setLoginMode: (mode: 'admin' | 'membro') => void;
  isFirstAccess: boolean;
  setIsFirstAccess: (v: boolean) => void;
  firstAccessSuccessData: any;
  setFirstAccessSuccessData: (v: any) => void;
  firstAccessData: { nome: string; data_nascimento: string; senha: string; confirmar: string };
  setFirstAccessData: (v: any) => void;
  showFirstAccessDropdown: boolean;
  setShowFirstAccessDropdown: (v: boolean) => void;
  loginData: { user: string; pass: string };
  setLoginData: (v: any) => void;
  showMemberDropdown: boolean;
  setShowMemberDropdown: (v: boolean) => void;
  handleLogin: (e: React.FormEvent) => void;
  confirmFirstAccess: () => void;
  formatDateLocal: (val: string) => string;
  onOpenUpdateModal: () => void;
  onOpenInstallGuide: () => void;
  topRightControls?: React.ReactNode;
  pushCompatibilityBanner?: React.ReactNode;
  previewMode?: boolean;
  previewChurchName?: string;
  onClosePreview?: () => void;
}

export const PremiumLoginScreen: React.FC<PremiumLoginScreenProps> = ({
  db,
  loginVerse,
  systemVersion,
  isMobileDevice,
  loginMode,
  setLoginMode,
  isFirstAccess,
  setIsFirstAccess,
  firstAccessSuccessData,
  setFirstAccessSuccessData,
  firstAccessData,
  setFirstAccessData,
  showFirstAccessDropdown,
  setShowFirstAccessDropdown,
  loginData,
  setLoginData,
  showMemberDropdown,
  setShowMemberDropdown,
  handleLogin,
  confirmFirstAccess,
  formatDateLocal,
  onOpenUpdateModal,
  onOpenInstallGuide,
  topRightControls,
  pushCompatibilityBanner,
  previewMode = false,
  previewChurchName,
  onClosePreview,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [sysLogoError, setSysLogoError] = useState(false);
  const [churchLogoError, setChurchLogoError] = useState(false);
  const [adminFieldsUnlocked, setAdminFieldsUnlocked] = useState(false);
  const [adminFormNonce, setAdminFormNonce] = useState(() =>
    Math.random().toString(36).slice(2, 10)
  );

  const supportsTextSecurity =
    typeof window !== 'undefined' &&
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    (CSS.supports('-webkit-text-security', 'disc') || CSS.supports('text-security', 'disc'));

  // Garante limpeza completa dos campos administrativos ao abrir a tela, alternar modo ou restaurar do bfcache
  useEffect(() => {
    setShowPassword(false);
    if (loginMode === 'admin') {
      setAdminFieldsUnlocked(false);
      setAdminFormNonce(Math.random().toString(36).slice(2, 10));
      if (!previewMode) {
        setLoginData({ user: '', pass: '' });
      }
    }
  }, [loginMode, previewMode]);

  useEffect(() => {
    if (previewMode) return;
    const handlePageShow = () => {
      if (loginMode === 'admin') {
        setAdminFieldsUnlocked(false);
        setAdminFormNonce(Math.random().toString(36).slice(2, 10));
        setLoginData({ user: '', pass: '' });
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [loginMode, previewMode]);

  const unlockAdminFields = () => {
    if (loginMode === 'admin' && !adminFieldsUnlocked) {
      setAdminFieldsUnlocked(true);
    }
  };

  useEffect(() => {
    if (!previewMode || !onClosePreview) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClosePreview();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [previewMode, onClosePreview]);

  const systemLogoSrc = db?.igreja?.icone_sistema || '/pwa-512x512.png';
  const churchLogoSrc = db?.igreja?.logo || '';
  const churchDisplayName = previewChurchName || db?.igreja?.nome || 'Igreja Local';
  const developerName = db?.igreja?.saas_nome_desenvolvedor || 'PATRICK PESSOA';

  return (
    <div
      className={`${
        previewMode
          ? 'fixed inset-0 z-[99999] pt-20 pb-8 px-3 sm:px-5 md:px-8'
          : 'relative min-h-screen p-3 sm:p-5 md:p-8'
      } w-full flex items-start lg:items-center justify-center overflow-x-hidden overflow-y-auto bg-[#06080F]`}
    >
      {/* Atmosfera Obsidian & Champagne Gold (arquitetônica, sutil, sem ruído visual) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div
          className="absolute -top-32 left-1/4 w-[680px] h-[680px] rounded-full opacity-25 blur-[130px]"
          style={{
            background:
              'radial-gradient(circle, rgba(212,175,55,0.42) 0%, rgba(168,128,38,0.12) 48%, rgba(6,8,15,0) 75%)',
          }}
        />
        <div
          className="absolute -bottom-40 right-1/6 w-[620px] h-[620px] rounded-full opacity-20 blur-[140px]"
          style={{
            background:
              'radial-gradient(circle, rgba(148,163,184,0.28) 0%, rgba(30,41,59,0.12) 55%, rgba(6,8,15,0) 78%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.045]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(212,175,55,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,175,55,0.4) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />
      </div>

      {/* Barra superior de pré-visualização (somente no modo preview do Desenvolvedor) */}
      {previewMode && onClosePreview && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100000] flex items-center gap-4 px-5 py-2.5 rounded-xl bg-[#0D111C]/95 border border-[#D4AF37]/40 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs text-[#F5E6B8] font-medium whitespace-nowrap">
            <Crown size={15} className="text-[#D4AF37] shrink-0" />
            <span>Pré-visualização · Tela de Login Premium</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300 font-semibold max-w-[220px] truncate">{churchDisplayName}</span>
          </div>
          <button
            type="button"
            onClick={onClosePreview}
            className="px-3 py-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#C5A028] text-[#080B14] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <X size={14} /> Fechar Prévia
          </button>
        </div>
      )}

      {/* Controles superiores (quando em produção fora do preview) */}
      {!previewMode && topRightControls && (
        <div className="absolute top-6 right-6 z-[100] pointer-events-auto hidden sm:flex gap-3">
          {topRightControls}
        </div>
      )}

      {/* Cartão Principal Split — Obsidian Noir + Alabaster Ivory */}
      <div className="relative z-10 w-full max-w-[1160px] my-auto rounded-[2rem] md:rounded-[2.5rem] border border-[#D4AF37]/30 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85)] bg-[#0A0E18] flex flex-col lg:flex-row overflow-hidden animate-scale-in">
        {/* Hairline dourado sutil no topo do cartão */}
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#E5C158]/70 to-transparent z-30" />

        {/* === PAINEL ESQUERDO (SHOWCASE LUXO & LOGO DO SISTEMA) === */}
        <div className="w-full lg:w-[52%] bg-gradient-to-b from-[#0E1322] via-[#090D17] to-[#06080F] p-6 sm:p-8 xl:p-11 flex flex-col justify-between relative overflow-hidden shrink-0 border-b lg:border-b-0 lg:border-r border-[#D4AF37]/15">
          {/* Halo radial discreto atrás do pedestal da logo */}
          <div
            className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full opacity-30 blur-[80px]"
            style={{
              background:
                'radial-gradient(circle, rgba(212,175,55,0.45) 0%, rgba(212,175,55,0) 70%)',
            }}
          />

          <div className="relative z-10 space-y-6 xl:space-y-7">
            {/* Assinatura editorial superior */}
            <div className="flex items-center justify-between gap-3 text-[11px] font-medium tracking-[0.18em] text-[#D4AF37]/90">
              <span className="flex items-center gap-2 uppercase">
                <Crown size={13} className="text-[#E5C158] shrink-0" />
                Edição Exclusiva Premium
              </span>
              <span className="text-slate-400 tracking-wider font-mono tabular-nums hidden sm:inline">
                v{systemVersion}
              </span>
            </div>

            {/* DESTAQUE PRINCIPAL: LOGO DO SISTEMA EM PEDESTAL ESCULPIDO */}
            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-5 xl:gap-6 pt-1">
              <div className="relative shrink-0 group">
                {/* Brilho suave metálico sob o emblema */}
                <div
                  className="absolute -inset-2 rounded-[2rem] opacity-60 group-hover:opacity-90 transition-opacity duration-300 blur-md"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(229,193,88,0.45) 0%, rgba(161,122,36,0.12) 55%, rgba(229,193,88,0.35) 100%)',
                  }}
                />
                {/* Moldura dupla de acabamento joalheiro */}
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 xl:w-32 xl:h-32 rounded-[1.75rem] p-[1.5px] bg-gradient-to-br from-[#F3D88B] via-[#B88A2C] to-[#523E15] shadow-[0_18px_45px_rgba(0,0,0,0.65)]">
                  <div className="w-full h-full rounded-[1.65rem] bg-gradient-to-b from-[#151B2E] to-[#090C15] p-3.5 sm:p-4 flex items-center justify-center relative overflow-hidden">
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.05] to-white/[0.12]" />
                    {!sysLogoError ? (
                      <img
                        src={systemLogoSrc}
                        alt="Logo Oficial do Sistema GIPP"
                        referrerPolicy="no-referrer"
                        onError={() => setSysLogoError(true)}
                        className="relative z-10 w-full h-full object-contain drop-shadow-[0_6px_18px_rgba(212,175,55,0.28)] transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="relative z-10 font-serif text-3xl font-bold tracking-tight text-[#F3D88B]">
                        GIPP
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-center sm:text-left min-w-0">
                <p className="text-[11px] font-semibold tracking-[0.26em] uppercase text-[#D4AF37]/85">
                  Sistema de Gestão
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl xl:text-[2.65rem] text-white leading-[1.08] tracking-tight mt-1">
                  Para Igrejas
                </h2>
                <div className="h-px w-16 bg-gradient-to-r from-[#D4AF37] via-[#D4AF37]/40 to-transparent mt-3 mx-auto sm:mx-0" />
              </div>
            </div>

            {/* Título & Proposta de Valor */}
            <div className="hidden lg:block space-y-2.5 pt-1">
              <h1
                className="text-3xl xl:text-[2.6rem] font-extrabold text-white leading-[1.1] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Gestão{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F7E7B4] via-[#DFB955] to-[#B78B28]">
                  Inteligente
                </span>
              </h1>
              <p className="text-slate-300/85 text-sm xl:text-[15px] leading-relaxed max-w-md font-normal tracking-[0.01em]">
                A plataforma completa para transformar a administração da sua igreja com excelência,
                segurança corporativa e precisão.
              </p>
            </div>

            {/* Versículo Bíblico — bloco editorial limpo */}
            <div className="hidden lg:block pt-5 border-t border-white/10">
              <p className="font-serif italic text-[15px] xl:text-base text-[#F3EFE6]/95 leading-relaxed">
                "{loginVerse.text}"
              </p>
              <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#D4AF37]/90 mt-2.5">
                — {loginVerse.ref}
              </p>
            </div>

            {/* Classificação Oficial do Sistema */}
            <div className="hidden lg:block p-4 xl:p-5 rounded-2xl bg-white/[0.03] border border-[#D4AF37]/20">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 p-2 shadow-sm">
                  <svg width="100%" height="100%" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.19 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold text-white text-xs xl:text-sm">
                      Classificação do Sistema
                    </h4>
                    <span className="text-slate-300/80 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0">
                      <ShieldCheck size={13} className="text-[#D4AF37]" />
                      Google Cloud Verified
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mt-1 mb-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} size={12} className="text-[#E5C158] fill-[#E5C158]" />
                    ))}
                    <span className="text-[#F5E6B8] text-[11px] ml-1.5 font-semibold tracking-wide tabular-nums">
                      5.0 · Excelência
                    </span>
                  </div>
                  <p className="text-slate-300/80 text-xs leading-relaxed">
                    Sistema classificado com excelência em segurança de dados, alta performance e
                    estabilidade na nuvem, atendendo aos padrões de proteção corporativa.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Rodapé editorial do painel esquerdo */}
          <div className="hidden lg:flex relative z-10 mt-6 pt-4 border-t border-white/10 items-center justify-between text-xs text-slate-400">
            <span>
              Desenvolvedor · <strong className="text-[#E9D7A3] font-semibold">{developerName}</strong>
            </span>
            <span className="text-slate-500">GIPP Ecossistema</span>
          </div>
        </div>

        {/* === PAINEL DIREITO (AUTENTICAÇÃO EXECUTIVA ALABASTER) === */}
        <div className="w-full lg:w-[48%] bg-[#FCFCFA] text-slate-900 p-6 sm:p-8 xl:p-11 flex flex-col justify-between relative overflow-y-auto custom-scrollbar shrink-0">
          <div className="space-y-5 xl:space-y-6">
            {/* Cabeçalho da Igreja Cliente */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row items-center sm:items-center gap-4 text-center sm:text-left">
                <div className="w-16 h-16 xl:w-[4.5rem] xl:h-[4.5rem] rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-center p-2.5 shrink-0">
                  {churchLogoSrc && !churchLogoError ? (
                    <img
                      src={churchLogoSrc}
                      alt={`Logo ${churchDisplayName}`}
                      referrerPolicy="no-referrer"
                      onError={() => setChurchLogoError(true)}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Building2 className="text-[#9E7A2B]" size={26} />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B0F1A] tracking-tight leading-tight">
                    {churchDisplayName}
                  </h2>
                  <button
                    type="button"
                    onClick={onOpenUpdateModal}
                    title="Clique para ver o que há de novo nesta versão"
                    className="mt-1 text-xs font-medium text-slate-500 hover:text-[#9E7A2B] transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <span>GIPP Versão {systemVersion}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#9E7A2B] font-semibold">Platinum Edition</span>
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/80 text-center sm:text-left">
                <h3 className="text-lg xl:text-xl font-bold text-[#0B0F1A] tracking-tight">
                  Acesso ao Painel
                </h3>
                <p className="text-slate-500 text-xs xl:text-sm mt-0.5">
                  Informe as suas credenciais para continuar.
                </p>
              </div>
            </div>

            {/* Controle segmentado Administração / Sou Membro */}
            {!isMobileDevice && (
              <div className="flex bg-slate-100/95 p-1 rounded-xl border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => {
                    setLoginData({ user: '', pass: '' });
                    setAdminFieldsUnlocked(false);
                    setLoginMode('admin');
                    setIsFirstAccess(false);
                  }}
                  className={`flex-1 py-2.5 text-xs xl:text-sm font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    loginMode === 'admin'
                      ? 'bg-[#0B0F1A] text-[#F5E6B8] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Administração
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginData({ user: '', pass: '' });
                    setLoginMode('membro');
                  }}
                  className={`flex-1 py-2.5 text-xs xl:text-sm font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    loginMode === 'membro'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sou Membro
                </button>
              </div>
            )}

            {/* Banner de notificações push (mesmo componente funcional do login padrão) */}
            {pushCompatibilityBanner}

            {/* Formulário de Login / Primeiro Acesso */}
            <form
              onSubmit={(e) => {
                if (previewMode) {
                  e.preventDefault();
                  return;
                }
                handleLogin(e);
              }}
              autoComplete="off"
              className="space-y-4"
              key={`${loginMode}-${loginMode === 'admin' ? adminFormNonce : 'membro'}`}
            >
              {!isFirstAccess ? (
                <>
                  <div className="space-y-1.5 relative">
                    <label className="block text-xs font-semibold text-slate-700">
                      {loginMode === 'admin' ? 'Utilizador' : 'Nome do Membro'}
                    </label>
                    <div className="relative group">
                      <User
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#9E7A2B] transition-colors"
                        size={17}
                      />
                      <input
                        type="text"
                        id={loginMode === 'admin' ? `gipp_adm_u_${adminFormNonce}` : 'gipp_membro_u'}
                        name={loginMode === 'admin' ? `gipp_adm_u_${adminFormNonce}` : 'gipp_membro_u'}
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        readOnly={loginMode === 'admin' && !adminFieldsUnlocked}
                        data-lpignore="true"
                        data-1p-ignore="true"
                        data-bwignore="true"
                        data-form-type="other"
                        className="w-full h-12 bg-white border border-slate-200 rounded-xl pl-11 pr-4 text-slate-900 placeholder:text-slate-400 font-medium text-sm focus:outline-none focus:ring-3 focus:ring-[#D4AF37]/20 focus:border-[#B68D40] transition-all"
                        placeholder={
                          loginMode === 'admin' ? 'O seu login de acesso' : 'Ex: João da Silva'
                        }
                        value={loginData.user}
                        onPointerDown={unlockAdminFields}
                        onTouchStart={unlockAdminFields}
                        onKeyDown={unlockAdminFields}
                        onChange={(e) => {
                          setLoginData({ ...loginData, user: e.target.value });
                          if (loginMode === 'membro') setShowMemberDropdown(true);
                        }}
                        onFocus={() => {
                          unlockAdminFields();
                          if (loginMode === 'membro') setShowMemberDropdown(true);
                        }}
                        onBlur={() => setTimeout(() => setShowMemberDropdown(false), 200)}
                      />
                    </div>
                    {loginMode === 'membro' && showMemberDropdown && loginData.user && (
                      <div className="absolute z-50 top-full left-0 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto custom-scrollbar">
                        {(db?.membros || [])
                          .filter(
                            (m: any) =>
                              m &&
                              typeof m.nome === 'string' &&
                              m.nome.toLowerCase().includes((loginData.user || '').toLowerCase())
                          )
                          .map((m: any) => (
                            <div
                              key={m.id}
                              onClick={() => {
                                setLoginData({ ...loginData, user: m.nome });
                                setShowMemberDropdown(false);
                              }}
                              className="px-4 py-2.5 hover:bg-emerald-50 cursor-pointer border-b border-slate-100 last:border-0 text-sm font-semibold text-slate-700"
                            >
                              {m.nome}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      {loginMode === 'admin' ? 'Palavra-passe' : 'Senha do Portal'}
                    </label>
                    <div className="relative group">
                      <Lock
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#9E7A2B] transition-colors"
                        size={17}
                      />
                      <input
                        type={
                          loginMode === 'admin'
                            ? showPassword || supportsTextSecurity
                              ? 'text'
                              : 'password'
                            : showPassword
                              ? 'text'
                              : 'password'
                        }
                        id={loginMode === 'admin' ? `gipp_adm_p_${adminFormNonce}` : 'gipp_membro_p'}
                        name={loginMode === 'admin' ? `gipp_adm_p_${adminFormNonce}` : 'gipp_membro_p'}
                        autoComplete={
                          loginMode === 'admin'
                            ? supportsTextSecurity
                              ? 'off'
                              : 'new-password'
                            : 'current-password'
                        }
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        readOnly={loginMode === 'admin' && !adminFieldsUnlocked}
                        data-lpignore="true"
                        data-1p-ignore="true"
                        data-bwignore="true"
                        data-form-type="other"
                        className={`w-full h-12 bg-white border border-slate-200 rounded-xl pl-11 pr-11 text-slate-900 placeholder:text-slate-400 font-medium text-sm focus:outline-none focus:ring-3 focus:ring-[#D4AF37]/20 focus:border-[#B68D40] transition-all ${
                          loginMode === 'admin' && !showPassword && supportsTextSecurity
                            ? 'gipp-admin-secret-input'
                            : ''
                        }`}
                        placeholder={loginMode === 'admin' ? '••••••••' : 'A sua senha criada'}
                        value={loginData.pass}
                        onPointerDown={unlockAdminFields}
                        onTouchStart={unlockAdminFields}
                        onKeyDown={unlockAdminFields}
                        onFocus={unlockAdminFields}
                        onChange={(e) => setLoginData({ ...loginData, pass: e.target.value })}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {loginMode === 'membro' && (
                      <div className="text-right pt-1">
                        <button
                          type="button"
                          onClick={() => setIsFirstAccess(true)}
                          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors cursor-pointer"
                        >
                          Primeiro Acesso? Crie sua senha aqui.
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className={`w-full h-12 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2.5 mt-2 group cursor-pointer active:scale-[0.99] ${
                      loginMode === 'admin'
                        ? 'bg-[#0B0F1A] hover:bg-[#151C2E] text-[#F5E6B8] border border-[#D4AF37]/45 shadow-[0_10px_28px_-8px_rgba(11,15,26,0.55)]'
                        : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-[0_10px_28px_-8px_rgba(4,120,87,0.45)]'
                    }`}
                  >
                    <span>Aceder ao Sistema</span>
                    <ChevronRight
                      size={17}
                      className="group-hover:translate-x-0.5 transition-transform"
                    />
                  </button>
                </>
              ) : firstAccessSuccessData ? (
                <div className="space-y-4 animate-entrance text-center pb-2">
                  <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
                    <CheckCircle size={32} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Cadastro feito com sucesso!</h3>
                  <p className="text-xs text-slate-500">
                    Os seus dados de acesso ao portal foram validados e a senha gravada.
                  </p>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-left space-y-1.5">
                    <p className="text-xs font-semibold text-slate-500 border-b border-slate-200 pb-1.5">
                      Dados Registados
                    </p>
                    <p className="text-xs font-semibold text-slate-800">
                      Nome: <span className="font-normal text-slate-600">{firstAccessSuccessData.nome}</span>
                    </p>
                    <p className="text-xs font-semibold text-slate-800">
                      Nascimento:{' '}
                      <span className="font-normal text-slate-600">
                        {formatDateLocal(firstAccessSuccessData.data_nascimento)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={confirmFirstAccess}
                    className="w-full h-11 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm transition-colors cursor-pointer"
                  >
                    OK, Continuar
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5 animate-entrance">
                  <div className="bg-emerald-50/80 p-3.5 rounded-xl border border-emerald-200/80">
                    <p className="text-xs font-semibold text-emerald-900 flex items-center gap-2">
                      <Lock size={14} /> Validação de Segurança
                    </p>
                    <p className="text-xs text-emerald-700 mt-1 leading-relaxed">
                      Informe o seu Nome Exato e Data de Nascimento para criar a sua senha de acesso
                      ao portal.
                    </p>
                  </div>
                  <div className="space-y-1.5 relative">
                    <label className="block text-xs font-semibold text-slate-700">Nome Completo</label>
                    <input
                      className="w-full h-11 bg-white border border-slate-200 rounded-xl px-3.5 text-sm focus:border-emerald-600 outline-none"
                      placeholder="Ex: João da Silva"
                      value={firstAccessData.nome}
                      onChange={(e) => {
                        setFirstAccessData({ ...firstAccessData, nome: e.target.value });
                        setShowFirstAccessDropdown(true);
                      }}
                      onFocus={() => setShowFirstAccessDropdown(true)}
                      onBlur={() => setTimeout(() => setShowFirstAccessDropdown(false), 200)}
                    />
                    {showFirstAccessDropdown && firstAccessData.nome && (
                      <div className="absolute z-50 top-full left-0 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-40 overflow-y-auto custom-scrollbar">
                        {(db?.membros || [])
                          .filter(
                            (m: any) =>
                              m &&
                              typeof m.nome === 'string' &&
                              m.nome.toLowerCase().includes((firstAccessData.nome || '').toLowerCase())
                          )
                          .map((m: any) => (
                            <div
                              key={m.id}
                              onClick={() => {
                                setFirstAccessData({ ...firstAccessData, nome: m.nome });
                                setShowFirstAccessDropdown(false);
                              }}
                              className="px-4 py-2 hover:bg-emerald-50 cursor-pointer border-b border-slate-100 last:border-0 text-sm font-semibold text-slate-700"
                            >
                              {m.nome}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Data de Nascimento
                    </label>
                    <input
                      type="date"
                      className="w-full h-11 bg-white border border-slate-200 rounded-xl px-3.5 text-sm focus:border-emerald-600 outline-none tabular-nums"
                      value={firstAccessData.data_nascimento}
                      onChange={(e) =>
                        setFirstAccessData({ ...firstAccessData, data_nascimento: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-700">Nova Senha</label>
                      <input
                        type="password"
                        className="w-full h-11 bg-white border border-slate-200 rounded-xl px-3.5 text-sm focus:border-emerald-600 outline-none"
                        value={firstAccessData.senha}
                        onChange={(e) =>
                          setFirstAccessData({ ...firstAccessData, senha: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-700">
                        Confirmar Senha
                      </label>
                      <input
                        type="password"
                        className="w-full h-11 bg-white border border-slate-200 rounded-xl px-3.5 text-sm focus:border-emerald-600 outline-none"
                        value={firstAccessData.confirmar}
                        onChange={(e) =>
                          setFirstAccessData({ ...firstAccessData, confirmar: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsFirstAccess(false);
                        setFirstAccessSuccessData(null);
                      }}
                      className="flex-1 h-11 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      className="flex-1 h-11 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Criar Senha
                    </button>
                  </div>
                </div>
              )}
            </form>

            {/* Botão secundário: Instalar Sistema GIPP */}
            <button
              type="button"
              onClick={onOpenInstallGuide}
              className="w-full h-11 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0B0F1A] font-semibold rounded-xl transition-colors border border-slate-200 hover:border-[#D4AF37]/50 flex items-center justify-center gap-2 cursor-pointer text-xs xl:text-sm"
            >
              <DownloadCloud size={17} className="text-[#9E7A2B]" />
              Instalar Sistema GIPP
            </button>
          </div>

          {/* Rodapé direito */}
          <div className="mt-6 pt-4 border-t border-slate-200/70">
            {loginMode === 'admin' ? (
              <p className="text-center text-xs text-slate-500">
                Esqueceu a sua palavra-passe? Contacte o administrador master.
              </p>
            ) : (
              <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-200/60 items-center gap-3.5 hidden md:flex">
                <div className="bg-white p-1.5 rounded-lg shrink-0 border border-emerald-100">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(
                      window.location.href
                    )}&color=047857`}
                    alt="QR Code Portal do Membro"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 object-contain"
                  />
                </div>
                <div>
                  <h4 className="font-bold text-emerald-900 text-xs flex items-center gap-1.5">
                    <Smartphone size={14} /> Aceder pelo Smartphone / Tablet
                  </h4>
                  <p className="text-[11px] text-emerald-700 leading-relaxed mt-0.5">
                    Aponte a câmara para o QR Code para abrir o Portal do Membro diretamente neste
                    endereço.
                  </p>
                </div>
              </div>
            )}

            {isMobileDevice && loginMode === 'membro' && (
              <button
                type="button"
                onClick={() => {
                  setLoginData({ user: '', pass: '' });
                  setAdminFieldsUnlocked(false);
                  setLoginMode('admin');
                  setIsFirstAccess(false);
                }}
                className="w-full mt-3 text-[11px] font-semibold text-slate-400 hover:text-[#9E7A2B] transition-colors uppercase tracking-wider text-center cursor-pointer"
              >
                Acesso Administrativo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PremiumLoginScreen;
