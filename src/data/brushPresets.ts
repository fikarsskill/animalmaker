import type { FurTuftStyle } from '../types/animal';

export interface FurBrushPresetSettings {
  paintMode: 'brush' | 'single';
  tuftStyle: FurTuftStyle;
  forks: 1 | 2 | 3 | 4;
  mirrorX: boolean;
  customColor: string | null;
  length: number;
  width: number;
  thickness: number;
  curve: number;
  flare: number;
}

export interface FurBrushPresetRecord {
  version: number;
  name: string;
  slug: string;
  fileName: string;
  updatedAt: string;
  settings: FurBrushPresetSettings;
}

const LS_BRUSH_PRESETS_KEY = 'whimsysculpt_fur_brush_presets_v1';

export function buildBrushPresetIdentity(rawName: string): {
  cleanName: string;
  slug: string;
  fileName: string;
} {
  const cleanName = rawName.trim();
  const stripped = cleanName
    .replace(/\.json$/i, '')
    .replace(/^modekuas_/i, '')
    .trim();
  const slug = stripped
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return {
    cleanName: cleanName || slug,
    slug,
    fileName: slug ? `modekuas_${slug}.json` : '',
  };
}

function normalizeBrushSettings(raw: unknown): FurBrushPresetSettings | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const styleVal = r.tuftStyle;
  const tuftStyle: FurTuftStyle =
    styleVal === 'short' ||
    styleVal === 'long' ||
    styleVal === 'spiky' ||
    styleVal === 'curly' ||
    styleVal === 'fluffy'
      ? styleVal
      : 'long';
  const rawForks = Number(r.forks ?? 1);
  const forks = (
    rawForks >= 1 && rawForks <= 4 ? Math.round(rawForks) : 1
  ) as 1 | 2 | 3 | 4;

  return {
    paintMode: r.paintMode === 'single' ? 'single' : 'brush',
    tuftStyle,
    forks,
    mirrorX: typeof r.mirrorX === 'boolean' ? r.mirrorX : true,
    customColor:
      typeof r.customColor === 'string' && r.customColor.trim()
        ? r.customColor
        : null,
    length:
      typeof r.length === 'number' && Number.isFinite(r.length) ? r.length : 1.0,
    width:
      typeof r.width === 'number' && Number.isFinite(r.width) ? r.width : 1.0,
    thickness:
      typeof r.thickness === 'number' && Number.isFinite(r.thickness)
        ? r.thickness
        : 1.0,
    curve:
      typeof r.curve === 'number' && Number.isFinite(r.curve) ? r.curve : 0.0,
    flare:
      typeof r.flare === 'number' && Number.isFinite(r.flare) ? r.flare : 0.018,
  };
}

function normalizePresetRecord(raw: unknown): FurBrushPresetRecord | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const settings = normalizeBrushSettings(r.settings);
  if (!settings) return null;
  const rawName = typeof r.name === 'string' ? r.name.trim() : '';
  const rawFile = typeof r.fileName === 'string' ? r.fileName.trim() : '';
  const identity = buildBrushPresetIdentity(rawName || rawFile);
  const fileName = rawFile.startsWith('modekuas_') && rawFile.endsWith('.json')
    ? rawFile
    : identity.fileName;
  if (!fileName) return null;
  const slug =
    typeof r.slug === 'string' && r.slug.trim() ? r.slug.trim() : identity.slug;
  return {
    version: typeof r.version === 'number' ? r.version : 1,
    name: identity.cleanName || slug,
    slug,
    fileName,
    updatedAt:
      typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
    settings,
  };
}

const bundledModules = import.meta.glob('./brushPresets/*.json', {
  eager: true,
}) as Record<string, { default?: unknown } | unknown>;

