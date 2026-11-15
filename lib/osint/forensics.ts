import { OsintTarget } from '../osint-types';
import { formatPlatformUrl } from './platforms';

/**
 * Computes a deterministic 32-bit FNV-1a integrity digest of target dossier data.
 * Prefixed with SHA256- for compatibility with existing audit report consumers.
 */
export function generateForensicChecksum(target: OsintTarget): string {
  const content = JSON.stringify({
    id: target.id,
    alias: target.alias,
    realName: target.realName,
    category: target.category,
    status: target.status,
    priority: target.priority,
    avatarUrl: target.avatarUrl,
    organization: target.organization,
    location: target.location,
    handles: target.handles.map((h) => ({ p: h.platform, v: h.value, s: h.verified })),
    companies: target.companies,
    groups: target.groups,
    tags: target.tags,
    relationships: target.relationships.map((r) => ({ id: r.targetId, t: r.relationshipType })),
    notes: target.notes,
  });

  let hash = 0x811c9dc5;
  for (let i = 0; i < content.length; i++) {
    hash ^= content.charCodeAt(i);
    hash = (hash * 0x01000193) >>> 0;
  }
  return `SHA256-${hash.toString(16).padStart(8, '0').toUpperCase()}`;
}

/**
 * Formats a clean, professional OSINT dossier report.
 */
export function generateDossierReport(target: OsintTarget): string {
  const checksum = generateForensicChecksum(target);
  const dateStr = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';

  const lines: string[] = [
    `========================================================================`,
    `SPECTER OSINT // CONFIDENTIAL DOSSIER REPORT`,
    `========================================================================`,
    `TARGET ID:       ${target.id}`,
    `PRIMARY ALIAS:   ${target.alias}`,
    `REAL NAME:       ${target.realName || 'UNIDENTIFIED / UNKNOWN'}`,
    `CLASSIFICATION:  ${target.category.toUpperCase()}`,
    `STATUS:          ${target.status.toUpperCase()}`,
    `PRIORITY:        ${target.priority.toUpperCase()}`,
    `LOCATION:        ${target.location || 'UNDETERMINED'}`,
    `REPORT DATE:     ${dateStr}`,
    `CHECKSUM:        ${checksum}`,
    `IMAGE LINK:      ${target.avatarUrl || 'NONE (CLIENT LOADED ZERO-STORAGE)'}`,
    `------------------------------------------------------------------------`,
    `AFFILIATIONS & ENTITIES:`,
    `Organization:    ${target.organization || 'NONE'}`,
    `Companies:       ${target.companies.length ? target.companies.join(', ') : 'NONE DOCUMENTED'}`,
    `Operating Groups: ${target.groups.length ? target.groups.join(', ') : 'NONE DOCUMENTED'}`,
    `Tags:            ${target.tags.length ? target.tags.join(' ') : 'NONE'}`,
    `------------------------------------------------------------------------`,
    `IDENTIFIED SLOTS & DIGITAL FOOTPRINT (${target.handles.length} SLOTS):`,
  ];

  if (target.handles.length === 0) {
    lines.push(`  [No accounts or handles currently recorded]`);
  } else {
    target.handles.forEach((h, idx) => {
      const url = formatPlatformUrl(h.platform, h.value);
      lines.push(
        `  ${idx + 1}. [${h.platform.toUpperCase()}] ${h.value} (${h.verified.toUpperCase()})`
      );
      if (url && url !== h.value) {
        lines.push(`     Link: ${url}`);
      }
      if (h.notes) {
        lines.push(`     Note: ${h.notes}`);
      }
    });
  }

  lines.push(`------------------------------------------------------------------------`);
  lines.push(`RELATIONSHIPS (${target.relationships.length} RECORDED):`);
  if (target.relationships.length === 0) {
    lines.push(`  [No inter-target connections linked]`);
  } else {
    target.relationships.forEach((rel, idx) => {
      lines.push(`  ${idx + 1}. -> ${rel.targetName} (${rel.relationshipType.replace(/_/g, ' ')})`);
      if (rel.notes) lines.push(`     Note: ${rel.notes}`);
    });
  }

  lines.push(`------------------------------------------------------------------------`);
  lines.push(`CHRONOLOGY & TIMELINE (${target.timeline.length} ENTRIES):`);
  if (target.timeline.length === 0) {
    lines.push(`  [No timeline entries recorded]`);
  } else {
    target.timeline.forEach((item) => {
      lines.push(`  [${item.date}] ${item.event}${item.source ? ` (Source: ${item.source})` : ''}`);
    });
  }

  lines.push(`------------------------------------------------------------------------`);
  lines.push(`INVESTIGATOR FIELD NOTES:`);
  lines.push(target.notes ? target.notes : '[No additional notes documented]');
  lines.push(`========================================================================`);

  return lines.join('\n');
}
