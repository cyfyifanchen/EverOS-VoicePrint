/* One spoken turn at a time. Use only voices identified as local by the browser. */
function localVoice(voices, lang) {
  const locale = v => v.lang.replaceAll("_", "-").toLowerCase();
  const target = lang.toLowerCase();
  const candidates = voices.filter(v => v.localService && locale(v).split("-")[0] === target.split("-")[0]);
  const exact = candidates.filter(v => locale(v) === target);
  const pool = exact.length ? exact : candidates;
  return pool.find(v => v.default) || pool.find(v => /Tingting|Samantha/i.test(v.name)) || pool[0];
}

class ReplyVoice {
  constructor(onChange, host = window) {
    this.synth = host.speechSynthesis;
    this.Utterance = host.SpeechSynthesisUtterance;
    this.supported = !!(this.synth && this.Utterance);
    this.onChange = onChange;
    this.active = null;
    this.error = "";
    this.quietUntil = 0;
    this.interruption = [];
  }

  get speaking() { return !!this.active?.started; }

  stop(error = "", interrupted = false) {
    const turn = this.active;
    this.active = null;
    this.error = error;
    this.interruption = [];
    if (turn) {
      clearTimeout(turn.timer);
      this.synth.removeEventListener("voiceschanged", turn.load);
      if (turn.utterance) {
        // A cancel can deliver onend or onerror even after a new turn starts.
        turn.utterance.onstart = turn.utterance.onend = turn.utterance.onerror = null;
        if (turn.started && !interrupted) this.quietUntil = performance.now() + 240;
        if (!turn.ended) this.synth.cancel();
      }
    }
    this.onChange();
  }

  play(reply) {
    this.stop();
    if (!this.supported) return this.stop("Voice playback unavailable");
    const turn = this.active = {};
    const finish = error => {
      if (this.active === turn) this.stop(error);
    };
    const retry = "Playback failed. Try Replay.";
    turn.load = () => {
      if (this.active !== turn || turn.utterance) return;
      try {
        const voice = localVoice(this.synth.getVoices(), reply.lang);
        if (!voice) return; // Voice lists can arrive asynchronously.
        clearTimeout(turn.timer);
        const u = turn.utterance = new this.Utterance(reply.text);
        u.voice = voice;
        u.lang = voice.lang;
        u.onstart = () => {
          if (this.active !== turn) return;
          turn.started = true;
          clearTimeout(turn.timer);
          turn.timer = setTimeout(() => finish(retry), 10000 + reply.text.length * 400);
          this.onChange();
        };
        u.onend = () => { turn.ended = true; finish(""); };
        u.onerror = () => finish(retry);
        turn.timer = setTimeout(() => finish(retry), 5000);
        this.synth.speak(u);
      } catch {
        finish(retry);
      }
    };
    const language = reply.lang === "zh-CN" ? "Mandarin" : "English";
    turn.timer = setTimeout(() => finish("Install a local " + language + " voice"), 2000);
    this.synth.addEventListener("voiceschanged", turn.load);
    this.onChange();
    turn.load();
  }

  // Never feed output straight into the ordinary microphone detector. Only
  // sustained foreground speech on an echo-cancelled track can interrupt.
  // Keep its onset so the first syllable is present in the next question.
  filterMic(frame, seconds, rms, noise, echoCancelled) {
    if (!this.active) return performance.now() < this.quietUntil ? [] : [frame];
    if ((this.speaking && !echoCancelled) || rms < Math.max(0.035, noise * 5)) {
      this.interruption = [];
      return [];
    }
    this.interruption.push(frame);
    if (this.interruption.length * seconds < 0.18) return [];
    const onset = this.interruption;
    this.stop("", true);
    return onset;
  }
}

if (typeof module !== "undefined") module.exports = {ReplyVoice, localVoice};
