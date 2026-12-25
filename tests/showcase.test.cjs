"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const samples = require("../web/samples.json");
const traces = require("../web/everos-traces.json");
const {replay, match, describe, lookup, owned} = require("../web/memory.js");

const scenes = {
  release: ["跟进 Android 的崩溃率", "跟进 Android 14 的闪退"],
  drive: ["21 °C", "23 °C"],
  glasses: ["B2 · 18", "B3 · 26"],
  pc: ["第 6 页", "第 8 页"],
  robot: ["左侧交接区", "右侧交接区"]
};

test("five topics share one project with distinct episodes and audio", () => {
  const hits = Object.keys(scenes).flatMap(key => [0,1].map(i => replay(samples, traces, key, i).hit));
  assert.equal(new Set(hits.map(h => h.project_id)).size, 1);
  assert.equal(new Set(hits.map(h => h.app_id)).size, 1);
  assert.equal(new Set(hits.map(h => h.id)).size, 10);
  const clips = samples.flatMap(s => Object.values(s));
  assert.equal(new Set(clips.map(c => c.file)).size, 27);
  assert.ok(clips.every(c => c.wave.length === 96 && c.seconds > 0 && c.embedding.length));
});

for (const scene of Object.keys(scenes)) {
  test(scene + " replays verified, scoped evidence for the same question", () => {
    const a = replay(samples, traces, scene, 0);
    const b = replay(samples, traces, scene, 1);
    assert.equal(a.trace.search.request.query, b.trace.search.request.query);
    assert.notEqual(a.hit.summary, b.hit.summary);
    for (const [row, id] of [[a, "001"], [b, "002"]]) {
      assert.equal(row.hit.user_id, id);
      assert.equal(row.trace.add.response.data.status, "accumulated");
      assert.equal(row.trace.flush.response.data.status, "extracted");
      assert.equal(row.trace.search.request.method, "keyword");
      assert.equal(row.trace.search.response.data.episodes.length, 1);
      assert.equal(row.trace.search.request.app_id, row.hit.app_id);
      assert.equal(row.trace.search.request.project_id, row.hit.project_id);
      assert.equal(describe(row.hit.summary).title, scenes[scene][row.decision.matched.slot]);
    }
    assert.equal(replay(samples, traces, scene, 2).trace, undefined);
  });

  test(scene + " follows audio features even when the clip order changes", () => {
    const changed = structuredClone(samples);
    changed[0][scene] = samples[1][scene];
    assert.equal(replay(changed, traces, scene, 0).hit.user_id, "002");
    changed[0][scene] = samples[2][scene];
    assert.equal(replay(changed, traces, scene, 0).decision.matched, null);
    assert.equal(replay(changed, traces, scene, 0).hit, undefined);
  });
}
test("ambiguous or inconsistent evidence cannot retrieve an answer", () => {
  const vector = samples[0].drive.embedding;
  const dup = [{id: "A", embedding: vector}, {id: "B", embedding: vector}];
  assert.equal(match(vector, dup).reason, "ambiguous");
  assert.equal(owned({user_id:"A", sender_ids:["A","B"]}, "A"), false);
  const bad = structuredClone(traces);
  bad.drive["001"].search = traces.drive["002"].search;
  assert.throws(() => replay(samples, bad, "drive", 0), /Invalid replay/);
});

test("display follows the returned summary and passes through unfamiliar text", () => {
  const cabin = describe("记住我的驾驶设置，空调二十五度，风量三档，导航避开收费路段。");
  assert.equal(cabin.title, "25 °C");
  assert.match(cabin.detail, /收费路段/);
  assert.equal(describe("New record").title, "New record");
});

test("browser notes answer by keyword, prefer recent ties and allow misses", () => {
  const notes = ["空调 19 度", "空调 23 度", "明天发布的崩溃率报告归我"];
  assert.equal(lookup(notes, "我的空调温度？"), notes[1]);
  assert.equal(lookup(notes, "谁负责发布？"), notes[2]);
  assert.equal(lookup(notes, "我的车位在哪里？"), null);
  assert.equal(lookup([], "空调"), null);
  assert.equal(lookup(["Use fan speed one in the cabin"], "What temperature do I prefer?"), "Use fan speed one in the cabin");
  assert.equal(lookup(["Get a seat"], "What should I eat?"), null);
});

test("the original room matches all three statements and the common drink question", () => {
  const clips = require("../web/room-samples.json");
  const calls = require("../web/room-traces.json");
  const names = ["林月", "周言", "小满"];
  const drinks = ["热拿铁", "冰美式", "热乌龙茶"];
  for (const [slot, name] of names.entries()) {
    const row = replay(clips, calls, "drinks", slot);
    assert.equal(row.message.sender_name, name);
    assert.equal(row.hit.user_id, "00" + (slot + 1));
    assert.equal(row.trace.search.request.query, "饮品偏好 我平时喝什么？");
    assert.ok(row.hit.summary.includes(drinks[slot]));
    assert.equal(row.decision.rows.length, 3);
  }
});

const {answer, Player, lines} = require("../web/answer-voice.js");

test("spoken answers are selected by exact note and language, never speaker or keyword", () => {
  const urls = new Set();
  for (const [lang, key, note, text] of lines) {
    const result = answer(note, lang);
    assert.equal(result.text, text);
    assert.ok(result.url.endsWith("/reply-v1-" + lang + "-" + key + ".mp3"));
    urls.add(result.url);
  }
  assert.equal(urls.size, 20);
  const drinks = require("../web/room-traces.json").drinks;
  for (const row of Object.values(drinks)) {
    const note = row.add.request.messages[0].content.replace(/^饮品偏好 /, "");
    assert.ok(answer(note, "zh").url);
  }
  for (const note of ["我喜欢喝热拿铁，要加糖。", "I like hot lattes without sugar.", "private/path?x=1"]) {
    assert.deepEqual(answer(note, "zh"), {text: note, url: null});
  }
  assert.match(answer(null, "en").url, /en-miss/);
});

