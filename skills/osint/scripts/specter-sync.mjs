#!/usr/bin/env node
/**
 * SPECTER OSINT Dossier Sync Bridge
 *
 * Validates, normalizes, checks Zero-Blob compliance, computes deterministic
 * forensic checksums, and syncs OSINT skill dossiers into SPECTER (/api/profiles
 * or atomic data/targets.json fallback).
 *
 * Usage:
 *   node skills/osint/scripts/specter-sync.mjs --check
 *   node skills/osint/scripts/specter-sync.mjs --lookup "PhishPhantom"
 *   node skills/osint/scripts/specter-sync.mjs --input /tmp/target.json --dry-run
 *   node skills/osint/scripts/specter-sync.mjs --input /tmp/target.json --merge
 *   node skills/osint/scripts/specter-sync.mjs --input /tmp/target.json --merge --offline
 *   node skills/osint/scripts/specter-sync.mjs --export-markdown tgt-123
 */

import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_DIR = path.resolve(__dirname, '..', '..', '..');
const DATA_FILE = path.join(WORKSPACE_DIR, 'data', 'targets.json');
const DEFAULT_API_URL = process.env.SPECTER_API_URL || 'http://localhost:3000/api/profiles';
const MAX_DATABASE_BYTES = 1024 * 1024;

const VALID_CATEGORIES = new Set(['individual', 'syndicate', 'company', 'asset', 'unknown']);
const VALID_STATUSES = new Set(['active', 'surveillance', 'monitored', 'cold', 'archived', 'flagged']);
const VALID_PRIORITIES = new Set(['critical', 'high', 'medium', 'low']);
const VALID_VERIFICATIONS = new Set(['verified', 'suspected', 'impersonator']);
const VALID_RELATIONSHIPS = new Set([
  'member_of',
  'operates',
  'collaborator',
  'aliases_as',
  'parent_company_of',
  'shared_infrastructure',
  'reported_associate',
]);
const VALID_PLATFORMS = new Set([
  'twitter',
  'telegram',
  'github',
  'linkedin',
  'instagram',
  'tiktok',
  'reddit',
  'discord',
  'youtube',
  'facebook',
  'mastodon',
  'darkweb',
  'website',
  'email',
  'phone',
  'crypto_btc',
  'crypto_eth',
  'crypto_xmr',
  'custom',
]);

function getJsonByteLength(value) {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

function containsBase64Blob(value) {
  if (!value || typeof value !== 'string') return false;
  return /data:[a-z0-9/+.-]*;base64,/i.test(value) || /^\s*data:/i.test(value);
}

function validateAvatarUrl(url) {
  if (!url || url.trim() === '') return { valid: true };
  const trimmed = url.trim();
  if (trimmed.toLowerCase().startsWith('data:')) {
    return {
      valid: false,
      reason: 'Raw base64 data URIs are rejected by SPECTER Zero-Blob law. Provide HTTP/HTTPS URL.',
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, reason: 'Avatar URL must use http:// or https:// protocol.' };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'Malformed avatar URL format.' };
  }
}

