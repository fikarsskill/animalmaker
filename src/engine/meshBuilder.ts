import {
  computePointSkinWeights,
  extractAnimalRigFromPrims,
} from './animation';
import { cross3, dot3, normalize3, transformDir, transformPoint } from './math';
import {
  BONE_BODY,
  BONE_HEAD,
  BONE_NECK,
  evaluateSdfDistance,
  evaluateSdfNormal,
  getTargetSdfPrimsForNode,
  type CompiledAccessory,
  type CompiledScene,
  type CompiledSdfPrim,
} from './sdf';
import {
  appendBakedFurObjLines,
  buildFurClumpPrototype,
  type FurInstanceBuffers,
} from './furBuilder';
import type { GeneratedMesh } from './marchingCubes';
import type { Vec3 } from '../types/animal';

interface RawMeshData {
  positions: number[];
  normals: number[];
  colors: number[];
  roughness: number[];
  centers?: number[];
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

function pushTri(
  mesh: RawMeshData,
  p0: Vec3,
  p1: Vec3,
  p2: Vec3,
  n0: Vec3,
  n1: Vec3,
  n2: Vec3,
  c: Vec3,
  rough: number,
  c0?: Vec3,
  c1?: Vec3,
  c2?: Vec3
) {
  const base = mesh.positions.length / 3;
  mesh.positions.push(...p0, ...p1, ...p2);
  mesh.normals.push(...n0, ...n1, ...n2);
  mesh.colors.push(...c, ...c, ...c);
  mesh.roughness.push(rough, rough, rough);
  if (mesh.centers && c0 && c1 && c2) {
    mesh.centers.push(...c0, ...c1, ...c2);
  }
  mesh.wirePairs.push(base, base + 1, base + 1, base + 2, base + 2, base);
  mesh.quadFaces.push(base, base + 1, base + 2, -1);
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
  rings = 6,
  segs = 10
) {
  for (let i = 0; i < rings; i++) {
    const phi0 = (i / rings) * Math.PI;
    const phi1 = ((i + 1) / rings) * Math.PI;
    for (let j = 0; j < segs; j++) {
      const th0 = (j / segs) * Math.PI * 2;
      const th1 = ((j + 1) / segs) * Math.PI * 2;

      const pt = (phi: number, th: number): { p: Vec3; n: Vec3 } => {
        const sx = Math.sin(phi) * Math.cos(th);
        const sy = Math.cos(phi);
        const sz = Math.sin(phi) * Math.sin(th);
        return {
          p: [cx + sx * rx, cy + sy * ry, cz + sz * rz],
          n: normalize3([sx / rx, sy / ry, sz / rz]),
        };
      };

      const a = pt(phi0, th0);
      const b = pt(phi1, th0);
      const d = pt(phi1, th1);
      const e = pt(phi0, th1);

      if (i === 0) {
        pushTri(mesh, b.p, e.p, d.p, b.n, e.n, d.n, c, rough);
      } else if (i === rings - 1) {
        pushTri(mesh, a.p, e.p, b.p, a.n, e.n, b.n, c, rough);
      } else {
        pushQuad(mesh, a.p, e.p, d.p, b.p, a.n, e.n, d.n, b.n, c, rough);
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
  rings = 5,
  segs = 12
) {
  for (let i = 0; i < rings; i++) {
    const phi0 = (i / rings) * (Math.PI * 0.5);
    const phi1 = ((i + 1) / rings) * (Math.PI * 0.5);
    for (let j = 0; j < segs; j++) {
      const th0 = (j / segs) * Math.PI * 2;
      const th1 = ((j + 1) / segs) * Math.PI * 2;

      const pt = (phi: number, th: number): { p: Vec3; n: Vec3 } => {
        const sx = Math.sin(phi) * Math.cos(th);
        const sy = Math.cos(phi);
        const sz = Math.sin(phi) * Math.sin(th);
        return {
          p: [cx + sx * rx, cy + sy * ry, cz + sz * rz],
          n: normalize3([sx / rx, sy / ry, sz / rz]),
        };
      };

      const a = pt(phi0, th0);
      const b = pt(phi1, th0);
      const d = pt(phi1, th1);
      const e = pt(phi0, th1);

      if (i === 0) {
        pushTri(mesh, b.p, e.p, d.p, b.n, e.n, d.n, c, rough);
      } else {
        pushQuad(mesh, a.p, e.p, d.p, b.p, a.n, e.n, d.n, b.n, c, rough);
      }
    }
  }

  // Flat cut base cap at y = cy (normals pointing -Y so underside is sealed watertight)
  const center: Vec3 = [cx, cy, cz];
  const downN: Vec3 = [0, -1, 0];
  for (let j = 0; j < segs; j++) {
    const th0 = (j / segs) * Math.PI * 2;
    const th1 = ((j + 1) / segs) * Math.PI * 2;
    const p0: Vec3 = [cx + Math.cos(th0) * rx, cy, cz + Math.sin(th0) * rz];
    const p1: Vec3 = [cx + Math.cos(th1) * rx, cy, cz + Math.sin(th1) * rz];
    pushTri(mesh, center, p0, p1, downN, downN, downN, c, rough);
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
    for (let j = 0; j < segs; j++) {
      const jn = (j + 1) % segs;
      const a = verts[i][j];
      const b = verts[i + 1][j];
      const d = verts[i + 1][jn];
      const e = verts[i][jn];
      if (r0 && r1) {
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, ringCol, rough);
      } else if (r0 && !r1) {
        pushTri(mesh, a.p, b.p, e.p, a.n, b.n, e.n, ringCol, rough);
      } else if (!r0 && r1) {
        pushTri(mesh, b.p, d.p, e.p, b.n, d.n, e.n, ringCol, rough);
      }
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
  // Smooth spine: sturdy near root (t=0..0.33), curves naturally from first third down to tip
  const spine: { p: Vec3; rx: number; rz: number }[] = [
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
    for (let j = 0; j < segs; j++) {
      const jn = (j + 1) % segs;
      const a = rings[i][j];
      const b = rings[i + 1][j];
      const d = rings[i + 1][jn];
      const e = rings[i][jn];
      if (r0 && r1) {
        pushQuad(mesh, a.p, b.p, d.p, e.p, a.n, b.n, d.n, e.n, c, rough);
      } else if (r0 && !r1) {
        pushTri(mesh, a.p, b.p, e.p, a.n, b.n, e.n, c, rough);
      }
    }
  }
}

function buildLocalAccessoryMesh(acc: CompiledAccessory): RawMeshData {
  const m = createEmptyRaw();
  const c = acc.color;
  const r = acc.roughness;

  switch (acc.shape) {
    case 'eye': {
      // True half-sphere (hemisphere cut flat at y = 0) protruding along +Y surface normal
      appendHemisphere(m, 0, 0, 0, 1.0, 0.86, 1.0, c, Math.min(r, 0.10), 5, 14);
      // Tiny glossy specular catchlight on upper-front quadrant (x=0 keeps left/right mirror symmetric)
      appendSphere(m, 0.0, 0.78, -0.22, 0.16, 0.13, 0.16, [0.99, 0.98, 0.96], 0.06, 4, 8);
      break;
    }
    case 'horn': {
      if (acc.taper > 0.2) {
        // Wide sweeping S-curve Longhorn horn with dark-tipped ivory gradient
        const steps = 14;
        const upSign = acc.mirrorSign === -1 ? 1 : -1;
        const tipCol: Vec3 = [0.27, 0.19, 0.14];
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
          const downDip = Math.sin(t * Math.PI) * 1.35;
          const upSweep = Math.pow(Math.max(0, t - 0.30) / 0.70, 2.05) * 6.0;
          const tipMix = Math.max(0, Math.min(1, (t - 0.56) / 0.40));
          const ringCol: Vec3 = [
            c[0] * (1 - tipMix) + tipCol[0] * tipMix,
            c[1] * (1 - tipMix) + tipCol[1] * tipMix,
            c[2] * (1 - tipMix) + tipCol[2] * tipMix,
          ];
          profile.push({
            y: t * 2.15,
            r: i === steps ? 0 : Math.max(0.06, rad),
            xOff: upSign * (upSweep - downDip) * acc.taper,
            zOff: Math.sin(t * Math.PI * 0.85) * 2.2 * acc.taper,
            c: ringCol,
          });
        }
        appendLatheProfile(m, profile, c, r, 12);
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
      // Smooth sculpted floppy ear starting flush at y = 0 (zero inward penetration)
      const bend = acc.bend || 0.25;
      const profile = [
        { y: 0.0, r: 0.0 },
        { y: 0.0, r: 0.38, sx: 0.78, sz: 0.40 },
        { y: 0.26, r: 0.48, sx: 0.88, sz: 0.35, zOff: bend * 0.04 },
        { y: 0.72, r: 0.74, sx: 1.02, sz: 0.30, zOff: bend * 0.11 },
        { y: 1.24, r: 0.82, sx: 1.08, sz: 0.25, zOff: bend * 0.22 },
        { y: 1.68, r: 0.66, sx: 1.0, sz: 0.22, zOff: bend * 0.34 },
        { y: 1.96, r: 0.36, sx: 0.88, sz: 0.18, zOff: bend * 0.42 },
        { y: 2.12, r: 0.0, zOff: bend * 0.48 },
      ];
      appendLatheProfile(m, profile, c, r, 12);
      // Warm inner ear cup
      appendSphere(
        m,
        0,
        1.14,
        0.14 + bend * 0.18,
        0.52,
        0.7,
        0.14,
        [Math.min(1, c[0] * 1.16 + 0.12), Math.max(0, c[1] * 0.82), Math.max(0, c[2] * 0.72)],
        r,
        5,
        10
      );
      break;
    }
    case 'hoof': {
      const profile = [
        { y: -0.46, r: 0.0 },
        { y: -0.46, r: 1.06 },
        { y: -0.22, r: 1.04 },
        { y: 0.18, r: 0.96 },
        { y: 0.48, r: 0.88 },
        { y: 0.62, r: 0.0 },
      ];
      appendLatheProfile(m, profile, c, r, 12);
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
      const stem = [
        { y: 0.0, r: 0.0, zOff: 0.0 },
        { y: 0.06, r: 0.13, zOff: -0.04 },
        { y: 0.10, r: 0.11, zOff: -0.22 },
        { y: -0.12, r: 0.10, zOff: -0.34 },
        { y: -0.65, r: 0.09, zOff: -0.36 },
        { y: -1.12, r: 0.08, zOff: -0.33 },
        { y: -1.35, r: 0.0, zOff: -0.32 },
      ];
      const stemCol: Vec3 = [0.96, 0.89, 0.82];
      appendLatheProfile(m, stem, stemCol, 0.72, 8);
      appendSphere(m, 0, -1.42, -0.31, 0.22, 0.42, 0.20, c, r, 6, 10);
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
      // Soft crown base + 5 naturally curved bangs bending from first third down to tapered tips
      appendHemisphere(m, 0, 0, 0, 0.56, 0.30, 0.42, c, r, 4, 10);
      appendCurvedHairLock(m, [0.0, 0.0, 0.02], 0.0, 0.0, 1.0, c, r, 8);
      appendCurvedHairLock(m, [-0.22, -0.01, -0.01], -0.22, 0.22, 0.92, c, r, 8);
      appendCurvedHairLock(m, [0.22, -0.01, -0.01], 0.22, -0.22, 0.92, c, r, 8);
      appendCurvedHairLock(m, [-0.40, -0.03, -0.06], -0.44, 0.40, 0.80, c, r, 8);
      appendCurvedHairLock(m, [0.40, -0.03, -0.06], 0.44, -0.40, 0.80, c, r, 8);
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
    default:
      return 0.65;
  }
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
    const raw = buildLocalAccessoryMesh(acc);
    const wm = acc.worldMatrix;
    const targetPrims =
      acc.flushToSurface && compiled
        ? getTargetSdfPrimsForNode(compiled, acc.id, acc.targetMode)
        : [];
    const shouldConform = acc.flushToSurface && targetPrims.length > 0;
    const conformH = getConformHeight(acc.shape);

    const baseVertOffset = outPos.length / 3;
    const axisCenterW = transformPoint(wm, [0, 0, 0]);
    const fallbackSkin =
      compiled && rig && acc.boneId === BONE_BODY && acc.shape !== 'tailTip'
        ? computePointSkinWeights(
            axisCenterW[0],
            axisCenterW[1],
            axisCenterW[2],
            compiled.sdfPrims,
            rig
          )
        : null;

    for (let i = 0; i < raw.positions.length; i += 3) {
      const lx = raw.positions[i];
      const ly = raw.positions[i + 1];
      const lz = raw.positions[i + 2];

      let wp = transformPoint(wm, [lx, ly, lz]);

      if (shouldConform) {
        if ((acc.shape === 'bell' || acc.shape === 'ribbon') && raw.centers) {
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

          const dv =
            evaluateSdfDistance(targetPrims, wp[0], wp[1], wp[2]) -
            acc.normalOffset;
          if (dv < -0.0002) {
            const n = evaluateSdfNormal(targetPrims, wp[0], wp[1], wp[2], 0.006);
            wp = [wp[0] - n[0] * dv, wp[1] - n[1] * dv, wp[2] - n[2] * dv];
          }
        }
      }

      const wn = normalize3(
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
        const t = Math.max(0, Math.min(1, ly / 0.25));
        const headW = (1 - t) * 0.42;
        outBoneIdx.push(acc.boneId, BONE_HEAD, 0, 0);
        outBoneWgt.push(1 - headW, headW, 0, 0);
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
  fur?: FurInstanceBuffers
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
  if (fur && fur.instanceCount > 0) {
    vOffset = appendBakedFurObjLines(buildFurClumpPrototype(), fur, vOffset, lines);
  }

  return lines.join('\n');
}
