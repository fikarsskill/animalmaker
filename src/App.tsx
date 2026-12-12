import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { ChevronDown, Download, FilePlus2, Layers, RotateCcw, Upload } from 'lucide-react';
import {
  buildResolvedAnimalTree,
  computeBasePresetUpdateTree,
  computeSparseTreePatch,
  deleteSpecialOverridePermanent,
  getActiveAutoSpecialsForSelection,
  getCustomSpecialsForPreset,
  getSpecialOverrideById,
  hydrateFromNativeStorage,
  hydratePersistedPresetsFromServer,
  importPresetOrSpecialJson,
  saveBasePresetPermanent,
  saveSpecialOverridePermanent,
  serializePresetJson,
  serializeSpecialOverridesJson,
  summarizePatch,
  type SpecialOverrideEntry,
} from './data/presetPersistence';
import {
  createManualFurStrokeNode,
  getFurCategoryOption,
  moveFurStrokesToCategory,
} from './data/furPresets';
import {
  appendChildById,
  createNewNodeTemplate,
  createPresetTree,
  DEFAULT_PRESET_ID,
  deleteNodeById,
  findNodeById,
  getPresetDataRevision,
  PRESET_CATEGORIES,
  PRESET_LIST,
  subscribePresetData,
  updateNodeById,
} from './data/presets';
import {
  ANIMAL_VARIANTS,
  getDefaultVariantForPreset,
  type AnimalVariantId,
} from './data/variants';
import {
  getDefaultHybridForPreset,
  getHybridTiersForPreset,
} from './data/hybrids';
import {
  mergeSceneIntoCurrent,
  parseSceneFromJson,
  serializeSceneToJson,
} from './data/sceneJson';
import {
  cloneSceneActors,
  cloneSceneShots,
  createDefaultCameraShot,
  createSceneActor,
  SCENE_TEMPLATES,
} from './data/scenePresets';
import { updateNodeWithAdaptiveChildren } from './engine/adaptive';
import { generateFurInstances, type FurInstanceBuffers } from './engine/furBuilder';
import { exportAnimalToGlb } from './engine/glbExporter';
import {
  extractSdfSurfaceMesh,
  extractSdfSurfaceMeshAsync,
  type GeneratedMesh,
} from './engine/marchingCubes';
import { normalize3, transformPoint } from './engine/math';
import { buildAccessoriesMesh, exportMeshesToObj } from './engine/meshBuilder';
import {
  getNativeGlStatus,
  openNativeStorageFolder,
  startNativeGlDiscovery,
  subscribeNativeGlStatus,
} from './engine/nativeGlBridge';
import {
  getAccessoriesSignature,
  getFurSignature,
  getSdfPrimsSignature,
} from './engine/sceneKeys';
import {
  compileAnimalScene,
  getTargetSdfPrimsForNode,
  raymarchSdfSurface,
  worldHitToParentLocal,
} from './engine/sdf';
import { FamilyExportModal } from './components/FamilyExportModal';
import { InspectorPanel } from './components/InspectorPanel';
import { SceneInspector, type SceneInspectorTab } from './components/SceneInspector';
import { SceneSidebar } from './components/SceneSidebar';
import { SceneViewport, type SceneCameraSnapshot } from './components/SceneViewport';
import { SpecialSaveModal } from './components/SpecialSaveModal';
import { TreePanel } from './components/TreePanel';
import { ViewportCanvas } from './components/ViewportCanvas';
import type {
  AnimalNode,
  AnimationMode,
  FurTuftStyle,
  FurZone,
  ShadingMode,
  Vec3,
} from './types/animal';
import type {
  AppWorkspaceMode,
  SceneActor,
  SceneCameraShot,
  SceneFloorTheme,
} from './types/scene';

const MAX_SCENE_ACTORS = 16;

function findFurCoatNode(node: AnimalNode): AnimalNode | null {
  if (node.role === 'fur') return node;
  for (const ch of node.children) {
    const found = findFurCoatNode(ch);
    if (found) return found;
  }
  return null;
}

function collectManualFurStrokes(node: AnimalNode, out: AnimalNode[] = []): AnimalNode[] {
  if (node.role === 'furStroke' && node.furStrokeParams?.manual) {
    out.push(node);
  }
  for (const ch of node.children) {
    collectManualFurStrokes(ch, out);
  }
  return out;
}

function collectFurStrokeIdsInSubtree(node: AnimalNode, out: string[] = []): string[] {
  if (node.role === 'furStroke') {
    out.push(node.id);
  }
  for (const ch of node.children) {
    collectFurStrokeIdsInSubtree(ch, out);
  }
  return out;
}

