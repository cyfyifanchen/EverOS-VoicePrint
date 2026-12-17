"use strict";

/* ---------- Localized strings & scenario fixtures ---------- */
const I18N = {
  zh: {
    langBtn: "EN",
    stepSpeak: "说话 · 声纹识别",
    stepStore: "存入 EverOS",
    stepRecall: "按 ID 检索",
    stepReply: "吐出回答",
    navDevices: "四设备演示 ↗",
    navHandoff: "发布交接 ↗",
    modeRemember: "记住 Remember",
    modeAsk: "提问 Ask",
    btnAuto: "自动演示",
    btnVoiceOn: "语音播报",
    btnVoiceOff: "静音",
    btnReset: "重置",
    replay: "重听",
    coreReady: "READY",
    coreStoring: id => "WRITE → " + id,
    coreSearching: id => "SEARCH · " + id,
    coreRecalled: id => "RECALL ← " + id,
    vaultEmpty: "暂无记忆",
    vaultWriting: "写入中…",
    vaultReading: "检索中…",
    vaultRecalled: "已召回",
    vaultMiss: "未命中",
    vaultIsolated: "已隔离",
    vaultStored: n => n + " 条记忆",
    phRemember: name => `替 ${name} 说一句偏好或信息…`,
    phAsk: name => `替 ${name} 问一个问题…`,
    sendRemember: "写入记忆",
    sendAsk: "提问召回",
    askSame: "问：我平时喝什么？",
    askAll: "问：我记了什么？",
    replyPrefix: "你之前说过：",
    replyMiss: (name, id) => `EverOS 中还没有 ${name}（${id}）关于这个问题的记忆。`,
    replyTagHit: id => `EVEROS · ${id}`,
    replyTagMiss: id => `NO MATCH · ${id}`,
    matchScore: (score, id) => `声纹 ${score} → user_id: ${id}`,
    dragHint: "拖动旋转视角 · 双击复位 · 点击人物切换说话人",
    speakers: [
      {
        id: "001", name: "林月", enName: "Lin Yue",
        presetsRemember: ["我喜欢喝热拿铁，不要加糖。", "我周末一般去公园跑步。", "我对花生过敏。"],
        presetsAsk: ["我平时喝什么？", "我周末喜欢干什么？"]
      },
      {
        id: "002", name: "周言", enName: "Zhou Yan",
        presetsRemember: ["我一般喝冰美式，少冰。", "我下周三飞东京出差。", "开会时我习惯用 Markdown 记要点。"],
        presetsAsk: ["我平时喝什么？", "我下周去哪儿？"]
      },
      {
        id: "003", name: "小满", enName: "Xiaoman",
        presetsRemember: ["我晚上只喝热乌龙茶。", "我偏好深色极简界面。", "我每天早上七点起床。"],
        presetsAsk: ["我平时喝什么？", "我喜欢什么界面风格？"]
      }
    ],
    script: [
      {mode: "remember", slot: 0, text: "我喜欢喝热拿铁，不要加糖。", tag: "热拿铁 · 不加糖"},
      {mode: "remember", slot: 1, text: "我一般喝冰美式，少冰。", tag: "冰美式 · 少冰"},
      {mode: "remember", slot: 2, text: "我晚上只喝热乌龙茶。", tag: "热乌龙茶 · 晚间"},
      {mode: "ask", slot: 0, text: "我平时喝什么？"},
      {mode: "ask", slot: 1, text: "我平时喝什么？"},
      {mode: "ask", slot: 2, text: "我平时喝什么？"}
    ]
  },
  en: {
    langBtn: "中文",
    stepSpeak: "Speak · Voiceprint",
    stepStore: "Save to EverOS",
    stepRecall: "Search by ID",
    stepReply: "Spoken reply",
    navDevices: "Device demos ↗",
    navHandoff: "Project handoff ↗",
    modeRemember: "Remember",
    modeAsk: "Ask",
    btnAuto: "Auto flow",
    btnVoiceOn: "Voice on",
    btnVoiceOff: "Muted",
    btnReset: "Reset",
    replay: "Replay",
    coreReady: "READY",
    coreStoring: id => "WRITE → " + id,
    coreSearching: id => "SEARCH · " + id,
    coreRecalled: id => "RECALL ← " + id,
    vaultEmpty: "No memories yet",
    vaultWriting: "Writing…",
    vaultReading: "Searching…",
    vaultRecalled: "Recalled",
    vaultMiss: "No match",
    vaultIsolated: "Isolated",
    vaultStored: n => n + (n === 1 ? " memory" : " memories"),
    phRemember: name => `Say something as ${name}…`,
    phAsk: name => `Ask a question as ${name}…`,
    sendRemember: "Remember",
    sendAsk: "Ask",
    askSame: "Ask: What do I usually drink?",
    askAll: "Ask: What do you remember?",
    replyPrefix: "You told me: ",
    replyMiss: (name, id) => `No matching EverOS memory for ${name} (${id}) yet.`,
    replyTagHit: id => `EVEROS · ${id}`,
    replyTagMiss: id => `NO MATCH · ${id}`,
    matchScore: (score, id) => `Voiceprint ${score} → user_id: ${id}`,
    dragHint: "Drag to orbit · Double-click to reset · Click any figure to speak",
    speakers: [
      {
        id: "001", name: "Lin Yue", enName: "Lin Yue",
        presetsRemember: ["I like hot lattes without sugar.", "I usually go running on weekends.", "I am allergic to peanuts."],
        presetsAsk: ["What do I usually drink?", "What do I do on weekends?"]
      },
      {
        id: "002", name: "Zhou Yan", enName: "Zhou Yan",
        presetsRemember: ["I drink iced Americano with light ice.", "I fly to Tokyo next Wednesday.", "I keep meeting notes in Markdown."],
        presetsAsk: ["What do I usually drink?", "Where am I flying next week?"]
      },
      {
        id: "003", name: "Xiaoman", enName: "Xiaoman",
        presetsRemember: ["I only drink hot oolong tea at night.", "I prefer dark minimal interfaces.", "I wake up at 7 AM every day."],
        presetsAsk: ["What do I usually drink?", "What UI style do I prefer?"]
      }
    ],
    script: [
      {mode: "remember", slot: 0, text: "I like hot lattes without sugar.", tag: "Hot latte · no sugar"},
      {mode: "remember", slot: 1, text: "I drink iced Americano with light ice.", tag: "Iced Americano · light ice"},
      {mode: "remember", slot: 2, text: "I only drink hot oolong tea at night.", tag: "Hot oolong tea · evening"},
      {mode: "ask", slot: 0, text: "What do I usually drink?"},
      {mode: "ask", slot: 1, text: "What do I usually drink?"},
      {mode: "ask", slot: 2, text: "What do I usually drink?"}
    ]
  }
};

