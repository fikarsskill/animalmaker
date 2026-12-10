import {
  computePointSkinWeights,
  extractAnimalRigFromPrims,
  getFacialTuckDepth,
  type AnimalRig,
} from './animation';
import { cross3, dot3, normalize3, transformDir, transformPoint } from './math';
import {
  BONE_BODY,
  BONE_EYE_L,
  BONE_HAPPY_L,
  BONE_HAPPY_R,
  BONE_HEAD,
  BONE_NECK,
  BONE_REFUSE_L,
  BONE_REFUSE_R,
  evaluateSdfDistance,
  evaluateSdfNormal,
  getTargetSdfPrimsForNode,
  type CompiledAccessory,
  type CompiledScene,
  type CompiledSdfPrim,
} from './sdf';
import {
  appendBakedFurObjLines,
  type FurMeshBuffers,
} from './furBuilder';
import type { GeneratedMesh } from './marchingCubes';
import type { EarStyle, HairCrestStyle, HoofStyle, TailStyle, Vec3 } from '../types/animal';

interface RawMeshData {
  positions: number[];
  normals: number[];
  colors: number[];
  roughness: number[];
  centers?: number[];
  pendantStart?: number;
  /** Vertex-index pairs in `positions/3` for clean quad-only wireframe lines */
  wirePairs: number[];
  /** 4 indices per face (4th is -1 for triangle caps) for clean quad OBJ export */
  quadFaces: number[];
}

function createEmptyRaw(): RawMeshData {
  return {
    positions: [],
    normals: [],
    colors: [],
    roughness: [],
    wirePairs: [],
    quadFaces: [],
  };
}

/**
 * Emits a clean CCW quad (p0, p1, p2, p3) split into 2 GPU triangles along shortest diagonal
 * while keeping quad-only perimeter wireframe edges and true 4-gon OBJ faces.
 */
function pushQuad(
  mesh: RawMeshData,
  p0: Vec3,
  p1: Vec3,
  p2: Vec3,
  p3: Vec3,
  n0: Vec3,
  n1: Vec3,
  n2: Vec3,
  n3: Vec3,
  c: Vec3,
  rough: number,
  c0?: Vec3,
  c1?: Vec3,
  c2?: Vec3,
  c3?: Vec3
) {
  const base = mesh.positions.length / 3;
  // Emit two GPU triangles (0,1,2) and (0,2,3)
  mesh.positions.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
  mesh.normals.push(...n0, ...n1, ...n2, ...n0, ...n2, ...n3);
  mesh.colors.push(...c, ...c, ...c, ...c, ...c, ...c);
  mesh.roughness.push(rough, rough, rough, rough, rough, rough);
  if (mesh.centers && c0 && c1 && c2 && c3) {
    mesh.centers.push(...c0, ...c1, ...c2, ...c0, ...c2, ...c3);
  }
  // Quad perimeter edges only (no diagonal line!)
  mesh.wirePairs.push(
    base, base + 1,
    base + 1, base + 2,
    base + 2, base + 5,
    base + 5, base
  );
  // True quad face indices for OBJ export
  mesh.quadFaces.push(base, base + 1, base + 2, base + 5);
}

function pushQuadColored(
  mesh: RawMeshData,
  p0: Vec3,
  p1: Vec3,
  p2: Vec3,
  p3: Vec3,
  n0: Vec3,
  n1: Vec3,
  n2: Vec3,
  n3: Vec3,
  c0: Vec3,
  c1: Vec3,
  c2: Vec3,
  c3: Vec3,
  r0: number,
  r1: number,
  r2: number,
  r3: number
) {
  const base = mesh.positions.length / 3;
  mesh.positions.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
  mesh.normals.push(...n0, ...n1, ...n2, ...n0, ...n2, ...n3);
  mesh.colors.push(...c0, ...c1, ...c2, ...c0, ...c2, ...c3);
  mesh.roughness.push(r0, r1, r2, r0, r2, r3);
  mesh.wirePairs.push(
    base, base + 1,
    base + 1, base + 2,
    base + 2, base + 5,
    base + 5, base
  );
  mesh.quadFaces.push(base, base + 1, base + 2, base + 5);
}

function pushRingQuadCap(
  mesh: RawMeshData,
  ring: { p: Vec3; n: Vec3 }[],
  c: Vec3,
  rough: number,
  reverse: boolean,
  overrideNormal?: Vec3
) {
  const n = ring.length;
  if (n < 4) return;
  const get = (idx: number) => {
    const v = ring[reverse ? (n - idx) % n : idx % n];
    return { p: v.p, n: overrideNormal ?? v.n };
  };
  const half = Math.floor(n / 2);
  for (let k = 0; k < half - 1; k++) {
    const i0 = k === 0 ? 0 : n - k;
    const i1 = k + 1;
    const i2 = k + 2;
    const i3 = n - 1 - k;
    const v0 = get(i0);
    const v1 = get(i1);
    const v2 = get(i2);
    const v3 = get(i3);
    pushQuad(mesh, v0.p, v1.p, v2.p, v3.p, v0.n, v1.n, v2.n, v3.n, c, rough);
  }
}

function pushRingQuadCapColored(
  mesh: RawMeshData,
  ring: { p: Vec3; n: Vec3; c: Vec3; r: number }[],
  reverse: boolean,
  overrideNormal?: Vec3
) {
  const n = ring.length;
  if (n < 4) return;
  const get = (idx: number) => {
    const v = ring[reverse ? (n - idx) % n : idx % n];
    return { p: v.p, n: overrideNormal ?? v.n, c: v.c, r: v.r };
  };
  const half = Math.floor(n / 2);
  for (let k = 0; k < half - 1; k++) {
    const i0 = k === 0 ? 0 : n - k;
    const i1 = k + 1;
    const i2 = k + 2;
    const i3 = n - 1 - k;
    const v0 = get(i0);
    const v1 = get(i1);
    const v2 = get(i2);
    const v3 = get(i3);
    pushQuadColored(
      mesh,
      v0.p, v1.p, v2.p, v3.p,
      v0.n, v1.n, v2.n, v3.n,
      v0.c, v1.c, v2.c, v3.c,
      v0.r, v1.r, v2.r, v3.r
    );
  }
}

function spherifyCubePoint(x: number, y: number, z: number): Vec3 {
  const x2 = x * x;
  const y2 = y * y;
  const z2 = z * z;
  return [
    x * Math.sqrt(Math.max(0, 1 - y2 * 0.5 - z2 * 0.5 + (y2 * z2) / 3)),
    y * Math.sqrt(Math.max(0, 1 - z2 * 0.5 - x2 * 0.5 + (z2 * x2) / 3)),
    z * Math.sqrt(Math.max(0, 1 - x2 * 0.5 - y2 * 0.5 + (x2 * y2) / 3)),
  ];
}

const CUBE_FACES: { n: Vec3; u: Vec3; v: Vec3 }[] = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
];

function appendSphere(
  mesh: RawMeshData,
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number,
  c: Vec3,
  rough: number,
  _rings = 6,
  segs = 10
) {
  const sub = Math.max(2, Math.min(4, Math.round(segs / 3)));
  for (const face of CUBE_FACES) {
    const pt = (u: number, v: number): { p: Vec3; n: Vec3 } => {
      const cu = u * 2 - 1;
      const cv = v * 2 - 1;
      const x = face.n[0] + face.u[0] * cu + face.v[0] * cv;
      const y = face.n[1] + face.u[1] * cu + face.v[1] * cv;
      const z = face.n[2] + face.u[2] * cu + face.v[2] * cv;
      const [sx, sy, sz] = spherifyCubePoint(x, y, z);
      return {
        p: [cx + sx * rx, cy + sy * ry, cz + sz * rz],
        n: normalize3([sx / rx, sy / ry, sz / rz]),
      };
    };

    for (let i = 0; i < sub; i++) {
      const u0 = i / sub;
      const u1 = (i + 1) / sub;
      for (let j = 0; j < sub; j++) {
        const v0 = j / sub;
        const v1 = (j + 1) / sub;
        const a = pt(u0, v0);
        const b = pt(u1, v0);
        const d = pt(u1, v1);
        const e = pt(u0, v1);
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, c, rough);
      }
    }
  }
}

function appendHemisphere(
  mesh: RawMeshData,
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number,
  c: Vec3,
  rough: number,
  _rings = 5,
  segs = 12
) {
  const sub = Math.max(2, Math.min(4, Math.round(segs / 3)));
  const halfSub = Math.max(2, Math.ceil(sub / 2));

  // Top +Y face
  const topFace = CUBE_FACES[2];
  for (let i = 0; i < sub; i++) {
    const u0 = i / sub;
    const u1 = (i + 1) / sub;
    for (let j = 0; j < sub; j++) {
      const v0 = j / sub;
      const v1 = (j + 1) / sub;
      const pt = (u: number, v: number): { p: Vec3; n: Vec3 } => {
        const cu = u * 2 - 1;
        const cv = v * 2 - 1;
        const [sx, sy, sz] = spherifyCubePoint(
          topFace.n[0] + topFace.u[0] * cu + topFace.v[0] * cv,
          topFace.n[1] + topFace.u[1] * cu + topFace.v[1] * cv,
          topFace.n[2] + topFace.u[2] * cu + topFace.v[2] * cv
        );
        return {
          p: [cx + sx * rx, cy + sy * ry, cz + sz * rz],
          n: normalize3([sx / rx, sy / ry, sz / rz]),
        };
      };
      const a = pt(u0, v0);
      const b = pt(u1, v0);
      const d = pt(u1, v1);
      const e = pt(u0, v1);
      pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, c, rough);
    }
  }

  // 4 upper side faces (y in [0..1])
  for (const faceIdx of [0, 1, 4, 5]) {
    const face = CUBE_FACES[faceIdx];
    for (let i = 0; i < sub; i++) {
      const u0 = i / sub;
      const u1 = (i + 1) / sub;
      for (let j = 0; j < halfSub; j++) {
        const v0 = j / halfSub; // 0 -> 1 maps cv from 0 -> +1
        const v1 = (j + 1) / halfSub;
        const pt = (u: number, v: number): { p: Vec3; n: Vec3 } => {
          const cu = u * 2 - 1;
          const cv = v;
          const [sx, sy, sz] = spherifyCubePoint(
            face.n[0] + face.u[0] * cu + face.v[0] * cv,
            face.n[1] + face.u[1] * cu + face.v[1] * cv,
            face.n[2] + face.u[2] * cu + face.v[2] * cv
          );
          return {
            p: [cx + sx * rx, cy + sy * ry, cz + sz * rz],
            n: normalize3([sx / rx, sy / ry, sz / rz]),
          };
        };
        const a = pt(u0, v0);
        const b = pt(u1, v0);
        const d = pt(u1, v1);
        const e = pt(u0, v1);
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, c, rough);
      }
    }
  }

  // Watertight pure-quad flat cut base cap at y = cy (-Y normal)
  const downN: Vec3 = [0, -1, 0];
  for (let i = 0; i < sub; i++) {
    const u0 = i / sub;
    const u1 = (i + 1) / sub;
    for (let j = 0; j < sub; j++) {
      const v0 = j / sub;
      const v1 = (j + 1) / sub;
      const ptBase = (u: number, v: number): Vec3 => {
        const cu = u * 2 - 1;
        const cv = v * 2 - 1;
        const sx = cu * Math.sqrt(Math.max(0, 1 - (cv * cv) * 0.5));
        const sz = cv * Math.sqrt(Math.max(0, 1 - (cu * cu) * 0.5));
        return [cx + sx * rx, cy, cz + sz * rz];
      };
      const a = ptBase(u0, v0);
      const b = ptBase(u1, v0);
      const d = ptBase(u1, v1);
      const e = ptBase(u0, v1);
      pushQuad(mesh, a, b, d, e, downN, downN, downN, downN, c, rough);
    }
  }
}

function appendLatheProfile(
  mesh: RawMeshData,
  profile: { y: number; r: number; xOff?: number; zOff?: number; sx?: number; sz?: number; c?: Vec3 }[],
  c: Vec3,
  rough: number,
  segs = 12
) {
  const rings = profile.length - 1;
  const verts: { p: Vec3; n: Vec3 }[][] = [];

  for (let i = 0; i <= rings; i++) {
    const row: { p: Vec3; n: Vec3 }[] = [];
    const cur = profile[i];
    const prev = profile[Math.max(0, i - 1)];
    const next = profile[Math.min(rings, i + 1)];
    const dy = next.y - prev.y || 0.01;
    const dr = next.r - prev.r;

    for (let j = 0; j < segs; j++) {
      const th = (j / segs) * Math.PI * 2;
      const cos = Math.cos(th);
      const sin = Math.sin(th);
      const sx = cur.sx ?? 1;
      const sz = cur.sz ?? 1;
      const px = (cur.xOff ?? 0) + cos * cur.r * sx;
      const py = cur.y;
      const pz = (cur.zOff ?? 0) + sin * cur.r * sz;
      const nx = cos * dy;
      const ny = -dr;
      const nz = sin * dy;
      row.push({
        p: [px, py, pz],
        n: cur.r < 1e-4 ? [0, i === 0 ? -1 : 1, 0] : normalize3([nx / sx, ny, nz / sz]),
      });
    }
    verts.push(row);
  }

  for (let i = 0; i < rings; i++) {
    const r0 = profile[i].r > 1e-4;
    const r1 = profile[i + 1].r > 1e-4;
    const ringCol = profile[i].c ?? profile[i + 1].c ?? c;
    if (r0 && r1) {
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = verts[i][j];
        const b = verts[i + 1][j];
        const d = verts[i + 1][jn];
        const e = verts[i][jn];
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, ringCol, rough);
      }
    } else if (r0 && !r1) {
      const tipCenter = verts[i + 1][0].p;
      const tipN = verts[i + 1][0].n;
      const capRing = verts[i].map((v) => ({
        p: [
          v.p[0] * 0.25 + tipCenter[0] * 0.75,
          v.p[1] * 0.25 + tipCenter[1] * 0.75,
          v.p[2] * 0.25 + tipCenter[2] * 0.75,
        ] as Vec3,
        n: normalize3([v.n[0] + tipN[0], v.n[1] + tipN[1], v.n[2] + tipN[2]]),
      }));
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = verts[i][j];
        const b = capRing[j];
        const d = capRing[jn];
        const e = verts[i][jn];
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, ringCol, rough);
      }
      pushRingQuadCap(mesh, capRing, ringCol, rough, true, tipN);
    } else if (!r0 && r1) {
      const baseCenter = verts[i][0].p;
      const baseN = verts[i][0].n;
      const capRing = verts[i + 1].map((v) => ({
        p: [
          v.p[0] * 0.25 + baseCenter[0] * 0.75,
          v.p[1] * 0.25 + baseCenter[1] * 0.75,
          v.p[2] * 0.25 + baseCenter[2] * 0.75,
        ] as Vec3,
        n: normalize3([v.n[0] + baseN[0], v.n[1] + baseN[1], v.n[2] + baseN[2]]),
      }));
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = capRing[j];
        const b = verts[i + 1][j];
        const d = verts[i + 1][jn];
        const e = capRing[jn];
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, ringCol, rough);
      }
      pushRingQuadCap(mesh, capRing, ringCol, rough, false, baseN);
    }
  }
}

function appendTaperedBranch(
  mesh: RawMeshData,
  pts: Vec3[],
  radii: number[],
  cols: Vec3[],
  rough: number,
  segs = 10
) {
  const count = pts.length;
  if (count < 2) return;
  const rings: { p: Vec3; n: Vec3 }[][] = [];
  let prevRef: Vec3 = [0, 0, 1];

  for (let i = 0; i < count; i++) {
    const pPrev = pts[Math.max(0, i - 1)];
    const pNext = pts[Math.min(count - 1, i + 1)];
    const tan = normalize3([
      pNext[0] - pPrev[0],
      pNext[1] - pPrev[1],
      pNext[2] - pPrev[2],
    ]);
    let b1 = cross3(tan, prevRef);
    if (Math.hypot(b1[0], b1[1], b1[2]) < 1e-4) {
      b1 = cross3(tan, [1, 0, 0]);
    }
    b1 = normalize3(b1);
    const b2 = normalize3(cross3(b1, tan));
    prevRef = b2;

    const r = radii[i];
    const row: { p: Vec3; n: Vec3 }[] = [];
    for (let j = 0; j < segs; j++) {
      const th = (j / segs) * Math.PI * 2;
      const cs = Math.cos(th);
      const sn = Math.sin(th);
      const nx = b1[0] * cs + b2[0] * sn;
      const ny = b1[1] * cs + b2[1] * sn;
      const nz = b1[2] * cs + b2[2] * sn;
      const nOut = r < 1e-4 ? tan : normalize3([nx, ny, nz]);
      row.push({
        p: [pts[i][0] + nx * r, pts[i][1] + ny * r, pts[i][2] + nz * r],
        n: nOut,
      });
    }
    rings.push(row);
  }

  for (let i = 0; i < count - 1; i++) {
    const r0 = radii[i] > 1e-4;
    const r1 = radii[i + 1] > 1e-4;
    const ringCol = cols[i] ?? cols[i + 1];
    if (r0 && r1) {
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = rings[i][j];
        const b = rings[i + 1][j];
        const d = rings[i + 1][jn];
        const e = rings[i][jn];
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, ringCol, rough);
      }
    } else if (r0 && !r1) {
      const tipCenter = rings[i + 1][0].p;
      const tipN = rings[i + 1][0].n;
      const capRing = rings[i].map((v) => ({
        p: [
          v.p[0] * 0.22 + tipCenter[0] * 0.78,
          v.p[1] * 0.22 + tipCenter[1] * 0.78,
          v.p[2] * 0.22 + tipCenter[2] * 0.78,
        ] as Vec3,
        n: normalize3([v.n[0] + tipN[0], v.n[1] + tipN[1], v.n[2] + tipN[2]]),
      }));
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = rings[i][j];
        const b = capRing[j];
        const d = capRing[jn];
        const e = rings[i][jn];
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, ringCol, rough);
      }
      pushRingQuadCap(mesh, capRing, ringCol, rough, true, tipN);
    } else if (!r0 && r1) {
      const baseCenter = rings[i][0].p;
      const baseN = rings[i][0].n;
      const capRing = rings[i + 1].map((v) => ({
        p: [
          v.p[0] * 0.22 + baseCenter[0] * 0.78,
          v.p[1] * 0.22 + baseCenter[1] * 0.78,
          v.p[2] * 0.22 + baseCenter[2] * 0.78,
        ] as Vec3,
        n: normalize3([v.n[0] + baseN[0], v.n[1] + baseN[1], v.n[2] + baseN[2]]),
      }));
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = capRing[j];
        const b = rings[i + 1][j];
        const d = rings[i + 1][jn];
        const e = capRing[jn];
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, ringCol, rough);
      }
      pushRingQuadCap(mesh, capRing, ringCol, rough, false, baseN);
    }
  }
}

function appendTorus(
  mesh: RawMeshData,
  majorR: number,
  minorR: number,
  yOffset: number,
  c: Vec3,
  rough: number,
  majorSegs = 18,
  minorSegs = 8
) {
  for (let i = 0; i < majorSegs; i++) {
    const u0 = (i / majorSegs) * Math.PI * 2;
    const u1 = ((i + 1) / majorSegs) * Math.PI * 2;
    for (let j = 0; j < minorSegs; j++) {
      const v0 = (j / minorSegs) * Math.PI * 2;
      const v1 = ((j + 1) / minorSegs) * Math.PI * 2;

      const pt = (u: number, v: number): { p: Vec3; n: Vec3; c: Vec3 } => {
        const cu = Math.cos(u), su = Math.sin(u);
        const cv = Math.cos(v), sv = Math.sin(v);
        const r = majorR + minorR * cv;
        return {
          p: [r * cu, yOffset + minorR * sv, r * su],
          n: normalize3([cv * cu, sv, cv * su]),
          c: [majorR * cu, yOffset, majorR * su],
        };
      };

      const a = pt(u0, v0);
      const b = pt(u1, v0);
      const d = pt(u1, v1);
      const e = pt(u0, v1);
      pushQuad(
        mesh,
        a.p, e.p, d.p, b.p,
        a.n, e.n, d.n, b.n,
        c, rough,
        a.c, e.c, d.c, b.c
      );
    }
  }
}

function appendCurvedHairLock(
  mesh: RawMeshData,
  offset: Vec3,
  tiltY: number,
  tiltZ: number,
  scaleLen: number,
  c: Vec3,
  rough: number,
  segs = 8
) {
  // Smooth spine: sealed tucked root (-0.14) into scalp, sturdy near root, curves naturally to tip
  const spine: { p: Vec3; rx: number; rz: number }[] = [
    { p: [0, -0.14, -0.02], rx: 0.0, rz: 0.0 },
    { p: [0, 0.0, 0.0], rx: 0.25, rz: 0.16 },
    { p: [0, 0.26, 0.03], rx: 0.29, rz: 0.19 },
    { p: [0, 0.49, 0.13], rx: 0.29, rz: 0.18 },
    { p: [0, 0.64, 0.34], rx: 0.25, rz: 0.15 },
    { p: [0, 0.65, 0.62], rx: 0.19, rz: 0.12 },
    { p: [0, 0.54, 0.90], rx: 0.11, rz: 0.07 },
    { p: [0, 0.36, 1.12], rx: 0.0, rz: 0.0 },
  ];

  const cy = Math.cos(tiltY), sy = Math.sin(tiltY);
  const cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);

  const rotatePt = (v: Vec3): Vec3 => {
    const x0 = v[0] * scaleLen;
    const y0 = v[1] * scaleLen;
    const z0 = v[2] * scaleLen;
    // Z tilt then Y fan
    const x1 = x0 * cz - y0 * sz;
    const y1 = x0 * sz + y0 * cz;
    const x2 = x1 * cy + z0 * sy;
    const z2 = -x1 * sy + z0 * cy;
    return [x2 + offset[0], y1 + offset[1], z2 + offset[2]];
  };

  const rotateDir = (v: Vec3): Vec3 => {
    const x1 = v[0] * cz - v[1] * sz;
    const y1 = v[0] * sz + v[1] * cz;
    const x2 = x1 * cy + v[2] * sy;
    const z2 = -x1 * sy + v[2] * cy;
    return normalize3([x2, y1, z2]);
  };

  const rings: { p: Vec3; n: Vec3 }[][] = [];
  for (let i = 0; i < spine.length; i++) {
    const cur = spine[i];
    const prev = spine[Math.max(0, i - 1)];
    const next = spine[Math.min(spine.length - 1, i + 1)];
    const tang = normalize3([
      next.p[0] - prev.p[0],
      next.p[1] - prev.p[1],
      next.p[2] - prev.p[2],
    ]);
    const side: Vec3 = [1, 0, 0];
    const upNorm = normalize3([
      tang[1] * side[2] - tang[2] * side[1],
      tang[2] * side[0] - tang[0] * side[2],
      tang[0] * side[1] - tang[1] * side[0],
    ]);
    const dr = (next.rx - prev.rx) * 0.5;
    const ds = Math.hypot(next.p[1] - prev.p[1], next.p[2] - prev.p[2]) || 0.1;

    const row: { p: Vec3; n: Vec3 }[] = [];
    for (let j = 0; j < segs; j++) {
      const th = (j / segs) * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      const px = cur.p[0] + side[0] * ct * cur.rx + upNorm[0] * st * cur.rz;
      const py = cur.p[1] + side[1] * ct * cur.rx + upNorm[1] * st * cur.rz;
      const pz = cur.p[2] + side[2] * ct * cur.rx + upNorm[2] * st * cur.rz;

      let localN: Vec3;
      if (cur.rx < 1e-4) {
        localN = tang;
      } else {
        const nx = (ct / Math.max(0.05, cur.rx)) * ds;
        const nyz = (st / Math.max(0.05, cur.rz)) * ds;
        localN = normalize3([
          side[0] * nx + upNorm[0] * nyz - tang[0] * dr,
          side[1] * nx + upNorm[1] * nyz - tang[1] * dr,
          side[2] * nx + upNorm[2] * nyz - tang[2] * dr,
        ]);
      }

      row.push({
        p: rotatePt([px, py, pz]),
        n: rotateDir(localN),
      });
    }
    rings.push(row);
  }

  for (let i = 0; i < spine.length - 1; i++) {
    const r0 = spine[i].rx > 1e-4;
    const r1 = spine[i + 1].rx > 1e-4;
    if (r0 && r1) {
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = rings[i][j];
        const b = rings[i + 1][j];
        const d = rings[i + 1][jn];
        const e = rings[i][jn];
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, c, rough);
      }
    } else if (r0 && !r1) {
      const tipCenter = rings[i + 1][0].p;
      const tipN = rings[i + 1][0].n;
      const capRing = rings[i].map((v) => ({
        p: [
          v.p[0] * 0.22 + tipCenter[0] * 0.78,
          v.p[1] * 0.22 + tipCenter[1] * 0.78,
          v.p[2] * 0.22 + tipCenter[2] * 0.78,
        ] as Vec3,
        n: normalize3([v.n[0] + tipN[0], v.n[1] + tipN[1], v.n[2] + tipN[2]]),
      }));
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = rings[i][j];
        const b = capRing[j];
        const d = capRing[jn];
        const e = rings[i][jn];
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, c, rough);
      }
      pushRingQuadCap(mesh, capRing, c, rough, true, tipN);
    } else if (!r0 && r1) {
      const baseCenter = rings[i][0].p;
      const baseN = rings[i][0].n;
      const capRing = rings[i + 1].map((v) => ({
        p: [
          v.p[0] * 0.22 + baseCenter[0] * 0.78,
          v.p[1] * 0.22 + baseCenter[1] * 0.78,
          v.p[2] * 0.22 + baseCenter[2] * 0.78,
        ] as Vec3,
        n: normalize3([v.n[0] + baseN[0], v.n[1] + baseN[1], v.n[2] + baseN[2]]),
      }));
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = capRing[j];
        const b = rings[i + 1][j];
        const d = rings[i + 1][jn];
        const e = capRing[jn];
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, c, rough);
      }
      pushRingQuadCap(mesh, capRing, c, rough, false, baseN);
    }
  }
}

