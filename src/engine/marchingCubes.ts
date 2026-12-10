import {
  computePointSkinWeights,
  extractAnimalRigFromPrims,
} from './animation';
import {
  evalSdfGridNativeGl,
  evalSdfSamplesNativeGl,
  getNativeGlStatus,
} from './nativeGlBridge';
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
  /** 4 indices per quad; pure quad topology (no triangle caps) */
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

export interface SdfMeshOptions {
  /** Enable feature-aware Polychord Quad-Strip Decimation (~45% fewer tris, 100% quad) */
  retopo?: boolean;
  /** Target fraction of quads to remove via polychord collapse (0..0.65) */
  retopoRatio?: number;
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

function detectXSymmetry(
  prims: CompiledSdfPrim[],
  min: [number, number, number],
  max: [number, number, number],
  tol: number
): boolean {
  if (Math.abs(min[0] + max[0]) > tol * 2.5) return false;
  for (const p of prims) {
    if (Math.abs(p.worldPos[0]) < 1e-4) continue;
    const d0 = evaluateSdfDistance(prims, p.worldPos[0], p.worldPos[1], p.worldPos[2]);
    const d1 = evaluateSdfDistance(prims, -p.worldPos[0], p.worldPos[1], p.worldPos[2]);
    if (Math.abs(d0 - d1) > tol) return false;
  }
  const cy = (min[1] + max[1]) * 0.5;
  const cz = (min[2] + max[2]) * 0.5;
  const sx = Math.max(0.2, (max[0] - min[0]) * 0.35);
  const sy = Math.max(0.2, (max[1] - min[1]) * 0.3);
  const sz = Math.max(0.2, (max[2] - min[2]) * 0.3);
  const probes: [number, number, number][] = [
    [sx * 0.5, cy, cz],
    [sx * 0.8, cy + sy * 0.4, cz - sz * 0.4],
    [sx * 0.4, cy - sy * 0.5, cz + sz * 0.5],
    [sx * 0.7, cy + sy * 0.2, cz + sz * 0.6],
  ];
  for (const [x, y, z] of probes) {
    const d0 = evaluateSdfDistance(prims, x, y, z);
    const d1 = evaluateSdfDistance(prims, -x, y, z);
    if (Math.abs(d0 - d1) > tol) return false;
  }
  return true;
}

function edgeKey(u: number, v: number): string {
  return u < v ? `${u}_${v}` : `${v}_${u}`;
}

/**
 * Collapses valence-3 diamond quads (doublets) where two opposite vertices have valence 3
 * and the other two have valence >= 4 (at least one >= 5), turning irregular stars into
 * regular valence-4 quads while preserving 100% quad topology.
 */
function collapseValence3Diamonds(
  pos: number[],
  quads: number[],
  isXSymmetric: boolean
): void {
  const numQuads = quads.length / 4;
  if (numQuads === 0) return;

  const numVerts = pos.length / 3;
  const alive = new Uint8Array(numQuads).fill(1);

  for (let pass = 0; pass < 3; pass++) {
    const vertQuads: number[][] = Array.from({ length: numVerts }, () => []);
    const vertNbs: Set<number>[] = Array.from({ length: numVerts }, () => new Set<number>());

    for (let q = 0; q < numQuads; q++) {
      if (!alive[q]) continue;
      const o = q * 4;
      const a = quads[o], b = quads[o + 1], c = quads[o + 2], d = quads[o + 3];
      if (a === b || b === c || c === d || d === a || a === c || b === d) {
        alive[q] = 0;
        continue;
      }
      vertQuads[a].push(q);
      vertQuads[b].push(q);
      vertQuads[c].push(q);
      vertQuads[d].push(q);
      vertNbs[a].add(b); vertNbs[a].add(d);
      vertNbs[b].add(a); vertNbs[b].add(c);
      vertNbs[c].add(b); vertNbs[c].add(d);
      vertNbs[d].add(c); vertNbs[d].add(a);
    }

    const touchedVerts = new Uint8Array(numVerts);
    let collapsedAny = false;

    const tryCollapsePair = (q: number, keep: number, drop: number, o1: number, o2: number): boolean => {
      if (!alive[q]) return false;
      if (touchedVerts[keep] || touchedVerts[drop] || touchedVerts[o1] || touchedVerts[o2]) {
        return false;
      }
      if (vertNbs[keep].size !== 3 || vertNbs[drop].size !== 3) return false;
      if (vertNbs[o1].size < 4 || vertNbs[o2].size < 4) return false;
      if (vertNbs[o1].size + vertNbs[o2].size < 9) return false;

      // Ensure keep & drop share ONLY {o1, o2} as neighbors (prevents 2-gons / duplicate edges)
      let commonCount = 0;
      for (const nb of vertNbs[keep]) {
        if (vertNbs[drop].has(nb)) commonCount++;
      }
      if (commonCount !== 2) return false;

      // Ensure no other alive quad contains both keep & drop
      for (const nq of vertQuads[drop]) {
        if (nq === q || !alive[nq]) continue;
        const no = nq * 4;
        for (let k = 0; k < 4; k++) {
          if (quads[no + k] === keep) return false;
        }
      }

      // Mark touched 1-ring to avoid conflicting edits in same pass
      for (const nq of vertQuads[keep]) {
        if (!alive[nq]) continue;
        for (let k = 0; k < 4; k++) touchedVerts[quads[nq * 4 + k]] = 1;
      }
      for (const nq of vertQuads[drop]) {
        if (!alive[nq]) continue;
        for (let k = 0; k < 4; k++) touchedVerts[quads[nq * 4 + k]] = 1;
      }

      // Collapse drop into keep at midpoint
      pos[keep * 3] = (pos[keep * 3] + pos[drop * 3]) * 0.5;
      pos[keep * 3 + 1] = (pos[keep * 3 + 1] + pos[drop * 3 + 1]) * 0.5;
      pos[keep * 3 + 2] = (pos[keep * 3 + 2] + pos[drop * 3 + 2]) * 0.5;
      if (isXSymmetric && Math.abs(pos[keep * 3]) < 1e-4) {
        pos[keep * 3] = 0;
      }

      alive[q] = 0;
      for (const nq of vertQuads[drop]) {
        if (!alive[nq]) continue;
        const no = nq * 4;
        for (let k = 0; k < 4; k++) {
          if (quads[no + k] === drop) quads[no + k] = keep;
        }
      }
      collapsedAny = true;
      return true;
    };

    for (let q = 0; q < numQuads; q++) {
      if (!alive[q]) continue;
      const o = q * 4;
      const a = quads[o], b = quads[o + 1], c = quads[o + 2], d = quads[o + 3];
      if (!tryCollapsePair(q, a, c, b, d)) {
        tryCollapsePair(q, b, d, a, c);
      }
    }

    if (!collapsedAny) break;
  }

  let write = 0;
  for (let q = 0; q < numQuads; q++) {
    if (!alive[q]) continue;
    quads[write++] = quads[q * 4];
    quads[write++] = quads[q * 4 + 1];
    quads[write++] = quads[q * 4 + 2];
    quads[write++] = quads[q * 4 + 3];
  }
  quads.length = write;
}

interface PolychordCandidate {
  quads: number[];
  edges: [number, number][];
  cost: number;
  centroid: [number, number, number];
}

/**
 * Feature-aware Polychord (Quad-Strip) Decimation:
 * Traces closed quad strips across flat/low-curvature regions and collapses them into clean edges,
 * reducing triangle & quad count while preserving 100% pure-quad topology, limbs, and symmetry.
 */
function decimatePolychords(
  pos: number[],
  quads: number[],
  prims: CompiledSdfPrim[],
  voxelSize: number,
  targetRemoveFraction: number,
  isXSymmetric: boolean
): void {
  const initialQuadCount = quads.length / 4;
  if (initialQuadCount < 48 || targetRemoveFraction <= 0) return;

  const targetFinalQuads = Math.max(
    32,
    Math.round(initialQuadCount * (1 - Math.min(0.65, targetRemoveFraction)))
  );
  const numVerts = pos.length / 3;
  const gradEps = voxelSize * 0.35;

  for (let round = 0; round < 4; round++) {
    const numQuads = quads.length / 4;
    if (numQuads <= targetFinalQuads) break;

    // Precompute SDF normals for active vertices
    const vActive = new Uint8Array(numVerts);
    const vQuadCount = new Int32Array(numVerts);
    const vertQuads: number[][] = Array.from({ length: numVerts }, () => []);
    for (let q = 0; q < numQuads; q++) {
      const o = q * 4;
      for (let k = 0; k < 4; k++) {
        const vi = quads[o + k];
        vActive[vi] = 1;
        vQuadCount[vi]++;
        vertQuads[vi].push(q);
      }
    }

    const vNorms = new Float32Array(numVerts * 3);
    for (let v = 0; v < numVerts; v++) {
      if (!vActive[v]) continue;
      const [nx, ny, nz] = evaluateSdfNormal(
        prims,
        pos[v * 3],
        pos[v * 3 + 1],
        pos[v * 3 + 2],
        gradEps
      );
      vNorms[v * 3] = nx;
      vNorms[v * 3 + 1] = ny;
      vNorms[v * 3 + 2] = nz;
    }

    // Build edge -> incident (quad, side) list
    const edgeMap = new Map<string, { q: number; s: number }[]>();
    for (let q = 0; q < numQuads; q++) {
      const o = q * 4;
      for (let s = 0; s < 4; s++) {
        const u = quads[o + s];
        const v = quads[o + ((s + 1) & 3)];
        const key = edgeKey(u, v);
        let list = edgeMap.get(key);
        if (!list) {
          list = [];
          edgeMap.set(key, list);
        }
        list.push({ q, s });
      }
    }

    const visitedStrip = new Uint8Array(numQuads * 2);
    const candidates: PolychordCandidate[] = [];

    for (let q0 = 0; q0 < numQuads; q0++) {
      for (let axis = 0; axis < 2; axis++) {
        if (visitedStrip[q0 * 2 + axis]) continue;

        const stripQuads: number[] = [];
        const stripEdges: [number, number][] = [];
        const stripQuadSet = new Set<number>();
        let curQ = q0;
        let enterSide = axis;
        let validClosed = true;

        while (true) {
          const stripKey = curQ * 2 + (enterSide & 1);
          if (visitedStrip[stripKey]) {
            if (curQ === q0 && (enterSide & 1) === axis && stripQuads.length > 0) {
              break;
            }
            validClosed = false;
            break;
          }
          if (stripQuadSet.has(curQ)) {
            // Self-crossing polychord: abort
            validClosed = false;
            break;
          }
          visitedStrip[stripKey] = 1;
          stripQuads.push(curQ);
          stripQuadSet.add(curQ);

          const exitSide = (enterSide + 2) & 3;
          const o = curQ * 4;
          const u = quads[o + enterSide];
          const v = quads[o + ((enterSide + 1) & 3)];
          stripEdges.push([u, v]);

          const eu = quads[o + exitSide];
          const ev = quads[o + ((exitSide + 1) & 3)];
          const inc = edgeMap.get(edgeKey(eu, ev));
          if (!inc || inc.length !== 2) {
            validClosed = false;
            break;
          }
          const next = inc[0].q === curQ ? inc[1] : inc[0];
          curQ = next.q;
          enterSide = next.s;

          if (stripQuads.length > numQuads) {
            validClosed = false;
            break;
          }
        }

        if (!validClosed || stripQuads.length < 4) continue;

        // Validate topological soundness via local Union-Find over stripEdges
        const uf = new Map<number, number>();
        const find = (x: number): number => {
          let r = x;
          while (uf.has(r) && uf.get(r) !== r) {
            r = uf.get(r)!;
          }
          let curr = x;
          while (curr !== r) {
            const nxt = uf.get(curr) ?? curr;
            uf.set(curr, r);
            curr = nxt;
          }
          return r;
        };
        for (const [u, v] of stripEdges) {
          const ru = find(u);
          const rv = find(v);
          if (ru !== rv) {
            uf.set(rv, ru);
          }
        }

        // Check all quads touching strip vertices to ensure no surviving quad degenerates
        // and no merged vertex drops below valence 3
        const touchedSurviving = new Set<number>();
        const repQuadCount = new Map<number, number>();
        for (const [u, v] of stripEdges) {
          for (const w of [u, v]) {
            for (const nq of vertQuads[w]) {
              if (!stripQuadSet.has(nq)) touchedSurviving.add(nq);
            }
          }
        }

        let topoOk = true;
        const survivingQuadSigs = new Set<string>();
        for (const sq of touchedSurviving) {
          const so = sq * 4;
          const mapped = [
            find(quads[so]),
            find(quads[so + 1]),
            find(quads[so + 2]),
            find(quads[so + 3]),
          ];
          if (
            mapped[0] === mapped[1] ||
            mapped[1] === mapped[2] ||
            mapped[2] === mapped[3] ||
            mapped[3] === mapped[0] ||
            mapped[0] === mapped[2] ||
            mapped[1] === mapped[3]
          ) {
            topoOk = false;
            break;
          }
          const sortedSig = [...mapped].sort((a, b) => a - b).join('_');
          if (survivingQuadSigs.has(sortedSig)) {
            topoOk = false;
            break;
          }
          survivingQuadSigs.add(sortedSig);
          for (const mv of mapped) {
            repQuadCount.set(mv, (repQuadCount.get(mv) ?? 0) + 1);
          }
        }
        if (!topoOk) continue;

        // Every merged representative on the strip must still have >= 3 surviving incident quads
        const stripReps = new Set<number>();
        for (const [u, v] of stripEdges) {
          stripReps.add(find(u));
          stripReps.add(find(v));
        }
        for (const rep of stripReps) {
          if ((repQuadCount.get(rep) ?? 0) < 3) {
            topoOk = false;
            break;
          }
        }
        if (!topoOk) continue;

        // Evaluate geometric flatness & feature preservation cost
        let totalCost = 0;
        let maxNormDiff = 0;
        let maxSdfErr = 0;
        let cx = 0, cy = 0, cz = 0;

        for (const [u, v] of stripEdges) {
          const uo = u * 3;
          const vo = v * 3;
          const mx = (pos[uo] + pos[vo]) * 0.5;
          const my = (pos[uo + 1] + pos[vo + 1]) * 0.5;
          const mz = (pos[uo + 2] + pos[vo + 2]) * 0.5;
          cx += mx; cy += my; cz += mz;

          const dotN =
            vNorms[uo] * vNorms[vo] +
            vNorms[uo + 1] * vNorms[vo + 1] +
            vNorms[uo + 2] * vNorms[vo + 2];
          const normDiff = Math.max(0, 1 - dotN);
          if (normDiff > maxNormDiff) maxNormDiff = normDiff;

          const edgeLen = Math.hypot(
            pos[uo] - pos[vo],
            pos[uo + 1] - pos[vo + 1],
            pos[uo + 2] - pos[vo + 2]
          );
          const sdfErr = Math.abs(evaluateSdfDistance(prims, mx, my, mz));
          if (sdfErr > maxSdfErr) maxSdfErr = sdfErr;

          totalCost +=
            normDiff * 2.6 +
            (sdfErr / voxelSize) * 1.9 +
            (edgeLen / voxelSize) * 0.14;
        }

        // Guard high-curvature corners, thin ear tips, and radial leg cross-sections
        if (maxNormDiff > 0.62 || maxSdfErr > voxelSize * 0.62) continue;

        const avgCost =
          totalCost / stripEdges.length +
          (stripEdges.length <= 6 && maxNormDiff > 0.25 ? 0.5 : 0);

        candidates.push({
          quads: stripQuads,
          edges: stripEdges,
          cost: avgCost,
          centroid: [
            cx / stripEdges.length,
            cy / stripEdges.length,
            cz / stripEdges.length,
          ],
        });
      }
    }

    if (candidates.length === 0) break;
    candidates.sort((a, b) => a.cost - b.cost);

    const aliveQuad = new Uint8Array(numQuads).fill(1);
    const blockedVert = new Uint8Array(numVerts);
    const globalUf = new Int32Array(numVerts);
    for (let i = 0; i < numVerts; i++) globalUf[i] = i;

    const findGlobal = (x: number): number => {
      let r = x;
      while (globalUf[r] !== r) r = globalUf[r];
      let c = x;
      while (c !== r) {
        const nxt = globalUf[c];
        globalUf[c] = r;
        c = nxt;
      }
      return r;
    };

    const canReserve = (cand: PolychordCandidate): boolean => {
      for (const q of cand.quads) {
        if (!aliveQuad[q]) return false;
      }
      for (const [u, v] of cand.edges) {
        if (blockedVert[u] || blockedVert[v]) return false;
      }
      return true;
    };

    const applyCandidate = (cand: PolychordCandidate) => {
      for (const q of cand.quads) {
        aliveQuad[q] = 0;
      }
      for (const [u, v] of cand.edges) {
        for (const w of [u, v]) {
          for (const nq of vertQuads[w]) {
            const no = nq * 4;
            for (let k = 0; k < 4; k++) blockedVert[quads[no + k]] = 1;
          }
        }
        const ru = findGlobal(u);
        const rv = findGlobal(v);
        if (ru !== rv) {
          globalUf[rv] = ru;
        }
      }
    };

    const usedCand = new Uint8Array(candidates.length);
    let removedThisRound = 0;
    const maxRemoveThisRound = Math.max(
      4,
      Math.min(numQuads - targetFinalQuads, Math.ceil(numQuads * 0.25))
    );

    for (let i = 0; i < candidates.length; i++) {
      if (removedThisRound >= maxRemoveThisRound) break;
      if (usedCand[i]) continue;
      const cand = candidates[i];
      if (!canReserve(cand)) continue;

      if (isXSymmetric && Math.abs(cand.centroid[0]) > voxelSize * 0.45) {
        // Pair off-center strips with their X-mirror counterpart to preserve left/right symmetry
        let mirrorIdx = -1;
        let bestDist = voxelSize * 0.65;
        for (let j = i + 1; j < candidates.length; j++) {
          if (usedCand[j]) continue;
          const other = candidates[j];
          if (other.quads.length !== cand.quads.length) continue;
          const d = Math.hypot(
            cand.centroid[0] + other.centroid[0],
            cand.centroid[1] - other.centroid[1],
            cand.centroid[2] - other.centroid[2]
          );
          if (d < bestDist) {
            bestDist = d;
            mirrorIdx = j;
          }
        }
        if (mirrorIdx === -1 || !canReserve(candidates[mirrorIdx])) continue;

        usedCand[i] = 1;
        usedCand[mirrorIdx] = 1;
        applyCandidate(cand);
        applyCandidate(candidates[mirrorIdx]);
        removedThisRound += cand.quads.length + candidates[mirrorIdx].quads.length;
      } else {
        usedCand[i] = 1;
        applyCandidate(cand);
        removedThisRound += cand.quads.length;
      }
    }

    if (removedThisRound === 0) break;

    // Average positions of merged vertex groups
    const sumX = new Float64Array(numVerts);
    const sumY = new Float64Array(numVerts);
    const sumZ = new Float64Array(numVerts);
    const cntG = new Int32Array(numVerts);
    for (let v = 0; v < numVerts; v++) {
      if (!vActive[v]) continue;
      const r = findGlobal(v);
      sumX[r] += pos[v * 3];
      sumY[r] += pos[v * 3 + 1];
      sumZ[r] += pos[v * 3 + 2];
      cntG[r]++;
    }
    for (let v = 0; v < numVerts; v++) {
      if (cntG[v] > 1) {
        const inv = 1 / cntG[v];
        pos[v * 3] = sumX[v] * inv;
        pos[v * 3 + 1] = sumY[v] * inv;
        pos[v * 3 + 2] = sumZ[v] * inv;
      }
    }

    // Rebuild surviving quads with remapped vertices
    let write = 0;
    for (let q = 0; q < numQuads; q++) {
      if (!aliveQuad[q]) continue;
      const o = q * 4;
      quads[write++] = findGlobal(quads[o]);
      quads[write++] = findGlobal(quads[o + 1]);
      quads[write++] = findGlobal(quads[o + 2]);
      quads[write++] = findGlobal(quads[o + 3]);
    }
    quads.length = write;

    // Quick 3-pass tangential relaxation + SDF snap so next polychord round sees smooth geometry
    relaxQuadMeshInPlace(pos, quads, prims, voxelSize, 3, isXSymmetric);
  }
}

/**
 * Tangential valence-aware Laplacian relaxation with Newton d=0 SDF projection
 * and optional X-symmetry enforcement.
 */
function relaxQuadMeshInPlace(
  pos: number[],
  quads: number[],
  prims: CompiledSdfPrim[],
  voxelSize: number,
  passes: number,
  isXSymmetric: boolean
): void {
  const numVerts = pos.length / 3;
  if (numVerts === 0 || quads.length === 0) return;

  const neighbors: number[][] = Array.from({ length: numVerts }, () => []);
  const addLink = (u: number, v: number) => {
    if (u === v) return;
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

  const relaxWeight = new Float32Array(numVerts);
  for (let v = 0; v < numVerts; v++) {
    const deg = neighbors[v].length;
    if (deg === 0) continue;
    if (deg !== 4) {
      relaxWeight[v] = 0.66;
    } else {
      let hasPoleNb = false;
      const nb = neighbors[v];
      for (let k = 0; k < nb.length; k++) {
        if (neighbors[nb[k]].length !== 4) {
          hasPoleNb = true;
          break;
        }
      }
      relaxWeight[v] = hasPoleNb ? 0.56 : 0.44;
    }
  }

  let curPos = new Float32Array(pos);
  let nextPos = new Float32Array(pos.length);
  const surfNorm = new Float32Array(numVerts * 3);
  const maxNewtonStep = voxelSize * 0.55;
  const centerTol = voxelSize * 0.08;

  const updateSurfNormalsFromQuads = (pts: Float32Array) => {
    surfNorm.fill(0);
    for (let q = 0; q < quads.length; q += 4) {
      const i0 = quads[q] * 3;
      const i1 = quads[q + 1] * 3;
      const i2 = quads[q + 2] * 3;
      const i3 = quads[q + 3] * 3;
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

  for (let pass = 0; pass < passes; pass++) {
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

      if (isXSymmetric && Math.abs(curPos[vo]) < centerTol) {
        px = 0;
      }

      if (pass < passes - 1) {
        const dist = evaluateSdfDistance(prims, px, py, pz);
        if (Math.abs(dist) > 1e-4) {
          const step = Math.max(-maxNewtonStep, Math.min(maxNewtonStep, dist));
          px -= nxS * step;
          py -= nyS * step;
          pz -= nzS * step;
          if (isXSymmetric && Math.abs(curPos[vo]) < centerTol) {
            px = 0;
          }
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

  for (let i = 0; i < curPos.length; i++) {
    pos[i] = curPos[i];
  }
}

interface PreparedQuadSurface {
  curPos: Float32Array;
  quads: number[];
  numVerts: number;
  voxelSize: number;
  isXSymmetric: boolean;
}

function buildPreparedQuadSurface(
  prims: CompiledSdfPrim[],
  resolution: number,
  options: SdfMeshOptions,
  gridParams?: {
    voxelSize: number;
    isXSymmetric: boolean;
    nx: number;
    ny: number;
    nz: number;
    originX: number;
    originY: number;
    originZ: number;
    precomputedGrid: Float32Array;
  }
): PreparedQuadSurface | null {
  let voxelSize: number;
  let isXSymmetric: boolean;
  let nx: number;
  let ny: number;
  let nz: number;
  let originX: number;
  let originY: number;
  let originZ: number;

  if (gridParams) {
    voxelSize = gridParams.voxelSize;
    isXSymmetric = gridParams.isXSymmetric;
    nx = gridParams.nx;
    ny = gridParams.ny;
    nz = gridParams.nz;
    originX = gridParams.originX;
    originY = gridParams.originY;
    originZ = gridParams.originZ;
  } else {
    const computed = computeGridSetup(prims, resolution);
    voxelSize = computed.voxelSize;
    isXSymmetric = computed.isXSymmetric;
    nx = computed.nx;
    ny = computed.ny;
    nz = computed.nz;
    originX = computed.originX;
    originY = computed.originY;
    originZ = computed.originZ;
  }

  const voxelDiag = voxelSize * Math.sqrt(3);
  const sx = nx + 1;
  const sy = ny + 1;
  const grid = gridParams?.precomputedGrid ?? new Float32Array(sx * sy * (nz + 1));
  const visited = new Uint8Array(sx * sy * (nz + 1));
  if (gridParams?.precomputedGrid) {
    visited.fill(1);
  }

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

  if (gridParams?.precomputedGrid) {
    for (let z = 0; z < nz; z++) {
      for (let y = 0; y < ny; y++) {
        for (let x = 0; x < nx; x++) {
          let mask = 0;
          for (let c = 0; c < 8; c++) {
            const off = CORNER_OFFSETS[c];
            const v = grid[gridIdx(x + off[0], y + off[1], z + off[2])];
            cVal[c] = v;
            if (v < 0) mask |= 1 << c;
          }
          if (mask === 0 || mask === 255) continue;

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
          let vx = originX + (sumX / count) * voxelSize;
          if (isXSymmetric && x === (nx - 1) >> 1) {
            vx = 0;
          }
          vertPos.push(
            vx,
            originY + (sumY / count) * voxelSize,
            originZ + (sumZ / count) * voxelSize
          );
        }
      }
    }
  } else {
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
                let vx = originX + (sumX / count) * voxelSize;
                if (isXSymmetric && x === (nx - 1) >> 1) {
                  vx = 0;
                }
                vertPos.push(
                  vx,
                  originY + (sumY / count) * voxelSize,
                  originZ + (sumZ / count) * voxelSize
                );
              }
            }
          }
        }
      }
    }
  }

  if (vertPos.length === 0) {
    return null;
  }

  // Step 2: Emit dual quads for every sign-changing interior grid edge
  const quads: number[] = [];
  const pushDualQuad = (a: number, b: number, c: number, d: number) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    quads.push(a, b, c, d);
  };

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
        if (s0) pushDualQuad(c0, c1, c2, c3);
        else pushDualQuad(c0, c3, c2, c1);
      }
    }
  }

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
        if (s0) pushDualQuad(c0, c1, c2, c3);
        else pushDualQuad(c0, c3, c2, c1);
      }
    }
  }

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
        if (s0) pushDualQuad(c0, c1, c2, c3);
        else pushDualQuad(c0, c3, c2, c1);
      }
    }
  }

  // Step 3A: Valence-3 diamond collapse to eliminate staircase poles
  collapseValence3Diamonds(vertPos, quads, isXSymmetric);

  // Step 3B: Initial tangential relaxation before polychord analysis
  relaxQuadMeshInPlace(vertPos, quads, prims, voxelSize, 6, isXSymmetric);

  // Step 3C: Feature-aware Polychord Quad-Strip Decimation (when retopo is enabled)
  if (options.retopo) {
    decimatePolychords(
      vertPos,
      quads,
      prims,
      voxelSize,
      options.retopoRatio ?? 0.45,
      isXSymmetric
    );
    // Clean up any new valence-3 diamonds formed at polychord junctions
    collapseValence3Diamonds(vertPos, quads, isXSymmetric);
  }

  // Step 3D: Final tangential edge-flow relaxation (12 passes) with SDF snap
  relaxQuadMeshInPlace(vertPos, quads, prims, voxelSize, 12, isXSymmetric);

  // Compact active vertices & remap quads
  const oldToNew = new Int32Array(vertPos.length / 3).fill(-1);
  const compactPosList: number[] = [];
  for (let i = 0; i < quads.length; i++) {
    const oldIdx = quads[i];
    let ni = oldToNew[oldIdx];
    if (ni === -1) {
      ni = compactPosList.length / 3;
      oldToNew[oldIdx] = ni;
      compactPosList.push(
        vertPos[oldIdx * 3],
        vertPos[oldIdx * 3 + 1],
        vertPos[oldIdx * 3 + 2]
      );
    }
    quads[i] = ni;
  }

  const numVerts = compactPosList.length / 3;
  if (numVerts === 0 || quads.length === 0) return null;

  return {
    curPos: new Float32Array(compactPosList),
    quads,
    numVerts,
    voxelSize,
    isXSymmetric,
  };
}

