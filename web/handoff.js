"use strict";

const $ = selector => document.querySelector(selector);
const isLocal = location.pathname === "/handoff" && ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) &&
  ["http:", "https:"].includes(location.protocol);
const example = !isLocal || new URLSearchParams(location.search).get("example") === "1";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const node = (tag, cls, text) => {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = text;
  return n;
};
const join = (...parts) => parts.filter(Boolean).join("  ·  ");

// This fixture is never loaded into the registry or sent to a server.
const sample = [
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
    knowledge: {items: [{kind: "topic", id: "gate-2", source: "Release policy", doc_id: "REL-04",
      title: "Android rollout criteria", text: "Expand beyond 10% only after the crash rate stays below 0.5% for 24 hours."}]},
    agent: {items: [
      {kind: "case", id: "case-12", title: "Investigate startup crashes", source: "release-coordinator",
       text: "Last time, a clean install reproduced a crash that upgrade tests missed."},
      {kind: "skill", id: "skill-3", title: "Check a rollout", source: "release-coordinator",
       text: "Compare clean installs with upgrades by OS version. Verify the rollback build before expanding."}
    ]}
  };
}

// The room renderer uses the same five positions and camera as the microphone view.
const slots = Array(5).fill(null), labelNodes = [];
let lastLit = null, spokeAt = 0, liveSpeaker = null, hearing = false, micLevel = 0;
let snapshot, selected, requestVersion = 0;
G.compact = true;
$("#gl").addEventListener("webglcontextlost", showRoomFallback);
try { initGL(); } catch { showRoomFallback(); }
requestAnimationFrame(frame);

