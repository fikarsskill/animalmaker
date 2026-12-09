import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, FolderTree, Layers, X } from 'lucide-react';
import { applyAnimalHybrid, getHybridTiersForPreset, type AnimalHybridMeta } from '../data/hybrids';
import { createPresetTree, PRESET_CATEGORIES, PRESET_LIST } from '../data/presets';
import { ANIMAL_VARIANTS, applyAnimalVariant, type AnimalVariantId } from '../data/variants';
import { generateFurInstances } from '../engine/furBuilder';
import { exportAnimalToGlb } from '../engine/glbExporter';
import { extractSdfSurfaceMesh } from '../engine/marchingCubes';
import { buildAccessoriesMesh, exportMeshesToObj } from '../engine/meshBuilder';
import { compileAnimalScene } from '../engine/sdf';
import type { AnimalNode } from '../types/animal';
import { buildZipBlob, type ZipArchiveEntry } from '../engine/zipBuilder';

interface FamilyExportModalProps {
  open: boolean;
  initialPresetId: string;
  defaultResolution: number;
  defaultRetopo: boolean;
  onClose: () => void;
}

type AgeScope = 'adultOnly' | 'includeBaby' | 'babyOnly';
type GenderScope = 'all' | 'male' | 'female';
type SparepartScope = 'default' | 'none' | 'bell' | 'ribbon' | 'both';
type ExportFormat = 'glb' | 'obj';

function createSparepartNode(kind: 'bell' | 'ribbon'): AnimalNode {
  if (kind === 'bell') {
    return {
      id: 'neck-bell',
      name: 'Kalung Lonceng Ternak',
      role: 'accessory',
      shape: 'bell',
      op: 'union',
      enabled: true,
      mirrorX: false,
      blend: 0,
      color: '#F5C736',
      roughness: 0.24,
      position: [0, 0.01, 0.08],
      rotation: [2, 0, 0],
      scale: [0.29, 0.29, 0.29],
      taper: 0,
      bend: 0,
      placer: {
        enabled: true,
        alignToNormal: false,
        normalOffset: 0,
        anchorNormal: [0, 0, 1],
        targetMode: 'all',
        flushToSurface: true,
      },
      children: [],
    };
  }
  return {
    id: 'neck-ribbon',
    name: 'Pita Leher',
    role: 'accessory',
    shape: 'ribbon',
    op: 'union',
    enabled: true,
    mirrorX: false,
    blend: 0,
    color: '#D9544D',
    roughness: 0.62,
    position: [0, 0.01, 0.08],
    rotation: [2, 0, 0],
    scale: [0.29, 0.29, 0.29],
    taper: 0,
    bend: 0,
    placer: {
      enabled: true,
      alignToNormal: false,
      normalOffset: 0,
      anchorNormal: [0, 0, 1],
      targetMode: 'all',
      flushToSurface: true,
    },
    children: [],
  };
}

function applySparepartOverride(
  tree: AnimalNode,
  scope: SparepartScope
): AnimalNode {
  if (scope === 'default') return tree;
  const wantBell = scope === 'bell' || scope === 'both';
  const wantRibbon = scope === 'ribbon' || scope === 'both';

  let foundBell = false;
  let foundRibbon = false;

  const walk = (node: AnimalNode): AnimalNode => {
    const isBell = node.id === 'neck-bell' || node.shape === 'bell';
    const isRibbon = node.id === 'neck-ribbon' || node.shape === 'ribbon';
    if (isBell) foundBell = true;
    if (isRibbon) foundRibbon = true;

    return {
      ...node,
      enabled: isBell ? wantBell : isRibbon ? wantRibbon : node.enabled,
      children: node.children.map(walk),
    };
  };

  let next = walk(tree);

  const missing: AnimalNode[] = [];
  if (wantBell && !foundBell) missing.push(createSparepartNode('bell'));
  if (wantRibbon && !foundRibbon) missing.push(createSparepartNode('ribbon'));

  if (missing.length > 0) {
    let attached = false;
    const attach = (node: AnimalNode, targetId: string): AnimalNode => {
      if (!attached && node.id === targetId) {
        attached = true;
        return {
          ...node,
          children: [...missing, ...node.children],
        };
      }
      return {
        ...node,
        children: node.children.map((ch) => attach(ch, targetId)),
      };
    };
    next = attach(next, 'neck');
    if (!attached) next = attach(next, 'body');
  }

  return next;
}

