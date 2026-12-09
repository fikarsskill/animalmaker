import type { AnimationMode } from '../types/animal';
import type {
  ActionFinishConditions,
  ActorActionCue,
  ActorBehaviorMode,
  ActorPartTag,
  SceneActor,
  SceneCameraShot,
  SceneFloorTheme,
} from '../types/scene';
import { getDefaultHybridForPreset } from './hybrids';
import { PRESET_LIST } from './presets';
import { getDefaultVariantForPreset, type AnimalVariantId } from './variants';

export interface SceneJsonPayload {
  version: number;
  app: 'WhimsyScene';
  name: string;
  floorTheme: SceneFloorTheme;
  cutsceneDurationSec: number;
  actors: Array<
    Omit<SceneActor, 'cues'> & {
      actions?: Record<string, Omit<ActorActionCue, 'id'> & { id?: string }>;
    }
  >;
  shots: SceneCameraShot[];
}

export interface ParsedSceneImport {
  name: string;
  floorTheme: SceneFloorTheme;
  cutsceneDurationSec: number;
  actors: SceneActor[];
  shots: SceneCameraShot[];
}

const VALID_BEHAVIORS = new Set<ActorBehaviorMode>(['station', 'follow', 'patrol']);
const VALID_PARTS = new Set<ActorPartTag>(['any', 'body', 'head', 'front', 'horn']);
const VALID_ANIM_MODES = new Set<AnimationMode>([
  'off',
  'idle',
  'walk',
  'run',
  'jump',
  'eat',
  'moo',
  'sleep',
  'happy',
  'refuse',
  'attack',
  'hit',
  'faint',
]);
const VALID_FLOOR_THEMES = new Set<SceneFloorTheme>(['dark', 'light', 'meadow']);

function extractActionNumber(key: string, fallback: number): number {
  const m = key.match(/\d+/);
  return m ? parseInt(m[0], 10) : fallback;
}

