'use client';

import React from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { FOCUS_RING } from './tokens';

export interface AstryxDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function AstryxDrawer({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  className = '',
}: AstryxDrawerProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="region"
          aria-label="Entity Inspector Panel"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 24, y: 8 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 360, damping: 34, mass: 0.9 }
          }
          className={`absolute top-3 right-3 bottom-3 left-3 sm:left-auto z-30 sm:w-96 bg-[#09101f]/92 backdrop-blur-2xl border border-white/12 rounded-[20px] shadow-[0_20px_60px_rgba(0,0,0,0.68)] p-4 pt-2.5 overflow-hidden flex flex-col justify-between ${className}`}
        >
          <div className="flex flex-col h-full overflow-hidden">
            {/* iOS Sheet Grabber */}
            <div className="pb-2 flex justify-center shrink-0" aria-hidden="true">
              <span className="w-9 h-1 rounded-full bg-white/25" />
            </div>

            {/* Drawer Header */}
            <div className="flex items-start justify-between border-b border-white/[0.08] pb-3 mb-3 shrink-0">
              <div className="min-w-0 pr-2">
                <h4 className="font-sans font-semibold text-white text-base truncate">
                  {title}
                </h4>
                {subtitle && (
                  <p className="text-[11px] uppercase tracking-wider text-white/60 font-sans mt-0.5 truncate">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className={`text-white/75 hover:text-white p-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] transition-colors duration-200 shrink-0 cursor-pointer ${FOCUS_RING}`}
                aria-label="Close panel"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">{children}</div>

            {/* Drawer Footer */}
            {footer && (
              <div className="pt-3 mt-3 border-t border-white/[0.08] shrink-0">
                {footer}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