function appendSweepLock(
  mesh: RawMeshData,
  spine: { p: Vec3; rx: number; rz: number }[],
  offset: Vec3,
  tiltY: number,
  tiltZ: number,
  scaleLen: number,
  c: Vec3,
  rough: number,
  segs = 8
) {
  const cy = Math.cos(tiltY), sy = Math.sin(tiltY);
  const cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);

  const rotatePt = (v: Vec3): Vec3 => {
    const x0 = v[0] * scaleLen;
    const y0 = v[1] * scaleLen;
    const z0 = v[2] * scaleLen;
    const x1 = x0 * cz - y0 * sz;
    const y1 = x0 * sz + y0 * cz;
    const x2 = x1 * cy + z0 * sy;
    const z2 = -x1 * sy + z0 * cy;
    return [x2 + offset[0], y1 + offset[1], z2 + offset[2]];
  };

  const rotateDir = (v: Vec3): Vec3 => {
    const x1 = v[0] * cz - v[1] * sz;
    const y1 = v[0] * sz + v[1] * cz;
    const x2 = x1 * cy + v[2] * sy;
    const z2 = -x1 * sy + v[2] * cy;
    return normalize3([x2, y1, z2]);
  };

  const rings: { p: Vec3; n: Vec3 }[][] = [];
  for (let i = 0; i < spine.length; i++) {
    const cur = spine[i];
    const prev = spine[Math.max(0, i - 1)];
    const next = spine[Math.min(spine.length - 1, i + 1)];
    const tang = normalize3([
      next.p[0] - prev.p[0],
      next.p[1] - prev.p[1],
      next.p[2] - prev.p[2],
    ]);
    let side: Vec3 = [1, 0, 0];
    if (Math.abs(tang[0]) > 0.92) side = [0, 0, 1];
    const upNorm = normalize3([
      tang[1] * side[2] - tang[2] * side[1],
      tang[2] * side[0] - tang[0] * side[2],
      tang[0] * side[1] - tang[1] * side[0],
    ]);
    side = normalize3([
      upNorm[1] * tang[2] - upNorm[2] * tang[1],
      upNorm[2] * tang[0] - upNorm[0] * tang[2],
      upNorm[0] * tang[1] - upNorm[1] * tang[0],
    ]);
    const dr = (next.rx - prev.rx) * 0.5;
    const ds =
      Math.hypot(
        next.p[0] - prev.p[0],
        next.p[1] - prev.p[1],
        next.p[2] - prev.p[2]
      ) || 0.1;

    const row: { p: Vec3; n: Vec3 }[] = [];
    for (let j = 0; j < segs; j++) {
      const th = (j / segs) * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      const px = cur.p[0] + side[0] * ct * cur.rx + upNorm[0] * st * cur.rz;
      const py = cur.p[1] + side[1] * ct * cur.rx + upNorm[1] * st * cur.rz;
      const pz = cur.p[2] + side[2] * ct * cur.rx + upNorm[2] * st * cur.rz;

      let localN: Vec3;
      if (cur.rx < 1e-4) {
        localN = tang;
      } else {
        const nx = (ct / Math.max(0.05, cur.rx)) * ds;
        const nyz = (st / Math.max(0.05, cur.rz)) * ds;
        localN = normalize3([
          side[0] * nx + upNorm[0] * nyz - tang[0] * dr,
          side[1] * nx + upNorm[1] * nyz - tang[1] * dr,
          side[2] * nx + upNorm[2] * nyz - tang[2] * dr,
        ]);
      }

      row.push({
        p: rotatePt([px, py, pz]),
        n: rotateDir(localN),
      });
    }
    rings.push(row);
  }

  for (let i = 0; i < spine.length - 1; i++) {
    const r0 = spine[i].rx > 1e-4;
    const r1 = spine[i + 1].rx > 1e-4;
    if (r0 && r1) {
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = rings[i][j];
        const b = rings[i + 1][j];
        const d = rings[i + 1][jn];
        const e = rings[i][jn];
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, c, rough);
      }
    } else if (r0 && !r1) {
      const tipCenter = rings[i + 1][0].p;
      const tipN = rings[i + 1][0].n;
      const capRing = rings[i].map((v) => ({
        p: [
          v.p[0] * 0.22 + tipCenter[0] * 0.78,
          v.p[1] * 0.22 + tipCenter[1] * 0.78,
          v.p[2] * 0.22 + tipCenter[2] * 0.78,
        ] as Vec3,
        n: normalize3([v.n[0] + tipN[0], v.n[1] + tipN[1], v.n[2] + tipN[2]]),
      }));
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = rings[i][j];
        const b = capRing[j];
        const d = capRing[jn];
        const e = rings[i][jn];
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, c, rough);
      }
      pushRingQuadCap(mesh, capRing, c, rough, true, tipN);
    } else if (!r0 && r1) {
      const baseCenter = rings[i][0].p;
      const baseN = rings[i][0].n;
      const capRing = rings[i + 1].map((v) => ({
        p: [
          v.p[0] * 0.22 + baseCenter[0] * 0.78,
          v.p[1] * 0.22 + baseCenter[1] * 0.78,
          v.p[2] * 0.22 + baseCenter[2] * 0.78,
        ] as Vec3,
        n: normalize3([v.n[0] + baseN[0], v.n[1] + baseN[1], v.n[2] + baseN[2]]),
      }));
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = capRing[j];
        const b = rings[i + 1][j];
        const d = rings[i + 1][jn];
        const e = capRing[jn];
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, c, rough);
      }
      pushRingQuadCap(mesh, capRing, c, rough, false, baseN);
    }
  }
}

function buildStyledHoofMesh(
  m: RawMeshData,
  style: HoofStyle | undefined,
  c: Vec3,
  r: number
) {
  switch (style) {
    case 'clovenClassic': {
      // Twin symmetrical cow hoof toes separated by a clear central cleft + unified pastern collar
      for (const side of [-1, 1]) {
        const toeProfile = [
          { y: -0.46, r: 0.0, xOff: side * 0.44, zOff: 0.04 },
          { y: -0.46, r: 0.56, xOff: side * 0.46, zOff: 0.05, sx: 0.90, sz: 1.85 },
          { y: -0.20, r: 0.54, xOff: side * 0.44, zOff: 0.03, sx: 0.90, sz: 1.80 },
          { y: 0.14, r: 0.49, xOff: side * 0.36, zOff: 0.0, sx: 0.95, sz: 1.65 },
          { y: 0.34, r: 0.0, xOff: side * 0.30, zOff: 0.0 },
        ];
        appendLatheProfile(m, toeProfile, c, r, 10);
      }
      const cuff = [
        { y: 0.06, r: 0.0 },
        { y: 0.12, r: 0.92, sx: 0.98, sz: 0.96 },
        { y: 0.36, r: 0.90, sx: 0.96, sz: 0.94 },
        { y: 0.54, r: 0.84, sx: 0.95, sz: 0.92 },
        { y: 0.62, r: 0.0 },
      ];
      appendLatheProfile(m, cuff, c, r, 12);
      return;
    }
    case 'chiselPoint': {
      // Sleek angular forward-pointing chisel hoof with tall heel
      const profile = [
        { y: -0.46, r: 0.0, zOff: 0.16 },
        { y: -0.46, r: 0.96, zOff: 0.18, sx: 0.84, sz: 1.24 },
        { y: -0.24, r: 0.96, zOff: 0.14, sx: 0.86, sz: 1.18 },
        { y: 0.08, r: 0.92, zOff: 0.06, sx: 0.90, sz: 1.06 },
        { y: 0.44, r: 0.85, zOff: 0.0, sx: 0.94, sz: 0.96 },
        { y: 0.62, r: 0.0, zOff: 0.0 },
      ];
      appendLatheProfile(m, profile, c, r, 10);
      return;
    }
    case 'flaredDraft': {
      // Wide heavy flared bell-hoof with sculpted thick sole rim
      const profile = [
        { y: -0.46, r: 0.0 },
        { y: -0.46, r: 1.24, sx: 1.06, sz: 1.08 },
        { y: -0.32, r: 1.26, sx: 1.06, sz: 1.08 },
        { y: -0.14, r: 1.10, sx: 1.02, sz: 1.04 },
        { y: 0.22, r: 0.94, sx: 0.98, sz: 0.98 },
        { y: 0.48, r: 0.86, sx: 0.95, sz: 0.95 },
        { y: 0.62, r: 0.0 },
      ];
      appendLatheProfile(m, profile, c, r, 12);
      return;
    }
    case 'roundedChubby': {
      // Plump cushioned rounded hoof with twin front toe puffs
      const profile = [
        { y: -0.46, r: 0.0 },
        { y: -0.45, r: 0.96, sx: 1.04, sz: 1.04 },
        { y: -0.24, r: 1.14, sx: 1.06, sz: 1.06 },
        { y: 0.10, r: 1.04, sx: 1.02, sz: 1.02 },
        { y: 0.44, r: 0.88 },
        { y: 0.62, r: 0.0 },
      ];
      appendLatheProfile(m, profile, c, r, 12);
      appendSphere(m, -0.42, -0.28, 0.74, 0.34, 0.18, 0.34, c, r, 4, 8);
      appendSphere(m, 0.42, -0.28, 0.74, 0.34, 0.18, 0.34, c, r, 4, 8);
      return;
    }
    case 'ridgeArmored': {
      // Faceted 8-sided armored bull hoof with protruding coronet ridge bands
      const profile = [
        { y: -0.46, r: 0.0 },
        { y: -0.46, r: 1.08, sx: 0.98, sz: 1.08 },
        { y: -0.22, r: 1.02, sx: 0.98, sz: 1.04 },
        { y: 0.06, r: 0.94, sx: 0.96, sz: 1.00 },
        { y: 0.16, r: 1.12, sx: 1.04, sz: 1.06 },
        { y: 0.28, r: 0.94, sx: 0.98, sz: 0.98 },
        { y: 0.40, r: 1.08, sx: 1.02, sz: 1.02 },
        { y: 0.52, r: 0.88 },
        { y: 0.62, r: 0.0 },
      ];
      appendLatheProfile(m, profile, c, Math.min(r, 0.32), 8);
      return;
    }
    case 'royalTipped': {
      // Sculpted booted hoof with upturned curved royal toe tip + coronet cuff
      const base = [
        { y: -0.46, r: 0.0 },
        { y: -0.46, r: 1.04, zOff: 0.04, sx: 0.96, sz: 1.08 },
        { y: -0.14, r: 0.98, zOff: 0.02, sx: 0.96, sz: 1.02 },
        { y: 0.22, r: 1.06, zOff: 0.0, sx: 1.04, sz: 1.04 },
        { y: 0.44, r: 0.88 },
        { y: 0.62, r: 0.0 },
      ];
      appendLatheProfile(m, base, c, r, 12);
      const curlPts: Vec3[] = [
        [0, -0.30, 0.55],
        [0, -0.34, 0.82],
        [0, -0.30, 1.06],
        [0, -0.18, 1.24],
        [0, 0.0, 1.32],
        [0, 0.14, 1.24],
      ];
      const curlR = [0, 0.44, 0.36, 0.24, 0.12, 0];
      const curlCols = curlPts.map(() => c);
      appendTaperedBranch(m, curlPts, curlR, curlCols, r, 10);
      return;
    }
    case 'splitStag': {
      // Sleek elongated split stag hoof + twin rear dewclaws
      for (const side of [-1, 1]) {
        const stagToe = [
          { y: -0.46, r: 0.0, xOff: side * 0.38, zOff: 0.14 },
          { y: -0.46, r: 0.44, xOff: side * 0.40, zOff: 0.14, sx: 0.88, sz: 2.15 },
          { y: -0.18, r: 0.44, xOff: side * 0.38, zOff: 0.08, sx: 0.90, sz: 1.95 },
          { y: 0.16, r: 0.42, xOff: side * 0.32, zOff: 0.02, sx: 0.94, sz: 1.65 },
          { y: 0.36, r: 0.0, xOff: side * 0.28, zOff: 0.0 },
        ];
        appendLatheProfile(m, stagToe, c, r, 10);
        // Rear dewclaw nub
        appendSphere(m, side * 0.42, 0.16, -0.74, 0.22, 0.20, 0.24, c, r, 4, 8);
      }
      const cuff = [
        { y: 0.06, r: 0.0 },
        { y: 0.14, r: 0.88, sx: 0.92, sz: 0.98 },
        { y: 0.42, r: 0.84, sx: 0.90, sz: 0.94 },
        { y: 0.62, r: 0.0 },
      ];
      appendLatheProfile(m, cuff, c, r, 12);
      return;
    }
    case 'triSprint': {
      // Three-pronged ("cagak 3") sprint hoof: 3 splayed forward claws + agile rear spur
      const centerProng = [
        { y: -0.46, r: 0.0, xOff: 0.0, zOff: 0.36 },
        { y: -0.46, r: 0.34, xOff: 0.0, zOff: 0.38, sx: 0.78, sz: 2.30 },
        { y: -0.22, r: 0.35, xOff: 0.0, zOff: 0.28, sx: 0.80, sz: 2.05 },
        { y: 0.14, r: 0.34, xOff: 0.0, zOff: 0.10, sx: 0.85, sz: 1.60 },
        { y: 0.36, r: 0.0, xOff: 0.0, zOff: 0.04 },
      ];
      appendLatheProfile(m, centerProng, c, r, 10);

      for (const side of [-1, 1]) {
        const sideProng = [
          { y: -0.46, r: 0.0, xOff: side * 0.66, zOff: 0.18 },
          { y: -0.46, r: 0.32, xOff: side * 0.66, zOff: 0.18, sx: 0.78, sz: 2.05 },
          { y: -0.22, r: 0.33, xOff: side * 0.56, zOff: 0.12, sx: 0.82, sz: 1.85 },
          { y: 0.14, r: 0.34, xOff: side * 0.38, zOff: 0.02, sx: 0.88, sz: 1.50 },
          { y: 0.36, r: 0.0, xOff: side * 0.28, zOff: 0.0 },
        ];
        appendLatheProfile(m, sideProng, c, r, 10);
      }

      // Agile rear sprint spur
      appendSphere(m, 0.0, 0.10, -0.78, 0.20, 0.18, 0.30, c, r, 4, 8);

      const cuff = [
        { y: 0.08, r: 0.0 },
        { y: 0.16, r: 0.86, sx: 0.96, sz: 0.94 },
        { y: 0.44, r: 0.82, sx: 0.94, sz: 0.92 },
        { y: 0.62, r: 0.0 },
      ];
      appendLatheProfile(m, cuff, c, r, 12);
      return;
    }
    case 'sumoPlate': {
      // Wide, low-slung Wagyu Sumo armored hoof: twin broad shield plates + flared side bumper + anchor heel
      const armorR = Math.min(r, 0.28);
      for (const side of [-1, 1]) {
        const shieldPlate = [
          { y: -0.46, r: 0.0, xOff: side * 0.48, zOff: 0.14 },
          { y: -0.46, r: 0.62, xOff: side * 0.50, zOff: 0.16, sx: 1.04, sz: 1.52 },
          { y: -0.24, r: 0.60, xOff: side * 0.48, zOff: 0.10, sx: 1.02, sz: 1.44 },
          { y: 0.08, r: 0.52, xOff: side * 0.38, zOff: 0.02, sx: 0.98, sz: 1.28 },
          { y: 0.32, r: 0.0, xOff: side * 0.30, zOff: 0.0 },
        ];
        appendLatheProfile(m, shieldPlate, c, armorR, 8);
        // Side armor flange bumper
        appendSphere(m, side * 0.94, -0.24, 0.02, 0.32, 0.24, 0.56, c, armorR, 4, 8);
      }
      // Broad rear ground-anchor heel
      appendSphere(m, 0.0, -0.20, -0.68, 0.48, 0.26, 0.36, c, armorR, 4, 8);

      // Stepped octagonal armor cuff
      const armorCuff = [
        { y: 0.04, r: 0.0 },
        { y: 0.10, r: 1.06, sx: 1.08, sz: 1.02 },
        { y: 0.24, r: 1.18, sx: 1.10, sz: 1.04 },
        { y: 0.36, r: 0.98, sx: 1.04, sz: 0.98 },
        { y: 0.48, r: 1.10, sx: 1.06, sz: 1.00 },
        { y: 0.58, r: 0.90 },
        { y: 0.64, r: 0.0 },
      ];
      appendLatheProfile(m, armorCuff, c, armorR, 8);
      return;
    }
    case 'cleatCharge': {
      // Athletic forward-thrusting Limousin charger hoof: twin elongated chisel blades + rear traction cleat
      for (const side of [-1, 1]) {
        const bladeToe = [
          { y: -0.46, r: 0.0, xOff: side * 0.40, zOff: 0.28 },
          { y: -0.46, r: 0.48, xOff: side * 0.42, zOff: 0.28, sx: 0.86, sz: 2.02 },
          { y: -0.22, r: 0.48, xOff: side * 0.40, zOff: 0.20, sx: 0.88, sz: 1.88 },
          { y: 0.14, r: 0.44, xOff: side * 0.34, zOff: 0.06, sx: 0.92, sz: 1.56 },
          { y: 0.34, r: 0.0, xOff: side * 0.28, zOff: 0.0 },
        ];
        appendLatheProfile(m, bladeToe, c, r, 10);
      }
      // Athletic rear push-off traction cleat for long-stride bounding
      appendSphere(m, 0.0, -0.14, -0.74, 0.34, 0.22, 0.38, c, r, 4, 8);

      const cuff = [
        { y: 0.06, r: 0.0 },
        { y: 0.14, r: 0.90, sx: 0.94, sz: 1.02 },
        { y: 0.42, r: 0.86, sx: 0.92, sz: 0.98 },
        { y: 0.62, r: 0.0 },
      ];
      appendLatheProfile(m, cuff, c, r, 12);
      return;
    }
    default: {
      const profile = [
        { y: -0.46, r: 0.0 },
        { y: -0.46, r: 1.06 },
        { y: -0.22, r: 1.04 },
        { y: 0.18, r: 0.96 },
        { y: 0.48, r: 0.88 },
        { y: 0.62, r: 0.0 },
      ];
      appendLatheProfile(m, profile, c, r, 12);
    }
  }
}

