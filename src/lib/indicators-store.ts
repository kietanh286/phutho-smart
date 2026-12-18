import fs from 'node:fs/promises';
import path from 'node:path';
import { IndicatorItem, SyncConfig } from '@/types/indicator';
import { createInitialIndicators } from './seed-indicators';

export interface StoredPortalState {
  indicators: IndicatorItem[];
  syncConfig: SyncConfig;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'portal-state.json');
const REDIS_KEY = 'phutho_smart_portal_state_v1';

function getRedisCreds(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ''), token };
}

export function getDefaultState(): StoredPortalState {
  return {
    indicators: createInitialIndicators(),
    syncConfig: {
      activePeriod: 'NAM',
      periodDeadline: '31/12/2026',
      googleSheetUrl: '',
      appsScriptUrl: '',
      lastSyncedAt: null,
      mode: 'simulation',
    },
    updatedAt: new Date().toISOString(),
  };
}

export async function readPortalState(): Promise<{
  state: StoredPortalState;
  backend: 'redis' | 'file' | 'seed';
}> {
  const redis = getRedisCreds();
  if (redis) {
    try {
      const res = await fetch(`${redis.url}/get/${REDIS_KEY}`, {
        headers: { Authorization: `Bearer ${redis.token}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const json = (await res.json()) as { result?: string | null };
        if (json.result) {
          const parsed = JSON.parse(json.result) as StoredPortalState;
          if (Array.isArray(parsed.indicators) && parsed.indicators.length > 0) {
            return { state: parsed, backend: 'redis' };
          }
        }
      }
    } catch {
      // Fallback below
    }
  }

  // Local filesystem (hoạt động khi chạy local / VPS)
  if (!process.env.VERCEL) {
    try {
      const raw = await fs.readFile(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as StoredPortalState;
      if (Array.isArray(parsed.indicators) && parsed.indicators.length > 0) {
        return { state: parsed, backend: 'file' };
      }
    } catch {
      // File chưa tồn tại -> dùng seed
    }
  }

  return { state: getDefaultState(), backend: 'seed' };
}

export async function writePortalState(
  next: Omit<StoredPortalState, 'updatedAt'>
): Promise<{ ok: boolean; backend: 'redis' | 'file' | 'none' }> {
  const payload: StoredPortalState = {
    ...next,
    updatedAt: new Date().toISOString(),
  };

  const redis = getRedisCreds();
  if (redis) {
    try {
      const res = await fetch(`${redis.url}/set/${REDIS_KEY}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redis.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(JSON.stringify(payload)),
      });
      if (res.ok) {
        return { ok: true, backend: 'redis' };
      }
    } catch {
      // Fallback below
    }
  }

  if (!process.env.VERCEL) {
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(DATA_FILE, JSON.stringify(payload, null, 2), 'utf8');
      return { ok: true, backend: 'file' };
    } catch {
      return { ok: false, backend: 'none' };
    }
  }

  return { ok: false, backend: 'none' };
}
