'use client';

import React from 'react';

export interface SegmentOption<T extends string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  count?: number;
}

export interface AstryxSegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  className?: string;
  ariaLabel?: string;
}

export function AstryxSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  className = '',
  ariaLabel = 'Segmented options',
}: AstryxSegmentedControlProps<T>) {
  const sizeStyles = {
    sm: 'p-1 text-xs',
    md: 'p-1 text-xs',
  };

  const itemSizeStyles = {
    sm: 'px-2.5 py-1 gap-1.5',
    md: 'px-3.5 py-1.5 gap-1.5',
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`inline-flex items-center rounded-full bg-[#060c18]/70 backdrop-blur-md border border-white/10 font-sans select-none ${sizeStyles[size]} ${className}`}
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(option.value)}
            className={`inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 rounded-full transition-all duration-200 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              itemSizeStyles[size]
            } ${
              isSelected
                ? 'bg-cyan-500/20 text-cyan-100 border border-cyan-400/45 shadow-sm'
                : 'text-white/70 hover:text-white hover:bg-white/[0.06] border border-transparent'
            }`}
          >
            {option.icon && <span className="shrink-0">{option.icon}</span>}
            <span>{option.label}</span>
            {option.count !== undefined && (
              <span
                className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-full ${
                  isSelected ? 'bg-cyan-400/20 text-cyan-100' : 'text-white/60'
                }`}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
