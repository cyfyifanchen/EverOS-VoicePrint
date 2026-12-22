"use strict";

const $ = selector => document.querySelector(selector);
const showModel = deviceArt($("#model"), index => {
  if (step === "capture") $("#choices").children[index].click();
});
const scenes = {
  cockpit: {
    name: "Smart Cockpit", model: "Smart cockpit with a steering wheel, instrument cluster and climate display",
    signal: "Cabin temperature", type: "Cabin temperature",
    now: "On the drive home", later: "Next drive", say: "I like it like this.",
    ask: "What temperature did I like?", choices: ["19 °C","21 °C","23 °C"],
    answer: v => "You liked it at " + v + "."
  },
  glasses: {
    name: "Glasses", model: "Smart glasses with a viewfinder", signal: "Parking sign in view", type: "Parking",
    now: "In the garage", later: "On the way back", say: "Remember where I parked.",
    ask: "Where did I park?", choices: ["A1 · 04","B2 · 18","C3 · 26"],
    answer: (v,photo) => photo ? v : "Level " + v.split(" · ")[0] + ", space " + v.split(" · ")[1] + "."
  },
  pc: {
    name: "PC", model: "Laptop displaying the selected slide", signal: "On screen · Launch review", type: "Slide",
    now: "Before signing off", later: "Next morning", say: "Let’s pick this up tomorrow.",
    ask: "Where did we leave off?", choices: ["Slide 6","Slide 7","Slide 8"],
    answer: v => "Launch review, " + v.toLowerCase() + "."
  },
  robot: {
    name: "Robot", model: "Robotic arm with a mug on a desk", signal: "Point to a spot on the desk", type: "Mug position",
    now: "At the desk", later: "Next coffee break", say: "My mug goes here.",
    ask: "Where do I keep my mug?", choices: ["Left","Middle","Right"],
    answer: v => v === "Middle" ? "In the middle of the desk." : "On the " + v.toLowerCase() + " side of the desk."
  }
};

const samples = [{name:"Maya", id:"001"}, {name:"Jules", id:"002"}];
const devices = Object.keys(scenes);
// Namespace room IDs separately, even if a real speaker is also called Maya (001).
const memories = new Map();
let device = devices.includes(location.hash.slice(1)) ? location.hash.slice(1) : "cockpit";
const sampleId = new URLSearchParams(location.search).get("speaker");
let person = samples.find(s => s.id === sampleId) || samples[0], roomTurn = null, step, choice, photo;
const key = () => JSON.stringify([person.room ?? null,person.id]);
const records = () => memories.get(key());
const saved = () => records()?.[device];
const el = (tag, text) => {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  return n;
};

function selectDevice(id) {
  device = id;
  if (location.hash.slice(1) !== device) {
    history.replaceState(null,"","#" + device);
  }
  start();
}

function dropDraft() {
  // A saved photo remains valid until its record is replaced or the demo resets.
  if (photo && photo !== saved()?.photo) URL.revokeObjectURL(photo);
  photo = null;
  $("#photo").removeAttribute("src");
  $("#savedPhoto").removeAttribute("src");
  $("#photoError").textContent = "";
}

function start() {
  step = saved() ? "ask" : "capture";
  choice = saved()?.index ?? (person === samples[1] ? 2 : 1);
  render();
}

function renderPeople() {
  const voices = roomTurn ? [...samples,roomTurn] : samples;
  const bars = [[5,12,18,9,14,6],[8,17,9,14,6,11],[6,15,12,17,9,5]];
  $("#people").replaceChildren(...voices.map((voice,i) => {
    const button = el("button");
    const wave = el("span");
    wave.className = "wave";
    wave.setAttribute("aria-hidden","true");
    bars[i].forEach((h,j) => {
      const bar = el("i");
      bar.style.setProperty("--h",h+"px");
      bar.style.setProperty("--d",j*.075+"s");
      wave.append(bar);
    });
    button.append(wave,voice.name,el("small",voice.id));
    if (voice === roomTurn) button.append(el("small","Room"));
    button.setAttribute("aria-pressed",voice === person);
    button.onclick = () => {
      if (person === voice) return;
      dropDraft();
      person = voice;
      start();
      $("#people [aria-pressed=true]").focus({preventScroll:true});
    };
    return button;
  }));
}

