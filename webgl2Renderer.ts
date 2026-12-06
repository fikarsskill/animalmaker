import {
  mat4FromTRS,
  mat4Invert,
  mat4LookAt,
  mat4Multiply,
  mat4Perspective,
} from './math';
import {
  buildFurClumpPrototype,
  type FurInstanceBuffers,
  type FurPrototypeGeometry,
} from './furBuilder';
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

uniform mat4 uViewProj;

out vec3 vWorldPos;
out vec3 vNormal;
out vec3 vColor;
out float vRoughness;

void main() {
  vWorldPos = aPosition;
  vNormal = aNormal;
  vColor = aColor;
  vRoughness = aRoughness;
  gl_Position = uViewProj * vec4(aPosition, 1.0);
}
`;

const CLAY_FRAG = `#version 300 es
precision highp float;

in vec3 vWorldPos;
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
    // 1. Procedural 3D Stripes (Belang Singa / Harimau)
    if (uStripesEnabled > 0.5) {
      vec3 bp = (uBodyInvMat * vec4(vWorldPos, 1.0)).xyz;
      float rad = radians(uStripeAngle);
      float coord = bp.z * cos(rad) + bp.y * sin(rad);
      float warp = (noise3(bp * 2.8) - 0.5) * 0.35;
      float wave = sin((coord + warp) * uStripeFreq);
      float band = smoothstep(0.18, 0.55, wave) * uStripeContrast;
      float bellyMask = smoothstep(-0.55, 0.0, bp.y);
      vec3 stripeLin = pow(clamp(uStripeColor, 0.0, 1.0), vec3(2.2));
      baseColor = mix(baseColor, stripeLin, band * bellyMask);
    }

    // 2. Procedural 3D Spots (Totol Sapi)
    for (int i = 0; i < ${MAX_SPOTS}; i++) {
      if (i >= uSpotCount) break;
      vec3 sp = (uSpotInvMats[i] * vec4(vWorldPos, 1.0)).xyz;
      float nWarp = (noise3(vWorldPos * 2.4 + float(i) * 5.1) - 0.5) * 0.38;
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
  float groundOcc = smoothstep(-1.15, -0.25, vWorldPos.y) * 0.24 + 0.76;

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

const FLOOR_FRAG = `#version 300 es
precision highp float;
in vec3 vPos;
uniform float uFloorY;
uniform vec2 uShadowCenter;
uniform float uShadowRadius;
uniform float uDarkStudio;
out vec4 outColor;

void main() {
  vec2 d = vPos.xz - uShadowCenter;
  float dist = length(d) / max(0.3, uShadowRadius);
  float shadow = exp(-dist * dist * 2.0) * (uDarkStudio > 0.5 ? 0.45 : 0.24);

  float ring = length(vPos.xz) / 5.5;
  float edgeFade = 1.0 - smoothstep(0.65, 1.0, ring);

  // Subtle turntable grid line every 0.5 units
  vec2 grid = abs(fract(vPos.xz * 2.0 - 0.5) - 0.5) / fwidth(vPos.xz * 2.0);
  float line = 1.0 - min(min(grid.x, grid.y), 1.0);
  float gridAlpha = line * (uDarkStudio > 0.5 ? 0.045 : 0.06) * edgeFade;

  vec3 shadowCol = uDarkStudio > 0.5 ? vec3(0.04, 0.05, 0.06) : vec3(0.45, 0.36, 0.28);
  vec3 gridCol = uDarkStudio > 0.5 ? vec3(0.65, 0.72, 0.78) : vec3(0.55, 0.48, 0.40);
  float alpha = clamp(shadow + gridAlpha, 0.0, 0.65) * edgeFade;
  vec3 col = mix(gridCol, shadowCol, shadow / max(alpha, 0.001));
  outColor = vec4(col, alpha);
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

layout(location = 0) in vec3 aLocalPos;
layout(location = 1) in vec3 aLocalNorm;
layout(location = 2) in float aUvT;
layout(location = 3) in vec4 iCol0;
layout(location = 4) in vec4 iCol1;
layout(location = 5) in vec4 iCol2;
layout(location = 6) in vec4 iCol3;
layout(location = 7) in vec3 iColor;
layout(location = 8) in vec4 iMeta;

uniform mat4 uViewProj;
uniform float uTime;
uniform float uSwayAmount;

out vec3 vWorldPos;
out vec3 vNormal;
out vec3 vColor;
out float vRoughness;
out float vTipLight;
out float vUvT;

void main() {
  mat4 modelMat = mat4(iCol0, iCol1, iCol2, iCol3);
  vec3 wp = (modelMat * vec4(aLocalPos, 1.0)).xyz;
  float t2 = aUvT * aUvT;
  wp.y -= t2 * iMeta.w;
  wp.x += sin(uTime * 1.9 + iMeta.z) * t2 * uSwayAmount * 0.022;
  wp.z += cos(uTime * 1.5 + iMeta.z * 1.27) * t2 * uSwayAmount * 0.018;

  mat3 normalMat = transpose(inverse(mat3(modelMat)));
  vWorldPos = wp;
  vNormal = normalize(normalMat * aLocalNorm);
  vColor = iColor;
  vRoughness = iMeta.x;
  vTipLight = iMeta.y;
  vUvT = aUvT;
  gl_Position = uViewProj * vec4(wp, 1.0);
}
`;

const FUR_FRAG = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vNormal;
in vec3 vColor;
in float vRoughness;
in float vTipLight;
in float vUvT;

uniform vec3 uCameraPos;

out vec4 outColor;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);

  // Root-dark fake AO to brighter tip gradient for thick stylized fur look
  float rootAO = mix(0.45, 1.0 + vTipLight, pow(vUvT, 0.75));
  vec3 baseColor = pow(clamp(vColor, 0.0, 1.0), vec3(2.2)) * rootAO;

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
  float shininess = mix(90.0, 16.0, clamp(vRoughness, 0.0, 1.0));
  float specPow = pow(max(dot(N, H), 0.0), shininess);
  float specStrength = mix(0.35, 0.06, clamp(vRoughness, 0.0, 1.0));

  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
  float rimBack = max(dot(N, rimDir), 0.0) * 0.5 + 0.5;

  vec3 lit = baseColor * (
    ambient +
    keyLight * vec3(0.92, 0.87, 0.79) +
    fillWrap * vec3(0.14, 0.16, 0.20)
  );
  lit *= groundOcc;
  lit += vec3(1.0, 0.96, 0.90) * specPow * specStrength;
  lit += vec3(1.0, 0.93, 0.84) * fresnel * rimBack * 0.20;

  lit = (lit * (2.51 * lit + 0.03)) / (lit * (2.43 * lit + 0.59) + 0.14);
  lit = pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2));
  outColor = vec4(lit, 1.0);
}
`;

const FUR_WIRE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aLocalPos;
layout(location = 1) in vec3 aLocalNorm;
layout(location = 2) in float aUvT;
layout(location = 3) in vec4 iCol0;
layout(location = 4) in vec4 iCol1;
layout(location = 5) in vec4 iCol2;
layout(location = 6) in vec4 iCol3;
layout(location = 8) in vec4 iMeta;

uniform mat4 uViewProj;
uniform float uTime;
uniform float uSwayAmount;

void main() {
  mat4 modelMat = mat4(iCol0, iCol1, iCol2, iCol3);
  vec3 wp = (modelMat * vec4(aLocalPos, 1.0)).xyz;
  float t2 = aUvT * aUvT;
  wp.y -= t2 * iMeta.w;
  wp.x += sin(uTime * 1.9 + iMeta.z) * t2 * uSwayAmount * 0.022;
  wp.z += cos(uTime * 1.5 + iMeta.z * 1.27) * t2 * uSwayAmount * 0.018;
  wp += normalize(transpose(inverse(mat3(modelMat))) * aLocalNorm) * 0.0018;
  gl_Position = uViewProj * vec4(wp, 1.0);
}
`;

