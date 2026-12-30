"use strict";

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const repo = "https://github.com/cyfyifanchen/EverOS-VoicePrint";
const media = repo + "/releases/download/docs-media-v2/";
const live = document.documentElement.dataset.backend === "everos";
let english = new URLSearchParams(location.search).get("lang") === "en";
const t = (zh, en) => english ? en : zh;
const pressed = (btn, on) => btn.setAttribute("aria-pressed", String(on));
const element = (tag, text) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};
// Human-edited translations for the ten recorded summaries. Key by text, never by speaker.
const translations = new Map([
  ["记住我的驾驶设置，空调二十一度，打开座椅通风，导航避开高速。",
    ["Ventilated seats · Avoid highways", "Remember my driving settings. Set the cabin to 21 °C, turn on seat ventilation and avoid highways."]],
  ["记住我的驾驶设置，空调二十三度，风量一档，导航优先走高速。",
    ["Fan speed 1 · Prefer highways", "Remember my driving settings. Set the cabin to 23 °C, use fan speed one and prefer highways."]],
  ["我负责跟进安卓的崩溃率，连续二十四小时低于百分之零点五，再考虑扩大灰度。",
    ["Check the crash rate", "Consider expanding only after 24 hours below 0.5%.",
      "I’ll track the Android crash rate. We can consider expanding after a full day below 0.5%."]],
  ["我负责跟进安卓十四的闪退，明早九点前对比全新安装和覆盖升级的结果。",
    ["Reproduce the crash", "Compare clean installs and upgrades on Android 14 by 9 a.m. tomorrow.",
      "I’ll investigate the Android 14 crashes and compare clean installs with upgrades by 9 a.m. tomorrow."]],
  ["记住我的车位，地下二层，十八号，靠近东侧电梯。",
    ["Level B2 · East elevator", "Remember my parking space. B2, space 18, by the east elevator."]],
  ["记住我的车位，地下三层，二十六号，靠近西侧电梯。",
    ["Level B3 · West elevator", "Remember my parking space. B3, space 26, by the west elevator."]],
  ["记住我的评审文稿，停在第六页，下次核对各个版本的崩溃率。",
    ["Slide 6", "Check crash rates across OS versions.", "I stopped on slide 6. Next time I need to check crash rates by OS version."]],
  ["记住我的评审文稿，停在第八页，下次确认回滚负责人。",
    ["Slide 8", "Confirm who owns the rollback.", "I stopped on slide 8. Next time I need to confirm who owns the rollback."]],
  ["我的样件放在左侧交接区，给右边的检测仪留出空间。",
    ["Left tray", "Keep the instrument on the right clear.", "Place my part in the left tray to make room for the instrument on the right."]],
  ["我的样件放在右侧交接区，方便直接装入测试夹具。",
    ["Right tray", "Next to the test fixture.", "Place my part in the right tray so I can load it directly into the fixture."]]
]);
let scene, clip = 0, step = "search", samples, traces, result, draw;
let audio, playing, timeout, warmup, queued, robotMoveTimer, gameTimelineRaf = 0;
let povPlayer = null, povIntroDone = false;
let voxlockAudio = null, voxlockActiveBtn = null, voxlockOpenedOnce = false;

// Verified local CPU benchmark (VoxLock int8 ONNX + CAM++ + FunASR Paraformer ZH)
const VOXLOCK_DEMOS = {
  release: {
    tab: ["01 会议室 · 0 dB 等音量叠音", "01 Meeting Room · 0 dB Overlap"],
    subtitle: [
      "林月与周言以完全相同音量（0 dB）同时发言。不开隔离时 CAM++ 丢失林月且 ASR 揉成错误记忆；开启 VoxLock 后复用注册 3 秒参考音，同一段录音自动拆成两条干净记忆，分别写入各自 user_id。",
      "Maya and Jules speak simultaneously at equal volume (0 dB). Without isolation, CAM++ drops Maya and ASR merges both sentences into a corrupted memory. VoxLock reuses each speaker’s 3 s enrolled clip to split one recording into two clean EverOS memories."
    ],
    raw: {
      file: "voxlock-v1-room-mix.mp3",
      badge: ["未开启隔离 · 0 dB 原始叠音", "NO ISOLATION · 0 dB RAW OVERLAP"],
      score: ["CAM++ 林月 0.254 ❌ 丢失 · CER 65.5%", "CAM++ Maya 0.254 ❌ dropped · CER 65.5%"],
      quote: [
        "“我负责更跟进安卓的功司呢闪退连续二十四小时五点百分之零点五，全新安装覆盖升级的结果。”",
        "ASR merged both voices into garbled cross-talk (CER 65.5%): crash-rate & Android 14 commitments fused together."
      ],
      verdict: ["⚠ 记忆串味：两人承诺揉成一条假记忆，无法安全写入 EverOS", "⚠ Memory pollution: two speakers fused into one corrupted record"]
    },
    tracks: [
      {
        file: "voxlock-v1-room-maya.mp3",
        badge: ["VOXLOCK 拆出 · MAYA 林月 · 001", "VOXLOCK EXTRACTED · MAYA · 001"],
        score: ["CAM++ 0.773 (+0.688) · CER 0.0% · 0 串词", "CAM++ 0.773 (+0.688) · CER 0.0% · 0 leaks"],
        quote: [
          "“我负责跟进安卓的崩溃率，连续二十四小时低于百分之零点五，再考虑扩大灰度。”",
          "“I’ll track the Android crash rate — only expand after 24h below 0.5%.”"
        ],
        verdict: ["✓ 精准写入 EverOS · sender_id = 001", "✓ Clean write → EverOS sender_id = 001"]
      },
      {
        file: "voxlock-v1-room-jules.mp3",
        badge: ["同一段混音拆出 · JULES 周言 · 002", "SAME MIX EXTRACTED · JULES · 002"],
        score: ["CAM++ 0.804 (+0.674) · CER 0.0% · 0 串词", "CAM++ 0.804 (+0.674) · CER 0.0% · 0 leaks"],
        quote: [
          "“我负责跟进安卓十四的闪退，明早九点前对比全新安装和覆盖升级的结果。”",
          "“I’ll investigate Android 14 crashes and compare clean installs vs upgrades by 9 a.m.”"
        ],
        verdict: ["✓ 精准写入 EverOS · sender_id = 002", "✓ Clean write → EverOS sender_id = 002"]
      }
    ]
  },
  drive: {
    tab: ["02 智能座舱 · +3 dB 主副驾插话", "02 Smart Cockpit · +3 dB Crosstalk"],
    subtitle: [
      "主驾林月说“21度/座椅通风/避开高速”，副驾周言同时插话说“23度/风量一档/优先高速”。未隔离时系统直接误认成副驾并覆盖主驾偏好；开启 VoxLock 后既可锁定主驾，也能反向提取 -3 dB 弱声副驾。",
      "Driver Maya sets 21 °C / seat ventilation / avoid highways while passenger Jules speaks simultaneously (23 °C / fan 1 / prefer highways). Without isolation, CAM++ locks onto Jules and overwrites Maya’s preferences; VoxLock cleanly separates both."
    ],
    raw: {
      file: "voxlock-v1-drive-mix.mp3",
      badge: ["未开启隔离 · 主副驾同时说话", "NO ISOLATION · CABIN CROSSTALK"],
      score: ["CAM++ 误判周言 0.608（林月 0.264）· 9 处串词", "CAM++ misidentified Jules 0.608 (Maya 0.264) · 9 leaked n-grams"],
      quote: [
        "“记住下设置空调二十三度风量一档导航优先走高速。”（主驾 21°C / 避开高速全部丢失）",
        "Driver Maya’s 21 °C & avoid-highway settings completely drowned out by passenger Jules’s 23 °C preference."
      ],
      verdict: ["⚠ 认错说话人：副驾偏好直接覆盖主驾记忆", "⚠ Wrong speaker: passenger preferences overwrite driver memory"]
    },
    tracks: [
      {
        file: "voxlock-v1-drive-maya.mp3",
        badge: ["VOXLOCK 锁定主驾 · MAYA 林月 · 001", "VOXLOCK DRIVER LOCK · MAYA · 001"],
        score: ["CAM++ 0.707 (+0.575) · 0 副驾串词", "CAM++ 0.707 (+0.575) · 0 passenger leaks"],
        quote: [
          "“记住我的驾驶设置，空调二十一度，打开座椅通风，导航避开高速。”",
          "“Remember my driving settings: 21 °C, seat ventilation on, avoid highways.”"
        ],
        verdict: ["✓ 精准写入主驾记忆 · 21 °C · 避开高速", "✓ Clean write → Driver 001 · 21 °C · Avoid highways"]
      },
      {
        file: "voxlock-v1-drive-jules.mp3",
        badge: ["VOXLOCK 反向提取 -3 dB 副驾 · JULES · 002", "VOXLOCK -3 dB PASSENGER · JULES · 002"],
        score: ["CAM++ 0.731 (+0.560) · 0 主驾串词", "CAM++ 0.731 (+0.560) · 0 driver leaks"],
        quote: [
          "“记住我的驾驶设置，空调二十三度，风量一档，导航优先走高速。”",
          "“Remember my driving settings: 23 °C, fan speed 1, prefer highways.”"
        ],
        verdict: ["✓ 精准写入副驾记忆 · 23 °C · 优先高速", "✓ Clean write → Passenger 002 · 23 °C · Prefer highways"]
      }
    ]
  }
};

