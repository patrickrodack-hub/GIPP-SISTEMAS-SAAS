import React from 'react';
import { motion } from 'motion/react';
import { Inbox, Plus, Loader2 } from 'lucide-react';

interface SkeletonProps {
  className?: string;
  count?: number;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = "h-4 w-full", count = 1 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`animate-pulse bg-slate-200/80 dark:bg-slate-800/80 rounded-lg ${className}`}
        />
      ))}
    </>
  );
};

export const CardSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 rounded-2xl shadow-xs space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-200/80 dark:bg-slate-800 animate-pulse shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="h-3.5 w-1/3 bg-slate-200/80 dark:bg-slate-800 rounded-md animate-pulse" />
          <div className="h-3 w-1/2 bg-slate-200/70 dark:bg-slate-800/80 rounded-md animate-pulse" />
        </div>
      </div>
      <div className="space-y-2.5 pt-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-3 bg-slate-200/70 dark:bg-slate-800/80 rounded-md animate-pulse" style={{ width: `${85 - i * 15}%` }} />
        ))}
      </div>
    </div>
  );
};

export const TableSkeleton: React.FC<{ columns?: number; rows?: number }> = ({ columns = 5, rows = 6 }) => {
  return (
    <div className="w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
      <div className="px-4 py-3.5 bg-slate-50/80 dark:bg-slate-900 border-b border-slate-200/70 dark:border-slate-800 flex gap-4">
        {Array.from({ length: columns }).map((_, i) => (
          <div key={i} className="h-3.5 bg-slate-200/90 dark:bg-slate-800 rounded-md animate-pulse flex-1" />
        ))}
      </div>
      <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="px-4 py-3.5 flex gap-4 items-center">
            {Array.from({ length: columns }).map((_, cIdx) => (
              <div
                key={cIdx}
                className="h-3 bg-slate-200/75 dark:bg-slate-800/80 rounded-md animate-pulse flex-1"
                style={{ width: `${60 + ((rIdx + cIdx) % 4) * 10}%` }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const ModernEmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className = ""
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`flex flex-col items-center justify-center p-8 md:p-11 text-center rounded-2xl bg-slate-50/75 dark:bg-slate-900/50 border border-dashed border-slate-200/90 dark:border-slate-800 max-w-lg mx-auto ${className}`}
    >
      <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-4 shadow-xs">
        {icon || <Inbox size={22} strokeWidth={1.8} />}
      </div>
      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight mb-1">
        {title}
      </h3>
      {description && (
        <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-5 leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.985] text-white font-semibold text-xs rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.16)] transition-all duration-150 cursor-pointer"
        >
          <Plus size={14} strokeWidth={2.4} />
          {actionLabel}
        </button>
      )}
    </motion.div>
  );
};

export const LayoutLoadingFallback: React.FC<{ theme?: string }> = ({ theme = 'default' }) => {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-950/90 text-white p-6 relative overflow-hidden backdrop-blur-md">
      <div className="flex flex-col items-center gap-4 bg-slate-900/90 p-8 rounded-2xl border border-slate-800 shadow-2xl max-w-xs w-full text-center">
        <div className="w-12 h-12 rounded-xl bg-indigo-500/15 border border-indigo-400/25 flex items-center justify-center text-indigo-400">
          <Loader2 size={24} className="animate-spin" />
        </div>
        <div>
          <h2 className="text-sm font-bold tracking-tight text-white">Carregando ambiente</h2>
          <p className="text-xs text-slate-400 mt-1 font-medium">Preparando interface {theme}...</p>
        </div>
        <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden mt-1">
          <div className="h-full bg-indigo-500 rounded-full w-2/3 animate-pulse" />
        </div>
      </div>
    </div>
  );
};
