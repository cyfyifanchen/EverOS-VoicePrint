"use strict";

// Each full-screen scene uses the sensory modality that actually fits its real-world device:
//   01 release — VOICEPRINT (multi-speaker shared mic)
//   02 drive   — VOICEPRINT + CABIN (shared car, driver voiceprint + climate/route state)
//   03 glasses — EGOCENTRIC VIDEO (personal AR glasses, first-person video keyframes -> EverOS)
//   04 pc      — WORKSPACE CONTEXT (personal workstation, cross-day slide/task continuity)
//   05 robot   — VOICEPRINT + SPATIAL (shared lab/home robot arm, voiceprint + spatial handoff)
const cases = {
  release: {
    modality: "voiceprint",
    code: "01   /   VOICEPRINT",
    tag: ["多人共麦", "Shared mic"],
    title: ["版本评审后，我该跟进什么？", "What’s my part in the rollout?"],
    intro: ["会议室里共用一支麦克风。切换提问的声音，看看 Maya 和 Jules 各自答应了什么。", "Two colleagues share a microphone. Switch voices to recover each person’s commitment from the last release review."],
    question: "What did I agree to follow up on?",
    when: ["上次会议的原话", "Previous meeting"],
    model: ["会议室中的说话人", "Speakers in the room"],
    action: ["打开交接单", "Review handoff"]
  },
  drive: {
    modality: "voiceprint",
    code: "02   /   VOICEPRINT + CABIN", device: "cockpit",
    tag: ["座舱偏好", "Cabin state"],
    title: ["同一辆车，两套驾驶偏好", "One car, two driver profiles"],
    intro: ["家人共用一辆车，开口即辨识驾驶员声纹并恢复各自的空调与导航偏好。", "Two drivers share one car. Speak naturally to recall each driver’s climate and navigation settings."],
    question: "What are my driving settings?",
    when: ["上次行程的原话", "Previous drive"],
    model: ["模拟座舱", "Simulated cockpit"],
    action: ["调整座舱", "Set climate"]
  },
  glasses: {
    modality: "video",
    code: "03   /   EGOCENTRIC VIDEO", device: "glasses",
    tag: ["第一视角视频 · 多模态", "First-person video"],
    title: ["扫一眼车位，几小时后直接带你找车", "Glance once. Walk straight back to your car."],
    intro: ["无需声纹或手动拍照。第一视角视频自动抽取车位牌与电梯标识写入 EverOS，回来一问即投射立体步行路线。", "No voiceprint needed. Continuous first-person video captures the parking sign and elevator cue into EverOS, then projects the 3D route hours later."],
    question: "Where did I park?",
    when: ["09:16 视觉捕获记录", "09:16 visual capture"],
    model: ["第一视角智能眼镜与立体车库全息", "Smart glasses with 3D holographic garage"],
    action: ["导入视频 / 车位", "Try video / bay"],
    moments: [
      {label: ["09:14 驶入地库", "09:14 Drive in"], progress: 0.18, active: false, step: "add"},
      {label: ["09:16 捕获 B2·18", "09:16 Capture B2·18"], progress: 0.56, active: true, step: "add"},
      {label: ["14:30 回来找车", "14:30 Recall path"], progress: 1.00, active: true, step: "search"}
    ]
  },
  pc: {
    modality: "context",
    code: "04   /   WORKSPACE CONTEXT", device: "pc",
    tag: ["屏幕文档 · 跨会话记忆", "Cross-session memory"],
    title: ["昨天的评审文稿，接着往下看", "Pick up where you left off"],
    intro: ["无需重新翻找进度。合上电脑时 EverOS 自动记住当前页码与待办，第二天重新打开直接恢复上下文。", "No voiceprint required. EverOS saves your active slide and open action item across sessions, restoring your workspace the next morning."],
    question: "Which slide did I leave open?",
    when: ["跨会话工作记录", "Saved session note"],
    model: ["显示空间演示文稿的笔记本电脑", "Laptop with floating spatial review slides"],
    action: ["继续阅读", "Open slides"],
    moments: [
      {label: ["昨日 18:40 评审中", "Yesterday 18:40"], traceSlot: 0, mode: "write", step: "add"},
      {label: ["今日 09:30 继续", "Today 09:30"], traceSlot: 0, mode: "recall", step: "search"},
      {label: ["另一任务 · 第 8 页", "Rollback · Slide 08"], traceSlot: 1, mode: "recall", step: "search"}
    ]
  },
  robot: {
    modality: "voiceprint",
    code: "05   /   VOICEPRINT + SPATIAL", device: "robot",
    tag: ["空间动作记忆", "Spatial handoff"],
    title: ["共用工作台，样件放哪边？", "Which side gets the part?"],
    intro: ["两位工程师共用机械臂。听声辨人后按各自的摆放习惯预览交接轨迹，给仪器和夹具留出空间。", "Two engineers share a robot arm. Voiceprint identifies who is asking and recalls each person’s bench layout and transfer path."],
    question: "Where should my part go?",
    when: ["上次布置工作台时的原话", "Previous workstation setup"],
    model: ["模拟工作台和机械臂", "Simulated workbench and robot arm"],
    action: ["模拟交接", "Simulate move"]
  }
};

