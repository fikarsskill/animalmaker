import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Crosshair,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Folder,
  Layers,
  Minus,
  Paintbrush,
  Plus,
  Scissors,
  Sparkles,
  Wind,
} from 'lucide-react';
import type { AnimalNode } from '../types/animal';

interface TreePanelProps {
  root: AnimalNode;
  selectedId: string;
  onSelect: (id: string) => void;
  onToggleEnabled: (id: string) => void;
  onAddNode: (
    kind: 'merger' | 'cutter' | 'placerAccessory' | 'spot' | 'furTuft' | 'furCoat' | 'furStroke',
    targetParentId: string
  ) => void;
}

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
  if (node.role === 'furStroke') return 'Goresan';
  if (node.role === 'pattern') return node.shape === 'stripes' ? 'Belang' : 'Totol';
  if (node.role === 'accessory') return node.placer.enabled ? 'Placer' : 'Mesh';
  if (node.op === 'smoothSubtract') return 'Cutter';
  if (node.op === 'smoothUnion') return 'Merger';
  return 'Union';
}

export const TreePanel: React.FC<TreePanelProps> = ({
  root,
  selectedId,
  onSelect,
  onToggleEnabled,
  onAddNode,
}) => {
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  const toggleCollapse = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderNode = (node: AnimalNode, depth: number) => {
    const hasChildren = node.children.length > 0;
    const isCollapsed = !!collapsedIds[node.id];
    const isSelected = selectedId === node.id;

    return (
      <div key={node.id}>
        <div
          onClick={() => onSelect(node.id)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(node.id);
            }
          }}
          style={{ paddingLeft: `${8 + depth * 14}px` }}
          className={`group flex items-center justify-between pr-2 py-1.5 text-xs cursor-pointer select-none transition-colors duration-100 rounded ${
            isSelected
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
            ) : (
              <span className="w-4 shrink-0" />
            )}

            <span className="shrink-0">{getRoleIcon(node)}</span>

            <span
              className={`truncate font-medium ${
                !node.enabled ? 'opacity-45 line-through' : ''
              }`}
            >
              {node.name}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-2">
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
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll p-2 space-y-0.5">
        {renderNode(root, 0)}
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
