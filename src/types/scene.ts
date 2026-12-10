import type { AnimalVariantId } from '../data/variants';
import type { AnimalNode, AnimationMode } from './animal';

export type AppWorkspaceMode = 'sculpt' | 'scene';

export type ActorBehaviorMode = 'station' | 'follow' | 'patrol';

export type SceneFloorTheme = 'dark' | 'light' | 'meadow';

export type ActorPartTag = 'any' | 'body' | 'head' | 'front' | 'horn';

export interface TouchTargetCondition {
  actorId: string;
  selfPart: ActorPartTag;
  targetPart: ActorPartTag;
  distance?: number;
}

export interface TargetAnimWaitCondition {
  actorId: string;
  animMode?: AnimationMode;
  loopCount: number;
}

export interface WaitActorStepCondition {
  actorId: string;
  /** 1-based step number on target actor that must be completed */
  stepIndex: number;
}

export interface ActionFinishConditions {
  /** Minimum seconds to stay in this action */
  durationSec?: number;
  /** Number of full animation cycles of this actor to finish before advancing */
  animLoopCount?: number;
  /** Advance once this actor's part touches target actor's part */
  touchTarget?: TouchTargetCondition;
  /** Advance once target actor completes N animation loops */
  targetAnimWait?: TargetAnimWaitCondition;
  /** Advance once target actor finishes step #N */
  waitActorStep?: WaitActorStepCondition;
  /** Advance once target actor finishes all actions in its list */
  waitActorFinish?: string;
  /** Optional failsafe timeout in seconds */
  timeoutSec?: number;
}

export interface ActorActionCue {
  id: string;
  label?: string;
  /** Legacy fixed start timestamp (used when no sequential conditions are defined) */
  startSec?: number;
  behavior: ActorBehaviorMode;
  animMode: AnimationMode;
  targetActorId?: string;
  approachGait?: 'walk' | 'run';
  arrivalAnim?: AnimationMode;
  lookAtActorId?: string;
  speed?: number;
  stopDistance?: number;
  /** Flexible AND-combined conditions to advance from this action to the next */
  conditions?: ActionFinishConditions;
}

export interface SceneActor {
  id: string;
  name: string;
  presetId: string;
  hybridId: string;
  variant: AnimalVariantId;
  /** Optional custom Special Override ID for this breed */
  specialId?: string;
  /** Optional snapshot taken directly from WhimsySculpt editor */
  customTree?: AnimalNode;
  position: [number, number]; // [x, z] on the shared ground plane
  yawDeg: number; // Facing angle in degrees (0 = +Z)
  scale: number; // Uniform scene multiplier (default 1.0)
  behavior: ActorBehaviorMode;
  animMode: AnimationMode;
  targetActorId?: string;
  /** Optional head/neck look-at target actor ID */
  lookAtActorId?: string;
  approachGait: 'walk' | 'run';
  arrivalAnim: AnimationMode;
  stopDistance: number;
  speed: number;
  patrolRadius: number;
  /** Ordered action list (action1, action2, ...) for event-driven or timed choreography */
  cues?: ActorActionCue[];
}

export interface SceneCameraShot {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
  /** Optional flexible trigger: switch to this shot when an actor completes step/list */
  triggerActorStep?: WaitActorStepCondition;
  triggerActorFinish?: string;
  /** Single actor ID to frame, or 'all' for scene center */
  focusActorId?: string;
  /** Optional list of 2+ actor IDs for dynamic multi-actor auto-framing */
  focusActorIds?: string[];
  /** Extra framing margin multiplier when framing multiple actors (default 1.32) */
  autoFrameMargin?: number;
  /** Automatically steer camera around blocking animals (default true) */
  avoidOcclusion?: boolean;
  transition: 'cut' | 'smooth';
  yaw: number;
  pitch: number;
  distance: number;
  targetOffsetY?: number;
  orbitSpeed?: number;
  caption?: string;
}

export interface SceneTemplate {
  id: string;
  label: string;
  subtitle: string;
  floorTheme: SceneFloorTheme;
  actors: SceneActor[];
  cutsceneDurationSec?: number;
  shots?: SceneCameraShot[];
}