interface MeshBuffers {
  vao: WebGLVertexArrayObject;
  posVbo: WebGLBuffer;
  normVbo: WebGLBuffer;
  colVbo: WebGLBuffer;
  roughVbo: WebGLBuffer;
  wireVbo: WebGLBuffer;
  wireVao: WebGLVertexArrayObject;
  vertexCount: number;
  wireVertexCount: number;
}

interface FurBuffers {
  vao: WebGLVertexArrayObject;
  wireVao: WebGLVertexArrayObject;
  instMatVbo: WebGLBuffer;
  instColVbo: WebGLBuffer;
  instMetaVbo: WebGLBuffer;
  indexCount: number;
  wireIndexCount: number;
  instanceCount: number;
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
    this.furProg = createProgram(gl, FUR_VERT, FUR_FRAG);
    this.furWireProg = createProgram(gl, FUR_WIRE_VERT, GIZMO_FRAG);
    this.floorProg = createProgram(gl, FLOOR_VERT, FLOOR_FRAG);
    this.gizmoProg = createProgram(gl, GIZMO_VERT, GIZMO_FRAG);

    this.sdfBuf = this.createMeshBuffers();
    this.accBuf = this.createMeshBuffers();
    this.furBuf = this.createFurBuffers(buildFurClumpPrototype());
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
    const wireVbo = gl.createBuffer()!;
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

