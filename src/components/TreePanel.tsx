import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Folder,
  FolderOpen,
  Layers,
  Minus,
  Paintbrush,
  Plus,
  Save,
  Scissors,
  Sparkles,
  Trash2,
  Upload,
  Wind,
  X,
} from 'lucide-react';
import { PRIMARY_FUR_CATEGORY_OPTIONS } from '../data/furPresets';
import type { SpecialOverrideEntry } from '../data/presetPersistence';
import type { AnimalNode, FurZone } from '../types/animal';

interface TreePanelProps {
  root: AnimalNode;
  selectedId: string;
  selectedFurIds: string[];
  presetLabel: string;
  customSpecials: SpecialOverrideEntry[];
  activeSpecialId: string;
  activeAutoSpecialIds: string[];
  dirtyCount: number;
  savingBase: boolean;
  nativeStorageDir?: string;
  onSelect: (id: string) => void;
  onChangeSelectedFurIds: (ids: string[]) => void;
  onAssignFurCategory: (strokeIds: string[], zone: FurZone) => void;
  onDeleteFurStrokes: (strokeIds: string[]) => void;
  onToggleEnabled: (id: string) => void;
  onAddNode: (
    kind: 'merger' | 'cutter' | 'placerAccessory' | 'spot' | 'furTuft' | 'furCoat' | 'furStroke',
    targetParentId: string
  ) => void;
  onSelectSpecial: (id: string) => void;
  onDeleteSpecial: (id: string) => void;
  onSaveBaseJson: () => void;
  onOpenSpecialModal: () => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  onOpenJsonFolder?: () => void;
}

const ZONE_BADGE_LABEL: Record<FurZone, string> = {
  bangs: 'Jambul',
  crown: 'Mahkota',
  head: 'Kepala',
  neck: 'Leher',
  body: 'Badan',
  skirt: 'Rok',
  hump: 'Punuk',
  dewlap: 'Gelambir',
  legFront: 'Kaki Dpn',
  legBack: 'Kaki Blk',
};

function getRoleIcon(node: AnimalNode) {
  if (node.role === 'root') return <Layers className="w-3.5 h-3.5 text-[#E58B49]" />;
  if (node.role === 'folder') return <Folder className="w-3.5 h-3.5 text-neutral-400" />;
  if (node.role === 'pattern') return <Paintbrush className="w-3.5 h-3.5 text-amber-300/80" />;
  if (node.role === 'fur') return <Wind className="w-3.5 h-3.5 text-orange-300" />;
  if (node.role === 'furStroke') return <Wind className="w-3.5 h-3.5 text-amber-300/90" />;
  if (node.role === 'accessory') {
    return node.shape === 'furTuft' ? (
      <Sparkles className="w-3.5 h-3.5 text-amber-200/80" />
    ) : (
      <Crosshair className="w-3.5 h-3.5 text-sky-300/80" />
    );
  }
  if (node.op === 'smoothSubtract') {
    return <Scissors className="w-3.5 h-3.5 text-rose-400" />;
  }
  if (node.op === 'smoothUnion') {
    return <Plus className="w-3.5 h-3.5 text-emerald-400" />;
  }
  return <Minus className="w-3.5 h-3.5 text-neutral-300" />;
}

function getRoleLabel(node: AnimalNode): string {
  if (node.role === 'root') return 'Root';
  if (node.role === 'folder') return 'Folder';
  if (node.role === 'fur') return 'Bulu';
  if (node.role === 'furStroke') {
    const z = node.furStrokeParams?.zone;
    return z ? ZONE_BADGE_LABEL[z] : 'Goresan';
  }
  if (node.role === 'pattern') return node.shape === 'stripes' ? 'Belang' : 'Totol';
  if (node.role === 'accessory') return node.placer.enabled ? 'Placer' : 'Mesh';
  if (node.op === 'smoothSubtract') return 'Cutter';
  if (node.op === 'smoothUnion') return 'Merger';
  return 'Union';
}

