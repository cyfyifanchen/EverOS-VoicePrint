"use strict";

const $ = selector => document.querySelector(selector);
const isLocal = location.pathname === "/handoff" && ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) &&
  ["http:", "https:"].includes(location.protocol);
const params = new URLSearchParams(location.search);
const example = !isLocal || params.get("example") === "1";
let english = params.get("lang") === "en" || (isLocal && params.get("lang") !== "zh");
const t = (zh, en) => english ? en : zh;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const node = (tag, cls, text) => {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = text;
  return n;
};
const join = (...parts) => parts.filter(Boolean).join("  ·  ");

// Bilingual fictional fixture (never loaded into registry or sent to a server).
function getSample() {
  if (english) {
    return [
      {
        id: "001", name: "Maya", ts: Date.parse("2026-12-16T09:10:00Z"),
        text: "Keep Android at 10% until we’ve had a full day below the crash limit.",
        extracted: "Maya held the Android rollout at 10% pending a full day below the limit.",
        newFact: "Maya set the rollout cap at 10%.",
        episode: "Maya paused the last rollout after a spike in startup crashes.",
        fact: "The team rolled back build 4.7 on December 9.",
        profile: "Maya wants a named owner and a review time for every release hold."
      },
      {
        id: "002", name: "Jules", ts: Date.parse("2026-12-16T09:11:00Z"),
        text: "The crash rate is 0.7%. I’ll compare clean installs and upgrades on Android 14 by 09:00 UTC.",
        extracted: "Jules reported a 0.7% crash rate and will compare installation paths on Android 14.",
        newFact: "The reported crash rate was 0.7%.",
        episode: "Jules traced the previous spike to a cold start on Android 14.",
        fact: "The regression only appeared after a clean install.",
        profile: "Jules compares crash rates by OS version before looking at totals."
      },
      {
        id: "003", name: "Priya", ts: Date.parse("2026-12-16T09:12:00Z"),
        text: "I’ll own the fix and review the results tomorrow at 09:00 UTC.",
        extracted: "Priya took ownership of the fix and scheduled a dashboard review for December 17.",
        newFact: "Priya will check the dashboard at 09:00 UTC.",
        episode: "Priya tested the rollback on a clean device before reopening the release.",
        fact: "Priya verified the fallback build on Android 14.",
        profile: "Priya asks for the rollback checklist with each test build."
      }
    ];
  }
  return [
    {
      id: "001", name: "Maya", ts: Date.parse("2026-12-16T09:10:00Z"),
      text: "Android 新版先维持 10% 灰度，等崩溃率连续 24 小时低于阈值再放量。",
      extracted: "Maya 决定将 Android 灰度维持在 10%，待连续 24 小时低于阈值后再评估。",
      newFact: "Maya 将灰度上限锁定为 10%。",
      episode: "上次启动崩溃飙升后，Maya 暂停了放量。",
      fact: "团队在 12 月 9 日回滚过 4.7 版本。",
      profile: "Maya 要求每次暂停发布都写明负责人和复查时间。"
    },
    {
      id: "002", name: "Jules", ts: Date.parse("2026-12-16T09:11:00Z"),
      text: "目前崩溃率是 0.7%，我明早 09:00 UTC 前对比 Android 14 的全新安装和覆盖升级。",
      extracted: "Jules 报告崩溃率为 0.7%，将对比 Android 14 的两种安装路径。",
      newFact: "当前上报崩溃率为 0.7%。",
      episode: "Jules 上次把崩溃尖峰定位到了 Android 14 的冷启动路径。",
      fact: "该回归问题仅在全新安装后复现。",
      profile: "Jules 习惯先按系统版本拆分崩溃率，再看全局指标。"
    },
    {
      id: "003", name: "Priya", ts: Date.parse("2026-12-16T09:12:00Z"),
      text: "修复我来接手，明天 09:00 UTC 一起看大盘结果。",
      extracted: "Priya 接手修复并将大盘复查安排在 12 月 17 日 09:00 UTC。",
      newFact: "Priya 将在 09:00 UTC 复查监控大盘。",
      episode: "Priya 上次在干净测试机验证回滚版本后才重新开启灰度。",
      fact: "Priya 已在 Android 14 验证过回滚基线包。",
      profile: "Priya 每次拿到测试包都会同步核对回滚清单。"
    }
  ];
}