// Scene 01 uses the shared 27-deg volumetric optical-DoF room stage so it matches
// the flagship index.html particle room; falls back to 2D Canvas when WebGL is absent.
const slots = ["001", "002", "guest"];
let opticalRoom = null;
let roomInitAttempted = false;

function pauseMeeting() {
  opticalRoom?.pause();
  if (typeof G === "object") G.replying = false;
}

function setMeetingReplying(on) {
  opticalRoom?.setState({replying: Boolean(on)});
  if (typeof G === "object") G.replying = Boolean(on);
}

function meeting(speaker) {
  if (!roomInitAttempted) {
    roomInitAttempted = true;
    if (typeof OpticalStage === "object") {
      opticalRoom = OpticalStage.createRoomStage($("#gl"), $("#labels"), {
        onSelect(slot) {
          if (typeof clip === "number" && slot !== clip && !deviceTrial.active) {
            clip = slot;
            renderCase();
          }
        },
      });
    }
    $("#gl").addEventListener("webglcontextlost", () => {
      opticalRoom?.pause();
      opticalRoom = null;
      if (scene === "release") paintScene(result.hit);
    });
  }
  const activeSlot = speaker === "001" ? 0 : speaker === "002" ? 1 : 2;
  const matched = Boolean(speaker);
  if (!opticalRoom) {
    $("#meeting").hidden = true;
    const canvas = $("#art");
    canvas.hidden = false;
    canvas.setAttribute("aria-label", $("#gl").getAttribute("aria-label"));
    if (!draw) draw = deviceArt(canvas, null);
    draw("room", activeSlot, "");
    return;
  }
  opticalRoom.setState({activeSlot, matched, replying: false});
  opticalRoom.setSpeakers(
    [
      {name: "Maya", sub: "ID 001"},
      {name: "Jules", sub: "ID 002"},
      {name: t("访客", "Guest"), sub: t("未登记", "UNENROLLED")},
    ],
    matched ? "RECALL ← " + speaker : "SKIPPED"
  );
  opticalRoom.start();
}

// Only use the returned values to set readouts. Unmatched or pre-capture states stay neutral.
function paintScene(hit, mode = "") {
  const voice = scene === "release";
  $("#art").hidden = voice;
  $("#meeting").hidden = !voice;
  const canvas = voice ? $("#gl") : $("#art");
  canvas.title = t("拖动旋转 · 双击复位", "Drag to rotate · Double-click to reset");
  canvas.setAttribute("aria-label", t(...cases[scene].model) + t("，可拖动或用左右方向键旋转", ". Drag or use arrow keys to rotate."));
  if (voice) {
    draw?.stop();
    return meeting(hit?.user_id);
  }
  pauseMeeting();
  if (!draw) {
    draw = deviceArt(canvas, null, {
      onPick(dev, idx) {
        if (deviceTrial.active) return;
        if (dev === "pc") {
          if (idx === 0) { clip = 1; renderCase(); }
          else if (idx === 2) { clip = 2; renderCase(); }
          else { deviceTrial.enter(); }
        } else if (dev === "robot") {
          if (idx === 0) { clip = 0; renderCase(true); }
          else if (idx === 2) { clip = 1; renderCase(true); }
          else { deviceTrial.enter(); }
        }
      },
    });
  }
  draw.setLang?.(english);
  const fields = hit ? SpeakerMemory.describe(hit.summary) : null;
  const choice = !fields ? -1 : scene === "pc" ? fields.page - 6 : scene === "robot" ? fields.zone :
    scene === "drive" ? (fields.degrees - 17) / 5.5 : 1;
  const readout = !fields ? "" : scene === "pc" ? String(fields.page) : fields.title;
  draw(cases[scene].device, choice, readout, mode);
}
