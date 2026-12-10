import { mat4FromTRS, mat4Invert, normalize3 } from './math';
import {
  BONE_BODY,
  computeBodyCurveExtent,
  evaluateSdfDistance,
  evaluateSdfNormal,
  raymarchSdfSurface,
  type CompiledSdfPrim,
} from './sdf';
import type { AnimalNode, SdfShape, Vec3 } from '../types/animal';

function nodeToLocalSdfPrim(node: AnimalNode): CompiledSdfPrim {
  const rx = Math.max(0.03, Math.abs(node.scale[0]));
  const ry = Math.max(0.03, Math.abs(node.scale[1]));
  const rz = Math.max(0.03, Math.abs(node.scale[2]));
  let shapeExtent =
    Math.max(rx, ry, rz) * (1 + Math.abs(node.taper) * 0.25) +
    computeBodyCurveExtent(rx, ry, node.bodyCurve);
  if (node.shape === 'taperedCapsule') {
    const rAvg = (rx + rz) * 0.5;
    shapeExtent =
      ry +
      rAvg * (1 + Math.abs(node.taper) * 0.48) +
      computeBodyCurveExtent(rx, rz, node.bodyCurve);
  }
  return {
    id: node.id,
    shape: (node.shape as SdfShape) || 'ellipsoid',
    op: 'smoothUnion',
    blend: node.blend,
    taper: node.taper,
    bend: node.bend,
    bodyCurve: node.bodyCurve,
    scale: [rx, ry, rz],
    color: [1, 1, 1],
    roughness: node.roughness,
    invMatrix: mat4Invert(mat4FromTRS([0, 0, 0], [0, 0, 0], [1, 1, 1])),
    worldPos: [0, 0, 0],
    boundRadius: shapeExtent + 0.15,
    boneId: BONE_BODY,
  };
}

function clampScaleRatio(nextVal: number, prevVal: number): number {
  const safePrev = Math.max(0.03, Math.abs(prevVal));
  const safeNext = Math.max(0.03, Math.abs(nextVal));
  return safeNext / safePrev;
}

function legBottomY(leg: AnimalNode): number {
  const rAvg = (Math.abs(leg.scale[0]) + Math.abs(leg.scale[2])) * 0.5;
  return -Math.abs(leg.scale[1]) - rAvg * (1 - leg.taper * 0.45);
}