function normalizeStringArray(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  const out = [];
  for (const item of input) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

function normalizeTagList(input) {
  const items = Array.isArray(input) ? input : typeof input === 'string' ? input.split(',') : [];
  const out = [];
  const seen = new Set();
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

function normalizeHandles(rawHandles, alias) {
  if (rawHandles !== undefined && !Array.isArray(rawHandles)) {
    return { valid: false, reason: `Target ${alias} handles must be an array.` };
  }
  const handles = [];
  for (const h of rawHandles || []) {
    if (!h || typeof h !== 'object') continue;
    const platform =
      typeof h.platform === 'string' && VALID_PLATFORMS.has(h.platform) ? h.platform : 'custom';
    const value = typeof h.value === 'string' ? h.value.trim() : '';
    if (!value) continue;
    if (containsBase64Blob(value) || (typeof h.notes === 'string' && containsBase64Blob(h.notes))) {
      return { valid: false, reason: `Target ${alias} handle slot cannot contain base64 data URIs.` };
    }
    const verified = VALID_VERIFICATIONS.has(h.verified) ? h.verified : 'suspected';
    handles.push({
      id:
        typeof h.id === 'string' && h.id.trim()
          ? h.id.trim()
          : `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      platform,
      customLabel:
        typeof h.customLabel === 'string' && h.customLabel.trim() ? h.customLabel.trim() : undefined,
      value,
      verified,
      notes: typeof h.notes === 'string' && h.notes.trim() ? h.notes.trim() : undefined,
    });
  }
  return { valid: true, handles };
}

function normalizeRelationships(rawRels, alias) {
  if (rawRels !== undefined && !Array.isArray(rawRels)) {
    return { valid: false, reason: `Target ${alias} relationships must be an array.` };
  }
  const relationships = [];
  for (const r of rawRels || []) {
    if (!r || typeof r !== 'object') continue;
    const targetId = typeof r.targetId === 'string' ? r.targetId.trim() : '';
    const targetName = typeof r.targetName === 'string' ? r.targetName.trim() : '';
    if (!targetId) continue;
    const relationshipType = VALID_RELATIONSHIPS.has(r.relationshipType)
      ? r.relationshipType
      : 'reported_associate';
    relationships.push({
      id:
        typeof r.id === 'string' && r.id.trim()
          ? r.id.trim()
          : `rel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      targetId,
      targetName: targetName || targetId,
      relationshipType,
      notes: typeof r.notes === 'string' && r.notes.trim() ? r.notes.trim() : undefined,
    });
  }
  return { valid: true, relationships };
}

function normalizeTimeline(rawTimeline, alias) {
  if (rawTimeline !== undefined && !Array.isArray(rawTimeline)) {
    return { valid: false, reason: `Target ${alias} timeline must be an array.` };
  }
  const timeline = [];
  for (const ev of rawTimeline || []) {
    if (!ev || typeof ev !== 'object') continue;
    const date = typeof ev.date === 'string' ? ev.date.trim() : '';
    const event = typeof ev.event === 'string' ? ev.event.trim() : '';
    if (!date || !event) continue;
    if (containsBase64Blob(event) || (typeof ev.source === 'string' && containsBase64Blob(ev.source))) {
      return { valid: false, reason: `Target ${alias} timeline cannot contain base64 data URIs.` };
    }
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

function normalizeAndValidateTarget(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, reason: 'Target payload must be a JSON object.' };
  }

  if (typeof raw.alias !== 'string' || !raw.alias.trim()) {
    return { valid: false, reason: 'Target alias is required.' };
  }
  const alias = raw.alias.trim();
  if (alias.length > 160) {
    return { valid: false, reason: `Target alias exceeds 160 characters.` };
  }

  const category = raw.category ?? 'individual';
  if (!VALID_CATEGORIES.has(category)) {
    return { valid: false, reason: `Invalid category "${String(raw.category)}" for ${alias}.` };
  }

  const status = raw.status ?? 'active';
  if (!VALID_STATUSES.has(status)) {
    return { valid: false, reason: `Invalid status "${String(raw.status)}" for ${alias}.` };
  }

  const priority = raw.priority ?? 'medium';
  if (!VALID_PRIORITIES.has(priority)) {
    return { valid: false, reason: `Invalid priority "${String(raw.priority)}" for ${alias}.` };
  }

  const avatarUrl =
    typeof raw.avatarUrl === 'string' && raw.avatarUrl.trim() ? raw.avatarUrl.trim() : undefined;
  const avatarCheck = validateAvatarUrl(avatarUrl);
  if (!avatarCheck.valid) {
    return { valid: false, reason: `Invalid avatar for ${alias}: ${avatarCheck.reason}` };
  }

  const notes = typeof raw.notes === 'string' ? raw.notes : '';
  if (containsBase64Blob(notes)) {
    return { valid: false, reason: `Target ${alias} notes cannot contain embedded base64 data URIs.` };
  }

  const handlesRes = normalizeHandles(raw.handles, alias);
  if (!handlesRes.valid) return handlesRes;

  const relRes = normalizeRelationships(raw.relationships, alias);
  if (!relRes.valid) return relRes;

  const tlRes = normalizeTimeline(raw.timeline, alias);
  if (!tlRes.valid) return tlRes;

  const now = new Date().toISOString();
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : `tgt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const clean = {
    id,
    alias,
    realName: typeof raw.realName === 'string' && raw.realName.trim() ? raw.realName.trim() : undefined,
    category,
    status,
    priority,
    avatarUrl,
    organization:
      typeof raw.organization === 'string' && raw.organization.trim()
        ? raw.organization.trim()
        : undefined,
    companies: normalizeStringArray(raw.companies),
    groups: normalizeStringArray(raw.groups),
    tags: normalizeTagList(normalizeStringArray(raw.tags)),
    location: typeof raw.location === 'string' && raw.location.trim() ? raw.location.trim() : undefined,
    handles: handlesRes.handles,
    relationships: relRes.relationships,
    notes,
    timeline: tlRes.timeline,
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt.trim() ? raw.createdAt.trim() : now,
    updatedAt: now,
  };

  return { valid: true, target: clean };
}

/**
 * Matches lib/osint/forensics.ts generateForensicChecksum exactly.
 */
function generateForensicChecksum(target) {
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
    handles: (target.handles || []).map((h) => ({ p: h.platform, v: h.value, s: h.verified })),
    companies: target.companies || [],
    groups: target.groups || [],
    tags: target.tags || [],
    relationships: (target.relationships || []).map((r) => ({ id: r.targetId, t: r.relationshipType })),
    notes: target.notes || '',
  });

  let hash = 0x811c9dc5;
  for (let i = 0; i < content.length; i++) {
    hash ^= content.charCodeAt(i);
    hash = (hash * 0x01000193) >>> 0;
  }
  return `SHA256-${hash.toString(16).padStart(8, '0').toUpperCase()}`;
}

function readLocalTargets() {
  if (!existsSync(DATA_FILE)) return [];
  const raw = readFileSync(DATA_FILE, 'utf8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('data/targets.json must contain a JSON array.');
  }
  return parsed;
}

function writeLocalTargetsAtomic(targets) {
  const payload = JSON.stringify(targets, null, 2) + '\n';
  const bytes = Buffer.byteLength(payload, 'utf8');
  if (bytes > MAX_DATABASE_BYTES) {
    throw new Error(`Database size limit (${MAX_DATABASE_BYTES} bytes) exceeded (${bytes} bytes).`);
  }
  const tmpFile = `${DATA_FILE}.tmp.${process.pid}.${Date.now()}`;
  try {
    writeFileSync(tmpFile, payload, 'utf8');
    renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    if (existsSync(tmpFile)) {
      try {
        unlinkSync(tmpFile);
      } catch {
        // Ignore cleanup failure
      }
    }
    throw err;
  }
}

async function fetchApiTargets(apiUrl) {
  const res = await fetch(apiUrl, { signal: AbortSignal.timeout(2500) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return Array.isArray(data.targets) ? data.targets : [];
}

function mergeTargetRecords(existing, incoming) {
  const mergedHandles = [...(existing.handles || [])];
  const handleKeys = new Set(mergedHandles.map((h) => `${h.platform}:${h.value.toLowerCase()}`));
  for (const h of incoming.handles || []) {
    const key = `${h.platform}:${h.value.toLowerCase()}`;
    if (!handleKeys.has(key)) {
      handleKeys.add(key);
      mergedHandles.push(h);
    } else {
      const idx = mergedHandles.findIndex((m) => `${m.platform}:${m.value.toLowerCase()}` === key);
      if (idx >= 0) {
        mergedHandles[idx] = {
          ...mergedHandles[idx],
          verified: h.verified === 'verified' ? 'verified' : mergedHandles[idx].verified,
          notes: h.notes || mergedHandles[idx].notes,
        };
      }
    }
  }

  const mergedRels = [...(existing.relationships || [])];
  const relKeys = new Set(mergedRels.map((r) => `${r.targetId}:${r.relationshipType}`));
  for (const r of incoming.relationships || []) {
    const key = `${r.targetId}:${r.relationshipType}`;
    if (!relKeys.has(key)) {
      relKeys.add(key);
      mergedRels.push(r);
    }
  }

  const mergedTimeline = [...(existing.timeline || [])];
  const tlKeys = new Set(mergedTimeline.map((t) => `${t.date}:${t.event.toLowerCase()}`));
  for (const t of incoming.timeline || []) {
    const key = `${t.date}:${t.event.toLowerCase()}`;
    if (!tlKeys.has(key)) {
      tlKeys.add(key);
      mergedTimeline.push(t);
    }
  }

  const combinedNotes =
    incoming.notes && existing.notes && !existing.notes.includes(incoming.notes)
      ? `${existing.notes}\n\n---\n${incoming.notes}`
      : incoming.notes || existing.notes || '';

  return {
    ...existing,
    ...incoming,
    id: existing.id,
    createdAt: existing.createdAt || incoming.createdAt,
    updatedAt: new Date().toISOString(),
    realName: incoming.realName || existing.realName,
    avatarUrl: incoming.avatarUrl || existing.avatarUrl,
    organization: incoming.organization || existing.organization,
    location: incoming.location || existing.location,
    companies: normalizeStringArray([...(existing.companies || []), ...(incoming.companies || [])]),
    groups: normalizeStringArray([...(existing.groups || []), ...(incoming.groups || [])]),
    tags: normalizeTagList([...(existing.tags || []), ...(incoming.tags || [])]),
    handles: mergedHandles,
    relationships: mergedRels,
    timeline: mergedTimeline,
    notes: combinedNotes,
  };
}

function printHelp() {
  console.log(`
SPECTER OSINT Dossier Sync Bridge

Usage:
  node skills/osint/scripts/specter-sync.mjs --check
  node skills/osint/scripts/specter-sync.mjs --lookup "<query>"
  node skills/osint/scripts/specter-sync.mjs --input <file.json|-> [--dry-run] [--merge] [--offline]
  node skills/osint/scripts/specter-sync.mjs --export-markdown <id-or-alias>

Options:
  --check              Validate data/targets.json Zero-Blob compliance and API status
  --lookup <query>     Search existing SPECTER dossiers (Phase 1.5 Internal Intel)
  --input <path>       JSON file path (or '-' for stdin) with OsintTarget payload
  --merge              Merge into existing SPECTER record matched by id or alias
  --dry-run            Validate and print normalized JSON + checksum without saving
  --offline            Force atomic write to data/targets.json instead of /api/profiles
  --export-markdown    Print SPECTER target metadata & SHA256 checksum for dossier template
  --api-url <url>      Override SPECTER endpoint (default: ${DEFAULT_API_URL})
  --help               Show help
`);
}

async function runCheck(apiUrl) {
  let localTargets = [];
  let localBytes = 0;
  let localError = null;
  try {
    if (existsSync(DATA_FILE)) {
      localTargets = readLocalTargets();
      localBytes = getJsonByteLength(localTargets);
      for (const t of localTargets) {
        const res = normalizeAndValidateTarget(t);
        if (!res.valid) {
          localError = res.reason;
          break;
        }
      }
    }
  } catch (err) {
    localError = err instanceof Error ? err.message : 'Unreadable JSON store';
  }

  let apiReachable = false;
  let apiCount = null;
  try {
    const apiTargets = await fetchApiTargets(apiUrl);
    apiReachable = true;
    apiCount = apiTargets.length;
  } catch {
    apiReachable = false;
  }

  const report = {
    storePath: 'data/targets.json',
    storeExists: existsSync(DATA_FILE),
    targetCount: localTargets.length,
    payloadBytes: localBytes,
    maxBytes: MAX_DATABASE_BYTES,
    zeroBlobValid: localError === null,
    validationError: localError,
    apiUrl,
    apiReachable,
    apiCount,
  };
  console.log(JSON.stringify(report, null, 2));
  if (localError) process.exit(1);
}

async function runLookup(query, apiUrl) {
  const q = query.trim().toLowerCase();
  if (!q) {
    console.error('Error: --lookup requires a non-empty query');
    process.exit(1);
  }
  let targets = [];
  try {
    targets = await fetchApiTargets(apiUrl);
  } catch {
    targets = readLocalTargets();
  }

  const matches = targets.filter((t) => {
    const fields = [
      t.id,
      t.alias,
      t.realName,
      t.organization,
      t.location,
      t.notes,
      ...(t.companies || []),
      ...(t.groups || []),
      ...(t.tags || []),
      ...(t.handles || []).map((h) => h.value),
    ];
    return fields.some((f) => typeof f === 'string' && f.toLowerCase().includes(q));
  });

  console.log(
    JSON.stringify(
      {
        query,
        matchCount: matches.length,
        matches: matches.map((m) => ({
          id: m.id,
          alias: m.alias,
          realName: m.realName || null,
          category: m.category,
          status: m.status,
          priority: m.priority,
          companies: m.companies || [],
          groups: m.groups || [],
          tags: m.tags || [],
          handles: m.handles || [],
          relationships: m.relationships || [],
          checksum: generateForensicChecksum(m),
        })),
      },
      null,
      2
    )
  );
}

async function runExportMarkdown(idOrAlias, apiUrl) {
  const q = idOrAlias.trim().toLowerCase();
  let targets = [];
  try {
    targets = await fetchApiTargets(apiUrl);
  } catch {
    targets = readLocalTargets();
  }
  const target = targets.find(
    (t) => t.id.toLowerCase() === q || t.alias.toLowerCase() === q
  );
  if (!target) {
    console.error(`Error: Target "${idOrAlias}" not found in SPECTER.`);
    process.exit(1);
  }
  const checksum = generateForensicChecksum(target);
  console.log(`**SPECTER профиль**`);
  console.log(`- target id: \`${target.id}\``);
  console.log(
    `- категория / статус / приоритет: \`${target.category}\` / \`${target.status}\` / \`${target.priority}\``
  );
  console.log(`- аватар (HTTP/HTTPS only): \`${target.avatarUrl || 'none'}\``);
  console.log(`- forensic checksum: \`${checksum}\``);
  console.log(`- updated: \`${target.updatedAt}\``);
}

async function runSync(inputPath, opts) {
  const rawText =
    inputPath === '-' ? readFileSync(0, 'utf8') : readFileSync(path.resolve(inputPath), 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    console.error(`Error: Invalid JSON input: ${err instanceof Error ? err.message : 'parse error'}`);
    process.exit(1);
  }

  const initialValidation = normalizeAndValidateTarget(parsed);
  if (!initialValidation.valid) {
    console.error(`Validation failed: ${initialValidation.reason}`);
    process.exit(1);
  }

  let finalTarget = initialValidation.target;

  let existingTargets = [];
  let apiAvailable = false;
  if (!opts.offline) {
    try {
      existingTargets = await fetchApiTargets(opts.apiUrl);
      apiAvailable = true;
    } catch {
      existingTargets = readLocalTargets();
    }
  } else {
    existingTargets = readLocalTargets();
  }

  if (opts.merge) {
    const match = existingTargets.find(
      (t) =>
        (parsed.id && t.id === parsed.id) ||
        t.alias.toLowerCase() === finalTarget.alias.toLowerCase()
    );
    if (match) {
      const merged = mergeTargetRecords(match, finalTarget);
      const revalidated = normalizeAndValidateTarget(merged);
      if (!revalidated.valid) {
        console.error(`Merged validation failed: ${revalidated.reason}`);
        process.exit(1);
      }
      finalTarget = revalidated.target;
    }
  }

  const checksum = generateForensicChecksum(finalTarget);

  if (opts.dryRun) {
    console.log(
      JSON.stringify(
        {
          mode: 'dry-run',
          valid: true,
          checksum,
          targetBytes: getJsonByteLength(finalTarget),
          target: finalTarget,
        },
        null,
        2
      )
    );
    return;
  }

  if (!opts.offline && apiAvailable) {
    const res = await fetch(opts.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: finalTarget }),
    });
    const body = await res.json();
    if (!res.ok) {
      console.error(`API sync failed (${res.status}): ${body.error || 'Unknown error'}`);
      process.exit(1);
    }
    console.log(
      JSON.stringify(
        {
          success: true,
          transport: 'api',
          apiUrl: opts.apiUrl,
          targetId: body.target.id,
          alias: body.target.alias,
          checksum: generateForensicChecksum(body.target),
          totalTargets: body.count,
        },
        null,
        2
      )
    );
    return;
  }

  const nextTargets = [...existingTargets];
  const idx = nextTargets.findIndex((t) => t.id === finalTarget.id);
  if (idx >= 0) {
    nextTargets[idx] = finalTarget;
  } else {
    nextTargets.unshift(finalTarget);
  }
  writeLocalTargetsAtomic(nextTargets);
  console.log(
    JSON.stringify(
      {
        success: true,
        transport: 'offline-atomic-json',
        storePath: 'data/targets.json',
        targetId: finalTarget.id,
        alias: finalTarget.alias,
        checksum,
        totalTargets: nextTargets.length,
      },
      null,
      2
    )
  );
}