function stopVoxLockAudio() {
  if (voxlockAudio) {
    voxlockAudio.ontimeupdate = voxlockAudio.onended = voxlockAudio.onerror = null;
    voxlockAudio.pause();
    voxlockAudio.replaceChildren();
    voxlockAudio.load();
    voxlockAudio = null;
  }
  if (voxlockActiveBtn) {
    pressed(voxlockActiveBtn, false);
    voxlockActiveBtn.textContent = voxlockActiveBtn.dataset.idle || "";
    const bar = voxlockActiveBtn.closest(".vl-playrow")?.querySelector(".vl-prog i");
    if (bar) bar.style.width = "0%";
    voxlockActiveBtn = null;
  }
}

function playVoxLockTrack(btn, fill, file) {
  const same = voxlockActiveBtn === btn;
  stopAudio();
  stopVoxLockAudio();
  if (same) return;
  voxlockActiveBtn = btn;
  pressed(btn, true);
  btn.textContent = t("■ 停止播放", "■ Stop");
  const a = voxlockAudio = AnswerVoice.mp3(media + file);
  a.ontimeupdate = () => {
    if (voxlockAudio === a && a.duration > 0) {
      fill.style.width = Math.min(100, Math.round((a.currentTime / a.duration) * 100)) + "%";
    }
  };
  a.onended = stopVoxLockAudio;
  a.onerror = () => {
    stopVoxLockAudio();
    btn.textContent = t("加载失败 · 重试", "Retry");
  };
  a.play().catch(() => stopVoxLockAudio());
}

function buildVoxLockCard(item, isRaw) {
  const card = element("div", "");
  card.className = "vl-card " + (isRaw ? "is-raw" : "is-clean");
  const head = element("div", "");
  head.className = "vl-head";
  const badge = element("span", t(...item.badge));
  badge.className = "vl-badge";
  const score = element("span", t(...item.score));
  score.className = "vl-score";
  head.append(badge, score);

  const playrow = element("div", "");
  playrow.className = "vl-playrow";
  const idleLabel = isRaw ? t("▶ 听原始叠音", "▶ Play raw overlap") : t("▶ 听 VoxLock 拆出音轨", "▶ Play isolated track");
  const btn = element("button", idleLabel);
  btn.type = "button";
  btn.className = "vl-play";
  btn.dataset.idle = idleLabel;
  pressed(btn, false);
  const prog = element("div", "");
  prog.className = "vl-prog";
  const fill = element("i", "");
  prog.append(fill);
  btn.onclick = () => playVoxLockTrack(btn, fill, item.file);
  playrow.append(btn, prog);

  const quote = element("p", t(...item.quote));
  quote.className = "vl-quote";
  const verdict = element("div", t(...item.verdict));
  verdict.className = "vl-verdict";
  card.append(head, playrow, quote, verdict);
  return card;
}

function openVoxLockModal(activeKey) {
  stopAudio();
  stopVoxLockAudio();
  const key = VOXLOCK_DEMOS[activeKey] ? activeKey : "release";
  const demo = VOXLOCK_DEMOS[key];

  const tabs = element("div", "");
  tabs.className = "vl-tabs";
  for (const [k, d] of Object.entries(VOXLOCK_DEMOS)) {
    const b = element("button", t(...d.tab));
    b.type = "button";
    b.className = "vl-tab";
    pressed(b, k === key);
    b.onclick = () => openVoxLockModal(k);
    tabs.append(b);
  }

  const sub = element("p", t(...demo.subtitle));
  const rawCard = buildVoxLockCard(demo.raw, true);
  const tracksWrap = element("div", "");
  tracksWrap.className = "vl-tracks";
  demo.tracks.forEach(tr => tracksWrap.append(buildVoxLockCard(tr, false)));

  const foot = element("div", "");
  foot.className = "vl-foot";
  foot.append(
    element("span", t(
      "本地实测：VoxLock ONNX int8（74 MB，Apache-2.0，纯 CPU 单核 RTF 0.30 / 24 ms 延迟），零损伤干净原声（CAM++ 0.810 → 0.813），复用 /api/enroll 的 3 秒参考音即可支持 <3s 短指令与多人叠音拆轨。",
      "Measured locally: VoxLock ONNX int8 (74 MB, Apache-2.0, CPU single-thread RTF 0.30 / 24 ms latency), zero degradation on clean speech (CAM++ 0.810 → 0.813), reuses /api/enroll 3 s clips for short queries and multi-speaker separation."
    )),
    element("pre", "pip install -r requirements-voxlock.txt\nVOICE_ISOLATION=multi ./run.sh")
  );

  $("#dialog").classList.add("is-wide");
  dialog(t("VoxLock 抗叠音与目标人声隔离 · 实听对比", "VoxLock Voice Isolation · Live A/B Audio Compare"),
    tabs, sub, rawCard, tracksWrap, foot);
}

// EverOS v2 API memory records for the PC Gaming AI Co-Pilot scenario
function gameTraceFor(raidKey) {
  const isFrostwolf = raidKey === "frostwolf";
  const sessionId = isFrostwolf ? "raid-frostwolf-sanctum-2026-12-23" : "raid-obsidian-colossus-2026-12-24";
  const episodeId = isFrostwolf ? "ep_raid_frostwolf_bow" : "ep_raid_colossus_p2";
  const content = isFrostwolf
    ? t("霜狼神殿护盾吃火伤，站 2 号石柱后用烈焰长弓蓄力抛射破盾，再二连跳躲冲锋。",
        "Frostwolf Sanctum shield breaks to fire — hold behind Pillar 02 with Ember Longbow charged arc, double-jump the lunge.")
    : t("熔岩巨像二阶段 38% 血量抬手前摇 0.8s 弱冰（×2.4），换冰霜双刃 + 抗火药剂侧闪绕背可打断全屏震波。",
        "Obsidian Colossus Phase 2 (38% HP) opens a 0.8s frost weakpoint (x2.4) — equip Frost Blades + Fire Ward and flank-dodge the shockwave.");
  const query = isFrostwolf
    ? t("霜狼神殿破盾配装与站位", "Frostwolf Sanctum shield-break loadout and positioning")
    : t("熔岩巨像二阶段破防配装与躲避时机", "Obsidian Colossus Phase 2 counter loadout and dodge timing");
  const subject = isFrostwolf
    ? t("Boss 战术复盘 · 霜狼神殿", "Boss Tactical Review · Frostwolf Sanctum")
    : t("Boss 战术复盘 · 熔岩巨像二阶段", "Boss Tactical Review · Obsidian Colossus P2");
  return {
    add: {
      endpoint: "POST /api/v2/memory/add",
      status_code: 200,
      request: {
        session_id: sessionId,
        app_id: "everos_gaming_copilot",
        project_id: "pc_game_memory",
        messages: [{sender_id: "player_001", sender_name: "Local Account", role: "user", content}]
      },
      response: {status: "ok", data: {status: "accumulated", count: 1}}
    },
    flush: {
      endpoint: "POST /api/v2/memory/flush",
      status_code: 200,
      request: {session_id: sessionId, app_id: "everos_gaming_copilot", project_id: "pc_game_memory"},
      response: {status: "ok", data: {status: "extracted", episode_id: episodeId}}
    },
    search: {
      endpoint: "POST /api/v2/memory/search",
      status_code: 200,
      request: {
        app_id: "everos_gaming_copilot",
        project_id: "pc_game_memory",
        user_id: "player_001",
        query,
        method: "hybrid",
        top_k: 1,
        include_profile: true
      },
      response: {
        status: "ok",
        data: {
          episodes: [{id: episodeId, user_id: "player_001", subject, summary: content, score: isFrostwolf ? 0.95 : 0.96}]
        }
      }
    }
  };
}

