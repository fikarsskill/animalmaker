import type { AnimalNode, FurStrokeParams, FurTuftStyle, FurZone, Vec3 } from '../types/animal';

function makeStrokeNode(
  id: string,
  name: string,
  mirrorX: boolean,
  color: string,
  params: FurStrokeParams
): AnimalNode {
  return {
    id,
    name,
    role: 'furStroke',
    shape: 'furStroke',
    op: 'union',
    enabled: true,
    mirrorX,
    blend: 0,
    color,
    roughness: 0.86,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    taper: 0,
    bend: 0,
    placer: {
      enabled: false,
      alignToNormal: false,
      normalOffset: 0,
      anchorNormal: [0, 1, 0],
    },
    furStrokeParams: params,
    children: [],
  };
}

function makeFolder(id: string, name: string, color: string, children: AnimalNode[]): AnimalNode {
  return {
    id,
    name,
    role: 'folder',
    shape: 'group',
    op: 'union',
    enabled: true,
    mirrorX: false,
    blend: 0,
    color,
    roughness: 0.86,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    taper: 0,
    bend: 0,
    placer: {
      enabled: false,
      alignToNormal: false,
      normalOffset: 0,
      anchorNormal: [0, 1, 0],
    },
    children,
  };
}

export function createFurStrokeTemplate(color = '#C46633'): AnimalNode {
  const uid = `fur-manual-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`;
  return makeStrokeNode(uid, 'Goresan Bulu Manual', true, color, {
    zone: 'body',
    manual: true,
    tuftStyle: 'long',
    rayDir: [0.85, 0.25, 0.0],
    anchorOffset: [0, 0.05, 0.0],
    sweepDir: [0.15, -0.85, -0.45],
    endSweepDir: [0.05, -0.96, -0.22],
    length: 1.0,
    width: 1.0,
    thickness: 1.0,
    curve: 0.04,
    layerLift: 0.008,
    flare: 0.016,
    hangWeight: 0.25,
    forks: 3,
    crestLift: 0.0,
  });
}

export function createManualFurStrokeNode(opts: {
  id?: string;
  name?: string;
  zone: FurZone;
  tuftStyle: FurTuftStyle;
  mirrorX: boolean;
  color: string;
  anchorPoint: Vec3;
  rayDir: Vec3;
  sweepDir: Vec3;
  length?: number;
  width?: number;
  thickness?: number;
  curve?: number;
  flare?: number;
  forks?: 1 | 2 | 3 | 4;
  hang?: boolean;
}): AnimalNode {
  const uid =
    opts.id ?? `fur-manual-${Date.now().toString(36)}-${Math.floor(Math.random() * 9999)}`;
  const styleLabel: Record<FurTuftStyle, string> = {
    short: 'Pendek',
    long: 'Panjang',
    spiky: 'Runcing',
    curly: 'Ikal',
    fluffy: 'Gembul',
  };
  const zoneLabel: Record<FurZone, string> = {
    bangs: 'Poni',
    crown: 'Mahkota',
    head: 'Kepala',
    neck: 'Leher',
    body: 'Badan',
    skirt: 'Rok',
    hump: 'Punuk',
    dewlap: 'Dada',
    legFront: 'Kaki Depan',
    legBack: 'Kaki Belakang',
  };
  const defaultFlare =
    opts.tuftStyle === 'spiky'
      ? 0.05
      : opts.tuftStyle === 'fluffy'
        ? 0.022
        : opts.tuftStyle === 'long'
          ? 0.018
          : opts.tuftStyle === 'curly'
            ? 0.014
            : 0.006;
  const isHangingZone = opts.zone === 'skirt' || opts.zone === 'dewlap';
  const defaultHangWeight =
    opts.zone === 'skirt' || opts.zone === 'dewlap'
      ? 0.85
      : opts.zone === 'bangs'
        ? 0.65
        : 0.24;
  const autoName =
    opts.zone === 'dewlap'
      ? `Bulu Dada (${styleLabel[opts.tuftStyle]})`
      : opts.zone === 'skirt'
        ? `Bulu Rok (${styleLabel[opts.tuftStyle]})`
        : `Jumbai ${zoneLabel[opts.zone]} (${styleLabel[opts.tuftStyle]})`;

  return makeStrokeNode(
    uid,
    opts.name ?? autoName,
    opts.mirrorX,
    opts.color,
    {
      zone: opts.zone,
      manual: true,
      hang: opts.hang ?? (isHangingZone ? true : undefined),
      tuftStyle: opts.tuftStyle,
      anchorPoint: [
        Number(opts.anchorPoint[0].toFixed(4)),
        Number(opts.anchorPoint[1].toFixed(4)),
        Number(opts.anchorPoint[2].toFixed(4)),
      ],
      rayDir: [
        Number(opts.rayDir[0].toFixed(4)),
        Number(opts.rayDir[1].toFixed(4)),
        Number(opts.rayDir[2].toFixed(4)),
      ],
      sweepDir: [
        Number(opts.sweepDir[0].toFixed(4)),
        Number(opts.sweepDir[1].toFixed(4)),
        Number(opts.sweepDir[2].toFixed(4)),
      ],
      endSweepDir: [
        Number(opts.sweepDir[0].toFixed(4)),
        Number(opts.sweepDir[1].toFixed(4)),
        Number(opts.sweepDir[2].toFixed(4)),
      ],
      length: opts.length ?? 1.0,
      width: opts.width ?? 1.0,
      thickness: opts.thickness ?? 1.0,
      curve: opts.curve ?? 0.0,
      layerLift: 0.008,
      flare: opts.flare ?? defaultFlare,
      hangWeight: defaultHangWeight,
      forks: opts.forks ?? 1,
      crestLift: 0.0,
    }
  );
}