const $ = s => document.querySelector(s);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

let lang = "zh";
let mode = "remember";
let selectedSlot = 0;
let autoPlaying = !reduce;
let voiceEnabled = false;
let lastReply = null;
let turnToken = 0;
let autoTimer = null;
let scriptIndex = 0;
let jsonOpen = false;

/* Deterministic 24-bar voiceprint strips per speaker */
const STRIPS = [
  [0.35,0.68,0.92,0.52,0.84,0.41,0.75,0.98,0.63,0.45,0.81,0.55,0.38,0.72,0.89,0.47,0.66,0.94,0.58,0.42,0.79,0.61,0.49,0.71],
  [0.62,0.41,0.74,0.96,0.58,0.34,0.88,0.69,0.44,0.91,0.77,0.39,0.83,0.64,0.51,0.95,0.72,0.46,0.85,0.67,0.38,0.79,0.54,0.86],
  [0.48,0.85,0.57,0.39,0.76,0.93,0.62,0.44,0.87,0.71,0.52,0.97,0.66,0.41,0.79,0.58,0.89,0.73,0.45,0.82,0.64,0.91,0.53,0.68]
];

/* Per-speaker isolated in-tab EverOS memory vault */
const vaultData = { "001": [], "002": [], "003": [] };
let activeVaultState = { id: null, kind: null, matchedText: null };

function t() { return I18N[lang]; }
function speakers() { return t().speakers; }

/* ---------- Panoramic 3D Particle Room (Elevated Top-Down View) ---------- */
const DEG = Math.PI / 180;
// 3 speakers in a balanced panoramic semicircle facing the central EverOS Core.
const SLOT_ANGLES = [212, 270, 328].map(d => d * DEG);
const SLOT_R = 2.32;
const FIG = 1.24;
const CENTERS = SLOT_ANGLES.map(a => [Math.cos(a) * SLOT_R, 0, Math.sin(a) * SLOT_R]);
const HOME_PITCH = 43 * DEG; // Panoramic top-down elevated angle
const FOV = 50 * DEG;

const G = {
  form: new Float32Array([1, 1, 1]),
  act: new Float32Array([0, 0, 0]),
  beam: new Float32Array([0, 0, 0]),
  flowDir: 1.0,    // +1: speaker -> EverOS core (write/query), -1: EverOS core -> speaker (recall/reply)
  flowPhase: 0.0,
  coreGlow: 0.0,
  level: 0.0,
  yaw: 0,
  pitch: HOME_PITCH,
  drift: 0,
  drag: null,
  ok: false,
  vp: null,
  activeSlot: -1,
  targetCore: 0.15,
  targetLevel: 0.0,
  beamSlot: -1,
  beamPower: 0.0
};

