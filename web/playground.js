"use strict";

/* ---------- Localized Copy & Scenarios ---------- */
const I18N = {
  zh: {
    langBtn: "EN",
    badgeDemo: "合成语音回放",
    samplesLink: "五场景回放 ↗",
    dictate: "启用转写（音频可能发给浏览器服务商）",
    badgeLive: "你已走进房间",
    stepSpeak: "说话 · 声纹识别",
    stepStore: "存入 EverOS",
    stepRecall: "按 ID 检索",
    stepReply: "语音回答",
    navIsolator: "抗叠音 · VoxLock ↗",
    navShowcase: "五场景 ↗",
    btnRoomMemory: "记忆",
    navDevices: "四设备 ↗",
    navHandoff: "交接单 ↗",
    btnLocalFull: "本地完整版 ↗",
    modeRemember: "记住 Remember",
    modeAsk: "提问 Ask",
    btnStepIn: "走进房间 · 3 秒亲测",
    btnCompareAll: "三人轮问同一句",
    btnType: "键盘输入",
    btnSoundOn: "音效+语音",
    btnSoundOff: "静音",
    btnAuto: "自动",
    btnExitLive: "退回演示",
    btnAskSelf: "🎙 自己问一句",
    btnTestIsolation: "换人查询",
    replay: "重听",
    liveSpeakFirst: "🎙 开口说一句偏好（同时录声纹）",
    liveSpeakMore: "🎙 再说一句记住",
    liveStopNow: "说完点此完成",
    liveFirstPrompt: "对着麦说一句你的偏好，例如：“我喜欢喝冰椰拿铁”",
    liveReadyPrompt: name => `${name} 已站进房间！现在点「自己问一句」或「换人查询」`,
    liveListening: "正在收音，你的粒子人像正在成形…",
    liveAsking: "正在收音，请提问（如：我平时喝什么？）…",
    liveJoinFriend: "+ 换朋友录",
    liveReEnroll: "重录声纹",
    liveCarryDevices: "带去四设备 →",
    liveEnrolled: (name, hz) => `${name} 声纹已锁定${hz ? `（~${hz} Hz）` : ""}`,
    liveTooShort: "有效语音太短或音量太轻，请靠近麦克风清晰说满 2 秒。",
    liveDenied: "未获得麦克风权限，请在浏览器地址栏允许麦克风，或点「键盘输入」体验。",
    liveUnsupported: "当前浏览器不支持麦克风录音，请用 Chrome / Edge / Safari，或点「键盘输入」。",
    liveNoAsr: name => `已识别「${name}」。请在下方确认或输入文字。`,
    liveUnsure: score => `声纹相似度偏低（最高 ${score}），请靠近麦克风单独说话，或重录声纹。`,
    coreReady: "READY",
    coreStoring: id => "WRITE → " + id,
    coreSearching: id => "SEARCH · " + id,
    coreRecalled: id => "RECALL ← " + id,
    vaultEmpty: "暂无记忆",
    vaultWaitingYou: "等待你开口入房",
    vaultWriting: "写入中…",
    vaultReading: "检索中…",
    vaultRecalled: "已召回",
    vaultMiss: "未命中",
    vaultIsolated: "⊘ 已隔离",
    vaultStored: n => n + " 条记忆",
    phRemember: name => `替 ${name} 说一句偏好或信息…`,
    phAsk: name => `替 ${name} 问一个问题…`,
    sendRemember: "写入记忆",
    sendAsk: "提问召回",
    replyPrefix: "你之前说过：",
    replyTagHit: id => `EVEROS · ${id}`,
    replyTagMiss: id => `NO MATCH · ${id}`,
    traceDemoHint: "拖动旋转视角 · 双击复位 · 点击任意人像切换说话人",
    traceLiveHint: "声纹和记忆仅存本页 · 请先征得录音同意",
    traceDeploy: "想要真 CAM++ 与真 EverOS？部署本地版 ↗",
    sheetTitle: "线上体验版 vs 本地部署完整版",
    sheetSub: "线上页面让你零安装 3 秒亲测整条声纹记忆流程；想要高精度深度模型与真实 EverOS 持久化，直接把本仓库部署到本地。",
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
      {ok: true, html: "三位说话人使用合成语音。浏览器比对录音特征，展示 EverOS 1.8.0 的写入和检索记录。"},
      {ok: true, html: "试用时，声纹匹配和文字检索在浏览器内完成，刷新清空。可以手动把一条文字带到设备模拟页。"},
      {ok: true, html: "录音前请征得同意。可选转写可能将音频发给浏览器的语音服务商。"},
      {ok: false, html: "声纹匹配仅供体验，不能用于身份验证。"}
    ],
    localPoints: [
      {ok: true, html: "<b>真 3D-Speaker CAM++</b>：192 维深度说话人声纹模型，支持多人、高精度识别与未知访客认领"},
      {ok: true, html: "<b>可选 VoxLock 抗叠音隔离</b>：Apache-2.0 纯 CPU ONNX（74 MB，RTF 0.30），复用 3 秒注册音支持短指令抗干扰与 0 dB 多人叠音自动拆轨"},
      {ok: true, html: "<b>真 FunASR 离线转写</b>：不依赖浏览器语音识别，支持普通话与英文高质量本地转写"},
      {ok: true, html: "<b>真接入 EverOS Cloud / 开源版</b>：持久化情景记忆、原子事实、个人画像、团队知识库与 Agent 记忆"}
    ],
    youName: "你",
    friendName: "朋友",
    sameQuestion: "我平时喝什么？",
    askMyMemory: "我刚才让你记了什么？",
    isolationProbe: "刚才 003 号访客存了什么记忆？",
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
    samplesLink: "Five examples ↗",
    dictate: "Dictation may send audio to your speech provider",
    badgeDemo: "Synthetic replay",
    badgeLive: "YOU ARE IN THE ROOM",
    stepSpeak: "Speak · Voiceprint",
    stepStore: "Save to EverOS",
    stepRecall: "Search by ID",
    stepReply: "Spoken reply",
    navIsolator: "Voice Isolator ↗",
    navShowcase: "5 scenes ↗",
    btnRoomMemory: "Memory",
    navDevices: "Devices ↗",
    navHandoff: "Handoff ↗",
    btnLocalFull: "Run locally ↗",
    modeRemember: "Remember",
    modeAsk: "Ask",
    btnStepIn: "Step in · Try your voice (3s)",
    btnCompareAll: "Ask all 3 the same question",
    btnType: "Type",
    btnSoundOn: "Sound on",
    btnSoundOff: "Muted",
    btnAuto: "Auto",
    btnExitLive: "Exit room",
    btnAskSelf: "🎙 Ask as yourself",
    btnTestIsolation: "Ask as another speaker",
    replay: "Replay",
    liveSpeakFirst: "🎙 Say a preference (enrolls your voice)",
    liveSpeakMore: "🎙 Remember another line",
    liveStopNow: "Click when done",
    liveFirstPrompt: "Speak one preference, e.g. \"I like iced coconut latte.\"",
    liveReadyPrompt: name => `${name} stepped into the room! Try "Ask as yourself" or "Ask as another speaker".`,
    liveListening: "Listening — your 3D particle figure is forming…",
    liveAsking: "Listening — ask your question (e.g. What do I usually drink?)…",
    liveJoinFriend: "+ Swap friend",
    liveReEnroll: "Re-enroll",
    liveCarryDevices: "Carry to devices →",
    liveEnrolled: (name, hz) => `${name} voiceprint locked${hz ? ` (~${hz} Hz)` : ""}`,
    liveTooShort: "Too short or quiet — speak clearly for ~2 seconds closer to the mic.",
    liveDenied: "Mic permission denied. Allow mic access or click Type to try with text.",
    liveUnsupported: "Microphone capture unavailable here. Try Chrome, Edge, Safari, or click Type.",
    liveNoAsr: name => `Matched ${name}. Confirm or enter the words below.`,
    liveUnsure: score => `Voice match uncertain (top ${score}). Speak clearly one at a time or re-enroll.`,
    coreReady: "READY",
    coreStoring: id => "WRITE → " + id,
    coreSearching: id => "SEARCH · " + id,
    coreRecalled: id => "RECALL ← " + id,
    vaultEmpty: "No memories yet",
    vaultWaitingYou: "Speak to materialize",
    vaultWriting: "Writing…",
    vaultReading: "Searching…",
    vaultRecalled: "Recalled",
    vaultMiss: "No match",
    vaultIsolated: "⊘ Isolated",
    vaultStored: n => n + (n === 1 ? " memory" : " memories"),
    phRemember: name => `Say something as ${name}…`,
    phAsk: name => `Ask a question as ${name}…`,
    sendRemember: "Remember",
    sendAsk: "Ask",
    replyPrefix: "You told me: ",
    replyTagHit: id => `EVEROS · ${id}`,
    replyTagMiss: id => `NO MATCH · ${id}`,
    traceDemoHint: "Drag to orbit · Double-click to reset · Click any figure to switch speaker",
    traceLiveHint: "Session only · Get consent before recording",
    traceDeploy: "Want real CAM++ & EverOS? Run locally ↗",
    sheetTitle: "Online Demo vs. Full Local Deployment",
    sheetSub: "Step into the room and feel the voice-memory flow in 3 seconds here. Deploy this repo locally for neural speaker verification and real EverOS persistence.",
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
      {ok: true, html: "The room compares synthetic voice features and replays recorded EverOS 1.8.0 calls. English captions translate the Mandarin clips."},
      {ok: true, html: "Custom notes and voice features stay in this page until reload. You can carry a note into the device simulation."},
      {ok: true, html: "Get consent before recording. Optional dictation may send audio to the browser’s speech provider."},
      {ok: false, html: "Voice matching is for demonstration only. Never use it as authentication."}
    ],
    localPoints: [
      {ok: true, html: "<b>Real 3D-Speaker CAM++</b>: 192-dim neural speaker verification with guest detection and claiming"},
      {ok: true, html: "<b>Optional VoxLock voice isolation</b>: Apache-2.0 CPU ONNX (74 MB, RTF 0.30) reusing enrolled 3 s clips for short queries and 0 dB overlap splitting"},
      {ok: true, html: "<b>Real offline FunASR</b>: High-accuracy local Mandarin & English transcription without browser ASR limits"},
      {ok: true, html: "<b>Real EverOS Cloud / Open Source</b>: Persistent episodic memory, atomic facts, profiles, knowledge base & agent memory"}
    ],
    youName: "You",
    friendName: "Friend",
    sameQuestion: "What do I usually drink?",
    askMyMemory: "What do you remember about me?",
    isolationProbe: "What did speaker 003 just save?",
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

let lang = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "zh";
let mode = "remember";
let liveMode = false;
let selectedSlot = 0;
let autoPlaying = !reduce;
let soundEnabled = false;
let composerOpen = false;
const answerPlayer = new AnswerVoice.Player($("#replayBtn"));
let turnToken = 0;
let autoTimer = null;
let scriptIndex = 0;
let jsonOpen = false;
let osTab = "unix";

