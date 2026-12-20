"use strict";

// Shared decision rules for the synthetic replay and the microphone.
(function (root) {
  const engine = typeof module === "object" ? require("./voice-engine.js") : root.VoiceprintEngine;
  const threshold = 0.90, margin = 0.045;
  const match = (embedding, profiles) => engine.matchSpeakers(embedding, profiles, threshold, margin);

  function replay(samples, traces, scene, clip) {
    const profiles = samples.filter(s => s.reference).map((s, slot) => ({
      id: String(slot + 1).padStart(3, "0"), slot, embedding: s.reference.embedding
    }));
    const decision = match(samples[clip][scene].embedding, profiles);
    if (!decision.matched) return {decision};
    // Route by the winner, never by the clip selected in the player.
    const {id, slot} = decision.matched;
    const trace = traces[scene][id];
    const note = samples[slot][scene + "Note"];
    const writer = match(note.embedding, profiles).matched;
    const message = trace.add.request.messages[0];
    const hit = trace.search.response.data.episodes[0];
    if (writer?.id !== id || message.sender_id !== id || trace.search.request.user_id !== id ||
        !owned(hit, id) || hit.summary !== message.content || trace.search.response.data.episodes.length !== 1 ||
        trace.add.response.data.status !== "accumulated" || trace.flush.response.data.status !== "extracted" ||
        trace.search.request.app_id !== hit.app_id || trace.search.request.project_id !== hit.project_id ||
        trace.add.request.session_id !== hit.session_id || trace.flush.request.session_id !== hit.session_id ||
        ![trace.add, trace.flush, trace.search].every(t => t.ok && t.status_code === 200)) {
      throw new Error("Invalid replay evidence");
    }
    return {decision, trace, message, hit, note};
  }

  function owned(hit, id) {
    return hit?.user_id === id && hit.sender_ids?.length === 1 && hit.sender_ids[0] === id;
  }

  function number(text) {
    const parts = text.split("十");
    const digit = s => "零一二三四五六七八九".indexOf(s);
    return parts.length === 2 ? (digit(parts[0]) || 1) * 10 + digit(parts[1]) : digit(parts[0]);
  }

  // Format the hit itself. Unknown text stays verbatim.
  function describe(text) {
    const cabin = text.match(/^记住我的驾驶设置，空调([一二三四五六七八九十]+)度，(.+?)，(.+?)。$/);
    if (cabin) {
      const degrees = number(cabin[1]);
      if (degrees > 0) return {title: degrees + " °C", detail: cabin[2] + " · " + cabin[3], degrees};
    }
    const spot = text.match(/^记住我的车位，地下(.)层，(.+?)号，靠近(.)侧电梯。$/);
    if (spot) {
      const floor = number(spot[1]), bay = number(spot[2]);
      return {title: "B" + floor + " · " + bay, detail: "地下" + spot[1] + "层 · " + spot[3] + "侧电梯",
        floor, bay, east: spot[3] === "东"};
    }
    const slide = text.match(/^记住我的评审文稿，停在第(.)页，下次(.+)。$/);
    if (slide) {
      const page = number(slide[1]);
      return {title: "第 " + page + " 页", page, detail: slide[2] + "。"};
    }
    const bench = text.match(/^我的样件放在([左右])侧交接区，(.+)。$/);
    if (bench) return {title: bench[1] + "侧交接区", detail: bench[2] + "。", zone: bench[1] === "左" ? 0 : 2};
    const task = text.match(/^我负责跟进(.+?)，(.+)。$/);
    if (task) return {title: "跟进 " + task[1].replace("安卓十四", "Android 14 ").replace("安卓", "Android "), detail: task[2] + "。"};
    return {title: text, detail: ""};
  }

  // Browser-only lexical retrieval. No generated answers or pretend API responses.
  const topics = [
    /驾驶设置|空调|温度|\b(car|cabin|temperature|driving|climate)\b/i,
    /导航|高速|路线|\b(highway|highways|route|directions)\b/i,
    /跟进|发布|灰度|崩溃|\b(release|rollout|crash|follow[ -]?up)\b/i,
    /咖啡|拿铁|美式|喝|饮料|\b(coffee|latte|americano|drink|tea)\b/i,
    /文稿|幻灯片|第.页|哪一页|哪页|\b(slide|deck|presentation)\b/i,
    /样件|交接区|机械臂|\b(part|handoff|tray)\b/i,
    /停车|车位|\b(park|parking|parked)\b/i,
  ];
  function terms(text) {
    const words = new Set();
    topics.forEach((regex, i) => { if (regex.test(text)) words.add("#" + i); });
    const stop = /^(i|a|the|did|do|am|it|is|in|of|to|for|like|my|what|where|who|when|how|you|me|remember|prefer|was|are|should|usually|please|have|can|on|want|about)$/;
    for (const word of text.toLowerCase().match(/[a-z0-9]+/g) || []) if (!stop.test(word)) words.add(word);
    for (const chunk of text.split(/[^\u3400-\u9fff]|还记得|记住|喜欢|平时|什么|哪里|一般|怎么|还是|上次|我的|帮我|我想|请问|我|你|的/)) {
      for (let i = 0; i < chunk.length - 1; i++) words.add(chunk.slice(i, i + 2));
    }
    return words;
  }
  function lookup(notes, query) {
    const keywords = terms(query);
    let best = 0, result = null;
    for (const note of notes) {
      const score = [...terms(note)].reduce((n, word) => n + (keywords.has(word) ? word.startsWith("#") ? 1 : 2 : 0), 0);
      if (score > 0 && score >= best) { best = score; result = note; }
    }
    return result;
  }
  const api = {replay, match, owned, describe, lookup, threshold, margin};
  if (typeof module === "object") module.exports = api;
  else root.SpeakerMemory = api;
})(globalThis);