function rnd(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function buildParticles() {
  const pos = [], from = [], meta = [], normals = [], layers = [];
  const push = (p, f, kind, slot, seed, size, normal = [0, 1, 0]) => {
    pos.push(...p); from.push(...f); meta.push(kind, slot, seed, size); normals.push(...normal);
  };

  // Concentric metallic-sand floor grid
  const rFloor = rnd(7);
  for (let rad = 0.55; rad < 4.7; rad += 0.2) {
    const n = Math.floor(6.2832 * rad / 0.082);
    for (let i = 0; i < n; i++) {
      const a = (i + rFloor() * 0.28) / n * 6.2832;
      const p = [Math.cos(a) * rad, 0, Math.sin(a) * rad];
      push(p, p, 1, 9, rFloor(), 0.016 + rFloor() * 0.012);
    }
  }
  const groundCount = pos.length / 3;

  // 3 metallic-pin human figures + floor rings + ground connector + elevated memory flow arc
  for (let s = 0; s < 3; s++) {
    const r = rnd(1000 + s * 77);
    const c = CENTERS[s];
    const yaw = Math.atan2(-c[0], -c[2]);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const start = pos.length / 3;

    // Speaker base ring
    for (let i = 0; i < 128; i++) {
      const a = i / 128 * 6.2832;
      const p = [c[0] + Math.cos(a) * 0.64, 0.012, c[2] + Math.sin(a) * 0.64];
      push(p, p, 2, s, i / 128, 0.02);
    }

    // Ground connector line (speaker -> center hub)
    for (let i = 0; i < 52; i++) {
      const u = i / 51;
      const tPos = 0.27 + u * 0.62;
      const p = [c[0] * (1 - tPos), 0.016, c[2] * (1 - tPos)];
      push(p, p, 4, s, u, 0.022);
    }

    // Elevated parabolic memory-beam particles (speaker chest <-> EverOS core)
    for (let i = 0; i < 72; i++) {
      const u = i / 71;
      const x = c[0] * (1 - u);
      const z = c[2] * (1 - u);
      const y = (1 - u) * 1.18 + u * 0.48 + Math.sin(u * Math.PI) * 0.68;
      const spread = (r() - 0.5) * 0.04;
      push([x + spread, y + (r() - 0.5) * 0.03, z + spread], [x, y, z], 6, s, u, 0.026 + r() * 0.012);
    }

    // Ground metallic grains around feet
    for (let i = 0; i < 520; i++) {
      const a = r() * 6.2832, radius = 0.58 * Math.sqrt(r());
      const p = [c[0] + Math.cos(a) * radius, 0.004, c[2] + Math.sin(a) * radius];
      push(p, p, 5, s, r(), 0.008 + r() * 0.012);
    }

    const rotate = ([x, y, z]) => [x * cy + z * sy, y, -x * sy + z * cy];
    const add = (point, normal) => {
      const [x, y, z] = rotate(point), a = r() * 6.2832, d = Math.sqrt(r()) * 0.82;
      push(
        [c[0] + x * FIG, y * FIG, c[2] + z * FIG],
        [c[0] + Math.cos(a) * d, 0.01, c[2] + Math.sin(a) * d],
        0, s, r(), 0.01 + r() * 0.015, rotate(normal)
      );
    };

    const loft = (sections, side = 1) => {
      for (let j = 1; j < sections.length; j++) {
        const [y, rx, rz, x, z] = sections[j - 1], [y1, rx1, rz1, x1, z1] = sections[j];
        const dy = y1 - y, dx = rx1 - rx, dz = rz1 - rz;
        const n = Math.ceil(20000 * (rx + rz + rx1 + rz1) * 0.25 * Math.hypot(dy, dx, dz));
        for (let i = 0; i < n; i++) {
          const tt = r(), a = r() * 6.2832, u = Math.cos(a), v = Math.sin(a);
          const width = rx + dx * tt, depth = rz + dz * tt, grain = (r() - 0.5) * 0.013;
          const nx = u / width, nz = v / depth;
          const ny = -(nx * (x1 - x + dx * u) + nz * (z1 - z + dz * v)) / dy;
          add(
            [side * (x + (x1 - x) * tt + (width + grain) * u), y + dy * tt, z + (z1 - z) * tt + (depth + grain) * v],
            [side * nx, ny, nz]
          );
        }
      }
    };

    loft([
      [0.76,0.11,0.062,0,0], [0.84,0.17,0.115,0,-0.01], [0.97,0.145,0.10,0,0],
      [1.13,0.17,0.115,0,0], [1.26,0.208,0.132,0,0], [1.355,0.224,0.103,0,-0.008],
      [1.39,0.16,0.093,0,0], [1.43,0.07,0.072,0,0.012], [1.5,0.06,0.066,0,0.022]
    ]);
    loft([
      [1.465,0.04,0.055,0,0.058], [1.515,0.086,0.106,0,0.036], [1.62,0.108,0.128,0,0.022],
      [1.69,0.092,0.109,0,0.018], [1.727,0.056,0.066,0,0.016], [1.74,0.006,0.006,0,0.015]
    ]);
    for (const m of [-1, 1]) {
      const step = m * 0.052;
      loft([
        [0.68,0.018,0.025,0.248,0.08], [0.75,0.03,0.049,0.247,0.07], [0.82,0.031,0.036,0.255,0.056],
        [0.97,0.05,0.056,0.267,0.012], [1.04,0.044,0.052,0.267,-0.015], [1.19,0.056,0.067,0.248,-0.015],
        [1.31,0.065,0.08,0.22,-0.01], [1.365,0.032,0.048,0.206,-0.008]
      ], m);
      loft([
        [0.007,0.057,0.122,0.122,0.064+step], [0.046,0.054,0.114,0.122,0.06+step],
        [0.098,0.037,0.045,0.12,step], [0.285,0.06,0.07,0.114,step-0.018],
        [0.44,0.057,0.063,0.11,0.025+step*0.6], [0.61,0.074,0.089,0.104,0.01+step*0.32],
        [0.815,0.085,0.10,0.089,-0.008]
      ], m);
    }
    layers.push({center: c, slot: s, start, count: pos.length / 3 - start});
  }

  // Central EverOS Core (pin cylinder + subtle floating memory ring)
  const coreStart = pos.length / 3;
  const rCore = rnd(99);
  for (let i = 0; i < 1200; i++) {
    const a = rCore() * 6.2832, h = i < 980 ? rCore() : 1, rr = 0.25 * (1 - h * 0.34);
    const p = [Math.cos(a) * rr, 0.02 + h * 0.52, Math.sin(a) * rr];
    push(p, p, 3, 9, rCore(), 0.011 + rCore() * 0.009);
  }
  for (let i = 0; i < 140; i++) {
    const a = i / 140 * 6.2832;
    const p = [Math.cos(a) * 0.44, 0.02, Math.sin(a) * 0.44];
    push(p, p, 3, 9, i / 140, 0.017);
  }
  layers.push({center: [0, 0, 0], slot: -1, start: coreStart, count: pos.length / 3 - coreStart});

  return {
    pos: new Float32Array(pos),
    from: new Float32Array(from),
    meta: new Float32Array(meta),
    normals: new Float32Array(normals),
    groundCount,
    layers
  };
}

const VS = `
attribute vec3 aPos, aFrom, aNormal;
attribute vec4 aMeta;
uniform mat4 uVP;
uniform float uT, uPx, uLevel, uCore, uCalm, uFlowDir;
uniform vec3 uCenter[3], uEye;
uniform float uAct[3], uBeam[3];
varying vec4 vCol;
void main(){
  float kind = aMeta.x, seed = aMeta.z, size = aMeta.w;
  vec3 p = aPos, c = vec3(0.);
  float a = .3, act = 0., beam = 0.;
  for (int i = 0; i < 3; i++){
    if (abs(aMeta.y - float(i)) < .5){ act = uAct[i]; beam = uBeam[i]; c = uCenter[i]; }
  }
  vec3 silver = vec3(.78,.79,.79), gold = vec3(.95,.86,.71), recallTint = vec3(.98,.93,.82);
  vec3 col = mix(silver, gold, act);
  if (kind < .5){
    vec3 l = aPos - c;
    float wave = sin(uT * 6.5 - l.y * 7. + seed) * act * uLevel;
    p.xz += normalize(l.xz + vec2(.0001)) * wave * .026;
    p += .005 * uCalm * vec3(sin(uT + seed * 41.), sin(uT * 1.3 + seed * 73.), cos(uT * .9 + seed * 97.));
    vec3 n = normalize(aNormal), view = normalize(uEye - aPos);
    float facing = dot(n, view);
    float key = max(0., dot(n, vec3(-.65, .74, .18)));
    float rim = 1. - smoothstep(.02, .48, abs(facing));
    float glint = pow(max(0., sin(seed * 127. + uT * 1.2)), 10.);
    float light = .49 + .4 * key + .34 * rim + .3 * glint;
    col *= min(1.06, light) * mix(.85, 1.04, act);
    a = mix(.66, .97, act) * mix(.38, 1., smoothstep(-.55,.1,facing));
    size *= 1. + .09 * act;
  } else if (kind < 1.5){
    float y = 0.;
    for (int i = 0; i < 3; i++){
      float d = distance(aPos.xz, uCenter[i].xz);
      y += uAct[i] * uLevel * .085 * sin(d * 8. - uT * 6.) * exp(-d * .7);
    }
    float d0 = length(aPos.xz);
    y += uCore * uLevel * .07 * sin(d0 * 8. - uT * 6.5 * uFlowDir) * exp(-d0 * .58);
    p.y += y;
    a = (.25 + abs(y) * 7.5) * (1. - smoothstep(2.7, 4.7, d0));
    col = mix(vec3(.50,.51,.53), gold, min(1., abs(y) * 13.));
  } else if (kind < 2.5){
    a = .34 + act * .56;
  } else if (kind < 3.5){
    col = mix(silver, gold, uCore);
    a = .24 + .24 * seed + .22 * aPos.y + .34 * uCore;
    p.y += .022 * sin(uT * 3.2 + seed * 30.) * (.25 + uCore);
    p.xz *= 1. + .16 * uCore * (.35 + uLevel);
  } else if (kind < 4.5){
    float head = uFlowDir > 0. ? (fract(uT * .72) * 1.4 - .2) : (1.2 - fract(uT * .72) * 1.4);
    float pulse = 1. - smoothstep(0., .24, abs(seed - head));
    col = uFlowDir > 0. ? gold : recallTint;
    a = .10 + max(act * .45, beam) * (.22 + .72 * pulse);
    size *= 1. + .35 * pulse * beam;
  } else if (kind < 5.5){
    a = (.24 + .32 * act) * (1. - smoothstep(.05, .58, distance(c.xz, p.xz)));
  } else {
    // Elevated memory flow arc (only lights up during active write/recall)
    float head = uFlowDir > 0. ? (fract(uT * .85) * 1.35 - .17) : (1.17 - fract(uT * .85) * 1.35);
    float trail = uFlowDir > 0. ? (head - seed) : (seed - head);
    float packet = smoothstep(-.06, .02, trail) * (1. - smoothstep(.02, .34, trail));
    float head2 = uFlowDir > 0. ? (fract(uT * .85 + .5) * 1.35 - .17) : (1.17 - fract(uT * .85 + .5) * 1.35);
    float trail2 = uFlowDir > 0. ? (head2 - seed) : (seed - head2);
    float packet2 = smoothstep(-.06, .02, trail2) * (1. - smoothstep(.02, .34, trail2));
    float pGlow = max(packet, packet2);
    col = uFlowDir > 0. ? gold : recallTint;
    a = beam * (.08 + .92 * pGlow);
    size *= .85 + .75 * pGlow;
  }
  gl_Position = uVP * vec4(p, 1.);
  gl_PointSize = max(1., size * uPx / gl_Position.w);
  vCol = vec4(col, a);
}`;

const FS = `precision mediump float;
varying vec4 vCol;
void main(){
  vec2 d = gl_PointCoord - .5;
  float alpha = vCol.a * (1. - smoothstep(.035, .25, dot(d, d)));
  gl_FragColor = vec4(vCol.rgb * alpha, alpha);
}`;

function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
function persp(fov, asp, n, f) {
  const tt = 1 / Math.tan(fov / 2), o = new Float32Array(16);
  o[0] = tt / asp; o[5] = tt; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
  return o;
}
function lookAt(e, c) {
  let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]];
  let l = Math.hypot(...z); z = z.map(v => v / l);
  let x = [z[2], 0, -z[0]];
  l = Math.hypot(...x); x = x.map(v => v / l);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return new Float32Array([
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]),
    -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]),
    -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]),
    1
  ]);
}