    gl.bindVertexArray(wireVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, wireVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(null);
    return {
      vao,
      posVbo,
      normVbo,
      colVbo,
      roughVbo,
      wireVbo,
      wireVao,
      vertexCount: 0,
      wireVertexCount: 0,
    };
  }

  private createFurBuffers(proto: FurPrototypeGeometry): FurBuffers {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    const wireVao = gl.createVertexArray()!;

    const posVbo = gl.createBuffer()!;
    const normVbo = gl.createBuffer()!;
    const uvTVbo = gl.createBuffer()!;
    const ibo = gl.createBuffer()!;
    const wireIbo = gl.createBuffer()!;
    const instMatVbo = gl.createBuffer()!;
    const instColVbo = gl.createBuffer()!;
    const instMetaVbo = gl.createBuffer()!;

    gl.bindBuffer(gl.ARRAY_BUFFER, posVbo);
    gl.bufferData(gl.ARRAY_BUFFER, proto.positions, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, normVbo);
    gl.bufferData(gl.ARRAY_BUFFER, proto.normals, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, uvTVbo);
    gl.bufferData(gl.ARRAY_BUFFER, proto.uvT, gl.STATIC_DRAW);

    const bindCommonAttributes = (targetVao: WebGLVertexArrayObject, includeColor: boolean) => {
      gl.bindVertexArray(targetVao);

      gl.bindBuffer(gl.ARRAY_BUFFER, posVbo);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, normVbo);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, uvTVbo);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, instMatVbo);
      for (let col = 0; col < 4; col++) {
        const loc = 3 + col;
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 64, col * 16);
        gl.vertexAttribDivisor(loc, 1);
      }

      if (includeColor) {
        gl.bindBuffer(gl.ARRAY_BUFFER, instColVbo);
        gl.enableVertexAttribArray(7);
        gl.vertexAttribPointer(7, 3, gl.FLOAT, false, 0, 0);
        gl.vertexAttribDivisor(7, 1);
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, instMetaVbo);
      gl.enableVertexAttribArray(8);
      gl.vertexAttribPointer(8, 4, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(8, 1);
    };

    bindCommonAttributes(vao, true);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, proto.indices, gl.STATIC_DRAW);

    bindCommonAttributes(wireVao, false);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireIbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, proto.wireIndices, gl.STATIC_DRAW);

    gl.bindVertexArray(null);
    return {
      vao,
      wireVao,
      instMatVbo,
      instColVbo,
      instMetaVbo,
      indexCount: proto.indices.length,
      wireIndexCount: proto.wireIndices.length,
      instanceCount: 0,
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

    if (buildWire && mesh.vertexCount > 0) {
      if (mesh.wirePositions && mesh.wirePositions.length > 0) {
        buf.wireVertexCount = mesh.wirePositions.length / 3;
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.wireVbo);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.wirePositions, gl.DYNAMIC_DRAW);
      } else {
        const w = new Float32Array(mesh.vertexCount * 6);
        const p = mesh.positions;
        const n = mesh.normals;
        let o = 0;
        const pushOffset = (idx: number) => {
          const k = idx * 3;
          w[o++] = p[k] + n[k] * 0.0025;
          w[o++] = p[k + 1] + n[k + 1] * 0.0025;
          w[o++] = p[k + 2] + n[k + 2] * 0.0025;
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

  public updateFurInstances(fur: FurInstanceBuffers, swayAmount: number) {
    const gl = this.gl;
    this.furBuf.instanceCount = fur.instanceCount;
    this.furSwayAmount = swayAmount;
    if (fur.instanceCount === 0) return;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.instMatVbo);
    gl.bufferData(gl.ARRAY_BUFFER, fur.modelMatrices, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.instColVbo);
    gl.bufferData(gl.ARRAY_BUFFER, fur.colors, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.furBuf.instMetaVbo);
    gl.bufferData(gl.ARRAY_BUFFER, fur.meta, gl.DYNAMIC_DRAW);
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
      gl.uniform3fv(gl.getUniformLocation(this.clayProg, 'uCameraPos'), camPos);
      gl.uniform1f(gl.getUniformLocation(this.clayProg, 'uWireTint'), 0.0);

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

      // 1b. Render Instanced Stylized 3D Fur Coat (1 drawElementsInstanced call!)
      if (this.furBuf.instanceCount > 0) {
        gl.useProgram(this.furProg);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.furProg, 'uViewProj'), false, viewProj);
        gl.uniform3fv(gl.getUniformLocation(this.furProg, 'uCameraPos'), camPos);
        gl.uniform1f(gl.getUniformLocation(this.furProg, 'uTime'), params.timeSec ?? 0);
        gl.uniform1f(gl.getUniformLocation(this.furProg, 'uSwayAmount'), this.furSwayAmount);
        gl.bindVertexArray(this.furBuf.vao);
        gl.drawElementsInstanced(
          gl.TRIANGLES,
          this.furBuf.indexCount,
          gl.UNSIGNED_SHORT,
          0,
          this.furBuf.instanceCount
        );
      }
    }

    // 2. Render Wireframe overlay if requested
    if (shading === 'wireframe' || shading === 'clayWire') {
      gl.useProgram(this.gizmoProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.gizmoProg, 'uViewProj'), false, viewProj);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.gizmoProg, 'uModel'), false, new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
      ]));
      gl.uniform3fv(gl.getUniformLocation(this.gizmoProg, 'uColor'), [0.35, 0.27, 0.22]);

      if (this.sdfBuf.wireVertexCount > 0) {
        gl.bindVertexArray(this.sdfBuf.wireVao);
        gl.drawArrays(gl.LINES, 0, this.sdfBuf.wireVertexCount);
      }
      if (this.accBuf.wireVertexCount > 0) {
        gl.bindVertexArray(this.accBuf.wireVao);
        gl.drawArrays(gl.LINES, 0, this.accBuf.wireVertexCount);
      }
      if (this.furBuf.instanceCount > 0) {
        gl.useProgram(this.furWireProg);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.furWireProg, 'uViewProj'), false, viewProj);
        gl.uniform1f(gl.getUniformLocation(this.furWireProg, 'uTime'), params.timeSec ?? 0);
        gl.uniform1f(gl.getUniformLocation(this.furWireProg, 'uSwayAmount'), this.furSwayAmount);
        gl.uniform3fv(gl.getUniformLocation(this.furWireProg, 'uColor'), [0.35, 0.27, 0.22]);
        gl.bindVertexArray(this.furBuf.wireVao);
        gl.drawElementsInstanced(
          gl.LINES,
          this.furBuf.wireIndexCount,
          gl.UNSIGNED_SHORT,
          0,
          this.furBuf.instanceCount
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
    gl.uniform1f(gl.getUniformLocation(this.floorProg, 'uDarkStudio'), studioDark ? 1.0 : 0.0);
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
    gl.deleteProgram(this.furProg);
    gl.deleteProgram(this.furWireProg);
    gl.deleteProgram(this.floorProg);
    gl.deleteProgram(this.gizmoProg);
  }
}