export interface FurCategoryOption {
  zone: FurZone;
  label: string;
  folderId: string;
  folderName: string;
  defaultHangWeight: number;
}

export const FUR_CATEGORY_OPTIONS: FurCategoryOption[] = [
  { zone: 'bangs', label: 'Jambul', folderId: 'fur-folder-jambul', folderName: 'Jambul', defaultHangWeight: 0.65 },
  { zone: 'crown', label: 'Mahkota', folderId: 'fur-folder-jambul', folderName: 'Jambul', defaultHangWeight: 0.35 },
  { zone: 'head', label: 'Kepala & Pipi', folderId: 'fur-folder-kepala', folderName: 'Kepala & Pipi', defaultHangWeight: 0.24 },
  { zone: 'neck', label: 'Leher & Dada', folderId: 'fur-folder-leher', folderName: 'Leher & Dada', defaultHangWeight: 0.35 },
  { zone: 'dewlap', label: 'Bulu Dada (Menggantung)', folderId: 'fur-folder-leher', folderName: 'Leher & Dada', defaultHangWeight: 0.85 },
  { zone: 'body', label: 'Badan', folderId: 'fur-folder-badan', folderName: 'Badan', defaultHangWeight: 0.24 },
  { zone: 'hump', label: 'Punuk', folderId: 'fur-folder-badan', folderName: 'Badan & Punuk', defaultHangWeight: 0.24 },
  { zone: 'skirt', label: 'Rok & Perut', folderId: 'fur-folder-rok', folderName: 'Rok & Perut', defaultHangWeight: 0.72 },
  { zone: 'legFront', label: 'Kaki Depan', folderId: 'fur-folder-kaki', folderName: 'Kaki', defaultHangWeight: 0.35 },
  { zone: 'legBack', label: 'Kaki Belakang', folderId: 'fur-folder-kaki', folderName: 'Kaki', defaultHangWeight: 0.35 },
];

export const PRIMARY_FUR_CATEGORY_OPTIONS: FurCategoryOption[] = [
  { zone: 'bangs', label: 'Jambul', folderId: 'fur-folder-jambul', folderName: 'Jambul', defaultHangWeight: 0.65 },
  { zone: 'head', label: 'Kepala & Pipi', folderId: 'fur-folder-kepala', folderName: 'Kepala & Pipi', defaultHangWeight: 0.24 },
  { zone: 'neck', label: 'Leher & Dada', folderId: 'fur-folder-leher', folderName: 'Leher & Dada', defaultHangWeight: 0.35 },
  { zone: 'body', label: 'Badan', folderId: 'fur-folder-badan', folderName: 'Badan', defaultHangWeight: 0.24 },
  { zone: 'skirt', label: 'Rok & Perut', folderId: 'fur-folder-rok', folderName: 'Rok & Perut', defaultHangWeight: 0.72 },
  { zone: 'legFront', label: 'Kaki', folderId: 'fur-folder-kaki', folderName: 'Kaki', defaultHangWeight: 0.35 },
];