function exampleContext(turn) {
  const extracted = $("#after").getAttribute("aria-pressed") === "true";
  const episodes = [{id: "ep-47-" + turn.id, summary: turn.episode, facts: [turn.fact], timestamp: "2026-12-09"}];
  if (extracted) episodes.unshift({id: "ep-48-" + turn.id, summary: turn.extracted,
    facts: [turn.newFact], timestamp: new Date(turn.ts).toISOString()});
  return {
    user_id: turn.id,
    working: {session_id: "rollout__" + turn.id, items: extracted ? [] : [
      {id: "turn-" + turn.id, text: turn.text, timestamp: new Date(turn.ts).toISOString()}
    ]},
    personal: {
      episodes,
      profiles: [{id: turn.id, summary: turn.profile}]
    },
    knowledge: {items: [{kind: "topic", id: "gate-2",
      source: t("发布规范", "Release policy"), doc_id: "REL-04",
      title: t("Android 灰度放量标准", "Android rollout criteria"),
      text: t("崩溃率必须连续 24 小时低于 0.5%，才允许超过 10% 灰度放量。",
        "Expand beyond 10% only after the crash rate stays below 0.5% for 24 hours.")}]},
    agent: {items: [
      {kind: "case", id: "case-12", title: t("排查冷启动崩溃", "Investigate startup crashes"), source: "release-coordinator",
       text: t("上次仅全新安装复现了崩溃，覆盖升级测试未能触发。",
         "Last time, a clean install reproduced a crash that upgrade tests missed.")},
      {kind: "skill", id: "skill-3", title: t("灰度放量检查清单", "Check a rollout"), source: "release-coordinator",
       text: t("按 OS 版本对比全新安装与覆盖升级，并在放量前确认回滚包可用。",
         "Compare clean installs with upgrades by OS version. Verify the rollback build before expanding.")}
    ]}
  };
}

// The room renderer uses the same five positions and camera as the microphone view.
const slots = Array(5).fill(null), labelNodes = [];
let lastLit = null, spokeAt = 0, liveSpeaker = null, hearing = false, micLevel = 0;
let snapshot, selected, selectedIndex = 0, requestVersion = 0;
G.compact = true;
$("#gl").addEventListener("webglcontextlost", showRoomFallback);
try { initGL(); } catch { showRoomFallback(); }
requestAnimationFrame(frame);

function setFigures(turn) {
  lastLit = turn.id;
  spokeAt = Infinity;
  const visible = [...new Set(snapshot.turns.map(t => t.id))].slice(0, 5);
  if (!visible.includes(turn.id)) visible[4] = turn.id;
  for (let i = 0; i < slots.length; i++) slots[i] = visible[i] ?? null;
  $("#labels").replaceChildren();
  labelNodes.length = 0;
  visible.forEach((id, index) => {
    const label = node("div", "lab", snapshot.turns.find(t => t.id === id).name);
    label.dataset.slot = index;
    labelNodes.push(label);
    $("#labels").append(label);
  });
}

function formatTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16).replace("T", " ") + " UTC";
}