function collectDescendantFurIds(node: AnimalNode, out: string[] = []): string[] {
  if (node.role === 'furStroke') {
    out.push(node.id);
  }
  for (const ch of node.children) {
    collectDescendantFurIds(ch, out);
  }
  return out;
}

function findNodeInTree(node: AnimalNode, id: string): AnimalNode | null {
  if (node.id === id) return node;
  for (const ch of node.children) {
    const f = findNodeInTree(ch, id);
    if (f) return f;
  }
  return null;
}

export const TreePanel: React.FC<TreePanelProps> = ({
  root,
  selectedId,
  selectedFurIds,
  presetLabel,
  customSpecials,
  activeSpecialId,
  activeAutoSpecialIds,
  dirtyCount,
  savingBase,
  nativeStorageDir,
  onSelect,
  onChangeSelectedFurIds,
  onAssignFurCategory,
  onDeleteFurStrokes,
  onToggleEnabled,
  onAddNode,
  onSelectSpecial,
  onDeleteSpecial,
  onSaveBaseJson,
  onOpenSpecialModal,
  onExportJson,
  onImportJsonFile,
  onOpenJsonFolder,
}) => {
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);
  const lastFurClickIdRef = useRef<string | null>(null);

  const selectedFurSet = useMemo(
    () => new Set(selectedFurIds),
    [selectedFurIds]
  );

  const visibleFurOrder = useMemo(() => {
    const order: string[] = [];
    const walk = (n: AnimalNode) => {
      if (n.role === 'furStroke') order.push(n.id);
      if (n.children.length > 0 && !collapsedIds[n.id]) {
        for (const ch of n.children) walk(ch);
      }
    };
    walk(root);
    return order;
  }, [root, collapsedIds]);

  const activeFurNodes = useMemo(() => {
    const targetIds =
      selectedFurIds.length > 0
        ? selectedFurIds
        : (() => {
            const single = findNodeInTree(root, selectedId);
            return single?.role === 'furStroke' ? [single.id] : [];
          })();
    const nodes: AnimalNode[] = [];
    for (const id of targetIds) {
      const n = findNodeInTree(root, id);
      if (n && n.role === 'furStroke') nodes.push(n);
    }
    return nodes;
  }, [root, selectedId, selectedFurIds]);

  const actionFurIds = useMemo(
    () => activeFurNodes.map((n) => n.id),
    [activeFurNodes]
  );

  const uniformFolderId = useMemo<string | null>(() => {
    if (activeFurNodes.length === 0) return null;
    const firstZone = activeFurNodes[0].furStrokeParams?.zone ?? null;
    if (!firstZone) return null;
    const targetFolder =
      PRIMARY_FUR_CATEGORY_OPTIONS.find((o) =>
        o.zone === firstZone ||
        (o.zone === 'bangs' && firstZone === 'crown') ||
        (o.zone === 'neck' && firstZone === 'dewlap') ||
        (o.zone === 'body' && firstZone === 'hump') ||
        (o.zone === 'legFront' && firstZone === 'legBack')
      )?.folderId ?? null;
    if (!targetFolder) return null;
    const allMatch = activeFurNodes.every((n) => {
      const z = n.furStrokeParams?.zone;
      if (!z) return false;
      return (
        PRIMARY_FUR_CATEGORY_OPTIONS.find(
          (o) =>
            o.zone === z ||
            (o.zone === 'bangs' && z === 'crown') ||
            (o.zone === 'neck' && z === 'dewlap') ||
            (o.zone === 'body' && z === 'hump') ||
            (o.zone === 'legFront' && z === 'legBack')
        )?.folderId === targetFolder
      );
    });
    return allMatch ? targetFolder : null;
  }, [activeFurNodes]);

  const toggleCollapse = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleFurId = (id: string, shiftKey = false) => {
    if (shiftKey && lastFurClickIdRef.current) {
      const a = visibleFurOrder.indexOf(lastFurClickIdRef.current);
      const b = visibleFurOrder.indexOf(id);
      if (a !== -1 && b !== -1) {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        const nextSet = new Set(selectedFurIds);
        for (let i = lo; i <= hi; i++) {
          nextSet.add(visibleFurOrder[i]);
        }
        onChangeSelectedFurIds(Array.from(nextSet));
        lastFurClickIdRef.current = id;
        onSelect(id);
        return;
      }
    }
    const exists = selectedFurSet.has(id);
    const next = exists
      ? selectedFurIds.filter((x) => x !== id)
      : [...selectedFurIds, id];
    onChangeSelectedFurIds(next);
    lastFurClickIdRef.current = id;
    if (!exists) onSelect(id);
  };

  const handleRowClick = (node: AnimalNode, e: React.MouseEvent) => {
    if (node.role === 'furStroke') {
      if (e.ctrlKey || e.metaKey) {
        toggleFurId(node.id, false);
        return;
      }
      if (e.shiftKey) {
        toggleFurId(node.id, true);
        return;
      }
      lastFurClickIdRef.current = node.id;
      if (selectedFurIds.length > 0) {
        onChangeSelectedFurIds([]);
      }
      onSelect(node.id);
      return;
    }

    if (selectedFurIds.length > 0 && !e.ctrlKey && !e.metaKey) {
      onChangeSelectedFurIds([]);
    }
    onSelect(node.id);
  };

  const renderNode = (node: AnimalNode, depth: number) => {
    const hasChildren = node.children.length > 0;
    const isCollapsed = !!collapsedIds[node.id];
    const isSelected = selectedId === node.id;
    const isFurStroke = node.role === 'furStroke';
    const isMultiChecked = isFurStroke && selectedFurSet.has(node.id);
    const descendantFurIds =
      node.role === 'folder' || node.role === 'fur'
        ? collectDescendantFurIds(node)
        : [];
    const allFolderSelected =
      descendantFurIds.length > 0 &&
      descendantFurIds.every((id) => selectedFurSet.has(id));

    return (
      <div key={node.id}>
        <div
          onClick={(e) => handleRowClick(node, e)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(node.id);
            }
          }}
          style={{ paddingLeft: `${8 + depth * 12}px` }}
          className={`group flex items-center justify-between pr-2 py-1.5 text-xs cursor-pointer select-none transition-colors duration-100 rounded ${
            isMultiChecked
              ? 'bg-[#E58B49]/26 text-white ring-1 ring-inset ring-[#E58B49]/75'
              : isSelected
                ? 'bg-[#E58B49]/18 text-white'
                : 'text-neutral-300 hover:bg-white/5 hover:text-white'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {hasChildren ? (
              <button
                type="button"
                onClick={(e) => toggleCollapse(node.id, e)}
                className="p-0.5 text-neutral-500 hover:text-neutral-200 shrink-0"
                aria-label={isCollapsed ? 'Expand folder' : 'Collapse folder'}
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            ) : isFurStroke ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFurId(node.id, e.shiftKey);
                }}
                className={`w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors ${
                  isMultiChecked
                    ? 'bg-[#E58B49] border-[#E58B49]'
                    : 'bg-black/30 border-white/25 hover:border-[#E58B49]/80'
                }`}
                title="Centang untuk pilih beberapa bulu sekaligus (Shift+Klik untuk rentang)"
                aria-label={`Pilih ${node.name}`}
              >
                {isMultiChecked && (
                  <Check className="w-2.5 h-2.5 text-[#141518]" strokeWidth={3} />
                )}
              </button>
            ) : (
              <span className="w-4 shrink-0" />
            )}

            {isFurStroke ? (
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                style={{ backgroundColor: node.color }}
              />
            ) : (
              <span className="shrink-0">{getRoleIcon(node)}</span>
            )}

            <span
              className={`truncate font-medium ${
                !node.enabled ? 'opacity-45 line-through' : ''
              }`}
            >
              {node.name}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0 ml-1.5">
            {descendantFurIds.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (allFolderSelected) {
                    const drop = new Set(descendantFurIds);
                    onChangeSelectedFurIds(selectedFurIds.filter((id) => !drop.has(id)));
                  } else {
                    const merged = new Set([...selectedFurIds, ...descendantFurIds]);
                    onChangeSelectedFurIds(Array.from(merged));
                    setCollapsedIds((prev) => ({ ...prev, [node.id]: false }));
                  }
                }}
                className={`p-0.5 rounded transition-colors ${
                  allFolderSelected
                    ? 'text-[#E58B49] bg-[#E58B49]/15'
                    : 'text-neutral-500 opacity-0 group-hover:opacity-100 hover:text-[#E58B49] hover:bg-white/10'
                }`}
                title={
                  allFolderSelected
                    ? `Batal pilih semua bulu di ${node.name}`
                    : `Pilih semua bulu (${descendantFurIds.length}) di ${node.name}`
                }
                aria-label={`Pilih semua bulu di ${node.name}`}
              >
                <CheckSquare className="w-3 h-3" />
              </button>
            )}

            <span className="text-[10px] text-neutral-500 hidden sm:inline">
              {getRoleLabel(node)}
            </span>

            {node.mirrorX && (
              <FlipHorizontal2
                className="w-3 h-3 text-neutral-400"
                aria-label="Mirror X aktif"
              />
            )}

            {node.role !== 'root' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleEnabled(node.id);
                }}
                className={`p-1 rounded transition-colors ${
                  node.enabled
                    ? 'text-neutral-400 hover:text-white hover:bg-white/10'
                    : 'text-neutral-600 hover:text-neutral-300 hover:bg-white/10'
                }`}
                title={node.enabled ? 'Sembunyikan node' : 'Aktifkan node'}
                aria-label={node.enabled ? 'Hide node' : 'Show node'}
              >
                {node.enabled ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {hasChildren && !isCollapsed && (
          <div>{node.children.map((ch) => renderNode(ch, depth + 1))}</div>
        )}
      </div>
    );
  };

  return (
    <aside className="w-72 shrink-0 bg-[#18191D] border-r border-white/8 flex flex-col h-full">
      <div className="px-4 py-3 border-b border-white/8 flex items-center justify-between">
        <div>
          <h2 className="text-xs font-semibold text-neutral-100 tracking-wide">
            Scene Tree
          </h2>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Hirarki Induk · Merger · Cutter · Placer
          </p>
        </div>
        {selectedFurIds.length > 0 && (
          <span className="px-1.5 py-0.5 rounded bg-[#E58B49]/20 border border-[#E58B49]/50 text-[10px] font-semibold text-[#F6BE8F]">
            {selectedFurIds.length} dipilih
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll p-2 space-y-0.5">
        {renderNode(root, 0)}
      </div>

      {/* Bulk / Single Fur Category & Folder Mover */}
      {actionFurIds.length > 0 && (
        <div className="px-3 py-2.5 border-t border-[#E58B49]/35 bg-[#1D1B1A] space-y-2">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-semibold text-[#F6BE8F] truncate">
              {selectedFurIds.length > 0
                ? `Jadikan Kategori (${actionFurIds.length} bulu)`
                : 'Pindah Kategori Bulu'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onDeleteFurStrokes(actionFurIds)}
                className="px-1.5 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-[10px] font-medium text-rose-200 flex items-center gap-1 transition-colors"
                title="Hapus bulu terpilih"
              >
                <Trash2 className="w-2.5 h-2.5" />
                <span>Hapus</span>
              </button>
              {selectedFurIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeSelectedFurIds([])}
                  className="p-0.5 rounded bg-white/5 hover:bg-white/12 text-neutral-400 hover:text-white transition-colors"
                  title="Batal pilih banyak"
                  aria-label="Batal pilih banyak"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1">
            {PRIMARY_FUR_CATEGORY_OPTIONS.map((opt) => {
              const isCurrent = uniformFolderId === opt.folderId;
              return (
                <button
                  key={opt.zone}
                  type="button"
                  onClick={() => {
                    onAssignFurCategory(actionFurIds, opt.zone);
                    setCollapsedIds((prev) => ({
                      ...prev,
                      'fur-coat': false,
                      [opt.folderId]: false,
                    }));
                  }}
                  className={`px-2 py-1 rounded text-[10px] font-medium text-left truncate border transition-colors ${
                    isCurrent
                      ? 'bg-[#E58B49] border-[#E58B49] text-[#141518] font-semibold'
                      : 'bg-white/5 hover:bg-[#E58B49]/18 border-white/10 hover:border-[#E58B49]/50 text-neutral-200 hover:text-white'
                  }`}
                  title={`Pindahkan ke folder ${opt.folderName}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {selectedFurIds.length === 0 && (
            <p className="text-[10px] text-neutral-400 leading-tight">
              Centang kotak di kiri nama bulu untuk pilih banyak sekaligus.
            </p>
          )}
        </div>
      )}

      {/* Permanent JSON & Special Override Controls */}
      <div className="px-3 py-2.5 border-t border-white/8 bg-[#16171B] space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] font-medium text-neutral-400 truncate">
            Special · {presetLabel}
          </span>
          {dirtyCount > 0 ? (
            <span className="text-[10px] font-mono-tabular text-[#E58B49] shrink-0">
              {dirtyCount} ubah
            </span>
          ) : (
            <span className="text-[10px] text-neutral-500 shrink-0">Tersimpan</span>
          )}
        </div>

        {(customSpecials.length > 0 || activeAutoSpecialIds.length > 0 || activeSpecialId) && (
          <div className="flex items-center gap-1">
            <select
              aria-label="Pilih Special Tipe Sapi"
              value={activeSpecialId}
              onChange={(e) => onSelectSpecial(e.target.value)}
              className="flex-1 min-w-0 bg-[#212328] text-[11px] font-medium text-[#ECEAE4] border border-white/10 rounded px-2 py-1 focus:outline-none focus:border-[#E58B49] cursor-pointer"
            >
              <option value="">
                {activeAutoSpecialIds.length > 0
                  ? 'Standar (+ Override Sub-Tipe Aktif)'
                  : 'Standar (Tipe Sapi Dasar)'}
              </option>
              {customSpecials.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  ★ {sp.name}
                </option>
              ))}
            </select>
            {(activeSpecialId || activeAutoSpecialIds.length > 0) && (
              <button
                type="button"
                onClick={() =>
                  onDeleteSpecial(activeSpecialId || activeAutoSpecialIds[activeAutoSpecialIds.length - 1])
                }
                className="p-1.5 rounded bg-white/5 hover:bg-rose-500/20 text-neutral-400 hover:text-rose-300 border border-white/8 transition-colors shrink-0"
                title={
                  activeSpecialId
                    ? 'Hapus Special Custom aktif'
                    : 'Reset Override Special pada Sub-Tipe aktif'
                }
                aria-label="Hapus Special Override"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={savingBase}
            onClick={onSaveBaseJson}
            className="py-1.5 px-2 rounded-md bg-white/8 hover:bg-white/14 border border-white/10 text-[11px] font-semibold text-neutral-100 flex items-center justify-center gap-1 transition-colors whitespace-nowrap disabled:opacity-50"
            title={`Simpan permanen semua part Tree Panel ke file JSON ${presetLabel}`}
          >
            <Save className="w-3 h-3 text-[#E58B49]" />
            <span>{savingBase ? 'Menyimpan...' : 'Update JSON'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenSpecialModal}
            className="py-1.5 px-2 rounded-md bg-[#E58B49]/18 hover:bg-[#E58B49]/28 border border-[#E58B49]/50 text-[11px] font-semibold text-[#F6BE8F] flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
            title={`Simpan hanya part yang di-override untuk Special pada tipe sapi ${presetLabel}`}
          >
            <Sparkles className="w-3 h-3 text-[#E58B49]" />
            <span>Update Special</span>
          </button>
        </div>

        <input
          ref={jsonImportRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) onImportJsonFile(file);
          }}
        />

        <div className={`grid gap-1.5 ${nativeStorageDir ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <button
            type="button"
            onClick={onExportJson}
            className="py-1 px-2 rounded bg-white/5 hover:bg-white/12 border border-white/8 text-[10px] font-medium text-neutral-300 flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
            title="Download file .json preset aktif & specialOverrides.json untuk backup / push GitHub"
          >
            <Download className="w-3 h-3 text-[#E58B49]" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => jsonImportRef.current?.click()}
            className="py-1 px-2 rounded bg-white/5 hover:bg-white/12 border border-white/8 text-[10px] font-medium text-neutral-300 flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
            title="Muat ulang file .json preset hewan atau specialOverrides.json"
          >
            <Upload className="w-3 h-3 text-neutral-300" />
            <span>Import JSON</span>
          </button>
          {nativeStorageDir && onOpenJsonFolder && (
            <button
              type="button"
              onClick={onOpenJsonFolder}
              className="py-1 px-2 rounded bg-white/5 hover:bg-white/12 border border-white/8 text-[10px] font-medium text-neutral-300 flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
              title={`Buka folder JSON di Windows Explorer: ${nativeStorageDir}`}
            >
              <FolderOpen className="w-3 h-3 text-emerald-400" />
              <span>Folder</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-3 border-t border-white/8 relative">
        {addMenuOpen && (
          <div className="absolute bottom-14 left-3 right-3 bg-[#212329] border border-white/12 rounded-lg shadow-xl p-1.5 space-y-1 z-30">
            <button
              type="button"
              onClick={() => {
                onAddNode('merger', selectedId);
                setAddMenuOpen(false);
              }}
              className="w-full text-left px-2.5 py-1.5 text-xs text-neutral-200 hover:bg-white/8 rounded flex items-center gap-2"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400" />
              <span>Part Merger (Smooth)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onAddNode('cutter', selectedId);
                setAddMenuOpen(false);
              }}
              className="w-full text-left px-2.5 py-1.5 text-xs text-neutral-200 hover:bg-white/8 rounded flex items-center gap-2"
            >
              <Scissors className="w-3.5 h-3.5 text-rose-400" />
              <span>Cutter (Lubang / Ukiran)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onAddNode('placerAccessory', selectedId);
                setAddMenuOpen(false);
              }}
              className="w-full text-left px-2.5 py-1.5 text-xs text-neutral-200 hover:bg-white/8 rounded flex items-center gap-2"
            >
              <Crosshair className="w-3.5 h-3.5 text-sky-300" />
              <span>Placer Aksesoris (Tanduk/Mata)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onAddNode('spot', selectedId);
                setAddMenuOpen(false);
              }}
              className="w-full text-left px-2.5 py-1.5 text-xs text-neutral-200 hover:bg-white/8 rounded flex items-center gap-2"
            >
              <Paintbrush className="w-3.5 h-3.5 text-amber-300" />
              <span>Pattern Totol (Spot)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onAddNode('furTuft', selectedId);
                setAddMenuOpen(false);
              }}
              className="w-full text-left px-2.5 py-1.5 text-xs text-neutral-200 hover:bg-white/8 rounded flex items-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              <span>Bulu Tuft (Placer)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onAddNode('furCoat', selectedId);
                setAddMenuOpen(false);
              }}
              className="w-full text-left px-2.5 py-1.5 text-xs text-neutral-200 hover:bg-white/8 rounded flex items-center gap-2"
            >
              <Wind className="w-3.5 h-3.5 text-orange-300" />
              <span>Mantel Bulu (Goresan Kuas)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onAddNode('furStroke', selectedId);
                setAddMenuOpen(false);
              }}
              className="w-full text-left px-2.5 py-1.5 text-xs text-neutral-200 hover:bg-white/8 rounded flex items-center gap-2"
            >
              <Wind className="w-3.5 h-3.5 text-amber-300" />
              <span>Goresan Bulu Baru</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setAddMenuOpen((v) => !v)}
          className="w-full py-2 px-3 bg-white/6 hover:bg-white/10 border border-white/10 rounded-md text-xs font-medium text-neutral-100 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5 text-[#E58B49]" />
          <span>Tambah Child Node</span>
        </button>
      </div>
    </aside>
  );
};
