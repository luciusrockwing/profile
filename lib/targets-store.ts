import fs from 'fs';
import fsPromises from 'fs/promises';
import path from 'path';
import { OsintTarget } from './osint-types';

let writeQueue: Promise<unknown> = Promise.resolve();

interface StoreCacheEntry {
  mtimeMs: number;
  targets: OsintTarget[];
}

const storeCache = new Map<string, StoreCacheEntry>();

/**
 * Serializes asynchronous read-modify-write mutations within the Node.js process
 * so concurrent API requests never race or drop updates.
 */
export function withWriteLock<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function parseTargetsJson(raw: string): OsintTarget[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Targets database file contains malformed JSON.');
  }

  if (!Array.isArray(parsed)) {
    throw new Error('Targets database root payload must be a JSON array.');
  }

  return parsed as OsintTarget[];
}

/**
 * Synchronous store reader (preserved for tests and CLI tooling).
 */
export function readTargetsStore(filePath: string, seedTargets: OsintTarget[]): OsintTarget[] {
  if (!fs.existsSync(filePath)) {
    const initial = structuredClone(seedTargets);
    writeTargetsAtomic(filePath, initial);
    return initial;
  }

  let raw: string;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    throw new Error(
      `Failed to read targets store: ${err instanceof Error ? err.message : 'I/O error'}`
    );
  }

  return parseTargetsJson(raw);
}

/**
 * Synchronous atomic writer (preserved for tests and CLI tooling).
 */
export function writeTargetsAtomic(filePath: string, targets: OsintTarget[]): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const tmpFile = path.join(
    dir,
    `.${path.basename(filePath)}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );

  try {
    const payload = JSON.stringify(targets, null, 2);
    fs.writeFileSync(tmpFile, payload, 'utf8');
    fs.renameSync(tmpFile, filePath);
    storeCache.delete(filePath);
  } catch (err) {
    if (fs.existsSync(tmpFile)) {
      try {
        fs.unlinkSync(tmpFile);
      } catch {
        // ignore temp cleanup failure
      }
    }
    throw err;
  }
}

/**
 * Non-blocking async store reader with mtimeMs cache validation.
 * - Seeds automatically ONLY when the file does not exist (ENOENT).
 * - Fails loudly when unreadable or malformed JSON.
 * - Re-reads immediately if external processes modify the file on disk.
 */
export async function readTargetsStoreAsync(
  filePath: string,
  seedTargets: OsintTarget[]
): Promise<OsintTarget[]> {
  let stat: fs.Stats;
  try {
    stat = await fsPromises.stat(filePath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      const initial = structuredClone(seedTargets);
      await writeTargetsAtomicAsync(filePath, initial);
      return structuredClone(initial);
    }
    throw new Error(
      `Failed to read targets store: ${err instanceof Error ? err.message : 'I/O error'}`
    );
  }

  const cached = storeCache.get(filePath);
  if (cached && cached.mtimeMs === stat.mtimeMs) {
    return structuredClone(cached.targets);
  }

  let raw: string;
  try {
    raw = await fsPromises.readFile(filePath, 'utf8');
  } catch (err) {
    throw new Error(
      `Failed to read targets store: ${err instanceof Error ? err.message : 'I/O error'}`
    );
  }

  const parsed = parseTargetsJson(raw);
  storeCache.set(filePath, { mtimeMs: stat.mtimeMs, targets: parsed });
  return structuredClone(parsed);
}

/**
 * Non-blocking atomic writer via temp file + rename.
 * Updates the mtime-validated cache on completion.
 */
export async function writeTargetsAtomicAsync(
  filePath: string,
  targets: OsintTarget[]
): Promise<void> {
  const dir = path.dirname(filePath);
  await fsPromises.mkdir(dir, { recursive: true });

  const tmpFile = path.join(
    dir,
    `.${path.basename(filePath)}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );

  try {
    const payload = JSON.stringify(targets, null, 2);
    await fsPromises.writeFile(tmpFile, payload, 'utf8');
    await fsPromises.rename(tmpFile, filePath);
    const stat = await fsPromises.stat(filePath);
    storeCache.set(filePath, { mtimeMs: stat.mtimeMs, targets: structuredClone(targets) });
  } catch (err) {
    storeCache.delete(filePath);
    try {
      await fsPromises.unlink(tmpFile);
    } catch {
      // ignore temp cleanup failure
    }
    throw err;
  }
}