function source(title, scope, rows, status) {
  const details = document.createElement("details");
  details.className = "source";
  const summary = document.createElement("summary");
  const label = node("span", "between", "");
  label.append(node("strong", "", title), node("span", "mono", scope));
  const preview = rows.length ? rows[0].text || rows[0].title : status;
  summary.append(node("span", "num", "0" + ($("#sources").childElementCount + 1)), label,
    node("span", rows.length ? "excerpt" : "excerpt unavailable", preview));
  const more = node("div", "more", "");
  if (!rows.length) more.append(node("p", "hint", status));
  for (const row of rows) {
    const article = document.createElement("article");
    if (row.title) article.append(node("strong", "", row.title));
    if (row.text) article.append(node("p", "", row.text));
    for (const fact of row.facts || []) article.append(node("p", "hint", t("原子事实 · ", "Atomic fact · ") + fact));
    article.append(node("p", "mono", join(row.kind, row.source, row.doc_id, row.id, formatTime(row.timestamp))));
    if (row.kind === "topic") {
      const cite = node("button", "link", t("引用到交接单", "Cite in handoff"));
      cite.type = "button";
      cite.onclick = () => {
        const ref = join(row.source, row.doc_id || row.id, row.title);
        const input = $("#reference");
        if (!input.value.includes(ref)) input.value = [input.value, ref].filter(Boolean).join(" / ");
        $("#downloadStatus").textContent = "";
        showReview(true);
        input.focus();
      };
      article.append(cite);
    }
    more.append(article);
  }
  details.append(summary, more);
  $("#sources").append(details);
}

function renderContext(data) {
  const {working, personal, knowledge, agent} = data;
  const uid = data.user_id;
  $("#sources").replaceChildren();
  source(t("工作记忆", "Working memory"), working.items.length ? t("会话缓冲", "Buffered") : t("当前会话", "Session"),
    working.items.map(item => ({...item, source: working.session_id})),
    working.error || t("当前会话暂无待提取发言。", "No pending text returned for this speaker in the current session."));
  source(t("情景记忆", "Episodic memory"), (english ? "User " : "用户 ") + uid,
    personal.episodes.map(e => ({...e, title: e.subject, text: e.summary})),
    personal.error || t("暂无匹配的情景记忆，请确认提取与索引状态。", "No matching episode yet. Check extraction and indexing."));
  source(t("个人画像", "Profile"), (english ? "User " : "用户 ") + uid,
    personal.profiles.map(p => ({...p, text: p.summary})),
    personal.error || t("暂无个人画像摘要。", "No current profile summary returned."));
  source(t("团队知识库", "Knowledge base"), knowledge.items[0]?.source || t("共享文档", "Shared"), knowledge.items,
    knowledge.error || t("知识库中未检索到相关主题。", "No related topics found in the configured library."));
  source(t("Agent 经验", "Agent memory"), agent.items[0]?.source || t("案例与技能", "Cases and skills"), agent.items,
    agent.error || t("暂无匹配的 Agent 案例或技能记录。", "No matching agent cases or skills. These come from earlier agent runs."));
}

function notice(text) {
  $("#notice").hidden = !text;
  $("#notice").textContent = text;
}

function showReview(open) {
  $("#review").hidden = !open;
  $("#context").hidden = open;
  if (matchMedia("(max-width:860px)").matches) {
    $(open ? "#review" : "#context").scrollIntoView({behavior: reduce ? "instant" : "smooth"});
  }
}

