'use client';

import React from 'react';
import { HandleVerification, TargetPriority, TargetStatus } from '@/lib/osint-types';
import {
  STATUS_BADGE_CONFIG,
  VERIFICATION_BADGE_CONFIG,
} from '@/lib/osint-engine';
import { AstryxBadge } from './astryx/Badge';

const toTitleLabel = (raw: string) =>
  raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();

export function TargetStatusBadge({ status }: { status: TargetStatus }) {
  const cfg = STATUS_BADGE_CONFIG[status] ?? {
    label: String(status),
    color: 'slate' as const,
    variant: 'hairline' as const,
    dot: false,
  };

  return (
    <AstryxBadge variant={cfg.variant} color={cfg.color} dot={cfg.dot}>
      {toTitleLabel(cfg.label)}
    </AstryxBadge>
  );
}

export function TargetPriorityBadge({
  priority,
  prefix = false,
}: {
  priority: TargetPriority;
  prefix?: boolean;
}) {
  const colorMap: Record<TargetPriority, 'rose' | 'amber' | 'slate'> = {
    critical: 'rose',
    high: 'amber',
    medium: 'slate',
    low: 'slate',
  };
  const labelMap: Record<TargetPriority, string> = {
    critical: 'P1 Critical',
    high: 'P2 High',
    medium: 'P3 Medium',
    low: 'P4 Low',
  };

  return (
    <AstryxBadge
      variant="unboxed"
      color={colorMap[priority] ?? 'slate'}
      className="text-[11px] font-mono tabular-nums"
    >
      {prefix ? `Priority: ${labelMap[priority] ?? toTitleLabel(priority)}` : labelMap[priority] ?? toTitleLabel(priority)}
    </AstryxBadge>
  );
}

export function HandleVerificationBadge({ verified }: { verified: HandleVerification }) {
  const cfg = VERIFICATION_BADGE_CONFIG[verified] ?? VERIFICATION_BADGE_CONFIG.suspected;

  return (
    <AstryxBadge variant={cfg.variant} color={cfg.color} dot={cfg.dot}>
      {toTitleLabel(cfg.label)}
    </AstryxBadge>
  );
}
