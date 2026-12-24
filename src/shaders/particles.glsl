//#VERTEX
// Sparkles born from blooming flowers, and light orbs travelling between them.
#define MAX_FLOWERS 32
uniform float uTime;
uniform float uScale;
uniform float uBloom[MAX_FLOWERS];
uniform float uTravel[MAX_FLOWERS];
attribute vec3 aFrom;
attribute vec4 aSeed;   // xyz random, w: flower index
attribute float aKind;  // 0 sparkle, 1 travelling orb
varying float vAlpha;
varying vec3 vColor;

void main() {
  int i = int(aSeed.w);
  vec3 pos = position;
  float size;
  if (aKind < 0.5) {
    float bloom = uBloom[i];
    float life = fract(uTime * (0.07 + aSeed.y * 0.09) + aSeed.x);
    float a = aSeed.x * 6.2831 + uTime * (0.2 + aSeed.z * 0.4);
    float r = aFrom.x * (0.25 + aSeed.z * 1.3) * (0.6 + life * 0.6);
    pos += vec3(cos(a) * r, 0.2 + life * aFrom.x * 2.6, sin(a) * r);
    vAlpha = bloom * sin(3.14159 * life) * (0.6 + 0.4 * sin(uTime * 4.0 + aSeed.y * 30.0));
    vColor = mix(vec3(0.3, 0.85, 1.0), vec3(1.0, 0.65, 0.95), step(0.7, aSeed.y));
    size = 0.08 + aSeed.z * 0.11;
  } else {
    float lag = aSeed.x;                       // 0 head .. 1 tail
    float t = clamp(uTravel[i] * 1.3 - lag * 0.3, 0.0, 1.0);
    pos = mix(aFrom, position, t);
    pos.y += sin(t * 3.14159) * 2.6;
    pos += (aSeed.xyz - 0.5) * 0.25 * lag;
    vAlpha = step(0.001, t) * (1.0 - step(0.999, t)) * (1.0 - lag * 0.85);
    vColor = vec3(0.55, 0.95, 1.0) * 1.8;
    size = 0.55 * (1.0 - lag * 0.75);
  }
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(size * uScale / -mv.z, 64.0);
}

//#FRAGMENT
varying float vAlpha;
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = (exp(-d * d * 5.0) - 0.007) * vAlpha;
  if (a <= 0.004) discard;
  gl_FragColor = vec4(vColor * 1.3, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
