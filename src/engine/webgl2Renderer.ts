import { MAX_BONES } from './animation';
import {
  mat4FromTRS,
  mat4Identity,
  mat4Invert,
  mat4LookAt,
  mat4Multiply,
  mat4Perspective,
} from './math';
import type { FurMeshBuffers } from './furBuilder';
import type { GeneratedMesh } from './marchingCubes';
import type { CompiledSpot, CompiledStripes } from './sdf';
import type { ShadingMode, Vec3 } from '../types/animal';

const MAX_SPOTS = 12;

const CLAY_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in float aRoughness;
layout(location = 4) in vec4 aBoneIdx;
layout(location = 5) in vec4 aBoneWgt;
layout(location = 6) in vec3 aMouthRoundDelta;
layout(location = 7) in vec3 aMouthFlatDelta;
layout(location = 8) in vec4 aMouthChewVec;

uniform mat4 uViewProj;
uniform mat4 uModel;
uniform mat4 uBones[${MAX_BONES}];
uniform float uMouthRound;
uniform float uMouthChew;
uniform float uMouthWavePhase;

out vec3 vWorldPos;
out vec3 vBindPos;
out vec3 vNormal;
out vec3 vColor;
out float vRoughness;

void main() {
  mat4 skinMat =
    uBones[int(aBoneIdx.x + 0.5)] * aBoneWgt.x +
    uBones[int(aBoneIdx.y + 0.5)] * aBoneWgt.y +
    uBones[int(aBoneIdx.z + 0.5)] * aBoneWgt.z +
    uBones[int(aBoneIdx.w + 0.5)] * aBoneWgt.w;
  float chewWave =
    sin(aMouthChewVec.w * 7.5 + uMouthWavePhase) * 0.62 +
    sin(aMouthChewVec.w * 11.2 - uMouthWavePhase * 1.4) * 0.28 +
    cos(uMouthWavePhase * 2.0) * 0.14 * (1.0 - aMouthChewVec.w * aMouthChewVec.w);
  vec3 morphedPos = aPosition
    + aMouthRoundDelta * uMouthRound
    + aMouthFlatDelta * uMouthChew
    + aMouthChewVec.xyz * (chewWave * uMouthChew);
  vec3 animPos = (skinMat * vec4(morphedPos, 1.0)).xyz;
  vec3 worldPos = (uModel * vec4(animPos, 1.0)).xyz;
  vWorldPos = worldPos;
  vBindPos = aPosition;
  vNormal = normalize(mat3(uModel) * (mat3(skinMat) * aNormal));
  vColor = aColor;
  vRoughness = aRoughness;
  gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`;

const CLAY_FRAG = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vBindPos;
in vec3 vNormal;
in vec3 vColor;
in float vRoughness;

uniform vec3 uCameraPos;
uniform float uAllowPatterns;
uniform float uWireTint;

uniform int uSpotCount;
uniform mat4 uSpotInvMats[${MAX_SPOTS}];
uniform vec3 uSpotColors[${MAX_SPOTS}];
uniform float uSpotSoftness[${MAX_SPOTS}];

uniform float uStripesEnabled;
uniform vec3 uStripeColor;
uniform float uStripeFreq;
uniform float uStripeContrast;
uniform float uStripeAngle;
uniform mat4 uBodyInvMat;
uniform float uFloorWorldY;

out vec4 outColor;

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
        mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
        mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);
  vec3 baseColor = pow(clamp(vColor, 0.0, 1.0), vec3(2.2));

  if (uAllowPatterns > 0.5) {
    // 1. Procedural 3D Stripes (Belang Singa / Harimau) evaluated in bind-pose space
    if (uStripesEnabled > 0.5) {
      vec3 bp = (uBodyInvMat * vec4(vBindPos, 1.0)).xyz;
      float rad = radians(uStripeAngle);
      float coord = bp.z * cos(rad) + bp.y * sin(rad);
      float warp = (noise3(bp * 2.8) - 0.5) * 0.35;
      float wave = sin((coord + warp) * uStripeFreq);
      float band = smoothstep(0.18, 0.55, wave) * uStripeContrast;
      float bellyMask = smoothstep(-0.55, 0.0, bp.y);
      vec3 stripeLin = pow(clamp(uStripeColor, 0.0, 1.0), vec3(2.2));
      baseColor = mix(baseColor, stripeLin, band * bellyMask);
    }

    // 2. Procedural 3D Spots (Totol Sapi) evaluated in bind-pose space
    for (int i = 0; i < ${MAX_SPOTS}; i++) {
      if (i >= uSpotCount) break;
      vec3 sp = (uSpotInvMats[i] * vec4(vBindPos, 1.0)).xyz;
      float nWarp = (noise3(vBindPos * 2.4 + float(i) * 5.1) - 0.5) * 0.38;
      float dist = length(sp) + nWarp;
      float soft = max(0.02, uSpotSoftness[i]);
      float mask = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, dist);
      vec3 spotLin = pow(clamp(uSpotColors[i], 0.0, 1.0), vec3(2.2));
      baseColor = mix(baseColor, spotLin, mask);
    }
  }

  // Calibrated Linear-Space Whimsical Clay Studio Lighting
  vec3 keyDir = normalize(vec3(0.55, 0.85, 0.72));
  vec3 fillDir = normalize(vec3(-0.75, 0.15, 0.45));
  vec3 rimDir = normalize(vec3(-0.30, 0.45, -0.85));

  float keyWrap = clamp((dot(N, keyDir) + 0.32) / 1.32, 0.0, 1.0);
  float keyLight = pow(keyWrap, 1.35);

  float fillWrap = clamp(dot(N, fillDir) * 0.5 + 0.5, 0.0, 1.0);
  float hemi = N.y * 0.5 + 0.5;

  vec3 warmSky = vec3(0.32, 0.29, 0.26);
  vec3 warmBounce = vec3(0.16, 0.12, 0.10);
  vec3 ambient = mix(warmBounce, warmSky, hemi);

  // Ground contact darkening on lower surfaces
  float groundOcc = smoothstep(uFloorWorldY - 0.15, uFloorWorldY + 0.75, vWorldPos.y) * 0.24 + 0.76;

  // Specular controlled by roughness (glossy eyes/bell vs soft matte clay)
  vec3 H = normalize(keyDir + V);
  float shininess = mix(120.0, 18.0, clamp(vRoughness, 0.0, 1.0));
  float specPow = pow(max(dot(N, H), 0.0), shininess);
  float specStrength = mix(0.85, 0.07, clamp(vRoughness, 0.0, 1.0));

  // Crisp subtle Fresnel rim for silhouette separation
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
  float rimBack = max(dot(N, rimDir), 0.0) * 0.5 + 0.5;

  vec3 lit = baseColor * (
    ambient +
    keyLight * vec3(0.92, 0.87, 0.79) +
    fillWrap * vec3(0.14, 0.16, 0.20)
  );
  lit *= groundOcc;
  lit += vec3(1.0, 0.96, 0.90) * specPow * specStrength;
  lit += vec3(1.0, 0.93, 0.84) * fresnel * rimBack * 0.16;

  if (uWireTint > 0.5) {
    lit = mix(lit, vec3(0.08, 0.06, 0.05), 0.65);
  }

  // ACES Filmic Tone Mapping + Linear-to-sRGB Gamma
  lit = (lit * (2.51 * lit + 0.03)) / (lit * (2.43 * lit + 0.59) + 0.14);
  lit = pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2));
  outColor = vec4(lit, 1.0);
}
`;

const FLOOR_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
uniform mat4 uViewProj;
out vec3 vPos;
void main() {
  vPos = aPosition;
  gl_Position = uViewProj * vec4(aPosition, 1.0);
}
`;

const MAX_SCENE_SHADOWS = 10;

const FLOOR_FRAG = `#version 300 es
precision highp float;
in vec3 vPos;
uniform float uFloorY;
uniform vec2 uShadowCenter;
uniform float uShadowRadius;
uniform int uShadowCount;
uniform vec2 uShadowCenters[10];
uniform float uShadowRadii[10];
uniform float uFloorTheme; // 0.0 = light, 1.0 = dark, 2.0 = meadow
uniform float uFloorScrollZ;
uniform float uArenaScale;
out vec4 outColor;

void main() {
  float shadow = 0.0;
  float shadowIntensity = uFloorTheme > 1.5 ? 0.34 : (uFloorTheme > 0.5 ? 0.45 : 0.24);
  if (uShadowCount > 0) {
    for (int i = 0; i < 10; i++) {
      if (i >= uShadowCount) break;
      vec2 d = vPos.xz - uShadowCenters[i];
      float dist = length(d) / max(0.3, uShadowRadii[i]);
      shadow = max(shadow, exp(-dist * dist * 2.1) * shadowIntensity);
    }
  } else {
    vec2 d = vPos.xz - uShadowCenter;
    float dist = length(d) / max(0.3, uShadowRadius);
    shadow = exp(-dist * dist * 2.0) * shadowIntensity;
  }

  float ring = length(vPos.xz) / max(5.5, uArenaScale);
  float edgeFade = 1.0 - smoothstep(0.62, 1.0, ring);

  // Subtle turntable grid line every 0.5 units (scrolls along -Z when walking)
  vec2 gridUv = vPos.xz - vec2(0.0, uFloorScrollZ);
  vec2 grid = abs(fract(gridUv * 2.0 - 0.5) - 0.5) / fwidth(gridUv * 2.0);
  float line = 1.0 - min(min(grid.x, grid.y), 1.0);

  if (uFloorTheme > 1.5) {
    float meadowPatch = 1.0 - smoothstep(0.45, 0.96, ring);
    float turfWave = sin(vPos.x * 1.4) * cos(vPos.z * 1.3) * 0.5 + 0.5;
    vec3 grassBase = mix(vec3(0.24, 0.37, 0.22), vec3(0.30, 0.44, 0.26), turfWave);
    vec3 meadowShadowCol = vec3(0.08, 0.13, 0.08);
    vec3 gridCol = vec3(0.46, 0.62, 0.38);
    float gridAlpha = line * 0.045 * meadowPatch;
    vec3 col = mix(grassBase, gridCol, gridAlpha);
    col = mix(col, meadowShadowCol, shadow);
    outColor = vec4(col, meadowPatch * 0.92);
    return;
  }

  float gridAlpha = line * (uFloorTheme > 0.5 ? 0.045 : 0.06) * edgeFade;
  vec3 shadowCol = uFloorTheme > 0.5 ? vec3(0.04, 0.05, 0.06) : vec3(0.45, 0.36, 0.28);
  vec3 gridCol = uFloorTheme > 0.5 ? vec3(0.65, 0.72, 0.78) : vec3(0.55, 0.48, 0.40);
  float alpha = clamp(shadow + gridAlpha, 0.0, 0.65) * edgeFade;
  vec3 col = mix(gridCol, shadowCol, shadow / max(alpha, 0.001));
  outColor = vec4(col, alpha);
}
`;

const WIRE_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec4 aBoneIdx;
layout(location = 2) in vec4 aBoneWgt;
layout(location = 3) in vec3 aMouthRoundDelta;
layout(location = 4) in vec3 aMouthFlatDelta;
layout(location = 5) in vec4 aMouthChewVec;
uniform mat4 uViewProj;
uniform mat4 uModel;
uniform mat4 uBones[${MAX_BONES}];
uniform float uMouthRound;
uniform float uMouthChew;
uniform float uMouthWavePhase;
void main() {
  mat4 skinMat =
    uBones[int(aBoneIdx.x + 0.5)] * aBoneWgt.x +
    uBones[int(aBoneIdx.y + 0.5)] * aBoneWgt.y +
    uBones[int(aBoneIdx.z + 0.5)] * aBoneWgt.z +
    uBones[int(aBoneIdx.w + 0.5)] * aBoneWgt.w;
  float chewWave =
    sin(aMouthChewVec.w * 7.5 + uMouthWavePhase) * 0.62 +
    sin(aMouthChewVec.w * 11.2 - uMouthWavePhase * 1.4) * 0.28 +
    cos(uMouthWavePhase * 2.0) * 0.14 * (1.0 - aMouthChewVec.w * aMouthChewVec.w);
  vec3 morphedPos = aPosition
    + aMouthRoundDelta * uMouthRound
    + aMouthFlatDelta * uMouthChew
    + aMouthChewVec.xyz * (chewWave * uMouthChew);
  vec3 animPos = (skinMat * vec4(morphedPos, 1.0)).xyz;
  gl_Position = uViewProj * uModel * vec4(animPos, 1.0);
}
`;

const GIZMO_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
uniform mat4 uViewProj;
uniform mat4 uModel;
void main() {
  gl_Position = uViewProj * uModel * vec4(aPosition, 1.0);
}
`;

const GIZMO_FRAG = `#version 300 es
precision highp float;
uniform vec3 uColor;
out vec4 outColor;
void main() {
  outColor = vec4(uColor, 1.0);
}
`;

const FUR_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec4 aMeta; // uvT, acrossU, roughness, swayPhase
layout(location = 4) in vec4 aBoneIdx;
layout(location = 5) in vec4 aBoneWgt;
layout(location = 6) in float aHang;

uniform mat4 uViewProj;
uniform mat4 uModel;
uniform float uTime;
uniform float uSwayAmount;
uniform vec4 uFurDyn;
uniform vec2 uSleepFloor;
uniform vec3 uBodyCenter;
uniform mat4 uBones[${MAX_BONES}];

out vec3 vWorldPos;
out vec3 vNormal;
out vec3 vColor;
out vec4 vMeta;

void main() {
  vec3 wp = aPosition;
  float uvT = aMeta.x;
  float t2 = uvT * uvT;
  float phase = aMeta.w;
  float effHang = mix(0.16, 1.0, aHang);
  float dynW = t2 * effHang;

  wp.x += sin(uTime * 2.1 + phase) * t2 * uSwayAmount * (0.022 + 0.018 * aHang);
  wp.z += cos(uTime * 1.65 + phase * 1.27) * t2 * uSwayAmount * (0.018 + 0.014 * aHang);

  mat4 skinMat =
    uBones[int(aBoneIdx.x + 0.5)] * aBoneWgt.x +
    uBones[int(aBoneIdx.y + 0.5)] * aBoneWgt.y +
    uBones[int(aBoneIdx.z + 0.5)] * aBoneWgt.z +
    uBones[int(aBoneIdx.w + 0.5)] * aBoneWgt.w;
  wp = (skinMat * vec4(wp, 1.0)).xyz;
  vec3 wn = normalize(mat3(skinMat) * aNormal);

  vec3 bodyCenterWorld = (uBones[0] * vec4(uBodyCenter, 1.0)).xyz;
  wp += (mat3(uBones[0]) * uFurDyn.xyz) * dynW;

  vec2 radXZ = wp.xz - bodyCenterWorld.xz;
  float radLen = length(radXZ);
  if (radLen > 0.005) {
    wp.xz += (radXZ / radLen) * (uFurDyn.w * dynW);
  }

  float floorContactY = uSleepFloor.x + 0.012;
  float spreadWeight = uSleepFloor.y;
  float contactZone = floorContactY + 0.115 * spreadWeight;
  if (wp.y < contactZone && aHang > 0.25) {
    float press = contactZone - wp.y;
    float sideX = wp.x - bodyCenterWorld.x;
    float offZ = wp.z - bodyCenterWorld.z;
    float sideSign = abs(sideX) > 0.012 ? sign(sideX) : (sin(phase) >= 0.0 ? 1.0 : -1.0);
    vec2 outXZ = normalize(vec2(sideSign * max(abs(sideX), 0.16), offZ * 0.38));
    float spreadAmt = press * (1.25 + 0.45 * uvT) * mix(0.25, 1.0, aHang) * (0.35 + 0.65 * spreadWeight);
    wp.xz += outXZ * spreadAmt;
    float minFloor = floorContactY + 0.014 * (1.0 - uvT) + 0.005 * (0.5 + 0.5 * sin(phase));
    if (wp.y < minFloor) {
      wp.y = minFloor;
    }
    wn = normalize(mix(wn, vec3(outXZ.x * 0.4, 0.9, outXZ.y * 0.4), clamp(press * 4.5, 0.0, 0.72)));
  }

  wp = (uModel * vec4(wp, 1.0)).xyz;
  wn = normalize(mat3(uModel) * wn);
  vWorldPos = wp;
  vNormal = wn;
  vColor = aColor;
  vMeta = aMeta;
  gl_Position = uViewProj * vec4(wp, 1.0);
}
`;

const FUR_FRAG = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vNormal;
in vec3 vColor;
in vec4 vMeta;

uniform vec3 uCameraPos;
uniform float uTipLightness;

out vec4 outColor;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);

  float uvT = clamp(vMeta.x, 0.0, 1.0);
  float acrossU = vMeta.y;
  float roughness = clamp(vMeta.z, 0.0, 1.0);
  float phase = vMeta.w;

  // Cat matte ala patung: gelap di pangkal, dua alur di tiap gumpalan
  float rootAO = mix(0.50, 1.04 + uTipLightness * 0.25, smoothstep(0.0, 0.55, uvT));
  float groove = exp(-pow((abs(acrossU) - 0.34) / 0.13, 2.0)) * smoothstep(0.08, 0.4, uvT);
  float edge = 1.0 - 0.12 * pow(abs(acrossU), 4.0);

  vec3 baseColor = pow(clamp(vColor, 0.0, 1.0), vec3(2.2)) * rootAO * (1.0 - 0.28 * groove) * edge;

  vec3 keyDir = normalize(vec3(0.55, 0.85, 0.72));
  vec3 fillDir = normalize(vec3(-0.75, 0.15, 0.45));
  vec3 rimDir = normalize(vec3(-0.30, 0.45, -0.85));

  float keyWrap = clamp((dot(N, keyDir) + 0.35) / 1.35, 0.0, 1.0);
  float keyLight = pow(keyWrap, 1.3);
  float fillWrap = clamp(dot(N, fillDir) * 0.5 + 0.5, 0.0, 1.0);
  float hemi = N.y * 0.5 + 0.5;

  vec3 warmSky = vec3(0.32, 0.29, 0.26);
  vec3 warmBounce = vec3(0.16, 0.12, 0.10);
  vec3 ambient = mix(warmBounce, warmSky, hemi);
  float groundOcc = smoothstep(-1.15, -0.25, vWorldPos.y) * 0.22 + 0.78;

  vec3 H = normalize(keyDir + V);
  float shininess = mix(90.0, 16.0, roughness);
  float specPow = pow(max(dot(N, H), 0.0), shininess);
  float specStrength = mix(0.35, 0.06, roughness);

  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
  float rimBack = max(dot(N, rimDir), 0.0) * 0.5 + 0.5;

  vec3 lit = baseColor * (
    ambient +
    keyLight * vec3(0.92, 0.87, 0.79) +
    fillWrap * vec3(0.14, 0.16, 0.20)
  );
  lit *= groundOcc;
  lit += vec3(1.0, 0.96, 0.90) * specPow * specStrength;
  lit += vec3(1.0, 0.93, 0.84) * fresnel * rimBack * 0.06;

  lit = (lit * (2.51 * lit + 0.03)) / (lit * (2.43 * lit + 0.59) + 0.14);
  lit = pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2));
  outColor = vec4(lit, 1.0);
}
`;

const FUR_WIRE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 3) in vec4 aMeta;
layout(location = 4) in vec4 aBoneIdx;
layout(location = 5) in vec4 aBoneWgt;
layout(location = 6) in float aHang;

uniform mat4 uViewProj;
uniform mat4 uModel;
uniform float uTime;
uniform float uSwayAmount;
uniform vec4 uFurDyn;
uniform vec2 uSleepFloor;
uniform vec3 uBodyCenter;
uniform mat4 uBones[${MAX_BONES}];

void main() {
  vec3 wp = aPosition;
  float uvT = aMeta.x;
  float t2 = uvT * uvT;
  float phase = aMeta.w;
  float effHang = mix(0.16, 1.0, aHang);
  float dynW = t2 * effHang;

  wp.x += sin(uTime * 2.1 + phase) * t2 * uSwayAmount * (0.022 + 0.018 * aHang);
  wp.z += cos(uTime * 1.65 + phase * 1.27) * t2 * uSwayAmount * (0.018 + 0.014 * aHang);

  mat4 skinMat =
    uBones[int(aBoneIdx.x + 0.5)] * aBoneWgt.x +
    uBones[int(aBoneIdx.y + 0.5)] * aBoneWgt.y +
    uBones[int(aBoneIdx.z + 0.5)] * aBoneWgt.z +
    uBones[int(aBoneIdx.w + 0.5)] * aBoneWgt.w;
  vec3 wn = normalize(mat3(skinMat) * aNormal);
  wp = (skinMat * vec4(wp, 1.0)).xyz;

  vec3 bodyCenterWorld = (uBones[0] * vec4(uBodyCenter, 1.0)).xyz;
  wp += (mat3(uBones[0]) * uFurDyn.xyz) * dynW;

  vec2 radXZ = wp.xz - bodyCenterWorld.xz;
  float radLen = length(radXZ);
  if (radLen > 0.005) {
    wp.xz += (radXZ / radLen) * (uFurDyn.w * dynW);
  }

  float floorContactY = uSleepFloor.x + 0.012;
  float spreadWeight = uSleepFloor.y;
  float contactZone = floorContactY + 0.115 * spreadWeight;
  if (wp.y < contactZone && aHang > 0.25) {
    float press = contactZone - wp.y;
    float sideX = wp.x - bodyCenterWorld.x;
    float offZ = wp.z - bodyCenterWorld.z;
    float sideSign = abs(sideX) > 0.012 ? sign(sideX) : (sin(phase) >= 0.0 ? 1.0 : -1.0);
    vec2 outXZ = normalize(vec2(sideSign * max(abs(sideX), 0.16), offZ * 0.38));
    float spreadAmt = press * (1.25 + 0.45 * uvT) * mix(0.25, 1.0, aHang) * (0.35 + 0.65 * spreadWeight);
    wp.xz += outXZ * spreadAmt;
    float minFloor = floorContactY + 0.014 * (1.0 - uvT) + 0.005 * (0.5 + 0.5 * sin(phase));
    if (wp.y < minFloor) {
      wp.y = minFloor;
    }
    wn = normalize(mix(wn, vec3(outXZ.x * 0.4, 0.9, outXZ.y * 0.4), clamp(press * 4.5, 0.0, 0.72)));
  }

  wp = (uModel * vec4(wp, 1.0)).xyz;
  wn = normalize(mat3(uModel) * wn);
  gl_Position = uViewProj * vec4(wp + wn * 0.0018, 1.0);
}
`;

