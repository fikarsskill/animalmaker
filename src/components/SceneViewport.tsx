import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clapperboard,
  Film,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Video,
} from 'lucide-react';
import { buildResolvedAnimalTree } from '../data/presetPersistence';
import { getPresetDataRevision, subscribePresetData } from '../data/presets';
import {
  ANIMATION_CYCLE_SEC,
  evaluateAnimalAnimation,
  extractAnimalRigFromPrims,
  MAX_BONES,
  type AnimalRig,
} from '../engine/animation';
import { generateFurInstances, type FurInstanceBuffers } from '../engine/furBuilder';
import { extractSdfSurfaceMesh, type GeneratedMesh } from '../engine/marchingCubes';
import { mat4FromTRS, mat4Identity, mat4Multiply, transformPoint } from '../engine/math';
import { buildAccessoriesMesh } from '../engine/meshBuilder';
import {
  BONE_BODY,
  BONE_HEAD,
  compileAnimalScene,
  screenPointToWorldRay,
  type CompiledScene,
} from '../engine/sdf';
import {
  WebGL2SceneRenderer,
  type SceneActorDrawCall,
} from '../engine/webgl2Renderer';
import type { AnimalNode, AnimationMode, ShadingMode, Vec3 } from '../types/animal';
import type {
  ActionFinishConditions,
  ActorActionCue,
  ActorBehaviorMode,
  ActorPartTag,
  SceneActor,
  SceneCameraShot,
  SceneFloorTheme,
} from '../types/scene';

export interface SceneCameraSnapshot {
  yaw: number;
  pitch: number;
  distance: number;
}

interface SceneViewportProps {
  actors: SceneActor[];
  shots: SceneCameraShot[];
  cutsceneDurationSec: number;
  selectedActorId: string | null;
  selectedShotId: string | null;
  shading: ShadingMode;
  floorTheme: SceneFloorTheme;
  resolution: number;
  retopo: boolean;
  resetTrigger: number;
  directorCamera: boolean;
  cinemaMode: boolean;
  cameraSnapshotRef?: React.MutableRefObject<(() => SceneCameraSnapshot) | null>;
  onSelectActor: (id: string) => void;
  onSelectShot: (id: string) => void;
  onUpdateActorPosition: (id: string, pos: [number, number]) => void;
  onChangeShading: (mode: ShadingMode) => void;
  onChangeFloorTheme: (theme: SceneFloorTheme) => void;
  onChangeResolution: (res: number) => void;
  onToggleRetopo: () => void;
  onToggleDirectorCamera: (enabled: boolean) => void;
  onToggleCinemaMode: () => void;
  onReplayScene: () => void;
}

interface CompiledActorBundle {
  actorId: string;
  meshKey: string;
  compiled: CompiledScene;
  sdfMesh: GeneratedMesh;
  accMesh: GeneratedMesh;
  furInstances: FurInstanceBuffers;
  rig: AnimalRig;
  bodyCenter: Vec3;
  localMinY: number;
  partLocals: Record<ActorPartTag, Vec3>;
}

interface ActorRuntimeState {
  x: number;
  z: number;
  yawDeg: number;
  arrived: boolean;
  arrivedHoldSec: number;
  patrolAngle: number;
  lookYawDeg: number;
  lookPitchDeg: number;
  cueIndex: number;
  cueElapsedSec: number;
  cueAnimSec: number;
  cueTargetAnimSec: number;
  finishedAllCues: boolean;
  activeMode: AnimationMode;
  partWorldPos: Record<ActorPartTag, Vec3>;
  boneBuffer: Float32Array;
  idleBlend: number;
  walkBlend: number;
  runBlend: number;
  jumpBlend: number;
  eatBlend: number;
  mooBlend: number;
  sleepBlend: number;
  happyBlend: number;
  refuseBlend: number;
  attackBlend: number;
  hitBlend: number;
  faintBlend: number;
  idleTime: number;
  walkTime: number;
  runTime: number;
  jumpTime: number;
  eatTime: number;
  mooTime: number;
  sleepTime: number;
  happyTime: number;
  refuseTime: number;
  attackTime: number;
  hitTime: number;
  faintTime: number;
}

function getTreeSignature(tree?: AnimalNode): string {
  if (!tree) return 'preset';
  const s = JSON.stringify(tree);
  return s.slice(0, 64) + '_' + s.length;
}

function wrapAngleDeg(deg: number): number {
  return ((deg + 180) % 360 + 360) % 360 - 180;
}