function preview() {
  const scene = scenes[device];
  $("#model").setAttribute("aria-label",scene.model + ". Use the arrow keys to rotate and Home to reset.");
  const hint = step === "capture" && {cockpit:"Tap − or + on the display",pc:"Select a slide",robot:"Choose a spot"}[device];
  $("#controls").textContent = hint ? hint + " · Drag to rotate" : "Drag to rotate · Double-click to reset";
  const exampleSign = device === "glasses" && !(step === "capture" ? photo : saved()?.photo);
  const temperature = device === "cockpit" && step !== "ask";
  showModel(device,choice,exampleSign || temperature ? scene.choices[choice] : "");
  for (const [i,button] of [...$("#choices").children].entries()) {
    button.setAttribute("aria-pressed",i === choice && !photo);
  }
  $("#photoTools").hidden = device !== "glasses";
  $("#attach").textContent = photo ? "Remove photo" : "Add a photo";
  $("#parking").hidden = $("#photo").hidden = !photo;
  if (photo) $("#photo").src = photo;
  $("#action").disabled = Boolean(photo && !$("#parking").value.trim());
}

function renderShelf() {
  $("#history").hidden = !records();
  $("#owner").textContent = "Saved for " + person.name + " · " + person.id;
  $("#shelf").replaceChildren(...devices.map(id => {
    const record = records()?.[id];
    const button = el("button");
    button.append(el("span",scenes[id].type),record?.value ?? "—");
    button.disabled = !record;
    button.onclick = () => {
      dropDraft();
      selectDevice(id);
      $("#action").focus({preventScroll:true});
    };
    return button;
  }));
}

function render() {
  const scene = scenes[device], record = saved();
  const capture = step === "capture", recalled = step === "answer";
  for (const button of document.querySelectorAll("nav button")) {
    button.setAttribute("aria-pressed",button.dataset.scene === device);
  }
  renderPeople();
  $("#moment").textContent = capture ? scene.now : scene.later;
  const transcript = person.text ?? scene.say;
  const words = capture ? transcript : scene.ask;
  $("#quote").textContent = "“" + words + "”";
  $("#quote").classList.toggle("long",words.length > 55);
  $("#context").hidden = !capture;
  $("#result").hidden = capture;
  $("#modality").textContent = scene.signal;
  $("#choices").replaceChildren(...scene.choices.map((label,i) => {
    const button = el("button",label);
    button.className = "option";
    button.onclick = () => {
      dropDraft();
      choice = i;
      preview();
    };
    return button;
  }));
  if (capture) {
    $("#parking").value = photo ? record.value : "";
    $("#source").textContent = $("#answer").textContent = "";
  } else {
    $("#source").textContent = (recalled ? "Recalled for " : "Saved from ") + person.name + " · " + person.id;
    $("#answer").textContent = recalled ? scene.answer(record.value,record.photo) : "“" + record.words + "”";
    $("#answer").classList.toggle("evidence",!recalled);
    $("#openPhoto").hidden = !recalled || !record.photo;
    if (recalled && record.photo) $("#savedPhoto").src = record.photo;
  }
  $("#action span").textContent = capture ? "Remember" : recalled ? "Next device" : "Recall";
  $("#secondary").hidden = capture && !record;
  $("#secondary").textContent = capture ? "Cancel" : "Edit memory";
  $("#note").textContent = (person === roomTurn ? "Room transcript and simulated device input." : "Manual speaker selection and simulated device input.") +
    " Memories clear on reload. Nothing is sent to EverOS.";
  preview();
  renderShelf();
}

for (const button of document.querySelectorAll("nav button")) {
  button.onclick = () => {
    if (device === button.dataset.scene) return;
    dropDraft();
    selectDevice(button.dataset.scene);
  };
}
$("#action").onclick = () => {
  if (step === "capture") {
    const value = photo ? $("#parking").value.trim() : scenes[device].choices[choice];
    if (!value) return;
    if (!records()) memories.set(key(),{});
    if (saved()?.photo && saved().photo !== photo) URL.revokeObjectURL(saved().photo);
    records()[device] = {index:choice, value, photo, words:person.text ?? scenes[device].say};
    dropDraft();
    step = "ask";
  } else if (step === "ask") {
    step = "answer";
  } else {
    dropDraft();
    selectDevice(devices[(devices.indexOf(device)+1) % devices.length]);
    return;
  }
  render();
};
$("#secondary").onclick = () => {
  if (step === "capture") {
    dropDraft();
    start();
  } else {
    step = "capture";
    photo = saved().photo;
    render();
  }
  $("#action").focus({preventScroll:true});
};
$("#reset").onclick = () => {
  dropDraft();
  for (const row of memories.values()) if (row.glasses?.photo) URL.revokeObjectURL(row.glasses.photo);
  memories.clear();
  try { sessionStorage.removeItem("everos.roomCarry"); } catch {}
  roomTurn = null;
  person = samples[0];
  $("#parking").value = "";
  $("#model").ondblclick();
  start();
};