function ensurePovPlayer() {
  if (!povPlayer && typeof PovVideo === "object" && $("#povCanvas")) {
    povPlayer = PovVideo.createPovPlayer($("#povCanvas"), {
      video: $("#povVideo"),
      img: $("#povImg"),
    });
    window.povPlayer = povPlayer;
  }
  return povPlayer;
}

function defaultClipFor(key) {
  if (key === "glasses") return 2; // Open on 14:30 Cross-Modal Recall (with captured 09:16 POV frame)
  if (key === "pc") return 1;      // Open on Today 20:15 Boss Raid Tactical Recall
  return new URLSearchParams(location.search).get("speaker") === "002" ? 1 : 0;
}

function prepareQuestion(track) {
  if (navigator.connection?.saveData) return;
  warmup = setTimeout(() => {
    if (!audio && !document.hidden && !deviceTrial.active) {
      queued = AnswerVoice.mp3(media + track.file);
    }
  }, 900);
}
function words(row) {
  const source = row.hit.summary;
  const zh = SpeakerMemory.describe(source);
  const en = translations.get(source);
  if (!english || !en) return {...zh, quote: source};
  return {title: en.length === 2 ? zh.title : en[0], detail: en.at(-2), quote: en.at(-1)};
}

function stopAudio() {
  clearTimeout(timeout);
  clearTimeout(warmup);
  clearTimeout(robotMoveTimer);
  if (gameTimelineRaf) {
    cancelAnimationFrame(gameTimelineRaf);
    gameTimelineRaf = 0;
  }
  if (queued) {
    queued.replaceChildren();
    queued.load();
    queued = null;
  }
  if (povPlayer?.playing) povPlayer.stop();
  $(".pov-monitor")?.classList.remove("is-playing");
  draw?.playback(null);
  setMeetingReplying(false);
  $("#play").removeAttribute("aria-busy");
  if (audio) {
    audio.onended = audio.onpause = audio.onerror = audio.ontimeupdate = audio.onplaying = audio.onwaiting = null;
    audio.pause();
    audio.replaceChildren();
    audio.load();
  }
  playing = audio = null;
  pressed($("#play"), false);
  const mod = cases[scene]?.modality;
  const isVideo = mod === "video";
  $("#play").setAttribute("aria-label",
    isVideo ? t("播放第一视角视频", "Play POV video")
    : mod === "context" ? t("播放跨天战术回放", "Play tactical replay")
    : t("播放提问", "Play question"));
  $("#original").textContent = isVideo ? t("听 14:30 提问", "Hear 14:30 ask") : t("播放原话", "Play statement");
  $$(".wave i").forEach(i => i.classList.remove("played"));
}

function playGameTimeline(durationSec = 5.2) {
  const same = playing === "game";
  stopAudio();
  if (same) return;
  playing = "game";
  pressed($("#play"), true);
  $("#play").setAttribute("aria-label", t("停止播放", "Stop playback"));
  const bars = $$(".wave i");
  const start = performance.now();
  let lastStage = -1;
  function tick(now) {
    if (playing !== "game") return;
    const p = Math.min(1, (now - start) / (durationSec * 1000));
    bars.forEach((bar, i) => bar.classList.toggle("played", i / bars.length < p));
    const stageIdx = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
    if (stageIdx !== lastStage) {
      lastStage = stageIdx;
      clip = stageIdx;
      applyContextMomentUI(stageIdx);
    }
    if (p < 1) {
      gameTimelineRaf = requestAnimationFrame(tick);
    } else {
      gameTimelineRaf = 0;
      playing = null;
      pressed($("#play"), false);
      $("#play").setAttribute("aria-label", t("播放跨天战术回放", "Play tactical replay"));
      bars.forEach(bar => bar.classList.remove("played"));
      clip = 1;
      applyContextMomentUI(1);
    }
  }
  gameTimelineRaf = requestAnimationFrame(tick);
}

function playPovTimeline(durationSec = 5.4) {
  const player = ensurePovPlayer();
  if (!player) return;
  const same = playing === "pov";
  stopAudio();
  if (same) return;
  playing = "pov";
  pressed($("#play"), true);
  $(".pov-monitor")?.classList.add("is-playing");
  $("#play").setAttribute("aria-label", t("停止播放", "Stop playback"));
  const bars = $$(".wave i");
  let lastStage = -1;
  player.play(
    p => {
      bars.forEach((bar, i) => bar.classList.toggle("played", i / bars.length < p));
      const stageIdx = p < 0.36 ? 0 : p < 0.74 ? 1 : 2;
      if (stageIdx !== lastStage) {
        lastStage = stageIdx;
        clip = stageIdx;
        applyVideoMomentUI(stageIdx, true);
      }
    },
    () => {
      playing = null;
      pressed($("#play"), false);
      $(".pov-monitor")?.classList.remove("is-playing");
      $("#play").setAttribute("aria-label", t("播放第一视角视频", "Play POV video"));
      clip = 2;
      applyVideoMomentUI(2, true);
    },
    durationSec
  );
}

function listen(kind, track) {
  if (kind === "question" && cases[scene]?.modality === "video") {
    return playPovTimeline();
  }
  if (kind === "question" && cases[scene]?.modality === "context") {
    return playGameTimeline();
  }
  const same = playing === kind;
  const prepared = kind === "question" && queued && !queued.error && !queued.dataset.failed ? queued : null;
  if (prepared) queued = null;
  stopAudio();
  $("#audioStatus").hidden = true;
  if (same) return;
  playing = kind;
  const a = audio = prepared || AnswerVoice.mp3(media + track.file);
  const fail = () => {
    if (audio !== a) return;
    stopAudio();
    $("#audioStatus").textContent = t("录音加载失败，请重试。仍可查看原文和检索记录。", "Audio unavailable. Retry or read the transcript and trace below.");
    $("#audioStatus").hidden = false;
  };
  a.onwaiting = () => {
    if (kind === "question") $("#play").setAttribute("aria-busy", "true");
    else $("#original").textContent = t("正在加载…", "Loading…");
  };
  a.onplaying = () => {
    if (audio !== a) return;
    $("#play").removeAttribute("aria-busy");
    if (kind === "note") $("#original").textContent = t("停止播放", "Stop playback");
    if (scene === "release") setMeetingReplying(true);
    else draw?.playback(a, track.wave);
  };
  a.onerror = fail;
  a.onended = stopAudio;
  a.onpause = () => {
    if (audio === a && a.paused && !a.ended) stopAudio();
  };
  timeout = setTimeout(fail, 15000);
  if (kind === "question") {
    pressed($("#play"), true);
    $("#play").setAttribute("aria-label", t("停止播放", "Stop playback"));
    const bars = $$(".wave i");
    a.ontimeupdate = () => bars.forEach((bar, i) => bar.classList.toggle("played", i / bars.length < a.currentTime / a.duration));
  } else $("#original").textContent = t("停止播放", "Stop playback");
  a.play().then(() => { if (audio === a) clearTimeout(timeout); }).catch(fail);
}

