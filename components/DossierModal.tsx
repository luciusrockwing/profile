'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  Copy,
  Check,
  FileDown,
  Edit2,
  Lock,
  Building2,
  MapPin,
  Clock,
  Shield,
} from 'lucide-react';
import { OsintTarget } from '@/lib/osint-types';
import { AstryxAvatar } from './astryx/Avatar';
import { AstryxButton } from './astryx/Button';
import { AstryxModal } from './astryx/Modal';
import {
  AstryxTable,
  AstryxTableHeader,
  AstryxTableBody,
  AstryxTableRow,
  AstryxTableCell,
  AstryxTableHeadCell,
} from './astryx/Table';
import {
  HandleVerificationBadge,
  TargetPriorityBadge,
  TargetStatusBadge,
} from './TargetBadges';
import {
  formatPlatformUrl,
  generateForensicChecksum,
  generateDossierReport,
  PLATFORM_REGISTRY,
} from '@/lib/osint-engine';
import { copyToClipboard, downloadTextFile } from '@/lib/browser-utils';

interface DossierModalProps {
  target: OsintTarget | null;
  onClose: () => void;
  onEdit: (target: OsintTarget) => void;
}

export function DossierModal({ target, onClose, onEdit }: DossierModalProps) {
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const timersRef = useRef<{ hash?: ReturnType<typeof setTimeout>; report?: ReturnType<typeof setTimeout> }>({});

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      if (timers.hash) clearTimeout(timers.hash);
      if (timers.report) clearTimeout(timers.report);
    };
  }, []);

  const activeTarget = target;

  const checksum = useMemo(
    () => (activeTarget ? generateForensicChecksum(activeTarget) : ''),
    [activeTarget]
  );

  const handleCopyChecksum = async () => {
    if (!checksum) return;
    if (await copyToClipboard(checksum)) {
      setCopiedHash(true);
      if (timersRef.current.hash) clearTimeout(timersRef.current.hash);
      timersRef.current.hash = setTimeout(() => setCopiedHash(false), 2000);
    }
  };

  const handleCopyFullReport = async () => {
    if (!activeTarget) return;
    const report = generateDossierReport(activeTarget);
    if (await copyToClipboard(report)) {
      setCopiedReport(true);
      if (timersRef.current.report) clearTimeout(timersRef.current.report);
      timersRef.current.report = setTimeout(() => setCopiedReport(false), 2000);
    }
  };

  const handleDownloadReport = () => {
    if (!activeTarget) return;
    const report = generateDossierReport(activeTarget);
    const safeAlias = activeTarget.alias.toUpperCase().replace(/[^A-Z0-9]/g, '_');
    downloadTextFile(report, `DOSSIER_${safeAlias}.txt`);
  };

  return (
    <AstryxModal
      isOpen={Boolean(target)}
      onClose={onClose}
      size="4xl"
      title={activeTarget?.alias || 'Dossier'}
      subtitle={
        activeTarget ? `${activeTarget.id} · Direct-link intelligence record` : undefined
      }
      footer={
        activeTarget ? (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 w-full">
            <div className="flex items-center space-x-2 text-xs text-white/70">
              <Lock className="w-3.5 h-3.5 text-cyan-300 shrink-0" strokeWidth={1.5} />
              <span className="font-sans">SHA-256:</span>
              <button
                type="button"
                onClick={handleCopyChecksum}
                className="text-cyan-300 hover:text-cyan-200 font-mono text-[11px] underline flex items-center space-x-1 cursor-pointer"
                title="Click to copy checksum fingerprint"
              >
                <span>{checksum.slice(0, 16)}…</span>
                {copiedHash ? (
                  <Check className="w-3 h-3 text-emerald-300" strokeWidth={1.5} />
                ) : (
                  <Copy className="w-3 h-3" strokeWidth={1.5} />
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <AstryxButton
                variant="outline"
                size="sm"
                icon={
                  copiedReport ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300" strokeWidth={1.5} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                  )
                }
                onClick={handleCopyFullReport}
              >
                {copiedReport ? 'Copied' : 'Copy Plaintext'}
              </AstryxButton>

              <AstryxButton
                variant="secondary"
                size="sm"
                icon={<FileDown className="w-3.5 h-3.5" strokeWidth={1.5} />}
                onClick={handleDownloadReport}
              >
                Download TXT
              </AstryxButton>

              <AstryxButton
                variant="primary"
                size="sm"
                icon={<Edit2 className="w-3.5 h-3.5" strokeWidth={1.75} />}
                onClick={() => onEdit(activeTarget)}
              >
                Edit Dossier
              </AstryxButton>
            </div>
          </div>
        ) : undefined
      }
    >
      {activeTarget && (
        <div className="space-y-6">
          {/* Top Profile Summary */}
          <div className="flex flex-col md:flex-row gap-5 items-start">
            <AstryxAvatar
              src={activeTarget.avatarUrl}
              alt={activeTarget.alias}
              category={activeTarget.category}
              status={activeTarget.status}
              size="xl"
            />

            <div className="flex-1 min-w-0 w-full space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-sans text-2xl font-semibold text-white tracking-tight break-words">
                  {activeTarget.alias}
                </h2>
                <span className="font-sans text-xs text-white/65 capitalize">
                  {activeTarget.category}
                </span>
                <TargetStatusBadge status={activeTarget.status} />
                <TargetPriorityBadge priority={activeTarget.priority} prefix />
              </div>

              {activeTarget.realName ? (
                <p className="font-sans text-sm text-white/80 flex flex-wrap items-baseline gap-x-1.5">
                  <span className="text-white/60">Real identity:</span>
                  <span className="text-white font-medium">{activeTarget.realName}</span>
                </p>
              ) : (
                <p className="font-sans text-xs text-white/60">
                  Legal identity unconfirmed
                </p>
              )}

              {activeTarget.avatarUrl && (
                <div className="flex items-center gap-1.5 min-w-0 pt-0.5 text-xs">
                  <span className="font-sans text-white/60 shrink-0">Avatar URL:</span>
                  <a
                    href={activeTarget.avatarUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="font-mono text-[11px] text-cyan-300 hover:underline truncate min-w-0"
                  >
                    {activeTarget.avatarUrl}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Weather-Style 2-Column Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#060c18]/65 border border-white/[0.08] p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
                <Lock className="w-3.5 h-3.5 text-white/70" strokeWidth={1.5} />
                <span>Forensic Checksum</span>
              </div>
              <button
                type="button"
                onClick={handleCopyChecksum}
                className="font-mono text-xs text-cyan-300 hover:text-cyan-200 break-all text-left cursor-pointer block"
                title="Copy full SHA-256 fingerprint"
              >
                {checksum.slice(0, 32)}…
              </button>
              <p className="font-sans text-[11px] text-white/60">
                {copiedHash ? 'Copied to clipboard' : 'Deterministic SHA-256 digest'}
              </p>
            </div>

            <div className="rounded-2xl bg-[#060c18]/65 border border-white/[0.08] p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
                <Clock className="w-3.5 h-3.5 text-white/70" strokeWidth={1.5} />
                <span>Record Timestamps</span>
              </div>
              <div className="font-mono text-xs text-white tabular-nums">
                Updated {new Date(activeTarget.updatedAt).toLocaleDateString()}
              </div>
              <p className="font-mono text-[11px] text-white/60 tabular-nums">
                Created {new Date(activeTarget.createdAt).toLocaleDateString()} · {activeTarget.handles.length} slots
              </p>
            </div>

            <div className="rounded-2xl bg-[#060c18]/65 border border-white/[0.08] p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
                <Building2 className="w-3.5 h-3.5 text-white/70" strokeWidth={1.5} />
                <span>Primary Organization</span>
              </div>
              <div className="font-sans text-sm font-medium text-white truncate">
                {activeTarget.organization || 'None declared'}
              </div>
              <p className="font-sans text-[11px] text-white/65 truncate">
                {activeTarget.companies.length > 0
                  ? activeTarget.companies.join(', ')
                  : 'No associated companies'}
              </p>
            </div>

            <div className="rounded-2xl bg-[#060c18]/65 border border-white/[0.08] p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
                <MapPin className="w-3.5 h-3.5 text-white/70" strokeWidth={1.5} />
                <span>Jurisdiction &amp; Groups</span>
              </div>
              <div className="font-sans text-sm font-medium text-white truncate">
                {activeTarget.location || 'Unknown'}
              </div>
              <p className="font-sans text-[11px] text-white/65 truncate">
                {activeTarget.groups.length > 0
                  ? activeTarget.groups.join(', ')
                  : 'No affiliated groups'}
              </p>
            </div>
          </div>

          {/* Classification Tags */}
          <div className="rounded-2xl bg-[#060c18]/55 border border-white/[0.08] p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
              <Shield className="w-3.5 h-3.5 text-white/70" strokeWidth={1.5} />
              <span>Classification Tags</span>
            </div>
            {activeTarget.tags.length > 0 ? (
              <div className="flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-xs text-cyan-200">
                {activeTarget.tags.map((tag, idx) => (
                  <span key={idx}>
                    {tag.startsWith('#') ? tag : `#${tag}`}
                  </span>
                ))}
              </div>
            ) : (
              <p className="font-sans text-xs text-white/60">
                No classifier tags assigned.
              </p>
            )}
          </div>

          {/* Identified Handle Slots Table */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <h4 className="font-sans text-[11px] font-semibold text-white/60 uppercase tracking-wider">
                Identified Handle Slots ({activeTarget.handles.length})
              </h4>
              <span className="font-sans text-xs text-white/60">Direct external endpoints</span>
            </div>

            {activeTarget.handles.length === 0 ? (
              <p className="font-sans text-xs text-white/60 py-2">
                No handle slots recorded for this entity.
              </p>
            ) : (
              <AstryxTable>
                <AstryxTableHeader>
                  <AstryxTableRow>
                    <AstryxTableHeadCell>Platform</AstryxTableHeadCell>
                    <AstryxTableHeadCell>Handle / Identifier</AstryxTableHeadCell>
                    <AstryxTableHeadCell>Verification</AstryxTableHeadCell>
                    <AstryxTableHeadCell className="text-right">Action</AstryxTableHeadCell>
                  </AstryxTableRow>
                </AstryxTableHeader>
                <AstryxTableBody>
                  {activeTarget.handles.map((slot) => {
                    const url = formatPlatformUrl(slot.platform, slot.value);
                    const platformMeta = PLATFORM_REGISTRY[slot.platform];
                    return (
                      <AstryxTableRow key={slot.id}>
                        <AstryxTableCell className="font-sans text-cyan-300 font-medium">
                          {platformMeta?.name || slot.platform}
                        </AstryxTableCell>
                        <AstryxTableCell className="font-mono text-white font-medium">
                          {slot.value}
                        </AstryxTableCell>
                        <AstryxTableCell>
                          <HandleVerificationBadge verified={slot.verified} />
                        </AstryxTableCell>
                        <AstryxTableCell className="text-right">
                          {url ? (
                            <a
                              href={url}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex items-center space-x-1 font-sans text-xs font-medium text-cyan-300 hover:text-cyan-200 underline"
                            >
                              <span>Open URL</span>
                              <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                            </a>
                          ) : (
                            <span className="font-sans text-xs text-white/60">No direct URL</span>
                          )}
                        </AstryxTableCell>
                      </AstryxTableRow>
                    );
                  })}
                </AstryxTableBody>
              </AstryxTable>
            )}
          </div>

          {/* Relationships & Timeline */}
          {(activeTarget.relationships.length > 0 || activeTarget.timeline.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#060c18]/55 border border-white/[0.08] p-4 space-y-3">
                <h4 className="font-sans text-[11px] font-semibold text-white/60 uppercase tracking-wider">
                  Entity Relationships ({activeTarget.relationships.length})
                </h4>
                {activeTarget.relationships.length === 0 ? (
                  <p className="font-sans text-xs text-white/60">
                    No inter-target connections linked.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.08] text-xs">
                    {activeTarget.relationships.map((rel) => (
                      <div key={rel.id} className="py-2 first:pt-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-sans text-white font-medium truncate">
                            {rel.targetName}
                          </span>
                          <span className="font-mono text-[11px] text-cyan-300 capitalize shrink-0">
                            {rel.relationshipType.replace(/_/g, ' ')}
                          </span>
                        </div>
                        {rel.notes && <p className="font-sans text-white/70 mt-1">{rel.notes}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-[#060c18]/55 border border-white/[0.08] p-4 space-y-3">
                <h4 className="font-sans text-[11px] font-semibold text-white/60 uppercase tracking-wider">
                  Chronology &amp; Timeline ({activeTarget.timeline.length})
                </h4>
                {activeTarget.timeline.length === 0 ? (
                  <p className="font-sans text-xs text-white/60">
                    No timeline entries recorded.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.08] text-xs">
                    {activeTarget.timeline.map((item) => (
                      <div key={item.id} className="py-2 first:pt-0">
                        <div className="font-mono text-[11px] text-amber-200">{item.date}</div>
                        <div className="font-sans text-white/90 mt-0.5">{item.event}</div>
                        {item.source && (
                          <div className="font-sans text-[11px] text-white/60 mt-0.5">
                            Source: {item.source}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Notes & Intelligence Summary */}
          <div className="rounded-2xl bg-[#060c18]/55 border border-white/[0.08] p-4 space-y-2">
            <h4 className="font-sans text-[11px] font-semibold text-white/60 uppercase tracking-wider">
              Investigative Notes
            </h4>
            <p className="font-sans text-sm text-white/85 whitespace-pre-wrap leading-relaxed">
              {activeTarget.notes || 'No investigative notes recorded.'}
            </p>
          </div>
        </div>
      )}
    </AstryxModal>
  );
}
