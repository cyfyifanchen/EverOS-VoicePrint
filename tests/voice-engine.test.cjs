"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const vp = require("../web/voice-engine.js");

function synthVoice(f0, formants, seconds, sr, seed) {
  const n = Math.floor(seconds * sr);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const f = f0 * (1 + 0.06 * Math.sin(2 * Math.PI * 2.1 * t + seed));
    const env = 0.5 + 0.5 * Math.sin(2 * Math.PI * 3.4 * t + seed);
    phase += (2 * Math.PI * f) / sr;
    let s = 0;
    for (let h = 1; h <= 24; h++) {
      const freq = f * h;
      if (freq > sr / 2) break;
      let gain = 0.08 / h;
      for (const [fc, bw, amp] of formants) {
        const d = (freq - fc) / bw;
        gain += amp * Math.exp(-0.5 * d * d);
      }
      s += gain * Math.sin(h * phase);
    }
    out[i] = s * (0.15 + 0.25 * env) * 0.2;
  }
  return out;
}

test("rejects silent and overly short audio clips", () => {
  const silent = vp.extractVoiceprint(new Float32Array(16000 * 2), 16000);
  assert.equal(silent.ok, false);
  assert.equal(silent.reason, "no_speech");

  const tiny = vp.extractVoiceprint(new Float32Array(500), 16000);
  assert.equal(tiny.ok, false);
  assert.equal(tiny.reason, "too_short");
});

test("separates distinct synthetic voices by cosine similarity", () => {
  const sr = 48000;
  const a1 = vp.extractVoiceprint(synthVoice(118, [[520,120,1.0],[1250,180,0.7],[2500,260,0.35]], 2.4, sr, 0.1), sr);
  const a2 = vp.extractVoiceprint(synthVoice(122, [[540,120,0.95],[1290,180,0.68],[2480,260,0.32]], 2.0, sr, 1.9), sr);
  const b1 = vp.extractVoiceprint(synthVoice(225, [[760,150,1.0],[2150,220,0.75],[3200,300,0.4]], 2.4, sr, 0.4), sr);
  const b2 = vp.extractVoiceprint(synthVoice(218, [[740,150,0.96],[2080,220,0.72],[3150,300,0.38]], 2.0, sr, 2.7), sr);

  assert.equal(a1.ok, true);
  assert.equal(b1.ok, true);
  assert.equal(a1.strip.length, 24);

  const profiles = [
    {id: "001", name: "A", slot: 0, embedding: a1.embedding},
    {id: "002", name: "B", slot: 1, embedding: b1.embedding}
  ];

  const mA = vp.matchSpeakers(a2.embedding, profiles);
  assert.equal(mA.reason, "hit");
  assert.equal(mA.matched.id, "001");
  assert.ok(mA.rows[0].score - mA.rows[1].score > 0.2);

  const mB = vp.matchSpeakers(b2.embedding, profiles);
  assert.equal(mB.reason, "hit");
  assert.equal(mB.matched.id, "002");
  assert.ok(mB.rows[0].score - mB.rows[1].score > 0.2);
});
