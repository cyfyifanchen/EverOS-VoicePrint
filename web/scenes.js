"use strict";

// Each page shares the same optical WebGL stage, voice matcher, verified EverOS
// evidence drawer, and comparison controls.
const cases = {
  release: {
    code: "01   /   VOICEPRINT",
    title: ["版本评审后，我该跟进什么？", "What’s my part in the rollout?"],
    intro: ["会议室里共用一支麦克风。切换提问的声音，看看 Maya 和 Jules 各自答应了什么。", "Two colleagues share a microphone. Switch voices to recover each person’s commitment from the last release review."],
    question: "What did I agree to follow up on?",
    when: ["上次会议的原话", "Previous meeting"],
    model: ["会议室中的说话人", "Speakers in the room"],
    action: ["打开交接单", "Review handoff"]
  },
  drive: {
    code: "02   /   SHARED CAR", device: "cockpit",
    title: ["同一辆车，两套驾驶偏好", "One car, two driver profiles"],
    intro: ["切换驾驶员，看看各自的空调和导航设置。也可以调整温度，模拟下一次上车。", "Switch drivers to recall their climate and navigation preferences. Set a new temperature for the next trip."],
    question: "What are my driving settings?",
    when: ["上次行程的原话", "Previous drive"],
    model: ["模拟座舱", "Simulated cockpit"],
    action: ["调整座舱", "Set climate"]
  },
  glasses: {
    code: "03   /   SMART GLASSES", device: "glasses",
    title: ["车停在哪一层，靠近哪部电梯？", "Where did I park?"],
    intro: ["回到停车场，眼镜在镜片上显示车位号。换个人问，楼层和电梯方向也跟着变。", "The lens shows the saved parking space. Switch speakers to check the floor and the nearest elevator."],
    question: "Which space did I park in?",
    when: ["停车时的原话", "At the parking garage"],
    model: ["显示车位的智能眼镜", "Glasses with parking display"],
    action: ["记录新车位", "Save parking"]
  },
  pc: {
    code: "04   /   DESKTOP", device: "pc",
    title: ["昨天的评审文稿，接着往下看", "Pick up where you left off"],
    intro: ["同一份发布评审，两个人停在不同页。打开文稿，回到上次的页码和待办。", "Two teammates paused on different slides. Reopen the review at each person’s last slide and task."],
    question: "Which slide did I leave open?",
    when: ["上次合上电脑前的原话", "Before closing the laptop"],
    model: ["显示评审文稿的笔记本电脑", "Laptop with review slides"],
    action: ["继续阅读", "Open slides"]
  },
  robot: {
    code: "05   /   ROBOT ARM", device: "robot",
    title: ["共用工作台，样件放哪边？", "Which side gets the part?"],
    intro: ["两位工程师共用机械臂。按各自的操作习惯预览交接路径，给仪器和夹具留出空间。", "Two engineers share a robot arm. Preview the handoff to either side of the bench, leaving room for tools."],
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

// Only use the returned values to set readouts. Guest mode has no personal state.
function paintScene(hit) {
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
  if (!draw) draw = deviceArt(canvas, null);
  const fields = hit ? SpeakerMemory.describe(hit.summary) : null;
  const choice = !fields ? -1 : scene === "pc" ? fields.page - 6 : scene === "robot" ? fields.zone :
    scene === "drive" ? (fields.degrees - 17) / 5.5 : 1;
  const readout = !fields ? "" : scene === "pc" ? String(fields.page) : fields.title;
  draw(cases[scene].device, choice, readout);
}
