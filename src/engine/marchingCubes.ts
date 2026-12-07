import {
  computePointSkinWeights,
  extractAnimalRigFromPrims,
} from './animation';
import {
  evaluateSdfDistance,
  evaluateSdfFull,
  evaluateSdfNormal,
  type CompiledSdfPrim,
} from './sdf';

export interface QuadExportData {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  /** 4 indices per quad; 4th index is 0xFFFFFFFF for triangular pole caps */
  faces: Uint32Array;
}

export interface GeneratedMesh {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  roughness: Float32Array;
  vertexCount: number;
  triangleCount: number;
  quadCount?: number;
  wirePositions?: Float32Array;
  boneIndices?: Float32Array;
  boneWeights?: Float32Array;
  wireBoneIndices?: Float32Array;
  wireBoneWeights?: Float32Array;
  mouthRoundDelta?: Float32Array;
  mouthFlatDelta?: Float32Array;
  mouthChewVec?: Float32Array;
  wireMouthRoundDelta?: Float32Array;
  wireMouthFlatDelta?: Float32Array;
  wireMouthChewVec?: Float32Array;
  quadExport?: QuadExportData;
}

const CORNER_OFFSETS: [number, number, number][] = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
];

const CUBE_EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

function computeBoundingBox(prims: CompiledSdfPrim[]): {
  min: [number, number, number];
  max: [number, number, number];
} {
  if (prims.length === 0) {
    return { min: [-1.5, -1.5, -1.5], max: [1.5, 1.5, 1.5] };
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (const p of prims) {
    if (p.op === 'smoothSubtract') continue;
    const r = p.boundRadius;
    minX = Math.min(minX, p.worldPos[0] - r);
    minY = Math.min(minY, p.worldPos[1] - r);
    minZ = Math.min(minZ, p.worldPos[2] - r);
    maxX = Math.max(maxX, p.worldPos[0] + r);
    maxY = Math.max(maxY, p.worldPos[1] + r);
    maxZ = Math.max(maxZ, p.worldPos[2] + r);
  }

  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
  };
}

/**
 * Dual Surface Nets Quad-Topology SDF Surface Extractor:
 * - Produces clean all-quad organic loops (~3.5x fewer tris than Marching Tetrahedra)
 * - Relaxes quad edge flow tangentially, then Newton-snaps vertices to exact d = 0
 * - Outputs clean quad-only wireframe edges & true quad faces for OBJ export
 */
