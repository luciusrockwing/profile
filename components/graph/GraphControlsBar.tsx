'use client';

import React, { useMemo } from 'react';
import {
  Search,
  Building,
  Users,
  AtSign,
  Tag,
  X,
  Play,
  Pause,
  Network,
} from 'lucide-react';
import { GraphNode, TargetStatus } from '@/lib/osint-types';
import { AstryxInput } from '../astryx/Input';
import { AstryxSegmentedControl } from '../astryx/SegmentedControl';

const STATUS_FILTER_OPTIONS: Array<{ value: 'all' | TargetStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'surveillance', label: 'Surveillance' },
  { value: 'flagged', label: 'Flagged' },
];

interface GraphControlsBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  nodes: GraphNode[];
  onPickSearchNode: (nodeId: string) => void;
  statusFilter: 'all' | TargetStatus;
  onStatusFilterChange: (status: 'all' | TargetStatus) => void;
  includeCompanies: boolean;
  onToggleCompanies: () => void;
  includeGroups: boolean;
  onToggleGroups: () => void;
  includeHandles: boolean;
  onToggleHandles: () => void;
  includeTags: boolean;
  onToggleTags: () => void;
  showTopologyPanel: boolean;
  onToggleTopologyPanel: () => void;
  bridgeCount: number;
  isSimulating: boolean;
  onToggleSimulating: () => void;
}