function choose(index) {
  requestVersion++;
  selectedIndex = index;
  selected = snapshot.turns[index];
  setFigures(selected);
  [...$("#turns").children].forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  $("#context").hidden = false;
  $("#review").hidden = true;
  $("#who").replaceChildren(selected.name, node("span", "", selected.id));
  $("#sources").replaceChildren();
  $("#compose").disabled = false;
  $("#lookup").disabled = false;
  $("#search").hidden = example || snapshot.backend === "offline" || selected.guest;
  $("#guide").textContent = example
    ? t("展开任意记忆源核对原始依据。", "Expand a source to check the evidence.")
    : t("草稿仅保留在当前标签页。", "Draft stays in this tab.");
  if (example) {
    notice("");
    renderContext(exampleContext(selected));
    return;
  }
  if (selected.guest) return notice(t("请先在语音房认领该访客身份，再刷新发言以检索。", "Claim this guest in the voice room, then refresh the turns to search."));
  if (snapshot.backend === "offline") return notice(t("当前仅保留本地转写。连接 EverOS 后即可跨源检索。", "Local transcripts only. Connect EverOS to search memory sources."));
  const sources = [t("个人记忆", "personal memory"), snapshot.knowledge && t("知识库", "the knowledge base"), snapshot.agent && t("Agent 记忆", "agent memory")];
  notice(t("检索将把主题发送至 ", "Find context sends your topic to ") + sources.filter(Boolean).join(t("、", ", ")) + t("，请避免输入敏感信息。", ". Use a topic safe to share."));
}

$("#search").onsubmit = async event => {
  event.preventDefault();
  const query = $("#query").value.trim();
  if (!query || !selected || example) return notice(t("请输入检索主题。", "Enter a search topic."));
  const version = ++requestVersion;
  $("#lookup").disabled = true;
  $("#sources").replaceChildren();
  notice(t("正在检索上下文…", "Looking up context…"));
  try {
    const response = await fetch("/api/handoff/context", {
      method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({user_id: selected.id, query})
    });
    const data = await response.json();
    if (version !== requestVersion) return;
    if (!response.ok || data.user_id !== selected.id) {
      notice(typeof data.detail === "string" ? data.detail : t("未能获取该说话人的记忆上下文。", "Could not retrieve this speaker’s context."));
      return;
    }
    renderContext(data);
    notice(t("已展示关于「" + query + "」的检索结果，可展开核对依据。", "Showing results for “" + query + "”. Expand any source to inspect it."));
  } catch {
    if (version === requestVersion) notice(t("无法连接本地 Voiceprint 服务，请检查后重试。", "Could not reach Voiceprint. Check the local server and try again."));
  } finally {
    if (version === requestVersion) $("#lookup").disabled = false;
  }
};
$("#query").oninput = () => { if (selected) choose(snapshot.turns.indexOf(selected)); };

function display(room, keepIndex = null) {
  snapshot = room;
  const turns = room.turns;
  $("#mode").textContent = example ? t("发布评审   /   示例", "Release review   /   Example") : join(t("当前房间", "Current room"), room.backend);
  $("#title").textContent = example ? t("Android 灰度发布交接", "Android rollout") : room.room;
  $("#count").textContent = english ? (turns.length + (turns.length === 1 ? " turn" : " turns")) : (turns.length + " 条发言");
  $("#turns").replaceChildren();
  $("#names").replaceChildren(...[...new Set(turns.filter(t => !t.guest).map(t => t.name))]
    .map(name => new Option(name, name)));
  $("#empty").hidden = turns.length > 0;
  $("#turnHint").hidden = !turns.length;
  if (!turns.length) {
    $("#empty").textContent = t("请先在语音房使用 Remember 记录发言，再回来刷新。", "Use Remember in the voice room, then refresh turns here. Earlier untagged recordings stay in the voice room.");
    notice(t("点击右上角「体验示例」，无需录音即可体验完整交接流。", "Try the example to explore a release review without recording anyone."));
    return;
  }
  for (const [index, turn] of turns.entries()) {
    const button = node("button", "turn", "");
    const head = node("span", "between", ""), person = document.createElement("span");
    person.append(node("b", "", turn.name), node("span", "mono", turn.id));
    const time = formatTime(turn.ts);
    const state = example ? "" : turn.written ? t("已写入", "Accepted") : t("未确认", "Unconfirmed");
    head.append(person, node("time", "", join(state, example ? time.slice(11) : time)));
    button.append(head, turn.text);
    button.onclick = () => choose(index);
    $("#turns").append(button);
  }
  const speaker = params.get("speaker");
  const start = keepIndex != null ? keepIndex : turns.findIndex(turn => turn.id === speaker);
  choose(example ? Math.max(0, start) : turns.length - 1);
  if (!example) $("#turns").scrollTop = $("#turns").scrollHeight;
}

