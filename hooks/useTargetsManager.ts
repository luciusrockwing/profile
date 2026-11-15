'use client';

import { useState, useEffect, useCallback } from 'react';
import { OsintTarget } from '@/lib/osint-types';
import { INITIAL_TARGETS } from '@/lib/seed-data';
import {
  removeTargetAndCleanRelationships,
  syncRelationshipTargetNames,
} from '@/lib/osint-engine';
import { readCachedTargets, writeCachedTargets } from '@/lib/browser-utils';

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  const data = await res.json().catch(() => ({}));
  return typeof data?.error === 'string' ? data.error : fallback;
}

export function useTargetsManager() {
  const [targets, setTargets] = useState<OsintTarget[]>(INITIAL_TARGETS);
  const [isLoading, setIsLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    fetch('/api/profiles')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(await parseErrorMessage(res, `Database load failed (HTTP ${res.status})`));
        }
        return res.json();
      })
      .then((data) => {
        if (!isMounted || !Array.isArray(data?.targets)) return;
        setTargets(data.targets);
        setActionError(null);
        writeCachedTargets(data.targets);
      })
      .catch((err) => {
        const message =
          err instanceof Error ? err.message : 'Failed to load targets from database.';
        console.error('API fetch error:', message);
        if (!isMounted) return;
        setActionError(message);
        const cached = readCachedTargets();
        if (cached) setTargets(cached);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const persistTarget = useCallback(async (target: OsintTarget): Promise<OsintTarget> => {
    const res = await fetch('/api/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(typeof data?.error === 'string' ? data.error : 'Failed to save profile');
    }

    const savedTarget: OsintTarget = data.target || target;

    if (Array.isArray(data.targets)) {
      setTargets(data.targets);
      writeCachedTargets(data.targets);
    } else {
      setTargets((prev) => {
        const existingIdx = prev.findIndex((t) => t.id === savedTarget.id);
        const replaced =
          existingIdx >= 0
            ? prev.map((t) => (t.id === savedTarget.id ? savedTarget : t))
            : [savedTarget, ...prev];
        const updated = syncRelationshipTargetNames(replaced, savedTarget);
        writeCachedTargets(updated);
        return updated;
      });
    }

    setActionError(null);
    return savedTarget;
  }, []);

  const deleteTarget = useCallback(async (id: string): Promise<void> => {
    setActionError(null);
    const res = await fetch(`/api/profiles?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(typeof data?.error === 'string' ? data.error : 'Failed to delete target');
    }

    if (Array.isArray(data.targets)) {
      setTargets(data.targets);
      writeCachedTargets(data.targets);
    } else {
      setTargets((prev) => {
        const updated = removeTargetAndCleanRelationships(prev, id);
        writeCachedTargets(updated);
        return updated;
      });
    }
  }, []);

  const resetDatabase = useCallback(async (): Promise<void> => {
    const res = await fetch('/api/profiles', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset' }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(typeof data?.error === 'string' ? data.error : 'Failed to reset database');
    }

    const nextTargets: OsintTarget[] = data.targets || INITIAL_TARGETS;
    setTargets(nextTargets);
    setActionError(null);
    writeCachedTargets(nextTargets);
  }, []);

  const importDatabase = useCallback(async (newTargets: OsintTarget[]): Promise<void> => {
    const res = await fetch('/api/profiles', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'import', targets: newTargets }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(typeof data?.error === 'string' ? data.error : 'Failed to import targets');
    }

    const nextTargets: OsintTarget[] = data.targets || newTargets;
    setTargets(nextTargets);
    setActionError(null);
    writeCachedTargets(nextTargets);
  }, []);

  return {
    targets,
    isLoading,
    actionError,
    setActionError,
    persistTarget,
    deleteTarget,
    resetDatabase,
    importDatabase,
  };
}