function buildStyledHairCrestMesh(
  m: RawMeshData,
  style: HairCrestStyle | undefined,
  c: Vec3,
  r: number
) {
  // Forward brow lock curve helper (drapes from forehead down/forward)
  const browLock: { p: Vec3; rx: number; rz: number }[] = [
    { p: [0, -0.10, -0.02], rx: 0.0, rz: 0.0 },
    { p: [0, 0.02, 0.0], rx: 0.28, rz: 0.18 },
    { p: [0, 0.28, 0.08], rx: 0.31, rz: 0.20 },
    { p: [0, 0.50, 0.26], rx: 0.29, rz: 0.18 },
    { p: [0, 0.58, 0.54], rx: 0.24, rz: 0.15 },
    { p: [0, 0.50, 0.82], rx: 0.17, rz: 0.11 },
    { p: [0, 0.34, 1.04], rx: 0.09, rz: 0.06 },
    { p: [0, 0.16, 1.18], rx: 0.0, rz: 0.0 },
  ];

  // Swept-back flame/ridge lock (sweeps up and backward -Z, great for Longhorn)
  const sweptBackLock: { p: Vec3; rx: number; rz: number }[] = [
    { p: [0, -0.10, 0.04], rx: 0.0, rz: 0.0 },
    { p: [0, 0.04, 0.02], rx: 0.24, rz: 0.22 },
    { p: [0, 0.32, -0.08], rx: 0.24, rz: 0.21 },
    { p: [0, 0.58, -0.28], rx: 0.20, rz: 0.17 },
    { p: [0, 0.72, -0.56], rx: 0.14, rz: 0.12 },
    { p: [0, 0.72, -0.84], rx: 0.08, rz: 0.07 },
    { p: [0, 0.62, -1.06], rx: 0.0, rz: 0.0 },
  ];

  // Playful Holstein cowlick curl (curls up & hooks forward at the tip)
  const cowlickCurl: { p: Vec3; rx: number; rz: number }[] = [
    { p: [0, -0.10, 0.0], rx: 0.0, rz: 0.0 },
    { p: [0, 0.04, 0.0], rx: 0.26, rz: 0.20 },
    { p: [0, 0.34, -0.02], rx: 0.27, rz: 0.20 },
    { p: [0.06, 0.64, 0.06], rx: 0.23, rz: 0.18 },
    { p: [0.14, 0.84, 0.28], rx: 0.18, rz: 0.15 },
    { p: [0.18, 0.86, 0.54], rx: 0.12, rz: 0.10 },
    { p: [0.14, 0.72, 0.70], rx: 0.06, rz: 0.06 },
    { p: [0.08, 0.58, 0.62], rx: 0.0, rz: 0.0 },
  ];

  // Heavy rounded shaggy mop lock (broad & plush for Galloway)
  const shaggyMopLock: { p: Vec3; rx: number; rz: number }[] = [
    { p: [0, -0.10, -0.02], rx: 0.0, rz: 0.0 },
    { p: [0, 0.04, 0.02], rx: 0.36, rz: 0.24 },
    { p: [0, 0.28, 0.16], rx: 0.39, rz: 0.26 },
    { p: [0, 0.42, 0.42], rx: 0.36, rz: 0.24 },
    { p: [0, 0.34, 0.72], rx: 0.28, rz: 0.19 },
    { p: [0, 0.12, 0.94], rx: 0.18, rz: 0.13 },
    { p: [0, -0.10, 1.04], rx: 0.0, rz: 0.0 },
  ];

  // Graceful Jersey center-parted doe/fawn curtain wave
  const fawnCurtainLock: { p: Vec3; rx: number; rz: number }[] = [
    { p: [0, -0.10, -0.02], rx: 0.0, rz: 0.0 },
    { p: [0, 0.03, 0.02], rx: 0.22, rz: 0.16 },
    { p: [0, 0.26, 0.12], rx: 0.25, rz: 0.17 },
    { p: [0, 0.44, 0.34], rx: 0.22, rz: 0.15 },
    { p: [0, 0.48, 0.62], rx: 0.17, rz: 0.12 },
    { p: [0, 0.36, 0.88], rx: 0.11, rz: 0.08 },
    { p: [0, 0.16, 1.06], rx: 0.05, rz: 0.04 },
    { p: [0, 0.02, 1.12], rx: 0.0, rz: 0.0 },
  ];

  // Swept royal tiara plume for Jersey T4-T5
  const royalPlumeLock: { p: Vec3; rx: number; rz: number }[] = [
    { p: [0, -0.10, 0.0], rx: 0.0, rz: 0.0 },
    { p: [0, 0.05, 0.0], rx: 0.21, rz: 0.17 },
    { p: [0, 0.34, 0.04], rx: 0.23, rz: 0.18 },
    { p: [0, 0.62, 0.16], rx: 0.19, rz: 0.15 },
    { p: [0, 0.78, 0.36], rx: 0.13, rz: 0.10 },
    { p: [0, 0.80, 0.56], rx: 0.07, rz: 0.06 },
    { p: [0, 0.70, 0.68], rx: 0.0, rz: 0.0 },
  ];

  // Glossy Wagyu Samurai Chonmage topknot (rises tall, sweeps boldly forward into a lacquered crest)
  const samuraiTopknotLock: { p: Vec3; rx: number; rz: number }[] = [
    { p: [0, -0.10, -0.06], rx: 0.0, rz: 0.0 },
    { p: [0, 0.06, -0.04], rx: 0.28, rz: 0.24 },
    { p: [0, 0.42, -0.02], rx: 0.25, rz: 0.22 },
    { p: [0, 0.72, 0.08], rx: 0.30, rz: 0.21 },
    { p: [0, 0.82, 0.34], rx: 0.26, rz: 0.18 },
    { p: [0, 0.74, 0.64], rx: 0.16, rz: 0.12 },
    { p: [0, 0.58, 0.84], rx: 0.0, rz: 0.0 },
  ];

  // Swept Kabuto side wing flare (sweeps outward & slightly backward over temples)
  const kabutoWingLock: { p: Vec3; rx: number; rz: number }[] = [
    { p: [0, -0.08, 0.0], rx: 0.0, rz: 0.0 },
    { p: [0, 0.05, 0.0], rx: 0.24, rz: 0.17 },
    { p: [0, 0.28, -0.06], rx: 0.26, rz: 0.18 },
    { p: [0, 0.48, -0.22], rx: 0.21, rz: 0.15 },
    { p: [0, 0.54, -0.46], rx: 0.13, rz: 0.10 },
    { p: [0, 0.46, -0.68], rx: 0.0, rz: 0.0 },
  ];

  // Limousin French Lion-Pompadour crest (bold forward sweep with lifted flame silhouette)
  const pompadourLock: { p: Vec3; rx: number; rz: number }[] = [
    { p: [0, -0.10, -0.04], rx: 0.0, rz: 0.0 },
    { p: [0, 0.06, 0.0], rx: 0.30, rz: 0.22 },
    { p: [0, 0.40, 0.10], rx: 0.33, rz: 0.23 },
    { p: [0, 0.66, 0.34], rx: 0.28, rz: 0.20 },
    { p: [0, 0.72, 0.66], rx: 0.20, rz: 0.14 },
    { p: [0, 0.56, 0.94], rx: 0.11, rz: 0.08 },
    { p: [0, 0.34, 1.12], rx: 0.0, rz: 0.0 },
  ];

  // Coiled Hereford spiral curl puff
  const appendCurlPuff = (target: RawMeshData, px: number, py: number, pz: number, rx: number, ry: number, rz: number, yaw = 0) => {
    appendSphere(target, px, py, pz, rx, ry, rz, c, r, 5, 10);
    const dx = Math.sin(yaw) * rx * 0.42;
    const dz = Math.cos(yaw) * rz * 0.42;
    appendSphere(target, px + dx, py + ry * 0.46, pz + dz, rx * 0.62, ry * 0.58, rz * 0.62, c, r, 4, 8);
  };

  switch (style) {
    // --- HOLSTEIN: Asymmetric side-parted wave + playful cowlick curl ---
    case 'holsteinBase': {
      appendHemisphere(m, 0.04, 0, 0.02, 0.62, 0.34, 0.48, c, r, 4, 10);
      appendSweepLock(m, cowlickCurl, [0.06, 0.04, -0.04], -0.18, -0.15, 0.92, c, r, 8);
      appendSweepLock(m, browLock, [0.16, 0.0, 0.04], 0.48, -0.34, 0.94, c, r, 8);
      appendSweepLock(m, browLock, [0.36, -0.02, -0.02], 0.68, -0.48, 0.84, c, r, 8);
      appendSweepLock(m, browLock, [-0.18, -0.01, 0.02], 0.28, -0.12, 0.86, c, r, 8);
      return;
    }
    case 'holsteinMid': {
      appendHemisphere(m, 0.03, 0, 0.02, 0.70, 0.38, 0.54, c, r, 4, 10);
      appendSweepLock(m, cowlickCurl, [0.04, 0.05, -0.04], -0.16, -0.12, 1.08, c, r, 8);
      appendSweepLock(m, cowlickCurl, [-0.14, 0.02, -0.08], -0.42, 0.20, 0.90, c, r, 8);
      appendSweepLock(m, browLock, [0.18, 0.0, 0.06], 0.50, -0.32, 1.02, c, r, 8);
      appendSweepLock(m, browLock, [0.40, -0.02, -0.02], 0.72, -0.50, 0.90, c, r, 8);
      appendSweepLock(m, browLock, [-0.20, -0.01, 0.02], 0.26, -0.10, 0.92, c, r, 8);
      appendSweepLock(m, browLock, [-0.40, -0.03, -0.04], -0.36, 0.38, 0.78, c, r, 8);
      return;
    }
    case 'holsteinFull': {
      appendHemisphere(m, 0, 0, 0.0, 0.78, 0.42, 0.58, c, r, 4, 10);
      appendSweepLock(m, cowlickCurl, [0.0, 0.06, -0.04], -0.12, -0.06, 1.24, c, r, 8);
      appendSweepLock(m, cowlickCurl, [-0.20, 0.04, -0.10], -0.45, 0.24, 1.05, c, r, 8);
      appendSweepLock(m, cowlickCurl, [0.22, 0.04, -0.08], 0.36, -0.26, 1.02, c, r, 8);
      appendSweepLock(m, browLock, [0.20, 0.0, 0.08], 0.48, -0.30, 1.08, c, r, 8);
      appendSweepLock(m, browLock, [0.44, -0.02, -0.02], 0.72, -0.52, 0.96, c, r, 8);
      appendSweepLock(m, browLock, [-0.20, -0.01, 0.04], -0.38, 0.28, 0.98, c, r, 8);
      appendSweepLock(m, browLock, [-0.44, -0.03, -0.04], -0.66, 0.48, 0.88, c, r, 8);
      return;
    }

    // --- LONGHORN: Wind-tousled swept-back prairie crest ---
    case 'longhornBase': {
      appendHemisphere(m, 0, 0, -0.02, 0.58, 0.32, 0.52, c, r, 4, 10);
      appendSweepLock(m, sweptBackLock, [0.0, 0.02, 0.0], 0.0, 0.0, 0.95, c, r, 8);
      appendSweepLock(m, sweptBackLock, [-0.22, 0.0, -0.02], 0.24, 0.20, 0.86, c, r, 8);
      appendSweepLock(m, sweptBackLock, [0.22, 0.0, -0.02], -0.24, -0.20, 0.86, c, r, 8);
      appendSweepLock(m, browLock, [0.0, -0.01, 0.08], 0.10, -0.08, 0.68, c, r, 8);
      return;
    }
    case 'longhornMid': {
      appendHemisphere(m, 0, 0, -0.02, 0.68, 0.36, 0.58, c, r, 4, 10);
      appendSweepLock(m, sweptBackLock, [0.0, 0.04, 0.0], 0.0, 0.0, 1.12, c, r, 8);
      appendSweepLock(m, sweptBackLock, [-0.24, 0.02, -0.02], 0.26, 0.22, 1.00, c, r, 8);
      appendSweepLock(m, sweptBackLock, [0.24, 0.02, -0.02], -0.26, -0.22, 1.00, c, r, 8);
      appendSweepLock(m, sweptBackLock, [-0.42, -0.02, -0.06], 0.46, 0.38, 0.84, c, r, 8);
      appendSweepLock(m, sweptBackLock, [0.42, -0.02, -0.06], -0.46, -0.38, 0.84, c, r, 8);
      appendSweepLock(m, browLock, [-0.14, -0.01, 0.10], -0.18, 0.14, 0.72, c, r, 8);
      appendSweepLock(m, browLock, [0.14, -0.01, 0.10], 0.18, -0.14, 0.72, c, r, 8);
      return;
    }
    case 'longhornFull': {
      appendHemisphere(m, 0, 0, -0.04, 0.78, 0.42, 0.66, c, r, 4, 10);
      appendSweepLock(m, sweptBackLock, [0.0, 0.06, 0.02], 0.0, 0.0, 1.32, c, r, 8);
      appendSweepLock(m, sweptBackLock, [0.0, 0.02, -0.18], 0.0, 0.0, 1.16, c, r, 8);
      appendSweepLock(m, sweptBackLock, [-0.26, 0.04, 0.0], 0.28, 0.22, 1.16, c, r, 8);
      appendSweepLock(m, sweptBackLock, [0.26, 0.04, 0.0], -0.28, -0.22, 1.16, c, r, 8);
      appendSweepLock(m, sweptBackLock, [-0.46, 0.0, -0.06], 0.48, 0.40, 0.98, c, r, 8);
      appendSweepLock(m, sweptBackLock, [0.46, 0.0, -0.06], -0.48, -0.40, 0.98, c, r, 8);
      appendSweepLock(m, browLock, [-0.18, -0.01, 0.12], -0.22, 0.16, 0.82, c, r, 8);
      appendSweepLock(m, browLock, [0.18, -0.01, 0.12], 0.22, -0.16, 0.82, c, r, 8);
      return;
    }

    // --- GALLOWAY: Wide fluffy shaggy mop-top bangs ---
    case 'gallowayBase': {
      appendHemisphere(m, 0, 0, 0.04, 0.80, 0.44, 0.58, c, r, 4, 10);
      appendSweepLock(m, shaggyMopLock, [0.0, 0.02, 0.04], 0.0, 0.0, 0.96, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [-0.26, 0.0, 0.02], -0.16, 0.16, 0.94, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [0.26, 0.0, 0.02], 0.16, -0.16, 0.94, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [-0.50, -0.02, -0.04], -0.34, 0.32, 0.84, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [0.50, -0.02, -0.04], 0.34, -0.32, 0.84, c, r, 8);
      return;
    }
    case 'gallowayMid': {
      appendHemisphere(m, 0, 0.02, 0.04, 0.88, 0.50, 0.64, c, r, 4, 10);
      appendSphere(m, 0, 0.38, 0.0, 0.52, 0.32, 0.42, c, r, 4, 8);
      appendSweepLock(m, shaggyMopLock, [-0.14, 0.04, 0.06], -0.12, 0.10, 1.04, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [0.14, 0.04, 0.06], 0.12, -0.10, 1.04, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [-0.40, 0.0, 0.0], -0.26, 0.24, 0.98, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [0.40, 0.0, 0.0], 0.26, -0.24, 0.98, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [-0.62, -0.04, -0.08], -0.44, 0.42, 0.84, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [0.62, -0.04, -0.08], 0.44, -0.42, 0.84, c, r, 8);
      return;
    }
    case 'gallowayFull': {
      appendHemisphere(m, 0, 0.02, 0.04, 0.96, 0.56, 0.70, c, r, 4, 10);
      appendSphere(m, 0, 0.46, 0.02, 0.64, 0.38, 0.50, c, r, 5, 10);
      appendSphere(m, -0.34, 0.34, 0.10, 0.42, 0.30, 0.38, c, r, 4, 8);
      appendSphere(m, 0.34, 0.34, 0.10, 0.42, 0.30, 0.38, c, r, 4, 8);
      appendSweepLock(m, shaggyMopLock, [0.0, 0.06, 0.08], 0.0, 0.0, 1.14, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [-0.26, 0.04, 0.04], -0.18, 0.14, 1.10, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [0.26, 0.04, 0.04], 0.18, -0.14, 1.10, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [-0.54, 0.0, -0.02], -0.36, 0.32, 0.98, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [0.54, 0.0, -0.02], 0.36, -0.32, 0.98, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [-0.74, -0.04, -0.10], -0.54, 0.48, 0.84, c, r, 8);
      appendSweepLock(m, shaggyMopLock, [0.74, -0.04, -0.10], 0.54, -0.48, 0.84, c, r, 8);
      return;
    }

    // --- HEREFORD: Sculpted curly bull-forehead rosette curls ---
    case 'herefordBase': {
      appendHemisphere(m, 0, 0, 0.02, 0.72, 0.34, 0.54, c, r, 4, 10);
      appendCurlPuff(m, 0.0, 0.24, 0.12, 0.34, 0.26, 0.30, 0.0);
      appendCurlPuff(m, -0.34, 0.18, 0.16, 0.28, 0.23, 0.26, -0.35);
      appendCurlPuff(m, 0.34, 0.18, 0.16, 0.28, 0.23, 0.26, 0.35);
      appendCurlPuff(m, -0.18, 0.14, 0.42, 0.24, 0.20, 0.24, -0.2);
      appendCurlPuff(m, 0.18, 0.14, 0.42, 0.24, 0.20, 0.24, 0.2);
      return;
    }
    case 'herefordMid': {
      appendHemisphere(m, 0, 0, 0.02, 0.80, 0.38, 0.60, c, r, 4, 10);
      appendCurlPuff(m, 0.0, 0.30, 0.08, 0.38, 0.30, 0.34, 0.0);
      appendCurlPuff(m, -0.38, 0.24, 0.12, 0.32, 0.26, 0.28, -0.4);
      appendCurlPuff(m, 0.38, 0.24, 0.12, 0.32, 0.26, 0.28, 0.4);
      appendCurlPuff(m, -0.20, 0.18, 0.44, 0.27, 0.22, 0.26, -0.22);
      appendCurlPuff(m, 0.20, 0.18, 0.44, 0.27, 0.22, 0.26, 0.22);
      appendCurlPuff(m, -0.58, 0.14, 0.22, 0.24, 0.20, 0.22, -0.65);
      appendCurlPuff(m, 0.58, 0.14, 0.22, 0.24, 0.20, 0.22, 0.65);
      return;
    }
    case 'herefordFull': {
      appendHemisphere(m, 0, 0, 0.0, 0.90, 0.44, 0.66, c, r, 4, 10);
      appendCurlPuff(m, 0.0, 0.40, 0.02, 0.44, 0.34, 0.38, 0.0);
      appendCurlPuff(m, -0.42, 0.32, 0.08, 0.36, 0.30, 0.32, -0.4);
      appendCurlPuff(m, 0.42, 0.32, 0.08, 0.36, 0.30, 0.32, 0.4);
      appendCurlPuff(m, 0.0, 0.24, 0.44, 0.32, 0.26, 0.30, 0.0);
      appendCurlPuff(m, -0.34, 0.20, 0.42, 0.28, 0.24, 0.27, -0.3);
      appendCurlPuff(m, 0.34, 0.20, 0.42, 0.28, 0.24, 0.27, 0.3);
      appendCurlPuff(m, -0.66, 0.18, 0.20, 0.28, 0.24, 0.26, -0.7);
      appendCurlPuff(m, 0.66, 0.18, 0.20, 0.28, 0.24, 0.26, 0.7);
      appendCurlPuff(m, -0.26, 0.36, -0.24, 0.30, 0.26, 0.28, -2.5);
      appendCurlPuff(m, 0.26, 0.36, -0.24, 0.30, 0.26, 0.28, 2.5);
      return;
    }

    // --- JERSEY: Graceful symmetrical center-parted doe bangs -> royal crown plume ---
    case 'jerseyBase': {
      appendHemisphere(m, 0, 0, 0.02, 0.60, 0.30, 0.46, c, r, 4, 10);
      appendSweepLock(m, fawnCurtainLock, [-0.12, 0.01, 0.04], -0.34, 0.16, 0.90, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [0.12, 0.01, 0.04], 0.34, -0.16, 0.90, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [-0.30, -0.02, -0.02], -0.58, 0.34, 0.80, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [0.30, -0.02, -0.02], 0.58, -0.34, 0.80, c, r, 8);
      appendSphere(m, 0, 0.24, 0.02, 0.18, 0.14, 0.22, c, r, 4, 8);
      return;
    }
    case 'jerseyMid': {
      appendHemisphere(m, 0, 0.02, 0.02, 0.68, 0.36, 0.52, c, r, 4, 10);
      appendSweepLock(m, royalPlumeLock, [0.0, 0.05, -0.02], 0.0, 0.0, 0.95, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [-0.14, 0.02, 0.06], -0.32, 0.14, 0.98, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [0.14, 0.02, 0.06], 0.32, -0.14, 0.98, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [-0.36, -0.01, 0.0], -0.56, 0.32, 0.88, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [0.36, -0.01, 0.0], 0.56, -0.32, 0.88, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [-0.52, -0.04, -0.08], -0.74, 0.46, 0.74, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [0.52, -0.04, -0.08], 0.74, -0.46, 0.74, c, r, 8);
      return;
    }
    case 'jerseyFull': {
      appendHemisphere(m, 0, 0.02, 0.0, 0.76, 0.42, 0.58, c, r, 4, 10);
      appendSweepLock(m, royalPlumeLock, [0.0, 0.08, -0.02], 0.0, 0.0, 1.18, c, r, 8);
      appendSweepLock(m, royalPlumeLock, [-0.18, 0.04, -0.04], -0.26, 0.18, 1.02, c, r, 8);
      appendSweepLock(m, royalPlumeLock, [0.18, 0.04, -0.04], 0.26, -0.18, 1.02, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [-0.16, 0.02, 0.08], -0.34, 0.16, 1.06, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [0.16, 0.02, 0.08], 0.34, -0.16, 1.06, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [-0.40, 0.0, 0.0], -0.58, 0.34, 0.96, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [0.40, 0.0, 0.0], 0.58, -0.34, 0.96, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [-0.60, -0.03, -0.08], -0.78, 0.48, 0.82, c, r, 8);
      appendSweepLock(m, fawnCurtainLock, [0.60, -0.03, -0.08], 0.78, -0.48, 0.82, c, r, 8);
      return;
    }

    // --- WAGYU: Lacquered Samurai Chonmage topknot -> Kabuto Shogun Crest ---
    case 'wagyuBase': {
      const sleekR = Math.min(r, 0.38);
      appendHemisphere(m, 0, 0, 0.0, 0.64, 0.30, 0.48, c, sleekR, 4, 10);
      appendSweepLock(m, samuraiTopknotLock, [0.0, 0.04, -0.04], 0.0, 0.0, 0.92, c, sleekR, 8);
      // Chonmage tie collar + neat temple locks
      appendSphere(m, 0.0, 0.36, -0.02, 0.24, 0.11, 0.22, c, sleekR, 4, 8);
      appendSweepLock(m, browLock, [-0.20, -0.02, 0.04], -0.34, 0.20, 0.72, c, sleekR, 8);
      appendSweepLock(m, browLock, [0.20, -0.02, 0.04], 0.34, -0.20, 0.72, c, sleekR, 8);
      return;
    }
    case 'wagyuMid': {
      const sleekR = Math.min(r, 0.34);
      appendHemisphere(m, 0, 0.02, 0.0, 0.74, 0.36, 0.56, c, sleekR, 4, 10);
      appendSweepLock(m, samuraiTopknotLock, [0.0, 0.06, -0.04], 0.0, 0.0, 1.08, c, sleekR, 8);
      appendSphere(m, 0.0, 0.42, -0.02, 0.28, 0.13, 0.25, c, sleekR, 4, 8);
      appendSweepLock(m, kabutoWingLock, [-0.26, 0.04, -0.02], 0.48, 0.44, 0.92, c, sleekR, 8);
      appendSweepLock(m, kabutoWingLock, [0.26, 0.04, -0.02], -0.48, -0.44, 0.92, c, sleekR, 8);
      appendSweepLock(m, browLock, [-0.22, -0.01, 0.06], -0.36, 0.22, 0.80, c, sleekR, 8);
      appendSweepLock(m, browLock, [0.22, -0.01, 0.06], 0.36, -0.22, 0.80, c, sleekR, 8);
      return;
    }
    case 'wagyuFull': {
      const sleekR = Math.min(r, 0.28);
      appendHemisphere(m, 0, 0.02, 0.0, 0.84, 0.42, 0.64, c, sleekR, 4, 10);
      appendSweepLock(m, samuraiTopknotLock, [0.0, 0.08, -0.04], 0.0, 0.0, 1.24, c, sleekR, 8);
      appendSphere(m, 0.0, 0.48, -0.02, 0.32, 0.15, 0.28, c, sleekR, 4, 8);
      appendSweepLock(m, royalPlumeLock, [-0.20, 0.06, -0.06], -0.28, 0.22, 1.04, c, sleekR, 8);
      appendSweepLock(m, royalPlumeLock, [0.20, 0.06, -0.06], 0.28, -0.22, 1.04, c, sleekR, 8);
      appendSweepLock(m, kabutoWingLock, [-0.30, 0.04, -0.02], 0.50, 0.46, 1.08, c, sleekR, 8);
      appendSweepLock(m, kabutoWingLock, [0.30, 0.04, -0.02], -0.50, -0.46, 1.08, c, sleekR, 8);
      appendSweepLock(m, kabutoWingLock, [-0.48, -0.01, -0.08], 0.68, 0.62, 0.90, c, sleekR, 8);
      appendSweepLock(m, kabutoWingLock, [0.48, -0.01, -0.08], -0.68, -0.62, 0.90, c, sleekR, 8);
      appendSweepLock(m, browLock, [-0.24, -0.01, 0.08], -0.38, 0.24, 0.88, c, sleekR, 8);
      appendSweepLock(m, browLock, [0.24, -0.01, 0.08], 0.38, -0.24, 0.88, c, sleekR, 8);
      return;
    }

    // --- LIMOUSIN: Bold athletic French pompadour -> Lion-Mane Crown ---
    case 'limousinBase': {
      appendHemisphere(m, 0, 0, 0.02, 0.66, 0.34, 0.50, c, r, 4, 10);
      appendSweepLock(m, pompadourLock, [0.0, 0.04, 0.0], 0.0, 0.0, 0.94, c, r, 8);
      appendSweepLock(m, browLock, [-0.22, -0.01, 0.02], -0.28, 0.24, 0.86, c, r, 8);
      appendSweepLock(m, browLock, [0.22, -0.01, 0.02], 0.28, -0.24, 0.86, c, r, 8);
      appendSweepLock(m, browLock, [-0.42, -0.03, -0.06], -0.46, 0.42, 0.72, c, r, 8);
      appendSweepLock(m, browLock, [0.42, -0.03, -0.06], 0.46, -0.42, 0.72, c, r, 8);
      return;
    }
    case 'limousinMid': {
      appendHemisphere(m, 0, 0.02, 0.02, 0.76, 0.40, 0.58, c, r, 4, 10);
      appendSweepLock(m, pompadourLock, [0.0, 0.06, 0.02], 0.0, 0.0, 1.08, c, r, 8);
      appendSweepLock(m, pompadourLock, [-0.20, 0.02, -0.02], -0.24, 0.22, 0.96, c, r, 8);
      appendSweepLock(m, pompadourLock, [0.20, 0.02, -0.02], 0.24, -0.22, 0.96, c, r, 8);
      appendSweepLock(m, sweptBackLock, [-0.34, 0.02, -0.06], 0.42, 0.36, 0.86, c, r, 8);
      appendSweepLock(m, sweptBackLock, [0.34, 0.02, -0.06], -0.42, -0.36, 0.86, c, r, 8);
      appendSweepLock(m, browLock, [-0.48, -0.03, -0.06], -0.52, 0.46, 0.80, c, r, 8);
      appendSweepLock(m, browLock, [0.48, -0.03, -0.06], 0.52, -0.46, 0.80, c, r, 8);
      return;
    }
    case 'limousinFull': {
      appendHemisphere(m, 0, 0.02, 0.0, 0.86, 0.46, 0.66, c, r, 4, 10);
      appendSphere(m, 0, 0.34, -0.04, 0.56, 0.34, 0.44, c, r, 4, 8);
      appendSweepLock(m, pompadourLock, [0.0, 0.08, 0.02], 0.0, 0.0, 1.24, c, r, 8);
      appendSweepLock(m, pompadourLock, [-0.22, 0.04, -0.02], -0.24, 0.22, 1.10, c, r, 8);
      appendSweepLock(m, pompadourLock, [0.22, 0.04, -0.02], 0.24, -0.22, 1.10, c, r, 8);
      appendSweepLock(m, sweptBackLock, [-0.36, 0.04, -0.06], 0.40, 0.34, 1.02, c, r, 8);
      appendSweepLock(m, sweptBackLock, [0.36, 0.04, -0.06], -0.40, -0.34, 1.02, c, r, 8);
      appendSweepLock(m, sweptBackLock, [-0.54, 0.0, -0.10], 0.58, 0.50, 0.88, c, r, 8);
      appendSweepLock(m, sweptBackLock, [0.54, 0.0, -0.10], -0.58, -0.50, 0.88, c, r, 8);
      appendSweepLock(m, browLock, [-0.48, -0.02, -0.04], -0.52, 0.46, 0.90, c, r, 8);
      appendSweepLock(m, browLock, [0.48, -0.02, -0.04], 0.52, -0.46, 0.90, c, r, 8);
      return;
    }

    default: {
      // Basic jambul (kept for breeds without T1-T5)
      appendHemisphere(m, 0, 0, 0, 0.56, 0.30, 0.42, c, r, 4, 10);
      appendCurvedHairLock(m, [0.0, 0.0, 0.02], 0.0, 0.0, 1.0, c, r, 8);
      appendCurvedHairLock(m, [-0.22, -0.01, -0.01], -0.22, 0.22, 0.92, c, r, 8);
      appendCurvedHairLock(m, [0.22, -0.01, -0.01], 0.22, -0.22, 0.92, c, r, 8);
      appendCurvedHairLock(m, [-0.40, -0.03, -0.06], -0.44, 0.40, 0.80, c, r, 8);
      appendCurvedHairLock(m, [0.40, -0.03, -0.06], 0.44, -0.40, 0.80, c, r, 8);
    }
  }
}

