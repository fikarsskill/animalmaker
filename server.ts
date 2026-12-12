import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ANIMALS_DIR = path.resolve(__dirname, 'src/data/animals');
const BRUSH_PRESETS_DIR = path.resolve(__dirname, 'src/data/brushPresets');
const SPECIALS_FILE = path.resolve(__dirname, 'src/data/specialOverrides.json');
const DIST_DIR = path.resolve(__dirname, 'dist');

interface PresetFileDiskEntry {
  filePath: string;
  id: string;
  data: Record<string, unknown>;
}

function buildBrushPresetIdentity(rawName: string): {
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

async function listBrushPresetsFromDisk(): Promise<Array<Record<string, unknown>>> {
  let entries;
  try {
    entries = await fs.readdir(BRUSH_PRESETS_DIR, { withFileTypes: true });
  } catch {
    return [];
  }
  const presets: Array<Record<string, unknown>> = [];
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    if (!entry.name.startsWith('modekuas_')) continue;
    const fullPath = path.join(BRUSH_PRESETS_DIR, entry.name);
    try {
      const rawText = await fs.readFile(fullPath, 'utf-8');
      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      if (typeof parsed.settings !== 'object' || parsed.settings === null) continue;
      const slug = entry.name.replace(/^modekuas_/, '').replace(/\.json$/i, '');
      const name =
        typeof parsed.name === 'string' && parsed.name.trim()
          ? parsed.name.trim()
          : slug.replace(/[_-]+/g, ' ');
      presets.push({
        version: typeof parsed.version === 'number' ? parsed.version : 1,
        name,
        slug,
        fileName: entry.name,
        updatedAt:
          typeof parsed.updatedAt === 'string'
            ? parsed.updatedAt
            : new Date().toISOString(),
        settings: parsed.settings,
      });
    } catch (err) {
      console.warn(`[WhimsySculpt] Failed to read brush preset ${fullPath}:`, err);
    }
  }
  presets.sort((a, b) =>
    String(a.name ?? '').localeCompare(String(b.name ?? ''), 'id')
  );
  return presets;
}

async function listJsonFilesRecursive(dir: string): Promise<string[]> {
  const results: string[] = [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await listJsonFilesRecursive(full);
      results.push(...nested);
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      results.push(full);
    }
  }
  return results;
}

async function loadAllPresetFilesFromDisk(): Promise<PresetFileDiskEntry[]> {
  const files = await listJsonFilesRecursive(ANIMALS_DIR);
  const loaded: PresetFileDiskEntry[] = [];
  for (const filePath of files) {
    try {
      const rawText = await fs.readFile(filePath, 'utf-8');
      const data = JSON.parse(rawText) as Record<string, unknown>;
      const slug = path.basename(filePath, '.json');
      const id =
        typeof data.id === 'string' && data.id.trim() ? data.id.trim() : slug;
      loaded.push({ filePath, id, data });
    } catch (err) {
      console.warn(`[WhimsySculpt] Failed to read preset ${filePath}:`, err);
    }
  }
  return loaded;
}

interface SpecialStoreFile {
  version: number;
  entries: Array<Record<string, unknown>>;
}

