import * as THREE from 'three';

/**
 * Cartoon shading: the room's light in a few flat steps, then a fixed light from
 * the upper left, so a character reads the same way in every room.
 */
export function toonMaterial(fill = 0): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.fill = { value: fill };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;\nuniform float fill;')
      .replace('#include <opaque_fragment>', /* glsl */ `
        vec3 base = diffuseColor.rgb;
        vec3 li = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(base, vec3(0.002));
        float raw = max(li.r, max(li.g, li.b)) + 0.001;
        // Too little light to see by, or so much it burns out, is pulled back.
        float lum = clamp(raw, 0.16, 1.15);
        lum = exp2(floor(log2(lum) * 2.5 + 0.5) / 2.5);
        li = mix(vec3(raw), li, 0.7) * (lum / raw) + fill;
        float k = dot(normal, normalize(vec3(-0.42, 0.72, 0.55)));
        vec3 band = mix(vec3(0.56, 0.5, 0.7), vec3(1.0), smoothstep(-0.3, 0.2, k));
        band = mix(band, vec3(1.26, 1.22, 1.1), smoothstep(0.55, 0.85, k));
        outgoingLight = mix(base * li * band, base * 1.7, vGlow) + totalEmissiveRadiance;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'toon';
  return m;
}
