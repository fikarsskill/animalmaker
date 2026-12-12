import type { AnimalNode, Vec3 } from '../types/animal';

export type AnimalVariantId = 'female' | 'male' | 'babyMale' | 'babyFemale';

export interface AnimalVariantMeta {
  id: AnimalVariantId;
  label: string;
  shortSlug: string;
}

export const ANIMAL_VARIANTS: AnimalVariantMeta[] = [
  { id: 'female', label: 'Betina (Dewasa)', shortSlug: 'betina' },
  { id: 'male', label: 'Jantan (Dewasa)', shortSlug: 'jantan' },
  { id: 'babyMale', label: 'Anak Jantan', shortSlug: 'anak_jantan' },
  { id: 'babyFemale', label: 'Anak Betina', shortSlug: 'anak_betina' },
];

const DAIRY_FEMALE_DEFAULT_IDS = new Set([
  'sapi-coklat-holstein',
  'sapi-jersey',
  'sapi-brahman-chubby',
]);

export function getDefaultVariantForPreset(presetId: string): AnimalVariantId {
  if (DAIRY_FEMALE_DEFAULT_IDS.has(presetId)) return 'female';
  if (presetId.startsWith('sapi-')) return 'male';
  return 'female';
}

function cloneTree(node: AnimalNode): AnimalNode {
  return JSON.parse(JSON.stringify(node)) as AnimalNode;
}

function mulVec3(v: Vec3, m: Vec3): Vec3 {
  return [v[0] * m[0], v[1] * m[1], v[2] * m[2]];
}

function scaleTreeUniform(node: AnimalNode, s: number, isRoot = true): AnimalNode {
  const next: AnimalNode = {
    ...node,
    position: isRoot ? [...node.position] : mulVec3(node.position, [s, s, s]),
    scale: isRoot ? [...node.scale] : mulVec3(node.scale, [s, s, s]),
    blend: node.blend * s,
    collapsedChildOffset: node.collapsedChildOffset
      ? mulVec3(node.collapsedChildOffset, [s, s, s])
      : undefined,
    placer: {
      ...node.placer,
      normalOffset: node.placer.normalOffset * s,
    },
    furParams: node.furParams
      ? {
          ...node.furParams,
          length: node.furParams.length * s,
        }
      : undefined,
    furStrokeParams: node.furStrokeParams
      ? {
          ...node.furStrokeParams,
          anchorPoint: node.furStrokeParams.anchorPoint
            ? mulVec3(node.furStrokeParams.anchorPoint, [s, s, s])
            : undefined,
          anchorOffset: node.furStrokeParams.anchorOffset
            ? mulVec3(node.furStrokeParams.anchorOffset, [s, s, s])
            : undefined,
        }
      : undefined,
    children: node.children.map((ch) => scaleTreeUniform(ch, s, false)),
  };
  return next;
}

