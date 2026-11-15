'use client';

import React, { useState, useMemo } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Navbar, ActiveTab } from '@/components/Navbar';
import { EntityGraphView } from '@/components/EntityGraphView';
import { ProfilesDashboard } from '@/components/ProfilesDashboard';
import { TargetForm } from '@/components/TargetForm';
import { DossierModal } from '@/components/DossierModal';
import { ReportsView } from '@/components/ReportsView';
import { DataManagementView } from '@/components/DataManagementView';
import { AstryxModal } from '@/components/astryx/Modal';
import { AstryxButton } from '@/components/astryx/Button';
import { OsintTarget } from '@/lib/osint-types';
import { computeTargetMetrics } from '@/lib/osint-engine';
import { useTargetsManager } from '@/hooks/useTargetsManager';

export default function Home() {
  const {
    targets,
    actionError,
    setActionError,
    persistTarget,
    deleteTarget,
    resetDatabase,
    importDatabase,
  } = useTargetsManager();

  const [activeTab, setActiveTab] = useState<ActiveTab>('graph');
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [editingTargetId, setEditingTargetId] = useState<string | null>(null);
  const [deleteCandidateId, setDeleteCandidateId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Derive live objects from canonical targets array to prevent stale snapshots
  const selectedTarget = useMemo(
    () => (selectedTargetId ? targets.find((t) => t.id === selectedTargetId) || null : null),
    [targets, selectedTargetId]
  );

  const editingTarget = useMemo(
    () => (editingTargetId ? targets.find((t) => t.id === editingTargetId) || null : null),
    [targets, editingTargetId]
  );

  const deleteCandidate = useMemo(
    () => (deleteCandidateId ? targets.find((t) => t.id === deleteCandidateId) || null : null),
    [targets, deleteCandidateId]
  );

  const metrics = useMemo(() => computeTargetMetrics(targets), [targets]);

  const handleSaveTarget = async (target: OsintTarget) => {
    await persistTarget(target);
    setEditingTargetId(null);
    setActiveTab('profiles');
  };

  const handleUpdateTargetInPlace = async (target: OsintTarget) => {
    await persistTarget(target);
  };

  const handleConfirmDeleteTarget = async () => {
    if (!deleteCandidateId) return;
    const id = deleteCandidateId;
    setIsDeleting(true);

    try {
      await deleteTarget(id);
      if (selectedTargetId === id) setSelectedTargetId(null);
      if (editingTargetId === id) setEditingTargetId(null);
      setDeleteCandidateId(null);
    } catch (err) {
      console.error('Delete error:', err instanceof Error ? err.message : 'Unknown error');
      setActionError(err instanceof Error ? err.message : 'Failed to delete target profile.');
      setDeleteCandidateId(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleResetDatabase = async () => {
    await resetDatabase();
    setSelectedTargetId(null);
    setEditingTargetId(null);
  };

  const handleImportDatabase = async (newTargets: OsintTarget[]) => {
    await importDatabase(newTargets);
    setSelectedTargetId(null);
    setEditingTargetId(null);
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col font-sans">
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setEditingTargetId(null);
        }}
        targetCount={metrics.targetCount}
        companyCount={metrics.uniqueCompanyCount}
        handleCount={metrics.totalHandles}
      />

      {actionError && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
          <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-950/40 text-rose-300 font-mono text-xs flex items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-rose-400 hover:text-rose-200"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'graph' && (
          <EntityGraphView
            targets={targets}
            onSelectTarget={(t) => setSelectedTargetId(t.id)}
            onAddNewTarget={() => {
              setEditingTargetId(null);
              setActiveTab('new');
            }}
            onUpdateTarget={handleUpdateTargetInPlace}
          />
        )}

        {activeTab === 'profiles' && (
          <ProfilesDashboard
            targets={targets}
            onSelectTarget={(t) => setSelectedTargetId(t.id)}
            onEditTarget={(t) => {
              setEditingTargetId(t.id);
              setActiveTab('new');
            }}
            onDeleteTarget={(id) => setDeleteCandidateId(id)}
            onAddNew={() => {
              setEditingTargetId(null);
              setActiveTab('new');
            }}
          />
        )}

        {activeTab === 'new' && (
          <TargetForm
            key={editingTarget?.id || 'new'}
            initialTarget={editingTarget}
            existingTargets={targets}
            onSave={handleSaveTarget}
            onCancel={() => {
              setEditingTargetId(null);
              setActiveTab('profiles');
            }}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            targets={targets}
            onSelectTarget={(t) => setSelectedTargetId(t.id)}
          />
        )}

        {activeTab === 'data' && (
          <DataManagementView
            targets={targets}
            onImport={handleImportDatabase}
            onReset={handleResetDatabase}
          />
        )}
      </main>

      {selectedTarget && (
        <DossierModal
          target={selectedTarget}
          onClose={() => setSelectedTargetId(null)}
          onEdit={(t) => {
            setSelectedTargetId(null);
            setEditingTargetId(t.id);
            setActiveTab('new');
          }}
        />
      )}

      <AstryxModal
        isOpen={!!deleteCandidate}
        onClose={() => !isDeleting && setDeleteCandidateId(null)}
        size="md"
        title="CONFIRM DOSSIER DELETION"
        subtitle={
          deleteCandidate ? `TARGET: ${deleteCandidate.alias} (${deleteCandidate.id})` : undefined
        }
        footer={
          <div className="flex items-center justify-end space-x-2">
            <AstryxButton
              variant="outline"
              size="sm"
              disabled={isDeleting}
              onClick={() => setDeleteCandidateId(null)}
            >
              Cancel
            </AstryxButton>
            <AstryxButton
              variant="destructive"
              size="sm"
              loading={isDeleting}
              onClick={handleConfirmDeleteTarget}
            >
              Delete Permanently
            </AstryxButton>
          </div>
        }
      >
        <div className="flex items-start space-x-3 font-mono text-xs text-slate-300">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Permanently remove dossier{' '}
            <span className="text-slate-100 font-bold">{deleteCandidate?.alias}</span> and clean up
            any cross-target relationship links pointing to it? This action cannot be undone.
          </p>
        </div>
      </AstryxModal>
    </div>
  );
}