function inspect() {
  const config = cases[scene];
  const {decision, trace} = result;
  const {threshold, margin} = SpeakerMemory;

  if (config.modality === "video") {
    $("#method").textContent = t(
      "智能眼镜无需声纹辨人：第一视角视频流持续检测车位牌与电梯标识，命中关键帧后结构化写入 EverOS，跨小时提问时直接按情景记忆召回。",
      "Smart glasses need no voiceprint: continuous first-person video detects parking and elevator signage, writes the visual episode to EverOS, and recalls it hours later.");
    $("#scores").textContent = clip === 0
      ? t("POV 1080p · 30 FPS · 等待关键帧触发", "POV 1080p · 30 FPS · Waiting for keyframe")
      : t("视觉置信度 OCR B2·18 (0.98)  /  东侧电梯 (0.96)", "Vision confidence OCR B2·18 (0.98)  /  East elevator (0.96)");
    $("#provenance").textContent = t("下方为 EverOS 开源版 1.8.0 真实写入、抽取与检索运行记录（非实时请求）。", "Recorded EverOS 1.8.0 write, extraction, and search trace (not a live server call).");
    const activeTrace = clip === 0 ? null : trace;
    $("#requests").hidden = !activeTrace;
    $("#trace").textContent = "";
    if (!activeTrace) {
      $("#route").textContent = t("09:14 视频流扫描中 · 尚未写入", "09:14 Streaming POV · No write yet");
      return;
    }
    $("#route").textContent = "video_frame 09:16   →   " + activeTrace.add.response.data.status + "   →   " + activeTrace.flush.response.data.status + "   →   recall 14:30";
    $$("[data-step]").forEach(b => pressed(b, b.dataset.step === step));
    const call = activeTrace[step];
    $("#trace").textContent = call.endpoint + "\n\n" + JSON.stringify(call.request, null, 2) +
      "\n\nHTTP " + call.status_code + "\n" + JSON.stringify(call.response, null, 2);
    $("#trace").scrollTop = 0;
    return;
  }

  if (config.modality === "context") {
    const gameTrace = gameTraceFor(clip === 2 ? "frostwolf" : "colossus");
    $("#method").textContent = t(
      "游戏 PC 已自带本机登录态，无需声纹区分：EverOS 自动记录昨夜 Boss 阶段血线、弱点属性与有效配装，跨天重开或切副本时直接按战局召回战术与全息 HUD。",
      "A personal gaming PC already knows who is signed in. EverOS remembers Boss phase thresholds, elemental weakpoints, and working loadouts across days, restoring tactics and HUD cues automatically.");
    $("#scores").textContent = clip === 2
      ? t("游戏战术上下文：霜狼神殿 · 烈焰长弓破盾", "Game context: Frostwolf Sanctum · Ember Longbow")
      : t("游戏战术上下文：熔岩巨像 P2 · 弱冰 ×2.4（间隔 20h 35m）", "Game context: Obsidian Colossus P2 · Ice ×2.4 (20h 35m gap)");
    $("#provenance").textContent = t("下方展示 PC 游戏 AI 战备搭档写入、抽取与跨天检索的 EverOS v2 API 记忆数据结构。", "EverOS v2 API write, extraction, and hybrid search payload for the PC gaming co-pilot memory flow.");
    $("#requests").hidden = false;
    $("#route").textContent = (clip === 0 ? "raid 23:40" : "resume 20:15") + "   →   " + gameTrace.add.response.data.status + "   →   " + gameTrace.flush.response.data.status + "   →   " + (clip === 2 ? "frostwolf-bow" : "colossus-p2-frost");
    $$("[data-step]").forEach(b => pressed(b, b.dataset.step === step));
    const call = gameTrace[step];
    $("#trace").textContent = call.endpoint + "\n\n" + JSON.stringify(call.request, null, 2) +
      "\n\nHTTP " + call.status_code + "\n" + JSON.stringify(call.response, null, 2);
    $("#trace").scrollTop = 0;
    return;
  }

  $("#method").textContent = t(
    "从合成录音提取 MFCC 和基频，浏览器用预先提取的特征现场计算余弦相似度。最高分需达到 " + threshold.toFixed(2) + "，且领先至少 " + margin + "。相似度不代表正确率。",
    "The browser compares precomputed MFCC and pitch features from synthetic clips. Cosine similarity must reach " + threshold.toFixed(2) + " with a lead of at least " + margin + ". This is not an accuracy estimate.");
  $("#scores").textContent = decision.rows.map(r => ["Maya", "Jules"][r.slot] + "   " + r.score.toFixed(3)).join("   /   ");
  $("#requests").hidden = !trace;
  $("#trace").textContent = "";
  $("#provenance").textContent = t("原话来自合成语音脚本。EverOS 开源版 1.8.0 使用原话作摘要，完成写入、索引和关键词检索。下方是当次运行记录，非实时请求。", "The script supplied the Mandarin text. EverOS 1.8.0 stored and indexed each verbatim summary and ran keyword search. These are recorded requests. English text is a translation.");
  if (!trace) {
    $("#route").textContent = t("未匹配 · 已跳过检索", "No match · Search skipped");
    $("#provenance").textContent = t("未达到匹配条件，不读取任何人的检索记录。", "No stored response was selected for this voice.");
    return;
  }
  $("#route").textContent = "sender_id " + result.message.sender_id + "   →   " + trace.add.response.data.status + "   →   " + trace.flush.response.data.status + "   →   user_id " + result.hit.user_id;
  $$("[data-step]").forEach(b => pressed(b, b.dataset.step === step));
  const call = trace[step];
  $("#trace").textContent = call.endpoint + "\n\n" + JSON.stringify(call.request, null, 2) +
    "\n\nHTTP " + call.status_code + "\n" + JSON.stringify(call.response, null, 2);
  $("#trace").scrollTop = 0;
}

function renderTagPills(pills) {
  const lockHud = $("#lockHud");
  if (!lockHud) return;
  lockHud.replaceChildren(...pills.map(([text, cls]) => {
    const tag = element("span", text);
    tag.className = "meta-chip" + (cls ? " " + cls : "");
    return tag;
  }));
}

function setPovExpanded(on) {
  const box = $("#povMonitor");
  const backdrop = $("#povBackdrop");
  const btn = $("#povExpand");
  if (!box) return;
  const active = Boolean(on && !box.hidden);
  box.classList.toggle("is-expanded", active);
  if (backdrop) backdrop.hidden = !active;
  if (btn) {
    pressed(btn, active);
    btn.textContent = active ? t("收起", "Collapse") : t("放大", "Expand");
  }
}