function scaleHeadDescendants(
  node: AnimalNode,
  posScale: Vec3,
  geomScale: Vec3,
  variant: AnimalVariantId,
  insideSnout = false
): AnimalNode {
  const avgGeom = (geomScale[0] + geomScale[1] + geomScale[2]) / 3;
  let pos = mulVec3(node.position, posScale);
  let scl = mulVec3(node.scale, geomScale);
  let taper = node.taper;
  let blend = node.blend * avgGeom;
  let nextPosForChildren: Vec3 = [...geomScale];

  const isBaby = variant === 'babyMale' || variant === 'babyFemale';

  if (node.id === 'snout') {
    if (isBaby) {
      const snMult: Vec3 = [0.96, 0.94, 0.88];
      scl = mulVec3(scl, snMult);
      nextPosForChildren = mulVec3(nextPosForChildren, snMult);
    }
  } else if (insideSnout && isBaby) {
    // Keep nostrils & smile curve flush and legible on shorter baby muzzle
    const childScl =
      node.shape === 'smileCurve'
        ? 0.95
        : node.shape === 'nostril'
          ? 1.04
          : 0.94;
    scl = mulVec3(scl, [childScl, childScl, childScl]);
  }

  if (node.shape === 'eye') {
    const eyeMult =
      variant === 'babyFemale'
        ? 1.22
        : variant === 'babyMale'
          ? 1.15
          : variant === 'female'
            ? 1.05
            : 1.0;
    scl = mulVec3(scl, [eyeMult, eyeMult, eyeMult]);
  } else if (node.shape === 'ear') {
    const earMult = isBaby ? 1.08 : variant === 'female' ? 0.98 : 1.0;
    scl = mulVec3(scl, [earMult, earMult, earMult]);
  } else if (node.shape === 'horn') {
    if (variant === 'male') {
      scl = mulVec3(scl, [1.14, 1.10, 1.14]);
    } else if (variant === 'female') {
      scl = mulVec3(scl, [0.88, 0.88, 0.88]);
    } else if (variant === 'babyMale') {
      scl = mulVec3(scl, [0.68, 0.42, 0.68]);
      taper = taper * 0.42;
      pos = [pos[0] * 0.96, pos[1] * 0.98, pos[2]];
    } else if (variant === 'babyFemale') {
      scl = mulVec3(scl, [0.46, 0.24, 0.46]);
      taper = taper * 0.28;
      pos = [pos[0] * 0.96, pos[1] * 0.98, pos[2]];
    }
  } else if (node.shape === 'hairCrest') {
    if (variant === 'male') {
      scl = mulVec3(scl, [1.05, 1.06, 1.05]);
    } else if (variant === 'female') {
      scl = mulVec3(scl, [0.92, 0.90, 0.92]);
    } else if (variant === 'babyMale') {
      scl = mulVec3(scl, [0.54, 0.44, 0.54]);
    } else if (variant === 'babyFemale') {
      scl = mulVec3(scl, [0.46, 0.38, 0.46]);
    }
  }

  return {
    ...node,
    position: pos,
    scale: scl,
    taper,
    blend,
    children: node.children.map((ch) =>
      scaleHeadDescendants(
        ch,
        nextPosForChildren,
        nextPosForChildren,
        variant,
        insideSnout || node.id === 'snout'
      )
    ),
  };
}

function hasNodeId(node: AnimalNode, id: string): boolean {
  if (node.id === id) return true;
  return node.children.some((ch) => hasNodeId(ch, id));
}

function hasAnyFurStroke(node: AnimalNode): boolean {
  if (node.role === 'furStroke') return true;
  return node.children.some((ch) => hasAnyFurStroke(ch));
}

function hasBodyOrSkirtFurStroke(node: AnimalNode): boolean {
  if (
    node.role === 'furStroke' &&
    node.enabled &&
    node.furStrokeParams &&
    (node.furStrokeParams.zone === 'body' ||
      node.furStrokeParams.zone === 'skirt' ||
      node.furStrokeParams.zone === 'hump')
  ) {
    return true;
  }
  return node.children.some((ch) => hasBodyOrSkirtFurStroke(ch));
}

function hasFurCoat(node: AnimalNode): boolean {
  if (node.role === 'fur' && node.enabled) {
    return !hasAnyFurStroke(node) || hasBodyOrSkirtFurStroke(node);
  }
  return node.children.some((ch) => hasFurCoat(ch));
}

/**
 * Procedurally adapts a base breed JSON tree into Jantan, Betina, Anak Jantan, or Anak Betina
 * without duplicating JSON asset files.
 */
