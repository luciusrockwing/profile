import {
  HandleVerification,
  OsintTarget,
  RelationshipType,
  SocialHandleSlot,
  SocialPlatform,
  TargetCategory,
  TargetPriority,
  TargetRelationship,
  TargetStatus,
  TimelineEvent,
} from '../osint-types';
import {
  HANDLE_VERIFICATIONS,
  RELATIONSHIP_TYPES,
  TARGET_CATEGORIES,
  TARGET_PRIORITIES,
  TARGET_STATUSES,
} from './constants';
import { PLATFORM_REGISTRY } from './platforms';

export const MAX_DATABASE_BYTES = 1024 * 1024; // 1 MB ceiling for zero-blob JSON store

const VALID_CATEGORIES = new Set<TargetCategory>(TARGET_CATEGORIES.map((c) => c.value));
const VALID_STATUSES = new Set<TargetStatus>(TARGET_STATUSES.map((s) => s.value));
const VALID_PRIORITIES = new Set<TargetPriority>(TARGET_PRIORITIES.map((p) => p.value));
const VALID_VERIFICATIONS = new Set<HandleVerification>(HANDLE_VERIFICATIONS.map((v) => v.value));
const VALID_RELATIONSHIPS = new Set<RelationshipType>(RELATIONSHIP_TYPES.map((r) => r.value));

export function getJsonByteLength(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

/**
 * Detects embedded base64 data URIs anywhere inside string payloads
 * to enforce the zero-blob server storage mandate.
 */
export function containsBase64Blob(value?: string): boolean {
  if (!value || typeof value !== 'string') return false;
  return /data:[a-z0-9/+.-]*;base64,/i.test(value) || /^\s*data:/i.test(value);
}

export function isValidHttpUrl(url?: string): url is string {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validates that an avatar is purely a valid HTTP/HTTPS URL string or empty,
 * strictly rejecting base64 binaries or unsafe protocols.
 */
export function validateAvatarUrl(url?: string): { valid: boolean; reason?: string } {
  if (!url || url.trim() === '') return { valid: true };
  const trimmed = url.trim();

  if (trimmed.toLowerCase().startsWith('data:')) {
    return {
      valid: false,
      reason:
        'Raw base64 data URIs are rejected to minimize server storage. Provide external HTTP/HTTPS URL instead.',
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, reason: 'URL must use HTTP or HTTPS protocol.' };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'Malformed URL format.' };
  }
}

export function normalizeStringArray(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of input) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

export function normalizeTagList(input: string[] | string): string[] {
  const items = Array.isArray(input) ? input : input.split(',');
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim().toLowerCase();
    if (!cleaned) continue;
    const prefixed = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
    if (!seen.has(prefixed)) {
      seen.add(prefixed);
      out.push(prefixed);
    }
  }
  return out;
}