export function GraphControlsBar({
  searchQuery,
  onSearchChange,
  nodes,
  onPickSearchNode,
  statusFilter,
  onStatusFilterChange,
  includeCompanies,
  onToggleCompanies,
  includeGroups,
  onToggleGroups,
  includeHandles,
  onToggleHandles,
  includeTags,
  onToggleTags,
  showTopologyPanel,
  onToggleTopologyPanel,
  bridgeCount,
  isSimulating,
  onToggleSimulating,
}: GraphControlsBarProps) {
  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return nodes.filter((n) => n.label.toLowerCase().includes(q)).slice(0, 8);
  }, [nodes, searchQuery]);

  return (
    <div className="relative z-30 border-b border-white/[0.08] bg-[#080f1d]/70 backdrop-blur-xl px-3 sm:px-6 lg:px-8 py-2">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-2">
        {/* Compact Search Bar */}
        <div className="relative w-full lg:w-64 xl:w-72 shrink-0">
          <AstryxInput
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search targets, handles, companies..."
            aria-label="Search graph entities"
            className="min-h-[36px] py-1.5"
            leftIcon={<Search className="w-4 h-4 text-white/70" strokeWidth={1.5} />}
            actionSlot={
              searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="text-white/65 hover:text-white cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              ) : undefined
            }
          />

          {searchQuery.trim() && (
            <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-[#09101f]/95 backdrop-blur-2xl border border-white/12 rounded-2xl p-1.5 shadow-2xl max-h-64 overflow-y-auto">
              {searchMatches.length === 0 ? (
                <p className="text-xs font-sans text-white/65 p-2.5">No matching entity found</p>
              ) : (
                searchMatches.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onPickSearchNode(n.id)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-white/[0.07] cursor-pointer text-xs text-left transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor:
                            n.type === 'target'
                              ? '#10b981'
                              : n.type === 'company'
                              ? '#f59e0b'
                              : n.type === 'group'
                              ? '#a855f7'
                              : '#06b6d4',
                        }}
                      />
                      <span className="font-sans font-medium text-white truncate">
                        {n.label}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-white/60 uppercase shrink-0">
                      {n.type}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Single-Line Horizontally Scrollable Filter Rail */}
        <div
          aria-label="Graph filters"
          className="flex items-center flex-nowrap gap-1.5 overflow-x-auto no-scrollbar py-0.5 lg:flex-1 lg:justify-end min-w-0"
        >
          <AstryxSegmentedControl
            size="sm"
            ariaLabel="Filter targets by status"
            value={statusFilter}
            onChange={onStatusFilterChange}
            options={STATUS_FILTER_OPTIONS}
            className="shrink-0"
          />

          <div className="h-4 w-px bg-white/12 mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={onToggleCompanies}
            aria-pressed={includeCompanies}
            className={`px-2.5 min-h-[32px] rounded-full text-xs font-sans font-medium transition-colors duration-200 flex items-center gap-1.5 border whitespace-nowrap shrink-0 cursor-pointer ${
              includeCompanies
                ? 'bg-amber-500/20 text-amber-100 border-amber-400/40'
                : 'bg-[#0b1426]/70 text-white/65 hover:text-white border-white/10'
            }`}
            title="Toggle Company Nodes"
          >
            <Building className="w-3.5 h-3.5 text-white/75" strokeWidth={1.5} />
            <span>Companies</span>
          </button>

          <button
            type="button"
            onClick={onToggleGroups}
            aria-pressed={includeGroups}
            className={`px-2.5 min-h-[32px] rounded-full text-xs font-sans font-medium transition-colors duration-200 flex items-center gap-1.5 border whitespace-nowrap shrink-0 cursor-pointer ${
              includeGroups
                ? 'bg-purple-500/20 text-purple-100 border-purple-400/40'
                : 'bg-[#0b1426]/70 text-white/65 hover:text-white border-white/10'
            }`}
            title="Toggle Group & Syndicate Nodes"
          >
            <Users className="w-3.5 h-3.5 text-white/75" strokeWidth={1.5} />
            <span>Groups</span>
          </button>

          <button
            type="button"
            onClick={onToggleHandles}
            aria-pressed={includeHandles}
            className={`px-2.5 min-h-[32px] rounded-full text-xs font-sans font-medium transition-colors duration-200 flex items-center gap-1.5 border whitespace-nowrap shrink-0 cursor-pointer ${
              includeHandles
                ? 'bg-cyan-500/20 text-cyan-100 border-cyan-400/45'
                : 'bg-[#0b1426]/70 text-white/65 hover:text-white border-white/10'
            }`}
            title="Toggle Handles & Accounts"
          >
            <AtSign className="w-3.5 h-3.5 text-white/75" strokeWidth={1.5} />
            <span>Handles</span>
          </button>

          <button
            type="button"
            onClick={onToggleTags}
            aria-pressed={includeTags}
            className={`px-2.5 min-h-[32px] rounded-full text-xs font-sans font-medium transition-colors duration-200 flex items-center gap-1.5 border whitespace-nowrap shrink-0 cursor-pointer ${
              includeTags
                ? 'bg-cyan-500/20 text-cyan-100 border-cyan-400/45'
                : 'bg-[#0b1426]/70 text-white/65 hover:text-white border-white/10'
            }`}
            title="Toggle Tag Nodes"
          >
            <Tag className="w-3.5 h-3.5 text-white/75" strokeWidth={1.5} />
            <span>Tags</span>
          </button>

          <div className="h-4 w-px bg-white/12 mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={onToggleTopologyPanel}
            aria-expanded={showTopologyPanel}
            className={`px-2.5 min-h-[32px] rounded-full text-xs font-sans font-medium transition-colors duration-200 flex items-center gap-1.5 border whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
              showTopologyPanel
                ? 'bg-emerald-500/20 text-emerald-100 border-emerald-400/40'
                : 'bg-[#0b1426]/70 text-white/85 hover:text-white border-white/10'
            }`}
            title="Inspect Shared Bridges & Clusters"
          >
            <Network className="w-3.5 h-3.5 text-white/75" strokeWidth={1.5} />
            <span>Bridges ({bridgeCount})</span>
          </button>

          <button
            type="button"
            onClick={onToggleSimulating}
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full bg-[#0b1426]/70 text-white/80 hover:text-white hover:bg-[#101c34]/85 border border-white/10 transition-colors duration-200 shrink-0 cursor-pointer"
            title={isSimulating ? 'Pause physics layout' : 'Resume physics layout'}
            aria-label={isSimulating ? 'Pause physics layout' : 'Resume physics layout'}
          >
            {isSimulating ? <Pause className="w-3.5 h-3.5" strokeWidth={1.5} /> : <Play className="w-3.5 h-3.5" strokeWidth={1.5} />}
          </button>
        </div>
      </div>
    </div>
  );
}
