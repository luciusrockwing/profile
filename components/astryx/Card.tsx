'use client';

import React from 'react';

export interface AstryxCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'subtle' | 'interactive';
  hoverable?: boolean;
}

export function AstryxCard({
  children,
  variant = 'default',
  hoverable = false,
  className = '',
  ...props
}: AstryxCardProps) {
  const isInteractive = hoverable || variant === 'interactive';

  const variantStyles = {
    default:
      'bg-[#0b1426]/70 backdrop-blur-xl border border-white/10 text-slate-50 shadow-[0_10px_34px_rgba(0,0,0,0.42)]',
    elevated:
      'bg-[#0f1a30]/82 backdrop-blur-2xl border border-white/12 text-slate-50 shadow-[0_14px_44px_rgba(0,0,0,0.52)]',
    subtle:
      'bg-[#080f1e]/60 backdrop-blur-lg border border-white/[0.08] text-slate-100',
    interactive:
      'bg-[#0b1426]/70 backdrop-blur-xl border border-white/10 hover:bg-[#101c34]/78 hover:border-cyan-400/45 transition-all duration-200 ease-out text-slate-50 shadow-[0_10px_34px_rgba(0,0,0,0.42)]',
  };

  const activeVariant = isInteractive ? 'interactive' : variant;

  return (
    <div
      className={`rounded-[20px] ${variantStyles[activeVariant]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export interface AstryxCardHeaderProps {
  children?: React.ReactNode;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}

export function AstryxCardHeader({
  children,
  title,
  subtitle,
  action,
  className = '',
}: AstryxCardHeaderProps) {
  if (title || subtitle || action) {
    return (
      <div
        className={`px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3 ${className}`}
      >
        <div className="min-w-0">
          {title && (
            <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60 truncate">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="font-sans text-sm font-medium text-white mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
        {children}
      </div>
    );
  }

  return (
    <div
      className={`px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between ${className}`}
    >
      {children}
    </div>
  );
}

export function AstryxCardBody({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}

export function AstryxCardFooter({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`px-5 py-3.5 border-t border-white/[0.08] flex items-center justify-between bg-[#050912]/40 rounded-b-[20px] ${className}`}
    >
      {children}
    </div>
  );
}
