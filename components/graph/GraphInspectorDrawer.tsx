'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ExternalLink,
  Eye,
  Pin,
  PinOff,
  Plus,
  Route,
} from 'lucide-react';
import {
  GraphLink,
  GraphNode,
  GraphPathResult,
  OsintTarget,
  RelationshipType,
  TargetRelationship,
} from '@/lib/osint-types';
import {
  formatPlatformUrl,
  PLATFORM_REGISTRY,
  RELATIONSHIP_TYPES,
} from '@/lib/osint-engine';
import { AstryxDrawer } from '../astryx/Drawer';
import { AstryxButton } from '../astryx/Button';
import { AstryxAvatar } from '../astryx/Avatar';
import { AstryxInput } from '../astryx/Input';
import { AstryxSelect } from '../astryx/Select';
import { AstryxSegmentedControl } from '../astryx/SegmentedControl';
import { TargetPriorityBadge, TargetStatusBadge } from '../TargetBadges';

interface GraphInspectorDrawerProps {
  selectedNode: GraphNode | null;
  selectedTarget: OsintTarget | null;
  availableTargetsToLink: OsintTarget[];
  connectedLinks: GraphLink[];
  nodeLookup: Map<string, GraphNode>;
  degree: number;
  isPinned: boolean;
  egoDepth: 'full' | 1 | 2;
  onEgoDepthChange: (depth: 'full' | 1 | 2) => void;
  isPickingPathTarget: boolean;
  pathSourceId: string | null;
  pathTargetId: string | null;
  activePath: GraphPathResult | null;
  onClose: () => void;
  onTogglePin: (nodeId: string) => void;
  onStartPathfinding: (sourceNodeId: string) => void;
  onClearPathfinder: () => void;
  onFocusNode: (nodeId: string) => void;
  onSelectConnectedNode: (nodeId: string) => void;
  onOpenDossier: (target: OsintTarget) => void;
  onAddNewTarget: () => void;
  onUpdateTarget?: (target: OsintTarget) => Promise<void>;
}

const SCOPE_OPTIONS: Array<{ value: 'full' | '1' | '2'; label: string }> = [
  { value: 'full', label: 'Full' },
  { value: '1', label: '1-Hop' },
  { value: '2', label: '2-Hop' },
];

