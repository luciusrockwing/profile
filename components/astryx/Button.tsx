'use client';

import React, { forwardRef } from 'react';
import { FOCUS_RING } from './tokens';

export interface AstryxButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'destructive' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const AstryxButton = forwardRef<HTMLButtonElement, AstryxButtonProps>(
  (
    {
      children,
      variant = 'secondary',
      size = 'md',
      isLoading = false,
      loading = false,
      icon,
      leftIcon,
      rightIcon,
      className = '',
      disabled,
      ...props
    },
    ref
  ) => {
    const isBusy = isLoading || loading;
    const resolvedLeftIcon = icon || leftIcon;

    const variantStyles = {
      primary:
        'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold border border-cyan-300/40 active:scale-[0.99]',
      secondary:
        'bg-[#111d34]/75 hover:bg-[#182744]/85 text-white font-medium border border-white/12 backdrop-blur-md active:scale-[0.99]',
      destructive:
        'bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 font-medium border border-rose-400/35 backdrop-blur-md active:scale-[0.99]',
      ghost:
        'bg-transparent hover:bg-white/[0.07] text-white/75 hover:text-white font-medium border border-transparent',
      outline:
        'bg-[#091122]/60 hover:bg-cyan-500/15 text-cyan-300 font-medium border border-cyan-400/30 hover:border-cyan-300/55 backdrop-blur-md active:scale-[0.99]',
    };

    const sizeStyles = {
      sm: 'text-xs px-3 py-1.5 min-h-[34px] gap-1.5 rounded-xl',
      md: 'text-xs px-4 py-2 min-h-[38px] gap-2 rounded-xl',
      lg: 'text-sm px-5 py-2.5 min-h-[42px] gap-2 rounded-2xl font-semibold',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isBusy}
        className={`inline-flex items-center justify-center font-sans whitespace-nowrap shrink-0 transition-all duration-200 ease-out select-none cursor-pointer disabled:opacity-50 disabled:pointer-events-none ${variantStyles[variant]} ${sizeStyles[size]} ${FOCUS_RING} ${className}`}
        {...props}
      >
        {isBusy ? (
          <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
        ) : (
          resolvedLeftIcon && <span className="shrink-0">{resolvedLeftIcon}</span>
        )}
        {children ? <span>{children}</span> : null}
        {!isBusy && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

AstryxButton.displayName = 'AstryxButton';
