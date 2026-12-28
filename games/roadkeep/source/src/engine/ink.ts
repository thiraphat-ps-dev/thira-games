import * as THREE from 'three';

/** What every material can read: the time, the marks on the ground and the clouds overhead. */
export const shared = {
  uTime: { value: 0 },
  /** Up to two circles on the ground: x, z, radius, how visible. */
  uRing: { value: [new THREE.Vector4(), new THREE.Vector4()] },
  uRingInk: { value: [new THREE.Color(1, 0.86, 0.42), new THREE.Color(1, 1, 1)] },
};
export const GLSL = /* glsl */ `
uniform float uTime;
float hash2(vec2 p) { p = mod(p, 1021.); p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
float cloudAt(vec2 p) { p = p * .085 + uTime * vec2(.016, .009); float n = vnoise(p) * .66 + vnoise(p * 2.3 + 7.) * .34; return 1. - .5 * smoothstep(.56, .66, n); }
`;

export interface InkOptions {
  /** Bends the top in the wind, more the higher it is. */
  sway?: number;
  /** Cartoon light in steps, for anything alive. */
  toon?: boolean;
  /** Reads a per-instance `flash` that turns it white. */
  flash?: boolean;
  /** The ground: circles are drawn on it. */
  ground?: boolean;
}

export function inkMaterial(o: InkOptions = {}): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 ink; varying vec4 vInk; varying vec3 vAt; uniform float uTime;${o.flash ? 'attribute float flash; varying float vFlash;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvInk = vec4(pow(ink.rgb, vec3(2.2)), ink.a);${o.flash ? 'vFlash = flash;' : ''}${o.sway ? `
        #ifdef USE_INSTANCING
        { vec2 w = instanceMatrix[3].xz; float g = sin(uTime * 1.7 + w.x * .5 + w.y * .4) + .5 * sin(uTime * 3.1 + w.x * 1.3); transformed.xz += vec2(g, g * .5) * ${o.sway.toFixed(4)} * position.y; }
        #endif` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        vAt = (modelMatrix * w).xyz; }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vInk; varying vec3 vAt; ${GLSL}\n${o.flash ? 'varying float vFlash;' : ''} uniform vec4 uRing[2]; uniform vec3 uRingInk[2];`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vInk.rgb * (1. - vInk.a);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += pow(vInk.rgb, vec3(1.3)) * vInk.a * 1.5;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= cloudAt(vAt.xz);');
    if (o.toon) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', /* glsl */ `
        float k = dot(normal, normalize(vec3(-.42, .72, .55)));
        vec3 band = mix(vec3(.7, .64, .82), vec3(1.), smoothstep(-.3, .2, k));
        band = mix(band, vec3(1.2, 1.17, 1.08), smoothstep(.55, .85, k));
        outgoingLight = outgoingLight * band + diffuseColor.rgb * .22;
        ${o.flash ? 'outgoingLight = vFlash < 0. ? mix(outgoingLight, vec3(.45, .85, 1.25) * (.35 + dot(outgoingLight, vec3(.4))), -vFlash) : mix(outgoingLight, vec3(1.9, 1.7, 1.5), vFlash);' : ''}
        #include <opaque_fragment>`);
    if (o.ground) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', /* glsl */ `
        for (int i = 0; i < 2; i++) {
          vec2 q = (floor(vAt.xz * 16. + .01) + .5) / 16. - uRing[i].xy; float r = length(q), R = uRing[i].z;
          float line = step(abs(r - R), .055) * step(.35, fract(atan(q.y, q.x) * R * .55 + uTime * .25));
          outgoingLight = mix(outgoingLight, uRingInk[i] * 1.15, (line * .95 + step(r, R) * .13) * uRing[i].w);
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `ink${JSON.stringify(o)}`;
  return m;
}