export function getFurCategoryOption(zone: FurZone): FurCategoryOption {
  return (
    FUR_CATEGORY_OPTIONS.find((opt) => opt.zone === zone) ?? FUR_CATEGORY_OPTIONS[5]
  );
}

const ZONE_SHORT_LABEL: Record<FurZone, string> = {
  bangs: 'Jambul',
  crown: 'Mahkota',
  head: 'Kepala',
  neck: 'Leher',
  body: 'Badan',
  skirt: 'Rok',
  hump: 'Punuk',
  dewlap: 'Gelambir',
  legFront: 'Kaki Depan',
  legBack: 'Kaki Belakang',
};

const TUFT_STYLE_LABEL: Record<FurTuftStyle, string> = {
  short: 'Pendek',
  long: 'Panjang',
  spiky: 'Runcing',
  curly: 'Ikal',
  fluffy: 'Gembul',
};

export function moveFurStrokesToCategory(
  root: AnimalNode,
  strokeIds: string[],
  zone: FurZone
): { nextRoot: AnimalNode; targetFolderId: string; movedCount: number } {
  const idSet = new Set(strokeIds);
  const cat = getFurCategoryOption(zone);
  const extracted: AnimalNode[] = [];

  const stripAndCollect = (node: AnimalNode): AnimalNode => {
    const nextChildren: AnimalNode[] = [];
    for (const ch of node.children) {
      if (ch.role === 'furStroke' && idSet.has(ch.id)) {
        const sp = ch.furStrokeParams;
        const nextName =
          ch.name.startsWith('Jumbai ') || ch.name === 'Goresan Bulu Manual'
            ? `Jumbai ${ZONE_SHORT_LABEL[zone]} (${TUFT_STYLE_LABEL[sp?.tuftStyle ?? 'long']})`
            : ch.name;
        const nextStroke: AnimalNode = {
          ...ch,
          name: nextName,
          furStrokeParams: sp
            ? {
                ...sp,
                zone,
                hangWeight:
                  sp.hangWeight === undefined
                    ? cat.defaultHangWeight
                    : sp.hangWeight,
              }
            : {
                zone,
                manual: true,
                tuftStyle: 'long',
                rayDir: [0, 1, 0],
                sweepDir: [0, -1, 0],
                length: 1,
                width: 1,
                thickness: 1,
                curve: 0,
                layerLift: 0.008,
                flare: 0.018,
                hangWeight: cat.defaultHangWeight,
                forks: 3,
              },
        };
        extracted.push(nextStroke);
      } else {
        const updatedChild = stripAndCollect(ch);
        if (
          updatedChild.id === 'fur-folder-manual' &&
          updatedChild.children.length === 0
        ) {
          continue;
        }
        nextChildren.push(updatedChild);
      }
    }
    return { ...node, children: nextChildren };
  };

  const cleaned = stripAndCollect(root);
  if (extracted.length === 0) {
    return { nextRoot: root, targetFolderId: cat.folderId, movedCount: 0 };
  }

  let hasTargetFolder = false;
  let hasFurNode = false;
  let furColor = '#C46633';
  const scanTree = (n: AnimalNode) => {
    if (n.role === 'fur') {
      hasFurNode = true;
      furColor = n.color;
    }
    if (n.id === cat.folderId) hasTargetFolder = true;
    for (const ch of n.children) scanTree(ch);
  };
  scanTree(cleaned);
  if (!hasFurNode) {
    return { nextRoot: root, targetFolderId: cat.folderId, movedCount: 0 };
  }

  const insertIntoTarget = (node: AnimalNode): AnimalNode => {
    if (hasTargetFolder) {
      if (node.id === cat.folderId) {
        return {
          ...node,
          children: [...node.children, ...extracted],
        };
      }
      return {
        ...node,
        children: node.children.map(insertIntoTarget),
      };
    }

    if (node.role === 'fur') {
      const newFolder = makeFolder(cat.folderId, cat.folderName, furColor, extracted);
      return {
        ...node,
        children: [...node.children, newFolder],
      };
    }

    return {
      ...node,
      children: node.children.map(insertIntoTarget),
    };
  };

  return {
    nextRoot: insertIntoTarget(cleaned),
    targetFolderId: cat.folderId,
    movedCount: extracted.length,
  };
}

export interface FurFolderPresetOptions {
  baseColor: string;
  bangsColor?: string;
  chestColor?: string;
  includeHump?: boolean;
  includeDewlap?: boolean;
}