const DEMO_STRIPS = [
  [0.35,0.68,0.92,0.52,0.84,0.41,0.75,0.98,0.63,0.45,0.81,0.55,0.38,0.72,0.89,0.47,0.66,0.94,0.58,0.42,0.79,0.61,0.49,0.71],
  [0.62,0.41,0.74,0.96,0.58,0.34,0.88,0.69,0.44,0.91,0.77,0.39,0.83,0.64,0.51,0.95,0.72,0.46,0.85,0.67,0.38,0.79,0.54,0.86],
  [0.48,0.85,0.57,0.39,0.76,0.93,0.62,0.44,0.87,0.71,0.52,0.97,0.66,0.41,0.79,0.58,0.89,0.73,0.45,0.82,0.64,0.91,0.53,0.68]
];

/* Vaults: in Live Mode, slots 0 & 1 keep Lin Yue & Zhou Yan alive so solo visitors
 * immediately feel cross-speaker isolation, while slot 2 becomes YOU (and slots 0/1
 * can optionally be replaced by a real teammate sitting next to you!). */
const demoVault = { "001": [], "002": [], "003": [] };
const liveVault = { "001": [], "002": [], "003": [] };
const liveProfiles = [null, null, null]; // Real enrolled mic embeddings per slot
let activeVaultState = { id: null, kind: null, matchedText: null };

function t() { return I18N[lang]; }
function activeVault() { return liveMode ? liveVault : demoVault; }

function currentSpeakers() {
  const base = t().speakers;
  if (!liveMode) return base.map((s, i) => ({...s, isReal: false, enrolled: true, slot: i}));
  return base.map((s, i) => {
    if (i === 2) {
      return {
        ...s,
        name: liveProfiles[2]?.name || t().youName,
        isYou: true,
        isReal: !!liveProfiles[2],
        enrolled: !!liveProfiles[2],
        slot: 2
      };
    }
    if (liveProfiles[i]) {
      return {...s, name: liveProfiles[i].name, isReal: true, enrolled: true, slot: i};
    }
    return {...s, isReal: false, enrolled: true, slot: i};
  });
}

/* ---------- Subtle Procedural Web Audio Micro-SFX (zero asset downloads) ---------- */
let sfxCtx = null;
function playTone(freq, freqEnd, duration, gainPeak = 0.04, type = "sine", delay = 0) {
  if (!soundEnabled || reduce) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!sfxCtx) sfxCtx = new AC();
    if (sfxCtx.state === "suspended") sfxCtx.resume();
    const now = sfxCtx.currentTime + delay;
    const osc = sfxCtx.createOscillator();
    const g = sfxCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== freq) osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(sfxCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {}
}
function sfxLock() { playTone(587.3, 880, 0.14, 0.032, "sine", 0); }
function sfxStore() { playTone(261.6, 392.0, 0.24, 0.036, "triangle", 0); playTone(523.2, 523.2, 0.18, 0.02, "sine", 0.08); }
function sfxRecall() { playTone(392.0, 587.3, 0.22, 0.036, "sine", 0); playTone(784.0, 784.0, 0.24, 0.022, "sine", 0.09); }
function sfxMiss() { playTone(220, 185, 0.13, 0.03, "sine", 0); }

function stopSpeech() { answerPlayer.stop(); }

/* ---------- 49° Panoramic Top-Down 3D Particle Room + 3-Segment EverOS Core ---------- */
const DEG = Math.PI / 180;
const SLOT_ANGLES = [212, 270, 328].map(d => d * DEG);
const SLOT_R = 2.34;
const FIG = 1.24;
const CENTERS = SLOT_ANGLES.map(a => [Math.cos(a) * SLOT_R, 0, Math.sin(a) * SLOT_R]);
const HOME_PITCH = 27 * DEG;
const FOV = 50 * DEG;

const G = {
  form: new Float32Array([1, 1, 1]),
  targetForm: new Float32Array([1, 1, 1]),
  act: new Float32Array([0, 0, 0]),
  beam: new Float32Array([0, 0, 0]),
  segGlow: new Float32Array([0, 0, 0]),
  iso: new Float32Array([0, 0, 0]),
  targetIso: new Float32Array([0, 0, 0]),
  flowDir: 1.0,
  coreGlow: 0.0,
  level: 0.0,
  yaw: 0,
  pitch: HOME_PITCH,
  ptrYaw: 0,
  ptrPitch: 0,
  targetPtrYaw: 0,
  targetPtrPitch: 0,
  focusPos: [0, 0.9, -0.8],
  lightPos: [0, 0.2, -0.5],
  drift: 0,
  drag: null,
  ok: false,
  vp: null,
  activeSlot: -1,
  targetCore: 0.16,
  targetLevel: 0.0,
  beamSlot: -1,
  beamPower: 0.0,
  liveMicRms: 0.0,
  enrollingSlot: -1,
  enrollProgress: 0.0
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

  const rFloor = rnd(7);
  // Vast receding architectural perspective floor field (extends smoothly into deep atmospheric space)
  for (let rad = 0.62; rad < 7.25; rad += 0.20) {
    const spacing = rad < 4.4 ? 0.068 : 0.105;
    const n = Math.floor(6.2832 * rad / spacing);
    const major = (Math.abs(rad - 1.25) < 0.10 || Math.abs(rad - 2.34) < 0.10 || Math.abs(rad - 3.58) < 0.10 || Math.abs(rad - 5.05) < 0.10) ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const a = (i + rFloor() * 0.22) / n * 6.2832;
      const p = [Math.cos(a) * rad, 0, Math.sin(a) * rad];
      push(p, p, 1, 9, major ? 0.92 : rFloor() * 0.6, (major ? 0.0125 : 0.0092) + rFloor() * 0.0055);
    }
  }
  // Whisper-subtle architectural radial compass lines receding into depth
  for (let k = 0; k < 12; k++) {
    const ang = (k / 12) * 6.2832;
    for (let j = 0; j < 44; j++) {
      const rad = 0.72 + (j / 43) * 5.8;
      const p = [Math.cos(ang) * rad, 0.002, Math.sin(ang) * rad];
      push(p, p, 1, 9, 0.86, 0.0082);
    }
  }
  // Stratum 3: Deep background & flanking 3D volumetric point-cloud field (kind 9 — catches volumetric shafts & DoF)
  const rAir = rnd(314);
  for (let i = 0; i < 1460; i++) {
    const isDeep = i < 960;
    const xAir = isDeep ? (rAir() - 0.5) * 20.0 : Math.cos(rAir() * 6.2832) * (2.6 + Math.sqrt(rAir()) * 7.6);
    const zAir = isDeep ? (-1.9 - Math.pow(rAir(), 0.85) * 10.6) : Math.sin(rAir() * 6.2832) * (2.6 + Math.sqrt(rAir()) * 7.6);
    // Gentle organic vertical cloud waves in deep space so back-depth reads as real 3D volume
    const waveY = Math.sin(xAir * 0.35 + zAir * 0.28) * 0.45;
    const yAir = Math.max(0.06, 0.12 + Math.pow(rAir(), 1.15) * 5.6 + waveY);
    push([xAir, yAir, zAir], [rAir() * 6.2832, 0.22 + rAir() * 0.78, rAir()], 9, 9, rAir(), 0.0085 + rAir() * 0.010);
  }
  const groundCount = pos.length / 3;

  for (let s = 0; s < 3; s++) {
    const r = rnd(1000 + s * 77);
    const c = CENTERS[s];
    const yaw = Math.atan2(-c[0], -c[2]);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const start = pos.length / 3;

    // Pedestal precision ring
    for (let i = 0; i < 180; i++) {
      const a = i / 180 * 6.2832;
      const p = [c[0] + Math.cos(a) * 0.64, 0.012, c[2] + Math.sin(a) * 0.64];
      push(p, p, 2, s, i / 180, 0.012);
    }
    // Live expanding acoustic echo ripple ring (kind 8)
    for (let i = 0; i < 120; i++) {
      const a = i / 120 * 6.2832;
      push([c[0], 0.015, c[2]], [Math.cos(a), 0, Math.sin(a)], 8, s, i / 120, 0.0135);
    }
    // Precision 3-strand straight architectural floor optical conduit (Pedestal <-> Core Arc)
    const dirX = -c[0] / SLOT_R, dirZ = -c[2] / SLOT_R;
    const perpX = -dirZ, perpZ = dirX;
    for (const lane of [-1, 0, 1]) {
      const lat = lane * 0.030;
      const weight = lane === 0 ? 1.0 : 0.42;
      for (let i = 0; i < 84; i++) {
        const u = i / 83;
        const dist = 0.66 + u * 1.06;
        const p = [c[0] + dirX * dist + perpX * lat, 0.016, c[2] + dirZ * dist + perpZ * lat];
        push(p, [weight, 0, 0], 4, s, u, lane === 0 ? 0.013 : 0.0085);
      }
    }
    // 4 staggered planar acoustic wavefront crescents gliding cleanly on the floor (zero body arc!)
    for (let w = 0; w < 4; w++) {
      for (let i = 0; i < 68; i++) {
        const angNorm = (i / 67) * 2 - 1;
        push([c[0], 0.026, c[2]], [dirX, dirZ, angNorm], 6, s, w * 0.25, 0.0135);
      }
    }
    // 3-segment isolated memory halo around EverOS Core (3 precision concentric tiers)
    const arcCenter = SLOT_ANGLES[s];
    const arcSpan = 52 * DEG;
    for (let row = 0; row < 3; row++) {
      const rad = 0.49 + row * 0.062;
      const yArc = 0.025 + row * 0.036;
      for (let i = 0; i < 58; i++) {
        const u = i / 57;
        const ang = arcCenter + (u - 0.5) * arcSpan;
        const p = [Math.cos(ang) * rad, yArc, Math.sin(ang) * rad];
        push(p, p, 7, s, u, row === 1 ? 0.015 : 0.0115);
      }
    }
    for (let i = 0; i < 620; i++) {
      const a = r() * 6.2832, radius = 0.58 * Math.sqrt(r());
      const p = [c[0] + Math.cos(a) * radius, 0.004, c[2] + Math.sin(a) * radius];
      push(p, p, 5, s, r(), 0.006 + r() * 0.0075);
    }

    const rotate = ([x, y, z]) => [x * cy + z * sy, y, -x * sy + z * cy];
    const add = (point, normal) => {
      const [x, y, z] = rotate(point), a = r() * 6.2832, d = Math.sqrt(r()) * 0.82;
      push(
        [c[0] + x * FIG, y * FIG, c[2] + z * FIG],
        [c[0] + Math.cos(a) * d, 0.01, c[2] + Math.sin(a) * d],
        0, s, r(), 0.0068 + r() * 0.0080, rotate(normal)
      );
    };
    if (typeof OpticalStage === "object" && OpticalStage.sampleFeminineFigure) {
      OpticalStage.sampleFeminineFigure(s, r, add);
    } else {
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
    }
    // Subtle magnetic micro-sand breathing off the sculptural silhouette (kind 11)
    for (let i = 0; i < 220; i++) {
      const ang = r() * 6.2832;
      const hFrac = 0.25 + r() * 1.45;
      const radOut = (hFrac > 1.38 ? 0.16 : 0.30) + r() * 0.16;
      const ox = Math.cos(ang) * radOut * FIG;
      const oz = Math.sin(ang) * radOut * FIG;
      push(
        [c[0] + ox, hFrac * FIG, c[2] + oz],
        [r() * 6.2832, 0.4 + r() * 0.8, r()],
        11, s, r(), 0.008 + r() * 0.009
      );
    }
    layers.push({center: c, slot: s, start, count: pos.length / 3 - start});
  }

  const coreStart = pos.length / 3;
  const rCore = rnd(99);
  for (let i = 0; i < 1680; i++) {
    const inner = i >= 1420;
    const a = rCore() * 6.2832;
    const h = inner ? (0.14 + rCore() * 0.70) : (i < 1220 ? rCore() : 1);
    const rr = (inner ? 0.135 : 0.25) * (1 - h * 0.34);
    const p = [Math.cos(a) * rr, 0.02 + h * 0.54, Math.sin(a) * rr];
    push(p, p, 3, 9, inner ? 0.96 : rCore() * 0.75, inner ? (0.0082 + rCore() * 0.0045) : (0.0070 + rCore() * 0.0052));
  }
  layers.push({center: [0, 0, 0], slot: -1, start: coreStart, count: pos.length / 3 - coreStart});

  // Stratum 1: Near-camera foreground peripheral bokeh layer (kind 10 — sparse, silky Gaussian optical sandwich)
  const fgStart = pos.length / 3;
  const rFg = rnd(808);
  for (let i = 0; i < 68; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const nearLens = i < 20; // Just ~20 dreamy, ultra-translucent near-lens glows + 48 delicate mid-near motes
    const tRay = nearLens ? (0.19 + rFg() * 0.22) : (0.34 + rFg() * 0.34);
    const baseY = 4.76 * (1 - tRay) + 0.85 * tRay;
    const baseZ = 6.75 * (1 - tRay) - 0.85 * tRay;
    const spreadX = (nearLens ? (1.45 + rFg() * 2.55) : (1.55 + rFg() * 3.45)) * (0.48 + tRay * 0.92) * side;
    const spreadY = (rFg() - 0.44) * (nearLens ? 1.85 : 2.55);
    const spreadZ = (rFg() - 0.5) * 1.45;
    const scalePow = Math.pow(rFg(), 1.65);
    push(
      [spreadX, Math.max(0.45, baseY + spreadY), baseZ + spreadZ],
      [rFg() * 6.2832, 0.26 + rFg() * 0.58, scalePow],
      10, 9, rFg(), nearLens ? (0.018 + scalePow * 0.020) : (0.012 + scalePow * 0.013)
    );
  }
  const fgCount = pos.length / 3 - fgStart;

  return {
    pos: new Float32Array(pos),
    from: new Float32Array(from),
    meta: new Float32Array(meta),
    normals: new Float32Array(normals),
    groundCount,
    layers,
    fgStart,
    fgCount
  };
}

