import type { CompiledSdfPrim } from './sdf';

export const NATIVE_GL_BASE_URL = 'http://127.0.0.1:39420';

export interface NativeGlStatus {
  available: boolean;
  engine: 'js' | 'cpp-opengl43' | 'cpp-cpu-baseline';
  computeShader: boolean;
  gpu: string;
  glVersion: string;
  storageDir: string;
}

const DEFAULT_STATUS: NativeGlStatus = {
  available: false,
  engine: 'js',
  computeShader: false,
  gpu: '',
  glVersion: '',
  storageDir: '',
};

let cachedStatus: NativeGlStatus = { ...DEFAULT_STATUS };
let probeStarted = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const cb of listeners) {
    cb();
  }
}

export function getNativeGlStatus(): NativeGlStatus {
  return cachedStatus;
}

export function subscribeNativeGlStatus(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function shapeToCode(shape: CompiledSdfPrim['shape']): number {
  switch (shape) {
    case 'pearBody':
      return 1;
    case 'taperedCapsule':
      return 2;
    case 'roundBox':
      return 3;
    case 'smileArc':
      return 4;
    case 'ellipsoid':
    default:
      return 0;
  }
}

function opToCode(op: CompiledSdfPrim['op']): number {
  switch (op) {
    case 'union':
      return 1;
    case 'smoothSubtract':
      return 2;
    case 'smoothUnion':
    default:
      return 0;
  }
}

const FLOATS_PER_PRIM = 40; // 160 bytes (matches GpuSdfPrim in whimsy_gl_engine.cpp)

function writePrimsToFloat32(
  prims: CompiledSdfPrim[],
  target: Float32Array,
  floatOffset: number
): void {
  for (let i = 0; i < prims.length; i++) {
    const p = prims[i];
    const o = floatOffset + i * FLOATS_PER_PRIM;
    target.set(p.invMatrix, o);
    target[o + 16] = p.scale[0];
    target[o + 17] = p.scale[1];
    target[o + 18] = p.scale[2];
    target[o + 19] = shapeToCode(p.shape);

    target[o + 20] = p.worldPos[0];
    target[o + 21] = p.worldPos[1];
    target[o + 22] = p.worldPos[2];
    target[o + 23] = opToCode(p.op);

    target[o + 24] = p.color[0];
    target[o + 25] = p.color[1];
    target[o + 26] = p.color[2];
    target[o + 27] = p.blend;

    target[o + 28] = p.taper;
    target[o + 29] = p.bend;
    target[o + 30] = p.roughness;
    target[o + 31] = p.boundRadius;

    const bc = p.bodyCurve;
    if (bc) {
      target[o + 32] = bc.midCurve;
      target[o + 33] = bc.midPos ?? 0.5;
      target[o + 34] = bc.backCurve;
      target[o + 35] = bc.backPos ?? 0.5;
      target[o + 36] = bc.bellyCurve;
      target[o + 37] = bc.bellyPos ?? 0.5;
      target[o + 38] = 1;
    } else {
      target[o + 32] = 0;
      target[o + 33] = 0.5;
      target[o + 34] = 0;
      target[o + 35] = 0.5;
      target[o + 36] = 0;
      target[o + 37] = 0.5;
      target[o + 38] = 0;
    }
    target[o + 39] = 0;
  }
}

export async function probeNativeGlEngine(timeoutMs = 350): Promise<NativeGlStatus> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return cachedStatus;
  }
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${NATIVE_GL_BASE_URL}/health`, {
      method: 'GET',
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      ok?: boolean;
      engine?: 'cpp-opengl43' | 'cpp-cpu-baseline';
      computeShader?: boolean;
      gpu?: string;
      glVersion?: string;
      storageDir?: string;
    };
    if (data.ok) {
      const next: NativeGlStatus = {
        available: true,
        engine: data.engine === 'cpp-opengl43' ? 'cpp-opengl43' : 'cpp-cpu-baseline',
        computeShader: Boolean(data.computeShader),
        gpu: data.gpu ?? '',
        glVersion: data.glVersion ?? '',
        storageDir: data.storageDir ?? '',
      };
      const changed =
        cachedStatus.available !== next.available ||
        cachedStatus.engine !== next.engine ||
        cachedStatus.gpu !== next.gpu ||
        cachedStatus.storageDir !== next.storageDir;
      cachedStatus = next;
      if (changed) notifyListeners();
      return cachedStatus;
    }
  } catch {
    if (cachedStatus.available) {
      cachedStatus = { ...DEFAULT_STATUS };
      notifyListeners();
    }
  } finally {
    window.clearTimeout(timer);
  }
  return cachedStatus;
}

export function startNativeGlDiscovery(): void {
  if (probeStarted || typeof window === 'undefined') return;
  probeStarted = true;
  // Probe immediately, then gently retry twice in case Tauri sidecar is still binding its port
  void probeNativeGlEngine(350).then((st) => {
    if (st.available) return;
    window.setTimeout(() => {
      if (cachedStatus.available) return;
      void probeNativeGlEngine(450).then((st2) => {
        if (st2.available) return;
        window.setTimeout(() => {
          if (!cachedStatus.available) {
            void probeNativeGlEngine(500);
          }
        }, 1200);
      });
    }, 500);
  });
}

export async function openNativeStorageFolder(): Promise<string | null> {
  try {
    const res = await fetch(`${NATIVE_GL_BASE_URL}/storage/open-folder`, {
      method: 'POST',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; storageDir?: string };
    return data.ok ? data.storageDir ?? null : null;
  } catch {
    return null;
  }
}

export async function evalSdfGridNativeGl(
  prims: CompiledSdfPrim[],
  originX: number,
  originY: number,
  originZ: number,
  voxelSize: number,
  sx: number,
  sy: number,
  sz: number,
  signal?: AbortSignal
): Promise<Float32Array | null> {
  if (!cachedStatus.available || prims.length === 0) return null;

  const primFloats = prims.length * FLOATS_PER_PRIM;
  const buf = new ArrayBuffer(32 + primFloats * 4);
  const f32 = new Float32Array(buf);
  const u32 = new Uint32Array(buf);

  f32[0] = originX;
  f32[1] = originY;
  f32[2] = originZ;
  f32[3] = voxelSize;
  u32[4] = sx;
  u32[5] = sy;
  u32[6] = sz;
  u32[7] = prims.length;

  writePrimsToFloat32(prims, f32, 8);

  try {
    const res = await fetch(`${NATIVE_GL_BASE_URL}/eval-sdf-grid`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: buf,
      signal,
    });
    if (!res.ok) return null;
    const raw = await res.arrayBuffer();
    if (raw.byteLength !== sx * sy * sz * 4) return null;
    return new Float32Array(raw);
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') return null;
    cachedStatus = { ...DEFAULT_STATUS };
    notifyListeners();
    return null;
  }
}

export async function evalSdfSamplesNativeGl(
  prims: CompiledSdfPrim[],
  points: Float32Array,
  pointCount: number,
  gradEps: number,
  maxSnap: number,
  doSnap: boolean,
  isXSym: boolean,
  centerTol: number,
  signal?: AbortSignal
): Promise<Float32Array | null> {
  if (!cachedStatus.available || prims.length === 0 || pointCount === 0) return null;

  const ptsFloats = pointCount * 3;
  const primFloats = prims.length * FLOATS_PER_PRIM;
  const buf = new ArrayBuffer(32 + (ptsFloats + primFloats) * 4);
  const f32 = new Float32Array(buf);
  const u32 = new Uint32Array(buf);

  f32[0] = gradEps;
  f32[1] = maxSnap;
  f32[2] = centerTol;
  f32[3] = 0;

  u32[4] = pointCount;
  u32[5] = prims.length;
  u32[6] = (doSnap ? 1 : 0) | (isXSym ? 2 : 0);
  u32[7] = 0;

  f32.set(points.subarray(0, ptsFloats), 8);
  writePrimsToFloat32(prims, f32, 8 + ptsFloats);

  try {
    const res = await fetch(`${NATIVE_GL_BASE_URL}/eval-sdf-samples`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: buf,
      signal,
    });
    if (!res.ok) return null;
    const raw = await res.arrayBuffer();
    if (raw.byteLength !== pointCount * 10 * 4) return null;
    return new Float32Array(raw);
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') return null;
    cachedStatus = { ...DEFAULT_STATUS };
    notifyListeners();
    return null;
  }
}