function applyVideoMomentUI(stageIdx, fromPlayback = false) {
  const config = cases.glasses;
  const moment = config.moments[stageIdx] || config.moments[2];
  result = SpeakerMemory.replay(samples, traces, "glasses", 0);
  const content = words(result);
  step = moment.step;

  $$("[data-clip]").forEach(b => pressed(b, Number(b.dataset.clip) === stageIdx));
  $("#match").classList.remove("miss");
  $(".recall")?.classList.toggle("miss", false);
  $("#povMonitor")?.classList.toggle("is-capturing", stageIdx === 1);

  const player = ensurePovPlayer();
  if (player) {
    player.setMeta({level: "B2", bay: "18", isEast: true, isEnglish: english});
    if (!fromPlayback) player.seek(moment.progress);
  }

  if (stageIdx === 0) {
    $("#owner").textContent = t("第一视角视频流 · 09:14", "POV Video Stream · 09:14");
    $("#match").textContent = t("30 FPS · 扫描环境", "30 FPS · Scanning");
    $("#povStatus").textContent = t("09:14 · 驶入地库", "09:14 · Drive in");
    renderTagPills([
      [t("第一视角 1080p", "POV 1080p"), ""],
      [t("地下二层通道", "B2 AISLE"), ""],
      [t("等待关键帧", "SCANNING"), ""],
    ]);
    $("#resultLabel").textContent = t("实时视觉感知", "LIVE VISION FEED");
    $("#filter").textContent = "stream · 30fps";
    $("#answer").textContent = t("正在驶入地下车库", "Entering parking garage");
    $("#detail").textContent = t("第一视角持续感知前方车位编号与电梯导向牌，命中后自动沉淀记忆。", "Continuous first-person feed watching for bay numbers and elevator signage.");
    $("#evidence").hidden = true;
    if (!deviceTrial.active) paintScene(null);
  } else if (stageIdx === 1) {
    $("#owner").textContent = t("视觉关键帧捕获 · 09:16", "Keyframe Captured · 09:16");
    $("#match").textContent = t("OCR 0.98 → 写入 EverOS", "OCR 0.98 → EverOS");
    $("#povStatus").textContent = t("09:16 · 捕获 B2·18", "09:16 · Locked B2·18");
    renderTagPills([
      ["OCR B2·18", "win"],
      [t("东侧电梯", "EAST ELEV"), "win"],
      ["EXTRACTED", "win"],
    ]);
    $("#resultLabel").textContent = t("EverOS 视觉记忆写入", "EverOS visual write");
    $("#filter").textContent = "frame = 09:16";
    $("#answer").textContent = content.title;
    $("#detail").textContent = t("已自动抽取并写入：", "Extracted & stored: ") + content.detail;
    $("#when").textContent = t(...config.when);
    $("#source").textContent = t(
      "OCR 自动锁定柱标 B2·18 (0.98) 与东侧电梯导向牌 (0.96)，无需口述或手动拍照，关键帧结构化写入 EverOS。",
      "OCR locked pillar B2·18 (0.98) and East Elevator sign (0.96) automatically from live POV video into EverOS."
    );
    $("#evidence").hidden = false;
    if (!deviceTrial.active) paintScene(result.hit);
  } else {
    $("#owner").textContent = t("跨模态记忆召回 · 14:30", "Cross-Modal Recall · 14:30");
    $("#match").textContent = t("5 小时 14 分后 · 命中 09:16 画面", "5h 14m later · Frame 09:16");
    $("#povStatus").textContent = t("14:30 · 召回 09:16 帧", "14:30 · Frame 09:16");
    renderTagPills([
      [t("视频关键帧 09:16", "FRAME 09:16"), "win"],
      [t("空间路径投射", "3D AR ROUTE"), "win"],
      ["EVEROS · 001", "win"],
    ]);
    $("#resultLabel").textContent = t("EverOS 多模态召回", "EverOS multimodal recall");
    $("#filter").textContent = "frame → 3D AR";
    $("#answer").textContent = content.title;
    $("#detail").textContent = content.detail;
    $("#when").textContent = t(...config.when);
    $("#source").textContent = t(
      "OCR 自动锁定柱标 B2·18 (0.98) 与东侧电梯导向牌 (0.96)，5 小时 14 分后一问即投射 3D 车库步行路线。",
      "OCR locked pillar B2·18 (0.98) and East Elevator sign (0.96) at 09:16, recalling the 3D AR walking route 5h 14m later."
    );
    $("#evidence").hidden = false;
    if (!deviceTrial.active) paintScene(result.hit);
  }
  inspect();
}

function applyContextMomentUI(stageIdx) {
  const config = cases.pc;
  const moment = config.moments[stageIdx] || config.moments[1];
  const traceSlot = moment.traceSlot;
  result = SpeakerMemory.replay(samples, traces, "pc", traceSlot);
  step = moment.step;

  $("#question").textContent = t(
    stageIdx === 2 ? "霜狼神殿的破盾配装怎么打？" : "熔岩巨像二阶段怎么破防？",
    stageIdx === 2 ? "Loadout for Frostwolf shield?" : "How to break Colossus P2?"
  );
  $("#length").textContent = stageIdx === 0 ? "23:40" : stageIdx === 1 ? "20:15" : "RAID B";
  $$("[data-clip]").forEach(b => pressed(b, Number(b.dataset.clip) === stageIdx));

  $("#match").classList.remove("miss");
  $(".recall")?.classList.remove("miss");
  if (stageIdx === 0) {
    $("#owner").textContent = t("游戏画面捕获 · 昨夜 23:40", "Game Telemetry Capture · 23:40");
    $("#match").textContent = t("熔岩巨像 · 二阶段 38% → 写入 EverOS", "Obsidian Colossus · P2 38% → EverOS");
    renderTagPills([["BOSS P2 · 38%", ""], [t("弱冰 ×2.4", "ICE ×2.4"), "win"], [t("战术已沉淀", "TACTIC SAVED"), "win"]]);
    $("#resultLabel").textContent = t("EverOS 战术记忆写入", "EverOS combat write");
    $("#filter").textContent = "raid = 23:40";
    $("#answer").textContent = t("冰霜双刃 · 0.8s 侧闪破防", "Frost Blades · 0.8s Flank Break");
    $("#detail").textContent = t("第 3 次卡关自动复盘：Boss 二阶段抬手前摇 0.8s 弱冰，侧闪绕背可打断全屏熔岩震波。", "Auto-logged after wipe #3: 0.8s wind-up exposes frost weakness; flanking dodge cancels the arena shockwave.");
    $("#source").textContent = t(
      "“熔岩巨像二阶段 38% 血量抬手前摇 0.8s 弱冰（×2.4），换冰霜双刃 + 抗火药剂侧闪破防。”",
      "“Obsidian Colossus Phase 2 (38% HP) opens a 0.8s frost weakpoint (×2.4) — equip Frost Blades + Fire Ward and flank-dodge.”"
    );
  } else if (stageIdx === 1) {
    $("#owner").textContent = t("跨天战术召回 · 今日 20:15", "Cross-Day Tactical Recall · 20:15");
    $("#match").textContent = t("上线即召回 · 间隔 20h 35m", "20h 35m later · Instant HUD");
    renderTagPills([[t("AI 战备搭档", "CO-PILOT HUD"), "win"], [t("冰霜双刃", "FROST BLADES"), "win"], ["EVEROS · 001", "win"]]);
    $("#resultLabel").textContent = t("EverOS 战术召回", "EverOS tactical recall");
    $("#filter").textContent = "boss → phase 2";
    $("#answer").textContent = t("冰霜双刃 · 0.8s 侧闪破防", "Frost Blades · 0.8s Flank Break");
    $("#detail").textContent = t("自动恢复冰霜双刃 + 抗火药剂配装，并在全息战局中投射弱点锁定环与金色侧闪破防轨迹。", "Restores Frost Blades + Fire Ward automatically and projects weakpoint lock + golden flank-dodge vectors onto the HUD.");
    $("#source").textContent = t(
      "“熔岩巨像二阶段 38% 血量抬手前摇 0.8s 弱冰（×2.4），换冰霜双刃 + 抗火药剂侧闪破防。”",
      "“Obsidian Colossus Phase 2 (38% HP) opens a 0.8s frost weakpoint (×2.4) — equip Frost Blades + Fire Ward and flank-dodge.”"
    );
  } else {
    $("#owner").textContent = t("副本上下文切换 · 霜狼神殿", "Raid Switch · Frostwolf Sanctum");
    $("#match").textContent = t("烈焰长弓 · 远程破盾", "Ember Longbow · Shield Break");
    renderTagPills([[t("副本切换", "RAID B"), "win"], [t("烈焰长弓", "EMBER BOW"), "win"], ["EVEROS · 002", "win"]]);
    $("#resultLabel").textContent = t("EverOS 战术召回", "EverOS tactical recall");
    $("#filter").textContent = "raid → frostwolf";
    $("#answer").textContent = t("烈焰长弓 · 2 号石柱破盾", "Ember Longbow · Pillar 02 Break");
    $("#detail").textContent = t("切入霜狼神殿自动切换烈焰长弓破冰盾，并标注上次验证通过的 2 号石柱卡视角抛物线射界。", "Switches to Ember Longbow for frost-shield break and restores your verified Pillar 02 cover & ballistic arc.");
    $("#source").textContent = t(
      "“霜狼神殿护盾吃火伤，站 2 号石柱后用烈焰长弓蓄力抛射破盾，再二连跳躲冲锋。”",
      "“Frostwolf Sanctum shield breaks to fire — hold behind Pillar 02 with Ember Longbow charged arc, double-jump the lunge.”"
    );
  }
  $("#when").textContent = t(...config.when);
  $("#evidence").hidden = false;
  inspect();
  if (!deviceTrial.active) paintScene(result.hit, moment.mode || "recall");
}