function computeGridSetup(prims: CompiledSdfPrim[], resolution: number) {
  const { min, max } = computeBoundingBox(prims);
  const spanX = Math.max(0.2, max[0] - min[0]);
  const spanY = Math.max(0.2, max[1] - min[1]);
  const spanZ = Math.max(0.2, max[2] - min[2]);

  const voxelSize = Math.max(spanX, spanY, spanZ) / Math.max(16, resolution);
  const isXSymmetric = detectXSymmetry(prims, min, max, voxelSize * 0.08);

  let nx: number;
  let originX: number;
  if (isXSymmetric) {
    const halfAbsX = Math.max(Math.abs(min[0]), Math.abs(max[0]));
    const halfNx = Math.max(4, Math.ceil(halfAbsX / voxelSize) + 1);
    nx = halfNx * 2 + 1;
    originX = -(halfNx + 0.5) * voxelSize;
  } else {
    nx = Math.max(8, Math.ceil(spanX / voxelSize) + 2);
    originX = min[0] - voxelSize;
  }

  const ny = Math.max(8, Math.ceil(spanY / voxelSize) + 2);
  const nz = Math.max(8, Math.ceil(spanZ / voxelSize) + 2);
  const originY = min[1] - voxelSize;
  const originZ = min[2] - voxelSize;

  return { voxelSize, isXSymmetric, nx, ny, nz, originX, originY, originZ };
}

