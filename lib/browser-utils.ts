import { OsintTarget } from './osint-types';

const TARGETS_CACHE_KEY = 'specter_osint_targets';

export function readCachedTargets(): OsintTarget[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TARGETS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OsintTarget[]) : null;
  } catch {
    return null;
  }
}

export function writeCachedTargets(targets: OsintTarget[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TARGETS_CACHE_KEY, JSON.stringify(targets));
  } catch {
    // ignore storage quota errors
  }
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = 'text/plain;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