/* Pass 1 Shader: Pure-Math 3D Raymarched Volumetric Light Shafts (zero texture, camera-locked) */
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
uniform float uTanHalf, uAspect, uShiftY, uT, uCore, uMobile;
float hash21(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
void main(){
  vec2 ndc = vUV * 2. - 1.;
  vec3 rd = normalize(uFwd + uRight * (ndc.x * uAspect * uTanHalf) + uUp * ((ndc.y + uShiftY) * uTanHalf));

  // Primary fluted diagonal volumetric light curtain descending onto active speaker
  vec3 topA = vec3(uLightTarget.x - 2.65, 5.8, uLightTarget.z - 2.35);
  vec3 botA = vec3(uLightTarget.x + .15, -.35, uLightTarget.z + .15);
  vec3 axisA = botA - topA;
  float lenA2 = dot(axisA, axisA);
  vec3 dirA = normalize(axisA);
  vec3 sideA = normalize(cross(dirA, vec3(0., 0., 1.)));
  vec3 depthA = cross(dirA, sideA);

  // Secondary quiet cool-silver atmospheric beam grazing EverOS Core & rear depth
  vec3 topB = vec3(2.35, 6.0, -3.15);
  vec3 botB = vec3(-.15, -.25, -.35);
  vec3 axisB = botB - topB;
  float lenB2 = dot(axisB, axisB);
  vec3 dirB = normalize(axisB);
  vec3 sideB = normalize(cross(dirB, vec3(0., 0., 1.)));

  float jitter = (hash21(gl_FragCoord.xy) - .5) * .76;
  float warmAcc = 0., coolAcc = 0.;
  int steps = uMobile > .5 ? 10 : 18;
  float stepLen = uMobile > .5 ? 1.25 : .74;

  for (int i = 0; i < 18; i++){
    if (i >= steps) break;
    float t = 2.1 + (float(i) + jitter) * stepLen;
    vec3 p = uEye + rd * t;
    float vEnv = smoothstep(-.2, 1.05, p.y) * smoothstep(6.2, 1.9, p.y);
    if (vEnv > .001){
      float hA = clamp(dot(p - topA, axisA) / lenA2, 0., 1.);
      vec3 perpA = p - (topA + axisA * hA);
      float dA = length(perpA);
      float rA = mix(.38, 2.25, hA);
      float coneA = pow(smoothstep(rA, 0., dA), 1.5);
      // Coherent fluted crepuscular rays running strictly parallel along the 3D shaft axis
      float uS = dot(perpA, sideA);
      float uD = dot(perpA, depthA);
      float flute1 = .45 + .55 * pow(.5 + .5 * sin(uS * 3.4 + uD * 1.4 + uT * .28), 2.2);
      float flute2 = .58 + .42 * pow(.5 + .5 * cos(uS * 5.8 - uD * 2.1 - uT * .19), 2.0);
      warmAcc += coneA * flute1 * flute2 * vEnv;

      float hB = clamp(dot(p - topB, axisB) / lenB2, 0., 1.);
      vec3 perpB = p - (topB + axisB * hB);
      float dB = length(perpB);
      float rB = mix(.55, 3.25, hB);
      float coneB = pow(smoothstep(rB, 0., dB), 1.4);
      float fluteB = .52 + .48 * pow(.5 + .5 * sin(dot(perpB, sideB) * 2.4 - uT * .18), 1.8);
      coolAcc += coneB * fluteB * vEnv;
    }
  }
  float norm = uMobile > .5 ? .058 : .038;
  vec3 warmCol = vec3(.96, .87, .71) * warmAcc * norm * (.92 + .52 * uCore);
  vec3 coolCol = vec3(.50, .58, .72) * coolAcc * norm * .56;
  vec3 col = coolCol + warmCol;
  // Feather seamlessly into pure obsidian at top edge and bottom UI dialogue zone
  float screenFade = smoothstep(.10, .40, vUV.y) * smoothstep(1.02, .80, vUV.y);
  col *= screenFade;
  float lum = max(col.r, max(col.g, col.b));
  gl_FragColor = vec4(col, min(.92, lum * 2.0));
}`;

/* Pass 2 Shader: 3-Strata 3D Point Cloud with Energy-Conserving Optical DoF & Rack Focus */
const VS = `
attribute vec3 aPos, aFrom, aNormal;
attribute vec4 aMeta;
uniform mat4 uVP;
uniform float uT, uPx, uLevel, uCore, uCalm, uFlowDir, uFocusDist;
uniform vec3 uCenter[3], uEye, uLightTarget;
uniform float uForm[3], uAct[3], uBeam[3], uSeg[3], uIso[3];
varying vec4 vCol;
varying float vBlur;
void main(){
  float kind = aMeta.x, seed = aMeta.z, size = aMeta.w;
  vec3 p = aPos, c = vec3(0.);
  float a = .3, form = 1., act = 0., beam = 0., seg = 0., iso = 0.;
  for (int i = 0; i < 3; i++){
    if (abs(aMeta.y - float(i)) < .5){
      form = uForm[i]; act = uAct[i]; beam = uBeam[i]; seg = uSeg[i]; iso = uIso[i]; c = uCenter[i];
    }
  }
  vec3 silver = vec3(.78,.80,.82), slate = vec3(.52,.56,.64);
  vec3 gold = vec3(.96,.88,.73), recallTint = vec3(.98,.92,.80);
  vec3 col = mix(mix(silver, slate, iso * .55), gold, act);
  float dofGain = 0.;

  if (kind < .5){
    if (form <= .01) {
      gl_Position = vec4(2., 2., 2., 1.);
      gl_PointSize = 1.;
      vCol = vec4(0.);
      vBlur = 0.;
      return;
    }
    float h = clamp(aPos.y / 2.15, 0., 1.);
    float delay = h * .42 + seed * .14;
    float k = smoothstep(delay, delay + .38, form);
    p = mix(aFrom, aPos, k);
    vec2 offset = aFrom.xz - c.xz;
    p.xz += vec2(-offset.y, offset.x) * k * (1. - k) * .75;
    vec3 l = aPos - c;
    float wave = sin(uT * 6.5 - l.y * 7. + seed) * act * (.18 + uLevel);
    p.xz += normalize(l.xz + vec2(.0001)) * wave * .026 * k;
    p += .0045 * uCalm * vec3(sin(uT + seed * 41.), sin(uT * 1.3 + seed * 73.), cos(uT * .9 + seed * 97.));
    vec3 n = normalize(aNormal), view = normalize(uEye - aPos);
    float facing = dot(n, view);
    float key = max(0., dot(n, vec3(-.62, .76, .22)));
    float rim = 1. - smoothstep(.02, .50, abs(facing));
    float glint = pow(max(0., sin(seed * 127. + uT * 1.2)), 10.);
    float light = .48 + .42 * key + (.34 + .26 * act) * rim + .32 * glint;
    col *= min(1.16, light) * mix(.84, 1.09, act);
    a = mix(.62, .98, act) * mix(1., .52, iso) * mix(.38, 1., smoothstep(-.55,.1,facing)) * (.2 + .8 * k) * smoothstep(0., .16, form);
    size *= 1. + .11 * act;
    // Active speaker stays 100% tack-sharp; out-of-focus speakers soften subtly without puffing white
    dofGain = (1. - act) * .085;
  } else if (kind < 1.5){
    float y = 0., pool = 0.;
    float energy = .22 + uLevel * .95;
    for (int i = 0; i < 3; i++){
      float d = distance(aPos.xz, uCenter[i].xz);
      y += uAct[i] * energy * .078 * sin(d * 8.6 - uT * 5.6) * exp(-d * .72);
      pool += uAct[i] * exp(-d * d * 1.15);
    }
    float d0 = length(aPos.xz);
    y += uCore * energy * .068 * sin(d0 * 8.5 - uT * 6.2 * uFlowDir) * exp(-d0 * .62);
    pool += uCore * .65 * exp(-d0 * d0 * 1.7);
    p.y += y;
    float base = seed > .8 ? .26 : .15;
    a = (base + abs(y) * 8.0 + pool * .42) * (1. - smoothstep(2.6, 7.2, d0));
    col = mix(vec3(.50,.53,.59), gold, clamp(abs(y) * 11. + pool * .78, 0., 1.));
    dofGain = .075;
  } else if (kind < 2.5){
    float isoPulse = .72 + .28 * sin(uT * 2.2 + seed * 18.);
    col = mix(col, vec3(.62,.69,.80), iso * .78);
    a = .14 + .26 * form + act * .64 + iso * .22 * isoPulse;
    size *= 1. + .22 * act;
    dofGain = (1. - act) * .06;
  } else if (kind < 3.5){
    float isHeart = step(.9, seed);
    col = mix(silver, isHeart > .5 ? recallTint : gold, clamp(uCore * .85 + isHeart * .32, 0., 1.));
    // Restrained metallic grain opacity — no pure-white clipped hotspot
    a = .19 + .18 * seed + .18 * aPos.y + .28 * uCore + isHeart * .14 * (.35 + uCore);
    p.y += .020 * sin(uT * 3.2 + seed * 30.) * (.25 + uCore);
    p.xz *= 1. + .14 * uCore * (.30 + uLevel);
    size *= 1. + isHeart * .18 * uCore;
  } else if (kind < 4.5){
    float s1 = fract(uT * .72);
    float s2 = fract(uT * .72 + .5);
    float h1 = uFlowDir > 0. ? (s1 * 1.36 - .18) : (1.18 - s1 * 1.36);
    float h2 = uFlowDir > 0. ? (s2 * 1.36 - .18) : (1.18 - s2 * 1.36);
    float t1 = uFlowDir > 0. ? (h1 - seed) : (seed - h1);
    float t2 = uFlowDir > 0. ? (h2 - seed) : (seed - h2);
    float p1 = smoothstep(-.05, .02, t1) * (1. - smoothstep(.02, .30, t1));
    float p2 = smoothstep(-.05, .02, t2) * (1. - smoothstep(.02, .30, t2));
    float pulse = max(p1, p2);
    float laneW = aFrom.x;
    col = mix(gold, recallTint, uFlowDir < 0. ? .65 + .35 * pulse : pulse * .45);
    a = (.07 + max(act * .42, beam) * (.28 + .72 * pulse)) * laneW * (.25 + .75 * form) * mix(1., .30, iso);
    size *= 1. + .42 * pulse * beam * laneW;
  } else if (kind < 5.5){
    a = form * (.22 + .42 * act) * mix(1., .42, iso) * (1. - smoothstep(.05, .58, distance(c.xz, p.xz)));
  } else if (kind < 6.5){
    float phase = fract(uT * .56 + seed);
    float u = uFlowDir > 0. ? phase : (1. - phase);
    float dist = mix(.68, 1.72, u);
    float ang = aFrom.z;
    float halfW = mix(.36, .22, u);
    float bow = (1. - ang * ang) * .11 * uFlowDir;
    vec2 fwd = aFrom.xy;
    vec2 right = vec2(-fwd.y, fwd.x);
    vec2 xz = aPos.xz + fwd * (dist + bow) + right * (ang * halfW);
    p = vec3(xz.x, aPos.y, xz.y);
    float edge = max(0., cos(ang * 1.48));
    float env = smoothstep(0., .15, phase) * (1. - smoothstep(.76, 1., phase));
    col = mix(gold, recallTint, uFlowDir < 0. ? .65 + .35 * edge : edge * .45);
    a = beam * env * (.12 + .88 * edge * edge);
    size *= .76 + .56 * edge;
  } else if (kind < 7.5){
    float shimmer = .84 + .16 * sin(uT * 4.5 + seed * 12.);
    vec3 arcCol = iso > .3 ? vec3(.52,.58,.68) : (uFlowDir < 0. && beam > .3 ? recallTint : gold);
    col = mix(vec3(.48,.50,.54), arcCol, clamp(seg + beam * .88 + iso * .45, 0., 1.));
    a = (.15 + seg * .44 + beam * .58 * shimmer) * mix(1., .46, iso);
    size *= 1. + .48 * beam;
  } else if (kind < 8.5) {
    float waveP = fract(uT * .48);
    float rad = .64 + waveP * .62;
    p = vec3(aPos.x + aFrom.x * rad, aPos.y, aPos.z + aFrom.z * rad);
    float fade = smoothstep(0., .12, waveP) * (1. - smoothstep(.25, 1., waveP));
    col = uFlowDir < 0. ? recallTint : gold;
    a = act * fade * (.32 + .48 * (.3 + uLevel)) * form;
    size *= 1. + .28 * (1. - waveP);
  } else if (kind < 9.5) {
    // Stratum 3: Deep background volumetric point cloud catching diagonal light shafts & rear DoF
    float drift = uT * .14 * aFrom.y + aFrom.x;
    p += uCalm * vec3(cos(drift) * .22, sin(drift * .65 + seed * 9.) * .16, sin(drift) * .20);
    float dBeam = length(p.xz - (uLightTarget.xz - vec2(1.1, 1.2)));
    float inCone = smoothstep(4.2, .5, dBeam);
    float dRoom = length(p.xz);
    float twinkle = .70 + .30 * sin(uT * .95 + seed * 42.);
    col = mix(vec3(.50,.56,.66), gold, clamp(inCone * (.58 + .32 * uCore) + .14 * aFrom.z, 0., 1.));
    a = (.09 + .15 * aFrom.z + inCone * (.24 + .18 * uCore)) * twinkle * (1. - smoothstep(5.2, 12.2, dRoom));
    dofGain = .24;
  } else if (kind < 10.5) {
    // Stratum 1: Near-camera peripheral bokeh orbs (dreamy, silky Gaussian lens glow — zero hard circles)
    float drift = uT * .17 * aFrom.y + aFrom.x;
    p += uCalm * vec3(cos(drift) * .28, sin(drift * .72 + seed * 11.) * .20, sin(drift) * .22);
    float dBeam = length(p.xz - uLightTarget.xz);
    float inCone = smoothstep(5.4, 1.0, dBeam);
    float twinkle = .76 + .24 * sin(uT * .82 + seed * 37.);
    col = mix(vec3(.56,.61,.70), gold, clamp(inCone * .72 + .24 * aFrom.z, 0., 1.));
    a = (.22 + .24 * aFrom.z + inCone * .22) * twinkle;
    dofGain = .52;
  } else {
    // Magnetic micro-sand breathing softly outside each sculptural figure's silhouette
    float drift = uT * .55 * aFrom.y + aFrom.x;
    p += uCalm * vec3(cos(drift) * .045, sin(drift * .8 + seed * 13.) * .06, sin(drift) * .045);
    col = mix(silver, gold, act);
    a = form * (.08 + .26 * act) * mix(1., .32, iso) * (.65 + .35 * sin(uT * 2.1 + seed * 31.));
    dofGain = (1. - act) * .20;
  }

  gl_Position = uVP * vec4(p, 1.);
  float camDist = length(uEye - p);
  float distOff = abs(camDist - uFocusDist);
  float coc = 0.;
  if (kind > 9.5 && kind < 10.5) {
    // Foreground cinema lens bokeh expands smoothly as orbs approach the camera
    coc = clamp(max(0., (uFocusDist - camDist) - .55) * dofGain, .30, 1.);
  } else if (kind < .5 || kind > 10.5) {
    // Inactive rear/side figures get a delicate shallow-DoF edge without blooming bright
    coc = clamp(max(0., distOff - .65) * dofGain, 0., .22);
  } else if (dofGain > .001) {
    coc = clamp(max(0., distOff - .85) * dofGain, 0., .82);
  }

  float basePx = max(1., size * uPx / max(.4, gl_Position.w));
  float bokehAdd = coc * (uPx * (kind > 9.5 && kind < 10.5 ? .044 : (kind < .5 || kind > 10.5 ? .012 : .026)));
  float finalPx = clamp(basePx + bokehAdd, 1., uPx * .068);
  // Strict area-conserving energy on dense figures prevents out-of-focus speakers from turning cotton-white
  float energyPow = (kind < .5 || kind > 10.5) ? 1.65 : .88;
  float energy = mix(1., pow(basePx / max(1., finalPx), energyPow), smoothstep(.04, .32, coc));

  gl_PointSize = finalPx;
  vCol = vec4(col, a * energy);
  vBlur = clamp(coc * 1.25, 0., 1.);
}`;

const FS = `precision mediump float;
varying vec4 vCol;
varying float vBlur;
void main(){
  vec2 d = gl_PointCoord - .5;
  float r2 = dot(d, d);
  if (r2 > .25) discard;
  float sharp = 1. - smoothstep(.015, .21, r2);
  // Pure silky multi-Gaussian cinema bokeh falloff (no hard circular bubble rim)
  float bokeh = exp(-r2 * 12.0) * .64 + pow(1. - r2 * 4., 2.2) * .36;
  float shape = mix(sharp, bokeh, vBlur);
  float alpha = vCol.a * shape;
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
  const cv = $("#gl"), gl = cv.getContext("webgl", {antialias: false, alpha: true, premultipliedAlpha: true});
  if (!gl) return showFallback();
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const makeProg = (vs, fs) => {
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };

  // Pass 1: Volumetric 3D raymarched light cone quad
  const volPr = makeProg(VOL_VS, VOL_FS);
  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const volQuadLoc = gl.getAttribLocation(volPr, "aQuad");
  const VU = n => gl.getUniformLocation(volPr, n);

  // Pass 2: 3-Strata optical DoF point-cloud program
  const pr = makeProg(VS, FS);
  gl.useProgram(pr);
  const P = buildParticles();
  const makeBuf = (name, data, size) => {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return {buf, size, loc: gl.getAttribLocation(pr, name)};
  };
  const partAttribs = [
    makeBuf("aPos", P.pos, 3),
    makeBuf("aFrom", P.from, 3),
    makeBuf("aMeta", P.meta, 4),
    makeBuf("aNormal", P.normals, 3)
  ];

  const U = n => gl.getUniformLocation(pr, n);
  gl.uniform3fv(U("uCenter"), new Float32Array(CENTERS.flat()));
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  Object.assign(G, {
    ok: true, gl, pr, volPr, quadBuf, volQuadLoc, partAttribs,
    layers: P.layers, groundCount: P.groundCount, fgStart: P.fgStart, fgCount: P.fgCount,
    vu: {
      eye: VU("uEye"), right: VU("uRight"), up: VU("uUp"), fwd: VU("uFwd"),
      lightTarget: VU("uLightTarget"), tanHalf: VU("uTanHalf"),
      aspect: VU("uAspect"), shiftY: VU("uShiftY"), t: VU("uT"), core: VU("uCore"), mobile: VU("uMobile")
    },
    u: {
      vp: U("uVP"), eye: U("uEye"), t: U("uT"), px: U("uPx"),
      level: U("uLevel"), core: U("uCore"), calm: U("uCalm"),
      flowDir: U("uFlowDir"), focusDist: U("uFocusDist"), lightTarget: U("uLightTarget"),
      form: U("uForm"), act: U("uAct"), beam: U("uBeam"), seg: U("uSeg"), iso: U("uIso")
    }
  });

  // Mouse-reactive 3-layer spring parallax (feels like moving inside the cinema lens)
  window.addEventListener("pointermove", e => {
    if (G.drag || e.pointerType === "touch") return;
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    G.targetPtrYaw = -nx * 5.2 * DEG;
    G.targetPtrPitch = ny * 2.2 * DEG;
  });
  window.addEventListener("pointerleave", () => {
    G.targetPtrYaw = 0;
    G.targetPtrPitch = 0;
  });

  cv.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    G.drag = {x: e.clientX, y: e.clientY, yaw: G.yaw, pitch: G.pitch, moved: false};
    cv.setPointerCapture(e.pointerId);
    cv.classList.add("drag");
  });
  cv.addEventListener("pointermove", e => {
    if (!e.isPrimary || !G.drag) return;
    if (!G.drag.moved && Math.hypot(e.clientX - G.drag.x, e.clientY - G.drag.y) > 4) {
      G.drag.moved = true;
      document.body.classList.add("is-orbiting");
    }
    G.yaw = G.drag.yaw - (e.clientX - G.drag.x) * 0.006;
    G.pitch = Math.max(16 * DEG, Math.min(76 * DEG, G.drag.pitch + (e.clientY - G.drag.y) * 0.004));
  });
  const endDrag = () => {
    G.drag = null;
    cv.classList.remove("drag");
    document.body.classList.remove("is-orbiting");
  };
  cv.addEventListener("pointerup", endDrag);
  cv.addEventListener("lostpointercapture", endDrag);
  cv.addEventListener("dblclick", () => { G.yaw = 0; G.pitch = HOME_PITCH; G.drift = 0; G.targetPtrYaw = 0; G.targetPtrPitch = 0; });
}

