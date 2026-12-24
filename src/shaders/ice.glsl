//#VERTEX
uniform mat4 textureMatrix;
varying vec4 vProj;
varying vec3 vWorld;

void main() {
  vProj = textureMatrix * vec4(position, 1.0);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}

//#FRAGMENT
#define MAX_FLOWERS 32
uniform vec3 color;
uniform sampler2D tDiffuse;
uniform float uUseReflection;
uniform float uTime;
uniform float uAurora;
uniform vec4 uFlowers[MAX_FLOWERS]; // x, z, glow, radius
varying vec4 vProj;
varying vec3 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 41.3)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}
// distance to the nearest Voronoi border: thin lines form the cracks
float cracks(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float f1 = 8.0, f2 = 8.0;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      float d = length(g + hash2(i + g) - f);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
  return f2 - f1;
}

void main() {
  vec2 p = vWorld.xz;
  vec3 toCam = cameraPosition - vWorld;
  float dist = length(toCam);
  vec3 v = toCam / dist;
  float fresnel = pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0);
  float edge = length(p / vec2(24.0, 21.0));

  vec2 warp = vec2(fbm(p * 0.35), fbm(p * 0.35 + 5.2)) * 1.6;
  float surface = 1.0 - smoothstep(0.0, 0.028, cracks(p * 0.2 + warp * 0.35));
  float fine = (1.0 - smoothstep(0.0, 0.03, cracks(p * 0.75 + warp))) * smoothstep(0.45, 0.7, noise(p * 0.18));
  // a second layer shifted along the view ray reads as cracks deep inside the ice
  vec2 deepP = p - v.xz / max(v.y, 0.25) * 1.1;
  float deep = 1.0 - smoothstep(0.0, 0.07, cracks(deepP * 0.33 + warp * 0.5 + 3.0));

  float frost = smoothstep(0.42, 0.78, fbm(p * 0.9 + warp) * 0.55 + fbm(p * 0.12) * 0.45 + smoothstep(0.55, 1.0, edge) * 0.3);
  float snow = smoothstep(0.66, 0.78, fbm(p * 0.19 + 7.0) * 0.75 + fbm(p * 1.4) * 0.18 + smoothstep(0.72, 1.05, edge) * 0.34);

  // dark water under clear ice with a slow blue glow
  vec3 col = color * (0.55 + 0.45 * noise(deepP * 0.22));
  float pulse = 0.75 + 0.25 * sin(uTime * 0.6 + fbm(deepP * 0.1) * 9.0);
  col += vec3(0.0, 0.2, 0.42) * smoothstep(0.35, 0.8, fbm(deepP * 0.11 + uTime * 0.02)) * pulse;
  col += vec3(0.05, 0.28, 0.45) * deep * 0.55;

  if (uUseReflection > 0.5) {
    vec2 ripple = vec2(noise(p * 1.3), noise(p * 1.3 + 9.0)) - 0.5;
    vec2 uv = vProj.xy / vProj.w + ripple * 0.012;
    vec2 blur = vec2(0.0018, 0.0035);
    vec3 refl = texture2D(tDiffuse, uv).rgb * 0.4
      + texture2D(tDiffuse, uv + blur).rgb * 0.15 + texture2D(tDiffuse, uv - blur).rgb * 0.15
      + texture2D(tDiffuse, uv + vec2(blur.x, -blur.y)).rgb * 0.15 + texture2D(tDiffuse, uv + vec2(-blur.x, blur.y)).rgb * 0.15;
    col = mix(col, refl, clamp(0.22 + fresnel * 0.65, 0.0, 0.85) * (1.0 - frost * 0.45));
  } else {
    col += mix(vec3(0.05, 0.12, 0.28), vec3(0.1, 0.45, 0.42) * uAurora, fbm(p * 0.05 + uTime * 0.03)) * fresnel;
  }

  col += vec3(0.35, 0.52, 0.72) * frost * 0.2;
  col += vec3(0.55, 0.82, 1.0) * (surface * 0.34 + fine * 0.2);
  col = mix(col, vec3(0.46, 0.58, 0.78) + (noise(p * 6.0) - 0.5) * 0.08, snow * 0.92);
  col += step(0.985, hash(floor(p * 14.0))) * pow(max(0.0, sin(uTime * 2.0 + hash(floor(p * 14.0) + 3.0) * 30.0)), 8.0) * 0.6;

  // coloured light pooling on the ice around each open flower
  for (int i = 0; i < MAX_FLOWERS; i++) {
    vec4 f = uFlowers[i];
    if (f.z <= 0.001) continue;
    float d = distance(p, f.xy) / f.w;
    float pool = exp(-d * d);
    vec3 tint = mix(vec3(0.62, 0.34, 0.85), vec3(0.08, 0.55, 0.95), smoothstep(0.2, 1.1, d));
    col += tint * pool * f.z * (0.34 + surface * 0.9 + fine * 0.6 + deep * 0.5);
  }

  col = mix(col, vec3(0.035, 0.085, 0.19), smoothstep(70.0, 200.0, dist));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
