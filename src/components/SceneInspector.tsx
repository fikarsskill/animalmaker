import React from 'react';
import { Camera, Clapperboard, Eye, Plus, Trash2 } from 'lucide-react';
import { EditableNumberInput } from './EditableNumberInput';
import { getDefaultHybridForPreset, getHybridTiersForPreset } from '../data/hybrids';
import { getCustomSpecialsForPreset } from '../data/presetPersistence';
import { PRESET_CATEGORIES } from '../data/presets';
import { ANIMAL_VARIANTS, type AnimalVariantId } from '../data/variants';
import type { AnimationMode } from '../types/animal';
import type {
  ActionFinishConditions,
  ActorActionCue,
  ActorBehaviorMode,
  ActorPartTag,
  SceneActor,
  SceneCameraShot,
} from '../types/scene';

export type SceneInspectorTab = 'actor' | 'shots';

interface SceneInspectorProps {
  activeTab: SceneInspectorTab;
  onChangeTab: (tab: SceneInspectorTab) => void;
  actor: SceneActor | null;
  allActors: SceneActor[];
  shots: SceneCameraShot[];
  selectedShotId: string | null;
  onSelectShot: (id: string) => void;
  onChangeActor: (updater: (prev: SceneActor) => SceneActor) => void;
  onReplaceWithSculpt: (actorId: string) => void;
  onDeleteActor: (actorId: string) => void;
  onAddShot: () => void;
  onUpdateShot: (shotId: string, updater: (prev: SceneCameraShot) => SceneCameraShot) => void;
  onDeleteShot: (shotId: string) => void;
  onCaptureCurrentCameraToShot: (shotId: string) => void;
}

const ANIMATION_CHOICES: { id: AnimationMode; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'eat', label: 'Makan (Eat)' },
  { id: 'walk', label: 'Jalan (Walk)' },
  { id: 'run', label: 'Lari (Run)' },
  { id: 'jump', label: 'Lompat (Jump)' },
  { id: 'moo', label: 'Melenguh (Moo)' },
  { id: 'sleep', label: 'Tidur (Sleep)' },
  { id: 'happy', label: 'Senang' },
  { id: 'refuse', label: 'Nolak' },
  { id: 'attack', label: 'Seruduk' },
  { id: 'hit', label: 'Hit' },
  { id: 'faint', label: 'Pingsan' },
  { id: 'off', label: 'Pose Statis' },
];

const PART_CHOICES: { id: ActorPartTag; label: string }[] = [
  { id: 'any', label: 'Tubuh / Mana Saja' },
  { id: 'body', label: 'Badan' },
  { id: 'head', label: 'Kepala' },
  { id: 'front', label: 'Dada / Depan' },
  { id: 'horn', label: 'Tanduk / Atas Kepala' },
];

function formatConditionSummary(cond?: ActionFinishConditions): string {
  if (!cond) return 'Otomatis / waktu mulai tetap';
  const parts: string[] = [];
  if (cond.durationSec !== undefined) parts.push(`${cond.durationSec}s`);
  if (cond.animLoopCount !== undefined) parts.push(`${cond.animLoopCount}x loop anim`);
  if (cond.touchTarget) {
    parts.push(`sentuh ${cond.touchTarget.selfPart}→${cond.touchTarget.targetPart}`);
  }
  if (cond.targetAnimWait) parts.push(`tunggu anim target ${cond.targetAnimWait.loopCount}x`);
  if (cond.waitActorStep) parts.push(`setelah #${cond.waitActorStep.stepIndex}`);
  if (cond.waitActorFinish) parts.push('tunggu aktor selesai');
  if (cond.timeoutSec !== undefined) parts.push(`maks ${cond.timeoutSec}s`);
  return parts.length > 0 ? parts.join(' + ') : 'Tanpa syarat khusus';
}