function renderCase(animateAction = false) {
  stopAudio();
  const config = cases[scene];
  const modality = config.modality || "voiceprint";
  $("#cases").dataset.modality = modality;
  $("#original").hidden = modality === "context";
  $("#audioStatus").hidden = true;
  $("#headline").textContent = t(...config.title);
  $("#intro").textContent = t(...config.intro);
  $("#sampleLabel").textContent = t(...config.tag);
  document.title = $("#headline").textContent + " · EverOS";

  const povBox = $("#povMonitor");
  if (povBox) {
    povBox.hidden = modality !== "video";
    if (modality !== "video") {
      setPovExpanded(false);
      povPlayer?.setCustomMedia(null, null);
    }
  }

  // Update the 3 bottom selector pills cleanly per modality
  const voiceBtns = $$("#cases [data-clip]");
  if (modality === "voiceprint") {
    const labels = ["Maya", "Jules", t("未登记访客", "Guest")];
    voiceBtns.forEach((b, i) => { b.textContent = labels[i]; });
  } else {
    config.moments.forEach((m, i) => {
      if (voiceBtns[i]) voiceBtns[i].textContent = t(...m.label);
    });
  }

  if (!samples) return;

  $("#scene").textContent = config.code;
  const next = Object.keys(cases)[(Object.keys(cases).indexOf(scene) + 1) % Object.keys(cases).length];
  const nextLabel = $('nav a[href="#' + next + '"] span')?.textContent || $('nav a[href="#' + next + '"]').textContent;
  $("#extend").href = "#" + next;
  $("#extend").textContent = nextLabel + " →";

  const isoBtn = $("#isolate");
  const isVoiceOverlapScene = scene === "release" || scene === "drive";
  if (isoBtn) {
    isoBtn.hidden = !isVoiceOverlapScene;
    isoBtn.textContent = t("抗叠音 · VoxLock", "VoxLock isolation");
  }
  const topIso = $("#topIsolate");
  if (topIso) {
    topIso.hidden = !isVoiceOverlapScene;
    topIso.textContent = t("声纹抗叠音 · VoxLock", "VoxLock Isolator");
  }

  // 1. EGOCENTRIC VIDEO MODALITY (03 Smart Glasses)
  if (modality === "video") {
    $("#question").textContent = t("播放第一视角 · 09:14 → 14:30", "Play POV video · 09:14 → 14:30");
    // Render 48 sleek video timeline scrubber bars
    const bars = Array.from({length: 48}, (_, i) => {
      const b = element("i", "");
      const peak = (i >= 18 && i <= 26) ? 11 : (i >= 36 ? 9 : 4 + ((i * 7) % 5));
      b.style.height = peak + "px";
      return b;
    });
    $(".wave").replaceChildren(...bars);
    $("#length").textContent = "5.4 s";
    $("#tryDevice").textContent = t(...config.action);
    $("#tryDevice").hidden = false;
    $("#swap").hidden = true;
    $("#compare").hidden = false;
    $("#compare").textContent = t("对比两次停车", "Compare trips");
    $("#notice").textContent = t("第一视角实景视频流 · 帧同步 OCR 视觉追踪 · EverOS 1.8.0 记忆记录 · 点击右上角视频窗可重播或放大", "Photorealistic POV video stream · Frame-locked OCR tracking · Recorded EverOS 1.8.0 trace · Click video to replay or expand");
    $("#loading").hidden = true;
    $("#content").hidden = false;
    applyVideoMomentUI(clip, false);
    if (deviceTrial.active) deviceTrial.render();
    else if (!povIntroDone && !matchMedia("(prefers-reduced-motion: reduce)").matches && new URLSearchParams(location.search).get("static") !== "1") {
      povIntroDone = true;
      playPovTimeline(3.8);
    }
    return;
  }

  // 2. GAME AI CO-PILOT MODALITY (04 Gaming PC)
  if (modality === "context") {
    const bars = Array.from({length: 48}, (_, i) => {
      const b = element("i", "");
      const peak = (i >= 14 && i <= 21) ? 12 : (i >= 30 && i <= 38) ? 10 : 3 + ((i * 5) % 6);
      b.style.height = peak + "px";
      return b;
    });
    $(".wave").replaceChildren(...bars);
    $("#tryDevice").textContent = t(...config.action);
    $("#tryDevice").hidden = false;
    $("#swap").hidden = true;
    $("#compare").hidden = false;
    $("#compare").textContent = t("对比两场 Boss 战术", "Compare raids");
    $("#notice").textContent = t("跨会话游戏 AI 战备记忆 · 点左侧配装/右侧雷达切副本 · 拖动旋转机身与全息战局", "Cross-session gaming memory · Click 3D HUD wings · Drag to orbit");
    $("#loading").hidden = true;
    $("#content").hidden = false;
    applyContextMomentUI(clip);
    if (deviceTrial.active) deviceTrial.render();
    return;
  }

  // 3. VOICEPRINT MODALITY (01 Voiceprint, 02 Smart Cockpit, 05 Embodied Robot Arm)
  const track = samples[clip][scene];
  if (!deviceTrial.active) prepareQuestion(track);
  result = SpeakerMemory.replay(samples, traces, scene, clip);
  const {decision, hit, message} = result;
  const winner = decision.matched;
  $("#question").textContent = t(traces[scene]["001"].search.request.query, config.question);
  const max = Math.max(...track.wave, 1);
  const bars48 = [];
  for (let i = 0; i < track.wave.length; i += 2) {
    bars48.push(Math.max(track.wave[i], track.wave[i + 1] ?? 0));
  }
  $(".wave").replaceChildren(...bars48.map(value => {
    const bar = element("i", "");
    bar.style.height = (2 + Math.round(12 * Math.sqrt(value / max))) + "px";
    return bar;
  }));
  $("#length").textContent = track.seconds.toFixed(1) + " s";
  $$("[data-clip]").forEach(b => pressed(b, Number(b.dataset.clip) === clip));
  $("#match").classList.toggle("miss", !winner);
  $("#match").textContent = t("相似度 ", "Similarity ") + decision.rows[0].score.toFixed(3);
  $("#owner").textContent = winner ? message.sender_name + "  ·  " + winner.id : t("未识别出说话人", "No matching speaker");
  const lockHud = $("#lockHud");
  if (lockHud) {
    lockHud.replaceChildren(...decision.rows.map(r => {
      const row = element("span", "");
      const isWin = winner && winner.slot === r.slot;
      row.className = "lock-row" + (isWin ? " win" : !winner && r === decision.rows[0] ? " miss" : "");
      const name = element("span", ["Maya", "Jules"][r.slot] + " " + r.score.toFixed(3));
      const trackBar = element("span", "");
      trackBar.className = "lock-bar";
      const fill = element("i", "");
      fill.style.width = Math.max(8, Math.round(r.score * 100)) + "%";
      trackBar.append(fill);
      row.append(name, trackBar);
      return row;
    }));
  }
  $(".recall")?.classList.toggle("miss", !winner);
  $("#resultLabel").textContent = winner ? t("EverOS 记忆回放", "EverOS memory replay") : t("检索已跳过", "Search skipped");
  $("#filter").textContent = winner ? "user_id = " + hit.user_id : "";
  const content = winner && words(result);
  $("#answer").textContent = content ? content.title : t("未读取个人记忆", "No personal memory read");
  $("#detail").textContent = content ? content.detail : t("这段声音与两位已登记的说话人都不够相似。", "Neither enrolled voice was similar enough.");
  $("#when").textContent = t(...config.when);
  $("#source").textContent = content ? "“" + content.quote + "”" : "";
  $("#evidence").hidden = !winner;
  $("#swap").textContent = t("换 ", "Try ") + (clip === 0 ? "Jules" : "Maya") + t(" 提问 →", " →");
  $("#swap").hidden = Boolean(winner);
  $("#compare").hidden = !winner;
  $("#compare").textContent = t("并排对比", "Compare both");
  $("#resultLabel").title = t("原话经排版整理，展开检索依据可查看原始结果。", "Formatted from the recorded summary. See the raw search result below.");
  $("#tryDevice").textContent = t(...config.action);
  $("#tryDevice").hidden = !winner;
  $("#swap").classList.toggle("primary", !winner);
  $("#notice").textContent = scene === "robot"
    ? t("合成语音声纹匹配 · EverOS 1.8.0 记录 · 点工作台左右托盘或切说话人看机械臂交接 · 拖动旋转", "Synthetic voice matching · Recorded EverOS 1.8.0 trace · Click trays or switch voices to watch arm handoff")
    : t("合成语音声纹匹配 · EverOS 1.8.0 记录 · 拖动旋转 · 双击复位", "Synthetic voice matching · Recorded EverOS 1.8.0 trace · Drag to orbit");
  inspect();
  $("#loading").hidden = true;
  $("#content").hidden = false;
  if (deviceTrial.active) deviceTrial.render();
  else {
    paintScene(hit);
    if (scene === "robot" && winner && animateAction && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      robotMoveTimer = setTimeout(() => {
        if (scene === "robot" && !deviceTrial.active) draw?.move?.(() => {});
      }, 120);
    }
  }
}