function appendIsoRawToLocal(
  target: RawMeshData,
  iso: RawMeshData,
  sx: number,
  sy: number,
  sz: number
) {
  const vBase = target.positions.length / 3;
  for (let i = 0; i < iso.positions.length; i += 3) {
    target.positions.push(
      iso.positions[i] / sx,
      iso.positions[i + 1] / sy,
      iso.positions[i + 2] / sz
    );
    const n = normalize3([
      iso.normals[i] * sx,
      iso.normals[i + 1] * sy,
      iso.normals[i + 2] * sz,
    ]);
    target.normals.push(n[0], n[1], n[2]);
  }
  target.colors.push(...iso.colors);
  target.roughness.push(...iso.roughness);
  for (let i = 0; i < iso.wirePairs.length; i++) {
    target.wirePairs.push(vBase + iso.wirePairs[i]);
  }
  for (let i = 0; i < iso.quadFaces.length; i++) {
    const idx = iso.quadFaces[i];
    target.quadFaces.push(idx === -1 ? -1 : vBase + idx);
  }
}

function buildStyledHornMesh(
  targetMesh: RawMeshData,
  acc: CompiledAccessory,
  c: Vec3,
  rough: number
) {
  const style = acc.hornStyle;
  if (!style || style === 'default') return;

  const wm = acc.worldMatrix;
  const c0: Vec3 = [wm[0], wm[1], wm[2]];
  const c1: Vec3 = [wm[4], wm[5], wm[6]];
  const c2: Vec3 = [wm[8], wm[9], wm[10]];
  const sx = Math.hypot(c0[0], c0[1], c0[2]) || 0.05;
  const sy = Math.hypot(c1[0], c1[1], c1[2]) || 0.25;
  const sz = Math.hypot(c2[0], c2[1], c2[2]) || 0.05;
  const e0 = normalize3(c0);
  const e1 = normalize3(c1);
  const e2 = normalize3(c2);

  const sideSign = acc.mirrorSign === -1 ? -1 : 1;
  const outW: Vec3 = [sideSign, 0, 0];
  const upW: Vec3 = [0, 1, 0];
  const fwdW: Vec3 = [0, 0, 1];
  const stemW: Vec3 = e1;

  const toIso = (w: Vec3): Vec3 => [
    dot3(e0, w),
    dot3(e1, w),
    dot3(e2, w),
  ];

  const baseR = Math.max(0.032, (sx + sz) * 0.52);
  const span = Math.max(sy * 1.4, sx * 2.6);
  const iso = createEmptyRaw();

  const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const tipCol: Vec3 =
    lum > 0.78
      ? [Math.min(1, c[0] * 0.96), Math.max(0.45, c[1] * 0.72), Math.max(0.48, c[2] * 0.76)]
      : [Math.min(1, c[0] * 0.35 + 0.56), Math.min(1, c[1] * 0.35 + 0.44), Math.min(1, c[2] * 0.35 + 0.20)];

  const mixCol = (t: number): Vec3 => [
    c[0] * (1 - t) + tipCol[0] * t,
    c[1] * (1 - t) + tipCol[1] * t,
    c[2] * (1 - t) + tipCol[2] * t,
  ];

  const worldOffsetToIso = (oAmt: number, uAmt: number, fAmt: number): Vec3 => {
    const wx = outW[0] * oAmt * span + upW[0] * uAmt * span + fwdW[0] * fAmt * span;
    const wy = outW[1] * oAmt * span + upW[1] * uAmt * span + fwdW[1] * fAmt * span;
    const wz = outW[2] * oAmt * span + upW[2] * uAmt * span + fwdW[2] * fAmt * span;
    return toIso([wx, wy, wz]);
  };

  if (style === 'ramSpiral') {
    const steps = 28;
    const pts: Vec3[] = [[0, 0, 0]];
    const radii: number[] = [0];
    const cols: Vec3[] = [c];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const theta = t * Math.PI * 1.76;
      const R = 0.215 * (1 - 0.18 * t);
      const o = 0.54 * (1 - Math.exp(-t * 4.2)) + 0.14 * Math.pow(t, 2.2);
      const u = R * Math.sin(theta) + 0.02 * t;
      const f = -R * (1 - Math.cos(theta)) + 0.04 * Math.pow(t, 2.0);
      const wPt = worldOffsetToIso(o, u, f);
      const stemLift = (1 - Math.min(1, t / 0.14)) * baseR * 0.18;
      pts.push([
        wPt[0] + toIso(stemW)[0] * stemLift,
        wPt[1] + toIso(stemW)[1] * stemLift,
        wPt[2] + toIso(stemW)[2] * stemLift,
      ]);
      const rib = 1 + 0.085 * Math.sin(t * Math.PI * 18) * (1 - t * 0.7);
      const rVal = i === steps ? 0 : Math.max(0.008, baseR * 1.24 * Math.pow(1 - t, 0.56) * rib);
      radii.push(rVal);
      cols.push(mixCol(Math.max(0, Math.min(1, (t - 0.42) / 0.52))));
    }
    appendTaperedBranch(iso, pts, radii, cols, rough, 12);
  } else if (style === 'lyreCrown') {
    const steps = 22;
    const pts: Vec3[] = [[0, 0, 0]];
    const radii: number[] = [0];
    const cols: Vec3[] = [c];
    const stemIso = toIso(stemW);

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const o =
        0.36 * Math.sin(t * Math.PI * 0.78) +
        0.11 * Math.sin(t * Math.PI) -
        0.16 * Math.pow(t, 2.3);
      const u = 0.96 * Math.pow(t, 0.9);
      const f = -0.14 * Math.sin(t * Math.PI) + 0.18 * Math.pow(t, 2.2);
      const wPt = worldOffsetToIso(o, u, f);
      const stemLift = (1 - Math.min(1, t / 0.12)) * baseR * 0.18;
      pts.push([
        wPt[0] + stemIso[0] * stemLift,
        wPt[1] + stemIso[1] * stemLift,
        wPt[2] + stemIso[2] * stemLift,
      ]);
      const rVal = i === steps ? 0 : Math.max(0.007, baseR * 1.12 * Math.pow(1 - t, 0.62));
      radii.push(rVal);
      cols.push(mixCol(Math.max(0, Math.min(1, (t - 0.52) / 0.44))));
    }
    appendTaperedBranch(iso, pts, radii, cols, rough, 12);

    // Sculpted metallic royal collar band near horn base
    const collarGold: Vec3 = [0.92, 0.76, 0.34];
    const collarPts: Vec3[] = [];
    const collarR: number[] = [];
    const collarCols: Vec3[] = [];
    for (let k = 0; k <= 6; k++) {
      const s = k / 6;
      const t = 0.06 + s * 0.12;
      const o =
        0.36 * Math.sin(t * Math.PI * 0.78) +
        0.11 * Math.sin(t * Math.PI) -
        0.16 * Math.pow(t, 2.3);
      const u = 0.96 * Math.pow(t, 0.9);
      const f = -0.14 * Math.sin(t * Math.PI) + 0.18 * Math.pow(t, 2.2);
      collarPts.push(worldOffsetToIso(o, u, f));
      const profile = Math.sin(s * Math.PI);
      collarR.push(k === 0 || k === 6 ? 0 : baseR * (1.16 + 0.22 * profile));
      collarCols.push(collarGold);
    }
    appendTaperedBranch(iso, collarPts, collarR, collarCols, 0.18, 12);
  } else if (style === 'helixTwist') {
    const steps = 32;
    const pts: Vec3[] = [[0, 0, 0]];
    const radii: number[] = [0];
    const cols: Vec3[] = [c];
    const stemIso = toIso(stemW);

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const oC = 0.36 * Math.pow(t, 0.85);
      const uC = 0.96 * t;
      const fC = -0.28 * Math.pow(t, 1.35);

      const fadeIn = Math.min(1, t / 0.12);
      const helAmp = 0.088 * Math.sin(Math.pow(t, 0.85) * Math.PI) * fadeIn;
      const helAngle = t * Math.PI * 2 * 1.85;

      const o = oC + helAmp * Math.cos(helAngle);
      const u = uC + helAmp * 0.25 * Math.sin(helAngle);
      const f = fC + helAmp * Math.sin(helAngle);

      const wPt = worldOffsetToIso(o, u, f);
      const stemLift = (1 - Math.min(1, t / 0.12)) * baseR * 0.18;
      pts.push([
        wPt[0] + stemIso[0] * stemLift,
        wPt[1] + stemIso[1] * stemLift,
        wPt[2] + stemIso[2] * stemLift,
      ]);
      const flute = 1 + 0.09 * Math.sin(helAngle * 2);
      const rVal = i === steps ? 0 : Math.max(0.007, baseR * 0.98 * Math.pow(1 - t, 0.62) * flute);
      radii.push(rVal);
      cols.push(mixCol(Math.max(0, Math.min(1, (t - 0.45) / 0.5))));
    }
    appendTaperedBranch(iso, pts, radii, cols, Math.min(rough, 0.3), 12);
  } else if (style === 'royalCrescent') {
    const steps = 24;
    const pts: Vec3[] = [[0, 0, 0]];
    const radii: number[] = [0];
    const cols: Vec3[] = [c];
    const stemIso = toIso(stemW);

    const crescentAt = (t: number): [number, number, number] => [
      0.28 * Math.sin(t * Math.PI * 0.65) - 0.44 * Math.pow(t, 1.75),
      0.72 * Math.sin(t * Math.PI * 0.58),
      0.08 * Math.sin(t * Math.PI) - 0.04 * t,
    ];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const [o, u, f] = crescentAt(t);
      const wPt = worldOffsetToIso(o, u, f);
      const stemLift = (1 - Math.min(1, t / 0.12)) * baseR * 0.18;
      pts.push([
        wPt[0] + stemIso[0] * stemLift,
        wPt[1] + stemIso[1] * stemLift,
        wPt[2] + stemIso[2] * stemLift,
      ]);
      const bulge = 0.62 + 0.68 * Math.sin(Math.pow(t, 0.65) * Math.PI);
      const rVal = i === steps ? 0 : Math.max(0.007, baseR * bulge * Math.pow(1 - t, 0.34));
      radii.push(rVal);
      cols.push(mixCol(Math.max(0, Math.min(1, (t - 0.55) / 0.42))));
    }
    appendTaperedBranch(iso, pts, radii, cols, rough, 12);

    // Royal bezel band + gem jewel nestled on the outer crescent shoulder
    const isPastel = c[0] > 0.85 && c[2] > 0.78;
    const bezelCol: Vec3 = isPastel ? [0.92, 0.68, 0.58] : [0.93, 0.76, 0.32];
    const gemCol: Vec3 = isPastel ? [0.96, 0.46, 0.62] : [0.28, 0.84, 0.94];

    const bezelPts: Vec3[] = [];
    const bezelR: number[] = [];
    const bezelCols: Vec3[] = [];
    for (let k = 0; k <= 6; k++) {
      const s = k / 6;
      const t = 0.24 + s * 0.14;
      const [o, u, f] = crescentAt(t);
      bezelPts.push(worldOffsetToIso(o, u, f));
      const profile = Math.sin(s * Math.PI);
      const hostR = baseR * (0.62 + 0.68 * Math.sin(Math.pow(t, 0.65) * Math.PI)) * Math.pow(1 - t, 0.34);
      bezelR.push(k === 0 || k === 6 ? 0 : hostR + baseR * 0.22 * profile);
      bezelCols.push(bezelCol);
    }
    appendTaperedBranch(iso, bezelPts, bezelR, bezelCols, 0.18, 12);

    const [go, gu, gf] = crescentAt(0.31);
    const gemCenterW: Vec3 = [
      (outW[0] * (go + 0.04) + upW[0] * gu + fwdW[0] * (gf + 0.06)) * span,
      (outW[1] * (go + 0.04) + upW[1] * gu + fwdW[1] * (gf + 0.06)) * span,
      (outW[2] * (go + 0.04) + upW[2] * gu + fwdW[2] * (gf + 0.06)) * span,
    ];
    const gemIso = toIso(gemCenterW);
    const gemR = baseR * 0.56;
    appendSphere(iso, gemIso[0], gemIso[1], gemIso[2], gemR, gemR, gemR, gemCol, 0.06, 5, 10);
  } else if (style === 'kuduFork') {
    const steps = 26;
    const pts: Vec3[] = [[0, 0, 0]];
    const radii: number[] = [0];
    const cols: Vec3[] = [c];
    const stemIso = toIso(stemW);

    const kuduTipCol: Vec3 =
      lum > 0.78 && c[2] > c[0]
        ? [0.60, 0.34, 0.88]
        : lum > 0.78
          ? [0.90, 0.68, 0.24]
          : tipCol;
    const mixKuduCol = (t: number): Vec3 => [
      c[0] * (1 - t) + kuduTipCol[0] * t,
      c[1] * (1 - t) + kuduTipCol[1] * t,
      c[2] * (1 - t) + kuduTipCol[2] * t,
    ];

    const beamAt = (t: number): [number, number, number] => {
      const oC = 0.44 * Math.pow(t, 0.88);
      const uC = 0.82 * t;
      const fC = -0.18 * Math.pow(t, 1.35);
      const fadeIn = Math.min(1, t / 0.14);
      const helAmp = 0.062 * Math.sin(Math.pow(t, 0.85) * Math.PI) * fadeIn;
      const helAngle = t * Math.PI * 2 * 1.25;
      return [
        oC + helAmp * Math.cos(helAngle),
        uC + helAmp * 0.22 * Math.sin(helAngle),
        fC + helAmp * Math.sin(helAngle),
      ];
    };

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const [o, u, f] = beamAt(t);
      const wPt = worldOffsetToIso(o, u, f);
      const stemLift = (1 - Math.min(1, t / 0.12)) * baseR * 0.18;
      pts.push([
        wPt[0] + stemIso[0] * stemLift,
        wPt[1] + stemIso[1] * stemLift,
        wPt[2] + stemIso[2] * stemLift,
      ]);
      const helAngle = t * Math.PI * 2 * 1.25;
      const flute = 1 + 0.075 * Math.sin(helAngle * 2);
      const rVal = i === steps ? 0 : Math.max(0.007, baseR * 0.94 * Math.pow(1 - t, 0.62) * flute);
      radii.push(rVal);
      cols.push(mixKuduCol(Math.max(0, Math.min(1, (t - 0.46) / 0.48))));
    }
    appendTaperedBranch(iso, pts, radii, cols, Math.min(rough, 0.28), 12);

    // Single slanted-Y fork sprouting cleanly forward-and-upward near mid-shaft (compact, never eclipses Longhorn)
    const forkT0 = 0.46;
    const [bo, bu, bf] = beamAt(forkT0);
    const fSteps = 12;
    const fPts: Vec3[] = [];
    const fRadii: number[] = [];
    const fCols: Vec3[] = [];
    for (let k = 0; k <= fSteps; k++) {
      const s = k / fSteps;
      const fo = bo - 0.06 * s + 0.025 * Math.sin(s * Math.PI);
      const fu = bu + 0.34 * Math.pow(s, 0.88);
      const ff = bf + 0.25 * Math.sin(s * Math.PI * 0.68) + 0.03 * Math.sin(s * Math.PI * 2.0);
      fPts.push(worldOffsetToIso(fo, fu, ff));
      const rBase = baseR * 0.60 * Math.pow(1 - forkT0, 0.62);
      fRadii.push(k === 0 || k === fSteps ? 0 : Math.max(0.006, rBase * Math.pow(1 - s, 0.68)));
      fCols.push(mixKuduCol(Math.max(0, Math.min(1, (s - 0.28) / 0.64))));
    }
    appendTaperedBranch(iso, fPts, fRadii, fCols, Math.min(rough, 0.26), 12);

    // Subtle metallic/crystal collar ring just beneath the Y junction
    const bandCol: Vec3 =
      lum > 0.78 && c[2] > c[0] ? [0.76, 0.56, 0.96] : [0.92, 0.76, 0.34];
    const bPts: Vec3[] = [];
    const bRadii: number[] = [];
    const bCols: Vec3[] = [];
    for (let k = 0; k <= 6; k++) {
      const s = k / 6;
      const t = 0.35 + s * 0.09;
      const [o, u, f] = beamAt(t);
      bPts.push(worldOffsetToIso(o, u, f));
      const hostR = baseR * 0.94 * Math.pow(1 - t, 0.62);
      bRadii.push(k === 0 || k === 6 ? 0 : hostR + baseR * 0.16 * Math.sin(s * Math.PI));
      bCols.push(bandCol);
    }
    appendTaperedBranch(iso, bPts, bRadii, bCols, 0.18, 12);
  } else if (style === 'bullForward') {
    const steps = 26;
    const pts: Vec3[] = [[0, 0, 0]];
    const radii: number[] = [0];
    const cols: Vec3[] = [c];
    const stemIso = toIso(stemW);

    const bullTipCol: Vec3 =
      lum > 0.78 && c[0] > c[2]
        ? [0.76, 0.22, 0.26]
        : lum > 0.78
          ? [0.88, 0.62, 0.22]
          : tipCol;
    const mixBullCol = (t: number): Vec3 => [
      c[0] * (1 - t) + bullTipCol[0] * t,
      c[1] * (1 - t) + bullTipCol[1] * t,
      c[2] * (1 - t) + bullTipCol[2] * t,
    ];

    const bullAt = (t: number): [number, number, number] => {
      // Sweeps outward, dips gently down past the cheeks, charges forward, then hooks upward
      const o =
        0.44 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.5) -
        0.14 * Math.pow(Math.max(0, t - 0.35) / 0.65, 1.45);
      const u =
        -0.16 * Math.sin(t * Math.PI) +
        0.52 * Math.pow(Math.max(0, t - 0.22) / 0.78, 1.65);
      const f =
        0.56 * Math.sin(Math.pow(t, 0.85) * Math.PI * 0.72) +
        0.08 * Math.pow(t, 2.0);
      return [o, u, f];
    };

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const [o, u, f] = bullAt(t);
      const wPt = worldOffsetToIso(o, u, f);
      const stemLift = (1 - Math.min(1, t / 0.12)) * baseR * 0.18;
      pts.push([
        wPt[0] + stemIso[0] * stemLift,
        wPt[1] + stemIso[1] * stemLift,
        wPt[2] + stemIso[2] * stemLift,
      ]);
      const rib = 1 + 0.065 * Math.sin(t * Math.PI * 16) * Math.max(0, 1 - t * 1.5);
      const rVal =
        i === steps ? 0 : Math.max(0.007, baseR * 1.14 * Math.pow(1 - t, 0.58) * rib);
      radii.push(rVal);
      cols.push(mixBullCol(Math.max(0, Math.min(1, (t - 0.45) / 0.48))));
    }
    appendTaperedBranch(iso, pts, radii, cols, Math.min(rough, 0.26), 12);

    // Sculpted royal collar band along the cheek sweep
    const collarCol: Vec3 =
      lum > 0.78 && c[0] > c[2] ? [0.92, 0.56, 0.52] : [0.94, 0.76, 0.32];
    const bPts: Vec3[] = [];
    const bRadii: number[] = [];
    const bCols: Vec3[] = [];
    for (let k = 0; k <= 6; k++) {
      const s = k / 6;
      const t = 0.19 + s * 0.11;
      const [o, u, f] = bullAt(t);
      bPts.push(worldOffsetToIso(o, u, f));
      const hostR = baseR * 1.14 * Math.pow(1 - t, 0.58);
      bRadii.push(k === 0 || k === 6 ? 0 : hostR + baseR * 0.18 * Math.sin(s * Math.PI));
      bCols.push(collarCol);
    }
    appendTaperedBranch(iso, bPts, bRadii, bCols, 0.18, 12);
  }

  appendIsoRawToLocal(targetMesh, iso, sx, sy, sz);
}

function appendStyledEyeDome(m: RawMeshData, c: Vec3, rough: number) {
  const rx = 1.0;
  const ry = 0.86;
  const rz = 1.0;
  const segs = 24;
  const eyeRough = Math.min(rough, 0.10);
  const isDarkEye = Math.max(c[0], c[1], c[2]) < 0.14;

  const scleraCol: Vec3 = [0.97, 0.97, 0.96];
  const limbalCol: Vec3 = isDarkEye
    ? c
    : [c[0] * 0.42, c[1] * 0.42, c[2] * 0.42];
  const irisOuterCol: Vec3 = c;
  const irisInnerCol: Vec3 = isDarkEye
    ? c
    : [
        Math.min(1, c[0] * 1.14),
        Math.min(1, c[1] * 1.14),
        Math.min(1, c[2] * 1.14),
      ];
  const pupilCol: Vec3 = [0.04, 0.04, 0.06];

  // Radial ring boundaries (rho = 1.0 at head contact rim -> 0.0 at dome peak)
  // bandCol is the flat quad-ring color between ring[i] and ring[i + 1]
  const bands: { rho: number; bandCol: Vec3 }[] = isDarkEye
    ? [
        { rho: 1.0, bandCol: scleraCol },
        { rho: 0.9, bandCol: scleraCol },
        { rho: 0.78, bandCol: c },
        { rho: 0.62, bandCol: c },
        { rho: 0.44, bandCol: pupilCol },
        { rho: 0.22, bandCol: pupilCol },
        { rho: 0.0, bandCol: pupilCol },
      ]
    : [
        { rho: 1.0, bandCol: scleraCol },
        { rho: 0.88, bandCol: scleraCol },
        { rho: 0.75, bandCol: limbalCol },
        { rho: 0.7, bandCol: irisOuterCol },
        { rho: 0.55, bandCol: irisInnerCol },
        { rho: 0.4, bandCol: pupilCol },
        { rho: 0.2, bandCol: pupilCol },
        { rho: 0.0, bandCol: pupilCol },
      ];

  const verts: { p: Vec3; n: Vec3 }[][] = [];
  for (let i = 0; i < bands.length; i++) {
    const rho = bands[i].rho;
    const py = Math.sqrt(Math.max(0, 1 - rho * rho)) * ry;
    const row: { p: Vec3; n: Vec3 }[] = [];
    for (let j = 0; j < segs; j++) {
      const th = (j / segs) * Math.PI * 2;
      const px = Math.cos(th) * rho * rx;
      const pz = Math.sin(th) * rho * rz;
      const n: Vec3 =
        rho < 1e-4
          ? [0, 1, 0]
          : normalize3([px / (rx * rx), py / (ry * ry), pz / (rz * rz)]);
      row.push({ p: [px, py, pz], n });
    }
    verts.push(row);
  }

  // Flat closed base cap at y = 0 (sclera color, facing -Y into head)
  pushRingQuadCap(m, verts[0], scleraCol, eyeRough, false, [0, -1, 0]);

  for (let i = 0; i < bands.length - 1; i++) {
    const bandCol = bands[i].bandCol;
    const rhoNext = bands[i + 1].rho;
    if (rhoNext > 1e-4) {
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = verts[i][j];
        const b = verts[i + 1][j];
        const d = verts[i + 1][jn];
        const e = verts[i][jn];
        pushQuad(m, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, bandCol, eyeRough);
      }
    } else {
      const tipCenter: Vec3 = [0, ry, 0];
      const tipN: Vec3 = [0, 1, 0];
      const capRing = verts[i].map((v) => ({
        p: [
          v.p[0] * 0.25 + tipCenter[0] * 0.75,
          v.p[1] * 0.25 + tipCenter[1] * 0.75,
          v.p[2] * 0.25 + tipCenter[2] * 0.75,
        ] as Vec3,
        n: normalize3([v.n[0] + tipN[0], v.n[1] + tipN[1], v.n[2] + tipN[2]]),
      }));
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a = verts[i][j];
        const b = capRing[j];
        const d = capRing[jn];
        const e = verts[i][jn];
        pushQuad(m, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, bandCol, eyeRough);
      }
      pushRingQuadCap(m, capRing, bandCol, eyeRough, true, tipN);
    }
  }
}