function showFallback() {
  G.ok = false;
  $("#gl").hidden = true;
  $("#labels").hidden = true;
  $("#empty3d").hidden = false;
}

function initGL() {
  const cv = $("#gl"), gl = cv.getContext("webgl", {antialias: false, alpha: false});
  if (!gl) return showFallback();
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);

  const P = buildParticles();
  const bind = (name, data, size) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  };
  bind("aPos", P.pos, 3);
  bind("aFrom", P.from, 3);
  bind("aMeta", P.meta, 4);
  bind("aNormal", P.normals, 3);

  const U = n => gl.getUniformLocation(pr, n);
  gl.uniform3fv(U("uCenter"), new Float32Array(CENTERS.flat()));
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0.036, 0.04, 0.048, 1);

  Object.assign(G, {
    ok: true, gl, layers: P.layers, groundCount: P.groundCount,
    u: {
      vp: U("uVP"), eye: U("uEye"), t: U("uT"), px: U("uPx"),
      level: U("uLevel"), core: U("uCore"), calm: U("uCalm"),
      flowDir: U("uFlowDir"), act: U("uAct"), beam: U("uBeam")
    }
  });

  cv.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    G.drag = {x: e.clientX, y: e.clientY, yaw: G.yaw, pitch: G.pitch};
    cv.setPointerCapture(e.pointerId);
    cv.classList.add("drag");
  });
  cv.addEventListener("pointermove", e => {
    if (!e.isPrimary || !G.drag) return;
    G.yaw = G.drag.yaw - (e.clientX - G.drag.x) * 0.006;
    G.pitch = Math.max(16 * DEG, Math.min(76 * DEG, G.drag.pitch + (e.clientY - G.drag.y) * 0.004));
  });
  cv.addEventListener("lostpointercapture", () => { G.drag = null; cv.classList.remove("drag"); });
  cv.addEventListener("dblclick", () => { G.yaw = 0; G.pitch = HOME_PITCH; G.drift = 0; });
}