interface MeshBuffers {
  vao: WebGLVertexArrayObject;
  posVbo: WebGLBuffer;
  normVbo: WebGLBuffer;
  colVbo: WebGLBuffer;
  roughVbo: WebGLBuffer;
  boneIdxVbo: WebGLBuffer;
  boneWgtVbo: WebGLBuffer;
  mouthRoundVbo: WebGLBuffer;
  mouthFlatVbo: WebGLBuffer;
  mouthChewVbo: WebGLBuffer;
  wireVbo: WebGLBuffer;
  wireBoneIdxVbo: WebGLBuffer;
  wireBoneWgtVbo: WebGLBuffer;
  wireMouthRoundVbo: WebGLBuffer;
  wireMouthFlatVbo: WebGLBuffer;
  wireMouthChewVbo: WebGLBuffer;
  wireVao: WebGLVertexArrayObject;
  vertexCount: number;
  wireVertexCount: number;
}

interface FurBuffers {
  vao: WebGLVertexArrayObject;
  wireVao: WebGLVertexArrayObject;
  posVbo: WebGLBuffer;
  normVbo: WebGLBuffer;
  colVbo: WebGLBuffer;
  metaVbo: WebGLBuffer;
  boneIdxVbo: WebGLBuffer;
  boneWgtVbo: WebGLBuffer;
  hangVbo: WebGLBuffer;
  ibo: WebGLBuffer;
  wireIbo: WebGLBuffer;
  indexCount: number;
  wireIndexCount: number;
  tipLightness: number;
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`WebGL2 shader compile error: ${info}`);
  }
  return sh;
}