function wrapAngleRad(rad: number): number {
  return ((rad + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
}

function moveAngleToward(curDeg: number, targetDeg: number, maxStepDeg: number): number {
  const diff = wrapAngleDeg(targetDeg - curDeg);
  if (Math.abs(diff) <= maxStepDeg) return targetDeg;
  return wrapAngleDeg(curDeg + Math.sign(diff) * maxStepDeg);
}

function hasAnyCondition(cond?: ActionFinishConditions): boolean {
  if (!cond) return false;
  return (
    cond.durationSec !== undefined ||
    cond.animLoopCount !== undefined ||
    cond.touchTarget !== undefined ||
    cond.targetAnimWait !== undefined ||
    cond.waitActorStep !== undefined ||
    Boolean(cond.waitActorFinish) ||
    cond.timeoutSec !== undefined
  );
}

function usesSequentialActions(actor: SceneActor): boolean {
  const cues = actor.cues;
  if (!cues || cues.length === 0) return false;
  return cues.some((c, idx) => hasAnyCondition(c.conditions) || (idx > 0 && c.startSec === undefined));
}

function getActiveCueForRuntime(
  actor: SceneActor,
  rt: ActorRuntimeState,
  sceneTimeSec: number
): ActorActionCue | null {
  const cues = actor.cues;
  if (!cues || cues.length === 0) return null;
  if (usesSequentialActions(actor)) {
    const idx = Math.max(0, Math.min(cues.length - 1, rt.cueIndex));
    return cues[idx] ?? null;
  }
  let best: ActorActionCue | null = null;
  for (const c of cues) {
    const s = c.startSec ?? 0;
    if (s <= sceneTimeSec + 1e-4) {
      if (!best || s >= (best.startSec ?? 0)) {
        best = c;
      }
    }
  }
  return best;
}

function resolveActorCommand(
  actor: SceneActor,
  rt: ActorRuntimeState,
  sceneTimeSec: number
): {
  cue: ActorActionCue | null;
  behavior: ActorBehaviorMode;
  animMode: AnimationMode;
  targetActorId?: string;
  approachGait: 'walk' | 'run';
  arrivalAnim: AnimationMode;
  lookAtActorId?: string;
  speed: number;
  stopDistance: number;
} {
  const cue = getActiveCueForRuntime(actor, rt, sceneTimeSec);
  if (!cue) {
    return {
      cue: null,
      behavior: actor.behavior,
      animMode: actor.animMode,
      targetActorId: actor.targetActorId,
      approachGait: actor.approachGait,
      arrivalAnim: actor.arrivalAnim,
      lookAtActorId: actor.lookAtActorId,
      speed: actor.speed,
      stopDistance: actor.stopDistance,
    };
  }
  return {
    cue,
    behavior: cue.behavior,
    animMode: cue.animMode,
    targetActorId: cue.targetActorId ?? actor.targetActorId,
    approachGait: cue.approachGait ?? actor.approachGait,
    arrivalAnim: cue.arrivalAnim ?? actor.arrivalAnim,
    lookAtActorId: cue.lookAtActorId,
    speed: cue.speed ?? actor.speed,
    stopDistance: cue.stopDistance ?? actor.stopDistance,
  };
}

function hasActorCompletedStep(
  targetRt: ActorRuntimeState | undefined,
  stepIndex1Based: number
): boolean {
  if (!targetRt) return false;
  if (targetRt.finishedAllCues) return true;
  return targetRt.cueIndex >= stepIndex1Based;
}

function checkCueConditionsMet(
  cue: ActorActionCue,
  isLastCue: boolean,
  rt: ActorRuntimeState,
  rtMap: Map<string, ActorRuntimeState>
): boolean {
  const cond = cue.conditions;
  if (!hasAnyCondition(cond)) {
    if (isLastCue) return true;
    return rt.cueElapsedSec >= 3.0;
  }
  if (!cond) return false;

  if (cond.timeoutSec !== undefined && rt.cueElapsedSec >= cond.timeoutSec) {
    return true;
  }

  if (cond.durationSec !== undefined && rt.cueElapsedSec < cond.durationSec) {
    return false;
  }

  if (cond.animLoopCount !== undefined) {
    const cycle = ANIMATION_CYCLE_SEC[rt.activeMode] || 1.5;
    if (rt.cueAnimSec + 0.02 < cond.animLoopCount * cycle) {
      return false;
    }
  }

  if (cond.touchTarget) {
    const tRt = rtMap.get(cond.touchTarget.actorId);
    if (!tRt) return false;
    const pSelf = rt.partWorldPos[cond.touchTarget.selfPart] ?? rt.partWorldPos.any;
    const pTarget = tRt.partWorldPos[cond.touchTarget.targetPart] ?? tRt.partWorldPos.any;
    const dist = Math.hypot(
      pSelf[0] - pTarget[0],
      (pSelf[1] - pTarget[1]) * 0.65,
      pSelf[2] - pTarget[2]
    );
    const thresh =
      cond.touchTarget.distance ??
      (cond.touchTarget.selfPart === 'any' && cond.touchTarget.targetPart === 'any'
        ? 1.05
        : 0.68);
    if (dist > thresh) {
      return false;
    }
  }

  if (cond.targetAnimWait) {
    const tRt = rtMap.get(cond.targetAnimWait.actorId);
    if (!tRt) return false;
    const waitedAnim = cond.targetAnimWait.animMode ?? tRt.activeMode;
    const cycle = ANIMATION_CYCLE_SEC[waitedAnim] || 1.5;
    if (rt.cueTargetAnimSec + 0.02 < cond.targetAnimWait.loopCount * cycle) {
      return false;
    }
  }

  if (cond.waitActorStep) {
    const wRt = rtMap.get(cond.waitActorStep.actorId);
    if (!hasActorCompletedStep(wRt, cond.waitActorStep.stepIndex)) {
      return false;
    }
  }

  if (cond.waitActorFinish) {
    const wRt = rtMap.get(cond.waitActorFinish);
    if (!wRt || !wRt.finishedAllCues) {
      return false;
    }
  }

  return true;
}

function updateActorWorldParts(
  actor: SceneActor,
  rt: ActorRuntimeState,
  bundle?: CompiledActorBundle
) {
  const groundAlignY = bundle ? -bundle.localMinY * actor.scale : 0;
  const modelMat = mat4FromTRS(
    [rt.x, groundAlignY, rt.z],
    [0, rt.yawDeg, 0],
    [actor.scale, actor.scale, actor.scale]
  );

  if (!bundle) {
    const h = 0.55 * actor.scale * (actor.variant.startsWith('baby') ? 0.72 : 1.0);
    const rad = (rt.yawDeg * Math.PI) / 180;
    const fx = Math.sin(rad) * 0.42 * actor.scale;
    const fz = Math.cos(rad) * 0.42 * actor.scale;
    rt.partWorldPos = {
      any: [rt.x, h, rt.z],
      body: [rt.x, h, rt.z],
      front: [rt.x + fx, h, rt.z + fz],
      head: [rt.x + fx * 1.15, h * 1.25, rt.z + fz * 1.15],
      horn: [rt.x + fx * 1.25, h * 1.55, rt.z + fz * 1.25],
    };
    return;
  }

  const mBody = rt.boneBuffer.subarray(BONE_BODY * 16, (BONE_BODY + 1) * 16);
  const mHead = rt.boneBuffer.subarray(BONE_HEAD * 16, (BONE_HEAD + 1) * 16);
  const worldBody = mat4Multiply(modelMat, mBody);
  const worldHead = mat4Multiply(modelMat, mHead);

  rt.partWorldPos = {
    any: transformPoint(worldBody, bundle.partLocals.any),
    body: transformPoint(worldBody, bundle.partLocals.body),
    front: transformPoint(worldBody, bundle.partLocals.front),
    head: transformPoint(worldHead, bundle.partLocals.head),
    horn: transformPoint(worldHead, bundle.partLocals.horn),
  };
}

function evaluateShotTriggers(
  shots: SceneCameraShot[],
  rtMap: Map<string, ActorRuntimeState>,
  sceneTimeSec: number,
  triggeredMap: Map<string, number>
) {
  for (const s of shots) {
    if (triggeredMap.has(s.id)) continue;
    if (s.triggerActorStep) {
      const wRt = rtMap.get(s.triggerActorStep.actorId);
      if (hasActorCompletedStep(wRt, s.triggerActorStep.stepIndex)) {
        triggeredMap.set(s.id, sceneTimeSec);
      }
    } else if (s.triggerActorFinish) {
      const wRt = rtMap.get(s.triggerActorFinish);
      if (wRt?.finishedAllCues) {
        triggeredMap.set(s.id, sceneTimeSec);
      }
    }
  }
}

function getActiveShotForTime(
  shots: SceneCameraShot[],
  sceneTimeSec: number,
  triggeredMap: Map<string, number>
): SceneCameraShot | null {
  if (shots.length === 0) return null;
  const sorted = [...shots].sort((a, b) => a.startSec - b.startSec);
  let active: SceneCameraShot | null = null;
  let bestScore = -1;

  for (const s of sorted) {
    const hasTrigger = Boolean(s.triggerActorStep || s.triggerActorFinish);
    if (hasTrigger) {
      const firedAt = triggeredMap.get(s.id);
      if (firedAt !== undefined && firedAt >= bestScore) {
        bestScore = firedAt;
        active = s;
      }
    } else if (sceneTimeSec >= s.startSec - 1e-4) {
      if (s.startSec >= bestScore) {
        bestScore = s.startSec;
        active = s;
      }
    }
  }
  return active ?? sorted[0];
}

function createInitialRuntime(
  actor: SceneActor,
  bundle?: CompiledActorBundle
): ActorRuntimeState {
  const initialCues = actor.cues ?? [];
  const firstCue = initialCues[0] ?? null;
  const startBehavior = firstCue ? firstCue.behavior : actor.behavior;
  const startAnim = firstCue ? firstCue.animMode : actor.animMode;
  const startGait = firstCue?.approachGait ?? actor.approachGait;
  const startMode: AnimationMode =
    startBehavior === 'follow' || startBehavior === 'patrol' ? startGait : startAnim;
  const seed = actor.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) * 0.17;

  const boneBuffer = new Float32Array(MAX_BONES * 16);
  const idMat = mat4Identity();
  for (let b = 0; b < MAX_BONES; b++) {
    boneBuffer.set(idMat, b * 16);
  }

  const rt: ActorRuntimeState = {
    x: actor.position[0],
    z: actor.position[1],
    yawDeg: actor.yawDeg,
    arrived: false,
    arrivedHoldSec: 0,
    patrolAngle: (actor.yawDeg * Math.PI) / 180,
    lookYawDeg: 0,
    lookPitchDeg: 0,
    cueIndex: 0,
    cueElapsedSec: 0,
    cueAnimSec: 0,
    cueTargetAnimSec: 0,
    finishedAllCues: initialCues.length === 0,
    activeMode: startMode,
    partWorldPos: {
      any: [actor.position[0], 0.5, actor.position[1]],
      body: [actor.position[0], 0.5, actor.position[1]],
      front: [actor.position[0], 0.5, actor.position[1]],
      head: [actor.position[0], 0.7, actor.position[1]],
      horn: [actor.position[0], 0.9, actor.position[1]],
    },
    boneBuffer,
    idleBlend: startMode === 'idle' ? 1 : 0,
    walkBlend: startMode === 'walk' ? 1 : 0,
    runBlend: startMode === 'run' ? 1 : 0,
    jumpBlend: startMode === 'jump' ? 1 : 0,
    eatBlend: startMode === 'eat' ? 1 : 0,
    mooBlend: startMode === 'moo' ? 1 : 0,
    sleepBlend: startMode === 'sleep' ? 1 : 0,
    happyBlend: startMode === 'happy' ? 1 : 0,
    refuseBlend: startMode === 'refuse' ? 1 : 0,
    attackBlend: startMode === 'attack' ? 1 : 0,
    hitBlend: startMode === 'hit' ? 1 : 0,
    faintBlend: startMode === 'faint' ? 1 : 0,
    idleTime: seed,
    walkTime: seed * 0.5,
    runTime: seed * 0.4,
    jumpTime: seed * 0.3,
    eatTime: seed * 0.7,
    mooTime: seed * 0.6,
    sleepTime: seed * 0.8,
    happyTime: 0,
    refuseTime: 0,
    attackTime: seed * 0.3,
    hitTime: 0,
    faintTime: 0,
  };
  updateActorWorldParts(actor, rt, bundle);
  return rt;
}

function stepActorsSimulation(
  curActors: SceneActor[],
  rtMap: Map<string, ActorRuntimeState>,
  bundleById: Map<string, CompiledActorBundle>,
  dt: number,
  sceneTimeSec: number
): Map<string, AnimationMode> {
  const activeModes = new Map<string, AnimationMode>();
  const alpha = 1 - Math.exp(-7.0 * Math.max(dt, 0.016));
  const lookAlpha = 1 - Math.exp(-6.2 * Math.max(dt, 0.016));
  const damp = (cur: number, target: number) => {
    const next = cur + (target - cur) * alpha;
    return next < 0.001 && target === 0 ? 0 : next;
  };

  for (const actor of curActors) {
    let rt = rtMap.get(actor.id);
    if (!rt) {
      rt = createInitialRuntime(actor, bundleById.get(actor.id));
      rtMap.set(actor.id, rt);
    }

    // Check sequential action progression BEFORE resolving current command
    if (dt > 0 && usesSequentialActions(actor) && actor.cues && actor.cues.length > 0) {
      rt.cueElapsedSec += dt;
      const curCue = actor.cues[Math.max(0, Math.min(actor.cues.length - 1, rt.cueIndex))];
      if (curCue) {
        if (curCue.conditions?.targetAnimWait) {
          const tRt = rtMap.get(curCue.conditions.targetAnimWait.actorId);
          if (
            tRt &&
            (!curCue.conditions.targetAnimWait.animMode ||
              tRt.activeMode === curCue.conditions.targetAnimWait.animMode)
          ) {
            rt.cueTargetAnimSec += dt;
          }
        }
        const isLast = rt.cueIndex >= actor.cues.length - 1;
        if (checkCueConditionsMet(curCue, isLast, rt, rtMap)) {
          if (!isLast) {
            rt.cueIndex += 1;
            rt.cueElapsedSec = 0;
            rt.cueAnimSec = 0;
            rt.cueTargetAnimSec = 0;
            rt.arrived = false;
            rt.arrivedHoldSec = 0;
          } else {
            rt.finishedAllCues = true;
          }
        }
      }
    }

    const cmd = resolveActorCommand(actor, rt, sceneTimeSec);
    let activeMode: AnimationMode = cmd.animMode;

    if (cmd.behavior === 'follow') {
      const targetActor = curActors.find((a) => a.id === cmd.targetActorId);
      const targetRt = targetActor ? rtMap.get(targetActor.id) : undefined;
      const touchPart = cmd.cue?.conditions?.touchTarget?.targetPart;
      const tPos =
        targetRt && touchPart
          ? targetRt.partWorldPos[touchPart]
          : targetRt
            ? [targetRt.x, 0, targetRt.z]
            : targetActor
              ? [targetActor.position[0], 0, targetActor.position[1]]
              : [0, 0, 0];

      const tx = tPos[0];
      const tz = tPos[2];
      const dx = tx - rt.x;
      const dz = tz - rt.z;
      const dist = Math.hypot(dx, dz);

      const effectiveStop = cmd.cue?.conditions?.touchTarget
        ? Math.min(
            cmd.stopDistance,
            Math.max(0.32, (cmd.cue.conditions.touchTarget.distance ?? 0.68) * 0.55)
          )
        : cmd.stopDistance;

      if (dist > 0.001) {
        const desiredYaw = (Math.atan2(dx, dz) * 180) / Math.PI;
        rt.yawDeg = dt > 0 ? moveAngleToward(rt.yawDeg, desiredYaw, 260 * dt) : desiredYaw;
      }

      if (dist > effectiveStop) {
        rt.arrived = false;
        rt.arrivedHoldSec = 0;
        activeMode = cmd.approachGait;
        if (dt > 0) {
          const step = Math.min(dist - effectiveStop, cmd.speed * dt);
          rt.x += (dx / dist) * step;
          rt.z += (dz / dist) * step;
        }
      } else {
        rt.arrived = true;
        if (dt > 0) rt.arrivedHoldSec += dt;
        activeMode = cmd.arrivalAnim;
      }
    } else if (cmd.behavior === 'patrol') {
      activeMode = cmd.approachGait;
      if (dt > 0 && actor.patrolRadius > 0.15) {
        const angularSpeed = cmd.speed / Math.max(0.4, actor.patrolRadius);
        rt.patrolAngle += angularSpeed * dt;
        const cx = actor.position[0];
        const cz = actor.position[1];
        const nextX = cx + Math.cos(rt.patrolAngle) * actor.patrolRadius;
        const nextZ = cz + Math.sin(rt.patrolAngle) * actor.patrolRadius;
        const vx = nextX - rt.x;
        const vz = nextZ - rt.z;
        if (Math.hypot(vx, vz) > 0.0001) {
          rt.yawDeg = (Math.atan2(vx, vz) * 180) / Math.PI;
        }
        rt.x = nextX;
        rt.z = nextZ;
      }
    } else {
      activeMode = cmd.animMode;
    }

    if (cmd.behavior === 'follow' && dt > 0 && !cmd.cue?.conditions?.touchTarget) {
      for (const other of curActors) {
        if (other.id === actor.id) continue;
        const oRt = rtMap.get(other.id);
        if (!oRt) continue;
        const ox = rt.x - oRt.x;
        const oz = rt.z - oRt.z;
        const d = Math.hypot(ox, oz);
        const minSep =
          other.id === cmd.targetActorId
            ? Math.max(0.68, cmd.stopDistance * 0.85)
            : 0.72;
        if (d > 0.001 && d < minSep) {
          const push = (minSep - d) * 0.55;
          rt.x += (ox / d) * push;
          rt.z += (oz / d) * push;
        }
      }
    }

    if (dt > 0) {
      rt.cueAnimSec += dt;
    }
    rt.activeMode = activeMode;

    // Head Look-At computation
    let targetLookYaw = 0;
    let targetLookPitch = 0;
    if (cmd.lookAtActorId) {
      const lookTarget = curActors.find((a) => a.id === cmd.lookAtActorId);
      const lookRt = lookTarget ? rtMap.get(lookTarget.id) : undefined;
      if (lookTarget && lookRt) {
        const dx = lookRt.x - rt.x;
        const dz = lookRt.z - rt.z;
        const horiz = Math.hypot(dx, dz);
        if (horiz > 0.08) {
          const worldLookYaw = (Math.atan2(dx, dz) * 180) / Math.PI;
          targetLookYaw = Math.max(-72, Math.min(72, wrapAngleDeg(worldLookYaw - rt.yawDeg)));
          const selfH = 0.62 * actor.scale * (actor.variant.startsWith('baby') ? 0.68 : 1.0);
          const targetH =
            0.55 * lookTarget.scale * (lookTarget.variant.startsWith('baby') ? 0.68 : 1.0);
          const dy = targetH - selfH;
          const rawPitch = -(Math.atan2(dy, Math.max(0.35, horiz)) * 180) / Math.PI;
          targetLookPitch = Math.max(-24, Math.min(24, rawPitch));
        }
      }
    }
    rt.lookYawDeg += (targetLookYaw - rt.lookYawDeg) * lookAlpha;
    rt.lookPitchDeg += (targetLookPitch - rt.lookPitchDeg) * lookAlpha;

    // Blend animation state
    rt.idleBlend = damp(rt.idleBlend, activeMode === 'idle' ? 1 : 0);
    rt.walkBlend = damp(rt.walkBlend, activeMode === 'walk' ? 1 : 0);
    rt.runBlend = damp(rt.runBlend, activeMode === 'run' ? 1 : 0);
    rt.jumpBlend = damp(rt.jumpBlend, activeMode === 'jump' ? 1 : 0);
    rt.eatBlend = damp(rt.eatBlend, activeMode === 'eat' ? 1 : 0);
    rt.mooBlend = damp(rt.mooBlend, activeMode === 'moo' ? 1 : 0);
    rt.sleepBlend = damp(rt.sleepBlend, activeMode === 'sleep' ? 1 : 0);
    rt.happyBlend = damp(rt.happyBlend, activeMode === 'happy' ? 1 : 0);
    rt.refuseBlend = damp(rt.refuseBlend, activeMode === 'refuse' ? 1 : 0);
    rt.attackBlend = damp(rt.attackBlend, activeMode === 'attack' ? 1 : 0);
    rt.hitBlend = damp(rt.hitBlend, activeMode === 'hit' ? 1 : 0);
    rt.faintBlend = damp(rt.faintBlend, activeMode === 'faint' ? 1 : 0);

    if (rt.idleBlend > 0) rt.idleTime += dt;
    if (rt.walkBlend > 0) rt.walkTime += dt;
    if (rt.runBlend > 0) rt.runTime += dt;
    if (rt.jumpBlend > 0) rt.jumpTime += dt;
    else if (activeMode !== 'jump') rt.jumpTime = 0;
    if (rt.eatBlend > 0) rt.eatTime += dt;
    else if (activeMode !== 'eat') rt.eatTime = 0;
    if (rt.mooBlend > 0) rt.mooTime += dt;
    else if (activeMode !== 'moo') rt.mooTime = 0;
    if (rt.sleepBlend > 0) rt.sleepTime += dt;
    else if (activeMode !== 'sleep') rt.sleepTime = 0;
    if (rt.happyBlend > 0) rt.happyTime += dt;
    else if (activeMode !== 'happy') rt.happyTime = 0;
    if (rt.refuseBlend > 0) rt.refuseTime += dt;
    else if (activeMode !== 'refuse') rt.refuseTime = 0;
    if (rt.attackBlend > 0) rt.attackTime += dt;
    else if (activeMode !== 'attack') rt.attackTime = 0;
    if (rt.hitBlend > 0) rt.hitTime += dt;
    else if (activeMode !== 'hit') rt.hitTime = 0;
    if (rt.faintBlend > 0) rt.faintTime += dt;
    else if (activeMode !== 'faint') rt.faintTime = 0;

    activeModes.set(actor.id, activeMode);
  }

  return activeModes;
}

export const SceneViewport: React.FC<SceneViewportProps> = ({
  actors,
  shots,
  cutsceneDurationSec,
  selectedActorId,
  selectedShotId,
  shading,
  floorTheme,
  resolution,
  retopo,
  resetTrigger,
  directorCamera,
  cinemaMode,
  cameraSnapshotRef,
  onSelectActor,
  onSelectShot,
  onUpdateActorPosition,
  onChangeShading,
  onChangeFloorTheme,
  onChangeResolution,
  onToggleRetopo,
  onToggleDirectorCamera,
  onToggleCinemaMode,
  onReplayScene,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<WebGL2SceneRenderer | null>(null);
  const meshCacheRef = useRef<Map<string, CompiledActorBundle>>(new Map());
  const runtimeMapRef = useRef<Map<string, ActorRuntimeState>>(new Map());

  const [contextError, setContextError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [autoLoop, setAutoLoop] = useState<boolean>(true);
  const [toolMode, setToolMode] = useState<'orbit' | 'move'>('orbit');
  const [timelineSec, setTimelineSec] = useState<number>(0);

  const sceneTimeRef = useRef<number>(0);
  const lastUiSyncRef = useRef<number>(0);
  const lastAppliedShotIdRef = useRef<string | null>(null);
  const shotTriggeredAtRef = useRef<Map<string, number>>(new Map());
  const [activeShotUiId, setActiveShotUiId] = useState<string | null>(
    shots[0]?.id ?? null
  );

  const effectiveDuration = useMemo(() => {
    const maxShotEnd = shots.reduce((m, s) => Math.max(m, s.endSec), 0);
    const maxCueEnd = actors.reduce((m, a) => {
      let acc = 0;
      for (const c of a.cues ?? []) {
        if (c.startSec !== undefined && !hasAnyCondition(c.conditions)) {
          acc = Math.max(acc, c.startSec + 3.5);
        } else {
          const est =
            c.conditions?.durationSec ??
            (c.conditions?.animLoopCount
              ? c.conditions.animLoopCount * (ANIMATION_CYCLE_SEC[c.animMode] || 2.0)
              : 2.8);
          acc += est;
        }
      }
      return Math.max(m, acc);
    }, 0);
    return Math.max(6, cutsceneDurationSec, maxShotEnd, maxCueEnd);
  }, [actors, shots, cutsceneDurationSec]);

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const autoLoopRef = useRef(autoLoop);
  autoLoopRef.current = autoLoop;
  const toolModeRef = useRef(toolMode);
  toolModeRef.current = toolMode;
  const directorCameraRef = useRef(directorCamera);
  directorCameraRef.current = directorCamera;
  const durationRef = useRef(effectiveDuration);
  durationRef.current = effectiveDuration;

  const camRef = useRef({
    yaw: 0.42,
    pitch: 0.34,
    distance: 6.4,
    target: [0.1, 0.35, -0.25] as Vec3,
  });
  const avoidOffsetRef = useRef({ yaw: 0, pitch: 0 });
  const invViewProjRef = useRef<Float32Array>(mat4Identity());
  const dragRef = useRef<{
    active: boolean;
    mode: 'orbit' | 'move';
    actorId: string | null;
    lastX: number;
    lastY: number;
  }>({ active: false, mode: 'orbit', actorId: null, lastX: 0, lastY: 0 });

  useEffect(() => {
    if (!cameraSnapshotRef) return;
    cameraSnapshotRef.current = () => ({
      yaw: Number(camRef.current.yaw.toFixed(2)),
      pitch: Number(camRef.current.pitch.toFixed(2)),
      distance: Number(camRef.current.distance.toFixed(2)),
    });
    return () => {
      cameraSnapshotRef.current = null;
    };
  }, [cameraSnapshotRef]);

  const [presetRevision, setPresetRevision] = useState<number>(() =>
    getPresetDataRevision()
  );

  useEffect(() => {
    return subscribePresetData(() => {
      setPresetRevision(getPresetDataRevision());
    });
  }, []);

  // Compile & cache actor meshes only when geometry/breed/variant/resolution/retopo changes
  const actorBundles = useMemo(() => {
    const prevCache = meshCacheRef.current;
    const nextCache = new Map<string, CompiledActorBundle>();
    const result: CompiledActorBundle[] = [];

    for (const actor of actors) {
      const meshKey = actor.customTree
        ? `custom:${getTreeSignature(actor.customTree)}:${resolution}:${retopo}`
        : `${actor.presetId}:${actor.hybridId}:${actor.variant}:${actor.specialId ?? ''}:r${presetRevision}:${resolution}:${retopo}`;

      const cached = prevCache.get(actor.id);
      if (cached && cached.meshKey === meshKey) {
        nextCache.set(actor.id, cached);
        result.push(cached);
        continue;
      }

      const baseTree = actor.customTree
        ? (JSON.parse(JSON.stringify(actor.customTree)) as AnimalNode)
        : buildResolvedAnimalTree({
            presetId: actor.presetId,
            hybridId: actor.hybridId,
            variant: actor.variant,
            specialId: actor.specialId,
          });

      const compiled = compileAnimalScene(baseTree);
      const sdfMesh = extractSdfSurfaceMesh(compiled.sdfPrims, resolution, {
        retopo,
        retopoRatio: 0.45,
      });
      const accMesh = buildAccessoriesMesh(compiled.accessories, compiled);
      const furInstances = generateFurInstances(sdfMesh, compiled);
      const rig = extractAnimalRigFromPrims(compiled.sdfPrims, compiled);
      const bodyPrim = compiled.sdfPrims.find((p) => p.id === 'body');
      const bodyCenter: Vec3 = bodyPrim ? [...bodyPrim.worldPos] : [0, -0.08, -0.1];

      let localMinY = Infinity;
      const scanMinY = (m: GeneratedMesh) => {
        for (let i = 1; i < m.positions.length; i += 3) {
          if (m.positions[i] < localMinY) localMinY = m.positions[i];
        }
      };
      scanMinY(sdfMesh);
      scanMinY(accMesh);
      if (!Number.isFinite(localMinY)) localMinY = -0.8;

      const headPos = compiled.furCoat.headWorldPos ?? rig.pivots[BONE_HEAD];
      const hornAccs = compiled.accessories.filter(
        (acc) =>
          acc.id.toLowerCase().includes('horn') ||
          acc.id.toLowerCase().includes('tanduk')
      );
      let hornPos: Vec3 = [
        headPos[0],
        headPos[1] + 0.34 * rig.scale,
        headPos[2] + 0.16 * rig.scale,
      ];
      if (hornAccs.length > 0) {
        let hx = 0;
        let hy = 0;
        let hz = 0;
        for (const hAcc of hornAccs) {
          const p = transformPoint(hAcc.worldMatrix, [0, 0.12 * rig.scale, 0]);
          hx += p[0];
          hy += p[1];
          hz += p[2];
        }
        hornPos = [
          hx / hornAccs.length,
          hy / hornAccs.length,
          hz / hornAccs.length,
        ];
      }

      const bundle: CompiledActorBundle = {
        actorId: actor.id,
        meshKey,
        compiled,
        sdfMesh,
        accMesh,
        furInstances,
        rig,
        bodyCenter,
        localMinY,
        partLocals: {
          any: [...bodyCenter],
          body: [...bodyCenter],
          front: [
            bodyCenter[0],
            bodyCenter[1] + 0.08 * rig.scale,
            headPos[2] + 0.36 * rig.scale,
          ],
          head: [...headPos],
          horn: hornPos,
        },
      };
      nextCache.set(actor.id, bundle);
      result.push(bundle);
    }

    meshCacheRef.current = nextCache;
    return result;
  }, [actors, resolution, retopo]);

  const latestRef = useRef({
    actors,
    shots,
    actorBundles,
    selectedActorId,
    shading,
    floorTheme,
    cinemaMode,
  });
  latestRef.current = {
    actors,
    shots,
    actorBundles,
    selectedActorId,
    shading,
    floorTheme,
    cinemaMode,
  };

  const applyCameraShot = (
    shot: SceneCameraShot,
    curActors: SceneActor[],
    rtMap: Map<string, ActorRuntimeState>,
    tSec: number,
    dt: number,
    forceSnap: boolean
  ) => {
    let focusList: SceneActor[] = [];
    if (shot.focusActorIds && shot.focusActorIds.length > 0) {
      const idSet = new Set(shot.focusActorIds);
      focusList = curActors.filter((a) => idSet.has(a.id));
    } else if (shot.focusActorId && shot.focusActorId !== 'all') {
      const one = curActors.find((a) => a.id === shot.focusActorId);
      if (one) focusList = [one];
    }
    if (focusList.length === 0) {
      focusList = curActors;
    }

    let tx = 0;
    const ty = shot.targetOffsetY ?? 0.35;
    let tz = 0;
    let desiredDist = shot.distance;

    if (focusList.length === 1) {
      const a = focusList[0];
      const r = rtMap.get(a.id);
      tx = r ? r.x : a.position[0];
      tz = r ? r.z : a.position[1];
    } else if (focusList.length > 1) {
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (const a of focusList) {
        const r = rtMap.get(a.id);
        const ax = r ? r.x : a.position[0];
        const az = r ? r.z : a.position[1];
        if (ax < minX) minX = ax;
        if (ax > maxX) maxX = ax;
        if (az < minZ) minZ = az;
        if (az > maxZ) maxZ = az;
      }
      tx = (minX + maxX) * 0.5;
      tz = (minZ + maxZ) * 0.5;

      let groupRadius = 0.8;
      for (const a of focusList) {
        const r = rtMap.get(a.id);
        const ax = r ? r.x : a.position[0];
        const az = r ? r.z : a.position[1];
        const rad = Math.hypot(ax - tx, az - tz) + 0.65 * a.scale;
        if (rad > groupRadius) groupRadius = rad;
      }
      const margin = shot.autoFrameMargin ?? 1.32;
      const fitDist = (groupRadius * margin) / 0.34;
      desiredDist = Math.max(shot.distance, Math.min(11.5, fitDist));
    }

    const baseYaw =
      shot.yaw + (shot.orbitSpeed ?? 0) * Math.max(0, tSec - shot.startSec);
    const basePitch = shot.pitch;

    const shotChanged = lastAppliedShotIdRef.current !== shot.id;
    lastAppliedShotIdRef.current = shot.id;
    const snapNow = forceSnap || (shotChanged && shot.transition === 'cut');

    // Auto-occlusion avoidance: steer camera cleanly if any non-focus actor blocks sightline
    let targetAvoidYaw = 0;
    let targetAvoidPitch = 0;
    if (shot.avoidOcclusion !== false && curActors.length > 1) {
      const focusSet = new Set(focusList.map((f) => f.id));
      const evalPenalty = (candYaw: number, candPitch: number): number => {
        const clampedP = Math.max(0.12, Math.min(1.15, candPitch));
        const cosP = Math.cos(clampedP);
        const cx = tx + desiredDist * cosP * Math.sin(candYaw);
        const cy = ty + desiredDist * Math.sin(clampedP);
        const cz = tz + desiredDist * cosP * Math.cos(candYaw);
        let penalty = 0;

        for (const blocker of curActors) {
          const bRt = rtMap.get(blocker.id);
          const bx = bRt ? bRt.x : blocker.position[0];
          const bz = bRt ? bRt.z : blocker.position[1];
          const isBaby = blocker.variant.startsWith('baby');
          const by = 0.52 * blocker.scale * (isBaby ? 0.72 : 1.0);

          // Prevent camera lens from clipping too close to any cow
          const dCam = Math.hypot(bx - cx, by - cy, bz - cz);
          if (dCam < 1.35) {
            penalty += (1.35 - dCam) * 1.6;
          }

          if (focusSet.has(blocker.id)) continue;

          const blockRad = 0.72 * blocker.scale * (isBaby ? 0.75 : 1.0) + 0.25;
          for (const f of focusList) {
            const fRt = rtMap.get(f.id);
            const fx = fRt ? fRt.x : f.position[0];
            const fz = fRt ? fRt.z : f.position[1];
            const fy = 0.45 * f.scale * (f.variant.startsWith('baby') ? 0.72 : 1.0);
            const vx = fx - cx;
            const vy = fy - cy;
            const vz = fz - cz;
            const lenSq = vx * vx + vy * vy + vz * vz;
            if (lenSq < 0.01) continue;
            const tProj = ((bx - cx) * vx + (by - cy) * vy + (bz - cz) * vz) / lenSq;
            if (tProj > 0.06 && tProj < 0.94) {
              const px = cx + vx * tProj;
              const py = cy + vy * tProj;
              const pz = cz + vz * tProj;
              const dClear = Math.hypot(bx - px, (by - py) * 1.15, bz - pz);
              if (dClear < blockRad) {
                penalty += blockRad - dClear;
              }
            }
          }
        }
        return penalty;
      };

      const basePen = evalPenalty(baseYaw, basePitch);
      if (basePen > 0.02) {
        const yawCands = [0, 0.24, -0.24, 0.48, -0.48, 0.74, -0.74, 1.02, -1.02];
        const pitchCands = [0, 0.14, 0.26, 0.38];
        let bestCost = Infinity;
        for (const dp of pitchCands) {
          for (const dy of yawCands) {
            const pen = evalPenalty(baseYaw + dy, basePitch + dp);
            const hysteresis = Math.abs(dy - avoidOffsetRef.current.yaw) * 0.06;
            const cost = pen * 10.0 + Math.abs(dy) * 0.45 + dp * 0.65 + hysteresis;
            if (cost < bestCost) {
              bestCost = cost;
              targetAvoidYaw = dy;
              targetAvoidPitch = dp;
            }
          }
        }
      }
    }

    const stepDt = Math.max(dt, 0.016);
    if (snapNow) {
      avoidOffsetRef.current.yaw = targetAvoidYaw;
      avoidOffsetRef.current.pitch = targetAvoidPitch;
    } else {
      const avoidLerp = 1 - Math.exp(-4.2 * stepDt);
      avoidOffsetRef.current.yaw +=
        (targetAvoidYaw - avoidOffsetRef.current.yaw) * avoidLerp;
      avoidOffsetRef.current.pitch +=
        (targetAvoidPitch - avoidOffsetRef.current.pitch) * avoidLerp;
    }

    const desiredYaw = baseYaw + avoidOffsetRef.current.yaw;
    const desiredPitch = Math.max(
      0.12,
      Math.min(1.15, basePitch + avoidOffsetRef.current.pitch)
    );

    if (snapNow) {
      camRef.current.yaw = desiredYaw;
      camRef.current.pitch = desiredPitch;
      camRef.current.distance = desiredDist;
      camRef.current.target = [tx, ty, tz];
      return;
    }

    const camLerp = 1 - Math.exp(-3.4 * stepDt);
    const tgtLerp = 1 - Math.exp(-6.2 * stepDt);
    const yawDiff = wrapAngleRad(desiredYaw - camRef.current.yaw);
    camRef.current.yaw = camRef.current.yaw + yawDiff * camLerp;
    camRef.current.pitch += (desiredPitch - camRef.current.pitch) * camLerp;
    camRef.current.distance += (desiredDist - camRef.current.distance) * camLerp;
    camRef.current.target = [
      camRef.current.target[0] + (tx - camRef.current.target[0]) * tgtLerp,
      camRef.current.target[1] + (ty - camRef.current.target[1]) * tgtLerp,
      camRef.current.target[2] + (tz - camRef.current.target[2]) * tgtLerp,
    ];
  };

  const evaluateRuntimesAndParts = (
    curActors: SceneActor[],
    rtMap: Map<string, ActorRuntimeState>,
    bundleById: Map<string, CompiledActorBundle>
  ) => {
    for (const actor of curActors) {
      const rt = rtMap.get(actor.id);
      const bundle = bundleById.get(actor.id);
      if (!rt || !bundle) continue;
      evaluateAnimalAnimation(
        bundle.rig,
        {
          idleBlend: rt.idleBlend,
          walkBlend: rt.walkBlend,
          runBlend: rt.runBlend,
          jumpBlend: rt.jumpBlend,
          eatBlend: rt.eatBlend,
          mooBlend: rt.mooBlend,
          sleepBlend: rt.sleepBlend,
          happyBlend: rt.happyBlend,
          refuseBlend: rt.refuseBlend,
          attackBlend: rt.attackBlend,
          hitBlend: rt.hitBlend,
          faintBlend: rt.faintBlend,
          idleTime: rt.idleTime,
          walkTime: rt.walkTime,
          runTime: rt.runTime,
          jumpTime: rt.jumpTime,
          eatTime: rt.eatTime,
          mooTime: rt.mooTime,
          sleepTime: rt.sleepTime,
          happyTime: rt.happyTime,
          refuseTime: rt.refuseTime,
          attackTime: rt.attackTime,
          hitTime: rt.hitTime,
          faintTime: rt.faintTime,
          headLookYawDeg: rt.lookYawDeg,
          headLookPitchDeg: rt.lookPitchDeg,
        },
        rt.boneBuffer
      );
      updateActorWorldParts(actor, rt, bundle);
    }
  };

  const seekToTime = (targetSec: number, forceCamSnap = true) => {
    const clamped = Math.max(0, Math.min(durationRef.current, targetSec));
    const bundleById = new Map(
      latestRef.current.actorBundles.map((b) => [b.actorId, b])
    );
    const nextMap = new Map<string, ActorRuntimeState>();
    for (const actor of latestRef.current.actors) {
      nextMap.set(actor.id, createInitialRuntime(actor, bundleById.get(actor.id)));
    }
    shotTriggeredAtRef.current.clear();

    let t = 0;
    const step = 1 / 30;
    while (t < clamped - 1e-4) {
      const dt = Math.min(step, clamped - t);
      stepActorsSimulation(latestRef.current.actors, nextMap, bundleById, dt, t);
      evaluateRuntimesAndParts(latestRef.current.actors, nextMap, bundleById);
      evaluateShotTriggers(
        latestRef.current.shots,
        nextMap,
        t + dt,
        shotTriggeredAtRef.current
      );
      t += dt;
    }
    stepActorsSimulation(latestRef.current.actors, nextMap, bundleById, 0, clamped);
    evaluateRuntimesAndParts(latestRef.current.actors, nextMap, bundleById);
    evaluateShotTriggers(
      latestRef.current.shots,
      nextMap,
      clamped,
      shotTriggeredAtRef.current
    );

    runtimeMapRef.current = nextMap;
    sceneTimeRef.current = clamped;
    setTimelineSec(clamped);

    const shot = getActiveShotForTime(
      latestRef.current.shots,
      clamped,
      shotTriggeredAtRef.current
    );
    setActiveShotUiId(shot?.id ?? null);
    if (directorCameraRef.current && shot) {
      applyCameraShot(
        shot,
        latestRef.current.actors,
        nextMap,
        clamped,
        0,
        forceCamSnap
      );
    }
  };

  const jumpToShot = (shot: SceneCameraShot) => {
    if (!shot.triggerActorStep && !shot.triggerActorFinish) {
      seekToTime(shot.startSec + 0.02, true);
      return;
    }
    const bundleById = new Map(
      latestRef.current.actorBundles.map((b) => [b.actorId, b])
    );
    const simMap = new Map<string, ActorRuntimeState>();
    for (const actor of latestRef.current.actors) {
      simMap.set(actor.id, createInitialRuntime(actor, bundleById.get(actor.id)));
    }
    const tempTriggered = new Map<string, number>();
    let t = 0;
    const step = 1 / 30;
    const maxT = durationRef.current;
    while (t < maxT) {
      const dt = Math.min(step, maxT - t);
      stepActorsSimulation(latestRef.current.actors, simMap, bundleById, dt, t);
      evaluateRuntimesAndParts(latestRef.current.actors, simMap, bundleById);
      evaluateShotTriggers(
        latestRef.current.shots,
        simMap,
        t + dt,
        tempTriggered
      );
      t += dt;
      if (tempTriggered.has(shot.id)) {
        seekToTime(Math.min(maxT, t + 0.05), true);
        return;
      }
    }
    seekToTime(shot.startSec + 0.02, true);
  };

  // Sync runtime positions when actors are added/removed or edited
  useEffect(() => {
    const bundleById = new Map(actorBundles.map((b) => [b.actorId, b]));
    const nextMap = new Map<string, ActorRuntimeState>();
    for (const actor of actors) {
      const existing = runtimeMapRef.current.get(actor.id);
      if (!existing) {
        nextMap.set(actor.id, createInitialRuntime(actor, bundleById.get(actor.id)));
      } else {
        if (actor.behavior === 'station' && (!actor.cues || actor.cues.length === 0)) {
          existing.x = actor.position[0];
          existing.z = actor.position[1];
          existing.yawDeg = actor.yawDeg;
          existing.arrived = false;
        }
        nextMap.set(actor.id, existing);
      }
    }
    runtimeMapRef.current = nextMap;
  }, [actors, actorBundles]);

  // Explicit reset trigger ("Putar Ulang Adegan")
  useEffect(() => {
    lastAppliedShotIdRef.current = null;
    seekToTime(0, true);
    setIsPlaying(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetTrigger]);

  // Sync GPU buffers whenever actorBundles or shading wireframe flag changes
  useEffect(() => {
    if (!rendererRef.current) return;
    const needWire = shading === 'wireframe' || shading === 'clayWire';
    rendererRef.current.syncActorMeshes(
      actorBundles.map((b) => ({
        id: b.actorId,
        sdfMesh: b.sdfMesh,
        accMesh: b.accMesh,
        furInstances: b.furInstances,
        furSwayAmount: b.compiled.furCoat.params.swayAmount,
      })),
      needWire
    );
  }, [actorBundles, shading]);

  // WebGL2 init & 60 FPS scene choreography loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: WebGL2SceneRenderer | null = null;
    try {
      renderer = new WebGL2SceneRenderer(canvas);
      rendererRef.current = renderer;
      setContextError(null);
    } catch (err) {
      setContextError(
        err instanceof Error ? err.message : 'Gagal menginisialisasi WebGL2.'
      );
      return;
    }

    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextError('Konteks WebGL2 terputus. Mencoba memulihkan...');
    };
    const handleRestored = () => setContextError(null);

    canvas.addEventListener('webglcontextlost', handleLost);
    canvas.addEventListener('webglcontextrestored', handleRestored);

    let lastNow = performance.now();
    let rafId = 0;

    const tick = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0, (now - lastNow) * 0.001));
      lastNow = now;
      const dt = isPlayingRef.current ? rawDt : 0;

      const {
        actors: curActors,
        shots: curShots,
        actorBundles: curBundles,
        selectedActorId: curSelId,
        shading: curShading,
        floorTheme: curTheme,
        cinemaMode: curCinema,
      } = latestRef.current;

      const bundleById = new Map(curBundles.map((b) => [b.actorId, b]));
      const rtMap = runtimeMapRef.current;

      if (dt > 0) {
        sceneTimeRef.current += dt;
        if (sceneTimeRef.current >= durationRef.current) {
          if (autoLoopRef.current) {
            sceneTimeRef.current = 0;
            lastAppliedShotIdRef.current = null;
            shotTriggeredAtRef.current.clear();
            const freshMap = new Map<string, ActorRuntimeState>();
            for (const a of curActors) {
              freshMap.set(a.id, createInitialRuntime(a, bundleById.get(a.id)));
            }
            runtimeMapRef.current = freshMap;
          } else {
            sceneTimeRef.current = durationRef.current;
          }
        }
      }

      const activeRtMap = runtimeMapRef.current;
      stepActorsSimulation(curActors, activeRtMap, bundleById, dt, sceneTimeRef.current);

      const drawCalls: SceneActorDrawCall[] = [];
      for (const actor of curActors) {
        const rt = activeRtMap.get(actor.id);
        const bundle = bundleById.get(actor.id);
        if (!rt || !bundle) continue;

        const animEval = evaluateAnimalAnimation(
          bundle.rig,
          {
            idleBlend: rt.idleBlend,
            walkBlend: rt.walkBlend,
            runBlend: rt.runBlend,
            jumpBlend: rt.jumpBlend,
            eatBlend: rt.eatBlend,
            mooBlend: rt.mooBlend,
            sleepBlend: rt.sleepBlend,
            happyBlend: rt.happyBlend,
            refuseBlend: rt.refuseBlend,
            attackBlend: rt.attackBlend,
            hitBlend: rt.hitBlend,
            faintBlend: rt.faintBlend,
            idleTime: rt.idleTime,
            walkTime: rt.walkTime,
            runTime: rt.runTime,
            jumpTime: rt.jumpTime,
            eatTime: rt.eatTime,
            mooTime: rt.mooTime,
            sleepTime: rt.sleepTime,
            happyTime: rt.happyTime,
            refuseTime: rt.refuseTime,
            attackTime: rt.attackTime,
            hitTime: rt.hitTime,
            faintTime: rt.faintTime,
            headLookYawDeg: rt.lookYawDeg,
            headLookPitchDeg: rt.lookPitchDeg,
          },
          rt.boneBuffer
        );
        updateActorWorldParts(actor, rt, bundle);

        drawCalls.push({
          id: actor.id,
          worldX: rt.x,
          worldZ: rt.z,
          yawDeg: rt.yawDeg,
          scale: actor.scale,
          spots: bundle.compiled.spots,
          stripes: bundle.compiled.stripes,
          boneMatrices: animEval.boneMatrices,
          mouthRound: animEval.mouthRound,
          mouthChew: animEval.mouthChew,
          mouthWavePhase: animEval.mouthWavePhase,
          furDyn: animEval.furDyn,
          sleepFloorSpread: animEval.sleepFloorSpread,
          bodyCenter: bundle.bodyCenter,
          selected: !curCinema && actor.id === curSelId,
        });
      }

      evaluateShotTriggers(
        curShots,
        activeRtMap,
        sceneTimeRef.current,
        shotTriggeredAtRef.current
      );
      const currentShot = getActiveShotForTime(
        curShots,
        sceneTimeRef.current,
        shotTriggeredAtRef.current
      );

      // Update camera from active Cutscene Shot when Director Camera is active
      if (directorCameraRef.current && currentShot && !dragRef.current.active) {
        applyCameraShot(
          currentShot,
          curActors,
          activeRtMap,
          sceneTimeRef.current,
          dt,
          false
        );
      }

      if (now - lastUiSyncRef.current > 65) {
        lastUiSyncRef.current = now;
        setTimelineSec(sceneTimeRef.current);
        setActiveShotUiId(currentShot?.id ?? null);
      }

      if (renderer) {
        const res = renderer.renderScene({
          width: w,
          height: h,
          yaw: camRef.current.yaw,
          pitch: camRef.current.pitch,
          distance: camRef.current.distance,
          target: camRef.current.target,
          shading: curShading,
          floorTheme: curTheme,
          timeSec: now * 0.001,
          actors: drawCalls,
        });
        invViewProjRef.current = res.invViewProj;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('webglcontextlost', handleLost);
      canvas.removeEventListener('webglcontextrestored', handleRestored);
      renderer?.dispose();
      rendererRef.current = null;
    };
  }, []);

  const raycastFloor = (clientX: number, clientY: number): [number, number] | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const ray = screenPointToWorldRay(clientX, clientY, rect, invViewProjRef.current);
    if (Math.abs(ray.dir[1]) < 1e-4) return null;
    const t = -ray.origin[1] / ray.dir[1];
    if (t <= 0) return null;
    const x = Math.max(-7.5, Math.min(7.5, ray.origin[0] + ray.dir[0] * t));
    const z = Math.max(-7.5, Math.min(7.5, ray.origin[2] + ray.dir[2] * t));
    return [Number(x.toFixed(2)), Number(z.toFixed(2))];
  };

  const pickActorByRay = (clientX: number, clientY: number): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const ray = screenPointToWorldRay(clientX, clientY, rect, invViewProjRef.current);

    let bestId: string | null = null;
    let bestDist = Infinity;

    for (const actor of actors) {
      const rt = runtimeMapRef.current.get(actor.id);
      const ax = rt ? rt.x : actor.position[0];
      const az = rt ? rt.z : actor.position[1];
      const ay = 0.55 * actor.scale;
      const rad = 0.72 * actor.scale;

      const vx = ax - ray.origin[0];
      const vy = ay - ray.origin[1];
      const vz = az - ray.origin[2];
      const proj = vx * ray.dir[0] + vy * ray.dir[1] + vz * ray.dir[2];
      if (proj < 0) continue;
      const cx = ray.origin[0] + ray.dir[0] * proj - ax;
      const cy = ray.origin[1] + ray.dir[1] * proj - ay;
      const cz = ray.origin[2] + ray.dir[2] * proj - az;
      const perpSq = cx * cx + cy * cy + cz * cz;
      if (perpSq <= rad * rad && proj < bestDist) {
        bestDist = proj;
        bestId = actor.id;
      }
    }
    return bestId;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const hitActorId = cinemaMode ? null : pickActorByRay(e.clientX, e.clientY);
    if (hitActorId) {
      onSelectActor(hitActorId);
    }

    const wantsMove = !cinemaMode && (toolMode === 'move' || e.shiftKey) && e.button === 0;
    const targetMoveId = hitActorId ?? selectedActorId;
    if (wantsMove && targetMoveId) {
      dragRef.current = {
        active: true,
        mode: 'move',
        actorId: targetMoveId,
        lastX: e.clientX,
        lastY: e.clientY,
      };
      const floorPt = raycastFloor(e.clientX, e.clientY);
      if (floorPt) {
        const rt = runtimeMapRef.current.get(targetMoveId);
        if (rt) {
          rt.x = floorPt[0];
          rt.z = floorPt[1];
          rt.arrived = false;
        }
        onUpdateActorPosition(targetMoveId, floorPt);
      }
      return;
    }

    // Dragging orbit switches camera to manual so it doesn't snap back against the user
    if (directorCamera && isPlaying) {
      onToggleDirectorCamera(false);
    }

    dragRef.current = {
      active: true,
      mode: 'orbit',
      actorId: null,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d.active) return;

    if (d.mode === 'move' && d.actorId) {
      const floorPt = raycastFloor(e.clientX, e.clientY);
      if (floorPt) {
        const rt = runtimeMapRef.current.get(d.actorId);
        if (rt) {
          rt.x = floorPt[0];
          rt.z = floorPt[1];
          rt.arrived = false;
        }
        onUpdateActorPosition(d.actorId, floorPt);
      }
    } else {
      const dx = e.clientX - d.lastX;
      const dy = e.clientY - d.lastY;
      camRef.current.yaw -= dx * 0.008;
      camRef.current.pitch = Math.max(0.06, Math.min(1.25, camRef.current.pitch + dy * 0.008));
    }

    d.lastX = e.clientX;
    d.lastY = e.clientY;
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (directorCamera && isPlaying) {
      onToggleDirectorCamera(false);
    }
    camRef.current.distance = Math.max(
      2.0,
      Math.min(16.0, camRef.current.distance + e.deltaY * 0.004)
    );
  };

  const resetCamera = () => {
    onToggleDirectorCamera(false);
    camRef.current = {
      yaw: 0.42,
      pitch: 0.34,
      distance: 6.4,
      target: [0.1, 0.35, -0.25],
    };
  };

  const activeShot = useMemo(
    () =>
      shots.find((s) => s.id === activeShotUiId) ??
      getActiveShotForTime(shots, timelineSec, shotTriggeredAtRef.current),
    [shots, activeShotUiId, timelineSec]
  );

  const sortedShots = useMemo(
    () => [...shots].sort((a, b) => a.startSec - b.startSec),
    [shots]
  );

  const totalTris = actorBundles.reduce(
    (sum, b) =>
      sum + b.sdfMesh.triangleCount + b.accMesh.triangleCount + b.furInstances.totalTris,
    0
  );

  return (
    <main
      className={`relative flex-1 h-full overflow-hidden select-none ${
        floorTheme === 'dark'
          ? 'bg-[#30373F]'
          : floorTheme === 'light'
            ? 'bg-[#EFE5D4]'
            : 'bg-[#30423D]'
      }`}
    >
      {contextError ? (
        <div className="w-full h-full flex items-center justify-center p-8 text-center">
          <div className="max-w-sm bg-[#18191D] text-neutral-100 border border-white/10 rounded-lg p-6 space-y-2">
            <h3 className="text-sm font-semibold">Viewport WebGL2 Tidak Tersedia</h3>
            <p className="text-xs text-neutral-400">{contextError}</p>
          </div>
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className={`w-full h-full block touch-none ${
            toolMode === 'move' && !cinemaMode
              ? 'cursor-move'
              : 'cursor-grab active:cursor-grabbing'
          }`}
        />
      )}

      {/* Cinema Mode Letterbox Bars & Subtitle */}
      {cinemaMode && (
        <>
          <div className="pointer-events-none absolute top-0 left-0 right-0 h-14 bg-black/92 z-20 flex items-center justify-between px-6">
            <div className="flex items-center gap-2.5 text-xs text-neutral-300">
              <Film className="w-4 h-4 text-[#E58B49]" />
              <span className="font-semibold tracking-wide text-white">
                {activeShot?.label ?? 'Mode Bioskop'}
              </span>
              <span className="font-mono-tabular text-neutral-400">
                {timelineSec.toFixed(1)}s / {effectiveDuration.toFixed(1)}s
              </span>
            </div>
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                className="px-3 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-medium text-white flex items-center gap-1.5 transition-colors"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleDirectorCamera(true);
                  onReplayScene();
                }}
                className="px-3 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-medium text-white flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ulang</span>
              </button>
              <button
                type="button"
                onClick={onToggleCinemaMode}
                className="px-3 py-1 rounded bg-[#E58B49] hover:bg-[#EDA067] text-xs font-semibold text-[#141518] flex items-center gap-1.5 transition-colors"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Keluar Bioskop</span>
              </button>
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-black/92 z-20 flex flex-col items-center justify-center px-8">
            {activeShot?.caption ? (
              <p className="text-sm font-medium text-neutral-100 text-center tracking-wide">
                {activeShot.caption}
              </p>
            ) : (
              <p className="text-xs text-neutral-500">WhimsyScene Cinema Preview</p>
            )}
          </div>
        </>
      )}

      {/* Top Floating Scene Controls (hidden in Cinema Mode) */}
      {!cinemaMode && (
        <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 pointer-events-none z-10">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="flex items-center gap-1 p-1 bg-[#18191D]/90 backdrop-blur-sm border border-white/10 rounded-lg">
              <button
                type="button"
                onClick={() => setToolMode('orbit')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  toolMode === 'orbit'
                    ? 'bg-[#E58B49] text-[#141518]'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                Orbit & Pilih
              </button>
              <button
                type="button"
                onClick={() => setToolMode('move')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  toolMode === 'move'
                    ? 'bg-[#E58B49] text-[#141518]'
                    : 'text-neutral-300 hover:text-white'
                }`}
                title="Seret hewan terpilih di atas lantai adegan"
              >
                Geser Hewan
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#18191D]/90 backdrop-blur-sm border border-white/10 rounded-lg">
              {(
                [
                  { id: 'clay', label: 'Clay' },
                  { id: 'clayWire', label: 'Clay + Wire' },
                  { id: 'wireframe', label: 'Wire' },
                ] as { id: ShadingMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeShading(m.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    shading === m.id
                      ? 'bg-white/15 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="flex items-center gap-1 p-1 bg-[#18191D]/90 backdrop-blur-sm border border-white/10 rounded-lg">
              <button
                type="button"
                onClick={() => onChangeResolution(36)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap font-mono-tabular ${
                  resolution === 36 ? 'bg-white/15 text-white' : 'text-neutral-400 hover:text-white'
                }`}
              >
                36³ Quad
              </button>
              <button
                type="button"
                onClick={() => onChangeResolution(56)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap font-mono-tabular ${
                  resolution === 56 ? 'bg-white/15 text-white' : 'text-neutral-400 hover:text-white'
                }`}
              >
                56³ Halus
              </button>
              <span className="h-3.5 w-px bg-white/10 mx-0.5" />
              <button
                type="button"
                onClick={onToggleRetopo}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  retopo ? 'bg-[#E58B49] text-[#141518]' : 'text-neutral-400 hover:text-white'
                }`}
              >
                Retopo
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#18191D]/90 backdrop-blur-sm border border-white/10 rounded-lg">
              {(
                [
                  { id: 'meadow', label: 'Padang' },
                  { id: 'dark', label: 'Gelap' },
                  { id: 'light', label: 'Terang' },
                ] as { id: SceneFloorTheme; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeFloorTheme(t.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    floorTheme === t.id
                      ? 'bg-white/15 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetCamera}
              className="p-2 bg-[#18191D]/90 backdrop-blur-sm border border-white/10 rounded-lg text-neutral-300 hover:text-white transition-colors"
              title="Reset ke Kamera Bebas"
              aria-label="Reset ke Kamera Bebas"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Bottom Cutscene Timeline & Playback Dock (hidden in Cinema Mode) */}
      {!cinemaMode && (
        <div className="absolute bottom-3 left-4 right-4 flex flex-col items-center gap-2 z-10 pointer-events-none">
          {/* Interactive Shot Track & Scrubber */}
          <div className="pointer-events-auto w-full max-w-3xl bg-[#18191D]/92 backdrop-blur-sm border border-white/10 rounded-lg px-3 py-2 shadow-lg space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Clapperboard className="w-3.5 h-3.5 text-[#E58B49] shrink-0" />
                <span className="text-[11px] font-semibold text-white truncate">
                  {activeShot ? activeShot.label : 'Timeline Adegan'}
                </span>
                {activeShot?.caption && (
                  <span className="text-[11px] text-neutral-400 truncate hidden sm:inline">
                    — {activeShot.caption}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-mono-tabular text-neutral-300 shrink-0">
                {timelineSec.toFixed(1)}s / {effectiveDuration.toFixed(1)}s
              </span>
            </div>

            {sortedShots.length > 0 && (
              <div className="flex items-center gap-1 w-full">
                {sortedShots.map((s) => {
                  const span = Math.max(0.4, s.endSec - s.startSec);
                  const pct = (span / effectiveDuration) * 100;
                  const isActiveNow = activeShot?.id === s.id;
                  const isSelected = selectedShotId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        onSelectShot(s.id);
                        onToggleDirectorCamera(true);
                        jumpToShot(s);
                      }}
                      style={{ width: `${pct}%` }}
                      className={`h-6 px-2 rounded text-[10px] font-medium truncate text-left transition-colors border ${
                        isActiveNow
                          ? 'bg-[#E58B49]/25 border-[#E58B49] text-white'
                          : isSelected
                            ? 'bg-white/12 border-white/30 text-neutral-100'
                            : 'bg-[#212328] border-white/8 text-neutral-400 hover:text-neutral-200'
                      }`}
                      title={`${s.label} (${s.startSec.toFixed(1)}s - ${s.endSec.toFixed(1)}s)`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            )}

            <input
              type="range"
              min={0}
              max={effectiveDuration}
              step={0.05}
              value={timelineSec}
              onChange={(e) => {
                const nextT = parseFloat(e.target.value);
                setIsPlaying(false);
                seekToTime(nextT, true);
              }}
              aria-label="Timeline Cutscene"
              className="w-full accent-[#E58B49] h-1.5 cursor-pointer"
            />
          </div>

          {/* Playback & Director Controls */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 p-1 bg-[#18191D]/92 backdrop-blur-sm border border-white/10 rounded-lg shadow-lg">
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                isPlaying
                  ? 'bg-[#E58B49] text-[#141518]'
                  : 'bg-white/10 text-neutral-100 hover:bg-white/15'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleDirectorCamera(true);
                onReplayScene();
                setIsPlaying(true);
              }}
              className="px-3 py-1.5 text-xs font-medium rounded flex items-center gap-1.5 bg-white/8 text-neutral-200 hover:bg-white/15 transition-colors whitespace-nowrap"
              title="Mulai ulang cutscene dari detik 0.0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ulang 0s</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleDirectorCamera(!directorCamera)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                directorCamera
                  ? 'bg-white/18 text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
              title="Ikuti perpindahan kamera Shot Cutscene atau putar bebas dengan mouse"
            >
              <Video className="w-3.5 h-3.5 text-[#E58B49]" />
              <span>{directorCamera ? 'Kamera: Sutradara' : 'Kamera: Bebas'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoLoop((v) => !v)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                autoLoop
                  ? 'bg-white/18 text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
              title="Ulangi cutscene otomatis dari awal setelah selesai"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>Loop</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleDirectorCamera(true);
                onToggleCinemaMode();
                setIsPlaying(true);
              }}
              className="px-2.5 py-1.5 text-xs font-medium rounded flex items-center gap-1.5 bg-white/8 text-neutral-100 hover:bg-white/15 transition-colors whitespace-nowrap"
              title="Tonton cutscene penuh layar dengan bingkai bioskop & subtitel"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#E58B49]" />
              <span>Mode Bioskop</span>
            </button>

            <span className="hidden md:inline px-2 text-[11px] font-mono-tabular text-neutral-400">
              {actors.length} hewan · {totalTris.toLocaleString()} tris
            </span>
          </div>
        </div>
      )}
    </main>
  );
};
