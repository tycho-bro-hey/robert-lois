/* Camera and film look for the 3D board: the scene is rendered to a floating-point buffer,
   then bloom, a shallow depth of field, haze, a colour-slide grade and grain are applied. */
import * as THREE from "./vendor/three.module.min.js";

const VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

const DOWN = `
varying vec2 vUv; uniform sampler2D tex; uniform vec2 texel; uniform float knee;
void main() {
  vec3 c = texture2D(tex, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(tex, vUv + texel * vec2(1.0, -1.0)).rgb
         + texture2D(tex, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(tex, vUv + texel * vec2(1.0, 1.0)).rgb;
  c *= 0.25;
  if (knee > 0.0) { float l = max(c.r, max(c.g, c.b)); c = min(c * smoothstep(knee * 0.8, knee * 2.2, l), vec3(7.0)); }
  gl_FragColor = vec4(c, 1.0);
}`;

const UP = `
varying vec2 vUv; uniform sampler2D tex; uniform sampler2D low; uniform vec2 texel;
void main() {
  vec3 c = texture2D(low, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(low, vUv + texel * vec2(1.0, -1.0)).rgb
         + texture2D(low, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(low, vUv + texel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(texture2D(tex, vUv).rgb + c * 0.25, 1.0);
}`;

const FINAL = `
#include <packing>
varying vec2 vUv;
uniform sampler2D tScene; uniform sampler2D tDepth; uniform sampler2D tBloom;
uniform vec2 res; uniform float near; uniform float far; uniform float time; uniform float exposure;
uniform float bloom; uniform float light; uniform float focus; uniform float dof; uniform float grain; uniform float px;
float dist(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  float z = dist(vUv);
  vec3 col = texture2D(tScene, vUv).rgb;
  if (dof > 0.0) {
    /* things nearer or farther than the board soften a little */
    float coc = clamp(abs(z - focus) / z * dof, 0.0, 1.0) * res.y * 0.0042;
    if (coc > 0.6) {
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 12.0);
        col += texture2D(tScene, vUv + vec2(cos(a), sin(a)) * r * coc / res).rgb;
      }
      col /= 13.0;
    }
  }
  /* bloom, with the faint red halation of colour film round the brightest lamps */
  vec3 b = texture2D(tBloom, vUv).rgb;
  col += b * bloom * vec3(1.06, 0.98, 0.9);
  /* air: a thin veil that thickens with distance */
  col = mix(col, vec3(0.16, 0.2, 0.17) * light, (1.0 - exp(-z * 0.0018)));
  vec3 c = pow(film(col * exposure), vec3(1.0 / 2.2));
  /* grade like an old colour slide: cool green shadows, warm highlights, lifted blacks */
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c += (1.0 - l) * (1.0 - l) * vec3(-0.014, 0.012, 0.004);
  c += l * l * vec3(0.03, 0.012, -0.034);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.4);
  c = mix(vec3(l), c, 0.9);
  c = mix(vec3(0.014, 0.02, 0.018), vec3(1.0, 0.99, 0.965), c);
  vec2 q = vUv - 0.5;
  c *= 1.0 - dot(q, q) * 0.32;
  float n = hash(floor(gl_FragCoord.xy / px) + floor(time * 24.0) * 37.0) - 0.5;
  c += n * grain * (1.15 - l);
  gl_FragColor = vec4(c, 1.0);
}`;

export function createPost(renderer) {
  const ext = renderer.extensions;
  if (!renderer.capabilities.isWebGL2 || !(ext.has("EXT_color_buffer_float") || ext.has("EXT_color_buffer_half_float"))) return null;

  const LEVELS = 5, cam = new THREE.Camera(), geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new THREE.Mesh(geo, null), stage = new THREE.Scene();
  quad.frustumCulled = false;
  stage.add(quad);
  function mat(frag, uniforms) { return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: uniforms, depthTest: false, depthWrite: false, toneMapped: false }); }
  const down = mat(DOWN, { tex: { value: null }, texel: { value: new THREE.Vector2() }, knee: { value: 0 } });
  const up = mat(UP, { tex: { value: null }, low: { value: null }, texel: { value: new THREE.Vector2() } });
  const fin = mat(FINAL, {
    tScene: { value: null }, tDepth: { value: null }, tBloom: { value: null }, res: { value: new THREE.Vector2() },
    near: { value: 1 }, far: { value: 80 }, time: { value: 0 }, exposure: { value: 1 }, bloom: { value: 0.5 }, light: { value: 1 },
    focus: { value: 18 }, dof: { value: 1 }, grain: { value: 0.05 }, px: { value: 1 }
  });

  let main = null, downs = [], ups = [];
  function target(w, h) {
    const t = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, depthBuffer: false });
    t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter;
    return t;
  }
  function pass(material, out) {
    quad.material = material;
    renderer.setRenderTarget(out);
    renderer.render(stage, cam);
  }

  return {
    setSize: function (w, h, ratio) {
      if (main) { main.dispose(); downs.concat(ups).forEach(function (t) { t.dispose(); }); }
      main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h) });
      downs = []; ups = [];
      for (let i = 0; i < LEVELS; i++) { const s = 2 << i; downs.push(target(Math.round(w / s), Math.round(h / s))); ups.push(target(Math.round(w / s), Math.round(h / s))); }
      fin.uniforms.res.value.set(w, h);
      fin.uniforms.px.value = Math.max(1, ratio);
    },
    /* o: time, light (0..1 room light), dof (0 turns it off), focus (distance to the board) */
    render: function (scene, camera, o) {
      let i;
      renderer.setRenderTarget(main);
      renderer.render(scene, camera);
      for (i = 0; i < LEVELS; i++) {
        const src = i ? downs[i - 1] : main;
        down.uniforms.tex.value = src.texture;
        down.uniforms.texel.value.set(1 / src.width, 1 / src.height);
        down.uniforms.knee.value = i ? 0 : 1.35;
        pass(down, downs[i]);
      }
      for (i = LEVELS - 1; i >= 0; i--) {
        const low = i === LEVELS - 1 ? null : ups[i + 1];
        up.uniforms.tex.value = downs[i].texture;
        up.uniforms.low.value = low ? low.texture : downs[i].texture;
        if (low) up.uniforms.texel.value.set(1 / low.width, 1 / low.height); else up.uniforms.texel.value.set(0, 0);
        pass(up, ups[i]);
      }
      const u = fin.uniforms;
      u.tScene.value = main.texture; u.tDepth.value = main.depthTexture; u.tBloom.value = ups[0].texture;
      u.near.value = camera.near; u.far.value = camera.far;
      u.time.value = o.time; u.light.value = o.light; u.dof.value = o.dof; u.focus.value = o.focus;
      u.exposure.value = o.exposure; u.bloom.value = o.bloom; u.grain.value = o.grain;
      pass(fin, null);
    }
  };
}
