import * as THREE from 'three';

const PITCH = THREE.MathUtils.degToRad(40);
const YAW = THREE.MathUtils.degToRad(45);
const CAM_DIST = 40;
const NEAR = 1;
const FAR = 90;

const quadVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/**
 * Draws the scene small, then blows it up by a whole number with hard pixels.
 * The camera only ever stops on low-res pixel boundaries (so nothing shimmers)
 * and the leftover fraction is put back while upscaling (so motion stays smooth).
 */
export class PixelRenderer {
  readonly gl: THREE.WebGLRenderer;
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, NEAR, FAR);
  readonly focus = new THREE.Vector3();
  shake = 0;
  flash = new THREE.Vector4(0, 0, 0, 0);
  private low: THREE.WebGLRenderTarget;
  private blurA: THREE.WebGLRenderTarget;
  private blurB: THREE.WebGLRenderTarget;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: THREE.Mesh;
  private blurMat: THREE.ShaderMaterial;
  private outMat: THREE.ShaderMaterial;
  private right = new THREE.Vector3();
  private up = new THREE.Vector3();
  private fwd = new THREE.Vector3();
  private raycaster = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  /** World units covered by one low-resolution pixel. */
  private unit = 1 / 32;
  private scale = 1;
  private lowW = 2;
  private lowH = 2;
  private offset = new THREE.Vector2();
  /** 0 is everything; 1 and 2 are for devices that cannot keep up. */
  private quality = 0;
  private frame = 0;
  private slow = 0;
  private clock = { t: 0, n: 0 };
  cssW = 1;
  cssH = 1;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.info.autoReset = false;

    const depthTexture = new THREE.DepthTexture(2, 2, THREE.UnsignedIntType);
    this.low = new THREE.WebGLRenderTarget(2, 2, {
      type: THREE.HalfFloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthTexture,
    });
    const blurOpts = { type: THREE.HalfFloatType, depthBuffer: false };
    this.blurA = new THREE.WebGLRenderTarget(2, 2, blurOpts);
    this.blurB = new THREE.WebGLRenderTarget(2, 2, blurOpts);

    this.blurMat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, dir: { value: new THREE.Vector2() }, cut: { value: 0 } },
      vertexShader: quadVert,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D tex; uniform vec2 dir; uniform float cut;
        vec3 pick(vec2 uv) { vec3 c = texture2D(tex, uv).rgb; float l = max(c.r, max(c.g, c.b)); return c * smoothstep(cut, cut + 0.7, l + step(cut, 0.0)); }
        void main() {
          vec3 s = pick(vUv) * 0.204;
          s += (pick(vUv + dir * 1.4) + pick(vUv - dir * 1.4)) * 0.180;
          s += (pick(vUv + dir * 3.3) + pick(vUv - dir * 3.3)) * 0.120;
          s += (pick(vUv + dir * 5.2) + pick(vUv - dir * 5.2)) * 0.065;
          s += (pick(vUv + dir * 7.6) + pick(vUv - dir * 7.6)) * 0.033;
          gl_FragColor = vec4(min(s, vec3(6.0)), 1.0);
        }`,
    });

    this.outMat = new THREE.ShaderMaterial({
      uniforms: {
        tex: { value: this.low.texture },
        depth: { value: depthTexture },
        bloom: { value: this.blurB.texture },
        lowSize: { value: new THREE.Vector2() },
        viewSize: { value: new THREE.Vector2() },
        offset: { value: this.offset },
        flash: { value: this.flash },
        tint: { value: new THREE.Color(1, 1, 1) },
      },
      vertexShader: quadVert,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform sampler2D tex, depth, bloom;
        uniform vec2 lowSize, viewSize, offset;
        uniform vec4 flash; uniform vec3 tint;
        float dist(vec2 p) { return texture2D(depth, p / lowSize).r * ${(FAR - NEAR).toFixed(1)}; }
        vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
        void main() {
          vec2 p = floor(vUv * viewSize + 1.0 + offset) + 0.5;
          vec3 c = texture2D(tex, p / lowSize).rgb;
          float d = dist(p);
          float l = dist(p - vec2(1., 0.)), r = dist(p + vec2(1., 0.));
          float b = dist(p - vec2(0., 1.)), t = dist(p + vec2(0., 1.));
          // Outline: this pixel sits clearly in front of one of its neighbours.
          float jump = max(max(l, r), max(b, t)) - d;
          float bright = max(c.r, max(c.g, c.b));
          float line = smoothstep(0.32, 0.5, jump) * (1.0 - smoothstep(0.9, 1.6, bright));
          c = mix(c, c * vec3(0.20, 0.16, 0.26), line);
          c += texture2D(bloom, (vUv * viewSize + 1.0 + offset) / lowSize).rgb * 0.75;
          c = film(c * tint * 1.12);
          vec2 q = vUv - 0.5;
          c *= 1.0 - dot(q, q) * 0.85;
          c = pow(c, vec3(1.0 / 2.2));
          c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 1.16);
          c = mix(c, flash.rgb, flash.a * smoothstep(0.1, 0.62, length(q)));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.outMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    this.fwd.set(-Math.sin(YAW) * Math.cos(PITCH), -Math.sin(PITCH), -Math.cos(YAW) * Math.cos(PITCH));
    this.right.set(Math.cos(YAW), 0, -Math.sin(YAW));
    this.up.crossVectors(this.right, this.fwd);
    this.resize();
  }

  setTint(hex: number) {
    this.outMat.uniforms.tint.value.setHex(hex, THREE.LinearSRGBColorSpace);
  }

  resize() {
    this.cssW = Math.max(1, window.innerWidth);
    this.cssH = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, [3, 2, 1.5][this.quality]);
    const w = Math.max(2, Math.round(this.cssW * dpr));
    const h = Math.max(2, Math.round(this.cssH * dpr));
    // How much of the world fits is fixed (the width limits it on tall phones);
    // the pixels are then as fine as ~440 rows allow, in whole screen pixels.
    const room = Math.min(h / 290, w / 260);
    this.scale = Math.max(1, Math.round(room / 1.5));
    // Upright phones see too little to the sides to come this close.
    this.unit = this.scale / (room * (w > h ? 23.5 : 21));
    this.lowW = Math.ceil(w / this.scale) + 2;
    this.lowH = Math.ceil(h / this.scale) + 2;
    this.gl.setPixelRatio(1);
    this.gl.setSize(w, h, false);
    this.low.setSize(this.lowW, this.lowH);
    const bw = Math.ceil(this.lowW / 2);
    const bh = Math.ceil(this.lowH / 2);
    this.blurA.setSize(bw, bh);
    this.blurB.setSize(bw, bh);
    const halfW = (this.lowW * this.unit) / 2;
    const halfH = (this.lowH * this.unit) / 2;
    Object.assign(this.camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
    this.camera.updateProjectionMatrix();
    this.outMat.uniforms.lowSize.value.set(this.lowW, this.lowH);
    this.outMat.uniforms.viewSize.value.set(w / this.scale, h / this.scale);
    this.placeCamera();
  }

  /**
   * Feed it real frame times. Four slow seconds in a row turn the detail down a
   * notch: fewer screen pixels first, then shadows that move every other frame.
   */
  pace(dt: number) {
    if (this.quality === 2 || dt > 0.25) return;
    const c = this.clock;
    c.t += dt;
    c.n++;
    if (c.t < 1) return;
    this.slow = c.n / c.t < 42 ? this.slow + 1 : 0;
    this.clock = { t: 0, n: 0 };
    if (this.slow < 4) return;
    this.slow = 0;
    this.quality++;
    this.gl.shadowMap.autoUpdate = this.quality < 2;
    this.resize();
  }
  /** Whether a spot on the floor is in the picture. */
  shows(x: number, z: number): boolean {
    const p = this.toScreen(x, 0.6, z);
    return p.x > 6 && p.y > 6 && p.x < this.cssW - 6 && p.y < this.cssH - 6;
  }

  private placeCamera() {
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    const rx = (this.focus.dot(this.right) + sx) / this.unit;
    const ry = (this.focus.dot(this.up) + sy) / this.unit;
    const ix = Math.floor(rx);
    const iy = Math.floor(ry);
    this.offset.set(rx - ix, ry - iy);
    const depth = this.focus.dot(this.fwd);
    this.camera.position
      .copy(this.right)
      .multiplyScalar(ix * this.unit)
      .addScaledVector(this.up, iy * this.unit)
      .addScaledVector(this.fwd, depth - CAM_DIST);
    this.camera.up.copy(this.up);
    this.camera.lookAt(
      this.camera.position.x + this.fwd.x,
      this.camera.position.y + this.fwd.y,
      this.camera.position.z + this.fwd.z,
    );
    this.camera.updateMatrixWorld();
  }

  render(scene: THREE.Scene) {
    const gl = this.gl;
    gl.info.reset();
    if (this.quality === 2) gl.shadowMap.needsUpdate = this.frame++ % 2 === 0;
    this.placeCamera();
    gl.setRenderTarget(this.low);
    gl.render(scene, this.camera);

    this.quad.material = this.blurMat;
    const u = this.blurMat.uniforms;
    u.tex.value = this.low.texture;
    u.cut.value = 0.95;
    u.dir.value.set(1 / this.blurA.width, 0);
    gl.setRenderTarget(this.blurA);
    gl.render(this.quadScene, this.quadCam);
    u.tex.value = this.blurA.texture;
    u.cut.value = 0;
    u.dir.value.set(0, 1 / this.blurA.height);
    gl.setRenderTarget(this.blurB);
    gl.render(this.quadScene, this.quadCam);

    this.quad.material = this.outMat;
    gl.setRenderTarget(null);
    gl.render(this.quadScene, this.quadCam);
  }

  /** World position to CSS pixels, for damage numbers and labels. */
  toScreen(x: number, y: number, z: number): { x: number; y: number } {
    const v = tmp.set(x, y, z).sub(this.focus);
    const k = (this.scale * this.cssW) / this.canvas.width / this.unit;
    return { x: this.cssW / 2 + v.dot(this.right) * k, y: this.cssH / 2 - v.dot(this.up) * k };
  }

  /** CSS pixels to the point on the horizontal plane at `height`. */
  toGround(px: number, py: number, height: number, out: THREE.Vector3): THREE.Vector3 {
    const k = this.unit / ((this.scale * this.cssW) / this.canvas.width);
    const ray = this.raycaster.ray;
    ray.direction.copy(this.fwd);
    ray.origin
      .copy(this.focus)
      .addScaledVector(this.right, (px - this.cssW / 2) * k)
      .addScaledVector(this.up, (this.cssH / 2 - py) * k)
      .addScaledVector(this.fwd, -CAM_DIST);
    this.plane.constant = -height;
    return ray.intersectPlane(this.plane, out) ?? out;
  }
}
const tmp = new THREE.Vector3();