function roomCamera(w, h, yaw, pitch) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const mobile = window.innerWidth <= 720;
  const aspect = w / Math.max(h, 1);
  const projection = persp(FOV, aspect, 0.1, 60);
  // Keep EVEROS CORE cleanly above the dialogue dock even on shorter MacBook browser viewports
  const shortBoost = mobile ? 0 : Math.max(0, (930 - h) / 930);
  const shiftY = mobile ? -0.02 : (-0.23 - shortBoost * 0.58);
  projection[9] = shiftY;
  const baseDist = mobile ? Math.max(7.2, 7.6 / Math.max(0.85, aspect)) : Math.max(8.5, 9.6 / Math.min(1.55, aspect));
  const dist = baseDist * (1 + shortBoost * 0.26);
  const aim = [0, 0.90, -0.82];
  const eye = [aim[0] + sy * cp * dist, aim[1] + sp * dist, aim[2] + cy * cp * dist];
  // Compute exact orthonormal camera basis for volumetric raymarch lock
  let z = [eye[0] - aim[0], eye[1] - aim[1], eye[2] - aim[2]];
  let l = Math.hypot(...z); z = z.map(v => v / l);
  let right = [z[2], 0, -z[0]];
  l = Math.hypot(...right); right = right.map(v => v / l);
  const up = [z[1] * right[2] - z[2] * right[1], z[2] * right[0] - z[0] * right[2], z[0] * right[1] - z[1] * right[0]];
  const fwd = [-z[0], -z[1], -z[2]];
  return {
    eye, right, up, fwd, aspect, shiftY, mobile,
    tanHalf: Math.tan(FOV / 2),
    vp: mul(projection, lookAt(eye, aim)),
    px: projection[5] * h * 0.5
  };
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
    id.textContent = (liveMode && !sp.enrolled) ? t().vaultWaitingYou : "ID " + sp.id;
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
    const yPos = (liveMode && !sps[i].enrolled && G.enrollingSlot !== i) ? 0.52 : 1.9 * FIG;
    const pos = projectPoint(vp, x, yPos, z, w, h);
    const clampedTop = Math.max(window.innerWidth <= 720 ? 44 : 96, pos.top);
    node.style.transform = `translate(${pos.left.toFixed(1)}px,${clampedTop.toFixed(1)}px) translate(-50%,-100%)`;
    node.classList.toggle("lit", G.act[i] > 0.35);
    node.classList.toggle("selected", i === selectedSlot);
    node.classList.toggle("dim", liveMode && !sps[i].enrolled && G.enrollingSlot !== i);
  }
  if (coreLabelNode) {
    const p = projectPoint(vp, 0, 0.02, 0.24, w, h);
    coreLabelNode.style.transform = `translate(${p.left.toFixed(1)}px,${p.top.toFixed(1)}px) translate(-50%,2px)`;
    coreLabelNode.classList.toggle("lit", G.coreGlow > 0.35);
  }
}