function createProgram(gl: WebGL2RenderingContext, vert: string, frag: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vert);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, frag);
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(`WebGL2 link error: ${gl.getProgramInfoLog(prog)}`);
  }
  return prog;
}

export class WebGL2AnimalRenderer {
  private gl: WebGL2RenderingContext;
  private clayProg: WebGLProgram;
  private wireProg: WebGLProgram;
  private furProg: WebGLProgram;
  private furWireProg: WebGLProgram;
  private floorProg: WebGLProgram;
  private gizmoProg: WebGLProgram;
  private sdfBuf: MeshBuffers;
  private accBuf: MeshBuffers;
  private furBuf: FurBuffers;
  private furSwayAmount = 0.35;
  private floorVao: WebGLVertexArrayObject;
  private gizmoVao: WebGLVertexArrayObject;
  private gizmoVertCount = 0;
  private identityBones: Float32Array;

  private floorY = -1.0;
  private shadowCenter: [number, number] = [0, 0];
  private shadowRadius = 1.25;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      throw new Error('WebGL2 is not supported in this browser.');
    }
    this.gl = gl;

    this.clayProg = createProgram(gl, CLAY_VERT, CLAY_FRAG);
    this.wireProg = createProgram(gl, WIRE_VERT, GIZMO_FRAG);
    this.furProg = createProgram(gl, FUR_VERT, FUR_FRAG);
    this.furWireProg = createProgram(gl, FUR_WIRE_VERT, GIZMO_FRAG);
    this.floorProg = createProgram(gl, FLOOR_VERT, FLOOR_FRAG);
    this.gizmoProg = createProgram(gl, GIZMO_VERT, GIZMO_FRAG);

    this.identityBones = new Float32Array(MAX_BONES * 16);
    const idMat = mat4Identity();
    for (let b = 0; b < MAX_BONES; b++) {
      this.identityBones.set(idMat, b * 16);
    }

    this.sdfBuf = this.createMeshBuffers();
    this.accBuf = this.createMeshBuffers();
    this.furBuf = this.createFurBuffers();
    this.floorVao = this.createFloorVao();
    this.gizmoVao = this.createGizmoVao();

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  private createMeshBuffers(): MeshBuffers {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    const posVbo = gl.createBuffer()!;
    const normVbo = gl.createBuffer()!;
    const colVbo = gl.createBuffer()!;
    const roughVbo = gl.createBuffer()!;
    const boneIdxVbo = gl.createBuffer()!;
    const boneWgtVbo = gl.createBuffer()!;
    const mouthRoundVbo = gl.createBuffer()!;
    const mouthFlatVbo = gl.createBuffer()!;
    const mouthChewVbo = gl.createBuffer()!;
    const wireVbo = gl.createBuffer()!;
    const wireBoneIdxVbo = gl.createBuffer()!;
    const wireBoneWgtVbo = gl.createBuffer()!;
    const wireMouthRoundVbo = gl.createBuffer()!;
    const wireMouthFlatVbo = gl.createBuffer()!;
    const wireMouthChewVbo = gl.createBuffer()!;
    const wireVao = gl.createVertexArray()!;

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, posVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, normVbo);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, colVbo);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, roughVbo);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, boneIdxVbo);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, boneWgtVbo);
    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mouthRoundVbo);
    gl.enableVertexAttribArray(6);
    gl.vertexAttribPointer(6, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mouthFlatVbo);
    gl.enableVertexAttribArray(7);
    gl.vertexAttribPointer(7, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mouthChewVbo);
    gl.enableVertexAttribArray(8);
    gl.vertexAttribPointer(8, 4, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(wireVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, wireVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, wireBoneIdxVbo);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, wireBoneWgtVbo);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, wireMouthRoundVbo);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, wireMouthFlatVbo);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, wireMouthChewVbo);
    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(null);
    return {
      vao,
      posVbo,
      normVbo,
      colVbo,
      roughVbo,
      boneIdxVbo,
      boneWgtVbo,
      mouthRoundVbo,
      mouthFlatVbo,
      mouthChewVbo,
      wireVbo,
      wireBoneIdxVbo,
      wireBoneWgtVbo,
      wireMouthRoundVbo,
      wireMouthFlatVbo,
      wireMouthChewVbo,
      wireVao,
      vertexCount: 0,
      wireVertexCount: 0,
    };
  }

  private createFurBuffers(): FurBuffers {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    const wireVao = gl.createVertexArray()!;

    const posVbo = gl.createBuffer()!;
    const normVbo = gl.createBuffer()!;
    const colVbo = gl.createBuffer()!;
    const metaVbo = gl.createBuffer()!;
    const boneIdxVbo = gl.createBuffer()!;
    const boneWgtVbo = gl.createBuffer()!;
    const hangVbo = gl.createBuffer()!;
    const ibo = gl.createBuffer()!;
    const wireIbo = gl.createBuffer()!;

    const bindCommonAttributes = (targetVao: WebGLVertexArrayObject, includeColor: boolean) => {
      gl.bindVertexArray(targetVao);

      gl.bindBuffer(gl.ARRAY_BUFFER, posVbo);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, normVbo);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

      if (includeColor) {
        gl.bindBuffer(gl.ARRAY_BUFFER, colVbo);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, metaVbo);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, boneIdxVbo);
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, boneWgtVbo);
      gl.enableVertexAttribArray(5);
      gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, hangVbo);
      gl.enableVertexAttribArray(6);
      gl.vertexAttribPointer(6, 1, gl.FLOAT, false, 0, 0);
    };

    bindCommonAttributes(vao, true);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);

    bindCommonAttributes(wireVao, false);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireIbo);

    gl.bindVertexArray(null);
    return {
      vao,
      wireVao,
      posVbo,
      normVbo,
      colVbo,
      metaVbo,
      boneIdxVbo,
      boneWgtVbo,
      hangVbo,
      ibo,
      wireIbo,
      indexCount: 0,
      wireIndexCount: 0,
      tipLightness: 0.25,
    };
  }

  private createFloorVao(): WebGLVertexArrayObject {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    const vbo = gl.createBuffer()!;
    const size = 6.0;
    const verts = new Float32Array([
      -size, 0, -size,
      -size, 0, size,
      size, 0, size,
      -size, 0, -size,
      size, 0, size,
      size, 0, -size,
    ]);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return vao;
  }

  private createGizmoVao(): WebGLVertexArrayObject {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    const vbo = gl.createBuffer()!;
    const lines: number[] = [];
    const segs = 28;
    const rad = 0.14;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      lines.push(Math.cos(a0) * rad, 0.01, Math.sin(a0) * rad);
      lines.push(Math.cos(a1) * rad, 0.01, Math.sin(a1) * rad);
    }
    // Normal pin pointing along +Y
    lines.push(0, 0, 0, 0, 0.28, 0);
    this.gizmoVertCount = lines.length / 3;

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lines), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return vao;
  }

  private uploadMeshBuffer(buf: MeshBuffers, mesh: GeneratedMesh, buildWire: boolean) {
    const gl = this.gl;
    buf.vertexCount = mesh.vertexCount;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.posVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, buf.normVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, buf.colVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.colors, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, buf.roughVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.roughness, gl.DYNAMIC_DRAW);

    const boneIdx =
      mesh.boneIndices && mesh.boneIndices.length === mesh.vertexCount * 4
        ? mesh.boneIndices
        : new Float32Array(mesh.vertexCount * 4);
    let boneWgt = mesh.boneWeights;
    if (!boneWgt || boneWgt.length !== mesh.vertexCount * 4) {
      boneWgt = new Float32Array(mesh.vertexCount * 4);
      for (let i = 0; i < mesh.vertexCount; i++) boneWgt[i * 4] = 1;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.boneIdxVbo);
    gl.bufferData(gl.ARRAY_BUFFER, boneIdx, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.boneWgtVbo);
    gl.bufferData(gl.ARRAY_BUFFER, boneWgt, gl.DYNAMIC_DRAW);

    const mRound =
      mesh.mouthRoundDelta && mesh.mouthRoundDelta.length === mesh.vertexCount * 3
        ? mesh.mouthRoundDelta
        : new Float32Array(mesh.vertexCount * 3);
    const mFlat =
      mesh.mouthFlatDelta && mesh.mouthFlatDelta.length === mesh.vertexCount * 3
        ? mesh.mouthFlatDelta
        : new Float32Array(mesh.vertexCount * 3);
    const mChew =
      mesh.mouthChewVec && mesh.mouthChewVec.length === mesh.vertexCount * 4
        ? mesh.mouthChewVec
        : new Float32Array(mesh.vertexCount * 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.mouthRoundVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mRound, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.mouthFlatVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mFlat, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.mouthChewVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mChew, gl.DYNAMIC_DRAW);

    if (buildWire && mesh.vertexCount > 0) {
      if (mesh.wirePositions && mesh.wirePositions.length > 0) {
        buf.wireVertexCount = mesh.wirePositions.length / 3;
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireVbo);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.wirePositions, gl.DYNAMIC_DRAW);

        const wIdx =
          mesh.wireBoneIndices &&
          mesh.wireBoneIndices.length === buf.wireVertexCount * 4
            ? mesh.wireBoneIndices
            : new Float32Array(buf.wireVertexCount * 4);
        let wWgt = mesh.wireBoneWeights;
        if (!wWgt || wWgt.length !== buf.wireVertexCount * 4) {
          wWgt = new Float32Array(buf.wireVertexCount * 4);
          for (let i = 0; i < buf.wireVertexCount; i++) wWgt[i * 4] = 1;
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireBoneIdxVbo);
        gl.bufferData(gl.ARRAY_BUFFER, wIdx, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireBoneWgtVbo);
        gl.bufferData(gl.ARRAY_BUFFER, wWgt, gl.DYNAMIC_DRAW);

        const wMRound =
          mesh.wireMouthRoundDelta &&
          mesh.wireMouthRoundDelta.length === buf.wireVertexCount * 3
            ? mesh.wireMouthRoundDelta
            : new Float32Array(buf.wireVertexCount * 3);
        const wMFlat =
          mesh.wireMouthFlatDelta &&
          mesh.wireMouthFlatDelta.length === buf.wireVertexCount * 3
            ? mesh.wireMouthFlatDelta
            : new Float32Array(buf.wireVertexCount * 3);
        const wMChew =
          mesh.wireMouthChewVec &&
          mesh.wireMouthChewVec.length === buf.wireVertexCount * 4
            ? mesh.wireMouthChewVec
            : new Float32Array(buf.wireVertexCount * 4);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireMouthRoundVbo);
        gl.bufferData(gl.ARRAY_BUFFER, wMRound, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireMouthFlatVbo);
        gl.bufferData(gl.ARRAY_BUFFER, wMFlat, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireMouthChewVbo);
        gl.bufferData(gl.ARRAY_BUFFER, wMChew, gl.DYNAMIC_DRAW);
      } else {
        const w = new Float32Array(mesh.vertexCount * 6);
        const wIdx = new Float32Array(mesh.vertexCount * 8);
        const wWgt = new Float32Array(mesh.vertexCount * 8);
        const p = mesh.positions;
        const n = mesh.normals;
        let o = 0;
        let bo = 0;
        const pushOffset = (idx: number) => {
          const k = idx * 3;
          w[o++] = p[k] + n[k] * 0.0025;
          w[o++] = p[k + 1] + n[k + 1] * 0.0025;
          w[o++] = p[k + 2] + n[k + 2] * 0.0025;
          const bk = idx * 4;
          wIdx[bo] = boneIdx[bk];
          wIdx[bo + 1] = boneIdx[bk + 1];
          wIdx[bo + 2] = boneIdx[bk + 2];
          wIdx[bo + 3] = boneIdx[bk + 3];
          wWgt[bo] = boneWgt![bk];
          wWgt[bo + 1] = boneWgt![bk + 1];
          wWgt[bo + 2] = boneWgt![bk + 2];
          wWgt[bo + 3] = boneWgt![bk + 3];
          bo += 4;
        };
        for (let i = 0; i < mesh.vertexCount; i += 3) {
          pushOffset(i);
          pushOffset(i + 1);
          pushOffset(i + 1);
          pushOffset(i + 2);
          pushOffset(i + 2);
          pushOffset(i);
        }
        buf.wireVertexCount = mesh.vertexCount * 2;
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireVbo);
        gl.bufferData(gl.ARRAY_BUFFER, w, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireBoneIdxVbo);
        gl.bufferData(gl.ARRAY_BUFFER, wIdx, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireBoneWgtVbo);
        gl.bufferData(gl.ARRAY_BUFFER, wWgt, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireMouthRoundVbo);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(buf.wireVertexCount * 3), gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireMouthFlatVbo);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(buf.wireVertexCount * 3), gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireMouthChewVbo);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(buf.wireVertexCount * 4), gl.DYNAMIC_DRAW);
      }
    } else {
      buf.wireVertexCount = 0;
    }
  }

  public updateMeshes(sdfMesh: GeneratedMesh, accMesh: GeneratedMesh, buildWire: boolean) {
    this.uploadMeshBuffer(this.sdfBuf, sdfMesh, buildWire);
    this.uploadMeshBuffer(this.accBuf, accMesh, buildWire);

    let minY = Infinity;
    let minX = Infinity, maxX = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    const scan = (m: GeneratedMesh) => {
      for (let i = 0; i < m.positions.length; i += 3) {
        const x = m.positions[i];
        const y = m.positions[i + 1];
        const z = m.positions[i + 2];
        if (y < minY) minY = y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
    };
    scan(sdfMesh);
    scan(accMesh);

    if (Number.isFinite(minY)) {
      this.floorY = minY - 0.02;
      this.shadowCenter = [(minX + maxX) * 0.5, (minZ + maxZ) * 0.5];
      this.shadowRadius = Math.max(0.8, Math.hypot(maxX - minX, maxZ - minZ) * 0.42);
    }
  }

  public updateFurInstances(fur: FurMeshBuffers, swayAmount: number) {
    const gl = this.gl;
    this.furBuf.indexCount = fur.indices.length;
    this.furBuf.wireIndexCount = fur.wireIndices.length;
    this.furBuf.tipLightness = fur.tipLightness;
    this.furSwayAmount = swayAmount;
    if (fur.vertexCount === 0 || fur.indices.length === 0) return;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.posVbo);
    gl.bufferData(gl.ARRAY_BUFFER, fur.positions, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.normVbo);
    gl.bufferData(gl.ARRAY_BUFFER, fur.normals, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.colVbo);
    gl.bufferData(gl.ARRAY_BUFFER, fur.colors, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.metaVbo);
    gl.bufferData(gl.ARRAY_BUFFER, fur.meta, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.boneIdxVbo);
    gl.bufferData(gl.ARRAY_BUFFER, fur.boneIndices, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.boneWgtVbo);
    gl.bufferData(gl.ARRAY_BUFFER, fur.boneWeights, gl.DYNAMIC_DRAW);

    const hangData =
      fur.hangWeights && fur.hangWeights.length === fur.vertexCount
        ? fur.hangWeights
        : new Float32Array(fur.vertexCount);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.hangVbo);
    gl.bufferData(gl.ARRAY_BUFFER, hangData, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.furBuf.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, fur.indices, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.furBuf.wireIbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, fur.wireIndices, gl.DYNAMIC_DRAW);
  }

  public updateFurHighlights(fur: FurMeshBuffers, highlightedIds: Set<string>) {
    if (fur.vertexCount === 0 || fur.indices.length === 0) return;
    const gl = this.gl;
    const ranges = fur.strokeVertexRanges;
    if (!ranges || ranges.length === 0 || highlightedIds.size === 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.colVbo);
      gl.bufferData(gl.ARRAY_BUFFER, fur.colors, gl.DYNAMIC_DRAW);
      return;
    }

    let matched = false;
    for (let i = 0; i < ranges.length; i++) {
      if (highlightedIds.has(ranges[i].id)) {
        matched = true;
        break;
      }
    }
    if (!matched) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.colVbo);
      gl.bufferData(gl.ARRAY_BUFFER, fur.colors, gl.DYNAMIC_DRAW);
      return;
    }

    const buf = new Float32Array(fur.colors);
    for (let rIdx = 0; rIdx < ranges.length; rIdx++) {
      const { id, start, count } = ranges[rIdx];
      if (!highlightedIds.has(id)) continue;
      const end = Math.min(fur.vertexCount, start + count);
      for (let v = start; v < end; v++) {
        const off = v * 3;
        const r = buf[off];
        const g = buf[off + 1];
        const b = buf[off + 2];
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        // Emas terang untuk bulu gelap/cokelat, sian cerah untuk bulu putih/krem
        const tr = luma > 0.72 ? 0.20 : 1.0;
        const tg = luma > 0.72 ? 0.88 : 0.94;
        const tb = luma > 0.72 ? 1.0 : 0.34;
        const blend = 0.74;
        buf[off] = r + (tr - r) * blend;
        buf[off + 1] = g + (tg - g) * blend;
        buf[off + 2] = b + (tb - b) * blend;
      }
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.colVbo);
    gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW);
  }

  public render(params: {
    width: number;
    height: number;
    yaw: number;
    pitch: number;
    distance: number;
    target: Vec3;
    shading: ShadingMode;
    studioDark: boolean;
    spots: CompiledSpot[];
    stripes: CompiledStripes;
    selectedAnchor: { pos: Vec3; normal: Vec3 } | null;
    timeSec?: number;
    boneMatrices?: Float32Array;
    floorScrollZ?: number;
    mouthRound?: number;
    mouthChew?: number;
    mouthWavePhase?: number;
    furDyn?: [number, number, number, number];
    sleepFloorSpread?: number;
    bodyCenter?: Vec3;
  }): { viewProj: Float32Array; invViewProj: Float32Array } {
    const gl = this.gl;
    const {
      width,
      height,
      yaw,
      pitch,
      distance,
      target,
      shading,
      studioDark,
      spots,
      stripes,
      selectedAnchor,
    } = params;
    const bones = params.boneMatrices ?? this.identityBones;
    const mouthRound = params.mouthRound ?? 0;
    const mouthChew = params.mouthChew ?? 0;
    const mouthWavePhase = params.mouthWavePhase ?? 0;
    const furDyn = params.furDyn ?? [0, 0, 0, 0];
    const sleepFloorSpread = params.sleepFloorSpread ?? 0;
    const bodyCenter = params.bodyCenter ?? [this.shadowCenter[0], -0.08, this.shadowCenter[1]];

    gl.viewport(0, 0, width, height);
    if (studioDark) {
      gl.clearColor(0.188, 0.216, 0.247, 1.0);
    } else {
      gl.clearColor(0.937, 0.898, 0.831, 1.0);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const cosP = Math.cos(pitch);
    const camPos: Vec3 = [
      target[0] + distance * cosP * Math.sin(yaw),
      target[1] + distance * Math.sin(pitch),
      target[2] + distance * cosP * Math.cos(yaw),
    ];

    const aspect = width / Math.max(1, height);
    const proj = mat4Perspective((38 * Math.PI) / 180, aspect, 0.1, 60.0);
    const view = mat4LookAt(camPos, target, [0, 1, 0]);
    const viewProj = mat4Multiply(proj, view);
    const invViewProj = mat4Invert(viewProj);

    // 1. Render Animal SDF & Accessory Meshes
    if (shading !== 'wireframe') {
      gl.useProgram(this.clayProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.clayProg, 'uViewProj'), false, viewProj);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.clayProg, 'uModel'), false, mat4Identity());
      gl.uniformMatrix4fv(gl.getUniformLocation(this.clayProg, 'uBones'), false, bones);
      gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uMouthRound'), mouthRound);
      gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uMouthChew'), mouthChew);
      gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uMouthWavePhase'), mouthWavePhase);
      gl.uniform3fv(gl.getUniformLocation(this.clayProg, 'uCameraPos'), camPos);
      gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uWireTint'), 0.0);
      gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uFloorWorldY'), -1.0);

      // Pattern uniforms
      const count = Math.min(spots.length, MAX_SPOTS);
      gl.uniform1i(gl.getUniformLocation(this.clayProg, 'uSpotCount'), count);
      if (count > 0) {
        const flatMats = new Float32Array(count * 16);
        const flatCols = new Float32Array(count * 3);
        const flatSoft = new Float32Array(count);
        for (let i = 0; i < count; i++) {
          flatMats.set(spots[i].invMatrix, i * 16);
          flatCols.set(spots[i].color, i * 3);
          flatSoft[i] = spots[i].softness;
        }
        gl.uniformMatrix4fv(gl.getUniformLocation(this.clayProg, 'uSpotInvMats'), false, flatMats);
        gl.uniform3fv(gl.getUniformLocation(this.clayProg, 'uSpotColors'), flatCols);
        gl.uniform1fv(gl.getUniformLocation(this.clayProg, 'uSpotSoftness'), flatSoft);
      }

      gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uStripesEnabled'), stripes.enabled ? 1.0 : 0.0);
      gl.uniform3fv(gl.getUniformLocation(this.clayProg, 'uStripeColor'), stripes.color);
      gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uStripeFreq'), stripes.frequency);
      gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uStripeContrast'), stripes.contrast);
      gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uStripeAngle'), stripes.angle);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.clayProg, 'uBodyInvMat'), false, stripes.invBodyMatrix);

      if (this.sdfBuf.vertexCount > 0) {
        gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uAllowPatterns'), 1.0);
        gl.bindVertexArray(this.sdfBuf.vao);
        gl.drawArrays(gl.TRIANGLES, 0, this.sdfBuf.vertexCount);
      }

      if (this.accBuf.vertexCount > 0) {
        gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uAllowPatterns'), 0.0);
        gl.bindVertexArray(this.accBuf.vao);
        gl.drawArrays(gl.TRIANGLES, 0, this.accBuf.vertexCount);
      }

      // 1b. Render Procedural Brush-Stroke 3D Fur Coat
      if (this.furBuf.indexCount > 0) {
        gl.useProgram(this.furProg);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.furProg, 'uViewProj'), false, viewProj);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.furProg, 'uModel'), false, mat4Identity());
        gl.uniformMatrix4fv(gl.getUniformLocation(this.furProg, 'uBones'), false, bones);
        gl.uniform3fv(gl.getUniformLocation(this.furProg, 'uCameraPos'), camPos);
        gl.uniform1f(gl.getUniformLocation(this.furProg, 'uTime'), params.timeSec ?? 0);
        gl.uniform1f(gl.getUniformLocation(this.furProg, 'uSwayAmount'), this.furSwayAmount);
        gl.uniform4fv(gl.getUniformLocation(this.furProg, 'uFurDyn'), furDyn);
        gl.uniform2f(gl.getUniformLocation(this.furProg, 'uSleepFloor'), this.floorY, sleepFloorSpread);
        gl.uniform3fv(gl.getUniformLocation(this.furProg, 'uBodyCenter'), bodyCenter);
        gl.uniform1f(gl.getUniformLocation(this.furProg, 'uTipLightness'), this.furBuf.tipLightness);
        gl.bindVertexArray(this.furBuf.vao);
        gl.drawElements(
          gl.TRIANGLES,
          this.furBuf.indexCount,
          gl.UNSIGNED_INT,
          0
        );
      }
    }

    // 2. Render Wireframe overlay if requested
    if (shading === 'wireframe' || shading === 'clayWire') {
      gl.useProgram(this.wireProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.wireProg, 'uViewProj'), false, viewProj);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.wireProg, 'uModel'), false, mat4Identity());
      gl.uniformMatrix4fv(gl.getUniformLocation(this.wireProg, 'uBones'), false, bones);
      gl.uniform1f(gl.getUniformLocation(this.wireProg, 'uMouthRound'), mouthRound);
      gl.uniform1f(gl.getUniformLocation(this.wireProg, 'uMouthChew'), mouthChew);
      gl.uniform1f(gl.getUniformLocation(this.wireProg, 'uMouthWavePhase'), mouthWavePhase);
      gl.uniform3fv(gl.getUniformLocation(this.wireProg, 'uColor'), [0.35, 0.27, 0.22]);

      if (this.sdfBuf.wireVertexCount > 0) {
        gl.bindVertexArray(this.sdfBuf.wireVao);
        gl.drawArrays(gl.LINES, 0, this.sdfBuf.wireVertexCount);
      }
      if (this.accBuf.wireVertexCount > 0) {
        gl.bindVertexArray(this.accBuf.wireVao);
        gl.drawArrays(gl.LINES, 0, this.accBuf.wireVertexCount);
      }
      if (this.furBuf.wireIndexCount > 0) {
        gl.useProgram(this.furWireProg);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.furWireProg, 'uViewProj'), false, viewProj);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.furWireProg, 'uModel'), false, mat4Identity());
        gl.uniformMatrix4fv(gl.getUniformLocation(this.furWireProg, 'uBones'), false, bones);
        gl.uniform1f(gl.getUniformLocation(this.furWireProg, 'uTime'), params.timeSec ?? 0);
        gl.uniform1f(gl.getUniformLocation(this.furWireProg, 'uSwayAmount'), this.furSwayAmount);
        gl.uniform4fv(gl.getUniformLocation(this.furWireProg, 'uFurDyn'), furDyn);
        gl.uniform2f(gl.getUniformLocation(this.furWireProg, 'uSleepFloor'), this.floorY, sleepFloorSpread);
        gl.uniform3fv(gl.getUniformLocation(this.furWireProg, 'uBodyCenter'), bodyCenter);
        gl.uniform3fv(gl.getUniformLocation(this.furWireProg, 'uColor'), [0.35, 0.27, 0.22]);
        gl.bindVertexArray(this.furBuf.wireVao);
        gl.drawElements(
          gl.LINES,
          this.furBuf.wireIndexCount,
          gl.UNSIGNED_INT,
          0
        );
      }
    }

    // 3. Render Studio Floor Contact Shadow (depth write off so no hard clipping)
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(this.floorProg);
    const floorMat = mat4FromTRS([0, this.floorY, 0], [0, 0, 0], [1, 1, 1]);
    const floorVP = mat4Multiply(viewProj, floorMat);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.floorProg, 'uViewProj'), false, floorVP);
    gl.uniform1f(gl.getUniformLocation(this.floorProg, 'uFloorY'), this.floorY);
    gl.uniform2fv(gl.getUniformLocation(this.floorProg, 'uShadowCenter'), this.shadowCenter);
    gl.uniform1f(gl.getUniformLocation(this.floorProg, 'uShadowRadius'), this.shadowRadius);
    gl.uniform1i(gl.getUniformLocation(this.floorProg, 'uShadowCount'), 0);
    gl.uniform1f(gl.getUniformLocation(this.floorProg, 'uFloorTheme'), studioDark ? 1.0 : 0.0);
    gl.uniform1f(gl.getUniformLocation(this.floorProg, 'uFloorScrollZ'), params.floorScrollZ ?? 0);
    gl.uniform1f(gl.getUniformLocation(this.floorProg, 'uArenaScale'), 5.5);
    gl.bindVertexArray(this.floorVao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);

    // 4. Render Selected Placer Surface Anchor Pin
    if (selectedAnchor) {
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(this.gizmoProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.gizmoProg, 'uViewProj'), false, viewProj);
      const pinMat = mat4FromTRS(selectedAnchor.pos, [0, 0, 0], [1, 1, 1]);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.gizmoProg, 'uModel'), false, pinMat);
      gl.uniform3fv(gl.getUniformLocation(this.gizmoProg, 'uColor'), [0.9, 0.44, 0.16]);
      gl.bindVertexArray(this.gizmoVao);
      gl.drawArrays(gl.LINES, 0, this.gizmoVertCount);
      gl.enable(gl.DEPTH_TEST);
    }

    gl.bindVertexArray(null);
    return { viewProj, invViewProj };
  }

  public dispose() {
    const gl = this.gl;
    gl.deleteProgram(this.clayProg);
    gl.deleteProgram(this.wireProg);
    gl.deleteProgram(this.furProg);
    gl.deleteProgram(this.furWireProg);
    gl.deleteProgram(this.floorProg);
    gl.deleteProgram(this.gizmoProg);
  }
}

