'use client';

import React, { useMemo } from 'react';
import {
  Search,
  Filter,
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
    <>
      <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2.5 pointer-events-none">
        {/* Search Input + Status Filter */}
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          <div className="w-64 sm:w-72">
            <AstryxInput
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search entities, targets, handles..."
              aria-label="Search graph entities"
              leftIcon={<Search className="w-4 h-4 text-slate-500" />}
              actionSlot={
                searchQuery ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="text-slate-500 hover:text-slate-300"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : undefined
              }
            />
          </div>

          <div className="hidden lg:block">
            <AstryxSegmentedControl
              size="sm"
              ariaLabel="Filter targets by status"
              value={statusFilter}
              onChange={onStatusFilterChange}
              options={STATUS_FILTER_OPTIONS}
            />
          </div>
        </div>

        {/* Layer Toggles, Topology Radar & Physics Controls */}
        <div className="flex items-center flex-wrap gap-1.5 pointer-events-auto bg-[#070b14]/90 backdrop-blur-md border border-[#121d33] rounded-lg p-1.5 shadow-lg text-xs font-mono">
          <span className="text-[11px] text-slate-500 px-1 hidden xl:inline whitespace-nowrap">
            <Filter className="w-3 h-3 inline mr-1 text-cyan-400" />
            LAYERS:
          </span>

          <button
            type="button"
            onClick={onToggleCompanies}
            aria-pressed={includeCompanies}
            className={`px-2 py-1 rounded text-xs font-mono transition-colors flex items-center space-x-1 border whitespace-nowrap shrink-0 ${
              includeCompanies
                ? 'bg-amber-950/60 text-amber-300 border-amber-500/50'
                : 'bg-[#090e18] text-slate-500 border-[#121d33]'
            }`}
            title="Toggle Company Nodes"
          >
            <Building className="w-3 h-3" />
            <span className="hidden md:inline">Companies</span>
          </button>

          <button
            type="button"
            onClick={onToggleGroups}
            aria-pressed={includeGroups}
            className={`px-2 py-1 rounded text-xs font-mono transition-colors flex items-center space-x-1 border whitespace-nowrap shrink-0 ${
              includeGroups
                ? 'bg-purple-950/60 text-purple-300 border-purple-500/50'
                : 'bg-[#090e18] text-slate-500 border-[#121d33]'
            }`}
            title="Toggle Group & Syndicate Nodes"
          >
            <Users className="w-3 h-3" />
            <span className="hidden md:inline">Groups</span>
          </button>

          <button
            type="button"
            onClick={onToggleHandles}
            aria-pressed={includeHandles}
            className={`px-2 py-1 rounded text-xs font-mono transition-colors flex items-center space-x-1 border whitespace-nowrap shrink-0 ${
              includeHandles
                ? 'bg-cyan-950/60 text-cyan-300 border-cyan-500/50'
                : 'bg-[#090e18] text-slate-500 border-[#121d33]'
            }`}
            title="Toggle Handles & Accounts"
          >
            <AtSign className="w-3 h-3" />
            <span className="hidden md:inline">Handles</span>
          </button>

          <button
            type="button"
            onClick={onToggleTags}
            aria-pressed={includeTags}
            className={`px-2 py-1 rounded text-xs font-mono transition-colors flex items-center space-x-1 border whitespace-nowrap shrink-0 ${
              includeTags
                ? 'bg-[#16233b] text-slate-200 border-cyan-500/40'
                : 'bg-[#090e18] text-slate-500 border-[#121d33]'
            }`}
            title="Toggle Tag Nodes"
          >
            <Tag className="w-3 h-3" />
            <span className="hidden md:inline">Tags</span>
          </button>

          <div className="h-4 w-px bg-[#16233b] mx-0.5" />

          <button
            type="button"
            onClick={onToggleTopologyPanel}
            aria-expanded={showTopologyPanel}
            className={`px-2 py-1 rounded text-xs font-mono transition-colors flex items-center space-x-1.5 border whitespace-nowrap shrink-0 tabular-nums ${
              showTopologyPanel
                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/50'
                : 'bg-[#090e18] text-slate-300 hover:text-cyan-300 border-[#121d33]'
            }`}
            title="Inspect Shared Bridges & Clusters"
          >
            <Network className="w-3 h-3" />
            <span>Bridges ({bridgeCount})</span>
          </button>

          <button
            type="button"
            onClick={onToggleSimulating}
            className="p-1.5 rounded text-slate-400 hover:text-cyan-400 hover:bg-[#121d33] transition-colors shrink-0"
            title={isSimulating ? 'Pause physics layout' : 'Resume physics layout'}
            aria-label={isSimulating ? 'Pause physics layout' : 'Resume physics layout'}
          >
            {isSimulating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Single-pass Search Match Dropdown */}
      {searchQuery.trim() && (
        <div className="absolute top-16 left-4 z-30 bg-[#070b14] border border-[#16233b] rounded-lg p-2 shadow-2xl max-w-sm w-full max-h-60 overflow-y-auto">
          {searchMatches.length === 0 ? (
            <p className="text-xs font-mono text-slate-500 p-2">No matching entity found</p>
          ) : (
            searchMatches.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onPickSearchNode(n.id)}
                className="w-full flex items-center justify-between p-2 rounded hover:bg-[#0e1626] cursor-pointer font-mono text-xs text-left"
              >
                <div className="flex items-center space-x-2 truncate">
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
                  <span className="text-slate-200 truncate">{n.label}</span>
                </div>
                <span className="text-[10px] text-slate-500 uppercase">{n.type}</span>
              </button>
            ))
          )}
        </div>
      )}
    </>
  );
}