function normalizeHandles(
  rawHandles: unknown,
  alias: string
): { valid: true; handles: SocialHandleSlot[] } | { valid: false; reason: string } {
  if (rawHandles !== undefined && !Array.isArray(rawHandles)) {
    return { valid: false, reason: `Target ${alias} handles must be an array.` };
  }

  const handles: SocialHandleSlot[] = [];
  for (const h of (rawHandles as unknown[] | undefined) || []) {
    if (!h || typeof h !== 'object') continue;
    const slot = h as Record<string, unknown>;
    const platform = (
      typeof slot.platform === 'string' && slot.platform in PLATFORM_REGISTRY
        ? slot.platform
        : 'custom'
    ) as SocialPlatform;
    const value = typeof slot.value === 'string' ? slot.value.trim() : '';
    if (!value) continue;
    if (
      containsBase64Blob(value) ||
      (typeof slot.notes === 'string' && containsBase64Blob(slot.notes))
    ) {
      return { valid: false, reason: `Target ${alias} handle slot cannot contain base64 data URIs.` };
    }
    const verified = VALID_VERIFICATIONS.has(slot.verified as HandleVerification)
      ? (slot.verified as HandleVerification)
      : 'suspected';
    handles.push({
      id:
        typeof slot.id === 'string' && slot.id.trim()
          ? slot.id.trim()
          : `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      platform,
      customLabel:
        typeof slot.customLabel === 'string' && slot.customLabel.trim()
          ? slot.customLabel.trim()
          : undefined,
      value,
      verified,
      notes: typeof slot.notes === 'string' && slot.notes.trim() ? slot.notes.trim() : undefined,
    });
  }

  return { valid: true, handles };
}

function normalizeRelationships(
  rawRels: unknown,
  alias: string
): { valid: true; relationships: TargetRelationship[] } | { valid: false; reason: string } {
  if (rawRels !== undefined && !Array.isArray(rawRels)) {
    return { valid: false, reason: `Target ${alias} relationships must be an array.` };
  }

  const relationships: TargetRelationship[] = [];
  for (const r of (rawRels as unknown[] | undefined) || []) {
    if (!r || typeof r !== 'object') continue;
    const rel = r as Record<string, unknown>;
    const targetId = typeof rel.targetId === 'string' ? rel.targetId.trim() : '';
    const targetName = typeof rel.targetName === 'string' ? rel.targetName.trim() : '';
    if (!targetId) continue;
    const relType = VALID_RELATIONSHIPS.has(rel.relationshipType as RelationshipType)
      ? (rel.relationshipType as RelationshipType)
      : 'reported_associate';
    relationships.push({
      id:
        typeof rel.id === 'string' && rel.id.trim()
          ? rel.id.trim()
          : `rel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      targetId,
      targetName: targetName || targetId,
      relationshipType: relType,
      notes: typeof rel.notes === 'string' && rel.notes.trim() ? rel.notes.trim() : undefined,
    });
  }

  return { valid: true, relationships };
}