function roomCamera(w, h, yaw, pitch) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const mobile = window.innerWidth <= 720;
  const projection = persp(FOV, w / Math.max(h, 1), 0.1, 60);
  // Desktop sits full-viewport behind the bottom dock, so shift the 3D scene upward cleanly;
  // mobile uses a dedicated stage container above the dock, so center it vertically.
  projection[9] = mobile ? -0.04 : -0.30;
  const aspect = w / Math.max(h, 1);
  const dist = mobile ? Math.max(6.8, 7.2 / Math.max(0.85, aspect)) : Math.max(8.5, 9.8 / Math.min(1.55, aspect));
  const aim = [0, 0.72, -1.08];
  const eye = [aim[0] + sy * cp * dist, aim[1] + sp * dist, aim[2] + cy * cp * dist];
  return {eye, vp: mul(projection, lookAt(eye, aim)), px: projection[5] * h * 0.5};
}

let labelNodes = [];
let coreLabelNode = null;

function buildLabels() {
  const box = $("#labels");
  box.replaceChildren();
  labelNodes = speakers().map((sp, i) => {
    const d = document.createElement("button");
    d.type = "button";
    d.className = "lab" + (i === selectedSlot ? " selected" : "");
    d.dataset.slot = String(i);
    const b = document.createElement("b");
    b.textContent = sp.name;
    const id = document.createElement("span");
    id.textContent = "ID " + sp.id;
    d.append(b, id);
    d.onclick = () => selectSpeaker(i, true);
    box.append(d);
    return d;
  });

  coreLabelNode = document.createElement("div");
  coreLabelNode.className = "lab core";
  const cb = document.createElement("b");
  cb.textContent = "EVEROS CORE";
  const cs = document.createElement("span");
  cs.id = "coreStatus";
  cs.textContent = t().coreReady;
  coreLabelNode.append(cb, cs);
  box.append(coreLabelNode);
}