function setFigures(turn) {
  lastLit = turn.id;
  spokeAt = Infinity; // Keep the inspected speaker lit until the selection changes.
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
    for (const fact of row.facts || []) article.append(node("p", "hint", "Atomic fact · " + fact));
    article.append(node("p", "mono", join(row.kind, row.source, row.doc_id, row.id, formatTime(row.timestamp))));
    if (row.kind === "topic") {
      const cite = node("button", "link", "Cite in handoff");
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
  source("Working memory", working.items.length ? "Buffered" : "Session",
    working.items.map(item => ({...item, source: working.session_id})),
    working.error || "No pending text returned for this speaker in the current session.");
  source("Episodic memory", "User " + uid, personal.episodes.map(e => ({...e, title: e.subject, text: e.summary})),
    personal.error || "No matching episode yet. Check extraction and indexing.");
  source("Profile", "User " + uid, personal.profiles.map(p => ({...p, text: p.summary})),
    personal.error || "No current profile summary returned.");
  source("Knowledge base", knowledge.items[0]?.source || "Shared", knowledge.items,
    knowledge.error || "No related topics found in the configured library.");
  source("Agent memory", agent.items[0]?.source || "Cases and skills", agent.items,
    agent.error || "No matching agent cases or skills. These come from earlier agent runs.");
}

function notice(text) {
  $("#notice").hidden = !text;
  $("#notice").textContent = text;
}

function showReview(open) {
  $("#review").hidden = !open;
  $("#context").hidden = open;
  if (matchMedia("(max-width:800px)").matches) {
    $(open ? "#review" : "#context").scrollIntoView({behavior: reduce ? "instant" : "smooth"});
  }
}

function choose(index) {
  requestVersion++;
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
  $("#guide").textContent = example ? "Expand a source to check the evidence." : "Draft stays in this tab.";
  if (example) {
    notice("");
    renderContext(exampleContext(selected));
    return;
  }
  if (selected.guest) return notice("Claim this guest in the voice room, then refresh the turns to search.");
  if (snapshot.backend === "offline") return notice("Local transcripts only. Connect EverOS to search memory sources.");
  const sources = ["personal memory", snapshot.knowledge && "the knowledge base", snapshot.agent && "agent memory"];
  notice("Find context sends your topic to " + sources.filter(Boolean).join(", ") + ". Use a topic safe to share.");
}

$("#search").onsubmit = async event => {
  event.preventDefault();
  const query = $("#query").value.trim();
  if (!query || !selected || example) return notice("Enter a search topic.");
  const version = ++requestVersion;
  $("#lookup").disabled = true;
  $("#sources").replaceChildren();
  notice("Looking up context…");
  try {
    const response = await fetch("/api/handoff/context", {
      method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({user_id: selected.id, query})
    });
    const data = await response.json();
    if (version !== requestVersion) return;
    if (!response.ok || data.user_id !== selected.id) {
      notice(typeof data.detail === "string" ? data.detail : "Could not retrieve this speaker’s context.");
      return;
    }
    renderContext(data);
    notice("Showing results for “" + query + "”. Expand any source to inspect it.");
  } catch {
    if (version === requestVersion) notice("Could not reach Voiceprint. Check the local server and try again.");
  } finally {
    if (version === requestVersion) $("#lookup").disabled = false;
  }
};
$("#query").oninput = () => { if (selected) choose(snapshot.turns.indexOf(selected)); };

function display(room) {
  snapshot = room;
  const turns = room.turns;
  $("#mode").textContent = example ? "Release review   /   Example" : join("Current room", room.backend);
  $("#title").textContent = example ? "Android rollout" : room.room;
  $("#count").textContent = turns.length + (turns.length === 1 ? " turn" : " turns");
  $("#turns").replaceChildren();
  $("#names").replaceChildren(...[...new Set(turns.filter(t => !t.guest).map(t => t.name))]
    .map(name => new Option(name, name)));
  $("#empty").hidden = turns.length > 0;
  $("#turnHint").hidden = !turns.length;
  if (!turns.length) {
    $("#empty").textContent = "Use Remember in the voice room, then refresh turns here. Earlier untagged recordings stay in the voice room.";
    notice("Try the example to explore a release review without recording anyone.");
    return;
  }
  for (const [index, turn] of turns.entries()) {
    const button = node("button", "turn", "");
    const head = node("span", "between", ""), person = document.createElement("span");
    person.append(node("b", "", turn.name), node("span", "mono", turn.id));
    const time = formatTime(turn.ts);
    const state = example ? "" : turn.written ? "Accepted" : "Unconfirmed";
    head.append(person, node("time", "", join(state, example ? time.slice(11) : time)));
    button.append(head, turn.text);
    button.onclick = () => choose(index);
    $("#turns").append(button);
  }
  const speaker = new URLSearchParams(location.search).get("speaker");
  const start = turns.findIndex(turn => turn.id === speaker);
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
  $("#who").textContent = "Choose a speaker";
  for (const id of ["#turns", "#labels", "#sources", "#names"]) $(id).replaceChildren();
  labelNodes.length = 0;
  slots.fill(null);
  notice("Loading the current room…");
  try {
    const response = await fetch("/api/handoff", {cache: "no-store"});
    if (!response.ok) throw new Error();
    display(await response.json());
  } catch {
    notice("Could not read this room. Check the local server and refresh turns.");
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

// Only user-reviewed fields belong in a shareable record. Keep private source text out.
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
      field.setCustomValidity("Enter a value.");
      field.reportValidity();
      return;
    }
  }
  const [project, decision, owner, due, action, reference] = fields.map(id => clean($("#" + id).value));
  const lines = ["# " + project + (example ? " (example)" : ""), "", "## Decision", "", decision, "",
    "**Owner**  " + owner, "", "**Next review**  " + due.replace("T", " ") + " UTC", "", "## Next step", "", action, ""];
  if (reference) lines.push("**Reference**  " + reference, "");
  const url = URL.createObjectURL(new Blob([lines.join("\n")], {type: "text/markdown;charset=utf-8"}));
  const download = document.createElement("a");
  download.download = (example ? "example-" : "") + "handoff-" + due.slice(0, 10) + ".md";
  download.href = url;
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  $("#downloadStatus").textContent = "Download requested. No data was sent to EverOS.";
};

if (example) {
  $("#stage").hidden = false;
  for (const button of $("#stage").children) {
    button.onclick = () => {
      for (const tab of $("#stage").children) tab.setAttribute("aria-pressed", String(tab === button));
      renderContext(exampleContext(selected));
    };
  }
  $("#reload").hidden = true;
  $("#exampleLink").textContent = "Open current room";
  $("#exampleLink").href = "/handoff";
  if (!isLocal) {
    const params = new URLSearchParams(location.search);
    const fromExamples = params.get("source") === "showcase";
    const base = "../" + (fromExamples ? "showcase.html" : "") + (params.get("lang") === "en" ? "?lang=en" : "");
    $("#exampleLink").href = fromExamples ? base + "#drive" : "devices.html";
    $("#exampleLink").textContent = "Device demos ↗";
    $("#back").href = fromExamples ? base + "#release" : base;
    $("#back").textContent = fromExamples ? "Showcase ↗" : "3D room ↗";
  }
  $("#draftLabel").textContent = "Example  /  Editable draft";
  const values = ["Android rollout", "Hold at 10%. The crash rate is 0.7%, above the 0.5% limit.", "Priya",
    "2026-12-17T09:00", "Review Jules’s clean-install and upgrade tests on Android 14. Verify 24 hours below 0.5% before expanding.",
    ""];
  fields.forEach((id, i) => { $("#" + id).value = values[i]; });
  display({turns: sample});
} else {
  refresh();
}