export default function App() {
  const initialPreset = useMemo(() => createPresetTree(DEFAULT_PRESET_ID), []);
  const initialHybrid = useMemo(
    () => getDefaultHybridForPreset(initialPreset.meta.id),
    [initialPreset]
  );
  const initialVariant = useMemo(
    () => getDefaultVariantForPreset(initialPreset.meta.id),
    [initialPreset]
  );
  const [activePresetId, setActivePresetId] = useState<string>(initialPreset.meta.id);
  const [activeHybrid, setActiveHybrid] = useState<string>(initialHybrid);
  const [activeVariant, setActiveVariant] = useState<AnimalVariantId>(initialVariant);
  const [activeSpecialId, setActiveSpecialId] = useState<string>('');
  const [presetRevision, setPresetRevision] = useState<number>(() =>
    getPresetDataRevision()
  );
  const hasEditedRef = useRef<boolean>(false);
  const [root, setRoot] = useState<AnimalNode>(() =>
    buildResolvedAnimalTree({
      presetId: initialPreset.meta.id,
      hybridId: initialHybrid,
      variant: initialVariant,
    })
  );
  const [selectedId, setSelectedId] = useState<string>(initialPreset.meta.defaultSelectedId);
  const [selectedFurIds, setSelectedFurIds] = useState<string[]>([]);
  const undoStackRef = useRef<AnimalNode[]>([]);
  const [undoDepth, setUndoDepth] = useState<number>(0);

  const pushUndoSnapshot = (snapshot: AnimalNode) => {
    const clone = JSON.parse(JSON.stringify(snapshot)) as AnimalNode;
    undoStackRef.current.push(clone);
    if (undoStackRef.current.length > 40) {
      undoStackRef.current.shift();
    }
    setUndoDepth(undoStackRef.current.length);
  };

  const clearUndoHistory = () => {
    undoStackRef.current = [];
    setUndoDepth(0);
  };

  const handleUndo = () => {
    const prevTree = undoStackRef.current.pop();
    if (!prevTree) return;
    setUndoDepth(undoStackRef.current.length);
    setRoot(prevTree);
    setSelectedFurIds((prev) => prev.filter((id) => !!findNodeById(prevTree, id)));
    setSelectedId((cur) =>
      findNodeById(prevTree, cur)
        ? cur
        : findNodeById(prevTree, 'fur-coat')
          ? 'fur-coat'
          : 'body'
    );
  };
  const [appMode, setAppMode] = useState<AppWorkspaceMode>('sculpt');
  const [brandMenuOpen, setBrandMenuOpen] = useState<boolean>(false);
  const brandMenuRef = useRef<HTMLDivElement | null>(null);
  const [savingBase, setSavingBase] = useState<boolean>(false);
  const [specialModalOpen, setSpecialModalOpen] = useState<boolean>(false);
  const [sculptNotice, setSculptNotice] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const [activeSceneTemplateId, setActiveSceneTemplateId] = useState<string>(
    SCENE_TEMPLATES[0].id
  );
  const [sceneActors, setSceneActors] = useState<SceneActor[]>(() =>
    cloneSceneActors(SCENE_TEMPLATES[0].actors)
  );
  const [sceneShots, setSceneShots] = useState<SceneCameraShot[]>(() =>
    cloneSceneShots(SCENE_TEMPLATES[0].shots)
  );
  const [cutsceneDurationSec, setCutsceneDurationSec] = useState<number>(
    SCENE_TEMPLATES[0].cutsceneDurationSec ?? 12.0
  );
  const [selectedActorId, setSelectedActorId] = useState<string | null>(
    SCENE_TEMPLATES[0].actors[0]?.id ?? null
  );
  const [selectedShotId, setSelectedShotId] = useState<string | null>(
    SCENE_TEMPLATES[0].shots?.[0]?.id ?? null
  );
  const [sceneInspectorTab, setSceneInspectorTab] = useState<SceneInspectorTab>('actor');
  const [directorCamera, setDirectorCamera] = useState<boolean>(true);
  const [cinemaMode, setCinemaMode] = useState<boolean>(false);
  const [sceneFloorTheme, setSceneFloorTheme] = useState<SceneFloorTheme>(
    SCENE_TEMPLATES[0].floorTheme
  );
  const [sceneResetTrigger, setSceneResetTrigger] = useState<number>(0);
  const [sceneNotice, setSceneNotice] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const sceneCameraSnapshotRef = useRef<(() => SceneCameraSnapshot) | null>(null);
  const replaceJsonInputRef = useRef<HTMLInputElement | null>(null);
  const appendJsonInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!sceneNotice) return;
    const timer = window.setTimeout(() => setSceneNotice(null), 4200);
    return () => window.clearTimeout(timer);
  }, [sceneNotice]);

  useEffect(() => {
    if (!sculptNotice) return;
    const timer = window.setTimeout(() => setSculptNotice(null), 4800);
    return () => window.clearTimeout(timer);
  }, [sculptNotice]);

  useEffect(() => {
    const unsub = subscribePresetData(() => {
      setPresetRevision(getPresetDataRevision());
    });
    let cancelled = false;
    hydratePersistedPresetsFromServer().then((hydrated) => {
      if (cancelled || !hydrated || hasEditedRef.current) return;
      setRoot(
        buildResolvedAnimalTree({
          presetId: activePresetId,
          hybridId: activeHybrid,
          variant: activeVariant,
          specialId: activeSpecialId || undefined,
        })
      );
    });
    return () => {
      cancelled = true;
      unsub();
    };
    // Run once on initial mount to hydrate disk JSONs & specials
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!brandMenuOpen && !cinemaMode) return;
    const handleOutside = (e: MouseEvent) => {
      if (brandMenuRef.current && !brandMenuRef.current.contains(e.target as Node)) {
        setBrandMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBrandMenuOpen(false);
        setCinemaMode(false);
      }
    };
    if (brandMenuOpen) window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [brandMenuOpen, cinemaMode]);

  useEffect(() => {
    if (appMode !== 'sculpt') return;
    const handleUndoKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (undoStackRef.current.length > 0) {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', handleUndoKey);
    return () => window.removeEventListener('keydown', handleUndoKey);
  }, [appMode]);

  const [shading, setShading] = useState<ShadingMode>('clay');
  const [animMode, setAnimMode] = useState<AnimationMode>('idle');
  const [resolution, setResolution] = useState<number>(36);
  const [retopo, setRetopo] = useState<boolean>(true);
  const [adaptiveChildren, setAdaptiveChildren] = useState<boolean>(true);
  const [familyExportOpen, setFamilyExportOpen] = useState<boolean>(false);

  const [nativeGlAvailable, setNativeGlAvailable] = useState<boolean>(
    () => getNativeGlStatus().available
  );
  const [nativeStorageDir, setNativeStorageDir] = useState<string>(
    () => getNativeGlStatus().storageDir
  );

  useEffect(() => {
    startNativeGlDiscovery();
    return subscribeNativeGlStatus(() => {
      const st = getNativeGlStatus();
      setNativeGlAvailable(st.available);
      setNativeStorageDir(st.storageDir);
      if (st.available) {
        void hydrateFromNativeStorage().then((res) => {
          if (res.storageDir) setNativeStorageDir(res.storageDir);
          if (res.hydrated && !hasEditedRef.current) {
            setRoot(
              buildResolvedAnimalTree({
                presetId: activePresetId,
                hybridId: activeHybrid,
                variant: activeVariant,
                specialId: activeSpecialId || undefined,
              })
            );
          }
        });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const compiled = useMemo(() => compileAnimalScene(root), [root]);

  const sdfPrimsKey = useMemo(
    () => getSdfPrimsSignature(compiled.sdfPrims),
    [compiled]
  );
  const sdfBuildKey = `${sdfPrimsKey}|${resolution}|${retopo ? 1 : 0}`;

  const sdfCacheRef = useRef<{ key: string; mesh: GeneratedMesh } | null>(null);
  const [asyncSdfEntry, setAsyncSdfEntry] = useState<{
    key: string;
    mesh: GeneratedMesh;
  } | null>(null);

  const syncSdfMesh = useMemo(() => {
    if (sdfCacheRef.current?.key === sdfBuildKey) {
      return sdfCacheRef.current.mesh;
    }
    if (nativeGlAvailable && sdfCacheRef.current) {
      return sdfCacheRef.current.mesh;
    }
    const mesh = extractSdfSurfaceMesh(compiled.sdfPrims, resolution, {
      retopo,
      retopoRatio: 0.45,
    });
    sdfCacheRef.current = { key: sdfBuildKey, mesh };
    return mesh;
    // Keyed structurally by sdfBuildKey so non-SDF edits never re-run SDF extraction
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sdfBuildKey, nativeGlAvailable]);

  useEffect(() => {
    if (!nativeGlAvailable) return;
    if (
      asyncSdfEntry?.key === sdfBuildKey ||
      sdfCacheRef.current?.key === sdfBuildKey
    ) {
      return;
    }
    const ctrl = new AbortController();
    void extractSdfSurfaceMeshAsync(
      compiled.sdfPrims,
      resolution,
      { retopo, retopoRatio: 0.45 },
      ctrl.signal
    ).then((mesh) => {
      if (!mesh || ctrl.signal.aborted) return;
      sdfCacheRef.current = { key: sdfBuildKey, mesh };
      setAsyncSdfEntry({ key: sdfBuildKey, mesh });
    });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sdfBuildKey, nativeGlAvailable]);

  const sdfMesh =
    asyncSdfEntry?.key === sdfBuildKey ? asyncSdfEntry.mesh : syncSdfMesh;

  const accBuildKey = useMemo(
    () => getAccessoriesSignature(compiled, sdfPrimsKey),
    [compiled, sdfPrimsKey]
  );
  const accCacheRef = useRef<{ key: string; mesh: GeneratedMesh } | null>(null);
  const accMesh = useMemo(() => {
    if (accCacheRef.current?.key === accBuildKey) {
      return accCacheRef.current.mesh;
    }
    const mesh = buildAccessoriesMesh(compiled.accessories, compiled);
    accCacheRef.current = { key: accBuildKey, mesh };
    return mesh;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accBuildKey]);

  const furBuildKey = useMemo(
    () => getFurSignature(compiled, sdfMesh, sdfPrimsKey),
    [compiled, sdfMesh, sdfPrimsKey]
  );
  const furCacheRef = useRef<{ key: string; fur: FurInstanceBuffers } | null>(null);
  const furInstances = useMemo(() => {
    if (furCacheRef.current?.key === furBuildKey) {
      return furCacheRef.current.fur;
    }
    const fur = generateFurInstances(sdfMesh, compiled);
    furCacheRef.current = { key: furBuildKey, fur };
    return fur;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [furBuildKey]);

  const selectedNode = useMemo(
    () => findNodeById(root, selectedId),
    [root, selectedId]
  );

  const highlightedFurIds = useMemo(() => {
    if (selectedFurIds.length > 0) return selectedFurIds;
    if (!selectedNode) return [];
    if (selectedNode.role === 'furStroke') return [selectedNode.id];
    if (selectedNode.role === 'folder' || selectedNode.role === 'fur') {
      return collectFurStrokeIdsInSubtree(selectedNode);
    }
    return [];
  }, [selectedFurIds, selectedNode]);

  const parentName = useMemo(() => {
    const pid = compiled.parentIds.get(selectedId);
    if (!pid) return null;
    return findNodeById(root, pid)?.name ?? null;
  }, [compiled.parentIds, root, selectedId]);

  const activePresetMeta = useMemo(
    () => PRESET_LIST.find((p) => p.id === activePresetId) ?? PRESET_LIST[0],
    [activePresetId]
  );

  const activeCategoryGroup = useMemo(
    () =>
      PRESET_CATEGORIES.find((c) => c.category === activePresetMeta?.category) ??
      PRESET_CATEGORIES[0],
    [activePresetMeta]
  );

  const hybridOptions = useMemo(
    () => getHybridTiersForPreset(activePresetId),
    [activePresetId]
  );

  const activeHybridMeta = useMemo(
    () => hybridOptions.find((h) => h.id === activeHybrid) ?? null,
    [hybridOptions, activeHybrid]
  );

  const activeVariantMeta = useMemo(
    () => ANIMAL_VARIANTS.find((v) => v.id === activeVariant) ?? ANIMAL_VARIANTS[0],
    [activeVariant]
  );

  const customSpecials = useMemo(
    () => getCustomSpecialsForPreset(activePresetId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activePresetId, presetRevision]
  );

  const activeSpecial = useMemo(
    () => getSpecialOverrideById(activeSpecialId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeSpecialId, presetRevision]
  );

  const activeAutoSpecialIds = useMemo(() => {
    const { tierSpecial, variantSpecial } = getActiveAutoSpecialsForSelection(
      activePresetId,
      activeHybrid,
      activeVariant
    );
    const ids: string[] = [];
    if (tierSpecial) ids.push(tierSpecial.id);
    if (variantSpecial) ids.push(variantSpecial.id);
    return ids;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePresetId, activeHybrid, activeVariant, presetRevision]);

  const referenceResolvedTree = useMemo(
    () =>
      buildResolvedAnimalTree({
        presetId: activePresetId,
        hybridId: activeHybrid,
        variant: activeVariant,
        specialId: activeSpecialId || undefined,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activePresetId, activeHybrid, activeVariant, activeSpecialId, presetRevision]
  );

  const dirtyCount = useMemo(() => {
    const patch = computeSparseTreePatch(referenceResolvedTree, root);
    const sum = summarizePatch(patch, referenceResolvedTree, root);
    return sum.totalModifiedNodes + sum.addedNodes.length + sum.removedNodes.length;
  }, [referenceResolvedTree, root]);

  const handleLoadPreset = (presetId: string) => {
    const loaded = createPresetTree(presetId);
    const nextHybrid = getDefaultHybridForPreset(loaded.meta.id);
    const nextVariant = getDefaultVariantForPreset(loaded.meta.id);
    const nextTree = buildResolvedAnimalTree({
      presetId: loaded.meta.id,
      hybridId: nextHybrid,
      variant: nextVariant,
    });
    hasEditedRef.current = false;
    clearUndoHistory();
    setSelectedFurIds([]);
    setActivePresetId(loaded.meta.id);
    setActiveHybrid(nextHybrid);
    setActiveVariant(nextVariant);
    setActiveSpecialId('');
    setRoot(nextTree);
    setSelectedId(
      findNodeById(nextTree, loaded.meta.defaultSelectedId)
        ? loaded.meta.defaultSelectedId
        : 'body'
    );
  };

  const handleChangeHybrid = (nextHybrid: string) => {
    const loaded = createPresetTree(activePresetId);
    const nextTree = buildResolvedAnimalTree({
      presetId: loaded.meta.id,
      hybridId: nextHybrid,
      variant: activeVariant,
    });
    hasEditedRef.current = false;
    clearUndoHistory();
    setSelectedFurIds([]);
    setActiveHybrid(nextHybrid);
    setActiveSpecialId('');
    setRoot(nextTree);
    setSelectedId((prevSelected) =>
      findNodeById(nextTree, prevSelected)
        ? prevSelected
        : findNodeById(nextTree, loaded.meta.defaultSelectedId)
          ? loaded.meta.defaultSelectedId
          : 'body'
    );
  };

  const handleChangeVariant = (nextVariant: AnimalVariantId) => {
    const loaded = createPresetTree(activePresetId);
    const keepSpecial =
      activeSpecial && activeSpecial.variant === 'all' ? activeSpecial.id : '';
    const nextTree = buildResolvedAnimalTree({
      presetId: loaded.meta.id,
      hybridId: activeHybrid,
      variant: nextVariant,
      specialId: keepSpecial || undefined,
    });
    hasEditedRef.current = false;
    clearUndoHistory();
    setSelectedFurIds([]);
    setActiveVariant(nextVariant);
    if (!keepSpecial && activeSpecialId) setActiveSpecialId('');
    setRoot(nextTree);
    setSelectedId((prevSelected) =>
      findNodeById(nextTree, prevSelected)
        ? prevSelected
        : findNodeById(nextTree, loaded.meta.defaultSelectedId)
          ? loaded.meta.defaultSelectedId
          : 'body'
    );
  };

  const handleSelectSpecial = (specialId: string) => {
    const loaded = createPresetTree(activePresetId);
    if (!specialId) {
      const nextTree = buildResolvedAnimalTree({
        presetId: loaded.meta.id,
        hybridId: activeHybrid,
        variant: activeVariant,
      });
      hasEditedRef.current = false;
      setSelectedFurIds([]);
      setActiveSpecialId('');
      setRoot(nextTree);
      return;
    }
    const sp = getSpecialOverrideById(specialId);
    if (!sp) return;
    const nextHybrid = sp.hybridId || activeHybrid;
    const nextVariant = sp.variant !== 'all' ? sp.variant : activeVariant;
    const nextTree = buildResolvedAnimalTree({
      presetId: loaded.meta.id,
      hybridId: nextHybrid,
      variant: nextVariant,
      specialId: sp.id,
    });
    hasEditedRef.current = false;
    setSelectedFurIds([]);
    setActiveHybrid(nextHybrid);
    setActiveVariant(nextVariant);
    setActiveSpecialId(sp.id);
    setRoot(nextTree);
    setSelectedId((prevSelected) =>
      findNodeById(nextTree, prevSelected)
        ? prevSelected
        : findNodeById(nextTree, loaded.meta.defaultSelectedId)
          ? loaded.meta.defaultSelectedId
          : 'body'
    );
  };

  const handleSaveBaseJson = async () => {
    if (savingBase) return;
    setSavingBase(true);
    try {
      const { nextBaseTree, overrideTier1PartRules } = computeBasePresetUpdateTree({
        presetId: activePresetId,
        hybridId: activeHybrid,
        variant: activeVariant,
        specialId: activeSpecialId || undefined,
        editedVariantTree: root,
      });
      const result = await saveBasePresetPermanent({
        presetId: activePresetId,
        tree: nextBaseTree,
        overrideTier1PartRules,
      });
      hasEditedRef.current = false;
      setRoot(
        buildResolvedAnimalTree({
          presetId: activePresetId,
          hybridId: activeHybrid,
          variant: activeVariant,
          specialId: activeSpecialId || undefined,
        })
      );
      if (result.persistedToDisk) {
        setSculptNotice({
          kind: 'ok',
          text: `JSON ${activePresetMeta.label} tersimpan ke file: ${result.filePath ?? 'disk'}.`,
        });
      } else {
        const jsonText = serializePresetJson(
          activePresetId,
          nextBaseTree,
          overrideTier1PartRules
        );
        const blob = new Blob([jsonText], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${activePresetId}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setSculptNotice({
          kind: 'err',
          text: `Tidak ada akses tulis disk langsung — file ${activePresetId}.json otomatis didownload ke Downloads.`,
        });
      }
    } catch (err) {
      setSculptNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan JSON tipe sapi.',
      });
    } finally {
      setSavingBase(false);
    }
  };

  const handleSaveSpecial = async (entry: SpecialOverrideEntry) => {
    try {
      const result = await saveSpecialOverridePermanent(entry);
      const nextSpecialId = entry.kind === 'custom' ? entry.id : activeSpecialId;
      if (entry.kind === 'custom') {
        setActiveSpecialId(entry.id);
      }
      hasEditedRef.current = false;
      setRoot(
        buildResolvedAnimalTree({
          presetId: activePresetId,
          hybridId: entry.hybridId || activeHybrid,
          variant: entry.variant !== 'all' ? entry.variant : activeVariant,
          specialId: nextSpecialId || undefined,
        })
      );
      const overrideCount =
        Object.keys(entry.patch.nodeOverrides).length +
        entry.patch.addedNodes.length +
        entry.patch.removedNodeIds.length;
      if (result.persistedToDisk) {
        setSculptNotice({
          kind: 'ok',
          text: `Special "${entry.name}" (${overrideCount} override) tersimpan ke: ${result.filePath ?? 'specialOverrides.json'}.`,
        });
      } else {
        const blob = new Blob([serializeSpecialOverridesJson()], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'specialOverrides.json';
        a.click();
        URL.revokeObjectURL(url);
        setSculptNotice({
          kind: 'err',
          text: `Special "${entry.name}" tidak bisa ditulis ke disk langsung — specialOverrides.json otomatis didownload.`,
        });
      }
    } catch (err) {
      setSculptNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan Special Override.',
      });
    }
  };

  const handleExportPresetJson = () => {
    const { nextBaseTree, overrideTier1PartRules } = computeBasePresetUpdateTree({
      presetId: activePresetId,
      hybridId: activeHybrid,
      variant: activeVariant,
      specialId: activeSpecialId || undefined,
      editedVariantTree: root,
    });
    const presetJson = serializePresetJson(
      activePresetId,
      nextBaseTree,
      overrideTier1PartRules
    );
    const downloadBlob = (filename: string, content: string) => {
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    };
    downloadBlob(`${activePresetId}.json`, presetJson);
    const specialsText = serializeSpecialOverridesJson();
    if (customSpecials.length > 0 || activeAutoSpecialIds.length > 0) {
      window.setTimeout(() => downloadBlob('specialOverrides.json', specialsText), 250);
    }
    setSculptNotice({
      kind: 'ok',
      text: `Exported ${activePresetId}.json${customSpecials.length > 0 || activeAutoSpecialIds.length > 0 ? ' + specialOverrides.json' : ''} ke folder Downloads.`,
    });
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      const raw = await file.text();
      const res = await importPresetOrSpecialJson(raw, activePresetId);
      hasEditedRef.current = false;
      if (res.kind === 'preset') {
        if (res.presetId !== activePresetId) {
          setActivePresetId(res.presetId);
        }
        setRoot(
          buildResolvedAnimalTree({
            presetId: res.presetId,
            hybridId: activeHybrid,
            variant: activeVariant,
            specialId: activeSpecialId || undefined,
          })
        );
        setSculptNotice({
          kind: 'ok',
          text: res.persistedToDisk
            ? `Import ${res.presetId}.json berhasil & tersimpan ke ${res.filePath ?? 'disk'}.`
            : `Import ${res.presetId}.json berhasil dimuat ke workspace.`,
        });
      } else {
        setRoot(
          buildResolvedAnimalTree({
            presetId: activePresetId,
            hybridId: activeHybrid,
            variant: activeVariant,
            specialId: activeSpecialId || undefined,
          })
        );
        setSculptNotice({
          kind: 'ok',
          text: res.persistedToDisk
            ? `Import ${res.count} Special Override tersimpan ke ${res.filePath ?? 'disk'}.`
            : `Import ${res.count} Special Override berhasil dimuat.`,
        });
      }
    } catch (err) {
      setSculptNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal membaca file JSON.',
      });
    }
  };

  const handleOpenJsonFolder = async () => {
    const dir = await openNativeStorageFolder();
    if (dir) {
      setSculptNotice({
        kind: 'ok',
        text: `Folder JSON dibuka: ${dir}`,
      });
    } else {
      setSculptNotice({
        kind: 'err',
        text: 'Sidecar native belum aktif untuk membuka folder otomatis.',
      });
    }
  };

  const handleDeleteSpecial = async (id: string) => {
    try {
      const sp = getSpecialOverrideById(id);
      await deleteSpecialOverridePermanent(id);
      const nextSpecialId = activeSpecialId === id ? '' : activeSpecialId;
      if (activeSpecialId === id) {
        setActiveSpecialId('');
      }
      hasEditedRef.current = false;
      setRoot(
        buildResolvedAnimalTree({
          presetId: activePresetId,
          hybridId: activeHybrid,
          variant: activeVariant,
          specialId: nextSpecialId || undefined,
        })
      );
      setSculptNotice({
        kind: 'ok',
        text: `Override "${sp?.name ?? id}" dihapus — kembali mengikuti settingan ${activePresetMeta.label}.`,
      });
    } catch (err) {
      setSculptNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal menghapus Special Override.',
      });
    }
  };

  const handleToggleEnabled = (id: string) => {
    hasEditedRef.current = true;
    setRoot((prev) =>
      updateNodeById(prev, id, (n) => ({ ...n, enabled: !n.enabled }))
    );
  };

  const handleUpdateSelected = (updater: (n: AnimalNode) => AnimalNode) => {
    hasEditedRef.current = true;
    setRoot((prev) =>
      updateNodeWithAdaptiveChildren(
        prev,
        selectedId,
        (n) => {
          const next = updater(n);
          if (n.role === 'fur' && next.color !== n.color) {
            const syncColor = (children: AnimalNode[]): AnimalNode[] =>
              children.map((ch) => ({
                ...ch,
                color:
                  ch.role === 'furStroke' &&
                  ch.color.toUpperCase() === n.color.toUpperCase()
                    ? next.color
                    : ch.color,
                children: syncColor(ch.children),
              }));
            const nextFurParams =
              next.furParams &&
              next.furParams.bibColor &&
              next.furParams.bibColor.toUpperCase() === n.color.toUpperCase()
                ? { ...next.furParams, bibColor: next.color }
                : next.furParams;
            return {
              ...next,
              furParams: nextFurParams,
              children: syncColor(next.children),
            };
          }
          return next;
        },
        adaptiveChildren
      )
    );
  };

  const handleDeleteNode = (id: string) => {
    pushUndoSnapshot(root);
    hasEditedRef.current = true;
    const parentId = compiled.parentIds.get(id) || 'root';
    setRoot((prev) => deleteNodeById(prev, id));
    setSelectedFurIds((prev) => prev.filter((x) => x !== id));
    setSelectedId(parentId);
  };

  const handleAssignFurCategory = (strokeIds: string[], zone: FurZone) => {
    if (strokeIds.length === 0) return;
    const { nextRoot, movedCount } = moveFurStrokesToCategory(root, strokeIds, zone);
    if (movedCount === 0) return;
    pushUndoSnapshot(root);
    hasEditedRef.current = true;
    setRoot(nextRoot);
    const surviving = strokeIds.filter((id) => !!findNodeById(nextRoot, id));
    if (surviving.length > 0 && !surviving.includes(selectedId)) {
      setSelectedId(surviving[0]);
    }
    const cat = getFurCategoryOption(zone);
    setSculptNotice({
      kind: 'ok',
      text: `${movedCount} bulu dijadikan kategori ${cat.label} → folder ${cat.folderName}.`,
    });
  };

  const handleDeleteFurStrokes = (strokeIds: string[]) => {
    if (strokeIds.length === 0) return;
    const removeSet = new Set(strokeIds);
    pushUndoSnapshot(root);
    hasEditedRef.current = true;
    let nextTree = root;
    for (const id of strokeIds) {
      if (findNodeById(nextTree, id)) {
        nextTree = deleteNodeById(nextTree, id);
      }
    }
    setRoot(nextTree);
    setSelectedFurIds([]);
    if (removeSet.has(selectedId)) {
      setSelectedId(
        findNodeById(nextTree, 'fur-coat') ? 'fur-coat' : 'body'
      );
    }
    setSculptNotice({
      kind: 'ok',
      text: `${strokeIds.length} bulu dihapus.`,
    });
  };

  const handleStampFurStroke = (payload: {
    anchorPoint: Vec3;
    rayDir: Vec3;
    sweepDir: Vec3;
    zone: FurZone;
    tuftStyle: FurTuftStyle;
    mirrorX: boolean;
    length: number;
    width: number;
    thickness?: number;
    curve?: number;
    flare?: number;
    forks?: 1 | 2 | 3 | 4;
    hang?: boolean;
    color: string;
    skipUndo?: boolean;
  }): string => {
    if (!payload.skipUndo) {
      pushUndoSnapshot(root);
    }
    hasEditedRef.current = true;
    const node = createManualFurStrokeNode(payload);
    setRoot((prev) => {
      let next = prev;
      let furNode = findFurCoatNode(next);
      if (!furNode) {
        const newFur = createNewNodeTemplate('furCoat');
        newFur.id = 'fur-coat';
        newFur.color = payload.color;
        if (newFur.furParams) {
          newFur.furParams.autoBaseFur = false;
        }
        const containerId = findNodeById(next, 'body') ? 'body' : 'root';
        next = appendChildById(next, containerId, newFur);
        furNode = newFur;
      } else if (!furNode.enabled) {
        next = updateNodeById(next, furNode.id, (n) => ({ ...n, enabled: true }));
      }
      const autoBib = furNode.furParams?.manualAutoBib !== false;
      const autoSkirt = furNode.furParams?.manualAutoSkirt !== false;
      let targetFolderId = 'fur-folder-manual';
      let targetFolderName = 'Goresan Manual';
      if (payload.zone === 'dewlap' && autoBib) {
        targetFolderId = 'fur-folder-leher';
        targetFolderName = 'Leher & Dada';
      } else if (payload.zone === 'skirt' && autoSkirt) {
        targetFolderId = 'fur-folder-rok';
        targetFolderName = 'Rok & Perut';
      }
      if (!findNodeById(next, targetFolderId)) {
        const targetFolder: AnimalNode = {
          id: targetFolderId,
          name: targetFolderName,
          role: 'folder',
          shape: 'group',
          op: 'union',
          enabled: true,
          mirrorX: false,
          blend: 0,
          color: furNode.color,
          roughness: 0.86,
          position: [0, 0, 0],
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
          taper: 0,
          bend: 0,
          placer: {
            enabled: false,
            alignToNormal: false,
            normalOffset: 0,
            anchorNormal: [0, 1, 0],
          },
          children: [],
        };
        next = appendChildById(next, furNode.id, targetFolder);
      }
      return appendChildById(next, targetFolderId, node);
    });
    setSelectedId(node.id);
    return node.id;
  };

  const handleCombFurStroke = (
    nodeId: string,
    sweepDir: Vec3,
    lengthMult?: number
  ) => {
    hasEditedRef.current = true;
    setRoot((prev) =>
      updateNodeById(prev, nodeId, (n) => {
        if (!n.furStrokeParams) return n;
        const nextSweep: Vec3 = [
          Number(sweepDir[0].toFixed(4)),
          Number(sweepDir[1].toFixed(4)),
          Number(sweepDir[2].toFixed(4)),
        ];
        return {
          ...n,
          furStrokeParams: {
            ...n.furStrokeParams,
            sweepDir: nextSweep,
            endSweepDir: nextSweep,
            length: lengthMult ?? n.furStrokeParams.length,
          },
        };
      })
    );
  };

  const handleEraseFurStrokeAt = (worldPoint: Vec3) => {
    const manualNodes = collectManualFurStrokes(root);
    let closestId: string | null = null;
    let bestDist = 0.2;
    for (const n of manualNodes) {
      const ap = n.furStrokeParams?.anchorPoint;
      if (!ap) continue;
      const sides = n.mirrorX ? [1, -1] : [1];
      for (const side of sides) {
        const d = Math.hypot(
          ap[0] * side - worldPoint[0],
          ap[1] - worldPoint[1],
          ap[2] - worldPoint[2]
        );
        if (d < bestDist) {
          bestDist = d;
          closestId = n.id;
        }
      }
    }
    if (!closestId) return;
    pushUndoSnapshot(root);
    hasEditedRef.current = true;
    const removedId = closestId;
    const parentId = compiled.parentIds.get(removedId) || 'fur-coat';
    setRoot((prev) => deleteNodeById(prev, removedId));
    setSelectedFurIds((prev) => prev.filter((x) => x !== removedId));
    if (selectedId === removedId) {
      setSelectedId(findNodeById(root, parentId) ? parentId : 'body');
    }
  };

  const handleAddNode = (
    kind: 'merger' | 'cutter' | 'placerAccessory' | 'spot' | 'furTuft' | 'furCoat' | 'furStroke',
    targetId: string
  ) => {
    pushUndoSnapshot(root);
    hasEditedRef.current = true;
    const newNode = createNewNodeTemplate(kind);
    let containerId = targetId;
    const target = findNodeById(root, targetId);

    if (kind === 'spot') {
      containerId = findNodeById(root, 'patterns-folder')
        ? 'patterns-folder'
        : 'body';
    } else if (kind === 'furCoat') {
      containerId = findNodeById(root, 'body') ? 'body' : 'root';
    } else if (kind === 'furStroke') {
      if (target && (target.role === 'fur' || target.role === 'folder')) {
        containerId = target.id;
      } else if (target && target.role === 'furStroke') {
        containerId = compiled.parentIds.get(targetId) || 'fur-coat';
      } else if (findNodeById(root, 'fur-coat')) {
        containerId = 'fur-coat';
      } else {
        containerId = findNodeById(root, 'body') ? 'body' : 'root';
      }
    } else if (
      !target ||
      target.role === 'accessory' ||
      target.role === 'pattern' ||
      target.role === 'fur' ||
      target.role === 'furStroke' ||
      target.op === 'smoothSubtract'
    ) {
      containerId =
        compiled.parentIds.get(targetId) || (findNodeById(root, 'head') ? 'head' : 'body');
    } else if (target.role === 'root') {
      containerId = 'body';
    }

    setRoot((prev) => appendChildById(prev, containerId, newNode));
    setSelectedId(newNode.id);
  };

  const handlePlacerMove = (
    nodeId: string,
    localPos: Vec3,
    localNormal: Vec3
  ) => {
    hasEditedRef.current = true;
    setRoot((prev) =>
      updateNodeById(prev, nodeId, (n) => ({
        ...n,
        position: localPos,
        placer: {
          ...n.placer,
          enabled: true,
          anchorNormal: localNormal,
        },
      }))
    );
  };

  const handleResnapToParent = (nodeId: string) => {
    const node = findNodeById(root, nodeId);
    const parentId = compiled.parentIds.get(nodeId);
    if (!node || !parentId) return;

    const parentWorld = compiled.worldMatrices.get(parentId);
    const nodeWorld = compiled.worldMatrices.get(nodeId);
    if (!parentWorld || !nodeWorld) return;

    const parentCenter = transformPoint(parentWorld, [0, 0, 0]);
    const nodePos = transformPoint(nodeWorld, [0, 0, 0]);
    const outDir = normalize3([
      nodePos[0] - parentCenter[0],
      nodePos[1] - parentCenter[1],
      nodePos[2] - parentCenter[2],
    ]);

    // Raymarch inward onto scoped target (Induk atau Part Sejajar)
    const targetPrims = getTargetSdfPrimsForNode(
      compiled,
      node.id,
      node.placer.targetMode ?? 'parentAndSiblings'
    );
    if (targetPrims.length === 0) return;

    const rayDir: Vec3 = [-outDir[0], -outDir[1], -outDir[2]];
    let hit = raymarchSdfSurface(
      targetPrims,
      [
        nodePos[0] + outDir[0] * 1.4,
        nodePos[1] + outDir[1] * 1.4,
        nodePos[2] + outDir[2] * 1.4,
      ],
      rayDir
    );
    if (!hit.hit) {
      hit = raymarchSdfSurface(
        targetPrims,
        [
          parentCenter[0] + outDir[0] * 3.5,
          parentCenter[1] + outDir[1] * 3.5,
          parentCenter[2] + outDir[2] * 3.5,
        ],
        rayDir
      );
    }
    if (!hit.hit) return;

    const { localPos, localNormal } = worldHitToParentLocal(
      hit.point,
      hit.normal,
      parentWorld,
      node.placer.normalOffset
    );
    handlePlacerMove(nodeId, localPos, localNormal);
  };

  const exportBaseName = `${root.name} ${activeVariantMeta.label.replace(/\s*\([^)]*\)/g, '')}`;
  const exportSlug =
    activeHybridMeta && activeHybridMeta.id !== 'tier1'
      ? `${activeHybridMeta.shortSlug}_${activeVariantMeta.shortSlug}`
      : `${root.name.toLowerCase().replace(/\s+/g, '_')}_${activeVariantMeta.shortSlug}`;

  const handleExportObj = () => {
    const objText = exportMeshesToObj(sdfMesh, accMesh, exportBaseName, furInstances);
    const blob = new Blob([objText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportSlug}.obj`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportGlb = () => {
    const glbBytes = exportAnimalToGlb(
      compiled,
      sdfMesh,
      accMesh,
      exportBaseName,
      furInstances
    );
    const blob = new Blob([glbBytes.buffer as ArrayBuffer], {
      type: 'model/gltf-binary',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportSlug}.glb`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedSceneActor = useMemo(
    () => sceneActors.find((a) => a.id === selectedActorId) ?? null,
    [sceneActors, selectedActorId]
  );

  const activeSceneTemplate = useMemo(
    () =>
      SCENE_TEMPLATES.find((t) => t.id === activeSceneTemplateId) ??
      SCENE_TEMPLATES[0],
    [activeSceneTemplateId]
  );

  const handleLoadSceneTemplate = (templateId: string) => {
    const tpl = SCENE_TEMPLATES.find((t) => t.id === templateId) ?? SCENE_TEMPLATES[0];
    const clonedActors = cloneSceneActors(tpl.actors);
    const clonedShots = cloneSceneShots(tpl.shots);
    setActiveSceneTemplateId(tpl.id);
    setSceneActors(clonedActors);
    setSceneShots(clonedShots);
    setCutsceneDurationSec(tpl.cutsceneDurationSec ?? 12.0);
    setSelectedActorId(clonedActors[0]?.id ?? null);
    setSelectedShotId(clonedShots[0]?.id ?? null);
    setDirectorCamera(clonedShots.length > 0);
    setSceneFloorTheme(tpl.floorTheme);
    setSceneResetTrigger((v) => v + 1);
  };

  const handleSaveSceneJson = () => {
    const jsonText = serializeSceneToJson({
      name: activeSceneTemplate?.label ?? 'WhimsyScene Export',
      floorTheme: sceneFloorTheme,
      cutsceneDurationSec,
      actors: sceneActors,
      shots: sceneShots,
    });
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = (activeSceneTemplate?.id || 'scene')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_');
    a.href = url;
    a.download = `whimsyscene_${slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSceneNotice({
      kind: 'ok',
      text: `Scene tersimpan ke JSON (${sceneActors.length} hewan, ${sceneShots.length} shot).`,
    });
  };

  const handleImportSceneJson = async (
    e: ChangeEvent<HTMLInputElement>,
    mode: 'replace' | 'append'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseSceneFromJson(text);
      if (mode === 'replace') {
        const nextActors = imported.actors.slice(0, MAX_SCENE_ACTORS);
        setSceneActors(nextActors);
        setSceneShots(imported.shots);
        setCutsceneDurationSec(imported.cutsceneDurationSec);
        setSceneFloorTheme(imported.floorTheme);
        setSelectedActorId(nextActors[0]?.id ?? null);
        setSelectedShotId(imported.shots[0]?.id ?? null);
        setDirectorCamera(imported.shots.length > 0);
        setSceneResetTrigger((v) => v + 1);
        setSceneNotice({
          kind: 'ok',
          text: `Berhasil memuat "${imported.name}" (${nextActors.length} hewan).`,
        });
      } else {
        const merged = mergeSceneIntoCurrent({
          currentActors: sceneActors,
          currentShots: sceneShots,
          currentDurationSec: cutsceneDurationSec,
          imported,
          maxActors: MAX_SCENE_ACTORS,
        });
        if (merged.addedCount === 0) {
          setSceneNotice({
            kind: 'err',
            text: `Batas maksimal ${MAX_SCENE_ACTORS} hewan sudah penuh.`,
          });
          return;
        }
        setSceneActors(merged.actors);
        setSceneShots(merged.shots);
        setCutsceneDurationSec(merged.cutsceneDurationSec);
        if (merged.shots.length > 0 && !selectedShotId) {
          setSelectedShotId(merged.shots[0].id);
        }
        setSceneResetTrigger((v) => v + 1);
        setSceneNotice({
          kind: 'ok',
          text:
            merged.truncatedCount > 0
              ? `Ditambahkan ${merged.addedCount} hewan (${merged.truncatedCount} dilewati karena batas ${MAX_SCENE_ACTORS}).`
              : `Berhasil menggabungkan +${merged.addedCount} hewan ke scene aktif.`,
        });
      }
    } catch (err) {
      setSceneNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal membaca file JSON scene.',
      });
    }
  };

  const handleAddShot = () => {
    const snap = sceneCameraSnapshotRef.current?.();
    const sorted = [...sceneShots].sort((a, b) => a.startSec - b.startSec);
    const lastEnd = sorted.length > 0 ? sorted[sorted.length - 1].endSec : 0;
    const nextShot = createDefaultCameraShot({
      startSec: lastEnd,
      endSec: lastEnd + 3.0,
      index: sceneShots.length + 1,
      focusActorId: selectedActorId ?? 'all',
      yaw: snap?.yaw,
      pitch: snap?.pitch,
      distance: snap?.distance,
    });
    setSceneShots((prev) => [...prev, nextShot]);
    setSelectedShotId(nextShot.id);
    setSceneInspectorTab('shots');
  };

  const handleUpdateShot = (
    shotId: string,
    updater: (prev: SceneCameraShot) => SceneCameraShot
  ) => {
    setSceneShots((prev) => prev.map((s) => (s.id === shotId ? updater(s) : s)));
  };

  const handleDeleteShot = (shotId: string) => {
    if (sceneShots.length <= 1) return;
    setSceneShots((prev) => {
      const next = prev.filter((s) => s.id !== shotId);
      if (selectedShotId === shotId) {
        setSelectedShotId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleCaptureCameraToShot = (shotId: string) => {
    const snap = sceneCameraSnapshotRef.current?.();
    if (!snap) return;
    setSceneShots((prev) =>
      prev.map((s) =>
        s.id === shotId
          ? {
              ...s,
              yaw: snap.yaw,
              pitch: snap.pitch,
              distance: snap.distance,
            }
          : s
      )
    );
  };

  const handleAddPresetActor = () => {
    if (sceneActors.length >= MAX_SCENE_ACTORS) return;
    const idx = sceneActors.length;
    const angle = (idx * Math.PI * 2) / Math.max(4, idx + 1);
    const nextActor = createSceneActor({
      presetId: activePresetId,
      hybridId: activeHybrid,
      variant: activeVariant,
      position: [Number((Math.cos(angle) * 1.9).toFixed(2)), Number((Math.sin(angle) * 1.9).toFixed(2))],
      yawDeg: Math.round((-angle * 180) / Math.PI),
    });
    setSceneActors((prev) => [...prev, nextActor]);
    setSelectedActorId(nextActor.id);
  };

  const handleImportFromSculpt = () => {
    if (sceneActors.length >= MAX_SCENE_ACTORS) return;
    const idx = sceneActors.length;
    const angle = (idx * Math.PI * 2) / Math.max(4, idx + 1);
    const snapshot = JSON.parse(JSON.stringify(root)) as AnimalNode;
    const nextActor = createSceneActor({
      presetId: activePresetId,
      hybridId: activeHybrid,
      variant: activeVariant,
      position: [Number((Math.cos(angle) * 1.8).toFixed(2)), Number((Math.sin(angle) * 1.8).toFixed(2))],
      yawDeg: 0,
      name: `${snapshot.name} (Sculpt)`,
    });
    nextActor.customTree = snapshot;
    setSceneActors((prev) => [...prev, nextActor]);
    setSelectedActorId(nextActor.id);
  };

  const handleDuplicateActor = (id: string) => {
    if (sceneActors.length >= MAX_SCENE_ACTORS) return;
    const src = sceneActors.find((a) => a.id === id);
    if (!src) return;
    const copy: SceneActor = {
      ...(JSON.parse(JSON.stringify(src)) as SceneActor),
      id: `actor-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`,
      name: `${src.name} (Salinan)`,
      position: [Number((src.position[0] + 0.85).toFixed(2)), Number((src.position[1] - 0.65).toFixed(2))],
    };
    setSceneActors((prev) => [...prev, copy]);
    setSelectedActorId(copy.id);
  };

  const handleDeleteActor = (id: string) => {
    if (sceneActors.length <= 1) return;
    setSceneActors((prev) => {
      const next = prev.filter((a) => a.id !== id);
      if (selectedActorId === id) {
        setSelectedActorId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleUpdateSelectedActor = (updater: (prev: SceneActor) => SceneActor) => {
    if (!selectedActorId) return;
    setSceneActors((prev) =>
      prev.map((a) => (a.id === selectedActorId ? updater(a) : a))
    );
  };

  const handleReplaceActorWithSculpt = (actorId: string) => {
    const snapshot = JSON.parse(JSON.stringify(root)) as AnimalNode;
    setSceneActors((prev) =>
      prev.map((a) =>
        a.id === actorId
          ? { ...a, customTree: snapshot, name: `${snapshot.name} (Sculpt)` }
          : a
      )
    );
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#141518] text-[#ECEAE4] overflow-hidden">
      {/* Three-Zone Top Bar Contract (hidden in Cinema Mode) */}
      {!(appMode === 'scene' && cinemaMode) && (
      <header className="h-12 shrink-0 px-5 border-b border-white/8 bg-[#18191D] flex items-center justify-between gap-8 relative z-30">
        {/* Zone 1: Top-left Brand Switcher Dropdown */}
        <div className="relative shrink-0" ref={brandMenuRef}>
          <button
            type="button"
            onClick={() => setBrandMenuOpen((v) => !v)}
            aria-expanded={brandMenuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-white hover:text-[#E58B49] transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer"
          >
            <span>{appMode === 'sculpt' ? 'WhimsySculpt' : 'WhimsyScene'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-neutral-400 transition-transform ${
                brandMenuOpen ? 'rotate-180 text-[#E58B49]' : ''
              }`}
            />
          </button>

          {brandMenuOpen && (
            <div
              role="menu"
              className="absolute left-0 top-full mt-2 w-60 rounded-lg bg-[#1D1F25] border border-white/12 shadow-xl p-1.5 z-50"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAppMode('sculpt');
                  setBrandMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-md transition-colors ${
                  appMode === 'sculpt'
                    ? 'bg-[#E58B49]/15 text-white'
                    : 'text-neutral-300 hover:bg-white/8'
                }`}
              >
                <div className="text-xs font-semibold flex items-center justify-between">
                  <span>WhimsySculpt</span>
                  {appMode === 'sculpt' && (
                    <span className="text-[10px] text-[#E58B49]">Aktif</span>
                  )}
                </div>
                <div className="text-[11px] text-neutral-400 mt-0.5">
                  Sculpting & varian 1 hewan
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAppMode('scene');
                  setBrandMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-md transition-colors mt-1 ${
                  appMode === 'scene'
                    ? 'bg-[#E58B49]/15 text-white'
                    : 'text-neutral-300 hover:bg-white/8'
                }`}
              >
                <div className="text-xs font-semibold flex items-center justify-between">
                  <span>WhimsyScene</span>
                  {appMode === 'scene' && (
                    <span className="text-[10px] text-[#E58B49]">Aktif</span>
                  )}
                </div>
                <div className="text-[11px] text-neutral-400 mt-0.5">
                  Adegan banyak hewan & interaksi
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Zone 2: Navigation / Context Controls */}
        {appMode === 'sculpt' ? (
          <nav className="flex items-center gap-5 overflow-x-auto">
            {PRESET_CATEGORIES.map((group) => {
              const isActiveCat = group.category === activeCategoryGroup?.category;
              return (
                <button
                  key={group.category}
                  type="button"
                  onClick={() => handleLoadPreset(group.presets[0].id)}
                  className={`text-xs font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                    isActiveCat
                      ? 'text-white border-[#E58B49]'
                      : 'text-neutral-400 border-transparent hover:text-neutral-200'
                  }`}
                >
                  {group.label}
                </button>
              );
            })}

            {activeCategoryGroup && (
              <>
                <span className="h-4 w-px bg-white/10 shrink-0" />
                <select
                  aria-label="Pilih Varian Hewan"
                  value={activePresetId}
                  onChange={(e) => handleLoadPreset(e.target.value)}
                  className="bg-[#212328] text-xs font-medium text-[#ECEAE4] border border-white/10 rounded-md px-2.5 py-1 focus:outline-none focus:border-[#E58B49] cursor-pointer shrink-0"
                >
                  {activeCategoryGroup.presets.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
                {hybridOptions.length > 0 && (
                  <select
                    aria-label="Pilih Hybrid Tier 1-5"
                    value={activeHybrid}
                    onChange={(e) => handleChangeHybrid(e.target.value)}
                    className="bg-[#212328] text-xs font-medium text-[#ECEAE4] border border-white/10 rounded-md px-2.5 py-1 focus:outline-none focus:border-[#E58B49] cursor-pointer shrink-0"
                    title={
                      activeHybridMeta
                        ? `Resep: ${activeHybridMeta.recipeLabel}`
                        : 'Pilih Hybrid Tier 1-5'
                    }
                  >
                    {hybridOptions.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.label}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  aria-label="Pilih Varian Umur & Gender"
                  value={activeVariant}
                  onChange={(e) => handleChangeVariant(e.target.value as AnimalVariantId)}
                  className="bg-[#212328] text-xs font-medium text-[#ECEAE4] border border-white/10 rounded-md px-2.5 py-1 focus:outline-none focus:border-[#E58B49] cursor-pointer shrink-0"
                  title="Otomatis ubah menjadi Betina, Jantan, Anak Jantan, atau Anak Betina dari 1 JSON"
                >
                  {ANIMAL_VARIANTS.map((variant) => (
                    <option key={variant.id} value={variant.id}>
                      {variant.label}
                    </option>
                  ))}
                </select>
              </>
            )}
          </nav>
        ) : (
          <nav className="flex items-center gap-4 overflow-x-auto">
            {SCENE_TEMPLATES.map((tpl) => {
              const isActiveTpl = tpl.id === activeSceneTemplate?.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleLoadSceneTemplate(tpl.id)}
                  title={tpl.subtitle}
                  className={`text-xs font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                    isActiveTpl
                      ? 'text-white border-[#E58B49]'
                      : 'text-neutral-400 border-transparent hover:text-neutral-200'
                  }`}
                >
                  {tpl.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Zone 3: Primary Actions */}
        {appMode === 'sculpt' ? (
          <div className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFamilyExportOpen(true)}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-white/8 text-neutral-200 hover:bg-white/14 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Ekspor massal 1 Family (Tier T1–T5, dewasa/anak, dan filter gender) ke 1 file .ZIP"
            >
              <Layers className="w-3.5 h-3.5 text-[#E58B49]" />
              <span>Export Family</span>
            </button>
            <button
              type="button"
              onClick={handleExportObj}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-white/8 text-neutral-200 hover:bg-white/14 transition-colors whitespace-nowrap shrink-0"
              title="Export mesh statis (.OBJ)"
            >
              Export OBJ
            </button>
            <button
              type="button"
              onClick={handleExportGlb}
              className="px-4 py-1.5 text-xs font-semibold rounded-md bg-[#E58B49] text-[#141518] hover:bg-[#EDA067] transition-colors whitespace-nowrap shrink-0"
              title="Export glTF Binary (.GLB) dengan Rig & Animasi Idle, Walk, Eat, Happy, Refuse"
            >
              Export GLB + Animasi
            </button>
          </div>
        ) : (
          <div className="shrink-0 flex items-center gap-1.5">
            <input
              ref={replaceJsonInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => handleImportSceneJson(e, 'replace')}
            />
            <input
              ref={appendJsonInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => handleImportSceneJson(e, 'append')}
            />
            <button
              type="button"
              onClick={handleSaveSceneJson}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-white/8 text-neutral-200 hover:bg-white/14 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Simpan seluruh hewan, action1/action2, dan shot kamera ke file .JSON"
            >
              <Download className="w-3.5 h-3.5 text-[#E58B49]" />
              <span>Simpan JSON</span>
            </button>
            <button
              type="button"
              onClick={() => replaceJsonInputRef.current?.click()}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-white/8 text-neutral-200 hover:bg-white/14 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Muat 1 scene penuh dari file .JSON (menggantikan scene sekarang)"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Muat JSON</span>
            </button>
            <button
              type="button"
              onClick={() => appendJsonInputRef.current?.click()}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-white/8 text-neutral-200 hover:bg-white/14 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Muat scene .JSON lalu gabungkan aktor & shot-nya ke scene sekarang"
            >
              <FilePlus2 className="w-3.5 h-3.5 text-[#E58B49]" />
              <span>+ Gabung JSON</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDirectorCamera(sceneShots.length > 0);
                setSceneResetTrigger((v) => v + 1);
              }}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[#E58B49] text-[#141518] hover:bg-[#EDA067] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Mulai ulang cutscene dari detik 0.0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Putar Ulang</span>
            </button>
          </div>
        )}
      </header>
      )}

      {appMode === 'sculpt' && sculptNotice && (
        <div
          className={`fixed top-14 right-5 z-50 px-3.5 py-2 rounded-md border text-xs font-medium shadow-lg max-w-md ${
            sculptNotice.kind === 'err'
              ? 'bg-[#2C191B] border-red-400/40 text-red-200'
              : 'bg-[#1D2220] border-[#E58B49]/45 text-neutral-100'
          }`}
        >
          {sculptNotice.text}
        </div>
      )}

      {appMode === 'scene' && !cinemaMode && sceneNotice && (
        <div
          className={`fixed top-14 right-5 z-50 px-3.5 py-2 rounded-md border text-xs font-medium shadow-lg ${
            sceneNotice.kind === 'err'
              ? 'bg-[#2C191B] border-red-400/40 text-red-200'
              : 'bg-[#1D2220] border-[#E58B49]/45 text-neutral-100'
          }`}
        >
          {sceneNotice.text}
        </div>
      )}

      {/* Main Three-Pane Workspace */}
      {appMode === 'sculpt' ? (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <TreePanel
            root={root}
            selectedId={selectedId}
            selectedFurIds={selectedFurIds}
            presetLabel={activePresetMeta.label}
            customSpecials={customSpecials}
            activeSpecialId={activeSpecialId}
            activeAutoSpecialIds={activeAutoSpecialIds}
            dirtyCount={dirtyCount}
            savingBase={savingBase}
            nativeStorageDir={nativeStorageDir}
            onSelect={setSelectedId}
            onChangeSelectedFurIds={setSelectedFurIds}
            onAssignFurCategory={handleAssignFurCategory}
            onDeleteFurStrokes={handleDeleteFurStrokes}
            onToggleEnabled={handleToggleEnabled}
            onAddNode={handleAddNode}
            onSelectSpecial={handleSelectSpecial}
            onDeleteSpecial={handleDeleteSpecial}
            onSaveBaseJson={handleSaveBaseJson}
            onOpenSpecialModal={() => setSpecialModalOpen(true)}
            onExportJson={handleExportPresetJson}
            onImportJsonFile={handleImportJsonFile}
            onOpenJsonFolder={handleOpenJsonFolder}
          />

          <ViewportCanvas
            compiled={compiled}
            sdfMesh={sdfMesh}
            accMesh={accMesh}
            furInstances={furInstances}
            highlightedFurIds={highlightedFurIds}
            selectedNode={selectedNode}
            furCoatColor={findFurCoatNode(root)?.color ?? root.color}
            canUndo={undoDepth > 0}
            shading={shading}
            animMode={animMode}
            resolution={resolution}
            retopo={retopo}
            onChangeShading={setShading}
            onChangeAnimMode={setAnimMode}
            onChangeResolution={setResolution}
            onToggleRetopo={() => setRetopo((v) => !v)}
            onUndo={handleUndo}
            onDeleteSelected={handleDeleteNode}
            onStampFurStroke={handleStampFurStroke}
            onCombFurStroke={handleCombFurStroke}
            onEraseFurStrokeAt={handleEraseFurStrokeAt}
            onPlacerMove={handlePlacerMove}
          />

          <InspectorPanel
            node={selectedNode}
            parentName={parentName}
            adaptiveChildren={adaptiveChildren}
            onToggleAdaptive={() => setAdaptiveChildren((v) => !v)}
            onChange={handleUpdateSelected}
            onDelete={handleDeleteNode}
            onResnapToParent={handleResnapToParent}
          />
        </div>
      ) : (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {!cinemaMode && (
            <SceneSidebar
              actors={sceneActors}
              selectedActorId={selectedActorId}
              maxActors={MAX_SCENE_ACTORS}
              onSelectActor={(id) => {
                setSelectedActorId(id);
                setSceneInspectorTab('actor');
              }}
              onAddPresetActor={handleAddPresetActor}
              onImportFromSculpt={handleImportFromSculpt}
              onDuplicateActor={handleDuplicateActor}
              onDeleteActor={handleDeleteActor}
            />
          )}

          <SceneViewport
            actors={sceneActors}
            shots={sceneShots}
            cutsceneDurationSec={cutsceneDurationSec}
            selectedActorId={selectedActorId}
            selectedShotId={selectedShotId}
            shading={shading}
            floorTheme={sceneFloorTheme}
            resolution={resolution}
            retopo={retopo}
            resetTrigger={sceneResetTrigger}
            directorCamera={directorCamera}
            cinemaMode={cinemaMode}
            cameraSnapshotRef={sceneCameraSnapshotRef}
            onSelectActor={(id) => {
              setSelectedActorId(id);
              setSceneInspectorTab('actor');
            }}
            onSelectShot={(id) => {
              setSelectedShotId(id);
              setSceneInspectorTab('shots');
            }}
            onUpdateActorPosition={(id, pos) =>
              setSceneActors((prev) =>
                prev.map((a) => (a.id === id ? { ...a, position: pos } : a))
              )
            }
            onChangeShading={setShading}
            onChangeFloorTheme={setSceneFloorTheme}
            onChangeResolution={setResolution}
            onToggleRetopo={() => setRetopo((v) => !v)}
            onToggleDirectorCamera={setDirectorCamera}
            onToggleCinemaMode={() => setCinemaMode((v) => !v)}
            onReplayScene={() => setSceneResetTrigger((v) => v + 1)}
          />

          {!cinemaMode && (
            <SceneInspector
              activeTab={sceneInspectorTab}
              onChangeTab={setSceneInspectorTab}
              actor={selectedSceneActor}
              allActors={sceneActors}
              shots={sceneShots}
              selectedShotId={selectedShotId}
              onSelectShot={setSelectedShotId}
              onChangeActor={handleUpdateSelectedActor}
              onReplaceWithSculpt={handleReplaceActorWithSculpt}
              onDeleteActor={handleDeleteActor}
              onAddShot={handleAddShot}
              onUpdateShot={handleUpdateShot}
              onDeleteShot={handleDeleteShot}
              onCaptureCurrentCameraToShot={handleCaptureCameraToShot}
            />
          )}
        </div>
      )}

      <FamilyExportModal
        open={familyExportOpen}
        initialPresetId={activePresetId}
        defaultResolution={resolution}
        defaultRetopo={retopo}
        onClose={() => setFamilyExportOpen(false)}
      />

      <SpecialSaveModal
        open={specialModalOpen}
        presetId={activePresetId}
        presetLabel={activePresetMeta.label}
        hybridId={activeHybrid}
        hybridLabel={activeHybridMeta?.label ?? 'Tier 1 (Dasar)'}
        variant={activeVariant}
        variantLabel={activeVariantMeta.label}
        activeSpecial={activeSpecial}
        editedTree={root}
        onClose={() => setSpecialModalOpen(false)}
        onSave={handleSaveSpecial}
      />
    </div>
  );
}
