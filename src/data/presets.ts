import type {
  AnimalNode,
  AnimalPresetFile,
  PresetCategoryGroup,
  PresetMetadata,
} from '../types/animal';
import { createDefaultFurFolders, createFurStrokeTemplate } from './furPresets';

interface LoadedPresetEntry {
  meta: PresetMetadata;
  tree: AnimalNode;
}

const CATEGORY_ORDER: Record<string, number> = {
  sapi: 0,
  singa: 1,
  anjing: 2,
};

function toTitleCase(slug: string): string {
  return slug
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function cloneNode(node: AnimalNode): AnimalNode {
  return JSON.parse(JSON.stringify(node)) as AnimalNode;
}

function isAnimalPresetFile(data: unknown): data is AnimalPresetFile {
  return (
    typeof data === 'object' &&
    data !== null &&
    'tree' in data &&
    typeof (data as AnimalPresetFile).tree === 'object' &&
    (data as AnimalPresetFile).tree !== null
  );
}

function isAnimalNodeRoot(data: unknown): data is AnimalNode {
  return (
    typeof data === 'object' &&
    data !== null &&
    'id' in data &&
    'children' in data &&
    Array.isArray((data as AnimalNode).children)
  );
}

const rawJsonModules = import.meta.glob('./animals/**/*.json', {
  eager: true,
}) as Record<string, { default?: unknown } | unknown>;

const loadedPresets: LoadedPresetEntry[] = Object.entries(rawJsonModules)
  .map(([filePath, mod]): LoadedPresetEntry | null => {
    const raw =
      typeof mod === 'object' && mod !== null && 'default' in mod
        ? (mod as { default: unknown }).default
        : mod;

    // Extract folder & filename from "./animals/<category>/<name>.json"
    const match = filePath.match(/\.\/animals\/(?:([^/]+)\/)?([^/]+)\.json$/);
    const folderCategory = (match?.[1] ?? 'lainnya').toLowerCase();
    const fileSlug = match?.[2] ?? 'animal';

    let tree: AnimalNode | null = null;
    let id = fileSlug;
    let category = folderCategory;
    let label = toTitleCase(fileSlug);
    let subtitle = '';
    let defaultSelectedId = 'body';
    let overrideTier1PartRules = false;

    if (isAnimalPresetFile(raw) && isAnimalNodeRoot(raw.tree)) {
      tree = raw.tree;
      id = raw.id || fileSlug;
      category = (raw.category || folderCategory).toLowerCase();
      label = raw.label || raw.tree.name || toTitleCase(fileSlug);
      subtitle = raw.subtitle || '';
      defaultSelectedId = raw.defaultSelectedId || 'body';
      overrideTier1PartRules = Boolean(raw.overrideTier1PartRules);
    } else if (isAnimalNodeRoot(raw)) {
      tree = raw;
      label = raw.name || toTitleCase(fileSlug);
    }

    if (!tree) return null;

    return {
      meta: {
        id,
        category,
        label,
        subtitle,
        defaultSelectedId,
        overrideTier1PartRules,
      },
      tree,
    };
  })
  .filter((entry): entry is LoadedPresetEntry => entry !== null)
  .sort((a, b) => {
    const orderA = CATEGORY_ORDER[a.meta.category] ?? 99;
    const orderB = CATEGORY_ORDER[b.meta.category] ?? 99;
    if (orderA !== orderB) return orderA - orderB;
    const catCmp = a.meta.category.localeCompare(b.meta.category);
    if (catCmp !== 0) return catCmp;
    return a.meta.label.localeCompare(b.meta.label);
  });

const presetMap = new Map<string, LoadedPresetEntry>(
  loadedPresets.map((entry) => [entry.meta.id, entry])
);

export const PRESET_LIST: PresetMetadata[] = loadedPresets.map((e) => e.meta);

export const PRESET_CATEGORIES: PresetCategoryGroup[] = (() => {
  const groups = new Map<string, PresetMetadata[]>();
  for (const meta of PRESET_LIST) {
    const list = groups.get(meta.category);
    if (list) {
      list.push(meta);
    } else {
      groups.set(meta.category, [meta]);
    }
  }
  return Array.from(groups.entries()).map(([category, presets]) => ({
    category,
    label: toTitleCase(category),
    presets,
  }));
})();

export const DEFAULT_PRESET_ID: string =
  presetMap.get('sapi-coklat-holstein')?.meta.id ?? PRESET_LIST[0]?.id ?? '';

let presetDataRevision = 1;
const revisionListeners = new Set<() => void>();

export function getPresetDataRevision(): number {
  return presetDataRevision;
}

export function bumpPresetDataRevision(): void {
  presetDataRevision += 1;
  for (const listener of revisionListeners) {
    listener();
  }
}

export function subscribePresetData(listener: () => void): () => void {
  revisionListeners.add(listener);
  return () => {
    revisionListeners.delete(listener);
  };
}

export function updateBasePresetInStore(
  presetId: string,
  nextTree: AnimalNode,
  overrideTier1PartRules?: boolean
): boolean {
  const existing = presetMap.get(presetId);
  if (!existing) return false;
  existing.tree = cloneNode(nextTree);
  if (overrideTier1PartRules !== undefined) {
    existing.meta = {
      ...existing.meta,
      overrideTier1PartRules,
    };
  }
  bumpPresetDataRevision();
  return true;
}

export function hydratePresetsFromSnapshot(
  snapshotPresets: Record<string, unknown>
): boolean {
  let changed = false;
  for (const [id, raw] of Object.entries(snapshotPresets)) {
    const existing = presetMap.get(id);
    if (!existing) continue;
    if (isAnimalPresetFile(raw) && isAnimalNodeRoot(raw.tree)) {
      existing.tree = cloneNode(raw.tree);
      existing.meta = {
        ...existing.meta,
        label: raw.label || existing.meta.label,
        subtitle: raw.subtitle ?? existing.meta.subtitle,
        defaultSelectedId: raw.defaultSelectedId || existing.meta.defaultSelectedId,
        overrideTier1PartRules: Boolean(raw.overrideTier1PartRules),
      };
      changed = true;
    } else if (isAnimalNodeRoot(raw)) {
      existing.tree = cloneNode(raw);
      changed = true;
    }
  }
  if (changed) bumpPresetDataRevision();
  return changed;
}

export function createPresetTree(presetId: string): {
  meta: PresetMetadata;
  tree: AnimalNode;
} {
  const found = presetMap.get(presetId) ?? loadedPresets[0];
  if (!found) {
    throw new Error('Tidak ada file JSON preset hewan di src/data/animals/');
  }
  return {
    meta: { ...found.meta },
    tree: cloneNode(found.tree),
  };
}

export function createCowPreset(): AnimalNode {
  return createPresetTree('sapi-coklat-holstein').tree;
}

export function createLionPreset(): AnimalNode {
  return createPresetTree('singa-coklat').tree;
}

export function createDogPreset(): AnimalNode {
  return createPresetTree('anjing-pita').tree;
}

export function findNodeById(node: AnimalNode, id: string): AnimalNode | null {
  if (node.id === id) return node;
  for (const ch of node.children) {
    const found = findNodeById(ch, id);
    if (found) return found;
  }
  return null;
}

export function updateNodeById(
  node: AnimalNode,
  id: string,
  updater: (n: AnimalNode) => AnimalNode
): AnimalNode {
  if (node.id === id) return updater({ ...node });
  return {
    ...node,
    children: node.children.map((ch) => updateNodeById(ch, id, updater)),
  };
}

export function deleteNodeById(node: AnimalNode, id: string): AnimalNode {
  return {
    ...node,
    children: node.children
      .filter((ch) => ch.id !== id)
      .map((ch) => deleteNodeById(ch, id)),
  };
}

export function appendChildById(
  node: AnimalNode,
  parentId: string,
  child: AnimalNode
): AnimalNode {
  if (node.id === parentId) {
    return { ...node, children: [...node.children, child] };
  }
  return {
    ...node,
    children: node.children.map((ch) => appendChildById(ch, parentId, child)),
  };
}

export function createNewNodeTemplate(
  kind: 'merger' | 'cutter' | 'placerAccessory' | 'spot' | 'furTuft' | 'furCoat' | 'furStroke'
): AnimalNode {
  const uid = `node-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`;
  switch (kind) {
    case 'merger':
      return {
        id: uid,
        name: 'Part Merger Baru',
        role: 'sdf',
        shape: 'ellipsoid',
        op: 'smoothUnion',
        enabled: true,
        mirrorX: false,
        blend: 0.14,
        color: '#F2C6AE',
        roughness: 0.78,
        position: [0, 0.25, 0.35],
        rotation: [0, 0, 0],
        scale: [0.20, 0.20, 0.20],
        taper: 0,
        bend: 0,
        placer: { enabled: true, alignToNormal: false, normalOffset: 0, anchorNormal: [0, 0.5, 0.85] },
        children: [],
      };
    case 'cutter':
      return {
        id: uid,
        name: 'Lubang Cutter Baru',
        role: 'sdf',
        shape: 'ellipsoid',
        op: 'smoothSubtract',
        enabled: true,
        mirrorX: true,
        blend: 0.04,
        color: '#D48A70',
        roughness: 0.85,
        position: [0.16, 0.05, 0.25],
        rotation: [0, 0, 0],
        scale: [0.06, 0.06, 0.08],
        taper: 0,
        bend: 0,
        placer: { enabled: true, alignToNormal: false, normalOffset: 0, anchorNormal: [0.3, 0.1, 0.9] },
        children: [],
      };
    case 'placerAccessory':
      return {
        id: uid,
        name: 'Tanduk / Aksesoris',
        role: 'accessory',
        shape: 'horn',
        op: 'union',
        enabled: true,
        mirrorX: true,
        blend: 0,
        color: '#BD6A2C',
        roughness: 0.45,
        position: [0.22, 0.38, 0.0],
        rotation: [0, 0, 0],
        scale: [0.05, 0.09, 0.05],
        taper: 0,
        bend: 0.3,
        placer: {
          enabled: true,
          alignToNormal: true,
          normalOffset: 0,
          anchorNormal: [0.5, 0.86, 0.0],
          targetMode: 'parentAndSiblings',
          flushToSurface: true,
        },
        children: [],
      };
    case 'spot':
      return {
        id: uid,
        name: 'Totol Baru',
        role: 'pattern',
        shape: 'spot',
        op: 'union',
        enabled: true,
        mirrorX: false,
        blend: 0,
        color: '#DF8436',
        roughness: 0.8,
        position: [0.38, 0.10, 0.0],
        rotation: [0, 0, 0],
        scale: [0.24, 0.24, 0.28],
        taper: 0,
        bend: 0,
        patternParams: { softness: 0.04, frequency: 6, contrast: 0.8, angle: 0 },
        placer: { enabled: true, alignToNormal: false, normalOffset: 0, anchorNormal: [0.8, 0.2, 0.4], targetMode: 'parentAndSiblings' },
        children: [],
      };
    case 'furTuft':
      return {
        id: uid,
        name: 'Bulu Tuft Baru',
        role: 'accessory',
        shape: 'furTuft',
        op: 'union',
        enabled: true,
        mirrorX: false,
        blend: 0,
        color: '#FFA82B',
        roughness: 0.88,
        position: [0, 0.42, 0.08],
        rotation: [0, 0, 0],
        scale: [0.26, 0.26, 0.26],
        taper: 0,
        bend: 0,
        placer: {
          enabled: true,
          alignToNormal: true,
          normalOffset: 0,
          anchorNormal: [0, 1, 0],
          targetMode: 'parentAndSiblings',
          flushToSurface: true,
        },
        children: [],
      };
    case 'furCoat':
      return {
        id: uid,
        name: 'Mantel Bulu Goresan',
        role: 'fur',
        shape: 'furCoat',
        op: 'union',
        enabled: true,
        mirrorX: false,
        blend: 0,
        color: '#B85D2C',
        roughness: 0.86,
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        taper: 0,
        bend: 0,
        furParams: {
          length: 0.24,
          gravity: 0.76,
          bangsLength: 1.65,
          skirtLength: 1.55,
          tipLightness: 0.26,
          swayAmount: 0.35,
          underbellyFur: true,
        },
        placer: { enabled: false, alignToNormal: false, normalOffset: 0, anchorNormal: [0, 1, 0] },
        children: createDefaultFurFolders({ baseColor: '#B85D2C' }),
      };
    case 'furStroke':
      return createFurStrokeTemplate('#B85D2C');
  }
}