export interface SceneActorDrawCall {
  id: string;
  worldX: number;
  worldZ: number;
  yawDeg: number;
  scale: number;
  spots: CompiledSpot[];
  stripes: CompiledStripes;
  boneMatrices: Float32Array;
  mouthRound: number;
  mouthChew: number;
  mouthWavePhase: number;
  furDyn: [number, number, number, number];
  sleepFloorSpread: number;
  bodyCenter: Vec3;
  selected?: boolean;
}

interface SceneActorGpuEntry {
  sdfBuf: MeshBuffers;
  accBuf: MeshBuffers;
  furBuf: FurBuffers;
  furSwayAmount: number;
  localMinY: number;
  shadowRadius: number;
}

/**
 * Multi-animal WebGL2 renderer for WhimsyScene dioramas.
 * Caches GPU buffers per actor and renders all actors on a shared y=0 ground plane.
 */
export class WebGL2SceneRenderer {
  private gl: WebGL2RenderingContext;
  private clayProg: WebGLProgram;
  private wireProg: WebGLProgram;
  private furProg: WebGLProgram;
  private furWireProg: WebGLProgram;
  private floorProg: WebGLProgram;
  private gizmoProg: WebGLProgram;
  private floorVao: WebGLVertexArrayObject;
  private ringVao: WebGLVertexArrayObject;
  private ringVertCount = 0;
  private actors = new Map<string, SceneActorGpuEntry>();

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      throw new Error('WebGL2 is not supported in this browser.');
    }
    this.gl = gl;

    this.clayProg = createProgram(gl, CLAY_VERT, CLAY_FRAG);
    this.wireProg = createProgram(gl, WIRE_VERT, GIZMO_FRAG);
    this.furProg = createProgram(gl, FUR_VERT, FUR_FRAG);
    this.furWireProg = createProgram(gl, FUR_WIRE_VERT, GIZMO_FRAG);
    this.floorProg = createProgram(gl, FLOOR_VERT, FLOOR_FRAG);
    this.gizmoProg = createProgram(gl, GIZMO_VERT, GIZMO_FRAG);

    this.floorVao = this.createLargeFloorVao();
    this.ringVao = this.createSelectionRingVao();

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  private createLargeFloorVao(): WebGLVertexArrayObject {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    const vbo = gl.createBuffer()!;
    const size = 16.0;
    const verts = new Float32Array([
      -size, 0, -size,
      -size, 0, size,
      size, 0, size,
      -size, 0, -size,
      size, 0, size,
      size, 0, -size,
    ]);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return vao;
  }

  private createSelectionRingVao(): WebGLVertexArrayObject {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    const vbo = gl.createBuffer()!;
    const lines: number[] = [];
    const segs = 40;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      lines.push(Math.cos(a0), 0.015, Math.sin(a0));
      lines.push(Math.cos(a1), 0.015, Math.sin(a1));
    }
    // Forward direction arrow along +Z
    lines.push(0, 0.015, 0.85, 0, 0.015, 1.32);
    lines.push(0, 0.015, 1.32, -0.14, 0.015, 1.14);
    lines.push(0, 0.015, 1.32, 0.14, 0.015, 1.14);
    this.ringVertCount = lines.length / 3;

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lines), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return vao;
  }

  private allocMeshBuffers(): MeshBuffers {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    const posVbo = gl.createBuffer()!;
    const normVbo = gl.createBuffer()!;
    const colVbo = gl.createBuffer()!;
    const roughVbo = gl.createBuffer()!;
    const boneIdxVbo = gl.createBuffer()!;
    const boneWgtVbo = gl.createBuffer()!;
    const mouthRoundVbo = gl.createBuffer()!;
    const mouthFlatVbo = gl.createBuffer()!;
    const mouthChewVbo = gl.createBuffer()!;
    const wireVbo = gl.createBuffer()!;
    const wireBoneIdxVbo = gl.createBuffer()!;
    const wireBoneWgtVbo = gl.createBuffer()!;
    const wireMouthRoundVbo = gl.createBuffer()!;
    const wireMouthFlatVbo = gl.createBuffer()!;
    const wireMouthChewVbo = gl.createBuffer()!;
    const wireVao = gl.createVertexArray()!;

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, posVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, normVbo);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, colVbo);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, roughVbo);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, boneIdxVbo);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, boneWgtVbo);
    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mouthRoundVbo);
    gl.enableVertexAttribArray(6);
    gl.vertexAttribPointer(6, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mouthFlatVbo);
    gl.enableVertexAttribArray(7);
    gl.vertexAttribPointer(7, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mouthChewVbo);
    gl.enableVertexAttribArray(8);
    gl.vertexAttribPointer(8, 4, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(wireVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, wireVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, wireBoneIdxVbo);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, wireBoneWgtVbo);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, wireMouthRoundVbo);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, wireMouthFlatVbo);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, wireMouthChewVbo);
    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    return {
      vao,
      posVbo,
      normVbo,
      colVbo,
      roughVbo,
      boneIdxVbo,
      boneWgtVbo,
      mouthRoundVbo,
      mouthFlatVbo,
      mouthChewVbo,
      wireVbo,
      wireBoneIdxVbo,
      wireBoneWgtVbo,
      wireMouthRoundVbo,
      wireMouthFlatVbo,
      wireMouthChewVbo,
      wireVao,
      vertexCount: 0,
      wireVertexCount: 0,
    };
  }

  private allocFurBuffers(): FurBuffers {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    const wireVao = gl.createVertexArray()!;
    const posVbo = gl.createBuffer()!;
    const normVbo = gl.createBuffer()!;
    const colVbo = gl.createBuffer()!;
    const metaVbo = gl.createBuffer()!;
    const boneIdxVbo = gl.createBuffer()!;
    const boneWgtVbo = gl.createBuffer()!;
    const hangVbo = gl.createBuffer()!;
    const ibo = gl.createBuffer()!;
    const wireIbo = gl.createBuffer()!;

    const bind = (target: WebGLVertexArrayObject, withCol: boolean) => {
      gl.bindVertexArray(target);
      gl.bindBuffer(gl.ARRAY_BUFFER, posVbo);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, normVbo);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      if (withCol) {
        gl.bindBuffer(gl.ARRAY_BUFFER, colVbo);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, metaVbo);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, boneIdxVbo);
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, boneWgtVbo);
      gl.enableVertexAttribArray(5);
      gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, hangVbo);
      gl.enableVertexAttribArray(6);
      gl.vertexAttribPointer(6, 1, gl.FLOAT, false, 0, 0);
    };
    bind(vao, true);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    bind(wireVao, false);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireIbo);
    gl.bindVertexArray(null);

    return {
      vao,
      wireVao,
      posVbo,
      normVbo,
      colVbo,
      metaVbo,
      boneIdxVbo,
      boneWgtVbo,
      hangVbo,
      ibo,
      wireIbo,
      indexCount: 0,
      wireIndexCount: 0,
      tipLightness: 0.25,
    };
  }

  private uploadMesh(buf: MeshBuffers, mesh: GeneratedMesh, buildWire: boolean) {
    const gl = this.gl;
    buf.vertexCount = mesh.vertexCount;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.posVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.normVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.colVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.colors, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.roughVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.roughness, gl.STATIC_DRAW);

    const boneIdx =
      mesh.boneIndices && mesh.boneIndices.length === mesh.vertexCount * 4
        ? mesh.boneIndices
        : new Float32Array(mesh.vertexCount * 4);
    let boneWgt = mesh.boneWeights;
    if (!boneWgt || boneWgt.length !== mesh.vertexCount * 4) {
      boneWgt = new Float32Array(mesh.vertexCount * 4);
      for (let i = 0; i < mesh.vertexCount; i++) boneWgt[i * 4] = 1;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.boneIdxVbo);
    gl.bufferData(gl.ARRAY_BUFFER, boneIdx, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.boneWgtVbo);
    gl.bufferData(gl.ARRAY_BUFFER, boneWgt, gl.STATIC_DRAW);

    const mRound =
      mesh.mouthRoundDelta && mesh.mouthRoundDelta.length === mesh.vertexCount * 3
        ? mesh.mouthRoundDelta
        : new Float32Array(mesh.vertexCount * 3);
    const mFlat =
      mesh.mouthFlatDelta && mesh.mouthFlatDelta.length === mesh.vertexCount * 3
        ? mesh.mouthFlatDelta
        : new Float32Array(mesh.vertexCount * 3);
    const mChew =
      mesh.mouthChewVec && mesh.mouthChewVec.length === mesh.vertexCount * 4
        ? mesh.mouthChewVec
        : new Float32Array(mesh.vertexCount * 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.mouthRoundVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mRound, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.mouthFlatVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mFlat, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.mouthChewVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mChew, gl.STATIC_DRAW);

    if (buildWire && mesh.wirePositions && mesh.wirePositions.length > 0) {
      buf.wireVertexCount = mesh.wirePositions.length / 3;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireVbo);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.wirePositions, gl.STATIC_DRAW);
      const wIdx =
        mesh.wireBoneIndices && mesh.wireBoneIndices.length === buf.wireVertexCount * 4
          ? mesh.wireBoneIndices
          : new Float32Array(buf.wireVertexCount * 4);
      let wWgt = mesh.wireBoneWeights;
      if (!wWgt || wWgt.length !== buf.wireVertexCount * 4) {
        wWgt = new Float32Array(buf.wireVertexCount * 4);
        for (let i = 0; i < buf.wireVertexCount; i++) wWgt[i * 4] = 1;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireBoneIdxVbo);
      gl.bufferData(gl.ARRAY_BUFFER, wIdx, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireBoneWgtVbo);
      gl.bufferData(gl.ARRAY_BUFFER, wWgt, gl.STATIC_DRAW);
      const wMRound =
        mesh.wireMouthRoundDelta && mesh.wireMouthRoundDelta.length === buf.wireVertexCount * 3
          ? mesh.wireMouthRoundDelta
          : new Float32Array(buf.wireVertexCount * 3);
      const wMFlat =
        mesh.wireMouthFlatDelta && mesh.wireMouthFlatDelta.length === buf.wireVertexCount * 3
          ? mesh.wireMouthFlatDelta
          : new Float32Array(buf.wireVertexCount * 3);
      const wMChew =
        mesh.wireMouthChewVec && mesh.wireMouthChewVec.length === buf.wireVertexCount * 4
          ? mesh.wireMouthChewVec
          : new Float32Array(buf.wireVertexCount * 4);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireMouthRoundVbo);
      gl.bufferData(gl.ARRAY_BUFFER, wMRound, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireMouthFlatVbo);
      gl.bufferData(gl.ARRAY_BUFFER, wMFlat, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireMouthChewVbo);
      gl.bufferData(gl.ARRAY_BUFFER, wMChew, gl.STATIC_DRAW);
    } else {
      buf.wireVertexCount = 0;
    }
  }

  public syncActorMeshes(
    entries: {
      id: string;
      sdfMesh: GeneratedMesh;
      accMesh: GeneratedMesh;
      furInstances: FurMeshBuffers;
      furSwayAmount: number;
    }[],
    buildWire: boolean
  ) {
    const gl = this.gl;
    const aliveIds = new Set(entries.map((e) => e.id));
    for (const [id] of this.actors) {
      if (!aliveIds.has(id)) {
        this.actors.delete(id);
      }
    }

    for (const item of entries) {
      let gpu = this.actors.get(item.id);
      if (!gpu) {
        gpu = {
          sdfBuf: this.allocMeshBuffers(),
          accBuf: this.allocMeshBuffers(),
          furBuf: this.allocFurBuffers(),
          furSwayAmount: item.furSwayAmount,
          localMinY: -0.8,
          shadowRadius: 0.9,
        };
        this.actors.set(item.id, gpu);
      }

      this.uploadMesh(gpu.sdfBuf, item.sdfMesh, buildWire);
      this.uploadMesh(gpu.accBuf, item.accMesh, buildWire);

      gpu.furBuf.indexCount = item.furInstances.indices.length;
      gpu.furBuf.wireIndexCount = item.furInstances.wireIndices.length;
      gpu.furBuf.tipLightness = item.furInstances.tipLightness;
      gpu.furSwayAmount = item.furSwayAmount;

      if (item.furInstances.vertexCount > 0 && item.furInstances.indices.length > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, gpu.furBuf.posVbo);
        gl.bufferData(gl.ARRAY_BUFFER, item.furInstances.positions, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, gpu.furBuf.normVbo);
        gl.bufferData(gl.ARRAY_BUFFER, item.furInstances.normals, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, gpu.furBuf.colVbo);
        gl.bufferData(gl.ARRAY_BUFFER, item.furInstances.colors, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, gpu.furBuf.metaVbo);
        gl.bufferData(gl.ARRAY_BUFFER, item.furInstances.meta, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, gpu.furBuf.boneIdxVbo);
        gl.bufferData(gl.ARRAY_BUFFER, item.furInstances.boneIndices, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, gpu.furBuf.boneWgtVbo);
        gl.bufferData(gl.ARRAY_BUFFER, item.furInstances.boneWeights, gl.STATIC_DRAW);
        const hangData =
          item.furInstances.hangWeights &&
          item.furInstances.hangWeights.length === item.furInstances.vertexCount
            ? item.furInstances.hangWeights
            : new Float32Array(item.furInstances.vertexCount);
        gl.bindBuffer(gl.ARRAY_BUFFER, gpu.furBuf.hangVbo);
        gl.bufferData(gl.ARRAY_BUFFER, hangData, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gpu.furBuf.ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, item.furInstances.indices, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gpu.furBuf.wireIbo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, item.furInstances.wireIndices, gl.STATIC_DRAW);
      }

      let minY = Infinity;
      let minX = Infinity, maxX = -Infinity;
      let minZ = Infinity, maxZ = -Infinity;
      const scan = (m: GeneratedMesh) => {
        for (let i = 0; i < m.positions.length; i += 3) {
          const x = m.positions[i];
          const y = m.positions[i + 1];
          const z = m.positions[i + 2];
          if (y < minY) minY = y;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
        }
      };
      scan(item.sdfMesh);
      scan(item.accMesh);
      if (Number.isFinite(minY)) {
        gpu.localMinY = minY;
        gpu.shadowRadius = Math.max(0.6, Math.hypot(maxX - minX, maxZ - minZ) * 0.42);
      }
    }
  }

  public renderScene(params: {
    width: number;
    height: number;
    yaw: number;
    pitch: number;
    distance: number;
    target: Vec3;
    shading: ShadingMode;
    floorTheme: 'dark' | 'light' | 'meadow';
    timeSec: number;
    actors: SceneActorDrawCall[];
  }): { viewProj: Float32Array; invViewProj: Float32Array } {
    const gl = this.gl;
    const { width, height, yaw, pitch, distance, target, shading, floorTheme, actors } = params;

    gl.viewport(0, 0, width, height);
    if (floorTheme === 'dark') {
      gl.clearColor(0.188, 0.216, 0.247, 1.0);
    } else if (floorTheme === 'light') {
      gl.clearColor(0.937, 0.898, 0.831, 1.0);
    } else {
      gl.clearColor(0.19, 0.26, 0.24, 1.0);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const cosP = Math.cos(pitch);
    const camPos: Vec3 = [
      target[0] + distance * cosP * Math.sin(yaw),
      target[1] + distance * Math.sin(pitch),
      target[2] + distance * cosP * Math.cos(yaw),
    ];

    const aspect = width / Math.max(1, height);
    const proj = mat4Perspective((38 * Math.PI) / 180, aspect, 0.1, 80.0);
    const view = mat4LookAt(camPos, target, [0, 1, 0]);
    const viewProj = mat4Multiply(proj, view);
    const invViewProj = mat4Invert(viewProj);

    const shadowCenters = new Float32Array(MAX_SCENE_SHADOWS * 2);
    const shadowRadii = new Float32Array(MAX_SCENE_SHADOWS);
    let shadowCount = 0;

    // 1. Render shared ground floor FIRST (so meadow turf sits cleanly behind/below)
    for (let i = 0; i < actors.length && shadowCount < MAX_SCENE_SHADOWS; i++) {
      const a = actors[i];
      const gpu = this.actors.get(a.id);
      if (!gpu) continue;
      shadowCenters[shadowCount * 2] = a.worldX;
      shadowCenters[shadowCount * 2 + 1] = a.worldZ;
      shadowRadii[shadowCount] = gpu.shadowRadius * a.scale;
      shadowCount++;
    }

    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(this.floorProg);
    const floorMat = mat4FromTRS([0, 0, 0], [0, 0, 0], [1, 1, 1]);
    const floorVP = mat4Multiply(viewProj, floorMat);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.floorProg, 'uViewProj'), false, floorVP);
    gl.uniform1f(gl.getUniformLocation(this.floorProg, 'uFloorY'), 0);
    gl.uniform2fv(gl.getUniformLocation(this.floorProg, 'uShadowCenter'), [0, 0]);
    gl.uniform1f(gl.getUniformLocation(this.floorProg, 'uShadowRadius'), 1.0);
    gl.uniform1i(gl.getUniformLocation(this.floorProg, 'uShadowCount'), shadowCount);
    if (shadowCount > 0) {
      gl.uniform2fv(gl.getUniformLocation(this.floorProg, 'uShadowCenters'), shadowCenters);
      gl.uniform1fv(gl.getUniformLocation(this.floorProg, 'uShadowRadii'), shadowRadii);
    }
    const themeNum = floorTheme === 'meadow' ? 2.0 : floorTheme === 'dark' ? 1.0 : 0.0;
    gl.uniform1f(gl.getUniformLocation(this.floorProg, 'uFloorTheme'), themeNum);
    gl.uniform1f(gl.getUniformLocation(this.floorProg, 'uFloorScrollZ'), 0);
    gl.uniform1f(gl.getUniformLocation(this.floorProg, 'uArenaScale'), 11.5);
    gl.bindVertexArray(this.floorVao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);

    // 2. Render each actor in the scene
    for (const a of actors) {
      const gpu = this.actors.get(a.id);
      if (!gpu) continue;

      const groundAlignY = -gpu.localMinY * a.scale;
      const modelMat = mat4FromTRS(
        [a.worldX, groundAlignY, a.worldZ],
        [0, a.yawDeg, 0],
        [a.scale, a.scale, a.scale]
      );

      if (shading !== 'wireframe') {
        gl.useProgram(this.clayProg);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.clayProg, 'uViewProj'), false, viewProj);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.clayProg, 'uModel'), false, modelMat);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.clayProg, 'uBones'), false, a.boneMatrices);
        gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uMouthRound'), a.mouthRound);
        gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uMouthChew'), a.mouthChew);
        gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uMouthWavePhase'), a.mouthWavePhase);
        gl.uniform3fv(gl.getUniformLocation(this.clayProg, 'uCameraPos'), camPos);
        gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uWireTint'), 0.0);
        gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uFloorWorldY'), 0.0);

        const count = Math.min(a.spots.length, MAX_SPOTS);
        gl.uniform1i(gl.getUniformLocation(this.clayProg, 'uSpotCount'), count);
        if (count > 0) {
          const flatMats = new Float32Array(count * 16);
          const flatCols = new Float32Array(count * 3);
          const flatSoft = new Float32Array(count);
          for (let i = 0; i < count; i++) {
            flatMats.set(a.spots[i].invMatrix, i * 16);
            flatCols.set(a.spots[i].color, i * 3);
            flatSoft[i] = a.spots[i].softness;
          }
          gl.uniformMatrix4fv(gl.getUniformLocation(this.clayProg, 'uSpotInvMats'), false, flatMats);
          gl.uniform3fv(gl.getUniformLocation(this.clayProg, 'uSpotColors'), flatCols);
          gl.uniform1fv(gl.getUniformLocation(this.clayProg, 'uSpotSoftness'), flatSoft);
        }

        gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uStripesEnabled'), a.stripes.enabled ? 1.0 : 0.0);
        gl.uniform3fv(gl.getUniformLocation(this.clayProg, 'uStripeColor'), a.stripes.color);
        gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uStripeFreq'), a.stripes.frequency);
        gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uStripeContrast'), a.stripes.contrast);
        gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uStripeAngle'), a.stripes.angle);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.clayProg, 'uBodyInvMat'), false, a.stripes.invBodyMatrix);

        if (gpu.sdfBuf.vertexCount > 0) {
          gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uAllowPatterns'), 1.0);
          gl.bindVertexArray(gpu.sdfBuf.vao);
          gl.drawArrays(gl.TRIANGLES, 0, gpu.sdfBuf.vertexCount);
        }
        if (gpu.accBuf.vertexCount > 0) {
          gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uAllowPatterns'), 0.0);
          gl.bindVertexArray(gpu.accBuf.vao);
          gl.drawArrays(gl.TRIANGLES, 0, gpu.accBuf.vertexCount);
        }

        if (gpu.furBuf.indexCount > 0) {
          gl.useProgram(this.furProg);
          gl.uniformMatrix4fv(gl.getUniformLocation(this.furProg, 'uViewProj'), false, viewProj);
          gl.uniformMatrix4fv(gl.getUniformLocation(this.furProg, 'uModel'), false, modelMat);
          gl.uniformMatrix4fv(gl.getUniformLocation(this.furProg, 'uBones'), false, a.boneMatrices);
          gl.uniform3fv(gl.getUniformLocation(this.furProg, 'uCameraPos'), camPos);
          gl.uniform1f(gl.getUniformLocation(this.furProg, 'uTime'), params.timeSec);
          gl.uniform1f(gl.getUniformLocation(this.furProg, 'uSwayAmount'), gpu.furSwayAmount);
          gl.uniform4fv(gl.getUniformLocation(this.furProg, 'uFurDyn'), a.furDyn);
          gl.uniform2f(gl.getUniformLocation(this.furProg, 'uSleepFloor'), gpu.localMinY - 0.015, a.sleepFloorSpread);
          gl.uniform3fv(gl.getUniformLocation(this.furProg, 'uBodyCenter'), a.bodyCenter);
          gl.uniform1f(gl.getUniformLocation(this.furProg, 'uTipLightness'), gpu.furBuf.tipLightness);
          gl.bindVertexArray(gpu.furBuf.vao);
          gl.drawElements(gl.TRIANGLES, gpu.furBuf.indexCount, gl.UNSIGNED_INT, 0);
        }
      }

      if (shading === 'wireframe' || shading === 'clayWire') {
        gl.useProgram(this.wireProg);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.wireProg, 'uViewProj'), false, viewProj);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.wireProg, 'uModel'), false, modelMat);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.wireProg, 'uBones'), false, a.boneMatrices);
        gl.uniform1f(gl.getUniformLocation(this.wireProg, 'uMouthRound'), a.mouthRound);
        gl.uniform1f(gl.getUniformLocation(this.wireProg, 'uMouthChew'), a.mouthChew);
        gl.uniform1f(gl.getUniformLocation(this.wireProg, 'uMouthWavePhase'), a.mouthWavePhase);
        gl.uniform3fv(gl.getUniformLocation(this.wireProg, 'uColor'), [0.35, 0.27, 0.22]);

        if (gpu.sdfBuf.wireVertexCount > 0) {
          gl.bindVertexArray(gpu.sdfBuf.wireVao);
          gl.drawArrays(gl.LINES, 0, gpu.sdfBuf.wireVertexCount);
        }
        if (gpu.accBuf.wireVertexCount > 0) {
          gl.bindVertexArray(gpu.accBuf.wireVao);
          gl.drawArrays(gl.LINES, 0, gpu.accBuf.wireVertexCount);
        }
        if (gpu.furBuf.wireIndexCount > 0) {
          gl.useProgram(this.furWireProg);
          gl.uniformMatrix4fv(gl.getUniformLocation(this.furWireProg, 'uViewProj'), false, viewProj);
          gl.uniformMatrix4fv(gl.getUniformLocation(this.furWireProg, 'uModel'), false, modelMat);
          gl.uniformMatrix4fv(gl.getUniformLocation(this.furWireProg, 'uBones'), false, a.boneMatrices);
          gl.uniform1f(gl.getUniformLocation(this.furWireProg, 'uTime'), params.timeSec);
          gl.uniform1f(gl.getUniformLocation(this.furWireProg, 'uSwayAmount'), gpu.furSwayAmount);
          gl.uniform4fv(gl.getUniformLocation(this.furWireProg, 'uFurDyn'), a.furDyn);
          gl.uniform2f(gl.getUniformLocation(this.furWireProg, 'uSleepFloor'), gpu.localMinY - 0.015, a.sleepFloorSpread);
          gl.uniform3fv(gl.getUniformLocation(this.furWireProg, 'uBodyCenter'), a.bodyCenter);
          gl.uniform3fv(gl.getUniformLocation(this.furWireProg, 'uColor'), [0.35, 0.27, 0.22]);
          gl.bindVertexArray(gpu.furBuf.wireVao);
          gl.drawElements(gl.LINES, gpu.furBuf.wireIndexCount, gl.UNSIGNED_INT, 0);
        }
      }

      if (a.selected) {
        gl.useProgram(this.gizmoProg);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.gizmoProg, 'uViewProj'), false, viewProj);
        const ringRad = Math.max(0.65, gpu.shadowRadius * 0.95 * a.scale);
        const ringMat = mat4FromTRS(
          [a.worldX, 0, a.worldZ],
          [0, a.yawDeg, 0],
          [ringRad, 1, ringRad]
        );
        gl.uniformMatrix4fv(gl.getUniformLocation(this.gizmoProg, 'uModel'), false, ringMat);
        gl.uniform3fv(gl.getUniformLocation(this.gizmoProg, 'uColor'), [0.9, 0.54, 0.28]);
        gl.bindVertexArray(this.ringVao);
        gl.drawArrays(gl.LINES, 0, this.ringVertCount);
      }
    }

    gl.bindVertexArray(null);
    return { viewProj, invViewProj };
  }

  public dispose() {
    const gl = this.gl;
    gl.deleteProgram(this.clayProg);
    gl.deleteProgram(this.wireProg);
    gl.deleteProgram(this.furProg);
    gl.deleteProgram(this.furWireProg);
    gl.deleteProgram(this.floorProg);
    gl.deleteProgram(this.gizmoProg);
  }
}