function buildLocalAccessoryMesh(acc: CompiledAccessory): RawMeshData {
  const m = createEmptyRaw();
  const c = acc.color;
  const r = acc.roughness;

  switch (acc.shape) {
    case 'eye': {
      // Exact half-sphere dome (rx=1.0, ry=0.86, rz=1.0) with white sclera, custom iris & dark pupil
      appendStyledEyeDome(m, c, r);
      // Tiny glossy specular catchlight on upper-front quadrant (x=0 keeps left/right mirror symmetric)
      appendSphere(m, 0.0, 0.78, -0.22, 0.16, 0.13, 0.16, [0.99, 0.98, 0.96], 0.06, 4, 8);
      break;
    }
    case 'horn': {
      if (acc.hornStyle && acc.hornStyle !== 'default') {
        buildStyledHornMesh(m, acc, c, r);
        break;
      }
      if (acc.taper > 0.2) {
        // Wide sweeping S-curve Longhorn horn with dark-tipped ivory or stag antler gradient
        const steps = 14;
        const upSign = acc.mirrorSign === -1 ? 1 : -1;
        const tipCol: Vec3 =
          acc.antlerStyle === 'crystalStag'
            ? [0.48, 0.88, 1.0]
            : acc.antlerStyle === 'ironStag'
              ? [0.92, 0.72, 0.32]
              : [0.27, 0.19, 0.14];
        const beamPtAt = (t: number): Vec3 => {
          const downDip = Math.sin(t * Math.PI) * 1.35;
          const upSweep = Math.pow(Math.max(0, t - 0.30) / 0.70, 2.05) * 6.0;
          return [
            upSign * (upSweep - downDip) * acc.taper,
            t * 2.15,
            Math.sin(t * Math.PI * 0.85) * 2.2 * acc.taper,
          ];
        };
        const profile: {
          y: number;
          r: number;
          xOff?: number;
          zOff?: number;
          c?: Vec3;
        }[] = [{ y: 0.0, r: 0.0, xOff: 0, zOff: 0, c }];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const rad = Math.pow(1 - t, 0.65) * 1.05;
          const pt = beamPtAt(t);
          const tipMix = Math.max(0, Math.min(1, (t - 0.56) / 0.40));
          const ringCol: Vec3 = [
            c[0] * (1 - tipMix) + tipCol[0] * tipMix,
            c[1] * (1 - tipMix) + tipCol[1] * tipMix,
            c[2] * (1 - tipMix) + tipCol[2] * tipMix,
          ];
          profile.push({
            y: pt[1],
            r: i === steps ? 0 : Math.max(0.06, rad),
            xOff: pt[0],
            zOff: pt[2],
            c: ringCol,
          });
        }
        appendLatheProfile(m, profile, c, r, 12);

        if (acc.antlerStyle) {
          // 3 symmetrical stag antler prongs sprouting cleanly from the main S-curve beam
          const prongs: { t0: number; dx: number; dy: number; dz: number; baseR: number }[] = [
            { t0: 0.24, dx: 2.35, dy: 0.55, dz: 1.95, baseR: 0.56 },
            { t0: 0.46, dx: 4.15, dy: 0.65, dz: 0.45, baseR: 0.64 },
            { t0: 0.68, dx: 2.95, dy: 1.05, dz: -1.15, baseR: 0.48 },
          ];
          for (const pr of prongs) {
            const p0 = beamPtAt(pr.t0);
            const tinePts: Vec3[] = [];
            const tineRadii: number[] = [];
            const tineCols: Vec3[] = [];
            const tSteps = 8;
            for (let k = 0; k <= tSteps; k++) {
              const s = k / tSteps;
              const bendUp = Math.pow(s, 1.55);
              tinePts.push([
                p0[0] + upSign * pr.dx * (0.45 * s + 0.55 * bendUp),
                p0[1] + pr.dy * s,
                p0[2] + pr.dz * Math.sin(s * Math.PI * 0.52),
              ]);
              tineRadii.push(k === tSteps ? 0 : Math.max(0.05, pr.baseR * Math.pow(1 - s, 0.72)));
              const tm = Math.max(0, Math.min(1, (s - 0.35) / 0.55));
              tineCols.push([
                c[0] * (1 - tm) + tipCol[0] * tm,
                c[1] * (1 - tm) + tipCol[1] * tm,
                c[2] * (1 - tm) + tipCol[2] * tm,
              ]);
            }
            appendTaperedBranch(m, tinePts, tineRadii, tineCols, r, 10);
          }
        }
      } else {
        const bend = acc.bend || 0.5;
        const profile = [{ y: 0.0, r: 0.0, xOff: 0, zOff: 0 }];
        const steps = 7;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const rad = Math.sin((1 - t * 0.85) * Math.PI * 0.5) * (1 - t * 0.35);
          profile.push({
            y: t * 2.1,
            r: i === steps ? 0 : Math.max(0.08, rad),
            xOff: -bend * t * t * 0.95,
            zOff: -bend * t * t * 0.2,
          });
        }
        appendLatheProfile(m, profile, c, r, 10);
      }
      break;
    }
    case 'ear': {
      buildStyledEarMesh(m, acc, c, r);
      break;
    }
    case 'hoof': {
      buildStyledHoofMesh(m, acc.hoofStyle, c, r);
      break;
    }
    case 'bell': {
      const collarColor: Vec3 = [0.88, 0.22, 0.18];
      m.centers = [];
      appendTorus(m, 1.0, 0.13, 0.0, collarColor, 0.45, 22, 8);
      const beforeBell = m.positions.length / 3;
      const bellProfile = [
        { y: -0.62, r: 0.0, zOff: 1.12 },
        { y: -0.62, r: 0.34, zOff: 1.12 },
        { y: -0.48, r: 0.27, zOff: 1.12 },
        { y: -0.20, r: 0.22, zOff: 1.12 },
        { y: -0.04, r: 0.12, zOff: 1.12 },
        { y: 0.02, r: 0.0, zOff: 1.12 },
      ];
      appendLatheProfile(m, bellProfile, c, Math.min(r, 0.22), 12);
      appendSphere(m, 0, -0.66, 1.12, 0.11, 0.11, 0.11, [0.55, 0.38, 0.12], 0.3, 4, 6);
      m.pendantStart = beforeBell;
      const afterBell = m.positions.length / 3;
      for (let k = beforeBell; k < afterBell; k++) {
        m.centers.push(0, 0, 1.0);
      }
      break;
    }
    case 'ribbon': {
      m.centers = [];
      appendTorus(m, 1.0, 0.13, 0.0, c, r, 22, 8);
      const beforeBow = m.positions.length / 3;
      appendSphere(m, 0, 0.0, 1.12, 0.22, 0.2, 0.18, c, r, 5, 8);
      appendSphere(m, -0.44, 0.03, 1.12, 0.36, 0.24, 0.15, c, r, 5, 8);
      appendSphere(m, 0.44, 0.03, 1.12, 0.36, 0.24, 0.15, c, r, 5, 8);
      appendSphere(m, -0.18, -0.32, 1.14, 0.11, 0.32, 0.07, c, r, 4, 6);
      appendSphere(m, 0.18, -0.32, 1.14, 0.11, 0.32, 0.07, c, r, 4, 6);
      const afterBow = m.positions.length / 3;
      for (let k = beforeBow; k < afterBow; k++) {
        m.centers.push(0, 0, 1.0);
      }
      break;
    }
    case 'tailTip': {
      buildStyledTailMesh(m, acc, c, r);
      break;
    }
    case 'furTuft': {
      appendHemisphere(m, 0, 0, 0, 0.85, 0.82, 0.65, c, r, 5, 10);
      appendSphere(m, -0.45, 0.42, 0.12, 0.55, 0.65, 0.48, c, r, 5, 8);
      appendSphere(m, 0.45, 0.42, 0.12, 0.55, 0.65, 0.48, c, r, 5, 8);
      appendSphere(m, 0, 0.68, 0.05, 0.52, 0.72, 0.45, c, r, 5, 8);
      break;
    }
    case 'hairCrest': {
      buildStyledHairCrestMesh(m, acc.crestStyle, c, r);
      break;
    }
    case 'smileCurve': {
      // Clearly visible warm smile arc hugging the front of the peach muzzle
      const segs = 14;
      const ringSegs = 6;
      const arcCurve = 0.26 + acc.bend * 0.16;
      const zCurve = 0.52;
      const tubeR = 0.052;
      const rings: { p: Vec3; n: Vec3; c: Vec3 }[][] = [];
      for (let i = 0; i <= segs; i++) {
        const u = (i / segs) * 2 - 1;
        const cx = u;
        const cy = u * u * arcCurve;
        const cz = -(u * u) * zCurve;
        const tx = 1;
        const ty = 2 * u * arcCurve;
        const tz = -2 * u * zCurve;
        const tLen = Math.hypot(tx, ty, tz) || 1;
        const ux = tx / tLen, uy = ty / tLen, uz = tz / tLen;
        const n1 = normalize3([-uy, ux, 0]);
        const n2 = normalize3([
          uy * n1[2] - uz * n1[1],
          uz * n1[0] - ux * n1[2],
          ux * n1[1] - uy * n1[0],
        ]);
        const endTaper = Math.sin((i / segs) * Math.PI);
        const rad = tubeR * (0.2 + 0.8 * Math.pow(endTaper, 0.35));
        const row: { p: Vec3; n: Vec3; c: Vec3 }[] = [];
        for (let j = 0; j < ringSegs; j++) {
          const th = (j / ringSegs) * Math.PI * 2;
          const ct = Math.cos(th), st = Math.sin(th);
          const nx = n1[0] * ct + n2[0] * st;
          const ny = n1[1] * ct + n2[1] * st;
          const nz = n1[2] * ct + n2[2] * st;
          row.push({
            p: [cx + nx * rad, cy + ny * rad, cz + nz * rad],
            n: normalize3([nx, ny, nz]),
            c: [cx, cy, cz],
          });
        }
        rings.push(row);
      }
      m.centers = [];
      for (let i = 0; i < segs; i++) {
        for (let j = 0; j < ringSegs; j++) {
          const jn = (j + 1) % ringSegs;
          const a = rings[i][j], b = rings[i + 1][j];
          const d = rings[i + 1][jn], e = rings[i][jn];
          pushQuad(
            m,
            a.p, e.p, d.p, b.p,
            a.n, e.n, d.n, b.n,
            c, r,
            a.c, e.c, d.c, b.c
          );
        }
      }
      break;
    }
    case 'udder': {
      // Seamless flared-collar udder pouch + 4 cute rounded teats (~244 tris)
      // Ascending y profile for outward CCW normals; y=0..+0.26 tucks inside belly so zero gap ever shows
      const teatColor: Vec3 = [
        Math.max(0, c[0] * 0.94),
        Math.max(0, c[1] * 0.84),
        Math.max(0, c[2] * 0.87),
      ];
      const pouchProfile = [
        { y: -0.78, r: 0.00 }, // smooth bottom pole
        { y: -0.68, r: 0.50 }, // bottom cushion
        { y: -0.46, r: 0.82 }, // rounded lower belly
        { y: -0.20, r: 0.96 }, // plump upper pouch below belly
        { y: 0.00, r: 1.00 }, // exact belly skin collar (full width!)
        { y: 0.16, r: 0.98 }, // deep inner sleeve inside skin
        { y: 0.34, r: 0.86 }, // tall inner anchor inside belly
        { y: 0.46, r: 0.00 }, // closed cap deep inside belly
      ];
      appendLatheProfile(m, pouchProfile, c, r, 12);

      const tx = 0.34;
      const tzFront = 0.34;
      const tzBack = -0.34;
      const ty = -0.78;
      appendSphere(m, -tx, ty, tzFront, 0.17, 0.32, 0.17, teatColor, r, 4, 6);
      appendSphere(m, tx, ty, tzFront, 0.17, 0.32, 0.17, teatColor, r, 4, 6);
      appendSphere(m, -tx, ty, tzBack, 0.16, 0.30, 0.16, teatColor, r, 4, 6);
      appendSphere(m, tx, ty, tzBack, 0.16, 0.30, 0.16, teatColor, r, 4, 6);
      break;
    }
    default:
      appendSphere(m, 0, 0, 0, 1, 1, 1, c, r, 6, 10);
  }

  return m;
}

function projectPointToSdfSurface(
  prims: CompiledSdfPrim[],
  pt: Vec3,
  targetOffset: number
): Vec3 {
  let px = pt[0];
  let py = pt[1];
  let pz = pt[2];
  for (let iter = 0; iter < 4; iter++) {
    const d = evaluateSdfDistance(prims, px, py, pz) - targetOffset;
    if (Math.abs(d) < 0.0003) break;
    const n = evaluateSdfNormal(prims, px, py, pz, 0.006);
    px -= n[0] * d;
    py -= n[1] * d;
    pz -= n[2] * d;
  }
  return [px, py, pz];
}

function getConformHeight(shape: CompiledAccessory['shape']): number {
  switch (shape) {
    case 'eye':
      return 0.72;
    case 'horn':
      return 0.75;
    case 'ear':
      return 0.58;
    case 'hairCrest':
      return 0.48;
    case 'furTuft':
      return 0.58;
    case 'udder':
      return 0.35;
    default:
      return 0.65;
  }
}

function findBellySurfaceHit(
  prims: CompiledSdfPrim[],
  x: number,
  startY: number,
  z: number,
  maxRise = 0.55
): number | null {
  let y = startY;
  const maxY = startY + maxRise;
  if (evaluateSdfDistance(prims, x, y, z) <= 0) {
    for (let i = 0; i < 16; i++) {
      y -= 0.025;
      if (evaluateSdfDistance(prims, x, y, z) > 0) break;
    }
  }
  let yOut = y;
  while (y < maxY) {
    const yNext = y + 0.022;
    if (evaluateSdfDistance(prims, x, yNext, z) <= 0) {
      let lo = yOut;
      let hi = yNext;
      for (let b = 0; b < 7; b++) {
        const mid = (lo + hi) * 0.5;
        if (evaluateSdfDistance(prims, x, mid, z) <= 0) hi = mid;
        else lo = mid;
      }
      return (lo + hi) * 0.5;
    }
    yOut = yNext;
    y = yNext;
  }
  return null;
}

function computeSmileCurveMorphs(
  acc: CompiledAccessory,
  wm: Float32Array,
  targetPrims: CompiledSdfPrim[],
  shouldConform: boolean,
  baseWorldPositions: number[],
  baseOffset: number
): {
  roundDelta: number[];
  flatDelta: number[];
  chewVec: number[];
} {
  const segs = 14;
  const ringSegs = 6;
  const xAxisW = transformDir(wm, [1, 0, 0]);
  const yAxisW = transformDir(wm, [0, 1, 0]);
  const zAxisW = transformDir(wm, [0, 0, 1]);
  const sxW = Math.hypot(xAxisW[0], xAxisW[1], xAxisW[2]) || 0.22;
  const syW = Math.hypot(yAxisW[0], yAxisW[1], yAxisW[2]) || 0.11;
  const unitUpW = normalize3(yAxisW);
  const unitForwardW = normalize3(zAxisW);
  const minS = Math.min(sxW, syW);
  const tubeWorldR = minS * 0.068;

  // 1. Small round "O" mouth (when head bends down to take food)
  const circleRWorld = minS * 0.34;
  const rx = circleRWorld / sxW;
  const ry = circleRWorld / syW;
  const roundCenterY = 0.09;

  const roundRings: Vec3[][] = [];
  const flatRings: Vec3[][] = [];
  const segWaveVec: Vec3[] = [];
  const segU: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = (i / segs) * 2 - 1;
    segU.push(u);

    // --- A) Small Round "O" ring ---
    {
      const thCurve = u * Math.PI;
      const cx = rx * Math.sin(thCurve);
      const cy = roundCenterY + ry * Math.cos(thCurve);
      const cw = transformPoint(wm, [cx, cy, 0]);
      const cwSurf = shouldConform
        ? projectPointToSdfSurface(targetPrims, cw, acc.normalOffset + 0.0025)
        : cw;
      const surfN = shouldConform
        ? evaluateSdfNormal(targetPrims, cwSurf[0], cwSurf[1], cwSurf[2], 0.006)
        : unitForwardW;

      const tanRaw: Vec3 = [
        rx * Math.cos(thCurve) * xAxisW[0] - ry * Math.sin(thCurve) * yAxisW[0],
        rx * Math.cos(thCurve) * xAxisW[1] - ry * Math.sin(thCurve) * yAxisW[1],
        rx * Math.cos(thCurve) * xAxisW[2] - ry * Math.sin(thCurve) * yAxisW[2],
      ];
      const tanW = normalize3(tanRaw);
      const dtn = dot3(surfN, tanW);
      const n2 = normalize3([
        surfN[0] - tanW[0] * dtn,
        surfN[1] - tanW[1] * dtn,
        surfN[2] - tanW[2] * dtn,
      ]);
      const n1 = normalize3(cross3(n2, tanW));
      const rad = tubeWorldR * 1.05;
      const row: Vec3[] = [];
      for (let j = 0; j < ringSegs; j++) {
        const th = (j / ringSegs) * Math.PI * 2;
        const ct = Math.cos(th);
        const st = Math.sin(th);
        row.push([
          cwSurf[0] + (n1[0] * ct + n2[0] * st) * rad,
          cwSurf[1] + (n1[1] * ct + n2[1] * st) * rad,
          cwSurf[2] + (n1[2] * ct + n2[2] * st) * rad,
        ]);
      }
      roundRings.push(row);
    }

    // --- B) Flat neutral chewing baseline + surface-projected wave axis ---
    {
      const cx = u * 0.90;
      const cy = 0.07 - 0.04 * u * u;
      const cz = -(u * u) * 0.50;
      const cw = transformPoint(wm, [cx, cy, cz]);
      const cwSurf = shouldConform
        ? projectPointToSdfSurface(targetPrims, cw, acc.normalOffset + 0.0025)
        : cw;
      const surfN = shouldConform
        ? evaluateSdfNormal(targetPrims, cwSurf[0], cwSurf[1], cwSurf[2], 0.006)
        : unitForwardW;

      const tanW = normalize3(transformDir(wm, [0.90, -0.08 * u, -1.00 * u]));
      const dtn = dot3(surfN, tanW);
      const n2 = normalize3([
        surfN[0] - tanW[0] * dtn,
        surfN[1] - tanW[1] * dtn,
        surfN[2] - tanW[2] * dtn,
      ]);
      const n1 = normalize3(cross3(n2, tanW));
      const endTaper = Math.sin((i / segs) * Math.PI);
      const rad = tubeWorldR * (0.35 + 0.65 * Math.pow(endTaper, 0.35));
      const row: Vec3[] = [];
      for (let j = 0; j < ringSegs; j++) {
        const th = (j / ringSegs) * Math.PI * 2;
        const ct = Math.cos(th);
        const st = Math.sin(th);
        row.push([
          cwSurf[0] + (n1[0] * ct + n2[0] * st) * rad,
          cwSurf[1] + (n1[1] * ct + n2[1] * st) * rad,
          cwSurf[2] + (n1[2] * ct + n2[2] * st) * rad,
        ]);
      }
      flatRings.push(row);

      const du = dot3(unitUpW, surfN);
      const tanUp = normalize3([
        unitUpW[0] - surfN[0] * du,
        unitUpW[1] - surfN[1] * du,
        unitUpW[2] - surfN[2] * du,
      ]);
      const waveAmp = minS * 0.28 * (0.45 + 0.55 * (1 - 0.35 * u * u));
      if (shouldConform) {
        const cwPlus = projectPointToSdfSurface(
          targetPrims,
          [
            cwSurf[0] + tanUp[0] * waveAmp,
            cwSurf[1] + tanUp[1] * waveAmp,
            cwSurf[2] + tanUp[2] * waveAmp,
          ],
          acc.normalOffset + 0.0026
        );
        const cwMinus = projectPointToSdfSurface(
          targetPrims,
          [
            cwSurf[0] - tanUp[0] * waveAmp,
            cwSurf[1] - tanUp[1] * waveAmp,
            cwSurf[2] - tanUp[2] * waveAmp,
          ],
          acc.normalOffset + 0.0026
        );
        segWaveVec.push([
          (cwPlus[0] - cwMinus[0]) * 0.5,
          (cwPlus[1] - cwMinus[1]) * 0.5,
          (cwPlus[2] - cwMinus[2]) * 0.5,
        ]);
      } else {
        segWaveVec.push([
          tanUp[0] * waveAmp,
          tanUp[1] * waveAmp,
          tanUp[2] * waveAmp,
        ]);
      }
    }
  }

  const roundDelta: number[] = [];
  const flatDelta: number[] = [];
  const chewVec: number[] = [];
  let vPtr = baseOffset;

  const pushMorphVert = (rp: Vec3, fp: Vec3, wv: Vec3, uVal: number) => {
    const bx = baseWorldPositions[vPtr];
    const by = baseWorldPositions[vPtr + 1];
    const bz = baseWorldPositions[vPtr + 2];
    vPtr += 3;
    roundDelta.push(rp[0] - bx, rp[1] - by, rp[2] - bz);
    flatDelta.push(fp[0] - bx, fp[1] - by, fp[2] - bz);
    chewVec.push(wv[0], wv[1], wv[2], uVal);
  };

  for (let i = 0; i < segs; i++) {
    const u0 = segU[i];
    const u1 = segU[i + 1];
    const w0 = segWaveVec[i];
    const w1 = segWaveVec[i + 1];
    for (let j = 0; j < ringSegs; j++) {
      const jn = (j + 1) % ringSegs;
      // Match pushQuad vertex order: (a, e, d) then (a, d, b)
      // where a = [i][j], e = [i][jn], d = [i+1][jn], b = [i+1][j]
      pushMorphVert(roundRings[i][j], flatRings[i][j], w0, u0);
      pushMorphVert(roundRings[i][jn], flatRings[i][jn], w0, u0);
      pushMorphVert(roundRings[i + 1][jn], flatRings[i + 1][jn], w1, u1);
      pushMorphVert(roundRings[i][j], flatRings[i][j], w0, u0);
      pushMorphVert(roundRings[i + 1][jn], flatRings[i + 1][jn], w1, u1);
      pushMorphVert(roundRings[i + 1][j], flatRings[i + 1][j], w1, u1);
    }
  }

  return { roundDelta, flatDelta, chewVec };
}

function appendSurfaceTubeStroke(
  raw: RawMeshData,
  points: { pos: Vec3; radius: number }[],
  surfPrims: CompiledSdfPrim[],
  col: Vec3,
  rough: number,
  ringSegs = 6
): void {
  if (points.length < 3) return;
  const rings: { p: Vec3; n: Vec3 }[][] = [];
  let prevSide: Vec3 = [1, 0, 0];

  for (let i = 0; i < points.length; i++) {
    const pt = points[i].pos;
    const rad = points[i].radius;
    const pPrev = points[Math.max(0, i - 1)].pos;
    const pNext = points[Math.min(points.length - 1, i + 1)].pos;
    const tang = normalize3([
      pNext[0] - pPrev[0],
      pNext[1] - pPrev[1],
      pNext[2] - pPrev[2],
    ]);
    const surfN =
      surfPrims.length > 0
        ? evaluateSdfNormal(surfPrims, pt[0], pt[1], pt[2], 0.008)
        : ([0, 0, 1] as Vec3);
    let side = cross3(tang, surfN);
    const sLen = Math.hypot(side[0], side[1], side[2]);
    if (sLen < 1e-4) {
      side = prevSide;
    } else {
      side = [side[0] / sLen, side[1] / sLen, side[2] / sLen];
      prevSide = side;
    }
    const upN = normalize3(cross3(side, tang));

    const ring: { p: Vec3; n: Vec3 }[] = [];
    for (let j = 0; j < ringSegs; j++) {
      const phi = (j / ringSegs) * Math.PI * 2;
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);
      const nVec = normalize3([
        side[0] * cp + upN[0] * sp,
        side[1] * cp + upN[1] * sp,
        side[2] * cp + upN[2] * sp,
      ]);
      ring.push({
        p: [pt[0] + nVec[0] * rad, pt[1] + nVec[1] * rad, pt[2] + nVec[2] * rad],
        n: nVec,
      });
    }
    rings.push(ring);
  }

  for (let i = 0; i < points.length - 1; i++) {
    const r0 = points[i].radius > 1e-5;
    const r1 = points[i + 1].radius > 1e-5;
    if (r0 && r1) {
      for (let j = 0; j < ringSegs; j++) {
        const jn = (j + 1) % ringSegs;
        const a = rings[i][j];
        const b = rings[i + 1][j];
        const d = rings[i + 1][jn];
        const e = rings[i][jn];
        pushQuad(raw, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, col, rough);
      }
    } else if (!r0 && r1) {
      const baseCenter = rings[i][0].p;
      const capRing = rings[i + 1].map((v) => ({
        p: [
          v.p[0] * 0.25 + baseCenter[0] * 0.75,
          v.p[1] * 0.25 + baseCenter[1] * 0.75,
          v.p[2] * 0.25 + baseCenter[2] * 0.75,
        ] as Vec3,
        n: v.n,
      }));
      for (let j = 0; j < ringSegs; j++) {
        const jn = (j + 1) % ringSegs;
        const a = capRing[j];
        const b = rings[i + 1][j];
        const d = rings[i + 1][jn];
        const e = capRing[jn];
        pushQuad(raw, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, col, rough);
      }
      pushRingQuadCap(raw, capRing, col, rough, false);
    } else if (r0 && !r1) {
      const tipCenter = rings[i + 1][0].p;
      const capRing = rings[i].map((v) => ({
        p: [
          v.p[0] * 0.25 + tipCenter[0] * 0.75,
          v.p[1] * 0.25 + tipCenter[1] * 0.75,
          v.p[2] * 0.25 + tipCenter[2] * 0.75,
        ] as Vec3,
        n: v.n,
      }));
      for (let j = 0; j < ringSegs; j++) {
        const jn = (j + 1) % ringSegs;
        const a = rings[i][j];
        const b = capRing[j];
        const d = capRing[jn];
        const e = rings[i][jn];
        pushQuad(raw, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, col, rough);
      }
      pushRingQuadCap(raw, capRing, col, rough, true);
    }
  }
}