async function refresh() {
  requestVersion++;
  selected = null;
  $("#reload").disabled = true;
  $("#compose").disabled = true;
  for (const id of ["#search", "#review", "#empty", "#turnHint"]) $(id).hidden = true;
  $("#context").hidden = false;
  $("#who").textContent = t("选择说话人", "Choose a speaker");
  for (const id of ["#turns", "#labels", "#sources", "#names"]) $(id).replaceChildren();
  labelNodes.length = 0;
  slots.fill(null);
  notice(t("正在读取当前房间…", "Loading the current room…"));
  try {
    const response = await fetch("/api/handoff", {cache: "no-store"});
    if (!response.ok) throw new Error();
    display(await response.json());
  } catch {
    notice(t("未能读取房间数据，请检查本机服务后刷新。", "Could not read this room. Check the local server and refresh turns."));
  } finally {
    $("#reload").disabled = false;
  }
}

$("#compose").onclick = () => {
  if (!$("#project").value && !example) $("#project").value = $("#query").value.trim();
  showReview(true);
};
$("#return").onclick = () => showReview(false);
$("#reload").onclick = refresh;

const fields = ["project", "outcome", "owner", "due", "action", "reference"];
$("#decision").oninput = e => {
  e.target.setCustomValidity("");
  $("#downloadStatus").textContent = "";
};
$("#decision").onsubmit = e => {
  e.preventDefault();
  const clean = value => value.trim().replace(/\s+/g, " ").replace(/[\\`*_\[\]<>&|~]/g, "\\$&");
  for (const id of fields) {
    const field = $("#" + id);
    if (field.required && !field.value.trim()) {
      field.setCustomValidity(t("请填写此项。", "Enter a value."));
      field.reportValidity();
      return;
    }
  }
  const [project, decision, owner, due, action, reference] = fields.map(id => clean($("#" + id).value));
  const lines = ["# " + project + (example ? (english ? " (example)" : "（示例）") : ""), "",
    "## " + t("决策结论", "Decision"), "", decision, "",
    "**" + t("负责人", "Owner") + "**  " + owner, "",
    "**" + t("下次复查", "Next review") + "**  " + due.replace("T", " ") + " UTC", "",
    "## " + t("下一步动作", "Next step"), "", action, ""];
  if (reference) lines.push("**" + t("引用依据", "Reference") + "**  " + reference, "");
  const url = URL.createObjectURL(new Blob([lines.join("\n")], {type: "text/markdown;charset=utf-8"}));
  const download = document.createElement("a");
  download.download = (example ? "example-" : "") + "handoff-" + due.slice(0, 10) + ".md";
  download.href = url;
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  $("#downloadStatus").textContent = t("已开始下载 Markdown 文件，未向 EverOS 发送任何数据。", "Download requested. No data was sent to EverOS.");
};

function applyStaticLabels() {
  document.documentElement.lang = t("zh-CN", "en");
  document.title = t("发布交接单 · EverOS Voiceprint", "Project handoff · EverOS Voiceprint");
  $("#pageSub").textContent = t("发布交接单", "Project handoff");
  $("#langToggle").textContent = t("EN", "中文");
  $("#convLabel").textContent = t("会议发言", "Conversation");
  $("#turnHint").textContent = t("点击任意一句发言，查看说话人的跨源记忆。", "Select a statement to review the speaker’s context.");
  $("#reload").textContent = t("刷新发言", "Refresh turns");
  $("#memCtxLabel").textContent = t("记忆上下文", "Memory context");
  $("#before").textContent = t("会议中", "In session");
  $("#after").textContent = t("提取后", "After extraction");
  $("#searchTopicLabel").textContent = t("检索主题", "Search topic");
  $("#lookup").textContent = t("检索上下文", "Find context");
  $("#compose").textContent = t("生成交接单 →", "Review handoff →");
  $("#draftTitle").textContent = t("发布决策记录", "Decision record");
  $("#lblProject").textContent = t("项目", "Project");
  $("#lblOutcome").textContent = t("决策结论", "Decision");
  $("#lblOwner").textContent = t("负责人", "Owner");
  $("#lblDue").textContent = t("下次复查 (UTC)", "Next review (UTC)");
  $("#lblAction").textContent = t("下一步动作", "Next step");
  $("#lblRef").textContent = t("引用依据（可选）", "Reference (optional)");
  $("#draftNote").textContent = t("仅上方字段会导出至文件，不会自动上传或发布，分享前请核对人名与数据。", "Only these fields go into the file. Check names and numbers before sharing. Nothing is published automatically.");
  $("#return").textContent = t("← 返回记忆上下文", "← Back to context");
  $("#downloadBtn").textContent = t("导出 Markdown", "Download Markdown");
  $("#gl").title = t("拖动旋转 · 双击复位", "Drag to rotate. Double-click to reset.");

  if (example) {
    $("#draftLabel").textContent = t("示例  /  可编辑草稿", "Example  /  Editable draft");
    if (!isLocal) {
      const fromExamples = params.get("source") === "showcase";
      const q = english ? "?lang=en" : "";
      const base = "../" + (fromExamples ? "showcase.html" : "") + q;
      $("#exampleLink").href = "../showcase.html" + q + "#drive";
      $("#exampleLink").textContent = t("五场景 ↗", "5 scenes ↗");
      $("#back").href = fromExamples ? base + "#release" : base;
      $("#back").textContent = fromExamples ? t("返回声纹场景 ↗", "Showcase ↗") : t("3D 语音房 ↗", "3D room ↗");
    } else {
      $("#exampleLink").textContent = t("打开当前房间", "Open current room");
      $("#exampleLink").href = "/handoff";
      $("#back").textContent = t("返回语音房 ↗", "Voice room ↗");
      $("#back").href = "/";
    }
  } else {
    $("#exampleLink").textContent = t("体验示例", "Try an example");
    $("#back").textContent = t("返回语音房 ↗", "Voice room ↗");
  }
}

function seedExampleDraft() {
  const values = english
    ? ["Android rollout", "Hold at 10%. The crash rate is 0.7%, above the 0.5% limit.", "Priya",
       "2026-12-17T09:00", "Review Jules’s clean-install and upgrade tests on Android 14. Verify 24 hours below 0.5% before expanding.", ""]
    : ["Android 灰度放量", "暂缓在 10% 灰度：当前崩溃率 0.7%，高于 0.5% 放量门槛。", "Priya",
       "2026-12-17T09:00", "复查 Jules 在 Android 14 上的全新安装与覆盖升级对比结果；确认连续 24 小时低于 0.5% 后再放量。", ""];
  fields.forEach((id, i) => { $("#" + id).value = values[i]; });
}

$("#langToggle").onclick = () => {
  english = !english;
  const url = new URL(location.href);
  url.searchParams.set("lang", english ? "en" : "zh");
  history.replaceState(null, "", url);
  applyStaticLabels();
  if (example) {
    seedExampleDraft();
    display({turns: getSample()}, selectedIndex);
  } else if (snapshot) {
    display(snapshot, selectedIndex);
  }
};

applyStaticLabels();
if (example) {
  $("#stage").hidden = false;
  for (const button of $("#stage").children) {
    button.onclick = () => {
      for (const tab of $("#stage").children) tab.setAttribute("aria-pressed", String(tab === button));
      renderContext(exampleContext(selected));
    };
  }
  $("#reload").hidden = true;
  seedExampleDraft();
  display({turns: getSample()});
} else {
  refresh();
}
