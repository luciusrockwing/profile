import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { OsintTarget } from '@/lib/osint-types';
import { INITIAL_TARGETS } from '@/lib/seed-data';
import {
  MAX_DATABASE_BYTES,
  getJsonByteLength,
  normalizeAndValidateTarget,
  validateImportBatch,
  removeTargetAndCleanRelationships,
  syncRelationshipTargetNames,
} from '@/lib/osint-engine';
import {
  readTargetsStoreAsync,
  writeTargetsAtomicAsync,
  withWriteLock,
} from '@/lib/targets-store';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'targets.json');

function jsonError(message: string, status: number, err?: unknown) {
  if (status >= 500 && err !== undefined) {
    console.error(message, err instanceof Error ? err.message : 'Unknown error');
  }
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  try {
    const targets = await readTargetsStoreAsync(DATA_FILE, INITIAL_TARGETS);
    return NextResponse.json({ targets, count: targets.length });
  } catch (err) {
    return jsonError('Database file is corrupted or unreadable.', 500, err);
  }
}

export async function POST(req: NextRequest) {
  let body: { target?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON request payload.', 400);
  }

  const validation = normalizeAndValidateTarget(body?.target);
  if (!validation.valid) {
    return jsonError(validation.reason, 400);
  }

  try {
    const result = await withWriteLock(async () => {
      let targets = await readTargetsStoreAsync(DATA_FILE, INITIAL_TARGETS);
      const existingIndex = targets.findIndex((t) => t.id === validation.target.id);
      const now = new Date().toISOString();

      const cleanTarget: OsintTarget = {
        ...validation.target,
        createdAt:
          existingIndex >= 0
            ? targets[existingIndex].createdAt || validation.target.createdAt
            : validation.target.createdAt || now,
        updatedAt: now,
      };

      if (existingIndex >= 0) {
        targets[existingIndex] = cleanTarget;
        targets = syncRelationshipTargetNames(targets, cleanTarget);
      } else {
        targets.unshift(cleanTarget);
      }

      const payloadBytes = getJsonByteLength(targets);
      if (payloadBytes > MAX_DATABASE_BYTES) {
        return {
          status: 400 as const,
          error: `Database size limit (${(MAX_DATABASE_BYTES / 1024).toFixed(0)} KB) exceeded.`,
        };
      }

      await writeTargetsAtomicAsync(DATA_FILE, targets);
      return { status: 200 as const, target: cleanTarget, targets };
    });

    if (result.status !== 200) {
      return jsonError(result.error, result.status);
    }

    return NextResponse.json({
      success: true,
      target: result.target,
      targets: result.targets,
      count: result.targets.length,
    });
  } catch (err) {
    return jsonError('Server error saving profile', 500, err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id')?.trim();

    if (!id) {
      return jsonError('Target ID is required', 400);
    }

    const targets = await withWriteLock(async () => {
      const existing = await readTargetsStoreAsync(DATA_FILE, INITIAL_TARGETS);
      const nextTargets = removeTargetAndCleanRelationships(existing, id);
      await writeTargetsAtomicAsync(DATA_FILE, nextTargets);
      return nextTargets;
    });

    return NextResponse.json({ success: true, targets, count: targets.length });
  } catch (err) {
    return jsonError('Server error deleting profile', 500, err);
  }
}

export async function PUT(req: NextRequest) {
  let body: { action?: unknown; targets?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON request payload.', 400);
  }

  if (body?.action === 'reset') {
    try {
      const resetTargets = await withWriteLock(async () => {
        const seedCopy = structuredClone(INITIAL_TARGETS);
        await writeTargetsAtomicAsync(DATA_FILE, seedCopy);
        return seedCopy;
      });
      return NextResponse.json({
        success: true,
        targets: resetTargets,
        count: resetTargets.length,
      });
    } catch (err) {
      return jsonError('Server error resetting database', 500, err);
    }
  }

  if (body?.action === 'import') {
    const batch = validateImportBatch(body.targets);
    if (!batch.valid) {
      return jsonError(batch.reason, 400);
    }

    try {
      const imported = await withWriteLock(async () => {
        await writeTargetsAtomicAsync(DATA_FILE, batch.targets);
        return batch.targets;
      });
      return NextResponse.json({
        success: true,
        targets: imported,
        count: imported.length,
      });
    } catch (err) {
      return jsonError('Server error importing database', 500, err);
    }
  }

  return jsonError('Unknown action', 400);
}
