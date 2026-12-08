'use client';

import React from 'react';

export function AstryxTable({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#060c18]/55 ${className}`}>
      <table className="w-full text-left font-sans text-xs divide-y divide-white/[0.08]">
        {children}
      </table>
    </div>
  );
}

export function AstryxTableHead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="bg-[#050a14]/70 text-white/60 font-semibold text-[11px] uppercase tracking-wider border-b border-white/[0.08]">
      {children}
    </thead>
  );
}

export const AstryxTableHeader = AstryxTableHead;

export function AstryxTableHeadCell({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th className={`py-2.5 px-3.5 text-white/60 font-semibold ${className}`}>
      {children}
    </th>
  );
}

export function AstryxTableBody({ children }: { children: React.ReactNode }) {
  return (
    <tbody className="divide-y divide-white/[0.08] bg-transparent">
      {children}
    </tbody>
  );
}

export function AstryxTableRow({
  children,
  className = '',
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <tr
      onClick={onClick}
      className={`hover:bg-white/[0.05] transition-colors duration-200 ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {children}
    </tr>
  );
}

export function AstryxTableCell({
  children,
  className = '',
  align = 'left',
}: {
  children: React.ReactNode;
  className?: string;
  align?: 'left' | 'center' | 'right';
}) {
  const alignClass =
    align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

  return (
    <td
      className={`py-2.5 px-3.5 text-white/90 tabular-nums ${alignClass} ${className}`}
    >
      {children}
    </td>
  );
}
