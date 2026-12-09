import React from 'react';
import { Copy, Plus, Sparkles, Trash2 } from 'lucide-react';
import { getHybridTiersForPreset } from '../data/hybrids';
import { PRESET_LIST } from '../data/presets';
import { ANIMAL_VARIANTS } from '../data/variants';
import type { SceneActor } from '../types/scene';

interface SceneSidebarProps {
  actors: SceneActor[];
  selectedActorId: string | null;
  maxActors: number;
  onSelectActor: (id: string) => void;
  onAddPresetActor: () => void;
  onImportFromSculpt: () => void;
  onDuplicateActor: (id: string) => void;
  onDeleteActor: (id: string) => void;
}

const ANIM_LABELS: Record<string, string> = {
  off: 'Pose Statis',
  idle: 'Idle',
  walk: 'Jalan',
  run: 'Lari',
  jump: 'Lompat',
  eat: 'Makan',
  moo: 'Melenguh',
  sleep: 'Tidur',
  happy: 'Senang',
  refuse: 'Menolak',
  attack: 'Seruduk',
  hit: 'Terkena',
  faint: 'Pingsan',
};

export const SceneSidebar: React.FC<SceneSidebarProps> = ({
  actors,
  selectedActorId,
  maxActors,
  onSelectActor,
  onAddPresetActor,
  onImportFromSculpt,
  onDuplicateActor,
  onDeleteActor,
}) => {
  const canAdd = actors.length < maxActors;

  const describeActor = (actor: SceneActor) => {
    const presetLabel = actor.customTree
      ? 'Sculpt Kustom'
      : PRESET_LIST.find((p) => p.id === actor.presetId)?.label ?? actor.presetId;
    const variantLabel =
      ANIMAL_VARIANTS.find((v) => v.id === actor.variant)?.label.replace(/\s*\([^)]*\)/g, '') ??
      actor.variant;
    const hybridTier = getHybridTiersForPreset(actor.presetId).find(
      (h) => h.id === actor.hybridId
    );
    const tierShort = hybridTier ? `T${hybridTier.tier}` : '';

    let actionText = ANIM_LABELS[actor.animMode] ?? actor.animMode;
    if (actor.behavior === 'follow') {
      const targetName =
        actors.find((a) => a.id === actor.targetActorId)?.name ?? 'Target';
      const gaitLabel = actor.approachGait === 'run' ? 'Lari' : 'Jalan';
      actionText = `${gaitLabel} ke ${targetName}`;
    } else if (actor.behavior === 'patrol') {
      actionText = actor.approachGait === 'run' ? 'Lari Keliling' : 'Jalan Keliling';
    }

    return {
      identity: [presetLabel, tierShort, variantLabel].filter(Boolean).join(' · '),
      actionText,
    };
  };

  return (
    <aside className="w-72 shrink-0 h-full bg-[#18191D] border-r border-white/8 flex flex-col select-none">
      <div className="px-4 py-3 border-b border-white/8 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold tracking-wide text-neutral-200">
            Hewan di Adegan
          </h2>
          <span className="text-[11px] font-mono-tabular text-neutral-400">
            {actors.length}/{maxActors}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={!canAdd}
            onClick={onAddPresetActor}
            className="px-2.5 py-1.5 rounded-md bg-[#E58B49] text-[#141518] hover:bg-[#EDA067] disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Hewan</span>
          </button>
          <button
            type="button"
            disabled={!canAdd}
            onClick={onImportFromSculpt}
            className="px-2.5 py-1.5 rounded-md bg-white/8 text-neutral-200 hover:bg-white/14 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-medium flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
            title="Masukkan hewan yang sedang kamu edit di WhimsySculpt ke adegan ini"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E58B49]" />
            <span>Dari Sculpt</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {actors.length === 0 ? (
          <div className="p-4 text-center text-xs text-neutral-500">
            Belum ada hewan. Klik Tambah Hewan untuk mulai menyusun adegan.
          </div>
        ) : (
          actors.map((actor) => {
            const isSelected = actor.id === selectedActorId;
            const info = describeActor(actor);
            return (
              <div
                key={actor.id}
                onClick={() => onSelectActor(actor.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectActor(actor.id);
                  }
                }}
                className={`group rounded-lg p-2.5 border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#25272E] border-[#E58B49]/60'
                    : 'bg-[#1D1F25] border-white/6 hover:border-white/15'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-white truncate">
                      {actor.name}
                    </div>
                    <div className="text-[11px] text-neutral-400 truncate mt-0.5">
                      {info.identity}
                    </div>
                    <div className="text-[11px] text-[#E58B49] truncate mt-1">
                      {info.actionText}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 opacity-75 group-hover:opacity-100">
                    {canAdd && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateActor(actor.id);
                        }}
                        className="p-1 rounded text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
                        title="Duplikat hewan"
                        aria-label={`Duplikat ${actor.name}`}
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    )}
                    {actors.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteActor(actor.id);
                        }}
                        className="p-1 rounded text-neutral-400 hover:text-red-400 hover:bg-white/10 transition-colors"
                        title="Hapus dari adegan"
                        aria-label={`Hapus ${actor.name}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