function projectPoint(vp, x, y, z, w, h) {
  const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
  const left = (1 + (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / cw) * w * 0.5;
  const top = (1 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / cw) * h * 0.5;
  return {left, top};
}

function placeLabels(vp, w, h) {
  for (let i = 0; i < labelNodes.length; i++) {
    const node = labelNodes[i];
    const [x, , z] = CENTERS[i];
    const pos = projectPoint(vp, x, 1.9 * FIG, z, w, h);
    const clampedTop = Math.max(window.innerWidth <= 720 ? 44 : 98, pos.top);
    node.style.transform = `translate(${pos.left.toFixed(1)}px,${clampedTop.toFixed(1)}px) translate(-50%,-100%)`;
    node.classList.toggle("lit", G.act[i] > 0.35);
    node.classList.toggle("selected", i === selectedSlot);
  }
  if (coreLabelNode) {
    const p = projectPoint(vp, 0, 0.02, 0.24, w, h);
    coreLabelNode.style.transform = `translate(${p.left.toFixed(1)}px,${p.top.toFixed(1)}px) translate(-50%,2px)`;
    coreLabelNode.classList.toggle("lit", G.coreGlow > 0.35);
  }
}

let lastT = 0;
function frame(now) {
  if (!G.ok) return;
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
  lastT = now;
  const ease = (cur, tgt, rate) => reduce ? tgt : cur + (tgt - cur) * Math.min(1, dt * rate);

  for (let i = 0; i < 3; i++) {
    const on = i === G.activeSlot;
    G.act[i] = ease(G.act[i], on ? 1 : 0, on ? 7 : 2.8);
    const bOn = i === G.beamSlot ? G.beamPower : 0;
    G.beam[i] = ease(G.beam[i], bOn, bOn ? 7.5 : 3.2);
  }
  G.coreGlow = ease(G.coreGlow, G.targetCore, 5.5);
  const liveLevel = G.targetLevel > 0 ? G.targetLevel * (0.65 + 0.35 * Math.sin(now * 0.014)) : 0;
  G.level = ease(G.level, reduce ? 0 : liveLevel, 9);

  const gl = G.gl, cv = gl.canvas;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = cv.clientWidth || 1, h = cv.clientHeight || 1;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  gl.viewport(0, 0, cv.width, cv.height);
  gl.clear(gl.COLOR_BUFFER_BIT);

  if (!reduce && !G.drag) G.drift += dt;
  const yaw = G.yaw + Math.sin(G.drift / 12) * 0.05;
  const {eye, vp, px} = roomCamera(w, h, yaw, G.pitch);
  G.vp = vp;

  gl.uniformMatrix4fv(G.u.vp, false, vp);
  gl.uniform3fv(G.u.eye, eye);
  gl.uniform1f(G.u.t, reduce ? 0 : now / 1000);
  gl.uniform1f(G.u.px, px * dpr);
  gl.uniform1f(G.u.level, G.level);
  gl.uniform1f(G.u.core, G.coreGlow);
  gl.uniform1f(G.u.calm, reduce ? 0 : 1);
  gl.uniform1f(G.u.flowDir, G.flowDir);
  gl.uniform1fv(G.u.act, G.act);
  gl.uniform1fv(G.u.beam, G.beam);

  gl.drawArrays(gl.POINTS, 0, G.groundCount);
  for (const layer of G.layers) layer.depth = layer.center[0] * eye[0] + layer.center[2] * eye[2];
  G.layers.sort((a, b) => a.depth - b.depth);
  for (const layer of G.layers) gl.drawArrays(gl.POINTS, layer.start, layer.count);

  placeLabels(vp, w, h);
}

/* ---------- Isolated Per-Speaker Memory Retrieval ---------- */
function compactTag(text) {
  const cleaned = text.replace(/[。！？.!?]+$/g, "").trim();
  return cleaned.length > 26 ? cleaned.slice(0, 26) + "…" : cleaned;
}

const TOPIC_HINTS = [
  ["喝", "咖啡", "拿铁", "美式", "茶", "饮", "drink", "coffee", "latte", "americano", "tea", "beverage"],
  ["周末", "跑步", "运动", "weekend", "run", "running", "park"],
  ["过敏", "花生", "allergic", "peanut"],
  ["飞", "出差", "东京", "下周", "fly", "flying", "tokyo", "trip", "wednesday", "week"],
  ["会议", "markdown", "笔记", "要点", "meeting", "notes"],
  ["界面", "深色", "极简", "风格", "ui", "dark", "minimal", "interface", "style"],
  ["起床", "早上", "七点", "wake", "morning", "7 am"]
];

function scoreMemory(mem, query) {
  const q = query.toLowerCase();
  const m = (mem.text + " " + mem.tag).toLowerCase();
  let score = 0;

  // Topic overlap
  for (const group of TOPIC_HINTS) {
    const qHit = group.some(w => q.includes(w));
    const mHit = group.some(w => m.includes(w));
    if (qHit && mHit) score += 10;
  }

  // English word overlap
  const enWords = q.match(/[a-z0-9]{2,}/g) || [];
  const stopEn = new Set(["what", "do", "does", "did", "my", "me", "the", "is", "are", "how", "when", "where", "usually", "about", "remember", "you"]);
  for (const w of enWords) {
    if (!stopEn.has(w) && m.includes(w)) score += 4;
  }

  // Chinese 2-char n-gram overlap
  const zh = q.replace(/[^\u4e00-\u9fff]/g, "");
  const stopZh = new Set(["什么", "平时", "喜欢", "一般", "记得", "我的", "请问", "怎么", "哪里", "时候"]);
  for (let i = 0; i < zh.length - 1; i++) {
    const bg = zh.slice(i, i + 2);
    if (!stopZh.has(bg) && m.includes(bg)) score += 4;
  }

  // General "what do you remember about me?" catch-all
  if (/记了什么|记得什么|记住什么|what do you remember|my memor/i.test(q)) {
    score = Math.max(score, 2);
  }
  return score;
}

function searchVault(userId, query) {
  const list = vaultData[userId] || [];
  if (!list.length) return [];
  const scored = list.map(item => ({item, score: scoreMemory(item, query)})).filter(r => r.score > 0);
  scored.sort((a, b) => b.score - a.score || b.item.ts - a.item.ts);
  return scored.map(r => r.item);
}

/* ---------- Optional Browser Speech Synthesis ---------- */
function speakText(text) {
  if (!voiceEnabled || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "zh" ? "zh-CN" : "en-US";
    u.rate = 1.04;
    window.speechSynthesis.speak(u);
  } catch {}
}

function stopSpeech() {
  try { window.speechSynthesis?.cancel(); } catch {}
}

/* ---------- UI Rendering ---------- */
function setFlowStep(step) {
  const order = ["speak", "store", "recall", "reply"];
  const idx = order.indexOf(step);
  document.querySelectorAll(".fstep").forEach(el => {
    const i = order.indexOf(el.dataset.step);
    el.classList.toggle("active", i === idx);
    el.classList.toggle("done", idx >= 0 && i < idx);
  });
}

function setCoreStatus(text) {
  const el = $("#coreStatus");
  if (el) el.textContent = text;
}

function showTrace(endpoint, req, res) {
  const targetId = req.user_id || req.messages?.[0]?.sender_id || "";
  const summary = endpoint.includes("add")
    ? `<b>POST /api/v2/memory/add</b> · sender_id="${targetId}" · status="extracted"`
    : `<b>POST /api/v2/memory/search</b> · user_id="${targetId}" · hits=${res.data?.episodes?.length ?? 0}`;
  $("#traceLine").innerHTML = summary;
  $("#reqHead").textContent = endpoint;
  $("#reqJson").textContent = JSON.stringify(req, null, 2);
  $("#resJson").textContent = JSON.stringify(res, null, 2);
}

function renderVaults() {
  const box = $("#vaults");
  box.replaceChildren();
  speakers().forEach((sp, i) => {
    const mems = vaultData[sp.id] || [];
    const isSelected = i === selectedSlot;
    const isActive = i === G.activeSlot || activeVaultState.id === sp.id;
    const isWriting = activeVaultState.id === sp.id && activeVaultState.kind === "write";
    const isReading = activeVaultState.id === sp.id && activeVaultState.kind === "read";
    const isRecalled = activeVaultState.id === sp.id && activeVaultState.kind === "recalled";
    const isMiss = activeVaultState.id === sp.id && activeVaultState.kind === "miss";
    const isLookup = activeVaultState.kind === "read" || activeVaultState.kind === "recalled" || activeVaultState.kind === "miss";
    const isIsolated = isLookup && activeVaultState.id && activeVaultState.id !== sp.id;

    const card = document.createElement("div");
    card.className = "vault" +
      (isSelected ? " selected" : "") +
      (isActive ? " active" : "") +
      (isWriting ? " writing" : "") +
      (isReading || isRecalled ? " reading" : "");
    card.setAttribute("role", "button");
    card.tabIndex = 0;
    card.onclick = () => selectSpeaker(i, true);
    card.onkeydown = e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectSpeaker(i, true); }
    };

    const head = document.createElement("div");
    head.className = "vault-head";
    const who = document.createElement("div");
    who.className = "vault-who";
    const nm = document.createElement("span");
    nm.className = "vault-name";
    nm.textContent = sp.name;
    const id = document.createElement("span");
    id.className = "vault-id";
    id.textContent = "ID " + sp.id;
    who.append(nm, id);

    const st = document.createElement("span");
    st.className = "vault-state";
    st.textContent = isWriting ? t().vaultWriting
      : isReading ? t().vaultReading
      : isRecalled ? t().vaultRecalled
      : isMiss ? t().vaultMiss
      : isIsolated ? t().vaultIsolated
      : mems.length ? t().vaultStored(mems.length) : t().vaultEmpty;
    head.append(who, st);

    const strip = document.createElement("div");
    strip.className = "strip";
    strip.setAttribute("aria-hidden", "true");
    STRIPS[i].forEach(v => {
      const bar = document.createElement("i");
      bar.style.height = Math.max(2, Math.round(v * 12)) + "px";
      strip.append(bar);
    });

    const list = document.createElement("div");
    list.className = "mem-list";
    if (!mems.length) {
      const empty = document.createElement("span");
      empty.className = "mem-empty";
      empty.textContent = t().vaultEmpty;
      list.append(empty);
    } else {
      mems.slice(-3).forEach(m => {
        const chip = document.createElement("span");
        const isMatched = (isReading || isRecalled) && activeVaultState.matchedText === m.text;
        chip.className = "mem-chip" + (m.fresh ? " fresh" : "") + (isMatched ? " matched" : "");
        chip.textContent = m.tag;
        chip.title = m.text;
        list.append(chip);
      });
    }

    card.append(head, strip, list);
    box.append(card);
  });
}

