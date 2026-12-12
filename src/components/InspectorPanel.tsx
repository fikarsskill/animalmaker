import React from 'react';
import { Crosshair, Dices, FlipHorizontal2, Magnet, RotateCcw, Trash2 } from 'lucide-react';
import { EditableNumberInput } from './EditableNumberInput';
import type {
  AccessoryShape,
  AnimalNode,
  BodyCurveParams,
  EarStyle,
  FurBangsStyle,
  FurBibStyle,
  FurCoatStyle,
  FurStrokeParams,
  FurTuftStyle,
  FurZone,
  HairCrestStyle,
  HoofStyle,
  HornStyle,
  NostrilStyle,
  PlacerTargetMode,
  SdfOp,
  SdfShape,
  TailStyle,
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

const EYE_COLOR_VARIANTS: { hex: string; label: string }[] = [
  { hex: '#19191B', label: 'Obsidian' },
  { hex: '#362218', label: 'Espresso' },
  { hex: '#5C3317', label: 'Kastanye' },
  { hex: '#7A4A24', label: 'Hazelnut' },
  { hex: '#B87224', label: 'Amber Emas' },
  { hex: '#E5A823', label: 'Madu Cerah' },
  { hex: '#B83B1E', label: 'Tembaga' },
  { hex: '#C9382E', label: 'Rubi Merah' },
  { hex: '#D9668A', label: 'Rosi Sakura' },
  { hex: '#8B4BC9', label: 'Kecubung' },
  { hex: '#355CD6', label: 'Indigo Malam' },
  { hex: '#2E72C4', label: 'Safir Biru' },
  { hex: '#4DB8F0', label: 'Langit Es' },
  { hex: '#2E9E72', label: 'Zamrud' },
  { hex: '#4DB896', label: 'Giok Mint' },
  { hex: '#6D7B8D', label: 'Perak Baja' },
];

const HOOF_STYLE_OPTIONS: { id: HoofStyle; label: string }[] = [
  { id: 'default', label: 'Bulat Klasik' },
  { id: 'clovenClassic', label: 'Belah Dua' },
  { id: 'triSprint', label: 'Cagak 3 (Cepat)' },
  { id: 'chiselPoint', label: 'Pahat Runcing' },
  { id: 'flaredDraft', label: 'Lonceng Lebar' },
  { id: 'roundedChubby', label: 'Chubby Bulat' },
  { id: 'ridgeArmored', label: 'Lapis Baja' },
  { id: 'royalTipped', label: 'Sepatu Raja' },
  { id: 'splitStag', label: 'Belah Rusa' },
  { id: 'sumoPlate', label: 'Baja Sumo (Tank)' },
  { id: 'cleatCharge', label: 'Pahat Seruduk' },
];

const HAIR_CREST_OPTIONS: { id: HairCrestStyle; label: string }[] = [
  { id: 'default', label: 'Basic (Standar)' },
  { id: 'holsteinBase', label: 'Holstein T1–T3' },
  { id: 'holsteinMid', label: 'Holstein T4' },
  { id: 'holsteinFull', label: 'Holstein Full T5' },
  { id: 'longhornBase', label: 'Longhorn T1–T3' },
  { id: 'longhornMid', label: 'Longhorn T4' },
  { id: 'longhornFull', label: 'Longhorn Full T5' },
  { id: 'gallowayBase', label: 'Galloway T1–T3' },
  { id: 'gallowayMid', label: 'Galloway T4' },
  { id: 'gallowayFull', label: 'Galloway Full T5' },
  { id: 'herefordBase', label: 'Hereford T1–T3' },
  { id: 'herefordMid', label: 'Hereford T4' },
  { id: 'herefordFull', label: 'Hereford Full T5' },
  { id: 'jerseyBase', label: 'Jersey T1–T3' },
  { id: 'jerseyMid', label: 'Jersey T4' },
  { id: 'jerseyFull', label: 'Jersey Full T5' },
  { id: 'wagyuBase', label: 'Wagyu T1–T3' },
  { id: 'wagyuMid', label: 'Wagyu T4' },
  { id: 'wagyuFull', label: 'Wagyu Full T5' },
  { id: 'limousinBase', label: 'Limousin T1–T3' },
  { id: 'limousinMid', label: 'Limousin T4' },
  { id: 'limousinFull', label: 'Limousin Full T5' },
];

const EAR_STYLE_OPTIONS: { id: EarStyle; label: string }[] = [
  { id: 'default', label: 'Klasik Daun' },
  { id: 'floppyBrahman', label: 'Juntai Panjang' },
  { id: 'teddyRound', label: 'Bulat Beruang' },
  { id: 'alertPerky', label: 'Tegak Lancip' },
  { id: 'tuftedLynx', label: 'Ujung Berbulu' },
  { id: 'foldedLop', label: 'Lipat Manis' },
];

const NOSTRIL_STYLE_OPTIONS: { id: NostrilStyle; label: string }[] = [
  { id: 'default', label: 'Tetes Klasik' },
  { id: 'roundCute', label: 'Bulat Chubby' },
  { id: 'crescent', label: 'Sabit Ramping' },
  { id: 'flaredBull', label: 'Mekar Banteng' },
  { id: 'commaDrop', label: 'Koma Lengkung' },
  { id: 'snubWide', label: 'Pesek Lebar' },
];

const TAIL_STYLE_OPTIONS: { id: TailStyle; label: string }[] = [
  { id: 'default', label: 'Klasik Rumbai' },
  { id: 'fluffyPlume', label: 'Bulu Lebat' },
  { id: 'curvedWhip', label: 'Sabet Lengkung' },
  { id: 'shortBob', label: 'Pendek Gemoy' },
  { id: 'braidedTassel', label: 'Kepang Kerajaan' },
  { id: 'curledPom', label: 'Keriting Naik' },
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
    <div className="flex items-center justify-between gap-2 text-[11px]">
      <span className="text-neutral-400 truncate">{label}</span>
      <EditableNumberInput
        value={value}
        min={min}
        max={max}
        step={step}
        ariaLabel={label}
        onChange={onChange}
      />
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
    node.role !== 'furStroke' &&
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
              <option value="nostril">Lubang Hidung (Nostril)</option>
              <option value="udder">Ambing Pink (Udder)</option>
            </select>

            {node.shape === 'horn' && (
              <div className="pt-1.5 space-y-1.5">
                <span className="text-[11px] text-neutral-400 block">
                  Gaya Tanduk (7 Tipe)
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                  {(
                    [
                      { id: 'default', label: 'Standar / S' },
                      { id: 'ramSpiral', label: 'Spiral Domba' },
                      { id: 'lyreCrown', label: 'Harpa Lyre' },
                      { id: 'helixTwist', label: 'Ulir Kudu' },
                      { id: 'royalCrescent', label: 'Bulan Sabit' },
                      { id: 'kuduFork', label: 'Ulir Y (Kudu)' },
                      { id: 'bullForward', label: 'Kait Banteng' },
                    ] as { id: HornStyle; label: string }[]
                  ).map((opt) => {
                    const activeStyle = node.hornStyle ?? 'default';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            hornStyle: opt.id === 'default' ? undefined : opt.id,
                          }))
                        }
                        className={`py-1.5 px-2 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                          activeStyle === opt.id
                            ? 'bg-[#E58B49] text-[#141518]'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {node.shape === 'eye' && (
              <div className="pt-1.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-neutral-400">
                    Varian Warna Iris (Sklera Putih & Bentuk Tetap)
                  </span>
                </div>
                <div className="grid grid-cols-8 gap-1.5 p-1.5 bg-black/25 rounded-md border border-white/8">
                  {EYE_COLOR_VARIANTS.map((opt) => {
                    const active =
                      node.color.toUpperCase() === opt.hex.toUpperCase();
                    return (
                      <button
                        key={opt.hex}
                        type="button"
                        onClick={() =>
                          onChange((p) => ({ ...p, color: opt.hex }))
                        }
                        style={{ backgroundColor: opt.hex }}
                        className={`w-6 h-6 rounded border transition-transform hover:scale-110 ${
                          active
                            ? 'border-[#E58B49] ring-1 ring-[#E58B49] scale-110'
                            : 'border-white/15'
                        }`}
                        title={opt.label}
                        aria-label={`Warna mata ${opt.label}`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {node.shape === 'hoof' && (
              <div className="pt-1.5 space-y-1.5">
                <span className="text-[11px] text-neutral-400 block">
                  Bentuk Kuku (Warna Menyesuaikan)
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                  {HOOF_STYLE_OPTIONS.map((opt) => {
                    const activeStyle = node.hoofStyle ?? 'default';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            hoofStyle: opt.id === 'default' ? undefined : opt.id,
                          }))
                        }
                        className={`py-1.5 px-2 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                          activeStyle === opt.id
                            ? 'bg-[#E58B49] text-[#141518]'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {node.shape === 'hairCrest' && (
              <div className="pt-1.5 space-y-1.5">
                <span className="text-[11px] text-neutral-400 block">
                  Varian Jambul (Per Breed & Tier)
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                  {HAIR_CREST_OPTIONS.map((opt, idx) => {
                    const activeStyle = node.crestStyle ?? 'default';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            crestStyle: opt.id === 'default' ? undefined : opt.id,
                          }))
                        }
                        className={`py-1.5 px-2 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                          idx === 0 ? 'col-span-2' : ''
                        } ${
                          activeStyle === opt.id
                            ? 'bg-[#E58B49] text-[#141518]'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {node.shape === 'ear' && (
              <div className="pt-1.5 space-y-1.5">
                <span className="text-[11px] text-neutral-400 block">
                  Bentuk Telinga (6 Tipe)
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                  {EAR_STYLE_OPTIONS.map((opt) => {
                    const activeStyle = node.earStyle ?? 'default';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            earStyle: opt.id === 'default' ? undefined : opt.id,
                          }))
                        }
                        className={`py-1.5 px-2 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                          activeStyle === opt.id
                            ? 'bg-[#E58B49] text-[#141518]'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {node.shape === 'nostril' && (
              <div className="pt-1.5 space-y-1.5">
                <span className="text-[11px] text-neutral-400 block">
                  Bentuk Lubang Hidung (6 Tipe)
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                  {NOSTRIL_STYLE_OPTIONS.map((opt) => {
                    const activeStyle = node.nostrilStyle ?? 'default';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            nostrilStyle: opt.id === 'default' ? undefined : opt.id,
                          }))
                        }
                        className={`py-1.5 px-2 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                          activeStyle === opt.id
                            ? 'bg-[#E58B49] text-[#141518]'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {node.shape === 'tailTip' && (
              <div className="pt-1.5 space-y-1.5">
                <span className="text-[11px] text-neutral-400 block">
                  Bentuk Ekor (6 Tipe)
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                  {TAIL_STYLE_OPTIONS.map((opt) => {
                    const activeStyle = node.tailStyle ?? 'default';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            tailStyle: opt.id === 'default' ? undefined : opt.id,
                          }))
                        }
                        className={`py-1.5 px-2 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                          activeStyle === opt.id
                            ? 'bg-[#E58B49] text-[#141518]'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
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
          node.role !== 'furStroke' &&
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
              node.shape === 'nostril' ||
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

            {node.role === 'sdf' &&
              (node.shape === 'pearBody' ||
                node.shape === 'ellipsoid' ||
                node.shape === 'taperedCapsule' ||
                node.shape === 'roundBox') &&
              (() => {
                const isVertical = node.shape === 'taperedCapsule';
                const isBody = node.id === 'body';
                const bc: BodyCurveParams = {
                  midCurve: node.bodyCurve?.midCurve ?? 0,
                  midPos: node.bodyCurve?.midPos ?? 0.5,
                  backCurve: node.bodyCurve?.backCurve ?? 0,
                  backPos: node.bodyCurve?.backPos ?? 0.5,
                  bellyCurve: node.bodyCurve?.bellyCurve ?? 0,
                  bellyPos: node.bodyCurve?.bellyPos ?? 0.5,
                };
                const isDirty =
                  Math.abs(bc.midCurve) > 1e-4 ||
                  Math.abs(bc.backCurve) > 1e-4 ||
                  Math.abs(bc.bellyCurve) > 1e-4 ||
                  Math.abs(bc.midPos - 0.5) > 1e-4 ||
                  Math.abs(bc.backPos - 0.5) > 1e-4 ||
                  Math.abs(bc.bellyPos - 0.5) > 1e-4;
                const setBc = (patch: Partial<BodyCurveParams>) => {
                  onChange((p) => {
                    const next: BodyCurveParams = {
                      midCurve: p.bodyCurve?.midCurve ?? 0,
                      midPos: p.bodyCurve?.midPos ?? 0.5,
                      backCurve: p.bodyCurve?.backCurve ?? 0,
                      backPos: p.bodyCurve?.backPos ?? 0.5,
                      bellyCurve: p.bodyCurve?.bellyCurve ?? 0,
                      bellyPos: p.bodyCurve?.bellyPos ?? 0.5,
                      ...patch,
                    };
                    const isReset =
                      Math.abs(next.midCurve) <= 1e-4 &&
                      Math.abs(next.backCurve) <= 1e-4 &&
                      Math.abs(next.bellyCurve) <= 1e-4 &&
                      Math.abs(next.midPos - 0.5) <= 1e-4 &&
                      Math.abs(next.backPos - 0.5) <= 1e-4 &&
                      Math.abs(next.bellyPos - 0.5) <= 1e-4;
                    if (isReset) {
                      const copy = { ...p };
                      delete copy.bodyCurve;
                      return copy;
                    }
                    return { ...p, bodyCurve: next };
                  });
                };

                const titleText = isBody
                  ? 'Lengkungan Badan (Dalam / Luar)'
                  : isVertical
                    ? 'Lengkungan Kaki / Leher (Dalam / Luar)'
                    : 'Lengkungan Bentuk (Dalam / Luar)';
                const hintText = isVertical
                  ? 'Minus (−) = melengkung ke dalam · Plus (+) = ke luar · Letak 0 = bawah, 0.5 = tengah, 1 = atas.'
                  : 'Minus (−) = melengkung ke dalam · Plus (+) = ke luar · Letak 0 = belakang, 0.5 = tengah, 1 = depan.';
                const sideAName = isBody
                  ? 'Lengkungan Punggung'
                  : isVertical
                    ? 'Lengkungan Depan'
                    : 'Lengkungan Atas';
                const sideAPosName = isBody
                  ? 'Letak Lengkungan Punggung'
                  : isVertical
                    ? 'Letak Lengkungan Depan'
                    : 'Letak Lengkungan Atas';
                const sideBName = isBody
                  ? 'Lengkungan Perut'
                  : isVertical
                    ? 'Lengkungan Belakang'
                    : 'Lengkungan Bawah';
                const sideBPosName = isBody
                  ? 'Letak Lengkungan Perut'
                  : isVertical
                    ? 'Letak Lengkungan Belakang'
                    : 'Letak Lengkungan Bawah';

                return (
                  <div className="pt-3 border-t border-white/8 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-neutral-300">
                        {titleText}
                      </span>
                      {isDirty && (
                        <button
                          type="button"
                          onClick={() =>
                            onChange((p) => {
                              const copy = { ...p };
                              delete copy.bodyCurve;
                              return copy;
                            })
                          }
                          className="text-[10px] text-neutral-400 hover:text-[#E58B49] inline-flex items-center gap-1 transition-colors"
                          title="Reset lengkungan ke standar"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-neutral-500 leading-relaxed">
                      {hintText}
                    </p>

                    <div className="p-2 rounded bg-black/20 border border-white/6 space-y-2">
                      <SliderRow
                        label="Lengkungan Tengah"
                        value={bc.midCurve}
                        min={-0.75}
                        max={0.75}
                        step={0.01}
                        onChange={(v) => setBc({ midCurve: v })}
                      />
                      <SliderRow
                        label="Letak Lengkungan Tengah"
                        value={bc.midPos}
                        min={0}
                        max={1}
                        step={0.01}
                        onChange={(v) => setBc({ midPos: v })}
                      />
                    </div>

                    <div className="p-2 rounded bg-black/20 border border-white/6 space-y-2">
                      <SliderRow
                        label={sideAName}
                        value={bc.backCurve}
                        min={-0.75}
                        max={0.75}
                        step={0.01}
                        onChange={(v) => setBc({ backCurve: v })}
                      />
                      <SliderRow
                        label={sideAPosName}
                        value={bc.backPos}
                        min={0}
                        max={1}
                        step={0.01}
                        onChange={(v) => setBc({ backPos: v })}
                      />
                    </div>

                    <div className="p-2 rounded bg-black/20 border border-white/6 space-y-2">
                      <SliderRow
                        label={sideBName}
                        value={bc.bellyCurve}
                        min={-0.75}
                        max={0.75}
                        step={0.01}
                        onChange={(v) => setBc({ bellyCurve: v })}
                      />
                      <SliderRow
                        label={sideBPosName}
                        value={bc.bellyPos}
                        min={0}
                        max={1}
                        step={0.01}
                        onChange={(v) => setBc({ bellyPos: v })}
                      />
                    </div>
                  </div>
                );
              })()}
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

        {/* Global Stylized Fur Coat Controls */}
        {node.role === 'fur' && (
          <div className="pt-3 border-t border-white/8 space-y-2.5">
            <div className="text-[11px] font-semibold text-neutral-300">
              Mode & Mantel Bulu
            </div>
            {(() => {
              const fp = {
                seed: node.furParams?.seed ?? 91,
                autoBaseFur: node.furParams?.autoBaseFur ?? true,
                furStyle: (node.furParams?.furStyle ?? 'shaggy') as FurCoatStyle,
                length: node.furParams?.length ?? 0.24,
                gravity: node.furParams?.gravity ?? 0.76,
                bangsLength: node.furParams?.bangsLength ?? 1.65,
                bangsStyle: (node.furParams?.bangsStyle ?? 'swept') as FurBangsStyle,
                skirtLength: node.furParams?.skirtLength ?? 1.55,
                bibLength: node.furParams?.bibLength ?? 1.0,
                bibStyle: (node.furParams?.bibStyle ?? 'v') as FurBibStyle,
                bibColor: node.furParams?.bibColor ?? '#EDE8DE',
                tipLightness: node.furParams?.tipLightness ?? 0.26,
                swayAmount: node.furParams?.swayAmount ?? 0.35,
                underbellyFur: node.furParams?.underbellyFur ?? true,
                manualAutoBib: node.furParams?.manualAutoBib ?? true,
                manualAutoSkirt: node.furParams?.manualAutoSkirt ?? true,
                manualBibLength: node.furParams?.manualBibLength ?? 1.0,
                manualBibGravity: node.furParams?.manualBibGravity ?? 0.9,
                manualSkirtLength: node.furParams?.manualSkirtLength ?? 1.0,
                manualSkirtGravity: node.furParams?.manualSkirtGravity ?? 0.9,
              };
              const setFur = (patch: Partial<typeof fp>) =>
                onChange((p) => ({
                  ...p,
                  furParams: { ...p.furParams, ...fp, ...patch },
                }));
              return (
                <>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                    <button
                      type="button"
                      onClick={() => setFur({ autoBaseFur: true })}
                      className={`py-1.5 px-2 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                        fp.autoBaseFur
                          ? 'bg-[#E58B49] text-[#141518] font-semibold'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      Bulu Otomatis Penuh
                    </button>
                    <button
                      type="button"
                      onClick={() => setFur({ autoBaseFur: false })}
                      className={`py-1.5 px-2 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                        !fp.autoBaseFur
                          ? 'bg-[#E58B49] text-[#141518] font-semibold'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      Lukis Kuas Manual
                    </button>
                  </div>

                  {!fp.autoBaseFur ? (
                    <div className="space-y-2.5">
                      <div className="p-2.5 rounded-md bg-black/25 border border-[#E58B49]/30 space-y-2">
                        <label className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#F4B684] cursor-pointer select-none">
                          <span>Bulu Dada (Otomatis Menggantung)</span>
                          <input
                            type="checkbox"
                            checked={fp.manualAutoBib}
                            onChange={(e) => setFur({ manualAutoBib: e.target.checked })}
                            className="w-3.5 h-3.5 rounded accent-[#E58B49] cursor-pointer"
                          />
                        </label>
                        {fp.manualAutoBib && (
                          <div className="space-y-2 pt-1 border-t border-white/8">
                            <SliderRow
                              label="Panjang Bulu Dada"
                              value={fp.manualBibLength}
                              min={0.5}
                              max={2.0}
                              step={0.05}
                              onChange={(v) => setFur({ manualBibLength: v })}
                            />
                            <SliderRow
                              label="Gravitasi Gantung Dada"
                              value={fp.manualBibGravity}
                              min={0.2}
                              max={1.0}
                              step={0.05}
                              onChange={(v) => setFur({ manualBibGravity: v })}
                            />
                          </div>
                        )}
                      </div>

                      <div className="p-2.5 rounded-md bg-black/25 border border-[#E58B49]/30 space-y-2">
                        <label className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#F4B684] cursor-pointer select-none">
                          <span>Bulu Rok (Otomatis Menggantung)</span>
                          <input
                            type="checkbox"
                            checked={fp.manualAutoSkirt}
                            onChange={(e) => setFur({ manualAutoSkirt: e.target.checked })}
                            className="w-3.5 h-3.5 rounded accent-[#E58B49] cursor-pointer"
                          />
                        </label>
                        {fp.manualAutoSkirt && (
                          <div className="space-y-2 pt-1 border-t border-white/8">
                            <SliderRow
                              label="Panjang Bulu Rok"
                              value={fp.manualSkirtLength}
                              min={0.5}
                              max={2.0}
                              step={0.05}
                              onChange={(v) => setFur({ manualSkirtLength: v })}
                            />
                            <SliderRow
                              label="Gravitasi Gantung Rok"
                              value={fp.manualSkirtGravity}
                              min={0.2}
                              max={1.0}
                              step={0.05}
                              onChange={(v) => setFur({ manualSkirtGravity: v })}
                            />
                          </div>
                        )}
                      </div>

                      <div className="p-2.5 rounded-md bg-black/20 border border-white/8 space-y-1 text-[10px] text-neutral-400 leading-relaxed">
                        <p className="font-medium text-neutral-200">
                          Cara Pakai Kuas Bulu Manual:
                        </p>
                        <p>
                          1. Pilih <span className="text-white font-medium">Kuas Bulu</span> lalu incar area <span className="text-emerald-300 font-medium">Dada</span> atau sisi bawah <span className="text-emerald-300 font-medium">Rok</span>.<br />
                          2. Part otomatis masuk kategori Dada/Rok dan langsung menggantung ke bawah.<br />
                          3. <span className="text-white font-medium">Alt+Klik</span> pada bulu untuk menghapus.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1">
                        <span className="text-[11px] text-neutral-400 block">
                          Gaya Bulu Utama
                        </span>
                        <div className="grid grid-cols-2 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                          {(
                            [
                              { id: 'shaggy', label: 'Tirai Lurus' },
                              { id: 'curly', label: 'Keriting Wol' },
                              { id: 'wavy', label: 'Berombak' },
                              { id: 'spiky', label: 'Surai Singa' },
                              { id: 'plush', label: 'Pendek Rapat' },
                            ] as { id: FurCoatStyle; label: string }[]
                          ).map((opt, idx) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setFur({
                                  furStyle: opt.id === 'shaggy' ? undefined : opt.id,
                                })
                              }
                              className={`py-1.5 px-2 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                                idx === 0 ? 'col-span-2' : ''
                              } ${
                                fp.furStyle === opt.id
                                  ? 'bg-[#E58B49] text-[#141518]'
                                  : 'text-neutral-400 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <SliderRow
                        label="Panjang Bulu Badan"
                        value={fp.length}
                        min={0.1}
                        max={0.45}
                        step={0.01}
                        onChange={(v) => setFur({ length: v })}
                      />
                      <div className="space-y-1">
                        <span className="text-[11px] text-neutral-400 block">
                          Bentuk Jambul / Poni
                        </span>
                        <div className="grid grid-cols-3 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                          {(
                            [
                              { id: 'swept', label: 'Sapuan' },
                              { id: 'curtain', label: 'Belah Tengah' },
                              { id: 'fluffy', label: 'Poni Bulat' },
                            ] as { id: FurBangsStyle; label: string }[]
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setFur({ bangsStyle: opt.id })}
                              className={`py-1 px-1 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                                fp.bangsStyle === opt.id
                                  ? 'bg-[#E58B49] text-[#141518]'
                                  : 'text-neutral-400 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <SliderRow
                        label="Panjang Jambul Dahi"
                        value={fp.bangsLength}
                        min={0.0}
                        max={2.4}
                        step={0.05}
                        onChange={(v) => setFur({ bangsLength: v })}
                      />
                      <div className="space-y-1">
                        <span className="text-[11px] text-neutral-400 block">
                          Bentuk Bulu Dada
                        </span>
                        <div className="grid grid-cols-3 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                          {(
                            [
                              { id: 'v', label: 'V Lancip' },
                              { id: 'u', label: 'Dada U' },
                              { id: 'parted', label: 'Belah Tengah' },
                            ] as { id: FurBibStyle; label: string }[]
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setFur({ bibStyle: opt.id })}
                              className={`py-1 px-1 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                                fp.bibStyle === opt.id
                                  ? 'bg-[#E58B49] text-[#141518]'
                                  : 'text-neutral-400 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-300">
                        <span>Warna Bulu Dada</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={fp.bibColor}
                            onChange={(e) => setFur({ bibColor: e.target.value })}
                            className="w-6 h-5 rounded bg-transparent border border-white/15 cursor-pointer"
                          />
                          <span className="font-mono-tabular text-[10px] text-neutral-400 uppercase">
                            {fp.bibColor}
                          </span>
                        </div>
                      </div>
                      <SliderRow
                        label="Panjang Bulu Dada"
                        value={fp.bibLength}
                        min={0.75}
                        max={2.1}
                        step={0.05}
                        onChange={(v) => setFur({ bibLength: v })}
                      />
                      <SliderRow
                        label="Panjang Rok Perut"
                        value={fp.skirtLength}
                        min={0.4}
                        max={2.2}
                        step={0.05}
                        onChange={(v) => setFur({ skirtLength: v })}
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
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-neutral-400">Acak Posisi Bulu (Seed)</span>
                        <div className="flex items-center gap-1">
                          <EditableNumberInput
                            value={fp.seed}
                            min={1}
                            max={999999}
                            step={1}
                            decimals={0}
                            ariaLabel="Seed variasi bulu"
                            onChange={(v) =>
                              setFur({ seed: Math.max(1, Math.round(v)) })
                            }
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setFur({ seed: 1 + Math.floor(Math.random() * 99999) })
                            }
                            className="p-1 rounded bg-white/8 hover:bg-white/15 border border-white/10 text-neutral-200 hover:text-white transition-colors"
                            title="Acak posisi bulu otomatis"
                            aria-label="Acak seed generator bulu"
                          >
                            <Dices className="w-3.5 h-3.5 text-[#E58B49]" />
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  <SliderRow
                    label="Terang Ujung Bulu"
                    value={fp.tipLightness}
                    min={0.0}
                    max={0.6}
                    step={0.02}
                    onChange={(v) => setFur({ tipLightness: v })}
                  />
                  <SliderRow
                    label="Goyang Angin"
                    value={fp.swayAmount}
                    min={0.0}
                    max={1.0}
                    step={0.05}
                    onChange={(v) => setFur({ swayAmount: v })}
                  />
                </>
              );
            })()}
          </div>
        )}

        {/* Per-Part Brush Stroke Controls */}
        {node.role === 'furStroke' && (
          <div className="pt-3 border-t border-white/8 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-neutral-300">
                Pengaturan Jumbai Bulu
              </span>
              <button
                type="button"
                onClick={() => onChange((p) => ({ ...p, mirrorX: !p.mirrorX }))}
                className={`py-1 px-2 rounded border text-[11px] font-medium flex items-center gap-1 transition-colors ${
                  node.mirrorX
                    ? 'bg-[#E58B49]/20 border-[#E58B49]/60 text-[#F4B684]'
                    : 'bg-white/4 border-white/10 text-neutral-400 hover:text-white'
                }`}
              >
                <FlipHorizontal2 className="w-3 h-3" />
                <span>Mirror X</span>
              </button>
            </div>

            {(() => {
              const sp: FurStrokeParams = node.furStrokeParams ?? {
                zone: 'body',
                rayDir: [0.85, 0.2, 0],
                anchorOffset: [0, 0, 0],
                sweepDir: [0.15, -0.88, -0.42],
                endSweepDir: [0.05, -0.96, -0.22],
                length: 1.0,
                width: 1.0,
                thickness: 1.0,
                curve: 0.0,
                layerLift: 0.004,
                forks: 1,
                crestLift: 0.0,
                underbellyOnly: false,
              };
              const setStroke = (patch: Partial<FurStrokeParams>) =>
                onChange((p) => ({
                  ...p,
                  furStrokeParams: { ...sp, ...patch },
                }));
              const setRay = (idx: 0 | 1 | 2, v: number) => {
                const next: Vec3 = [...sp.rayDir];
                next[idx] = v;
                setStroke({ rayDir: next });
              };
              const setSweep = (idx: 0 | 1 | 2, v: number) => {
                const next: Vec3 = [...sp.sweepDir];
                next[idx] = v;
                setStroke({ sweepDir: next });
              };

              if (!sp.manual) {
                return (
                  <div className="p-2.5 rounded bg-black/25 border border-white/8 space-y-2">
                    <p className="text-[10px] text-neutral-400 leading-relaxed">
                      Node ini adalah bagian dari <span className="text-neutral-200 font-medium">Bulu Otomatis</span>.
                      Untuk mengatur panjang/gaya area otomatis, pilih node induk <span className="text-[#F4B684] font-medium">Mantel Bulu</span>.
                    </p>
                    <p className="text-[10px] text-neutral-400 leading-relaxed">
                      Ingin menambah atau melukis bulu langsung? Gunakan tombol <span className="text-[#F4B684] font-medium">Kuas Bulu</span> di kiri atas layar.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setStroke({
                          manual: true,
                          tuftStyle: sp.tuftStyle ?? 'long',
                          flare: sp.flare ?? 0.014,
                          hangWeight: sp.hangWeight ?? 0.24,
                          forks: 1,
                        })
                      }
                      className="w-full py-1.5 px-2 rounded bg-[#E58B49]/18 hover:bg-[#E58B49]/28 border border-[#E58B49]/45 text-[11px] font-medium text-[#F4B684] transition-colors"
                    >
                      Ubah Jadi Jumbai Manual (Bebas Edit)
                    </button>
                  </div>
                );
              }

              return (
                <>
                  <div className="space-y-1">
                    <span className="text-[11px] text-neutral-400 block">
                      Gaya Jumbai
                    </span>
                    <div className="grid grid-cols-5 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                      {(
                        [
                          { id: 'short', label: 'Pendek' },
                          { id: 'long', label: 'Panjang' },
                          { id: 'spiky', label: 'Runcing' },
                          { id: 'curly', label: 'Ikal' },
                          { id: 'fluffy', label: 'Gembul' },
                        ] as { id: FurTuftStyle; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStroke({ tuftStyle: opt.id })}
                          className={`py-1 px-0.5 text-[10px] font-medium rounded transition-colors whitespace-nowrap ${
                            (sp.tuftStyle ?? 'long') === opt.id
                              ? 'bg-[#E58B49] text-[#141518]'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] text-neutral-400 block">
                      Jumlah Helai (1 = Low-Poly Hemat Tris)
                    </span>
                    <div className="grid grid-cols-4 gap-1 p-1 bg-black/25 rounded-md border border-white/8">
                      {([1, 2, 3, 4] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setStroke({ forks: f })}
                          className={`py-1 text-[10px] font-medium rounded transition-colors ${
                            (sp.forks ?? 1) === f
                              ? 'bg-[#E58B49] text-[#141518]'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          {f} Helai
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-neutral-400 block">Kategori Area</label>
                    <select
                      value={sp.zone}
                      onChange={(e) => {
                        const nextZone = e.target.value as FurZone;
                        const hangZone = nextZone === 'dewlap' || nextZone === 'skirt';
                        setStroke({
                          zone: nextZone,
                          hang: hangZone ? true : undefined,
                          hangWeight: hangZone
                            ? Math.max(sp.hangWeight ?? 0.24, 0.85)
                            : sp.hangWeight,
                        });
                      }}
                      className="w-full bg-[#212329] border border-white/10 rounded px-2.5 py-1.5 text-xs text-neutral-100 focus:outline-none focus:border-[#E58B49]"
                    >
                      <option value="bangs">Jambul Dahi</option>
                      <option value="crown">Mahkota &amp; Sela Tanduk</option>
                      <option value="head">Kepala &amp; Pipi</option>
                      <option value="neck">Leher &amp; Dada</option>
                      <option value="hump">Punuk</option>
                      <option value="dewlap">Bulu Dada (Menggantung)</option>
                      <option value="body">Badan &amp; Punggung</option>
                      <option value="skirt">Bulu Rok (Menggantung)</option>
                      <option value="legFront">Kaki Depan</option>
                      <option value="legBack">Kaki Belakang</option>
                    </select>
                  </div>

                  <label className="flex items-center justify-between gap-2 text-[11px] text-neutral-300 cursor-pointer select-none">
                    <span>Gantung ke Bawah (Ngegantung)</span>
                    <input
                      type="checkbox"
                      checked={sp.hang ?? (sp.zone === 'dewlap' || sp.zone === 'skirt')}
                      onChange={(e) =>
                        setStroke({
                          hang: e.target.checked,
                          hangWeight: e.target.checked
                            ? Math.max(sp.hangWeight ?? 0.24, 0.85)
                            : 0.24,
                        })
                      }
                      className="w-3.5 h-3.5 rounded accent-[#E58B49] cursor-pointer"
                    />
                  </label>

                  <SliderRow
                    label="Panjang"
                    value={sp.length}
                    min={0.4}
                    max={2.4}
                    step={0.05}
                    onChange={(v) => setStroke({ length: v })}
                  />
                  <SliderRow
                    label="Lebar Helai"
                    value={sp.width}
                    min={0.4}
                    max={2.0}
                    step={0.05}
                    onChange={(v) => setStroke({ width: v })}
                  />
                  <SliderRow
                    label="Tebal Helai"
                    value={sp.thickness}
                    min={0.35}
                    max={1.8}
                    step={0.05}
                    onChange={(v) => setStroke({ thickness: v })}
                  />
                  <SliderRow
                    label="Lengkung Samping"
                    value={sp.curve}
                    min={-0.6}
                    max={0.6}
                    step={0.02}
                    onChange={(v) => setStroke({ curve: v })}
                  />
                  <SliderRow
                    label="Mekar Ujung"
                    value={sp.flare ?? 0.012}
                    min={0.0}
                    max={0.08}
                    step={0.002}
                    onChange={(v) => setStroke({ flare: v })}
                  />
                  <SliderRow
                    label="Ayunan Angin"
                    value={sp.hangWeight ?? 0.24}
                    min={0.0}
                    max={1.0}
                    step={0.05}
                    onChange={(v) => setStroke({ hangWeight: v })}
                  />

                  <details className="pt-2 border-t border-white/6">
                    <summary className="text-[10px] font-medium text-neutral-400 cursor-pointer hover:text-neutral-200 select-none">
                      Pengaturan Arah Lanjutan (Ray &amp; Sweep)
                    </summary>
                    <div className="mt-2 space-y-2">
                      <SliderRow
                        label="Angkat Pangkal (Lift)"
                        value={sp.layerLift}
                        min={0.0}
                        max={0.025}
                        step={0.001}
                        onChange={(v) => setStroke({ layerLift: v })}
                      />
                      <SliderRow
                        label="Ray X"
                        value={sp.rayDir[0]}
                        min={-1}
                        max={1}
                        step={0.02}
                        onChange={(v) => setRay(0, v)}
                      />
                      <SliderRow
                        label="Ray Y"
                        value={sp.rayDir[1]}
                        min={-1}
                        max={1}
                        step={0.02}
                        onChange={(v) => setRay(1, v)}
                      />
                      <SliderRow
                        label="Ray Z"
                        value={sp.rayDir[2]}
                        min={-1}
                        max={1}
                        step={0.02}
                        onChange={(v) => setRay(2, v)}
                      />
                      <SliderRow
                        label="Sweep X"
                        value={sp.sweepDir[0]}
                        min={-1}
                        max={1}
                        step={0.02}
                        onChange={(v) => setSweep(0, v)}
                      />
                      <SliderRow
                        label="Sweep Y"
                        value={sp.sweepDir[1]}
                        min={-1}
                        max={1}
                        step={0.02}
                        onChange={(v) => setSweep(1, v)}
                      />
                      <SliderRow
                        label="Sweep Z"
                        value={sp.sweepDir[2]}
                        min={-1}
                        max={1}
                        step={0.02}
                        onChange={(v) => setSweep(2, v)}
                      />
                    </div>
                  </details>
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