function syncFigureTargets() {
  const vault = activeVault();
  const sps = currentSpeakers();
  const isLookup = activeVaultState.kind === "read" || activeVaultState.kind === "recalled" || activeVaultState.kind === "miss";
  for (let i = 0; i < 3; i++) {
    if (G.enrollingSlot === i) {
      G.targetForm[i] = Math.min(1, 0.22 + G.enrollProgress * 0.78);
    } else {
      G.targetForm[i] = sps[i].enrolled ? 1 : 0;
    }
    const hasMem = (vault[sps[i].id] || []).length > 0;
    G.segGlow[i] = hasMem ? 0.68 : 0.0;
    G.targetIso[i] = (isLookup && activeVaultState.id && activeVaultState.id !== sps[i].id) ? 1.0 : 0.0;
  }
}

let lastT = 0;
function animateActiveStrip(now) {
  if (reduce) return;
  const strips = document.querySelectorAll("#vaults .strip");
  const active = G.activeSlot;
  const energy = Math.max(G.level, G.liveMicRms);
  strips.forEach((strip, slot) => {
    const isLiveSlot = slot === active && (energy > 0.06 || G.enrollingSlot === slot);
    const bars = strip.children;
    for (let j = 0; j < bars.length; j++) {
      if (isLiveSlot) {
        const wave = 0.62 + 0.68 * Math.abs(Math.sin(now * 0.0085 + j * 0.55 + slot * 1.9));
        bars[j].style.transform = `scaleY(${(0.45 + wave * Math.min(1.25, 0.45 + energy)).toFixed(2)})`;
      } else if (bars[j].style.transform) {
        bars[j].style.transform = "";
      }
    }
  });
}

