import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  evaluateAnimalAnimation,
  extractAnimalRigFromPrims,
  MAX_BONES,
} from '../engine/animation';
import {
  mat4Identity,
  normalize3,
  transformDir,
  transformPoint,
} from '../engine/math';
import {
  getTargetSdfPrimsForNode,
  raymarchSdfSurface,
  screenPointToWorldRay,
  worldHitToParentLocal,
  type CompiledScene,
} from '../engine/sdf';
import { type FurInstanceBuffers } from '../engine/furBuilder';
import { type GeneratedMesh } from '../engine/marchingCubes';
import { WebGL2AnimalRenderer } from '../engine/webgl2Renderer';
import type { AnimalNode, AnimationMode, ShadingMode, Vec3 } from '../types/animal';

interface ViewportCanvasProps {
  compiled: CompiledScene;
  sdfMesh: GeneratedMesh;
  accMesh: GeneratedMesh;
  furInstances: FurInstanceBuffers;
  selectedNode: AnimalNode | null;
  shading: ShadingMode;
  animMode: AnimationMode;
  resolution: number;
  retopo: boolean;
  onChangeShading: (mode: ShadingMode) => void;
  onChangeAnimMode: (mode: AnimationMode) => void;
  onChangeResolution: (res: number) => void;
  onToggleRetopo: () => void;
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
  selectedNode,
  shading,
  animMode,
  resolution,
  retopo,
  onChangeShading,
  onChangeAnimMode,
  onChangeResolution,
  onToggleRetopo,
  onPlacerMove,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<WebGL2AnimalRenderer | null>(null);
  const [contextError, setContextError] = useState<string | null>(null);
  const [toolMode, setToolMode] = useState<'orbit' | 'placer'>('orbit');
  const [studioDark, setStudioDark] = useState<boolean>(true);
  const toolModeRef = useRef<'orbit' | 'placer'>('orbit');
  toolModeRef.current = toolMode;
  const studioDarkRef = useRef<boolean>(true);
  studioDarkRef.current = studioDark;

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
    mode: 'orbit' | 'placer';
    lastX: number;
    lastY: number;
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
  });
  latestRef.current = {
    compiled,
    rig,
    shading,
    animMode,
    selectedNode,
    onPlacerMove,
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

  // Upload updated instanced fur buffers
  useEffect(() => {
    if (!rendererRef.current) return;
    rendererRef.current.updateFurInstances(
      furInstances,
      compiled.furCoat.params.swayAmount
    );
  }, [furInstances, compiled.furCoat.params.swayAmount]);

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
    selectedNode.id !== 'body' &&
    selectedNode.shape !== 'stripes';

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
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
    if (!d.active) return;

    if (d.mode === 'placer') {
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
          onWheel={handleWheel}
          className={`w-full h-full block touch-none ${
            toolMode === 'placer' && canPlacerDrag
              ? 'cursor-crosshair'
              : 'cursor-grab active:cursor-grabbing'
          }`}
        />
      )}

      {/* Top Floating Studio Controls */}
      <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 pointer-events-none z-10">
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Orbit vs Placer Surface Drag */}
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
          </div>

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
          <span>Drag: Orbit</span>
          <span aria-hidden="true" className="text-neutral-500">·</span>
          <span>Scroll: Zoom</span>
          <span aria-hidden="true" className="text-neutral-500">·</span>
          <span>Shift + Drag / Placer Drag: Tempel ke Permukaan Induk</span>
          <span aria-hidden="true" className="text-neutral-500">·</span>
          <span className="font-mono-tabular text-neutral-400">
            {totalQuads.toLocaleString()} quads · {totalTris.toLocaleString()} tris
          </span>
        </div>
      </div>
    </main>
  );
};
