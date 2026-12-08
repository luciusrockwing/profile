'use client';

import React, { useState, useRef } from 'react';
import {
  Download,
  Upload,
  RotateCcw,
  ShieldCheck,
  HardDrive,
  CheckCircle2,
  AlertTriangle,
  Server,
  Zap,
} from 'lucide-react';
import { OsintTarget } from '@/lib/osint-types';
import {
  computeTargetMetrics,
  MAX_DATABASE_BYTES,
  validateImportBatch,
} from '@/lib/osint-engine';
import { downloadTextFile } from '@/lib/browser-utils';
import { AstryxButton } from './astryx/Button';
import { AstryxCard, AstryxCardHeader, AstryxCardBody, AstryxCardFooter } from './astryx/Card';
import { AstryxModal } from './astryx/Modal';

interface DataManagementViewProps {
  targets: OsintTarget[];
  onImport: (newTargets: OsintTarget[]) => Promise<void>;
  onReset: () => Promise<void>;
}

export function DataManagementView({
  targets,
  onImport,
  onReset,
}: DataManagementViewProps) {
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [pendingImportTargets, setPendingImportTargets] = useState<OsintTarget[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const metrics = computeTargetMetrics(targets);
  const totalHandles = metrics.totalHandles;
  const totalCompanies = metrics.totalCompanies;
  const totalGroups = metrics.totalGroups;
  const jsonSizeKb = (metrics.payloadBytes / 1024).toFixed(2);

  const handleExportJson = () => {
    const jsonStr = JSON.stringify(targets, null, 2);
    downloadTextFile(
      jsonStr,
      `specter_osint_backup_${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
    setStatusMessage({
      type: 'success',
      text: `Successfully exported ${targets.length} target dossiers (${jsonSizeKb} KB).`,
    });
  };

  const executeImport = async (validatedTargets: OsintTarget[]) => {
    setIsImporting(true);
    try {
      await onImport(validatedTargets);
      setPendingImportTargets(null);
      setStatusMessage({
        type: 'success',
        text: `Successfully imported ${validatedTargets.length} target profiles into database.`,
      });
    } catch (err: unknown) {
      console.error('Import failed:', err instanceof Error ? err.message : 'Unknown error');
      setPendingImportTargets(null);
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to import database backup.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (file.size > MAX_DATABASE_BYTES) {
        throw new Error(
          `Import failed: File size (${(file.size / 1024).toFixed(1)} KB) exceeds the ${(MAX_DATABASE_BYTES / 1024).toFixed(0)} KB zero-blob limit.`
        );
      }

      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error('Import failed: File contains malformed JSON.');
      }

      const validation = validateImportBatch(parsed);
      if (!validation.valid) {
        throw new Error(validation.reason);
      }

      if (targets.length > 0) {
        setPendingImportTargets(validation.targets);
      } else {
        await executeImport(validation.targets);
      }
    } catch (err: unknown) {
      console.warn('Import validation rejected:', err instanceof Error ? err.message : 'Unknown error');
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Invalid JSON file format.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const triggerImport = () => {
    fileInputRef.current?.click();
  };

  const handleConfirmResetData = async () => {
    setIsResetting(true);
    try {
      await onReset();
      setShowResetModal(false);
      setStatusMessage({
        type: 'success',
        text: 'Database successfully re-seeded with factory intelligence profiles.',
      });
    } catch (err) {
      console.error('Reset error:', err instanceof Error ? err.message : 'Unknown error');
      setShowResetModal(false);
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to reset database.',
      });
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto w-full py-7 px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-2">
        <div className="space-y-1">
          <div className="font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
            Zero-Blob Repository
          </div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-white">
            Storage &amp; Backups
          </h1>
          <p className="font-sans text-sm text-white/75">
            Zero-binary server storage telemetry, portable JSON backups, and database re-seeding.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AstryxButton
            variant="outline"
            size="sm"
            icon={<Download className="w-4 h-4" strokeWidth={1.5} />}
            onClick={handleExportJson}
          >
            Export JSON
          </AstryxButton>

          <AstryxButton
            variant="secondary"
            size="sm"
            loading={isImporting}
            icon={<Upload className="w-4 h-4" strokeWidth={1.5} />}
            onClick={triggerImport}
          >
            Import Backup
          </AstryxButton>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json,application/json"
            className="hidden"
          />
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className={`p-3.5 rounded-2xl border backdrop-blur-xl font-sans text-xs flex items-center space-x-2 ${
            statusMessage.type === 'success'
              ? 'border-emerald-400/35 bg-emerald-500/18 text-emerald-100'
              : 'border-rose-400/35 bg-rose-500/18 text-rose-100'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" strokeWidth={1.5} />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-300" strokeWidth={1.5} />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Weather-Style Storage Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AstryxCard>
          <AstryxCardBody className="space-y-2">
            <div className="flex items-center justify-between text-white/60 font-sans text-[11px] uppercase tracking-wider font-semibold">
              <span>Total Dossiers</span>
              <HardDrive className="w-4 h-4 text-white/70" strokeWidth={1.5} />
            </div>
            <div className="text-4xl font-sans font-light text-white tabular-nums tracking-tight">
              {targets.length}
            </div>
            <p className="font-sans text-xs text-white/65">Profiles registered</p>
          </AstryxCardBody>
        </AstryxCard>

        <AstryxCard>
          <AstryxCardBody className="space-y-2">
            <div className="flex items-center justify-between text-white/60 font-sans text-[11px] uppercase tracking-wider font-semibold">
              <span>Handle Slots</span>
              <Zap className="w-4 h-4 text-white/70" strokeWidth={1.5} />
            </div>
            <div className="text-4xl font-sans font-light text-white tabular-nums tracking-tight">
              {totalHandles}
            </div>
            <p className="font-sans text-xs text-white/65">Direct social and web slots</p>
          </AstryxCardBody>
        </AstryxCard>

        <AstryxCard>
          <AstryxCardBody className="space-y-2">
            <div className="flex items-center justify-between text-white/60 font-sans text-[11px] uppercase tracking-wider font-semibold">
              <span>Organizations</span>
              <Server className="w-4 h-4 text-white/70" strokeWidth={1.5} />
            </div>
            <div className="text-4xl font-sans font-light text-white tabular-nums tracking-tight">
              {totalCompanies + totalGroups}
            </div>
            <p className="font-sans text-xs text-white/65">Companies and syndicates</p>
          </AstryxCardBody>
        </AstryxCard>

        <AstryxCard>
          <AstryxCardBody className="space-y-2">
            <div className="flex items-center justify-between text-white/60 font-sans text-[11px] uppercase tracking-wider font-semibold">
              <span>Payload Size</span>
              <ShieldCheck className="w-4 h-4 text-white/70" strokeWidth={1.5} />
            </div>
            <div className="text-4xl font-sans font-light text-white tabular-nums tracking-tight">
              {jsonSizeKb} <span className="text-base text-white/65 font-normal">KB</span>
            </div>
            <p className="font-sans text-xs text-emerald-300">Zero binary storage</p>
          </AstryxCardBody>
        </AstryxCard>
      </div>

      {/* Stacked Glass Architecture Card */}
      <AstryxCard>
        <AstryxCardHeader
          title="Zero-Storage Architecture"
          subtitle="How this self-hosted OSINT workspace preserves host resources and privacy"
        />
        <AstryxCardBody className="p-0">
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
            <div className="p-5 space-y-2">
              <h3 className="font-sans text-sm font-semibold text-white">
                1. No server photo storage
              </h3>
              <p className="font-sans text-xs text-white/75 leading-relaxed">
                When you input an avatar image link, the server only records the URL string in JSON. No binary blobs, file uploads, or object buckets exist on the host server.
              </p>
            </div>

            <div className="p-5 space-y-2">
              <h3 className="font-sans text-sm font-semibold text-white">
                2. Direct browser fetching
              </h3>
              <p className="font-sans text-xs text-white/75 leading-relaxed">
                Your browser loads images directly from source endpoints with{' '}
                <code className="font-mono text-cyan-300">referrerPolicy=&quot;no-referrer&quot;</code>, ensuring no HTTP referer headers leak back to the target host.
              </p>
            </div>

            <div className="p-5 space-y-2">
              <h3 className="font-sans text-sm font-semibold text-white">
                3. Lightweight portability
              </h3>
              <p className="font-sans text-xs text-white/75 leading-relaxed">
                Because profiles, handles, and linkages are stored strictly as normalized text, thousands of dossiers fit into a few hundred kilobytes for instant JSON export.
              </p>
            </div>
          </div>
        </AstryxCardBody>

        <AstryxCardFooter className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="font-sans text-xs text-white/70">
            Database store: <code className="font-mono text-cyan-300">data/targets.json</code>
          </span>

          <AstryxButton
            variant="destructive"
            size="sm"
            loading={isResetting}
            icon={<RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />}
            onClick={() => setShowResetModal(true)}
          >
            Reset DB to Seed Data
          </AstryxButton>
        </AstryxCardFooter>
      </AstryxCard>

      {/* Import Overwrite Confirmation Modal */}
      <AstryxModal
        isOpen={!!pendingImportTargets}
        onClose={() => !isImporting && setPendingImportTargets(null)}
        size="md"
        title="Confirm database import"
        subtitle="data/targets.json"
        footer={
          <div className="flex items-center justify-end space-x-2">
            <AstryxButton
              variant="outline"
              size="sm"
              disabled={isImporting}
              onClick={() => setPendingImportTargets(null)}
            >
              Cancel
            </AstryxButton>
            <AstryxButton
              variant="primary"
              size="sm"
              loading={isImporting}
              onClick={() => pendingImportTargets && executeImport(pendingImportTargets)}
            >
              Overwrite &amp; Import ({pendingImportTargets?.length ?? 0})
            </AstryxButton>
          </div>
        }
      >
        <div className="flex items-start space-x-3 font-sans text-sm text-white/80">
          <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" strokeWidth={1.5} />
          <p className="leading-relaxed">
            Importing{' '}
            <span className="font-mono text-white font-semibold tabular-nums">
              {pendingImportTargets?.length ?? 0}
            </span>{' '}
            validated target dossiers will replace your current{' '}
            <span className="font-mono text-white font-semibold tabular-nums">
              {targets.length}
            </span>{' '}
            stored profiles. Export a backup first if you need to preserve current records.
          </p>
        </div>
      </AstryxModal>

      {/* Reset Database Confirmation Modal */}
      <AstryxModal
        isOpen={showResetModal}
        onClose={() => !isResetting && setShowResetModal(false)}
        size="md"
        title="Confirm database reset"
        subtitle="data/targets.json"
        footer={
          <div className="flex items-center justify-end space-x-2">
            <AstryxButton
              variant="outline"
              size="sm"
              disabled={isResetting}
              onClick={() => setShowResetModal(false)}
            >
              Cancel
            </AstryxButton>
            <AstryxButton
              variant="destructive"
              size="sm"
              loading={isResetting}
              onClick={handleConfirmResetData}
            >
              Reset Database
            </AstryxButton>
          </div>
        }
      >
        <div className="flex items-start space-x-3 font-sans text-sm text-white/80">
          <AlertTriangle className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" strokeWidth={1.5} />
          <p className="leading-relaxed">
            Reset the investigation database to factory seed targets? All custom target profiles will be overwritten.
          </p>
        </div>
      </AstryxModal>
    </div>
  );
}