export function extractSdfSurfaceMesh(
  prims: CompiledSdfPrim[],
  resolution = 40
): GeneratedMesh {
  if (prims.length === 0) {
    return {
      positions: new Float32Array(0),
      normals: new Float32Array(0),
      colors: new Float32Array(0),
      roughness: new Float32Array(0),
      vertexCount: 0,
      triangleCount: 0,
      quadCount: 0,
    };
  }

  const { min, max } = computeBoundingBox(prims);
  const spanX = Math.max(0.2, max[0] - min[0]);
  const spanY = Math.max(0.2, max[1] - min[1]);
  const spanZ = Math.max(0.2, max[2] - min[2]);

  // Uniform cubic voxels produce near-square quads across the entire character
  const voxelSize = Math.max(spanX, spanY, spanZ) / Math.max(16, resolution);
  const nx = Math.max(8, Math.ceil(spanX / voxelSize) + 2);
  const ny = Math.max(8, Math.ceil(spanY / voxelSize) + 2);
  const nz = Math.max(8, Math.ceil(spanZ / voxelSize) + 2);
  const originX = min[0] - voxelSize;
  const originY = min[1] - voxelSize;
  const originZ = min[2] - voxelSize;
  const voxelDiag = voxelSize * Math.sqrt(3);

  const sx = nx + 1;
  const sy = ny + 1;
  const grid = new Float32Array(sx * sy * (nz + 1));
  const visited = new Uint8Array(sx * sy * (nz + 1));

  const gridIdx = (ix: number, iy: number, iz: number) => ix + sx * (iy + sy * iz);

  const sampleCorner = (ix: number, iy: number, iz: number): number => {
    const idx = gridIdx(ix, iy, iz);
    if (visited[idx]) return grid[idx];
    visited[idx] = 1;
    const wx = originX + ix * voxelSize;
    const wy = originY + iy * voxelSize;
    const wz = originZ + iz * voxelSize;
    const val = evaluateSdfDistance(prims, wx, wy, wz);
    grid[idx] = val;
    return val;
  };

  // Coarse 4x4x4 block culling to skip empty space
  const blockSize = 4;
  const blockRadius = voxelSize * blockSize * Math.sqrt(3) * 0.56;
  const cellVert = new Int32Array(nx * ny * nz).fill(-1);
  const cellIdx = (x: number, y: number, z: number) => x + nx * (y + ny * z);

  const vertPos: number[] = [];
  const cVal = new Float32Array(8);

  for (let bz = 0; bz < nz; bz += blockSize) {
    for (let by = 0; by < ny; by += blockSize) {
      for (let bx = 0; bx < nx; bx += blockSize) {
        const cx = originX + (bx + blockSize * 0.5) * voxelSize;
        const cy = originY + (by + blockSize * 0.5) * voxelSize;
        const cz = originZ + (bz + blockSize * 0.5) * voxelSize;
        const centerDist = evaluateSdfDistance(prims, cx, cy, cz);
        if (Math.abs(centerDist) > blockRadius + voxelDiag * 1.4) {
          continue;
        }

        const endX = Math.min(nx, bx + blockSize);
        const endY = Math.min(ny, by + blockSize);
        const endZ = Math.min(nz, bz + blockSize);

        for (let z = bz; z < endZ; z++) {
          for (let y = by; y < endY; y++) {
            for (let x = bx; x < endX; x++) {
              let mask = 0;
              for (let c = 0; c < 8; c++) {
                const off = CORNER_OFFSETS[c];
                const v = sampleCorner(x + off[0], y + off[1], z + off[2]);
                cVal[c] = v;
                if (v < 0) mask |= 1 << c;
              }
              if (mask === 0 || mask === 255) continue;

              // Average all sign-changing edge crossings inside this voxel
              let sumX = 0;
              let sumY = 0;
              let sumZ = 0;
              let count = 0;
              for (let e = 0; e < 12; e++) {
                const [e0, e1] = CUBE_EDGES[e];
                if (((mask >> e0) & 1) === ((mask >> e1) & 1)) continue;
                const v0 = cVal[e0];
                const v1 = cVal[e1];
                const denom = v1 - v0;
                const t =
                  Math.abs(denom) < 1e-6
                    ? 0.5
                    : Math.max(0, Math.min(1, -v0 / denom));
                const o0 = CORNER_OFFSETS[e0];
                const o1 = CORNER_OFFSETS[e1];
                sumX += x + o0[0] + t * (o1[0] - o0[0]);
                sumY += y + o0[1] + t * (o1[1] - o0[1]);
                sumZ += z + o0[2] + t * (o1[2] - o0[2]);
                count++;
              }

              const vi = vertPos.length / 3;
              cellVert[cellIdx(x, y, z)] = vi;
              vertPos.push(
                originX + (sumX / count) * voxelSize,
                originY + (sumY / count) * voxelSize,
                originZ + (sumZ / count) * voxelSize
              );
            }
          }
        }
      }
    }
  }

  const numVerts = vertPos.length / 3;
  if (numVerts === 0) {
    return {
      positions: new Float32Array(0),
      normals: new Float32Array(0),
      colors: new Float32Array(0),
      roughness: new Float32Array(0),
      vertexCount: 0,
      triangleCount: 0,
      quadCount: 0,
    };
  }

  // Step 2: Emit dual quads for every sign-changing interior grid edge
  const quads: number[] = [];
  const pushQuad = (a: number, b: number, c: number, d: number) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    quads.push(a, b, c, d);
  };

  // Edges along X
  for (let z = 1; z < nz; z++) {
    for (let y = 1; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const idx0 = gridIdx(x, y, z);
        const idx1 = gridIdx(x + 1, y, z);
        if (!visited[idx0] || !visited[idx1]) continue;
        const s0 = grid[idx0] < 0;
        const s1 = grid[idx1] < 0;
        if (s0 === s1) continue;
        const c0 = cellVert[cellIdx(x, y - 1, z - 1)];
        const c1 = cellVert[cellIdx(x, y, z - 1)];
        const c2 = cellVert[cellIdx(x, y, z)];
        const c3 = cellVert[cellIdx(x, y - 1, z)];
        if (s0) pushQuad(c0, c1, c2, c3);
        else pushQuad(c0, c3, c2, c1);
      }
    }
  }

  // Edges along Y
  for (let z = 1; z < nz; z++) {
    for (let y = 0; y < ny; y++) {
      for (let x = 1; x < nx; x++) {
        const idx0 = gridIdx(x, y, z);
        const idx1 = gridIdx(x, y + 1, z);
        if (!visited[idx0] || !visited[idx1]) continue;
        const s0 = grid[idx0] < 0;
        const s1 = grid[idx1] < 0;
        if (s0 === s1) continue;
        const c0 = cellVert[cellIdx(x - 1, y, z - 1)];
        const c1 = cellVert[cellIdx(x - 1, y, z)];
        const c2 = cellVert[cellIdx(x, y, z)];
        const c3 = cellVert[cellIdx(x, y, z - 1)];
        if (s0) pushQuad(c0, c1, c2, c3);
        else pushQuad(c0, c3, c2, c1);
      }
    }
  }

  // Edges along Z
  for (let z = 0; z < nz; z++) {
    for (let y = 1; y < ny; y++) {
      for (let x = 1; x < nx; x++) {
        const idx0 = gridIdx(x, y, z);
        const idx1 = gridIdx(x, y, z + 1);
        if (!visited[idx0] || !visited[idx1]) continue;
        const s0 = grid[idx0] < 0;
        const s1 = grid[idx1] < 0;
        if (s0 === s1) continue;
        const c0 = cellVert[cellIdx(x - 1, y - 1, z)];
        const c1 = cellVert[cellIdx(x, y - 1, z)];
        const c2 = cellVert[cellIdx(x, y, z)];
        const c3 = cellVert[cellIdx(x - 1, y, z)];
        if (s0) pushQuad(c0, c1, c2, c3);
        else pushQuad(c0, c3, c2, c1);
      }
    }
  }

  // Step 3: Tangential valence-aware relaxation (10 passes) with SDF surface projection
  const neighbors: number[][] = Array.from({ length: numVerts }, () => []);
  const addLink = (u: number, v: number) => {
    if (!neighbors[u].includes(v)) neighbors[u].push(v);
    if (!neighbors[v].includes(u)) neighbors[v].push(u);
  };
  for (let q = 0; q < quads.length; q += 4) {
    const a = quads[q], b = quads[q + 1], c = quads[q + 2], d = quads[q + 3];
    addLink(a, b);
    addLink(b, c);
    addLink(c, d);
    addLink(d, a);
  }

  // Weight relaxation slightly higher on irregular valence stars (3, 5, 6...) and their immediate ring
  const relaxWeight = new Float32Array(numVerts);
  for (let v = 0; v < numVerts; v++) {
    const deg = neighbors[v].length;
    if (deg === 0) continue;
    if (deg !== 4) {
      relaxWeight[v] = 0.64;
    } else {
      let hasPoleNb = false;
      const nb = neighbors[v];
      for (let k = 0; k < nb.length; k++) {
        if (neighbors[nb[k]].length !== 4) {
          hasPoleNb = true;
          break;
        }
      }
      relaxWeight[v] = hasPoleNb ? 0.54 : 0.42;
    }
  }

  let curPos = new Float32Array(vertPos);
  let nextPos = new Float32Array(vertPos.length);
  const surfNorm = new Float32Array(numVerts * 3);
  const maxNewtonStep = voxelSize * 0.55;

  const updateSurfNormalsFromQuads = (pts: Float32Array) => {
    surfNorm.fill(0);
    for (let q = 0; q < quads.length; q += 4) {
      const i0 = quads[q] * 3;
      const i1 = quads[q + 1] * 3;
      const i2 = quads[q + 2] * 3;
      const i3 = quads[q + 3] * 3;
      // Diagonals cross product gives area-weighted quad normal
      const acx = pts[i2] - pts[i0], acy = pts[i2 + 1] - pts[i0 + 1], acz = pts[i2 + 2] - pts[i0 + 2];
      const bdx = pts[i3] - pts[i1], bdy = pts[i3 + 1] - pts[i1 + 1], bdz = pts[i3 + 2] - pts[i1 + 2];
      const qnx = acy * bdz - acz * bdy;
      const qny = acz * bdx - acx * bdz;
      const qnz = acx * bdy - acy * bdx;
      surfNorm[i0] += qnx; surfNorm[i0 + 1] += qny; surfNorm[i0 + 2] += qnz;
      surfNorm[i1] += qnx; surfNorm[i1 + 1] += qny; surfNorm[i1 + 2] += qnz;
      surfNorm[i2] += qnx; surfNorm[i2 + 1] += qny; surfNorm[i2 + 2] += qnz;
      surfNorm[i3] += qnx; surfNorm[i3 + 1] += qny; surfNorm[i3 + 2] += qnz;
    }
    for (let v = 0; v < numVerts; v++) {
      const o = v * 3;
      const len = Math.hypot(surfNorm[o], surfNorm[o + 1], surfNorm[o + 2]);
      if (len > 1e-6) {
        const inv = 1 / len;
        surfNorm[o] *= inv;
        surfNorm[o + 1] *= inv;
        surfNorm[o + 2] *= inv;
      } else {
        surfNorm[o + 1] = 1;
      }
    }
  };

  for (let pass = 0; pass < 10; pass++) {
    updateSurfNormalsFromQuads(curPos);

    for (let v = 0; v < numVerts; v++) {
      const nb = neighbors[v];
      const vo = v * 3;
      if (nb.length === 0) {
        nextPos[vo] = curPos[vo];
        nextPos[vo + 1] = curPos[vo + 1];
        nextPos[vo + 2] = curPos[vo + 2];
        continue;
      }
      let ax = 0, ay = 0, az = 0;
      for (let k = 0; k < nb.length; k++) {
        const nk = nb[k] * 3;
        ax += curPos[nk];
        ay += curPos[nk + 1];
        az += curPos[nk + 2];
      }
      const inv = 1 / nb.length;
      const w = relaxWeight[v];
      let dx = (ax * inv - curPos[vo]) * w;
      let dy = (ay * inv - curPos[vo + 1]) * w;
      let dz = (az * inv - curPos[vo + 2]) * w;

      // Project displacement onto tangent plane so quads slide along skin instead of shrinking inward
      const nxS = surfNorm[vo];
      const nyS = surfNorm[vo + 1];
      const nzS = surfNorm[vo + 2];
      const nDot = dx * nxS + dy * nyS + dz * nzS;
      dx -= nxS * nDot;
      dy -= nyS * nDot;
      dz -= nzS * nDot;

      let px = curPos[vo] + dx;
      let py = curPos[vo + 1] + dy;
      let pz = curPos[vo + 2] + dz;

      // Pull back to exact d = 0 SDF skin along surface normal each pass so curvature & thin sheets never shrink
      if (pass < 9) {
        const dist = evaluateSdfDistance(prims, px, py, pz);
        if (Math.abs(dist) > 1e-4) {
          const step = Math.max(-maxNewtonStep, Math.min(maxNewtonStep, dist));
          px -= nxS * step;
          py -= nyS * step;
          pz -= nzS * step;
        }
      }

      nextPos[vo] = px;
      nextPos[vo + 1] = py;
      nextPos[vo + 2] = pz;
    }
    const tmp = curPos;
    curPos = nextPos;
    nextPos = tmp;
  }

  // Step 4: Newton-project relaxed quad vertices onto exact d = 0 SDF skin & sample shading + skin weights
  const rig = extractAnimalRigFromPrims(prims);
  const vNorms = new Float32Array(numVerts * 3);
  const vCols = new Float32Array(numVerts * 3);
  const vRough = new Float32Array(numVerts);
  const vBoneIdx = new Float32Array(numVerts * 4);
  const vBoneWgt = new Float32Array(numVerts * 4);
  const gradEps = voxelSize * 0.35;

  for (let v = 0; v < numVerts; v++) {
    let px = curPos[v * 3];
    let py = curPos[v * 3 + 1];
    let pz = curPos[v * 3 + 2];

    for (let iter = 0; iter < 2; iter++) {
      const dist = evaluateSdfDistance(prims, px, py, pz);
      if (Math.abs(dist) < 1e-4) break;
      const [gx, gy, gz] = evaluateSdfNormal(prims, px, py, pz, gradEps);
      const step = Math.max(-voxelSize * 0.75, Math.min(voxelSize * 0.75, dist));
      px -= gx * step;
      py -= gy * step;
      pz -= gz * step;
    }

    curPos[v * 3] = px;
    curPos[v * 3 + 1] = py;
    curPos[v * 3 + 2] = pz;

    const [nx, ny, nz] = evaluateSdfNormal(prims, px, py, pz, gradEps);
    const sample = evaluateSdfFull(prims, px, py, pz);
    vNorms[v * 3] = nx;
    vNorms[v * 3 + 1] = ny;
    vNorms[v * 3 + 2] = nz;
    vCols[v * 3] = sample.r;
    vCols[v * 3 + 1] = sample.g;
    vCols[v * 3 + 2] = sample.b;
    vRough[v] = sample.roughness;

    const skin = computePointSkinWeights(px, py, pz, prims, rig);
    const bOff = v * 4;
    vBoneIdx[bOff] = skin.idx[0];
    vBoneIdx[bOff + 1] = skin.idx[1];
    vBoneIdx[bOff + 2] = skin.idx[2];
    vBoneIdx[bOff + 3] = skin.idx[3];
    vBoneWgt[bOff] = skin.wgt[0];
    vBoneWgt[bOff + 1] = skin.wgt[1];
    vBoneWgt[bOff + 2] = skin.wgt[2];
    vBoneWgt[bOff + 3] = skin.wgt[3];
  }

  // Step 5: Emit GPU triangles (short-diagonal quad split) + quad-only wireframe lines
  const quadCount = quads.length / 4;
  const triVertCount = quadCount * 6;
  const outPos = new Float32Array(triVertCount * 3);
  const outNorm = new Float32Array(triVertCount * 3);
  const outCol = new Float32Array(triVertCount * 3);
  const outRough = new Float32Array(triVertCount);
  const outBoneIdx = new Float32Array(triVertCount * 4);
  const outBoneWgt = new Float32Array(triVertCount * 4);
  const wireVertCount = quadCount * 8;
  const wirePos = new Float32Array(wireVertCount * 3); // 4 edges * 2 endpoints * 3 floats
  const wireBoneIdx = new Float32Array(wireVertCount * 4);
  const wireBoneWgt = new Float32Array(wireVertCount * 4);

  let tv = 0;
  let wv = 0;
  let wVert = 0;

  const writeVert = (vi: number) => {
    const src = vi * 3;
    const dst = tv * 3;
    outPos[dst] = curPos[src];
    outPos[dst + 1] = curPos[src + 1];
    outPos[dst + 2] = curPos[src + 2];
    outNorm[dst] = vNorms[src];
    outNorm[dst + 1] = vNorms[src + 1];
    outNorm[dst + 2] = vNorms[src + 2];
    outCol[dst] = vCols[src];
    outCol[dst + 1] = vCols[src + 1];
    outCol[dst + 2] = vCols[src + 2];
    outRough[tv] = vRough[vi];

    const bSrc = vi * 4;
    const bDst = tv * 4;
    outBoneIdx[bDst] = vBoneIdx[bSrc];
    outBoneIdx[bDst + 1] = vBoneIdx[bSrc + 1];
    outBoneIdx[bDst + 2] = vBoneIdx[bSrc + 2];
    outBoneIdx[bDst + 3] = vBoneIdx[bSrc + 3];
    outBoneWgt[bDst] = vBoneWgt[bSrc];
    outBoneWgt[bDst + 1] = vBoneWgt[bSrc + 1];
    outBoneWgt[bDst + 2] = vBoneWgt[bSrc + 2];
    outBoneWgt[bDst + 3] = vBoneWgt[bSrc + 3];
    tv++;
  };

  const writeWirePt = (vi: number) => {
    const src = vi * 3;
    wirePos[wv++] = curPos[src] + vNorms[src] * 0.0022;
    wirePos[wv++] = curPos[src + 1] + vNorms[src + 1] * 0.0022;
    wirePos[wv++] = curPos[src + 2] + vNorms[src + 2] * 0.0022;

    const bSrc = vi * 4;
    const bDst = wVert * 4;
    wireBoneIdx[bDst] = vBoneIdx[bSrc];
    wireBoneIdx[bDst + 1] = vBoneIdx[bSrc + 1];
    wireBoneIdx[bDst + 2] = vBoneIdx[bSrc + 2];
    wireBoneIdx[bDst + 3] = vBoneIdx[bSrc + 3];
    wireBoneWgt[bDst] = vBoneWgt[bSrc];
    wireBoneWgt[bDst + 1] = vBoneWgt[bSrc + 1];
    wireBoneWgt[bDst + 2] = vBoneWgt[bSrc + 2];
    wireBoneWgt[bDst + 3] = vBoneWgt[bSrc + 3];
    wVert++;
  };

  for (let q = 0; q < quads.length; q += 4) {
    const i0 = quads[q];
    const i1 = quads[q + 1];
    const i2 = quads[q + 2];
    const i3 = quads[q + 3];

    // Quad perimeter wireframe edges (no diagonal lines!)
    writeWirePt(i0); writeWirePt(i1);
    writeWirePt(i1); writeWirePt(i2);
    writeWirePt(i2); writeWirePt(i3);
    writeWirePt(i3); writeWirePt(i0);

    // Split along shorter diagonal for smooth non-faceted curvature
    const d02 =
      (curPos[i0 * 3] - curPos[i2 * 3]) ** 2 +
      (curPos[i0 * 3 + 1] - curPos[i2 * 3 + 1]) ** 2 +
      (curPos[i0 * 3 + 2] - curPos[i2 * 3 + 2]) ** 2;
    const d13 =
      (curPos[i1 * 3] - curPos[i3 * 3]) ** 2 +
      (curPos[i1 * 3 + 1] - curPos[i3 * 3 + 1]) ** 2 +
      (curPos[i1 * 3 + 2] - curPos[i3 * 3 + 2]) ** 2;

    if (d02 <= d13) {
      writeVert(i0); writeVert(i1); writeVert(i2);
      writeVert(i0); writeVert(i2); writeVert(i3);
    } else {
      writeVert(i1); writeVert(i2); writeVert(i3);
      writeVert(i1); writeVert(i3); writeVert(i0);
    }
  }

  return {
    positions: outPos,
    normals: outNorm,
    colors: outCol,
    roughness: outRough,
    vertexCount: triVertCount,
    triangleCount: quadCount * 2,
    quadCount,
    wirePositions: wirePos,
    boneIndices: outBoneIdx,
    boneWeights: outBoneWgt,
    wireBoneIndices: wireBoneIdx,
    wireBoneWeights: wireBoneWgt,
    quadExport: {
      positions: curPos,
      normals: vNorms,
      colors: vCols,
      faces: new Uint32Array(quads),
    },
  };
}