export function GraphInspectorDrawer({
  selectedNode,
  selectedTarget,
  availableTargetsToLink,
  connectedLinks,
  nodeLookup,
  degree,
  isPinned,
  egoDepth,
  onEgoDepthChange,
  isPickingPathTarget,
  pathSourceId,
  pathTargetId,
  activePath,
  onClose,
  onTogglePin,
  onStartPathfinding,
  onClearPathfinder,
  onFocusNode,
  onSelectConnectedNode,
  onOpenDossier,
  onAddNewTarget,
  onUpdateTarget,
}: GraphInspectorDrawerProps) {
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [linkTargetId, setLinkTargetId] = useState('');
  const [linkType, setLinkType] = useState<RelationshipType>('collaborator');
  const [linkNote, setLinkNote] = useState('');
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const handleClose = () => {
    setShowLinkForm(false);
    setLinkError(null);
    onClose();
  };

  const handleAddInlineRelationship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTarget || !onUpdateTarget) return;
    const effectiveTargetId = linkTargetId || availableTargetsToLink[0]?.id || '';
    const destination = availableTargetsToLink.find((t) => t.id === effectiveTargetId);
    if (!destination) {
      setLinkError('Select a destination target to connect.');
      return;
    }

    const alreadyExists = selectedTarget.relationships.some(
      (r) => r.targetId === destination.id && r.relationshipType === linkType
    );
    if (alreadyExists) {
      setLinkError(
        `Relationship "${linkType.replace(/_/g, ' ')}" to ${destination.alias} already exists.`
      );
      return;
    }

    setIsSavingLink(true);
    setLinkError(null);

    const newRel: TargetRelationship = {
      id: `rel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      targetId: destination.id,
      targetName: destination.alias,
      relationshipType: linkType,
      notes: linkNote.trim() || undefined,
    };

    try {
      await onUpdateTarget({
        ...selectedTarget,
        relationships: [...selectedTarget.relationships, newRel],
        updatedAt: new Date().toISOString(),
      });
      setShowLinkForm(false);
      setLinkNote('');
      setLinkTargetId('');
    } catch (err) {
      setLinkError(err instanceof Error ? err.message : 'Failed to save relationship link.');
    } finally {
      setIsSavingLink(false);
    }
  };

  return (
    <AstryxDrawer
      isOpen={!!selectedNode}
      onClose={handleClose}
      title={selectedNode?.label || 'Entity Inspector'}
      subtitle={
        selectedNode
          ? `${selectedNode.type.toUpperCase()} NODE · ${degree} links`
          : undefined
      }
      footer={
        selectedTarget ? (
          <AstryxButton
            variant="primary"
            className="w-full"
            icon={<Eye className="w-4 h-4" />}
            onClick={() => onOpenDossier(selectedTarget)}
          >
            Open Classified Dossier
          </AstryxButton>
        ) : (
          <AstryxButton variant="secondary" className="w-full" onClick={onAddNewTarget}>
            + Connect New Target To Entity
          </AstryxButton>
        )
      }
    >
      {selectedNode && (
        <div className="space-y-4">
          {/* Quick Graph Tools */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <AstryxButton
                variant={isPinned ? 'secondary' : 'outline'}
                size="sm"
                icon={isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                onClick={() => onTogglePin(selectedNode.id)}
              >
                {isPinned ? 'Unpin Node' : 'Pin Position'}
              </AstryxButton>
              <AstryxButton
                variant={isPickingPathTarget ? 'secondary' : 'outline'}
                size="sm"
                icon={<Route className="w-3.5 h-3.5" />}
                onClick={() => onStartPathfinding(selectedNode.id)}
              >
                Find Path To...
              </AstryxButton>
            </div>

            <div className="flex items-center justify-between bg-[#070b14] border border-[#121d33] rounded-md p-1 text-[11px] font-mono">
              <span className="text-slate-400 px-2">Scope</span>
              <AstryxSegmentedControl
                size="sm"
                ariaLabel="Neighborhood isolation scope"
                value={String(egoDepth) as 'full' | '1' | '2'}
                onChange={(val) =>
                  onEgoDepthChange(val === 'full' ? 'full' : (Number(val) as 1 | 2))
                }
                options={SCOPE_OPTIONS}
              />
            </div>
          </div>

          {/* Active Shortest Path Steps */}
          {pathSourceId && pathTargetId && (
            <div className="bg-[#070b14] border border-cyan-500/40 rounded-lg p-2.5 space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-cyan-300 font-bold tabular-nums">
                  {activePath
                    ? `Path (${activePath.hopCount} ${activePath.hopCount === 1 ? 'hop' : 'hops'})`
                    : 'No Path Found'}
                </span>
                <button
                  type="button"
                  onClick={onClearPathfinder}
                  className="text-[11px] text-slate-400 hover:text-slate-200"
                >
                  Clear
                </button>
              </div>
              {activePath ? (
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {activePath.nodeIds.map((nid, idx) => {
                    const stepNode = nodeLookup.get(nid);
                    const edge = activePath.links[idx];
                    return (
                      <div key={`${nid}-${idx}`} className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => onFocusNode(nid)}
                          className="w-full text-left px-2 py-1 rounded bg-[#0a0f1d] hover:bg-[#11192b] text-slate-200 truncate"
                        >
                          {idx + 1}. {stepNode?.label || nid}
                        </button>
                        {edge && (
                          <p className="text-[10px] text-cyan-400/80 pl-3">↓ {edge.label}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">
                  No connecting chain exists under the current layer or status filters.
                </p>
              )}
            </div>
          )}

          {/* Selected Target Profile Details */}
          {selectedTarget && (
            <div className="space-y-3">
              <div className="flex items-center space-x-3 bg-[#070b14] p-3 rounded-lg border border-[#121d33]">
                <AstryxAvatar
                  src={selectedTarget.avatarUrl}
                  alt={selectedTarget.alias}
                  category={selectedTarget.category}
                  status={selectedTarget.status}
                  size="lg"
                />
                <div className="min-w-0 font-mono text-xs">
                  <p className="text-slate-100 font-bold truncate">
                    {selectedTarget.realName || '[Real Name Unknown]'}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <TargetStatusBadge status={selectedTarget.status} />
                    <TargetPriorityBadge priority={selectedTarget.priority} />
                  </div>
                </div>
              </div>

              {onUpdateTarget && availableTargetsToLink.length > 0 && (
                <div className="bg-[#070b14] border border-[#121d33] rounded-lg p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                      Target Relationships
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowLinkForm(!showLinkForm);
                        setLinkError(null);
                        if (!linkTargetId && availableTargetsToLink[0]) {
                          setLinkTargetId(availableTargetsToLink[0].id);
                        }
                      }}
                      className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center space-x-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{showLinkForm ? 'Close' : 'Link Target'}</span>
                    </button>
                  </div>

                  {showLinkForm && (
                    <form onSubmit={handleAddInlineRelationship} className="space-y-2 pt-1">
                      <AstryxSelect
                        label="Connect To"
                        value={linkTargetId || availableTargetsToLink[0]?.id || ''}
                        onChange={(e) => setLinkTargetId(e.target.value)}
                        options={availableTargetsToLink.map((t) => ({
                          value: t.id,
                          label: t.alias,
                        }))}
                      />
                      <AstryxSelect
                        label="Relationship Type"
                        value={linkType}
                        onChange={(e) => setLinkType(e.target.value as RelationshipType)}
                        options={RELATIONSHIP_TYPES}
                      />
                      <AstryxInput
                        label="Note (Optional)"
                        value={linkNote}
                        onChange={(e) => setLinkNote(e.target.value)}
                        placeholder="Shared infrastructure or sighting..."
                      />
                      {linkError && (
                        <p className="text-[11px] font-mono text-rose-400 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          <span>{linkError}</span>
                        </p>
                      )}
                      <AstryxButton
                        type="submit"
                        variant="primary"
                        size="sm"
                        loading={isSavingLink}
                        className="w-full"
                      >
                        Save Relationship Link
                      </AstryxButton>
                    </form>
                  )}
                </div>
              )}

              <div>
                <h4 className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
                  Identified Slots ({selectedTarget.handles.length})
                </h4>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {selectedTarget.handles.map((h) => {
                    const url = formatPlatformUrl(h.platform, h.value);
                    const platformMeta = PLATFORM_REGISTRY[h.platform];
                    return (
                      <div
                        key={h.id}
                        className="flex items-center justify-between p-2 rounded bg-[#070b14] border border-[#121d33] text-xs font-mono"
                      >
                        <span className="text-cyan-400 truncate">
                          {platformMeta?.name || h.platform}:{' '}
                          <span className="text-slate-200">{h.value}</span>
                        </span>
                        {url && (
                          <a
                            href={url}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="text-slate-500 hover:text-cyan-300 ml-2"
                            title="Direct link"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Connected Links using O(1) nodeLookup */}
          <div>
            <h4 className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1.5 tabular-nums">
              Connected Links ({connectedLinks.length})
            </h4>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {connectedLinks.map((l, idx) => {
                const otherNodeId = l.source === selectedNode.id ? l.target : l.source;
                const otherNode = nodeLookup.get(otherNodeId);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => otherNode && onSelectConnectedNode(otherNode.id)}
                    className="w-full text-left p-2 rounded bg-[#070b14] hover:bg-[#0e1626] border border-[#121d33] text-xs font-mono cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div className="truncate pr-2">
                      <span className="text-slate-500 text-[10px] block uppercase">{l.label}</span>
                      <span className="text-slate-200 truncate block font-medium">
                        {otherNode?.label || 'Entity'}
                      </span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-cyan-400/70 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AstryxDrawer>
  );
}
