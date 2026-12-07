import React from 'react';
import { Crosshair, FlipHorizontal2, Magnet, Trash2 } from 'lucide-react';
import type {
  AccessoryShape,
  AnimalNode,
  PlacerTargetMode,
  SdfOp,
  SdfShape,
  Vec3,
} from '../types/animal';

interface InspectorPanelProps {
  node: AnimalNode | null;
  parentName: string | null;
  adaptiveChildren: boolean;
  onToggleAdaptive: () => void;
  onChange: (updater: (n: AnimalNode) => AnimalNode) => void;
  onDelete: (id: string) => void;
  onResnapToParent: (id: string) => void;
}

const SWATCHES = [
  '#FBF7EE',
  '#F1B07C',
  '#E59C43',
  '#A86F38',
  '#8D5829',
  '#4B2B18',
  '#2A1911',
  '#D94B43',
  '#E5B24C',
  '#E8C59B',
];

const protectedIds = new Set(['root', 'body', 'head', 'neck']);

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
}) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-neutral-400">{label}</span>
      <span className="font-mono-tabular text-neutral-200">{value.toFixed(2)}</span>
    </div>
    <input
      type="range"
      className="studio-slider"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
    />
  </div>
);

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  node,
  parentName,
  adaptiveChildren,
  onToggleAdaptive,
  onChange,
  onDelete,
  onResnapToParent,
}) => {
  if (!node) {
    return (
      <aside className="w-80 shrink-0 bg-[#18191D] border-l border-white/8 p-4 flex items-center justify-center text-xs text-neutral-500">
        Pilih node di Scene Tree untuk mengedit.
      </aside>
    );
  }

  const updateVec = (
    key: 'position' | 'rotation' | 'scale',
    idx: 0 | 1 | 2,
    val: number
  ) => {
    onChange((prev) => {
      const next: Vec3 = [...prev[key]] as Vec3;
      next[idx] = val;
      return { ...prev, [key]: next };
    });
  };

  const canDelete = !protectedIds.has(node.id);
  const canPlacerSnap =
    node.role !== 'root' &&
    node.role !== 'folder' &&
    node.role !== 'fur' &&
    node.id !== 'body' &&
    node.shape !== 'stripes';

  return (
    <aside className="w-80 shrink-0 bg-[#18191D] border-l border-white/8 flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/8 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <input
            type="text"
            value={node.name}
            onChange={(e) => onChange((prev) => ({ ...prev, name: e.target.value }))}
            className="w-full bg-white/5 border border-white/10 rounded px-2.5 py-1 text-xs font-semibold text-white focus:outline-none focus:border-[#E58B49]"
          />
          {canDelete && (
            <button
              type="button"
              onClick={() => onDelete(node.id)}
              className="p-1.5 text-neutral-400 hover:text-rose-400 hover:bg-white/6 rounded transition-colors shrink-0"
              title="Hapus node"
              aria-label="Hapus node"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="flex items-center justify-between text-[11px] text-neutral-500">
          <span>
            {parentName ? `Induk: ${parentName}` : 'Scene Root'} · {node.role.toUpperCase()}
          </span>
          {node.id === 'neck' && (
            <span className="text-[#E58B49]">
              {node.enabled ? 'Leher Aktif' : 'Leher Ringkas'}
            </span>
          )}
        </div>

        {node.children.length > 0 && node.role !== 'root' && (
          <button
            type="button"
            onClick={onToggleAdaptive}
            className={`w-full py-1.5 px-2.5 rounded border text-[11px] font-medium flex items-center justify-between transition-colors ${
              adaptiveChildren
                ? 'bg-[#E58B49]/15 border-[#E58B49]/50 text-[#F4B684]'
                : 'bg-white/4 border-white/10 text-neutral-400 hover:text-white'
            }`}
          >
            <span>Adaptive Children (Auto-Ikut Induk)</span>
            <span className="font-mono-tabular">
              {adaptiveChildren ? 'ON' : 'OFF'}
            </span>
          </button>
        )}
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-5">
        {/* Operation & Shape for SDF Nodes */}
        {node.role === 'sdf' && (
          <div className="space-y-3">
            <div className="text-[11px] font-semibold text-neutral-300">
              Operasi SDF & Bentuk
            </div>
            <div className="grid grid-cols-3 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
              {(
                [
                  { id: 'smoothUnion', label: 'Merger' },
                  { id: 'union', label: 'Union' },
                  { id: 'smoothSubtract', label: 'Cutter' },
                ] as { id: SdfOp; label: string }[]
              ).map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => onChange((p) => ({ ...p, op: op.id }))}
                  className={`py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                    node.op === op.id
                      ? 'bg-[#E58B49] text-[#141518]'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-neutral-400 block">Bentuk Primitif</label>
              <select
                value={node.shape}
                onChange={(e) =>
                  onChange((p) => ({ ...p, shape: e.target.value as SdfShape }))
                }
                className="w-full bg-[#212329] border border-white/10 rounded px-2.5 py-1.5 text-xs text-neutral-100 focus:outline-none focus:border-[#E58B49]"
              >
                <option value="ellipsoid">Ellipsoid (Bulat / Oval)</option>
                <option value="pearBody">Pear Torso (Badan Hewan)</option>
                <option value="taperedCapsule">Tapered Capsule (Leher / Kaki)</option>
                <option value="roundBox">Rounded Box</option>
                <option value="smileArc">Smile Arc (Garis Senyum)</option>
              </select>
            </div>

            {node.op !== 'union' && (
              <SliderRow
                label={
                  node.op === 'smoothSubtract'
                    ? 'Kehalusan Potongan (Cutter)'
                    : 'Radius Leleh (Merger Blend)'
                }
                value={node.blend}
                min={0.01}
                max={0.45}
                step={0.005}
                onChange={(v) => onChange((p) => ({ ...p, blend: v }))}
              />
            )}
          </div>
        )}

        {/* Shape switcher for Accessories */}
        {node.role === 'accessory' && (
          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-neutral-300 block">
              Jenis Aksesoris / Part
            </label>
            <select
              value={node.shape}
              onChange={(e) =>
                onChange((p) => ({ ...p, shape: e.target.value as AccessoryShape }))
              }
              className="w-full bg-[#212329] border border-white/10 rounded px-2.5 py-1.5 text-xs text-neutral-100 focus:outline-none focus:border-[#E58B49]"
            >
              <option value="eye">Mata (Glossy)</option>
              <option value="ear">Telinga Teardrop</option>
              <option value="horn">Tanduk Melengkung</option>
              <option value="hoof">Kuku / Telapak</option>
              <option value="bell">Kalung Lonceng Ternak</option>
              <option value="ribbon">Pita Leher (Ribbon)</option>
              <option value="tailTip">Ekor & Daun</option>
              <option value="furTuft">Bulu Tuft / Surai</option>
              <option value="hairCrest">Jambul Rambut (Spiky)</option>
              <option value="smileCurve">Garis Senyum (Arc)</option>
              <option value="udder">Ambing Pink (Udder)</option>
            </select>
          </div>
        )}

        {node.shape === 'udder' && (
          <div className="pt-3 border-t border-white/8 space-y-2.5">
            <div className="text-[11px] font-semibold text-neutral-300">
              Ukuran Ambing (Auto-Snap Lekukan Perut)
            </div>
            <SliderRow
              label="Lebar Ambing (Kiri-Kanan)"
              value={node.scale[0]}
              min={0.05}
              max={0.38}
              step={0.005}
              onChange={(v) => updateVec('scale', 0, v)}
            />
            <SliderRow
              label="Tinggi / Turun Ambing"
              value={node.scale[1]}
              min={0.04}
              max={0.26}
              step={0.005}
              onChange={(v) => updateVec('scale', 1, v)}
            />
            <SliderRow
              label="Panjang Ambing (Depan-Belakang)"
              value={node.scale[2]}
              min={0.06}
              max={0.36}
              step={0.005}
              onChange={(v) => updateVec('scale', 2, v)}
            />
            <SliderRow
              label="Masuk ke Kulit (Overlap)"
              value={-node.placer.normalOffset}
              min={-0.015}
              max={0.035}
              step={0.002}
              onChange={(v) =>
                onChange((p) => ({
                  ...p,
                  placer: {
                    ...p.placer,
                    flushToSurface: true,
                    normalOffset: -v,
                  },
                }))
              }
            />
          </div>
        )}

        {/* Placer & Symmetry Section */}
        {canPlacerSnap && (
          <div className="pt-3 border-t border-white/8 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-neutral-300 flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-[#E58B49]" />
                Placer & Simetri
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onChange((p) => ({ ...p, mirrorX: !p.mirrorX }))
                }
                className={`py-1.5 px-2.5 rounded border text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  node.mirrorX
                    ? 'bg-[#E58B49]/20 border-[#E58B49]/60 text-[#F4B684]'
                    : 'bg-white/4 border-white/10 text-neutral-400 hover:text-white'
                }`}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                <span>Mirror X</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    placer: { ...p.placer, alignToNormal: !p.placer.alignToNormal },
                  }))
                }
                className={`py-1.5 px-2.5 rounded border text-[11px] font-medium transition-colors whitespace-nowrap ${
                  node.placer.alignToNormal
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                    : 'bg-white/4 border-white/10 text-neutral-400 hover:text-white'
                }`}
              >
                Align Normal
              </button>
            </div>

            {node.role === 'accessory' && (
              <button
                type="button"
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    placer: {
                      ...p.placer,
                      enabled: true,
                      flushToSurface: !(p.placer.flushToSurface ?? false),
                    },
                  }))
                }
                className={`w-full py-1.5 px-2.5 rounded border text-[11px] font-medium flex items-center justify-between transition-colors ${
                  node.placer.flushToSurface
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                    : 'bg-white/4 border-white/10 text-neutral-400 hover:text-white'
                }`}
                title="Rapatkan alas part mengikuti lengkung permukaan agar 0 collide masuk dan 0 celah ngambang"
              >
                <span>Tempel Pas (0 Collide / 0 Gap)</span>
                <span className="font-mono-tabular">
                  {node.placer.flushToSurface ? 'ON' : 'OFF'}
                </span>
              </button>
            )}

            <div className="space-y-1">
              <span className="text-[11px] text-neutral-400 block">
                Target Tempel Placer
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                {(
                  [
                    { id: 'parentAndSiblings', label: 'Induk+Sejajar' },
                    { id: 'parent', label: 'Induk Saja' },
                    { id: 'all', label: 'Semua Part' },
                  ] as { id: PlacerTargetMode; label: string }[]
                ).map((t) => {
                  const cur = node.placer.targetMode ?? 'parentAndSiblings';
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          placer: { ...p.placer, enabled: true, targetMode: t.id },
                        }))
                      }
                      className={`py-1 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                        cur === t.id
                          ? 'bg-[#E58B49] text-[#141518]'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <SliderRow
              label="Offset Permukaan Induk"
              value={node.placer.normalOffset}
              min={-0.18}
              max={0.2}
              step={0.005}
              onChange={(v) =>
                onChange((p) => ({
                  ...p,
                  placer: { ...p.placer, normalOffset: v },
                }))
              }
            />

            <button
              type="button"
              onClick={() => onResnapToParent(node.id)}
              className="w-full py-1.5 px-3 bg-white/6 hover:bg-white/12 border border-white/10 rounded text-[11px] font-medium text-neutral-200 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Magnet className="w-3.5 h-3.5 text-[#E58B49]" />
              <span>Re-Snap ke Permukaan Induk</span>
            </button>
          </div>
        )}

        {/* Transform Controls */}
        {node.role !== 'root' &&
          node.role !== 'folder' &&
          node.role !== 'fur' &&
          node.shape !== 'stripes' && (
          <div className="pt-3 border-t border-white/8 space-y-3">
            <div className="text-[11px] font-semibold text-neutral-300">
              Transform Lokal (Relatif Induk)
            </div>

            <div className="space-y-2">
              <SliderRow
                label="Posisi X"
                value={node.position[0]}
                min={-1.5}
                max={1.5}
                onChange={(v) => updateVec('position', 0, v)}
              />
              <SliderRow
                label="Posisi Y"
                value={node.position[1]}
                min={-1.5}
                max={1.5}
                onChange={(v) => updateVec('position', 1, v)}
              />
              <SliderRow
                label="Posisi Z"
                value={node.position[2]}
                min={-1.5}
                max={1.5}
                onChange={(v) => updateVec('position', 2, v)}
              />
            </div>

            {node.shape !== 'udder' && (
              <div className="space-y-2 pt-1">
                <SliderRow
                  label="Skala X (Lebar)"
                  value={node.scale[0]}
                  min={0.02}
                  max={1.4}
                  onChange={(v) => updateVec('scale', 0, v)}
                />
                <SliderRow
                  label="Skala Y (Tinggi)"
                  value={node.scale[1]}
                  min={0.02}
                  max={1.4}
                  onChange={(v) => updateVec('scale', 1, v)}
                />
                <SliderRow
                  label="Skala Z (Kedalaman)"
                  value={node.scale[2]}
                  min={0.02}
                  max={1.4}
                  onChange={(v) => updateVec('scale', 2, v)}
                />
              </div>
            )}

            <div className="space-y-2 pt-1">
              <SliderRow
                label="Rotasi X"
                value={node.rotation[0]}
                min={-180}
                max={180}
                step={1}
                onChange={(v) => updateVec('rotation', 0, v)}
              />
              <SliderRow
                label="Rotasi Y"
                value={node.rotation[1]}
                min={-180}
                max={180}
                step={1}
                onChange={(v) => updateVec('rotation', 1, v)}
              />
              <SliderRow
                label="Rotasi Z"
                value={node.rotation[2]}
                min={-180}
                max={180}
                step={1}
                onChange={(v) => updateVec('rotation', 2, v)}
              />
            </div>

            {(node.shape === 'taperedCapsule' ||
              node.shape === 'roundBox' ||
              node.shape === 'pearBody' ||
              node.shape === 'ellipsoid') && (
              <SliderRow
                label="Taper (Pipi / Pinggul / Paha)"
                value={node.taper}
                min={-0.8}
                max={0.8}
                onChange={(v) => onChange((p) => ({ ...p, taper: v }))}
              />
            )}

            {(node.shape === 'horn' ||
              node.shape === 'ear' ||
              node.shape === 'smileArc' ||
              node.shape === 'taperedCapsule') && (
              <SliderRow
                label="Kelengkungan (Bend)"
                value={node.bend}
                min={-1.0}
                max={1.2}
                onChange={(v) => onChange((p) => ({ ...p, bend: v }))}
              />
            )}
          </div>
        )}

        {/* Pattern Controls */}
        {node.role === 'pattern' && (
          <div className="pt-3 border-t border-white/8 space-y-2.5">
            <div className="text-[11px] font-semibold text-neutral-300">
              Parameter Pola Kulit
            </div>
            {node.shape === 'spot' ? (
              <SliderRow
                label="Ketajaman Pinggir Totol"
                value={node.patternParams?.softness ?? 0.08}
                min={0.02}
                max={0.45}
                onChange={(v) =>
                  onChange((p) => ({
                    ...p,
                    patternParams: {
                      frequency: p.patternParams?.frequency ?? 6,
                      contrast: p.patternParams?.contrast ?? 0.8,
                      angle: p.patternParams?.angle ?? 0,
                      softness: v,
                    },
                  }))
                }
              />
            ) : (
              <>
                <SliderRow
                  label="Frekuensi Belang"
                  value={node.patternParams?.frequency ?? 7.5}
                  min={2}
                  max={16}
                  step={0.2}
                  onChange={(v) =>
                    onChange((p) => ({
                      ...p,
                      patternParams: {
                        softness: p.patternParams?.softness ?? 0.15,
                        contrast: p.patternParams?.contrast ?? 0.85,
                        angle: p.patternParams?.angle ?? 15,
                        frequency: v,
                      },
                    }))
                  }
                />
                <SliderRow
                  label="Kontras Belang"
                  value={node.patternParams?.contrast ?? 0.85}
                  min={0.1}
                  max={1.0}
                  onChange={(v) =>
                    onChange((p) => ({
                      ...p,
                      patternParams: {
                        softness: p.patternParams?.softness ?? 0.15,
                        frequency: p.patternParams?.frequency ?? 7.5,
                        angle: p.patternParams?.angle ?? 15,
                        contrast: v,
                      },
                    }))
                  }
                />
                <SliderRow
                  label="Sudut Belang"
                  value={node.patternParams?.angle ?? 15}
                  min={-90}
                  max={90}
                  step={1}
                  onChange={(v) =>
                    onChange((p) => ({
                      ...p,
                      patternParams: {
                        softness: p.patternParams?.softness ?? 0.15,
                        frequency: p.patternParams?.frequency ?? 7.5,
                        contrast: p.patternParams?.contrast ?? 0.85,
                        angle: v,
                      },
                    }))
                  }
                />
              </>
            )}
          </div>
        )}

        {/* Stylized Instanced Fur Coat Controls */}
        {node.role === 'fur' && (
          <div className="pt-3 border-t border-white/8 space-y-2.5">
            <div className="text-[11px] font-semibold text-neutral-300">
              Mantel Bulu Instanced (Grid + Genteng)
            </div>
            {(() => {
              const fp = {
                density: node.furParams?.density ?? 320,
                length: node.furParams?.length ?? 0.24,
                gravity: node.furParams?.gravity ?? 0.76,
                bangsLength: node.furParams?.bangsLength ?? 1.65,
                skirtLength: node.furParams?.skirtLength ?? 1.55,
                tipLightness: node.furParams?.tipLightness ?? 0.26,
                swayAmount: node.furParams?.swayAmount ?? 0.35,
                underbellyFur: node.furParams?.underbellyFur ?? true,
              };
              const setFur = (patch: Partial<typeof fp>) =>
                onChange((p) => ({
                  ...p,
                  furParams: { ...fp, ...patch },
                }));
              return (
                <>
                  <SliderRow
                    label="Jumlah Gumpalan (Density)"
                    value={fp.density}
                    min={100}
                    max={700}
                    step={10}
                    onChange={(v) => setFur({ density: v })}
                  />
                  <SliderRow
                    label="Panjang Bulu Utama"
                    value={fp.length}
                    min={0.1}
                    max={0.45}
                    step={0.01}
                    onChange={(v) => setFur({ length: v })}
                  />
                  <SliderRow
                    label="Jatuh Gravitasi (Genteng)"
                    value={fp.gravity}
                    min={0.15}
                    max={1.0}
                    step={0.02}
                    onChange={(v) => setFur({ gravity: v })}
                  />
                  <SliderRow
                    label="Panjang Jambul Dahi (Highland)"
                    value={fp.bangsLength}
                    min={0.0}
                    max={2.4}
                    step={0.05}
                    onChange={(v) => setFur({ bangsLength: v })}
                  />
                  <SliderRow
                    label="Panjang Rok Perut & Kaki (Yak)"
                    value={fp.skirtLength}
                    min={0.4}
                    max={2.2}
                    step={0.05}
                    onChange={(v) => setFur({ skirtLength: v })}
                  />
                  <SliderRow
                    label="Terang Ujung Bulu (AO Gradien)"
                    value={fp.tipLightness}
                    min={0.0}
                    max={0.6}
                    step={0.02}
                    onChange={(v) => setFur({ tipLightness: v })}
                  />
                  <SliderRow
                    label="Goyang Angin (Sway Shader)"
                    value={fp.swayAmount}
                    min={0.0}
                    max={1.0}
                    step={0.05}
                    onChange={(v) => setFur({ swayAmount: v })}
                  />
                  <label className="flex items-center justify-between gap-2 pt-1 text-[11px] text-neutral-300 cursor-pointer select-none">
                    <span>Bulu Perut Bawah</span>
                    <input
                      type="checkbox"
                      checked={fp.underbellyFur}
                      onChange={(e) => setFur({ underbellyFur: e.target.checked })}
                      className="w-3.5 h-3.5 rounded accent-[#E58B49] cursor-pointer"
                    />
                  </label>
                </>
              );
            })()}
          </div>
        )}

        {/* Color & Material */}
        {node.role !== 'root' && node.role !== 'folder' && (
          <div className="pt-3 border-t border-white/8 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-neutral-300">
                Warna & Material Clay
              </span>
              <input
                type="color"
                value={node.color}
                onChange={(e) => onChange((p) => ({ ...p, color: e.target.value }))}
                className="w-6 h-6 rounded bg-transparent border border-white/15 cursor-pointer"
                aria-label="Pilih warna node"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChange((p) => ({ ...p, color: hex }))}
                  style={{ backgroundColor: hex }}
                  className={`w-5 h-5 rounded border transition-transform hover:scale-110 ${
                    node.color.toUpperCase() === hex.toUpperCase()
                      ? 'border-white scale-110'
                      : 'border-black/40'
                  }`}
                  title={hex}
                  aria-label={`Warna ${hex}`}
                />
              ))}
            </div>

            {node.role !== 'pattern' && (
              <SliderRow
                label="Roughness (Kilap ↔ Matte)"
                value={node.roughness}
                min={0.05}
                max={0.95}
                onChange={(v) => onChange((p) => ({ ...p, roughness: v }))}
              />
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
