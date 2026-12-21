"use strict";

// Public, synthetic replies only. Never construct a media URL from a visitor’s words.
const AnswerVoice = (() => {
  const lines = [
    ["zh", "latte", "我喜欢喝热拿铁，不要加糖。", "我记得，你喜欢喝热拿铁，不加糖。"],
    ["zh", "coffee", "我一般喝冰美式，少冰。", "你喜欢喝冰美式，冰块少一点。"],
    ["zh", "tea", "我晚上只喝热乌龙茶。", "到了晚上，你只喝热乌龙茶。"],
    ["zh", "miss", null, "我没找到相关的记录。"],
    ["zh", "peanut", "我对花生过敏。", "你说过，你对花生过敏。"],
    ["zh", "tokyo", "我下周三飞东京出差。", "你下周三要飞东京出差。"],
    ["zh", "dark", "我偏好深色极简界面。", "你更喜欢深色、简洁的界面。"],
    ["zh", "cabin21", "我开车习惯空调 21 度，导航避开高速。", "你开车时习惯把空调设为二十一度，导航避开高速。"],
    ["zh", "cabin23", "我开车习惯空调 23 度，导航优先走高速。", "你开车时习惯把空调设为二十三度，导航优先走高速。"],
    ["zh", "cabin22", "我开车习惯空调 22 度，打开座椅通风。", "你开车时习惯把空调设为二十二度，打开座椅通风。"],
    ["en", "latte", "I like hot lattes without sugar.", "You like your latte hot, with no sugar."],
    ["en", "coffee", "I drink iced Americano with light ice.", "An iced Americano, with just a little ice."],
    ["en", "tea", "I only drink hot oolong tea at night.", "In the evening, you only drink hot oolong tea."],
    ["en", "miss", null, "I couldn't find that in your notes."],
    ["en", "peanut", "I am allergic to peanuts.", "You told me you're allergic to peanuts."],
    ["en", "tokyo", "I fly to Tokyo next Wednesday.", "You're flying to Tokyo next Wednesday for work."],
    ["en", "dark", "I prefer dark minimal interfaces.", "You prefer a clean, dark interface."],
    ["en", "cabin21", "I set the cabin to 21 °C and avoid highways.", "You set the cabin to twenty-one degrees and avoid highways."],
    ["en", "cabin23", "I set the cabin to 23 °C and prefer highways.", "You set the cabin to twenty-three degrees and prefer highways."],
    ["en", "cabin22", "I set the cabin to 22 °C and turn on seat ventilation.", "You set the cabin to twenty-two degrees and turn on seat ventilation."],
  ];
  const base = "https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/";

  function answer(note, lang) {
    const entry = lines.find(([locale, , source]) => locale === lang && source === note);
    if (!entry) return {text: note, url: null};
    return {text: entry[3], url: base + "reply-v1-" + lang + "-" + entry[1] + ".mp3"};
  }

  // GitHub's asset redirect uses application/octet-stream. WebKit needs an
  // explicit media type to decode the MP3 even when the filename ends in .mp3.
  function mp3(url) {
    const audio = new Audio();
    const source = document.createElement("source");
    source.type = "audio/mpeg";
    source.src = url;
    // A source element reports errors on itself. Include failures during preload.
    source.onerror = () => {
      audio.dataset.failed = "true";
      audio.dispatchEvent(new Event("error"));
    };
    audio.preload = "auto";
    audio.appendChild(source);
    return audio;
  }

  class Player {
    constructor(button) {
      this.button = button;
      this.clips = new Map();
      this.pending = Promise.resolve();
    }

    clip(url) {
      let audio = this.clips.get(url);
      if (!audio || audio.error || audio.dataset?.failed) {
        audio = mp3(url);
        this.clips.set(url, audio);
      }
      return audio;
    }

    warm(lang) {
      if (navigator.connection?.saveData) return;
      for (const [locale, key, note] of lines) {
        if (locale === lang && ["latte", "coffee", "tea"].includes(key)) this.clip(answer(note, lang).url);
      }
    }

    set(reply, lang, label) {
      this.stop();
      this.reply = reply;
      this.buffer = null;
      this.lang = lang;
      this.label = label;
      this.button.hidden = !reply;
      if (reply) this.resetLabel();
    }

    local(zh, en) { return this.lang === "en" ? en : zh; }

    resetLabel() {
      this.button.textContent = this.reply.url || this.ready || this.buffer ? this.label :
        this.local("本地合成 · 下载约 370 MB", "Local voice · ~370 MB download");
    }

    stop() { this.finish?.(); }

    async idle() {
      // A manual replay can start while a comparison is between two turns.
      while (this.finish) await this.pending;
    }

    play(explicit = false) {
      if (!this.reply || document.hidden || (!this.reply.url && !this.ready && !explicit)) return;
      this.stop();
      this.pending = new Promise(resolve => {
        let timer, release;
        const finish = (failed = false) => {
          if (this.finish !== finish) return;
          this.finish = null;
          clearTimeout(timer);
          release?.(failed);
          this.resetLabel();
          if (failed) {
            this.button.textContent = this.reply.url || this.ready ?
              this.local("播放失败 · 重试", "Playback failed · retry") :
              this.local("重试下载约 370 MB", "Retry ~370 MB download");
          }
          resolve();
        };
        this.finish = finish;
        const fail = () => finish(true);
        const watchdog = ms => {
          clearTimeout(timer);
          timer = setTimeout(fail, ms);
        };
        const playing = () => { this.button.textContent = this.local("停止", "Stop"); };
        this.button.textContent = this.local("加载中 · 取消", "Loading · cancel");
        try {
          if (this.reply.url) {
            const audio = this.clip(this.reply.url);
            release = failed => {
              audio.onended = audio.onerror = audio.onplaying = audio.onpause = audio.ontimeupdate = null;
              audio.pause();
              audio.currentTime = 0;
              if (failed) this.clips.delete(this.reply.url);
            };
            watchdog(12000);
            audio.onended = () => finish();
            // A system media control can pause a clip without firing ended.
            audio.onpause = () => {
              if (audio.paused && !audio.ended) finish();
            };
            audio.ontimeupdate = () => {
              if (!audio.paused && audio.currentTime > 0) watchdog(10000);
            };
            audio.onerror = fail;
            audio.onplaying = () => { playing(); watchdog(10000); };
            audio.play().catch(fail);
            return;
          }

          // The first local voice download requires a click on the labeled button.
          this.context ||= new AudioContext();
          const context = this.context;
          context.resume().catch(fail);
          const speak = () => {
            const node = context.createBufferSource();
            node.buffer = this.buffer;
            node.connect(context.destination);
            node.onended = () => finish();
            release = () => { node.onended = null; node.stop(); node.disconnect(); };
            playing();
            watchdog(5000 + node.buffer.duration * 1000);
            node.start();
          };
          if (this.buffer) return speak();
          const worker = this.worker ||= new Worker("web/voice-worker.js?v=1", {type: "module"});
          watchdog(180000);
          release = () => {
            worker.terminate();
            this.worker = null;
            this.ready = false;
          };
          worker.onerror = fail;
          worker.onmessage = ({data}) => {
            if (this.finish !== finish) return;
            if (data.failed) return fail();
            if (data.progress != null) {
              this.button.textContent = data.progress + this.local("% · 取消", "% · cancel");
            }
            if (data.ready) {
              this.ready = true;
              this.button.textContent = this.local("合成中 · 取消", "Synthesizing · cancel");
              watchdog(180000);
            }
            if (!data.chunks) return;
            worker.onmessage = worker.onerror = null;
            release = null;
            try {
              const size = data.chunks.reduce((n, c) => n + c.length, 0);
              this.buffer = context.createBuffer(1, size, 24000);
              let offset = 0;
              for (const chunk of data.chunks) {
                this.buffer.copyToChannel(chunk, 0, offset);
                offset += chunk.length;
              }
              speak();
            } catch { fail(); }
          };
          worker.postMessage(this.reply.text);
        } catch { fail(); }
      });
      return this.pending;
    }
  }

  return {answer, Player, lines, mp3};
})();
if (typeof module !== "undefined") module.exports = AnswerVoice;