function cleanConditions(cond?: ActionFinishConditions): ActionFinishConditions | undefined {
  if (!cond) return undefined;
  const out: ActionFinishConditions = {};
  if (typeof cond.durationSec === 'number' && Number.isFinite(cond.durationSec)) {
    out.durationSec = Math.max(0, Number(cond.durationSec.toFixed(2)));
  }
  if (typeof cond.animLoopCount === 'number' && Number.isFinite(cond.animLoopCount)) {
    out.animLoopCount = Math.max(1, Math.round(cond.animLoopCount));
  }
  if (cond.touchTarget && cond.touchTarget.actorId) {
    out.touchTarget = {
      actorId: String(cond.touchTarget.actorId),
      selfPart: VALID_PARTS.has(cond.touchTarget.selfPart) ? cond.touchTarget.selfPart : 'any',
      targetPart: VALID_PARTS.has(cond.touchTarget.targetPart)
        ? cond.touchTarget.targetPart
        : 'any',
      ...(typeof cond.touchTarget.distance === 'number'
        ? { distance: Math.max(0.2, Number(cond.touchTarget.distance.toFixed(2))) }
        : {}),
    };
  }
  if (cond.targetAnimWait && cond.targetAnimWait.actorId) {
    out.targetAnimWait = {
      actorId: String(cond.targetAnimWait.actorId),
      ...(cond.targetAnimWait.animMode && VALID_ANIM_MODES.has(cond.targetAnimWait.animMode)
        ? { animMode: cond.targetAnimWait.animMode }
        : {}),
      loopCount: Math.max(1, Math.round(cond.targetAnimWait.loopCount || 1)),
    };
  }
  if (cond.waitActorStep && cond.waitActorStep.actorId) {
    out.waitActorStep = {
      actorId: String(cond.waitActorStep.actorId),
      stepIndex: Math.max(1, Math.round(cond.waitActorStep.stepIndex || 1)),
    };
  }
  if (typeof cond.waitActorFinish === 'string' && cond.waitActorFinish.trim()) {
    out.waitActorFinish = cond.waitActorFinish.trim();
  }
  if (typeof cond.timeoutSec === 'number' && Number.isFinite(cond.timeoutSec)) {
    out.timeoutSec = Math.max(0.5, Number(cond.timeoutSec.toFixed(2)));
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function serializeSceneToJson(params: {
  name: string;
  floorTheme: SceneFloorTheme;
  cutsceneDurationSec: number;
  actors: SceneActor[];
  shots: SceneCameraShot[];
}): string {
  const payload: SceneJsonPayload = {
    version: 1,
    app: 'WhimsyScene',
    name: params.name,
    floorTheme: params.floorTheme,
    cutsceneDurationSec: Number(params.cutsceneDurationSec.toFixed(2)),
    actors: params.actors.map((actor) => {
      const { cues, ...rest } = actor;
      const actions: Record<string, Omit<ActorActionCue, 'id'> & { id?: string }> = {};
      (cues ?? []).forEach((cue, idx) => {
        const key = `action${idx + 1}`;
        const cleanedCond = cleanConditions(cue.conditions);
        actions[key] = {
          id: cue.id,
          ...(cue.label ? { label: cue.label } : {}),
          ...(cue.startSec !== undefined ? { startSec: Number(cue.startSec.toFixed(2)) } : {}),
          behavior: cue.behavior,
          animMode: cue.animMode,
          ...(cue.targetActorId ? { targetActorId: cue.targetActorId } : {}),
          ...(cue.approachGait ? { approachGait: cue.approachGait } : {}),
          ...(cue.arrivalAnim ? { arrivalAnim: cue.arrivalAnim } : {}),
          ...(cue.lookAtActorId ? { lookAtActorId: cue.lookAtActorId } : {}),
          ...(cue.speed !== undefined ? { speed: Number(cue.speed.toFixed(2)) } : {}),
          ...(cue.stopDistance !== undefined
            ? { stopDistance: Number(cue.stopDistance.toFixed(2)) }
            : {}),
          ...(cleanedCond ? { conditions: cleanedCond } : {}),
        };
      });

      return {
        ...rest,
        position: [
          Number((actor.position[0] ?? 0).toFixed(2)),
          Number((actor.position[1] ?? 0).toFixed(2)),
        ],
        yawDeg: Number((actor.yawDeg ?? 0).toFixed(1)),
        scale: Number((actor.scale ?? 1).toFixed(2)),
        ...(Object.keys(actions).length > 0 ? { actions } : {}),
      };
    }),
    shots: params.shots.map((shot) => ({
      ...shot,
      startSec: Number(shot.startSec.toFixed(2)),
      endSec: Number(shot.endSec.toFixed(2)),
      yaw: Number(shot.yaw.toFixed(3)),
      pitch: Number(shot.pitch.toFixed(3)),
      distance: Number(shot.distance.toFixed(2)),
    })),
  };

  return JSON.stringify(payload, null, 2);
}

function normalizeCue(
  raw: Record<string, unknown>,
  actorDefaults: SceneActor,
  actorId: string,
  index: number
): ActorActionCue {
  const behavior = VALID_BEHAVIORS.has(raw.behavior as ActorBehaviorMode)
    ? (raw.behavior as ActorBehaviorMode)
    : actorDefaults.behavior;
  const animMode = VALID_ANIM_MODES.has(raw.animMode as AnimationMode)
    ? (raw.animMode as AnimationMode)
    : actorDefaults.animMode;
  const arrivalAnim = VALID_ANIM_MODES.has(raw.arrivalAnim as AnimationMode)
    ? (raw.arrivalAnim as AnimationMode)
    : undefined;
  const approachGait =
    raw.approachGait === 'walk' || raw.approachGait === 'run'
      ? raw.approachGait
      : undefined;

  const conditions = cleanConditions(raw.conditions as ActionFinishConditions | undefined);

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `cue-${actorId}-${index + 1}`,
    ...(typeof raw.label === 'string' && raw.label.trim() ? { label: raw.label.trim() } : {}),
    ...(typeof raw.startSec === 'number' && Number.isFinite(raw.startSec)
      ? { startSec: Math.max(0, raw.startSec) }
      : {}),
    behavior,
    animMode,
    ...(typeof raw.targetActorId === 'string' && raw.targetActorId.trim()
      ? { targetActorId: raw.targetActorId.trim() }
      : {}),
    ...(approachGait ? { approachGait } : {}),
    ...(arrivalAnim ? { arrivalAnim } : {}),
    ...(typeof raw.lookAtActorId === 'string' && raw.lookAtActorId.trim()
      ? { lookAtActorId: raw.lookAtActorId.trim() }
      : {}),
    ...(typeof raw.speed === 'number' && Number.isFinite(raw.speed) ? { speed: raw.speed } : {}),
    ...(typeof raw.stopDistance === 'number' && Number.isFinite(raw.stopDistance)
      ? { stopDistance: raw.stopDistance }
      : {}),
    ...(conditions ? { conditions } : {}),
  };
}

function extractActorCues(
  rawActor: Record<string, unknown>,
  baseActor: SceneActor
): ActorActionCue[] | undefined {
  const collected: Array<{ order: number; raw: Record<string, unknown> }> = [];

  // 1. actor.actions as { action1: {...}, action2: {...} } OR array [...]
  if (Array.isArray(rawActor.actions)) {
    rawActor.actions.forEach((item, idx) => {
      if (item && typeof item === 'object') {
        collected.push({ order: idx + 1, raw: item as Record<string, unknown> });
      }
    });
  } else if (rawActor.actions && typeof rawActor.actions === 'object') {
    const entries = Object.entries(rawActor.actions as Record<string, unknown>);
    entries.forEach(([key, val], idx) => {
      if (val && typeof val === 'object') {
        collected.push({
          order: extractActionNumber(key, idx + 1),
          raw: val as Record<string, unknown>,
        });
      }
    });
  }

  // 2. Top-level actor.action1, actor.action2, ...
  Object.entries(rawActor).forEach(([key, val]) => {
    if (/^action\d+$/i.test(key) && val && typeof val === 'object') {
      collected.push({
        order: extractActionNumber(key, collected.length + 1),
        raw: val as Record<string, unknown>,
      });
    }
  });

  // 3. Legacy actor.cues array
  if (collected.length === 0 && Array.isArray(rawActor.cues)) {
    rawActor.cues.forEach((item, idx) => {
      if (item && typeof item === 'object') {
        collected.push({ order: idx + 1, raw: item as Record<string, unknown> });
      }
    });
  }

  if (collected.length === 0) return undefined;
  collected.sort((a, b) => a.order - b.order);
  return collected.map((entry, idx) =>
    normalizeCue(entry.raw, baseActor, baseActor.id, idx)
  );
}

export function parseSceneFromJson(rawText: string): ParsedSceneImport {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Format JSON tidak valid. Pastikan file JSON tidak rusak.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Struktur JSON scene tidak valid.');
  }

  const rootObj = Array.isArray(parsed)
    ? ({ actors: parsed } as Record<string, unknown>)
    : (parsed as Record<string, unknown>);
  const sceneObj =
    rootObj.scene && typeof rootObj.scene === 'object'
      ? (rootObj.scene as Record<string, unknown>)
      : rootObj;

  if (!Array.isArray(sceneObj.actors) || sceneObj.actors.length === 0) {
    throw new Error('File JSON tidak memiliki daftar hewan ("actors").');
  }

  const fallbackPreset = PRESET_LIST[0]?.id ?? 'sapi-coklat-holstein';
  const actors: SceneActor[] = [];

  for (let i = 0; i < sceneObj.actors.length; i++) {
    const item = sceneObj.actors[i];
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const presetId =
      typeof r.presetId === 'string' && PRESET_LIST.some((p) => p.id === r.presetId)
        ? r.presetId
        : fallbackPreset;
    const id =
      typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `actor-import-${i + 1}`;
    const rawPos = Array.isArray(r.position) ? r.position : [0, 0];
    const px = typeof rawPos[0] === 'number' && Number.isFinite(rawPos[0]) ? rawPos[0] : 0;
    const pz = typeof rawPos[1] === 'number' && Number.isFinite(rawPos[1]) ? rawPos[1] : 0;

    const baseActor: SceneActor = {
      id,
      name: typeof r.name === 'string' && r.name.trim() ? r.name.trim() : `Hewan ${i + 1}`,
      presetId,
      hybridId:
        typeof r.hybridId === 'string' && r.hybridId.trim()
          ? r.hybridId.trim()
          : getDefaultHybridForPreset(presetId),
      variant:
        typeof r.variant === 'string' && r.variant.trim()
          ? (r.variant as AnimalVariantId)
          : getDefaultVariantForPreset(presetId),
      ...(r.customTree && typeof r.customTree === 'object'
        ? { customTree: r.customTree as SceneActor['customTree'] }
        : {}),
      position: [px, pz],
      yawDeg: typeof r.yawDeg === 'number' && Number.isFinite(r.yawDeg) ? r.yawDeg : 0,
      scale:
        typeof r.scale === 'number' && Number.isFinite(r.scale)
          ? Math.max(0.45, Math.min(2.0, r.scale))
          : 1.0,
      behavior: VALID_BEHAVIORS.has(r.behavior as ActorBehaviorMode)
        ? (r.behavior as ActorBehaviorMode)
        : 'station',
      animMode: VALID_ANIM_MODES.has(r.animMode as AnimationMode)
        ? (r.animMode as AnimationMode)
        : 'idle',
      ...(typeof r.targetActorId === 'string' && r.targetActorId.trim()
        ? { targetActorId: r.targetActorId.trim() }
        : {}),
      ...(typeof r.lookAtActorId === 'string' && r.lookAtActorId.trim()
        ? { lookAtActorId: r.lookAtActorId.trim() }
        : {}),
      approachGait: r.approachGait === 'walk' ? 'walk' : 'run',
      arrivalAnim: VALID_ANIM_MODES.has(r.arrivalAnim as AnimationMode)
        ? (r.arrivalAnim as AnimationMode)
        : 'happy',
      stopDistance:
        typeof r.stopDistance === 'number' && Number.isFinite(r.stopDistance)
          ? Math.max(0.35, r.stopDistance)
          : 0.95,
      speed:
        typeof r.speed === 'number' && Number.isFinite(r.speed)
          ? Math.max(0.3, r.speed)
          : 1.4,
      patrolRadius:
        typeof r.patrolRadius === 'number' && Number.isFinite(r.patrolRadius)
          ? Math.max(0.4, r.patrolRadius)
          : 1.4,
    };

    const cues = extractActorCues(r, baseActor);
    if (cues && cues.length > 0) {
      baseActor.cues = cues;
    }
    actors.push(baseActor);
  }

  if (actors.length === 0) {
    throw new Error('Tidak ada data hewan yang valid di dalam JSON.');
  }

  // Parse shots (array or { shot1: {...}, shot2: {...} })
  const rawShotsList: Array<Record<string, unknown>> = [];
  if (Array.isArray(sceneObj.shots)) {
    sceneObj.shots.forEach((s) => {
      if (s && typeof s === 'object') rawShotsList.push(s as Record<string, unknown>);
    });
  } else if (sceneObj.shots && typeof sceneObj.shots === 'object') {
    Object.entries(sceneObj.shots as Record<string, unknown>)
      .sort(([ka], [kb]) => extractActionNumber(ka, 0) - extractActionNumber(kb, 0))
      .forEach(([, val]) => {
        if (val && typeof val === 'object') rawShotsList.push(val as Record<string, unknown>);
      });
  }

  const shots: SceneCameraShot[] = rawShotsList.map((s, idx) => {
    const startSec =
      typeof s.startSec === 'number' && Number.isFinite(s.startSec)
        ? Math.max(0, s.startSec)
        : idx * 3.0;
    const endSec =
      typeof s.endSec === 'number' && Number.isFinite(s.endSec)
        ? Math.max(startSec + 0.5, s.endSec)
        : startSec + 3.0;
    const triggerStepRaw = s.triggerActorStep as Record<string, unknown> | undefined;
    const triggerActorStep =
      triggerStepRaw &&
      typeof triggerStepRaw.actorId === 'string' &&
      triggerStepRaw.actorId.trim()
        ? {
            actorId: triggerStepRaw.actorId.trim(),
            stepIndex: Math.max(1, Math.round(Number(triggerStepRaw.stepIndex) || 1)),
          }
        : undefined;

    return {
      id:
        typeof s.id === 'string' && s.id.trim()
          ? s.id.trim()
          : `shot-import-${idx + 1}`,
      label:
        typeof s.label === 'string' && s.label.trim()
          ? s.label.trim()
          : `${idx + 1}. Shot`,
      startSec,
      endSec,
      ...(triggerActorStep ? { triggerActorStep } : {}),
      ...(typeof s.triggerActorFinish === 'string' && s.triggerActorFinish.trim()
        ? { triggerActorFinish: s.triggerActorFinish.trim() }
        : {}),
      ...(typeof s.focusActorId === 'string' ? { focusActorId: s.focusActorId } : {}),
      ...(Array.isArray(s.focusActorIds)
        ? { focusActorIds: s.focusActorIds.map((x) => String(x)) }
        : {}),
      ...(typeof s.autoFrameMargin === 'number'
        ? { autoFrameMargin: s.autoFrameMargin }
        : {}),
      avoidOcclusion: s.avoidOcclusion !== false,
      transition: s.transition === 'cut' ? 'cut' : 'smooth',
      yaw: typeof s.yaw === 'number' && Number.isFinite(s.yaw) ? s.yaw : 0.42,
      pitch: typeof s.pitch === 'number' && Number.isFinite(s.pitch) ? s.pitch : 0.32,
      distance:
        typeof s.distance === 'number' && Number.isFinite(s.distance)
          ? Math.max(1.8, s.distance)
          : 4.2,
      ...(typeof s.targetOffsetY === 'number' ? { targetOffsetY: s.targetOffsetY } : {}),
      ...(typeof s.orbitSpeed === 'number' ? { orbitSpeed: s.orbitSpeed } : {}),
      ...(typeof s.caption === 'string' ? { caption: s.caption } : {}),
    };
  });

  const floorTheme = VALID_FLOOR_THEMES.has(sceneObj.floorTheme as SceneFloorTheme)
    ? (sceneObj.floorTheme as SceneFloorTheme)
    : 'meadow';

  const maxShotEnd = shots.reduce((m, s) => Math.max(m, s.endSec), 0);
  const cutsceneDurationSec =
    typeof sceneObj.cutsceneDurationSec === 'number' &&
    Number.isFinite(sceneObj.cutsceneDurationSec)
      ? Math.max(4, sceneObj.cutsceneDurationSec)
      : Math.max(8, maxShotEnd);

  return {
    name:
      typeof sceneObj.name === 'string' && sceneObj.name.trim()
        ? sceneObj.name.trim()
        : 'Scene Impor JSON',
    floorTheme,
    cutsceneDurationSec,
    actors,
    shots,
  };
}

