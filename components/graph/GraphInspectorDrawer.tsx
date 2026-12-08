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
            icon={<Eye className="w-4 h-4" strokeWidth={1.75} />}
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
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <AstryxButton
                variant={isPinned ? 'secondary' : 'outline'}
                size="sm"
                icon={isPinned ? <PinOff className="w-3.5 h-3.5" strokeWidth={1.5} /> : <Pin className="w-3.5 h-3.5" strokeWidth={1.5} />}
                onClick={() => onTogglePin(selectedNode.id)}
              >
                {isPinned ? 'Unpin Node' : 'Pin Position'}
              </AstryxButton>
              <AstryxButton
                variant={isPickingPathTarget ? 'secondary' : 'outline'}
                size="sm"
                icon={<Route className="w-3.5 h-3.5" strokeWidth={1.5} />}
                onClick={() => onStartPathfinding(selectedNode.id)}
              >
                Find Path To...
              </AstryxButton>
            </div>

            <div className="flex items-center justify-between border-t border-b border-white/[0.08] py-2.5 text-xs font-sans">
              <span className="text-white/60 text-[11px] uppercase tracking-wider font-semibold">
                Scope
              </span>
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
            <div className="bg-[#060c18]/65 border border-cyan-400/35 rounded-2xl p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-sans text-cyan-300 font-semibold tabular-nums">
                  {activePath
                    ? `Path (${activePath.hopCount} ${activePath.hopCount === 1 ? 'hop' : 'hops'})`
                    : 'No Path Found'}
                </span>
                <button
                  type="button"
                  onClick={onClearPathfinder}
                  className="font-sans text-[11px] text-white/65 hover:text-white cursor-pointer"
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
                          className="w-full text-left px-2.5 py-1.5 rounded-xl bg-[#0d172a]/70 hover:bg-[#13213b]/85 text-white font-sans truncate cursor-pointer"
                        >
                          <span className="font-mono text-white/60 mr-1.5">{idx + 1}.</span>
                          {stepNode?.label || nid}
                        </button>
                        {edge && (
                          <p className="text-[10px] font-mono text-cyan-300/80 pl-3">↓ {edge.label}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="font-sans text-[11px] text-white/65">
                  No connecting chain exists under the current layer or status filters.
                </p>
              )}
            </div>
          )}

          {/* Selected Target Profile Details */}
          {selectedTarget && (
            <div className="space-y-3.5">
              <div className="flex items-center gap-3 bg-[#060c18]/65 p-3 rounded-2xl border border-white/[0.08]">
                <AstryxAvatar
                  src={selectedTarget.avatarUrl}
                  alt={selectedTarget.alias}
                  category={selectedTarget.category}
                  status={selectedTarget.status}
                  size="lg"
                />
                <div className="min-w-0">
                  <p className="font-sans text-sm text-white font-semibold truncate">
                    {selectedTarget.realName || 'Identity unconfirmed'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <TargetStatusBadge status={selectedTarget.status} />
                    <TargetPriorityBadge priority={selectedTarget.priority} />
                  </div>
                </div>
              </div>

              {onUpdateTarget && availableTargetsToLink.length > 0 && (
                <div className="border-t border-white/[0.08] pt-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider font-sans font-semibold text-white/60">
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
                      className="text-xs font-sans font-medium text-cyan-300 hover:text-cyan-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{showLinkForm ? 'Close' : 'Link Target'}</span>
                    </button>
                  </div>

                  {showLinkForm && (
                    <form onSubmit={handleAddInlineRelationship} className="space-y-2.5 pt-1 bg-[#060c18]/60 p-3 rounded-2xl border border-white/[0.08]">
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
                        <p className="text-[11px] font-sans text-rose-300 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 shrink-0" strokeWidth={1.5} />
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

              <div className="border-t border-white/[0.08] pt-3">
                <h4 className="text-[11px] uppercase tracking-wider font-sans font-semibold text-white/60 mb-2 tabular-nums">
                  Identified Slots ({selectedTarget.handles.length})
                </h4>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {selectedTarget.handles.map((h) => {
                    const url = formatPlatformUrl(h.platform, h.value);
                    const platformMeta = PLATFORM_REGISTRY[h.platform];
                    return (
                      <div
                        key={h.id}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#060c18]/60 border border-white/[0.08] text-xs"
                      >
                        <span className="text-white/75 truncate font-sans">
                          <span className="text-cyan-300 font-medium">{platformMeta?.name || h.platform}:</span>{' '}
                          <span className="font-mono text-white/95">{h.value}</span>
                        </span>
                        {url && (
                          <a
                            href={url}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="text-white/70 hover:text-cyan-300 ml-2 shrink-0"
                            title="Open external link"
                            aria-label={`Open ${platformMeta?.name || h.platform} link`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Connected Links */}
          <div className="border-t border-white/[0.08] pt-3">
            <h4 className="text-[11px] uppercase tracking-wider font-sans font-semibold text-white/60 mb-2 tabular-nums">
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
                    className="w-full text-left px-3 py-2 rounded-xl bg-[#060c18]/60 hover:bg-[#0d172a]/85 border border-white/[0.08] text-xs cursor-pointer flex items-center justify-between transition-colors duration-200"
                  >
                    <div className="truncate pr-2">
                      <span className="text-white/60 font-mono text-[10px] block">{l.label}</span>
                      <span className="text-white font-sans font-medium truncate block">
                        {otherNode?.label || 'Entity'}
                      </span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-white/70 shrink-0" strokeWidth={1.5} />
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
