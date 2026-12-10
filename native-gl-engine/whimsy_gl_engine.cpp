// WhimsySculpt Native OpenGL 4.3 Compute SDF Engine
// Zero third-party C++ libraries (pure Win32 + WGL + OpenGL + Winsock2).
// Baseline x86-64 compatible (no SSE4.2 / AVX required on older VPS CPUs).

#ifndef _CRT_SECURE_NO_WARNINGS
#define _CRT_SECURE_NO_WARNINGS
#endif
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#ifndef NOMINMAX
#define NOMINMAX
#endif

#include <winsock2.h>
#include <ws2tcpip.h>
#include <windows.h>
#include <GL/gl.h>

#include <algorithm>
#include <atomic>
#include <cctype>
#include <cmath>
#include <condition_variable>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <mutex>
#include <queue>
#include <sstream>
#include <string>
#include <thread>
#include <vector>

#ifdef _MSC_VER
#pragma comment(lib, "opengl32.lib")
#pragma comment(lib, "gdi32.lib")
#pragma comment(lib, "user32.lib")
#pragma comment(lib, "ws2_32.lib")
#endif

// ============================================================================
// Minimal OpenGL 4.3 & WGL definitions (so MSVC/MinGW need no external glext)
// ============================================================================
typedef ptrdiff_t GLsizeiptr;
typedef ptrdiff_t GLintptr;
typedef char GLchar;

#ifndef GL_COMPILE_STATUS
#define GL_COMPILE_STATUS 0x8B81
#endif
#ifndef GL_LINK_STATUS
#define GL_LINK_STATUS 0x8B82
#endif
#ifndef GL_INFO_LOG_LENGTH
#define GL_INFO_LOG_LENGTH 0x8B84
#endif
#ifndef GL_COMPUTE_SHADER
#define GL_COMPUTE_SHADER 0x91B9
#endif
#ifndef GL_SHADER_STORAGE_BUFFER
#define GL_SHADER_STORAGE_BUFFER 0x90D2
#endif
#ifndef GL_DYNAMIC_DRAW
#define GL_DYNAMIC_DRAW 0x88E8
#endif
#ifndef GL_DYNAMIC_READ
#define GL_DYNAMIC_READ 0x88E9
#endif
#ifndef GL_SHADER_STORAGE_BARRIER_BIT
#define GL_SHADER_STORAGE_BARRIER_BIT 0x00002000
#endif
#ifndef GL_BUFFER_UPDATE_BARRIER_BIT
#define GL_BUFFER_UPDATE_BARRIER_BIT 0x00000200
#endif

#define WGL_CONTEXT_MAJOR_VERSION_ARB 0x2091
#define WGL_CONTEXT_MINOR_VERSION_ARB 0x2092
#define WGL_CONTEXT_PROFILE_MASK_ARB 0x9126
#define WGL_CONTEXT_CORE_PROFILE_BIT_ARB 0x00000001

typedef HGLRC(WINAPI* PFN_wglCreateContextAttribsARB)(HDC, HGLRC, const int*);
typedef GLuint(APIENTRY* PFN_glCreateShader)(GLenum);
typedef void(APIENTRY* PFN_glShaderSource)(GLuint, GLsizei, const GLchar* const*, const GLint*);
typedef void(APIENTRY* PFN_glCompileShader)(GLuint);
typedef void(APIENTRY* PFN_glGetShaderiv)(GLuint, GLenum, GLint*);
typedef void(APIENTRY* PFN_glGetShaderInfoLog)(GLuint, GLsizei, GLsizei*, GLchar*);
typedef void(APIENTRY* PFN_glDeleteShader)(GLuint);
typedef GLuint(APIENTRY* PFN_glCreateProgram)(void);
typedef void(APIENTRY* PFN_glAttachShader)(GLuint, GLuint);
typedef void(APIENTRY* PFN_glLinkProgram)(GLuint);
typedef void(APIENTRY* PFN_glGetProgramiv)(GLuint, GLenum, GLint*);
typedef void(APIENTRY* PFN_glGetProgramInfoLog)(GLuint, GLsizei, GLsizei*, GLchar*);
typedef void(APIENTRY* PFN_glDeleteProgram)(GLuint);
typedef void(APIENTRY* PFN_glUseProgram)(GLuint);
typedef void(APIENTRY* PFN_glDispatchCompute)(GLuint, GLuint, GLuint);
typedef void(APIENTRY* PFN_glMemoryBarrier)(GLbitfield);
typedef void(APIENTRY* PFN_glGenBuffers)(GLsizei, GLuint*);
typedef void(APIENTRY* PFN_glDeleteBuffers)(GLsizei, const GLuint*);
typedef void(APIENTRY* PFN_glBindBuffer)(GLenum, GLuint);
typedef void(APIENTRY* PFN_glBufferData)(GLenum, GLsizeiptr, const void*, GLenum);
typedef void(APIENTRY* PFN_glBufferSubData)(GLenum, GLintptr, GLsizeiptr, const void*);
typedef void(APIENTRY* PFN_glGetBufferSubData)(GLenum, GLintptr, GLsizeiptr, void*);
typedef void(APIENTRY* PFN_glBindBufferBase)(GLenum, GLuint, GLuint);
typedef GLint(APIENTRY* PFN_glGetUniformLocation)(GLuint, const GLchar*);
typedef void(APIENTRY* PFN_glUniform1ui)(GLint, GLuint);
typedef void(APIENTRY* PFN_glUniform1i)(GLint, GLint);
typedef void(APIENTRY* PFN_glUniform1f)(GLint, GLfloat);
typedef void(APIENTRY* PFN_glUniform3f)(GLint, GLfloat, GLfloat, GLfloat);

static PFN_glCreateShader p_glCreateShader = nullptr;
static PFN_glShaderSource p_glShaderSource = nullptr;
static PFN_glCompileShader p_glCompileShader = nullptr;
static PFN_glGetShaderiv p_glGetShaderiv = nullptr;
static PFN_glGetShaderInfoLog p_glGetShaderInfoLog = nullptr;
static PFN_glDeleteShader p_glDeleteShader = nullptr;
static PFN_glCreateProgram p_glCreateProgram = nullptr;
static PFN_glAttachShader p_glAttachShader = nullptr;
static PFN_glLinkProgram p_glLinkProgram = nullptr;
static PFN_glGetProgramiv p_glGetProgramiv = nullptr;
static PFN_glGetProgramInfoLog p_glGetProgramInfoLog = nullptr;
static PFN_glDeleteProgram p_glDeleteProgram = nullptr;
static PFN_glUseProgram p_glUseProgram = nullptr;
static PFN_glDispatchCompute p_glDispatchCompute = nullptr;
static PFN_glMemoryBarrier p_glMemoryBarrier = nullptr;
static PFN_glGenBuffers p_glGenBuffers = nullptr;
static PFN_glDeleteBuffers p_glDeleteBuffers = nullptr;
static PFN_glBindBuffer p_glBindBuffer = nullptr;
static PFN_glBufferData p_glBufferData = nullptr;
static PFN_glBufferSubData p_glBufferSubData = nullptr;
static PFN_glGetBufferSubData p_glGetBufferSubData = nullptr;
static PFN_glBindBufferBase p_glBindBufferBase = nullptr;
static PFN_glGetUniformLocation p_glGetUniformLocation = nullptr;
static PFN_glUniform1ui p_glUniform1ui = nullptr;
static PFN_glUniform1i p_glUniform1i = nullptr;
static PFN_glUniform1f p_glUniform1f = nullptr;
static PFN_glUniform3f p_glUniform3f = nullptr;

template <typename T>
static bool loadGlProc(T& fn, const char* name) {
  fn = reinterpret_cast<T>(wglGetProcAddress(name));
  return fn != nullptr;
}

// ============================================================================
// Shared std430 Binary Primitive Layout (40 floats = 160 bytes per primitive)
// Matches src/engine/nativeGlBridge.ts packPrimitives() exactly!
// ============================================================================
struct GpuSdfPrim {
  float invMatrix[16]; // 0..15
  float scale[3];      // 16..18
  float shape;         // 19  (0=ellipsoid,1=pearBody,2=taperedCapsule,3=roundBox,4=smileArc)
  float worldPos[3];   // 20..22
  float op;            // 23  (0=smoothUnion,1=union,2=smoothSubtract)
  float color[3];      // 24..26
  float blend;         // 27
  float taper;         // 28
  float bend;          // 29
  float roughness;     // 30
  float boundRadius;   // 31
  float midCurve;      // 32
  float midPos;        // 33
  float backCurve;     // 34
  float backPos;       // 35
  float bellyCurve;    // 36
  float bellyPos;      // 37
  float hasBodyCurve;  // 38
  float _pad;          // 39
};
static_assert(sizeof(GpuSdfPrim) == 160, "GpuSdfPrim must be 160 bytes (std430 aligned)");

// ============================================================================
// OpenGL 4.3 Compute Shaders (exact match to src/engine/sdf.ts)
// ============================================================================
static const char* kGlslCommonSdf = R"GLSL(
#version 430 core

struct Prim {
  mat4 invMatrix;
  vec4 scaleAndShape;   // xyz = scale, w = shape (0..4)
  vec4 worldPosAndOp;   // xyz = worldPos, w = op (0..2)
  vec4 colorAndBlend;   // rgb = color, w = blend
  vec4 params0;         // x = taper, y = bend, z = roughness, w = boundRadius
  vec4 curve0;          // x = midCurve, y = midPos, z = backCurve, w = backPos
  vec4 curve1;          // x = bellyCurve, y = bellyPos, z = hasBodyCurve, w = pad
};

layout(std430, binding = 0) readonly buffer PrimBuffer {
  Prim prims[];
};

uniform uint uPrimCount;

float bodyCurveBell(float u, float pos, float halfWidth) {
  float dist = abs(u - pos) / halfWidth;
  if (dist >= 1.0) return 0.0;
  float c = cos(dist * 1.57079632679);
  return c * c;
}