function appendSurfaceBlushPatch(
  raw: RawMeshData,
  cheekCenter: Vec3,
  surfPrims: CompiledSdfPrim[],
  snoutHoriz: Vec3,
  eyeR: number
): void {
  const surfCenter =
    surfPrims.length > 0
      ? projectPointToSdfSurface(surfPrims, cheekCenter, 0.002)
      : cheekCenter;
  const outN =
    surfPrims.length > 0
      ? evaluateSdfNormal(surfPrims, surfCenter[0], surfCenter[1], surfCenter[2], 0.008)
      : ([0, 0, 1] as Vec3);

  let hAxis = cross3([0, 1, 0], outN);
  if (Math.hypot(hAxis[0], hAxis[1], hAxis[2]) < 1e-4) hAxis = [1, 0, 0];
  hAxis = normalize3(hAxis);
  if (dot3(hAxis, snoutHoriz) < 0) {
    hAxis = [-hAxis[0], -hAxis[1], -hAxis[2]];
  }
  const uAxis = normalize3(cross3(outN, hAxis));

  const rx = eyeR * 1.15;
  const ry = eyeR * 0.68;
  const proud = Math.max(0.004, eyeR * 0.085);
  const sink = Math.max(0.004, eyeR * 0.08);

  const col: Vec3 = [1.0, 0.48, 0.64];
  const rough = 0.82;
  const rings = 3;
  const segs = 12;

  const grid: { p: Vec3; n: Vec3 }[][] = [];
  for (let r = 0; r <= rings; r++) {
    const rt = r / rings; // 0 = center peak, 1 = outer rim tucked slightly into cheek
    const domeH = Math.cos(rt * Math.PI * 0.5) * proud - rt * rt * sink;
    const ring: { p: Vec3; n: Vec3 }[] = [];
    for (let j = 0; j < segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      const lx = Math.cos(a) * rx * rt;
      const ly = Math.sin(a) * ry * rt;
      const samplePt: Vec3 = [
        surfCenter[0] + hAxis[0] * lx + uAxis[0] * ly,
        surfCenter[1] + hAxis[1] * lx + uAxis[1] * ly,
        surfCenter[2] + hAxis[2] * lx + uAxis[2] * ly,
      ];
      const baseSurf =
        surfPrims.length > 0
          ? projectPointToSdfSurface(surfPrims, samplePt, 0)
          : samplePt;
      const pN =
        surfPrims.length > 0
          ? evaluateSdfNormal(surfPrims, baseSurf[0], baseSurf[1], baseSurf[2], 0.008)
          : outN;
      const p: Vec3 = [
        baseSurf[0] + pN[0] * domeH,
        baseSurf[1] + pN[1] * domeH,
        baseSurf[2] + pN[2] * domeH,
      ];
      const rimTilt = rt * 0.55;
      const n = normalize3([
        pN[0] + (hAxis[0] * Math.cos(a) + uAxis[0] * Math.sin(a)) * rimTilt,
        pN[1] + (hAxis[1] * Math.cos(a) + uAxis[1] * Math.sin(a)) * rimTilt,
        pN[2] + (hAxis[2] * Math.cos(a) + uAxis[2] * Math.sin(a)) * rimTilt,
      ]);
      ring.push({ p, n });
    }
    grid.push(ring);
  }

  pushRingQuadCap(raw, grid[1], col, rough, false);
  for (let r = 1; r < rings; r++) {
    for (let j = 0; j < segs; j++) {
      const jn = (j + 1) % segs;
      const a = grid[r][j];
      const b = grid[r + 1][j];
      const d = grid[r + 1][jn];
      const e = grid[r][jn];
      pushQuad(raw, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, col, rough);
    }
  }
}

function buildEyeExpressionRawMeshes(
  acc: CompiledAccessory,
  compiled: CompiledScene,
  rig: AnimalRig,
  surfPrims: CompiledSdfPrim[]
): { happyRaw: RawMeshData; refuseRaw: RawMeshData; tuckOffset: Vec3 } {
  const isLeft = acc.boneId === BONE_EYE_L;
  const inDir = rig.eyeInDirs[isLeft ? 0 : 1];
  const outN: Vec3 = [-inDir[0], -inDir[1], -inDir[2]];
  const tuckOffset: Vec3 = [
    inDir[0] * getFacialTuckDepth(rig.scale),
    inDir[1] * getFacialTuckDepth(rig.scale),
    inDir[2] * getFacialTuckDepth(rig.scale),
  ];

  const ePos = transformPoint(acc.worldMatrix, [0, 0, 0]);
  const sx = Math.hypot(acc.worldMatrix[0], acc.worldMatrix[1], acc.worldMatrix[2]) || 0.072;
  const sz = Math.hypot(acc.worldMatrix[8], acc.worldMatrix[9], acc.worldMatrix[10]) || 0.072;
  const eyeR = (sx + sz) * 0.5;

  let horiz = cross3([0, 1, 0], outN);
  if (Math.hypot(horiz[0], horiz[1], horiz[2]) < 1e-4) horiz = [1, 0, 0];
  horiz = normalize3(horiz);
  const up = normalize3(cross3(outN, horiz));

  const snoutPrim = compiled.sdfPrims.find((p) => p.id === 'snout');
  const snoutDir: Vec3 = snoutPrim
    ? normalize3([
        snoutPrim.worldPos[0] - ePos[0],
        0,
        snoutPrim.worldPos[2] - ePos[2],
      ])
    : [0, 0, 1];
  const snoutHoriz: Vec3 =
    dot3(snoutDir, horiz) >= 0 ? horiz : [-horiz[0], -horiz[1], -horiz[2]];

  const headPrim = compiled.sdfPrims.find(
    (p) => p.boneId === BONE_HEAD && p.op !== 'smoothSubtract'
  );
  const headLum = headPrim
    ? 0.299 * headPrim.color[0] +
      0.587 * headPrim.color[1] +
      0.114 * headPrim.color[2]
    : 0.5;
  const isDarkCoat = headLum < 0.17;
  const happyInk: Vec3 = isDarkCoat ? [0.96, 0.91, 0.85] : [0.13, 0.09, 0.08];
  const refuseInk: Vec3 = isDarkCoat ? [0.98, 0.44, 0.50] : [0.16, 0.08, 0.09];

  const lift = Math.max(0.0055, eyeR * 0.125);
  const projectPt = (hx: number, vy: number, extraLift = 0): Vec3 => {
    const rawPt: Vec3 = [
      ePos[0] + horiz[0] * hx + up[0] * vy,
      ePos[1] + horiz[1] * hx + up[1] * vy,
      ePos[2] + horiz[2] * hx + up[2] * vy,
    ];
    return surfPrims.length > 0
      ? projectPointToSdfSurface(surfPrims, rawPt, lift + extraLift)
      : [
          rawPt[0] + outN[0] * (lift + extraLift),
          rawPt[1] + outN[1] * (lift + extraLift),
          rawPt[2] + outN[2] * (lift + extraLift),
        ];
  };

  // 1. Happy: Cute curved inverted-U (∩) + soft pink cheek blush
  const happyRaw = createEmptyRaw();
  const arcPts: { pos: Vec3; radius: number }[] = [];
  const arcSegs = 8;
  for (let i = 0; i <= arcSegs; i++) {
    const t = i / arcSegs;
    const theta = (t - 0.5) * Math.PI * 0.94;
    const hx = Math.sin(theta) * (eyeR * 1.12);
    const vy = (Math.cos(theta) - 0.34) * (eyeR * 0.96);
    const taper = Math.sin(t * Math.PI);
    const rad = i === 0 || i === arcSegs ? 0 : eyeR * (0.14 + 0.10 * taper);
    arcPts.push({ pos: projectPt(hx, vy), radius: rad });
  }
  appendSurfaceTubeStroke(happyRaw, arcPts, surfPrims, happyInk, 0.40, 6);

  const cheekCenter: Vec3 = [
    ePos[0] - up[0] * (eyeR * 1.48) + snoutHoriz[0] * (eyeR * 0.54),
    ePos[1] - up[1] * (eyeR * 1.48) + snoutHoriz[1] * (eyeR * 0.54),
    ePos[2] - up[2] * (eyeR * 1.48) + snoutHoriz[2] * (eyeR * 0.54),
  ];
  appendSurfaceBlushPatch(happyRaw, cheekCenter, surfPrims, snoutHoriz, eyeR);

  // 2. Refuse: Crisp X cross eyes
  const refuseRaw = createEmptyRaw();
  const arm = eyeR * 0.96;
  const strokeSegs = 6;
  for (let sIdx = 0; sIdx < 2; sIdx++) {
    const signY = sIdx === 0 ? 1 : -1;
    const pts: { pos: Vec3; radius: number }[] = [];
    for (let i = 0; i <= strokeSegs; i++) {
      const t = i / strokeSegs;
      const u = t * 2 - 1;
      const hx = u * arm;
      const vy = u * arm * signY;
      const taper = Math.sin(t * Math.PI);
      const rad = i === 0 || i === strokeSegs ? 0 : eyeR * (0.15 + 0.07 * taper);
      const extra = sIdx === 1 ? 0.0018 * taper : 0;
      pts.push({ pos: projectPt(hx, vy, extra), radius: rad });
    }
    appendSurfaceTubeStroke(refuseRaw, pts, surfPrims, refuseInk, 0.38, 6);
  }

  return { happyRaw, refuseRaw, tuckOffset };
}

function mixColor(a: Vec3, b: Vec3, t: number): Vec3 {
  const u = Math.max(0, Math.min(1, t));
  return [
    a[0] * (1 - u) + b[0] * u,
    a[1] * (1 - u) + b[1] * u,
    a[2] * (1 - u) + b[2] * u,
  ];
}

interface EarStation {
  y: number;
  rx: number;
  rzBack: number;
  rimZ: number;
  cupZ: number;
  xOff?: number;
  zOff?: number;
  pitch?: number;
  innerMix?: number;
}

function appendSculptedEarShell(
  m: RawMeshData,
  stations: EarStation[],
  c: Vec3,
  r: number,
  segs = 16
) {
  const rings = stations.length - 1;
  if (rings < 2) return;

  const innerCol: Vec3 = [
    Math.min(1, c[0] * 0.52 + 0.46),
    Math.min(1, c[1] * 0.42 + 0.30),
    Math.min(1, c[2] * 0.40 + 0.29),
  ];
  const deepCanalCol: Vec3 = [
    innerCol[0] * 0.74,
    innerCol[1] * 0.68,
    innerCol[2] * 0.68,
  ];

  const posGrid: Vec3[][] = [];
  const colGrid: Vec3[][] = [];
  const roughGrid: number[][] = [];

  for (let i = 0; i <= rings; i++) {
    const stn = stations[i];
    const pRow: Vec3[] = [];
    const cRow: Vec3[] = [];
    const rRow: number[] = [];
    const xOff = stn.xOff ?? 0;
    const zOff = stn.zOff ?? 0;
    const pitch = stn.pitch ?? 0;
    const sinP = Math.sin(pitch);
    const cosP = Math.cos(pitch);
    const innerMix = stn.innerMix ?? 0;

    for (let j = 0; j < segs; j++) {
      const th = (j / segs) * Math.PI * 2;
      const ct = Math.cos(th);
      const st = Math.sin(th);
      const localX = ct * stn.rx;
      let localZ: number;
      if (st <= 0) {
        localZ = st * stn.rzBack;
      } else {
        const rimBulge = stn.rimZ * Math.sin(st * Math.PI);
        const innerScoop = stn.cupZ * Math.pow(st, 1.55);
        localZ = rimBulge - innerScoop;
      }

      const px = xOff + localX;
      const py = stn.y - localZ * sinP;
      const pz = zOff + localZ * cosP;
      pRow.push([px, py, pz]);

      let vCol = c;
      let vRough = r;
      if (st > 0.30 && innerMix > 0) {
        const bowlT = Math.pow((st - 0.30) / 0.70, 1.30) * innerMix;
        const canalDepth = i <= 4 ? 0.35 * (1 - Math.abs(i - 3) * 0.38) : 0;
        const targetInner = canalDepth > 0 ? mixColor(innerCol, deepCanalCol, canalDepth) : innerCol;
        vCol = mixColor(c, targetInner, bowlT);
        vRough = r + bowlT * 0.08;
      }
      cRow.push(vCol);
      rRow.push(Math.min(0.95, vRough));
    }

    posGrid.push(pRow);
    colGrid.push(cRow);
    roughGrid.push(rRow);
  }

  const normGrid: Vec3[][] = [];
  for (let i = 0; i <= rings; i++) {
    const nRow: Vec3[] = [];
    const stn = stations[i];
    if (stn.rx < 1e-4) {
      const pitch = stn.pitch ?? 0;
      const dirSign = i === 0 ? -1 : 1;
      const tipN = normalize3([
        0,
        dirSign * Math.cos(pitch),
        dirSign * Math.sin(pitch),
      ]);
      for (let j = 0; j < segs; j++) nRow.push(tipN);
      normGrid.push(nRow);
      continue;
    }

    const iPrev = Math.max(0, i - 1);
    const iNext = Math.min(rings, i + 1);
    for (let j = 0; j < segs; j++) {
      const jPrev = (j - 1 + segs) % segs;
      const jNext = (j + 1) % segs;
      const pUp = posGrid[iNext][j];
      const pDn = posGrid[iPrev][j];
      const pNext = posGrid[i][jNext];
      const pPrev = posGrid[i][jPrev];
      const tY: Vec3 = [pUp[0] - pDn[0], pUp[1] - pDn[1], pUp[2] - pDn[2]];
      const tTh: Vec3 = [pNext[0] - pPrev[0], pNext[1] - pPrev[1], pNext[2] - pPrev[2]];
      nRow.push(normalize3(cross3(tY, tTh)));
    }
    normGrid.push(nRow);
  }

  for (let i = 0; i < rings; i++) {
    const r0 = stations[i].rx > 1e-4;
    const r1 = stations[i + 1].rx > 1e-4;
    if (r0 && r1) {
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        pushQuadColored(
          m,
          posGrid[i][j],
          posGrid[i + 1][j],
          posGrid[i + 1][jn],
          posGrid[i][jn],
          normGrid[i][j],
          normGrid[i + 1][j],
          normGrid[i + 1][jn],
          normGrid[i][jn],
          colGrid[i][j],
          colGrid[i + 1][j],
          colGrid[i + 1][jn],
          colGrid[i][jn],
          roughGrid[i][j],
          roughGrid[i + 1][j],
          roughGrid[i + 1][jn],
          roughGrid[i][jn]
        );
      }
    } else if (r0 && !r1) {
      const tipCenter = posGrid[i + 1][0];
      const tipN = normGrid[i + 1][0];
      const capRing = posGrid[i].map((vp, j) => ({
        p: [
          vp[0] * 0.25 + tipCenter[0] * 0.75,
          vp[1] * 0.25 + tipCenter[1] * 0.75,
          vp[2] * 0.25 + tipCenter[2] * 0.75,
        ] as Vec3,
        n: normalize3([normGrid[i][j][0] + tipN[0], normGrid[i][j][1] + tipN[1], normGrid[i][j][2] + tipN[2]]),
        c: colGrid[i][j],
        r: roughGrid[i][j],
      }));
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        pushQuadColored(
          m,
          posGrid[i][j],
          capRing[j].p,
          capRing[jn].p,
          posGrid[i][jn],
          normGrid[i][j],
          capRing[j].n,
          capRing[jn].n,
          normGrid[i][jn],
          colGrid[i][j],
          capRing[j].c,
          capRing[jn].c,
          colGrid[i][jn],
          roughGrid[i][j],
          capRing[j].r,
          capRing[jn].r,
          roughGrid[i][jn]
        );
      }
      pushRingQuadCapColored(m, capRing, true, tipN);
    } else if (!r0 && r1) {
      const baseCenter = posGrid[i][0];
      const baseN = normGrid[i][0];
      const capRing = posGrid[i + 1].map((vp, j) => ({
        p: [
          vp[0] * 0.25 + baseCenter[0] * 0.75,
          vp[1] * 0.25 + baseCenter[1] * 0.75,
          vp[2] * 0.25 + baseCenter[2] * 0.75,
        ] as Vec3,
        n: normalize3([normGrid[i + 1][j][0] + baseN[0], normGrid[i + 1][j][1] + baseN[1], normGrid[i + 1][j][2] + baseN[2]]),
        c: colGrid[i + 1][j],
        r: roughGrid[i + 1][j],
      }));
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        pushQuadColored(
          m,
          capRing[j].p,
          posGrid[i + 1][j],
          posGrid[i + 1][jn],
          capRing[jn].p,
          capRing[j].n,
          normGrid[i + 1][j],
          normGrid[i + 1][jn],
          capRing[jn].n,
          capRing[j].c,
          colGrid[i + 1][j],
          colGrid[i + 1][jn],
          capRing[jn].c,
          capRing[j].r,
          roughGrid[i + 1][j],
          roughGrid[i + 1][jn],
          capRing[jn].r
        );
      }
      pushRingQuadCapColored(m, capRing, false, baseN);
    }
  }
}

function buildStyledEarMesh(
  m: RawMeshData,
  acc: CompiledAccessory,
  c: Vec3,
  r: number
) {
  const style: EarStyle = acc.earStyle ?? 'default';
  const bend = acc.bend ?? 0.2;
  const tuftCol = mixColor(c, [0.98, 0.94, 0.88], 0.30);

  switch (style) {
    case 'floppyBrahman': {
      // Long graceful pendulous ear with thick folded base collar, wide middle paddle & soft spoon curl
      const stations: EarStation[] = [
        { y: -0.24, rx: 0.0, rzBack: 0.0, rimZ: 0.0, cupZ: 0.0, pitch: 0 },
        { y: -0.10, rx: 0.62, rzBack: 0.44, rimZ: 0.0, cupZ: 0.0, pitch: 0.02, innerMix: 0 },
        { y: 0.06, rx: 0.58, rzBack: 0.40, rimZ: 0.08, cupZ: 0.02, zOff: 0.02, pitch: 0.06, innerMix: 0.25 },
        { y: 0.34, rx: 0.64, rzBack: 0.36, rimZ: 0.18, cupZ: 0.06, xOff: 0.04, zOff: 0.06 + bend * 0.08, pitch: 0.12, innerMix: 0.75 },
        { y: 0.82, rx: 0.90, rzBack: 0.32, rimZ: 0.25, cupZ: 0.11, xOff: 0.08, zOff: 0.10 + bend * 0.18, pitch: 0.14, innerMix: 0.96 },
        { y: 1.38, rx: 0.96, rzBack: 0.28, rimZ: 0.24, cupZ: 0.11, xOff: 0.04, zOff: 0.14 + bend * 0.26, pitch: 0.10, innerMix: 0.96 },
        { y: 1.88, rx: 0.78, rzBack: 0.24, rimZ: 0.18, cupZ: 0.08, xOff: -0.03, zOff: 0.16 + bend * 0.30, pitch: 0.04, innerMix: 0.80 },
        { y: 2.18, rx: 0.44, rzBack: 0.18, rimZ: 0.08, cupZ: 0.02, xOff: -0.06, zOff: 0.14 + bend * 0.28, pitch: -0.04, innerMix: 0.28 },
        { y: 2.30, rx: 0.0, rzBack: 0.0, rimZ: 0.0, cupZ: 0.0, xOff: -0.07, zOff: 0.10 + bend * 0.25, pitch: -0.08 },
      ];
      appendSculptedEarShell(m, stations, c, r, 16);
      return;
    }
    case 'teddyRound': {
      // Plump rounded chubby bear/calf ear with extra-thick rolled helix cuff & deep dish + inner ear fluff
      const stations: EarStation[] = [
        { y: -0.22, rx: 0.0, rzBack: 0.0, rimZ: 0.0, cupZ: 0.0, pitch: 0 },
        { y: -0.08, rx: 0.68, rzBack: 0.48, rimZ: 0.0, cupZ: 0.0, pitch: 0, innerMix: 0 },
        { y: 0.08, rx: 0.68, rzBack: 0.46, rimZ: 0.10, cupZ: 0.03, zOff: 0.02, pitch: 0.04, innerMix: 0.35 },
        { y: 0.42, rx: 0.90, rzBack: 0.42, rimZ: 0.24, cupZ: 0.11, zOff: 0.04 + bend * 0.06, pitch: 0.08, innerMix: 0.90 },
        { y: 0.88, rx: 1.00, rzBack: 0.38, rimZ: 0.30, cupZ: 0.14, zOff: 0.06 + bend * 0.12, pitch: 0.10, innerMix: 1.0 },
        { y: 1.32, rx: 0.86, rzBack: 0.32, rimZ: 0.26, cupZ: 0.11, zOff: 0.08 + bend * 0.18, pitch: 0.12, innerMix: 0.88 },
        { y: 1.58, rx: 0.50, rzBack: 0.22, rimZ: 0.12, cupZ: 0.04, zOff: 0.09 + bend * 0.20, pitch: 0.14, innerMix: 0.35 },
        { y: 1.70, rx: 0.0, rzBack: 0.0, rimZ: 0.0, cupZ: 0.0, zOff: 0.09 + bend * 0.20, pitch: 0.15 },
      ];
      appendSculptedEarShell(m, stations, c, r, 16);
      // Cute base ear fluff puffs tucked at ear canal
      appendSphere(m, -0.22, 0.32, 0.14, 0.22, 0.20, 0.15, tuftCol, r, 4, 8);
      appendSphere(m, 0.18, 0.28, 0.13, 0.20, 0.18, 0.14, tuftCol, r, 4, 8);
      return;
    }
    case 'alertPerky': {
      // Crisp upright triangular pointed ear with strong back ridge and sculpted concave front
      const stations: EarStation[] = [
        { y: -0.24, rx: 0.0, rzBack: 0.0, rimZ: 0.0, cupZ: 0.0, pitch: 0 },
        { y: -0.10, rx: 0.62, rzBack: 0.44, rimZ: 0.0, cupZ: 0.0, pitch: 0, innerMix: 0 },
        { y: 0.06, rx: 0.64, rzBack: 0.42, rimZ: 0.08, cupZ: 0.02, zOff: 0.01, pitch: 0.02, innerMix: 0.28 },
        { y: 0.44, rx: 0.74, rzBack: 0.38, rimZ: 0.22, cupZ: 0.10, zOff: 0.03 + bend * 0.05, pitch: 0.05, innerMix: 0.88 },
        { y: 0.96, rx: 0.68, rzBack: 0.34, rimZ: 0.24, cupZ: 0.11, zOff: 0.05 + bend * 0.10, pitch: 0.08, innerMix: 0.96 },
        { y: 1.48, rx: 0.48, rzBack: 0.28, rimZ: 0.18, cupZ: 0.08, zOff: 0.07 + bend * 0.15, pitch: 0.10, innerMix: 0.84 },
        { y: 1.92, rx: 0.24, rzBack: 0.18, rimZ: 0.08, cupZ: 0.03, zOff: 0.08 + bend * 0.19, pitch: 0.10, innerMix: 0.40 },
        { y: 2.18, rx: 0.0, rzBack: 0.0, rimZ: 0.0, cupZ: 0.0, zOff: 0.08 + bend * 0.22, pitch: 0.10 },
      ];
      appendSculptedEarShell(m, stations, c, r, 16);
      return;
    }
    case 'tuftedLynx': {
      // Sculpted leaf/pointed ear with fluffy inner-canal locks & curved apex fur plume
      const stations: EarStation[] = [
        { y: -0.24, rx: 0.0, rzBack: 0.0, rimZ: 0.0, cupZ: 0.0, pitch: 0 },
        { y: -0.10, rx: 0.64, rzBack: 0.44, rimZ: 0.0, cupZ: 0.0, pitch: 0, innerMix: 0 },
        { y: 0.06, rx: 0.62, rzBack: 0.40, rimZ: 0.09, cupZ: 0.02, zOff: 0.02, pitch: 0.04, innerMix: 0.30 },
        { y: 0.46, rx: 0.78, rzBack: 0.36, rimZ: 0.24, cupZ: 0.10, zOff: 0.05 + bend * 0.07, pitch: 0.08, innerMix: 0.90 },
        { y: 1.00, rx: 0.78, rzBack: 0.32, rimZ: 0.25, cupZ: 0.11, zOff: 0.08 + bend * 0.14, pitch: 0.10, innerMix: 0.95 },
        { y: 1.50, rx: 0.54, rzBack: 0.26, rimZ: 0.18, cupZ: 0.07, zOff: 0.11 + bend * 0.20, pitch: 0.12, innerMix: 0.76 },
        { y: 1.84, rx: 0.26, rzBack: 0.18, rimZ: 0.07, cupZ: 0.02, zOff: 0.13 + bend * 0.24, pitch: 0.12, innerMix: 0.25 },
        { y: 2.00, rx: 0.0, rzBack: 0.0, rimZ: 0.0, cupZ: 0.0, zOff: 0.14 + bend * 0.26, pitch: 0.12 },
      ];
      appendSculptedEarShell(m, stations, c, r, 16);
      // Curved tip fur plume
      const tipPts: Vec3[] = [
        [0, 1.80, 0.10 + bend * 0.22],
        [0.03, 2.02, 0.15 + bend * 0.26],
        [0.08, 2.28, 0.24 + bend * 0.30],
        [0.14, 2.50, 0.32 + bend * 0.34],
      ];
      appendTaperedBranch(m, tipPts, [0.18, 0.15, 0.09, 0], [c, c, tuftCol, tuftCol], r, 8);
      // Soft inner canal hair tufts
      const canalPts: Vec3[] = [
        [-0.20, 0.24, 0.12],
        [-0.04, 0.36, 0.20],
        [0.18, 0.44, 0.22],
      ];
      appendTaperedBranch(m, canalPts, [0.16, 0.12, 0], [tuftCol, tuftCol, tuftCol], r, 8);
      return;
    }
    case 'foldedLop': {
      // Adorable half-folded ear: sturdy upright root & lower cup that hinges forward + down
      const tipDrop = 0.26 + Math.max(0, bend) * 0.28;
      const stations: EarStation[] = [
        { y: -0.24, rx: 0.0, rzBack: 0.0, rimZ: 0.0, cupZ: 0.0, pitch: 0 },
        { y: -0.10, rx: 0.62, rzBack: 0.44, rimZ: 0.0, cupZ: 0.0, pitch: 0, innerMix: 0 },
        { y: 0.08, rx: 0.60, rzBack: 0.40, rimZ: 0.08, cupZ: 0.02, zOff: 0.02, pitch: 0.08, innerMix: 0.30 },
        { y: 0.46, rx: 0.74, rzBack: 0.34, rimZ: 0.20, cupZ: 0.08, zOff: 0.08, pitch: 0.28, innerMix: 0.85 },
        { y: 0.88, rx: 0.84, rzBack: 0.29, rimZ: 0.22, cupZ: 0.09, zOff: 0.24, pitch: 0.86, innerMix: 0.94 },
        { y: 1.00, rx: 0.82, rzBack: 0.26, rimZ: 0.20, cupZ: 0.08, zOff: 0.56, pitch: 1.62, innerMix: 0.94 },
        { y: 0.84 - tipDrop * 0.45, rx: 0.68, rzBack: 0.22, rimZ: 0.14, cupZ: 0.05, zOff: 0.82, pitch: 2.15, innerMix: 0.76 },
        { y: 0.56 - tipDrop, rx: 0.40, rzBack: 0.16, rimZ: 0.06, cupZ: 0.02, zOff: 0.92, pitch: 2.38, innerMix: 0.25 },
        { y: 0.42 - tipDrop, rx: 0.0, rzBack: 0.0, rimZ: 0.0, cupZ: 0.0, zOff: 0.94, pitch: 2.42 },
      ];
      appendSculptedEarShell(m, stations, c, r, 16);
      return;
    }
    case 'default':
    default: {
      // Classic sculpted cattle leaf-cup ear with tucked flared root collar & true concave bowl
      const stations: EarStation[] = [
        { y: -0.24, rx: 0.0, rzBack: 0.0, rimZ: 0.0, cupZ: 0.0, pitch: 0 },
        { y: -0.10, rx: 0.62, rzBack: 0.44, rimZ: 0.0, cupZ: 0.0, pitch: 0, innerMix: 0 },
        { y: 0.06, rx: 0.58, rzBack: 0.40, rimZ: 0.08, cupZ: 0.02, zOff: 0.02, pitch: 0.04, innerMix: 0.28 },
        { y: 0.36, rx: 0.64, rzBack: 0.35, rimZ: 0.19, cupZ: 0.07, zOff: 0.04 + bend * 0.06, pitch: 0.08, innerMix: 0.80 },
        { y: 0.84, rx: 0.86, rzBack: 0.32, rimZ: 0.26, cupZ: 0.11, zOff: 0.09 + bend * 0.14, pitch: 0.11, innerMix: 0.98 },
        { y: 1.34, rx: 0.84, rzBack: 0.28, rimZ: 0.25, cupZ: 0.11, zOff: 0.14 + bend * 0.24, pitch: 0.14, innerMix: 0.96 },
        { y: 1.76, rx: 0.60, rzBack: 0.22, rimZ: 0.16, cupZ: 0.06, zOff: 0.19 + bend * 0.34, pitch: 0.15, innerMix: 0.68 },
        { y: 1.98, rx: 0.30, rzBack: 0.16, rimZ: 0.06, cupZ: 0.02, zOff: 0.22 + bend * 0.40, pitch: 0.15, innerMix: 0.22 },
        { y: 2.08, rx: 0.0, rzBack: 0.0, rimZ: 0.0, cupZ: 0.0, zOff: 0.23 + bend * 0.43, pitch: 0.15 },
      ];
      appendSculptedEarShell(m, stations, c, r, 16);
      return;
    }
  }
}

