"use strict";

/* ---------- Localized Copy & Scenarios ---------- */
const I18N = {
  zh: {
    langBtn: "EN",
    badgeDemo: "浏览器体验版",
    badgeLive: "实时麦克风模式",
    stepSpeak: "说话 · 声纹识别",
    stepStore: "存入 EverOS",
    stepRecall: "按 ID 检索",
    stepReply: "吐出回答",
    navDevices: "四设备 ↗",
    navHandoff: "交接 ↗",
    btnLocalFull: "本地完整版 ↗",
    modeRemember: "记住 Remember",
    modeAsk: "提问 Ask",
    btnAuto: "自动演示",
    btnVoiceOn: "语音播报",
    btnVoiceOff: "静音",
    btnReset: "重置",
    replay: "重听",
    micEnter: "开麦亲测",
    micExit: "回到演示",
    micTalkRemember: "开口说 · 记住",
    micTalkAsk: "开口问 · 召回",
    micStop: "说完点此结束",
    micEnrollNeed: "先在上方任选一个槽位录 3 秒声纹（可录 1–3 人）",
    micReadyHint: n => `已录入 ${n} 人声纹 · 开口说话自动分人`,
    micEnrollBtn: "录 3 秒声纹",
    micReEnrollBtn: "重录声纹",
    micRecording: s => `正在录音… ${s}s`,
    micEnrolled: (name, hz) => `${name} 声纹已录入${hz ? `（基频 ~${hz} Hz）` : ""}`,
    micTooShort: "有效语音太短或音量太轻，请靠近麦克风清晰说满 2 秒。",
    micDenied: "未获得麦克风权限，请在浏览器地址栏允许使用麦克风。",
    micUnsupported: "当前浏览器不支持麦克风录音，请使用 Chrome / Edge / Safari。",
    micNoAsr: (name, id) => `声纹已锁定 ${name}（${id}），浏览器未返回文字，请在右侧补输一句话发送。`,
    micUnsure: score => `声纹不够确定（最高 ${score}），请单独清晰说话，或重新录一次声纹。`,
    micListening: "正在收音，请直接说话…",
    coreReady: "READY",
    coreStoring: id => "WRITE → " + id,
    coreSearching: id => "SEARCH · " + id,
    coreRecalled: id => "RECALL ← " + id,
    vaultEmpty: "暂无记忆",
    vaultUnenrolled: "未录声纹",
    vaultWriting: "写入中…",
    vaultReading: "检索中…",
    vaultRecalled: "已召回",
    vaultMiss: "未命中",
    vaultIsolated: "已隔离",
    vaultStored: n => n + " 条记忆",
    phRemember: name => `替 ${name} 说一句偏好或信息…`,
    phAsk: name => `替 ${name} 问一个问题…`,
    phMicFallback: name => `或直接替 ${name} 输入一句话…`,
    sendRemember: "写入记忆",
    sendAsk: "提问召回",
    replyPrefix: "你之前说过：",
    replyMiss: (name, id) => `EverOS 中还没有 ${name}（${id}）关于这个问题的记忆。`,
    replyTagHit: id => `EVEROS · ${id}`,
    replyTagMiss: id => `NO MATCH · ${id}`,
    matchScore: (score, id) => `声纹 ${score} → user_id: ${id}`,
    matchScoreLive: (score, id) => `浏览器声学声纹 ${score} → user_id: ${id}`,
    traceDemoHint: "浏览器即时体验版（内存模拟）· 拖动旋转视角 · 双击复位",
    traceLiveHint: "浏览器本地轻量声学声纹（录音不出本机，不上传服务器）",
    traceDeploy: "想要真 CAM++ 与真 EverOS？部署本地版 ↗",
    sheetTitle: "线上体验版 vs 本地部署完整版",
    sheetSub: "线上页面让你零安装即刻体验整条声纹记忆流程；想要高精度深度模型与真实 EverOS 持久化，直接把本仓库部署到本地。",
    sheetClose: "关闭",
    colOnlineTag: "当前页面 · 零安装即开即用",
    colOnlineTitle: "浏览器即时体验版",
    colLocalTag: "推荐 · 本仓库完整能力",
    colLocalTitle: "本地部署完整版",
    btnCopy: "复制命令",
    btnCopied: "已复制 ✓",
    sheetNote: "首次启动自动创建 Python 3.11 环境并下载模型，按 README 配置 EverOS Cloud 或自托管开源版即可持久化长期记忆。",
    sheetRepo: "查看完整文档与源码 ↗",
    sheetRepoHref: "https://github.com/cyfyifanchen/EverOS-VoicePrint#快速开始",
    onlinePoints: [
      {ok: true, html: "<b>直接开口试</b>：支持麦克风录入 1–3 人，浏览器本地提取轻量声学声纹（MFCC + 基频），同麦现场即可分清谁在说话"},
      {ok: true, html: "<b>完整走通 Flow</b>：可视化呈现说话 → 锁 ID → 隔离存/查 → 语音播报回答，支持自由输入验证跨人隔离"},
      {ok: true, html: "<b>隐私不出浏览器</b>：音频与记忆仅保存在当前标签页内存，刷新即清空"},
      {ok: false, html: "轻量声学特征在嘈杂环境或声线接近时精度有限，且未连接持久化 EverOS 后端"}
    ],
    localPoints: [
      {ok: true, html: "<b>真 3D-Speaker CAM++</b>：192 维深度说话人声纹模型，支持多人、高精度识别与未知访客认领"},
      {ok: true, html: "<b>真 FunASR 离线转写</b>：不依赖浏览器语音识别，支持普通话与英文高质量本地转写"},
      {ok: true, html: "<b>真接入 EverOS Cloud / 开源版</b>：持久化情景记忆、原子事实、个人画像、团队知识库与 Agent 记忆"},
      {ok: true, html: "<b>一条命令启动</b>：支持 macOS、Windows、Linux，全部数据自主掌控"}
    ],
    liveNames: ["你", "同事", "第 3 人"],
    speakers: [
      {
        id: "001", name: "林月",
        presetsRemember: ["我喜欢喝热拿铁，不要加糖。", "我对花生过敏。"],
        presetsAsk: ["我平时喝什么？", "我对什么过敏？"]
      },
      {
        id: "002", name: "周言",
        presetsRemember: ["我一般喝冰美式，少冰。", "我下周三飞东京出差。"],
        presetsAsk: ["我平时喝什么？", "我下周去哪儿？"]
      },
      {
        id: "003", name: "小满",
        presetsRemember: ["我晚上只喝热乌龙茶。", "我偏好深色极简界面。"],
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
    badgeDemo: "BROWSER DEMO",
    badgeLive: "LIVE MIC MODE",
    stepSpeak: "Speak · Voiceprint",
    stepStore: "Save to EverOS",
    stepRecall: "Search by ID",
    stepReply: "Spoken reply",
    navDevices: "Devices ↗",
    navHandoff: "Handoff ↗",
    btnLocalFull: "Run locally ↗",
    modeRemember: "Remember",
    modeAsk: "Ask",
    btnAuto: "Auto",
    btnVoiceOn: "Voice on",
    btnVoiceOff: "Muted",
    btnReset: "Reset",
    replay: "Replay",
    micEnter: "Try your voice",
    micExit: "Back to demo",
    micTalkRemember: "Speak · Remember",
    micTalkAsk: "Speak · Ask",
    micStop: "Click to finish",
    micEnrollNeed: "Record a 3 s voiceprint on any card above (1–3 speakers)",
    micReadyHint: n => `${n} voice${n > 1 ? "s" : ""} enrolled · Speak to auto-match`,
    micEnrollBtn: "Enroll 3 s",
    micReEnrollBtn: "Re-enroll",
    micRecording: s => `Recording… ${s}s`,
    micEnrolled: (name, hz) => `${name} enrolled${hz ? ` (~${hz} Hz)` : ""}`,
    micTooShort: "Too short or quiet — speak clearly for ~2 seconds closer to the mic.",
    micDenied: "Microphone access denied. Allow mic access in your browser address bar.",
    micUnsupported: "Microphone capture unavailable in this browser. Try Chrome, Edge, or Safari.",
    micNoAsr: (name, id) => `Matched ${name} (${id}) by voiceprint. Browser speech-to-text returned empty — type the line on the right.`,
    micUnsure: score => `Voice match uncertain (top ${score}). Speak clearly one at a time or re-enroll.`,
    micListening: "Listening — speak now…",
    coreReady: "READY",
    coreStoring: id => "WRITE → " + id,
    coreSearching: id => "SEARCH · " + id,
    coreRecalled: id => "RECALL ← " + id,
    vaultEmpty: "No memories yet",
    vaultUnenrolled: "Not enrolled",
    vaultWriting: "Writing…",
    vaultReading: "Searching…",
    vaultRecalled: "Recalled",
    vaultMiss: "No match",
    vaultIsolated: "Isolated",
    vaultStored: n => n + (n === 1 ? " memory" : " memories"),
    phRemember: name => `Say something as ${name}…`,
    phAsk: name => `Ask a question as ${name}…`,
    phMicFallback: name => `Or type a line for ${name}…`,
    sendRemember: "Remember",
    sendAsk: "Ask",
    replyPrefix: "You told me: ",
    replyMiss: (name, id) => `No matching EverOS memory for ${name} (${id}) yet.`,
    replyTagHit: id => `EVEROS · ${id}`,
    replyTagMiss: id => `NO MATCH · ${id}`,
    matchScore: (score, id) => `Voiceprint ${score} → user_id: ${id}`,
    matchScoreLive: (score, id) => `Browser acoustic ${score} → user_id: ${id}`,
    traceDemoHint: "Browser live demo (in-tab simulation) · Drag to orbit · Double-click to reset",
    traceLiveHint: "Local browser acoustic voiceprint (audio never leaves your device)",
    traceDeploy: "Want real CAM++ & EverOS? Run locally ↗",
    sheetTitle: "Online Demo vs. Full Local Deployment",
    sheetSub: "Try the full voice-to-memory flow instantly here with zero setup. Deploy this repo locally for neural speaker verification and real EverOS persistence.",
    sheetClose: "Close",
    colOnlineTag: "THIS PAGE · ZERO INSTALL",
    colOnlineTitle: "Browser Live Demo",
    colLocalTag: "RECOMMENDED · FULL STACK",
    colLocalTitle: "Local Deployment (This Repo)",
    btnCopy: "Copy command",
    btnCopied: "Copied ✓",
    sheetNote: "First run sets up Python 3.11 and downloads speech models automatically. Connect EverOS Cloud or Open Source for persistent long-term memory.",
    sheetRepo: "Read full docs & source ↗",
    sheetRepoHref: "https://github.com/cyfyifanchen/EverOS-VoicePrint/blob/main/README.en.md#quick-start",
    onlinePoints: [
      {ok: true, html: "<b>Try with your real mic</b>: Enroll 1–3 speakers right in the browser using lightweight acoustic voiceprints (MFCC + pitch)"},
      {ok: true, html: "<b>Complete end-to-end flow</b>: Watch speech → ID lock → isolated EverOS vault → spoken reply live in 3D"},
      {ok: true, html: "<b>100% private in-tab</b>: Audio and memories stay in browser memory and clear on reload"},
      {ok: false, html: "Lightweight browser acoustics are less robust in noise than neural models, and memories are not persisted to EverOS"}
    ],
    localPoints: [
      {ok: true, html: "<b>Real 3D-Speaker CAM++</b>: 192-dim neural speaker verification with guest detection and claiming"},
      {ok: true, html: "<b>Real offline FunASR</b>: High-accuracy local Mandarin & English transcription without browser ASR limits"},
      {ok: true, html: "<b>Real EverOS Cloud / Open Source</b>: Persistent episodic memory, atomic facts, profiles, knowledge base & agent memory"},
      {ok: true, html: "<b>One-command launch</b>: Tested on macOS, Windows & Linux with full local data ownership"}
    ],
    liveNames: ["You", "Teammate", "Speaker 3"],
    speakers: [
      {
        id: "001", name: "Lin Yue",
        presetsRemember: ["I like hot lattes without sugar.", "I am allergic to peanuts."],
        presetsAsk: ["What do I usually drink?", "What am I allergic to?"]
      },
      {
        id: "002", name: "Zhou Yan",
        presetsRemember: ["I drink iced Americano with light ice.", "I fly to Tokyo next Wednesday."],
        presetsAsk: ["What do I usually drink?", "Where am I flying next week?"]
      },
      {
        id: "003", name: "Xiaoman",
        presetsRemember: ["I only drink hot oolong tea at night.", "I prefer dark minimal interfaces."],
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

const COMMANDS = {
  unix: "git clone --depth 1 https://github.com/cyfyifanchen/EverOS-VoicePrint.git\ncd EverOS-VoicePrint && ./run.sh",
  win: "git clone --depth 1 https://github.com/cyfyifanchen/EverOS-VoicePrint.git\ncd EverOS-VoicePrint; .\\run.bat"
};

const $ = s => document.querySelector(s);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

let lang = "zh";
let mode = "remember";
let liveMode = false;
let selectedSlot = 0;
let autoPlaying = !reduce;
let voiceEnabled = false;
let lastReply = null;
let turnToken = 0;
let autoTimer = null;
let scriptIndex = 0;
let jsonOpen = false;
let osTab = "unix";

/* Deterministic 24-bar voiceprint strips for Demo Mode */
const DEMO_STRIPS = [
  [0.35,0.68,0.92,0.52,0.84,0.41,0.75,0.98,0.63,0.45,0.81,0.55,0.38,0.72,0.89,0.47,0.66,0.94,0.58,0.42,0.79,0.61,0.49,0.71],
  [0.62,0.41,0.74,0.96,0.58,0.34,0.88,0.69,0.44,0.91,0.77,0.39,0.83,0.64,0.51,0.95,0.72,0.46,0.85,0.67,0.38,0.79,0.54,0.86],
  [0.48,0.85,0.57,0.39,0.76,0.93,0.62,0.44,0.87,0.71,0.52,0.97,0.66,0.41,0.79,0.58,0.89,0.73,0.45,0.82,0.64,0.91,0.53,0.68]
];

/* Isolated memory vaults (separate cleanly for demo vs live mic mode) */
const demoVault = { "001": [], "002": [], "003": [] };
const liveVault = { "001": [], "002": [], "003": [] };
const liveProfiles = [null, null, null]; // {id, name, slot, embedding, strip, samples, pitchHz}
let activeVaultState = { id: null, kind: null, matchedText: null };

function t() { return I18N[lang]; }
function activeVault() { return liveMode ? liveVault : demoVault; }
function currentSpeakers() {
  const ids = ["001", "002", "003"];
  if (!liveMode) return t().speakers;
  return ids.map((id, i) => ({
    id,
    name: liveProfiles[i]?.name || t().liveNames[i],
    enrolled: !!liveProfiles[i],
    presetsRemember: [],
    presetsAsk: []
  }));
}

/* ---------- 50° Panoramic Top-Down 3D Particle Room + 3-Segment EverOS Core ---------- */
const DEG = Math.PI / 180;
const SLOT_ANGLES = [212, 270, 328].map(d => d * DEG);
const SLOT_R = 2.34;
const FIG = 1.24;
const CENTERS = SLOT_ANGLES.map(a => [Math.cos(a) * SLOT_R, 0, Math.sin(a) * SLOT_R]);
const HOME_PITCH = 49 * DEG; // Elevated panoramic top-down sand-table view
const FOV = 50 * DEG;

const G = {
  form: new Float32Array([1, 1, 1]),
  targetForm: new Float32Array([1, 1, 1]),
  act: new Float32Array([0, 0, 0]),
  beam: new Float32Array([0, 0, 0]),
  segGlow: new Float32Array([0, 0, 0]), // 3 isolated memory halo arcs around EverOS Core
  flowDir: 1.0,
  coreGlow: 0.0,
  level: 0.0,
  yaw: 0,
  pitch: HOME_PITCH,
  drift: 0,
  drag: null,
  ok: false,
  vp: null,
  activeSlot: -1,
  targetCore: 0.16,
  targetLevel: 0.0,
  beamSlot: -1,
  beamPower: 0.0,
  liveMicRms: 0.0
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
  for (let rad = 0.62; rad < 4.75; rad += 0.2) {
    const n = Math.floor(6.2832 * rad / 0.082);
    for (let i = 0; i < n; i++) {
      const a = (i + rFloor() * 0.28) / n * 6.2832;
      const p = [Math.cos(a) * rad, 0, Math.sin(a) * rad];
      push(p, p, 1, 9, rFloor(), 0.016 + rFloor() * 0.012);
    }
  }
  const groundCount = pos.length / 3;

  // 3 metallic-pin human figures + base ring + floor connector + elevated memory arc + core segment arc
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

    // Floor connector track (speaker -> core segment)
    for (let i = 0; i < 52; i++) {
      const u = i / 51;
      const tPos = 0.27 + u * 0.49;
      const p = [c[0] * (1 - tPos), 0.016, c[2] * (1 - tPos)];
      push(p, p, 4, s, u, 0.022);
    }

    // Elevated parabolic memory-flow beam (speaker <-> EverOS Core)
    for (let i = 0; i < 84; i++) {
      const u = i / 83;
      const x = c[0] * (1 - u);
      const z = c[2] * (1 - u);
      const y = (1 - u) * 1.18 + u * 0.46 + Math.sin(u * Math.PI) * 0.72;
      const spread = (r() - 0.5) * 0.036;
      push([x + spread, y + (r() - 0.5) * 0.026, z + spread], [x, y, z], 6, s, u, 0.028 + r() * 0.012);
    }

    // Isolated 1/3 memory halo arc on the EverOS Core facing speaker s!
    const arcCenter = SLOT_ANGLES[s];
    const arcSpan = 48 * DEG;
    for (let row = 0; row < 2; row++) {
      const rad = 0.52 + row * 0.07;
      const yArc = 0.03 + row * 0.05;
      for (let i = 0; i < 42; i++) {
        const u = i / 41;
        const ang = arcCenter + (u - 0.5) * arcSpan;
        const p = [Math.cos(ang) * rad, yArc, Math.sin(ang) * rad];
        push(p, p, 7, s, u, 0.023);
      }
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

  // Central EverOS Core pin cylinder
  const coreStart = pos.length / 3;
  const rCore = rnd(99);
  for (let i = 0; i < 1260; i++) {
    const a = rCore() * 6.2832, h = i < 1020 ? rCore() : 1, rr = 0.25 * (1 - h * 0.34);
    const p = [Math.cos(a) * rr, 0.02 + h * 0.54, Math.sin(a) * rr];
    push(p, p, 3, 9, rCore(), 0.011 + rCore() * 0.009);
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
uniform float uForm[3], uAct[3], uBeam[3], uSeg[3];
varying vec4 vCol;
void main(){
  float kind = aMeta.x, seed = aMeta.z, size = aMeta.w;
  vec3 p = aPos, c = vec3(0.);
  float a = .3, form = 1., act = 0., beam = 0., seg = 0.;
  for (int i = 0; i < 3; i++){
    if (abs(aMeta.y - float(i)) < .5){
      form = uForm[i]; act = uAct[i]; beam = uBeam[i]; seg = uSeg[i]; c = uCenter[i];
    }
  }
  vec3 silver = vec3(.78,.79,.79), gold = vec3(.95,.86,.71), recallTint = vec3(.99,.94,.84);
  vec3 col = mix(silver, gold, act);
  if (kind < .5){
    if (form <= .01) {
      gl_Position = vec4(2., 2., 2., 1.);
      gl_PointSize = 1.;
      vCol = vec4(0.);
      return;
    }
    float h = clamp(aPos.y / 2.15, 0., 1.);
    float delay = h * .42 + seed * .14;
    float k = smoothstep(delay, delay + .38, form);
    p = mix(aFrom, aPos, k);
    vec2 offset = aFrom.xz - c.xz;
    p.xz += vec2(-offset.y, offset.x) * k * (1. - k) * .75;
    vec3 l = aPos - c;
    float wave = sin(uT * 6.5 - l.y * 7. + seed) * act * uLevel;
    p.xz += normalize(l.xz + vec2(.0001)) * wave * .028 * k;
    p += .005 * uCalm * vec3(sin(uT + seed * 41.), sin(uT * 1.3 + seed * 73.), cos(uT * .9 + seed * 97.));
    vec3 n = normalize(aNormal), view = normalize(uEye - aPos);
    float facing = dot(n, view);
    float key = max(0., dot(n, vec3(-.65, .74, .18)));
    float rim = 1. - smoothstep(.02, .48, abs(facing));
    float glint = pow(max(0., sin(seed * 127. + uT * 1.2)), 10.);
    float light = .49 + .4 * key + .34 * rim + .3 * glint;
    col *= min(1.06, light) * mix(.85, 1.05, act);
    a = mix(.64, .97, act) * mix(.38, 1., smoothstep(-.55,.1,facing)) * (.2 + .8 * k) * smoothstep(0., .16, form);
    size *= 1. + .09 * act;
  } else if (kind < 1.5){
    float y = 0.;
    for (int i = 0; i < 3; i++){
      float d = distance(aPos.xz, uCenter[i].xz);
      y += uAct[i] * uLevel * .09 * sin(d * 8. - uT * 6.) * exp(-d * .7);
    }
    float d0 = length(aPos.xz);
    y += uCore * uLevel * .075 * sin(d0 * 8. - uT * 6.5 * uFlowDir) * exp(-d0 * .58);
    p.y += y;
    a = (.25 + abs(y) * 7.8) * (1. - smoothstep(2.7, 4.75, d0));
    col = mix(vec3(.50,.51,.53), gold, min(1., abs(y) * 13.));
  } else if (kind < 2.5){
    a = .10 + .26 * form + act * .56;
  } else if (kind < 3.5){
    col = mix(silver, gold, uCore);
    a = .24 + .24 * seed + .22 * aPos.y + .36 * uCore;
    p.y += .022 * sin(uT * 3.2 + seed * 30.) * (.25 + uCore);
    p.xz *= 1. + .16 * uCore * (.35 + uLevel);
  } else if (kind < 4.5){
    float head = uFlowDir > 0. ? (fract(uT * .72) * 1.4 - .2) : (1.2 - fract(uT * .72) * 1.4);
    float pulse = 1. - smoothstep(0., .24, abs(seed - head));
    col = uFlowDir > 0. ? gold : recallTint;
    a = (.07 + max(act * .42, beam) * (.24 + .72 * pulse)) * (.25 + .75 * form);
    size *= 1. + .35 * pulse * beam;
  } else if (kind < 5.5){
    a = form * (.24 + .32 * act) * (1. - smoothstep(.05, .58, distance(c.xz, p.xz)));
  } else if (kind < 6.5){
    float head = uFlowDir > 0. ? (fract(uT * .88) * 1.35 - .17) : (1.17 - fract(uT * .88) * 1.35);
    float trail = uFlowDir > 0. ? (head - seed) : (seed - head);
    float packet = smoothstep(-.06, .02, trail) * (1. - smoothstep(.02, .34, trail));
    float head2 = uFlowDir > 0. ? (fract(uT * .88 + .5) * 1.35 - .17) : (1.17 - fract(uT * .88 + .5) * 1.35);
    float trail2 = uFlowDir > 0. ? (head2 - seed) : (seed - head2);
    float packet2 = smoothstep(-.06, .02, trail2) * (1. - smoothstep(.02, .34, trail2));
    float pGlow = max(packet, packet2);
    col = uFlowDir > 0. ? gold : recallTint;
    a = beam * (.08 + .92 * pGlow);
    size *= .88 + .78 * pGlow;
  } else {
    // 3-segment isolated EverOS Core halo arc (one arc per speaker ID)
    float shimmer = .82 + .18 * sin(uT * 4.5 + seed * 12.);
    col = mix(vec3(.52,.53,.55), uFlowDir < 0. && beam > .3 ? recallTint : gold, clamp(seg + beam * .85, 0., 1.));
    a = .16 + seg * .42 + beam * .55 * shimmer;
    size *= 1. + .45 * beam;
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
  gl.clearColor(0.032, 0.036, 0.044, 1);

  Object.assign(G, {
    ok: true, gl, layers: P.layers, groundCount: P.groundCount,
    u: {
      vp: U("uVP"), eye: U("uEye"), t: U("uT"), px: U("uPx"),
      level: U("uLevel"), core: U("uCore"), calm: U("uCalm"),
      flowDir: U("uFlowDir"), form: U("uForm"), act: U("uAct"), beam: U("uBeam"), seg: U("uSeg")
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
  projection[9] = mobile ? -0.04 : -0.29;
  const aspect = w / Math.max(h, 1);
  const dist = mobile ? Math.max(6.9, 7.3 / Math.max(0.85, aspect)) : Math.max(8.5, 9.7 / Math.min(1.55, aspect));
  const aim = [0, 0.68, -1.06];
  const eye = [aim[0] + sy * cp * dist, aim[1] + sp * dist, aim[2] + cy * cp * dist];
  return {eye, vp: mul(projection, lookAt(eye, aim)), px: projection[5] * h * 0.5};
}

let labelNodes = [];
let coreLabelNode = null;

function buildLabels() {
  const box = $("#labels");
  box.replaceChildren();
  labelNodes = currentSpeakers().map((sp, i) => {
    const d = document.createElement("button");
    d.type = "button";
    d.className = "lab" + (i === selectedSlot ? " selected" : "");
    d.dataset.slot = String(i);
    const b = document.createElement("b");
    b.textContent = sp.name;
    const id = document.createElement("span");
    id.textContent = liveMode && !sp.enrolled ? t().vaultUnenrolled : "ID " + sp.id;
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
  const sps = currentSpeakers();
  for (let i = 0; i < labelNodes.length; i++) {
    const node = labelNodes[i];
    const [x, , z] = CENTERS[i];
    const yPos = (liveMode && !sps[i].enrolled) ? 0.5 : 1.9 * FIG;
    const pos = projectPoint(vp, x, yPos, z, w, h);
    const clampedTop = Math.max(window.innerWidth <= 720 ? 44 : 88, pos.top);
    node.style.transform = `translate(${pos.left.toFixed(1)}px,${clampedTop.toFixed(1)}px) translate(-50%,-100%)`;
    node.classList.toggle("lit", G.act[i] > 0.35);
    node.classList.toggle("selected", i === selectedSlot);
    node.classList.toggle("dim", liveMode && !sps[i].enrolled);
  }
  if (coreLabelNode) {
    const p = projectPoint(vp, 0, 0.02, 0.24, w, h);
    coreLabelNode.style.transform = `translate(${p.left.toFixed(1)}px,${p.top.toFixed(1)}px) translate(-50%,2px)`;
    coreLabelNode.classList.toggle("lit", G.coreGlow > 0.35);
  }
}

function syncFigureTargets() {
  const vault = activeVault();
  const ids = ["001", "002", "003"];
  for (let i = 0; i < 3; i++) {
    G.targetForm[i] = (!liveMode || liveProfiles[i]) ? 1 : 0;
    const hasMem = (vault[ids[i]] || []).length > 0;
    G.segGlow[i] = hasMem ? 0.65 : 0.0;
  }
}

let lastT = 0;
function frame(now) {
  if (!G.ok) return;
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
  lastT = now;
  const ease = (cur, tgt, rate) => reduce ? tgt : cur + (tgt - cur) * Math.min(1, dt * rate);

  syncFigureTargets();
  for (let i = 0; i < 3; i++) {
    G.form[i] = reduce ? G.targetForm[i] : ease(G.form[i], G.targetForm[i], 2.2);
    const on = i === G.activeSlot;
    G.act[i] = ease(G.act[i], on ? 1 : 0, on ? 7 : 2.8);
    const bOn = i === G.beamSlot ? G.beamPower : 0;
    G.beam[i] = ease(G.beam[i], bOn, bOn ? 7.5 : 3.2);
  }
  G.coreGlow = ease(G.coreGlow, G.targetCore, 5.5);
  const synthLevel = G.targetLevel > 0 ? G.targetLevel * (0.65 + 0.35 * Math.sin(now * 0.014)) : 0;
  const combinedLevel = Math.max(synthLevel, G.liveMicRms);
  G.level = ease(G.level, reduce ? 0 : combinedLevel, 10);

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
  const yaw = G.yaw + Math.sin(G.drift / 12) * 0.045;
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
  gl.uniform1fv(G.u.form, G.form);
  gl.uniform1fv(G.u.act, G.act);
  gl.uniform1fv(G.u.beam, G.beam);
  gl.uniform1fv(G.u.seg, G.segGlow);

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
  ["吃", "食物", "爱吃", "菜", "eat", "food", "favorite"],
  ["周末", "跑步", "运动", "weekend", "run", "running", "park"],
  ["过敏", "花生", "allergic", "peanut"],
  ["飞", "出差", "东京", "下周", "去哪", "fly", "flying", "tokyo", "trip", "wednesday", "week"],
  ["会议", "markdown", "笔记", "要点", "meeting", "notes"],
  ["界面", "深色", "极简", "风格", "ui", "dark", "minimal", "interface", "style"],
  ["住", "城市", "上海", "北京", "live", "city"],
  ["叫什么", "名字", "是谁", "my name", "who am i"]
];

function scoreMemory(mem, query) {
  const q = query.toLowerCase();
  const m = (mem.text + " " + mem.tag).toLowerCase();
  let score = 0;

  for (const group of TOPIC_HINTS) {
    if (group.some(w => q.includes(w)) && group.some(w => m.includes(w))) score += 10;
  }

  const enWords = q.match(/[a-z0-9]{2,}/g) || [];
  const stopEn = new Set(["what", "do", "does", "did", "my", "me", "the", "is", "are", "how", "when", "where", "usually", "about", "remember", "you"]);
  for (const w of enWords) {
    if (!stopEn.has(w) && m.includes(w)) score += 4;
  }

  const zh = q.replace(/[^\u4e00-\u9fff]/g, "");
  const stopZh = new Set(["什么", "平时", "喜欢", "一般", "记得", "我的", "请问", "怎么", "哪里", "时候", "刚才"]);
  for (let i = 0; i < zh.length - 1; i++) {
    const bg = zh.slice(i, i + 2);
    if (!stopZh.has(bg) && m.includes(bg)) score += 4;
  }

  if (/记了什么|记得什么|记住什么|说过什么|what do you remember|my memor/i.test(q)) {
    score = Math.max(score, 2);
  }
  return score;
}

function searchVault(userId, query) {
  const list = activeVault()[userId] || [];
  if (!list.length) return [];
  const scored = list.map(item => ({item, score: scoreMemory(item, query)})).filter(r => r.score > 0);
  scored.sort((a, b) => b.score - a.score || b.item.ts - a.item.ts);
  return scored.map(r => r.item);
}

/* ---------- Browser Speech Synthesis ---------- */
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
function stopSpeech() { try { window.speechSynthesis?.cancel(); } catch {} }

/* ---------- Live Microphone Capture + Web Speech ASR ---------- */
let recState = null; // {kind: 'enroll'|'turn', slot, stream, ctx, proc, chunks, sr, asr, transcript, timer, interval}

function stopCapture() {
  if (!recState) return null;
  const r = recState;
  recState = null;
  clearTimeout(r.timer);
  clearInterval(r.interval);
  try { r.asr?.stop(); } catch {}
  try { r.proc.onaudioprocess = null; r.proc.disconnect(); } catch {}
  try { r.stream.getTracks().forEach(tr => tr.stop()); } catch {}
  try { r.ctx.close(); } catch {}
  G.liveMicRms = 0;
  return r;
}

function concatChunks(chunks) {
  let len = 0;
  for (const c of chunks) len += c.length;
  const out = new Float32Array(len);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.length; }
  return out;
}

async function startMicCapture(kind, slot = 0) {
  if (!navigator.mediaDevices?.getUserMedia) {
    showNotice(t().micUnsupported, true);
    return;
  }
  stopAuto();
  stopSpeech();
  if (recState) { finishMicCapture(); return; }

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true}
    });
  } catch (err) {
    showNotice(err?.name === "NotAllowedError" ? t().micDenied : t().micUnsupported, true);
    return;
  }

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  if (ctx.state === "suspended") await ctx.resume();
  const source = ctx.createMediaStreamSource(stream);
  const mute = ctx.createGain();
  mute.gain.value = 0;
  const proc = ctx.createScriptProcessor(2048, 1, 1);
  const chunks = [];

  proc.onaudioprocess = e => {
    const data = new Float32Array(e.inputBuffer.getChannelData(0));
    chunks.push(data);
    let sq = 0;
    for (let i = 0; i < data.length; i++) sq += data[i] * data[i];
    const rms = Math.sqrt(sq / data.length);
    G.liveMicRms = Math.min(1.2, rms * 10);
  };
  source.connect(proc);
  proc.connect(mute);
  mute.connect(ctx.destination);

  let asr = null;
  const state = {
    kind, slot, stream, ctx, proc, chunks, sr: ctx.sampleRate,
    asr: null, finalText: "", interimText: "", timer: null, interval: null, secondsLeft: 3
  };
  recState = state;

  if (kind === "turn") {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      asr = new SR();
      asr.lang = lang === "zh" ? "zh-CN" : "en-US";
      asr.continuous = true;
      asr.interimResults = true;
      asr.onresult = e => {
        let fin = "", inter = "";
        for (let i = 0; i < e.results.length; i++) {
          const str = e.results[i][0]?.transcript || "";
          if (e.results[i].isFinal) fin += str;
          else inter += str;
        }
        state.finalText = fin.trim();
        state.interimText = inter.trim();
        const liveTxt = (state.finalText + " " + state.interimText).trim();
        if (liveTxt) $("#speechLine").textContent = `“${liveTxt}”`;
      };
      try { asr.start(); state.asr = asr; } catch {}
    }
    G.activeSlot = -1;
    G.targetCore = 0.55;
    setFlowStep("speak");
    $("#replyCard").hidden = true;
    $("#badgeWho").textContent = t().badgeLive;
    $("#badgeMeta").textContent = t().micListening;
    $("#badge").className = "utterance-badge show hit";
    $("#speechLine").textContent = "";
    // Auto-cap single turn at 10 s
    state.timer = setTimeout(() => { if (recState === state) finishMicCapture(); }, 10000);
  } else {
    // 3-second voice enrollment for slot
    G.activeSlot = slot;
    G.targetForm[slot] = 1;
    $("#replyCard").hidden = true;
    const sp = currentSpeakers()[slot];
    $("#badgeWho").textContent = `${sp.name} · ${sp.id}`;
    $("#badgeMeta").textContent = t().micRecording(3);
    $("#badge").className = "utterance-badge show hit";
    $("#speechLine").textContent = t().micListening;
    state.interval = setInterval(() => {
      state.secondsLeft = Math.max(1, state.secondsLeft - 1);
      $("#badgeMeta").textContent = t().micRecording(state.secondsLeft);
      renderVaults();
    }, 1000);
    state.timer = setTimeout(() => { if (recState === state) finishMicCapture(); }, 3200);
  }

  renderMicControls();
  renderVaults();
}

function finishMicCapture() {
  const r = stopCapture();
  if (!r) return;
  renderMicControls();

  const pcm = concatChunks(r.chunks);
  const vp = window.VoiceprintEngine?.extractVoiceprint(pcm, r.sr);
  if (!vp || !vp.ok) {
    showNotice(t().micTooShort, true);
    renderVaults();
    return;
  }

  if (r.kind === "enroll") {
    const id = ["001", "002", "003"][r.slot];
    const name = liveProfiles[r.slot]?.name || t().liveNames[r.slot];
    liveProfiles[r.slot] = {
      id, name, slot: r.slot,
      embedding: vp.embedding,
      strip: vp.strip,
      samples: (liveProfiles[r.slot]?.samples || 0) + 1,
      pitchHz: vp.pitchHz
    };
    selectedSlot = r.slot;
    G.activeSlot = r.slot;
    buildLabels();
    renderVaults();
    renderMicControls();
    renderPresets();
    showNotice(t().micEnrolled(name, vp.pitchHz), false);
    $("#speechLine").textContent = "";
    return;
  }

  // Turn mode: match captured real voiceprint against enrolled live speakers
  const enrolled = liveProfiles.filter(Boolean);
  const match = window.VoiceprintEngine.matchSpeakers(vp.embedding, enrolled);
  if (!match.matched) {
    const topScore = match.rows[0] ? match.rows[0].score.toFixed(2) : "0.00";
    showNotice(t().micUnsure(topScore), true);
    renderVaults();
    return;
  }

  const sp = match.matched;
  selectedSlot = sp.slot;
  const spokenText = (r.finalText + " " + r.interimText).trim();
  if (!spokenText) {
    G.activeSlot = sp.slot;
    renderVaults();
    renderPresets();
    showNotice(t().micNoAsr(sp.name, sp.id), true);
    $("#sayInput").focus();
    return;
  }

  runTurn(mode, sp.slot, spokenText, null, sp.score.toFixed(2));
}

function showNotice(msg, warn = false) {
  $("#badgeWho").textContent = liveMode ? t().badgeLive : t().badgeDemo;
  $("#badgeMeta").textContent = msg;
  $("#badge").className = "utterance-badge show" + (warn ? " warn" : " hit");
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
  const vault = activeVault();
  currentSpeakers().forEach((sp, i) => {
    const mems = vault[sp.id] || [];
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

    if (liveMode) {
      const ebtn = document.createElement("button");
      ebtn.type = "button";
      const isRecThis = recState && recState.kind === "enroll" && recState.slot === i;
      ebtn.className = "enroll-mini" + (isRecThis ? " recording" : "");
      ebtn.textContent = isRecThis ? t().micRecording(recState.secondsLeft)
        : liveProfiles[i] ? t().micReEnrollBtn : t().micEnrollBtn;
      ebtn.onclick = ev => {
        ev.stopPropagation();
        startMicCapture("enroll", i);
      };
      head.append(who, ebtn);
    } else {
      const st = document.createElement("span");
      st.className = "vault-state";
      st.textContent = isWriting ? t().vaultWriting
        : isReading ? t().vaultReading
        : isRecalled ? t().vaultRecalled
        : isMiss ? t().vaultMiss
        : isIsolated ? t().vaultIsolated
        : mems.length ? t().vaultStored(mems.length) : t().vaultEmpty;
      head.append(who, st);
    }

    const strip = document.createElement("div");
    strip.className = "strip";
    strip.setAttribute("aria-hidden", "true");
    const vals = liveMode ? (liveProfiles[i]?.strip || Array(24).fill(0.14)) : DEMO_STRIPS[i];
    vals.forEach(v => {
      const bar = document.createElement("i");
      bar.style.height = Math.max(2, Math.round(v * 10)) + "px";
      strip.append(bar);
    });

    const list = document.createElement("div");
    list.className = "mem-list";
    if (liveMode && !liveProfiles[i]) {
      const empty = document.createElement("span");
      empty.className = "mem-empty";
      empty.textContent = t().vaultUnenrolled;
      list.append(empty);
    } else if (!mems.length) {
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

function renderMicControls() {
  const enrolledCount = liveProfiles.filter(Boolean).length;
  const talking = !!(recState && recState.kind === "turn");
  $("#modeBadge").textContent = liveMode ? t().badgeLive : t().badgeDemo;
  $("#modeBadge").classList.toggle("live", liveMode);
  $("#micModeBtn").classList.toggle("active", liveMode);
  $("#micModeLabel").textContent = liveMode ? t().micExit : t().micEnter;
  $("#presets").hidden = liveMode;
  $("#micBar").hidden = !liveMode;
  $("#autoBtn").hidden = liveMode;

  if (liveMode) {
    $("#micTalkBtn").disabled = enrolledCount === 0 || (recState && recState.kind === "enroll");
    $("#micTalkBtn").classList.toggle("active", talking);
    $("#micTalkLabel").textContent = talking
      ? t().micStop
      : (mode === "remember" ? t().micTalkRemember : t().micTalkAsk);
    $("#micHint").textContent = enrolledCount === 0 ? t().micEnrollNeed : t().micReadyHint(enrolledCount);
  }
}

function renderPresets() {
  const sp = currentSpeakers()[selectedSlot];
  const box = $("#presets");
  box.replaceChildren();
  if (!liveMode) {
    const items = mode === "remember" ? sp.presetsRemember : sp.presetsAsk;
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
  }
  $("#sayInput").placeholder = liveMode
    ? t().phMicFallback(sp.name)
    : (mode === "remember" ? t().phRemember(sp.name) : t().phAsk(sp.name));
  $("#sendBtn").textContent = mode === "remember" ? t().sendRemember : t().sendAsk;
}

function renderSheet() {
  const buildList = (id, items) => {
    const ul = $(id);
    ul.replaceChildren();
    items.forEach(item => {
      const li = document.createElement("li");
      const mk = document.createElement("span");
      mk.className = "mk" + (item.ok ? "" : " dim");
      mk.textContent = item.ok ? "✓" : "—";
      const txt = document.createElement("span");
      txt.innerHTML = item.html;
      li.append(mk, txt);
      ul.append(li);
    });
  };
  buildList("#onlineList", t().onlinePoints);
  buildList("#localList", t().localPoints);
  $("#deployCmd").textContent = COMMANDS[osTab];
  $("#osUnix").setAttribute("aria-pressed", String(osTab === "unix"));
  $("#osWin").setAttribute("aria-pressed", String(osTab === "win"));
  $("#sheetRepoLink").href = t().sheetRepoHref;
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
  buildLabels();
  renderMicControls();
  renderVaults();
  renderPresets();
  renderSheet();
  if (!$("#traceLine").innerHTML.includes("POST ")) {
    $("#traceLine").textContent = liveMode ? t().traceLiveHint : t().traceDemoHint;
  }
}

function selectSpeaker(slot, userInitiated = false) {
  if (userInitiated) stopAuto();
  selectedSlot = slot;
  if (!liveMode || liveProfiles[slot]) G.activeSlot = slot;
  renderVaults();
  renderPresets();
}

function setMode(nextMode, userInitiated = false) {
  if (userInitiated) stopAuto();
  mode = nextMode;
  $("#modeRemember").setAttribute("aria-pressed", String(mode === "remember"));
  $("#modeAsk").setAttribute("aria-pressed", String(mode === "ask"));
  renderMicControls();
  renderPresets();
}

function toggleLiveMode(enable) {
  stopCapture();
  stopSpeech();
  ++turnToken;
  liveMode = enable;
  if (liveMode) {
    stopAuto();
    voiceEnabled = true;
    $("#voiceBtn").setAttribute("aria-pressed", "true");
    $("#voiceBtn").firstElementChild.textContent = t().btnVoiceOn;
    activeVaultState = {id: null, kind: null, matchedText: null};
    G.activeSlot = -1;
    G.beamSlot = -1;
    G.beamPower = 0;
    G.targetCore = 0.25;
    $("#replyCard").hidden = true;
    $("#speechLine").textContent = "";
    setFlowStep("");
    setCoreStatus(t().coreReady);
    const enrolledCount = liveProfiles.filter(Boolean).length;
    showNotice(enrolledCount ? t().micReadyHint(enrolledCount) : t().micEnrollNeed, false);
    $("#traceLine").textContent = t().traceLiveHint;
  } else {
    $("#traceLine").textContent = t().traceDemoHint;
    startAuto(true);
  }
  buildLabels();
  renderMicControls();
  renderVaults();
  renderPresets();
}

/* ---------- Core End-to-End Animated Flow ---------- */
const wait = ms => new Promise(resolve => setTimeout(resolve, reduce ? Math.min(ms, 80) : ms));

async function runTurn(turnMode, slot, text, explicitTag = null, realScore = null) {
  const token = ++turnToken;
  const sp = currentSpeakers()[slot];
  const vault = activeVault();
  selectedSlot = slot;
  mode = turnMode;
  $("#modeRemember").setAttribute("aria-pressed", String(mode === "remember"));
  $("#modeAsk").setAttribute("aria-pressed", String(mode === "ask"));
  renderMicControls();
  renderPresets();

  const score = realScore || (0.88 + ((slot * 3 + text.length) % 7) * 0.01).toFixed(2);
  $("#replyCard").hidden = true;
  activeVaultState = {id: null, kind: null, matchedText: null};
  Object.values(vault).forEach(arr => arr.forEach(m => { m.fresh = false; }));

  // Phase 1: Speaker lights up, voiceprint locks user_id
  G.activeSlot = slot;
  G.beamSlot = -1;
  G.beamPower = 0;
  G.targetCore = 0.28;
  G.targetLevel = 0.88;
  setFlowStep("speak");
  setCoreStatus(t().coreReady);

  $("#badgeWho").textContent = `${sp.name} · ${sp.id}`;
  $("#badgeMeta").textContent = liveMode ? t().matchScoreLive(score, sp.id) : t().matchScore(score, sp.id);
  $("#badge").className = "utterance-badge show hit";
  $("#speechLine").textContent = `“${text}”`;
  renderVaults();

  await wait(620);
  if (token !== turnToken) return;

  if (turnMode === "remember") {
    G.flowDir = 1.0;
    G.beamSlot = slot;
    G.beamPower = 1.0;
    G.targetCore = 1.0;
    G.targetLevel = 0.6;
    setFlowStep("store");
    setCoreStatus(t().coreStoring(sp.id));
    activeVaultState = {id: sp.id, kind: "write", matchedText: null};
    renderVaults();

    const ts = Date.now();
    const req = {
      app_id: "voiceprint_live",
      project_id: liveMode ? "mic_session" : "room_demo",
      session_id: `room__${sp.id}`,
      messages: [{sender_id: sp.id, sender_name: sp.name, role: "user", timestamp: ts, content: text}],
      async_mode: false
    };
    const res = {status: "ok", data: {status: "extracted", message_count: 1, user_id: sp.id}};
    showTrace("POST /api/v2/memory/add", req, res);

    await wait(800);
    if (token !== turnToken) return;

    const tag = explicitTag || compactTag(text);
    const existing = vault[sp.id].find(m => m.text === text);
    if (!existing) vault[sp.id].push({text, tag, ts, fresh: true});
    else { existing.fresh = true; existing.ts = ts; }

    activeVaultState = {id: sp.id, kind: null, matchedText: null};
    G.beamPower = 0.22;
    G.targetCore = 0.42;
    G.targetLevel = 0.12;
    renderVaults();
    return;
  }

  // Ask mode: Query probes Speaker -> EverOS Core (only searching matched user_id!)
  G.flowDir = 1.0;
  G.beamSlot = slot;
  G.beamPower = 0.95;
  G.targetCore = 0.95;
  G.targetLevel = 0.48;
  setFlowStep("recall");
  setCoreStatus(t().coreSearching(sp.id));
  const matches = searchVault(sp.id, text);
  activeVaultState = {id: sp.id, kind: "read", matchedText: matches[0]?.text || null};
  renderVaults();

  const req = {
    app_id: "voiceprint_live",
    project_id: liveMode ? "mic_session" : "room_demo",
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

  await wait(740);
  if (token !== turnToken) return;

  // Recall beam reverses (EverOS Core -> Speaker) and outputs answer
  G.flowDir = -1.0;
  G.beamSlot = slot;
  G.beamPower = matches.length ? 1.0 : 0.32;
  G.targetCore = matches.length ? 1.0 : 0.32;
  G.targetLevel = matches.length ? 0.72 : 0.12;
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

  await wait(1100);
  if (token !== turnToken) return;
  G.beamPower = 0.2;
  G.targetCore = 0.28;
  G.targetLevel = 0.0;
}

/* ---------- Auto Demo Loop ---------- */
function stopAuto() {
  autoPlaying = false;
  clearTimeout(autoTimer);
  autoTimer = null;
  $("#autoBtn").setAttribute("aria-pressed", "false");
}

async function stepAuto() {
  if (!autoPlaying || liveMode) return;
  const steps = t().script;
  if (scriptIndex >= steps.length) {
    autoTimer = setTimeout(() => {
      if (!autoPlaying || liveMode) return;
      clearDemoVaults();
      scriptIndex = 0;
      stepAuto();
    }, 2400);
    return;
  }
  const current = steps[scriptIndex++];
  await runTurn(current.mode, current.slot, current.text, current.tag || null);
  if (!autoPlaying || liveMode) return;
  autoTimer = setTimeout(stepAuto, current.mode === "ask" ? 1650 : 900);
}

function startAuto(fromScratch = false) {
  if (liveMode) return;
  stopSpeech();
  clearTimeout(autoTimer);
  if (fromScratch) {
    clearDemoVaults();
    scriptIndex = 0;
  }
  autoPlaying = true;
  $("#autoBtn").setAttribute("aria-pressed", "true");
  stepAuto();
}

function clearDemoVaults() {
  demoVault["001"] = [];
  demoVault["002"] = [];
  demoVault["003"] = [];
  activeVaultState = {id: null, kind: null, matchedText: null};
  renderVaults();
}

function clearLiveSession() {
  stopCapture();
  liveVault["001"] = [];
  liveVault["002"] = [];
  liveVault["003"] = [];
  liveProfiles[0] = null;
  liveProfiles[1] = null;
  liveProfiles[2] = null;
  activeVaultState = {id: null, kind: null, matchedText: null};
  buildLabels();
  renderMicControls();
  renderVaults();
}

/* ---------- Wire Events ---------- */
$("#micModeBtn").onclick = () => toggleLiveMode(!liveMode);
$("#micTalkBtn").onclick = () => startMicCapture("turn", selectedSlot);
$("#modeRemember").onclick = () => setMode("remember", true);
$("#modeAsk").onclick = () => setMode("ask", true);

$("#sayForm").onsubmit = e => {
  e.preventDefault();
  const val = $("#sayInput").value.trim();
  if (!val) return;
  if (liveMode && !liveProfiles[selectedSlot]) {
    showNotice(t().micEnrollNeed, true);
    return;
  }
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
  if (liveMode) clearLiveSession();
  else clearDemoVaults();
  G.activeSlot = -1;
  G.beamSlot = -1;
  G.beamPower = 0;
  G.targetCore = 0.16;
  G.targetLevel = 0;
  lastReply = null;
  $("#badge").className = "utterance-badge";
  $("#speechLine").textContent = "";
  $("#replyCard").hidden = true;
  setFlowStep("");
  setCoreStatus(t().coreReady);
  $("#traceLine").textContent = liveMode ? t().traceLiveHint : t().traceDemoHint;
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
  if (!liveMode) {
    if (wasAuto) startAuto(true);
    else {
      clearDemoVaults();
      t().script.slice(0, 3).forEach(s => {
        const sp = currentSpeakers()[s.slot];
        demoVault[sp.id].push({text: s.text, tag: s.tag, ts: Date.now(), fresh: false});
      });
      runTurn("ask", selectedSlot, t().script[3 + selectedSlot].text);
    }
  }
};

/* Deploy comparison modal */
const deploySheet = $("#deploySheet");
$("#openSheetTop").onclick = () => { renderSheet(); deploySheet.showModal(); };
$("#openSheetFoot").onclick = () => { renderSheet(); deploySheet.showModal(); };
$("#closeSheet").onclick = () => deploySheet.close();
deploySheet.addEventListener("click", e => { if (e.target === deploySheet) deploySheet.close(); });
$("#osUnix").onclick = () => { osTab = "unix"; renderSheet(); };
$("#osWin").onclick = () => { osTab = "win"; renderSheet(); };
$("#copyCmd").onclick = async () => {
  try {
    await navigator.clipboard.writeText(COMMANDS[osTab]);
    $("#copyCmd").textContent = t().btnCopied;
    setTimeout(() => { $("#copyCmd").textContent = t().btnCopy; }, 1800);
  } catch {}
};

window.addEventListener("pagehide", () => { stopCapture(); stopSpeech(); });

/* ---------- Boot ---------- */
try { initGL(); } catch { showFallback(); }
applyLocale();
$("#traceLine").textContent = t().traceDemoHint;
requestAnimationFrame(frame);

if (autoPlaying) {
  autoTimer = setTimeout(stepAuto, 450);
} else {
  t().script.slice(0, 3).forEach(s => {
    const sp = currentSpeakers()[s.slot];
    demoVault[sp.id].push({text: s.text, tag: s.tag, ts: Date.now(), fresh: false});
  });
  runTurn("ask", 0, t().script[3].text);
}
