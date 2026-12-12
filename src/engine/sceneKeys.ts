import type { GeneratedMesh } from './marchingCubes';
import type { CompiledScene, CompiledSdfPrim } from './sdf';

function numKey(n: number): number {
  return Math.round(n * 1e4);
}

function arrKey(arr: ArrayLike<number>): string {
  const parts: number[] = new Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    parts[i] = numKey(arr[i]);
  }
  return parts.join(',');
}

export function getSdfPrimsSignature(prims: CompiledSdfPrim[]): string {
  if (prims.length === 0) return 'empty';
  return prims
    .map((p) => {
      const bc = p.bodyCurve;
      const bcStr = bc
        ? `${numKey(bc.midCurve)},${numKey(bc.midPos)},${numKey(bc.backCurve)},${numKey(bc.backPos)},${numKey(bc.bellyCurve)},${numKey(bc.bellyPos)}`
        : '0';
      return `${p.id}|${p.shape}|${p.op}|${numKey(p.blend)}|${numKey(p.taper)}|${numKey(p.bend)}|${numKey(p.roughness)}|${arrKey(p.color)}|${arrKey(p.scale)}|${bcStr}|${arrKey(p.invMatrix)}`;
    })
    .join(';');
}

export function getAccessoriesSignature(compiled: CompiledScene, sdfSig: string): string {
  const accStr = compiled.accessories
    .map(
      (a) =>
        `${a.id}|${a.shape}|${a.boneId}|${a.mirrorSign ?? 1}|${a.flushToSurface ? 1 : 0}|${numKey(a.normalOffset)}|${a.targetMode}|${numKey(a.taper)}|${numKey(a.bend)}|${numKey(a.roughness)}|${arrKey(a.color)}|${a.hornStyle ?? ''}|${a.hoofStyle ?? ''}|${a.crestStyle ?? ''}|${a.earStyle ?? ''}|${a.nostrilStyle ?? ''}|${a.tailStyle ?? ''}|${a.antlerStyle ?? ''}|${arrKey(a.worldMatrix)}`
    )
    .join(';');

  const spotStr = compiled.spots
    .map(
      (s) =>
        `${s.id}|${numKey(s.softness)}|${arrKey(s.color)}|${arrKey(s.invMatrix)}`
    )
    .join(';');

  const st = compiled.stripes;
  const stripeStr = st.enabled
    ? `1|${arrKey(st.color)}|${numKey(st.frequency)}|${numKey(st.contrast)}|${numKey(st.angle)}|${arrKey(st.invBodyMatrix)}`
    : '0';

  const parentSig = compiled.accessories
    .map((a) => `${a.id}:${compiled.geomParentIds.get(a.id) ?? ''}`)
    .join(',');

  return `${sdfSig}##${accStr}##${spotStr}##${stripeStr}##${parentSig}`;
}

export function getFurSignature(
  compiled: CompiledScene,
  sdfMesh: GeneratedMesh,
  sdfSig: string
): string {
  const fc = compiled.furCoat;
  if (!fc.enabled) return 'off';

  const fp = fc.params;
  const strokesStr = fc.strokes
    .map(
      (s) =>
        `${s.id}|${s.sideSign}|${arrKey(s.color)}|${numKey(s.roughness)}|${s.params.zone}|${s.params.manual ? 1 : 0}|${s.params.hang === undefined ? '' : s.params.hang ? 1 : 0}|${s.params.tuftStyle ?? ''}|${s.params.anchorPoint ? arrKey(s.params.anchorPoint) : ''}|${arrKey(s.params.rayDir)}|${s.params.anchorOffset ? arrKey(s.params.anchorOffset) : ''}|${arrKey(s.params.sweepDir)}|${s.params.endSweepDir ? arrKey(s.params.endSweepDir) : ''}|${numKey(s.params.length)}|${numKey(s.params.width)}|${numKey(s.params.thickness)}|${numKey(s.params.curve)}|${numKey(s.params.layerLift)}|${numKey(s.params.flare ?? 0)}|${numKey(s.params.hangWeight ?? 0)}|${s.params.forks}|${numKey(s.params.crestLift ?? 0)}|${s.params.underbellyOnly ? 1 : 0}`
    )
    .join(';');

  const tailAcc = compiled.accessories
    .filter((a) => a.shape === 'tailTip')
    .map((a) => arrKey(a.worldMatrix))
    .join(';');

  return [
    sdfSig,
    sdfMesh.vertexCount,
    arrKey(fc.color),
    numKey(fc.roughness),
    fc.bibColor ? arrKey(fc.bibColor) : '',
    fc.headColor ? arrKey(fc.headColor) : '',
    fc.skirtColor ? arrKey(fc.skirtColor) : '',
    fc.legColor ? arrKey(fc.legColor) : '',
    fp.seed ?? 91,
    fp.autoBaseFur !== false ? 1 : 0,
    fp.manualAutoBib !== false ? 1 : 0,
    fp.manualAutoSkirt !== false ? 1 : 0,
    numKey(fp.manualBibLength ?? 1),
    numKey(fp.manualBibGravity ?? 0.9),
    numKey(fp.manualSkirtLength ?? 1),
    numKey(fp.manualSkirtGravity ?? 0.9),
    fp.density ?? 320,
    fp.furStyle ?? 'shaggy',
    numKey(fp.length),
    numKey(fp.gravity),
    numKey(fp.bangsLength),
    fp.bangsStyle ?? 'swept',
    numKey(fp.skirtLength),
    numKey(fp.bibLength ?? 1),
    fp.bibStyle ?? 'v',
    numKey(fp.tipLightness),
    numKey(fp.swayAmount),
    fp.underbellyFur ? 1 : 0,
    arrKey(fc.invHeadMatrix),
    arrKey(fc.invBodyMatrix),
    fc.headWorldPos ? arrKey(fc.headWorldPos) : '',
    arrKey(fc.headScale),
    fc.snoutWorldPos ? arrKey(fc.snoutWorldPos) : '',
    arrKey(fc.snoutScale),
    fc.eyeWorldPositions.map(arrKey).join('|'),
    strokesStr,
    tailAcc,
  ].join('##');
}
