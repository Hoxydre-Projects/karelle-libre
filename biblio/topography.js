import{m as lr}from"./commun-GXI5Y7BK.js";import{a as Ct,c as tt,e as se}from"./commun-URRXLMAL.js";import{m as Fe}from"./commun-642U7NGE.js";import"./commun-3I6VS67R.js";lr();var Pt=`.topography-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.topography-canvas {
  display: block;
  width: 100%;
  height: 100%;
}
`;var fr=.32,Dt=9,me=.05,Ie=160,we=1.7,Te=.45,sr=2.8,He=4,At=4,Re=256,Oe=48,rt=2e5,mr=[-.81,.58,-.02],_t={forward:[0,1],backward:[0,-1],left:[-1,0],right:[1,0]},hr=["lift","trace","light"],dr={plus:0,dots:1},vr=1.25,Ue=`
precision highp float;
precision highp int;

uniform float uFrequency;
uniform vec2 uMorph;
uniform sampler2D uSculpt;
uniform float uSculptOn;
uniform vec4 uPulses[${He}];
uniform vec3 uEye;
uniform vec3 uForward;
uniform vec3 uNear;

uint lattice(ivec2 p) {
  uvec2 q = uvec2(p + 1073741824);
  uint h = q.x * 2654435761u + q.y * 2246822519u;
  h = (h ^ (h >> 15u)) * 739982445u;
  h = (h ^ (h >> 12u)) * 695872825u;
  return h ^ (h >> 15u);
}

float corner(ivec2 c, vec2 f) {
  uint h = lattice(c);
  vec2 g = vec2(float(h & 65535u), float(h >> 16u)) / 32767.5 - 1.0;
  return dot(g, f);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  ivec2 c = ivec2(i);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = corner(c, f);
  float b = corner(c + ivec2(1, 0), f - vec2(1.0, 0.0));
  float d = corner(c + ivec2(0, 1), f - vec2(0.0, 1.0));
  float e = corner(c + ivec2(1, 1), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(d, e, u.x), u.y);
}

vec2 octave(vec2 p, vec2 shift) {
  return vec2(1.6 * p.x - 1.2 * p.y, 1.2 * p.x + 1.6 * p.y) + shift;
}

float relief(vec2 t) {
  vec2 p = t * uFrequency;
  vec2 w = vec2(noise(p * 0.42 + uMorph), noise(p * 0.42 - uMorph.yx + vec2(5.2, 1.3)));
  p += w * 0.8;
  float n = noise(p) * 0.55;
  p = octave(p, vec2(7.1, 3.7));
  n += noise(p) * 0.15;
  p = octave(p, vec2(1.9, 8.3));
  n += noise(p) * 0.04;
  float s = log(1.0 + exp(7.0 * (3.0 * n + 0.05))) / 7.0;
  return s * s * 1.4 + 0.1 * n;
}

float swell(vec2 t) {
  float lift = 0.0;
  for (int i = 0; i < ${He}; i++) {
    vec4 p = uPulses[i];
    if (p.w <= 0.0) continue;
    float x = (length(t - p.xy) - p.z) / (0.28 + p.z * 0.05);
    lift += exp(-x * x) * p.w;
  }
  return lift;
}

vec4 sculpted(vec2 t) {
  return uSculptOn > 0.5 ? textureLod(uSculpt, t / ${Oe}.0, 0.0) : vec4(0.0);
}

float settle(vec2 world) {
  float depth = dot(vec3(world.x, 0.0, world.y) - uEye, uForward);
  float x = clamp((depth - uNear.x) / max(uNear.y - uNear.x, 1e-3), 0.0, 1.0);
  return mix(uNear.z, 1.0, x * x * x * (x * (x * 6.0 - 15.0) + 10.0));
}
`,pr=`#version 300 es
${Ue}
uniform ivec2 uBase;
uniform float uCell;
uniform float uDetail;
layout(location = 0) out vec4 outField;
layout(location = 1) out vec4 outHeight;

void main() {
  vec2 t = vec2(uBase + ivec2(gl_FragCoord.xy)) * uCell;
  vec4 carved = sculpted(t);
  float ring = swell(t);
  float ground = relief(t) + carved.r + ring * 0.14;
  vec2 dp = t * uFrequency * 5.0 + vec2(13.1, 4.7);
  float fine = noise(dp) * 0.6 + noise(octave(dp, vec2(2.3, 6.1))) * 0.3;
  outField = vec4(carved.g, ring, ground, carved.r);
  outHeight = vec4(ground + uDetail * 0.1 * fine, 0.0, 0.0, 1.0);
}`,xr=i=>`#version 300 es
#define BAKED ${i?1:0}
${Ue}
uniform sampler2D uField;
uniform ivec2 uOrigin;
uniform ivec2 uCamCell;
uniform vec2 uCamFrac;
uniform float uCell;
uniform int uStride;
uniform float uHeight;
uniform mat4 uViewProj;
out vec2 vTexel;
out vec2 vTerrain;
out float vDepth;
out float vLift;
out vec3 vNormal;

float ground(vec2 t) {
  return relief(t) + swell(t) * 0.14;
}

void main() {
  ivec2 step = ivec2(gl_VertexID >> 1, gl_InstanceID + (gl_VertexID & 1)) * uStride;
  ivec2 local = uOrigin + step;
  vec2 terrain = vec2(local + uCamCell) * uCell;
  vec2 world = vec2(local) * uCell - uCamFrac;
  float k = settle(world);
#if BAKED
  ivec2 texel = step + 2;
  vec4 c = texelFetch(uField, texel, 0);
  vec4 l = texelFetch(uField, texel - ivec2(1, 0), 0);
  vec4 r = texelFetch(uField, texel + ivec2(1, 0), 0);
  vec4 d = texelFetch(uField, texel - ivec2(0, 1), 0);
  vec4 u = texelFetch(uField, texel + ivec2(0, 1), 0);
  float h = (c.b - c.a) * k + c.a;
  float dx = (l.b - l.a - r.b + r.a) * k + l.a - r.a;
  float dz = (d.b - d.a - u.b + u.a) * k + d.a - u.a;
  vNormal = vec3(dx * uHeight / (2.0 * uCell), 1.0, dz * uHeight / (2.0 * uCell));
  vTexel = vec2(texel) + 0.5;
#else
  float h = ground(terrain) * k;
  float hx = ground(terrain + vec2(0.04, 0.0)) * k;
  float hz = ground(terrain + vec2(0.0, 0.04)) * k;
  vNormal = vec3((h - hx) * uHeight / 0.04, 1.0, (h - hz) * uHeight / 0.04);
  vTexel = vec2(0.0);
#endif
  vec4 clip = uViewProj * vec4(world.x, h * uHeight, world.y, 1.0);
  gl_Position = clip;
  vTerrain = terrain;
  vDepth = clip.w;
  vLift = h * uHeight;
}`,gr=i=>`#version 300 es
#define BAKED ${i?1:0}
${Ue}
uniform sampler2D uField;
uniform highp sampler2D uHeightField;
uniform float uDetail;
uniform float uLines;
uniform float uLineWidth;
uniform float uMajor;
uniform vec3 uColor;
uniform float uBrightness;
uniform vec2 uFade;
uniform vec3 uFocus;
uniform vec4 uHeat;
uniform vec4 uLamp;
uniform vec4 uTrace;
uniform vec3 uSun;
uniform float uRefDepth;
uniform float uReveal;
uniform float uLightMode;
uniform float uOpacity;
uniform vec4 uGlitch[3];
uniform float uGlitchSeed;
uniform float uPixel;
in vec2 vTexel;
in vec2 vTerrain;
in float vDepth;
in float vLift;
in vec3 vNormal;
out vec4 outColor;

float smoother(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

float stroke(float dist, float width, float soft, float density, float crowd) {
  float cover = max(0.0, min(min(width, soft), 0.5 * (width + soft) - dist)) / soft;
  return mix(cover, min(width * density, 1.0) * 0.6, crowd);
}

float sampleHeight(vec2 coord, out vec2 slope) {
  vec2 u = coord - 0.5;
  vec2 i = floor(u + 0.5);
  vec2 f = u - i;
  vec3 wx = vec3(0.5 * (0.5 - f.x) * (0.5 - f.x), 0.75 - f.x * f.x, 0.5 * (0.5 + f.x) * (0.5 + f.x));
  vec3 wy = vec3(0.5 * (0.5 - f.y) * (0.5 - f.y), 0.75 - f.y * f.y, 0.5 * (0.5 + f.y) * (0.5 + f.y));
  vec3 dx = vec3(f.x - 0.5, -2.0 * f.x, 0.5 + f.x);
  vec3 dy = vec3(f.y - 0.5, -2.0 * f.y, 0.5 + f.y);
  ivec2 base = ivec2(i) - 1;
  float total = 0.0;
  slope = vec2(0.0);
  for (int y = 0; y < 3; y++) {
    float a = texelFetch(uHeightField, base + ivec2(0, y), 0).r;
    float b = texelFetch(uHeightField, base + ivec2(1, y), 0).r;
    float c = texelFetch(uHeightField, base + ivec2(2, y), 0).r;
    float row = a * wx.x + b * wx.y + c * wx.z;
    total += row * wy[y];
    slope += vec2((a * dx.x + b * dx.y + c * dx.z) * wy[y], row * dy[y]);
  }
  return total;
}

void main() {
  float py = gl_FragCoord.y / uPixel;
  float shift = 0.0;
  float split = 0.0;
  for (int i = 0; i < 3; i++) {
    if (py >= uGlitch[i].x && py < uGlitch[i].y) {
      shift = uGlitch[i].z * uPixel;
      split = uGlitch[i].w * uPixel;
    }
  }
  vec2 spot = vTerrain - dFdx(vTerrain) * shift;
#if BAKED
  vec2 ex = dFdx(vTexel);
  vec2 ey = dFdy(vTexel);
  vec2 coord = vTexel - ex * shift;
  vec2 slope;
  float h = sampleHeight(coord, slope);
  vec4 field = texture(uField, coord / vec2(textureSize(uField, 0)));
  float trail = field.r;
  float ring = field.g;
  float gx = dot(slope, ex) * uLines;
  float gy = dot(slope, ey) * uLines;
#else
  vec2 dp = spot * uFrequency * 5.0 + vec2(13.1, 4.7);
  float ring = swell(spot);
  float h = relief(spot) + ring * 0.14 + uDetail * 0.1 * (noise(dp) * 0.6 + noise(octave(dp, vec2(2.3, 6.1))) * 0.3);
  float trail = 0.0;
  float gx = dFdx(h) * uLines;
  float gy = dFdy(h) * uLines;
#endif

  float lc = h * uLines + 0.5;
  float density = max(sqrt(gx * gx + gy * gy), 1e-5);
  float dist = abs(fract(lc + 0.5) - 0.5) / density;
  float major = uMajor * (1.0 - step(0.5, mod(floor(lc + 0.5), 5.0)));

  vec2 hd = spot - uHeat.xy;
  float heat = exp(-dot(hd, hd) / (uHeat.z * uHeat.z)) * uHeat.w + trail * 0.6;
  float energy = heat + ring;

  float depth = max(vDepth, 0.01);
  float persp = clamp(sqrt(uRefDepth / depth), 0.6, 1.6);
  float width = uLineWidth * persp * (1.0 + 0.6 * major) * (1.0 + 0.45 * min(energy, 1.5));
  float soft = 1.0 + min(uFocus.y * abs(1.0 - uFocus.x / depth), uFocus.z);
  float crowd = smoothstep(0.3, 0.75, density * max(width, soft));
  float cover = stroke(dist, width, soft, density, crowd);
  vec3 cover3 = vec3(cover);
  if (split > 0.0) {
    float offset = split * density;
    cover3.r = stroke(abs(fract(lc + offset + 0.5) - 0.5) / density, width, soft, density, crowd);
    cover3.b = stroke(abs(fract(lc - offset + 0.5) - 0.5) / density, width, soft, density, crowd);
    vec2 block = floor(vec2(gl_FragCoord.x / (uPixel * 26.0), py / 5.0)) + uGlitchSeed * 71.0;
    float drop = fract(sin(dot(block, vec2(12.9898, 78.233))) * 43758.5453);
    cover3 *= drop > 0.82 ? 0.1 : 1.2;
  }

  vec3 normal = normalize(vNormal);
  float sun = clamp(dot(normal, uSun), 0.0, 1.0);
  vec3 toLamp = uLamp.xyz - vec3(vTerrain.x, vLift, vTerrain.y);
  float lampDistance = length(toLamp);
  float lamp = clamp(dot(normal, toLamp / max(lampDistance, 1e-3)), 0.0, 1.0) * uLamp.w / (1.0 + lampDistance * lampDistance * 0.9);
  float level = mix(0.45, 1.05, smoothstep(0.0, 1.1, h)) * mix(0.35, 1.25, sun * sun) * (1.0 + 0.6 * major);
  level += heat * 1.4 + ring * 3.0 + lamp * 1.2;

  float fade = 1.0 - smoother((depth - uFade.x) / max(uFade.y - uFade.x, 1e-3));
  vec3 light = cover3 * level;

  if (uTrace.y > 0.0) {
    float traceWidth = uLineWidth * persp * 1.8;
    float trace = stroke(abs(h - uTrace.x) * uLines / density, traceWidth, soft, density, crowd);
    vec2 td = spot - uTrace.zw;
    light += trace * uTrace.y * mix(0.35, 1.0, exp(-dot(td, td) / 20.0)) * 2.6;
  }
  light *= fade * uBrightness * uReveal;

  if (uLightMode > 0.5) {
    float ink = (1.0 - exp(-max(max(light.r, light.g), light.b) * 1.8)) * 0.92 * uOpacity;
    outColor = vec4(uColor * ink, ink);
    return;
  }

  vec3 color = 1.0 - exp(-uColor * light * 1.8);
  float top = max(max(color.r, color.g), color.b);
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  color = max(color + dither / 255.0 * step(0.002, top), 0.0);
  outColor = vec4(color, max(max(color.r, color.g), color.b)) * uOpacity;
}`,br=`#version 300 es
${Ue}
uniform ivec2 uOrigin;
uniform ivec2 uCamCell;
uniform vec2 uCamFrac;
uniform float uSpacing;
uniform int uColumns;
uniform float uHeight;
uniform mat4 uViewProj;
uniform vec2 uView;
uniform float uSize;
uniform float uRefDepth;
uniform vec4 uHeat;
uniform float uTime;
uniform vec4 uGlitch[3];
uniform float uPixel;
out vec2 vCorner;
out float vSize;
out float vGlow;
out float vFrame;
out float vDepth;

void main() {
  ivec2 local = uOrigin + ivec2(gl_InstanceID % uColumns, gl_InstanceID / uColumns);
  ivec2 id = local + uCamCell;
  vec2 terrain = vec2(id) * uSpacing;
  vec2 world = vec2(local) * uSpacing - uCamFrac;
  float ring = swell(terrain);
  float h = (relief(terrain) + ring * 0.14) * settle(world) + sculpted(terrain).r;
  vec4 clip = uViewProj * vec4(world.x, h * uHeight + 0.05, world.y, 1.0);
  uint seed = lattice(id + ivec2(911, 377));
  float a = float(seed & 1023u) / 1023.0;
  float b = float((seed >> 10u) & 1023u) / 1023.0;
  vec2 hd = terrain - uHeat.xy;
  float heat = exp(-dot(hd, hd) / (uHeat.z * uHeat.z)) * uHeat.w;
  float blink = step(0.92, a) * (0.5 + 0.5 * sin(uTime * (1.4 + b * 2.2) + b * 40.0));
  float size = uSize * clamp(sqrt(uRefDepth / max(clip.w, 0.01)), 0.6, 1.3) * (1.0 + 0.4 * heat + 0.35 * blink);
  float frame = max(smoothstep(0.55, 0.95, blink), smoothstep(0.3, 0.8, heat));
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vec2 offset = corner * (size * (frame > 0.001 ? 2.6 : 1.0) + 1.5);
  float py = (clip.y / clip.w * 0.5 + 0.5) * uView.y / uPixel;
  float shift = 0.0;
  for (int i = 0; i < 3; i++) {
    if (py >= uGlitch[i].x && py < uGlitch[i].y) shift = uGlitch[i].z;
  }
  clip.xy += (offset + vec2(shift * uPixel, 0.0)) / uView * 2.0 * clip.w;
  gl_Position = clip;
  vCorner = offset;
  vSize = size;
  vFrame = frame;
  vGlow = 0.5 + 0.4 * b + blink * 0.9 + heat * 1.8 + ring * 3.0;
  vDepth = clip.w;
}`,yr=`#version 300 es
precision highp float;
uniform vec3 uColor;
uniform vec2 uFade;
uniform float uReveal;
uniform float uBrightness;
uniform float uLightMode;
uniform float uOpacity;
uniform float uStyle;
uniform float uPixel;
in vec2 vCorner;
in float vSize;
in float vGlow;
in float vFrame;
in float vDepth;
out vec4 outColor;

float smoother(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

void main() {
  vec2 a = abs(vCorner);
  float cover;
  if (uStyle < 0.5) {
    float thick = max(0.6 * uPixel, 0.5);
    float across = clamp(vSize - a.x + 0.5, 0.0, 1.0) * clamp(thick - a.y + 0.5, 0.0, 1.0);
    float down = clamp(vSize - a.y + 0.5, 0.0, 1.0) * clamp(thick - a.x + 0.5, 0.0, 1.0);
    cover = max(across, down);
  } else {
    cover = clamp(vSize * 0.42 - length(vCorner) + 0.5, 0.0, 1.0);
  }
  if (vFrame > 0.001) {
    float edge = vSize * 2.3;
    float reach = edge * 0.45;
    float line = max(0.5 * uPixel, 0.5);
    float sides = clamp(line - abs(a.x - edge) + 0.5, 0.0, 1.0) * clamp(a.y - edge + reach + 0.5, 0.0, 1.0) * clamp(edge + line - a.y + 0.5, 0.0, 1.0);
    float caps = clamp(line - abs(a.y - edge) + 0.5, 0.0, 1.0) * clamp(a.x - edge + reach + 0.5, 0.0, 1.0) * clamp(edge + line - a.x + 0.5, 0.0, 1.0);
    cover = max(cover, max(sides, caps) * vFrame * 0.8);
  }
  float fade = 1.0 - smoother((vDepth - uFade.x) / max(uFade.y - uFade.x, 1e-3));
  float light = cover * vGlow * fade * fade * uReveal * uBrightness;
  if (uLightMode > 0.5) {
    float ink = (1.0 - exp(-light * 1.8)) * 0.92 * uOpacity;
    outColor = vec4(uColor * ink, ink);
    return;
  }
  vec3 color = 1.0 - exp(-uColor * light * 1.8);
  outColor = vec4(color, max(max(color.r, color.g), color.b)) * uOpacity;
}`,Me=`#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,Er=`#version 300 es
precision highp float;
uniform sampler2D uPrevious;
uniform vec4 uSegment;
uniform vec4 uBrush;
uniform vec4 uBurst;
uniform vec2 uDecay;
out vec4 outColor;

