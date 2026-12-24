//#VERTEX
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
}

//#FRAGMENT
uniform float uTime;
uniform float uIntensity;
uniform int uLayers;
varying vec3 vDir;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.02 + 13.1; a *= 0.5; }
  return v;
}

void main() {
  vec3 d = normalize(vDir);
  float up = max(d.y, 0.0);
  vec3 col = mix(vec3(0.045, 0.11, 0.24), vec3(0.004, 0.01, 0.04), smoothstep(0.0, 0.6, up));

  // stars
  vec2 sp = vec2(atan(d.x, -d.z) * 180.0, d.y * 180.0);
  vec2 cell = floor(sp);
  float star = step(0.985, hash(cell)) * smoothstep(0.45, 0.05, length(fract(sp) - 0.5));
  col += star * (0.5 + 0.5 * sin(uTime * 1.5 + hash(cell + 5.0) * 40.0)) * smoothstep(0.03, 0.25, up);

  // aurora curtains; sampling on a circle keeps the sky seamless
  vec2 ring = normalize(d.xz + 1e-5);
  vec3 glow = vec3(0.0);
  for (int l = 0; l < 4; l++) {
    if (l >= uLayers) break;
    float fl = float(l);
    float t = uTime * (0.035 + fl * 0.012);
    vec2 q = ring * (2.2 + fl * 0.6) + fl * 7.3;
    float wave = fbm(q + vec2(t, -t * 0.7));
    float base = 0.07 + fl * 0.065 + (wave - 0.5) * 0.38;
    float h = d.y - base;
    float body = smoothstep(-0.018, 0.025, h) * exp(-max(h, 0.0) * (5.2 - fl * 0.6));
    float warp = fbm(q * 3.0 - t * 2.0) * 2.5;
    float rays = 0.3 + 1.1 * pow(noise(ring * (34.0 + fl * 9.0) + warp + vec2(t * 4.0, h * 2.0)), 2.0);
    float patches = smoothstep(0.3, 0.7, fbm(q * 0.9 + vec2(-t * 1.6, t)));
    vec3 low = l == 2 ? vec3(0.05, 0.7, 1.0) : vec3(0.08, 1.0, 0.55);
    vec3 mid = vec3(0.05, 0.55, 0.95);
    vec3 high = vec3(0.62, 0.14, 0.95);
    vec3 c = mix(low, mid, smoothstep(0.015, 0.09, h));
    c = mix(c, high, smoothstep(0.07, 0.2, h));
    glow += c * body * rays * patches * (0.85 - fl * 0.12);
  }
  col += glow * uIntensity;
  col += vec3(0.02, 0.16, 0.17) * uIntensity * exp(-up * 7.0);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
