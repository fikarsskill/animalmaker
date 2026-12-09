import { useMemo, useState } from 'react';
import {
  appendChildById,
  createNewNodeTemplate,
  createPresetTree,
  DEFAULT_PRESET_ID,
  deleteNodeById,
  findNodeById,
  PRESET_CATEGORIES,
  PRESET_LIST,
  updateNodeById,
} from './data/presets';
import {
  ANIMAL_VARIANTS,
  applyAnimalVariant,
  getDefaultVariantForPreset,
  type AnimalVariantId,
} from './data/variants';
import {
  applyAnimalHybrid,
  getDefaultHybridForPreset,
  getHybridTiersForPreset,
} from './data/hybrids';
import { updateNodeWithAdaptiveChildren } from './engine/adaptive';
import { generateFurInstances } from './engine/furBuilder';
import { exportAnimalToGlb } from './engine/glbExporter';
import { extractSdfSurfaceMesh } from './engine/marchingCubes';
import { normalize3, transformPoint } from './engine/math';
import { buildAccessoriesMesh, exportMeshesToObj } from './engine/meshBuilder';
import {
  compileAnimalScene,
  getTargetSdfPrimsForNode,
  raymarchSdfSurface,
  worldHitToParentLocal,
} from './engine/sdf';
import { InspectorPanel } from './components/InspectorPanel';
import { TreePanel } from './components/TreePanel';
import { ViewportCanvas } from './components/ViewportCanvas';
import type { AnimalNode, AnimationMode, ShadingMode, Vec3 } from './types/animal';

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
  const [root, setRoot] = useState<AnimalNode>(() =>
    applyAnimalVariant(
      applyAnimalHybrid(initialPreset.tree, initialHybrid, initialPreset.meta.id),
      initialVariant,
      initialPreset.meta.id
    )
  );
  const [selectedId, setSelectedId] = useState<string>(initialPreset.meta.defaultSelectedId);
  const [shading, setShading] = useState<ShadingMode>('clay');
  const [animMode, setAnimMode] = useState<AnimationMode>('idle');
  const [resolution, setResolution] = useState<number>(36);
  const [retopo, setRetopo] = useState<boolean>(true);
  const [adaptiveChildren, setAdaptiveChildren] = useState<boolean>(true);

  const compiled = useMemo(() => compileAnimalScene(root), [root]);

  const sdfMesh = useMemo(
    () => extractSdfSurfaceMesh(compiled.sdfPrims, resolution, { retopo, retopoRatio: 0.45 }),
    [compiled.sdfPrims, resolution, retopo]
  );

  const accMesh = useMemo(
    () => buildAccessoriesMesh(compiled.accessories, compiled),
    [compiled]
  );

  const furInstances = useMemo(
    () => generateFurInstances(sdfMesh, compiled),
    [sdfMesh, compiled]
  );

  const selectedNode = useMemo(
    () => findNodeById(root, selectedId),
    [root, selectedId]
  );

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

  const handleLoadPreset = (presetId: string) => {
    const loaded = createPresetTree(presetId);
    const nextHybrid = getDefaultHybridForPreset(loaded.meta.id);
    const nextVariant = getDefaultVariantForPreset(loaded.meta.id);
    const nextTree = applyAnimalVariant(
      applyAnimalHybrid(loaded.tree, nextHybrid, loaded.meta.id),
      nextVariant,
      loaded.meta.id
    );
    setActivePresetId(loaded.meta.id);
    setActiveHybrid(nextHybrid);
    setActiveVariant(nextVariant);
    setRoot(nextTree);
    setSelectedId(
      findNodeById(nextTree, loaded.meta.defaultSelectedId)
        ? loaded.meta.defaultSelectedId
        : 'body'
    );
  };

  const handleChangeHybrid = (nextHybrid: string) => {
    const loaded = createPresetTree(activePresetId);
    const nextTree = applyAnimalVariant(
      applyAnimalHybrid(loaded.tree, nextHybrid, loaded.meta.id),
      activeVariant,
      loaded.meta.id
    );
    setActiveHybrid(nextHybrid);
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
    const nextTree = applyAnimalVariant(
      applyAnimalHybrid(loaded.tree, activeHybrid, loaded.meta.id),
      nextVariant,
      loaded.meta.id
    );
    setActiveVariant(nextVariant);
    setRoot(nextTree);
    setSelectedId((prevSelected) =>
      findNodeById(nextTree, prevSelected)
        ? prevSelected
        : findNodeById(nextTree, loaded.meta.defaultSelectedId)
          ? loaded.meta.defaultSelectedId
          : 'body'
    );
  };

  const handleToggleEnabled = (id: string) => {
    setRoot((prev) =>
      updateNodeById(prev, id, (n) => ({ ...n, enabled: !n.enabled }))
    );
  };

  const handleUpdateSelected = (updater: (n: AnimalNode) => AnimalNode) => {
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
    const parentId = compiled.parentIds.get(id) || 'root';
    setRoot((prev) => deleteNodeById(prev, id));
    setSelectedId(parentId);
  };

  const handleAddNode = (
    kind: 'merger' | 'cutter' | 'placerAccessory' | 'spot' | 'furTuft' | 'furCoat' | 'furStroke',
    targetId: string
  ) => {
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

  return (
    <div className="h-screen w-screen flex flex-col bg-[#141518] text-[#ECEAE4] overflow-hidden">
      {/* Three-Zone Top Bar Contract */}
      <header className="h-12 shrink-0 px-5 border-b border-white/8 bg-[#18191D] flex items-center justify-between gap-8">
        <span className="text-sm font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          WhimsySculpt
        </span>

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
                  title={activeHybridMeta ? `Resep: ${activeHybridMeta.recipeLabel}` : 'Pilih Hybrid Tier 1-5'}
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

        <div className="shrink-0 flex items-center gap-2">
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
      </header>

      {/* Main Three-Pane Studio Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <TreePanel
          root={root}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onToggleEnabled={handleToggleEnabled}
          onAddNode={handleAddNode}
        />

        <ViewportCanvas
          compiled={compiled}
          sdfMesh={sdfMesh}
          accMesh={accMesh}
          furInstances={furInstances}
          selectedNode={selectedNode}
          shading={shading}
          animMode={animMode}
          resolution={resolution}
          retopo={retopo}
          onChangeShading={setShading}
          onChangeAnimMode={setAnimMode}
          onChangeResolution={setResolution}
          onToggleRetopo={() => setRetopo((v) => !v)}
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
    </div>
  );
}
