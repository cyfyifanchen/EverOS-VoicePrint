/* ---------- 3D particle room ---------- */
const DEG = Math.PI / 180;
const SLOT_ANGLES = [214, 326, 270, 159, 21].map(d => d * DEG), SLOT_R = 2.28, FIG = 1.22;
const CENTERS = SLOT_ANGLES.map(a => [Math.cos(a) * SLOT_R, 0, Math.sin(a) * SLOT_R]);
const HOME_PITCH = 28 * DEG, FOV = 52 * DEG;
const G = {form: new Float32Array(5), act: new Float32Array(5), hear: 0, level: 0, yaw: 0, pitch: HOME_PITCH, drift: 0, drag: null, ok: false, vp: null};
function rnd(seed){ let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function buildParticles(){
  const pos = [], from = [], meta = [], normals = [], layers = [];
  const push = (p, f, kind, slot, seed, size, normal = [0, 1, 0]) => {
    pos.push(...p); from.push(...f); meta.push(kind, slot, seed, size); normals.push(...normal);
  };
  // Draw the floor first, then the figures and hub from back to front.
  const r = rnd(7);
  for (let rad = .55; rad < 4.5; rad += .2){
    const n = Math.floor(6.2832 * rad / .084);
    for (let i = 0; i < n; i++){
      const a = (i + r() * .3) / n * 6.2832, p = [Math.cos(a) * rad, 0, Math.sin(a) * rad];
      push(p, p, 1, 9, r(), .016 + r() * .012);
    }
  }
  const groundCount = pos.length / 3;
  for (let s = 0; s < 5; s++){
    const r = rnd(1000 + s * 77), c = CENTERS[s];
    const yaw = Math.atan2(-c[0], -c[2] - (c[2] > 0 ? 1.36 : 0));
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const start = pos.length / 3;
    for (let i = 0; i < 124; i++){
      const a = i / 124 * 6.2832, p = [c[0] + Math.cos(a) * .62, .012, c[2] + Math.sin(a) * .62];
      push(p, p, 2, s, i / 124, .019);
    }
    for (let i = 0; i < 42; i++){
      const t = .28 + i / 42 * .61, p = [c[0] * (1 - t), .015, c[2] * (1 - t)];
      push(p, p, 4, s, i / 42, .019);
    }
    // Anchor a layer of grains to the ground around each figure's feet.
    for (let i = 0; i < 510; i++){
      const a = r() * 6.2832, radius = .56 * Math.sqrt(r());
      const p = [c[0] + Math.cos(a) * radius, .004, c[2] + Math.sin(a) * radius];
      push(p, p, 5, s, r(), .008 + r() * .012);
    }
    const rotate = ([x, y, z]) => [x * cy + z * sy, y, -x * sy + z * cy];
    const add = (point, normal) => {
      const [x, y, z] = rotate(point), a = r() * 6.2832, d = Math.sqrt(r()) * .82;
      push([c[0] + x * FIG, y * FIG, c[2] + z * FIG], [c[0] + Math.cos(a) * d, .01, c[2] + Math.sin(a) * d],
        0, s, r(), .01 + r() * .015, rotate(normal));
    };
    // Each layer specifies height, horizontal and depth radii, then x and z offsets.
    // Sample along slopes between sections for smooth silhouettes and continuous side lighting.
    const loft = (sections, side = 1) => {
      for (let j = 1; j < sections.length; j++){
        const [y, rx, rz, x, z] = sections[j - 1], [y1, rx1, rz1, x1, z1] = sections[j];
        const dy = y1 - y, dx = rx1 - rx, dz = rz1 - rz;
        const n = Math.ceil(20400 * (rx + rz + rx1 + rz1) * .25 * Math.hypot(dy, dx, dz));
        for (let i = 0; i < n; i++){
          const t = r(), a = r() * 6.2832, u = Math.cos(a), v = Math.sin(a);
          const width = rx + dx * t, depth = rz + dz * t, grain = (r() - .5) * .013;
          const nx = u / width, nz = v / depth;
          const ny = -(nx * (x1 - x + dx * u) + nz * (z1 - z + dz * v)) / dy;
          add([side * (x + (x1 - x) * t + (width + grain) * u), y + dy * t, z + (z1 - z) * t + (depth + grain) * v],
            [side * nx, ny, nz]);
        }
      }
    };
    loft([
      [.76,.11,.062,0,0], [.84,.17,.115,0,-.01], [.97,.145,.10,0,0],
      [1.13,.17,.115,0,0], [1.26,.208,.132,0,0], [1.355,.224,.103,0,-.008],
      [1.39,.16,.093,0,0], [1.43,.07,.072,0,.012], [1.5,.06,.066,0,.022]
    ]);
    loft([
      [1.465,.04,.055,0,.058], [1.515,.086,.106,0,.036], [1.62,.108,.128,0,.022],
      [1.69,.092,.109,0,.018], [1.727,.056,.066,0,.016], [1.74,.006,.006,0,.015]
    ]);
    for (const m of [-1, 1]){
      const step = m * (c[2] > 0 ? -.052 : .052);
      loft([
        [.68,.018,.025,.248,.08], [.75,.03,.049,.247,.07], [.82,.031,.036,.255,.056],
        [.97,.05,.056,.267,.012], [1.04,.044,.052,.267,-.015], [1.19,.056,.067,.248,-.015],
        [1.31,.065,.08,.22,-.01], [1.365,.032,.048,.206,-.008]
      ], m);
      loft([
        [.007,.057,.122,.122,.064+step], [.046,.054,.114,.122,.06+step],
        [.098,.037,.045,.12,step], [.285,.06,.07,.114,step-.018],
        [.44,.057,.063,.11,.025+step*.6], [.61,.074,.089,.104,.01+step*.32],
        [.815,.085,.10,.089,-.008]
      ], m);
    }
    layers.push({center: c, slot: s, start, count: pos.length / 3 - start});
  }
  // Central hub
  const start = pos.length / 3;
  for (let i = 0; i < 1050; i++){
    const a = r() * 6.2832, h = i < 860 ? r() : 1, rr = .22 * (1 - h * .35);
    const p = [Math.cos(a) * rr, .02 + h * .46, Math.sin(a) * rr];
    push(p, p, 3, 9, r(), .01 + r() * .008);
  }
  layers.push({center:[0,0,0], slot:-1, start, count:pos.length / 3 - start});
  return {pos: new Float32Array(pos), from: new Float32Array(from), meta: new Float32Array(meta), normals: new Float32Array(normals), groundCount, layers};
}
const VS = `
attribute vec3 aPos, aFrom, aNormal; attribute vec4 aMeta;
uniform mat4 uVP; uniform float uT, uPx, uLevel, uHear, uCalm;
uniform vec3 uCenter[5], uEye; uniform float uForm[5]; uniform float uAct[5];
varying vec4 vCol;
void main(){
  float kind = aMeta.x, seed = aMeta.z, size = aMeta.w;
  vec3 p = aPos, c = vec3(0.); float a = .3, form = 1., act = 0.;
  for (int i = 0; i < 5; i++){ if (abs(aMeta.y - float(i)) < .5){ form = uForm[i]; act = uAct[i]; c = uCenter[i]; } }
  vec3 silver = vec3(.78,.79,.79), gold = vec3(.94,.85,.71);
  vec3 col = mix(silver, gold, act);
  if (kind < .5){
    if (form <= 0.) {
      gl_Position = vec4(2., 2., 2., 1.);
      gl_PointSize = 1.;
      vCol = vec4(0.);
      return;
    }
    float h = clamp(aPos.y / 2.15, 0., 1.);
    float delay = h * .46 + seed * .14;
    float k = smoothstep(delay, delay + .4, form);
    p = mix(aFrom, aPos, k);
    vec2 offset = aFrom.xz - c.xz;
    p.xz += vec2(-offset.y, offset.x) * k * (1. - k) * .8;
    vec3 l = aPos - c;
    float wave = sin(uT * 6. - l.y * 7. + seed) * act * uLevel;
    p.xz += normalize(l.xz + vec2(.0001)) * wave * .024 * k;
    p += .006 * uCalm * vec3(sin(uT + seed * 41.), sin(uT * 1.3 + seed * 73.), cos(uT * .9 + seed * 97.));
    // Side and rim lighting add depth. Fade the grains on the far side.
    vec3 n = normalize(aNormal), view = normalize(uEye - aPos);
    float facing = dot(n, view);
    float key = max(0., dot(n, vec3(-.65, .74, .18)));
    float rim = 1. - smoothstep(.02, .48, abs(facing));
    float glint = pow(max(0., sin(seed * 127. + uT * 1.2)), 10.);
    float light = .49 + .4 * key + .34 * rim + .3 * glint;
    col *= min(1.04, light) * mix(.85, 1., act);
    a = mix(.68, .96, act) * mix(.37, 1., smoothstep(-.55,.1,facing));
    a *= (.2 + .8 * k) * smoothstep(0., .18, form);
    size *= 1. + .08 * act;
  } else if (kind < 1.5){
    float y = 0.;
    for (int i = 0; i < 5; i++){ float d = distance(aPos.xz, uCenter[i].xz); y += uAct[i] * uLevel * .08 * sin(d * 8. - uT * 6.) * exp(-d * .7); }
    float d0 = length(aPos.xz);
    y += uHear * uLevel * .06 * sin(d0 * 8. - uT * 6.) * exp(-d0 * .6);
    p.y += y;
    a = (.26 + abs(y) * 7.) * (1. - smoothstep(2.6, 4.6, d0));
    col = mix(vec3(.51,.52,.53), gold, min(1., abs(y) * 12.));
  } else if (kind < 2.5){
    a = .035 + .32 * form + act * .52;
  } else if (kind < 3.5){
    col = mix(silver, gold, uHear);
    a = .22 + .26 * seed + .22 * aPos.y + .25 * uHear;
    p.y += .022 * sin(uT * 3. + seed * 30.) * (.2 + uHear);
    p.xz *= 1. + .2 * uHear * uLevel;
  } else if (kind < 4.5){
    float pulse = 1. - smoothstep(0., .24, abs(seed - (fract(uT * .65) * 1.5 - .25)));
    a = act * (.24 + .65 * pulse);
  } else {
    a = form * (.22 + .3 * act) * (1. - smoothstep(.05, .56, distance(c.xz, p.xz)));
  }
  gl_Position = uVP * vec4(p, 1.);
  gl_PointSize = max(1., size * uPx / gl_Position.w);
  vCol = vec4(col, a);
}`;
const FS = `precision mediump float; varying vec4 vCol;
void main(){
  vec2 d = gl_PointCoord - .5;
  float alpha = vCol.a * (1. - smoothstep(.035, .25, dot(d, d)));
  gl_FragColor = vec4(vCol.rgb * alpha, alpha);
}`;
function mul(a, b){ const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++){ let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
function persp(fov, asp, n, f){ const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
function lookAt(e, c){ let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]]; let l = Math.hypot(...z); z = z.map(v => v / l); let x = [z[2], 0, -z[0]]; l = Math.hypot(...x); x = x.map(v => v / l);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]); }
function showRoomFallback(){
  G.ok = false;
  $("#gl").hidden = true;
  $("#labels").hidden = true;
  $("#empty3d").textContent = "3D view unavailable. Voice matches and memories are still available below.";
  $("#empty3d").hidden = false;
}
function initGL(){
  const cv = $("#gl"), gl = cv.getContext("webgl", {antialias: false, alpha: false});
  if (!gl) return showRoomFallback();
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const P = buildParticles();
  const bind = (name, data, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const loc = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); };
  bind("aPos", P.pos, 3); bind("aFrom", P.from, 3); bind("aMeta", P.meta, 4); bind("aNormal", P.normals, 3);
  const U = n => gl.getUniformLocation(pr, n);
  gl.uniform3fv(U("uCenter"), new Float32Array(CENTERS.flat()));
  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0.052, 0.056, 0.064, 1);
  Object.assign(G, {ok: true, gl, layers: P.layers, groundCount: P.groundCount, u: {vp: U("uVP"), eye: U("uEye"), t: U("uT"), px: U("uPx"), level: U("uLevel"), hear: U("uHear"), calm: U("uCalm"), form: U("uForm"), act: U("uAct")}});
  cv.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    G.drag = {x: e.clientX, y: e.clientY, yaw: G.yaw, pitch: G.pitch};
    cv.setPointerCapture(e.pointerId);
    cv.classList.add("drag");
  });
  cv.addEventListener("pointermove", e => {
    if (!e.isPrimary || !G.drag) return;
    G.yaw = G.drag.yaw - (e.clientX - G.drag.x) * .006;
    G.pitch = Math.max(12 * DEG, Math.min(77 * DEG, G.drag.pitch + (e.clientY - G.drag.y) * .004));
  });
  cv.addEventListener("lostpointercapture", () => { G.drag = null; cv.classList.remove("drag"); });
  cv.addEventListener("dblclick", () => { G.yaw = 0; G.pitch = HOME_PITCH; G.drift = 0; });
}
// Orbit the figures. Lens shift reduces wide-angle lean near the frame edges.
function roomCamera(w, h, yaw, pitch){
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const shift = Math.min(pitch * .72, (Math.PI / 2 - pitch) * .45);
  const lens = pitch - shift, sl = Math.sin(lens), cl = Math.cos(lens), cs = Math.cos(shift);
  const target = 1.05, projection = persp(FOV, w / h, .1, 60);
  projection[9] = -projection[5] * Math.tan(shift);
  // Keep each visible figure in frame throughout the orbit.
  const base = G.compact ? 3.75 : 4.95, front = Math.max(G.form[3], G.form[4]);
  // The side-by-side view has no microphone controls. Center the visible seats.
  const offset = G.compact ? .25 * (1 - front) * Math.max(0, Math.cos(yaw)) : 0;
  projection[9] += offset;
  let dist = base;
  const bottom = G.compact ? .78 : w <= 900 ? Math.max(.29, 1 - 330 / h) : Math.min(.64, 1 - 200 / h);
  for (let i = 0; i < CENTERS.length; i++){
    if (!G.form[i]) continue;
    const [x,,z] = CENTERS[i];
    // Reserve space for the automatic orbit to avoid zooming in and out.
    const side = x * Math.cos(G.yaw) - z * Math.sin(G.yaw);
    const depth = x * Math.sin(G.yaw) + z * Math.cos(G.yaw);
    for (const y of [-target, 1.98 * FIG - target]){
      const v = y * cp - depth * sp;
      const vertical = projection[5] * Math.abs(v) / (cs * (v > 0 ? .82 + offset : bottom - offset));
      const horizontal = projection[0] * (Math.abs(side) + .65) / .95;
      const fit = (Math.max(vertical, horizontal) + y * sl + depth * cl) / cs;
      dist = Math.max(dist, base + (fit - base) * G.form[i]);
    }
  }
  dist = Math.max(dist, base + .66 * front);
  const eye = [sy * cp * dist, target + sp * dist, cy * cp * dist];
  const aim = [eye[0] - sy * cl, eye[1] - sl, eye[2] - cy * cl];
  return {eye, vp: mul(projection, lookAt(eye, aim)), px: projection[5] * h * .5};
}
function placeLabels(vp, px, w, h){
  const items = labelNodes.map(node => {
    const slot = +node.dataset.slot, [x,,z] = CENTERS[slot], y = 1.98 * FIG;
    const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    const left = (1 + (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / cw) * w / 2;
    const top = (1 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / cw) * h / 2;
    const foot = (1 - (vp[1] * x + vp[9] * z + vp[13]) / (cw - vp[7] * y)) * h / 2;
    return {node, slot, left, top, foot, scale: px / cw, half: node.offsetWidth / 2};
  });
  // Move labels aside on overlap, prioritizing the active speaker.
  const occupied = [];
  items.sort((a,b) => G.act[b.slot] - G.act[a.slot]);
  for (const item of items){
    const {node, left, top, scale, half} = item;
    const offset = .38 * scale + half;
    const options = [left, left - offset, left + offset].map(x => Math.min(w - half - 8, Math.max(half + 8, x)));
    const free = options.find(x =>
      !occupied.some(b => Math.abs(x - b.x) < half + b.half + 5 && Math.abs(top - b.top) < 25) &&
      !items.some(b => b !== item && top > b.top + .24 * b.scale && top < b.foot + 20 && Math.abs(x - b.left) < half + b.scale * .31)
    );
    const x = free ?? options[0];
    node.style.visibility = free == null && G.act[item.slot] < .4 ? "hidden" : "visible";
    node.style.transform = `translate(${x.toFixed(1)}px,${top.toFixed(1)}px) translate(-50%,-100%)`;
    if (node.style.visibility === "visible") occupied.push({x, top, half});
  }
}
let lastT = 0;
function frame(now){
  if (!G.ok || G.paused) return;
  G.animation = requestAnimationFrame(frame);
  if (!G.drag && !hearing && now - lastT < 32) return;
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
  const ease = (cur, tgt, rate) => reduce ? tgt : cur + (tgt - cur) * Math.min(1, dt * rate);
  const recent = G.showSelection || G.replying || (spokeAt > 0 && now - spokeAt < 3600);
  const activeId = hearing ? liveSpeaker : (recent ? lastLit : null);
  for (let i = 0; i < 5; i++){
    const id = slots[i];
    if (reduce) G.form[i] = id ? 1 : 0;
    else G.form[i] = id ? Math.min(1, G.form[i] + dt / 1.6) : Math.max(0, G.form[i] - dt / 0.9);
    const on = id && activeId === id;
    G.act[i] = ease(G.act[i], on ? (G.replying ? .55 : 1) : 0, on ? 7 : 2.2);
  }
  // Use a gentle pulse at the hub to indicate playback. Only input uses mic levels.
  const level = G.replying ? .46 + .2 * Math.sin(now * .013) : hearing ? micLevel : 0;
  G.hear = ease(G.hear, hearing || G.replying ? 1 : 0, 6);
  G.level = ease(G.level, reduce ? 0 : level, 10);
  for (let i = 0; i < labelNodes.length; i++){ const d = labelNodes[i]; d.classList.toggle("lit", G.act[+d.dataset.slot] > 0.4); }
  const gl = G.gl, cv = gl.canvas, dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)){ cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT);
  if (!reduce && !G.drag) G.drift += dt;
  const yaw = G.yaw + Math.sin(G.drift / 11) * .045;
  const {eye, vp, px} = roomCamera(w, h, yaw, G.pitch);
  G.vp = vp;
  gl.uniformMatrix4fv(G.u.vp, false, vp); gl.uniform3fv(G.u.eye, eye);
  gl.uniform1f(G.u.t, reduce ? 0 : now / 1000); gl.uniform1f(G.u.px, px * dpr);
  gl.uniform1f(G.u.level, G.level); gl.uniform1f(G.u.hear, G.hear); gl.uniform1f(G.u.calm, reduce ? 0 : 1);
  gl.uniform1fv(G.u.form, G.form); gl.uniform1fv(G.u.act, G.act);
  gl.drawArrays(gl.POINTS, 0, G.groundCount);
  for (const layer of G.layers) layer.depth = layer.center[0] * eye[0] + layer.center[2] * eye[2];
  G.layers.sort((a, b) => a.depth - b.depth);
  for (const layer of G.layers){
    if (layer.slot >= 0 && G.form[layer.slot] === 0) continue;
    gl.drawArrays(gl.POINTS, layer.start, layer.count);
  }
  placeLabels(vp, px, w, h);
}
