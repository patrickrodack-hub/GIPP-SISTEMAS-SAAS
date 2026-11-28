import React, { useEffect } from 'react';
import { 
  LayoutDashboard, Users, DollarSign, BookOpen, 
  MessageCircle, Menu
} from 'lucide-react';
import { preloadModule, prefetchPermittedRoutes } from '../lib/modulePreloader';

interface MobileBottomDockProps {
  currentView?: string;
  activeView?: string;
  onNavigate?: (viewId: string) => void;
  onViewChange?: (viewId: string) => void;
  onOpenMenu?: () => void;
  isAllowed?: (moduleId: string) => boolean;
  unreadMessagesCount?: number;
}

export const MobileBottomDock: React.FC<MobileBottomDockProps> = ({
  currentView,
  activeView,
  onNavigate,
  onViewChange,
  onOpenMenu,
  isAllowed,
  unreadMessagesCount = 0
}) => {
  const resolvedView = currentView || activeView || 'dashboard';
  const handleSelectView = (viewId: string) => {
    if (onNavigate) onNavigate(viewId);
    else if (onViewChange) onViewChange(viewId);
  };

  const navItems = [
    { id: 'dashboard', perm: 'public', label: 'Início', icon: LayoutDashboard },
    { id: 'cad_membro', perm: 'access_membros', label: 'Membros', icon: Users },
    { id: 'fin_entrada', perm: 'access_fin_entradas', label: 'Financeiro', icon: DollarSign },
    { id: 'secretaria_ebd', perm: 'access_ebd', label: 'EBD', icon: BookOpen },
    { id: 'mensagens_lote', perm: 'access_sec_agenda', label: 'WhatsApp', icon: MessageCircle, badge: unreadMessagesCount },
  ].filter((item) => !isAllowed || item.perm === 'public' || isAllowed(item.perm));

  useEffect(() => {
    prefetchPermittedRoutes(navItems.map((i) => i.id), {
      immediateCount: navItems.length,
      delayMs: 30,
    });
  }, [navItems.map((i) => i.id).join(',')]);

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-[9990] pointer-events-auto select-none no-print pb-[env(safe-area-inset-bottom)]">
      <div className="mx-3 mb-2.5 bg-slate-950/90 backdrop-blur-xl border border-white/12 rounded-2xl p-1.5 shadow-[0_12px_36px_-8px_rgba(15,23,42,0.55)] flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = resolvedView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => preloadModule(item.id)}
              onTouchStart={() => preloadModule(item.id)}
              onFocus={() => preloadModule(item.id)}
              onClick={() => handleSelectView(item.id)}
              className={`relative flex flex-col items-center justify-center py-2 px-2.5 rounded-xl transition-all duration-150 cursor-pointer min-w-[52px] ${
                isActive 
                  ? 'bg-indigo-500/20 text-indigo-300 font-semibold' 
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Icon size={18} strokeWidth={isActive ? 2.3 : 1.9} />
              <span className="text-[10px] mt-1 font-medium tracking-tight leading-none">{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="absolute top-1.5 right-2 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-slate-950" />
              ) : null}
            </button>
          );
        })}

        {/* Global Menu Drawer Trigger */}
        {onOpenMenu && (
          <button
            type="button"
            onClick={onOpenMenu}
            className="flex flex-col items-center justify-center py-2 px-2.5 rounded-xl text-slate-400 hover:text-slate-100 transition-colors duration-150 cursor-pointer min-w-[52px]"
          >
            <Menu size={18} strokeWidth={1.9} />
            <span className="text-[10px] mt-1 font-medium tracking-tight leading-none">Menu</span>
          </button>
        )}
      </div>
    </div>
  );
};