// Photos are displayed as local object URLs. Labels are entered by the person
// running the example, never inferred from the pixels or uploaded for OCR.
$("#attach").onclick = () => {
  if (!photo) return $("#file").click();
  dropDraft();
  preview();
};
$("#parking").oninput = preview;
$("#openPhoto").onclick = () => {
  $("#memoryLabel").textContent = saved().value;
  $("#fullPhoto").src = saved().photo;
  $("#enlarge").showModal();
};
$("#dismiss").onclick = () => $("#enlarge").close();
$("#enlarge").onclose = () => $("#fullPhoto").removeAttribute("src");
$("#file").onchange = () => {
  const file = $("#file").files[0];
  $("#file").value = "";
  if (!file || device !== "glasses" || step !== "capture") return;
  if (file.size > 10*1024*1024 || !["image/jpeg","image/png","image/webp"].includes(file.type)) {
    $("#photoError").textContent = "Choose a JPEG, PNG or WebP image up to 10 MB.";
    return;
  }
  $("#photoError").textContent = "";
  photo = URL.createObjectURL(file);
  $("#parking").value = "";
  preview();
  $("#parking").focus();
};
$("#photo").onerror = () => {
  if (!photo) return;
  dropDraft();
  $("#photoError").textContent = "Could not read that image.";
  preview();
};

// The offline file never reads the room. On the local server a click fetches
// one read-only snapshot, using the same speaker filters as Project handoff.
const isLocal = location.pathname === "/devices" && ["127.0.0.1","localhost","[::1]"].includes(location.hostname) &&
  ["http:","https:"].includes(location.protocol);
const room = $("#room");
$("#roomLink").href = isLocal ? "/" : "../";
$("#roomLink").textContent = isLocal ? "Voice room ↗" : "3D room ↗";
if ($("#showcaseLink")) $("#showcaseLink").hidden = isLocal;
$("#handoffLink").href = isLocal ? "/handoff" : "handoff.html";
$("#import").hidden = !isLocal;
$("#close").onclick = () => room.close();
$("#import").onclick = async () => {
  const list = $("#turns");
  const request = new AbortController();
  room.onclose = () => { request.abort(); list.replaceChildren(); };
  list.textContent = "Loading room…";
  room.showModal();
  try {
    const response = await fetch("/api/handoff",{cache:"no-store",signal:request.signal});
    if (!response.ok) throw Error();
    const snapshot = await response.json();
    if (request.signal.aborted) return;
    const turns = snapshot.turns.filter(t => !t.guest && t.text?.trim()).reverse();
    list.replaceChildren();
    if (!turns.length) list.textContent = "Use Remember in the voice room with a named speaker, then try again.";
    for (const turn of turns) {
      const button = el("button");
      button.append(el("small",turn.name + " · " + turn.id),turn.text);
      button.onclick = () => {
        dropDraft();
        roomTurn = {name:turn.name,id:turn.id,text:turn.text,room:snapshot.room};
        person = roomTurn;
        room.close();
        step = "capture";
        choice = saved()?.index ?? 1;
        render();
      };
      list.append(button);
    }
  } catch {
    if (!request.signal.aborted) list.textContent = "Could not read the voice room. Check the local server and try again.";
  }
};

// Import an explicitly transferred note once. Reloading clears the transfer.
try {
  const raw = sessionStorage.getItem("everos.roomCarry");
  sessionStorage.removeItem("everos.roomCarry");
  if (raw && new URLSearchParams(location.search).get("carry") === "1") {
    const carried = JSON.parse(raw);
    if (carried && Math.abs(Date.now() - carried.ts) < 60000 && typeof carried.name === "string" && typeof carried.id === "string" && typeof carried.text === "string" && carried.text.trim()) {
      roomTurn = {name: carried.name.trim(), id: carried.id.trim(), text: carried.text.trim(), room: "3d-room"};
      person = roomTurn;
    }
  }
} catch {}

start();
