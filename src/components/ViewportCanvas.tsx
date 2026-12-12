import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlipHorizontal2, FolderOpen, RotateCcw, Save, Trash2, Undo2 } from 'lucide-react';
import {
  buildBrushPresetIdentity,
  fetchBrushPresets,
  saveBrushPreset,
  type FurBrushPresetRecord,
  type FurBrushPresetSettings,
} from '../data/brushPresets';
import {
  evaluateAnimalAnimation,
  extractAnimalRigFromPrims,
  MAX_BONES,
} from '../engine/animation';
import {
  dot3,
  mat4Identity,
  normalize3,
  transformDir,
  transformPoint,
} from '../engine/math';
import {
  evaluateSdfDistance,
  getTargetSdfPrimsForNode,
  raymarchSdfSurface,
  screenPointToWorldRay,
  worldHitToParentLocal,
  type CompiledScene,
} from '../engine/sdf';
import { type FurInstanceBuffers } from '../engine/furBuilder';
import { type GeneratedMesh } from '../engine/marchingCubes';
import { WebGL2AnimalRenderer } from '../engine/webgl2Renderer';
import type {
  AnimalNode,
  AnimationMode,
  FurTuftStyle,
  FurZone,
  ShadingMode,
  Vec3,
} from '../types/animal';

interface ViewportCanvasProps {
  compiled: CompiledScene;
  sdfMesh: GeneratedMesh;
  accMesh: GeneratedMesh;
  furInstances: FurInstanceBuffers;
  highlightedFurIds: string[];
  selectedNode: AnimalNode | null;
  furCoatColor: string;
  canUndo: boolean;
  shading: ShadingMode;
  animMode: AnimationMode;
  resolution: number;
  retopo: boolean;
  onChangeShading: (mode: ShadingMode) => void;
  onChangeAnimMode: (mode: AnimationMode) => void;
  onChangeResolution: (res: number) => void;
  onToggleRetopo: () => void;
  onUndo: () => void;
  onDeleteSelected: (id: string) => void;
  onStampFurStroke: (payload: {
    anchorPoint: Vec3;
    rayDir: Vec3;
    sweepDir: Vec3;
    zone: FurZone;
    tuftStyle: FurTuftStyle;
    mirrorX: boolean;
    length: number;
    width: number;
    thickness: number;
    curve: number;
    flare: number;
    forks: 1 | 2 | 3 | 4;
    hang?: boolean;
    color: string;
    skipUndo?: boolean;
  }) => string;
  onCombFurStroke: (nodeId: string, sweepDir: Vec3, lengthMult?: number) => void;
  onEraseFurStrokeAt: (worldPoint: Vec3) => void;
  onPlacerMove: (
    nodeId: string,
    localPos: Vec3,
    localNormal: Vec3
  ) => void;
}

