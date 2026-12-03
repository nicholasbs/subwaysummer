// three.js renderer: pre-painted map layers, y-sorted sprites, light/ambient post pass, additive glow layer, 2D fx overlay.
(function () {
  'use strict';
  const R = (G.R = {});
  let renderer, scene, glowScene, postScene, cam, postCam, rt, postMat;
  let baseMesh, overMesh, glowMesh;
  const texCache = new Map();
  const matCache = new Map();
  R.W = 240; R.H = 400; R.ps = 2;
  R.cam = { x: 0, y: 0 };
  R.sprites = new Set();
  R.lights = []; // {x,y,r,col:[r,g,b],i}
  R.ambient = [1, 1, 1];
  R.fx = { heat: 0, cloud: 0, henge: 0, flash: 0, glow: 0, sat: 1, tint: [1, 1, 1] };
  const MAXL = 16;

  function tex(canvas) {
    let t = texCache.get(canvas);
    if (!t) {
      t = new THREE.CanvasTexture(canvas);
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
      texCache.set(canvas, t);
    }
    return t;
  }
  R.touch = function (canvas) { const t = texCache.get(canvas); if (t) t.needsUpdate = true; };
  function mat(canvas) {
    let m = matCache.get(canvas);
    if (!m) { m = new THREE.MeshBasicMaterial({ map: tex(canvas), transparent: true, alphaTest: 0.5 }); matCache.set(canvas, m); }
    return m;
  }

  R.init = function (canvasEl, fxEl) {
    R.canvas = canvasEl; R.fxCanvas = fxEl; R.fxCtx = fxEl.getContext('2d');
    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: false, alpha: false, powerPreference: 'low-power' });
    renderer.autoClear = false;
    scene = new THREE.Scene(); glowScene = new THREE.Scene(); postScene = new THREE.Scene();
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 100);
    postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const lightsU = [], colsU = [];
    for (let i = 0; i < MAXL; i++) { lightsU.push(new THREE.Vector4()); colsU.push(new THREE.Vector3()); }
    postMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null }, ambient: { value: new THREE.Vector3(1, 1, 1) }, res: { value: new THREE.Vector2(1, 1) },
        lights: { value: lightsU }, lightCol: { value: colsU }, nLights: { value: 0 }, time: { value: 0 },
        heat: { value: 0 }, cloud: { value: 0 }, henge: { value: 0 }, flash: { value: 0 }, camPos: { value: new THREE.Vector2() },
        sat: { value: 1 }, tint: { value: new THREE.Vector3(1, 1, 1) },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `
        precision mediump float;
        varying vec2 vUv; uniform sampler2D tScene; uniform vec3 ambient; uniform vec2 res; uniform vec4 lights[${MAXL}]; uniform vec3 lightCol[${MAXL}];
        uniform int nLights; uniform float time, heat, cloud, henge, flash, sat; uniform vec2 camPos; uniform vec3 tint;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
        void main(){
          vec2 uv = vUv;
          vec2 px = floor(vUv*res);
          if(heat>0.) uv.x += sin(px.y*0.45 + time*4.)*heat/res.x;
          vec3 c = texture2D(tScene, uv).rgb;
          vec3 l = ambient;
          for(int i=0;i<${MAXL};i++){ if(i>=nLights) break;
            float d = distance(px, lights[i].xy); float f = clamp(1.-d/lights[i].z, 0., 1.); f = floor(f*f*7.+.5)/7.;
            l += lightCol[i]*f*lights[i].w; }
          l = min(l, vec3(1.2));
          c *= l;
          if(cloud>0.){ vec2 wp = (camPos + vec2(px.x, -px.y))*0.012 + vec2(time*0.03, time*0.011);
            float n = noise(wp)*0.6 + noise(wp*2.3)*0.4; c *= 1. - cloud*smoothstep(0.52,0.62,n)*0.16; }
          if(henge>0.){ float g = pow(1.-vUv.x, 1.6); float band = 1. - smoothstep(0.0, 0.5, abs(vUv.y-0.5));
            c += vec3(1.0,0.5,0.15)*henge*g*(0.25+0.6*band); }
          float gray = dot(c, vec3(0.3,0.59,0.11)); c = mix(vec3(gray), c, sat) * tint;
          c = mix(c, vec3(1.), flash);
          gl_FragColor = vec4(c, 1.);
        }`,
      depthTest: false, depthWrite: false,
    });
    postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
    R.resize();
    window.addEventListener('resize', R.resize);
    window.addEventListener('orientationchange', () => setTimeout(R.resize, 200));
  };

  R.resize = function () {
    const cssW = window.innerWidth, cssH = window.innerHeight, dpr = window.devicePixelRatio || 1;
    let ps = Math.min(cssW, cssH) / 208;
    ps = Math.max(1, Math.floor(ps * dpr)) / dpr;
    // keep the long side from showing too much world
    while (Math.max(cssW, cssH) / ps > 460) ps += 1 / dpr;
    R.ps = ps;
    R.W = Math.ceil(cssW / ps); R.H = Math.ceil(cssH / ps);
    renderer.setPixelRatio(1);
    renderer.setSize(R.W, R.H, false);
    const st = R.canvas.style; st.width = R.W * ps + 'px'; st.height = R.H * ps + 'px';
    R.fxCanvas.width = R.W; R.fxCanvas.height = R.H;
    R.fxCanvas.style.width = st.width; R.fxCanvas.style.height = st.height;
    if (rt) rt.dispose();
    rt = new THREE.WebGLRenderTarget(R.W, R.H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
    cam.left = -R.W / 2; cam.right = R.W / 2; cam.top = R.H / 2; cam.bottom = -R.H / 2; cam.updateProjectionMatrix();
    postMat.uniforms.res.value.set(R.W, R.H);
    if (R.onResize) R.onResize();
  };

  function layerMesh(canvas, z, opaque) {
    const t = tex(canvas); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(canvas.width, canvas.height),
      opaque ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5 }));
    m.position.set(canvas.width / 2, -canvas.height / 2, z);
    return m;
  }
  R.setMap = function (map) {
    [baseMesh, overMesh].forEach((m) => { if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } });
    if (glowMesh) { glowScene.remove(glowMesh); glowMesh.geometry.dispose(); glowMesh.material.dispose(); }
    // free old map textures
    if (R.map && R.map !== map) [R.map.base, R.map.over, R.map.glow].forEach((c) => { const t = texCache.get(c); if (t) { t.dispose(); texCache.delete(c); } });
    R.map = map;
    baseMesh = layerMesh(map.base, 0, true); scene.add(baseMesh);
    overMesh = layerMesh(map.over, 3, false); scene.add(overMesh);
    const gt = tex(map.glow); gt.needsUpdate = true;
    glowMesh = new THREE.Mesh(new THREE.PlaneGeometry(map.glow.width, map.glow.height),
      new THREE.MeshBasicMaterial({ map: gt, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, opacity: 0 }));
    glowMesh.position.set(map.glow.width / 2, -map.glow.height / 2, 0);
    glowScene.add(glowMesh);
  };
  R.mapDirty = function () { if (R.map) { R.touch(R.map.base); R.touch(R.map.over); R.touch(R.map.glow); } };

  // ---------- sprites ----------
  class Sprite {
    constructor(canvas, fw, fh, opt) {
      opt = opt || {};
      this.canvas = canvas; this.fw = fw || canvas.width; this.fh = fh || canvas.height;
      this.x = 0; this.y = 0; this.oy = opt.oy || 0; this.ox = opt.ox || 0; this.zb = opt.zb || 0; this.flat = !!opt.flat;
      this.col = 0; this.row = 0; this.visible = true; this.alpha = opt.alpha === undefined ? 1 : opt.alpha; this.flip = false; this.lift = 0;
      const g = new THREE.PlaneGeometry(this.fw, this.fh);
      g.translate(0, this.fh / 2, 0);
      let m;
      if (opt.alpha !== undefined || opt.blend) {
        m = new THREE.MeshBasicMaterial({ map: tex(canvas), transparent: true, opacity: this.alpha, depthWrite: false });
        if (opt.blend === 'add') m.blending = THREE.AdditiveBlending;
        this.ownMat = true;
      } else m = mat(canvas);
      this.mesh = new THREE.Mesh(g, m);
      this.glow = !!opt.glow;
      (this.glow ? glowScene : scene).add(this.mesh);
      R.sprites.add(this);
      this._c = -1; this._r = -1; this._f = null;
      this.frame(0, 0);
    }
    frame(col, row) {
      this.col = col; this.row = row === undefined ? this.row : row;
      if (this._c === this.col && this._r === this.row && this._f === this.flip) return this;
      this._c = this.col; this._r = this.row; this._f = this.flip;
      const W = this.canvas.width, H = this.canvas.height;
      let u0 = (this.col * this.fw) / W, u1 = ((this.col + 1) * this.fw) / W;
      const v1 = 1 - (this.row * this.fh) / H, v0 = 1 - ((this.row + 1) * this.fh) / H;
      if (this.flip) { const t = u0; u0 = u1; u1 = t; }
      const uv = this.mesh.geometry.attributes.uv;
      uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);
      uv.needsUpdate = true;
      return this;
    }
    setCanvas(canvas) {
      if (canvas === this.canvas) return;
      this.canvas = canvas;
      if (this.ownMat) { this.mesh.material.map = tex(canvas); this.mesh.material.needsUpdate = true; } else this.mesh.material = mat(canvas);
      this._c = -1; this.frame(this.col, this.row);
    }
    sync() {
      const m = this.mesh;
      m.visible = this.visible;
      if (!this.visible) return;
      if (this.flip !== this._f) this.frame(this.col, this.row);
      const z = this.flat ? 0.5 + this.zb : 1 + G.clamp(this.y / 4096, 0, 0.9) + this.zb;
      m.position.set(Math.round(this.x + this.ox), -Math.round(this.y + this.oy - this.lift), z);
      if (this.ownMat) m.material.opacity = this.alpha;
    }
    remove() {
      (this.glow ? glowScene : scene).remove(this.mesh); this.mesh.geometry.dispose(); if (this.ownMat) this.mesh.material.dispose(); R.sprites.delete(this);
    }
  }
  R.Sprite = Sprite;
  R.clearSprites = function () { Array.from(R.sprites).forEach((s) => s.remove()); };

  R.screenToWorld = function (sx, sy) { return { x: R.cam.x - R.W / 2 + sx / R.ps, y: R.cam.y - R.H / 2 + sy / R.ps }; };
  R.worldToScreen = function (wx, wy) { return { x: (wx - R.cam.x + R.W / 2) * R.ps, y: (wy - R.cam.y + R.H / 2) * R.ps }; };

  let time = 0;
  R.render = function (dt) {
    time += dt;
    const map = R.map;
    if (!map) return;
    // camera clamp
    let cx = R.cam.x, cy = R.cam.y;
    const mw = map.w * 16, mh = map.h * 16;
    cx = mw <= R.W ? mw / 2 : G.clamp(cx, R.W / 2, mw - R.W / 2);
    cy = mh <= R.H ? mh / 2 - (R.camBiasY || 0) : G.clamp(cy, R.H / 2, mh - R.H / 2);
    cx = Math.round(cx); cy = Math.round(cy);
    R.cam.rx = cx; R.cam.ry = cy;
    const ox = (R.W % 2) / 2, oy = (R.H % 2) / 2;
    cam.position.set(cx + ox, -cy - oy, 10);
    R.sprites.forEach((s) => s.sync());
    // lights -> screen px (gl coords: origin bottom-left)
    const u = postMat.uniforms;
    let n = 0;
    const L = R.lights;
    if (L.length > MAXL) L.sort((a, b) => Math.abs(a.x - cx) + Math.abs(a.y - cy) - (Math.abs(b.x - cx) + Math.abs(b.y - cy)));
    for (let i = 0; i < L.length && n < MAXL; i++) {
      const l = L[i];
      const sx = l.x - cx + R.W / 2, sy = R.H / 2 - (l.y - cy);
      if (sx < -l.r || sx > R.W + l.r || sy < -l.r || sy > R.H + l.r) continue;
      u.lights.value[n].set(sx, sy, l.r, l.i === undefined ? 1 : l.i);
      u.lightCol.value[n].set(l.col[0], l.col[1], l.col[2]);
      n++;
    }
    u.nLights.value = n;
    u.ambient.value.set(R.ambient[0], R.ambient[1], R.ambient[2]);
    u.time.value = time; u.heat.value = R.fx.heat; u.cloud.value = R.fx.cloud; u.henge.value = R.fx.henge; u.flash.value = R.fx.flash;
    u.sat.value = R.fx.sat; u.tint.value.set(R.fx.tint[0], R.fx.tint[1], R.fx.tint[2]);
    u.camPos.value.set(cx - R.W / 2, -(cy - R.H / 2) + R.H);
    glowMesh.material.opacity = R.fx.glow;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x17141f, 1); renderer.clear();
    renderer.render(scene, cam);
    renderer.setRenderTarget(null); renderer.clear();
    u.tScene.value = rt.texture;
    renderer.render(postScene, postCam);
    if (R.fx.glow > 0.01 || glowScene.children.length > 1) renderer.render(glowScene, cam);
  };
})();
