"use strict";

// Procedural first-person (egocentric) AR smart-glasses video player for EverOS
// Smart Glasses multimodal memory demo. Renders a moody, perspective-accurate
// underground parking garage POV video feed at 60fps with zero external media
// dependencies, real-time computer-vision OCR lock on B2-18 + East Elevator,
// keyframe capture pulse, and optional local user video/image playback.
(function (root) {
  const {sin, cos, PI} = Math;

  function createPovPlayer(canvas, els = {}) {
    const ctx = canvas.getContext("2d");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let progress = 1.0; // 0..0.38 approach (09:14), 0.38..0.72 capture (09:16), 0.72..1.0 recall (14:30)
    let playing = false;
    let raf = 0, lastNow = 0, playDuration = 5.4;
    let levelLabel = "B2", bayLabel = "18", east = true, english = false;
    let onProgress = null, onEnd = null;
    let customUrl = null, customKind = null;

    function syncSize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = canvas.clientWidth || 268;
      const ch = canvas.clientHeight || 152;
      const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      return {w, h, dpr};
    }

    function drawFrame(p, now = performance.now()) {
      const {w, h, dpr} = syncSize();
      ctx.clearRect(0, 0, w, h);

      // Phase mapping:
      //   p in [0.00, 0.36): 09:14 driving/gliding down underground parking aisle
      //   p in [0.36, 0.74): 09:16 arriving at bay B2-18, optical CV locks on pillar + elevator sign
      //   p in [0.74, 1.00]: 14:30 recalled evidence keyframe frozen & highlighted
      const isApproach = p < 0.36;
      const isCapture = p >= 0.36 && p < 0.74;
      const isRecall = p >= 0.74;

      // Subtle camera motion: smooth forward glide during approach, steady lock during capture/recall
      const travel = isApproach ? p / 0.36 : 1.0;
      const settle = isCapture ? Math.min(1, (p - 0.36) / 0.16) : (isRecall ? 1 : 0);
      const bob = playing && !reduced.matches ? sin(now * 0.006) * (isApproach ? 2.4 : 0.6) * dpr : 0;
      const sway = playing && !reduced.matches ? cos(now * 0.0032) * (isApproach ? 3.0 : 0.8) * dpr : 0;

      const vx = w * (0.48 + 0.04 * (1 - travel)) + sway;
      const vy = h * 0.48 + bob;

      // 1. Deep architectural concrete garage ambient backdrop
      const bg = ctx.createRadialGradient(vx, vy, h * 0.04, vx, vy, w * 0.78);
      bg.addColorStop(0, "#151923");
      bg.addColorStop(0.55, "#0a0c11");
      bg.addColorStop(1, "#050608");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Floor & ceiling perspective planes
      ctx.fillStyle = "rgba(18,21,28,.85)";
      ctx.beginPath();
      ctx.moveTo(0, h); ctx.lineTo(vx, vy); ctx.lineTo(w, h); ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(195,198,205,.12)";
      ctx.lineWidth = 1 * dpr;
      for (const [x1, y1] of [[0, 0], [w, 0], [0, h], [w, h]]) {
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      // 2. Streaming concrete ceiling ribs & cool LED light strips + floor bay lines
      const scroll = isApproach ? (travel * 2.8) % 1 : 0.32;
      for (let i = 0; i < 6; i++) {
        const z = 0.16 + ((i + (1 - scroll)) / 6) * 0.84; // 0 = far, 1 = near
        const k = z * z;
        const left = vx - vx * k * 1.12;
        const right = vx + (w - vx) * k * 1.12;
        const ceilY = vy - vy * k * 1.06;
        const floorY = vy + (h - vy) * k * 1.08;

        // Ceiling structural beam
        ctx.strokeStyle = `rgba(175,184,198,${(0.06 + 0.14 * k).toFixed(3)})`;
        ctx.lineWidth = (0.8 + 1.1 * k) * dpr;
        ctx.beginPath();
        ctx.moveTo(left, ceilY);
        ctx.lineTo(right, ceilY);
        ctx.stroke();

        // Recessed cool LED strip along ceiling center
        const stripW = (right - left) * 0.24;
        ctx.fillStyle = `rgba(218,226,240,${(0.14 + 0.34 * k).toFixed(3)})`;
        ctx.fillRect(vx - stripW / 2, ceilY + 2 * dpr * k, stripW, Math.max(1.2 * dpr, 2.6 * dpr * k));

        // Parking stall floor divider lines
        ctx.strokeStyle = `rgba(195,198,205,${(0.05 + 0.16 * k).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, 1.3 * k) * dpr;
        ctx.beginPath();
        ctx.moveTo(left + (right - left) * 0.18, floorY);
        ctx.lineTo(left + (right - left) * 0.32, floorY);
        ctx.moveTo(right - (right - left) * 0.32, floorY);
        ctx.lineTo(right - (right - left) * 0.18, floorY);
        ctx.stroke();
      }

      // 3. Target concrete pillar (B2 · 18) & illuminated overhead Elevator Sign approaching camera!
      const pillarScale = isApproach ? 0.42 + 0.58 * travel : 1.0;
      const px = w * (0.26 + 0.06 * (1 - pillarScale)) + sway * 0.7;
      const pw = 46 * dpr * pillarScale;
      const pTop = vy - 62 * dpr * pillarScale;
      const pBot = vy + 68 * dpr * pillarScale;

      // Pillar concrete body with subtle specular edge
      const pGrad = ctx.createLinearGradient(px - pw / 2, 0, px + pw / 2, 0);
      pGrad.addColorStop(0, "#1d222c");
      pGrad.addColorStop(0.55, "#2b313e");
      pGrad.addColorStop(1, "#14171f");
      ctx.fillStyle = pGrad;
      ctx.fillRect(px - pw / 2, pTop, pw, pBot - pTop);
      ctx.strokeStyle = "rgba(255,255,255,.12)";
      ctx.lineWidth = 1 * dpr;
      ctx.strokeRect(px - pw / 2, pTop, pw, pBot - pTop);

      // Painted golden-ochre garage band + crisp bay number on pillar
      const bandY = vy - 18 * dpr * pillarScale;
      const bandH = 34 * dpr * pillarScale;
      ctx.fillStyle = "rgba(230,209,171,.16)";
      ctx.fillRect(px - pw / 2, bandY, pw, bandH);
      ctx.fillStyle = "#faedd6";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `650 ${Math.max(8, Math.round(11 * pillarScale)) * dpr}px ui-monospace, SFMono-Regular, monospace`;
      ctx.fillText(levelLabel, px, bandY + bandH * 0.34);
      ctx.font = `700 ${Math.max(9, Math.round(13.5 * pillarScale)) * dpr}px ui-monospace, SFMono-Regular, monospace`;
      ctx.fillText(bayLabel, px, bandY + bandH * 0.74);

      // Illuminated overhead Elevator Wayfinding Sign (East / West)
      const signW = 92 * dpr * pillarScale;
      const signH = 22 * dpr * pillarScale;
      const signX = w * (east ? 0.70 : 0.68) - signW / 2 + sway * 0.6;
      const signY = vy - 46 * dpr * pillarScale;
      ctx.fillStyle = "rgba(12,15,21,.92)";
      ctx.beginPath();
      ctx.roundRect(signX, signY, signW, signH, 3 * dpr);
      ctx.fill();
      ctx.strokeStyle = isApproach ? "rgba(195,198,205,.35)" : "rgba(230,209,171,.78)";
      ctx.lineWidth = 1 * dpr;
      ctx.stroke();
      ctx.fillStyle = isApproach ? "#d6dae2" : "#faedd6";
      ctx.font = `600 ${Math.max(7, Math.round(8.8 * pillarScale)) * dpr}px ui-monospace, SFMono-Regular, monospace`;
      const signTxt = east
        ? (english ? "EAST ELEV →" : "东侧电梯 →")
        : (english ? "← WEST ELEV" : "← 西侧电梯");
      ctx.fillText(signTxt, signX + signW / 2, signY + signH * 0.54);

      // 4. Computer Vision OCR Detection Reticles (lock sharply at 09:16 capture & 14:30 recall!)
      const lockAlpha = isApproach ? Math.max(0, (travel - 0.65) / 0.35) * 0.45 : (0.75 + 0.25 * settle);
      if (lockAlpha > 0.02) {
        const pad = (5 - 2 * settle) * dpr;
        drawBrackets(ctx, px - pw / 2 - pad, bandY - pad, pw + pad * 2, bandH + pad * 2, 7 * dpr,
          `rgba(250,237,214,${lockAlpha.toFixed(2)})`, 1.4 * dpr);
        drawBrackets(ctx, signX - pad, signY - pad, signW + pad * 2, signH + pad * 2, 6 * dpr,
          `rgba(230,209,171,${(lockAlpha * 0.92).toFixed(2)})`, 1.2 * dpr);

        // Delicate OCR telemetry label below pillar box
        ctx.fillStyle = `rgba(250,237,214,${lockAlpha.toFixed(2)})`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = `500 ${7.8 * dpr}px ui-monospace, SFMono-Regular, monospace`;
        ctx.fillText(`OCR ${levelLabel}·${bayLabel} 0.98`, px - pw / 2 - pad, bandY + bandH + pad + 3 * dpr);
      }

      // Gentle golden shutter capture pulse right around p = 0.44
      if (isCapture && p < 0.52) {
        const flash = Math.max(0, 1 - Math.abs(p - 0.42) / 0.08);
        if (flash > 0.01) {
          ctx.fillStyle = `rgba(250,237,214,${(flash * 0.16).toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
        }
      }

      // 5. Subtle AR Glasses Optical HUD Vignette & Corner Telemetry
      const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.34, w / 2, h / 2, w * 0.62);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(3,4,6,.56)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Subtle scanline hairline during live playback
      if (playing && !reduced.matches) {
        const sy = ((now * 0.07) % h);
        ctx.fillStyle = "rgba(230,209,171,.08)";
        ctx.fillRect(0, sy, w, 1.5 * dpr);
      }

      // Top-left live optical feed badge & top-right timestamp
      const padX = 9 * dpr, padY = 8 * dpr;
      ctx.fillStyle = isCapture ? "#e59d84" : "#e6d1ab";
      ctx.beginPath();
      ctx.arc(padX + 3 * dpr, padY + 4 * dpr, 2.6 * dpr, 0, PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(243,240,233,.88)";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = `600 ${8.2 * dpr}px ui-monospace, SFMono-Regular, monospace`;
      const modeTag = isRecall
        ? (english ? "RECALLED FRAME" : "召回关键帧")
        : isCapture
          ? (english ? "KEYFRAME → EVEROS" : "关键帧 → EVEROS")
          : (english ? "POV CAM · 30FPS" : "第一视角 · 30FPS");
      ctx.fillText(modeTag, padX + 9 * dpr, padY + 4.5 * dpr);

      // Dynamic timestamp inside POV camera feed
      ctx.fillStyle = "rgba(195,198,205,.72)";
      ctx.textAlign = "right";
      const secs = isApproach ? Math.round(travel * 18) : (isCapture ? Math.round((p - 0.36) * 24) : 14);
      const clock = isApproach
        ? `09:14:${String(secs).padStart(2, "0")}`
        : `09:16:${String(10 + secs).padStart(2, "0")}`;
      ctx.fillText(clock, w - padX, padY + 4.5 * dpr);

      // Bottom-left micro progress scrubber inside monitor
      const barY = h - 7 * dpr;
      ctx.fillStyle = "rgba(255,255,255,.12)";
      ctx.fillRect(padX, barY, w - padX * 2, 1.8 * dpr);
      ctx.fillStyle = "#e6d1ab";
      ctx.fillRect(padX, barY, (w - padX * 2) * Math.max(0.03, Math.min(1, p)), 1.8 * dpr);
    }

    function drawBrackets(c, x, y, w, h, len, color, lw) {
      c.strokeStyle = color;
      c.lineWidth = lw;
      c.beginPath();
      c.moveTo(x, y + len); c.lineTo(x, y); c.lineTo(x + len, y);
      c.moveTo(x + w - len, y); c.lineTo(x + w, y); c.lineTo(x + w, y + len);
      c.moveTo(x, y + h - len); c.lineTo(x, y + h); c.lineTo(x + len, y + h);
      c.moveTo(x + w - len, y + h); c.lineTo(x + w, y + h); c.lineTo(x + w, y + h - len);
      c.stroke();
    }

    function tick(now) {
      if (!playing) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastNow) / 1000 || 0.016);
      lastNow = now;
      progress = Math.min(1, progress + dt / playDuration);
      drawFrame(progress, now);
      onProgress?.(progress);
      if (progress >= 1) {
        playing = false;
        cancelAnimationFrame(raf);
        raf = 0;
        onEnd?.();
      }
    }

    function stop() {
      playing = false;
      cancelAnimationFrame(raf);
      raf = 0;
    }

    function play(cbProgress, cbEnd, durationSec = 5.4) {
      stop();
      playDuration = durationSec || 5.4;
      onProgress = cbProgress;
      onEnd = cbEnd;
      if (customUrl && customKind === "video" && els.video) {
        els.video.currentTime = 0;
        els.video.play().catch(() => {});
        return;
      }
      if (reduced.matches) {
        progress = 1;
        drawFrame(1);
        onProgress?.(1);
        onEnd?.();
        return;
      }
      progress = 0;
      playing = true;
      lastNow = performance.now();
      raf = requestAnimationFrame(tick);
    }

    function seek(p) {
      stop();
      progress = Math.max(0, Math.min(1, p));
      if (!customUrl) drawFrame(progress);
    }

    function setMeta({level, bay, isEast, isEnglish}) {
      if (level) levelLabel = level;
      if (bay) bayLabel = bay;
      if (isEast != null) east = Boolean(isEast);
      if (isEnglish != null) english = Boolean(isEnglish);
      if (!customUrl && !playing) drawFrame(progress);
    }

    function setCustomMedia(url, kind) {
      stop();
      customUrl = url || null;
      customKind = kind || null;
      if (els.video) {
        els.video.hidden = !(customUrl && customKind === "video");
        if (customUrl && customKind === "video") {
          els.video.src = customUrl;
          els.video.play().catch(() => {});
        } else {
          els.video.pause();
          els.video.removeAttribute("src");
        }
      }
      if (els.img) {
        els.img.hidden = !(customUrl && customKind === "image");
        if (customUrl && customKind === "image") els.img.src = customUrl;
        else els.img.removeAttribute("src");
      }
      canvas.hidden = Boolean(customUrl);
      if (!customUrl) drawFrame(progress);
    }

    new ResizeObserver(() => {
      if (!customUrl && canvas.clientWidth) drawFrame(progress);
    }).observe(canvas);

    return {
      play,
      stop,
      seek,
      setMeta,
      setCustomMedia,
      get playing() { return playing; },
      get progress() { return progress; },
    };
  }

  const api = {createPovPlayer};
  if (typeof module === "object") module.exports = api;
  else root.PovVideo = api;
})(globalThis);
