'use client';

import React, { useState, useMemo } from 'react';
import { Search, UserPlus, X, RotateCcw } from 'lucide-react';
import { OsintTarget, TargetCategory, TargetStatus } from '@/lib/osint-types';
import { TargetCard } from './TargetCard';
import {
  computeTargetMetrics,
  filterTargets,
  sortTargets,
  TARGET_CATEGORIES,
  TargetSortBy,
} from '@/lib/osint-engine';
import { AstryxButton } from './astryx/Button';
import { AstryxInput } from './astryx/Input';
import { AstryxSelect } from './astryx/Select';
import { AstryxSegmentedControl } from './astryx/SegmentedControl';

interface ProfilesDashboardProps {
  targets: OsintTarget[];
  isLoading?: boolean;
  onSelectTarget: (target: OsintTarget) => void;
  onEditTarget: (target: OsintTarget) => void;
  onDeleteTarget: (id: string) => void;
  onAddNew: () => void;
}

const CATEGORY_FILTER_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  ...TARGET_CATEGORIES,
];

const STATUS_SEGMENT_OPTIONS: Array<{ value: TargetStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'surveillance', label: 'Surveillance' },
  { value: 'flagged', label: 'Flagged' },
];

export function ProfilesDashboard({
  targets,
  isLoading = false,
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

  const metrics = useMemo(() => computeTargetMetrics(targets), [targets]);

  const activeTargetCount = useMemo(
    () => targets.filter((t) => t.status === 'active').length,
    [targets]
  );

  const flaggedTargetCount = useMemo(
    () => targets.filter((t) => t.status === 'flagged').length,
    [targets]
  );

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

  const heroNumeral = hasActiveFilters ? filtered.length : activeTargetCount;
  const heroLabel = hasActiveFilters ? 'MATCHING TARGETS' : 'ACTIVE TARGETS';

  return (
    <div className="max-w-7xl mx-auto w-full py-7 px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Weather Hero Summary Block */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-2">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="font-sans text-6xl sm:text-7xl font-light tracking-tight text-white tabular-nums leading-none select-none">
            {heroNumeral}
          </div>
          <div className="space-y-1">
            <div className="font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
              {heroLabel}
            </div>
            <h1 className="font-sans text-lg font-semibold text-white tracking-tight">
              Target Dossiers
            </h1>
            <p className="font-sans text-xs text-white/75 tabular-nums">
              {targets.length} total dossiers · {flaggedTargetCount} flagged · {metrics.totalHandles} handle slots
            </p>
          </div>
        </div>

        {/* Hero Controls: iOS Segmented Status + Translucent Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 lg:max-w-2xl lg:justify-end">
          <div className="overflow-x-auto no-scrollbar shrink-0">
            <AstryxSegmentedControl
              size="md"
              ariaLabel="Filter targets by status"
              value={selectedStatus}
              onChange={(v) => setSelectedStatus(v)}
              options={STATUS_SEGMENT_OPTIONS}
            />
          </div>

          <div className="flex-1 min-w-[200px]">
            <AstryxInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search alias, handle, org..."
              aria-label="Search dossiers"
              leftIcon={<Search className="w-4 h-4 text-white/70" strokeWidth={1.5} />}
              actionSlot={
                searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-white/65 hover:text-white cursor-pointer"
                    aria-label="Clear dossier search"
                  >
                    <X className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                ) : undefined
              }
            />
          </div>
        </div>
      </section>

      {/* Secondary Glass Filter Bar: Category, Sort & Tags */}
      <div className="p-4 rounded-[20px] bg-[#0b1426]/70 backdrop-blur-xl border border-white/10 space-y-3 text-xs shadow-[0_10px_34px_rgba(0,0,0,0.42)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-2 sm:flex items-center gap-2.5 flex-1">
            <div className="w-full sm:w-48">
              <AstryxSelect
                aria-label="Filter by category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as TargetCategory | 'all')}
                options={CATEGORY_FILTER_OPTIONS}
              />
            </div>

            <div className="w-full sm:w-40">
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
                icon={<RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />}
                onClick={clearFilters}
                title="Reset all search filters"
              >
                Reset
              </AstryxButton>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <span className="font-mono text-[11px] text-white/60 tabular-nums">
              {filtered.length} of {targets.length} shown
            </span>
            <AstryxButton
              variant="secondary"
              size="sm"
              icon={<UserPlus className="w-3.5 h-3.5" strokeWidth={1.5} />}
              onClick={onAddNew}
            >
              New Dossier
            </AstryxButton>
          </div>
        </div>

        {allTags.length > 0 && (
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 pt-3 border-t border-white/[0.08] overflow-x-auto no-scrollbar">
            <span className="font-sans text-[11px] uppercase tracking-wider font-semibold text-white/60 mr-1.5 shrink-0">
              Tags
            </span>
            <button
              type="button"
              onClick={() => setSelectedTag('')}
              className={`px-2.5 py-1 rounded-full text-xs font-sans font-medium whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${
                selectedTag === ''
                  ? 'bg-cyan-500/20 text-cyan-100 border border-cyan-400/40'
                  : 'text-white/70 hover:text-white hover:bg-white/[0.06] border border-transparent'
              }`}
            >
              All
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(selectedTag === tag ? '' : tag)}
                className={`px-2.5 py-1 rounded-full text-xs font-mono whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${
                  selectedTag === tag
                    ? 'bg-cyan-500/20 text-cyan-100 border border-cyan-400/40 font-medium'
                    : 'text-white/70 hover:text-white hover:bg-white/[0.06] border border-transparent'
                }`}
              >
                {tag.startsWith('#') ? tag : `#${tag}`}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Loading, Empty, or Frosted Card Grid */}
      {isLoading && targets.length === 0 ? (
        <div
          aria-label="Loading dossiers"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-72 rounded-[20px] bg-[#0b1426]/65 backdrop-blur-xl border border-white/10 p-5 animate-pulse flex flex-col justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white/10 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-32 rounded bg-white/10" />
                  <div className="h-3 w-24 rounded bg-white/[0.06]" />
                </div>
              </div>
              <div className="space-y-2.5">
                <div className="h-9 rounded-xl bg-white/[0.06]" />
                <div className="h-9 rounded-xl bg-white/[0.06]" />
                <div className="h-9 rounded-xl bg-white/[0.06]" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center rounded-[20px] bg-[#0b1426]/70 backdrop-blur-xl border border-white/10 space-y-3.5 shadow-[0_10px_34px_rgba(0,0,0,0.42)]">
          <p className="font-sans text-[11px] uppercase tracking-wider font-semibold text-white/60">
            No matches
          </p>
          <p className="font-sans text-white text-base font-medium">
            No target investigation dossiers match active filters.
          </p>
          <div className="pt-1 flex items-center justify-center gap-2.5">
            {hasActiveFilters && (
              <AstryxButton variant="secondary" size="sm" onClick={clearFilters}>
                Clear Active Filters
              </AstryxButton>
            )}
            <AstryxButton variant="primary" size="sm" onClick={onAddNew}>
              Add New Target
            </AstryxButton>
          </div>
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