vec3 applyBodyCurveToSlice(float u, float baseRx, float baseRy, Prim p) {
  float midCurve = p.curve0.x;
  float backCurve = p.curve0.z;
  float bellyCurve = p.curve1.x;
  if (p.curve1.z < 0.5 ||
      (abs(midCurve) <= 1e-4 && abs(backCurve) <= 1e-4 && abs(bellyCurve) <= 1e-4)) {
    return vec3(baseRx, 0.0, baseRy);
  }
  float wMid = abs(midCurve) > 1e-4 ? bodyCurveBell(u, p.curve0.y, 0.45) : 0.0;
  float wBack = abs(backCurve) > 1e-4 ? bodyCurveBell(u, p.curve0.w, 0.45) : 0.0;
  float wBelly = abs(bellyCurve) > 1e-4 ? bodyCurveBell(u, p.curve1.y, 0.45) : 0.0;

  float wx = max(0.04, baseRx * max(0.28, 1.0 + midCurve * 0.58 * wMid));
  float wyMid = max(0.04, baseRy * max(0.35, 1.0 + midCurve * 0.22 * wMid));
  float backOff = backCurve * baseRy * 0.62 * wBack;
  float bellyOff = bellyCurve * baseRy * 0.62 * wBelly;
  float topY = wyMid + backOff;
  float botY = -wyMid - bellyOff;
  float midY = 0.5 * (topY + botY);
  float halfY = max(0.04, 0.5 * (topY - botY));
  return vec3(wx, midY, halfY);
}

float sdEllipsoid(vec3 pt, vec3 sc, float taper, Prim p) {
  float sx = sc.x;
  float sz = sc.z;
  if (abs(taper) > 1e-4) {
    float ty = clamp(pt.y / max(0.02, sc.y), -1.0, 1.0);
    sx = max(0.02, sc.x * (1.0 - taper * 0.15 * ty));
    sz = max(0.02, sc.z * (1.0 - taper * 0.10 * ty));
  }
  float u = clamp(0.5 + 0.5 * (pt.z / max(0.04, sz)), 0.0, 1.0);
  vec3 slice = applyBodyCurveToSlice(u, sx, sc.y, p);
  float irx = 1.0 / max(slice.x, 0.02);
  float iry = 1.0 / max(slice.z, 0.02);
  float irz = 1.0 / max(sz, 0.02);
  float cy = pt.y - slice.y;
  vec3 k0v = vec3(pt.x * irx, cy * iry, pt.z * irz);
  float k0 = length(k0v);
  if (k0 < 1e-6) return -min(slice.x, min(slice.z, sz));
  vec3 k1v = vec3(k0v.x * irx, k0v.y * iry, k0v.z * irz);
  float k1 = length(k1v);
  return (k0 * (k0 - 1.0)) / k1;
}

float sdPearBody(vec3 pt, vec3 sc, float taper, Prim p) {
  float rCap = max(0.04, (sc.x + sc.y) * 0.5);
  float h = max(0.04, sc.z - rCap * 0.72);
  float clampedZ = clamp(pt.z, -h, h);
  float tz = clampedZ / h;
  float baseWx = max(0.04, sc.x * (1.0 - taper * 0.22 * tz));
  float baseWy = max(0.04, sc.y * (1.0 - taper * 0.10 * tz));
  float wz = max(0.04, rCap * 0.72);
  float u = 0.5 + 0.5 * tz;
  vec3 slice = applyBodyCurveToSlice(u, baseWx, baseWy, p);
  float nx = pt.x / slice.x;
  float ny = (pt.y - slice.y) / slice.z;
  float nz = (pt.z - clampedZ) / wz;
  return (length(vec3(nx, ny, nz)) - 1.0) * min(slice.x, min(slice.z, wz));
}

float sdTaperedCapsule(vec3 pt, vec3 sc, float taper, float bend, Prim p) {
  float bx = pt.x - bend * pt.y * pt.y * 0.45;
  float h = max(0.02, sc.y);
  float ty = clamp(pt.y / h, -1.0, 1.0);
  float clampedY = clamp(pt.y, -h, h);
  float baseScale = max(0.15, 1.0 - taper * 0.45 * ty);
  float baseRx = max(0.03, sc.x * baseScale);
  float baseRz = max(0.03, sc.z * baseScale);
  float u = 0.5 + 0.5 * ty;
  vec3 slice = applyBodyCurveToSlice(u, baseRx, baseRz, p);
  float rEff = max(0.03, (slice.x + slice.z) * 0.5);
  float nx = bx * (rEff / slice.x);
  float nz = (pt.z - slice.y) * (rEff / slice.z);
  float dy = pt.y - clampedY;
  return length(vec3(nx, dy, nz)) - rEff;
}

float sdRoundBox(vec3 pt, vec3 sc, float r, Prim p) {
  float u = clamp(0.5 + 0.5 * (pt.z / max(0.04, sc.z)), 0.0, 1.0);
  vec3 slice = applyBodyCurveToSlice(u, sc.x, sc.y, p);
  float rad = min(r, min(slice.x, min(slice.z, sc.z)) * 0.65);
  float qx = abs(pt.x) - max(0.01, slice.x - rad);
  float qy = abs(pt.y - slice.y) - max(0.01, slice.z - rad);
  float qz = abs(pt.z) - max(0.01, sc.z - rad);
  vec3 ov = max(vec3(qx, qy, qz), 0.0);
  return length(ov) + min(max(qx, max(qy, qz)), 0.0) - rad;
}

float sdSmileArc(vec3 pt, vec3 sc, float bend) {
  float w = max(0.05, sc.x);
  float clampedX = clamp(pt.x, -w, w);
  float curveY = (clampedX * clampedX) / max(0.08, w * w) * (0.14 * (bend + 1.0));
  float dy = pt.y - curveY;
  float dz = pt.z / max(0.25, sc.z / max(0.02, sc.y));
  return length(vec3(pt.x - clampedX, dy, dz)) - sc.y;
}

float evalPrimitive(Prim p, vec3 wp) {
  vec3 lp = (p.invMatrix * vec4(wp, 1.0)).xyz;
  vec3 sc = p.scaleAndShape.xyz;
  int shape = int(p.scaleAndShape.w + 0.5);
  float taper = p.params0.x;
  float bend = p.params0.y;
  if (shape == 1) return sdPearBody(lp, sc, taper, p);
  if (shape == 2) return sdTaperedCapsule(lp, sc, taper, bend, p);
  if (shape == 3) return sdRoundBox(lp, sc, 0.14 + taper * 0.1, p);
  if (shape == 4) return sdSmileArc(lp, sc, bend);
  return sdEllipsoid(lp, sc, taper, p);
}

float evaluateSdfDistance(vec3 wp) {
  float d = 1e4;
  bool hasBase = false;
  for (uint i = 0u; i < uPrimCount; i++) {
    Prim p = prims[i];
    int op = int(p.worldPosAndOp.w + 0.5);
    float blend = p.colorAndBlend.w;
    float approx = length(wp - p.worldPosAndOp.xyz) - p.params0.w;
    if (hasBase && op != 2 && approx > d + blend) {
      continue;
    }
    float dp = evalPrimitive(p, wp);
    if (!hasBase && op != 2) {
      d = dp;
      hasBase = true;
      continue;
    }
    if (op == 1) {
      if (dp < d) d = dp;
    } else if (op == 0) {
      float k = max(0.001, blend);
      float h = clamp(0.5 + (0.5 * (dp - d)) / k, 0.0, 1.0);
      d = dp * (1.0 - h) + d * h - k * h * (1.0 - h);
    } else if (op == 2) {
      if (!hasBase) continue;
      float k = max(0.001, blend);
      float ndp = -dp;
      float h = clamp(0.5 - (0.5 * (d - ndp)) / k, 0.0, 1.0);
      d = d * (1.0 - h) + ndp * h + k * h * (1.0 - h);
    }
  }
  return d;
}

vec3 evaluateSdfNormal(vec3 wp, float eps) {
  float dx = evaluateSdfDistance(wp + vec3(eps, 0.0, 0.0)) - evaluateSdfDistance(wp - vec3(eps, 0.0, 0.0));
  float dy = evaluateSdfDistance(wp + vec3(0.0, eps, 0.0)) - evaluateSdfDistance(wp - vec3(0.0, eps, 0.0));
  float dz = evaluateSdfDistance(wp + vec3(0.0, 0.0, eps)) - evaluateSdfDistance(wp - vec3(0.0, 0.0, eps));
  vec3 g = vec3(dx, dy, dz);
  float l = length(g);
  return l > 1e-6 ? (g / l) : vec3(0.0, 1.0, 0.0);
}

void evaluateSdfFull(vec3 wp, out vec3 outCol, out float outRough) {
  float d = 1e4;
  vec3 col = vec3(0.96, 0.93, 0.88);
  float rough = 0.78;
  bool hasBase = false;

  for (uint i = 0u; i < uPrimCount; i++) {
    Prim p = prims[i];
    int op = int(p.worldPosAndOp.w + 0.5);
    float dp = evalPrimitive(p, wp);

    if (!hasBase && op != 2) {
      d = dp;
      col = p.colorAndBlend.rgb;
      rough = p.params0.z;
      hasBase = true;
      continue;
    }

    if (op == 1) {
      if (dp < d) {
        d = dp;
        col = p.colorAndBlend.rgb;
        rough = p.params0.z;
      }
    } else if (op == 0) {
      float k = max(0.001, p.colorAndBlend.w);
      float h = clamp(0.5 + (0.5 * (dp - d)) / k, 0.0, 1.0);
      d = dp * (1.0 - h) + d * h - k * h * (1.0 - h);
      col = p.colorAndBlend.rgb * (1.0 - h) + col * h;
      rough = p.params0.z * (1.0 - h) + rough * h;
    } else if (op == 2) {
      if (!hasBase) continue;
      float k = max(0.001, p.colorAndBlend.w);
      float ndp = -dp;
      float h = clamp(0.5 - (0.5 * (d - ndp)) / k, 0.0, 1.0);
      d = d * (1.0 - h) + ndp * h + k * h * (1.0 - h);
      float cutTint = clamp(1.0 - abs(dp) / (k * 1.4), 0.0, 1.0);
      float mixFactor = cutTint * 0.85;
      col = mix(col, p.colorAndBlend.rgb, mixFactor);
    }
  }
  outCol = col;
  outRough = rough;
}
)GLSL";