function renderPresets() {
  const sp = speakers()[selectedSlot];
  const box = $("#presets");
  box.replaceChildren();
  const items = mode === "remember" ? sp.presetsRemember.slice(0, 2) : sp.presetsAsk.slice(0, 2);
  items.forEach((line, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip" + (idx === 0 ? " accent" : "");
    btn.textContent = line;
    btn.onclick = () => {
      stopAuto();
      runTurn(mode, selectedSlot, line);
    };
    box.append(btn);
  });
  $("#sayInput").placeholder = mode === "remember" ? t().phRemember(sp.name) : t().phAsk(sp.name);
  $("#sendBtn").textContent = mode === "remember" ? t().sendRemember : t().sendAsk;
}

function applyLocale() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  $("#langBtn").textContent = t().langBtn;
  document.querySelectorAll("[data-i18n]").forEach(node => {
    const key = node.dataset.i18n;
    if (key === "btnVoiceOff") {
      node.textContent = voiceEnabled ? t().btnVoiceOn : t().btnVoiceOff;
    } else if (typeof t()[key] === "string") {
      node.textContent = t()[key];
    }
  });
  $("#replayBtn").textContent = t().replay;
  $("#gl").title = t().dragHint;
  buildLabels();
  renderVaults();
  renderPresets();
}

function selectSpeaker(slot, userInitiated = false) {
  if (userInitiated) stopAuto();
  selectedSlot = slot;
  G.activeSlot = slot;
  renderVaults();
  renderPresets();
}

function setMode(nextMode, userInitiated = false) {
  if (userInitiated) stopAuto();
  mode = nextMode;
  $("#modeRemember").setAttribute("aria-pressed", String(mode === "remember"));
  $("#modeAsk").setAttribute("aria-pressed", String(mode === "ask"));
  renderPresets();
}

/* ---------- Core End-to-End Animated Flow ---------- */
const wait = ms => new Promise(resolve => setTimeout(resolve, reduce ? Math.min(ms, 80) : ms));

async function runTurn(turnMode, slot, text, explicitTag = null) {
  const token = ++turnToken;
  const sp = speakers()[slot];
  selectedSlot = slot;
  mode = turnMode;
  $("#modeRemember").setAttribute("aria-pressed", String(mode === "remember"));
  $("#modeAsk").setAttribute("aria-pressed", String(mode === "ask"));
  renderPresets();

  const score = (0.88 + ((slot * 3 + text.length) % 7) * 0.01).toFixed(2);
  $("#replyCard").hidden = true;
  activeVaultState = {id: null, kind: null, matchedText: null};

  // Clear previous "fresh" flags
  Object.values(vaultData).forEach(arr => arr.forEach(m => { m.fresh = false; }));

  // Phase 1: Speaker lights up, voiceprint locks user_id, transcript appears
  G.activeSlot = slot;
  G.beamSlot = -1;
  G.beamPower = 0;
  G.targetCore = 0.25;
  G.targetLevel = 0.9;
  setFlowStep("speak");
  setCoreStatus(t().coreReady);

  $("#badgeWho").textContent = `${sp.name} · ${sp.id}`;
  $("#badgeMeta").textContent = t().matchScore(score, sp.id);
  $("#badge").className = "utterance-badge show hit";
  $("#speechLine").textContent = `“${text}”`;
  renderVaults();

  await wait(700);
  if (token !== turnToken) return;

  if (turnMode === "remember") {
    // Phase 2: Golden memory stream flows Speaker -> EverOS Core -> Isolated user_id vault
    G.flowDir = 1.0;
    G.beamSlot = slot;
    G.beamPower = 1.0;
    G.targetCore = 1.0;
    G.targetLevel = 0.65;
    setFlowStep("store");
    setCoreStatus(t().coreStoring(sp.id));
    activeVaultState = {id: sp.id, kind: "write", matchedText: null};
    renderVaults();

    const ts = Date.now();
    const req = {
      app_id: "voiceprint_live",
      project_id: "room_demo",
      session_id: `room__${sp.id}`,
      messages: [{sender_id: sp.id, sender_name: sp.name, role: "user", timestamp: ts, content: text}],
      async_mode: false
    };
    const res = {
      status: "ok",
      data: {status: "extracted", message_count: 1, user_id: sp.id}
    };
    showTrace("POST /api/v2/memory/add", req, res);

    await wait(850);
    if (token !== turnToken) return;

    const tag = explicitTag || compactTag(text);
    const existing = vaultData[sp.id].find(m => m.text === text);
    if (!existing) {
      vaultData[sp.id].push({text, tag, ts, fresh: true});
    } else {
      existing.fresh = true;
      existing.ts = ts;
    }
    activeVaultState = {id: sp.id, kind: null, matchedText: null};
    G.beamPower = 0.25;
    G.targetCore = 0.45;
    G.targetLevel = 0.15;
    renderVaults();
    return;
  }

  // Ask mode: Phase 2 -> Query pulses Speaker -> EverOS Core (only searching matched user_id!)
  G.flowDir = 1.0;
  G.beamSlot = slot;
  G.beamPower = 0.95;
  G.targetCore = 0.95;
  G.targetLevel = 0.5;
  setFlowStep("recall");
  setCoreStatus(t().coreSearching(sp.id));
  const matches = searchVault(sp.id, text);
  activeVaultState = {id: sp.id, kind: "read", matchedText: matches[0]?.text || null};
  renderVaults();

  const req = {
    app_id: "voiceprint_live",
    project_id: "room_demo",
    user_id: sp.id,
    query: text,
    method: "hybrid",
    top_k: 3,
    include_profile: true
  };
  const res = {
    status: "ok",
    data: {
      episodes: matches.slice(0, 3).map((m, idx) => ({
        user_id: sp.id,
        sender_ids: [sp.id],
        summary: m.text,
        score: Number((0.94 - idx * 0.08).toFixed(2))
      }))
    }
  };
  showTrace("POST /api/v2/memory/search", req, res);

  await wait(780);
  if (token !== turnToken) return;

  // Phase 3: Recall beam reverses (EverOS Core -> Speaker) and speaks/prints answer!
  G.flowDir = -1.0;
  G.beamSlot = slot;
  G.beamPower = matches.length ? 1.0 : 0.35;
  G.targetCore = matches.length ? 1.0 : 0.35;
  G.targetLevel = matches.length ? 0.75 : 0.15;
  setFlowStep("reply");
  setCoreStatus(t().coreRecalled(sp.id));
  activeVaultState = {id: sp.id, kind: matches.length ? "recalled" : "miss", matchedText: matches[0]?.text || null};

  const replyCard = $("#replyCard");
  const replyText = matches.length
    ? (t().replyPrefix + matches[0].text)
    : t().replyMiss(sp.name, sp.id);

  lastReply = replyText;
  replyCard.className = "reply-card" + (matches.length ? "" : " miss");
  $("#replyTag").textContent = matches.length ? t().replyTagHit(sp.id) : t().replyTagMiss(sp.id);
  $("#replyText").textContent = replyText;
  $("#replayBtn").hidden = !("speechSynthesis" in window);
  replyCard.hidden = false;

  speakText(replyText);
  renderVaults();

  await wait(1150);
  if (token !== turnToken) return;
  G.beamPower = 0.2;
  G.targetCore = 0.3;
  G.targetLevel = 0.0;
}