export const ViewportCanvas: React.FC<ViewportCanvasProps> = ({
  compiled,
  sdfMesh,
  accMesh,
  furInstances,
  highlightedFurIds,
  selectedNode,
  furCoatColor,
  canUndo,
  shading,
  animMode,
  resolution,
  retopo,
  onChangeShading,
  onChangeAnimMode,
  onChangeResolution,
  onToggleRetopo,
  onUndo,
  onDeleteSelected,
  onStampFurStroke,
  onCombFurStroke,
  onEraseFurStrokeAt,
  onPlacerMove,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<WebGL2AnimalRenderer | null>(null);
  const [contextError, setContextError] = useState<string | null>(null);
  const [toolMode, setToolMode] = useState<'orbit' | 'placer' | 'furStamp'>('orbit');
  const [furPaintMode, setFurPaintMode] = useState<'brush' | 'single'>('brush');
  const [furTuftStyle, setFurTuftStyle] = useState<FurTuftStyle>('long');
  const [furStampForks, setFurStampForks] = useState<1 | 2 | 3 | 4>(1);
  const [furMirrorX, setFurMirrorX] = useState<boolean>(true);
  const [furStampScale, setFurStampScale] = useState<number>(1.0);
  const [furStampWidth, setFurStampWidth] = useState<number>(1.0);
  const [furStampThickness, setFurStampThickness] = useState<number>(1.0);
  const [furStampCurve, setFurStampCurve] = useState<number>(0.0);
  const [furStampFlare, setFurStampFlare] = useState<number>(0.018);
  const [furCustomColor, setFurCustomColor] = useState<string | null>(null);
  const [brushPresets, setBrushPresets] = useState<FurBrushPresetRecord[]>([]);
  const [selectedBrushPresetFile, setSelectedBrushPresetFile] = useState<string>('');
  const [brushPresetNameInput, setBrushPresetNameInput] = useState<string>('');
  const [savingBrushPreset, setSavingBrushPreset] = useState<boolean>(false);
  const [brushPresetStatus, setBrushPresetStatus] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const brushNameInputRef = useRef<HTMLInputElement | null>(null);
  const [hoverTargetZone, setHoverTargetZone] = useState<FurZone | null>(null);
  const activeFurStampColor = furCustomColor ?? furCoatColor;
  const defaultFlareForStyle = (style: FurTuftStyle): number =>
    style === 'spiky'
      ? 0.048
      : style === 'fluffy'
        ? 0.022
        : style === 'long'
          ? 0.018
          : style === 'curly'
            ? 0.014
            : 0.008;
  const [studioDark, setStudioDark] = useState<boolean>(true);
  const toolModeRef = useRef<'orbit' | 'placer' | 'furStamp'>('orbit');
  toolModeRef.current = toolMode;
  const studioDarkRef = useRef<boolean>(true);
  studioDarkRef.current = studioDark;

  useEffect(() => {
    setFurCustomColor(null);
  }, [furCoatColor]);

  useEffect(() => {
    let active = true;
    fetchBrushPresets().then((list) => {
      if (active) setBrushPresets(list);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (toolMode !== 'furStamp') return;
    let active = true;
    fetchBrushPresets().then((list) => {
      if (active) setBrushPresets(list);
    });
    return () => {
      active = false;
    };
  }, [toolMode]);

  useEffect(() => {
    if (!brushPresetStatus) return;
    const timer = window.setTimeout(() => setBrushPresetStatus(null), 3200);
    return () => window.clearTimeout(timer);
  }, [brushPresetStatus]);

  const applyBrushPreset = (preset: FurBrushPresetRecord) => {
    const s = preset.settings;
    setFurPaintMode(s.paintMode);
    setFurTuftStyle(s.tuftStyle);
    setFurStampForks(s.forks);
    setFurMirrorX(s.mirrorX);
    setFurCustomColor(s.customColor);
    setFurStampScale(s.length);
    setFurStampWidth(s.width);
    setFurStampThickness(s.thickness);
    setFurStampCurve(s.curve);
    setFurStampFlare(s.flare);
    setSelectedBrushPresetFile(preset.fileName);
    setBrushPresetNameInput(preset.name);
    setBrushPresetStatus({
      kind: 'ok',
      text: `Preset dimuat: ${preset.fileName}`,
    });
  };

  const handleLoadBrushPresetByFile = (fileName: string) => {
    setSelectedBrushPresetFile(fileName);
    if (!fileName) return;
    const found = brushPresets.find((p) => p.fileName === fileName);
    if (found) {
      applyBrushPreset(found);
    }
  };

  const handleSaveBrushPreset = async () => {
    const trimmed = brushPresetNameInput.trim();
    const identity = buildBrushPresetIdentity(trimmed);
    if (!trimmed || !identity.slug) {
      setBrushPresetStatus({
        kind: 'err',
        text: 'Namai preset dulu sebelum simpan!',
      });
      brushNameInputRef.current?.focus();
      return;
    }

    const currentSettings: FurBrushPresetSettings = {
      paintMode: furPaintMode,
      tuftStyle: furTuftStyle,
      forks: furStampForks,
      mirrorX: furMirrorX,
      customColor: furCustomColor,
      length: Number(furStampScale.toFixed(2)),
      width: Number(furStampWidth.toFixed(2)),
      thickness: Number(furStampThickness.toFixed(2)),
      curve: Number(furStampCurve.toFixed(2)),
      flare: Number(furStampFlare.toFixed(3)),
    };

    setSavingBrushPreset(true);
    try {
      const res = await saveBrushPreset(trimmed, currentSettings);
      setBrushPresets(res.presets);
      setSelectedBrushPresetFile(res.preset.fileName);
      setBrushPresetNameInput(res.preset.name);
      setBrushPresetStatus({
        kind: 'ok',
        text: res.overwritten
          ? `Menimpa ${res.preset.fileName}`
          : `Tersimpan: ${res.preset.fileName}`,
      });
    } catch (err) {
      setBrushPresetStatus({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan preset.',
      });
    } finally {
      setSavingBrushPreset(false);
    }
  };

  // Camera state in ref for smooth 60fps orbit without React re-render overhead
  const camRef = useRef({
    yaw: 0.46,
    pitch: 0.11,
    distance: 3.15,
    target: [0, 0.04, 0.12] as Vec3,
  });
  const invViewProjRef = useRef<Float32Array>(mat4Identity());
  const dragStateRef = useRef<{
    active: boolean;
    mode: 'orbit' | 'placer' | 'furComb' | 'furBrush';
    lastX: number;
    lastY: number;
    stampNodeId?: string;
    stampAnchor?: Vec3;
    stampNormal?: Vec3;
    stampSign?: 1 | -1;
    baseLength?: number;
    firstStampCombed?: boolean;
  }>({ active: false, mode: 'orbit', lastX: 0, lastY: 0 });

  const rig = useMemo(
    () => extractAnimalRigFromPrims(compiled.sdfPrims, compiled),
    [compiled]
  );

  const animStateRef = useRef({
    lastNow: performance.now(),
    idleBlend: animMode === 'idle' ? 1 : 0,
    walkBlend: animMode === 'walk' ? 1 : 0,
    runBlend: animMode === 'run' ? 1 : 0,
    jumpBlend: animMode === 'jump' ? 1 : 0,
    eatBlend: animMode === 'eat' ? 1 : 0,
    mooBlend: animMode === 'moo' ? 1 : 0,
    sleepBlend: animMode === 'sleep' ? 1 : 0,
    happyBlend: animMode === 'happy' ? 1 : 0,
    refuseBlend: animMode === 'refuse' ? 1 : 0,
    attackBlend: animMode === 'attack' ? 1 : 0,
    hitBlend: animMode === 'hit' ? 1 : 0,
    faintBlend: animMode === 'faint' ? 1 : 0,
    idleTime: 0,
    walkTime: 0,
    runTime: 0,
    jumpTime: 0,
    eatTime: 0,
    mooTime: 0,
    sleepTime: 0,
    happyTime: 0,
    refuseTime: 0,
    attackTime: 0,
    hitTime: 0,
    faintTime: 0,
    floorScrollZ: 0,
  });
  const boneBufferRef = useRef<Float32Array>(new Float32Array(MAX_BONES * 16));

  // Latest props ref for rAF loop
  const latestRef = useRef({
    compiled,
    rig,
    shading,
    animMode,
    selectedNode,
    onPlacerMove,
    onStampFurStroke,
    onCombFurStroke,
    onEraseFurStrokeAt,
  });
  latestRef.current = {
    compiled,
    rig,
    shading,
    animMode,
    selectedNode,
    onPlacerMove,
    onStampFurStroke,
    onCombFurStroke,
    onEraseFurStrokeAt,
  };

  // Initialize WebGL2 renderer & rAF loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: WebGL2AnimalRenderer | null = null;
    try {
      renderer = new WebGL2AnimalRenderer(canvas);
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
    const handleRestored = () => {
      setContextError(null);
    };

    canvas.addEventListener('webglcontextlost', handleLost);
    canvas.addEventListener('webglcontextrestored', handleRestored);

    animStateRef.current.lastNow = performance.now();
    let rafId = 0;
    const renderLoop = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const now = performance.now();
      const st = animStateRef.current;
      const dt = Math.min(0.05, Math.max(0, (now - st.lastNow) * 0.001));
      st.lastNow = now;

      const {
        compiled: curCompiled,
        rig: curRig,
        shading: curShading,
        animMode: curAnimMode,
        selectedNode: curSel,
      } = latestRef.current;

      const isPlacing =
        toolModeRef.current === 'placer' ||
        (dragStateRef.current.active && dragStateRef.current.mode === 'placer');
      const effectiveMode: AnimationMode = isPlacing ? 'off' : curAnimMode;

      const targetIdle = effectiveMode === 'idle' ? 1 : 0;
      const targetWalk = effectiveMode === 'walk' ? 1 : 0;
      const targetRun = effectiveMode === 'run' ? 1 : 0;
      const targetJump = effectiveMode === 'jump' ? 1 : 0;
      const targetEat = effectiveMode === 'eat' ? 1 : 0;
      const targetMoo = effectiveMode === 'moo' ? 1 : 0;
      const targetSleep = effectiveMode === 'sleep' ? 1 : 0;
      const targetHappy = effectiveMode === 'happy' ? 1 : 0;
      const targetRefuse = effectiveMode === 'refuse' ? 1 : 0;
      const targetAttack = effectiveMode === 'attack' ? 1 : 0;
      const targetHit = effectiveMode === 'hit' ? 1 : 0;
      const targetFaint = effectiveMode === 'faint' ? 1 : 0;

      const alpha = 1 - Math.exp(-6.5 * dt);
      const damp = (cur: number, target: number) => {
        const next = cur + (target - cur) * alpha;
        return next < 0.001 && target === 0 ? 0 : next;
      };

      st.idleBlend = damp(st.idleBlend, targetIdle);
      st.walkBlend = damp(st.walkBlend, targetWalk);
      st.runBlend = damp(st.runBlend, targetRun);
      st.jumpBlend = damp(st.jumpBlend, targetJump);
      st.eatBlend = damp(st.eatBlend, targetEat);
      st.mooBlend = damp(st.mooBlend, targetMoo);
      st.sleepBlend = damp(st.sleepBlend, targetSleep);
      st.happyBlend = damp(st.happyBlend, targetHappy);
      st.refuseBlend = damp(st.refuseBlend, targetRefuse);
      st.attackBlend = damp(st.attackBlend, targetAttack);
      st.hitBlend = damp(st.hitBlend, targetHit);
      st.faintBlend = damp(st.faintBlend, targetFaint);

      if (st.idleBlend > 0) st.idleTime += dt;
      if (st.walkBlend > 0) {
        st.walkTime += dt;
        st.floorScrollZ = (st.floorScrollZ + dt * 0.85 * st.walkBlend) % 100;
      }
      if (st.runBlend > 0) {
        st.runTime += dt;
        st.floorScrollZ = (st.floorScrollZ + dt * 2.15 * st.runBlend) % 100;
      }
      if (st.jumpBlend > 0) st.jumpTime += dt;
      else if (targetJump === 0) st.jumpTime = 0;

      if (st.eatBlend > 0) st.eatTime += dt;
      else if (targetEat === 0) st.eatTime = 0;

      if (st.mooBlend > 0) st.mooTime += dt;
      else if (targetMoo === 0) st.mooTime = 0;

      if (st.sleepBlend > 0) st.sleepTime += dt;
      else if (targetSleep === 0) st.sleepTime = 0;

      if (st.happyBlend > 0) st.happyTime += dt;
      else if (targetHappy === 0) st.happyTime = 0;

      if (st.refuseBlend > 0) st.refuseTime += dt;
      else if (targetRefuse === 0) st.refuseTime = 0;

      if (st.attackBlend > 0) st.attackTime += dt;
      else if (targetAttack === 0) st.attackTime = 0;

      if (st.hitBlend > 0) st.hitTime += dt;
      else if (targetHit === 0) st.hitTime = 0;

      if (st.faintBlend > 0) st.faintTime += dt;
      else if (targetFaint === 0) st.faintTime = 0;

      const animEval = evaluateAnimalAnimation(
        curRig,
        {
          idleBlend: st.idleBlend,
          walkBlend: st.walkBlend,
          runBlend: st.runBlend,
          jumpBlend: st.jumpBlend,
          eatBlend: st.eatBlend,
          mooBlend: st.mooBlend,
          sleepBlend: st.sleepBlend,
          happyBlend: st.happyBlend,
          refuseBlend: st.refuseBlend,
          attackBlend: st.attackBlend,
          hitBlend: st.hitBlend,
          faintBlend: st.faintBlend,
          idleTime: st.idleTime,
          walkTime: st.walkTime,
          runTime: st.runTime,
          jumpTime: st.jumpTime,
          eatTime: st.eatTime,
          mooTime: st.mooTime,
          sleepTime: st.sleepTime,
          happyTime: st.happyTime,
          refuseTime: st.refuseTime,
          attackTime: st.attackTime,
          hitTime: st.hitTime,
          faintTime: st.faintTime,
        },
        boneBufferRef.current
      );

      const anchor =
        toolModeRef.current === 'placer' && curSel && curSel.placer.enabled
          ? curCompiled.anchorWorldPos.get(curSel.id) ?? null
          : null;

      if (renderer) {
        const bodyPrim = curCompiled.sdfPrims.find((p) => p.id === 'body');
        const res = renderer.render({
          width: w,
          height: h,
          yaw: camRef.current.yaw,
          pitch: camRef.current.pitch,
          distance: camRef.current.distance,
          target: camRef.current.target,
          shading: curShading,
          studioDark: studioDarkRef.current,
          spots: curCompiled.spots,
          stripes: curCompiled.stripes,
          selectedAnchor: anchor,
          timeSec: now * 0.001,
          boneMatrices: animEval.boneMatrices,
          floorScrollZ: st.floorScrollZ,
          mouthRound: animEval.mouthRound,
          mouthChew: animEval.mouthChew,
          mouthWavePhase: animEval.mouthWavePhase,
          furDyn: animEval.furDyn,
          sleepFloorSpread: animEval.sleepFloorSpread,
          bodyCenter: bodyPrim?.worldPos,
        });
        invViewProjRef.current = res.invViewProj;
      }

      rafId = requestAnimationFrame(renderLoop);
    };
    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('webglcontextlost', handleLost);
      canvas.removeEventListener('webglcontextrestored', handleRestored);
      renderer?.dispose();
      rendererRef.current = null;
    };
  }, []);

  // Upload updated meshes to WebGL2 buffers whenever SDF or Accessories change
  useEffect(() => {
    if (!rendererRef.current) return;
    const needWire = shading === 'wireframe' || shading === 'clayWire';
    rendererRef.current.updateMeshes(sdfMesh, accMesh, needWire);
  }, [sdfMesh, accMesh, shading]);

  const highlightedFurSet = useMemo(
    () => new Set(highlightedFurIds),
    [highlightedFurIds]
  );

  // Upload updated instanced fur buffers
  useEffect(() => {
    if (!rendererRef.current) return;
    rendererRef.current.updateFurInstances(
      furInstances,
      compiled.furCoat.params.swayAmount
    );
  }, [furInstances, compiled.furCoat.params.swayAmount]);

  // Fast highlight tint update when fur selection changes without re-uploading full geometry
  useEffect(() => {
    if (!rendererRef.current) return;
    rendererRef.current.updateFurHighlights(furInstances, highlightedFurSet);
  }, [furInstances, highlightedFurSet]);

  const performPlacerRaycast = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const { compiled: curCompiled, selectedNode: curSel, onPlacerMove: moveCb } =
      latestRef.current;
    if (!canvas || !curSel) return false;

    const parentId = curCompiled.parentIds.get(curSel.id);
    if (!parentId) return false;
    const parentWorld = curCompiled.worldMatrices.get(parentId);
    if (!parentWorld) return false;

    const rect = canvas.getBoundingClientRect();
    const ray = screenPointToWorldRay(
      clientX,
      clientY,
      rect,
      invViewProjRef.current
    );

    const targetPrims = getTargetSdfPrimsForNode(
      curCompiled,
      curSel.id,
      curSel.placer.targetMode ?? 'parentAndSiblings'
    );
    const hit = raymarchSdfSurface(targetPrims, ray.origin, ray.dir);
    if (!hit.hit) return false;

    // If node is mirrored along X, keep the dragged point on the positive X side if user clicked left
    let hitPt = hit.point;
    let hitN = hit.normal;
    if (curSel.mirrorX) {
      const parentLocalPt = transformPoint(
        parentWorld,
        [0, 0, 0]
      );
      if (hitPt[0] < parentLocalPt[0]) {
        // Reflect across parent X so Mirror X controls stay consistent
        const localHit = worldHitToParentLocal(
          hitPt,
          hitN,
          parentWorld,
          curSel.placer.normalOffset
        );
        localHit.localPos[0] = Math.abs(localHit.localPos[0]);
        localHit.localNormal[0] = Math.abs(localHit.localNormal[0]);
        moveCb(curSel.id, localHit.localPos, normalize3(localHit.localNormal));
        return true;
      }
      hitPt = hit.point;
      hitN = normalize3(transformDir(mat4Identity(), hit.normal));
    }

    const { localPos, localNormal } = worldHitToParentLocal(
      hitPt,
      hitN,
      parentWorld,
      curSel.placer.normalOffset
    );
    moveCb(curSel.id, localPos, localNormal);
    return true;
  };

  const canPlacerDrag =
    !!selectedNode &&
    selectedNode.role !== 'root' &&
    selectedNode.role !== 'folder' &&
    selectedNode.role !== 'fur' &&
    selectedNode.role !== 'furStroke' &&
    selectedNode.id !== 'body' &&
    selectedNode.shape !== 'stripes';

  const detectFurZoneAtPoint = (
    pt: Vec3,
    hitNormal: Vec3,
    curCompiled: CompiledScene
  ): FurZone => {
    const prims = curCompiled.sdfPrims;
    const bodyPrim = prims.find((p) => p.id === 'body') ?? prims[0];
    const scaleK = bodyPrim
      ? Math.max(0.45, Math.abs(bodyPrim.scale[2]) / 0.72)
      : 1;
    const bc = bodyPrim?.worldPos ?? ([0, 0, 0] as Vec3);
    const rs: Vec3 = bodyPrim
      ? [
          Math.abs(bodyPrim.scale[0]),
          Math.abs(bodyPrim.scale[1]),
          Math.abs(bodyPrim.scale[2]),
        ]
      : [0.44, 0.39, 0.72];
    const autoBib = curCompiled.furCoat.params.manualAutoBib !== false;
    const autoSkirt = curCompiled.furCoat.params.manualAutoSkirt !== false;

    const headPrims = prims.filter((p) => p.id === 'head' || p.id === 'snout');
    if (headPrims.length > 0) {
      const dHead = evaluateSdfDistance(headPrims, pt[0], pt[1], pt[2]);
      if (dHead < 0.06 * scaleK) {
        const hc = curCompiled.furCoat.headWorldPos;
        const hs = curCompiled.furCoat.headScale;
        if (hc && pt[1] > hc[1] + hs[1] * 0.25 && pt[2] > hc[2] - hs[2] * 0.2) {
          return 'bangs';
        }
        if (hc && pt[1] > hc[1] + hs[1] * 0.65) {
          return 'crown';
        }
        return 'head';
      }
    }

    if (autoBib) {
      const dewlap = prims.filter((p) => p.id === 'dewlap');
      if (
        dewlap.length > 0 &&
        evaluateSdfDistance(dewlap, pt[0], pt[1], pt[2]) < 0.06 * scaleK
      ) {
        return 'dewlap';
      }
      // Area dada depan (di atas/depan kaki depan, menghadap ke depan) otomatis menjadi Bulu Dada Menggantung
      if (
        pt[2] > bc[2] + rs[2] * 0.34 &&
        pt[1] < bc[1] + rs[1] * 0.65 &&
        pt[1] > bc[1] - rs[1] * 1.15 &&
        (hitNormal[2] > 0.22 || Math.abs(pt[0]) < rs[0] * 0.72)
      ) {
        return 'dewlap';
      }
    }

    const hump = prims.filter((p) => p.id === 'zebu-hump');
    if (hump.length > 0 && evaluateSdfDistance(hump, pt[0], pt[1], pt[2]) < 0.05 * scaleK) {
      return 'hump';
    }

    const frontLeg = prims.filter((p) => p.id === 'legs-front');
    if (
      frontLeg.length > 0 &&
      pt[1] < bc[1] - rs[1] * 0.36 &&
      evaluateSdfDistance(frontLeg, pt[0], pt[1], pt[2]) < 0.05 * scaleK
    ) {
      return 'legFront';
    }

    const backLeg = prims.filter((p) => p.id === 'legs-back');
    if (
      backLeg.length > 0 &&
      pt[1] < bc[1] - rs[1] * 0.36 &&
      evaluateSdfDistance(backLeg, pt[0], pt[1], pt[2]) < 0.05 * scaleK
    ) {
      return 'legBack';
    }

    const neck = prims.filter((p) => p.id === 'neck');
    if (neck.length > 0 && evaluateSdfDistance(neck, pt[0], pt[1], pt[2]) < 0.065 * scaleK) {
      if (autoBib && (hitNormal[2] > 0.26 || pt[1] < bc[1] + rs[1] * 0.28)) {
        return 'dewlap';
      }
      return 'neck';
    }

    if (autoSkirt && bodyPrim && pt[1] <= bc[1] + rs[1] * 0.08) {
      return 'skirt';
    }
    return 'body';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    // Right or middle mouse drag always orbits camera
    if (e.button === 2 || e.button === 1) {
      dragStateRef.current = {
        active: true,
        mode: 'orbit',
        lastX: e.clientX,
        lastY: e.clientY,
      };
      return;
    }

    if (toolMode === 'furStamp' && e.button === 0 && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const ray = screenPointToWorldRay(
        e.clientX,
        e.clientY,
        rect,
        invViewProjRef.current
      );
      const {
        compiled: curCompiled,
        onStampFurStroke: stampCb,
        onEraseFurStrokeAt: eraseCb,
      } = latestRef.current;
      const hit = raymarchSdfSurface(curCompiled.sdfPrims, ray.origin, ray.dir);
      if (hit.hit) {
        if (e.altKey) {
          eraseCb(hit.point);
          return;
        }
        const zone = detectFurZoneAtPoint(hit.point, hit.normal, curCompiled);
        const isHangingZone = zone === 'dewlap' || zone === 'skirt';
        const isCenter = Math.abs(hit.point[0]) < 0.045;
        const useMirror = furMirrorX && !isCenter;
        const sign: 1 | -1 = useMirror && hit.point[0] < 0 ? -1 : 1;

        const desiredBase: Vec3 = isHangingZone
          ? [0, -1, 0]
          : hit.normal[1] < -0.35
            ? [0, -0.35, -0.94]
            : [0, -1, -0.18];
        const gDot = dot3(desiredBase, hit.normal);
        const tangent: Vec3 = [
          desiredBase[0] - hit.normal[0] * gDot,
          desiredBase[1] - hit.normal[1] * gDot,
          desiredBase[2] - hit.normal[2] * gDot,
        ];
        const tangLen = Math.hypot(tangent[0], tangent[1], tangent[2]);
        let worldSweep: Vec3;
        if (isHangingZone) {
          worldSweep = [0, -1, 0];
        } else if (tangLen > 0.16) {
          worldSweep = [
            tangent[0] / tangLen,
            tangent[1] / tangLen,
            tangent[2] / tangLen,
          ];
        } else {
          const backFlow: Vec3 = [0, -0.2, -1];
          const bDot = dot3(backFlow, hit.normal);
          const backTan: Vec3 = [
            backFlow[0] - hit.normal[0] * bDot,
            backFlow[1] - hit.normal[1] * bDot,
            backFlow[2] - hit.normal[2] * bDot,
          ];
          const bLen = Math.hypot(backTan[0], backTan[1], backTan[2]);
          worldSweep =
            bLen > 0.08
              ? [backTan[0] / bLen, backTan[1] / bLen, backTan[2] / bLen]
              : [0, 0, -1];
        }

        const canonAnchor: Vec3 = [hit.point[0] * sign, hit.point[1], hit.point[2]];
        const canonRay: Vec3 = [hit.normal[0] * sign, hit.normal[1], hit.normal[2]];
        const canonSweep: Vec3 = [worldSweep[0] * sign, worldSweep[1], worldSweep[2]];

        const newId = stampCb({
          anchorPoint: canonAnchor,
          rayDir: canonRay,
          sweepDir: canonSweep,
          zone,
          tuftStyle: furTuftStyle,
          mirrorX: useMirror,
          length: furStampScale,
          width: furStampWidth,
          thickness: furStampThickness,
          curve: furStampCurve * sign,
          flare: furStampFlare,
          forks: furStampForks,
          hang: isHangingZone ? true : undefined,
          color: activeFurStampColor,
        });

        dragStateRef.current = {
          active: true,
          mode: furPaintMode === 'brush' ? 'furBrush' : 'furComb',
          lastX: e.clientX,
          lastY: e.clientY,
          stampNodeId: newId,
          stampAnchor: [...hit.point],
          stampNormal: [...hit.normal],
          stampSign: sign,
          baseLength: furStampScale,
          firstStampCombed: false,
        };
        return;
      }
    }

    const wantsPlacer =
      canPlacerDrag && (toolMode === 'placer' || e.shiftKey);

    if (wantsPlacer && e.button === 0) {
      const hit = performPlacerRaycast(e.clientX, e.clientY);
      if (hit) {
        dragStateRef.current = {
          active: true,
          mode: 'placer',
          lastX: e.clientX,
          lastY: e.clientY,
        };
        return;
      }
    }

    dragStateRef.current = {
      active: true,
      mode: 'orbit',
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragStateRef.current;
    if (!d.active) {
      if (toolMode === 'furStamp' && canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const ray = screenPointToWorldRay(
          e.clientX,
          e.clientY,
          rect,
          invViewProjRef.current
        );
        const { compiled: curCompiled } = latestRef.current;
        const hit = raymarchSdfSurface(curCompiled.sdfPrims, ray.origin, ray.dir);
        if (hit.hit) {
          const z = detectFurZoneAtPoint(hit.point, hit.normal, curCompiled);
          setHoverTargetZone((prev) => (prev === z ? prev : z));
        } else {
          setHoverTargetZone((prev) => (prev === null ? prev : null));
        }
      }
      return;
    }

    if (d.mode === 'furBrush' && d.stampAnchor && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const ray = screenPointToWorldRay(
        e.clientX,
        e.clientY,
        rect,
        invViewProjRef.current
      );
      const {
        compiled: curCompiled,
        onStampFurStroke: stampCb,
        onCombFurStroke: combCb,
      } = latestRef.current;
      const hit = raymarchSdfSurface(curCompiled.sdfPrims, ray.origin, ray.dir);
      if (hit.hit) {
        const dx = hit.point[0] - d.stampAnchor[0];
        const dy = hit.point[1] - d.stampAnchor[1];
        const dz = hit.point[2] - d.stampAnchor[2];
        const dist = Math.hypot(dx, dy, dz);
        const bodyPrim = curCompiled.sdfPrims.find((p) => p.id === 'body');
        const scaleK = bodyPrim ? Math.max(0.45, Math.abs(bodyPrim.scale[2]) / 0.72) : 1;
        const stepThreshold = Math.max(
          0.06,
          0.105 *
            scaleK *
            Math.min(1.25, furStampScale) *
            Math.min(1.3, Math.max(0.75, furStampWidth))
        );

        if (!d.firstStampCombed && d.stampNodeId && dist > 0.025) {
          const dragDir = normalize3([dx, dy, dz]);
          const nRoot = d.stampNormal ?? hit.normal;
          const rawFlow: Vec3 = [
            dragDir[0] * 0.8 + 0.0,
            dragDir[1] * 0.8 - 0.25,
            dragDir[2] * 0.8 - 0.08,
          ];
          const rDot = dot3(rawFlow, nRoot);
          const flatFlow: Vec3 = [
            rawFlow[0] - nRoot[0] * rDot,
            rawFlow[1] - nRoot[1] * rDot,
            rawFlow[2] - nRoot[2] * rDot,
          ];
          const flow =
            Math.hypot(flatFlow[0], flatFlow[1], flatFlow[2]) > 0.06
              ? normalize3(flatFlow)
              : dragDir;
          const sign = d.stampSign ?? 1;
          combCb(d.stampNodeId, [flow[0] * sign, flow[1], flow[2]]);
          d.firstStampCombed = true;
        }

        if (dist >= stepThreshold) {
          const dragDir = normalize3([dx, dy, dz]);
          const blendedFlow: Vec3 = [
            dragDir[0] * 0.78,
            dragDir[1] * 0.78 - 0.24,
            dragDir[2] * 0.78 - 0.08,
          ];
          const bDot = dot3(blendedFlow, hit.normal);
          const tanFlow: Vec3 = [
            blendedFlow[0] - hit.normal[0] * bDot,
            blendedFlow[1] - hit.normal[1] * bDot,
            blendedFlow[2] - hit.normal[2] * bDot,
          ];
          const worldSweep =
            Math.hypot(tanFlow[0], tanFlow[1], tanFlow[2]) > 0.08
              ? normalize3(tanFlow)
              : dragDir;

          const zone = detectFurZoneAtPoint(hit.point, hit.normal, curCompiled);
          setHoverTargetZone((prev) => (prev === zone ? prev : zone));
          const isHangingZone = zone === 'dewlap' || zone === 'skirt';
          const isCenter = Math.abs(hit.point[0]) < 0.045;
          const useMirror = furMirrorX && !isCenter;
          const sign: 1 | -1 = useMirror && hit.point[0] < 0 ? -1 : 1;

          const newId = stampCb({
            anchorPoint: [hit.point[0] * sign, hit.point[1], hit.point[2]],
            rayDir: [hit.normal[0] * sign, hit.normal[1], hit.normal[2]],
            sweepDir: isHangingZone
              ? [0, -1, 0]
              : [worldSweep[0] * sign, worldSweep[1], worldSweep[2]],
            zone,
            tuftStyle: furTuftStyle,
            mirrorX: useMirror,
            length: furStampScale,
            width: furStampWidth,
            thickness: furStampThickness,
            curve: furStampCurve * sign,
            flare: furStampFlare,
            forks: furStampForks,
            hang: isHangingZone ? true : undefined,
            color: activeFurStampColor,
            skipUndo: true,
          });
          d.stampNodeId = newId;
          d.stampAnchor = [...hit.point];
          d.stampNormal = [...hit.normal];
          d.stampSign = sign;
          d.firstStampCombed = true;
        }
      }
    } else if (d.mode === 'furComb' && d.stampNodeId && d.stampAnchor && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const ray = screenPointToWorldRay(
        e.clientX,
        e.clientY,
        rect,
        invViewProjRef.current
      );
      const { compiled: curCompiled, onCombFurStroke: combCb } = latestRef.current;
      const hit = raymarchSdfSurface(curCompiled.sdfPrims, ray.origin, ray.dir);
      if (hit.hit) {
        const dx = hit.point[0] - d.stampAnchor[0];
        const dy = hit.point[1] - d.stampAnchor[1];
        const dz = hit.point[2] - d.stampAnchor[2];
        const dist = Math.hypot(dx, dy, dz);
        if (dist > 0.028) {
          const rawChord = normalize3([dx, dy, dz]);
          const nRoot = d.stampNormal ?? hit.normal;
          const intoRoot = dot3(rawChord, nRoot);
          let dir: Vec3 = rawChord;
          if (intoRoot < -0.78) {
            const nudged: Vec3 = [
              rawChord[0] - nRoot[0] * (intoRoot + 0.55),
              rawChord[1] - nRoot[1] * (intoRoot + 0.55),
              rawChord[2] - nRoot[2] * (intoRoot + 0.55),
            ];
            dir =
              Math.hypot(nudged[0], nudged[1], nudged[2]) > 0.05
                ? normalize3(nudged)
                : rawChord;
          }
          const sign = d.stampSign ?? 1;
          const canonSweep: Vec3 = [dir[0] * sign, dir[1], dir[2]];
          const baseLen = d.baseLength ?? 1.0;
          const draggedLen = Math.max(
            baseLen * 0.9,
            Math.min(2.2, baseLen * (0.9 + dist * 2.2))
          );
          combCb(d.stampNodeId, canonSweep, Number(draggedLen.toFixed(2)));
        }
      }
    } else if (d.mode === 'placer') {
      performPlacerRaycast(e.clientX, e.clientY);
    } else {
      const dx = e.clientX - d.lastX;
      const dy = e.clientY - d.lastY;
      camRef.current.yaw -= dx * 0.008;
      camRef.current.pitch = Math.max(
        -1.2,
        Math.min(1.25, camRef.current.pitch + dy * 0.008)
      );
    }

    d.lastX = e.clientX;
    d.lastY = e.clientY;
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    camRef.current.distance = Math.max(
      1.8,
      Math.min(9.0, camRef.current.distance + e.deltaY * 0.0028)
    );
  };

  const resetCamera = () => {
    camRef.current = {
      yaw: 0.46,
      pitch: 0.11,
      distance: 3.15,
      target: [0, 0.04, 0.12],
    };
  };

  const totalTris =
    sdfMesh.triangleCount + accMesh.triangleCount + furInstances.totalTris;
  const totalQuads =
    (sdfMesh.quadCount ?? 0) +
    (accMesh.quadCount ?? 0) +
    furInstances.totalQuads;

  return (
    <main
      className={`relative flex-1 h-full overflow-hidden select-none ${
        studioDark ? 'bg-[#30373F]' : 'bg-[#EFE5D4]'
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
          onPointerLeave={() => setHoverTargetZone(null)}
          onContextMenu={(e) => e.preventDefault()}
          onWheel={handleWheel}
          className={`w-full h-full block touch-none ${
            toolMode === 'furStamp' || (toolMode === 'placer' && canPlacerDrag)
              ? 'cursor-crosshair'
              : 'cursor-grab active:cursor-grabbing'
          }`}
        />
      )}

      {/* Top Floating Studio Controls */}
      <div className="absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-3 pointer-events-none z-10">
        <div className="flex flex-col items-start gap-2 pointer-events-auto">
          <div className="flex items-center gap-2">
            {/* Orbit vs Placer Surface Drag vs Fur Stamp */}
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
                Orbit Kamera
              </button>
              <button
                type="button"
                onClick={() => setToolMode('placer')}
                disabled={!canPlacerDrag}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  toolMode === 'placer' && canPlacerDrag
                    ? 'bg-[#E58B49] text-[#141518]'
                    : canPlacerDrag
                      ? 'text-neutral-300 hover:text-white'
                      : 'text-neutral-600 cursor-not-allowed'
                }`}
                title="Seret node terpilih langsung di atas permukaan induk"
              >
                Placer Drag
              </button>
              <button
                type="button"
                onClick={() => setToolMode('furStamp')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  toolMode === 'furStamp'
                    ? 'bg-[#E58B49] text-[#141518]'
                    : 'text-neutral-300 hover:text-white'
                }`}
                title="Lukis atau tempel bulu langsung di permukaan badan"
              >
                Kuas Bulu
              </button>
            </div>

            {/* Undo shortcut button */}
            {canUndo && (
              <button
                type="button"
                onClick={onUndo}
                className="px-2.5 py-1.5 bg-[#18191D]/90 backdrop-blur-sm border border-white/10 rounded-lg text-xs font-medium text-neutral-200 hover:text-white hover:bg-white/10 flex items-center gap-1.5 transition-colors"
                title="Urungkan perubahan terakhir (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5 text-[#E58B49]" />
                <span>Undo</span>
              </button>
            )}
          </div>

          {/* Fur Brush Palette Bar */}
          {toolMode === 'furStamp' && (() => {
            const pendingId = buildBrushPresetIdentity(brushPresetNameInput);
            const willOverwrite =
              Boolean(pendingId.fileName) &&
              brushPresets.some((p) => p.fileName === pendingId.fileName);

            return (
            <div className="flex flex-col gap-1.5 p-2 bg-[#18191D]/94 backdrop-blur-sm border border-[#E58B49]/35 rounded-lg shadow-lg max-w-[820px]">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-0.5 bg-black/30 p-0.5 rounded border border-white/8">
                  <button
                    type="button"
                    onClick={() => setFurPaintMode('brush')}
                    className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                      furPaintMode === 'brush'
                        ? 'bg-[#E58B49] text-[#141518]'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                    title="Seret di kulit untuk melukis deretan bulu mengikuti arah kuas"
                  >
                    Kuas
                  </button>
                  <button
                    type="button"
                    onClick={() => setFurPaintMode('single')}
                    className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                      furPaintMode === 'single'
                        ? 'bg-[#E58B49] text-[#141518]'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                    title="Klik & tarik untuk menempel 1 jumbai lalu mengatur arah & panjangnya"
                  >
                    1x Sisir
                  </button>
                </div>

                <div className="flex items-center gap-0.5 bg-black/30 p-0.5 rounded border border-white/8">
                  {(
                    [
                      { id: 'short', label: 'Pendek' },
                      { id: 'long', label: 'Panjang' },
                      { id: 'spiky', label: 'Runcing' },
                      { id: 'curly', label: 'Ikal' },
                      { id: 'fluffy', label: 'Gembul' },
                    ] as { id: FurTuftStyle; label: string }[]
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setFurTuftStyle(st.id);
                        setFurStampFlare(defaultFlareForStyle(st.id));
                      }}
                      className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                        furTuftStyle === st.id
                          ? 'bg-[#E58B49] text-[#141518]'
                          : 'text-neutral-300 hover:text-white'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-1 bg-black/30 px-1.5 py-0.5 rounded border border-white/10">
                  <span className="text-[10px] text-neutral-400 whitespace-nowrap">
                    Helai
                  </span>
                  <select
                    value={furStampForks}
                    onChange={(e) =>
                      setFurStampForks(Number(e.target.value) as 1 | 2 | 3 | 4)
                    }
                    className="bg-[#212329] text-[11px] font-medium text-neutral-100 rounded px-1.5 py-0.5 border border-white/10 focus:outline-none focus:border-[#E58B49] cursor-pointer"
                    title="Jumlah helai per cap jumbai (1 = hemat tris)"
                    aria-label="Jumlah helai kuas bulu"
                  >
                    <option value={1}>1 Helai</option>
                    <option value={2}>2 Helai</option>
                    <option value={3}>3 Helai</option>
                    <option value={4}>4 Helai</option>
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => setFurMirrorX((v) => !v)}
                  className={`px-2 py-1 text-[11px] font-medium rounded border flex items-center gap-1 transition-colors whitespace-nowrap ${
                    furMirrorX
                      ? 'bg-[#E58B49]/20 border-[#E58B49]/60 text-[#F4B684]'
                      : 'bg-white/4 border-white/10 text-neutral-400 hover:text-white'
                  }`}
                  title="Mirror otomatis kiri-kanan saat menempel bulu"
                >
                  <FlipHorizontal2 className="w-3 h-3" />
                  <span>Mirror</span>
                </button>

                <input
                  type="color"
                  value={activeFurStampColor}
                  onChange={(e) => setFurCustomColor(e.target.value)}
                  className="w-5 h-5 rounded bg-transparent border border-white/15 cursor-pointer"
                  title="Warna kuas bulu"
                  aria-label="Warna kuas bulu"
                />

                {selectedNode?.role === 'furStroke' && selectedNode.furStrokeParams?.manual && (
                  <button
                    type="button"
                    onClick={() => onDeleteSelected(selectedNode.id)}
                    className="px-2 py-1 text-[11px] font-medium rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-200 flex items-center gap-1 transition-colors whitespace-nowrap"
                    title="Hapus jumbai manual terpilih"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Hapus</span>
                  </button>
                )}

                {hoverTargetZone && (() => {
                  const zoneTextMap: Record<FurZone, string> = {
                    bangs: 'Jambul',
                    crown: 'Mahkota',
                    head: 'Kepala',
                    neck: 'Leher',
                    dewlap: 'Bulu Dada (Ngegantung)',
                    body: 'Badan',
                    hump: 'Punuk',
                    skirt: 'Bulu Rok (Ngegantung)',
                    legFront: 'Kaki Depan',
                    legBack: 'Kaki Belakang',
                  };
                  const isHangingTarget =
                    hoverTargetZone === 'dewlap' || hoverTargetZone === 'skirt';
                  return (
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap ${
                        isHangingTarget
                          ? 'bg-emerald-500/18 border-emerald-400/45 text-emerald-200'
                          : 'bg-white/6 border-white/12 text-neutral-300'
                      }`}
                    >
                      Incar: {zoneTextMap[hoverTargetZone]}
                    </span>
                  );
                })()}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 border-t border-white/8">
                <label className="flex items-center gap-1.5">
                  <span className="text-[10px] text-neutral-400 whitespace-nowrap">Panjang</span>
                  <input
                    type="range"
                    min={0.4}
                    max={2.4}
                    step={0.05}
                    value={furStampScale}
                    onChange={(e) => setFurStampScale(parseFloat(e.target.value))}
                    className="w-16 studio-slider"
                  />
                  <span className="text-[10px] font-mono-tabular text-neutral-300 w-7">
                    {furStampScale.toFixed(2)}
                  </span>
                </label>

                <label className="flex items-center gap-1.5">
                  <span className="text-[10px] text-neutral-400 whitespace-nowrap">Lebar</span>
                  <input
                    type="range"
                    min={0.4}
                    max={2.0}
                    step={0.05}
                    value={furStampWidth}
                    onChange={(e) => setFurStampWidth(parseFloat(e.target.value))}
                    className="w-16 studio-slider"
                  />
                  <span className="text-[10px] font-mono-tabular text-neutral-300 w-7">
                    {furStampWidth.toFixed(2)}
                  </span>
                </label>

                <label className="flex items-center gap-1.5">
                  <span className="text-[10px] text-neutral-400 whitespace-nowrap">Tebal</span>
                  <input
                    type="range"
                    min={0.35}
                    max={1.8}
                    step={0.05}
                    value={furStampThickness}
                    onChange={(e) => setFurStampThickness(parseFloat(e.target.value))}
                    className="w-16 studio-slider"
                  />
                  <span className="text-[10px] font-mono-tabular text-neutral-300 w-7">
                    {furStampThickness.toFixed(2)}
                  </span>
                </label>

                <label className="flex items-center gap-1.5">
                  <span className="text-[10px] text-neutral-400 whitespace-nowrap">Lengkung</span>
                  <input
                    type="range"
                    min={-0.6}
                    max={0.6}
                    step={0.02}
                    value={furStampCurve}
                    onChange={(e) => setFurStampCurve(parseFloat(e.target.value))}
                    className="w-16 studio-slider"
                  />
                  <span className="text-[10px] font-mono-tabular text-neutral-300 w-8">
                    {furStampCurve >= 0 ? `+${furStampCurve.toFixed(2)}` : furStampCurve.toFixed(2)}
                  </span>
                </label>

                <label className="flex items-center gap-1.5">
                  <span className="text-[10px] text-neutral-400 whitespace-nowrap">Mekar</span>
                  <input
                    type="range"
                    min={0.0}
                    max={0.08}
                    step={0.002}
                    value={furStampFlare}
                    onChange={(e) => setFurStampFlare(parseFloat(e.target.value))}
                    className="w-16 studio-slider"
                  />
                  <span className="text-[10px] font-mono-tabular text-neutral-300 w-9">
                    {furStampFlare.toFixed(3)}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setFurStampForks(1);
                    setFurStampScale(1.0);
                    setFurStampWidth(1.0);
                    setFurStampThickness(1.0);
                    setFurStampCurve(0.0);
                    setFurStampFlare(defaultFlareForStyle(furTuftStyle));
                    setFurCustomColor(null);
                  }}
                  className="px-1.5 py-0.5 text-[10px] text-neutral-400 hover:text-white bg-white/4 hover:bg-white/10 rounded border border-white/8 flex items-center gap-1 transition-colors"
                  title="Reset setelan ukuran, helai & bentuk kuas bulu"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Reset</span>
                </button>
              </div>

              {/* Row 3: Preset Kuas (Load & Save modekuas_<nama>.json) */}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/8">
                <div className="flex items-center gap-1.5">
                  <FolderOpen className="w-3 h-3 text-[#E58B49] shrink-0" />
                  <span className="text-[10px] text-neutral-400 whitespace-nowrap">
                    Preset
                  </span>
                  <select
                    value={selectedBrushPresetFile}
                    onChange={(e) => handleLoadBrushPresetByFile(e.target.value)}
                    className="bg-[#212329] text-[11px] text-neutral-100 rounded px-2 py-1 border border-white/10 focus:outline-none focus:border-[#E58B49] max-w-[210px] cursor-pointer"
                    title="Pilih preset untuk langsung memuat semua setelan kuas bulu"
                    aria-label="Load preset kuas bulu"
                  >
                    <option value="">
                      {brushPresets.length > 0
                        ? '-- Load Preset Kuas --'
                        : '-- Belum Ada Preset --'}
                    </option>
                    {brushPresets.map((p) => (
                      <option key={p.fileName} value={p.fileName}>
                        {p.name} ({p.fileName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    ref={brushNameInputRef}
                    type="text"
                    value={brushPresetNameInput}
                    onChange={(e) => setBrushPresetNameInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveBrushPreset();
                      }
                    }}
                    placeholder="Namai preset (wajib)..."
                    className="bg-[#212329] text-[11px] text-neutral-100 placeholder-neutral-500 rounded px-2 py-1 border border-white/10 focus:outline-none focus:border-[#E58B49] w-40"
                    aria-label="Nama preset kuas bulu"
                  />
                  <button
                    type="button"
                    onClick={handleSaveBrushPreset}
                    disabled={savingBrushPreset}
                    className={`px-2 py-1 text-[11px] font-medium rounded border flex items-center gap-1 transition-colors whitespace-nowrap ${
                      willOverwrite
                        ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/50 text-amber-200'
                        : 'bg-[#E58B49]/20 hover:bg-[#E58B49]/30 border-[#E58B49]/50 text-[#F4B684]'
                    } disabled:opacity-50`}
                    title={
                      pendingId.fileName
                        ? willOverwrite
                          ? `Simpan & timpa ${pendingId.fileName}`
                          : `Simpan sebagai ${pendingId.fileName}`
                        : 'Isi nama preset dulu untuk menyimpan ke modekuas_<nama>.json'
                    }
                  >
                    <Save className="w-3 h-3" />
                    <span>{savingBrushPreset ? 'Menyimpan...' : willOverwrite ? 'Timpa' : 'Simpan'}</span>
                  </button>
                </div>

                {pendingId.fileName && !brushPresetStatus && (
                  <span className="text-[10px] font-mono-tabular text-neutral-500 truncate max-w-[190px]">
                    → {pendingId.fileName}
                  </span>
                )}

                {brushPresetStatus && (
                  <span
                    className={`text-[10px] font-medium whitespace-nowrap ${
                      brushPresetStatus.kind === 'err'
                        ? 'text-rose-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {brushPresetStatus.text}
                  </span>
                )}
              </div>
            </div>
            );
          })()}
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Shading Mode */}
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
          {/* SDF Quad Mesh Resolution & Retopo */}
          <div className="flex items-center gap-1 p-1 bg-[#18191D]/90 backdrop-blur-sm border border-white/10 rounded-lg">
            <button
              type="button"
              onClick={() => onChangeResolution(36)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap font-mono-tabular ${
                resolution === 36
                  ? 'bg-white/15 text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              36³ Quad
            </button>
            <button
              type="button"
              onClick={() => onChangeResolution(56)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap font-mono-tabular ${
                resolution === 56
                  ? 'bg-white/15 text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              56³ Halus
            </button>
            <span className="h-3.5 w-px bg-white/10 mx-0.5" />
            <button
              type="button"
              onClick={onToggleRetopo}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                retopo
                  ? 'bg-[#E58B49] text-[#141518]'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="Polychord Quad Decimation: kurangi tris/quad di area datar sambil tetap 100% full quad & simetris"
            >
              Retopo
            </button>
          </div>

          {/* Studio Backdrop Toggle */}
          <div className="flex items-center gap-1 p-1 bg-[#18191D]/90 backdrop-blur-sm border border-white/10 rounded-lg">
            <button
              type="button"
              onClick={() => setStudioDark(true)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                studioDark
                  ? 'bg-white/15 text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Gelap
            </button>
            <button
              type="button"
              onClick={() => setStudioDark(false)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                !studioDark
                  ? 'bg-white/15 text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Terang
            </button>
          </div>

          <button
            type="button"
            onClick={resetCamera}
            className="p-2 bg-[#18191D]/90 backdrop-blur-sm border border-white/10 rounded-lg text-neutral-300 hover:text-white transition-colors"
            title="Reset Kamera"
            aria-label="Reset Kamera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Floating Animation Dock + Helper Bar */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 max-w-[calc(100%-2rem)] z-10 pointer-events-none">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 p-1 bg-[#18191D]/92 backdrop-blur-sm border border-white/10 rounded-lg shadow-lg">
          <button
            type="button"
            onClick={() => onChangeAnimMode('off')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
              animMode === 'off' && toolMode !== 'placer'
                ? 'bg-[#E58B49] text-[#141518]'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            Pose
          </button>

          {(
            [
              {
                group: 'Gerak',
                items: [
                  { id: 'idle', label: 'Idle' },
                  { id: 'walk', label: 'Walk' },
                  { id: 'run', label: 'Run' },
                  { id: 'jump', label: 'Jump' },
                ],
              },
              {
                group: 'Emosi',
                items: [
                  { id: 'eat', label: 'Eat' },
                  { id: 'moo', label: 'Moo' },
                  { id: 'sleep', label: 'Sleep' },
                  { id: 'happy', label: 'Senang' },
                  { id: 'refuse', label: 'Nolak' },
                ],
              },
              {
                group: 'Aksi',
                items: [
                  { id: 'attack', label: 'Seruduk' },
                  { id: 'hit', label: 'Hit' },
                  { id: 'faint', label: 'Pingsan' },
                ],
              },
            ] as {
              group: string;
              items: { id: AnimationMode; label: string }[];
            }[]
          ).map((section) => (
            <div
              key={section.group}
              className="flex items-center gap-0.5 pl-1.5 ml-0.5 border-l border-white/10"
            >
              <span className="text-[10px] uppercase tracking-wider text-neutral-500 px-1 select-none">
                {section.group}
              </span>
              {section.items.map((anim) => {
                const active = animMode === anim.id && toolMode !== 'placer';
                return (
                  <button
                    key={anim.id}
                    type="button"
                    onClick={() => {
                      if (anim.id === 'faint' && animMode === 'faint') {
                        animStateRef.current.faintTime = 0;
                      }
                      onChangeAnimMode(anim.id);
                      if (toolMode === 'placer') {
                        setToolMode('orbit');
                      }
                    }}
                    className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#E58B49] text-[#141518]'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    {anim.label}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="px-3.5 py-1 rounded-lg bg-[#18191D]/85 backdrop-blur-sm border border-white/10 text-[11px] text-neutral-200 flex items-center gap-3 whitespace-nowrap">
          {toolMode === 'furStamp' ? (
            <>
              <span>
                {furPaintMode === 'brush'
                  ? 'Klik / Geser: Lukis Bulu'
                  : 'Klik+Geser: Tempel & Arahkan'}
              </span>
              <span aria-hidden="true" className="text-neutral-500">·</span>
              <span>Alt+Klik: Hapus</span>
              <span aria-hidden="true" className="text-neutral-500">·</span>
              <span>Klik Kanan: Putar Kamera</span>
            </>
          ) : (
            <>
              <span>Drag: Orbit</span>
              <span aria-hidden="true" className="text-neutral-500">·</span>
              <span>Scroll: Zoom</span>
              <span aria-hidden="true" className="text-neutral-500">·</span>
              <span>Shift + Drag / Placer Drag: Tempel ke Permukaan Induk</span>
            </>
          )}
          <span aria-hidden="true" className="text-neutral-500">·</span>
          <span className="font-mono-tabular text-neutral-400">
            {totalQuads.toLocaleString()} quads · {totalTris.toLocaleString()} tris
          </span>
        </div>
      </div>
    </main>
  );
};
