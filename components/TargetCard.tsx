'use client';

import React from 'react';
import {
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Edit2,
  Trash2,
} from 'lucide-react';
import { OsintTarget } from '@/lib/osint-types';
import { AstryxAvatar } from './astryx/Avatar';
import { AstryxButton } from './astryx/Button';
import { AstryxCard, AstryxCardBody, AstryxCardFooter } from './astryx/Card';
import { TargetPriorityBadge, TargetStatusBadge } from './TargetBadges';
import {
  formatPlatformUrl,
  getPlatformShortLabel,
  PLATFORM_REGISTRY,
} from '@/lib/osint-engine';

interface TargetCardProps {
  target: OsintTarget;
  onSelect: (target: OsintTarget) => void;
  onEdit: (target: OsintTarget) => void;
  onDelete: (id: string) => void;
}

const MAX_VISIBLE_HANDLES = 4;

export function TargetCard({
  target,
  onSelect,
  onEdit,
  onDelete,
}: TargetCardProps) {
  const categoryLabel =
    target.category.charAt(0).toUpperCase() + target.category.slice(1);
  const visibleHandles = target.handles.slice(0, MAX_VISIBLE_HANDLES);
  const hiddenHandleCount = Math.max(0, target.handles.length - MAX_VISIBLE_HANDLES);

  return (
    <AstryxCard hoverable className="flex flex-col justify-between group">
      <AstryxCardBody className="space-y-4">
        {/* Top Header Row: wrap long aliases cleanly without crushing */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start space-x-3 min-w-0 flex-1">
            <AstryxAvatar
              src={target.avatarUrl}
              alt={target.alias}
              category={target.category}
              status={target.status}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onSelect(target)}
                className="font-sans font-semibold text-white hover:text-cyan-300 cursor-pointer text-base text-left leading-snug break-words transition-colors duration-200"
                title="Click to view full dossier"
              >
                {target.alias}
              </button>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-xs">
                <span className="font-sans text-white/70 truncate">
                  {target.realName || 'Identity unconfirmed'}
                </span>
                <span className="text-white/35">·</span>
                <span className="font-sans text-white/60">{categoryLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <TargetStatusBadge status={target.status} />
            <TargetPriorityBadge priority={target.priority} />
          </div>
        </div>

        {/* Affiliations & Geography */}
        {(target.organization ||
          target.companies.length > 0 ||
          target.groups.length > 0 ||
          target.location) && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs border-t border-b border-white/[0.08] py-3">
            {target.organization && (
              <>
                <dt className="font-sans text-[11px] uppercase tracking-wide text-white/60">
                  Org
                </dt>
                <dd className="font-sans text-white font-medium truncate">
                  {target.organization}
                </dd>
              </>
            )}

            {target.companies.length > 0 && (
              <>
                <dt className="font-sans text-[11px] uppercase tracking-wide text-white/60">
                  Companies
                </dt>
                <dd className="font-sans text-white/85 truncate">
                  {target.companies.join(', ')}
                </dd>
              </>
            )}

            {target.groups.length > 0 && (
              <>
                <dt className="font-sans text-[11px] uppercase tracking-wide text-white/60">
                  Groups
                </dt>
                <dd className="font-sans text-white/85 truncate">
                  {target.groups.join(', ')}
                </dd>
              </>
            )}

            {target.location && (
              <>
                <dt className="font-sans text-[11px] uppercase tracking-wide text-white/60">
                  Location
                </dt>
                <dd className="font-sans text-white/85 truncate">
                  {target.location}
                </dd>
              </>
            )}
          </dl>
        )}

        {/* Identified Handle Slots */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-sans text-[11px] uppercase tracking-wider font-semibold text-white/60">
              Identified slots{' '}
              <span className="font-mono text-white/75 tabular-nums">
                ({target.handles.length})
              </span>
            </span>
            {target.relationships.length > 0 && (
              <span className="font-mono text-[11px] text-cyan-300 tabular-nums">
                {target.relationships.length}{' '}
                {target.relationships.length === 1 ? 'linked entity' : 'linked entities'}
              </span>
            )}
          </div>

          {target.handles.length === 0 ? (
            <p className="font-sans text-xs text-white/60">No slots recorded</p>
          ) : (
            <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#060c18]/55">
              {visibleHandles.map((h) => {
                const url = formatPlatformUrl(h.platform, h.value);
                const platformMeta = PLATFORM_REGISTRY[h.platform];
                const shortLabel = getPlatformShortLabel(h.platform, h.customLabel);
                return (
                  <div
                    key={h.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    title={`${platformMeta?.name || h.platform}: ${h.value} (${h.verified})`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] uppercase font-medium text-cyan-300 w-10 shrink-0">
                        {shortLabel}
                      </span>
                      <span className="font-mono text-white/95 truncate">
                        {h.value}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {h.verified === 'verified' ? (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-emerald-300"
                          strokeWidth={1.5}
                          aria-label="Verified handle"
                        />
                      ) : (
                        <AlertTriangle
                          className="w-3.5 h-3.5 text-amber-300"
                          strokeWidth={1.5}
                          aria-label={`Handle ${h.verified}`}
                        />
                      )}

                      {url && (
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-white/70 hover:text-cyan-300 transition-colors p-0.5"
                          title={`Open direct link: ${url}`}
                          aria-label={`Open ${shortLabel} link`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}

              {hiddenHandleCount > 0 && (
                <button
                  type="button"
                  onClick={() => onSelect(target)}
                  className="w-full px-3 py-2 text-left font-sans text-[11px] font-medium text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer"
                >
                  +{hiddenHandleCount} more slot{hiddenHandleCount === 1 ? '' : 's'} in dossier
                </button>
              )}
            </div>
          )}
        </div>

        {/* Inline Tags */}
        {target.tags.length > 0 && (
          <div className="flex flex-wrap gap-x-2.5 gap-y-1 pt-0.5 text-[11px] font-mono text-white/65">
            {target.tags.map((tag, idx) => (
              <span key={idx}>
                {tag.startsWith('#') ? tag : `#${tag}`}
              </span>
            ))}
          </div>
        )}
      </AstryxCardBody>

      {/* Card Actions Footer */}
      <AstryxCardFooter className="flex items-center justify-between pt-3 mt-1">
        <AstryxButton
          variant="secondary"
          size="sm"
          icon={<FileText className="w-3.5 h-3.5 text-white/75" strokeWidth={1.5} />}
          onClick={() => onSelect(target)}
          aria-label={`Inspect ${target.alias} Dossier`}
        >
          <span>Dossier</span>
        </AstryxButton>

        <div className="flex items-center space-x-1">
          <AstryxButton
            variant="ghost"
            size="sm"
            icon={<Edit2 className="w-3.5 h-3.5 text-white/70" strokeWidth={1.5} />}
            onClick={() => onEdit(target)}
            aria-label={`Edit ${target.alias}`}
          />
          <AstryxButton
            variant="ghost"
            size="sm"
            icon={<Trash2 className="w-3.5 h-3.5 text-white/70 hover:text-rose-300" strokeWidth={1.5} />}
            onClick={() => onDelete(target.id)}
            aria-label={`Delete ${target.alias}`}
          />
        </div>
      </AstryxCardFooter>
    </AstryxCard>
  );
}