function buildStyledTailMesh(
  m: RawMeshData,
  acc: CompiledAccessory,
  c: Vec3,
  r: number
) {
  const style: TailStyle = acc.tailStyle ?? 'default';
  const stemCol: Vec3 = [0.96, 0.89, 0.82];
  const tuftHi = mixColor(c, [0.98, 0.94, 0.88], 0.28);
  const tuftShade = mixColor(c, [0.12, 0.08, 0.06], 0.18);
  const bendBias = Math.max(-0.5, Math.min(1.0, acc.bend ?? 0.3));

  switch (style) {
    case 'fluffyPlume': {
      // Plush Highland/Lion-inspired tail: sturdy curved stem + lush multi-lobed cloud plume
      const stem = [
        { y: 0.0, r: 0.0, zOff: 0.0 },
        { y: 0.07, r: 0.16, zOff: -0.05 },
        { y: 0.12, r: 0.14, zOff: -0.24 },
        { y: -0.14, r: 0.12, zOff: -0.36 },
        { y: -0.62, r: 0.11, zOff: -0.38 },
        { y: -1.04, r: 0.12, zOff: -0.36 },
        { y: -1.24, r: 0.0, zOff: -0.35 },
      ];
      appendLatheProfile(m, stem, stemCol, 0.76, 10);
      // Root fluff collar
      appendSphere(m, 0, 0.06, -0.10, 0.18, 0.14, 0.18, stemCol, 0.82, 4, 8);
      // Multi-layered plush plume tassel
      appendSphere(m, 0, -1.32, -0.35, 0.30, 0.44, 0.30, c, r, 6, 10);
      appendSphere(m, -0.16, -1.24, -0.30, 0.21, 0.30, 0.21, tuftHi, r, 5, 8);
      appendSphere(m, 0.16, -1.24, -0.30, 0.21, 0.30, 0.21, tuftHi, r, 5, 8);
      appendSphere(m, 0, -1.28, -0.49, 0.22, 0.32, 0.20, tuftShade, r, 5, 8);
      appendSphere(m, 0, -1.62, -0.34, 0.19, 0.26, 0.19, tuftHi, r, 5, 8);
      return;
    }

    case 'curvedWhip': {
      // Expressive S-curved tail swinging dynamically with sleek pointed brush tip
      const swing = 0.24 + bendBias * 0.34;
      const pts: Vec3[] = [
        [0, 0.0, 0.0],
        [0, 0.08, -0.12],
        [swing * 0.32, 0.02, -0.30],
        [swing * 0.92, -0.34, -0.40],
        [swing * 0.72, -0.82, -0.38],
        [swing * 0.08, -1.18, -0.32],
        [-swing * 0.36, -1.34, -0.26],
      ];
      const radii = [0.13, 0.12, 0.11, 0.095, 0.085, 0.075, 0.06];
      const cols = [stemCol, stemCol, stemCol, stemCol, stemCol, stemCol, c];
      appendTaperedBranch(m, pts, radii, cols, 0.72, 10);

      // Flame-brush curved tip extending along tangent
      const tipX = -swing * 0.36;
      const tipY = -1.34;
      const tipZ = -0.26;
      const brushPts: Vec3[] = [
        [tipX, tipY, tipZ],
        [tipX - swing * 0.24, tipY - 0.14, tipZ + 0.04],
        [tipX - swing * 0.44, tipY - 0.34, tipZ + 0.10],
        [tipX - swing * 0.56, tipY - 0.54, tipZ + 0.18],
        [tipX - swing * 0.58, tipY - 0.70, tipZ + 0.24],
      ];
      appendTaperedBranch(
        m,
        brushPts,
        [0.09, 0.24, 0.22, 0.12, 0],
        [c, c, c, tuftHi, tuftHi],
        r,
        10
      );
      return;
    }

    case 'shortBob': {
      // Cute short chubby bobtail pointing playfully backward & up with round pom-pom tip
      const lift = 0.24 + bendBias * 0.18;
      const pts: Vec3[] = [
        [0, 0.0, 0.0],
        [0, 0.08, -0.16],
        [0, 0.16 + lift * 0.4, -0.36],
        [0, 0.22 + lift * 0.85, -0.52],
      ];
      appendTaperedBranch(
        m,
        pts,
        [0.19, 0.18, 0.16, 0.12],
        [stemCol, stemCol, stemCol, c],
        0.74,
        10
      );
      appendSphere(m, 0, 0.26 + lift, -0.60, 0.34, 0.25, 0.34, c, r, 6, 10);
      appendSphere(m, 0, 0.40 + lift, -0.62, 0.21, 0.16, 0.21, tuftHi, r, 5, 8);
      return;
    }

    case 'braidedTassel': {
      // Ornate segmented royal braid with brass collar band & tiered crown tassel
      const braidMid = mixColor(stemCol, c, 0.22);
      const collarCol: Vec3 = [0.92, 0.72, 0.28];
      const stem = [
        { y: 0.0, r: 0.0, zOff: 0.0, c: stemCol },
        { y: 0.06, r: 0.15, zOff: -0.05, c: stemCol },
        { y: 0.10, r: 0.12, zOff: -0.22, c: braidMid },
        { y: -0.08, r: 0.145, zOff: -0.34, c: stemCol },
        { y: -0.26, r: 0.085, zOff: -0.35, c: braidMid },
        { y: -0.44, r: 0.14, zOff: -0.36, c: stemCol },
        { y: -0.62, r: 0.08, zOff: -0.36, c: braidMid },
        { y: -0.80, r: 0.135, zOff: -0.35, c: stemCol },
        { y: -0.98, r: 0.075, zOff: -0.34, c: braidMid },
        { y: -1.14, r: 0.13, zOff: -0.33, c: stemCol },
        { y: -1.24, r: 0.0, zOff: -0.33, c: collarCol },
      ];
      appendLatheProfile(m, stem, stemCol, 0.7, 10);
      // Ornate gold cuff ring above tassel
      appendSphere(m, 0, -1.22, -0.33, 0.15, 0.075, 0.15, collarCol, 0.35, 4, 8);
      // Tiered sculpted tassel bell
      const tassel = [
        { y: -1.24, r: 0.0, zOff: -0.33, c },
        { y: -1.32, r: 0.20, zOff: -0.33, c },
        { y: -1.48, r: 0.29, zOff: -0.33, c },
        { y: -1.66, r: 0.21, zOff: -0.33, c: tuftHi },
        { y: -1.82, r: 0.0, zOff: -0.33, c: tuftHi },
      ];
      appendLatheProfile(m, tassel, c, r, 12);
      return;
    }

    case 'curledPom': {
      // Playful Spitz/curly upward-looping tail over the rump with pom-pom rosette
      const curlTight = 0.85 + Math.max(-0.2, bendBias) * 0.25;
      const pts: Vec3[] = [
        [0, 0.0, 0.0],
        [0, 0.18, -0.22],
        [0.04, 0.44, -0.46],
        [0.06, 0.78 * curlTight, -0.48],
        [0.04, 0.96 * curlTight, -0.22],
        [0.0, 0.86 * curlTight, 0.04],
      ];
      appendTaperedBranch(
        m,
        pts,
        [0.15, 0.145, 0.14, 0.135, 0.13, 0.12],
        [stemCol, stemCol, stemCol, stemCol, c, c],
        0.74,
        10
      );
      const pomY = 0.82 * curlTight;
      appendSphere(m, 0, pomY, 0.10, 0.28, 0.22, 0.28, c, r, 6, 10);
      appendSphere(m, -0.14, pomY + 0.08, 0.04, 0.17, 0.14, 0.17, tuftHi, r, 4, 8);
      appendSphere(m, 0.14, pomY + 0.08, 0.04, 0.17, 0.14, 0.17, tuftHi, r, 4, 8);
      return;
    }

    case 'default':
    default: {
      const stem = [
        { y: 0.0, r: 0.0, zOff: 0.0 },
        { y: 0.06, r: 0.13, zOff: -0.04 },
        { y: 0.10, r: 0.11, zOff: -0.22 },
        { y: -0.12, r: 0.10, zOff: -0.34 },
        { y: -0.65, r: 0.09, zOff: -0.36 },
        { y: -1.12, r: 0.08, zOff: -0.33 },
        { y: -1.35, r: 0.0, zOff: -0.32 },
      ];
      appendLatheProfile(m, stem, stemCol, 0.72, 8);
      appendSphere(m, 0, -1.42, -0.31, 0.22, 0.42, 0.20, c, r, 6, 10);
      return;
    }
  }
}

function buildSurfaceNostrilRaw(
  acc: CompiledAccessory,
  surfPrims: CompiledSdfPrim[],
  shouldConform: boolean
): RawMeshData {
  const raw = createEmptyRaw();
  const wm = acc.worldMatrix;
  const centerW = transformPoint(wm, [0, 0, 0]);
  const xAxisW = transformDir(wm, [1, 0, 0]);
  const yAxisW = transformDir(wm, [0, 1, 0]);
  const zAxisW = transformDir(wm, [0, 0, 1]);

  const baseRx = Math.hypot(xAxisW[0], xAxisW[1], xAxisW[2]) || 0.058;
  const baseRy = Math.hypot(yAxisW[0], yAxisW[1], yAxisW[2]) || 0.038;
  const baseRz = Math.hypot(zAxisW[0], zAxisW[1], zAxisW[2]) || 0.034;

  const style = acc.nostrilStyle ?? 'default';
  let rxMul = 1.0;
  let ryMul = 1.0;
  let depthMul = 1.0;
  let rimLift = 1.0;
  let taperStrength = 0.22;
  let archFactor = 0.28;
  let sWaveFactor = 0.0;
  let beanPinch = 0.0;

  switch (style) {
    case 'roundCute':
      rxMul = 0.88;
      ryMul = 1.24;
      depthMul = 0.96;
      rimLift = 1.12;
      taperStrength = 0.06;
      archFactor = 0.04;
      break;
    case 'crescent':
      rxMul = 1.16;
      ryMul = 0.72;
      depthMul = 0.92;
      rimLift = 0.94;
      taperStrength = 0.28;
      archFactor = 0.66;
      break;
    case 'flaredBull':
      rxMul = 1.22;
      ryMul = 1.22;
      depthMul = 1.32;
      rimLift = 1.32;
      taperStrength = 0.30;
      archFactor = 0.22;
      break;
    case 'commaDrop':
      rxMul = 1.14;
      ryMul = 0.92;
      depthMul = 1.08;
      rimLift = 1.06;
      taperStrength = 0.36;
      archFactor = 0.14;
      sWaveFactor = 0.34;
      break;
    case 'snubWide':
      rxMul = 1.24;
      ryMul = 0.86;
      depthMul = 1.0;
      rimLift = 1.15;
      taperStrength = 0.10;
      archFactor = -0.18;
      beanPinch = 0.20;
      break;
    case 'default':
    default:
      break;
  }

  const rx = baseRx * rxMul;
  const ry = baseRy * ryMul;
  const rz = baseRz * depthMul;

  const surfCenter = shouldConform
    ? projectPointToSdfSurface(surfPrims, centerW, acc.normalOffset)
    : centerW;
  const outN = shouldConform
    ? evaluateSdfNormal(surfPrims, surfCenter[0], surfCenter[1], surfCenter[2], 0.006)
    : normalize3(zAxisW);

  const dxN = dot3(xAxisW, outN);
  let hAxis: Vec3 = [
    xAxisW[0] - outN[0] * dxN,
    xAxisW[1] - outN[1] * dxN,
    xAxisW[2] - outN[2] * dxN,
  ];
  if (Math.hypot(hAxis[0], hAxis[1], hAxis[2]) < 1e-4) {
    hAxis = cross3([0, 1, 0], outN);
    if (Math.hypot(hAxis[0], hAxis[1], hAxis[2]) < 1e-4) hAxis = [1, 0, 0];
  }
  hAxis = normalize3(hAxis);
  const uAxis = normalize3(cross3(outN, hAxis));

  const sideSign: 1 | -1 = acc.mirrorSign ?? (centerW[0] >= 0 ? 1 : -1);
  const bend = acc.bend ?? 0.28;

  const snoutPrim = surfPrims.find((p) => p.id === 'snout') ?? surfPrims[0];
  const snoutCol: Vec3 = snoutPrim ? snoutPrim.color : [0.92, 0.76, 0.66];
  const snoutLum =
    0.299 * snoutCol[0] + 0.587 * snoutCol[1] + 0.114 * snoutCol[2];
  const c = acc.color;
  const isDarkSnout = snoutLum < 0.24;

  const pitCol: Vec3 = isDarkSnout
    ? [0.042, 0.028, 0.030]
    : [
        Math.min(0.24, c[0] * 0.30 + 0.025),
        Math.min(0.16, c[1] * 0.24 + 0.015),
        Math.min(0.15, c[2] * 0.24 + 0.015),
      ];
  const rimCol: Vec3 = isDarkSnout
    ? [
        Math.min(1, snoutCol[0] * 1.24 + 0.075),
        Math.min(1, snoutCol[1] * 1.20 + 0.058),
        Math.min(1, snoutCol[2] * 1.18 + 0.055),
      ]
    : mixColor(c, [snoutCol[0] * 0.78, snoutCol[1] * 0.72, snoutCol[2] * 0.70], 0.34);
  const midCol = mixColor(pitCol, rimCol, 0.42);
  const skirtCol = mixColor(snoutCol, rimCol, 0.38);

  const rimRough = Math.min(0.74, acc.roughness);
  const depth = Math.max(0.0085, Math.min(rz * 0.44, Math.min(rx, ry) * 0.42));

  // Ring profile stays safely above snout d=0 inside pit (+0.0034..+0.012+),
  // rises to a soft plush nostril flare, then tucks -0.0055 into the snout skin.
  const ringProfile: {
    rt: number;
    h: number;
    nTilt: number;
    col: Vec3;
    rough: number;
  }[] = [
    { rt: 0.46, h: 0.0034 + acc.normalOffset, nTilt: -0.22, col: pitCol, rough: 0.94 },
    { rt: 0.68, h: 0.0040 + depth * 0.38 * rimLift + acc.normalOffset, nTilt: -0.58, col: midCol, rough: 0.86 },
    { rt: 0.85, h: 0.0040 + depth * 0.58 * rimLift + acc.normalOffset, nTilt: 0.16, col: rimCol, rough: rimRough },
    { rt: 1.00, h: -0.0055 + acc.normalOffset, nTilt: 0.52, col: skirtCol, rough: Math.min(0.80, rimRough + 0.06) },
  ];

  const segs = 14;
  const grid: { p: Vec3; n: Vec3; c: Vec3; r: number }[][] = [];

  for (let ri = 0; ri < ringProfile.length; ri++) {
    const spec = ringProfile[ri];
    const row: { p: Vec3; n: Vec3; c: Vec3; r: number }[] = [];
    for (let j = 0; j < segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const uOuter = ca * sideSign;
      const taperScale =
        (1.0 + taperStrength * uOuter) *
        (1.0 - beanPinch * (1.0 - uOuter * uOuter) * (sa > 0 ? 0.5 : 0.15));
      const arch = bend * archFactor * ry * (uOuter * uOuter - 0.35);
      const sWave = sWaveFactor * ry * Math.sin(uOuter * Math.PI * 0.72);
      const lx = ca * rx * spec.rt;
      const ly = (sa * ry * taperScale + arch + sWave) * spec.rt;

      const samplePt: Vec3 = [
        surfCenter[0] + hAxis[0] * lx + uAxis[0] * ly,
        surfCenter[1] + hAxis[1] * lx + uAxis[1] * ly,
        surfCenter[2] + hAxis[2] * lx + uAxis[2] * ly,
      ];
      const baseSurf = shouldConform
        ? projectPointToSdfSurface(surfPrims, samplePt, 0)
        : samplePt;
      const pN = shouldConform
        ? evaluateSdfNormal(surfPrims, baseSurf[0], baseSurf[1], baseSurf[2], 0.006)
        : outN;

      const p: Vec3 = [
        baseSurf[0] + pN[0] * spec.h,
        baseSurf[1] + pN[1] * spec.h,
        baseSurf[2] + pN[2] * spec.h,
      ];
      const radDir = normalize3([
        hAxis[0] * ca + uAxis[0] * sa,
        hAxis[1] * ca + uAxis[1] * sa,
        hAxis[2] * ca + uAxis[2] * sa,
      ]);
      const n = normalize3([
        pN[0] + radDir[0] * spec.nTilt,
        pN[1] + radDir[1] * spec.nTilt,
        pN[2] + radDir[2] * spec.nTilt,
      ]);
      row.push({ p, n, c: spec.col, r: spec.rough });
    }
    grid.push(row);
  }

  pushRingQuadCapColored(raw, grid[0], false);
  for (let r = 0; r < ringProfile.length - 1; r++) {
    for (let j = 0; j < segs; j++) {
      const jn = (j + 1) % segs;
      const a = grid[r][j];
      const b = grid[r + 1][j];
      const d = grid[r + 1][jn];
      const e = grid[r][jn];
      pushQuadColored(
        raw,
        a.p, b.p, d.p, e.p,
        a.n, b.n, d.n, e.n,
        a.c, b.c, d.c, e.c,
        a.r, b.r, d.r, e.r
      );
    }
  }

  return raw;
}