static const char* kGlslGridMain = R"GLSL(
layout(local_size_x = 8, local_size_y = 8, local_size_z = 4) in;

layout(std430, binding = 1) writeonly buffer GridOut {
  float gridDist[];
};

uniform vec3 uOrigin;
uniform float uVoxelSize;
uniform uint uSx;
uniform uint uSy;
uniform uint uSz;

void main() {
  uint ix = gl_GlobalInvocationID.x;
  uint iy = gl_GlobalInvocationID.y;
  uint iz = gl_GlobalInvocationID.z;
  if (ix >= uSx || iy >= uSy || iz >= uSz) return;

  vec3 wp = uOrigin + vec3(float(ix), float(iy), float(iz)) * uVoxelSize;
  uint idx = ix + uSx * (iy + uSy * iz);
  gridDist[idx] = evaluateSdfDistance(wp);
}
)GLSL";

static const char* kGlslSamplesMain = R"GLSL(
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;

layout(std430, binding = 1) readonly buffer PointsIn {
  float inPts[];
};

layout(std430, binding = 2) writeonly buffer SamplesOut {
  float outSamples[];
};

uniform uint uPointCount;
uniform float uGradEps;
uniform float uMaxSnapStep;
uniform int uDoSnap;
uniform int uIsXSym;
uniform float uCenterTol;

void main() {
  uint v = gl_GlobalInvocationID.x;
  if (v >= uPointCount) return;

  uint i3 = v * 3u;
  vec3 p = vec3(inPts[i3], inPts[i3 + 1u], inPts[i3 + 2u]);
  bool wasCenter = (uIsXSym != 0) && (abs(p.x) < uCenterTol);

  if (uDoSnap != 0) {
    for (int iter = 0; iter < 3; iter++) {
      float dist = evaluateSdfDistance(p);
      if (abs(dist) < 1e-4) break;
      vec3 g = evaluateSdfNormal(p, uGradEps);
      float stepLen = clamp(dist, -uMaxSnapStep, uMaxSnapStep);
      p -= g * stepLen;
      if (wasCenter) p.x = 0.0;
    }
  }
  if (wasCenter) p.x = 0.0;

  vec3 n = evaluateSdfNormal(p, uGradEps);
  if (wasCenter) n.x = 0.0;

  vec3 col;
  float rough;
  evaluateSdfFull(p, col, rough);

  uint o = v * 10u;
  outSamples[o + 0u] = p.x;
  outSamples[o + 1u] = p.y;
  outSamples[o + 2u] = p.z;
  outSamples[o + 3u] = n.x;
  outSamples[o + 4u] = n.y;
  outSamples[o + 5u] = n.z;
  outSamples[o + 6u] = col.r;
  outSamples[o + 7u] = col.g;
  outSamples[o + 8u] = col.b;
  outSamples[o + 9u] = rough;
}
)GLSL";