function readBundledBrushPresets(): FurBrushPresetRecord[] {
  const list: FurBrushPresetRecord[] = [];
  for (const [filePath, mod] of Object.entries(bundledModules)) {
    const raw =
      typeof mod === 'object' && mod !== null && 'default' in mod
        ? (mod as { default: unknown }).default
        : mod;
    const baseName = filePath.split('/').pop() ?? '';
    if (!baseName.startsWith('modekuas_')) continue;
    const rec = normalizePresetRecord(
      typeof raw === 'object' && raw !== null
        ? { fileName: baseName, ...(raw as Record<string, unknown>) }
        : null
    );
    if (rec) list.push(rec);
  }
  return list;
}

function readLocalCache(): FurBrushPresetRecord[] {
  try {
    const raw = window.localStorage.getItem(LS_BRUSH_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizePresetRecord)
      .filter((x): x is FurBrushPresetRecord => x !== null);
  } catch {
    return [];
  }
}

function writeLocalCache(presets: FurBrushPresetRecord[]): void {
  try {
    window.localStorage.setItem(LS_BRUSH_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // ignore storage quota errors
  }
}

function mergePresetLists(
  primary: FurBrushPresetRecord[],
  secondary: FurBrushPresetRecord[]
): FurBrushPresetRecord[] {
  const map = new Map<string, FurBrushPresetRecord>();
  for (const p of secondary) {
    map.set(p.fileName, p);
  }
  for (const p of primary) {
    map.set(p.fileName, p);
  }
  return Array.from(map.values()).sort((a, b) =>
    a.name.localeCompare(b.name, 'id')
  );
}

export async function fetchBrushPresets(): Promise<FurBrushPresetRecord[]> {
  const bundled = readBundledBrushPresets();
  const cached = readLocalCache();
  try {
    const res = await fetch('/api/brush-presets');
    if (res.ok) {
      const data = (await res.json()) as { presets?: unknown[] };
      const diskList = Array.isArray(data.presets)
        ? data.presets
            .map(normalizePresetRecord)
            .filter((x): x is FurBrushPresetRecord => x !== null)
        : [];
      writeLocalCache(diskList);
      return diskList;
    }
  } catch {
    // fallback to bundled + cached
  }
  return mergePresetLists(cached, bundled);
}

export async function saveBrushPreset(
  rawName: string,
  settings: FurBrushPresetSettings
): Promise<{
  preset: FurBrushPresetRecord;
  presets: FurBrushPresetRecord[];
  overwritten: boolean;
}> {
  const id = buildBrushPresetIdentity(rawName);
  if (!id.slug || !id.fileName) {
    throw new Error('Namai preset terlebih dahulu sebelum menyimpan.');
  }

  const normalized = normalizeBrushSettings(settings)!;
  try {
    const res = await fetch('/api/brush-presets/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: id.cleanName,
        settings: normalized,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      overwritten?: boolean;
      preset?: unknown;
      presets?: unknown[];
    };
    if (!res.ok) {
      throw new Error(data.error || 'Gagal menyimpan preset kuas ke JSON.');
    }
    const preset = normalizePresetRecord(data.preset);
    const presets = Array.isArray(data.presets)
      ? data.presets
          .map(normalizePresetRecord)
          .filter((x): x is FurBrushPresetRecord => x !== null)
      : preset
        ? [preset]
        : [];
    if (!preset) {
      throw new Error('Respons server preset kuas tidak valid.');
    }
    writeLocalCache(presets);
    return {
      preset,
      presets,
      overwritten: Boolean(data.overwritten),
    };
  } catch (err) {
    // If API server is unreachable (e.g. static build), fall back to localStorage
    if (err instanceof TypeError) {
      const existing = readLocalCache();
      const overwritten = existing.some((p) => p.fileName === id.fileName);
      const preset: FurBrushPresetRecord = {
        version: 1,
        name: id.cleanName,
        slug: id.slug,
        fileName: id.fileName,
        updatedAt: new Date().toISOString(),
        settings: normalized,
      };
      const merged = mergePresetLists([preset], existing);
      writeLocalCache(merged);
      return { preset, presets: merged, overwritten };
    }
    throw err;
  }
}
