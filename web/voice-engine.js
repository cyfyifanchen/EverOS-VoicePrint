"use strict";

/* Lightweight in-browser acoustic voiceprint engine (demo-grade).
 * Extracts a normalized acoustic signature (MFCCs + pitch + spectral shape)
 * directly from microphone PCM frames in the browser without uploading audio.
 * For production-grade neural speaker verification (3D-Speaker CAM++) and
 * offline FunASR + EverOS persistence, run the local repository server.
 */
(function (root) {
  const TARGET_SR = 16000;
  const FRAME_LEN = 512;   // 32 ms at 16 kHz
  const HOP_LEN = 160;     // 10 ms hop
  const NUM_MEL = 24;
  const NUM_MFCC = 14;     // c1..c14 (omit c0 energy so volume does not skew identity)

  function hannWindow(n) {
    const w = new Float32Array(n);
    for (let i = 0; i < n; i++) w[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
    return w;
  }

  // Iterative radix-2 Cooley-Tukey FFT (real input -> magnitude spectrum, n/2+1 bins)
  function powerSpectrum(frame) {
    const n = frame.length;
    const re = new Float32Array(n);
    const im = new Float32Array(n);
    for (let i = 0; i < n; i++) re[i] = frame[i];

    // Bit-reversal permutation
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        const tr = re[i]; re[i] = re[j]; re[j] = tr;
      }
    }

    for (let len = 2; len <= n; len <<= 1) {
      const ang = (-2 * Math.PI) / len;
      const wlenRe = Math.cos(ang), wlenIm = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let wRe = 1, wIm = 0;
        const half = len >> 1;
        for (let j = 0; j < half; j++) {
          const uRe = re[i + j], uIm = im[i + j];
          const vRe = re[i + j + half] * wRe - im[i + j + half] * wIm;
          const vIm = re[i + j + half] * wIm + im[i + j + half] * wRe;
          re[i + j] = uRe + vRe;
          im[i + j] = uIm + vIm;
          re[i + j + half] = uRe - vRe;
          im[i + j + half] = uIm - vIm;
          const nextRe = wRe * wlenRe - wIm * wlenIm;
          wIm = wRe * wlenIm + wIm * wlenRe;
          wRe = nextRe;
        }
      }
    }

    const bins = (n >> 1) + 1;
    const mag = new Float32Array(bins);
    for (let i = 0; i < bins; i++) mag[i] = re[i] * re[i] + im[i] * im[i];
    return mag;
  }

  function hzToMel(hz) { return 2595 * Math.log10(1 + hz / 700); }
  function melToHz(mel) { return 700 * (Math.pow(10, mel / 2595) - 1); }

  function buildMelBank(sr, fftSize, numBands, fMin, fMax) {
    const bins = (fftSize >> 1) + 1;
    const melMin = hzToMel(fMin), melMax = hzToMel(fMax);
    const pts = [];
    for (let i = 0; i <= numBands + 1; i++) {
      const mel = melMin + ((melMax - melMin) * i) / (numBands + 1);
      pts.push(Math.floor(((fftSize + 1) * melToHz(mel)) / sr));
    }
    const bank = [];
    for (let m = 1; m <= numBands; m++) {
      const filt = new Float32Array(bins);
      const left = pts[m - 1], center = pts[m], right = pts[m + 1];
      for (let k = left; k < center; k++) {
        if (k >= 0 && k < bins && center > left) filt[k] = (k - left) / (center - left);
      }
      for (let k = center; k <= right; k++) {
        if (k >= 0 && k < bins && right > center) filt[k] = (right - k) / (right - center);
      }
      bank.push(filt);
    }
    return bank;
  }

  function buildDctMatrix(numMel, numMfcc) {
    const mat = [];
    for (let k = 1; k <= numMfcc; k++) {
      const row = new Float32Array(numMel);
      for (let n = 0; n < numMel; n++) {
        row[n] = Math.cos((Math.PI * k * (n + 0.5)) / numMel);
      }
      mat.push(row);
    }
    return mat;
  }

  const WINDOW = hannWindow(FRAME_LEN);
  const MEL_BANK = buildMelBank(TARGET_SR, FRAME_LEN, NUM_MEL, 80, 7600);
  const DCT = buildDctMatrix(NUM_MEL, NUM_MFCC);

  function resampleTo16k(samples, srcRate) {
    if (!samples || !samples.length) return new Float32Array(0);
    if (srcRate === TARGET_SR) return samples instanceof Float32Array ? samples : new Float32Array(samples);
    const ratio = srcRate / TARGET_SR;
    const outLen = Math.max(1, Math.floor(samples.length / ratio));
    const out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const a = samples[idx] || 0;
      const b = samples[Math.min(idx + 1, samples.length - 1)] || a;
      out[i] = a + (b - a) * frac;
    }
    return out;
  }

  // Normalized autocorrelation pitch estimate in [70 Hz, 380 Hz]
  function estimatePitchHz(frame, sr) {
    const minLag = Math.floor(sr / 380);
    const maxLag = Math.min(frame.length - 2, Math.floor(sr / 70));
    let energy = 0;
    for (let i = 0; i < frame.length; i++) energy += frame[i] * frame[i];
    if (energy < 1e-6) return 0;

    let bestLag = 0, bestCorr = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let sum = 0, e1 = 0, e2 = 0;
      for (let i = 0; i < frame.length - lag; i++) {
        const a = frame[i], b = frame[i + lag];
        sum += a * b;
        e1 += a * a;
        e2 += b * b;
      }
      const corr = sum / (Math.sqrt(e1 * e2) + 1e-9);
      if (corr > bestCorr) {
        bestCorr = corr;
        bestLag = lag;
      }
    }
    return bestCorr >= 0.42 && bestLag > 0 ? sr / bestLag : 0;
  }

  function normalizeL2(arr) {
    let norm = 0;
    for (let i = 0; i < arr.length; i++) norm += arr[i] * arr[i];
    norm = Math.sqrt(norm) || 1;
    const out = new Array(arr.length);
    for (let i = 0; i < arr.length; i++) out[i] = arr[i] / norm;
    return out;
  }

  function cosineSimilarity(a, b) {
    if (!a || !b || a.length !== b.length) return 0;
    let dot = 0;
    for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
    return Math.max(-1, Math.min(1, dot));
  }

  function extractVoiceprint(rawSamples, sampleRate) {
    const pcm = resampleTo16k(rawSamples, sampleRate);
    if (pcm.length < FRAME_LEN * 8) {
      return {ok: false, reason: "too_short", activeSeconds: 0};
    }

    // Pre-emphasis to sharpen vocal-tract formants
    const emphasized = new Float32Array(pcm.length);
    emphasized[0] = pcm[0];
    for (let i = 1; i < pcm.length; i++) emphasized[i] = pcm[i] - 0.97 * pcm[i - 1];

    // Frame energy pass for adaptive VAD
    const frameStarts = [];
    const energies = [];
    for (let start = 0; start + FRAME_LEN <= pcm.length; start += HOP_LEN) {
      let sq = 0;
      for (let i = 0; i < FRAME_LEN; i++) {
        const v = pcm[start + i];
        sq += v * v;
      }
      frameStarts.push(start);
      energies.push(Math.sqrt(sq / FRAME_LEN));
    }

    const sorted = energies.slice().sort((a, b) => a - b);
    const peak90 = sorted[Math.floor(sorted.length * 0.9)] || 0;
    const vadThreshold = Math.max(0.008, peak90 * 0.2);

    const activeFrames = [];
    for (let i = 0; i < frameStarts.length; i++) {
      if (energies[i] >= vadThreshold) activeFrames.push(frameStarts[i]);
    }
    const activeSeconds = (activeFrames.length * HOP_LEN) / TARGET_SR;
    if (activeSeconds < 0.55 || peak90 < 0.012) {
      return {ok: false, reason: "no_speech", activeSeconds};
    }

    const featDim = NUM_MFCC + 4; // 14 MFCC + logF0 + centroid + rolloff + zcr
    const sum = new Float64Array(featDim);
    const sumSq = new Float64Array(featDim);
    let pitchSum = 0, pitchSq = 0, pitchCount = 0;
    const frameBuf = new Float32Array(FRAME_LEN);
    const rawBuf = new Float32Array(FRAME_LEN);
    const melLog = new Float32Array(NUM_MEL);
    const binHz = TARGET_SR / FRAME_LEN;

    for (const start of activeFrames) {
      let zcr = 0;
      for (let i = 0; i < FRAME_LEN; i++) {
        rawBuf[i] = pcm[start + i];
        frameBuf[i] = emphasized[start + i] * WINDOW[i];
        if (i > 0 && ((pcm[start + i] >= 0) !== (pcm[start + i - 1] >= 0))) zcr++;
      }
      const spec = powerSpectrum(frameBuf);
      let totalPow = 0, weightedHz = 0;
      for (let k = 1; k < spec.length; k++) {
        totalPow += spec[k];
        weightedHz += spec[k] * k * binHz;
      }
      const centroid = (weightedHz / (totalPow + 1e-9)) / 4000;
      let accPow = 0, rollBin = 0;
      const targetPow = totalPow * 0.85;
      for (let k = 1; k < spec.length; k++) {
        accPow += spec[k];
        if (accPow >= targetPow) { rollBin = k; break; }
      }
      const rolloff = (rollBin * binHz) / 8000;

      for (let m = 0; m < NUM_MEL; m++) {
        let e = 1e-10;
        const filt = MEL_BANK[m];
        for (let k = 0; k < spec.length; k++) e += spec[k] * filt[k];
        melLog[m] = Math.log(e);
      }

      for (let c = 0; c < NUM_MFCC; c++) {
        let v = 0;
        const row = DCT[c];
        for (let m = 0; m < NUM_MEL; m++) v += melLog[m] * row[m];
        // Lifter / gentle scale normalization so higher MFCCs stay comparable
        const scaled = v / 18;
        sum[c] += scaled;
        sumSq[c] += scaled * scaled;
      }

      const pitch = estimatePitchHz(rawBuf, TARGET_SR);
      if (pitch > 0) {
        const logP = (Math.log2(pitch / 160)); // centered around 160 Hz, ~[-1.2, +1.2]
        pitchSum += logP;
        pitchSq += logP * logP;
        pitchCount++;
      }

      const fZcr = zcr / FRAME_LEN;
      const extras = [0, centroid, rolloff, fZcr];
      for (let j = 1; j < 4; j++) {
        sum[NUM_MFCC + j] += extras[j];
        sumSq[NUM_MFCC + j] += extras[j] * extras[j];
      }
    }

    const count = activeFrames.length;
    const meanPitch = pitchCount ? pitchSum / pitchCount : 0;
    const stdPitch = pitchCount > 1 ? Math.sqrt(Math.max(0, pitchSq / pitchCount - meanPitch * meanPitch)) : 0;

    // Combine mean & std pooling with balanced acoustic weights
    const vec = [];
    for (let c = 0; c < NUM_MFCC; c++) {
      const mean = sum[c] / count;
      const std = Math.sqrt(Math.max(0, sumSq[c] / count - mean * mean));
      vec.push(mean * 1.0, std * 0.55);
    }
    // Pitch carries strong speaker-identity cues (especially across voices)
    vec.push(meanPitch * 1.45, stdPitch * 0.5);
    for (let j = 1; j < 4; j++) {
      const mean = sum[NUM_MFCC + j] / count;
      const std = Math.sqrt(Math.max(0, sumSq[NUM_MFCC + j] / count - mean * mean));
      vec.push(mean * 0.8, std * 0.4);
    }

    const embedding = normalizeL2(vec);
    // 24 visual voiceprint bars directly derived from the acoustic embedding
    const strip = [];
    let maxAbs = 1e-6;
    for (let i = 0; i < 24; i++) maxAbs = Math.max(maxAbs, Math.abs(embedding[i % embedding.length]));
    for (let i = 0; i < 24; i++) {
      strip.push(Math.max(0.14, Math.min(1, Math.abs(embedding[i % embedding.length]) / maxAbs)));
    }
    return {
      ok: true,
      embedding,
      strip,
      activeSeconds: Number(activeSeconds.toFixed(2)),
      pitchHz: pitchCount ? Math.round(160 * Math.pow(2, meanPitch)) : 0
    };
  }

  function matchSpeakers(embedding, profiles, threshold = 0.72, minMargin = 0.035) {
    const rows = profiles
      .filter(p => Array.isArray(p.embedding) && p.embedding.length === embedding.length)
      .map(p => ({
        id: p.id,
        name: p.name,
        slot: p.slot,
        score: Number(cosineSimilarity(embedding, p.embedding).toFixed(3))
      }))
      .sort((a, b) => b.score - a.score);

    if (!rows.length) return {matched: null, rows, reason: "no_profiles"};
    const top = rows[0];
    const second = rows[1];
    if (top.score < threshold) return {matched: null, rows, reason: "low_score"};
    if (second && (top.score - second.score) < minMargin) {
      return {matched: null, rows, reason: "ambiguous"};
    }
    return {matched: top, rows, reason: "hit"};
  }

  function mergeEmbedding(existing, incoming, count) {
    const out = new Array(existing.length);
    for (let i = 0; i < existing.length; i++) {
      out[i] = existing[i] * count + incoming[i];
    }
    return normalizeL2(out);
  }

  const api = {
    extractVoiceprint,
    cosineSimilarity,
    matchSpeakers,
    mergeEmbedding
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.VoiceprintEngine = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
