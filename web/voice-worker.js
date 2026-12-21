"use strict";

// Loaded only after an explicit request to synthesize custom text on this device.
const model = "onnx-community/Kokoro-82M-v1.1-zh-ONNX";
const revision = "6cc0f0d2ebe369a68b0df87c2b65c1af8c0ac3e3";
const root = "https://huggingface.co/" + model + "/resolve/";
const assets = root + revision + "/";
const runtime = "https://cdn.jsdelivr.net/npm/@uzen/kokoro-js@1.2.4/dist/kokoro.web.js";
const fetchAsset = self.fetch.bind(self);

async function load() {
  const bundle = await fetchAsset(runtime, {
    integrity: "sha384-qt9wFpx1bDb8RM2TPslTV4WonCc4NMXDwF11EC2sZqZ+WrJmSreRk1Eejc84sJR+"
  });
  if (!bundle.ok) throw Error("Runtime unavailable");
  // The wrapper requests main. Pin both weights and voice vectors to the same revision.
  self.fetch = (input, options) => {
    const url = typeof input === "string" ? input : input.url || String(input);
    if (url.startsWith(root + "main/")) return fetchAsset(url.replace(root + "main/", assets), options);
    return fetchAsset(input, options);
  };
  const url = URL.createObjectURL(await bundle.blob());
  try {
    const {KokoroTTS, env} = await import(url);
    env.allowLocalModels = false;
    // Smaller quantizations can produce non-finite PCM on WASM.
    return await KokoroTTS.from_pretrained(model, {
      device: "wasm", dtype: "fp32", voicePath: assets + "voices",
      progress_callback(info) {
        if (info.status === "progress" && info.file?.endsWith(".onnx") && info.total) {
          self.postMessage({progress: Math.round(100 * info.loaded / info.total)});
        }
      }
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

let engine;
self.onmessage = async ({data: text}) => {
  try {
    engine ||= await load();
    self.postMessage({ready: true});
    const voice = /[\u3400-\u9fff]/.test(text) ? "zf_024" : "af_maple";
    // Bound the tokenizer input and keep pauses at punctuation where possible.
    const parts = text.match(/.{1,54}(?:[。！？!?，,；;.]|\s|$)|.{1,54}/gu) || [];
    const chunks = [];
    for (const part of parts) {
      if (!part.trim()) continue;
      const {audio} = await engine.generate(part, {voice, speed: 1.1});
      if (!audio.every(Number.isFinite) || !audio.some(v => Math.abs(v) > 0.001)) {
        throw Error("Invalid synthesis");
      }
      chunks.push(audio);
    }
    if (!chunks.length) throw Error("Empty input");
    self.postMessage({chunks}, chunks.map(x => x.buffer));
  } catch {
    self.postMessage({failed: true});
  }
};
