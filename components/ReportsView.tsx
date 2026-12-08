'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Check, FileDown, Lock } from 'lucide-react';
import { OsintTarget } from '@/lib/osint-types';
import { generateDossierReport, generateForensicChecksum } from '@/lib/osint-engine';
import { copyToClipboard, downloadTextFile } from '@/lib/browser-utils';
import { AstryxButton } from './astryx/Button';
import { AstryxSelect } from './astryx/Select';
import { AstryxCard, AstryxCardHeader, AstryxCardBody, AstryxCardFooter } from './astryx/Card';
import { TargetPriorityBadge, TargetStatusBadge } from './TargetBadges';

interface ReportsViewProps {
  targets: OsintTarget[];
  onSelectTarget: (target: OsintTarget) => void;
}

export function ReportsView({ targets, onSelectTarget }: ReportsViewProps) {
  const [selectedTargetId, setSelectedTargetId] = useState<string>(targets[0]?.id || '');
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const selectedTarget = useMemo(() => {
    return targets.find((t) => t.id === selectedTargetId) || targets[0] || null;
  }, [targets, selectedTargetId]);

  const reportText = useMemo(() => {
    if (!selectedTarget) return 'No targets currently recorded.';
    return generateDossierReport(selectedTarget);
  }, [selectedTarget]);

  const checksum = useMemo(() => {
    if (!selectedTarget) return '';
    return generateForensicChecksum(selectedTarget);
  }, [selectedTarget]);

  const handleCopy = async () => {
    if (await copyToClipboard(reportText)) {
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (!selectedTarget) return;
    const safeAlias = selectedTarget.alias.toUpperCase().replace(/[^A-Z0-9]/g, '_');
    downloadTextFile(
      reportText,
      `OSINT_REPORT_${safeAlias}_${new Date().toISOString().slice(0, 10)}.txt`
    );
  };

  return (
    <div className="max-w-7xl mx-auto w-full py-7 px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-2">
        <div className="space-y-1">
          <div className="font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
            Audit Export
          </div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-white">
            Forensic Reports
          </h1>
          <p className="font-sans text-sm text-white/75">
            Generate deterministic, SHA-256 verified intelligence briefs from stored dossiers.
          </p>
        </div>

        <div className="w-full sm:w-80">
          <AstryxSelect
            aria-label="Select target for report"
            value={selectedTarget?.id || ''}
            onChange={(e) => setSelectedTargetId(e.target.value)}
            options={targets.map((t) => ({
              value: t.id,
              label: `${t.alias} (${t.category} · ${t.status})`,
            }))}
          />
        </div>
      </div>

      {selectedTarget ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div>
            <AstryxCard>
              <AstryxCardHeader
                title="Target Summary"
                subtitle={selectedTarget.alias}
              />
              <AstryxCardBody className="space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                  <span className="font-sans text-white/60">Legal name</span>
                  <span className="font-sans text-white font-medium text-right">
                    {selectedTarget.realName || 'Unconfirmed'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                  <span className="font-sans text-white/60">Category</span>
                  <span className="font-sans text-white/90 capitalize">
                    {selectedTarget.category}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                  <span className="font-sans text-white/60">Status</span>
                  <TargetStatusBadge status={selectedTarget.status} />
                </div>
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                  <span className="font-sans text-white/60">Priority</span>
                  <TargetPriorityBadge priority={selectedTarget.priority} />
                </div>
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                  <span className="font-sans text-white/60">Handle slots</span>
                  <span className="font-mono text-cyan-300 font-semibold tabular-nums">
                    {selectedTarget.handles.length}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-2.5">
                  <span className="font-sans text-white/60 shrink-0">Organization</span>
                  <span className="font-sans text-white/90 text-right truncate">
                    {selectedTarget.organization || 'None'}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="font-sans text-white/60 shrink-0">Companies</span>
                  <span className="font-sans text-white/90 text-right">
                    {selectedTarget.companies.length > 0
                      ? selectedTarget.companies.join(', ')
                      : 'None'}
                  </span>
                </div>

                <div className="pt-3 mt-2 border-t border-white/[0.08] space-y-1.5">
                  <div className="flex items-center space-x-1.5 font-sans text-[11px] uppercase tracking-wider font-semibold text-white/60">
                    <Lock className="w-3.5 h-3.5 text-cyan-300" strokeWidth={1.5} />
                    <span>Audit Checksum (SHA-256)</span>
                  </div>
                  <p className="font-mono text-[11px] text-white/75 break-all select-all leading-relaxed">
                    {checksum}
                  </p>
                </div>
              </AstryxCardBody>

              <AstryxCardFooter>
                <AstryxButton
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => onSelectTarget(selectedTarget)}
                >
                  Open Full Interactive Dossier
                </AstryxButton>
              </AstryxCardFooter>
            </AstryxCard>
          </div>

          <div className="lg:col-span-2 min-w-0">
            <AstryxCard>
              <AstryxCardHeader
                title="Dossier Audit Brief"
                subtitle="Deterministic plain-text format suitable for offline archival"
                action={
                  <div className="flex items-center space-x-2">
                    <AstryxButton
                      variant="outline"
                      size="sm"
                      icon={
                        copied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300" strokeWidth={1.5} />
                        ) : (
                          <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                        )
                      }
                      onClick={handleCopy}
                    >
                      {copied ? 'Copied' : 'Copy'}
                    </AstryxButton>
                    <AstryxButton
                      variant="primary"
                      size="sm"
                      icon={<FileDown className="w-3.5 h-3.5" strokeWidth={1.75} />}
                      onClick={handleDownload}
                    >
                      Download .TXT
                    </AstryxButton>
                  </div>
                }
              />
              <AstryxCardBody className="p-0">
                <pre className="p-5 bg-[#03060c]/75 font-mono text-xs text-white/90 whitespace-pre-wrap break-words overflow-x-auto max-h-[600px] leading-relaxed rounded-b-[20px]">
                  {reportText}
                </pre>
              </AstryxCardBody>
            </AstryxCard>
          </div>
        </div>
      ) : (
        <div className="p-12 text-center rounded-[20px] bg-[#0b1426]/70 backdrop-blur-xl border border-white/10 font-sans text-sm text-white/75">
          No target profiles available to generate reports.
        </div>
      )}
    </div>
  );
}