function dialog(title, ...nodes) {
  $("#dialogTitle").textContent = title;
  $("#dialogBody").replaceChildren(...nodes);
  $("#dialog").showModal();
}
$("#dialog")?.addEventListener("close", () => {
  stopVoxLockAudio();
  $("#dialog").classList.remove("is-wide");
});
$("#isolate")?.addEventListener("click", () => openVoxLockModal(scene === "drive" ? "drive" : "release"));
$("#topIsolate")?.addEventListener("click", () => openVoxLockModal(scene === "drive" ? "drive" : "release"));
$("#compare").onclick = () => {
  stopAudio();
  $("#dialog").classList.remove("is-wide");
  const config = cases[scene];
  const both = element("div", "");
  both.className = "comparison";
  const labels = config.modality === "video"
    ? [t("今日上午 · B2 车库视频记忆", "Morning trip · B2 video memory"), t("上次行程 · B3 车库视频记忆", "Earlier trip · B3 video memory")]
    : config.modality === "context"
      ? [t("副本 A · 熔岩巨像二阶段", "Raid A · Obsidian Colossus P2"), t("副本 B · 霜狼神殿破盾", "Raid B · Frostwolf Sanctum")]
      : null;
  const gameCompare = [
    {
      title: t("冰霜双刃 · 0.8s 侧闪破防", "Frost Blades · 0.8s Flank Break"),
      detail: t("弱冰 ×2.4 · 抗火药剂 · 绕背打断全屏震波", "Ice ×2.4 · Fire Ward · Flank-dodge arena shockwave"),
      quote: t("熔岩巨像二阶段 38% 血量抬手前摇 0.8s 弱冰（×2.4），换冰霜双刃 + 抗火药剂侧闪破防。", "Obsidian Colossus Phase 2 opens a 0.8s frost weakpoint — equip Frost Blades + Fire Ward and flank-dodge.")
    },
    {
      title: t("烈焰长弓 · 2 号石柱破盾", "Ember Longbow · Pillar 02 Break"),
      detail: t("火伤破盾 · 远程抛射 · 二连跳躲冲锋", "Fire shield break · Ballistic arc · Double-jump lunge"),
      quote: t("霜狼神殿护盾吃火伤，站 2 号石柱后用烈焰长弓蓄力抛射破盾，再二连跳躲冲锋。", "Frostwolf shield breaks to fire — hold behind Pillar 02 with Ember Longbow charged arc and double-jump the lunge.")
    }
  ];
  for (let i = 0; i < 2; ++i) {
    const row = SpeakerMemory.replay(samples, traces, scene, i);
    const col = element("div", labels ? labels[i] : (row.message.sender_name + " · " + row.hit.user_id));
    const out = config.modality === "context" ? gameCompare[i] : words(row);
    col.append(element("b", out.title), element("p", out.detail), element("small", "“" + out.quote + "”"));
    both.append(col);
  }
  const subtitle = config.modality === "video"
    ? t("不同时间的第一视角视频关键帧分别沉淀为独立情景记忆，随时按问题召回。", "Each parking trip’s video keyframes are stored as distinct episodic memories in EverOS.")
    : config.modality === "context"
      ? t("同一台游戏主机在不同副本沉淀的两套 Boss 破防与配装记忆，上线自动切换互不混淆。", "Two distinct raid & boss counter-tactic profiles saved in EverOS, auto-recalled per arena.")
      : t("同一项目，按说话人的 user_id 分别检索。", "One project, two searches scoped by user_id.");
  dialog(t(...config.title), element("p", subtitle), both);
};
$("#local").onclick = () => {
  stopAudio();
  $("#dialog").classList.remove("is-wide");
  window.studio?.cancel();
  const link = element("a", t("完整声纹、离线转写与 EverOS 配置 ↗", "Full voiceprint, offline transcription and EverOS setup ↗"));
  link.href = repo + t("#快速开始", "/blob/main/README.en.md#quick-start");
  const address = element("a", "http://127.0.0.1:8766/#studio");
  address.href = address.textContent;
  dialog(t("在本机运行 EverOS", "Run EverOS locally"),
    element("p", t("安装 Git 和 uv 后，在终端运行下方命令。首次运行会安装 EverOS 1.8.0。", "Install Git and uv, then run these commands to start EverOS 1.8.0.")),
    element("pre", "git clone --depth 1 " + repo + ".git\ncd EverOS-VoicePrint\nuv run scripts/capture_showcase.py --serve"),
    element("p", t("打开下方地址试用实时写入和检索。浏览器负责声纹比对，服务器用原话作摘要，停止服务后删除临时数据。", "Use the link below for live writes and searches. Matching runs in the browser. The server uses verbatim summaries and removes temporary data on normal shutdown.")), address, element("p", ""), link);
};
function setDetailDrawer(open) {
  const drawer = $("#detailDrawer");
  const btn = $("#toggleDetailBtn");
  if (!drawer) return;
  drawer.hidden = !open;
  document.body.classList.toggle("has-detail-open", open);
  if (btn) btn.setAttribute("aria-expanded", String(open));
}