interface FamilyExportJob {
  tierNum: number;
  hybridId: string;
  hybridLabel: string;
  hybridSlug: string;
  variant: AnimalVariantId;
  variantLabel: string;
  variantSlug: string;
  displayName: string;
  filename: string;
}

const TIER_NUMBERS: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];

export const FamilyExportModal: React.FC<FamilyExportModalProps> = ({
  open,
  initialPresetId,
  defaultResolution,
  defaultRetopo,
  onClose,
}) => {
  const [presetId, setPresetId] = useState<string>(initialPresetId);
  const [selectedTiers, setSelectedTiers] = useState<number[]>([1, 2, 3, 4, 5]);
  const [ageScope, setAgeScope] = useState<AgeScope>('includeBaby');
  const [genderScope, setGenderScope] = useState<GenderScope>('all');
  const [sparepartScope, setSparepartScope] = useState<SparepartScope>('default');
  const [format, setFormat] = useState<ExportFormat>('glb');
  const [resolution, setResolution] = useState<number>(defaultResolution);
  const [retopo, setRetopo] = useState<boolean>(defaultRetopo);
  const [folderPerTier, setFolderPerTier] = useState<boolean>(true);

  const [exporting, setExporting] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ done: number; total: number; label: string }>({
    done: 0,
    total: 0,
    label: '',
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const cancelRef = useRef<boolean>(false);

  useEffect(() => {
    if (!open) return;
    setPresetId(initialPresetId);
    setResolution(defaultResolution);
    setRetopo(defaultRetopo);
    setErrorMsg(null);
  }, [open, initialPresetId, defaultResolution, defaultRetopo]);

  const presetMeta = useMemo(
    () => PRESET_LIST.find((p) => p.id === presetId) ?? PRESET_LIST[0],
    [presetId]
  );

  const allHybrids: AnimalHybridMeta[] = useMemo(() => {
    const list = getHybridTiersForPreset(presetId);
    if (list.length > 0) return list;
    return [
      {
        id: 'tier1',
        tier: 1,
        label: presetMeta?.label ?? 'Dasar',
        recipeLabel: 'Dasar',
        shortSlug: (presetMeta?.id ?? 'animal').replace(/[^a-z0-9_-]+/gi, '_'),
        treeName: presetMeta?.label ?? 'Hewan',
      },
    ];
  }, [presetId, presetMeta]);

  const activeVariants = useMemo(() => {
    return ANIMAL_VARIANTS.filter((v) => {
      const isBaby = v.id === 'babyMale' || v.id === 'babyFemale';
      const isMale = v.id === 'male' || v.id === 'babyMale';

      if (ageScope === 'adultOnly' && isBaby) return false;
      if (ageScope === 'babyOnly' && !isBaby) return false;
      if (genderScope === 'male' && !isMale) return false;
      if (genderScope === 'female' && isMale) return false;
      return true;
    });
  }, [ageScope, genderScope]);

  const jobs: FamilyExportJob[] = useMemo(() => {
    const tierSet = new Set(selectedTiers);
    const filteredHybrids = allHybrids.filter((h) => tierSet.has(h.tier));
    const list: FamilyExportJob[] = [];
    for (const h of filteredHybrids) {
      for (const v of activeVariants) {
        const cleanVariantLabel = v.label.replace(/\s*\([^)]*\)/g, '');
        const baseFile = `${h.shortSlug}_${v.shortSlug}.${format}`;
        const filename = folderPerTier ? `T${h.tier}/${baseFile}` : baseFile;
        list.push({
          tierNum: h.tier,
          hybridId: h.id,
          hybridLabel: h.label,
          hybridSlug: h.shortSlug,
          variant: v.id,
          variantLabel: cleanVariantLabel,
          variantSlug: v.shortSlug,
          displayName: `${h.treeName} ${cleanVariantLabel}`,
          filename,
        });
      }
    }
    return list;
  }, [allHybrids, selectedTiers, activeVariants, format, folderPerTier]);

  if (!open) return null;

  const toggleTier = (tier: number) => {
    setSelectedTiers((prev) =>
      prev.includes(tier) ? prev.filter((t) => t !== tier) : [...prev, tier].sort()
    );
  };

  const handleStartExport = async () => {
    if (jobs.length === 0 || exporting) return;
    setErrorMsg(null);
    setExporting(true);
    cancelRef.current = false;

    try {
      const encoder = new TextEncoder();
      const entries: ZipArchiveEntry[] = [];
      const basePreset = createPresetTree(presetId).tree;

      for (let i = 0; i < jobs.length; i++) {
        if (cancelRef.current) {
          setExporting(false);
          return;
        }
        const job = jobs[i];
        setProgress({
          done: i,
          total: jobs.length,
          label: `T${job.tierNum} · ${job.displayName}`,
        });

        // Yield to UI thread so progress bar & cancel button remain responsive
        await new Promise((r) => setTimeout(r, 0));

        const hybridTree = applyAnimalHybrid(basePreset, job.hybridId, presetId);
        const sparepartTree = applySparepartOverride(hybridTree, sparepartScope);
        const variantTree = applyAnimalVariant(
          sparepartTree,
          job.variant,
          presetId
        );
        const compiled = compileAnimalScene(variantTree);
        const sdfMesh = extractSdfSurfaceMesh(compiled.sdfPrims, resolution, {
          retopo,
          retopoRatio: 0.45,
        });
        const accMesh = buildAccessoriesMesh(compiled.accessories, compiled);
        const furInstances = generateFurInstances(sdfMesh, compiled);

        if (format === 'glb') {
          const glbBytes = exportAnimalToGlb(
            compiled,
            sdfMesh,
            accMesh,
            job.displayName,
            furInstances
          );
          entries.push({ name: job.filename, data: glbBytes });
        } else {
          const objText = exportMeshesToObj(
            sdfMesh,
            accMesh,
            job.displayName,
            furInstances
          );
          entries.push({ name: job.filename, data: encoder.encode(objText) });
        }
      }

      const manifest = {
        family: presetMeta?.label ?? presetId,
        presetId,
        tiers: selectedTiers,
        ageScope,
        genderScope,
        sparepartScope,
        format,
        resolution,
        retopo,
        totalModels: jobs.length,
        files: jobs.map((j) => ({
          file: j.filename,
          tier: j.tierNum,
          hybridId: j.hybridId,
          variant: j.variant,
          name: j.displayName,
        })),
      };
      entries.push({
        name: 'manifest.json',
        data: encoder.encode(JSON.stringify(manifest, null, 2)),
      });

      setProgress({
        done: jobs.length,
        total: jobs.length,
        label: 'Mengemas arsip .ZIP...',
      });
      await new Promise((r) => setTimeout(r, 0));

      const zipBlob = buildZipBlob(entries);
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      const tierTag =
        selectedTiers.length === 5
          ? 't1-t5'
          : selectedTiers.map((t) => `t${t}`).join('-');
      const familySlug = (presetMeta?.id ?? presetId).replace(/[^a-z0-9_-]+/gi, '_');
      const spareTag = sparepartScope === 'default' ? '' : `_${sparepartScope}`;
      a.href = url;
      a.download = `${familySlug}_family_${tierTag}_${ageScope}_${genderScope}${spareTag}_${format}.zip`;
      a.click();
      URL.revokeObjectURL(url);

      setExporting(false);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membuat paket export family.'
      );
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-xl bg-[#18191D] border border-white/12 shadow-2xl overflow-hidden text-[#ECEAE4]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#E58B49]" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Export 1 Family (.ZIP)
              </h2>
              <p className="text-[11px] text-neutral-400">
                Ekspor massal seluruh Tier T1–T5, dewasa/anak, dan gender dalam 1 paket
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={exporting}
            onClick={onClose}
            className="p-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-white/10 disabled:opacity-40"
            aria-label="Tutup dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* 1. Family / Ras */}
          <div>
            <label className="block text-[11px] font-medium text-neutral-300 mb-1.5">
              Pilih Family / Ras Hewan
            </label>
            <select
              disabled={exporting}
              value={presetId}
              onChange={(e) => setPresetId(e.target.value)}
              className="w-full bg-[#212328] text-xs font-medium text-white border border-white/10 rounded-md px-3 py-2 focus:outline-none focus:border-[#E58B49]"
            >
              {PRESET_CATEGORIES.map((group) => (
                <optgroup key={group.category} label={group.label}>
                  {group.presets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {/* 2. Filter Tier Hibrida */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-medium text-neutral-300">
                Tier Hibrida ({allHybrids.filter((h) => selectedTiers.includes(h.tier)).length} model dasar)
              </label>
              <button
                type="button"
                disabled={exporting}
                onClick={() =>
                  setSelectedTiers(
                    selectedTiers.length === 5 ? [1] : [1, 2, 3, 4, 5]
                  )
                }
                className="text-[11px] text-[#E58B49] hover:text-[#F4A66C] font-medium"
              >
                {selectedTiers.length === 5 ? 'Pilih T1 saja' : 'Pilih Semua (T1–T5)'}
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {TIER_NUMBERS.map((t) => {
                const countInTier = allHybrids.filter((h) => h.tier === t).length;
                const active = selectedTiers.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    disabled={exporting || countInTier === 0}
                    onClick={() => toggleTier(t)}
                    className={`py-2 px-2 rounded-md border text-center transition-colors disabled:opacity-35 ${
                      active
                        ? 'bg-[#E58B49] border-[#E58B49] text-[#141518] font-semibold'
                        : 'bg-[#212328] border-white/10 text-neutral-300 hover:border-white/20'
                    }`}
                  >
                    <div className="text-xs">T{t}</div>
                    <div
                      className={`text-[10px] ${
                        active ? 'text-[#141518]/80' : 'text-neutral-500'
                      }`}
                    >
                      {countInTier} ras
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Umur (Include Anak atau Tidak) */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium text-neutral-300">
              Kelompok Umur
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'adultOnly', label: 'Dewasa Saja' },
                  { id: 'includeBaby', label: 'Dewasa + Anak' },
                  { id: 'babyOnly', label: 'Anak Saja' },
                ] as { id: AgeScope; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={exporting}
                  onClick={() => setAgeScope(opt.id)}
                  className={`py-2 px-2.5 rounded-md border text-xs font-medium transition-colors ${
                    ageScope === opt.id
                      ? 'bg-[#E58B49]/20 border-[#E58B49] text-white'
                      : 'bg-[#212328] border-white/8 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Filter Gender */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium text-neutral-300">
              Filter Gender
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'all', label: 'Semua Gender' },
                  { id: 'male', label: 'Jantan Saja' },
                  { id: 'female', label: 'Betina Saja' },
                ] as { id: GenderScope; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={exporting}
                  onClick={() => setGenderScope(opt.id)}
                  className={`py-2 px-2.5 rounded-md border text-xs font-medium transition-colors ${
                    genderScope === opt.id
                      ? 'bg-[#E58B49]/20 border-[#E58B49] text-white'
                      : 'bg-[#212328] border-white/8 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 5. Sparepart (Kalung & Pita) */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium text-neutral-300">
              Include Sparepart (Kalung Lonceng / Pita)
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'default', label: 'Bawaan Ras' },
                  { id: 'none', label: 'Tanpa Sparepart' },
                  { id: 'bell', label: 'Semua Kalung' },
                  { id: 'ribbon', label: 'Semua Pita' },
                  { id: 'both', label: 'Kalung + Pita' },
                ] as { id: SparepartScope; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={exporting}
                  onClick={() => setSparepartScope(opt.id)}
                  className={`py-1.5 px-2 rounded-md border text-[11px] font-medium transition-colors ${
                    sparepartScope === opt.id
                      ? 'bg-[#E58B49]/20 border-[#E58B49] text-white'
                      : 'bg-[#212328] border-white/8 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 5. Format & Kualitas */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-neutral-300 mb-1.5">
                Format Ekspor
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => setFormat('glb')}
                  className={`py-1.5 rounded-md border text-xs font-medium transition-colors ${
                    format === 'glb'
                      ? 'bg-[#E58B49]/20 border-[#E58B49] text-white'
                      : 'bg-[#212328] border-white/8 text-neutral-400'
                  }`}
                >
                  GLB + Anim
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => setFormat('obj')}
                  className={`py-1.5 rounded-md border text-xs font-medium transition-colors ${
                    format === 'obj'
                      ? 'bg-[#E58B49]/20 border-[#E58B49] text-white'
                      : 'bg-[#212328] border-white/8 text-neutral-400'
                  }`}
                >
                  OBJ Statis
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-neutral-300 mb-1.5">
                Resolusi Mesh
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => setResolution(36)}
                  className={`py-1.5 rounded-md border text-xs font-mono-tabular transition-colors ${
                    resolution === 36
                      ? 'bg-white/14 border-white/30 text-white'
                      : 'bg-[#212328] border-white/8 text-neutral-400'
                  }`}
                >
                  36³ Cepat
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => setResolution(56)}
                  className={`py-1.5 rounded-md border text-xs font-mono-tabular transition-colors ${
                    resolution === 56
                      ? 'bg-white/14 border-white/30 text-white'
                      : 'bg-[#212328] border-white/8 text-neutral-400'
                  }`}
                >
                  56³ Halus
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                disabled={exporting}
                checked={folderPerTier}
                onChange={(e) => setFolderPerTier(e.target.checked)}
                className="accent-[#E58B49]"
              />
              <FolderTree className="w-3.5 h-3.5 text-[#E58B49]" />
              <span>Kelompokkan ke folder T1/, T2/, ... di dalam ZIP</span>
            </label>
            <label className="flex items-center gap-1.5 text-xs text-neutral-400 cursor-pointer">
              <input
                type="checkbox"
                disabled={exporting}
                checked={retopo}
                onChange={(e) => setRetopo(e.target.checked)}
                className="accent-[#E58B49]"
              />
              <span>Retopo</span>
            </label>
          </div>

          {/* Ringkasan */}
          <div className="p-3 rounded-lg bg-[#212328] border border-white/8 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-400">Total file model dihasilkan:</span>
              <span className="font-mono-tabular font-semibold text-[#E58B49]">
                {jobs.length} file .{format.toUpperCase()}
              </span>
            </div>
            <div className="text-[11px] text-neutral-400">
              Varian aktif:{' '}
              {activeVariants.map((v) => v.label.replace(/\s*\([^)]*\)/g, '')).join(', ')}
            </div>
            {jobs.length > 0 && (
              <div className="text-[10px] font-mono-tabular text-neutral-500 truncate">
                Contoh: {jobs[0].filename}
                {jobs.length > 1 ? `, ${jobs[jobs.length - 1].filename}` : ''}
              </div>
            )}
          </div>

          {exporting && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-200 truncate">{progress.label}</span>
                <span className="font-mono-tabular text-[#E58B49] shrink-0">
                  {progress.done}/{progress.total}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#212328] overflow-hidden border border-white/8">
                <div
                  className="h-full bg-[#E58B49] transition-all duration-150"
                  style={{
                    width: `${
                      progress.total > 0
                        ? Math.round((progress.done / progress.total) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 rounded-md bg-red-950/50 border border-red-400/30 text-xs text-red-200">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/8 flex items-center justify-end gap-2 bg-[#141518]/60">
          {exporting ? (
            <button
              type="button"
              onClick={() => {
                cancelRef.current = true;
              }}
              className="px-4 py-1.5 text-xs font-medium rounded-md bg-white/10 text-neutral-200 hover:bg-white/15 transition-colors"
            >
              Batalkan
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 text-xs font-medium rounded-md bg-white/8 text-neutral-300 hover:bg-white/14 transition-colors"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={jobs.length === 0}
                onClick={handleStartExport}
                className="px-4 py-1.5 text-xs font-semibold rounded-md bg-[#E58B49] text-[#141518] hover:bg-[#EDA067] disabled:opacity-40 transition-colors flex items-center gap-1.5"
              >
                {jobs.length > 0 ? (
                  <Download className="w-3.5 h-3.5" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>Export {jobs.length} Model (.ZIP)</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