export function applyAnimalVariant(
  baseTree: AnimalNode,
  variant: AnimalVariantId,
  presetId: string
): AnimalNode {
  const cloned = cloneTree(baseTree);
  const isBaby = variant === 'babyMale' || variant === 'babyFemale';
  const baseUniformScale =
    variant === 'male'
      ? 1.04
      : variant === 'female'
        ? 1.0
        : variant === 'babyMale'
          ? 0.68
          : 0.66;

  const scaled = scaleTreeUniform(cloned, baseUniformScale, true);

  const bodyMult: Vec3 =
    variant === 'male'
      ? [1.06, 1.03, 1.02]
      : variant === 'female'
        ? [0.97, 0.99, 1.00]
        : variant === 'babyMale'
          ? [1.03, 0.98, 0.90]
          : [0.98, 0.96, 0.89];

  const headScaleMult: Vec3 =
    variant === 'male'
      ? [1.05, 1.03, 1.02]
      : variant === 'female'
        ? [0.98, 0.99, 0.99]
        : variant === 'babyMale'
          ? [1.26, 1.24, 1.22]
          : [1.24, 1.24, 1.20];

  const transformBodyNode = (
    node: AnimalNode,
    insideBodyPatterns = false
  ): AnimalNode => {
    if (node.id === 'head') {
      const nextPos: Vec3 = isBaby
        ? [node.position[0], node.position[1] * 0.88, node.position[2] * 0.92]
        : [...node.position];
      const nextScale = mulVec3(node.scale, headScaleMult);
      return {
        ...node,
        position: nextPos,
        scale: nextScale,
        children: node.children.map((ch) =>
          scaleHeadDescendants(ch, headScaleMult, headScaleMult, variant, false)
        ),
      };
    }

    let pos: Vec3 = [...node.position];
    let scl: Vec3 = [...node.scale];
    let enabled = node.enabled;
    let taper = node.taper;
    let furParams = node.furParams ? { ...node.furParams } : undefined;

    if (node.id === 'body') {
      scl = mulVec3(scl, bodyMult);
      if (variant === 'male') {
        taper = Math.min(0.6, taper + 0.03);
      }
    } else if (node.id === 'neck') {
      if (variant === 'male') {
        scl = mulVec3(scl, [1.16, 1.05, 1.16]);
      } else if (variant === 'female') {
        scl = mulVec3(scl, [0.92, 1.0, 0.92]);
      } else {
        pos = [pos[0], pos[1] * 0.90, pos[2] * bodyMult[2]];
        scl = mulVec3(scl, [0.96, 0.85, 0.96]);
      }
    } else if (node.id === 'legs-front' || node.id === 'legs-back') {
      pos = [pos[0] * bodyMult[0], pos[1], pos[2] * bodyMult[2]];
      if (isBaby) {
        pos[1] *= 0.93;
        scl = mulVec3(scl, [1.04, 0.91, 1.04]);
      }
    } else if (node.id === 'hoof-front' || node.id === 'hoof-back') {
      if (isBaby) {
        pos[1] *= 0.91;
        scl = mulVec3(scl, [1.05, 1.02, 1.05]);
      }
    } else if (node.id === 'tail') {
      pos[2] *= bodyMult[2];
      if (isBaby) {
        scl = mulVec3(scl, [0.92, 0.88, 0.92]);
      }
    } else if (node.id === 'udder') {
      enabled =
        variant === 'female' && presetId.startsWith('sapi-');
      if (enabled) {
        const hasCustomScale = node.role === 'accessory' && node.shape === 'udder';
        return {
          ...node,
          name: hasCustomScale && node.name ? node.name : 'Ambing Pink (Udder)',
          role: 'accessory',
          shape: 'udder',
          op: 'union',
          enabled: true,
          mirrorX: false,
          blend: 0,
          color: hasCustomScale && node.color ? node.color : '#F4A6BA',
          roughness: 0.72,
          scale: hasCustomScale
            ? [...node.scale]
            : [
                0.132 * baseUniformScale,
                0.088 * baseUniformScale,
                0.148 * baseUniformScale,
              ],
          taper: 0,
          bend: 0,
          placer: {
            enabled: true,
            alignToNormal: false,
            normalOffset: -0.012,
            anchorNormal: [0, -1, 0],
            targetMode: 'parent',
            flushToSurface: true,
          },
          children: [],
        };
      }
    } else if (node.id === 'zebu-hump') {
      if (variant === 'male') {
        scl = mulVec3(scl, [1.16, 1.18, 1.14]);
      } else if (variant === 'female') {
        scl = mulVec3(scl, [0.90, 0.88, 0.92]);
      } else if (variant === 'babyMale') {
        pos = [pos[0], pos[1] * 0.92, pos[2] * bodyMult[2]];
        scl = mulVec3(scl, [0.76, 0.70, 0.78]);
      } else {
        pos = [pos[0], pos[1] * 0.92, pos[2] * bodyMult[2]];
        scl = mulVec3(scl, [0.68, 0.62, 0.72]);
      }
    } else if (node.id === 'dewlap') {
      pos[2] *= bodyMult[2];
      if (variant === 'male') {
        scl = mulVec3(scl, [1.14, 1.12, 1.12]);
      } else if (variant === 'female') {
        scl = mulVec3(scl, [0.88, 0.88, 0.90]);
      } else {
        scl = mulVec3(scl, [0.72, 0.72, 0.72]);
      }
    } else if (insideBodyPatterns && node.role === 'pattern' && node.shape === 'spot') {
      // Keep torso spots & Oreo belts aligned with any torso length/width change
      pos = [pos[0] * bodyMult[0], pos[1] * bodyMult[1], pos[2] * bodyMult[2]];
      scl = [scl[0] * bodyMult[0], scl[1] * bodyMult[1], scl[2] * bodyMult[2]];
    } else if (node.role === 'fur' && furParams) {
      if (variant === 'male') {
        furParams.length *= 1.07;
      } else if (variant === 'female') {
        furParams.length *= 0.96;
      } else {
        // Extra fluffy teddy-bear calf fur with shorter baby bangs
        furParams.length *= 0.88;
        furParams.bangsLength *= variant === 'babyFemale' ? 0.66 : 0.72;
        furParams.skirtLength *= 0.76;
      }
    }

    let nextChildren = node.children.map((ch) =>
      transformBodyNode(ch, insideBodyPatterns || node.id === 'patterns-folder')
    );

    // Position existing udder cleanly relative to body dimensions, or add one for non-fur female cattle
    if (node.id === 'body') {
      const showFemaleUdder =
        variant === 'female' && presetId.startsWith('sapi-') && !hasFurCoat(node);
      const udderNode = nextChildren.find((ch) => ch.id === 'udder');
      const udderExtraLen = udderNode
        ? Math.max(0, udderNode.scale[2] / Math.max(0.01, baseUniformScale) - 0.148)
        : 0;
      const udderZFactor = Math.max(0.18, 0.24 - udderExtraLen * 0.55);
      const udderPos: Vec3 = [0, -scl[1] * 0.90, -scl[2] * udderZFactor];

      if (hasNodeId(node, 'udder')) {
        nextChildren = nextChildren.map((ch) =>
          ch.id === 'udder'
            ? {
                ...ch,
                enabled: showFemaleUdder,
                position: udderPos,
              }
            : ch
        );
      } else if (showFemaleUdder) {
        nextChildren = [
          ...nextChildren,
          {
            id: 'udder',
            name: 'Ambing Pink (Udder)',
            role: 'accessory',
            shape: 'udder',
            op: 'union',
            enabled: true,
            mirrorX: false,
            blend: 0,
            color: '#F4A6BA',
            roughness: 0.72,
            position: udderPos,
            rotation: [0, 0, 0],
            scale: [
              0.132 * baseUniformScale,
              0.088 * baseUniformScale,
              0.148 * baseUniformScale,
            ],
            taper: 0,
            bend: 0,
            placer: {
              enabled: true,
              alignToNormal: false,
              normalOffset: -0.012,
              anchorNormal: [0, -1, 0],
              targetMode: 'parent',
              flushToSurface: true,
            },
            children: [],
          },
        ];
      }
    }

    return {
      ...node,
      enabled,
      position: pos,
      scale: scl,
      taper,
      furParams,
      children: nextChildren,
    };
  };

  return transformBodyNode(scaled, false);
}