function emptyGeneratedMesh(): GeneratedMesh {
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

function finalizeQuadSurface(
  prims: CompiledSdfPrim[],
  surf: PreparedQuadSurface,
  nativeSamples?: Float32Array | null
): GeneratedMesh {
  const { curPos, quads, numVerts, voxelSize, isXSymmetric } = surf;
  const rig = extractAnimalRigFromPrims(prims);
  const vNorms = new Float32Array(numVerts * 3);
  const vCols = new Float32Array(numVerts * 3);
  const vRough = new Float32Array(numVerts);
  const vBoneIdx = new Float32Array(numVerts * 4);
  const vBoneWgt = new Float32Array(numVerts * 4);
  const gradEps = voxelSize * 0.35;
  const centerTol = voxelSize * 0.08;

  if (nativeSamples && nativeSamples.length === numVerts * 10) {
    for (let v = 0; v < numVerts; v++) {
      const s = v * 10;
      const px = nativeSamples[s];
      const py = nativeSamples[s + 1];
      const pz = nativeSamples[s + 2];
      curPos[v * 3] = px;
      curPos[v * 3 + 1] = py;
      curPos[v * 3 + 2] = pz;
      vNorms[v * 3] = nativeSamples[s + 3];
      vNorms[v * 3 + 1] = nativeSamples[s + 4];
      vNorms[v * 3 + 2] = nativeSamples[s + 5];
      vCols[v * 3] = nativeSamples[s + 6];
      vCols[v * 3 + 1] = nativeSamples[s + 7];
      vCols[v * 3 + 2] = nativeSamples[s + 8];
      vRough[v] = nativeSamples[s + 9];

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
  } else {
    for (let v = 0; v < numVerts; v++) {
      let px = curPos[v * 3];
      let py = curPos[v * 3 + 1];
      let pz = curPos[v * 3 + 2];
      const wasCenter = isXSymmetric && Math.abs(px) < centerTol;

      for (let iter = 0; iter < 3; iter++) {
        const dist = evaluateSdfDistance(prims, px, py, pz);
        if (Math.abs(dist) < 1e-4) break;
        const [gx, gy, gz] = evaluateSdfNormal(prims, px, py, pz, gradEps);
        const step = Math.max(-voxelSize * 0.75, Math.min(voxelSize * 0.75, dist));
        px -= gx * step;
        py -= gy * step;
        pz -= gz * step;
        if (wasCenter) px = 0;
      }

      curPos[v * 3] = wasCenter ? 0 : px;
      curPos[v * 3 + 1] = py;
      curPos[v * 3 + 2] = pz;

      const [nxS, nyS, nzS] = evaluateSdfNormal(prims, curPos[v * 3], py, pz, gradEps);
      const sample = evaluateSdfFull(prims, curPos[v * 3], py, pz);
      vNorms[v * 3] = wasCenter ? 0 : nxS;
      vNorms[v * 3 + 1] = nyS;
      vNorms[v * 3 + 2] = nzS;
      vCols[v * 3] = sample.r;
      vCols[v * 3 + 1] = sample.g;
      vCols[v * 3 + 2] = sample.b;
      vRough[v] = sample.roughness;

      const skin = computePointSkinWeights(curPos[v * 3], py, pz, prims, rig);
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
  const wirePos = new Float32Array(wireVertCount * 3);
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

    writeWirePt(i0); writeWirePt(i1);
    writeWirePt(i1); writeWirePt(i2);
    writeWirePt(i2); writeWirePt(i3);
    writeWirePt(i3); writeWirePt(i0);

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

/**
 * Dual Surface Nets + Retopo Quad-Topology SDF Surface Extractor:
 * - Aligns grid around X=0 when symmetric so left/right edge loops match
 * - Collapses valence-3 diamond doublets for cleaner regular-valence edge flow
 * - Optional Polychord Quad-Strip Decimation reduces tris by ~45% while staying 100% quad
 * - Relaxes quad flow tangentially and Newton-snaps vertices to exact d = 0
 */
export function extractSdfSurfaceMesh(
  prims: CompiledSdfPrim[],
  resolution = 40,
  options: SdfMeshOptions = {}
): GeneratedMesh {
  if (prims.length === 0) return emptyGeneratedMesh();
  const surf = buildPreparedQuadSurface(prims, resolution, options);
  if (!surf) return emptyGeneratedMesh();
  return finalizeQuadSurface(prims, surf, null);
}

/**
 * GPU-accelerated SDF surface extraction via native C++ OpenGL 4.3 Compute Engine
 * (falls back automatically to baseline JS when running standalone in browser).
 */
export async function extractSdfSurfaceMeshAsync(
  prims: CompiledSdfPrim[],
  resolution = 40,
  options: SdfMeshOptions = {},
  signal?: AbortSignal
): Promise<GeneratedMesh | null> {
  if (prims.length === 0) return emptyGeneratedMesh();
  if (!getNativeGlStatus().available) {
    return extractSdfSurfaceMesh(prims, resolution, options);
  }

  const setup = computeGridSetup(prims, resolution);
  const gpuGrid = await evalSdfGridNativeGl(
    prims,
    setup.originX,
    setup.originY,
    setup.originZ,
    setup.voxelSize,
    setup.nx + 1,
    setup.ny + 1,
    setup.nz + 1,
    signal
  );
  if (signal?.aborted) return null;

  const surf = buildPreparedQuadSurface(
    prims,
    resolution,
    options,
    gpuGrid
      ? {
          ...setup,
          precomputedGrid: gpuGrid,
        }
      : undefined
  );
  if (!surf) return emptyGeneratedMesh();
  if (signal?.aborted) return null;

  const gradEps = surf.voxelSize * 0.35;
  const centerTol = surf.voxelSize * 0.08;
  const gpuSamples = await evalSdfSamplesNativeGl(
    prims,
    surf.curPos,
    surf.numVerts,
    gradEps,
    surf.voxelSize * 0.75,
    true,
    surf.isXSymmetric,
    centerTol,
    signal
  );
  if (signal?.aborted) return null;

  return finalizeQuadSurface(prims, surf, gpuSamples);
}