// ============================================================================
// Native C++ Baseline x86-64 CPU Fallback (used only if GPU lacks GL 4.3)
// ============================================================================
namespace cpu_fallback {
static inline float clampf(float v, float lo, float hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

static inline float bodyCurveBell(float u, float pos, float halfWidth) {
  float dist = std::fabs(u - pos) / halfWidth;
  if (dist >= 1.0f) return 0.0f;
  float c = std::cos(dist * 1.57079632679f);
  return c * c;
}

static inline void applyBodyCurveToSlice(
    float u, float baseRx, float baseRy, const GpuSdfPrim& p,
    float& outWx, float& outMidY, float& outHalfY) {
  if (p.hasBodyCurve < 0.5f ||
      (std::fabs(p.midCurve) <= 1e-4f &&
       std::fabs(p.backCurve) <= 1e-4f &&
       std::fabs(p.bellyCurve) <= 1e-4f)) {
    outWx = baseRx;
    outMidY = 0.0f;
    outHalfY = baseRy;
    return;
  }
  float wMid = std::fabs(p.midCurve) > 1e-4f ? bodyCurveBell(u, p.midPos, 0.45f) : 0.0f;
  float wBack = std::fabs(p.backCurve) > 1e-4f ? bodyCurveBell(u, p.backPos, 0.45f) : 0.0f;
  float wBelly = std::fabs(p.bellyCurve) > 1e-4f ? bodyCurveBell(u, p.bellyPos, 0.45f) : 0.0f;

  outWx = std::max(0.04f, baseRx * std::max(0.28f, 1.0f + p.midCurve * 0.58f * wMid));
  float wyMid = std::max(0.04f, baseRy * std::max(0.35f, 1.0f + p.midCurve * 0.22f * wMid));
  float backOff = p.backCurve * baseRy * 0.62f * wBack;
  float bellyOff = p.bellyCurve * baseRy * 0.62f * wBelly;
  float topY = wyMid + backOff;
  float botY = -wyMid - bellyOff;
  outMidY = 0.5f * (topY + botY);
  outHalfY = std::max(0.04f, 0.5f * (topY - botY));
}

static inline float hypot3f(float x, float y, float z) {
  return std::sqrt(x * x + y * y + z * z);
}

static float evalPrimitive(const GpuSdfPrim& p, float wpx, float wpy, float wpz) {
  const float* m = p.invMatrix;
  float lx = m[0] * wpx + m[4] * wpy + m[8] * wpz + m[12];
  float ly = m[1] * wpx + m[5] * wpy + m[9] * wpz + m[13];
  float lz = m[2] * wpx + m[6] * wpy + m[10] * wpz + m[14];
  float rx = p.scale[0], ry = p.scale[1], rz = p.scale[2];

  int shape = static_cast<int>(p.shape + 0.5f);
  if (shape == 1) {
    float rCap = std::max(0.04f, (rx + ry) * 0.5f);
    float h = std::max(0.04f, rz - rCap * 0.72f);
    float clampedZ = clampf(lz, -h, h);
    float tz = clampedZ / h;
    float baseWx = std::max(0.04f, rx * (1.0f - p.taper * 0.22f * tz));
    float baseWy = std::max(0.04f, ry * (1.0f - p.taper * 0.10f * tz));
    float capWz = std::max(0.04f, rCap * 0.72f);
    float sliceWx, midY, halfY;
    applyBodyCurveToSlice(0.5f + 0.5f * tz, baseWx, baseWy, p, sliceWx, midY, halfY);
    float nx = lx / sliceWx;
    float ny = (ly - midY) / halfY;
    float nz = (lz - clampedZ) / capWz;
    return (hypot3f(nx, ny, nz) - 1.0f) * std::min(sliceWx, std::min(halfY, capWz));
  }
  if (shape == 2) {
    float bx = lx - p.bend * ly * ly * 0.45f;
    float h = std::max(0.02f, ry);
    float ty = clampf(ly / h, -1.0f, 1.0f);
    float clampedY = clampf(ly, -h, h);
    float baseScale = std::max(0.15f, 1.0f - p.taper * 0.45f * ty);
    float baseRx = std::max(0.03f, rx * baseScale);
    float baseRz = std::max(0.03f, rz * baseScale);
    float sliceWx, midZ, halfZ;
    applyBodyCurveToSlice(0.5f + 0.5f * ty, baseRx, baseRz, p, sliceWx, midZ, halfZ);
    float rEff = std::max(0.03f, (sliceWx + halfZ) * 0.5f);
    float nx = bx * (rEff / sliceWx);
    float nz = (lz - midZ) * (rEff / halfZ);
    float dy = ly - clampedY;
    return hypot3f(nx, dy, nz) - rEff;
  }
  if (shape == 3) {
    float u = clampf(0.5f + 0.5f * (lz / std::max(0.04f, rz)), 0.0f, 1.0f);
    float sliceWx, midY, halfY;
    applyBodyCurveToSlice(u, rx, ry, p, sliceWx, midY, halfY);
    float rad = std::min(0.14f + p.taper * 0.1f, std::min(sliceWx, std::min(halfY, rz)) * 0.65f);
    float qx = std::fabs(lx) - std::max(0.01f, sliceWx - rad);
    float qy = std::fabs(ly - midY) - std::max(0.01f, halfY - rad);
    float qz = std::fabs(lz) - std::max(0.01f, rz - rad);
    return hypot3f(std::max(qx, 0.0f), std::max(qy, 0.0f), std::max(qz, 0.0f)) +
           std::min(std::max(qx, std::max(qy, qz)), 0.0f) - rad;
  }
  if (shape == 4) {
    float w = std::max(0.05f, rx);
    float clampedX = clampf(lx, -w, w);
    float curveY = (clampedX * clampedX) / std::max(0.08f, w * w) * (0.14f * (p.bend + 1.0f));
    float dy = ly - curveY;
    float dz = lz / std::max(0.25f, rz / std::max(0.02f, ry));
    return hypot3f(lx - clampedX, dy, dz) - ry;
  }

  float sx = rx, sz = rz;
  if (std::fabs(p.taper) > 1e-4f) {
    float ty = clampf(ly / std::max(0.02f, ry), -1.0f, 1.0f);
    sx = std::max(0.02f, rx * (1.0f - p.taper * 0.15f * ty));
    sz = std::max(0.02f, rz * (1.0f - p.taper * 0.10f * ty));
  }
  float u = clampf(0.5f + 0.5f * (lz / std::max(0.04f, sz)), 0.0f, 1.0f);
  float sliceWx, midY, halfY;
  applyBodyCurveToSlice(u, sx, ry, p, sliceWx, midY, halfY);
  float irx = 1.0f / std::max(sliceWx, 0.02f);
  float iry = 1.0f / std::max(halfY, 0.02f);
  float irz = 1.0f / std::max(sz, 0.02f);
  float cy = ly - midY;
  float k0x = lx * irx, k0y = cy * iry, k0z = lz * irz;
  float k0 = hypot3f(k0x, k0y, k0z);
  if (k0 < 1e-6f) return -std::min(sliceWx, std::min(halfY, sz));
  float k1 = hypot3f(k0x * irx, k0y * iry, k0z * irz);
  return (k0 * (k0 - 1.0f)) / k1;
}

static float evalDist(const std::vector<GpuSdfPrim>& prims, float x, float y, float z) {
  float d = 1e4f;
  bool hasBase = false;
  for (const auto& p : prims) {
    int op = static_cast<int>(p.op + 0.5f);
    float approx = hypot3f(x - p.worldPos[0], y - p.worldPos[1], z - p.worldPos[2]) - p.boundRadius;
    if (hasBase && op != 2 && approx > d + p.blend) continue;
    float dp = evalPrimitive(p, x, y, z);
    if (!hasBase && op != 2) {
      d = dp;
      hasBase = true;
      continue;
    }
    if (op == 1) {
      if (dp < d) d = dp;
    } else if (op == 0) {
      float k = std::max(0.001f, p.blend);
      float h = clampf(0.5f + (0.5f * (dp - d)) / k, 0.0f, 1.0f);
      d = dp * (1.0f - h) + d * h - k * h * (1.0f - h);
    } else if (op == 2) {
      if (!hasBase) continue;
      float k = std::max(0.001f, p.blend);
      float ndp = -dp;
      float h = clampf(0.5f - (0.5f * (d - ndp)) / k, 0.0f, 1.0f);
      d = d * (1.0f - h) + ndp * h + k * h * (1.0f - h);
    }
  }
  return d;
}

static void evalNormal(const std::vector<GpuSdfPrim>& prims, float x, float y, float z, float eps,
                       float& nx, float& ny, float& nz) {
  float dx = evalDist(prims, x + eps, y, z) - evalDist(prims, x - eps, y, z);
  float dy = evalDist(prims, x, y + eps, z) - evalDist(prims, x, y - eps, z);
  float dz = evalDist(prims, x, y, z + eps) - evalDist(prims, x, y, z - eps);
  float l = hypot3f(dx, dy, dz);
  if (l > 1e-6f) {
    nx = dx / l;
    ny = dy / l;
    nz = dz / l;
  } else {
    nx = 0.0f;
    ny = 1.0f;
    nz = 0.0f;
  }
}

static void evalFull(const std::vector<GpuSdfPrim>& prims, float x, float y, float z,
                     float& r, float& g, float& b, float& rough) {
  float d = 1e4f;
  r = 0.96f;
  g = 0.93f;
  b = 0.88f;
  rough = 0.78f;
  bool hasBase = false;
  for (const auto& p : prims) {
    int op = static_cast<int>(p.op + 0.5f);
    float dp = evalPrimitive(p, x, y, z);
    if (!hasBase && op != 2) {
      d = dp;
      r = p.color[0];
      g = p.color[1];
      b = p.color[2];
      rough = p.roughness;
      hasBase = true;
      continue;
    }
    if (op == 1) {
      if (dp < d) {
        d = dp;
        r = p.color[0];
        g = p.color[1];
        b = p.color[2];
        rough = p.roughness;
      }
    } else if (op == 0) {
      float k = std::max(0.001f, p.blend);
      float h = clampf(0.5f + (0.5f * (dp - d)) / k, 0.0f, 1.0f);
      d = dp * (1.0f - h) + d * h - k * h * (1.0f - h);
      r = p.color[0] * (1.0f - h) + r * h;
      g = p.color[1] * (1.0f - h) + g * h;
      b = p.color[2] * (1.0f - h) + b * h;
      rough = p.roughness * (1.0f - h) + rough * h;
    } else if (op == 2) {
      if (!hasBase) continue;
      float k = std::max(0.001f, p.blend);
      float ndp = -dp;
      float h = clampf(0.5f - (0.5f * (d - ndp)) / k, 0.0f, 1.0f);
      d = d * (1.0f - h) + ndp * h + k * h * (1.0f - h);
      float cutTint = clampf(1.0f - std::fabs(dp) / (k * 1.4f), 0.0f, 1.0f);
      float mixFactor = cutTint * 0.85f;
      r = r * (1.0f - mixFactor) + p.color[0] * mixFactor;
      g = g * (1.0f - mixFactor) + p.color[1] * mixFactor;
      b = b * (1.0f - mixFactor) + p.color[2] * mixFactor;
    }
  }
}

static void evalGridMt(const std::vector<GpuSdfPrim>& prims, float ox, float oy, float oz,
                       float voxelSize, uint32_t sx, uint32_t sy, uint32_t sz,
                       std::vector<float>& out) {
  out.resize(static_cast<size_t>(sx) * sy * sz);
  unsigned hw = std::max(1u, std::min(8u, std::thread::hardware_concurrency()));
  std::vector<std::thread> workers;
  for (unsigned t = 0; t < hw; t++) {
    workers.emplace_back([&, t]() {
      for (uint32_t iz = t; iz < sz; iz += hw) {
        float wz = oz + static_cast<float>(iz) * voxelSize;
        for (uint32_t iy = 0; iy < sy; iy++) {
          float wy = oy + static_cast<float>(iy) * voxelSize;
          size_t row = (static_cast<size_t>(iy) + sy * iz) * sx;
          for (uint32_t ix = 0; ix < sx; ix++) {
            float wx = ox + static_cast<float>(ix) * voxelSize;
            out[row + ix] = evalDist(prims, wx, wy, wz);
          }
        }
      }
    });
  }
  for (auto& w : workers) w.join();
}

static void evalSamplesMt(const std::vector<GpuSdfPrim>& prims, const std::vector<float>& pts,
                          uint32_t count, float gradEps, float maxSnap, bool doSnap, bool xSym,
                          float centerTol, std::vector<float>& out) {
  out.resize(static_cast<size_t>(count) * 10);
  unsigned hw = std::max(1u, std::min(8u, std::thread::hardware_concurrency()));
  std::vector<std::thread> workers;
  for (unsigned t = 0; t < hw; t++) {
    workers.emplace_back([&, t]() {
      for (uint32_t v = t; v < count; v += hw) {
        float px = pts[v * 3 + 0];
        float py = pts[v * 3 + 1];
        float pz = pts[v * 3 + 2];
        bool wasCenter = xSym && std::fabs(px) < centerTol;
        if (doSnap) {
          for (int iter = 0; iter < 3; iter++) {
            float dist = evalDist(prims, px, py, pz);
            if (std::fabs(dist) < 1e-4f) break;
            float gx, gy, gz;
            evalNormal(prims, px, py, pz, gradEps, gx, gy, gz);
            float stepLen = clampf(dist, -maxSnap, maxSnap);
            px -= gx * stepLen;
            py -= gy * stepLen;
            pz -= gz * stepLen;
            if (wasCenter) px = 0.0f;
          }
        }
        if (wasCenter) px = 0.0f;
        float nx, ny, nz;
        evalNormal(prims, px, py, pz, gradEps, nx, ny, nz);
        if (wasCenter) nx = 0.0f;
        float r, g, b, rough;
        evalFull(prims, px, py, pz, r, g, b, rough);
        size_t o = static_cast<size_t>(v) * 10;
        out[o + 0] = px;
        out[o + 1] = py;
        out[o + 2] = pz;
        out[o + 3] = nx;
        out[o + 4] = ny;
        out[o + 5] = nz;
        out[o + 6] = r;
        out[o + 7] = g;
        out[o + 8] = b;
        out[o + 9] = rough;
      }
    });
  }
  for (auto& w : workers) w.join();
}
} // namespace cpu_fallback

// ============================================================================
// Dedicated OpenGL 4.3 Compute Worker Context
// ============================================================================
struct GlJob {
  enum Kind { GRID, SAMPLES } kind;
  std::vector<GpuSdfPrim> prims;
  float origin[3] = {0, 0, 0};
  float voxelSize = 0.05f;
  uint32_t dims[3] = {0, 0, 0};

  std::vector<float> inPoints;
  uint32_t pointCount = 0;
  float gradEps = 0.01f;
  float maxSnap = 0.05f;
  bool doSnap = true;
  bool isXSym = false;
  float centerTol = 0.005f;

  std::vector<float> outFloats;
  std::mutex doneMtx;
  std::condition_variable doneCv;
  bool done = false;
};

struct GlEngineState {
  std::atomic<bool> ready{false};
  std::atomic<bool> hasCompute{false};
  std::atomic<bool> stop{false};
  std::string glVendor;
  std::string glRenderer;
  std::string glVersion;
  std::string initNote;

  HWND hwnd = nullptr;
  HDC hdc = nullptr;
  HGLRC hglrc = nullptr;
  GLuint progGrid = 0;
  GLuint progSamples = 0;
  GLuint ssboPrims = 0;
  GLuint ssboIn = 0;
  GLuint ssboOut = 0;