function frame(now) {
  if (!G.ok) return;
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
  lastT = now;
  const ease = (cur, tgt, rate) => reduce ? tgt : cur + (tgt - cur) * Math.min(1, dt * rate);

  syncFigureTargets();
  for (let i = 0; i < 3; i++) {
    G.form[i] = reduce ? G.targetForm[i] : ease(G.form[i], G.targetForm[i], 2.4);
    const on = i === G.activeSlot;
    G.act[i] = ease(G.act[i], on ? 1 : 0, on ? 7 : 2.8);
    const bOn = i === G.beamSlot ? G.beamPower : 0;
    G.beam[i] = ease(G.beam[i], bOn, bOn ? 7.5 : 3.2);
    G.iso[i] = ease(G.iso[i], G.targetIso[i], 5.5);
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
  G.ptrYaw = ease(G.ptrYaw, reduce ? 0 : G.targetPtrYaw, 3.4);
  G.ptrPitch = ease(G.ptrPitch, reduce ? 0 : G.targetPtrPitch, 3.4);
  const yaw = G.yaw + G.ptrYaw + Math.sin(G.drift / 12) * 0.042;
  const pitch = Math.max(16 * DEG, Math.min(76 * DEG, G.pitch + G.ptrPitch));
  const cam = roomCamera(w, h, yaw, pitch);
  const {eye, vp, px} = cam;
  G.vp = vp;

  // Cinematic Rack Focus + 3D Volumetric Light Cone tracking active speaker / Core
  const hasAct = G.activeSlot >= 0 && G.activeSlot < 3;
  const spC = hasAct ? CENTERS[G.activeSlot] : [0, 0, -0.75];
  const corePull = G.beamPower > 0.35 ? 0.34 : 0.0;
  const tgtFocus = [spC[0] * (1 - corePull), 0.96 * (1 - corePull) + 0.42 * corePull, spC[2] * (1 - corePull)];
  const tgtLight = [spC[0] * (1 - corePull * 0.6), 0.15, spC[2] * (1 - corePull * 0.6)];
  for (let k = 0; k < 3; k++) {
    G.focusPos[k] = ease(G.focusPos[k], tgtFocus[k], 3.2);
    G.lightPos[k] = ease(G.lightPos[k], tgtLight[k], 2.4);
  }
  const focusDist = Math.hypot(eye[0] - G.focusPos[0], eye[1] - G.focusPos[1], eye[2] - G.focusPos[2]);
  const tSec = reduce ? 0 : now / 1000;

  // Pass 1: Pure-math 3D volumetric light shafts
  gl.useProgram(G.volPr);
  for (const attr of G.partAttribs) {
    if (attr.loc >= 0 && attr.loc !== G.volQuadLoc) gl.disableVertexAttribArray(attr.loc);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, G.quadBuf);
  gl.enableVertexAttribArray(G.volQuadLoc);
  gl.vertexAttribPointer(G.volQuadLoc, 2, gl.FLOAT, false, 0, 0);
  gl.uniform3fv(G.vu.eye, eye);
  gl.uniform3fv(G.vu.right, cam.right);
  gl.uniform3fv(G.vu.up, cam.up);
  gl.uniform3fv(G.vu.fwd, cam.fwd);
  gl.uniform3fv(G.vu.lightTarget, G.lightPos);
  gl.uniform1f(G.vu.tanHalf, cam.tanHalf);
  gl.uniform1f(G.vu.aspect, cam.aspect);
  gl.uniform1f(G.vu.shiftY, cam.shiftY);
  gl.uniform1f(G.vu.t, tSec);
  gl.uniform1f(G.vu.core, G.coreGlow);
  gl.uniform1f(G.vu.mobile, cam.mobile ? 1.0 : 0.0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  // Pass 2: 3-Strata optical DoF point clouds (background -> sorted hero triad -> foreground peripheral bokeh)
  gl.useProgram(G.pr);
  for (const attr of G.partAttribs) {
    if (attr.loc < 0) continue;
    gl.bindBuffer(gl.ARRAY_BUFFER, attr.buf);
    gl.enableVertexAttribArray(attr.loc);
    gl.vertexAttribPointer(attr.loc, attr.size, gl.FLOAT, false, 0, 0);
  }
  gl.uniformMatrix4fv(G.u.vp, false, vp);
  gl.uniform3fv(G.u.eye, eye);
  gl.uniform1f(G.u.t, tSec);
  gl.uniform1f(G.u.px, px * dpr);
  gl.uniform1f(G.u.level, G.level);
  gl.uniform1f(G.u.core, G.coreGlow);
  gl.uniform1f(G.u.calm, reduce ? 0 : 1);
  gl.uniform1f(G.u.flowDir, G.flowDir);
  gl.uniform1f(G.u.focusDist, focusDist);
  gl.uniform3fv(G.u.lightTarget, G.lightPos);
  gl.uniform1fv(G.u.form, G.form);
  gl.uniform1fv(G.u.act, G.act);
  gl.uniform1fv(G.u.beam, G.beam);
  gl.uniform1fv(G.u.seg, G.segGlow);
  gl.uniform1fv(G.u.iso, G.iso);

  gl.drawArrays(gl.POINTS, 0, G.groundCount);
  for (const layer of G.layers) layer.depth = layer.center[0] * eye[0] + layer.center[2] * eye[2];
  G.layers.sort((a, b) => a.depth - b.depth);
  for (const layer of G.layers) gl.drawArrays(gl.POINTS, layer.start, layer.count);
  gl.drawArrays(gl.POINTS, G.fgStart, G.fgCount);

  placeLabels(vp, w, h);
  animateActiveStrip(now);
}

/* ---------- Isolated Per-Speaker Memory Retrieval ---------- */
function compactTag(text) {
  const cleaned = text.replace(/[。！？.!?]+$/g, "").trim();
  return cleaned.length > 26 ? cleaned.slice(0, 26) + "…" : cleaned;
}

function searchVault(userId, query) {
  const list = activeVault()[userId] || [];
  if (!list.length) return [];
  const items = [...list].sort((a,b) => a.ts - b.ts);
  if (/记了什么|记得什么|记住什么|说过什么|what do you remember/i.test(query)) return items.slice(-1);
  const hit = SpeakerMemory.lookup(items.map(m => m.text), query);
  return items.filter(m => m.text === hit).slice(-1);
}

/* ---------- Cross-Device Carry to web/devices.html ---------- */
function carryToDevices(slot) {
  flushPendingCommit();
  const sp = currentSpeakers()[slot];
  const mems = activeVault()[sp.id] || [];
  const latest = mems[mems.length - 1];
  try {
    sessionStorage.setItem("everos.roomCarry", JSON.stringify({
      id: sp.id,
      name: sp.name,
      text: latest ? latest.text : (lang === "zh" ? "我喜欢这里记住我的偏好。" : "Remember how I like this set."),
      ts: Date.now()
    }));
  } catch {}
  window.location.href = "web/devices.html?carry=1";
}

/* ---------- Live Microphone Capture (Combined 3s Enroll + Memory Birth!) ---------- */
let recState = null, captureId = 0;
let measured = null;

function stopCapture() {
  captureId++;
  if (!recState) return null;
  const r = recState;
  recState = null;
  clearTimeout(r.timer);
  clearInterval(r.interval);
  try { r.asr?.abort(); } catch {}
  try { r.proc.onaudioprocess = null; r.proc.disconnect(); } catch {}
  try { r.stream.getTracks().forEach(tr => tr.stop()); } catch {}
  try { r.ctx.close(); } catch {}
  G.liveMicRms = 0;
  G.enrollingSlot = -1;
  G.enrollProgress = 0;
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

async function startMicCapture(kind, targetSlot = 2, turnMode = "remember") {
  // kind: 'step_in' (combined enroll + first memory for slot), 'enroll_friend' (enroll slot 0/1), 'turn' (auto-match)
  if (!navigator.mediaDevices?.getUserMedia) {
    showNotice(t().liveUnsupported, true);
    setComposerOpen(true);
    return;
  }
  stopAuto();
  stopSpeech();
  if (recState) { finishMicCapture(); return; }
  flushPendingCommit();
  ++turnToken;

  const current = ++captureId;
  setMode(turnMode);
  clearTrace();
  measured = null;
  $("#sayInput").value = "";
  setComposerOpen(false);
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true}
    });
  } catch (err) {
    if (captureId !== current) return;
    showNotice(err?.name === "NotAllowedError" ? t().liveDenied : t().liveUnsupported, true);
    setComposerOpen(true);
    return;
  }

  if (current !== captureId || !liveMode) {
    stream.getTracks().forEach(track => track.stop());
    return;
  }
  let ctx, source, mute, proc;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();
    if (ctx.state === "suspended") await ctx.resume();
    if (current !== captureId) throw Error("Cancelled");
    source = ctx.createMediaStreamSource(stream);
    mute = ctx.createGain();
    mute.gain.value = 0;
    proc = ctx.createScriptProcessor(2048, 1, 1);
  } catch {
    stream.getTracks().forEach(track => track.stop());
    ctx?.close().catch(() => {});
    if (current === captureId) {
      showNotice(t().liveUnsupported, true);
      setComposerOpen(true);
    }
    return;
  }
  const chunks = [];
  const startedAt = performance.now();

  const state = {
    kind, slot: targetSlot, turnMode, stream, ctx, proc, chunks, sr: ctx.sampleRate,
    asr: null, finalText: "", interimText: "", timer: null, interval: null
  };
  recState = state;

  proc.onaudioprocess = e => {
    const data = new Float32Array(e.inputBuffer.getChannelData(0));
    chunks.push(data);
    let sq = 0;
    for (let i = 0; i < data.length; i++) sq += data[i] * data[i];
    const rms = Math.sqrt(sq / data.length);
    G.liveMicRms = Math.min(1.25, rms * 11);
    if (kind === "step_in" || kind === "enroll_friend") {
      const elapsed = (performance.now() - startedAt) / 2600;
      G.enrollProgress = Math.min(1, Math.max(G.enrollProgress, elapsed * 0.7 + (rms > 0.015 ? 0.3 : 0)));
    }
  };
  source.connect(proc);
  proc.connect(mute);
  mute.connect(ctx.destination);

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR && $("#dictate").checked) {
    const asr = new SR();
    asr.lang = lang === "zh" ? "zh-CN" : "en-US";
    asr.continuous = true;
    asr.interimResults = true;
    asr.onresult = e => {
      if (recState !== state) return;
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

  $("#replyCard").hidden = true;
  $("#lockBars").hidden = true;
  if (kind === "step_in" || kind === "enroll_friend") {
    G.enrollingSlot = targetSlot;
    G.enrollProgress = 0.15;
    G.activeSlot = targetSlot;
    G.targetCore = 0.5;
    setFlowStep("speak");
    const sp = currentSpeakers()[targetSlot];
    $("#badgeWho").textContent = `${sp.name} · ${sp.id}`;
    $("#badgeMeta").textContent = t().liveListening;
    $("#badge").className = "utterance-badge show hit";
    $("#speechLine").textContent = kind === "step_in" ? t().liveFirstPrompt : t().liveListening;
    state.timer = setTimeout(() => { if (recState === state) finishMicCapture(); }, kind === "step_in" ? 7000 : 3800);
  } else {
    G.activeSlot = -1;
    G.targetCore = 0.55;
    setFlowStep("speak");
    $("#badgeWho").textContent = t().badgeLive;
    $("#badgeMeta").textContent = turnMode === "ask" ? t().liveAsking : t().liveListening;
    $("#badge").className = "utterance-badge show hit";
    $("#speechLine").textContent = "";
    state.timer = setTimeout(() => { if (recState === state) finishMicCapture(); }, 8000);
  }

  renderIsland();
  renderVaults();
}

function finishMicCapture() {
  const r = stopCapture();
  if (!r) return;
  renderIsland();

  const pcm = concatChunks(r.chunks);
  const vp = window.VoiceprintEngine?.extractVoiceprint(pcm, r.sr);
  if (!vp || !vp.ok) {
    showNotice(t().liveTooShort, true);
    renderVaults();
    return;
  }

  const spokenText = (r.finalText + " " + r.interimText).trim();

  if (r.kind === "step_in" || r.kind === "enroll_friend") {
    const others = liveProfiles.filter(p => p?.embedding && p.slot !== r.slot);
    if (SpeakerMemory.match(vp.embedding, others).rows[0]?.score >= SpeakerMemory.threshold) {
      showNotice(lang === "zh" ? "与已录入的声纹过于接近，请换人重试。" : "Voice too similar to another enrollment.", true);
      renderVaults();
      return;
    }
    const id = ["001", "002", "003"][r.slot];
    if (r.slot !== 2 || liveProfiles[r.slot]?.embedding) liveVault[id] = [];
    const name = r.slot === 2 ? t().youName : (liveProfiles[r.slot]?.name || `${t().friendName} ${r.slot + 1}`);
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
    renderIsland();
    renderPresets();
    sfxLock();

    reviewCapture(name, "remember", spokenText);
    return;
  }

  // Turn mode: match captured real voiceprint against enrolled real profiles
  const enrolledReal = liveProfiles.filter(p => p && p.embedding);
  const match = SpeakerMemory.match(vp.embedding, enrolledReal);
  if (!match.matched) {
    const topScore = match.rows[0] ? match.rows[0].score.toFixed(2) : "0.00";
    sfxMiss();
    showNotice(t().liveUnsure(topScore), true);
    renderVaults();
    return;
  }

  const sp = match.matched;
  selectedSlot = sp.slot;
  G.activeSlot = sp.slot;
  sfxLock();
  renderVaults();
  measured = match;
  reviewCapture(sp.name, r.turnMode, spokenText);
  renderLockBars(measuredRows(match));
}

// Recognition is optional and never commits a transcript without review.
function reviewCapture(name, turnMode, spokenText) {
  showNotice(t().liveNoAsr(name));
  setSpeechLine("");
  setMode(turnMode);
  setComposerOpen(true);
  $("#sayInput").value = spokenText.slice(0, 120);
  $("#sayInput").focus();
}

function measuredRows(decision) {
  const people = currentSpeakers();
  return decision.rows.map(row => ({
    slot: row.slot, name: people[row.slot].name, score: row.score,
    win: row.slot === decision.matched?.slot
  })).sort((a,b) => a.slot - b.slot);
}

let recordings = null, recordedTurn = false;
async function loadRecordings() {
  const [samples, traces] = await Promise.all(["samples", "traces"].map(async key => {
    const response = await fetch("web/room-" + key + ".json");
    if (!response.ok) throw Error("Room samples unavailable");
    return response.json();
  }));
  const profiles = samples.map((row, slot) => ({slot, id: I18N.zh.speakers[slot].id, embedding: row.reference.embedding}));
  const rows = profiles.map(({id, slot}) => {
    const replay = SpeakerMemory.replay(samples, traces, "drinks", slot);
    if (replay.hit?.user_id !== id || replay.hit.summary !== "饮品偏好 " + I18N.zh.script[slot].text ||
        replay.trace.search.request.query !== "饮品偏好 " + I18N.zh.sameQuestion) throw Error("Room recording mismatch");
    return {...replay, writer: SpeakerMemory.match(replay.note.embedding, profiles)};
  });
  recordings = rows;
}

function renderLockBars(rows) {
  const box = $("#lockBars");
  if (!rows || !rows.length) { box.hidden = true; return; }
  box.replaceChildren();
  rows.forEach(r => {
    const item = document.createElement("span");
    item.className = "lbar" + (r.win ? " win" : "");
    const nm = document.createElement("span");
    nm.textContent = `${r.name} ${r.score.toFixed(3)}`;
    const tr = document.createElement("span");
    tr.className = "lbar-track";
    const fill = document.createElement("span");
    fill.className = "lbar-fill";
    fill.style.width = `${Math.max(8, Math.min(100, Math.round(r.score * 100)))}%`;
    tr.append(fill);
    item.append(nm, tr);
    box.append(item);
  });
  box.hidden = false;
}

function showNotice(msg, warn = false) {
  $("#badgeWho").textContent = liveMode ? t().badgeLive : t().badgeDemo;
  $("#badgeMeta").textContent = msg;
  $("#lockBars").hidden = true;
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

function setSpeechLine(text) {
  const el = $("#speechLine");
  if (!el) return;
  if (el.textContent === text) return;
  el.textContent = text;
  if (!reduce && text) {
    el.classList.remove("fade-in");
    void el.offsetWidth;
    el.classList.add("fade-in");
  }
}

function setCoreStatus(text) {
  const el = $("#coreStatus");
  if (el) el.textContent = text;
}

function showTrace(row, mode, id, text, matches = []) {
  const saving = mode === "remember";
  const call = row && (saving ? row.trace.add : row.trace.search);
  const local = lang === "zh" ? "本页" : "In page";
  const source = call ? (lang === "zh" ? "回放" : "Replay") : local;
  const operation = call?.endpoint || (saving ? "save" : "search");
  const title = document.createElement("b");
  title.textContent = source + " · " + operation;
  const state = saving ? (row ? row.trace.flush.response.data.status : "saved") : "hits=" + matches.length;
  $("#traceLine").replaceChildren(title, " · ID " + id + " · " + state);
  $("#reqHead").textContent = source + " · " + operation;
  $("#resHead").textContent = call ? source + " · EverOS 1.8.0" : local;
  const input = saving ? {id, text} : {id, query:text};
  const output = saving ? {id, stored:text} : {id, matches:matches.map(m => m.text)};
  $("#reqJson").textContent = JSON.stringify(call?.request || input, null, 2);
  $("#resJson").textContent = JSON.stringify(row && saving ?
    {add:call.response, flush:row.trace.flush} : call?.response || output, null, 2);
}

function clearTrace() {
  $("#traceLine").textContent = liveMode ? t().traceLiveHint : t().traceDemoHint;
  $("#reqHead").textContent = lang === "zh" ? "输入" : "Input";
  $("#resHead").textContent = lang === "zh" ? "结果" : "Result";
  $("#reqJson").textContent = $("#resJson").textContent = "{}";
  answerPlayer.set(null);
  $("#replyCard").hidden = true;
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
      (isIsolated ? " isolated" : "") +
      (sp.isYou ? " you-card" : "") +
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

    const right = document.createElement("div");
    right.className = "vault-right";

    const st = document.createElement("span");
    st.className = "vault-state";
    st.textContent = isWriting ? t().vaultWriting
      : isReading ? t().vaultReading
      : isRecalled ? t().vaultRecalled
      : isMiss ? t().vaultMiss
      : isIsolated ? t().vaultIsolated
      : (liveMode && !sp.enrolled) ? t().vaultWaitingYou
      : mems.length ? t().vaultStored(mems.length) : t().vaultEmpty;
    right.append(st);

    if (liveMode) {
      const isRecThis = recState && (recState.kind === "step_in" || recState.kind === "enroll_friend") && recState.slot === i;
      if (i !== 2 || sp.enrolled) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mini-act" + (isRecThis ? " recording" : "");
        btn.textContent = isRecThis ? t().liveStopNow : (sp.isReal ? t().liveReEnroll : t().liveJoinFriend);
        btn.onclick = ev => {
          ev.stopPropagation();
          startMicCapture(i === 2 ? "step_in" : "enroll_friend", i);
        };
        right.append(btn);
      }
    }

    head.append(who, right);

    const strip = document.createElement("div");
    strip.className = "strip";
    strip.setAttribute("aria-hidden", "true");
    const vals = sp.isReal ? (liveProfiles[i]?.strip || DEMO_STRIPS[i]) : (sp.enrolled ? DEMO_STRIPS[i] : Array(24).fill(0.14));
    vals.forEach(v => {
      const bar = document.createElement("i");
      bar.style.height = Math.max(2, Math.round(v * 13)) + "px";
      strip.append(bar);
    });

    const list = document.createElement("div");
    list.className = "mem-list";
    const tags = document.createElement("div");
    tags.className = "mem-tags";

    if (liveMode && !sp.enrolled) {
      const empty = document.createElement("span");
      empty.className = "mem-empty";
      empty.textContent = t().vaultWaitingYou;
      tags.append(empty);
    } else if (!mems.length) {
      const empty = document.createElement("span");
      empty.className = "mem-empty";
      empty.textContent = t().vaultEmpty;
      tags.append(empty);
    } else {
      mems.slice(-2).forEach(m => {
        const chip = document.createElement("span");
        const isMatched = (isReading || isRecalled) && activeVaultState.matchedText === m.text;
        chip.className = "mem-chip" + (m.fresh ? " fresh" : "") + (isMatched ? " matched" : "");
        chip.textContent = m.tag;
        chip.title = m.text;
        tags.append(chip);
      });
    }
    list.append(tags);

    // Cross-device carry trigger when speaker has a stored memory and is selected/you
    if (mems.length && (sp.isYou || isSelected)) {
      const carry = document.createElement("button");
      carry.type = "button";
      carry.className = "carry-link";
      carry.textContent = t().liveCarryDevices;
      carry.onclick = ev => {
        ev.stopPropagation();
        carryToDevices(i);
      };
      list.append(carry);
    }

    card.append(head, strip, list);
    box.append(card);
  });
}

