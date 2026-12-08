'use client';

import React, { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { FOCUS_RING } from './tokens';

export interface AstryxSelectOption {
  value: string | number;
  label: string;
}

export interface AstryxSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  hint?: string;
  errorMessage?: string;
  error?: string;
  options?: AstryxSelectOption[];
}

export const AstryxSelect = forwardRef<HTMLSelectElement, AstryxSelectProps>(
  (
    {
      label,
      helperText,
      hint,
      errorMessage,
      error,
      options,
      className = '',
      children,
      id,
      ...props
    },
    ref
  ) => {
    const selectId = id || (label ? `astryx-select-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : undefined);
    const resolvedError = error || errorMessage;
    const resolvedHint = hint || helperText;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-sans font-medium text-white/80"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            id={selectId}
            ref={ref}
            className={`w-full min-h-[38px] appearance-none bg-[#060c18]/65 hover:bg-[#0a1324]/75 focus:bg-[#0d182d]/85 backdrop-blur-md border text-white font-sans text-xs rounded-2xl pl-3.5 pr-8 py-2 transition-colors duration-200 cursor-pointer ${
              resolvedError
                ? 'border-rose-400/75 focus:border-rose-300'
                : 'border-white/10 hover:border-white/20 focus:border-cyan-400'
            } ${FOCUS_RING} ${className}`}
            {...props}
          >
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#080f1e] text-white">
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <span className="absolute right-3 top-1/2 -translate-y-1/2 z-10 text-white/70 pointer-events-none">
            <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
          </span>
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

AstryxSelect.displayName = 'AstryxSelect';