  std::mutex queueMtx;
  std::condition_variable queueCv;
  std::queue<GlJob*> jobs;
};

static GlEngineState g_gl;

static GLuint compileComputeProgram(const char* srcMain, std::string& errOut) {
  std::string fullSrc = std::string(kGlslCommonSdf) + "\n" + srcMain;
  // Move #version line to the very first line cleanly
  const char* vTag = "#version 430 core";
  size_t pos = fullSrc.find(vTag);
  if (pos != std::string::npos) {
    fullSrc.erase(pos, strlen(vTag));
    fullSrc = std::string(vTag) + "\n" + fullSrc;
  }
  const GLchar* cStr = fullSrc.c_str();
  GLuint sh = p_glCreateShader(GL_COMPUTE_SHADER);
  p_glShaderSource(sh, 1, &cStr, nullptr);
  p_glCompileShader(sh);
  GLint ok = 0;
  p_glGetShaderiv(sh, GL_COMPILE_STATUS, &ok);
  if (!ok) {
    GLint len = 0;
    p_glGetShaderiv(sh, GL_INFO_LOG_LENGTH, &len);
    std::string log(std::max(1, len), '\0');
    p_glGetShaderInfoLog(sh, len, nullptr, &log[0]);
    errOut = log;
    p_glDeleteShader(sh);
    return 0;
  }
  GLuint prog = p_glCreateProgram();
  p_glAttachShader(prog, sh);
  p_glLinkProgram(prog);
  p_glDeleteShader(sh);
  p_glGetProgramiv(prog, GL_LINK_STATUS, &ok);
  if (!ok) {
    GLint len = 0;
    p_glGetProgramiv(prog, GL_INFO_LOG_LENGTH, &len);
    std::string log(std::max(1, len), '\0');
    p_glGetProgramInfoLog(prog, len, nullptr, &log[0]);
    errOut = log;
    p_glDeleteProgram(prog);
    return 0;
  }
  return prog;
}

static bool initOpenGL43OnCurrentThread() {
  WNDCLASSA wc{};
  wc.lpfnWndProc = DefWindowProcA;
  wc.hInstance = GetModuleHandleA(nullptr);
  wc.lpszClassName = "WhimsyGlComputeHiddenWnd";
  RegisterClassA(&wc);

  g_gl.hwnd = CreateWindowExA(
      0, wc.lpszClassName, "WhimsyGlHidden", WS_OVERLAPPEDWINDOW,
      0, 0, 64, 64, nullptr, nullptr, wc.hInstance, nullptr);
  if (!g_gl.hwnd) {
    g_gl.initNote = "CreateWindowExA failed";
    return false;
  }
  g_gl.hdc = GetDC(g_gl.hwnd);

  PIXELFORMATDESCRIPTOR pfd{};
  pfd.nSize = sizeof(pfd);
  pfd.nVersion = 1;
  pfd.dwFlags = PFD_DRAW_TO_WINDOW | PFD_SUPPORT_OPENGL | PFD_DOUBLEBUFFER;
  pfd.iPixelType = PFD_TYPE_RGBA;
  pfd.cColorBits = 24;

  int pf = ChoosePixelFormat(g_gl.hdc, &pfd);
  if (!pf || !SetPixelFormat(g_gl.hdc, pf, &pfd)) {
    g_gl.initNote = "SetPixelFormat failed";
    return false;
  }

  HGLRC tempCtx = wglCreateContext(g_gl.hdc);
  if (!tempCtx || !wglMakeCurrent(g_gl.hdc, tempCtx)) {
    g_gl.initNote = "wglCreateContext failed";
    return false;
  }

  auto wglCreateAttribs = reinterpret_cast<PFN_wglCreateContextAttribsARB>(
      wglGetProcAddress("wglCreateContextAttribsARB"));
  if (wglCreateAttribs) {
    const int attribs43[] = {
        WGL_CONTEXT_MAJOR_VERSION_ARB, 4,
        WGL_CONTEXT_MINOR_VERSION_ARB, 3,
        WGL_CONTEXT_PROFILE_MASK_ARB, WGL_CONTEXT_CORE_PROFILE_BIT_ARB,
        0};
    HGLRC coreCtx = wglCreateAttribs(g_gl.hdc, nullptr, attribs43);
    if (coreCtx) {
      wglMakeCurrent(nullptr, nullptr);
      wglDeleteContext(tempCtx);
      wglMakeCurrent(g_gl.hdc, coreCtx);
      g_gl.hglrc = coreCtx;
    } else {
      g_gl.hglrc = tempCtx;
    }
  } else {
    g_gl.hglrc = tempCtx;
  }

  const char* v = reinterpret_cast<const char*>(glGetString(GL_VENDOR));
  const char* r = reinterpret_cast<const char*>(glGetString(GL_RENDERER));
  const char* ver = reinterpret_cast<const char*>(glGetString(GL_VERSION));
  g_gl.glVendor = v ? v : "Unknown";
  g_gl.glRenderer = r ? r : "Unknown";
  g_gl.glVersion = ver ? ver : "0.0";

  int major = 0, minor = 0;
  if (ver) sscanf(ver, "%d.%d", &major, &minor);
  if (major < 4 || (major == 4 && minor < 3)) {
    g_gl.initNote = "OpenGL < 4.3, using baseline C++ CPU evaluator";
    return false;
  }

  bool ok =
      loadGlProc(p_glCreateShader, "glCreateShader") &&
      loadGlProc(p_glShaderSource, "glShaderSource") &&
      loadGlProc(p_glCompileShader, "glCompileShader") &&
      loadGlProc(p_glGetShaderiv, "glGetShaderiv") &&
      loadGlProc(p_glGetShaderInfoLog, "glGetShaderInfoLog") &&
      loadGlProc(p_glDeleteShader, "glDeleteShader") &&
      loadGlProc(p_glCreateProgram, "glCreateProgram") &&
      loadGlProc(p_glAttachShader, "glAttachShader") &&
      loadGlProc(p_glLinkProgram, "glLinkProgram") &&
      loadGlProc(p_glGetProgramiv, "glGetProgramiv") &&
      loadGlProc(p_glGetProgramInfoLog, "glGetProgramInfoLog") &&
      loadGlProc(p_glDeleteProgram, "glDeleteProgram") &&
      loadGlProc(p_glUseProgram, "glUseProgram") &&
      loadGlProc(p_glDispatchCompute, "glDispatchCompute") &&
      loadGlProc(p_glMemoryBarrier, "glMemoryBarrier") &&
      loadGlProc(p_glGenBuffers, "glGenBuffers") &&
      loadGlProc(p_glDeleteBuffers, "glDeleteBuffers") &&
      loadGlProc(p_glBindBuffer, "glBindBuffer") &&
      loadGlProc(p_glBufferData, "glBufferData") &&
      loadGlProc(p_glBufferSubData, "glBufferSubData") &&
      loadGlProc(p_glGetBufferSubData, "glGetBufferSubData") &&
      loadGlProc(p_glBindBufferBase, "glBindBufferBase") &&
      loadGlProc(p_glGetUniformLocation, "glGetUniformLocation") &&
      loadGlProc(p_glUniform1ui, "glUniform1ui") &&
      loadGlProc(p_glUniform1i, "glUniform1i") &&
      loadGlProc(p_glUniform1f, "glUniform1f") &&
      loadGlProc(p_glUniform3f, "glUniform3f");

  if (!ok) {
    g_gl.initNote = "Missing OpenGL 4.3 entry points, using C++ CPU evaluator";
    return false;
  }

  std::string err;
  g_gl.progGrid = compileComputeProgram(kGlslGridMain, err);
  if (!g_gl.progGrid) {
    g_gl.initNote = "Grid shader compile error: " + err;
    return false;
  }
  g_gl.progSamples = compileComputeProgram(kGlslSamplesMain, err);
  if (!g_gl.progSamples) {
    g_gl.initNote = "Samples shader compile error: " + err;
    return false;
  }

  p_glGenBuffers(1, &g_gl.ssboPrims);
  p_glGenBuffers(1, &g_gl.ssboIn);
  p_glGenBuffers(1, &g_gl.ssboOut);
  g_gl.initNote = "OpenGL 4.3 Compute Shader Active";
  return true;
}

static void glWorkerThreadFunc() {
  bool gpuOk = initOpenGL43OnCurrentThread();
  g_gl.hasCompute.store(gpuOk);
  g_gl.ready.store(true);

  std::fprintf(stderr,
               "[WhimsyGL] Vendor=%s | Renderer=%s | GL=%s | Compute=%s (%s)\n",
               g_gl.glVendor.c_str(), g_gl.glRenderer.c_str(),
               g_gl.glVersion.c_str(), gpuOk ? "ON" : "OFF",
               g_gl.initNote.c_str());

  while (!g_gl.stop.load()) {
    GlJob* job = nullptr;
    {
      std::unique_lock<std::mutex> lk(g_gl.queueMtx);
      g_gl.queueCv.wait(lk, []() { return g_gl.stop.load() || !g_gl.jobs.empty(); });
      if (g_gl.stop.load()) break;
      job = g_gl.jobs.front();
      g_gl.jobs.pop();
    }

    if (!job) continue;

    if (g_gl.hasCompute.load()) {
      p_glBindBuffer(GL_SHADER_STORAGE_BUFFER, g_gl.ssboPrims);
      p_glBufferData(GL_SHADER_STORAGE_BUFFER,
                     static_cast<GLsizeiptr>(job->prims.size() * sizeof(GpuSdfPrim)),
                     job->prims.data(), GL_DYNAMIC_DRAW);
      p_glBindBufferBase(GL_SHADER_STORAGE_BUFFER, 0, g_gl.ssboPrims);

      if (job->kind == GlJob::GRID) {
        size_t total = static_cast<size_t>(job->dims[0]) * job->dims[1] * job->dims[2];
        job->outFloats.resize(total);

        p_glBindBuffer(GL_SHADER_STORAGE_BUFFER, g_gl.ssboOut);
        p_glBufferData(GL_SHADER_STORAGE_BUFFER,
                       static_cast<GLsizeiptr>(total * sizeof(float)), nullptr, GL_DYNAMIC_READ);
        p_glBindBufferBase(GL_SHADER_STORAGE_BUFFER, 1, g_gl.ssboOut);

        p_glUseProgram(g_gl.progGrid);
        p_glUniform1ui(p_glGetUniformLocation(g_gl.progGrid, "uPrimCount"),
                       static_cast<GLuint>(job->prims.size()));
        p_glUniform3f(p_glGetUniformLocation(g_gl.progGrid, "uOrigin"),
                      job->origin[0], job->origin[1], job->origin[2]);
        p_glUniform1f(p_glGetUniformLocation(g_gl.progGrid, "uVoxelSize"), job->voxelSize);
        p_glUniform1ui(p_glGetUniformLocation(g_gl.progGrid, "uSx"), job->dims[0]);
        p_glUniform1ui(p_glGetUniformLocation(g_gl.progGrid, "uSy"), job->dims[1]);
        p_glUniform1ui(p_glGetUniformLocation(g_gl.progGrid, "uSz"), job->dims[2]);

        GLuint gx = (job->dims[0] + 7u) / 8u;
        GLuint gy = (job->dims[1] + 7u) / 8u;
        GLuint gz = (job->dims[2] + 3u) / 4u;
        p_glDispatchCompute(gx, gy, gz);
        p_glMemoryBarrier(GL_SHADER_STORAGE_BARRIER_BIT | GL_BUFFER_UPDATE_BARRIER_BIT);

        p_glBindBuffer(GL_SHADER_STORAGE_BUFFER, g_gl.ssboOut);
        p_glGetBufferSubData(GL_SHADER_STORAGE_BUFFER, 0,
                             static_cast<GLsizeiptr>(total * sizeof(float)),
                             job->outFloats.data());
      } else {
        size_t outCount = static_cast<size_t>(job->pointCount) * 10;
        job->outFloats.resize(outCount);

        p_glBindBuffer(GL_SHADER_STORAGE_BUFFER, g_gl.ssboIn);
        p_glBufferData(GL_SHADER_STORAGE_BUFFER,
                       static_cast<GLsizeiptr>(job->inPoints.size() * sizeof(float)),
                       job->inPoints.data(), GL_DYNAMIC_DRAW);
        p_glBindBufferBase(GL_SHADER_STORAGE_BUFFER, 1, g_gl.ssboIn);

        p_glBindBuffer(GL_SHADER_STORAGE_BUFFER, g_gl.ssboOut);
        p_glBufferData(GL_SHADER_STORAGE_BUFFER,
                       static_cast<GLsizeiptr>(outCount * sizeof(float)), nullptr, GL_DYNAMIC_READ);
        p_glBindBufferBase(GL_SHADER_STORAGE_BUFFER, 2, g_gl.ssboOut);

        p_glUseProgram(g_gl.progSamples);
        p_glUniform1ui(p_glGetUniformLocation(g_gl.progSamples, "uPrimCount"),
                       static_cast<GLuint>(job->prims.size()));
        p_glUniform1ui(p_glGetUniformLocation(g_gl.progSamples, "uPointCount"), job->pointCount);
        p_glUniform1f(p_glGetUniformLocation(g_gl.progSamples, "uGradEps"), job->gradEps);
        p_glUniform1f(p_glGetUniformLocation(g_gl.progSamples, "uMaxSnapStep"), job->maxSnap);
        p_glUniform1i(p_glGetUniformLocation(g_gl.progSamples, "uDoSnap"), job->doSnap ? 1 : 0);
        p_glUniform1i(p_glGetUniformLocation(g_gl.progSamples, "uIsXSym"), job->isXSym ? 1 : 0);
        p_glUniform1f(p_glGetUniformLocation(g_gl.progSamples, "uCenterTol"), job->centerTol);

        GLuint gx = (job->pointCount + 63u) / 64u;
        p_glDispatchCompute(gx, 1, 1);
        p_glMemoryBarrier(GL_SHADER_STORAGE_BARRIER_BIT | GL_BUFFER_UPDATE_BARRIER_BIT);

        p_glBindBuffer(GL_SHADER_STORAGE_BUFFER, g_gl.ssboOut);
        p_glGetBufferSubData(GL_SHADER_STORAGE_BUFFER, 0,
                             static_cast<GLsizeiptr>(outCount * sizeof(float)),
                             job->outFloats.data());
      }
    } else {
      if (job->kind == GlJob::GRID) {
        cpu_fallback::evalGridMt(job->prims, job->origin[0], job->origin[1], job->origin[2],
                                 job->voxelSize, job->dims[0], job->dims[1], job->dims[2],
                                 job->outFloats);
      } else {
        cpu_fallback::evalSamplesMt(job->prims, job->inPoints, job->pointCount, job->gradEps,
                                    job->maxSnap, job->doSnap, job->isXSym, job->centerTol,
                                    job->outFloats);
      }
    }

    {
      std::lock_guard<std::mutex> dlk(job->doneMtx);
      job->done = true;
    }
    job->doneCv.notify_one();
  }

  if (g_gl.ssboPrims) p_glDeleteBuffers(1, &g_gl.ssboPrims);
  if (g_gl.ssboIn) p_glDeleteBuffers(1, &g_gl.ssboIn);
  if (g_gl.ssboOut) p_glDeleteBuffers(1, &g_gl.ssboOut);
  if (g_gl.progGrid) p_glDeleteProgram(g_gl.progGrid);
  if (g_gl.progSamples) p_glDeleteProgram(g_gl.progSamples);
  if (g_gl.hglrc) {
    wglMakeCurrent(nullptr, nullptr);
    wglDeleteContext(g_gl.hglrc);
  }
  if (g_gl.hdc && g_gl.hwnd) ReleaseDC(g_gl.hwnd, g_gl.hdc);
  if (g_gl.hwnd) DestroyWindow(g_gl.hwnd);
}

static void submitGlJob(GlJob& job) {
  {
    std::lock_guard<std::mutex> lk(g_gl.queueMtx);
    g_gl.jobs.push(&job);
  }
  g_gl.queueCv.notify_one();
  std::unique_lock<std::mutex> dlk(job.doneMtx);
  job.doneCv.wait(dlk, [&]() { return job.done; });
}

// ============================================================================
// Local JSON File Storage Helpers (Pure Win32 + C stdio, no extra libs)
// ============================================================================
static bool winDirExists(const std::string& p) {
  DWORD attr = GetFileAttributesA(p.c_str());
  return attr != INVALID_FILE_ATTRIBUTES && (attr & FILE_ATTRIBUTE_DIRECTORY) != 0;
}

static void ensureDirRecursive(const std::string& rawPath) {
  if (rawPath.empty()) return;
  std::string path = rawPath;
  for (char& c : path) {
    if (c == '/') c = '\\';
  }
  for (size_t i = 0; i < path.size(); i++) {
    if (path[i] == '\\' && i > 0) {
      // Skip drive root like "C:\"
      if (i == 2 && path[1] == ':') continue;
      std::string sub = path.substr(0, i);
      CreateDirectoryA(sub.c_str(), nullptr);
    }
  }
  CreateDirectoryA(path.c_str(), nullptr);
}

static std::string getExeDirPath() {
  char buf[MAX_PATH] = {};
  DWORD len = GetModuleFileNameA(nullptr, buf, MAX_PATH);
  if (len == 0 || len >= MAX_PATH) return ".";
  std::string full(buf, len);
  size_t pos = full.find_last_of("\\/");
  return pos == std::string::npos ? "." : full.substr(0, pos);
}

static std::string getCurrentDirPath() {
  char buf[MAX_PATH] = {};
  DWORD len = GetCurrentDirectoryA(MAX_PATH, buf);
  if (len == 0 || len >= MAX_PATH) return ".";
  return std::string(buf, len);
}

static std::string joinWinPath(const std::string& a, const std::string& b) {
  if (a.empty()) return b;
  char last = a.back();
  if (last == '\\' || last == '/') return a + b;
  return a + "\\" + b;
}

static std::string resolveJsonStorageRoot() {
  // 1. If running inside or near the project repo, write directly to src/data
  std::string bases[2] = {getCurrentDirPath(), getExeDirPath()};
  for (int b = 0; b < 2; b++) {
    std::string cur = bases[b];
    for (int depth = 0; depth < 4; depth++) {
      std::string candidate = joinWinPath(cur, "src\\data");
      if (winDirExists(joinWinPath(candidate, "animals"))) {
        return candidate;
      }
      size_t pos = cur.find_last_of("\\/");
      if (pos == std::string::npos || (pos == 2 && cur[1] == ':')) break;
      cur = cur.substr(0, pos);
    }
  }

  // 2. Installed .exe anywhere on Windows: use %USERPROFILE%\Documents\WhimsySculpt\json
  char envBuf[MAX_PATH] = {};
  if (GetEnvironmentVariableA("USERPROFILE", envBuf, MAX_PATH) > 0) {
    std::string docs = joinWinPath(envBuf, "Documents");
    if (winDirExists(docs)) {
      std::string root = joinWinPath(joinWinPath(docs, "WhimsySculpt"), "json");
      ensureDirRecursive(joinWinPath(root, "animals"));
      return root;
    }
  }
  if (GetEnvironmentVariableA("LOCALAPPDATA", envBuf, MAX_PATH) > 0) {
    std::string root = joinWinPath(joinWinPath(envBuf, "WhimsySculpt"), "json");
    ensureDirRecursive(joinWinPath(root, "animals"));
    return root;
  }

  std::string fallback = joinWinPath(getExeDirPath(), "WhimsySculpt_JSON");
  ensureDirRecursive(joinWinPath(fallback, "animals"));
  return fallback;
}

static std::string sanitizeSlug(const std::string& raw, const char* fallback) {
  std::string out;
  out.reserve(raw.size());
  for (char c : raw) {
    unsigned char uc = static_cast<unsigned char>(c);
    if (std::isalnum(uc) || c == '-' || c == '_') {
      out += c;
    }
  }
  return out.empty() ? std::string(fallback) : out;
}

static std::string urlDecodeSimple(const std::string& in) {
  std::string out;
  out.reserve(in.size());
  for (size_t i = 0; i < in.size(); i++) {
    if (in[i] == '%' && i + 2 < in.size()) {
      char hex[3] = {in[i + 1], in[i + 2], '\0'};
      char* endp = nullptr;
      long val = std::strtol(hex, &endp, 16);
      if (endp == hex + 2) {
        out += static_cast<char>(val);
        i += 2;
        continue;
      }
    } else if (in[i] == '+') {
      out += ' ';
      continue;
    }
    out += in[i];
  }
  return out;
}

static std::string getQueryParam(const std::string& query, const std::string& key) {
  size_t pos = 0;
  while (pos < query.size()) {
    size_t amp = query.find('&', pos);
    std::string pair = amp == std::string::npos ? query.substr(pos) : query.substr(pos, amp - pos);
    size_t eq = pair.find('=');
    if (eq != std::string::npos) {
      std::string k = urlDecodeSimple(pair.substr(0, eq));
      if (k == key) return urlDecodeSimple(pair.substr(eq + 1));
    }
    if (amp == std::string::npos) break;
    pos = amp + 1;
  }
  return "";
}

static bool readTextFile(const std::string& filePath, std::string& out) {
  std::FILE* fp = std::fopen(filePath.c_str(), "rb");
  if (!fp) return false;
  std::fseek(fp, 0, SEEK_END);
  long sz = std::ftell(fp);
  std::fseek(fp, 0, SEEK_SET);
  if (sz <= 0 || sz > 32 * 1024 * 1024) {
    std::fclose(fp);
    return false;
  }
  out.resize(static_cast<size_t>(sz));
  size_t got = std::fread(&out[0], 1, static_cast<size_t>(sz), fp);
  std::fclose(fp);
  out.resize(got);
  return got > 0;
}

static bool writeTextFileAtomic(const std::string& filePath, const char* data, size_t len) {
  std::string tmpPath = filePath + ".tmp";
  std::FILE* fp = std::fopen(tmpPath.c_str(), "wb");
  if (!fp) return false;
  size_t written = len > 0 ? std::fwrite(data, 1, len, fp) : 0;
  std::fclose(fp);
  if (written != len) {
    DeleteFileA(tmpPath.c_str());
    return false;
  }
  if (!MoveFileExA(tmpPath.c_str(), filePath.c_str(), MOVEFILE_REPLACE_EXISTING)) {
    DeleteFileA(filePath.c_str());
    if (!MoveFileExA(tmpPath.c_str(), filePath.c_str(), MOVEFILE_REPLACE_EXISTING)) {
      DeleteFileA(tmpPath.c_str());
      return false;
    }
  }
  return true;
}

static std::string trimLeftWhitespace(const std::string& s) {
  size_t i = 0;
  while (i < s.size() && static_cast<unsigned char>(s[i]) <= ' ') i++;
  return s.substr(i);
}

static bool looksLikeJsonObject(const std::string& s) {
  std::string t = trimLeftWhitespace(s);
  return !t.empty() && t[0] == '{';
}

static void collectJsonPresetsInDir(const std::string& dir,
                                    std::vector<std::pair<std::string, std::string>>& outEntries) {
  WIN32_FIND_DATAA fd{};
  HANDLE hFind = FindFirstFileA(joinWinPath(dir, "*").c_str(), &fd);
  if (hFind == INVALID_HANDLE_VALUE) return;
  do {
    std::string name = fd.cFileName;
    if (name == "." || name == "..") continue;
    std::string full = joinWinPath(dir, name);
    if (fd.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY) {
      collectJsonPresetsInDir(full, outEntries);
    } else if (name.size() > 5 && name.substr(name.size() - 5) == ".json") {
      std::string slug = name.substr(0, name.size() - 5);
      std::string content;
      if (readTextFile(full, content) && looksLikeJsonObject(content)) {
        outEntries.push_back({slug, content});
      }
    }
  } while (FindNextFileA(hFind, &fd));
  FindClose(hFind);
}

static void openFolderInExplorer(const std::string& folderPath) {
  typedef HINSTANCE(WINAPI* PFN_ShellExecuteA)(HWND, LPCSTR, LPCSTR, LPCSTR, LPCSTR, INT);
  HMODULE hShell = LoadLibraryA("shell32.dll");
  if (!hShell) return;
  void* rawFn = reinterpret_cast<void*>(GetProcAddress(hShell, "ShellExecuteA"));
  auto pShellExec = reinterpret_cast<PFN_ShellExecuteA>(rawFn);
  if (pShellExec) {
    pShellExec(nullptr, "open", folderPath.c_str(), nullptr, nullptr, SW_SHOWNORMAL);
  }
  FreeLibrary(hShell);
}

static std::mutex g_storageMtx;

// ============================================================================
// Lightweight Loopback HTTP/Binary Server (127.0.0.1:39420)
// ============================================================================
static std::string jsonEscape(const std::string& s) {
  std::string out;
  out.reserve(s.size() + 8);
  for (char c : s) {
    if (c == '\\') out += "\\\\";
    else if (c == '"') out += "\\\"";
    else if (c == '\n') out += "\\n";
    else if (c == '\r') out += "\\r";
    else out += c;
  }
  return out;
}

static bool sendAll(SOCKET s, const char* data, size_t len) {
  size_t sent = 0;
  while (sent < len) {
    int n = send(s, data + sent, static_cast<int>(std::min<size_t>(len - sent, 1 << 20)), 0);
    if (n <= 0) return false;
    sent += static_cast<size_t>(n);
  }
  return true;
}

static void sendHttpResponse(SOCKET s, int code, const char* status, const char* contentType,
                             const char* body, size_t bodyLen) {
  std::ostringstream oss;
  oss << "HTTP/1.1 " << code << " " << status << "\r\n"
      << "Access-Control-Allow-Origin: *\r\n"
      << "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
      << "Access-Control-Allow-Headers: Content-Type\r\n"
      << "Content-Type: " << contentType << "\r\n"
      << "Content-Length: " << bodyLen << "\r\n"
      << "Connection: close\r\n\r\n";
  std::string hdr = oss.str();
  sendAll(s, hdr.data(), hdr.size());
  if (body && bodyLen > 0) {
    sendAll(s, body, bodyLen);
  }
}

static void handleClient(SOCKET client) {
  BOOL nodelay = TRUE;
  setsockopt(client, IPPROTO_TCP, TCP_NODELAY, reinterpret_cast<const char*>(&nodelay), sizeof(nodelay));

  std::string buf;
  buf.reserve(8192);
  char tmp[4096];
  size_t headerEnd = std::string::npos;

  while (true) {
    int n = recv(client, tmp, sizeof(tmp), 0);
    if (n <= 0) break;
    buf.append(tmp, tmp + n);
    headerEnd = buf.find("\r\n\r\n");
    if (headerEnd != std::string::npos) break;
    if (buf.size() > 65536) break;
  }

  if (headerEnd == std::string::npos) {
    closesocket(client);
    return;
  }

  std::string header = buf.substr(0, headerEnd);
  size_t firstLineEnd = header.find("\r\n");
  std::string reqLine = firstLineEnd == std::string::npos ? header : header.substr(0, firstLineEnd);
  std::istringstream rl(reqLine);
  std::string method, rawPath;
  rl >> method >> rawPath;

  size_t qPos = rawPath.find('?');
  std::string path = qPos == std::string::npos ? rawPath : rawPath.substr(0, qPos);
  std::string query = qPos == std::string::npos ? "" : rawPath.substr(qPos + 1);

  if (method == "OPTIONS") {
    sendHttpResponse(client, 204, "No Content", "text/plain", "", 0);
    closesocket(client);
    return;
  }

  size_t contentLength = 0;
  {
    std::string lower = header;
    for (char& c : lower) c = static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
    size_t clPos = lower.find("content-length:");
    if (clPos != std::string::npos) {
      contentLength = static_cast<size_t>(std::strtoull(lower.c_str() + clPos + 15, nullptr, 10));
    }
  }

  size_t bodyStart = headerEnd + 4;
  if (contentLength > 64 * 1024 * 1024) {
    sendHttpResponse(client, 413, "Payload Too Large", "text/plain", "Too large", 9);
    closesocket(client);
    return;
  }

  while (buf.size() - bodyStart < contentLength) {
    int n = recv(client, tmp, sizeof(tmp), 0);
    if (n <= 0) break;
    buf.append(tmp, tmp + n);
  }

  const char* bodyPtr = buf.data() + bodyStart;
  size_t bodyAvail = buf.size() - bodyStart;
  if (bodyAvail < contentLength) {
    closesocket(client);
    return;
  }

  if (method == "GET" && path == "/health") {
    std::string storageDir = resolveJsonStorageRoot();
    std::ostringstream js;
    js << "{"
       << "\"ok\":true,"
       << "\"engine\":\"" << (g_gl.hasCompute.load() ? "cpp-opengl43" : "cpp-cpu-baseline") << "\","
       << "\"computeShader\":" << (g_gl.hasCompute.load() ? "true" : "false") << ","
       << "\"vendor\":\"" << jsonEscape(g_gl.glVendor) << "\","
       << "\"gpu\":\"" << jsonEscape(g_gl.glRenderer) << "\","
       << "\"glVersion\":\"" << jsonEscape(g_gl.glVersion) << "\","
       << "\"note\":\"" << jsonEscape(g_gl.initNote) << "\","
       << "\"storageDir\":\"" << jsonEscape(storageDir) << "\""
       << "}";
    std::string s = js.str();
    sendHttpResponse(client, 200, "OK", "application/json", s.data(), s.size());
  } else if (method == "POST" && path == "/eval-sdf-grid") {
    // Binary format:
    // float32[4]: originX, originY, originZ, voxelSize (16 bytes)
    // uint32[4]:  sx, sy, sz, primCount                (16 bytes)
    // GpuSdfPrim[primCount]                            (primCount * 160 bytes)
    if (contentLength < 32) {
      sendHttpResponse(client, 400, "Bad Request", "text/plain", "Bad header", 10);
      closesocket(client);
      return;
    }
    float fHdr[4];
    uint32_t uHdr[4];
    std::memcpy(fHdr, bodyPtr, 16);
    std::memcpy(uHdr, bodyPtr + 16, 16);
    uint32_t sx = uHdr[0], sy = uHdr[1], sz = uHdr[2], primCount = uHdr[3];
    size_t expected = 32 + static_cast<size_t>(primCount) * sizeof(GpuSdfPrim);
    if (sx == 0 || sy == 0 || sz == 0 || sx > 256 || sy > 256 || sz > 256 ||
        primCount == 0 || primCount > 512 || contentLength < expected) {
      sendHttpResponse(client, 400, "Bad Request", "text/plain", "Invalid dims", 12);
      closesocket(client);
      return;
    }

    GlJob job;
    job.kind = GlJob::GRID;
    job.origin[0] = fHdr[0];
    job.origin[1] = fHdr[1];
    job.origin[2] = fHdr[2];
    job.voxelSize = fHdr[3];
    job.dims[0] = sx;
    job.dims[1] = sy;
    job.dims[2] = sz;
    job.prims.resize(primCount);
    std::memcpy(job.prims.data(), bodyPtr + 32, primCount * sizeof(GpuSdfPrim));

    submitGlJob(job);
    sendHttpResponse(client, 200, "OK", "application/octet-stream",
                     reinterpret_cast<const char*>(job.outFloats.data()),
                     job.outFloats.size() * sizeof(float));
  } else if (method == "POST" && path == "/eval-sdf-samples") {
    // Binary format:
    // float32[4]: gradEps, maxSnap, centerTol, reserved (16 bytes)
    // uint32[4]:  pointCount, primCount, flags(bit0=doSnap, bit1=isXSym), reserved (16 bytes)
    // float32[pointCount * 3]
    // GpuSdfPrim[primCount]
    if (contentLength < 32) {
      sendHttpResponse(client, 400, "Bad Request", "text/plain", "Bad header", 10);
      closesocket(client);
      return;
    }
    float fHdr[4];
    uint32_t uHdr[4];
    std::memcpy(fHdr, bodyPtr, 16);
    std::memcpy(uHdr, bodyPtr + 16, 16);
    uint32_t pointCount = uHdr[0], primCount = uHdr[1], flags = uHdr[2];
    size_t ptsBytes = static_cast<size_t>(pointCount) * 3 * sizeof(float);
    size_t expected = 32 + ptsBytes + static_cast<size_t>(primCount) * sizeof(GpuSdfPrim);
    if (pointCount == 0 || pointCount > 500000 || primCount == 0 || primCount > 512 ||
        contentLength < expected) {
      sendHttpResponse(client, 400, "Bad Request", "text/plain", "Invalid sample payload", 22);
      closesocket(client);
      return;
    }

    GlJob job;
    job.kind = GlJob::SAMPLES;
    job.gradEps = fHdr[0];
    job.maxSnap = fHdr[1];
    job.centerTol = fHdr[2];
    job.pointCount = pointCount;
    job.doSnap = (flags & 1u) != 0;
    job.isXSym = (flags & 2u) != 0;
    job.inPoints.resize(static_cast<size_t>(pointCount) * 3);
    std::memcpy(job.inPoints.data(), bodyPtr + 32, ptsBytes);
    job.prims.resize(primCount);
    std::memcpy(job.prims.data(), bodyPtr + 32 + ptsBytes, primCount * sizeof(GpuSdfPrim));

    submitGlJob(job);
    sendHttpResponse(client, 200, "OK", "application/octet-stream",
                     reinterpret_cast<const char*>(job.outFloats.data()),
                     job.outFloats.size() * sizeof(float));
  } else if (method == "GET" && path == "/storage/snapshot") {
    std::lock_guard<std::mutex> lk(g_storageMtx);
    std::string storageDir = resolveJsonStorageRoot();
    std::vector<std::pair<std::string, std::string>> presetFiles;
    collectJsonPresetsInDir(joinWinPath(storageDir, "animals"), presetFiles);

    std::string specialsRaw;
    bool hasSpecials = readTextFile(joinWinPath(storageDir, "specialOverrides.json"), specialsRaw) &&
                       looksLikeJsonObject(specialsRaw);

    std::ostringstream js;
    js << "{\"ok\":true,\"storageDir\":\"" << jsonEscape(storageDir) << "\",\"presets\":{";
    for (size_t i = 0; i < presetFiles.size(); i++) {
      if (i > 0) js << ",";
      js << "\"" << jsonEscape(presetFiles[i].first) << "\":" << presetFiles[i].second;
    }
    js << "},\"specialFile\":" << (hasSpecials ? specialsRaw : "null") << "}";
    std::string s = js.str();
    sendHttpResponse(client, 200, "OK", "application/json", s.data(), s.size());
  } else if (method == "POST" && path == "/storage/save-preset") {
    std::string cat = sanitizeSlug(getQueryParam(query, "category"), "lainnya");
    std::string id = sanitizeSlug(getQueryParam(query, "id"), "");
    std::string bodyStr(bodyPtr, contentLength);
    if (id.empty() || !looksLikeJsonObject(bodyStr)) {
      std::string err = "{\"ok\":false,\"error\":\"Invalid id or JSON payload\"}";
      sendHttpResponse(client, 400, "Bad Request", "application/json", err.data(), err.size());
    } else {
      std::lock_guard<std::mutex> lk(g_storageMtx);
      std::string storageDir = resolveJsonStorageRoot();
      std::string targetDir = joinWinPath(joinWinPath(storageDir, "animals"), cat);
      ensureDirRecursive(targetDir);
      std::string filePath = joinWinPath(targetDir, id + ".json");
      if (bodyStr.back() != '\n') bodyStr.push_back('\n');
      if (writeTextFileAtomic(filePath, bodyStr.data(), bodyStr.size())) {
        std::ostringstream js;
        js << "{\"ok\":true,\"filePath\":\"" << jsonEscape(filePath)
           << "\",\"storageDir\":\"" << jsonEscape(storageDir) << "\"}";
        std::string s = js.str();
        sendHttpResponse(client, 200, "OK", "application/json", s.data(), s.size());
      } else {
        std::string err = "{\"ok\":false,\"error\":\"Failed to write JSON file\"}";
        sendHttpResponse(client, 500, "Internal Server Error", "application/json", err.data(), err.size());
      }
    }
  } else if (method == "POST" && path == "/storage/save-specials") {
    std::string bodyStr(bodyPtr, contentLength);
    if (!looksLikeJsonObject(bodyStr)) {
      std::string err = "{\"ok\":false,\"error\":\"Invalid JSON payload\"}";
      sendHttpResponse(client, 400, "Bad Request", "application/json", err.data(), err.size());
    } else {
      std::lock_guard<std::mutex> lk(g_storageMtx);
      std::string storageDir = resolveJsonStorageRoot();
      ensureDirRecursive(storageDir);
      std::string filePath = joinWinPath(storageDir, "specialOverrides.json");
      if (bodyStr.back() != '\n') bodyStr.push_back('\n');
      if (writeTextFileAtomic(filePath, bodyStr.data(), bodyStr.size())) {
        std::ostringstream js;
        js << "{\"ok\":true,\"filePath\":\"" << jsonEscape(filePath)
           << "\",\"storageDir\":\"" << jsonEscape(storageDir) << "\"}";
        std::string s = js.str();
        sendHttpResponse(client, 200, "OK", "application/json", s.data(), s.size());
      } else {
        std::string err = "{\"ok\":false,\"error\":\"Failed to write specialOverrides.json\"}";
        sendHttpResponse(client, 500, "Internal Server Error", "application/json", err.data(), err.size());
      }
    }
  } else if (method == "POST" && path == "/storage/open-folder") {
    std::string storageDir = resolveJsonStorageRoot();
    ensureDirRecursive(joinWinPath(storageDir, "animals"));
    openFolderInExplorer(storageDir);
    std::ostringstream js;
    js << "{\"ok\":true,\"storageDir\":\"" << jsonEscape(storageDir) << "\"}";
    std::string s = js.str();
    sendHttpResponse(client, 200, "OK", "application/json", s.data(), s.size());
  } else {
    sendHttpResponse(client, 404, "Not Found", "text/plain", "Not Found", 9);
  }

  closesocket(client);
}

static void parentWatchdog(DWORD parentPid) {
  HANDLE hProc = OpenProcess(SYNCHRONIZE, FALSE, parentPid);
  if (!hProc) return;
  WaitForSingleObject(hProc, INFINITE);
  CloseHandle(hProc);
  g_gl.stop.store(true);
  g_gl.queueCv.notify_all();
  ExitProcess(0);
}

int main(int argc, char** argv) {
  int port = 39420;
  DWORD parentPid = 0;

  for (int i = 1; i < argc; i++) {
    if (std::strcmp(argv[i], "--port") == 0 && i + 1 < argc) {
      port = std::atoi(argv[++i]);
    } else if (std::strcmp(argv[i], "--parent-pid") == 0 && i + 1 < argc) {
      parentPid = static_cast<DWORD>(std::strtoul(argv[++i], nullptr, 10));
    }
  }

  if (parentPid != 0) {
    std::thread(parentWatchdog, parentPid).detach();
  }

  std::thread glThread(glWorkerThreadFunc);
  while (!g_gl.ready.load()) {
    Sleep(5);
  }

  WSADATA wsa{};
  if (WSAStartup(MAKEWORD(2, 2), &wsa) != 0) {
    std::fprintf(stderr, "[WhimsyGL] WSAStartup failed\n");
    return 1;
  }

  SOCKET srv = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
  if (srv == INVALID_SOCKET) {
    std::fprintf(stderr, "[WhimsyGL] socket() failed\n");
    WSACleanup();
    return 1;
  }

  int reuse = 1;
  setsockopt(srv, SOL_SOCKET, SO_REUSEADDR, reinterpret_cast<const char*>(&reuse), sizeof(reuse));

  sockaddr_in addr{};
  addr.sin_family = AF_INET;
  addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
  addr.sin_port = htons(static_cast<uint16_t>(port));

  if (bind(srv, reinterpret_cast<sockaddr*>(&addr), sizeof(addr)) == SOCKET_ERROR) {
    std::fprintf(stderr, "[WhimsyGL] Port %d already active (exiting cleanly).\n", port);
    closesocket(srv);
    WSACleanup();
    g_gl.stop.store(true);
    g_gl.queueCv.notify_all();
    glThread.join();
    return 0;
  }

  if (listen(srv, 16) == SOCKET_ERROR) {
    std::fprintf(stderr, "[WhimsyGL] listen() failed\n");
    closesocket(srv);
    WSACleanup();
    return 1;
  }

  std::fprintf(stderr, "[WhimsyGL] Listening on http://127.0.0.1:%d\n", port);

  while (!g_gl.stop.load()) {
    SOCKET client = accept(srv, nullptr, nullptr);
    if (client == INVALID_SOCKET) {
      if (g_gl.stop.load()) break;
      continue;
    }
    handleClient(client);
  }

  closesocket(srv);
  WSACleanup();
  g_gl.stop.store(true);
  g_gl.queueCv.notify_all();
  glThread.join();
  return 0;
}