test("showcase wires VoxLock anti-overlap A/B audio demos for release and drive scenes", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const root = path.resolve(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "showcase.html"), "utf8");
  const js = fs.readFileSync(path.join(root, "web/showcase.js"), "utf8");
  assert.match(html, /id="isolate"/);
  for (const file of [
    "voxlock-v1-room-mix.mp3",
    "voxlock-v1-room-maya.mp3",
    "voxlock-v1-room-jules.mp3",
    "voxlock-v1-drive-mix.mp3",
    "voxlock-v1-drive-maya.mp3",
    "voxlock-v1-drive-jules.mp3",
  ]) {
    assert.ok(js.includes(file), `missing VoxLock audio reference ${file}`);
  }
});

test("replay waits for audio, clears stale callbacks and recovers from playback errors", async t => {
  global.document = {hidden: false};
  t.after(() => { delete global.document; });
  const button = {}, player = new Player(button);
  const reply = answer(null, "zh");
  const clip = {play: async () => {}, pause() { this.paused = true; }};
  player.clips.set(reply.url, clip);
  player.set(reply, "zh", "重听");
  player.play();
  clip.onplaying();
  const stale = clip.onended;
  let done = false;
  const pending = player.idle().then(() => { done = true; });
  await Promise.resolve();
  assert.equal(done, false);
  player.stop();
  await pending;
  assert.equal(clip.paused, true);
  assert.equal(clip.currentTime, 0);
  player.play();
  stale();
  assert.ok(player.finish);
  clip.onended();
  await player.idle();
  assert.equal(button.textContent, "重听");
  player.play();
  clip.paused = true;
  clip.ended = false;
  clip.onpause();
  assert.equal(player.finish, null);
  assert.equal(button.textContent, "重听");
  player.play();
  clip.ended = true;
  clip.onpause();
  assert.ok(player.finish);
  clip.onended();
  clip.play = async () => { throw Error("blocked"); };
  await player.play();
  assert.match(button.textContent, /重试/);
  player.set(null);
  assert.equal(button.hidden, true);
});

test("custom text needs opt-in and a cancelled worker cannot speak an old note", async t => {
  global.document = {hidden: false};
  let worker;
  global.AudioContext = class { async resume() {} };
  global.Worker = class {
    constructor() { worker = this; }
    postMessage(text) { this.text = text; }
    terminate() { this.stopped = true; }
  };
  t.after(() => {
    delete global.document;
    delete global.Worker;
    delete global.AudioContext;
  });
  const button = {}, player = new Player(button);
  player.set(answer("my own note", "en"), "en", "Replay");
  await player.play();
  assert.equal(worker, undefined);
  assert.match(button.textContent, /370 MB/);
  const playback = player.play(true);
  assert.equal(worker.text, "my own note");
  player.set(null);
  await playback;
  assert.equal(worker.stopped, true);
  worker.onmessage({data: {ready: true}});
  assert.equal(player.ready, false);
  assert.equal(player.buffer, null);
});

test("release media declares the MP3 type and forwards source errors to the player", t => {
  const {mp3} = require("../web/answer-voice.js");
  global.document = {createElement: tag => ({tag})};
  global.Audio = class extends EventTarget {
    dataset = {};
    appendChild(child) { this.source = child; }
  };
  t.after(() => { delete global.document; delete global.Audio; });
  const url = answer(null, "en").url;
  const audio = mp3(url);
  assert.equal(audio.source.tag, "source");
  assert.equal(audio.source.type, "audio/mpeg");
  assert.equal(audio.source.src, url);
  let failed = false;
  audio.addEventListener("error", () => { failed = true; });
  audio.source.onerror();
  assert.ok(failed);
  assert.equal(audio.dataset.failed, "true");
});

test("shared optical stage camera projects focal targets and samples feminine silhouettes", () => {
  const {makeCamera, projectPoint, sampleFeminineFigure} = require("../web/optical-stage.js");
  const cam = makeCamera(1200, 800, [0, 1.2, 0], 7.0, 0.33, 0.29, 0.66, 0, 0);
  const center = projectPoint(cam.vp, 0, 1.2, 0, 1200, 800);
  assert.ok(center && Math.abs(center[0] - 600) < 1 && Math.abs(center[1] - 400) < 1);
  assert.equal(projectPoint(cam.vp, cam.eye[0] - cam.fwd[0], cam.eye[1] - cam.fwd[1], cam.eye[2] - cam.fwd[2], 1200, 800), null);
  for (const style of [0, 1, 2]) {
    let count = 0, maxY = 0;
    let seed = 42 + style;
    const sr = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    sampleFeminineFigure(style, sr, (pt, norm) => {
      assert.ok(pt.every(Number.isFinite) && norm.every(Number.isFinite));
      if (pt[1] > maxY) maxY = pt[1];
      count++;
    });
    assert.ok(count > 5000 && maxY > 1.72 && maxY < 1.80, `style ${style}: count=${count}, maxY=${maxY}`);
  }
});

test("POV smart glasses camera curve stays inside normalized bounds across playback", () => {
  const {cameraAt} = require("../web/pov-video.js");
  for (let i = 0; i <= 20; i++) {
    const cam = cameraAt(i / 20);
    assert.ok(cam.span > 0.5 && cam.span <= 1.0);
    assert.ok(cam.left >= -1e-6 && cam.left + cam.span <= 1 + 1e-6);
    assert.ok(cam.top >= -1e-6 && cam.top + cam.span <= 1 + 1e-6);
  }
});
