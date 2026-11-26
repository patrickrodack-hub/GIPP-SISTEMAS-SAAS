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
    <div className="fixed inset-0 bg-slate-900/60 z-[100100] flex items-center justify-center p-4 animate-entrance backdrop-blur-md no-print"> 
      <div className="bg-white/95 dark:bg-slate-900/95 rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden transform transition-all border border-white/50 dark:border-slate-700/60 ring-1 ring-white/20 relative"> 
        <div className="p-8 sm:p-10 flex flex-col items-center text-center gap-5 relative z-10">
          <div className={`p-4 rounded-full shadow-lg ${variant === 'danger' ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400' : variant === 'success' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400'}`}>
            {variant === 'danger' ? <Trash2 size={36}/> : variant === 'success' ? <CheckCircle size={36}/> : <Info size={36}/>}
          </div>
          <div className="w-full">
            <h3 className="font-extrabold text-xl sm:text-2xl text-slate-800 dark:text-white mb-2.5 tracking-tight">{title}</h3>
            <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed font-medium whitespace-pre-line max-h-[55vh] overflow-y-auto px-1">{message}</p>
          </div>
        </div> 
        <div className="p-6 sm:p-8 bg-white/60 dark:bg-slate-900/80 backdrop-blur-md flex flex-col sm:flex-row gap-3 border-t border-slate-200/70 dark:border-slate-800">
          {!hideCancel && (
            <Button variant="ghost" onClick={(e) => { e.stopPropagation(); if (onCancel) onCancel(); onClose(); }} className="flex-1 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700">{cancelText}</Button>
          )}
          <Button variant={variant as any} onClick={(e) => { e.stopPropagation(); if (onConfirm) onConfirm(); onClose(); }} className="flex-1">{confirmText}</Button>
        </div> 
      </div> 
    </div>,
    document.body
  ); 
};

export default ConfirmModal;