export function buildAccessoriesMesh(
  accessories: CompiledAccessory[],
  compiled?: CompiledScene
): GeneratedMesh {
  const outPos: number[] = [];
  const outNorm: number[] = [];
  const outCol: number[] = [];
  const outRough: number[] = [];
  const outWire: number[] = [];
  const outQuadFaces: number[] = [];
  const outBoneIdx: number[] = [];
  const outBoneWgt: number[] = [];
  const outWireBoneIdx: number[] = [];
  const outWireBoneWgt: number[] = [];
  const outMouthRoundDelta: number[] = [];
  const outMouthFlatDelta: number[] = [];
  const outMouthChewVec: number[] = [];
  const outWireMouthRoundDelta: number[] = [];
  const outWireMouthFlatDelta: number[] = [];
  const outWireMouthChewVec: number[] = [];

  const rig = compiled
    ? extractAnimalRigFromPrims(compiled.sdfPrims, compiled)
    : null;

  for (const acc of accessories) {
    const wm = acc.worldMatrix;
    const targetPrims =
      acc.flushToSurface && compiled
        ? getTargetSdfPrimsForNode(compiled, acc.id, acc.targetMode)
        : [];
    const shouldConform = acc.flushToSurface && targetPrims.length > 0;
    const isWorldSpaceRaw = acc.shape === 'nostril';
    const raw = isWorldSpaceRaw
      ? buildSurfaceNostrilRaw(acc, targetPrims, shouldConform)
      : buildLocalAccessoryMesh(acc);
    const conformH = getConformHeight(acc.shape);

    const baseVertOffset = outPos.length / 3;
    const axisCenterW = transformPoint(wm, [0, 0, 0]);
    const yAxisW = transformDir(wm, [0, 1, 0]);
    const accSyW = Math.hypot(yAxisW[0], yAxisW[1], yAxisW[2]) || 0.088;
    const udderCenterSurfY =
      acc.shape === 'udder' && shouldConform
        ? (findBellySurfaceHit(
            targetPrims,
            axisCenterW[0],
            axisCenterW[1] - 0.22,
            axisCenterW[2],
            0.75
          ) ?? axisCenterW[1])
        : axisCenterW[1];
    const udderCenterSkin =
      acc.shape === 'udder' && compiled && rig
        ? computePointSkinWeights(
            axisCenterW[0],
            udderCenterSurfY + 0.03,
            axisCenterW[2],
            compiled.sdfPrims,
            rig
          )
        : null;
    const fallbackSkin =
      compiled &&
      rig &&
      acc.boneId === BONE_BODY &&
      acc.shape !== 'tailTip' &&
      acc.shape !== 'udder'
        ? computePointSkinWeights(
            axisCenterW[0],
            axisCenterW[1],
            axisCenterW[2],
            compiled.sdfPrims,
            rig
          )
        : null;

    let bellPendantBasis: {
      attachSurf: Vec3;
      rightW: Vec3;
      upW: Vec3;
      fwdW: Vec3;
      sx: number;
      sy: number;
      sz: number;
    } | null = null;
    if (shouldConform && acc.shape === 'bell' && raw.pendantStart !== undefined) {
      const xAxisW = transformDir(wm, [1, 0, 0]);
      const zAxisW = transformDir(wm, [0, 0, 1]);
      const sx = Math.hypot(xAxisW[0], xAxisW[1], xAxisW[2]) || accSyW;
      const sz = Math.hypot(zAxisW[0], zAxisW[1], zAxisW[2]) || accSyW;
      const rightW = normalize3(xAxisW);
      const strapUpW = normalize3(yAxisW);
      const attachCw = transformPoint(wm, [0, 0, 1.0]);
      const radDir = normalize3([
        attachCw[0] - axisCenterW[0],
        attachCw[1] - axisCenterW[1],
        attachCw[2] - axisCenterW[2],
      ]);
      let rCur = Math.hypot(
        attachCw[0] - axisCenterW[0],
        attachCw[1] - axisCenterW[1],
        attachCw[2] - axisCenterW[2]
      );
      const desiredOffset = acc.normalOffset + 0.035;
      for (let iter = 0; iter < 10; iter++) {
        const px = axisCenterW[0] + radDir[0] * rCur;
        const py = axisCenterW[1] + radDir[1] * rCur;
        const pz = axisCenterW[2] + radDir[2] * rCur;
        const d = evaluateSdfDistance(targetPrims, px, py, pz) - desiredOffset;
        if (Math.abs(d) < 0.0004) break;
        rCur = Math.max(0.18, Math.min(0.65, rCur - d));
      }
      const attachSurf: Vec3 = [
        axisCenterW[0] + radDir[0] * rCur,
        axisCenterW[1] + radDir[1] * rCur,
        axisCenterW[2] + radDir[2] * rCur,
      ];
      // Hang the bell downward with gravity (cap pitch tilt at 15 deg so steep neck collars don't push bell into chest)
      const worldUpProj = normalize3([
        -rightW[0] * rightW[1],
        1 - rightW[1] * rightW[1],
        -rightW[2] * rightW[1],
      ]);
      const fwdInPlane = normalize3(cross3(rightW, worldUpProj));
      const rawTilt = Math.acos(Math.max(-1, Math.min(1, dot3(strapUpW, worldUpProj))));
      const tiltSign = dot3(strapUpW, fwdInPlane) >= 0 ? 1 : -1;
      const cappedTilt = Math.min(rawTilt, (15 * Math.PI) / 180) * tiltSign;
      const ct = Math.cos(cappedTilt);
      const st = Math.sin(cappedTilt);
      const upW = normalize3([
        worldUpProj[0] * ct + fwdInPlane[0] * st,
        worldUpProj[1] * ct + fwdInPlane[1] * st,
        worldUpProj[2] * ct + fwdInPlane[2] * st,
      ]);
      const fwdW = normalize3(cross3(rightW, upW));
      bellPendantBasis = { attachSurf, rightW, upW, fwdW, sx, sy: accSyW, sz };
    }

    for (let i = 0; i < raw.positions.length; i += 3) {
      const lx = raw.positions[i];
      const ly = raw.positions[i + 1];
      const lz = raw.positions[i + 2];

      let wp: Vec3 = isWorldSpaceRaw
        ? [lx, ly, lz]
        : transformPoint(wm, [lx, ly, lz]);
      let overrideNormal: Vec3 | null = isWorldSpaceRaw
        ? [raw.normals[i], raw.normals[i + 1], raw.normals[i + 2]]
        : null;

      if (shouldConform && !isWorldSpaceRaw) {
        if (
          bellPendantBasis &&
          raw.pendantStart !== undefined &&
          i >= raw.pendantStart * 3
        ) {
          const b = bellPendantBasis;
          const ox = lx * b.sx;
          const oy = ly * b.sy;
          const oz = (lz - 1.0) * b.sz;
          wp = [
            b.attachSurf[0] + b.rightW[0] * ox + b.upW[0] * oy + b.fwdW[0] * oz,
            b.attachSurf[1] + b.rightW[1] * ox + b.upW[1] * oy + b.fwdW[1] * oz,
            b.attachSurf[2] + b.rightW[2] * ox + b.upW[2] * oy + b.fwdW[2] * oz,
          ];
          const nx = raw.normals[i];
          const ny = raw.normals[i + 1];
          const nz = raw.normals[i + 2];
          overrideNormal = normalize3([
            b.rightW[0] * nx + b.upW[0] * ny + b.fwdW[0] * nz,
            b.rightW[1] * nx + b.upW[1] * ny + b.fwdW[1] * nz,
            b.rightW[2] * nx + b.upW[2] * ny + b.fwdW[2] * nz,
          ]);
        } else if ((acc.shape === 'bell' || acc.shape === 'ribbon') && raw.centers) {
          // Radial 360 collar wrap in the strap plane so strap rides cleanly outside neck/chest bulges
          const cw = transformPoint(wm, [
            raw.centers[i],
            raw.centers[i + 1],
            raw.centers[i + 2],
          ]);
          const radDir = normalize3([
            cw[0] - axisCenterW[0],
            cw[1] - axisCenterW[1],
            cw[2] - axisCenterW[2],
          ]);
          let rCur = Math.hypot(
            cw[0] - axisCenterW[0],
            cw[1] - axisCenterW[1],
            cw[2] - axisCenterW[2]
          );
          const desiredOffset = acc.normalOffset + 0.035;
          for (let iter = 0; iter < 10; iter++) {
            const px = axisCenterW[0] + radDir[0] * rCur;
            const py = axisCenterW[1] + radDir[1] * rCur;
            const pz = axisCenterW[2] + radDir[2] * rCur;
            const d = evaluateSdfDistance(targetPrims, px, py, pz) - desiredOffset;
            if (Math.abs(d) < 0.0004) break;
            rCur = Math.max(0.18, Math.min(0.65, rCur - d));
          }
          const cwSurf: Vec3 = [
            axisCenterW[0] + radDir[0] * rCur,
            axisCenterW[1] + radDir[1] * rCur,
            axisCenterW[2] + radDir[2] * rCur,
          ];
          wp = [
            wp[0] + (cwSurf[0] - cw[0]),
            wp[1] + (cwSurf[1] - cw[1]),
            wp[2] + (cwSurf[2] - cw[2]),
          ];
        } else if (acc.shape === 'smileCurve' && raw.centers) {
          const cw = transformPoint(wm, [
            raw.centers[i],
            raw.centers[i + 1],
            raw.centers[i + 2],
          ]);
          const cwSurf = projectPointToSdfSurface(
            targetPrims,
            cw,
            acc.normalOffset + 0.0022
          );
          wp = [
            wp[0] + (cwSurf[0] - cw[0]),
            wp[1] + (cwSurf[1] - cw[1]),
            wp[2] + (cwSurf[2] - cw[2]),
          ];
        } else if (acc.shape === 'udder') {
          // Hug the curved torso/belly SDF 360° so no edge lifts even when widened
          const hitY = findBellySurfaceHit(
            targetPrims,
            wp[0],
            udderCenterSurfY - 0.20,
            wp[2],
            0.55
          );
          let attachX = wp[0];
          let attachY = hitY ?? udderCenterSurfY;
          let attachZ = wp[2];
          if (hitY === null || hitY > udderCenterSurfY + 0.28) {
            // Outer widened rim goes past belly bottom: pull diagonally onto curved side flank
            const flankSurf = projectPointToSdfSurface(
              targetPrims,
              [wp[0], udderCenterSurfY + 0.14, wp[2]],
              0
            );
            attachX = flankSurf[0];
            attachY = flankSurf[1];
            attachZ = flankSurf[2];
          }
          if (ly >= 0) {
            wp = [
              attachX,
              attachY + ly * accSyW - acc.normalOffset,
              attachZ,
            ];
          } else {
            const depthT = Math.min(1, Math.max(0, -ly / 0.78));
            const smoothAnchorY =
              attachY * (1 - depthT * 0.45) +
              udderCenterSurfY * (depthT * 0.45);
            const xzPull = 1 - depthT * 0.45;
            wp = [
              attachX * xzPull + wp[0] * (1 - xzPull),
              smoothAnchorY + ly * accSyW - acc.normalOffset,
              attachZ * xzPull + wp[2] * (1 - xzPull),
            ];
          }
        } else if (acc.shape === 'horn' && acc.hornStyle && acc.hornStyle !== 'default') {
          const accSxW = Math.hypot(wm[0], wm[1], wm[2]) || 0.05;
          const rootSpan = accSxW * 2.2;
          const dxB = wp[0] - axisCenterW[0];
          const dyB = wp[1] - axisCenterW[1];
          const dzB = wp[2] - axisCenterW[2];
          const distFromBase = Math.hypot(dxB, dyB, dzB);
          if (distFromBase < rootSpan && ly > -0.08) {
            const unitYW = normalize3(yAxisW);
            const alongY = dxB * unitYW[0] + dyB * unitYW[1] + dzB * unitYW[2];
            const baseW: Vec3 = [
              wp[0] - unitYW[0] * alongY,
              wp[1] - unitYW[1] * alongY,
              wp[2] - unitYW[2] * alongY,
            ];
            const baseSurf = projectPointToSdfSurface(
              targetPrims,
              baseW,
              acc.normalOffset
            );
            const t = Math.max(0, Math.min(1, distFromBase / rootSpan));
            const weight = 1 - t * t * (3 - 2 * t);
            wp = [
              wp[0] + (baseSurf[0] - baseW[0]) * weight,
              wp[1] + (baseSurf[1] - baseW[1]) * weight,
              wp[2] + (baseSurf[2] - baseW[2]) * weight,
            ];
          }

          const dv =
            evaluateSdfDistance(targetPrims, wp[0], wp[1], wp[2]) -
            acc.normalOffset;
          if (dv < -0.0002) {
            const n = evaluateSdfNormal(targetPrims, wp[0], wp[1], wp[2], 0.006);
            wp = [wp[0] - n[0] * dv, wp[1] - n[1] * dv, wp[2] - n[2] * dv];
          }
        } else {
          if (ly < conformH) {
            const baseW = transformPoint(wm, [lx, 0, lz]);
            const baseSurf = projectPointToSdfSurface(
              targetPrims,
              baseW,
              acc.normalOffset
            );
            const t = Math.max(0, Math.min(1, ly / conformH));
            const weight = 1 - t * t * (3 - 2 * t);
            wp = [
              wp[0] + (baseSurf[0] - baseW[0]) * weight,
              wp[1] + (baseSurf[1] - baseW[1]) * weight,
              wp[2] + (baseSurf[2] - baseW[2]) * weight,
            ];
          }

          if (ly > (acc.shape === 'ear' ? 0.06 : -Infinity)) {
            const dv =
              evaluateSdfDistance(targetPrims, wp[0], wp[1], wp[2]) -
              acc.normalOffset;
            if (dv < -0.0002) {
              const n = evaluateSdfNormal(targetPrims, wp[0], wp[1], wp[2], 0.006);
              wp = [wp[0] - n[0] * dv, wp[1] - n[1] * dv, wp[2] - n[2] * dv];
            }
          }
        }
      }

      const wn =
        overrideNormal ??
        normalize3(
          transformDir(wm, [
            raw.normals[i],
            raw.normals[i + 1],
            raw.normals[i + 2],
          ])
        );
      outPos.push(wp[0], wp[1], wp[2]);
      outNorm.push(wn[0], wn[1], wn[2]);
      outCol.push(raw.colors[i], raw.colors[i + 1], raw.colors[i + 2]);
      outRough.push(raw.roughness[i / 3]);

      if (acc.shape === 'ear') {
        const t = Math.max(0, Math.min(1, (ly + 0.16) / 0.42));
        const headW = (1 - t) * 0.85;
        outBoneIdx.push(acc.boneId, BONE_HEAD, 0, 0);
        outBoneWgt.push(1 - headW, headW, 0, 0);
      } else if (acc.shape === 'udder' && udderCenterSkin) {
        // Uniform symmetric belly-center skin weights across the whole udder & all 4 teats
        // so individual swinging legs never drag or stretch one teat unevenly
        outBoneIdx.push(...udderCenterSkin.idx);
        outBoneWgt.push(...udderCenterSkin.wgt);
      } else if (acc.id === 'mane-top' || acc.id === 'mane-side') {
        outBoneIdx.push(BONE_HEAD, BONE_NECK, 0, 0);
        outBoneWgt.push(0.78, 0.22, 0, 0);
      } else if (
        acc.shape === 'bell' ||
        acc.shape === 'ribbon' ||
        acc.id === 'mane-chest'
      ) {
        outBoneIdx.push(BONE_NECK, BONE_BODY, 0, 0);
        outBoneWgt.push(0.72, 0.28, 0, 0);
      } else if (fallbackSkin) {
        outBoneIdx.push(...fallbackSkin.idx);
        outBoneWgt.push(...fallbackSkin.wgt);
      } else {
        outBoneIdx.push(acc.boneId, 0, 0, 0);
        outBoneWgt.push(1, 0, 0, 0);
      }
    }

    // Populate mouth morph targets (active for smileCurve, zeroed for all other accessories)
    if (acc.shape === 'smileCurve') {
      const morphs = computeSmileCurveMorphs(
        acc,
        wm,
        targetPrims,
        shouldConform,
        outPos,
        baseVertOffset * 3
      );
      outMouthRoundDelta.push(...morphs.roundDelta);
      outMouthFlatDelta.push(...morphs.flatDelta);
      outMouthChewVec.push(...morphs.chewVec);
    } else {
      const vertCount = raw.positions.length / 3;
      for (let z = 0; z < vertCount * 3; z++) {
        outMouthRoundDelta.push(0);
        outMouthFlatDelta.push(0);
      }
      for (let z = 0; z < vertCount * 4; z++) {
        outMouthChewVec.push(0);
      }
    }

    // Build clean quad-only wireframe lines in world space using final projected positions
    for (let w = 0; w < raw.wirePairs.length; w += 2) {
      const v0 = baseVertOffset + raw.wirePairs[w];
      const v1 = baseVertOffset + raw.wirePairs[w + 1];
      const idx0 = v0 * 3;
      const idx1 = v1 * 3;
      outWire.push(
        outPos[idx0] + outNorm[idx0] * 0.0022,
        outPos[idx0 + 1] + outNorm[idx0 + 1] * 0.0022,
        outPos[idx0 + 2] + outNorm[idx0 + 2] * 0.0022,
        outPos[idx1] + outNorm[idx1] * 0.0022,
        outPos[idx1 + 1] + outNorm[idx1 + 1] * 0.0022,
        outPos[idx1 + 2] + outNorm[idx1 + 2] * 0.0022
      );
      const b0 = v0 * 4;
      const b1 = v1 * 4;
      outWireBoneIdx.push(
        outBoneIdx[b0], outBoneIdx[b0 + 1], outBoneIdx[b0 + 2], outBoneIdx[b0 + 3],
        outBoneIdx[b1], outBoneIdx[b1 + 1], outBoneIdx[b1 + 2], outBoneIdx[b1 + 3]
      );
      outWireBoneWgt.push(
        outBoneWgt[b0], outBoneWgt[b0 + 1], outBoneWgt[b0 + 2], outBoneWgt[b0 + 3],
        outBoneWgt[b1], outBoneWgt[b1 + 1], outBoneWgt[b1 + 2], outBoneWgt[b1 + 3]
      );
      outWireMouthRoundDelta.push(
        outMouthRoundDelta[idx0], outMouthRoundDelta[idx0 + 1], outMouthRoundDelta[idx0 + 2],
        outMouthRoundDelta[idx1], outMouthRoundDelta[idx1 + 1], outMouthRoundDelta[idx1 + 2]
      );
      outWireMouthFlatDelta.push(
        outMouthFlatDelta[idx0], outMouthFlatDelta[idx0 + 1], outMouthFlatDelta[idx0 + 2],
        outMouthFlatDelta[idx1], outMouthFlatDelta[idx1 + 1], outMouthFlatDelta[idx1 + 2]
      );
      outWireMouthChewVec.push(
        outMouthChewVec[b0], outMouthChewVec[b0 + 1], outMouthChewVec[b0 + 2], outMouthChewVec[b0 + 3],
        outMouthChewVec[b1], outMouthChewVec[b1 + 1], outMouthChewVec[b1 + 2], outMouthChewVec[b1 + 3]
      );
    }

    for (let f = 0; f < raw.quadFaces.length; f += 4) {
      const f0 = raw.quadFaces[f];
      const f1 = raw.quadFaces[f + 1];
      const f2 = raw.quadFaces[f + 2];
      const f3 = raw.quadFaces[f + 3];
      outQuadFaces.push(
        baseVertOffset + f0,
        baseVertOffset + f1,
        baseVertOffset + f2,
        f3 === -1 ? 0xffffffff : baseVertOffset + f3
      );
    }

    // Procedural facial swap expressions (Happy ∩∩ + pink blush, Refuse X X) for every eye
    if (acc.shape === 'eye' && compiled && rig) {
      const headSurfPrims =
        targetPrims.length > 0
          ? targetPrims
          : compiled.sdfPrims.filter(
              (p) => p.boneId === BONE_HEAD && p.op !== 'smoothSubtract'
            );
      const { happyRaw, refuseRaw, tuckOffset } = buildEyeExpressionRawMeshes(
        acc,
        compiled,
        rig,
        headSurfPrims.length > 0 ? headSurfPrims : compiled.sdfPrims
      );
      const isLeft = acc.boneId === BONE_EYE_L;

      const appendExprRaw = (
        exprRaw: RawMeshData,
        exprBoneId: number,
        offset: Vec3
      ) => {
        const exprBase = outPos.length / 3;
        const vertCount = exprRaw.positions.length / 3;
        for (let i = 0; i < exprRaw.positions.length; i += 3) {
          outPos.push(
            exprRaw.positions[i] + offset[0],
            exprRaw.positions[i + 1] + offset[1],
            exprRaw.positions[i + 2] + offset[2]
          );
          outNorm.push(
            exprRaw.normals[i],
            exprRaw.normals[i + 1],
            exprRaw.normals[i + 2]
          );
          outCol.push(
            exprRaw.colors[i],
            exprRaw.colors[i + 1],
            exprRaw.colors[i + 2]
          );
          outRough.push(exprRaw.roughness[i / 3]);
          outBoneIdx.push(exprBoneId, 0, 0, 0);
          outBoneWgt.push(1, 0, 0, 0);
        }
        for (let z = 0; z < vertCount * 3; z++) {
          outMouthRoundDelta.push(0);
          outMouthFlatDelta.push(0);
        }
        for (let z = 0; z < vertCount * 4; z++) {
          outMouthChewVec.push(0);
        }
        for (let w = 0; w < exprRaw.wirePairs.length; w += 2) {
          const v0 = exprBase + exprRaw.wirePairs[w];
          const v1 = exprBase + exprRaw.wirePairs[w + 1];
          const idx0 = v0 * 3;
          const idx1 = v1 * 3;
          outWire.push(
            outPos[idx0] + outNorm[idx0] * 0.0022,
            outPos[idx0 + 1] + outNorm[idx0 + 1] * 0.0022,
            outPos[idx0 + 2] + outNorm[idx0 + 2] * 0.0022,
            outPos[idx1] + outNorm[idx1] * 0.0022,
            outPos[idx1 + 1] + outNorm[idx1 + 1] * 0.0022,
            outPos[idx1 + 2] + outNorm[idx1 + 2] * 0.0022
          );
          const b0 = v0 * 4;
          const b1 = v1 * 4;
          outWireBoneIdx.push(
            outBoneIdx[b0], outBoneIdx[b0 + 1], outBoneIdx[b0 + 2], outBoneIdx[b0 + 3],
            outBoneIdx[b1], outBoneIdx[b1 + 1], outBoneIdx[b1 + 2], outBoneIdx[b1 + 3]
          );
          outWireBoneWgt.push(
            outBoneWgt[b0], outBoneWgt[b0 + 1], outBoneWgt[b0 + 2], outBoneWgt[b0 + 3],
            outBoneWgt[b1], outBoneWgt[b1 + 1], outBoneWgt[b1 + 2], outBoneWgt[b1 + 3]
          );
          outWireMouthRoundDelta.push(0, 0, 0, 0, 0, 0);
          outWireMouthFlatDelta.push(0, 0, 0, 0, 0, 0);
          outWireMouthChewVec.push(0, 0, 0, 0, 0, 0, 0, 0);
        }
        for (let f = 0; f < exprRaw.quadFaces.length; f += 4) {
          const f0 = exprRaw.quadFaces[f];
          const f1 = exprRaw.quadFaces[f + 1];
          const f2 = exprRaw.quadFaces[f + 2];
          const f3 = exprRaw.quadFaces[f + 3];
          outQuadFaces.push(
            exprBase + f0,
            exprBase + f1,
            exprBase + f2,
            f3 === -1 ? 0xffffffff : exprBase + f3
          );
        }
      };

      appendExprRaw(
        happyRaw,
        isLeft ? BONE_HAPPY_L : BONE_HAPPY_R,
        tuckOffset
      );
      appendExprRaw(
        refuseRaw,
        isLeft ? BONE_REFUSE_L : BONE_REFUSE_R,
        tuckOffset
      );
    }
  }

  const posArr = new Float32Array(outPos);
  const normArr = new Float32Array(outNorm);
  const colArr = new Float32Array(outCol);
  const vertexCount = outPos.length / 3;

  return {
    positions: posArr,
    normals: normArr,
    colors: colArr,
    roughness: new Float32Array(outRough),
    vertexCount,
    triangleCount: vertexCount / 3,
    quadCount: outQuadFaces.length / 4,
    wirePositions: new Float32Array(outWire),
    boneIndices: new Float32Array(outBoneIdx),
    boneWeights: new Float32Array(outBoneWgt),
    wireBoneIndices: new Float32Array(outWireBoneIdx),
    wireBoneWeights: new Float32Array(outWireBoneWgt),
    mouthRoundDelta: new Float32Array(outMouthRoundDelta),
    mouthFlatDelta: new Float32Array(outMouthFlatDelta),
    mouthChewVec: new Float32Array(outMouthChewVec),
    wireMouthRoundDelta: new Float32Array(outWireMouthRoundDelta),
    wireMouthFlatDelta: new Float32Array(outWireMouthFlatDelta),
    wireMouthChewVec: new Float32Array(outWireMouthChewVec),
    quadExport: {
      positions: posArr,
      normals: normArr,
      colors: colArr,
      faces: new Uint32Array(outQuadFaces),
    },
  };
}

export function exportMeshesToObj(
  sdfMesh: GeneratedMesh,
  accMesh: GeneratedMesh,
  animalName: string,
  fur?: FurMeshBuffers
): string {
  const lines: string[] = [
    `# WhimsySculpt WebGL2 Quad-Topology Export - ${animalName}`,
    `o ${animalName.replace(/\s+/g, '_')}`,
  ];

  let vOffset = 1;

  const appendQuadGroup = (mesh: GeneratedMesh, groupName: string) => {
    if (mesh.quadExport && mesh.quadExport.faces.length > 0) {
      const { positions, normals, colors, faces } = mesh.quadExport;
      lines.push(`g ${groupName}`);
      for (let i = 0; i < positions.length; i += 3) {
        lines.push(
          `v ${positions[i].toFixed(5)} ${positions[i + 1].toFixed(5)} ${positions[i + 2].toFixed(5)} ${colors[i].toFixed(4)} ${colors[i + 1].toFixed(4)} ${colors[i + 2].toFixed(4)}`
        );
        lines.push(
          `vn ${normals[i].toFixed(5)} ${normals[i + 1].toFixed(5)} ${normals[i + 2].toFixed(5)}`
        );
      }
      for (let i = 0; i < faces.length; i += 4) {
        const a = vOffset + faces[i];
        const b = vOffset + faces[i + 1];
        const c = vOffset + faces[i + 2];
        const dRaw = faces[i + 3];
        if (dRaw === 0xffffffff) {
          lines.push(`f ${a}//${a} ${b}//${b} ${c}//${c}`);
        } else {
          const d = vOffset + dRaw;
          lines.push(`f ${a}//${a} ${b}//${b} ${c}//${c} ${d}//${d}`);
        }
      }
      vOffset += positions.length / 3;
      return;
    }

    if (mesh.vertexCount === 0) return;
    lines.push(`g ${groupName}`);
    for (let i = 0; i < mesh.positions.length; i += 3) {
      lines.push(
        `v ${mesh.positions[i].toFixed(5)} ${mesh.positions[i + 1].toFixed(5)} ${mesh.positions[i + 2].toFixed(5)} ${mesh.colors[i].toFixed(4)} ${mesh.colors[i + 1].toFixed(4)} ${mesh.colors[i + 2].toFixed(4)}`
      );
      lines.push(
        `vn ${mesh.normals[i].toFixed(5)} ${mesh.normals[i + 1].toFixed(5)} ${mesh.normals[i + 2].toFixed(5)}`
      );
    }
    for (let i = 0; i < mesh.vertexCount; i += 3) {
      const a = vOffset + i;
      const b = vOffset + i + 1;
      const c = vOffset + i + 2;
      lines.push(`f ${a}//${a} ${b}//${b} ${c}//${c}`);
    }
    vOffset += mesh.vertexCount;
  };

  appendQuadGroup(sdfMesh, 'Organic_SDF_Quad_Body');
  appendQuadGroup(accMesh, 'Placer_Quad_Accessories');
  if (fur && fur.vertexCount > 0) {
    vOffset = appendBakedFurObjLines(fur, vOffset, lines);
  }

  return lines.join('\n');
}
