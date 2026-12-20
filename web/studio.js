"use strict";

window.studio = (() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const newPeople = () => ["A", "B", "C"].map((id, slot) => ({
    id, slot, notes: [], draft: {save: "", ask: ""}, embedding: null
  }));
  const name = person => t("说话人 ", "Speaker ") + person.id;
  const suggestions = () => [
    t("我开车习惯空调 21 度，导航避开高速。", "I set the cabin to 21 °C and avoid highways."),
    t("我开车习惯空调 23 度，导航优先走高速。", "I set the cabin to 23 °C and prefer highways."),
    t("我开车习惯空调 22 度，打开座椅通风。", "I set the cabin to 22 °C and turn on seat ventilation.")
  ];
  let people = newPeople(), slot = 0, mode = "save", recording, blocked = false;
  let reply = "", matched = null, busy = false, session = live && crypto.randomUUID();
  const input = $("#input");
  const person = () => people[slot];
  const meter = Array.from({length: 29}, () => element("i", ""));
  $("#meter").replaceChildren(...meter);
  const feedback = text => { $("#feedback").textContent = text; };
  const status = text => { $("#status").textContent = text; };
  const setReply = text => {
    window.speechSynthesis?.cancel();
    reply = text;
    $("#read").hidden = !text || !window.speechSynthesis;
  };

  function controls() {
    const waiting = Boolean(recording);
    for (const el of $$("#sandbox button, #sandbox textarea, #dictate")) el.disabled = waiting || busy;
    $("#dictate").disabled ||= !SR;
    $("#stop").hidden = !recording?.started;
    $("#cancel").hidden = !waiting;
    $("#stop").disabled = $("#cancel").disabled = false;
    $("#enroll").hidden = $("#identify").hidden = waiting;
    $("#identify").disabled ||= !people.some(p => p.embedding);
    for (const el of [$("#send"), $("#example"), input, $("#enroll")]) el.disabled ||= blocked;
    $("#transfer").hidden = !person().notes.length || live || blocked || mode !== "ask" || !!reply;
  }

  function render() {
    $("#scope").textContent = live ?
      t("本机 EverOS 1.8.0 · 提交的文字在本机按人写入和检索。正常关闭服务后清除临时数据。", "Local EverOS 1.8.0 · Submitted text is stored and searched by speaker until normal server shutdown.") :
      t("选择 A 写下一条偏好，换 B 写另一条，再分别提问。文字按人保存在本页，刷新即清空。", "Save a preference for A and another for B. Ask both the same question. Notes stay in this page until reload.");
    $$("[data-person]").forEach((b, i) => {
      b.textContent = people[i].id + (people[i].embedding ? t(" · 已录入", " · Enrolled") : "");
      pressed(b, slot === i && !blocked);
    });
    $("#modeLabel").textContent = live ? t("本机 EverOS · 实时", "Local EverOS · Live") : t("浏览器内 · 关键词检索", "In browser · Keyword search");
    $("#personalId").textContent = blocked ? t("未匹配", "No match") :
      name(person()) + (matched ? t(" · 声纹", " · Voice") : t(" · 手选", " · Manual"));
    $("#enroll").textContent = (person().embedding ? t("重录 ", "Re-enroll ") : t("录入声纹 ", "Enroll ")) + person().id;
    const saving = mode === "save";
    pressed($("#save"), saving);
    pressed($("#ask"), !saving);
    $("#prompt").textContent = saving ? t("要记住什么？", "What should be remembered?") : t("想查哪条记忆？", "What would you like to find?");
    const example = saving ? suggestions()[slot] : t("我习惯的空调温度是多少？", "What cabin temperature do I prefer?");
    $("#example").textContent = t("填入示例 · ", "Use example · ") + example;
    $("#example").onclick = () => { input.value = person().draft[mode] = example; input.focus(); };
    input.placeholder = saving ? t("输入原话，或选择下方示例", "Type a note or use the example") : t("用原话中的关键词提问", "Ask with a keyword from the note");
    input.value = blocked ? "" : person().draft[mode];
    $("#send").textContent = blocked ? t("请先选择说话人", "Select a speaker first") :
      (saving ? t("为 " + person().id + " 记住", "Remember for " + person().id) : t("查找 " + person().id + " 的记忆", "Recall for " + person().id));
    $("#tip").textContent = live ?
      t("服务器将原话作为摘要，用关键词检索。清空本次体验会切换到新会话，旧记录保留至正常关闭服务。", "The server indexes verbatim summaries. Clearing starts a fresh session. Old records remain until normal shutdown.") :
      t("试用页不连接 EverOS。也可以先录入两个人的声纹，再点「识别说话人」，核对匹配和文字后提交。", "This page is offline from EverOS. Enroll two speakers, select Match voice, then check the speaker and text before submitting.");
    if (!recording) status(blocked ? t("请重新识别或手动选择。", "Try again or select a person.") :
      matched ? name(person()) + t(" · 声纹相似度 ", " · Similarity ") + matched.score.toFixed(3) :
      t("想试声音？录入时自然说 3 到 5 秒。也可以直接手选说话人，用文字体验。", "Speak for 3–5 seconds to enroll, or select a speaker and use text only."));
    if (!SR) {
      $("#dictate").closest("label").hidden = true;
      $(".dim").textContent = t("此浏览器没有语音转写。请征得录音同意，匹配后手动输入原话。声纹匹配不能用于身份验证。", "Dictation unavailable. Ask for consent and type the words after matching. Voice matching is not authentication.");
    }
    controls();
  }

  function select(index, nextMode, decision = null) {
    slot = index;
    mode = nextMode;
    matched = decision;
    blocked = false;
    feedback("");
    setReply("");
    render();
  }

  function release(r) {
    clearTimeout(r.timer);
    cancelAnimationFrame(r.raf);
    if (r.recorder?.state === "recording") r.recorder.stop();
    r.stream?.getTracks().forEach(track => track.stop());
    meter.forEach(bar => bar.style.height = "");
    try { r.asr?.abort(); } catch {}
    r.ctx?.close().catch(() => {});
  }
  function cancel() {
    window.speechSynthesis?.cancel();
    const r = recording;
    if (!r) return;
    recording = null;
    release(r);
    render();
  }
  function failed(r, message) {
    if (r !== recording) return;
    cancel();
    status(message);
  }
  function dictation(r) {
    if (!SR || !$("#dictate").checked) return;
    try {
      const speech = r.asr = new SR();
      speech.lang = t("zh-CN", "en-US");
      speech.continuous = true;
      speech.interimResults = true;
      speech.onresult = e => {
        if (recording === r) r.text = Array.from(e.results, row => row[0]?.transcript || "").join(" ").trim();
      };
      r.ended = new Promise(resolve => { speech.onend = resolve; speech.onerror = resolve; });
      speech.start();
    } catch { r.ended = null; }
  }

  async function record(enroll) {
    if (recording || busy) return;
    const r = recording = {enroll, chunks: [], text: ""};
    matched = null;
    blocked = !enroll;
    feedback("");
    setReply("");
    render();
    status(t("等待麦克风权限…", "Waiting for microphone access…"));
    try {
      r.ctx = new AudioContext();
      await r.ctx.resume();
      if (r !== recording) return;
      const stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, channelCount: 1}});
      if (recording !== r) { stream.getTracks().forEach(track => track.stop()); return; }
      r.stream = stream;
      const analyser = r.ctx.createAnalyser();
      analyser.fftSize = 256;
      r.ctx.createMediaStreamSource(stream).connect(analyser);
      const bytes = new Uint8Array(analyser.frequencyBinCount);
      function tick() {
        if (recording !== r || !r.started) return;
        analyser.getByteFrequencyData(bytes);
        meter.forEach((bar, i) => { bar.style.height = (4 + bytes[i] / 255 * 45) + "px"; });
        r.raf = requestAnimationFrame(tick);
      }
      r.recorder = new MediaRecorder(stream);
      r.recorder.ondataavailable = e => { if (e.data.size) r.chunks.push(e.data); };
      r.stopped = new Promise(resolve => { r.recorder.onstop = resolve; });
      r.recorder.onerror = () => failed(r, t("录音中断，请重试。", "Recording interrupted. Try again."));
      r.recorder.start();
      r.started = true;
      dictation(r);
      controls();
      tick();
      status(t("正在录音。请连续说一句话，完成后点击结束。8 秒后自动停止。", "Recording. Say a sentence and finish, or wait for the 8-second limit."));
      r.timer = setTimeout(finish, 8000);
    } catch {
      failed(r, t("无法录音。请检查浏览器的麦克风权限，或手动选择说话人输入文字。", "Microphone unavailable. Check permission or select a speaker and type."));
    }
  }
  async function finish() {
    const r = recording;
    if (!r?.started) return;
    r.started = false;
    clearTimeout(r.timer);
    controls();
    status(t("分析录音中…", "Analyzing recording…"));
    try {
      try { r.asr?.stop(); } catch {}
      r.recorder.stop();
      r.stream.getTracks().forEach(track => track.stop());
      await Promise.all([r.stopped, Promise.race([r.ended, new Promise(done => setTimeout(done, 900))])]);
      if (r !== recording) return;
      const buffer = await r.ctx.decodeAudioData(await new Blob(r.chunks).arrayBuffer());
      if (r !== recording) return;
      const vp = VoiceprintEngine.extractVoiceprint(buffer.getChannelData(0), buffer.sampleRate);
      if (!vp.ok || vp.activeSeconds < 1 || !vp.pitchHz) {
        return failed(r, t("没有足够的清晰人声。请靠近麦克风说满 3 秒。", "Too little speech. Speak clearly for at least 3 seconds."));
      }
      const profiles = people.filter(p => p.embedding && (!r.enroll || p !== person()));
      const decision = SpeakerMemory.match(vp.embedding, profiles);
      if (r.enroll && decision.rows[0]?.score >= 0.955) {
        return failed(r, t("与已有声纹过于接近，未覆盖记录。请换人重试。", "Too close to an existing voice. Enrollment skipped."));
      }
      if (!r.enroll && !decision.matched) {
        return failed(r, t("匹配不确定，未读写记忆。请重新识别或手动选择。", "Uncertain match. No memory read or written. Retry or select manually."));
      }
      release(r);
      recording = null;
      if (r.enroll) person().embedding = vp.embedding;
      select(r.enroll ? slot : decision.matched.slot, mode, r.enroll ? null : decision.matched);
      if (r.enroll) status(name(person()) + t(" 已录入。下次点击「识别说话人」。", " enrolled. Use Match voice next."));
      if (r.text) input.value = person().draft[mode] = r.text.slice(0, 300);
      feedback(r.text ? t("请核对转写和说话人，再提交。", "Check the transcript and speaker before submitting.") :
        t("没有转写文字，请手动输入。", "No transcript. Type the words to submit."));
    } catch { failed(r, t("未能读取录音，请重试或输入文字。", "Could not read audio. Retry or type.")); }
  }

  // Only the local --serve page enables this transport. No Cloud credentials.
  async function request(operation, body) {
    const response = await fetch("/api/v2/memory/" + operation, {
      method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({app_id: "voiceprint_trial", project_id: "default", ...body}),
      signal: AbortSignal.timeout(16000)
    });
    const result = await response.json();
    if (response.status !== 200 || result.error || !result.data) throw Error("Request failed");
    return result.data;
  }
  async function localTurn(who, text, save) {
    const user_id = session + "_" + who.id;
    if (save) {
      const session_id = user_id + "_" + Date.now();
      const receipt = await request("add", {session_id, async_mode: false, messages: [
        {sender_id: user_id, sender_name: who.id, role: "user", content: text, timestamp: Date.now()}
      ]});
      if (receipt.message_count !== 1 || !["extracted", "accumulated"].includes(receipt.status)) throw Error("No receipt");
      if (receipt.status !== "extracted" && (await request("flush", {session_id})).status !== "extracted") throw Error("No extraction");
      feedback(t("已提取，正在确认索引…", "Extracted. Checking the index…"));
      for (let i = 0; i < 15; i++) {
        await new Promise(done => setTimeout(done, 320));
        const check = await request("search", {user_id, query: text, top_k: 5, method: "keyword", include_profile: false});
        if (check.episodes.some(hit => SpeakerMemory.owned(hit, user_id) && hit.session_id === session_id)) return true;
      }
      return false;
    }
    const data = await request("search", {user_id, query: text, top_k: 1, method: "keyword", include_profile: false});
    const hit = data.episodes[0];
    if (!hit) return null;
    if (!SpeakerMemory.owned(hit, user_id) || hit.app_id !== "voiceprint_trial" || hit.project_id !== "default") throw Error("Scope mismatch");
    return hit.summary;
  }

  $("#turn").onsubmit = async e => {
    e.preventDefault();
    const text = input.value.trim().replace(/\s+/g, " ");
    if (busy || blocked || recording || !text) return;
    busy = true;
    controls();
    setReply("");
    const who = person(), save = mode === "save";
    try {
      feedback(t("处理中…", "Working…"));
      const hit = live ? await localTurn(who, text, save) : save ? null : SpeakerMemory.lookup(who.notes, text);
      if (save) {
        who.notes.push(text);
        who.draft.save = "";
        mode = "ask";
        render();
        feedback(name(who) + t(" 已记住「", " saved “") + text + t("」", "”") +
          (live ? hit ? t(" · EverOS 已确认可检索", " · Indexed by EverOS") :
            t(" · 已提取，暂未在索引中查到，请稍后再试。", " · Extracted but not yet found. Retry the search shortly.") : ""));
      } else {
        setReply(hit || "");
        feedback(hit ? name(who) + " · “" + hit + "”" : t("没有找到相关记忆。试试原话中的关键词。", "No match. Try a keyword from the saved note."));
      }
    } catch {
      feedback(t("EverOS 未确认操作。请检查本机服务，再次查询后再决定是否重试写入。", "EverOS did not confirm this operation. Check the server and search before retrying a write."));
    } finally { busy = false; controls(); }
  };
  input.oninput = () => { if (!blocked) person().draft[mode] = input.value; };
  $$("[data-person]").forEach(b => b.onclick = () => select(Number(b.dataset.person), mode));
  for (const action of ["save", "ask"]) $("#" + action).onclick = () => {
    if (blocked) { mode = action; render(); }
    else select(slot, action, matched);
  };
  $("#enroll").onclick = () => record(true);
  $("#identify").onclick = () => record(false);
  $("#stop").onclick = finish;
  $("#cancel").onclick = cancel;
  $("#clear").onclick = () => {
    people = newPeople();
    if (live) session = crypto.randomUUID();
    try { sessionStorage.removeItem("everos.roomCarry"); } catch {}
    $("#dictate").checked = false;
    select(0, "save");
    status(t("已清空本页的声纹和记忆。", "This page’s voices and notes were cleared."));
  };
  $("#transfer").onclick = () => {
    const who = person();
    try {
      sessionStorage.setItem("everos.roomCarry", JSON.stringify({id: who.id, name: name(who), text: who.notes.at(-1), ts: Date.now()}));
      location.href = "web/devices.html?carry=1";
    } catch { feedback(t("当前浏览器无法传递这条文字。", "Storage unavailable. Cannot transfer this note.")); }
  };
  $("#read").onclick = () => {
    const voice = speechSynthesis.getVoices().find(v => v.localService && v.lang.startsWith(/[\u3400-\u9fff]/.test(reply) ? "zh" : "en"));
    if (!voice) return feedback(reply + t("（未找到本机语音）", " (Local voice unavailable)"));
    const line = new SpeechSynthesisUtterance(reply);
    line.voice = voice;
    line.lang = voice.lang;
    speechSynthesis.cancel();
    speechSynthesis.speak(line);
  };
  window.addEventListener("pagehide", cancel);
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancel(); });
  return {render, cancel};
})();
