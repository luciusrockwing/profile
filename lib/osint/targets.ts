import { OsintTarget, TargetCategory, TargetStatus } from '../osint-types';
import { getJsonByteLength } from './validation';

export type TargetSortBy = 'priority' | 'updated' | 'alias';

const PRIORITY_RANK: Record<string, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export interface TargetMetrics {
  targetCount: number;
  uniqueCompanyCount: number;
  totalHandles: number;
  totalCompanies: number;
  totalGroups: number;
  payloadBytes: number;
}

/**
 * Filter targets by query string, category, status, and tag.
 */
export function filterTargets(
  targets: OsintTarget[],
  filters: {
    query?: string;
    category?: TargetCategory | 'all';
    status?: TargetStatus | 'all';
    tag?: string;
  }
): OsintTarget[] {
  const q = filters.query?.trim().toLowerCase() || '';
  const cat = filters.category && filters.category !== 'all' ? filters.category : null;
  const stat = filters.status && filters.status !== 'all' ? filters.status : null;
  const tagFilter = filters.tag?.trim().toLowerCase() || '';

  return targets.filter((t) => {
    if (cat && t.category !== cat) return false;
    if (stat && t.status !== stat) return false;
    if (tagFilter && !t.tags.some((tag) => tag.toLowerCase().includes(tagFilter))) return false;

    if (!q) return true;

    if (t.alias.toLowerCase().includes(q)) return true;
    if (t.realName?.toLowerCase().includes(q)) return true;
    if (t.organization?.toLowerCase().includes(q)) return true;
    if (t.location?.toLowerCase().includes(q)) return true;
    if (t.notes.toLowerCase().includes(q)) return true;
    if (t.companies.some((c) => c.toLowerCase().includes(q))) return true;
    if (t.groups.some((g) => g.toLowerCase().includes(q))) return true;
    if (t.tags.some((tag) => tag.toLowerCase().includes(q))) return true;
    if (t.handles.some((h) => h.value.toLowerCase().includes(q))) return true;

    return false;
  });
}

/**
 * Pure non-mutating sort of targets by updated timestamp, priority, or alias.
 */
export function sortTargets(targets: OsintTarget[], sortBy: TargetSortBy): OsintTarget[] {
  return [...targets].sort((a, b) => {
    if (sortBy === 'alias') return a.alias.localeCompare(b.alias);
    if (sortBy === 'priority') {
      return (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0);
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export function computeTargetMetrics(targets: OsintTarget[]): TargetMetrics {
  const uniqueCompanies = new Set<string>();
  let totalHandles = 0;
  let totalCompanies = 0;
  let totalGroups = 0;

  for (const t of targets) {
    if (Array.isArray(t.companies)) {
      totalCompanies += t.companies.length;
      for (const c of t.companies) {
        const trimmed = c.trim();
        if (trimmed) uniqueCompanies.add(trimmed);
      }
    }
    if (Array.isArray(t.groups)) {
      totalGroups += t.groups.length;
    }
    if (Array.isArray(t.handles)) {
      totalHandles += t.handles.length;
    }
  }

  return {
    targetCount: targets.length,
    uniqueCompanyCount: uniqueCompanies.size,
    totalHandles,
    totalCompanies,
    totalGroups,
    payloadBytes: getJsonByteLength(targets),
  };
}

/**
 * Removes a target by ID and cleans up any dangling relationships referencing it.
 */
export function removeTargetAndCleanRelationships(
  targets: OsintTarget[],
  targetId: string
): OsintTarget[] {
  return targets
    .filter((t) => t.id !== targetId)
    .map((t) => {
      const hasDangling = t.relationships.some((rel) => rel.targetId === targetId);
      if (!hasDangling) return t;
      return {
        ...t,
        relationships: t.relationships.filter((rel) => rel.targetId !== targetId),
      };
    });
}

/**
 * Updates cached relationship targetName references across all targets when a target's alias changes.
 */
export function syncRelationshipTargetNames(
  targets: OsintTarget[],
  updatedTarget: OsintTarget
): OsintTarget[] {
  return targets.map((t) => {
    if (t.id === updatedTarget.id) return t;
    const needsSync = t.relationships.some(
      (rel) => rel.targetId === updatedTarget.id && rel.targetName !== updatedTarget.alias
    );
    if (!needsSync) return t;
    return {
      ...t,
      relationships: t.relationships.map((rel) =>
        rel.targetId === updatedTarget.id ? { ...rel, targetName: updatedTarget.alias } : rel
      ),
    };
  });
}
