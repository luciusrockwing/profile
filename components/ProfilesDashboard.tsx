'use client';

import React, { useState, useMemo } from 'react';
import { Search, UserPlus, Tag, X, RotateCcw } from 'lucide-react';
import { OsintTarget, TargetCategory, TargetStatus } from '@/lib/osint-types';
import { TargetCard } from './TargetCard';
import {
  filterTargets,
  sortTargets,
  TARGET_CATEGORIES,
  TARGET_STATUSES,
  TargetSortBy,
} from '@/lib/osint-engine';
import { AstryxButton } from './astryx/Button';
import { AstryxBadge } from './astryx/Badge';
import { AstryxInput } from './astryx/Input';
import { AstryxSelect } from './astryx/Select';

interface ProfilesDashboardProps {
  targets: OsintTarget[];
  onSelectTarget: (target: OsintTarget) => void;
  onEditTarget: (target: OsintTarget) => void;
  onDeleteTarget: (id: string) => void;
  onAddNew: () => void;
}

const CATEGORY_FILTER_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  ...TARGET_CATEGORIES,
];

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  ...TARGET_STATUSES.map((s) => ({
    value: s.value,
    label: s.value.charAt(0).toUpperCase() + s.value.slice(1),
  })),
];

export function ProfilesDashboard({
  targets,
  onSelectTarget,
  onEditTarget,
  onDeleteTarget,
  onAddNew,
}: ProfilesDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TargetCategory | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<TargetStatus | 'all'>('all');
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [sortBy, setSortBy] = useState<TargetSortBy>('updated');

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    targets.forEach((t) => t.tags.forEach((tag) => tagSet.add(tag)));
    return Array.from(tagSet);
  }, [targets]);

  const filtered = useMemo(() => {
    const matched = filterTargets(targets, {
      query: searchQuery,
      category: selectedCategory,
      status: selectedStatus,
      tag: selectedTag || undefined,
    });
    return sortTargets(matched, sortBy);
  }, [targets, searchQuery, selectedCategory, selectedStatus, selectedTag, sortBy]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedStatus('all');
    setSelectedTag('');
  };

  const hasActiveFilters =
    Boolean(searchQuery) ||
    selectedCategory !== 'all' ||
    selectedStatus !== 'all' ||
    Boolean(selectedTag);

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#090e18] border border-[#121d33]">
        <div>
          <h2 className="text-base font-mono font-bold text-slate-100 flex items-center space-x-2">
            <span>TARGET INVESTIGATION DOSSIERS</span>
            <AstryxBadge variant="subtle" color="cyan">
              {filtered.length} OF {targets.length} DOSSIERS
            </AstryxBadge>
          </h2>
          <p className="text-xs font-mono text-slate-400 mt-1">
            Browse active intelligence files, inspect identified handle slots, and manage corporate
            associations
          </p>
        </div>

        <AstryxButton variant="primary" icon={<UserPlus className="w-4 h-4" />} onClick={onAddNew}>
          Add New Target
        </AstryxButton>
      </div>

      <div className="p-4 rounded-xl bg-[#070b14] border border-[#121d33] space-y-3 font-mono text-xs">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1">
            <AstryxInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by alias, real name, handle (@username), company, email..."
              aria-label="Search dossiers"
              leftIcon={<Search className="w-4 h-4 text-slate-500" />}
              actionSlot={
                searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-slate-500 hover:text-slate-300"
                    aria-label="Clear dossier search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : undefined
              }
            />
          </div>

          <div className="w-full md:w-44">
            <AstryxSelect
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as TargetCategory | 'all')}
              options={CATEGORY_FILTER_OPTIONS}
            />
          </div>

          <div className="w-full md:w-40">
            <AstryxSelect
              aria-label="Filter by status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as TargetStatus | 'all')}
              options={STATUS_FILTER_OPTIONS}
            />
          </div>

          <div className="w-full md:w-36">
            <AstryxSelect
              aria-label="Sort dossiers"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as TargetSortBy)}
              options={[
                { value: 'updated', label: 'Sort: Recent' },
                { value: 'priority', label: 'Sort: Priority' },
                { value: 'alias', label: 'Sort: Alias A-Z' },
              ]}
            />
          </div>

          {hasActiveFilters && (
            <AstryxButton
              variant="outline"
              size="md"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={clearFilters}
              title="Reset all search filters"
            >
              Reset
            </AstryxButton>
          )}
        </div>

        {allTags.length > 0 && (
          <div className="flex items-center space-x-2 pt-2 border-t border-[#121d33] overflow-x-auto pb-1">
            <span className="text-[10px] text-slate-500 uppercase tracking-wide shrink-0">
              Filter by Tag:
            </span>
            <button
              type="button"
              onClick={() => setSelectedTag('')}
              className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors shrink-0 ${
                selectedTag === ''
                  ? 'bg-cyan-950/60 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              All
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(selectedTag === tag ? '' : tag)}
                className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-mono transition-colors shrink-0 border ${
                  selectedTag === tag
                    ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/60 font-semibold'
                    : 'bg-[#090e18] text-slate-400 hover:text-slate-200 border-[#16233b]'
                }`}
              >
                <Tag className="w-2.5 h-2.5 text-slate-500" />
                <span>{tag}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-[#070b14] border border-[#121d33] space-y-3 font-mono">
          <p className="text-slate-400 text-sm">
            No target investigation dossiers match active filters.
          </p>
          {hasActiveFilters && (
            <AstryxButton variant="secondary" size="sm" onClick={clearFilters}>
              Clear Active Filters
            </AstryxButton>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((target) => (
            <TargetCard
              key={target.id}
              target={target}
              onSelect={onSelectTarget}
              onEdit={onEditTarget}
              onDelete={onDeleteTarget}
            />
          ))}
        </div>
      )}
    </div>
  );
}
