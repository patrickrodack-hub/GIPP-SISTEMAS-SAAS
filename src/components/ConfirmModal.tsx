import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, CheckCircle, Info } from 'lucide-react';
import { Button } from '../utils/sharedHelpers';

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void;
  onCancel?: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  hideCancel?: boolean;
  variant?: 'danger' | 'success' | 'primary' | 'info';
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  onCancel, 
  title, 
  message, 
  confirmText = "Confirmar", 
  cancelText = "Cancelar",
  hideCancel = false,
  variant = "danger" 
}) => { 
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (onCancel) onCancel();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel, onClose]);

  if (!isOpen) return null; 
  return createPortal( 
    <div className="fixed inset-0 bg-slate-950/60 z-[100100] flex items-center justify-center p-4 animate-entrance backdrop-blur-sm no-print"> 
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-[0_24px_56px_-12px_rgba(15,23,42,0.3)] w-full max-w-md overflow-hidden transform transition-all border border-slate-200/90 dark:border-slate-800 relative"> 
        <div className="p-7 sm:p-8 flex flex-col items-center text-center gap-4 relative z-10">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${variant === 'danger' ? 'bg-rose-50 text-rose-600 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30' : variant === 'success' ? 'bg-emerald-50 text-emerald-600 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30' : 'bg-indigo-50 text-indigo-600 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-400 dark:border-indigo-500/30'}`}>
            {variant === 'danger' ? <Trash2 size={24} strokeWidth={2} /> : variant === 'success' ? <CheckCircle size={24} strokeWidth={2} /> : <Info size={24} strokeWidth={2} />}
          </div>
          <div className="w-full">
            <h3 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white mb-2 tracking-tight">{title}</h3>
            <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed font-medium whitespace-pre-line max-h-[55vh] overflow-y-auto px-1">{message}</p>
          </div>
        </div> 
        <div className="px-6 py-4 bg-slate-50/80 dark:bg-slate-900/90 flex flex-col-reverse sm:flex-row gap-2.5 border-t border-slate-200/80 dark:border-slate-800">
          {!hideCancel && (
            <Button variant="secondary" onClick={(e) => { e.stopPropagation(); if (onCancel) onCancel(); onClose(); }} className="flex-1">{cancelText}</Button>
          )}
          <Button variant={variant as any} onClick={(e) => { e.stopPropagation(); if (onConfirm) onConfirm(); onClose(); }} className="flex-1">{confirmText}</Button>
        </div> 
      </div> 
    </div>,
    document.body
  ); 
};

export default ConfirmModal;
