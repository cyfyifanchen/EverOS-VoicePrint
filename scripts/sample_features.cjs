"use strict";
// Only release assets synthesized for the showcase. Never use personal recordings.
const {execFileSync} = require("node:child_process");
const {writeFileSync} = require("node:fs");
const path = require("node:path");
const {extractVoiceprint} = require("../web/voice-engine.js");

const room = process.argv[2] === "--room";
const directory = process.argv[room ? 3 : 2];

const ffmpeg = process.env.FFMPEG || "ffmpeg";

function sample(track, index) {
  const file = (room ? "room-" : "showcase-v2-") + track + "-" + index + ".mp3";
  const input = directory ? path.join(directory, file) :
    "https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/" + file;
  const bytes = execFileSync(ffmpeg, ["-v", "error", "-i", input, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"]);
  const pcm = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
  const features = extractVoiceprint(pcm, 16000);
  if (!features.ok) throw new Error(file + " has no usable voice");
  const embedding = features.embedding.map(v => +v.toFixed(7));
  const wave = Array.from({length: 96}, (_, k) => {
    const frame = pcm.subarray(k * pcm.length / 96, (k + 1) * pcm.length / 96);
    return Math.round(1000 * Math.sqrt(frame.reduce((s, v) => s + v * v, 0) / frame.length));
  });
  return {file, embedding, wave, seconds: +(pcm.length / 16000).toFixed(2)};
}

const voices = [1, 2, 3].map(n => {
  if (room) return {
    reference: sample("reference", n),
    drinks: sample("question", n),
    drinksNote: sample("statement", n)
  };
  const clips = {};
  if (n < 3) clips.reference = sample("enroll", n);
  for (const scene of ["release", "drive", "glasses", "pc", "robot"]) {
    clips[scene] = sample(scene, n);
    if (n < 3) clips[scene + "Note"] = sample(scene + "-note", n);
  }
  return clips;
});
writeFileSync(path.join(__dirname, "../web", room ? "room-samples.json" : "samples.json"), JSON.stringify(voices) + "\n");