/* ---------- Auto Walkthrough Loop ---------- */
function stopAuto() {
  autoPlaying = false;
  clearTimeout(autoTimer);
  autoTimer = null;
  $("#autoBtn").setAttribute("aria-pressed", "false");
}

async function stepAuto() {
  if (!autoPlaying) return;
  const steps = t().script;
  if (scriptIndex >= steps.length) {
    // Pause briefly, reset cleanly for the next loop
    autoTimer = setTimeout(() => {
      if (!autoPlaying) return;
      clearVaults();
      scriptIndex = 0;
      stepAuto();
    }, 2400);
    return;
  }
  const current = steps[scriptIndex++];
  await runTurn(current.mode, current.slot, current.text, current.tag || null);
  if (!autoPlaying) return;
  autoTimer = setTimeout(stepAuto, current.mode === "ask" ? 1700 : 950);
}

function startAuto(fromScratch = false) {
  stopSpeech();
  clearTimeout(autoTimer);
  if (fromScratch) {
    clearVaults();
    scriptIndex = 0;
  }
  autoPlaying = true;
  $("#autoBtn").setAttribute("aria-pressed", "true");
  stepAuto();
}

function clearVaults() {
  vaultData["001"] = [];
  vaultData["002"] = [];
  vaultData["003"] = [];
  activeVaultState = {id: null, kind: null, matchedText: null};
  renderVaults();
}

/* ---------- Wire Controls ---------- */
$("#modeRemember").onclick = () => setMode("remember", true);
$("#modeAsk").onclick = () => setMode("ask", true);

$("#sayForm").onsubmit = e => {
  e.preventDefault();
  const val = $("#sayInput").value.trim();
  if (!val) return;
  $("#sayInput").value = "";
  stopAuto();
  runTurn(mode, selectedSlot, val);
};

$("#autoBtn").onclick = () => {
  if (autoPlaying) stopAuto();
  else startAuto(true);
};

$("#voiceBtn").onclick = () => {
  voiceEnabled = !voiceEnabled;
  $("#voiceBtn").setAttribute("aria-pressed", String(voiceEnabled));
  $("#voiceBtn").firstElementChild.textContent = voiceEnabled ? t().btnVoiceOn : t().btnVoiceOff;
  if (!voiceEnabled) stopSpeech();
  else if (lastReply) speakText(lastReply);
};

$("#replayBtn").onclick = () => {
  if (!lastReply || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(lastReply);
    u.lang = lang === "zh" ? "zh-CN" : "en-US";
    u.rate = 1.04;
    window.speechSynthesis.speak(u);
  } catch {}
};

$("#resetBtn").onclick = () => {
  stopAuto();
  stopSpeech();
  ++turnToken;
  clearVaults();
  G.activeSlot = -1;
  G.beamSlot = -1;
  G.beamPower = 0;
  G.targetCore = 0.15;
  G.targetLevel = 0;
  lastReply = null;
  $("#badge").className = "utterance-badge";
  $("#speechLine").textContent = "";
  $("#replyCard").hidden = true;
  setFlowStep("");
  setCoreStatus(t().coreReady);
  $("#traceLine").textContent = t().dragHint;
  renderVaults();
};

$("#jsonToggle").onclick = () => {
  jsonOpen = !jsonOpen;
  $("#jsonBox").hidden = !jsonOpen;
  $("#jsonToggle").setAttribute("aria-expanded", String(jsonOpen));
  $("#jsonToggle").textContent = jsonOpen ? "JSON ▴" : "JSON ▾";
};

$("#langBtn").onclick = () => {
  stopSpeech();
  const wasAuto = autoPlaying;
  lang = lang === "zh" ? "en" : "zh";
  applyLocale();
  if (wasAuto) {
    startAuto(true);
  } else {
    clearVaults();
    t().script.slice(0, 3).forEach(s => {
      const sp = speakers()[s.slot];
      vaultData[sp.id].push({text: s.text, tag: s.tag, ts: Date.now(), fresh: false});
    });
    runTurn("ask", selectedSlot, t().script[3 + selectedSlot].text);
  }
};

/* ---------- Boot ---------- */
try { initGL(); } catch { showFallback(); }
applyLocale();
$("#traceLine").textContent = t().dragHint;
requestAnimationFrame(frame);

if (autoPlaying) {
  autoTimer = setTimeout(stepAuto, 450);
} else {
  // For reduced-motion visitors, seed the 3 memories and show Lin Yue's recall immediately.
  t().script.slice(0, 3).forEach(s => {
    const sp = speakers()[s.slot];
    vaultData[sp.id].push({text: s.text, tag: s.tag, ts: Date.now(), fresh: false});
  });
  runTurn("ask", 0, t().script[3].text);
}