export function mergeSceneIntoCurrent(params: {
  currentActors: SceneActor[];
  currentShots: SceneCameraShot[];
  currentDurationSec: number;
  imported: ParsedSceneImport;
  maxActors: number;
}): {
  actors: SceneActor[];
  shots: SceneCameraShot[];
  cutsceneDurationSec: number;
  addedCount: number;
  truncatedCount: number;
} {
  const { currentActors, currentShots, currentDurationSec, imported, maxActors } = params;
  const availableSlots = Math.max(0, maxActors - currentActors.length);
  const sliceActors = imported.actors.slice(0, availableSlots);
  const truncatedCount = Math.max(0, imported.actors.length - sliceActors.length);

  const usedActorIds = new Set(currentActors.map((a) => a.id));
  const actorIdMap = new Map<string, string>();
  for (const imp of sliceActors) {
    let nextId = imp.id;
    let suffix = 2;
    while (usedActorIds.has(nextId)) {
      nextId = `${imp.id}-${suffix}`;
      suffix += 1;
    }
    usedActorIds.add(nextId);
    actorIdMap.set(imp.id, nextId);
  }

  const remapActorRef = (id?: string): string | undefined => {
    if (!id) return undefined;
    if (id === 'all') return 'all';
    return actorIdMap.get(id) ?? id;
  };

  const occupiedPositions = currentActors.map((a) => [...a.position] as [number, number]);
  const remapConditions = (cond?: ActionFinishConditions): ActionFinishConditions | undefined => {
    if (!cond) return undefined;
    const next: ActionFinishConditions = { ...cond };
    if (cond.touchTarget) {
      next.touchTarget = {
        ...cond.touchTarget,
        actorId: remapActorRef(cond.touchTarget.actorId) ?? cond.touchTarget.actorId,
      };
    }
    if (cond.targetAnimWait) {
      next.targetAnimWait = {
        ...cond.targetAnimWait,
        actorId: remapActorRef(cond.targetAnimWait.actorId) ?? cond.targetAnimWait.actorId,
      };
    }
    if (cond.waitActorStep) {
      next.waitActorStep = {
        ...cond.waitActorStep,
        actorId: remapActorRef(cond.waitActorStep.actorId) ?? cond.waitActorStep.actorId,
      };
    }
    if (cond.waitActorFinish) {
      next.waitActorFinish = remapActorRef(cond.waitActorFinish);
    }
    return next;
  };

  const remappedActors: SceneActor[] = sliceActors.map((imp) => {
    const newId = actorIdMap.get(imp.id) ?? imp.id;
    const renamed =
      newId !== imp.id && !imp.name.endsWith(')')
        ? `${imp.name} (Tambahan)`
        : imp.name;

    // Offset slightly if colliding within 0.8m of any existing actor
    let px = imp.position[0];
    let pz = imp.position[1];
    for (let attempt = 0; attempt < 6; attempt++) {
      const tooClose = occupiedPositions.some(
        ([ox, oz]) => Math.hypot(ox - px, oz - pz) < 0.85
      );
      if (!tooClose) break;
      px = Number((px + 1.35).toFixed(2));
      pz = Number((pz - 0.95).toFixed(2));
    }
    occupiedPositions.push([px, pz]);

    return {
      ...imp,
      id: newId,
      name: renamed,
      position: [px, pz],
      targetActorId: remapActorRef(imp.targetActorId),
      lookAtActorId: remapActorRef(imp.lookAtActorId),
      cues: imp.cues?.map((cue, idx) => ({
        ...cue,
        id: `${cue.id}-${newId}-${idx + 1}`,
        targetActorId: remapActorRef(cue.targetActorId),
        lookAtActorId: remapActorRef(cue.lookAtActorId),
        conditions: remapConditions(cue.conditions),
      })),
    };
  });

  const timeOffset = currentShots.reduce((m, s) => Math.max(m, s.endSec), 0);
  const usedShotIds = new Set(currentShots.map((s) => s.id));
  const remappedShots: SceneCameraShot[] = imported.shots
    .map((s) => {
      let nextShotId = s.id;
      let suffix = 2;
      while (usedShotIds.has(nextShotId)) {
        nextShotId = `${s.id}-${suffix}`;
        suffix += 1;
      }
      usedShotIds.add(nextShotId);

      const remappedFocusIds = s.focusActorIds
        ?.map((fid) => actorIdMap.get(fid))
        .filter((fid): fid is string => Boolean(fid));

      return {
        ...s,
        id: nextShotId,
        startSec: Number((s.startSec + timeOffset).toFixed(2)),
        endSec: Number((s.endSec + timeOffset).toFixed(2)),
        focusActorId:
          s.focusActorId && s.focusActorId !== 'all'
            ? actorIdMap.get(s.focusActorId) ?? 'all'
            : s.focusActorId,
        focusActorIds:
          remappedFocusIds && remappedFocusIds.length > 0 ? remappedFocusIds : undefined,
        triggerActorStep: s.triggerActorStep
          ? {
              ...s.triggerActorStep,
              actorId:
                remapActorRef(s.triggerActorStep.actorId) ?? s.triggerActorStep.actorId,
            }
          : undefined,
        triggerActorFinish: s.triggerActorFinish
          ? remapActorRef(s.triggerActorFinish)
          : undefined,
      };
    })
    .filter((s) => {
      // Only keep shots that reference valid actors or 'all'
      if (s.triggerActorStep && !usedActorIds.has(s.triggerActorStep.actorId)) return false;
      if (s.triggerActorFinish && !usedActorIds.has(s.triggerActorFinish)) return false;
      return true;
    });

  const nextShots = [...currentShots, ...remappedShots];
  const maxShotEnd = nextShots.reduce((m, s) => Math.max(m, s.endSec), 0);

  return {
    actors: [...currentActors, ...remappedActors],
    shots: nextShots,
    cutsceneDurationSec: Math.max(
      currentDurationSec,
      imported.cutsceneDurationSec + timeOffset * 0.5,
      maxShotEnd
    ),
    addedCount: remappedActors.length,
    truncatedCount,
  };
}
