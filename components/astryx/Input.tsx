'use client';

import React, { forwardRef } from 'react';
import { FOCUS_RING } from './tokens';

export interface AstryxInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  hint?: string;
  errorMessage?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  actionSlot?: React.ReactNode;
}

export const AstryxInput = forwardRef<HTMLInputElement, AstryxInputProps>(
  (
    {
      label,
      helperText,
      hint,
      errorMessage,
      error,
      leftIcon,
      rightIcon,
      actionSlot,
      className = '',
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id || (label ? `astryx-input-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : undefined);
    const resolvedError = error || errorMessage;
    const resolvedHint = hint || helperText;
    const resolvedRightSlot = actionSlot || rightIcon;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-sans font-medium text-white/80"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-3.5 z-10 text-white/70 pointer-events-none flex items-center">
              {leftIcon}
            </span>
          )}
          <input
            id={inputId}
            ref={ref}
            className={`w-full min-h-[38px] bg-[#060c18]/65 hover:bg-[#0a1324]/75 focus:bg-[#0d182d]/85 backdrop-blur-md border text-white font-sans text-xs rounded-2xl py-2 transition-colors duration-200 placeholder:text-white/50 ${
              leftIcon ? 'pl-10' : 'pl-3.5'
            } ${resolvedRightSlot ? 'pr-9' : 'pr-3.5'} ${
              resolvedError
                ? 'border-rose-400/75 focus:border-rose-300'
                : 'border-white/10 hover:border-white/20 focus:border-cyan-400'
            } ${FOCUS_RING} ${className}`}
            {...props}
          />
          {resolvedRightSlot && (
            <span className="absolute right-3 z-10 text-white/70 flex items-center">
              {resolvedRightSlot}
            </span>
          )}
        </div>
        {resolvedError ? (
          <p className="text-[11px] font-sans text-rose-300 mt-1">{resolvedError}</p>
        ) : resolvedHint ? (
          <p className="text-[11px] font-sans text-white/60 mt-1">{resolvedHint}</p>
        ) : null}
      </div>
    );
  }
);

AstryxInput.displayName = 'AstryxInput';