function adaptChildToParentGeometry(
  child: AnimalNode,
  prevParent: AnimalNode,
  nextParent: AnimalNode
): AnimalNode {
  // Pass through folders transparently using the real geometry ancestor
  if (child.role === 'folder') {
    return {
      ...child,
      children: child.children.map((gc) =>
        adaptChildToParentGeometry(gc, prevParent, nextParent)
      ),
    };
  }

  const rx = clampScaleRatio(nextParent.scale[0], prevParent.scale[0]);
  const ry = clampScaleRatio(nextParent.scale[1], prevParent.scale[1]);
  const rz = clampScaleRatio(nextParent.scale[2], prevParent.scale[2]);
  const avgRatio = Math.cbrt(rx * ry * rz);

  // 1. Compute updated child position
  let newPos: Vec3 = [
    child.position[0] * rx,
    child.position[1] * ry,
    child.position[2] * rz,
  ];
  let newAnchorNormal: Vec3 = child.placer.anchorNormal;

  // Special case: Hooves stay locked to the bottom tip of a tapered leg
  if (child.shape === 'hoof' && prevParent.shape === 'taperedCapsule') {
    const prevBottom = legBottomY(prevParent);
    const nextBottom = legBottomY(nextParent);
    const offsetFromTip = child.position[1] - prevBottom;
    newPos = [
      child.position[0] * rx,
      nextBottom + offsetFromTip * avgRatio,
      child.position[2] * rz,
    ];
  } else if (
    prevParent.role === 'sdf' &&
    nextParent.role === 'sdf' &&
    (child.placer.enabled || child.shape === 'smileCurve') &&
    child.id !== 'neck'
  ) {
    // Surface-adaptive SDF reprojection in parent-local space:
    // Measure exact signed distance to prevParent's surface, then place at the
    // exact same surface depth on nextParent's new SDF surface!
    const prevPrims = [nodeToLocalSdfPrim(prevParent)];
    const nextPrims = [nodeToLocalSdfPrim(nextParent)];
    const prevDist = evaluateSdfDistance(
      prevPrims,
      child.position[0],
      child.position[1],
      child.position[2]
    );

    const len = Math.hypot(newPos[0], newPos[1], newPos[2]);
    if (len > 1e-4) {
      const dir = normalize3(newPos);
      const maxProbe = Math.max(
        nextPrims[0].boundRadius + 1.5,
        len + 1.5
      );
      const rayOrigin: Vec3 = [
        dir[0] * maxProbe,
        dir[1] * maxProbe,
        dir[2] * maxProbe,
      ];
      const rayDir: Vec3 = [-dir[0], -dir[1], -dir[2]];
      const hit = raymarchSdfSurface(nextPrims, rayOrigin, rayDir);

      if (hit.hit) {
        const surfN = evaluateSdfNormal(
          nextPrims,
          hit.point[0],
          hit.point[1],
          hit.point[2],
          0.008
        );
        // Keep flush parts strictly at normalOffset; otherwise preserve relative depth
        const targetDepth = child.placer.flushToSurface
          ? child.placer.normalOffset
          : Math.max(-0.45, Math.min(0.45, prevDist));
        newPos = [
          hit.point[0] + surfN[0] * targetDepth,
          hit.point[1] + surfN[1] * targetDepth,
          hit.point[2] + surfN[2] * targetDepth,
        ];
        newAnchorNormal = surfN;
      }
    }
  }

  // 2. Compute updated child scale so child parts scale harmoniously with parent
  let newScale: Vec3 = [...child.scale] as Vec3;
  if (child.id === 'head' || child.id === 'neck') {
    // Keep Head / Neck proportions intact while their positions ride on the parent
    newScale = [...child.scale] as Vec3;
  } else if (child.shape === 'spot') {
    newScale = [
      child.scale[0] * rx,
      child.scale[1] * ry,
      child.scale[2] * rz,
    ];
  } else if (child.shape === 'bell' || child.shape === 'ribbon') {
    const radial = Math.max(rx, rz);
    newScale = [
      child.scale[0] * radial,
      child.scale[1] * radial,
      child.scale[2] * radial,
    ];
  } else if (child.shape === 'smileCurve') {
    newScale = [
      child.scale[0] * rx,
      child.scale[1] * ry,
      child.scale[2] * rz,
    ];
  } else if (child.shape === 'hoof') {
    const radial = (rx + rz) * 0.5;
    newScale = [
      child.scale[0] * radial,
      child.scale[1] * avgRatio,
      child.scale[2] * radial,
    ];
  } else if (child.shape !== 'stripes') {
    // Keep eyes/horns/ears/snout/legs nicely proportioned without squashing spheres into weird ovals
    const blendScale = (axisRatio: number) => avgRatio * 0.65 + axisRatio * 0.35;
    newScale = [
      child.scale[0] * blendScale(rx),
      child.scale[1] * blendScale(ry),
      child.scale[2] * blendScale(rz),
    ];
  }

  const newCollapsedOffset: Vec3 | undefined = child.collapsedChildOffset
    ? [
        child.collapsedChildOffset[0] * rx,
        child.collapsedChildOffset[1] * ry,
        child.collapsedChildOffset[2] * rz,
      ]
    : undefined;

  const updatedChild: AnimalNode = {
    ...child,
    position: newPos,
    scale: newScale,
    blend:
      child.role === 'sdf' ? child.blend * avgRatio : child.blend,
    collapsedChildOffset: newCollapsedOffset,
    placer: {
      ...child.placer,
      anchorNormal: newAnchorNormal,
    },
  };

  // Recursively adapt grandchildren to this child's new geometry!
  if (updatedChild.children.length === 0) return updatedChild;
  return {
    ...updatedChild,
    children: updatedChild.children.map((gc) =>
      adaptChildToParentGeometry(gc, child, updatedChild)
    ),
  };
}

export function hasGeometryChanged(a: AnimalNode, b: AnimalNode): boolean {
  if (a.shape !== b.shape || a.taper !== b.taper || a.bend !== b.bend) {
    return true;
  }
  for (let i = 0; i < 3; i++) {
    if (Math.abs(a.scale[i] - b.scale[i]) > 1e-5) return true;
  }
  const ac = a.bodyCurve;
  const bc = b.bodyCurve;
  if (Boolean(ac) !== Boolean(bc)) {
    const c = ac ?? bc!;
    if (
      Math.abs(c.midCurve) > 1e-5 ||
      Math.abs(c.backCurve) > 1e-5 ||
      Math.abs(c.bellyCurve) > 1e-5
    ) {
      return true;
    }
  } else if (ac && bc) {
    if (
      Math.abs(ac.midCurve - bc.midCurve) > 1e-5 ||
      Math.abs(ac.midPos - bc.midPos) > 1e-5 ||
      Math.abs(ac.backCurve - bc.backCurve) > 1e-5 ||
      Math.abs(ac.backPos - bc.backPos) > 1e-5 ||
      Math.abs(ac.bellyCurve - bc.bellyCurve) > 1e-5 ||
      Math.abs(ac.bellyPos - bc.bellyPos) > 1e-5
    ) {
      return true;
    }
  }
  return false;
}

export function updateNodeWithAdaptiveChildren(
  root: AnimalNode,
  targetId: string,
  updater: (n: AnimalNode) => AnimalNode,
  adaptiveEnabled: boolean
): AnimalNode {
  const walk = (node: AnimalNode): AnimalNode => {
    if (node.id === targetId) {
      const nextNode = updater({ ...node });
      if (
        adaptiveEnabled &&
        nextNode.children.length > 0 &&
        hasGeometryChanged(node, nextNode)
      ) {
        return {
          ...nextNode,
          children: nextNode.children.map((ch) =>
            adaptChildToParentGeometry(ch, node, nextNode)
          ),
        };
      }
      return nextNode;
    }
    return {
      ...node,
      children: node.children.map(walk),
    };
  };

  return walk(root);
}