function normalizeTimeline(
  rawTimeline: unknown,
  alias: string
): { valid: true; timeline: TimelineEvent[] } | { valid: false; reason: string } {
  if (rawTimeline !== undefined && !Array.isArray(rawTimeline)) {
    return { valid: false, reason: `Target ${alias} timeline must be an array.` };
  }

  const timeline: TimelineEvent[] = [];
  for (const item of (rawTimeline as unknown[] | undefined) || []) {
    if (!item || typeof item !== 'object') continue;
    const ev = item as Record<string, unknown>;
    const date = typeof ev.date === 'string' ? ev.date.trim() : '';
    const event = typeof ev.event === 'string' ? ev.event.trim() : '';
    if (!date || !event) continue;
    timeline.push({
      id:
        typeof ev.id === 'string' && ev.id.trim()
          ? ev.id.trim()
          : `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date,
      event,
      source: typeof ev.source === 'string' && ev.source.trim() ? ev.source.trim() : undefined,
    });
  }

  return { valid: true, timeline };
}

/**
 * Validates and normalizes an OsintTarget payload for both single saves and batch imports.
 * Rejects missing alias, invalid enum values, and embedded base64/data blobs.
 */
export function normalizeAndValidateTarget(
  raw: unknown,
  options: { requireId?: boolean } = {}
): { valid: true; target: OsintTarget } | { valid: false; reason: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, reason: 'Target payload must be a JSON object.' };
  }

  const obj = raw as Record<string, unknown>;

  if (options.requireId && (typeof obj.id !== 'string' || !obj.id.trim())) {
    return { valid: false, reason: 'Target id is required and must be a non-empty string.' };
  }

  if (typeof obj.alias !== 'string' || !obj.alias.trim()) {
    return { valid: false, reason: 'Target alias is required.' };
  }
  const alias = obj.alias.trim();
  if (alias.length > 160) {
    return {
      valid: false,
      reason: `Target "${alias.slice(0, 24)}..." alias exceeds 160 characters.`,
    };
  }

  const category = (obj.category ?? 'individual') as TargetCategory;
  if (!VALID_CATEGORIES.has(category)) {
    return {
      valid: false,
      reason: `Invalid category "${String(obj.category)}" for target ${alias}.`,
    };
  }

  const status = (obj.status ?? 'active') as TargetStatus;
  if (!VALID_STATUSES.has(status)) {
    return {
      valid: false,
      reason: `Invalid status "${String(obj.status)}" for target ${alias}.`,
    };
  }

  const priority = (obj.priority ?? 'medium') as TargetPriority;
  if (!VALID_PRIORITIES.has(priority)) {
    return {
      valid: false,
      reason: `Invalid priority "${String(obj.priority)}" for target ${alias}.`,
    };
  }

  const avatarUrl =
    typeof obj.avatarUrl === 'string' && obj.avatarUrl.trim() ? obj.avatarUrl.trim() : undefined;
  const avatarCheck = validateAvatarUrl(avatarUrl);
  if (!avatarCheck.valid) {
    return { valid: false, reason: `Target ${alias} has invalid avatar: ${avatarCheck.reason}` };
  }

  const notes = typeof obj.notes === 'string' ? obj.notes : '';
  if (containsBase64Blob(notes)) {
    return {
      valid: false,
      reason: `Target ${alias} notes cannot contain embedded base64 data URIs.`,
    };
  }

  const handlesRes = normalizeHandles(obj.handles, alias);
  if (!handlesRes.valid) return handlesRes;

  const relRes = normalizeRelationships(obj.relationships, alias);
  if (!relRes.valid) return relRes;

  const timelineRes = normalizeTimeline(obj.timeline, alias);
  if (!timelineRes.valid) return timelineRes;

  const tags = normalizeTagList(normalizeStringArray(obj.tags));
  const now = new Date().toISOString();
  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : `tgt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    valid: true,
    target: {
      id,
      alias,
      realName:
        typeof obj.realName === 'string' && obj.realName.trim() ? obj.realName.trim() : undefined,
      category,
      status,
      priority,
      avatarUrl,
      organization:
        typeof obj.organization === 'string' && obj.organization.trim()
          ? obj.organization.trim()
          : undefined,
      companies: normalizeStringArray(obj.companies),
      groups: normalizeStringArray(obj.groups),
      tags,
      location:
        typeof obj.location === 'string' && obj.location.trim() ? obj.location.trim() : undefined,
      handles: handlesRes.handles,
      relationships: relRes.relationships,
      notes,
      timeline: timelineRes.timeline,
      createdAt:
        typeof obj.createdAt === 'string' && obj.createdAt.trim() ? obj.createdAt.trim() : now,
      updatedAt:
        typeof obj.updatedAt === 'string' && obj.updatedAt.trim() ? obj.updatedAt.trim() : now,
    },
  };
}

/**
 * Validates and normalizes an imported JSON backup array:
 * - Enforces byte ceiling (default 1 MB)
 * - Validates every target record with required id and alias
 * - Rejects duplicate target IDs
 * - Removes dangling relationships and syncs targetName labels
 */
export function validateImportBatch(
  raw: unknown,
  maxBytes: number = MAX_DATABASE_BYTES
): { valid: true; targets: OsintTarget[] } | { valid: false; reason: string } {
  if (!Array.isArray(raw)) {
    return {
      valid: false,
      reason: 'Import failed: Root JSON payload must be an array of targets.',
    };
  }

  const serializedBytes = getJsonByteLength(raw);
  if (serializedBytes > maxBytes) {
    return {
      valid: false,
      reason: `Import failed: Payload size (${(serializedBytes / 1024).toFixed(1)} KB) exceeds the ${(maxBytes / 1024).toFixed(0)} KB zero-blob limit.`,
    };
  }

  const normalized: OsintTarget[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < raw.length; i++) {
    const res = normalizeAndValidateTarget(raw[i], { requireId: true });
    if (!res.valid) {
      return { valid: false, reason: `Import failed at index ${i}: ${res.reason}` };
    }
    if (seenIds.has(res.target.id)) {
      return {
        valid: false,
        reason: `Import failed: Duplicate target id "${res.target.id}" detected.`,
      };
    }
    seenIds.add(res.target.id);
    normalized.push(res.target);
  }

  const aliasById = new Map<string, string>(normalized.map((t) => [t.id, t.alias]));

  const cleaned = normalized.map((t) => ({
    ...t,
    relationships: t.relationships
      .filter((rel) => rel.targetId !== t.id && aliasById.has(rel.targetId))
      .map((rel) => ({
        ...rel,
        targetName: aliasById.get(rel.targetId) || rel.targetName,
      })),
  }));

  return { valid: true, targets: cleaned };
}
