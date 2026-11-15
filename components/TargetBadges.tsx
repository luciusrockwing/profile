'use client';

import React from 'react';
import { HandleVerification, TargetPriority, TargetStatus } from '@/lib/osint-types';
import {
  PRIORITY_BADGE_CONFIG,
  STATUS_BADGE_CONFIG,
  VERIFICATION_BADGE_CONFIG,
} from '@/lib/osint-engine';
import { AstryxBadge } from './astryx/Badge';

export function TargetStatusBadge({ status }: { status: TargetStatus }) {
  const cfg = STATUS_BADGE_CONFIG[status] ?? {
    label: String(status).toUpperCase(),
    color: 'slate' as const,
    variant: 'hairline' as const,
    dot: false,
  };

  return (
    <AstryxBadge variant={cfg.variant} color={cfg.color} dot={cfg.dot}>
      {cfg.label}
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
  const cfg = PRIORITY_BADGE_CONFIG[priority] ?? {
    label: String(priority).toUpperCase(),
    color: 'slate' as const,
    variant: 'subtle' as const,
  };

  return (
    <AstryxBadge variant={cfg.variant} color={cfg.color}>
      {prefix ? `PRIORITY: ${priority.toUpperCase()}` : cfg.label}
    </AstryxBadge>
  );
}

export function HandleVerificationBadge({ verified }: { verified: HandleVerification }) {
  const cfg = VERIFICATION_BADGE_CONFIG[verified] ?? VERIFICATION_BADGE_CONFIG.suspected;

  return (
    <AstryxBadge variant={cfg.variant} color={cfg.color} dot={cfg.dot}>
      {cfg.label}
    </AstryxBadge>
  );
}