function renderIsland() {
  const youEnrolled = !!liveProfiles[2];
  const recording = !!recState;
  $("#modeBadge").textContent = liveMode ? t().badgeLive : (recordedTurn || (autoPlaying && !scriptIndex) ? t().badgeDemo : (lang === "zh" ? "仅当前页面" : "In this page"));
  $("#dictateOption").hidden = !liveMode || !(window.SpeechRecognition || window.webkitSpeechRecognition);
  $("#dictate").disabled = recording;
  $("#composerBtn").disabled = recording;
  $("#modeBadge").classList.toggle("live", liveMode);

  $("#stepInBtn").hidden = liveMode;
  $("#compareBtn").hidden = liveMode;
  $("#autoBtn").hidden = liveMode;

  $("#liveMicAction").hidden = !liveMode;
  $("#liveAskSelfBtn").hidden = !liveMode || !youEnrolled;
  $("#liveIsolationBtn").hidden = !liveMode || !youEnrolled;
  $("#exitLiveBtn").hidden = !liveMode;

  $("#stepInLabel").textContent = t().btnStepIn;

  if (liveMode) {
    $("#liveMicAction").classList.toggle("recording", recording);
    $("#liveMicLabel").textContent = recording
      ? t().liveStopNow
      : (youEnrolled ? t().liveSpeakMore : t().liveSpeakFirst);
    $("#liveAskSelfBtn").disabled = recording;
    $("#liveIsolationBtn").disabled = recording;
  }

  $("#soundBtn").setAttribute("aria-pressed", String(soundEnabled));
  $("#soundBtn").textContent = soundEnabled ? t().btnSoundOn : t().btnSoundOff;
  $("#composerBtn").setAttribute("aria-expanded", String(composerOpen));
  $("#composerBtn").setAttribute("aria-pressed", String(composerOpen));
}

function renderPresets() {
  const sp = currentSpeakers()[selectedSlot];
  const box = $("#presets");
  box.replaceChildren();
  const items = mode === "remember" ? sp.presetsRemember : sp.presetsAsk;
  items.forEach(line => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = line;
    btn.onclick = () => {
      stopAuto();
      setComposerOpen(false);
      runTurn(mode, selectedSlot, line);
    };
    box.append(btn);
  });
  $("#sayInput").placeholder = mode === "remember" ? t().phRemember(sp.name) : t().phAsk(sp.name);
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
  $("#samplesLink").href = lang === "en" ? "showcase.html?lang=en" : "showcase.html";
  if ($("#navIsolatorLink")) $("#navIsolatorLink").href = lang === "en" ? "showcase.html?lang=en&voxlock=1#release" : "showcase.html?voxlock=1#release";
  if ($("#navShowcaseLink")) $("#navShowcaseLink").href = lang === "en" ? "showcase.html?lang=en#drive" : "showcase.html#drive";
  if ($("#navHandoffLink")) $("#navHandoffLink").href = lang === "en" ? "web/handoff.html?example=1&lang=en" : "web/handoff.html?example=1&lang=zh";
  document.querySelectorAll("[data-i18n]").forEach(node => {
    const key = node.dataset.i18n;
    if (typeof t()[key] === "string") node.textContent = t()[key];
  });
  $("#replayBtn").textContent = t().replay;
  buildLabels();
  renderIsland();
  renderVaults();
  renderPresets();
  renderSheet();
  clearTrace();
}

function setComposerOpen(open) {
  composerOpen = open;
  $("#composerPop").hidden = !open;
  renderIsland();
  renderPresets();
}

