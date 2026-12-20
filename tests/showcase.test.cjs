"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const samples = require("../web/samples.json");
const traces = require("../web/everos-traces.json");
const {replay, match, describe, lookup, owned} = require("../web/memory.js");

for (const scene of ["drive", "release"]) {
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
      assert.match(describe(row.hit.summary).title, scene === "drive" ? /°C/ : /Android/);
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