async function readSpecialsFromDisk(): Promise<SpecialStoreFile> {
  try {
    const raw = await fs.readFile(SPECIALS_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<SpecialStoreFile>;
    return {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
    };
  } catch {
    return { version: 1, entries: [] };
  }
}

async function writeSpecialsToDisk(store: SpecialStoreFile): Promise<void> {
  await fs.mkdir(path.dirname(SPECIALS_FILE), { recursive: true });
  await fs.writeFile(SPECIALS_FILE, JSON.stringify(store, null, 2) + '\n', 'utf-8');
}

function isValidAnimalNode(node: unknown): node is Record<string, unknown> {
  return (
    typeof node === 'object' &&
    node !== null &&
    typeof (node as Record<string, unknown>).id === 'string' &&
    Array.isArray((node as Record<string, unknown>).children)
  );
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/presets/snapshot', async (_req: Request, res: Response) => {
    try {
      const presets = await loadAllPresetFilesFromDisk();
      const specials = await readSpecialsFromDisk();
      const presetMap: Record<string, Record<string, unknown>> = {};
      for (const item of presets) {
        presetMap[item.id] = item.data;
      }
      res.json({
        presets: presetMap,
        specials: specials.entries,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load preset snapshot',
      });
    }
  });

  app.post('/api/presets/update-base', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        presetId?: string;
        tree?: unknown;
        overrideTier1PartRules?: boolean;
      };
      const presetId = typeof body?.presetId === 'string' ? body.presetId.trim() : '';
      if (!presetId || !isValidAnimalNode(body?.tree)) {
        res.status(400).json({ error: 'presetId dan tree valid wajib diisi.' });
        return;
      }

      const presets = await loadAllPresetFilesFromDisk();
      const found = presets.find((p) => p.id === presetId);
      if (!found) {
        res.status(404).json({ error: `File JSON preset '${presetId}' tidak ditemukan.` });
        return;
      }

      const nextData: Record<string, unknown> = {
        ...found.data,
        tree: body.tree,
      };
      if (body.overrideTier1PartRules) {
        nextData.overrideTier1PartRules = true;
      }

      await fs.writeFile(
        found.filePath,
        JSON.stringify(nextData, null, 2) + '\n',
        'utf-8'
      );

      res.json({
        ok: true,
        presetId,
        filePath: path.relative(__dirname, found.filePath),
        data: nextData,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal menyimpan file JSON preset.',
      });
    }
  });

  app.post('/api/specials/save', async (req: Request, res: Response) => {
    try {
      const entry = req.body?.entry as Record<string, unknown> | undefined;
      if (
        !entry ||
        typeof entry.id !== 'string' ||
        typeof entry.presetId !== 'string' ||
        typeof entry.patch !== 'object' ||
        entry.patch === null
      ) {
        res.status(400).json({ error: 'Data Special Override tidak valid.' });
        return;
      }

      const store = await readSpecialsFromDisk();
      const idx = store.entries.findIndex((e) => e.id === entry.id);
      if (idx >= 0) {
        store.entries[idx] = entry;
      } else {
        store.entries.push(entry);
      }
      await writeSpecialsToDisk(store);

      res.json({ ok: true, entry, entries: store.entries });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal menyimpan Special Override.',
      });
    }
  });

  app.post('/api/specials/delete', async (req: Request, res: Response) => {
    try {
      const id = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
      if (!id) {
        res.status(400).json({ error: 'ID Special wajib diisi.' });
        return;
      }
      const store = await readSpecialsFromDisk();
      store.entries = store.entries.filter((e) => e.id !== id);
      await writeSpecialsToDisk(store);

      res.json({ ok: true, id, entries: store.entries });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal menghapus Special Override.',
      });
    }
  });

  app.get('/api/brush-presets', async (_req: Request, res: Response) => {
    try {
      const presets = await listBrushPresetsFromDisk();
      res.json({ presets });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal memuat preset kuas.',
      });
    }
  });

  app.post('/api/brush-presets/save', async (req: Request, res: Response) => {
    try {
      const rawName = typeof req.body?.name === 'string' ? req.body.name : '';
      const rawSettings = req.body?.settings as Record<string, unknown> | undefined;
      const identity = buildBrushPresetIdentity(rawName);
      if (!identity.slug || !identity.fileName) {
        res.status(400).json({
          error: 'Namai preset terlebih dahulu sebelum menyimpan (gunakan huruf/angka).',
        });
        return;
      }
      if (!rawSettings || typeof rawSettings !== 'object') {
        res.status(400).json({ error: 'Pengaturan kuas tidak valid.' });
        return;
      }

      const rawForks = Number(rawSettings.forks ?? 1);
      const forks = rawForks >= 1 && rawForks <= 4 ? Math.round(rawForks) : 1;
      const styleVal = rawSettings.tuftStyle;
      const tuftStyle =
        styleVal === 'short' ||
        styleVal === 'long' ||
        styleVal === 'spiky' ||
        styleVal === 'curly' ||
        styleVal === 'fluffy'
          ? styleVal
          : 'long';

      const cleanSettings = {
        paintMode: rawSettings.paintMode === 'single' ? 'single' : 'brush',
        tuftStyle,
        forks,
        mirrorX: typeof rawSettings.mirrorX === 'boolean' ? rawSettings.mirrorX : true,
        customColor:
          typeof rawSettings.customColor === 'string' && rawSettings.customColor.trim()
            ? rawSettings.customColor
            : null,
        length:
          typeof rawSettings.length === 'number' && Number.isFinite(rawSettings.length)
            ? rawSettings.length
            : 1.0,
        width:
          typeof rawSettings.width === 'number' && Number.isFinite(rawSettings.width)
            ? rawSettings.width
            : 1.0,
        thickness:
          typeof rawSettings.thickness === 'number' &&
          Number.isFinite(rawSettings.thickness)
            ? rawSettings.thickness
            : 1.0,
        curve:
          typeof rawSettings.curve === 'number' && Number.isFinite(rawSettings.curve)
            ? rawSettings.curve
            : 0.0,
        flare:
          typeof rawSettings.flare === 'number' && Number.isFinite(rawSettings.flare)
            ? rawSettings.flare
            : 0.018,
      };

      await fs.mkdir(BRUSH_PRESETS_DIR, { recursive: true });
      const filePath = path.join(BRUSH_PRESETS_DIR, identity.fileName);
      let overwritten = false;
      try {
        await fs.access(filePath);
        overwritten = true;
      } catch {
        overwritten = false;
      }

      const record = {
        version: 1,
        name: identity.cleanName,
        slug: identity.slug,
        fileName: identity.fileName,
        updatedAt: new Date().toISOString(),
        settings: cleanSettings,
      };

      await fs.writeFile(
        filePath,
        JSON.stringify(record, null, 2) + '\n',
        'utf-8'
      );

      const presets = await listBrushPresetsFromDisk();
      res.json({
        ok: true,
        overwritten,
        preset: record,
        presets,
      });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan preset kuas ke JSON.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`WhimsySculpt server listening on http://0.0.0.0:${port}`);
  });
}

createServer();
