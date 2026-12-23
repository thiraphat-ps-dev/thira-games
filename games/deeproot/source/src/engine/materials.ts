import * as THREE from 'three';
import { readLamps } from './lamplight';

/** The ground and rock: four painted bytes per corner, the last one says it glows. */
export function rockMaterial(): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    readLamps(s, 0.4);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 ink; varying vec4 vInk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInk = vec4(pow(ink.rgb, vec3(2.2)), ink.a);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vInk;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vInk.rgb * (1. - vInk.a);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += pow(vInk.rgb, vec3(1.35)) * vInk.a * 1.05;\ndiffuseColor.rgb *= 1. - vInk.a * .8;');
  };
  m.customProgramCacheKey = () => 'rock';
  return m;
}

/** Furniture, plants and things on the ground. `sway` bends the top in the draught. */
export function thingMaterial(sway = 0): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    readLamps(s, 0.2);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow; uniform float uTime;').replace(
      '#include <begin_vertex>', `#include <begin_vertex>\nvGlow = glow;${sway ? `
      #ifdef USE_INSTANCING
        { vec2 w = instanceMatrix[3].xz; transformed.x += sin(uTime * 1.5 + w.x * .9 + w.y * .7) * ${sway.toFixed(3)} * position.y; }
      #endif` : ''}`,
    );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += pow(vColor.rgb, vec3(1.35)) * vGlow * 1.45;\ndiffuseColor.rgb *= 1. - vGlow;');
  };
  m.customProgramCacheKey = () => `thing${sway}`;
  return m;
}

/**
 * Cartoon shading for whatever is alive: the light around it in a few flat steps,
 * then a fixed light from the upper left. `hit` flashes it white.
 */
export function bodyMaterial(fill = 0): THREE.MeshLambertMaterial & { hit: { value: number } } {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const hit = { value: 0 };
  m.onBeforeCompile = (s) => {
    readLamps(s, 0.1);
    s.uniforms.fill = { value: fill };
    s.uniforms.hit = hit;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow; uniform float fill, hit;')
      .replace('#include <opaque_fragment>', /* glsl */ `
        vec3 base = diffuseColor.rgb;
        vec3 li = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(base, vec3(0.002));
        float raw = max(li.r, max(li.g, li.b)) + 0.001;
        float lm = clamp(raw, 0.13, 1.15);
        lm = exp2(floor(log2(lm) * 2.5 + 0.5) / 2.5);
        li = mix(vec3(raw), li, 0.7) * (lm / raw) + fill;
        float k = dot(normal, normalize(vec3(-0.42, 0.72, 0.55)));
        vec3 band = mix(vec3(0.56, 0.5, 0.7), vec3(1.0), smoothstep(-0.3, 0.2, k));
        band = mix(band, vec3(1.26, 1.22, 1.1), smoothstep(0.55, 0.85, k));
        outgoingLight = mix(base * li * band, pow(base, vec3(1.3)) * 1.3, vGlow);
        outgoingLight = mix(outgoingLight, vec3(1.7, 1.5, 1.35), hit);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'body';
  return Object.assign(m, { hit });
}