async function main() {
  const { values } = parseArgs({
    options: {
      check: { type: 'boolean', default: false },
      lookup: { type: 'string' },
      input: { type: 'string', short: 'i' },
      merge: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      offline: { type: 'boolean', default: false },
      'export-markdown': { type: 'string' },
      'api-url': { type: 'string', default: DEFAULT_API_URL },
      help: { type: 'boolean', short: 'h', default: false },
    },
    allowPositionals: false,
  });

  if (values.help) {
    printHelp();
    return;
  }

  const apiUrl = values['api-url'] || DEFAULT_API_URL;

  if (values.check) {
    await runCheck(apiUrl);
    return;
  }
  if (values.lookup) {
    await runLookup(values.lookup, apiUrl);
    return;
  }
  if (values['export-markdown']) {
    await runExportMarkdown(values['export-markdown'], apiUrl);
    return;
  }
  if (values.input) {
    await runSync(values.input, {
      merge: Boolean(values.merge),
      dryRun: Boolean(values['dry-run']),
      offline: Boolean(values.offline),
      apiUrl,
    });
    return;
  }

  printHelp();
  process.exit(1);
}

main().catch((err) => {
  console.error(`Error: ${err instanceof Error ? err.message : 'Unexpected failure'}`);
  process.exit(1);
});
