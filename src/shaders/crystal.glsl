//#VERTEX
attribute vec3 aInfo;          // x: flower glow, y: ring (0 outer..2 inner), z: petal openness
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vView;
varying vec3 vInfo;

void main() {
  vUv = uv;
  vInfo = aInfo;
  mat4 m = modelMatrix * instanceMatrix;
  vec4 world = m * vec4(position, 1.0);
  vNormalW = normalize(mat3(m) * normal);
  vView = cameraPosition - world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}

//#FRAGMENT
uniform float uTime;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vView;
varying vec3 vInfo;

void main() {
  vec3 n = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 v = normalize(vView);
  float fresnel = pow(1.0 - abs(dot(n, v)), 2.2);
  float across = abs(vUv.x * 2.0 - 1.0);
  float along = vUv.y;

  // pale lavender and soft pink inside, icy blue outside
  vec3 pink = vec3(0.95, 0.30, 0.62);
  vec3 lavender = vec3(0.36, 0.22, 0.85);
  vec3 ice = vec3(0.10, 0.42, 0.88);
  vec3 inner = mix(pink, lavender, smoothstep(0.18, 0.62, along));
  inner = mix(inner, ice, smoothstep(0.66, 1.0, along));
  vec3 outer = mix(vec3(0.07, 0.12, 0.45), ice, along);
  vec3 col = gl_FrontFacing ? mix(outer, inner, 0.3 + vInfo.y * 0.25) : inner;

  // frosted veins fanning from the base, plus a bright midrib
  float veins = pow(abs(sin((vUv.x - 0.5) / (0.25 + along) * 26.0 + along * 2.0)), 18.0);
  float midrib = 1.0 - smoothstep(0.0, 0.07, across);
  float facet = 0.5 + 0.5 * dot(n, normalize(vec3(-0.4, 0.8, 0.5)));

  float edge = smoothstep(0.72, 0.98, across) + smoothstep(0.9, 1.0, along);
  float glint = pow(max(0.0, sin(along * 38.0 + across * 23.0 + uTime * 1.3)), 40.0);
  float glow = vInfo.x;

  col *= 0.3 + facet * 0.5 + glow * 0.18;
  col += vec3(0.5, 0.6, 0.9) * (veins * 0.08 + midrib * 0.1) * (1.0 - along) * (0.4 + glow);
  col += vec3(0.05, 0.75, 1.0) * edge * (0.25 + glow * 0.8);
  col += vec3(0.2, 0.45, 0.85) * fresnel * 0.3;
  col += vec3(1.0, 0.42, 0.7) * (1.0 - smoothstep(0.0, 0.42, along)) * glow * 0.35;
  col += glint * 0.45 * glow;

  float alpha = clamp(0.66 + fresnel * 0.2 + edge * 0.3 + midrib * 0.08, 0.0, 0.95);
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
