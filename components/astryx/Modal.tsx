'use client';

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { FOCUS_RING } from './tokens';

export interface AstryxModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'md' | 'lg' | 'xl' | '2xl' | '4xl';
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '4xl';
}

export function AstryxModal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  actions,
  footer,
  maxWidth,
  size,
}: AstryxModalProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const resolvedSize = size === 'sm' ? 'md' : size || maxWidth || '2xl';

  const maxWidthClasses = {
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '4xl': 'max-w-4xl',
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-[#02050b]/78 backdrop-blur-md overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={modalRef}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { type: 'spring', stiffness: 360, damping: 34, mass: 0.9 }
            }
            className={`relative w-full ${maxWidthClasses[resolvedSize]} bg-[#09101f]/92 backdrop-blur-2xl border border-white/12 rounded-t-[20px] sm:rounded-[20px] shadow-[0_24px_64px_rgba(0,0,0,0.72)] overflow-hidden sm:my-auto max-h-[92vh] flex flex-col`}
          >
            {/* iOS Sheet Grabber */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0" aria-hidden="true">
              <span className="w-9 h-1 rounded-full bg-white/25" />
            </div>

            {/* Header */}
            <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between shrink-0">
              <div className="min-w-0 pr-3">
                <h3 className="font-sans font-semibold text-white text-base truncate">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-xs font-mono text-white/60 mt-0.5 truncate">
                    {subtitle}
                  </p>
                )}
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                {actions}
                <button
                  type="button"
                  onClick={onClose}
                  className={`p-2 rounded-full bg-white/[0.06] text-white/75 hover:text-white hover:bg-white/[0.12] transition-colors duration-200 cursor-pointer ${FOCUS_RING}`}
                  aria-label="Close dialog"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Content Body */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1">{children}</div>

            {/* Footer */}
            {footer && (
              <div className="px-5 py-3.5 bg-[#050912]/45 border-t border-white/[0.08] shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