vec2 wrapped(vec2 d) {
  return d - ${Oe}.0 * floor(d / ${Oe}.0 + 0.5);
}

void main() {
  vec4 previous = texelFetch(uPrevious, ivec2(gl_FragCoord.xy), 0);
  vec2 t = gl_FragCoord.xy / ${Re}.0 * ${Oe}.0;
  vec2 a = wrapped(t - uSegment.xy);
  vec2 ab = uSegment.zw - uSegment.xy;
  float k = clamp(dot(a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  vec2 d = a - ab * k;
  float g = exp(-dot(d, d) / (uBrush.x * uBrush.x)) * uBrush.w;
  float height = previous.r * uDecay.x;
  height += (uBrush.y - height) * g * uBrush.z;
  float heat = previous.g * uDecay.y;
  heat += (1.0 - heat) * g * uBrush.z;
  vec2 b = wrapped(t - uBurst.xy);
  height += uBurst.w * exp(-dot(b, b) / (uBurst.z * uBurst.z));
  outColor = vec4(height, heat, 0.0, 1.0);
}`,Fr=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTarget;
uniform vec2 uTexel;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec4 color = texture(uSource, uv - uTexel);
  color += texture(uSource, uv + uTexel);
  color += texture(uSource, uv + vec2(uTexel.x, -uTexel.y));
  color += texture(uSource, uv + vec2(-uTexel.x, uTexel.y));
  outColor = min(color * 0.25, vec4(1.0));
}`,wr=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTarget;
uniform vec2 uStep;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec4 color = texture(uSource, uv) * 0.181862;
  color += (texture(uSource, uv + uStep * 1.423135) + texture(uSource, uv - uStep * 1.423135)) * 0.284316;
  color += (texture(uSource, uv + uStep * 3.326702) + texture(uSource, uv - uStep * 3.326702)) * 0.106598;
  color += (texture(uSource, uv + uStep * 5.242989) + texture(uSource, uv - uStep * 5.242989)) * 0.018156;
  outColor = color;
}`,Tr=`#version 300 es
precision highp float;
uniform sampler2D uBloom0;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform sampler2D uBloom3;
uniform vec2 uView;
uniform float uGlow;
uniform float uLightMode;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uView;
  vec4 halo = texture(uBloom0, uv) * 0.4;
  halo += texture(uBloom1, uv) * 0.3;
  halo += texture(uBloom2, uv) * 0.2;
  halo += texture(uBloom3, uv) * 0.1;
  if (uLightMode > 0.5) {
    outColor = halo * uGlow * 0.35;
    return;
  }
  vec3 color = halo.rgb * uGlow * 1.6;
  color = color / (1.0 + color);
  outColor = vec4(color, max(max(color.r, color.g), color.b));
}`,S=(i,c,a)=>Math.min(a,Math.max(c,i)),re=i=>{let c=S(i,0,1);return c*c*c*(c*(c*6-15)+10)},Mr=(i,c)=>{let a=Math.imul(i+1073741824,2654435761)+Math.imul(c+1073741824,2246822519)>>>0;return a=Math.imul(a^a>>>15,739982445)>>>0,a=Math.imul(a^a>>>12,695872825)>>>0,(a^a>>>15)>>>0},ze=(i,c,a,l)=>{let m=Mr(i,c);return((m&65535)/32767.5-1)*a+((m>>>16)/32767.5-1)*l},ne=(i,c)=>{let a=Math.floor(i),l=Math.floor(c),m=i-a,g=c-l,A=m*m*m*(m*(m*6-15)+10),q=g*g*g*(g*(g*6-15)+10),$=ze(a,l,m,g),G=ze(a+1,l,m-1,g),B=ze(a,l+1,m,g-1),k=ze(a+1,l+1,m-1,g-1),X=$+(G-$)*A;return X+(B+(k-B)*A-X)*q},Bt=(i,c,a,l,m)=>{let g=i*a,A=c*a,q=ne(g*.42+l,A*.42+m),$=ne(g*.42-m+5.2,A*.42-l+1.3);g+=q*.8,A+=$*.8;let G=ne(g,A)*.55,B=1.6*g-1.2*A+7.1,k=1.2*g+1.6*A+3.7;G+=ne(B,k)*.15,G+=ne(1.6*B-1.2*k+1.9,1.2*B+1.6*k+8.3)*.04;let X=Math.log(1+Math.exp(7*(3*G+.05)))/7;return X*X*1.4+.1*G},Rr=(i,c,a)=>{let l=i*a*5+13.1,m=c*a*5+4.7;return ne(l,m)*.6+ne(1.6*l-1.2*m+2.3,1.2*l+1.6*m+6.1)*.3},Nt=(i,c,a)=>{let l=i.createShader(c);return l?(i.shaderSource(l,a),i.compileShader(l),l):null},oe=(i,c,a)=>{let l=Nt(i,i.VERTEX_SHADER,c),m=Nt(i,i.FRAGMENT_SHADER,a),g=i.createProgram();return!l||!m||!g?null:(i.attachShader(g,l),i.attachShader(g,m),i.linkProgram(g),i.deleteShader(l),i.deleteShader(m),{program:g,uniforms:{}})},kt=(i,c)=>{if(!i.getProgramParameter(c.program,i.LINK_STATUS))return!1;let a=i.getProgramParameter(c.program,i.ACTIVE_UNIFORMS);for(let l=0;l<a;l++){let m=i.getActiveUniform(c.program,l);m&&(c.uniforms[m.name.replace(/\[0\]$/,"")]=i.getUniformLocation(c.program,m.name))}return!0},Sr=i=>{let c=String(i||"#ffffff").replace("#","").trim();(c.length===3||c.length===4)&&(c=c.slice(0,3).split("").map(l=>l+l).join(""));let a=parseInt(c.slice(0,6),16);return Number.isNaN(a)?[1,1,1]:[(a>>16&255)/255,(a>>8&255)/255,(a&255)/255]},Lr=(i,c)=>{let a=Math.cos(c),l=[Math.sin(i)*a,-Math.sin(c),Math.cos(i)*a],m=[Math.cos(i),0,-Math.sin(i)],g=[l[1]*m[2]-l[2]*m[1],l[2]*m[0]-l[0]*m[2],l[0]*m[1]-l[1]*m[0]];return{f:l,r:m,u:g}},ot=i=>S(.4877/i,fr,.6),Cr=({eye:i,f:c,r:a,u:l},m,g)=>{let A=1/ot(m),q=1/(me-Ie),$=[a[0],l[0],-c[0],0,a[1],l[1],-c[1],0,a[2],l[2],-c[2],0,-(a[0]*i[0]+a[1]*i[1]+a[2]*i[2]),-(l[0]*i[0]+l[1]*i[1]+l[2]*i[2]),c[0]*i[0]+c[1]*i[1]+c[2]*i[2],1],G=[A/m,0,0,0,0,A,0,0,0,0,(Ie+me)*q,-1,0,0,2*Ie*me*q,0];for(let B=0;B<4;B++)for(let k=0;k<4;k++){let X=0;for(let ie=0;ie<4;ie++)X+=G[ie*4+k]*$[B*4+ie];g[B*4+k]=X}return g},Pr=({color:i="#4f7cff",lineCount:c=22,lineWidth:a=1.2,majorLines:l=!0,elevation:m=1,foreground:g=.2,scale:A=1,detail:q=.35,tilt:$=32,speed:G=.25,direction:B="forward",morph:k=.2,glow:X=.6,depthOfField:ie=.4,fog:It=.35,brightness:Ot=1,opacity:Ht=1,mouseInteraction:Ut=!0,hoverEffect:nt="lift",mouseRadius:Gt=1,mouseStrength:Xt=.6,trail:Vt=.3,parallax:Zt=.5,clickEffect:Wt="pulse",markers:qt="none",glitch:$t=0,intro:jt=!0,lightMode:Kt=!1,dpr:Yt,className:Qt="",style:Jt})=>{let it=se(null),ut=se(null),Ge=se(null),Se=se(0),[er,tr]=Ct(0),at={color:i,lineCount:S(c,2,80),lineWidth:Math.max(.2,a),majorLines:l,elevation:S(m,0,3),foreground:S(g,0,1),scale:S(A,.2,5),detail:S(q,0,1),tilt:S($,12,90),speed:G,direction:_t[B]??_t.forward,morph:Math.max(0,k),glow:Math.max(0,X),depthOfField:S(ie,0,1),fog:S(It,0,1),brightness:Math.max(0,Ot),opacity:S(Ht,0,1),mouseInteraction:Ut,hoverEffect:hr.includes(nt)?nt:"lift",mouseRadius:Math.max(.1,Gt),mouseStrength:Math.max(0,Xt),trail:S(Vt,0,1),parallax:S(Zt,0,1),clickEffect:Wt,markers:dr[qt]??-1,glitch:S($t,0,1),intro:jt,lightMode:Kt,dpr:Yt},H=se(at);return H.current=at,tt(()=>{let ue=it.current,C=ut.current,rr=Math.min(H.current.dpr||window.devicePixelRatio||1,2),e=C?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:rr<1.5,depth:!0,stencil:!1,powerPreference:"high-performance"});if(!ue||!C||!e)return;cancelAnimationFrame(Se.current),Se.current=0;let Le=e.getExtension("KHR_parallel_shader_compile"),he=!!e.getExtension("EXT_color_buffer_float"),de=oe(e,xr(he),gr(he)),j=he?oe(e,Me,pr):null,K=he?oe(e,Me,Er):null,ee=oe(e,Me,Fr),Y=oe(e,Me,wr),ve=oe(e,Me,Tr),pe=oe(e,br,yr);if(!de||!ee||!Y||!ve||!pe)return;let Xe=()=>[de,j,K,ee,Y,ve,pe].filter(Boolean),lt=()=>!Le||Xe().every(t=>e.getProgramParameter(t.program,Le.COMPLETION_STATUS_KHR)),ct=t=>!t||kt(e,t)?t:(e.deleteProgram(t.program),null),ft=()=>(j=ct(j),K=ct(K),[de,ee,Y,ve,pe].every(t=>kt(e,t)));if(!Le&&!ft()){Xe().forEach(t=>e.deleteProgram(t.program));return}let st=t=>t.preventDefault(),mt=()=>tr(t=>t+1);C.addEventListener("webglcontextlost",st),C.addEventListener("webglcontextrestored",mt);let ht=e.createVertexArray(),or=he?e.RGBA16F:e.RGBA8,xe=(t,o,n,f)=>{let u=e.createTexture();return e.bindTexture(e.TEXTURE_2D,u),e.texStorage2D(e.TEXTURE_2D,1,n,t,o),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,f),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,f),u},Ve=()=>({texture:null,framebuffer:e.createFramebuffer(),depth:null,width:0,height:0}),Ze=(t,o,n,f)=>{t.texture&&t.width===o&&t.height===n||(t.texture&&e.deleteTexture(t.texture),t.texture=xe(o,n,or,e.CLAMP_TO_EDGE),t.width=o,t.height=n,e.bindFramebuffer(e.FRAMEBUFFER,t.framebuffer),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t.texture,0),f&&(t.depth||(t.depth=e.createRenderbuffer()),e.bindRenderbuffer(e.RENDERBUFFER,t.depth),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT24,o,n),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,t.depth)))},Ce=Ve(),Pe=Array.from({length:At},()=>[Ve(),Ve()]),_=K?[0,1].map(()=>{let t=xe(Re,Re,e.RG16F,e.REPEAT),o=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,o),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),{texture:t,framebuffer:o}}):null,ge=xe(1,1,e.RGBA8,e.REPEAT),b={texture:null,heights:null,framebuffer:e.createFramebuffer(),width:0,height:0},ae=0,nr=(t,o)=>{b.texture&&t<=b.width&&o<=b.height||(b.texture&&e.deleteTexture(b.texture),b.heights&&e.deleteTexture(b.heights),b.width=Math.max(t,Math.ceil(b.width*1.25),64),b.height=Math.max(o,Math.ceil(b.height*1.25),64),b.texture=xe(b.width,b.height,e.RGBA16F,e.CLAMP_TO_EDGE),b.heights=xe(b.width,b.height,e.R32F,e.CLAMP_TO_EDGE),e.bindTexture(e.TEXTURE_2D,b.heights),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.bindFramebuffer(e.FRAMEBUFFER,b.framebuffer),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,b.texture,0),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT1,e.TEXTURE_2D,b.heights,0),e.drawBuffers([e.COLOR_ATTACHMENT0,e.COLOR_ATTACHMENT1]))},V=(t,o)=>{e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,o)},Q=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,We=new Float32Array(16),be=new Float32Array(He*4),le=new Float32Array(12),N={until:0,next:1.5,roll:0,seed:0},qe=7919,Z=()=>(qe=qe*16807%2147483647,(qe-1)/2147483646),W=[],z={x:0,y:0,inside:!1},h={width:1,height:1,ratio:1,cell:.05,cellKey:""},r={intro:H.current.intro&&!Q?0:1,rise:1,travelX:0,travelZ:0,morph:0,yaw:0,pitch:0,yawVelocity:0,pitchVelocity:0,presence:0,focus:Dt,hit:null,brushFrom:null,sculptLife:0,burst:null,level:0,trace:0,clock:0,tilt:H.current.tilt,elevation:H.current.elevation,scale:H.current.scale};r.rise=re(r.intro);let ce=0,De=0,Ae=!0,_e=0,Be=!Le,dt=!1,$e=()=>{let t=Math.min(r.tilt*Math.PI/180+r.pitch,Math.PI/2-1e-4),o=Lr(r.yaw,t),n=r.elevation*we*r.rise*.18,f=r.elevation*we*r.rise*1.3+.9,u=Math.max(Dt,(f-n)/Math.sin(t));return{...o,distance:u,eye:[-o.f[0]*u,n-o.f[1]*u,-o.f[2]*u]}},je=(t,o,n)=>{let f=h.width/h.height,u=ot(f),v=[0,1,2].map(d=>t.f[d]+t.r[d]*o*u*f+t.u[d]*n*u),R=Math.hypot(v[0],v[1],v[2]);return v.map(d=>d/R)},Ke=(t,o)=>o[0]*t.f[0]+o[1]*t.f[1]+o[2]*t.f[2],Ye=(t,o)=>{let n=je(t,0,o);return n[1]>-.001?1/0:t.eye[1]/-n[1]*Ke(t,n)},vt=(t,o)=>[Ye(t,-1)*.9,t.distance,o.foreground],ir=(t,o,n,f)=>{let u=(n-t.eye[0])*t.f[0]-t.eye[1]*t.f[1]+(f-t.eye[2])*t.f[2];return o[2]+(1-o[2])*re((u-o[0])/Math.max(o[1]-o[0],.001))},pt=(t,o,n,f)=>{let u=je(t,n,f),v=r.elevation*we*r.rise,R=Te/r.scale,d=vt(t,o),E=x=>{let I=t.eye[0]+u[0]*x,M=t.eye[2]+u[2]*x,te=Bt(r.travelX+I,r.travelZ+M,R,r.morph*.37,r.morph*.23);return t.eye[1]+u[1]*x-te*v*ir(t,d,I,M)},T=me,P=E(T);for(let x=0;x<200&&T<Ie*.5;x++){let I=T+Math.max(.02,P*.4),M=E(I);if(M<0){let te=T,O=I;for(let ye=0;ye<10;ye++){let w=(te+O)*.5;E(w)<0?O=w:te=w}return{x:r.travelX+t.eye[0]+u[0]*O,y:t.eye[1]+u[1]*O,z:r.travelZ+t.eye[2]+u[2]*O,depth:O*Ke(t,u)}}T=I,P=M}return null},ur=(t,o,n)=>{let f=r.elevation*we*r.rise*1.7+.2+o.mouseStrength,u={minX:1/0,maxX:-1/0,minZ:1/0,maxZ:-1/0,near:1/0},v=(R,d)=>{let E=t.eye[0]+R[0]*d,T=t.eye[2]+R[2]*d;u.minX=Math.min(u.minX,E),u.maxX=Math.max(u.maxX,E),u.minZ=Math.min(u.minZ,T),u.maxZ=Math.max(u.maxZ,T)};for(let R of[-1.08,0,1.08])for(let d of[-1.08,1.08]){let E=je(t,R,d),T=Math.max(Ke(t,E),.001),P=me,x=n*1.05/T;E[1]<-1e-4&&(P=Math.max(me,(t.eye[1]-f)/-E[1]),x=Math.min(x,t.eye[1]/-E[1])),P=Math.min(P,x),v(E,P),v(E,x),u.near=Math.min(u.near,P*T)}return u},xt=(t,o)=>{let n=Math.floor(r.travelX/o),f=Math.floor(r.travelZ/o),u=r.travelX-n*o,v=r.travelZ-f*o,R=Math.floor((t.minX+u)/o)-2,d=Math.floor((t.minZ+v)/o)-2,E=S(Math.ceil((t.maxX+u)/o)+2-R,1,4e3),T=S(Math.ceil((t.maxZ+v)/o)+2-d,1,Math.floor(rt*1.5/E));return{cell:o,camX:n,camZ:f,fracX:u,fracZ:v,k0:R,m0:d,columns:E,rows:T}},Qe=()=>{if(!Be)return;let t=H.current,o=$e();Cr(o,h.width/h.height,We);let n=Ye(o,-1),f=Math.min(Ye(o,1),o.distance*3.2),u=Math.max(f,n*1.6,o.distance*1.4),v=u+(n*1.8-u)*t.fog,R=v*.7+(n*.7-v*.7)*t.fog,d=ur(o,t,v),E=`${h.width}x${h.height}@${h.ratio}|${Math.round(r.tilt/4)}|${Math.round(r.elevation*5)}|${t.fog}`;if(E!==h.cellKey){h.cellKey=E;let y=h.height*h.ratio*.5/ot(h.width/h.height),L=S(14*Math.max(d.near,.5)/y,.02,.4),F=(d.maxX-d.minX)*(d.maxZ-d.minZ)/(L*L);F>rt&&(L*=Math.sqrt(F/rt)),h.cell=L}let T=Sr(t.color),P=r.elevation*we*r.rise,x=xt(d,h.cell),I=vt(o,t),M=t.markers>=0?xt(d,vr):null,O=(r.hit&&t.mouseInteraction?r.presence:0)*(.35+.5*t.mouseStrength),ye=t.depthOfField*h.height*.016,w=re(r.intro/.35),U=r.hit?r.hit.x:0,fe=r.hit?r.hit.z:0;if(be.fill(0),W.forEach((y,L)=>{be.set([y.x,y.z,y.age*4.2,Math.exp(-y.age*1.1)*re(y.age/.08)],L*4)}),e.bindVertexArray(ht),j){let y=x.columns+7,L=x.rows+7;nr(y,L),e.bindFramebuffer(e.FRAMEBUFFER,b.framebuffer),e.viewport(0,0,y,L),e.useProgram(j.program);let F=j.uniforms;V(0,_?_[ae].texture:ge),e.uniform1i(F.uSculpt,0),e.uniform1f(F.uSculptOn,_?1:0),e.uniform1f(F.uFrequency,Te/r.scale),e.uniform2f(F.uMorph,r.morph*.37,r.morph*.23),e.uniform4fv(F.uPulses,be),e.uniform2i(F.uBase,x.k0-2+x.camX,x.m0-2+x.camZ),e.uniform1f(F.uCell,x.cell),e.uniform1f(F.uDetail,t.detail),e.disable(e.DEPTH_TEST),e.disable(e.BLEND),e.drawArrays(e.TRIANGLES,0,3)}let Ee=(y,L,F,D)=>{e.viewport(0,0,L,F),e.useProgram(de.program);let s=de.uniforms;if(V(0,j?b.texture:ge),e.uniform1i(s.uField,0),V(1,j?b.heights:ge),e.uniform1i(s.uHeightField,1),e.uniform1f(s.uFrequency,Te/r.scale),e.uniform2f(s.uMorph,r.morph*.37,r.morph*.23),e.uniform4fv(s.uPulses,be),e.uniform2i(s.uOrigin,x.k0,x.m0),e.uniform2i(s.uCamCell,x.camX,x.camZ),e.uniform2f(s.uCamFrac,x.fracX,x.fracZ),e.uniform1f(s.uCell,x.cell),e.uniform1i(s.uStride,D),e.uniform1f(s.uHeight,P),e.uniform3fv(s.uEye,o.eye),e.uniform3fv(s.uForward,o.f),e.uniform3fv(s.uNear,I),e.uniform1f(s.uRefDepth,o.distance),e.uniformMatrix4fv(s.uViewProj,!1,We),e.uniform1f(s.uDetail,t.detail),e.uniform1f(s.uLines,t.lineCount),e.uniform1f(s.uLineWidth,t.lineWidth*y),e.uniform1f(s.uMajor,t.majorLines?1:0),e.uniform3fv(s.uColor,T),e.uniform1f(s.uBrightness,t.brightness),e.uniform2f(s.uFade,R,v),e.uniform3f(s.uFocus,r.focus,ye*y,h.height*.03*y),e.uniform4f(s.uHeat,U,fe,.9*t.mouseRadius,O),e.uniform4f(s.uLamp,U,r.hit?r.hit.y+1.4:0,fe,O),e.uniform4f(s.uTrace,r.level,r.trace,U,fe),e.uniform3fv(s.uSun,mr),e.uniform1f(s.uReveal,w),e.uniform1f(s.uLightMode,t.lightMode?1:0),e.uniform1f(s.uOpacity,t.opacity),e.uniform4fv(s.uGlitch,le),e.uniform1f(s.uGlitchSeed,N.seed),e.uniform1f(s.uPixel,y),e.enable(e.DEPTH_TEST),e.depthFunc(e.LESS),e.disable(e.BLEND),e.clearColor(0,0,0,0),e.clearDepth(1),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,2*(Math.ceil(x.columns/D)+1),Math.ceil(x.rows/D)),M){e.useProgram(pe.program);let p=pe.uniforms;V(2,_?_[ae].texture:ge),e.uniform1i(p.uSculpt,2),e.uniform1f(p.uSculptOn,_?1:0),e.uniform1f(p.uFrequency,Te/r.scale),e.uniform2f(p.uMorph,r.morph*.37,r.morph*.23),e.uniform4fv(p.uPulses,be),e.uniform3fv(p.uEye,o.eye),e.uniform3fv(p.uForward,o.f),e.uniform3fv(p.uNear,I),e.uniform2i(p.uOrigin,M.k0,M.m0),e.uniform2i(p.uCamCell,M.camX,M.camZ),e.uniform2f(p.uCamFrac,M.fracX,M.fracZ),e.uniform1f(p.uSpacing,M.cell),e.uniform1i(p.uColumns,M.columns+1),e.uniform1f(p.uHeight,P),e.uniformMatrix4fv(p.uViewProj,!1,We),e.uniform2f(p.uView,L,F),e.uniform1f(p.uSize,4*y),e.uniform1f(p.uRefDepth,o.distance),e.uniform4f(p.uHeat,U,fe,1.2*t.mouseRadius,O),e.uniform1f(p.uTime,r.clock),e.uniform4fv(p.uGlitch,le),e.uniform1f(p.uPixel,y),e.uniform3fv(p.uColor,T),e.uniform2f(p.uFade,R,v),e.uniform1f(p.uReveal,w),e.uniform1f(p.uBrightness,t.brightness),e.uniform1f(p.uLightMode,t.lightMode?1:0),e.uniform1f(p.uOpacity,t.opacity),e.uniform1f(p.uStyle,t.markers),e.depthFunc(e.LEQUAL),e.depthMask(!1),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,(M.columns+1)*(M.rows+1)),e.disable(e.BLEND),e.depthMask(!0)}e.disable(e.DEPTH_TEST)},ke=t.glow>.001;if(ke){let y=Math.max(1,Math.round(h.width/2)),L=Math.max(1,Math.round(h.height/2));Ze(Ce,y,L,!0),Pe.forEach((D,s)=>{let p=Math.max(1,Math.round(h.width/2**(s+2))),Lt=Math.max(1,Math.round(h.height/2**(s+2)));Ze(D[0],p,Lt,!1),Ze(D[1],p,Lt,!1)}),e.bindFramebuffer(e.FRAMEBUFFER,Ce.framebuffer),Ee(.5,y,L,2);let F=Ce;Pe.forEach(([D,s])=>{e.bindFramebuffer(e.FRAMEBUFFER,D.framebuffer),e.viewport(0,0,D.width,D.height),e.useProgram(ee.program),V(0,F.texture),e.uniform1i(ee.uniforms.uSource,0),e.uniform2f(ee.uniforms.uTarget,D.width,D.height),e.uniform2f(ee.uniforms.uTexel,1/F.width,1/F.height),e.drawArrays(e.TRIANGLES,0,3),e.useProgram(Y.program),e.uniform1i(Y.uniforms.uSource,0),e.uniform2f(Y.uniforms.uTarget,s.width,s.height),e.bindFramebuffer(e.FRAMEBUFFER,s.framebuffer),V(0,D.texture),e.uniform2f(Y.uniforms.uStep,1/D.width,0),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,D.framebuffer),V(0,s.texture),e.uniform2f(Y.uniforms.uStep,0,1/s.height),e.drawArrays(e.TRIANGLES,0,3),F=D})}if(e.bindFramebuffer(e.FRAMEBUFFER,null),Ee(h.ratio,C.width,C.height,1),ke){e.viewport(0,0,C.width,C.height),e.useProgram(ve.program);let y=ve.uniforms;Pe.forEach(([L],F)=>{V(F,L.texture),e.uniform1i(y[`uBloom${F}`],F)}),e.uniform2f(y.uView,C.width,C.height),e.uniform1f(y.uGlow,t.glow*w),e.uniform1f(y.uLightMode,t.lightMode?1:0),e.enable(e.BLEND),t.lightMode?e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA):e.blendFunc(e.ONE,e.ONE),e.drawArrays(e.TRIANGLES,0,3),e.disable(e.BLEND)}for(let y=At;y>=0;y--)V(y,null)},ar=(t,o)=>{if(!_||!K)return!1;let n=t.mouseInteraction&&t.hoverEffect==="lift"&&r.presence>.001?r.hit:null,f=r.burst;if(!n&&!f&&r.sculptLife<=0)return!1;let u=r.brushFrom||n,v=_[ae],R=_[1-ae];e.bindFramebuffer(e.FRAMEBUFFER,R.framebuffer),e.viewport(0,0,Re,Re),e.useProgram(K.program);let d=K.uniforms;if(V(0,v.texture),e.uniform1i(d.uPrevious,0),n&&u?e.uniform4f(d.uSegment,u.x,u.z,n.x,n.z):e.uniform4f(d.uSegment,0,0,0,0),e.uniform4f(d.uBrush,1.1*t.mouseRadius,.9*t.mouseStrength,1-Math.exp(-o*7),n?r.presence:0),f){let T=re(f.age/.7);f.age+=o;let P=(re(f.age/.7)-T)*.9*Math.max(t.mouseStrength,.3);e.uniform4f(d.uBurst,f.x,f.z,1.6*t.mouseRadius,P),f.age>=.7&&(r.burst=null)}else e.uniform4f(d.uBurst,0,0,1,0);let E=.25+3*t.trail*t.trail;return e.uniform2f(d.uDecay,Math.exp(-o/E),Math.exp(-o/.7)),e.disable(e.BLEND),e.drawArrays(e.TRIANGLES,0,3),ae=1-ae,r.brushFrom=n?{x:n.x,z:n.z}:null,n||f?r.sculptLife=E*6:r.sculptLife-=o,!0},gt=H.current.dpr,Je=()=>{let t=H.current;gt=t.dpr,h.width=Math.max(1,ue.clientWidth),h.height=Math.max(1,ue.clientHeight),h.ratio=Math.min(t.dpr||window.devicePixelRatio||1,2),C.width=Math.max(1,Math.round(h.width*h.ratio)),C.height=Math.max(1,Math.round(h.height*h.ratio)),Qe(),J()},et=t=>{if(ce=0,!Ae||document.hidden)return;if(!Be){if(e.isContextLost())return;if(!lt()){ce=requestAnimationFrame(et);return}if(!ft()){St();return}!K&&_&&(_.forEach(w=>{e.deleteTexture(w.texture),e.deleteFramebuffer(w.framebuffer)}),_=null),Be=!0,Qe()}let o=H.current;o.dpr!==gt&&Je();let n=De?S((t-De)/1e3,0,1/20):1/60;De=t,!o.intro||Q?r.intro=1:r.intro<1&&(r.intro=Math.min(1,r.intro+n/sr)),r.rise=re(r.intro);let f=Q?1:1-Math.exp(-n/.4);r.tilt+=(o.tilt-r.tilt)*f,r.elevation+=(o.elevation-r.elevation)*f,r.scale=o.scale,r.clock+=n;let u=Q?0:o.glitch;if(u>0)if(r.clock>=N.next&&r.clock>=N.until&&(N.until=r.clock+.1+Z()*.22*(.5+u),N.next=N.until+(9-7.4*u)*(.45+Z()*1.1),N.roll=0),r.clock<N.until){if(r.clock>=N.roll){le.fill(0);let w=1+Math.floor(Z()*3);for(let U=0;U<w;U++){let fe=3+Z()*Z()*h.height*.14,Ee=Z()*h.height,ke=(Z()-.5)*2*(10+46*u);le.set([Ee,Ee+fe,ke,1+Z()*3*u],U*4)}N.seed=Z(),N.roll=r.clock+.04+Z()*.05}}else le.fill(0);else le.fill(0);Q||(r.travelX+=o.direction[0]*o.speed*.8*n,r.travelZ+=o.direction[1]*o.speed*.8*n,r.morph+=o.morph*.12*n);let v=z.inside&&o.mouseInteraction;r.presence+=((v?1:0)-r.presence)*(1-Math.exp(-n/(v?.18:.45)));let R=z.x/h.width*2-1,d=1-z.y/h.height*2,E=Q||!v?0:o.parallax,T=R*E*.09,P=-d*E*.045;r.yawVelocity+=(38*(T-r.yaw)-11*r.yawVelocity)*n,r.pitchVelocity+=(38*(P-r.pitch)-11*r.pitchVelocity)*n,r.yaw+=r.yawVelocity*n,r.pitch+=r.pitchVelocity*n;let x=$e();v?(r.hit=pt(x,o,R,d),r.hit&&r.brushFrom&&Math.hypot(r.hit.x-r.brushFrom.x,r.hit.z-r.brushFrom.z)>3*o.mouseRadius&&(r.brushFrom=null)):r.presence<.002&&(r.hit=null,r.brushFrom=null);let I=r.hit&&o.mouseInteraction&&o.hoverEffect==="trace"?r.presence:0;if(r.hit){let w=Te/r.scale,U=Bt(r.hit.x,r.hit.z,w,r.morph*.37,r.morph*.23)+o.detail*.1*Rr(r.hit.x,r.hit.z,w);r.level=r.trace<.01?U:r.level+(U-r.level)*(1-Math.exp(-n/.09))}r.trace+=(I-r.trace)*(1-Math.exp(-n/.2));let M=r.hit&&o.depthOfField>0?r.hit.depth:x.distance;r.focus+=(M-r.focus)*(1-Math.exp(-n/.35));for(let w=W.length-1;w>=0;w--)W[w].age+=n,W[w].age>4&&W.splice(w,1);let te=ar(o,n);Qe();let O=Math.abs(o.tilt-r.tilt)>.01||Math.abs(o.elevation-r.elevation)>1e-4||Math.abs(r.yaw-T)>1e-4||Math.abs(r.pitch-P)>1e-4||Math.abs(r.yawVelocity)>1e-4||Math.abs(r.pitchVelocity)>1e-4||Math.abs(M-r.focus)>.001||Math.abs(I-r.trace)>.001;_e=!Q&&(o.speed!==0||o.morph!==0||o.glitch>0||o.markers>=0)||r.intro<1||W.length>0||te||O||r.presence>.001&&r.presence<.999?0:_e+n,_e<.5&&(ce=requestAnimationFrame(et))};function J(){_e=0,!ce&&Ae&&!document.hidden&&(De=0,ce=requestAnimationFrame(et))}let bt=t=>{let o=ue.getBoundingClientRect(),n=t.clientX-o.left,f=t.clientY-o.top;return{x:n,y:f,inside:n>=0&&f>=0&&n<=o.width&&f<=o.height}},yt=t=>{let{x:o,y:n,inside:f}=bt(t),u=z.inside;z.inside=f,f&&(z.x=o,z.y=n),(f||u)&&J()},Et=t=>{let o=H.current,{x:n,y:f,inside:u}=bt(t);if(!u||(z.x=n,z.y=f,z.inside=!0,J(),o.glitch>0&&!Q&&(N.until=r.clock+.16,N.roll=0),!o.mouseInteraction||o.clickEffect!=="pulse"&&o.clickEffect!=="peak"))return;let v=pt($e(),o,n/h.width*2-1,1-f/h.height*2);v&&(o.clickEffect==="peak"&&_?r.burst={x:v.x,z:v.z,age:0}:o.clickEffect==="pulse"&&(W.length>=He&&W.shift(),W.push({x:v.x,z:v.z,age:0})))},Ne=t=>{t.pointerType==="touch"&&(z.inside=!1,J())},Ft=()=>{z.inside=!1,J()},wt=()=>J(),Tt=new ResizeObserver(Je);Tt.observe(ue);let Mt=new IntersectionObserver(t=>{Ae=t.some(o=>o.isIntersecting),Ae&&J()});Mt.observe(ue),window.addEventListener("pointermove",yt,{passive:!0}),window.addEventListener("pointerdown",Et,{passive:!0}),window.addEventListener("pointerup",Ne,{passive:!0}),window.addEventListener("pointercancel",Ne,{passive:!0}),document.documentElement.addEventListener("pointerleave",Ft),document.addEventListener("visibilitychange",wt);let Rt=()=>{if(!e.isContextLost()){if(!Be&&!lt()){requestAnimationFrame(Rt);return}Xe().forEach(t=>e.deleteProgram(t.program))}},St=()=>{dt||(dt=!0,cancelAnimationFrame(ce),Ge.current=null,Tt.disconnect(),Mt.disconnect(),window.removeEventListener("pointermove",yt),window.removeEventListener("pointerdown",Et),window.removeEventListener("pointerup",Ne),window.removeEventListener("pointercancel",Ne),document.documentElement.removeEventListener("pointerleave",Ft),document.removeEventListener("visibilitychange",wt),C.removeEventListener("webglcontextlost",st),C.removeEventListener("webglcontextrestored",mt),[Ce,...Pe.flat()].forEach(t=>{t.texture&&e.deleteTexture(t.texture),t.depth&&e.deleteRenderbuffer(t.depth),e.deleteFramebuffer(t.framebuffer)}),_?.forEach(t=>{e.deleteTexture(t.texture),e.deleteFramebuffer(t.framebuffer)}),e.deleteTexture(ge),e.deleteVertexArray(ht),b.texture&&e.deleteTexture(b.texture),b.heights&&e.deleteTexture(b.heights),e.deleteFramebuffer(b.framebuffer),Rt())};return Je(),Ge.current=J,()=>{St();let t=()=>{Se.current=0,!C.isConnected&&!e.isContextLost()&&e.getExtension("WEBGL_lose_context")?.loseContext()};C.isConnected?Se.current=requestAnimationFrame(t):t()}},[er]),tt(()=>{Ge.current?.()}),Fe("div",{ref:it,className:`topography-container ${Qt}`.trim(),style:Jt,children:Fe("canvas",{ref:ut,className:"topography-canvas","aria-hidden":"true"})})},zt=Pr;var zr={famille:"fond",css:Pt,vue:i=>Fe(zt,{color:i.trait,foreground:0,glow:.2,speed:.15,opacity:.5,lightMode:i.clair})};export{zr as default};