function syncMiniWhisper() {
  const arc = $("#memoryArc");
  if (!arc) return;
  const isMiss = Boolean($("#recorded .recall")?.classList.contains("miss"));
  const modality = cases[scene]?.modality || "voiceprint";
  const ownerTxt = ($("#owner")?.textContent || "").trim();
  const ansTxt = ($("#answer")?.textContent || "").trim();
  const whenTxt = ($("#when")?.textContent || "").trim();
  const srcTxt = ($("#source")?.textContent || "").trim();
  const filterTxt = ($("#filter")?.textContent || "").trim();

  // 1. Line 0: Live Leica Voiceprint Lock Telemetry (or Multimodal Context Signal)
  const lockLabel = $("#arcLockLabel");
  const lockBars = $("#arcLockBars");
  if (lockLabel) {
    if (modality === "voiceprint") {
      lockLabel.textContent = isMiss
        ? t("声纹未匹配 · 拦截隐私记忆", "Voiceprint unmatched · Vault locked")
        : t("声纹锁定 · ", "Voiceprint lock · ") + ownerTxt.replace(/\s+·\s+/, " ");
    } else {
      lockLabel.textContent = ownerTxt;
    }
  }
  if (lockBars && $("#lockHud")) {
    lockBars.replaceChildren(...[...$("#lockHud").childNodes].map(n => n.cloneNode(true)));
  }

  // 2. Line 1: Past Memory Bridge ("Remembered from ..." + concise quote)
  const pastWrap = $("#arcPast");
  const hasPast = Boolean(!isMiss && srcTxt && !$("#evidence")?.hidden);
  if (pastWrap) {
    pastWrap.hidden = !hasPast;
    if (hasPast) {
      $("#arcWhen").textContent = t("曾记住 · ", "Remembered · ") + whenTxt;
      $("#arcQuote").textContent = srcTxt;
    }
  }

  // 3. Line 2: Luminous EverOS Recall Connector + Hero Focal Answer
  const tagEl = $("#arcTag");
  if (tagEl) {
    if (isMiss) {
      tagEl.textContent = t("✕ 拒绝越权读取", "✕ Recall blocked");
    } else if (modality === "voiceprint") {
      tagEl.textContent = t("↓ EverOS 隔离召回", "↓ EverOS recall") + (filterTxt ? " · " + filterTxt.replace("user_id = ", "ID ") : "");
    } else {
      tagEl.textContent = t("↓ EverOS 记忆召回", "↓ EverOS recall");
    }
  }
  if ($("#mwAnswer")) $("#mwAnswer").textContent = ansTxt;
  arc.classList.toggle("is-miss", isMiss);
  arc.hidden = !ansTxt;
}

$("#toggleDetailBtn")?.addEventListener("click", () => {
  setDetailDrawer($("#detailDrawer")?.hidden);
});
$("#closeDetailBtn")?.addEventListener("click", () => setDetailDrawer(false));

$("#tryDevice").onclick = () => {
  stopAudio();
  setPovExpanded(false);
  setDetailDrawer(false);
  $("#audioStatus").hidden = true;
  if (scene === "release") location.href = "web/handoff.html?example=1&source=showcase&speaker=" + result.hit.user_id + t("&lang=zh", "&lang=en");
  else deviceTrial.enter();
};
$("#play").onclick = () => listen("question", samples[cases[scene].modality === "voiceprint" ? clip : (clip === 2 && scene === "pc" ? 1 : 0)][scene]);
$("#povReplay")?.addEventListener("click", () => playPovTimeline(5.4));
$("#povExpand")?.addEventListener("click", () => setPovExpanded(!$("#povMonitor")?.classList.contains("is-expanded")));
$("#povBackdrop")?.addEventListener("click", () => setPovExpanded(false));
$(".pov-frame")?.addEventListener("click", () => playPovTimeline(5.4));
$("#original").onclick = () => {
  if (cases[scene]?.modality === "video") listen("note", samples[0].glasses);
  else listen("note", result.note);
};
$("#swap").onclick = () => { clip = clip === 0 ? 1 : 0; renderCase(scene === "robot"); };
$$("[data-step]").forEach(b => b.onclick = () => { step = b.dataset.step; inspect(); });

// Keyboard demo shortcuts: 1-5 switch scenes, Space play/pause, Esc close drawers
document.addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if ($("#dialog")?.open) return;
  if (e.key >= "1" && e.key <= "5" && scene !== "studio") {
    const keys = Object.keys(cases);
    const target = keys[Number(e.key) - 1];
    if (target && target !== scene) {
      e.preventDefault();
      location.hash = "#" + target;
    }
  } else if (e.key === " " && scene !== "studio" && !deviceTrial.active && tag !== "BUTTON" && tag !== "A" && tag !== "SUMMARY") {
    e.preventDefault();
    $("#play")?.click();
  } else if (e.key === "Escape") {
    if ($("#povMonitor")?.classList.contains("is-expanded")) { setPovExpanded(false); e.preventDefault(); }
    else if (!$("#detailDrawer")?.hidden) { setDetailDrawer(false); e.preventDefault(); }
    else if ($("#inspect")?.open) { $("#inspect").open = false; e.preventDefault(); }
    else if (deviceTrial.active) { $("#leaveTrial")?.click(); e.preventDefault(); }
  }
});

function route() {
  stopAudio();
  window.studio?.cancel();
  const tab = location.hash.slice(1).split("?")[0];
  const next = tab === "cockpit" ? "drive" : Object.hasOwn(cases, tab) || tab === "studio" ? tab : "release";
  if (next !== scene) {
    deviceTrial.exit();
    pauseMeeting();
    draw?.stop();
    clip = defaultClipFor(next);
    step = "search";
    $("#inspect").open = false;
  }
  scene = next;
  document.documentElement.lang = t("zh-CN", "en");
  document.title = "EverOS · " + t("端侧多模态记忆五场景", "Multimodal edge memory");
  $$("[data-en]").forEach(n => {
    n.dataset.zh ??= n.textContent;
    n.textContent = t(n.dataset.zh, n.dataset.en);
  });
  if ($("#povExpand")) {
    const exp = $("#povMonitor")?.classList.contains("is-expanded");
    $("#povExpand").textContent = exp ? t("收起", "Collapse") : t("放大", "Expand");
  }
  $("#language").textContent = t("EN", "中文");
  const roomHref = english ? "./?lang=en" : "./";
  if ($("#roomPageLink")) $("#roomPageLink").href = roomHref;
  if ($("#brandLink")) $("#brandLink").href = roomHref;
  $$("nav a, #studioLink").forEach(a => {
    if (a.hash === "#" + scene) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  $("#cases").hidden = scene === "studio";
  $("#sandbox").hidden = scene !== "studio";
  if (scene === "studio") {
    setDetailDrawer(false);
    window.studio.render();
  } else renderCase(scene === "robot");
}
$("#language").onclick = () => {
  english = !english;
  const url = new URL(location.href);
  if (english) url.searchParams.set("lang", "en");
  else url.searchParams.delete("lang");
  history.replaceState(null, "", url);
  route();
};
window.addEventListener("pagehide", stopAudio);
window.addEventListener("hashchange", () => { route(); window.scrollTo(0, 0); });
document.addEventListener("DOMContentLoaded", async () => {
  route();
  try {
    [samples, traces] = await Promise.all(["samples", "everos-traces"].map(async name => {
      const r = await fetch("web/" + name + ".json" + (name === "samples" ? "?v=2" : ""));
      if (!r.ok) throw Error(name);
      return r.json();
    }));
    // Validate all recorded routes before showing a partial or inconsistent replay.
    for (const key of Object.keys(cases)) {
      const rows = samples.map((_, i) => SpeakerMemory.replay(samples, traces, key, i));
      if (!rows[0].hit || !rows[1].hit || rows[0].hit.user_id === rows[1].hit.user_id || rows[2].hit ||
          rows[0].trace.search.request.query !== rows[1].trace.search.request.query) throw Error("Invalid routes");
    }
    if (scene !== "studio") {
      renderCase();
      syncMiniWhisper();
      if (new URLSearchParams(location.search).get("open") === "memory") {
        setDetailDrawer(true);
      }
      if (!voxlockOpenedOnce && new URLSearchParams(location.search).get("voxlock") === "1" && (scene === "release" || scene === "drive")) {
        voxlockOpenedOnce = true;
        openVoxLockModal(scene);
      }
    }
    // Keep minimal 1-line bottom whisper continuously synced with #answer/#owner updates
    const obsTarget = $("#recorded");
    if (obsTarget && typeof MutationObserver !== "undefined") {
      new MutationObserver(syncMiniWhisper).observe(obsTarget, { childList: true, subtree: true, characterData: true, attributes: true });
    }
  } catch (error) {
    console.error(error);
    samples = null;
    $("#content").hidden = true;
    $("#loading").textContent = t("样本加载失败。请刷新重试，或选择「亲自试试」。", "Sample load failed. Reload or select Try your voice.");
  }
});
