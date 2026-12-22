"use strict";

// Shared zero-dependency WebGL optical particle engine for EverOS Voiceprint.
// Provides 3D raymarched fluted volumetric light shafts, true-perspective camera
// with energy-conserving optical DoF & bokeh, 3-strata ambient/foreground depth,
// pointer spring parallax, and a matching 27-deg 3-speaker Voiceprint room.
(function (root) {
  const DEG = Math.PI / 180;
  const TAU = Math.PI * 2;

  function rnd(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        o[c * 4 + r] = s;
      }
    }
    return o;
  }

  function persp(fov, asp, n, f) {
    const tt = 1 / Math.tan(fov / 2);
    const o = new Float32Array(16);
    o[0] = tt / asp;
    o[5] = tt;
    o[10] = (f + n) / (n - f);
    o[11] = -1;
    o[14] = (2 * f * n) / (n - f);
    return o;
  }

  function lookAt(e, c) {
    let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]];
    let l = Math.hypot(...z) || 1;
    z = z.map(v => v / l);
    let x = [z[2], 0, -z[0]];
    l = Math.hypot(...x) || 1;
    x = x.map(v => v / l);
    const y = [
      z[1] * x[2] - z[2] * x[1],
      z[2] * x[0] - z[0] * x[2],
      z[0] * x[1] - z[1] * x[0],
    ];
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]),
      -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]),
      -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]),
      1,
    ]);
  }

  function makeCamera(w, h, aim, dist, yaw, pitch, fov, shiftY = 0) {
    const sy = Math.sin(yaw), cy = Math.cos(yaw);
    const sp = Math.sin(pitch), cp = Math.cos(pitch);
    const aspect = w / Math.max(h, 1);
    const projection = persp(fov, aspect, 0.1, 80);
    projection[9] = shiftY;
    const eye = [
      aim[0] + sy * cp * dist,
      aim[1] + sp * dist,
      aim[2] + cy * cp * dist,
    ];
    let z = [eye[0] - aim[0], eye[1] - aim[1], eye[2] - aim[2]];
    let l = Math.hypot(...z) || 1;
    z = z.map(v => v / l);
    let right = [z[2], 0, -z[0]];
    l = Math.hypot(...right) || 1;
    right = right.map(v => v / l);
    const up = [
      z[1] * right[2] - z[2] * right[1],
      z[2] * right[0] - z[0] * right[2],
      z[0] * right[1] - z[1] * right[0],
    ];
    const fwd = [-z[0], -z[1], -z[2]];
    return {
      eye, right, up, fwd, aspect, shiftY,
      tanHalf: Math.tan(fov / 2),
      vp: mul(projection, lookAt(eye, aim)),
      px: projection[5] * h * 0.5,
    };
  }

  function projectPoint(vp, x, y, z, w, h) {
    const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    if (cw <= 0.001) return null;
    return [
      (1 + (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / cw) * w * 0.5,
      (1 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / cw) * h * 0.5,
      cw,
    ];
  }

  function compileProgram(gl, vsSrc, fsSrc) {
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const err = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        throw new Error(err || "Shader compile error");
      }
      return sh;
    };
    const p = gl.createProgram();
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const err = gl.getProgramInfoLog(p);
      gl.deleteProgram(p);
      throw new Error(err || "Program link error");
    }
    return p;
  }

  /* ---------- Pass 1: 3D Raymarched Fluted Volumetric Light Curtains ---------- */
  const VOL_VS = `
attribute vec2 aQuad;
varying vec2 vUV;
void main(){
  vUV = aQuad * .5 + .5;
  gl_Position = vec4(aQuad, 0., 1.);
}`;

  const VOL_FS = `precision mediump float;
varying vec2 vUV;
uniform vec3 uEye, uRight, uUp, uFwd, uLightTarget;
uniform float uTanHalf, uAspect, uShiftY, uT, uIntensity, uWarmth, uMobile, uScale;
float hash21(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
void main(){
  vec2 ndc = vUV * 2. - 1.;
  vec3 rd = normalize(uFwd + uRight * (ndc.x * uAspect * uTanHalf) + uUp * ((ndc.y + uShiftY) * uTanHalf));
  float sc = max(.5, uScale);

  // Primary fluted diagonal volumetric shaft descending onto active focal target
  vec3 topA = uLightTarget + vec3(-2.55 * sc, 4.9 * sc, -2.15 * sc);
  vec3 botA = uLightTarget + vec3(.14 * sc, -1.15 * sc, .14 * sc);
  vec3 axisA = botA - topA;
  float lenA2 = dot(axisA, axisA);
  vec3 dirA = normalize(axisA);
  vec3 sideA = normalize(cross(dirA, vec3(0., 0., 1.)));
  vec3 depthA = cross(dirA, sideA);

  // Secondary quiet cool-silver rim beam in rear space for architectural depth
  vec3 topB = uLightTarget + vec3(2.3 * sc, 5.1 * sc, -2.95 * sc);
  vec3 botB = uLightTarget + vec3(-.25 * sc, -1.0 * sc, -.35 * sc);
  vec3 axisB = botB - topB;
  float lenB2 = dot(axisB, axisB);
  vec3 dirB = normalize(axisB);
  vec3 sideB = normalize(cross(dirB, vec3(0., 0., 1.)));

  float jitter = (hash21(gl_FragCoord.xy) - .5) * .76;
  float warmAcc = 0., coolAcc = 0.;
  int steps = uMobile > .5 ? 10 : 18;
  float stepLen = (uMobile > .5 ? 1.18 : .68) * sc;

  for (int i = 0; i < 18; i++){
    if (i >= steps) break;
    float t = (1.65 * sc) + (float(i) + jitter) * stepLen;
    vec3 p = uEye + rd * t;
    float py = (p.y - (uLightTarget.y - 1.1 * sc)) / sc;
    float vEnv = smoothstep(-.35, 1.0, py) * smoothstep(6.2, 1.8, py);
    if (vEnv > .001){
      float hA = clamp(dot(p - topA, axisA) / lenA2, 0., 1.);
      vec3 perpA = p - (topA + axisA * hA);
      float dA = length(perpA);
      float rA = mix(.38 * sc, 2.25 * sc, hA);
      float coneA = pow(smoothstep(rA, 0., dA), 1.5);
      float uS = dot(perpA, sideA) / sc;
      float uD = dot(perpA, depthA) / sc;
      float flute1 = .46 + .54 * pow(.5 + .5 * sin(uS * 3.4 + uD * 1.4 + uT * .28), 2.2);
      float flute2 = .58 + .42 * pow(.5 + .5 * cos(uS * 5.8 - uD * 2.1 - uT * .19), 2.0);
      warmAcc += coneA * flute1 * flute2 * vEnv;

      float hB = clamp(dot(p - topB, axisB) / lenB2, 0., 1.);
      vec3 perpB = p - (topB + axisB * hB);
      float dB = length(perpB);
      float rB = mix(.55 * sc, 3.15 * sc, hB);
      float coneB = pow(smoothstep(rB, 0., dB), 1.4);
      float fluteB = .52 + .48 * pow(.5 + .5 * sin(dot(perpB, sideB) / sc * 2.4 - uT * .18), 1.8);
      coolAcc += coneB * fluteB * vEnv;
    }
  }
  float norm = uMobile > .5 ? .060 : .042;
  vec3 warmHue = mix(vec3(.68, .72, .80), vec3(.96, .87, .71), uWarmth);
  vec3 warmCol = warmHue * warmAcc * norm * (.88 + .60 * uIntensity);
  vec3 coolCol = vec3(.50, .58, .72) * coolAcc * norm * .58;
  vec3 col = coolCol + warmCol;
  // Feather seamlessly into deep obsidian around edges
  float vFade = smoothstep(.02, .24, vUV.y) * smoothstep(1.02, .80, vUV.y);
  float hFade = smoothstep(0., .12, vUV.x) * smoothstep(1., .86, vUV.x);
  col *= vFade * hFade;
  float lum = max(col.r, max(col.g, col.b));
  gl_FragColor = vec4(col, min(.90, lum * 2.0));
}`;

  /* ---------- Pass 2 (Device): 3-Strata Optical-DoF Device Point Cloud ---------- */
  const DEV_VS = `
attribute vec3 aPos;
attribute vec4 aMeta; // x=kind(0:subject, 1:floor, 2:dust, 3:bokeh), y=light, z=warm, w=size
attribute vec4 aSeed; // x=seed, y=driftSpeed, z=extra1, w=extra2
uniform mat4 uVP;
uniform vec3 uEye, uLightTarget;
uniform float uT, uPx, uFocusDist, uActive, uScatter, uSweep, uPower, uCalm;
varying vec4 vCol;
varying float vBlur;
void main(){
  float kind = aMeta.x, light = aMeta.y, warm = aMeta.z, size = aMeta.w;
  float seed = aSeed.x;
  vec3 p = aPos;

  vec3 silver = vec3(.78, .81, .85);
  vec3 slate  = vec3(.54, .58, .66);
  vec3 gold   = vec3(.97, .88, .71);
  vec3 bright = vec3(.99, .93, .81);
  vec3 col = silver;
  float a = .4;
  float dofGain = 0.;

  if (kind < .5) {
    // Hero 3D device subject with subtle wave assembly, audio pulse & specular glint
    float sc = uScatter;
    if (sc > .001) {
      float wave = sc * sc * (1. + .22 * p.x);
      p += vec3(wave * (aSeed.y - .5) * 1.15, wave * (aSeed.z - .5) * .95, wave * (aSeed.w - .5) * .9);
    }
    float assemble = sc > .001 ? max(0., 1. - abs(aPos.x + 6. * sc - 3.) / .62) : 0.;
    float audioWave = uPower * max(0., 1. - abs(aPos.x - uSweep) / .65);
    float dTarget = length(aPos - uLightTarget);
    float nearFocus = smoothstep(2.2, .15, dTarget);
    float glint = pow(max(0., sin(seed * 137. + uT * 1.35)), 11.);
    p += .004 * uCalm * vec3(sin(uT + seed * 37.), sin(uT * 1.2 + seed * 59.), cos(uT * .9 + seed * 83.));

    float warmMix = clamp(warm * uActive + assemble * .62 + audioWave * .75, 0., 1.);
    vec3 baseCol = mix(slate, silver, .38 + .62 * uActive);
    col = mix(baseCol, mix(gold, bright, nearFocus * .35 + audioWave * .35), warmMix);
    col *= min(1.22, .80 + .34 * nearFocus + .28 * glint + .24 * audioWave);

    a = clamp(light * (.70 + .22 * nearFocus + .38 * assemble + .55 * audioWave), 0., 1.) * (1. - sc * .68);
    size *= 1. + .16 * warmMix + .14 * audioWave;
    // Tack-sharp around focus target; gentle cinema falloff on far chassis/temples
    dofGain = mix(.11, .02, warm * uActive);
  } else if (kind < 1.5) {
    // Acoustic concentric floor grid with gentle ripple under focal target
    float d = length(p.xz - uLightTarget.xz);
    float energy = .18 + uPower * .95;
    float rip = uActive * energy * .055 * sin(d * 5.8 - uT * 4.8) * exp(-d * .55);
    float pool = uActive * exp(-d * d * .65);
    p.y += rip;
    float rDist = length(p.xz);
    col = mix(vec3(.50, .54, .60), gold, clamp(abs(rip) * 9. + pool * .72, 0., 1.));
    a = (light + abs(rip) * 5.5 + pool * .30) * (1. - smoothstep(2.4, 5.2, rDist));
    dofGain = .085;
  } else if (kind < 2.5) {
    // Deep volumetric dust catching the diagonal light shaft
    float drift = uT * .13 * aSeed.y + aSeed.z;
    p += uCalm * vec3(cos(drift) * .18, sin(drift * .65 + seed * 9.) * .14, sin(drift) * .18);
    float dBeam = length(p.xz - (uLightTarget.xz - vec2(.8, .9)));
    float inCone = smoothstep(3.8, .4, dBeam);
    float tw = .70 + .30 * sin(uT * .9 + seed * 42.);
    col = mix(vec3(.50, .56, .66), mix(silver, gold, uActive), clamp(inCone * .68 + .15 * aSeed.w, 0., 1.));
    a = (.08 + .14 * aSeed.w + inCone * .22) * tw;
    dofGain = .24;
  } else {
    // Peripheral silky Gaussian foreground bokeh orbs
    float drift = uT * .16 * aSeed.y + aSeed.z;
    p += uCalm * vec3(cos(drift) * .22, sin(drift * .7 + seed * 11.) * .16, sin(drift) * .18);
    float dBeam = length(p.xz - uLightTarget.xz);
    float inCone = smoothstep(4.6, .9, dBeam);
    float tw = .76 + .24 * sin(uT * .8 + seed * 37.);
    col = mix(vec3(.55, .60, .70), mix(silver, gold, uActive), clamp(inCone * .66 + .20 * aSeed.w, 0., 1.));
    a = (.22 + .24 * aSeed.w + inCone * .22) * tw;
    dofGain = .50;
  }

  gl_Position = uVP * vec4(p, 1.);
  float camDist = length(uEye - p);
  float distOff = abs(camDist - uFocusDist);
  float coc = 0.;
  if (kind > 2.5) {
    coc = clamp(max(0., (uFocusDist - camDist) - .45) * dofGain, .32, 1.);
  } else if (kind < .5) {
    coc = clamp(max(0., distOff - .75) * dofGain, 0., .24);
  } else {
    coc = clamp(max(0., distOff - .80) * dofGain, 0., .78);
  }

  float basePx = max(1., size * uPx / max(.4, gl_Position.w));
  float bokehAdd = coc * (uPx * (kind > 2.5 ? .042 : (kind < .5 ? .012 : .024)));
  float finalPx = clamp(basePx + bokehAdd, 1., uPx * .062);
  float energyPow = kind < .5 ? 1.55 : .88;
  float energy = mix(1., pow(basePx / max(1., finalPx), energyPow), smoothstep(.04, .32, coc));

  gl_PointSize = finalPx;
  vCol = vec4(col, a * energy);
  vBlur = clamp(coc * 1.25, 0., 1.);
}`;

  const PT_FS = `precision mediump float;
varying vec4 vCol;
varying float vBlur;
void main(){
  vec2 d = gl_PointCoord - .5;
  float r2 = dot(d, d);
  if (r2 > .25) discard;
  float sharp = 1. - smoothstep(.03, .24, r2);
  float bokeh = exp(-r2 * 11.5) * .62 + pow(1. - r2 * 4., 2.2) * .38;
  float shape = mix(sharp, bokeh, vBlur);
  float alpha = vCol.a * shape;
  gl_FragColor = vec4(vCol.rgb * alpha, alpha);
}`;

  function buildEnvironmentClouds(floorY) {
    const r = rnd(4099);
    const pos = [], meta = [], seed = [];
    const push = (p, kind, light, warm, size, s1, s2, s3, s4) => {
      pos.push(p[0], p[1], p[2]);
      meta.push(kind, light, warm, size);
      seed.push(s1, s2, s3, s4);
    };
    // Concentric acoustic floor rings
    for (let rad = 0.45; rad <= 4.7; rad += 0.24) {
      const n = Math.floor((TAU * rad) / 0.11);
      for (let i = 0; i < n; i++) {
        const a = ((i + r() * 0.25) / n) * TAU;
        push([Math.cos(a) * rad, floorY, Math.sin(a) * rad], 1, 0.15 + r() * 0.10, 0, 0.015 + r() * 0.008, r(), 0, 0, 0);
      }
    }
    // Deep background volumetric dust
    for (let i = 0; i < 420; i++) {
      const a = r() * TAU;
      const rad = 2.4 + Math.sqrt(r()) * 5.8;
      const y = floorY - 0.4 + r() * 5.6;
      push([Math.cos(a) * rad, y, Math.sin(a) * rad - 0.6], 2, 0.14, 0, 0.014 + r() * 0.018, r(), 0.4 + r() * 0.8, r() * TAU, r());
    }
    const bgCount = pos.length / 3;
    // Peripheral foreground Gaussian bokeh orbs (never cluttering center subject)
    for (let i = 0; i < 30; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (2.6 + r() * 2.8);
      const y = floorY + 0.2 + r() * 3.6;
      const z = 2.1 + r() * 2.4;
      push([x, y, z], 3, 0.20, 0, 0.032 + r() * 0.028, r(), 0.35 + r() * 0.65, r() * TAU, r());
    }
    return {
      pos: new Float32Array(pos),
      meta: new Float32Array(meta),
      seed: new Float32Array(seed),
      bgCount,
      fgCount: pos.length / 3 - bgCount,
    };
  }

  /* ---------- Device Optical Stage Controller ---------- */
  function createDeviceStage(canvas) {
    const gl = canvas.getContext("webgl", {antialias: false, alpha: true, premultipliedAlpha: true});
    if (!gl) return null;

    let volPr, ptPr;
    try {
      volPr = compileProgram(gl, VOL_VS, VOL_FS);
      ptPr = compileProgram(gl, DEV_VS, PT_FS);
    } catch {
      return null;
    }

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const makeBuf = () => gl.createBuffer();
    const envBufs = {pos: makeBuf(), meta: makeBuf(), seed: makeBuf()};
    const devBufs = {pos: makeBuf(), meta: makeBuf(), seed: makeBuf()};
    let envCounts = {bgCount: 0, fgCount: 0};
    let devCount = 0;
    let lastFloorY = null;

    const VU = n => gl.getUniformLocation(volPr, n);
    const vu = {
      eye: VU("uEye"), right: VU("uRight"), up: VU("uUp"), fwd: VU("uFwd"),
      lightTarget: VU("uLightTarget"), tanHalf: VU("uTanHalf"), aspect: VU("uAspect"),
      shiftY: VU("uShiftY"), t: VU("uT"), intensity: VU("uIntensity"),
      warmth: VU("uWarmth"), mobile: VU("uMobile"), scale: VU("uScale"),
    };
    const volQuadLoc = gl.getAttribLocation(volPr, "aQuad");

    const PU = n => gl.getUniformLocation(ptPr, n);
    const pu = {
      vp: PU("uVP"), eye: PU("uEye"), lightTarget: PU("uLightTarget"),
      t: PU("uT"), px: PU("uPx"), focusDist: PU("uFocusDist"),
      active: PU("uActive"), scatter: PU("uScatter"), sweep: PU("uSweep"),
      power: PU("uPower"), calm: PU("uCalm"),
    };
    const ptLoc = {
      pos: gl.getAttribLocation(ptPr, "aPos"),
      meta: gl.getAttribLocation(ptPr, "aMeta"),
      seed: gl.getAttribLocation(ptPr, "aSeed"),
    };

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    function setEnvironment(floorY) {
      if (lastFloorY === floorY) return;
      lastFloorY = floorY;
      const env = buildEnvironmentClouds(floorY);
      envCounts = {bgCount: env.bgCount, fgCount: env.fgCount};
      gl.bindBuffer(gl.ARRAY_BUFFER, envBufs.pos);
      gl.bufferData(gl.ARRAY_BUFFER, env.pos, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, envBufs.meta);
      gl.bufferData(gl.ARRAY_BUFFER, env.meta, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, envBufs.seed);
      gl.bufferData(gl.ARRAY_BUFFER, env.seed, gl.STATIC_DRAW);
    }

    function uploadCloud(points, floorY = 0) {
      setEnvironment(floorY);
      const n = points.length;
      const pos = new Float32Array(n * 3);
      const meta = new Float32Array(n * 4);
      const seed = new Float32Array(n * 4);
      const r = rnd(9187);
      for (let i = 0; i < n; i++) {
        const pt = points[i];
        pos[i * 3] = pt.x;
        pos[i * 3 + 1] = pt.y;
        pos[i * 3 + 2] = pt.z;
        meta[i * 4] = 0;
        meta[i * 4 + 1] = pt.light;
        meta[i * 4 + 2] = pt.warm ? 1 : 0;
        meta[i * 4 + 3] = 0.0155 * pt.size;
        seed[i * 4] = r();
        seed[i * 4 + 1] = r();
        seed[i * 4 + 2] = r();
        seed[i * 4 + 3] = r();
      }
      devCount = n;
      gl.bindBuffer(gl.ARRAY_BUFFER, devBufs.pos);
      gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, devBufs.meta);
      gl.bufferData(gl.ARRAY_BUFFER, meta, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, devBufs.seed);
      gl.bufferData(gl.ARRAY_BUFFER, seed, gl.DYNAMIC_DRAW);
    }

    function bindAttribs(bufs) {
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs.pos);
      gl.enableVertexAttribArray(ptLoc.pos);
      gl.vertexAttribPointer(ptLoc.pos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs.meta);
      gl.enableVertexAttribArray(ptLoc.meta);
      gl.vertexAttribPointer(ptLoc.meta, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs.seed);
      gl.enableVertexAttribArray(ptLoc.seed);
      gl.vertexAttribPointer(ptLoc.seed, 4, gl.FLOAT, false, 0, 0);
    }

    function render(params) {
      const w = canvas.width, h = canvas.height;
      if (!w || !h || !devCount) return null;
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const fov = params.fov ?? 39 * DEG;
      const cam = makeCamera(w, h, params.aim, params.dist, params.yaw, params.pitch, fov, params.shiftY ?? 0);
      const mobile = window.innerWidth <= 720 ? 1 : 0;
      const lt = params.lightTarget || params.aim;
      const active = params.active ? 1 : 0;

      // Pass 1: Volumetric light curtains
      gl.useProgram(volPr);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(volQuadLoc);
      gl.vertexAttribPointer(volQuadLoc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform3fv(vu.eye, cam.eye);
      gl.uniform3fv(vu.right, cam.right);
      gl.uniform3fv(vu.up, cam.up);
      gl.uniform3fv(vu.fwd, cam.fwd);
      gl.uniform3fv(vu.lightTarget, lt);
      gl.uniform1f(vu.tanHalf, cam.tanHalf);
      gl.uniform1f(vu.aspect, cam.aspect);
      gl.uniform1f(vu.shiftY, cam.shiftY);
      gl.uniform1f(vu.t, params.time);
      gl.uniform1f(vu.intensity, active ? (0.95 + 0.50 * (params.power || 0)) : 0.28);
      gl.uniform1f(vu.warmth, active);
      gl.uniform1f(vu.mobile, mobile);
      gl.uniform1f(vu.scale, params.volScale ?? 0.96);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // Pass 2: 3-Strata Optical-DoF point cloud (bg floor+dust -> device -> fg bokeh)
      const focusDist = Math.hypot(cam.eye[0] - lt[0], cam.eye[1] - lt[1], cam.eye[2] - lt[2]);
      gl.useProgram(ptPr);
      gl.uniformMatrix4fv(pu.vp, false, cam.vp);
      gl.uniform3fv(pu.eye, cam.eye);
      gl.uniform3fv(pu.lightTarget, lt);
      gl.uniform1f(pu.t, params.time);
      gl.uniform1f(pu.px, cam.px);
      gl.uniform1f(pu.focusDist, focusDist);
      gl.uniform1f(pu.active, active);
      gl.uniform1f(pu.scatter, params.scatter || 0);
      gl.uniform1f(pu.sweep, params.sweep || 0);
      gl.uniform1f(pu.power, params.power || 0);
      gl.uniform1f(pu.calm, params.calm ?? 1);

      bindAttribs(envBufs);
      gl.drawArrays(gl.POINTS, 0, envCounts.bgCount);

      bindAttribs(devBufs);
      gl.drawArrays(gl.POINTS, 0, devCount);

      bindAttribs(envBufs);
      gl.drawArrays(gl.POINTS, envCounts.bgCount, envCounts.fgCount);
      return cam;
    }

    return {uploadCloud, render, projectPoint};
  }

  /* ---------- 27-deg Volumetric Optical-DoF 3-Speaker Voiceprint Room ---------- */
  const ROOM_ANGLES = [212, 270, 328].map(d => d * DEG);
  const ROOM_R = 2.38;
  const ROOM_FIG = 1.24;
  const ROOM_CENTERS = ROOM_ANGLES.map(a => [Math.cos(a) * ROOM_R, 0, Math.sin(a) * ROOM_R]);
  const ROOM_HOME_PITCH = 27 * DEG;
  const ROOM_FOV = 50 * DEG;

  const ROOM_VS = `
attribute vec3 aPos, aFrom, aNormal;
attribute vec4 aMeta;
uniform mat4 uVP;
uniform float uT, uPx, uLevel, uCore, uCalm, uFocusDist;
uniform vec3 uCenter[3], uEye, uLightTarget;
uniform float uAct[3], uBeam[3], uIso[3], uGuestMode;
varying vec4 vCol;
varying float vBlur;
void main(){
  float kind = aMeta.x, seed = aMeta.z, size = aMeta.w;
  vec3 p = aPos, c = vec3(0.);
  float act = 0., beam = 0., iso = 0.;
  for (int i = 0; i < 3; i++){
    if (abs(aMeta.y - float(i)) < .5){
      act = uAct[i]; beam = uBeam[i]; iso = uIso[i]; c = uCenter[i];
    }
  }
  vec3 silver = vec3(.78,.80,.83), slate = vec3(.52,.56,.64);
  vec3 gold = vec3(.96,.88,.73), recallTint = vec3(.98,.92,.80), warnCol = vec3(.90,.62,.52);
  vec3 activeCol = mix(gold, warnCol, uGuestMode);
  vec3 col = mix(mix(silver, slate, iso * .55), activeCol, act);
  float a = .3, dofGain = 0.;

  if (kind < .5){
    vec3 l = aPos - c;
    float wave = sin(uT * 6.2 - l.y * 7. + seed) * act * (.16 + uLevel);
    p.xz += normalize(l.xz + vec2(.0001)) * wave * .024;
    p += .0042 * uCalm * vec3(sin(uT + seed * 41.), sin(uT * 1.3 + seed * 73.), cos(uT * .9 + seed * 97.));
    vec3 n = normalize(aNormal), view = normalize(uEye - aPos);
    float facing = dot(n, view);
    float key = max(0., dot(n, vec3(-.62, .76, .22)));
    float rim = 1. - smoothstep(.02, .50, abs(facing));
    float glint = pow(max(0., sin(seed * 127. + uT * 1.2)), 10.);
    float light = .48 + .42 * key + (.34 + .26 * act) * rim + .32 * glint;
    col *= min(1.16, light) * mix(.84, 1.09, act);
    a = mix(.62, .98, act) * mix(1., .54, iso) * mix(.38, 1., smoothstep(-.55,.1,facing));
    size *= 1. + .11 * act;
    dofGain = (1. - act) * .085;
  } else if (kind < 1.5){
    float y = 0., pool = 0., energy = .22 + uLevel * .95;
    for (int i = 0; i < 3; i++){
      float d = distance(aPos.xz, uCenter[i].xz);
      y += uAct[i] * energy * .072 * sin(d * 8.4 - uT * 5.4) * exp(-d * .72);
      pool += uAct[i] * exp(-d * d * 1.15);
    }
    float d0 = length(aPos.xz);
    y += uCore * energy * .060 * sin(d0 * 8.4 + uT * 6.0) * exp(-d0 * .62);
    pool += uCore * .62 * exp(-d0 * d0 * 1.7);
    p.y += y;
    float base = seed > .8 ? .25 : .14;
    a = (base + abs(y) * 7.5 + pool * .40) * (1. - smoothstep(2.6, 7.0, d0));
    col = mix(vec3(.50,.53,.59), activeCol, clamp(abs(y) * 10. + pool * .75, 0., 1.));
    dofGain = .075;
  } else if (kind < 2.5){
    a = .36 + act * .62;
    size *= 1. + .20 * act;
    dofGain = (1. - act) * .06;
  } else if (kind < 3.5){
    float isHeart = step(.9, seed);
    col = mix(silver, isHeart > .5 ? recallTint : gold, clamp(uCore * .85 + isHeart * .32, 0., 1.));
    a = .19 + .18 * seed + .18 * aPos.y + .28 * uCore + isHeart * .14 * (.35 + uCore);
    p.y += .018 * sin(uT * 3.0 + seed * 30.) * (.25 + uCore);
    p.xz *= 1. + .12 * uCore * (.30 + uLevel);
    size *= 1. + isHeart * .18 * uCore;
  } else if (kind < 4.5){
    float s1 = fract(uT * .72), s2 = fract(uT * .72 + .5);
    float h1 = 1.18 - s1 * 1.36, h2 = 1.18 - s2 * 1.36;
    float p1 = smoothstep(-.05, .02, seed - h1) * (1. - smoothstep(.02, .30, seed - h1));
    float p2 = smoothstep(-.05, .02, seed - h2) * (1. - smoothstep(.02, .30, seed - h2));
    float pulse = max(p1, p2);
    float laneW = aFrom.x;
    col = mix(gold, recallTint, .65 + .35 * pulse);
    a = (.06 + beam * (.34 + .66 * pulse)) * laneW * mix(1., .28, iso);
    size *= 1. + .40 * pulse * beam * laneW;
  } else if (kind < 5.5){
    a = (.22 + .42 * act) * mix(1., .42, iso) * (1. - smoothstep(.05, .58, distance(c.xz, p.xz)));
  } else if (kind < 6.5){
    float phase = fract(uT * .56 + seed);
    float u = 1. - phase;
    float dist = mix(.68, 1.72, u);
    float ang = aFrom.z;
    float halfW = mix(.36, .22, u);
    float bow = -(1. - ang * ang) * .11;
    vec2 fwd = aFrom.xy, right = vec2(-fwd.y, fwd.x);
    vec2 xz = aPos.xz + fwd * (dist + bow) + right * (ang * halfW);
    p = vec3(xz.x, aPos.y, xz.y);
    float edge = max(0., cos(ang * 1.48));
    float env = smoothstep(0., .15, phase) * (1. - smoothstep(.76, 1., phase));
    col = mix(gold, recallTint, .65 + .35 * edge);
    a = beam * env * (.12 + .88 * edge * edge);
    size *= .76 + .56 * edge;
  } else if (kind < 7.5){
    float drift = uT * .14 * aFrom.y + aFrom.x;
    p += uCalm * vec3(cos(drift) * .20, sin(drift * .65 + seed * 9.) * .15, sin(drift) * .18);
    float dBeam = length(p.xz - (uLightTarget.xz - vec2(1.0, 1.1)));
    float inCone = smoothstep(4.2, .5, dBeam);
    float tw = .70 + .30 * sin(uT * .95 + seed * 42.);
    col = mix(vec3(.50,.56,.66), activeCol, clamp(inCone * (.56 + .30 * uCore) + .14 * aFrom.z, 0., 1.));
    a = (.08 + .14 * aFrom.z + inCone * (.22 + .16 * uCore)) * tw * (1. - smoothstep(5.0, 11.5, length(p.xz)));
    dofGain = .24;
  } else {
    float drift = uT * .17 * aFrom.y + aFrom.x;
    p += uCalm * vec3(cos(drift) * .26, sin(drift * .72 + seed * 11.) * .18, sin(drift) * .20);
    float dBeam = length(p.xz - uLightTarget.xz);
    float inCone = smoothstep(5.2, 1.0, dBeam);
    float tw = .76 + .24 * sin(uT * .82 + seed * 37.);
    col = mix(vec3(.56,.61,.70), activeCol, clamp(inCone * .68 + .22 * aFrom.z, 0., 1.));
    a = (.20 + .22 * aFrom.z + inCone * .20) * tw;
    dofGain = .52;
  }

  gl_Position = uVP * vec4(p, 1.);
  float camDist = length(uEye - p);
  float distOff = abs(camDist - uFocusDist);
  float coc = 0.;
  if (kind > 7.5) coc = clamp(max(0., (uFocusDist - camDist) - .55) * dofGain, .30, 1.);
  else if (kind < .5) coc = clamp(max(0., distOff - .65) * dofGain, 0., .22);
  else if (dofGain > .001) coc = clamp(max(0., distOff - .85) * dofGain, 0., .80);

  float basePx = max(1., size * uPx / max(.4, gl_Position.w));
  float bokehAdd = coc * (uPx * (kind > 7.5 ? .044 : (kind < .5 ? .012 : .026)));
  float finalPx = clamp(basePx + bokehAdd, 1., uPx * .066);
  float energyPow = kind < .5 ? 1.65 : .88;
  float energy = mix(1., pow(basePx / max(1., finalPx), energyPow), smoothstep(.04, .32, coc));

  gl_PointSize = finalPx;
  vCol = vec4(col, a * energy);
  vBlur = clamp(coc * 1.25, 0., 1.);
}`;

  function buildRoomParticles() {
    const pos = [], from = [], meta = [], normals = [], layers = [];
    const push = (p, f, kind, slot, seed, size, normal = [0, 1, 0]) => {
      pos.push(...p);
      from.push(...f);
      meta.push(kind, slot, seed, size);
      normals.push(...normal);
    };
    const r = rnd(19);
    // Floor concentric rings
    for (let rad = 0.56; rad < 5.4; rad += 0.22) {
      const n = Math.floor((TAU * rad) / 0.088);
      for (let i = 0; i < n; i++) {
        const a = ((i + r() * 0.25) / n) * TAU;
        const p = [Math.cos(a) * rad, 0, Math.sin(a) * rad];
        push(p, p, 1, 9, r(), 0.015 + r() * 0.011);
      }
    }
    // Deep volumetric dust
    for (let i = 0; i < 650; i++) {
      const a = r() * TAU;
      const rad = 2.6 + Math.sqrt(r()) * 7.6;
      const y = -0.3 + r() * 6.4;
      push([Math.cos(a) * rad, y, Math.sin(a) * rad - 0.8], [r() * TAU, 0.35 + r() * 0.85, r()], 7, 9, r(), 0.015 + r() * 0.020);
    }
    const groundCount = pos.length / 3;

    // 3 sculptural speakers
    for (let s = 0; s < 3; s++) {
      const sr = rnd(1200 + s * 91);
      const c = ROOM_CENTERS[s];
      const yaw = Math.atan2(-c[0], -c[2]);
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const start = pos.length / 3;

      for (let i = 0; i < 128; i++) {
        const a = (i / 128) * TAU;
        const p = [c[0] + Math.cos(a) * 0.64, 0.012, c[2] + Math.sin(a) * 0.64];
        push(p, p, 2, s, i / 128, 0.018);
      }
      // 3-strand straight floor optical conduit
      const dist = Math.hypot(c[0], c[2]);
      const rx = -c[2] / dist, rz = c[0] / dist;
      for (const lane of [-1, 0, 1]) {
        const off = lane * 0.052;
        const laneW = lane === 0 ? 1.0 : 0.42;
        for (let i = 0; i < 42; i++) {
          const t = 0.25 + (i / 41) * 0.49;
          const px = c[0] * (1 - t) + rx * off;
          const pz = c[2] * (1 - t) + rz * off;
          push([px, 0.018, pz], [laneW, 0, 0], 4, s, i / 41, lane === 0 ? 0.019 : 0.012);
        }
      }
      // 4 planar acoustic wavefront crescents gliding flat on floor
      const fwdX = -c[0] / dist, fwdZ = -c[2] / dist;
      for (let w = 0; w < 4; w++) {
        for (let i = 0; i < 24; i++) {
          const ang = (i / 23) * 2 - 1;
          push([c[0], 0.024, c[2]], [fwdX, fwdZ, ang], 6, s, w / 4, 0.018);
        }
      }
      // Foot sand
      for (let i = 0; i < 360; i++) {
        const a = sr() * TAU, rad = 0.56 * Math.sqrt(sr());
        const p = [c[0] + Math.cos(a) * rad, 0.004, c[2] + Math.sin(a) * rad];
        push(p, p, 5, s, sr(), 0.008 + sr() * 0.011);
      }
      const rot = ([x, y, z]) => [x * cy + z * sy, y, -x * sy + z * cy];
      const add = (pt, norm) => {
        const [x, y, z] = rot(pt);
        push([c[0] + x * ROOM_FIG, y * ROOM_FIG, c[2] + z * ROOM_FIG], [c[0], 0.01, c[2]], 0, s, sr(), 0.010 + sr() * 0.014, rot(norm));
      };
      const loft = (sections, side = 1) => {
        for (let j = 1; j < sections.length; j++) {
          const [y, rx0, rz0, x, z] = sections[j - 1];
          const [y1, rx1, rz1, x1, z1] = sections[j];
          const dy = y1 - y, dx = rx1 - rx0, dz = rz1 - rz0;
          const n = Math.ceil(16500 * (rx0 + rz0 + rx1 + rz1) * 0.25 * Math.hypot(dy, dx, dz));
          for (let i = 0; i < n; i++) {
            const t = sr(), a = sr() * TAU, u = Math.cos(a), v = Math.sin(a);
            const width = rx0 + dx * t, depth = rz0 + dz * t, grain = (sr() - 0.5) * 0.012;
            const nx = u / width, nz = v / depth;
            const ny = -(nx * (x1 - x + dx * u) + nz * (z1 - z + dz * v)) / dy;
            add([side * (x + (x1 - x) * t + (width + grain) * u), y + dy * t, z + (z1 - z) * t + (depth + grain) * v], [side * nx, ny, nz]);
          }
        }
      };
      loft([
        [0.76,0.11,0.062,0,0], [0.84,0.17,0.115,0,-0.01], [0.97,0.145,0.10,0,0],
        [1.13,0.17,0.115,0,0], [1.26,0.208,0.132,0,0], [1.355,0.224,0.103,0,-0.008],
        [1.39,0.16,0.093,0,0], [1.43,0.07,0.072,0,0.012], [1.50,0.06,0.066,0,0.022],
      ]);
      loft([
        [1.465,0.04,0.055,0,0.058], [1.515,0.086,0.106,0,0.036], [1.62,0.108,0.128,0,0.022],
        [1.69,0.092,0.109,0,0.018], [1.727,0.056,0.066,0,0.016], [1.74,0.006,0.006,0,0.015],
      ]);
      for (const m of [-1, 1]) {
        const step = m * 0.052;
        loft([
          [0.68,0.018,0.025,0.248,0.08], [0.75,0.03,0.049,0.247,0.07], [0.82,0.031,0.036,0.255,0.056],
          [0.97,0.05,0.056,0.267,0.012], [1.04,0.044,0.052,0.267,-0.015], [1.19,0.056,0.067,0.248,-0.015],
          [1.31,0.065,0.08,0.22,-0.01], [1.365,0.032,0.048,0.206,-0.008],
        ], m);
        loft([
          [0.007,0.057,0.122,0.122,0.064 + step], [0.046,0.054,0.114,0.122,0.06 + step],
          [0.098,0.037,0.045,0.12,step], [0.285,0.06,0.07,0.114,step - 0.018],
          [0.44,0.057,0.063,0.11,0.025 + step * 0.6], [0.61,0.074,0.089,0.104,0.01 + step * 0.32],
          [0.815,0.085,0.10,0.089,-0.008],
        ], m);
      }
      layers.push({center: c, slot: s, start, count: pos.length / 3 - start});
    }

    // EverOS Core pedestal
    const coreStart = pos.length / 3;
    for (let i = 0; i < 1100; i++) {
      const a = r() * TAU, h = i < 900 ? r() : 1, rr = 0.25 * (1 - h * 0.34);
      const p = [Math.cos(a) * rr, 0.02 + h * 0.54, Math.sin(a) * rr];
      push(p, p, 3, 9, r(), 0.010 + r() * 0.008);
    }
    layers.push({center: [0, 0, 0], slot: -1, start: coreStart, count: pos.length / 3 - coreStart});

    // Peripheral foreground Gaussian bokeh orbs
    const fgStart = pos.length / 3;
    for (let i = 0; i < 40; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (3.1 + r() * 3.4);
      const y = 0.3 + r() * 3.8;
      const z = 1.9 + r() * 3.4;
      push([x, y, z], [r() * TAU, 0.35 + r() * 0.70, r()], 8, 9, r(), 0.036 + r() * 0.030);
    }
    return {
      pos: new Float32Array(pos),
      from: new Float32Array(from),
      meta: new Float32Array(meta),
      normals: new Float32Array(normals),
      groundCount,
      layers,
      fgStart,
      fgCount: pos.length / 3 - fgStart,
    };
  }

  function createRoomStage(canvas, labelsBox, options = {}) {
    const gl = canvas.getContext("webgl", {antialias: false, alpha: true, premultipliedAlpha: true});
    if (!gl) return null;
    let volPr, ptPr;
    try {
      volPr = compileProgram(gl, VOL_VS, VOL_FS);
      ptPr = compileProgram(gl, ROOM_VS, PT_FS);
    } catch {
      return null;
    }

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const volQuadLoc = gl.getAttribLocation(volPr, "aQuad");
    const VU = n => gl.getUniformLocation(volPr, n);
    const vu = {
      eye: VU("uEye"), right: VU("uRight"), up: VU("uUp"), fwd: VU("uFwd"),
      lightTarget: VU("uLightTarget"), tanHalf: VU("uTanHalf"), aspect: VU("uAspect"),
      shiftY: VU("uShiftY"), t: VU("uT"), intensity: VU("uIntensity"),
      warmth: VU("uWarmth"), mobile: VU("uMobile"), scale: VU("uScale"),
    };

    const P = buildRoomParticles();
    const makeBuf = (name, data, size) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return {buf, size, loc: gl.getAttribLocation(ptPr, name)};
    };
    const attribs = [
      makeBuf("aPos", P.pos, 3),
      makeBuf("aFrom", P.from, 3),
      makeBuf("aMeta", P.meta, 4),
      makeBuf("aNormal", P.normals, 3),
    ];
    const PU = n => gl.getUniformLocation(ptPr, n);
    gl.useProgram(ptPr);
    gl.uniform3fv(PU("uCenter"), new Float32Array(ROOM_CENTERS.flat()));
    const pu = {
      vp: PU("uVP"), eye: PU("uEye"), t: PU("uT"), px: PU("uPx"),
      level: PU("uLevel"), core: PU("uCore"), calm: PU("uCalm"),
      focusDist: PU("uFocusDist"), lightTarget: PU("uLightTarget"),
      act: PU("uAct"), beam: PU("uBeam"), iso: PU("uIso"), guestMode: PU("uGuestMode"),
    };

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const state = {
      yaw: 0, pitch: ROOM_HOME_PITCH, ptrYaw: 0, ptrPitch: 0,
      targetPtrYaw: 0, targetPtrPitch: 0, drag: null,
      act: new Float32Array(3), beam: new Float32Array(3), iso: new Float32Array(3),
      core: 0.3, level: 0, guestMode: 0,
      activeSlot: 0, matched: true, replying: false,
      lightPos: [...ROOM_CENTERS[0]],
      paused: true, raf: 0, lastT: 0,
    };

    // Build clickable speaker labels + EVEROS CORE label
    labelsBox.replaceChildren();
    const speakerLabels = [0, 1, 2].map(i => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "room-lab";
      el.dataset.slot = String(i);
      const b = document.createElement("b");
      const sub = document.createElement("span");
      el.append(b, sub);
      el.onclick = () => options.onSelect?.(i);
      labelsBox.append(el);
      return {el, b, sub};
    });
    const coreEl = document.createElement("div");
    coreEl.className = "room-lab core";
    const coreB = document.createElement("b");
    coreB.textContent = "EVEROS CORE";
    const coreSub = document.createElement("span");
    coreEl.append(coreB, coreSub);
    labelsBox.append(coreEl);

    const onPointerMove = e => {
      if (state.drag || e.pointerType === "touch") return;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      state.targetPtrYaw = -nx * 4.5 * DEG;
      state.targetPtrPitch = ny * 2.0 * DEG;
    };
    window.addEventListener("pointermove", onPointerMove);

    canvas.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      state.drag = {x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = e => {
      if (!e.isPrimary || !state.drag) return;
      state.yaw = state.drag.yaw - (e.clientX - state.drag.x) * 0.006;
      state.pitch = Math.max(16 * DEG, Math.min(68 * DEG, state.drag.pitch + (e.clientY - state.drag.y) * 0.004));
    };
    canvas.onlostpointercapture = () => { state.drag = null; };
    canvas.ondblclick = () => { state.yaw = 0; state.pitch = ROOM_HOME_PITCH; };
    canvas.onkeydown = e => {
      if (e.key === "Home") { state.yaw = 0; state.pitch = ROOM_HOME_PITCH; }
      else if (e.key === "ArrowRight") state.yaw += 0.16;
      else if (e.key === "ArrowLeft") state.yaw -= 0.16;
      else return;
      e.preventDefault();
    };

    function setSpeakers(items, coreStatus) {
      items.forEach((item, i) => {
        speakerLabels[i].b.textContent = item.name;
        speakerLabels[i].sub.textContent = item.sub;
        speakerLabels[i].el.classList.toggle("active", i === state.activeSlot);
        speakerLabels[i].el.classList.toggle("miss", i === state.activeSlot && !state.matched);
      });
      coreSub.textContent = coreStatus;
      coreEl.classList.toggle("miss", !state.matched);
    }

    function setState({activeSlot, matched, replying}) {
      if (activeSlot != null) state.activeSlot = activeSlot;
      if (matched != null) state.matched = matched;
      if (replying != null) state.replying = replying;
    }

    function frame(now) {
      if (state.paused) return;
      state.raf = requestAnimationFrame(frame);
      if (!state.drag && now - state.lastT < 24) return;
      const dt = Math.min(0.05, (now - state.lastT) / 1000 || 0.016);
      state.lastT = now;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (!cw || !ch) return;
      const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const ease = (cur, tgt, rate) => reduce.matches ? tgt : cur + (tgt - cur) * Math.min(1, dt * rate);
      state.ptrYaw = ease(state.ptrYaw, state.targetPtrYaw, 4.2);
      state.ptrPitch = ease(state.ptrPitch, state.targetPtrPitch, 4.2);
      state.guestMode = ease(state.guestMode, state.matched ? 0 : 1, 5.5);
      state.core = ease(state.core, state.matched ? (state.replying ? 0.92 : 0.56) : 0.12, 4.8);
      state.level = ease(state.level, state.replying ? 0.65 : 0.14, 6.0);

      for (let i = 0; i < 3; i++) {
        const isAct = i === state.activeSlot;
        state.act[i] = ease(state.act[i], isAct ? 1 : 0, 5.5);
        state.beam[i] = ease(state.beam[i], isAct && state.matched ? 1 : 0, 5.0);
        state.iso[i] = ease(state.iso[i], !isAct ? 1 : 0, 4.5);
      }
      const targetCenter = ROOM_CENTERS[state.activeSlot] || ROOM_CENTERS[0];
      for (let k = 0; k < 3; k++) {
        state.lightPos[k] = ease(state.lightPos[k], targetCenter[k], 4.2);
      }

      const aspect = w / Math.max(h, 1);
      const mobile = window.innerWidth <= 720 ? 1 : 0;
      const dist = mobile ? Math.max(7.6, 8.0 / Math.max(0.85, aspect)) : Math.max(7.8, 8.8 / Math.min(1.55, aspect));
      const aim = [0, 0.92, -0.78];
      const yaw = state.yaw + state.ptrYaw + (reduce.matches ? 0 : Math.sin(now * 0.00035) * 0.03);
      const pitch = Math.max(16 * DEG, Math.min(68 * DEG, state.pitch + state.ptrPitch));
      const cam = makeCamera(w, h, aim, dist, yaw, pitch, ROOM_FOV, -0.05);
      const lt = [state.lightPos[0], 1.15, state.lightPos[2]];

      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // Pass 1: Volumetric light
      gl.useProgram(volPr);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(volQuadLoc);
      gl.vertexAttribPointer(volQuadLoc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform3fv(vu.eye, cam.eye);
      gl.uniform3fv(vu.right, cam.right);
      gl.uniform3fv(vu.up, cam.up);
      gl.uniform3fv(vu.fwd, cam.fwd);
      gl.uniform3fv(vu.lightTarget, lt);
      gl.uniform1f(vu.tanHalf, cam.tanHalf);
      gl.uniform1f(vu.aspect, cam.aspect);
      gl.uniform1f(vu.shiftY, cam.shiftY);
      gl.uniform1f(vu.t, now * 0.001);
      gl.uniform1f(vu.intensity, state.core);
      gl.uniform1f(vu.warmth, 1 - state.guestMode * 0.8);
      gl.uniform1f(vu.mobile, mobile);
      gl.uniform1f(vu.scale, 1.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // Pass 2: 3-Strata room particles
      gl.useProgram(ptPr);
      for (const a of attribs) {
        gl.bindBuffer(gl.ARRAY_BUFFER, a.buf);
        gl.enableVertexAttribArray(a.loc);
        gl.vertexAttribPointer(a.loc, a.size, gl.FLOAT, false, 0, 0);
      }
      const focusDist = Math.hypot(cam.eye[0] - lt[0], cam.eye[1] - lt[1], cam.eye[2] - lt[2]);
      gl.uniformMatrix4fv(pu.vp, false, cam.vp);
      gl.uniform3fv(pu.eye, cam.eye);
      gl.uniform3fv(pu.lightTarget, lt);
      gl.uniform1f(pu.t, now * 0.001);
      gl.uniform1f(pu.px, cam.px);
      gl.uniform1f(pu.level, state.level);
      gl.uniform1f(pu.core, state.core);
      gl.uniform1f(pu.calm, reduce.matches ? 0 : 1);
      gl.uniform1f(pu.focusDist, focusDist);
      gl.uniform1fv(pu.act, state.act);
      gl.uniform1fv(pu.beam, state.beam);
      gl.uniform1fv(pu.iso, state.iso);
      gl.uniform1f(pu.guestMode, state.guestMode);

      gl.drawArrays(gl.POINTS, 0, P.groundCount);
      const order = P.layers.slice().sort((a, b) => {
        const da = Math.hypot(a.center[0] - cam.eye[0], a.center[2] - cam.eye[2]);
        const db = Math.hypot(b.center[0] - cam.eye[0], b.center[2] - cam.eye[2]);
        return db - da;
      });
      for (const layer of order) gl.drawArrays(gl.POINTS, layer.start, layer.count);
      gl.drawArrays(gl.POINTS, P.fgStart, P.fgCount);

      // Sync projected floating speaker & core labels
      for (let i = 0; i < 3; i++) {
        const c = ROOM_CENTERS[i];
        const pt = projectPoint(cam.vp, c[0], 2.26, c[2], cw, ch);
        if (pt) {
          speakerLabels[i].el.style.transform = `translate(${pt[0].toFixed(1)}px, ${pt[1].toFixed(1)}px) translate(-50%, -100%)`;
        }
      }
      const corePt = projectPoint(cam.vp, 0, -0.05, 0.32, cw, ch);
      if (corePt) {
        coreEl.style.transform = `translate(${corePt[0].toFixed(1)}px, ${corePt[1].toFixed(1)}px) translate(-50%, 6px)`;
      }
    }

    return {
      ok: true,
      setSpeakers,
      setState,
      start() {
        if (!state.paused) return;
        state.paused = false;
        state.lastT = 0;
        state.raf = requestAnimationFrame(frame);
      },
      pause() {
        state.paused = true;
        cancelAnimationFrame(state.raf);
      },
      resetCamera() {
        state.yaw = 0;
        state.pitch = ROOM_HOME_PITCH;
      },
    };
  }

  const api = {createDeviceStage, createRoomStage, projectPoint, makeCamera};
  if (typeof module === "object") module.exports = api;
  else root.OpticalStage = api;
})(globalThis);