export function createDefaultFurFolders(
  opts: FurFolderPresetOptions
): AnimalNode[] {
  const cMain = opts.baseColor;
  const cBangs = opts.bangsColor ?? opts.baseColor;
  const cChest = opts.chestColor ?? opts.baseColor;

  // 1. JAMBUL (Forehead Bangs & Crown Crest)
  const jambulFolder = makeFolder('fur-folder-jambul', 'Jambul', cBangs, [
    makeStrokeNode('fur-jambul-1', 'Jambul 1 (Tengah Dahi)', false, cBangs, {
      zone: 'bangs',
      rayDir: [0.0, 0.82, 0.42],
      sweepDir: [0.0, -0.35, 0.94],
      endSweepDir: [0.0, -0.88, 0.48],
      length: 1.22,
      width: 1.18,
      thickness: 1.05,
      curve: 0.04,
      layerLift: 0.016,
      forks: 4,
      crestLift: 0.16,
    }),
    makeStrokeNode('fur-jambul-2', 'Jambul 2 (Poni Samping)', true, cBangs, {
      zone: 'bangs',
      rayDir: [0.46, 0.72, 0.46],
      sweepDir: [0.22, -0.42, 0.88],
      endSweepDir: [0.20, -0.90, 0.38],
      length: 1.08,
      width: 1.12,
      thickness: 1.0,
      curve: 0.14,
      layerLift: 0.011,
      forks: 4,
      crestLift: 0.14,
    }),
    makeStrokeNode('fur-jambul-3', 'Jambul 3 (Mahkota & Sela Tanduk)', true, cBangs, {
      zone: 'crown',
      rayDir: [0.24, 0.94, -0.06],
      sweepDir: [0.28, -0.18, -0.94],
      endSweepDir: [0.30, -0.80, -0.52],
      length: 1.32,
      width: 1.15,
      thickness: 1.0,
      curve: 0.10,
      layerLift: 0.008,
      forks: 4,
      crestLift: 0.08,
    }),
    makeStrokeNode('fur-jambul-4', 'Mahkota Tengah Atas', false, cBangs, {
      zone: 'crown',
      rayDir: [0.0, 0.96, 0.06],
      sweepDir: [0.0, -0.22, -0.96],
      endSweepDir: [0.0, -0.78, -0.62],
      length: 1.28,
      width: 1.15,
      thickness: 1.0,
      curve: -0.04,
      layerLift: 0.012,
      forks: 4,
      crestLift: 0.10,
    }),
  ]);

  // 2. KEPALA & PIPI (Temple, Cheeks, Occiput, Chin)
  const kepalaFolder = makeFolder('fur-folder-kepala', 'Kepala & Pipi', cMain, [
    makeStrokeNode('fur-kepala-pelipis', 'Pelipis & Atas Mata', true, cMain, {
      zone: 'head',
      rayDir: [0.76, 0.46, 0.36],
      sweepDir: [0.24, -0.68, 0.68],
      endSweepDir: [0.22, -0.94, -0.24],
      length: 1.02,
      width: 0.96,
      thickness: 0.92,
      curve: 0.12,
      layerLift: 0.007,
      forks: 3,
      crestLift: 0.04,
    }),
    makeStrokeNode('fur-kepala-pipi-depan', 'Pipi Depan', true, cMain, {
      zone: 'head',
      rayDir: [0.90, 0.04, 0.24],
      sweepDir: [0.12, -0.82, -0.54],
      endSweepDir: [0.05, -0.95, -0.30],
      length: 1.05,
      width: 1.05,
      thickness: 0.92,
      curve: -0.08,
      layerLift: 0.006,
      forks: 3,
    }),
    makeStrokeNode('fur-kepala-pipi-belakang', 'Pipi Belakang ke Leher', true, cMain, {
      zone: 'head',
      rayDir: [0.84, 0.16, -0.34],
      sweepDir: [0.18, -0.78, -0.58],
      endSweepDir: [-0.24, -0.90, 0.36],
      length: 1.48,
      width: 1.16,
      thickness: 0.96,
      curve: -0.14,
      layerLift: 0.009,
      forks: 4,
    }),
    makeStrokeNode('fur-kepala-belakang', 'Belakang Kepala (Tengkuk)', true, cMain, {
      zone: 'head',
      rayDir: [0.46, 0.32, -0.84],
      sweepDir: [0.26, -0.82, -0.48],
      endSweepDir: [0.18, -0.92, -0.32],
      length: 1.25,
      width: 1.15,
      thickness: 0.95,
      curve: 0.08,
      layerLift: 0.007,
      forks: 3,
    }),
    makeStrokeNode('fur-kepala-dagu', 'Dagu Bawah', false, cMain, {
      zone: 'head',
      rayDir: [0.0, -0.90, 0.18],
      sweepDir: [0.0, -0.62, -0.78],
      endSweepDir: [0.0, -0.86, -0.50],
      length: 0.95,
      width: 1.12,
      thickness: 0.88,
      curve: 0.0,
      layerLift: 0.005,
      forks: 3,
    }),
  ]);

  // 3. LEHER & DADA (Sweeping curves from under ear/neck down across chest)
  const leherChildren: AnimalNode[] = [
    makeStrokeNode('fur-leher-atas', 'Leher Atas & Surai Tengkuk', true, cMain, {
      zone: 'neck',
      anchorOffset: [0, 0.24, -0.05],
      rayDir: [0.36, 0.92, -0.14],
      sweepDir: [0.38, -0.45, -0.80],
      endSweepDir: [0.22, -0.88, -0.42],
      length: 1.42,
      width: 1.18,
      thickness: 1.0,
      curve: 0.10,
      layerLift: 0.011,
      forks: 4,
      crestLift: 0.08,
    }),
    makeStrokeNode('fur-leher-tengah-dada', 'Leher ke Dada Tengah (Lengkung 1)', true, cChest, {
      zone: 'neck',
      anchorOffset: [0, 0.08, 0.10],
      rayDir: [0.88, 0.22, 0.36],
      sweepDir: [-0.28, -0.86, 0.42],
      endSweepDir: [-0.46, -0.84, 0.26],
      length: 1.68,
      width: 1.24,
      thickness: 0.96,
      curve: -0.18,
      layerLift: 0.009,
      forks: 4,
    }),
    makeStrokeNode('fur-leher-dada-bawah', 'Dada Depan ke Bawah (Lengkung 2)', true, cChest, {
      zone: 'neck',
      anchorOffset: [0, -0.16, 0.16],
      rayDir: [0.74, -0.46, 0.48],
      sweepDir: [-0.22, -0.92, 0.28],
      endSweepDir: [0.02, -0.98, 0.12],
      length: 1.75,
      width: 1.26,
      thickness: 0.96,
      curve: -0.12,
      layerLift: 0.006,
      forks: 4,
    }),
    makeStrokeNode('fur-leher-bahu', 'Leher Belakang ke Bahu (Lengkung 3)', true, cMain, {
      zone: 'neck',
      anchorOffset: [0, 0.04, -0.14],
      rayDir: [0.92, 0.28, -0.26],
      sweepDir: [0.16, -0.90, -0.36],
      endSweepDir: [0.10, -0.96, -0.16],
      length: 1.62,
      width: 1.24,
      thickness: 0.96,
      curve: 0.14,
      layerLift: 0.008,
      forks: 4,
    }),
    makeStrokeNode('fur-dada-tengah', 'Dada Tengah', false, cChest, {
      zone: 'neck',
      anchorOffset: [0, -0.08, 0.22],
      rayDir: [0.0, -0.48, 0.88],
      sweepDir: [0.0, -0.92, 0.36],
      endSweepDir: [0.0, -0.98, -0.14],
      length: 1.56,
      width: 1.22,
      thickness: 0.98,
      curve: 0.0,
      layerLift: 0.010,
      forks: 4,
    }),
  ];

  if (opts.includeDewlap) {
    leherChildren.push(
      makeStrokeNode('fur-gelambir-tengah', 'Gelambir Dada Tengah', false, cChest, {
        zone: 'dewlap',
        rayDir: [0.0, -0.28, 0.96],
        sweepDir: [0.0, -0.96, 0.24],
        endSweepDir: [0.0, -0.98, -0.10],
        length: 1.52,
        width: 1.22,
        thickness: 0.96,
        curve: 0.0,
        layerLift: 0.009,
        forks: 4,
      }),
      makeStrokeNode('fur-gelambir-samping', 'Gelambir Dada Samping', true, cChest, {
        zone: 'dewlap',
        rayDir: [0.55, -0.18, 0.82],
        sweepDir: [-0.12, -0.94, 0.28],
        endSweepDir: [-0.08, -0.98, -0.10],
        length: 1.48,
        width: 1.15,
        thickness: 0.94,
        curve: -0.08,
        layerLift: 0.007,
        forks: 4,
      })
    );
  }
  const leherFolder = makeFolder('fur-folder-leher', 'Leher & Dada', cMain, leherChildren);

  // 4. BADAN (Dorsal spine, optional Yak hump, shoulders, mid-flank, hips, rump)
  const badanChildren: AnimalNode[] = [];
  if (opts.includeHump) {
    badanChildren.push(
      makeStrokeNode('fur-punuk-tengah', 'Punuk Atas Tengah', false, cMain, {
        zone: 'hump',
        rayDir: [0.0, 0.86, -0.45],
        sweepDir: [0.0, -0.35, -0.94],
        endSweepDir: [0.0, -0.82, -0.56],
        length: 1.48,
        width: 1.26,
        thickness: 1.0,
        curve: 0.0,
        layerLift: 0.012,
        forks: 4,
        crestLift: 0.08,
      }),
      makeStrokeNode('fur-punuk-samping', 'Punuk Samping', true, cMain, {
        zone: 'hump',
        rayDir: [0.72, 0.58, -0.38],
        sweepDir: [0.24, -0.78, -0.58],
        endSweepDir: [0.12, -0.94, -0.32],
        length: 1.50,
        width: 1.24,
        thickness: 0.98,
        curve: 0.12,
        layerLift: 0.010,
        forks: 4,
      })
    );
  }

  badanChildren.push(
    makeStrokeNode('fur-punggung-tengah-depan', 'Punggung Tengah Depan', false, cMain, {
      zone: 'body',
      anchorOffset: [0, 0.12, 0.42],
      rayDir: [0.0, 0.98, 0.10],
      sweepDir: [0.0, -0.18, -0.98],
      endSweepDir: [0.0, -0.35, -0.94],
      length: 1.58,
      width: 1.24,
      thickness: 1.0,
      curve: 0.04,
      layerLift: 0.012,
      forks: 4,
      crestLift: 0.08,
    }),
    makeStrokeNode('fur-punggung-tengah-belakang', 'Punggung Tengah Belakang', false, cMain, {
      zone: 'body',
      anchorOffset: [0, 0.10, -0.15],
      rayDir: [0.0, 0.98, -0.12],
      sweepDir: [0.0, -0.22, -0.97],
      endSweepDir: [0.0, -0.68, -0.72],
      length: 1.62,
      width: 1.26,
      thickness: 1.0,
      curve: -0.04,
      layerLift: 0.011,
      forks: 4,
      crestLift: 0.08,
    }),
    makeStrokeNode('fur-punggung-atas-depan', 'Punggung Atas Depan', true, cMain, {
      zone: 'body',
      anchorOffset: [0, 0.08, 0.52],
      rayDir: [0.68, 0.72, 0.06],
      sweepDir: [0.22, -0.68, -0.70],
      endSweepDir: [0.16, -0.90, -0.40],
      length: 1.52,
      width: 1.22,
      thickness: 0.96,
      curve: 0.10,
      layerLift: 0.010,
      forks: 4,
    }),
    makeStrokeNode('fur-punggung-atas-tengah', 'Punggung Atas Tengah', true, cMain, {
      zone: 'body',
      anchorOffset: [0, 0.06, 0.02],
      rayDir: [0.70, 0.71, -0.05],
      sweepDir: [0.22, -0.72, -0.65],
      endSweepDir: [0.15, -0.92, -0.36],
      length: 1.58,
      width: 1.25,
      thickness: 0.96,
      curve: 0.10,
      layerLift: 0.010,
      forks: 4,
    }),
    makeStrokeNode('fur-punggung-atas-belakang', 'Punggung Atas Belakang', true, cMain, {
      zone: 'body',
      anchorOffset: [0, 0.04, -0.48],
      rayDir: [0.68, 0.72, -0.12],
      sweepDir: [0.20, -0.74, -0.64],
      endSweepDir: [0.14, -0.92, -0.35],
      length: 1.52,
      width: 1.24,
      thickness: 0.96,
      curve: 0.08,
      layerLift: 0.009,
      forks: 4,
    }),
    makeStrokeNode('fur-rusuk-depan', 'Bahu & Rusuk Depan', true, cMain, {
      zone: 'body',
      anchorOffset: [0, 0.0, 0.52],
      rayDir: [0.98, 0.14, 0.08],
      sweepDir: [0.14, -0.88, -0.44],
      endSweepDir: [0.06, -0.96, -0.24],
      length: 1.58,
      width: 1.26,
      thickness: 0.95,
      curve: 0.10,
      layerLift: 0.008,
      forks: 4,
    }),
    makeStrokeNode('fur-rusuk-tengah', 'Rusuk Tengah', true, cMain, {
      zone: 'body',
      anchorOffset: [0, 0.0, 0.04],
      rayDir: [0.99, 0.10, -0.04],
      sweepDir: [0.14, -0.90, -0.40],
      endSweepDir: [0.06, -0.97, -0.22],
      length: 1.62,
      width: 1.28,
      thickness: 0.95,
      curve: 0.10,
      layerLift: 0.008,
      forks: 4,
    }),
    makeStrokeNode('fur-pinggul-belakang', 'Pinggul & Paha Atas', true, cMain, {
      zone: 'body',
      anchorOffset: [0, 0.0, -0.46],
      rayDir: [0.98, 0.12, -0.10],
      sweepDir: [0.14, -0.90, -0.40],
      endSweepDir: [0.05, -0.97, -0.20],
      length: 1.58,
      width: 1.26,
      thickness: 0.95,
      curve: 0.08,
      layerLift: 0.008,
      forks: 4,
    }),
    makeStrokeNode('fur-bokong-samping', 'Bokong Belakang (Samping)', true, cMain, {
      zone: 'body',
      anchorOffset: [0, 0.04, -0.72],
      rayDir: [0.58, 0.24, -0.78],
      sweepDir: [0.22, -0.88, -0.42],
      endSweepDir: [0.10, -0.96, -0.22],
      length: 1.48,
      width: 1.18,
      thickness: 0.94,
      curve: 0.06,
      layerLift: 0.007,
      forks: 4,
    }),
    makeStrokeNode('fur-bokong-tengah', 'Bokong Tengah', false, cMain, {
      zone: 'body',
      anchorOffset: [0, 0.04, -0.78],
      rayDir: [0.0, 0.28, -0.96],
      sweepDir: [0.0, -0.90, -0.42],
      endSweepDir: [0.0, -0.97, -0.20],
      length: 1.44,
      width: 1.16,
      thickness: 0.94,
      curve: 0.0,
      layerLift: 0.008,
      forks: 3,
    })
  );

  const badanFolder = makeFolder(
    'fur-folder-badan',
    opts.includeHump ? 'Badan & Punuk' : 'Badan',
    cMain,
    badanChildren
  );

  // 5. ROK & PERUT (Lower Flank Skirt & Underbelly)
  const rokFolder = makeFolder('fur-folder-rok', 'Rok & Perut', cMain, [
    makeStrokeNode('fur-rok-depan', 'Rok Bahu Depan', true, cMain, {
      zone: 'skirt',
      anchorOffset: [0, 0.0, 0.48],
      rayDir: [0.84, -0.54, 0.04],
      sweepDir: [0.10, -0.94, -0.32],
      endSweepDir: [0.0, -0.99, -0.12],
      length: 1.38,
      width: 1.24,
      thickness: 0.92,
      curve: 0.08,
      layerLift: 0.005,
      forks: 4,
    }),
    makeStrokeNode('fur-rok-tengah', 'Rok Perut Tengah', true, cMain, {
      zone: 'skirt',
      anchorOffset: [0, 0.0, 0.0],
      rayDir: [0.82, -0.56, -0.04],
      sweepDir: [0.08, -0.95, -0.28],
      endSweepDir: [0.0, -0.99, -0.10],
      length: 1.45,
      width: 1.28,
      thickness: 0.92,
      curve: 0.08,
      layerLift: 0.005,
      forks: 4,
    }),
    makeStrokeNode('fur-rok-belakang', 'Rok Paha Belakang', true, cMain, {
      zone: 'skirt',
      anchorOffset: [0, 0.0, -0.46],
      rayDir: [0.82, -0.56, -0.08],
      sweepDir: [0.08, -0.95, -0.28],
      endSweepDir: [0.0, -0.99, -0.10],
      length: 1.38,
      width: 1.24,
      thickness: 0.92,
      curve: 0.06,
      layerLift: 0.005,
      forks: 4,
    }),
    makeStrokeNode('fur-perut-depan', 'Bulu Perut Bawah Depan', false, cMain, {
      zone: 'skirt',
      anchorOffset: [0, 0.0, 0.36],
      rayDir: [0.0, -0.98, 0.14],
      sweepDir: [0.0, -0.78, -0.62],
      endSweepDir: [0.0, -0.94, -0.34],
      length: 1.10,
      width: 1.26,
      thickness: 0.86,
      curve: 0.0,
      layerLift: 0.004,
      forks: 3,
      underbellyOnly: true,
    }),
    makeStrokeNode('fur-perut-tengah', 'Bulu Perut Bawah Tengah', false, cMain, {
      zone: 'skirt',
      anchorOffset: [0, 0.0, -0.14],
      rayDir: [0.0, -0.98, -0.10],
      sweepDir: [0.0, -0.78, -0.62],
      endSweepDir: [0.0, -0.94, -0.34],
      length: 1.12,
      width: 1.28,
      thickness: 0.86,
      curve: 0.0,
      layerLift: 0.004,
      forks: 3,
      underbellyOnly: true,
    }),
  ]);

  // 6. KAKI (Front & Back Legs — Half-body mirrored cleanly with mirrorX: true)
  const kakiFolder = makeFolder('fur-folder-kaki', 'Kaki', cMain, [
    makeStrokeNode('fur-kaki-depan-luar', 'Kaki Depan Luar', true, cMain, {
      zone: 'legFront',
      rayDir: [0.96, 0.10, 0.22],
      sweepDir: [0.08, -0.98, -0.14],
      length: 0.95,
      width: 1.08,
      thickness: 0.90,
      curve: 0.05,
      layerLift: 0.005,
      forks: 3,
    }),
    makeStrokeNode('fur-kaki-depan-depan', 'Kaki Depan Depan', true, cMain, {
      zone: 'legFront',
      rayDir: [0.18, 0.10, 0.98],
      sweepDir: [0.04, -0.98, -0.12],
      length: 0.95,
      width: 1.08,
      thickness: 0.90,
      curve: -0.04,
      layerLift: 0.005,
      forks: 3,
    }),
    makeStrokeNode('fur-kaki-depan-dalam', 'Kaki Depan Dalam', true, cMain, {
      zone: 'legFront',
      rayDir: [-0.96, 0.10, 0.12],
      sweepDir: [-0.08, -0.98, -0.12],
      length: 0.92,
      width: 1.05,
      thickness: 0.88,
      curve: 0.04,
      layerLift: 0.004,
      forks: 3,
    }),
    makeStrokeNode('fur-kaki-depan-belakang', 'Kaki Depan Belakang', true, cMain, {
      zone: 'legFront',
      rayDir: [0.12, 0.10, -0.98],
      sweepDir: [0.04, -0.98, -0.18],
      length: 0.95,
      width: 1.08,
      thickness: 0.90,
      curve: 0.04,
      layerLift: 0.005,
      forks: 3,
    }),
    makeStrokeNode('fur-kaki-belakang-luar', 'Kaki Belakang Luar', true, cMain, {
      zone: 'legBack',
      rayDir: [0.96, 0.10, 0.18],
      sweepDir: [0.08, -0.98, -0.14],
      length: 0.95,
      width: 1.08,
      thickness: 0.90,
      curve: 0.05,
      layerLift: 0.005,
      forks: 3,
    }),
    makeStrokeNode('fur-kaki-belakang-depan', 'Kaki Belakang Depan', true, cMain, {
      zone: 'legBack',
      rayDir: [0.18, 0.10, 0.98],
      sweepDir: [0.04, -0.98, -0.12],
      length: 0.95,
      width: 1.08,
      thickness: 0.90,
      curve: -0.04,
      layerLift: 0.005,
      forks: 3,
    }),
    makeStrokeNode('fur-kaki-belakang-dalam', 'Kaki Belakang Dalam', true, cMain, {
      zone: 'legBack',
      rayDir: [-0.96, 0.10, 0.10],
      sweepDir: [-0.08, -0.98, -0.12],
      length: 0.92,
      width: 1.05,
      thickness: 0.88,
      curve: 0.04,
      layerLift: 0.004,
      forks: 3,
    }),
    makeStrokeNode('fur-kaki-belakang-belakang', 'Kaki Belakang Belakang', true, cMain, {
      zone: 'legBack',
      rayDir: [0.12, 0.10, -0.98],
      sweepDir: [0.04, -0.98, -0.18],
      length: 0.95,
      width: 1.08,
      thickness: 0.90,
      curve: 0.04,
      layerLift: 0.005,
      forks: 3,
    }),
  ]);

  return [
    jambulFolder,
    kepalaFolder,
    leherFolder,
    badanFolder,
    rokFolder,
    kakiFolder,
  ];
}