function selectSpeaker(slot, userInitiated = false) {
  if (userInitiated) {
    if (recState) return;
    stopAuto();
    flushPendingCommit();
    ++turnToken;
    measured = null;
    activeVaultState = {id:null, kind:null, matchedText:null};
    clearTrace();
    $("#badge").className = "utterance-badge";
    $("#sayInput").value = "";
    setSpeechLine("");
    setCoreStatus(t().coreReady);
    setFlowStep("");
    G.beamPower = 0;
  }
  selectedSlot = slot;
  const sp = currentSpeakers()[slot];
  if (sp.enrolled) G.activeSlot = slot;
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

function seedLiveNeighbors() {
  // Keep Lin Yue & Zhou Yan populated in live mode so solo users immediately experience isolation!
  const s = t().script;
  if (!liveVault["001"].length) {
    liveVault["001"].push({text: s[0].text, tag: s[0].tag, ts: Date.now() - 2000, fresh: false});
  }
  if (!liveVault["002"].length) {
    liveVault["002"].push({text: s[1].text, tag: s[1].tag, ts: Date.now() - 1000, fresh: false});
  }
}

function enterLiveRoom() {
  stopCapture();
  stopAuto();
  stopSpeech();
  pendingCommit = null;
  ++turnToken;
  liveMode = true;
  soundEnabled = true;
  seedLiveNeighbors();
  selectedSlot = 2;
  setMode("remember");
  $("#sayInput").value = "";
  activeVaultState = {id: null, kind: null, matchedText: null};
  G.activeSlot = liveProfiles[2] ? 2 : -1;
  G.beamSlot = -1;
  G.beamPower = 0;
  G.targetCore = 0.28;
  $("#replyCard").hidden = true;
  setFlowStep("");
  setCoreStatus(t().coreReady);
  clearTrace();
  $('[data-i18n="stepStore"]').textContent = lang === "zh" ? "本页保存" : "Save locally";
  setComposerOpen(false);
  buildLabels();
  renderVaults();
  renderIsland();
  renderPresets();

  if (!liveProfiles[2]) {
    $("#badgeWho").textContent = t().badgeLive;
    $("#badgeMeta").textContent = t().liveFirstPrompt;
    $("#lockBars").hidden = true;
    $("#badge").className = "utterance-badge show hit";
    $("#speechLine").textContent = t().liveFirstPrompt;
  } else {
    showNotice(t().liveReadyPrompt(liveProfiles[2].name), false);
    $("#speechLine").textContent = "";
  }
}

function exitLiveRoom() {
  stopCapture();
  stopSpeech();
  pendingCommit = null;
  ++turnToken;
  liveMode = false;
  measured = null;
  $("#dictate").checked = false;
  $("#sayInput").value = "";
  setComposerOpen(false);
  clearTrace();
  buildLabels();
  renderIsland();
  renderVaults();
  renderPresets();
  startAuto(true);
}

/* ---------- Core End-to-End Animated Flow ---------- */
const wait = ms => new Promise(resolve => setTimeout(resolve, reduce ? Math.min(ms, 80) : ms));
let pendingCommit = null;
function flushPendingCommit() {
  if (!pendingCommit) return;
  const fn = pendingCommit;
  pendingCommit = null;
  fn();
}

async function runTurn(turnMode, slot, text, explicitTag = null, scripted = false) {
  flushPendingCommit();
  const token = ++turnToken;
  const sp = currentSpeakers()[slot];
  const vault = activeVault();
  const ts = Date.now();
  const tag = explicitTag || compactTag(text);
  const commitWrite = (markFresh) => {
    const existing = vault[sp.id].find(m => m.text === text);
    if (!existing) vault[sp.id].push({text, tag, ts, fresh: markFresh});
    else { existing.fresh = markFresh; existing.ts = ts; }
  };
  if (turnMode === "remember") pendingCommit = () => commitWrite(false);
  selectedSlot = slot;
  mode = turnMode;
  $("#modeRemember").setAttribute("aria-pressed", String(mode === "remember"));
  $("#modeAsk").setAttribute("aria-pressed", String(mode === "ask"));
  renderPresets();

  // Keyboard input and personal notes have no recorded API response.
  const row = !liveMode && scripted && recordings?.[slot];
  const decision = row && (turnMode === "remember" ? row.writer : row.decision);
  recordedTurn = Boolean(row);
  const scoreRows = decision ? measuredRows(decision) : measured?.matched?.slot === slot ? measuredRows(measured) : null;
  measured = null;
  $("#modeBadge").textContent = row ? t().badgeDemo : (lang === "zh" ? "仅当前页面" : "In this page");
  $('[data-i18n="stepStore"]').textContent = row ? t().stepStore : (lang === "zh" ? "本页保存" : "Save locally");
  clearTrace();

  $("#replyCard").hidden = true;
  activeVaultState = {id: null, kind: null, matchedText: null};
  Object.values(vault).forEach(arr => arr.forEach(m => { m.fresh = false; }));

  // Phase 1: Speaker lights up, 3-bar cosine similarity lock snaps to winner
  G.activeSlot = slot;
  G.beamSlot = -1;
  G.beamPower = 0;
  G.targetCore = 0.28;
  G.targetLevel = 0.9;
  setFlowStep("speak");
  setCoreStatus(t().coreReady);
  sfxLock();

  $("#badgeWho").textContent = (row ? "LOCK" : "ID") + " · " + sp.id;
  $("#badgeMeta").textContent = "";
  renderLockBars(scoreRows);
  $("#badge").className = "utterance-badge show hit";
  setSpeechLine(`“${text}”`);
  renderVaults();

  await wait(640);
  if (token !== turnToken) return;

  if (turnMode === "remember") {
    G.flowDir = 1.0;
    G.beamSlot = slot;
    G.beamPower = 1.0;
    G.targetCore = 1.0;
    G.targetLevel = 0.62;
    setFlowStep("store");
    setCoreStatus(t().coreStoring(sp.id));
    activeVaultState = {id: sp.id, kind: "write", matchedText: null};
    sfxStore();
    renderVaults();

    showTrace(row, turnMode, sp.id, text);

    await wait(780);
    if (token !== turnToken) return;

    pendingCommit = null;
    commitWrite(true);

    activeVaultState = {id: sp.id, kind: null, matchedText: null};
    G.beamPower = 0.22;
    G.targetCore = 0.42;
    G.targetLevel = 0.12;
    renderVaults();
    renderIsland();
    return;
  }

  // Ask mode: probe Speaker -> EverOS Core (only searching matched user_id!)
  G.flowDir = 1.0;
  G.beamSlot = slot;
  G.beamPower = 0.95;
  G.targetCore = 0.95;
  G.targetLevel = 0.48;
  setFlowStep("recall");
  setCoreStatus(t().coreSearching(sp.id));
  const matches = row ? [{text: lang === "zh" ? row.hit.summary.slice("饮品偏好 ".length) : t().script[slot].text}]
    : searchVault(sp.id, text);
  activeVaultState = {id: sp.id, kind: "read", matchedText: matches[0]?.text || null};
  renderVaults();

  showTrace(row, turnMode, sp.id, text, matches);

  await wait(700);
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

  if (matches.length) sfxRecall();
  else sfxMiss();

  const replyCard = $("#replyCard");
  const reply = AnswerVoice.answer(matches[0]?.text ?? null, lang);
  if (!reply.url) reply.text = t().replyPrefix + reply.text;
  answerPlayer.set(reply, lang, t().replay);
  replyCard.className = "reply-card" + (matches.length ? "" : " miss");
  $("#replyTag").textContent = !matches.length ? t().replyTagMiss(sp.id) : row ? t().replyTagHit(sp.id) : "LOCAL · " + sp.id;
  $("#replyText").textContent = reply.text;
  replyCard.hidden = false;

  renderVaults();
  if (soundEnabled) answerPlayer.play();
  await wait(1100);
  if (token !== turnToken) return;
  await answerPlayer.idle();
  if (token !== turnToken) return;
  G.beamPower = 0.2;
  G.targetCore = 0.28;
  G.targetLevel = 0.0;
}

/* ---------- Rapid-Fire "Ask All 3 the Same Question" Showcase ---------- */
async function runCompareAllThree() {
  stopAuto();
  soundEnabled = true;
  renderIsland();
  answerPlayer.warm(lang);
  const steps = t().script;
  // Ensure all 3 demo vaults have their base preference before rapid-fire Ask
  for (let i = 0; i < 3; i++) {
    const id = steps[i].slot === 0 ? "001" : steps[i].slot === 1 ? "002" : "003";
    if (!demoVault[id].length) {
      demoVault[id].push({text: steps[i].text, tag: steps[i].tag, ts: Date.now(), fresh: false});
    }
  }
  renderVaults();
  const q = t().sameQuestion;
  const runId = turnToken;
  for (let slot = 0; slot < 3; slot++) {
    await runTurn("ask", slot, q, null, true);
    if (turnToken !== runId + slot + 1) return;
    await wait(900);
    if (turnToken !== runId + slot + 1) return;
    await answerPlayer.idle();
    if (turnToken !== runId + slot + 1) return;
  }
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
  const generation = turnToken + 1;
  await runTurn(current.mode, current.slot, current.text, current.tag || null, true);
  if (!autoPlaying || liveMode || generation !== turnToken) return;
  autoTimer = setTimeout(async () => {
    await answerPlayer.idle();
    if (generation === turnToken) stepAuto();
  }, current.mode === "ask" ? 1650 : 880);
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

/* ---------- Wire Events ---------- */
$("#stepInBtn").onclick = () => enterLiveRoom();
$("#exitLiveBtn").onclick = () => exitLiveRoom();
$("#compareBtn").onclick = () => runCompareAllThree();

$("#liveMicAction").onclick = () => {
  if (!liveProfiles[2]?.embedding) startMicCapture("step_in", 2, "remember");
  else startMicCapture("turn", 2, "remember");
};

$("#liveAskSelfBtn").onclick = () => {
  flushPendingCommit();
  if (liveProfiles[2]?.embedding) {
    startMicCapture("turn", 2, "ask");
  } else {
    const latest = liveVault["003"][liveVault["003"].length - 1]?.text || "";
    const isDrink = /喝|咖啡|拿铁|美式|茶|椰|drink|coffee|latte|tea/i.test(latest);
    runTurn("ask", 2, isDrink ? t().sameQuestion : t().askMyMemory);
  }
};

$("#liveIsolationBtn").onclick = () => {
  // Query the other slot without passing any of the visitor’s notes.
  flushPendingCommit();
  const youMems = liveVault["003"];
  const probe = youMems.length ? t().isolationProbe : t().sameQuestion;
  runTurn("ask", 0, probe);
};

$("#composerBtn").onclick = () => {
  stopAuto();
  setComposerOpen(!composerOpen);
  if (composerOpen) $("#sayInput").focus();
};

$("#modeRemember").onclick = () => setMode("remember", true);
$("#modeAsk").onclick = () => setMode("ask", true);

$("#sayForm").onsubmit = e => {
  e.preventDefault();
  const val = $("#sayInput").value.trim();
  if (!val) return;
  $("#sayInput").value = "";
  stopAuto();
  if (liveMode && selectedSlot === 2 && !liveProfiles[2]) {
    // Allow text fallback to also materialize You in slot 2
    liveProfiles[2] = {id: "003", name: t().youName, slot: 2, embedding: null, strip: DEMO_STRIPS[2], samples: 0, pitchHz: 0};
    buildLabels();
    renderIsland();
  }
  setComposerOpen(false);
  runTurn(mode, selectedSlot, val);
};

$("#autoBtn").onclick = () => {
  if (autoPlaying) stopAuto();
  else startAuto(true);
};

$("#soundBtn").onclick = () => {
  soundEnabled = !soundEnabled;
  renderIsland();
  if (!soundEnabled) stopSpeech();
  else {
    sfxLock();
    answerPlayer.play();
  }
};

$("#replayBtn").onclick = () => {
  if (answerPlayer.finish) return stopSpeech();
  soundEnabled = true;
  renderIsland();
  answerPlayer.play(true);
};

$("#jsonToggle").onclick = () => {
  jsonOpen = !jsonOpen;
  $("#jsonBox").hidden = !jsonOpen;
  $("#jsonToggle").setAttribute("aria-expanded", String(jsonOpen));
  $("#jsonToggle").textContent = jsonOpen ? "JSON ▴" : "JSON ▾";
};

$("#langBtn").onclick = () => {
  ++turnToken;
  stopSpeech();
  const wasAuto = autoPlaying;
  lang = lang === "zh" ? "en" : "zh";
  const url = new URL(location.href);
  if (lang === "en") url.searchParams.set("lang", "en");
  else url.searchParams.delete("lang");
  history.replaceState(null, "", url);
  applyLocale();
  if (!liveMode) {
    if (wasAuto) startAuto(true);
    else {
      clearDemoVaults();
      t().script.slice(0, 3).forEach(s => {
        const sp = currentSpeakers()[s.slot];
        demoVault[sp.id].push({text: s.text, tag: s.tag, ts: Date.now(), fresh: false});
      });
      runTurn("ask", selectedSlot, t().script[3 + selectedSlot].text, null, true);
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

window.addEventListener("keydown", e => {
  if (e.key === "Escape" && composerOpen) setComposerOpen(false);
});
document.addEventListener("visibilitychange", () => { if (document.hidden) stopSpeech(); });
window.addEventListener("pagehide", () => { stopCapture(); stopSpeech(); });

/* ---------- Boot ---------- */
try { initGL(); } catch { showFallback(); }
applyLocale();
clearTrace();
requestAnimationFrame(frame);
// A missing recording leaves the original browser-only controls available.
const initialTurn = turnToken;
loadRecordings().catch(() => { recordings = null; }).then(() => {
  if (liveMode || turnToken !== initialTurn) return;
  if (autoPlaying) {
    autoTimer = setTimeout(stepAuto, 420);
  } else if (reduce && !composerOpen) {
    t().script.slice(0, 3).forEach(s => {
      const sp = currentSpeakers()[s.slot];
      demoVault[sp.id].push({text: s.text, tag: s.tag, ts: Date.now(), fresh: false});
    });
    runTurn("ask", 0, t().script[3].text, null, true);
  }
});
