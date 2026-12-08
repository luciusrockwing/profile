'use client';

import React, { useState, useMemo } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { MotionConfig } from 'motion/react';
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
    isLoading,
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
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-transparent text-slate-50 flex flex-col font-sans">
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
            <div className="p-3.5 rounded-2xl border border-rose-400/35 bg-rose-500/20 backdrop-blur-xl text-rose-100 font-sans text-xs flex items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-300" strokeWidth={1.5} />
                <span>{actionError}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="text-rose-200 hover:text-white p-1 rounded-full hover:bg-white/10 cursor-pointer transition-colors"
                aria-label="Dismiss error"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 flex flex-col">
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
              isLoading={isLoading}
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

        <DossierModal
          target={selectedTarget}
          onClose={() => setSelectedTargetId(null)}
          onEdit={(t) => {
            setSelectedTargetId(null);
            setEditingTargetId(t.id);
            setActiveTab('new');
          }}
        />

        <AstryxModal
          isOpen={!!deleteCandidate}
          onClose={() => !isDeleting && setDeleteCandidateId(null)}
          size="md"
          title="Delete target dossier"
          subtitle={
            deleteCandidate ? `${deleteCandidate.alias} (${deleteCandidate.id})` : undefined
          }
          footer={
            <div className="flex items-center justify-end gap-2">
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
          <div className="flex items-start gap-3 font-sans text-xs text-white/80">
            <AlertTriangle className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" strokeWidth={1.5} />
            <p className="leading-relaxed">
              Permanently remove dossier{' '}
              <span className="text-white font-semibold">{deleteCandidate?.alias}</span> and clean up
              any cross-target relationship links pointing to it? This action cannot be undone.
            </p>
          </div>
        </AstryxModal>
      </div>
    </MotionConfig>
  );
}