export const SceneInspector: React.FC<SceneInspectorProps> = ({
  activeTab,
  onChangeTab,
  actor,
  allActors,
  shots,
  selectedShotId,
  onSelectShot,
  onChangeActor,
  onReplaceWithSculpt,
  onDeleteActor,
  onAddShot,
  onUpdateShot,
  onDeleteShot,
  onCaptureCurrentCameraToShot,
}) => {
  const sortedShots = [...shots].sort((a, b) => a.startSec - b.startSec);
  const selectedShot =
    sortedShots.find((s) => s.id === selectedShotId) ?? sortedShots[0] ?? null;

  const hybridOptions = actor ? getHybridTiersForPreset(actor.presetId) : [];
  const customSpecials = actor ? getCustomSpecialsForPreset(actor.presetId) : [];
  const otherActors = actor ? allActors.filter((a) => a.id !== actor.id) : allActors;

  const addCueToActor = () => {
    if (!actor) return;
    const existing = actor.cues ?? [];
    const nextCue: ActorActionCue = {
      id: `cue-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`,
      behavior: actor.behavior,
      animMode: actor.animMode,
      targetActorId: actor.targetActorId ?? otherActors[0]?.id,
      approachGait: actor.approachGait,
      arrivalAnim: actor.arrivalAnim,
      lookAtActorId: actor.lookAtActorId,
      conditions: {
        animLoopCount: 1,
      },
    };
    onChangeActor((prev) => ({
      ...prev,
      cues: [...(prev.cues ?? []), nextCue],
    }));
  };

  const updateCue = (
    cueId: string,
    updater: (prev: ActorActionCue) => ActorActionCue
  ) => {
    onChangeActor((prev) => ({
      ...prev,
      cues: (prev.cues ?? []).map((c) => (c.id === cueId ? updater(c) : c)),
    }));
  };

  const updateCueConditions = (
    cueId: string,
    updater: (prev: ActionFinishConditions) => ActionFinishConditions
  ) => {
    updateCue(cueId, (cue) => {
      const next = updater({ ...(cue.conditions ?? {}) });
      const cleaned = Object.fromEntries(
        Object.entries(next).filter(([, v]) => v !== undefined)
      ) as ActionFinishConditions;
      return {
        ...cue,
        startSec: undefined,
        conditions: Object.keys(cleaned).length > 0 ? cleaned : undefined,
      };
    });
  };

  const removeCue = (cueId: string) => {
    onChangeActor((prev) => ({
      ...prev,
      cues: (prev.cues ?? []).filter((c) => c.id !== cueId),
    }));
  };

  return (
    <aside className="w-80 shrink-0 h-full bg-[#18191D] border-l border-white/8 flex flex-col select-none">
      {/* Top Inspector Mode Switcher */}
      <div className="px-3 pt-2.5 pb-2 border-b border-white/8">
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#212328] rounded-lg border border-white/8">
          <button
            type="button"
            onClick={() => onChangeTab('actor')}
            className={`py-1.5 text-[11px] font-semibold rounded transition-colors ${
              activeTab === 'actor'
                ? 'bg-[#E58B49] text-[#141518]'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Hewan & Jadwal
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('shots')}
            className={`py-1.5 text-[11px] font-semibold rounded flex items-center justify-center gap-1 transition-colors ${
              activeTab === 'shots'
                ? 'bg-[#E58B49] text-[#141518]'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Clapperboard className="w-3 h-3" />
            <span>Shot Kamera ({sortedShots.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'shots' ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-neutral-200">
              Daftar Shot Cutscene
            </h3>
            <button
              type="button"
              onClick={onAddShot}
              className="px-2.5 py-1 rounded bg-[#E58B49] text-[#141518] hover:bg-[#EDA067] text-[11px] font-semibold flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>Tambah Shot</span>
            </button>
          </div>

          {sortedShots.length === 0 ? (
            <p className="text-[11px] text-neutral-500">
              Belum ada shot kamera. Klik Tambah Shot untuk membuat cutscene.
            </p>
          ) : (
            <div className="space-y-1.5">
              {sortedShots.map((s) => {
                const isSel = selectedShot?.id === s.id;
                const triggerLabel = s.triggerActorStep
                  ? `Saat ${allActors.find((a) => a.id === s.triggerActorStep?.actorId)?.name ?? s.triggerActorStep.actorId} selesai #${s.triggerActorStep.stepIndex}`
                  : s.triggerActorFinish
                    ? `Saat ${allActors.find((a) => a.id === s.triggerActorFinish)?.name ?? s.triggerActorFinish} selesai semua`
                    : `${s.startSec.toFixed(1)}s – ${s.endSec.toFixed(1)}s`;
                return (
                  <div
                    key={s.id}
                    onClick={() => onSelectShot(s.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectShot(s.id);
                      }
                    }}
                    className={`rounded-md p-2 border cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                      isSel
                        ? 'bg-[#25272E] border-[#E58B49]/70'
                        : 'bg-[#1D1F25] border-white/6 hover:border-white/15'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-semibold text-white truncate">
                        {s.label}
                      </div>
                      <div className="text-[10px] font-mono-tabular text-neutral-400 truncate">
                        {triggerLabel} · {s.transition === 'cut' ? 'Cut' : 'Smooth'}
                      </div>
                    </div>
                    {sortedShots.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteShot(s.id);
                        }}
                        className="p-1 rounded text-neutral-400 hover:text-red-400 hover:bg-white/10"
                        title="Hapus shot"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {selectedShot && (
            <>
              <div className="h-px bg-white/8" />
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">
                    Nama Shot
                  </label>
                  <input
                    type="text"
                    value={selectedShot.label}
                    onChange={(e) =>
                      onUpdateShot(selectedShot.id, (prev) => ({
                        ...prev,
                        label: e.target.value,
                      }))
                    }
                    className="w-full bg-[#212328] text-xs text-white border border-white/10 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#E58B49]"
                  />
                </div>

                {/* Pemicu Shot Fleksibel */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] text-neutral-400">
                    Pemicu Perpindahan Shot
                  </label>
                  <select
                    value={
                      selectedShot.triggerActorStep
                        ? 'step'
                        : selectedShot.triggerActorFinish
                          ? 'finish'
                          : 'time'
                    }
                    onChange={(e) => {
                      const mode = e.target.value;
                      const firstActorId = allActors[0]?.id ?? '';
                      onUpdateShot(selectedShot.id, (prev) => {
                        if (mode === 'time') {
                          return {
                            ...prev,
                            triggerActorStep: undefined,
                            triggerActorFinish: undefined,
                          };
                        }
                        if (mode === 'step') {
                          return {
                            ...prev,
                            triggerActorFinish: undefined,
                            triggerActorStep: prev.triggerActorStep ?? {
                              actorId: firstActorId,
                              stepIndex: 1,
                            },
                          };
                        }
                        return {
                          ...prev,
                          triggerActorStep: undefined,
                          triggerActorFinish: prev.triggerActorFinish ?? firstActorId,
                        };
                      });
                    }}
                    className="w-full bg-[#212328] text-xs text-white border border-white/10 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#E58B49]"
                  >
                    <option value="time">Berdasarkan Waktu (Detik)</option>
                    <option value="step">Saat Hewan Selesai Langkah #</option>
                    <option value="finish">Saat Hewan Selesai Semua Aksi</option>
                  </select>

                  {selectedShot.triggerActorStep && (
                    <div className="grid grid-cols-3 gap-1.5">
                      <select
                        value={selectedShot.triggerActorStep.actorId}
                        onChange={(e) =>
                          onUpdateShot(selectedShot.id, (prev) => ({
                            ...prev,
                            triggerActorStep: {
                              actorId: e.target.value,
                              stepIndex: prev.triggerActorStep?.stepIndex ?? 1,
                            },
                          }))
                        }
                        className="col-span-2 bg-[#212328] text-[11px] text-white border border-white/10 rounded px-2 py-1 focus:outline-none focus:border-[#E58B49]"
                      >
                        {allActors.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={selectedShot.triggerActorStep.stepIndex}
                        onChange={(e) =>
                          onUpdateShot(selectedShot.id, (prev) => ({
                            ...prev,
                            triggerActorStep: {
                              actorId: prev.triggerActorStep?.actorId ?? allActors[0]?.id ?? '',
                              stepIndex: Math.max(1, parseInt(e.target.value, 10) || 1),
                            },
                          }))
                        }
                        className="bg-[#212328] text-[11px] font-mono-tabular text-white border border-white/10 rounded px-2 py-1 focus:outline-none focus:border-[#E58B49]"
                        title="Nomor langkah selesai"
                      />
                    </div>
                  )}

                  {selectedShot.triggerActorFinish !== undefined && (
                    <select
                      value={selectedShot.triggerActorFinish}
                      onChange={(e) =>
                        onUpdateShot(selectedShot.id, (prev) => ({
                          ...prev,
                          triggerActorFinish: e.target.value,
                        }))
                      }
                      className="w-full bg-[#212328] text-[11px] text-white border border-white/10 rounded px-2 py-1 focus:outline-none focus:border-[#E58B49]"
                    >
                      {allActors.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Mulai (detik)
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={60}
                      value={selectedShot.startSec}
                      onChange={(e) =>
                        onUpdateShot(selectedShot.id, (prev) => ({
                          ...prev,
                          startSec: Math.max(0, parseFloat(e.target.value) || 0),
                        }))
                      }
                      className="w-full bg-[#212328] text-xs font-mono-tabular text-white border border-white/10 rounded px-2 py-1 focus:outline-none focus:border-[#E58B49]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Selesai (detik)
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.5}
                      max={60}
                      value={selectedShot.endSec}
                      onChange={(e) =>
                        onUpdateShot(selectedShot.id, (prev) => ({
                          ...prev,
                          endSec: Math.max(
                            prev.startSec + 0.5,
                            parseFloat(e.target.value) || prev.startSec + 1
                          ),
                        }))
                      }
                      className="w-full bg-[#212328] text-xs font-mono-tabular text-white border border-white/10 rounded px-2 py-1 focus:outline-none focus:border-[#E58B49]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] text-neutral-400">
                      Fokus Kamera (Pilih 1 atau Beberapa)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateShot(selectedShot.id, (prev) => ({
                          ...prev,
                          focusActorId: 'all',
                          focusActorIds: undefined,
                        }))
                      }
                      className={`text-[10px] px-1.5 py-0.5 rounded transition-colors ${
                        !selectedShot.focusActorIds?.length &&
                        (!selectedShot.focusActorId || selectedShot.focusActorId === 'all')
                          ? 'bg-[#E58B49] text-[#141518] font-semibold'
                          : 'bg-white/8 text-neutral-300 hover:bg-white/14'
                      }`}
                    >
                      Semua
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {allActors.map((a) => {
                      const activeIds =
                        selectedShot.focusActorIds && selectedShot.focusActorIds.length > 0
                          ? selectedShot.focusActorIds
                          : selectedShot.focusActorId && selectedShot.focusActorId !== 'all'
                            ? [selectedShot.focusActorId]
                            : [];
                      const checked = activeIds.includes(a.id);
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() =>
                            onUpdateShot(selectedShot.id, (prev) => {
                              const current =
                                prev.focusActorIds && prev.focusActorIds.length > 0
                                  ? prev.focusActorIds
                                  : prev.focusActorId && prev.focusActorId !== 'all'
                                    ? [prev.focusActorId]
                                    : [];
                              const next = current.includes(a.id)
                                ? current.filter((id) => id !== a.id)
                                : [...current, a.id];
                              return {
                                ...prev,
                                focusActorId: next.length === 1 ? next[0] : 'all',
                                focusActorIds: next.length > 0 ? next : undefined,
                              };
                            })
                          }
                          className={`px-2 py-1 rounded text-[11px] font-medium truncate text-left border transition-colors ${
                            checked
                              ? 'bg-[#E58B49]/20 border-[#E58B49] text-white'
                              : 'bg-[#212328] border-white/8 text-neutral-400 hover:text-neutral-200'
                          }`}
                          title={a.name}
                        >
                          {a.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between py-1">
                  <span className="text-[11px] text-neutral-300">
                    Kamera Anti-Terhalang Otomatis
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateShot(selectedShot.id, (prev) => ({
                        ...prev,
                        avoidOcclusion: prev.avoidOcclusion === false,
                      }))
                    }
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                      selectedShot.avoidOcclusion !== false
                        ? 'bg-[#E58B49] text-[#141518]'
                        : 'bg-[#212328] text-neutral-400'
                    }`}
                  >
                    {selectedShot.avoidOcclusion !== false ? 'Aktif' : 'Nonaktif'}
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">
                    Transisi Kamera
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateShot(selectedShot.id, (prev) => ({
                          ...prev,
                          transition: 'cut',
                        }))
                      }
                      className={`py-1.5 text-[11px] font-medium rounded transition-colors ${
                        selectedShot.transition === 'cut'
                          ? 'bg-[#E58B49] text-[#141518]'
                          : 'bg-[#212328] text-neutral-300 hover:bg-white/10'
                      }`}
                    >
                      Potong (Cut)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateShot(selectedShot.id, (prev) => ({
                          ...prev,
                          transition: 'smooth',
                        }))
                      }
                      className={`py-1.5 text-[11px] font-medium rounded transition-colors ${
                        selectedShot.transition === 'smooth'
                          ? 'bg-[#E58B49] text-[#141518]'
                          : 'bg-[#212328] text-neutral-300 hover:bg-white/10'
                      }`}
                    >
                      Halus (Smooth)
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onCaptureCurrentCameraToShot(selectedShot.id)}
                  className="w-full py-2 px-3 rounded-md bg-white/10 hover:bg-white/16 text-xs font-medium text-white flex items-center justify-center gap-1.5 transition-colors"
                  title="Putar kamera secara manual di viewport lalu klik ini untuk menyimpan sudutnya ke shot"
                >
                  <Camera className="w-3.5 h-3.5 text-[#E58B49]" />
                  <span>Tangkap Sudut Kamera Sekarang</span>
                </button>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-400">Jarak Zoom</span>
                    <EditableNumberInput
                      value={selectedShot.distance}
                      min={2.0}
                      max={10.0}
                      step={0.05}
                      suffix="m"
                      ariaLabel="Jarak Zoom"
                      onChange={(val) =>
                        onUpdateShot(selectedShot.id, (prev) => ({
                          ...prev,
                          distance: val,
                        }))
                      }
                    />
                  </div>
                  <input
                    type="range"
                    min={2.0}
                    max={10.0}
                    step={0.05}
                    value={selectedShot.distance}
                    onChange={(e) =>
                      onUpdateShot(selectedShot.id, (prev) => ({
                        ...prev,
                        distance: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full accent-[#E58B49]"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-400">Gerak Orbit Pelan</span>
                    <EditableNumberInput
                      value={selectedShot.orbitSpeed ?? 0}
                      min={-0.35}
                      max={0.35}
                      step={0.01}
                      suffix="rad/s"
                      ariaLabel="Gerak Orbit Pelan"
                      onChange={(val) =>
                        onUpdateShot(selectedShot.id, (prev) => ({
                          ...prev,
                          orbitSpeed: val,
                        }))
                      }
                    />
                  </div>
                  <input
                    type="range"
                    min={-0.35}
                    max={0.35}
                    step={0.01}
                    value={selectedShot.orbitSpeed ?? 0}
                    onChange={(e) =>
                      onUpdateShot(selectedShot.id, (prev) => ({
                        ...prev,
                        orbitSpeed: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full accent-[#E58B49]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">
                    Subtitel Mode Bioskop
                  </label>
                  <input
                    type="text"
                    value={selectedShot.caption ?? ''}
                    placeholder="Contoh: Induk menoleh ke anak-anaknya..."
                    onChange={(e) =>
                      onUpdateShot(selectedShot.id, (prev) => ({
                        ...prev,
                        caption: e.target.value,
                      }))
                    }
                    className="w-full bg-[#212328] text-xs text-white border border-white/10 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#E58B49]"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      ) : !actor ? (
        <div className="flex-1 p-5 flex items-center justify-center text-center">
          <p className="text-xs text-neutral-500">
            Pilih salah satu hewan di adegan untuk mengatur jenis, perilaku, dan jadwal aksinya.
          </p>
        </div>
      ) : (
        <>
          <div className="px-4 py-2.5 border-b border-white/8 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <input
                type="text"
                value={actor.name}
                onChange={(e) =>
                  onChangeActor((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full bg-[#212328] text-xs font-semibold text-white px-2.5 py-1.5 rounded border border-white/10 focus:outline-none focus:border-[#E58B49]"
                aria-label="Nama Aktor"
              />
            </div>
            {allActors.length > 1 && (
              <button
                type="button"
                onClick={() => onDeleteActor(actor.id)}
                className="p-1.5 rounded bg-white/6 text-neutral-400 hover:text-red-400 hover:bg-white/12 transition-colors"
                title="Hapus hewan dari adegan"
                aria-label="Hapus hewan dari adegan"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {/* Section 1: Model & Varian Hewan */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-neutral-200">
                  Model Hewan
                </h3>
                <button
                  type="button"
                  onClick={() => onReplaceWithSculpt(actor.id)}
                  className="text-[11px] font-medium text-[#E58B49] hover:text-[#F4A66C] transition-colors"
                >
                  Pakai Sculpt Aktif
                </button>
              </div>

              {actor.customTree ? (
                <div className="p-2.5 rounded-md bg-[#212328] border border-white/10 space-y-2">
                  <div className="text-[11px] text-neutral-300">
                    Menggunakan hasil sculpt kustom dari WhimsySculpt ({actor.customTree.name}).
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeActor((prev) => ({ ...prev, customTree: undefined }))
                    }
                    className="w-full py-1.5 text-[11px] font-medium rounded bg-white/10 text-neutral-200 hover:bg-white/15 transition-colors"
                  >
                    Kembali ke Preset Standar
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Jenis / Ras Hewan
                    </label>
                    <select
                      value={actor.presetId}
                      onChange={(e) => {
                        const nextPresetId = e.target.value;
                        onChangeActor((prev) => ({
                          ...prev,
                          presetId: nextPresetId,
                          hybridId: getDefaultHybridForPreset(nextPresetId),
                        }));
                      }}
                      className="w-full bg-[#212328] text-xs text-neutral-100 border border-white/10 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#E58B49]"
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

                  {hybridOptions.length > 0 && (
                    <div>
                      <label className="block text-[11px] text-neutral-400 mb-1">
                        Tier Hibrida
                      </label>
                      <select
                        value={actor.hybridId}
                        onChange={(e) =>
                          onChangeActor((prev) => ({ ...prev, hybridId: e.target.value }))
                        }
                        className="w-full bg-[#212328] text-xs text-neutral-100 border border-white/10 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#E58B49]"
                      >
                        {hybridOptions.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Umur & Gender
                    </label>
                    <select
                      value={actor.variant}
                      onChange={(e) =>
                        onChangeActor((prev) => ({
                          ...prev,
                          variant: e.target.value as AnimalVariantId,
                        }))
                      }
                      className="w-full bg-[#212328] text-xs text-neutral-100 border border-white/10 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#E58B49]"
                    >
                      {ANIMAL_VARIANTS.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {customSpecials.length > 0 && (
                    <div>
                      <label className="block text-[11px] text-neutral-400 mb-1">
                        Special Custom
                      </label>
                      <select
                        value={actor.specialId ?? ''}
                        onChange={(e) => {
                          const sid = e.target.value || undefined;
                          onChangeActor((prev) => ({
                            ...prev,
                            specialId: sid,
                          }));
                        }}
                        className="w-full bg-[#212328] text-xs text-neutral-100 border border-white/10 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#E58B49]"
                      >
                        <option value="">Standar (Tanpa Special Custom)</option>
                        {customSpecials.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            ★ {sp.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}
            </section>

            <div className="h-px bg-white/8" />

            {/* Section 2: Perilaku Dasar & Noleh */}
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-neutral-200">
                Perilaku Dasar & Menoleh
              </h3>

              <div className="grid grid-cols-3 gap-1 p-1 bg-[#212328] rounded-lg border border-white/8">
                {(
                  [
                    { id: 'station', label: 'Di Tempat' },
                    { id: 'follow', label: 'Ke Target' },
                    { id: 'patrol', label: 'Keliling' },
                  ] as { id: ActorBehaviorMode; label: string }[]
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() =>
                      onChangeActor((prev) => ({
                        ...prev,
                        behavior: b.id,
                        targetActorId:
                          b.id === 'follow' && !prev.targetActorId
                            ? otherActors[0]?.id
                            : prev.targetActorId,
                      }))
                    }
                    className={`py-1.5 text-[11px] font-medium rounded transition-colors ${
                      actor.behavior === b.id
                        ? 'bg-[#E58B49] text-[#141518]'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[11px] text-neutral-400 mb-1">
                  <Eye className="w-3 h-3 text-[#E58B49]" />
                  <span>Kepala Menoleh ke</span>
                </label>
                <select
                  value={actor.lookAtActorId ?? ''}
                  onChange={(e) =>
                    onChangeActor((prev) => ({
                      ...prev,
                      lookAtActorId: e.target.value || undefined,
                    }))
                  }
                  className="w-full bg-[#212328] text-xs text-neutral-100 border border-white/10 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#E58B49]"
                >
                  <option value="">Lurus ke Depan</option>
                  {otherActors.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>

              {actor.behavior === 'station' && (
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1.5">
                    Animasi Aktif
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ANIMATION_CHOICES.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() =>
                          onChangeActor((prev) => ({ ...prev, animMode: ch.id }))
                        }
                        className={`px-2 py-1.5 rounded text-[11px] font-medium text-left transition-colors ${
                          actor.animMode === ch.id
                            ? 'bg-[#E58B49] text-[#141518]'
                            : 'bg-[#212328] text-neutral-300 hover:bg-white/10'
                        }`}
                      >
                        {ch.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {actor.behavior === 'follow' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Target yang Dikejar / Dihampiri
                    </label>
                    {otherActors.length === 0 ? (
                      <p className="text-[11px] text-neutral-500">
                        Tambahkan minimal 1 hewan lain untuk dijadikan target.
                      </p>
                    ) : (
                      <select
                        value={actor.targetActorId ?? otherActors[0]?.id ?? ''}
                        onChange={(e) =>
                          onChangeActor((prev) => ({
                            ...prev,
                            targetActorId: e.target.value,
                          }))
                        }
                        className="w-full bg-[#212328] text-xs text-neutral-100 border border-white/10 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#E58B49]"
                      >
                        {otherActors.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeActor((prev) => ({ ...prev, approachGait: 'run' }))
                      }
                      className={`py-1.5 text-[11px] font-medium rounded transition-colors ${
                        actor.approachGait === 'run'
                          ? 'bg-[#E58B49] text-[#141518]'
                          : 'bg-[#212328] text-neutral-300 hover:bg-white/10'
                      }`}
                    >
                      Lari (Run)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeActor((prev) => ({ ...prev, approachGait: 'walk' }))
                      }
                      className={`py-1.5 text-[11px] font-medium rounded transition-colors ${
                        actor.approachGait === 'walk'
                          ? 'bg-[#E58B49] text-[#141518]'
                          : 'bg-[#212328] text-neutral-300 hover:bg-white/10'
                      }`}
                    >
                      Jalan (Walk)
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Aksi Setelah Sampai di Dekat Target
                    </label>
                    <select
                      value={actor.arrivalAnim}
                      onChange={(e) =>
                        onChangeActor((prev) => ({
                          ...prev,
                          arrivalAnim: e.target.value as AnimationMode,
                        }))
                      }
                      className="w-full bg-[#212328] text-xs text-neutral-100 border border-white/10 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#E58B49]"
                    >
                      {ANIMATION_CHOICES.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          {ch.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-neutral-400">Kecepatan</span>
                      <EditableNumberInput
                        value={actor.speed}
                        min={0.5}
                        max={3.0}
                        step={0.05}
                        ariaLabel="Kecepatan"
                        onChange={(val) =>
                          onChangeActor((prev) => ({
                            ...prev,
                            speed: val,
                          }))
                        }
                      />
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={3.0}
                      step={0.05}
                      value={actor.speed}
                      onChange={(e) =>
                        onChangeActor((prev) => ({
                          ...prev,
                          speed: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-[#E58B49]"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-neutral-400">Jarak Berhenti</span>
                      <EditableNumberInput
                        value={actor.stopDistance}
                        min={0.65}
                        max={2.4}
                        step={0.05}
                        suffix="m"
                        ariaLabel="Jarak Berhenti"
                        onChange={(val) =>
                          onChangeActor((prev) => ({
                            ...prev,
                            stopDistance: val,
                          }))
                        }
                      />
                    </div>
                    <input
                      type="range"
                      min={0.65}
                      max={2.4}
                      step={0.05}
                      value={actor.stopDistance}
                      onChange={(e) =>
                        onChangeActor((prev) => ({
                          ...prev,
                          stopDistance: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-[#E58B49]"
                    />
                  </div>
                </div>
              )}

              {actor.behavior === 'patrol' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeActor((prev) => ({ ...prev, approachGait: 'walk' }))
                      }
                      className={`py-1.5 text-[11px] font-medium rounded transition-colors ${
                        actor.approachGait === 'walk'
                          ? 'bg-[#E58B49] text-[#141518]'
                          : 'bg-[#212328] text-neutral-300 hover:bg-white/10'
                      }`}
                    >
                      Jalan Santai
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeActor((prev) => ({ ...prev, approachGait: 'run' }))
                      }
                      className={`py-1.5 text-[11px] font-medium rounded transition-colors ${
                        actor.approachGait === 'run'
                          ? 'bg-[#E58B49] text-[#141518]'
                          : 'bg-[#212328] text-neutral-300 hover:bg-white/10'
                      }`}
                    >
                      Lari Keliling
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-neutral-400">Kecepatan</span>
                      <EditableNumberInput
                        value={actor.speed}
                        min={0.5}
                        max={3.0}
                        step={0.05}
                        ariaLabel="Kecepatan Patrol"
                        onChange={(val) =>
                          onChangeActor((prev) => ({
                            ...prev,
                            speed: val,
                          }))
                        }
                      />
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={3.0}
                      step={0.05}
                      value={actor.speed}
                      onChange={(e) =>
                        onChangeActor((prev) => ({
                          ...prev,
                          speed: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-[#E58B49]"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-neutral-400">Radius Putaran</span>
                      <EditableNumberInput
                        value={actor.patrolRadius}
                        min={0.6}
                        max={3.8}
                        step={0.05}
                        suffix="m"
                        ariaLabel="Radius Putaran"
                        onChange={(val) =>
                          onChangeActor((prev) => ({
                            ...prev,
                            patrolRadius: val,
                          }))
                        }
                      />
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={3.8}
                      step={0.05}
                      value={actor.patrolRadius}
                      onChange={(e) =>
                        onChangeActor((prev) => ({
                          ...prev,
                          patrolRadius: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-[#E58B49]"
                    />
                  </div>
                </div>
              )}
            </section>

            <div className="h-px bg-white/8" />

            {/* Section 3: Urutan Aksi Fleksibel (action1, action2, ...) */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-neutral-200">
                  Urutan Aksi (Action List)
                </h3>
                <button
                  type="button"
                  onClick={addCueToActor}
                  className="px-2 py-1 rounded bg-white/8 hover:bg-white/14 text-[11px] font-medium text-[#E58B49] flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>Aksi</span>
                </button>
              </div>

              {(actor.cues ?? []).length === 0 ? (
                <p className="text-[11px] text-neutral-500">
                  Belum ada daftar aksi berurutan. Hewan memakai perilaku dasar di atas.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {(actor.cues ?? []).map((cue, idx) => {
                    const cond = cue.conditions ?? {};
                    const firstOtherId = otherActors[0]?.id ?? '';
                    return (
                      <div
                        key={cue.id}
                        className="p-2.5 rounded-md bg-[#212328] border border-white/8 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <span className="text-[11px] font-semibold text-[#E58B49]">
                              action{idx + 1}
                            </span>
                            <div className="text-[10px] text-neutral-400 truncate">
                              {formatConditionSummary(cue.conditions)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeCue(cue.id)}
                            className="p-1 rounded text-neutral-400 hover:text-red-400 shrink-0"
                            title="Hapus aksi"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <select
                            value={cue.behavior}
                            onChange={(e) =>
                              updateCue(cue.id, (prev) => ({
                                ...prev,
                                behavior: e.target.value as ActorBehaviorMode,
                              }))
                            }
                            className="bg-[#18191D] text-[11px] text-neutral-100 border border-white/10 rounded px-1.5 py-1 focus:outline-none focus:border-[#E58B49]"
                          >
                            <option value="station">Di Tempat</option>
                            <option value="follow">Ke Target</option>
                            <option value="patrol">Keliling</option>
                          </select>

                          {cue.behavior === 'station' ? (
                            <select
                              value={cue.animMode}
                              onChange={(e) =>
                                updateCue(cue.id, (prev) => ({
                                  ...prev,
                                  animMode: e.target.value as AnimationMode,
                                }))
                              }
                              className="bg-[#18191D] text-[11px] text-neutral-100 border border-white/10 rounded px-1.5 py-1 focus:outline-none focus:border-[#E58B49]"
                            >
                              {ANIMATION_CHOICES.map((ch) => (
                                <option key={ch.id} value={ch.id}>
                                  {ch.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <select
                              value={cue.targetActorId ?? firstOtherId}
                              onChange={(e) =>
                                updateCue(cue.id, (prev) => ({
                                  ...prev,
                                  targetActorId: e.target.value,
                                }))
                              }
                              className="bg-[#18191D] text-[11px] text-neutral-100 border border-white/10 rounded px-1.5 py-1 focus:outline-none focus:border-[#E58B49]"
                            >
                              {otherActors.map((o) => (
                                <option key={o.id} value={o.id}>
                                  ke {o.name}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        {cue.behavior === 'follow' && (
                          <div className="grid grid-cols-2 gap-1.5">
                            <select
                              value={cue.approachGait ?? actor.approachGait}
                              onChange={(e) =>
                                updateCue(cue.id, (prev) => ({
                                  ...prev,
                                  approachGait: e.target.value as 'walk' | 'run',
                                }))
                              }
                              className="bg-[#18191D] text-[11px] text-neutral-200 border border-white/10 rounded px-1.5 py-1 focus:outline-none focus:border-[#E58B49]"
                            >
                              <option value="run">Lari (Run)</option>
                              <option value="walk">Jalan (Walk)</option>
                            </select>
                            <select
                              value={cue.arrivalAnim ?? actor.arrivalAnim}
                              onChange={(e) =>
                                updateCue(cue.id, (prev) => ({
                                  ...prev,
                                  arrivalAnim: e.target.value as AnimationMode,
                                }))
                              }
                              className="bg-[#18191D] text-[11px] text-neutral-200 border border-white/10 rounded px-1.5 py-1 focus:outline-none focus:border-[#E58B49]"
                            >
                              {ANIMATION_CHOICES.map((ch) => (
                                <option key={ch.id} value={ch.id}>
                                  Tiba: {ch.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div>
                          <select
                            value={cue.lookAtActorId ?? ''}
                            onChange={(e) =>
                              updateCue(cue.id, (prev) => ({
                                ...prev,
                                lookAtActorId: e.target.value || undefined,
                              }))
                            }
                            className="w-full bg-[#18191D] text-[11px] text-neutral-300 border border-white/10 rounded px-1.5 py-1 focus:outline-none focus:border-[#E58B49]"
                          >
                            <option value="">Noleh: Lurus ke depan</option>
                            {otherActors.map((o) => (
                              <option key={o.id} value={o.id}>
                                Noleh ke {o.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Syarat Selesai Fleksibel (AND-combinable) */}
                        <div className="pt-1.5 border-t border-white/8 space-y-1.5">
                          <div className="text-[10px] font-semibold text-neutral-400">
                            Syarat Lanjut (Bisa Digabung DAN)
                          </div>

                          {/* 1. Durasi */}
                          <div className="flex items-center justify-between gap-2">
                            <label className="flex items-center gap-1.5 text-[11px] text-neutral-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={cond.durationSec !== undefined}
                                onChange={(e) =>
                                  updateCueConditions(cue.id, (c) => ({
                                    ...c,
                                    durationSec: e.target.checked ? 2.0 : undefined,
                                  }))
                                }
                                className="accent-[#E58B49]"
                              />
                              <span>Durasi (dtk)</span>
                            </label>
                            {cond.durationSec !== undefined && (
                              <input
                                type="number"
                                step={0.1}
                                min={0.1}
                                max={60}
                                value={cond.durationSec}
                                onChange={(e) =>
                                  updateCueConditions(cue.id, (c) => ({
                                    ...c,
                                    durationSec: Math.max(0.1, parseFloat(e.target.value) || 0.1),
                                  }))
                                }
                                className="w-16 bg-[#18191D] text-[11px] font-mono-tabular text-white border border-white/10 rounded px-1.5 py-0.5 focus:outline-none focus:border-[#E58B49]"
                              />
                            )}
                          </div>

                          {/* 2. Loop Animasi Sendiri */}
                          <div className="flex items-center justify-between gap-2">
                            <label className="flex items-center gap-1.5 text-[11px] text-neutral-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={cond.animLoopCount !== undefined}
                                onChange={(e) =>
                                  updateCueConditions(cue.id, (c) => ({
                                    ...c,
                                    animLoopCount: e.target.checked ? 1 : undefined,
                                  }))
                                }
                                className="accent-[#E58B49]"
                              />
                              <span>Tunggu Anim Selesai</span>
                            </label>
                            {cond.animLoopCount !== undefined && (
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min={1}
                                  max={20}
                                  value={cond.animLoopCount}
                                  onChange={(e) =>
                                    updateCueConditions(cue.id, (c) => ({
                                      ...c,
                                      animLoopCount: Math.max(1, parseInt(e.target.value, 10) || 1),
                                    }))
                                  }
                                  className="w-12 bg-[#18191D] text-[11px] font-mono-tabular text-white border border-white/10 rounded px-1.5 py-0.5 focus:outline-none focus:border-[#E58B49]"
                                />
                                <span className="text-[10px] text-neutral-400">x</span>
                              </div>
                            )}
                          </div>

                          {/* 3. Sentuh Part Target */}
                          {otherActors.length > 0 && (
                            <div className="space-y-1">
                              <label className="flex items-center gap-1.5 text-[11px] text-neutral-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={cond.touchTarget !== undefined}
                                  onChange={(e) =>
                                    updateCueConditions(cue.id, (c) => ({
                                      ...c,
                                      touchTarget: e.target.checked
                                        ? {
                                            actorId: cue.targetActorId ?? firstOtherId,
                                            selfPart: 'head',
                                            targetPart: 'body',
                                            distance: 1.0,
                                          }
                                        : undefined,
                                    }))
                                  }
                                  className="accent-[#E58B49]"
                                />
                                <span>Sentuh Bagian Target</span>
                              </label>
                              {cond.touchTarget && (
                                <div className="pl-4 space-y-1">
                                  <div className="grid grid-cols-2 gap-1">
                                    <select
                                      value={cond.touchTarget.actorId}
                                      onChange={(e) =>
                                        updateCueConditions(cue.id, (c) => ({
                                          ...c,
                                          touchTarget: {
                                            ...c.touchTarget!,
                                            actorId: e.target.value,
                                          },
                                        }))
                                      }
                                      className="bg-[#18191D] text-[10px] text-white border border-white/10 rounded px-1.5 py-0.5"
                                    >
                                      {otherActors.map((o) => (
                                        <option key={o.id} value={o.id}>
                                          {o.name}
                                        </option>
                                      ))}
                                    </select>
                                    <input
                                      type="number"
                                      step={0.05}
                                      min={0.25}
                                      max={2.5}
                                      value={cond.touchTarget.distance ?? 1.0}
                                      onChange={(e) =>
                                        updateCueConditions(cue.id, (c) => ({
                                          ...c,
                                          touchTarget: {
                                            ...c.touchTarget!,
                                            distance: Math.max(0.25, parseFloat(e.target.value) || 0.8),
                                          },
                                        }))
                                      }
                                      className="bg-[#18191D] text-[10px] font-mono-tabular text-white border border-white/10 rounded px-1.5 py-0.5"
                                      title="Jarak sentuh (meter)"
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-1">
                                    <select
                                      value={cond.touchTarget.selfPart}
                                      onChange={(e) =>
                                        updateCueConditions(cue.id, (c) => ({
                                          ...c,
                                          touchTarget: {
                                            ...c.touchTarget!,
                                            selfPart: e.target.value as ActorPartTag,
                                          },
                                        }))
                                      }
                                      className="bg-[#18191D] text-[10px] text-neutral-300 border border-white/10 rounded px-1 py-0.5"
                                    >
                                      {PART_CHOICES.map((p) => (
                                        <option key={p.id} value={p.id}>
                                          Ku: {p.label}
                                        </option>
                                      ))}
                                    </select>
                                    <select
                                      value={cond.touchTarget.targetPart}
                                      onChange={(e) =>
                                        updateCueConditions(cue.id, (c) => ({
                                          ...c,
                                          touchTarget: {
                                            ...c.touchTarget!,
                                            targetPart: e.target.value as ActorPartTag,
                                          },
                                        }))
                                      }
                                      className="bg-[#18191D] text-[10px] text-neutral-300 border border-white/10 rounded px-1 py-0.5"
                                    >
                                      {PART_CHOICES.map((p) => (
                                        <option key={p.id} value={p.id}>
                                          Ke: {p.label}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* 4. Tunggu Animasi Target Selesai N Loop */}
                          {otherActors.length > 0 && (
                            <div className="space-y-1">
                              <label className="flex items-center gap-1.5 text-[11px] text-neutral-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={cond.targetAnimWait !== undefined}
                                  onChange={(e) =>
                                    updateCueConditions(cue.id, (c) => ({
                                      ...c,
                                      targetAnimWait: e.target.checked
                                        ? {
                                            actorId: cue.targetActorId ?? firstOtherId,
                                            loopCount: 1,
                                          }
                                        : undefined,
                                    }))
                                  }
                                  className="accent-[#E58B49]"
                                />
                                <span>Tunggu Animasi Target</span>
                              </label>
                              {cond.targetAnimWait && (
                                <div className="pl-4 grid grid-cols-3 gap-1">
                                  <select
                                    value={cond.targetAnimWait.actorId}
                                    onChange={(e) =>
                                      updateCueConditions(cue.id, (c) => ({
                                        ...c,
                                        targetAnimWait: {
                                          ...c.targetAnimWait!,
                                          actorId: e.target.value,
                                        },
                                      }))
                                    }
                                    className="col-span-2 bg-[#18191D] text-[10px] text-white border border-white/10 rounded px-1.5 py-0.5"
                                  >
                                    {otherActors.map((o) => (
                                      <option key={o.id} value={o.id}>
                                        {o.name}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="number"
                                    min={1}
                                    max={20}
                                    value={cond.targetAnimWait.loopCount}
                                    onChange={(e) =>
                                      updateCueConditions(cue.id, (c) => ({
                                        ...c,
                                        targetAnimWait: {
                                          ...c.targetAnimWait!,
                                          loopCount: Math.max(1, parseInt(e.target.value, 10) || 1),
                                        },
                                      }))
                                    }
                                    className="bg-[#18191D] text-[10px] font-mono-tabular text-white border border-white/10 rounded px-1.5 py-0.5"
                                    title="Jumlah loop animasi target"
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {/* 5. Tunggu Aktor Lain Selesai Langkah #N */}
                          {otherActors.length > 0 && (
                            <div className="space-y-1">
                              <label className="flex items-center gap-1.5 text-[11px] text-neutral-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={cond.waitActorStep !== undefined}
                                  onChange={(e) =>
                                    updateCueConditions(cue.id, (c) => ({
                                      ...c,
                                      waitActorStep: e.target.checked
                                        ? { actorId: firstOtherId, stepIndex: 1 }
                                        : undefined,
                                    }))
                                  }
                                  className="accent-[#E58B49]"
                                />
                                <span>Tunggu Aktor Langkah #</span>
                              </label>
                              {cond.waitActorStep && (
                                <div className="pl-4 grid grid-cols-3 gap-1">
                                  <select
                                    value={cond.waitActorStep.actorId}
                                    onChange={(e) =>
                                      updateCueConditions(cue.id, (c) => ({
                                        ...c,
                                        waitActorStep: {
                                          ...c.waitActorStep!,
                                          actorId: e.target.value,
                                        },
                                      }))
                                    }
                                    className="col-span-2 bg-[#18191D] text-[10px] text-white border border-white/10 rounded px-1.5 py-0.5"
                                  >
                                    {otherActors.map((o) => (
                                      <option key={o.id} value={o.id}>
                                        {o.name}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="number"
                                    min={1}
                                    max={20}
                                    value={cond.waitActorStep.stepIndex}
                                    onChange={(e) =>
                                      updateCueConditions(cue.id, (c) => ({
                                        ...c,
                                        waitActorStep: {
                                          ...c.waitActorStep!,
                                          stepIndex: Math.max(1, parseInt(e.target.value, 10) || 1),
                                        },
                                      }))
                                    }
                                    className="bg-[#18191D] text-[10px] font-mono-tabular text-white border border-white/10 rounded px-1.5 py-0.5"
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {/* 6. Tunggu Aktor Lain Selesai Semua Aksi */}
                          {otherActors.length > 0 && (
                            <div className="space-y-1">
                              <label className="flex items-center gap-1.5 text-[11px] text-neutral-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(cond.waitActorFinish)}
                                  onChange={(e) =>
                                    updateCueConditions(cue.id, (c) => ({
                                      ...c,
                                      waitActorFinish: e.target.checked ? firstOtherId : undefined,
                                    }))
                                  }
                                  className="accent-[#E58B49]"
                                />
                                <span>Tunggu Aktor Selesai Semua</span>
                              </label>
                              {cond.waitActorFinish && (
                                <div className="pl-4">
                                  <select
                                    value={cond.waitActorFinish}
                                    onChange={(e) =>
                                      updateCueConditions(cue.id, (c) => ({
                                        ...c,
                                        waitActorFinish: e.target.value,
                                      }))
                                    }
                                    className="w-full bg-[#18191D] text-[10px] text-white border border-white/10 rounded px-1.5 py-0.5"
                                  >
                                    {otherActors.map((o) => (
                                      <option key={o.id} value={o.id}>
                                        {o.name}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}
                            </div>
                          )}

                          {/* 7. Batas Maksimal (Timeout) */}
                          <div className="flex items-center justify-between gap-2">
                            <label className="flex items-center gap-1.5 text-[11px] text-neutral-400 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={cond.timeoutSec !== undefined}
                                onChange={(e) =>
                                  updateCueConditions(cue.id, (c) => ({
                                    ...c,
                                    timeoutSec: e.target.checked ? 8.0 : undefined,
                                  }))
                                }
                                className="accent-[#E58B49]"
                              />
                              <span>Batas Maks / Timeout</span>
                            </label>
                            {cond.timeoutSec !== undefined && (
                              <input
                                type="number"
                                step={0.5}
                                min={0.5}
                                max={60}
                                value={cond.timeoutSec}
                                onChange={(e) =>
                                  updateCueConditions(cue.id, (c) => ({
                                    ...c,
                                    timeoutSec: Math.max(0.5, parseFloat(e.target.value) || 5.0),
                                  }))
                                }
                                className="w-16 bg-[#18191D] text-[11px] font-mono-tabular text-white border border-white/10 rounded px-1.5 py-0.5 focus:outline-none focus:border-[#E58B49]"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="h-px bg-white/8" />

            {/* Section 4: Posisi & Arah Awal */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold text-neutral-200">
                Posisi & Arah Awal
              </h3>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-neutral-400">Posisi X (Kiri/Kanan)</span>
                  <EditableNumberInput
                    value={actor.position[0]}
                    min={-5.0}
                    max={5.0}
                    step={0.05}
                    ariaLabel="Posisi X"
                    onChange={(val) =>
                      onChangeActor((prev) => ({
                        ...prev,
                        position: [val, prev.position[1]],
                      }))
                    }
                  />
                </div>
                <input
                  type="range"
                  min={-5.0}
                  max={5.0}
                  step={0.05}
                  value={actor.position[0]}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    onChangeActor((prev) => ({
                      ...prev,
                      position: [val, prev.position[1]],
                    }));
                  }}
                  className="w-full accent-[#E58B49]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-neutral-400">Posisi Z (Depan/Belakang)</span>
                  <EditableNumberInput
                    value={actor.position[1]}
                    min={-5.0}
                    max={5.0}
                    step={0.05}
                    ariaLabel="Posisi Z"
                    onChange={(val) =>
                      onChangeActor((prev) => ({
                        ...prev,
                        position: [prev.position[0], val],
                      }))
                    }
                  />
                </div>
                <input
                  type="range"
                  min={-5.0}
                  max={5.0}
                  step={0.05}
                  value={actor.position[1]}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    onChangeActor((prev) => ({
                      ...prev,
                      position: [prev.position[0], val],
                    }));
                  }}
                  className="w-full accent-[#E58B49]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-neutral-400">Arah Hadap (Yaw)</span>
                  <EditableNumberInput
                    value={actor.yawDeg}
                    min={-180}
                    max={180}
                    step={1}
                    decimals={0}
                    suffix="°"
                    ariaLabel="Arah Hadap (Yaw)"
                    onChange={(val) =>
                      onChangeActor((prev) => ({
                        ...prev,
                        yawDeg: val,
                      }))
                    }
                  />
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={actor.yawDeg}
                  onChange={(e) =>
                    onChangeActor((prev) => ({
                      ...prev,
                      yawDeg: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-[#E58B49]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-neutral-400">Skala</span>
                  <EditableNumberInput
                    value={actor.scale}
                    min={0.55}
                    max={1.5}
                    step={0.05}
                    suffix="x"
                    ariaLabel="Skala Aktor"
                    onChange={(val) =>
                      onChangeActor((prev) => ({
                        ...prev,
                        scale: val,
                      }))
                    }
                  />
                </div>
                <input
                  type="range"
                  min={0.55}
                  max={1.5}
                  step={0.05}
                  value={actor.scale}
                  onChange={(e) =>
                    onChangeActor((prev) => ({
                      ...prev,
                      scale: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-[#E58B49]"
                />
              </div>
            </section>
          </div>
        </>
      )}
    </aside>
  );
};
