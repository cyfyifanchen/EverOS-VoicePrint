"use strict";

// Each page shares the same player, routing, evidence and comparison controls.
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

// Reuse the full voice room renderer. Stop its render loop outside the meeting.
const slots = ["001", "002", "guest", null, null], labelNodes = [];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let lastLit = null, spokeAt = 0, hearing = false, liveSpeaker = null, micLevel = 0;
let roomReady = false;

function pauseMeeting() {
  G.paused = true;
  cancelAnimationFrame(G.animation);
  G.replying = false;
}

function meeting(speaker) {
  if (!roomReady) {
    roomReady = true;
    G.compact = G.showSelection = true;
    $("#gl").addEventListener("webglcontextlost", () => {
      showRoomFallback();
      if (scene === "release") paintScene(result.hit);
    });
    $("#gl").onkeydown = e => {
      if (e.key === "Home") { G.yaw = 0; G.pitch = HOME_PITCH; }
      else if (e.key === "ArrowRight") G.yaw += .16;
      else if (e.key === "ArrowLeft") G.yaw -= .16;
      else return;
      e.preventDefault();
    };
    try { initGL(); } catch { showRoomFallback(); }
    G.form.set([.7, .7, .7, 0, 0]);
    for (const [i, name] of ["Maya", "Jules", "Guest"].entries()) {
      const label = element("span", name);
      label.dataset.slot = i;
      labelNodes.push(label);
      $("#labels").append(label);
    }
  }
  labelNodes[2].textContent = t("访客", "Guest");
  if (!G.ok) {
    // Render the same geometry on the 2D canvas when WebGL is unavailable.
    $("#meeting").hidden = true;
    const canvas = $("#art");
    canvas.hidden = false;
    canvas.setAttribute("aria-label", $("#gl").getAttribute("aria-label"));
    if (!draw) draw = deviceArt(canvas, null);
    draw("room", slots.indexOf(speaker || "guest"), "");
    return;
  }
  lastLit = speaker || "guest";
  G.paused = false;
  cancelAnimationFrame(G.animation);
  G.animation = requestAnimationFrame(frame);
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
    if (G.ok) draw?.stop();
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
