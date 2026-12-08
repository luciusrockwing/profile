'use client';

import React from 'react';

export type AstryxBadgeColor = 'emerald' | 'cyan' | 'amber' | 'rose' | 'slate' | 'purple';
export type AstryxBadgeVariant = 'hairline' | 'subtle' | 'unboxed';

export interface AstryxBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: AstryxBadgeVariant | AstryxBadgeColor;
  color?: AstryxBadgeColor;
  styleType?: AstryxBadgeVariant;
  hasDot?: boolean;
  dot?: boolean;
}

export function AstryxBadge({
  children,
  variant,
  color,
  styleType,
  hasDot,
  dot,
  className = '',
  ...props
}: AstryxBadgeProps) {
  let resolvedColor: AstryxBadgeColor = 'slate';
  let resolvedStyle: AstryxBadgeVariant = 'hairline';

  if (color) {
    resolvedColor = color;
  } else if (
    variant === 'emerald' ||
    variant === 'cyan' ||
    variant === 'amber' ||
    variant === 'rose' ||
    variant === 'slate' ||
    variant === 'purple'
  ) {
    resolvedColor = variant;
  }

  if (styleType) {
    resolvedStyle = styleType;
  } else if (
    variant === 'hairline' ||
    variant === 'subtle' ||
    variant === 'unboxed'
  ) {
    resolvedStyle = variant;
  }

  const showDot = hasDot || dot;

  const dotColors: Record<AstryxBadgeColor, string> = {
    emerald: 'bg-emerald-400',
    cyan: 'bg-cyan-400',
    amber: 'bg-amber-400',
    rose: 'bg-rose-400',
    slate: 'bg-white/60',
    purple: 'bg-purple-400',
  };

  const styleTypeClasses: Record<AstryxBadgeVariant, Record<AstryxBadgeColor, string>> = {
    hairline: {
      emerald: 'bg-emerald-500/18 text-emerald-100 border border-emerald-400/35',
      cyan: 'bg-cyan-500/18 text-cyan-100 border border-cyan-400/35',
      amber: 'bg-amber-500/18 text-amber-100 border border-amber-400/35',
      rose: 'bg-rose-500/20 text-rose-100 border border-rose-400/35',
      slate: 'bg-[#0e172a]/80 text-white/85 border border-white/12',
      purple: 'bg-purple-500/18 text-purple-100 border border-purple-400/35',
    },
    subtle: {
      emerald: 'bg-emerald-500/15 text-emerald-200',
      cyan: 'bg-cyan-500/15 text-cyan-200',
      amber: 'bg-amber-500/15 text-amber-200',
      rose: 'bg-rose-500/18 text-rose-200',
      slate: 'bg-[#0e172a]/70 text-white/80',
      purple: 'bg-purple-500/15 text-purple-200',
    },
    unboxed: {
      emerald: 'text-emerald-300 bg-transparent p-0',
      cyan: 'text-cyan-300 bg-transparent p-0',
      amber: 'text-amber-300 bg-transparent p-0',
      rose: 'text-rose-300 bg-transparent p-0',
      slate: 'text-white/65 bg-transparent p-0',
      purple: 'text-purple-300 bg-transparent p-0',
    },
  };

  const padClass = resolvedStyle === 'unboxed' ? '' : 'px-2.5 py-0.5 rounded-full text-[11px]';

  return (
    <span
      className={`inline-flex items-center font-sans font-medium whitespace-nowrap select-none ${padClass} ${styleTypeClasses[resolvedStyle][resolvedColor]} ${className}`}
      {...props}
    >
      {showDot && (
        <span
          className={`w-1.5 h-1.5 rounded-full mr-1.5 shrink-0 ${dotColors[resolvedColor]}`}
          aria-hidden="true"
        />
      )}
      <span>{children}</span>
    </span>
  );
}
