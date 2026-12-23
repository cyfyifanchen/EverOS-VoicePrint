"use strict";

// Photorealistic first-person (egocentric) AR smart-glasses video player for EverOS.
// Streams a real H.264 underground-garage POV MP4 (with instant WebP poster & offline fallback)
// and composites a frame-accurate 60fps Computer Vision HUD canvas (live SLAM landmarks,
// magnetic OCR brackets locked onto B2/18 + ELEVATOR sign, optical shutter capture pulse,
// and custom user video/photo overlay support).
(function (root) {
  const {sin, cos, PI} = Math;
  const MEDIA_BASE = "https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/";
  const DEFAULT_VIDEO = MEDIA_BASE + "glasses-pov-v1.mp4";
  const DEFAULT_POSTER = MEDIA_BASE + "glasses-pov-poster-v1.webp";
  const NATIVE_DURATION = 5.4;

  // Source-image normalized landmark boxes inside garage_b2_18 (1344x756)
  const BOX_PILLAR = {x1: 0.296, y1: 0.342, x2: 0.376, y2: 0.548};
  const BOX_SIGN = {x1: 0.618, y1: 0.174, x2: 0.895, y2: 0.308};
  const SLAM_PTS = [
    [0.215, 0.615], [0.302, 0.352], [0.370, 0.540], [0.478, 0.592],
    [0.542, 0.612], [0.625, 0.296], [0.878, 0.236], [0.760, 0.492],
    [0.340, 0.785], [0.695, 0.662], [0.185, 0.578], [0.818, 0.565],
  ];

  function smoothstep(a, b, x) {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  // Exact 1:1 mirror of the Python camera trajectory used to render glasses-pov-v1.mp4
  function cameraAt(p) {
    const sTurn = smoothstep(0.0, 0.42, p);
    const sLock = smoothstep(0.40, 0.72, p);
    const sHold = smoothstep(0.74, 1.0, p);

    const zoom = 1.46 - 0.43 * sTurn + 0.04 * sLock - 0.04 * sHold;
    const walkAmp = 1.0 - smoothstep(0.26, 0.48, p);
    const bobY = sin(p * 28.0) * 0.011 * walkAmp + sin(p * 6.0) * 0.0014 * (1 - walkAmp);
    const swayX = sin(p * 14.0 + 0.5) * 0.007 * walkAmp + cos(p * 4.0) * 0.0012 * (1 - walkAmp);

    const half = 0.5 / zoom;
    const cx = Math.max(half, Math.min(1 - half, 0.655 - 0.165 * sTurn + 0.010 * sLock + swayX));
    const cy = Math.max(half, Math.min(1 - half, 0.440 + 0.052 * sTurn - 0.004 * sLock + bobY));
    return {left: cx - half, top: cy - half, span: 1 / zoom};
  }

  function mapBox(box, cam, w, h) {
    const x1 = ((box.x1 - cam.left) / cam.span) * w;
    const y1 = ((box.y1 - cam.top) / cam.span) * h;
    const x2 = ((box.x2 - cam.left) / cam.span) * w;
    const y2 = ((box.y2 - cam.top) / cam.span) * h;
    return {x: x1, y: y1, w: x2 - x1, h: y2 - y1};
  }

  function mapPt(pt, cam, w, h) {
    return [((pt[0] - cam.left) / cam.span) * w, ((pt[1] - cam.top) / cam.span) * h];
  }

  function createPovPlayer(canvas, els = {}) {
    const ctx = canvas.getContext("2d");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let progress = 0.92; // 0..0.36 approach (09:14), 0.36..0.74 capture (09:16), 0.74..1.0 recall (14:30)
    let playing = false;
    let raf = 0, lastNow = 0, playDuration = NATIVE_DURATION;
    let levelLabel = "B2", bayLabel = "18", east = true, english = false;
    let onProgress = null, onEnd = null;
    let customUrl = null, customKind = null;
    let defaultLoaded = false, videoFailed = false;
    let posterReady = false;

    const posterImg = new Image();
    posterImg.onload = () => {
      posterReady = true;
      if (!playing) drawFrame(progress);
    };
    posterImg.src = DEFAULT_POSTER;

    function attachDefaultVideo() {
      const video = els.video;
      if (!video || defaultLoaded) return;
      defaultLoaded = true;
      videoFailed = false;
      video.muted = true;
      video.playsInline = true;
      video.loop = false;
      video.poster = DEFAULT_POSTER;
      video.preload = "auto";
      video.replaceChildren();
      // Explicit <source type="video/mp4"> so WebKit decodes GitHub release assets cleanly.
      const src = document.createElement("source");
      src.type = "video/mp4";
      src.src = DEFAULT_VIDEO;
      src.onerror = () => { videoFailed = true; };
      video.appendChild(src);
      video.onloadedmetadata = () => {
        if (!customUrl && !playing && Number.isFinite(video.duration) && video.duration > 0) {
          try { video.currentTime = Math.min(video.duration - 0.05, progress * video.duration); } catch {}
        }
      };
      video.onerror = () => { videoFailed = true; };
      video.hidden = false;
      video.load();
    }

    function syncSize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = canvas.clientWidth || 340;
      const ch = canvas.clientHeight || 191;
      const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      return {w, h, dpr, scale: cw / 340};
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

    function drawTag(c, x, y, text, dpr, scale, alpha, accent = false) {
      const fs = Math.max(7.6, 8.8 * scale) * dpr;
      c.font = `600 ${fs}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      const tw = c.measureText(text).width;
      const px = 6 * dpr * scale, py = 3.2 * dpr * scale;
      const bh = fs + py * 2, bw = tw + px * 2;
      const bx = Math.max(6 * dpr, Math.min(c.canvas.width - bw - 6 * dpr, x));
      const by = Math.max(24 * dpr, Math.min(c.canvas.height - bh - 12 * dpr, y));

      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = accent ? "rgba(28,24,18,.88)" : "rgba(8,10,14,.84)";
      c.beginPath();
      c.roundRect(bx, by, bw, bh, 4 * dpr);
      c.fill();
      c.strokeStyle = accent ? "rgba(250,237,214,.62)" : "rgba(230,209,171,.44)";
      c.lineWidth = 1 * dpr;
      c.stroke();
      c.fillStyle = accent ? "#faedd6" : "#e6d1ab";
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText(text, bx + px, by + bh * 0.52);
      c.restore();
    }

    function drawFrame(p, now = performance.now()) {
      const {w, h, dpr, scale} = syncSize();
      ctx.clearRect(0, 0, w, h);

      const video = els.video;
      const hasLiveVideo = !customUrl && video && !video.hidden && !videoFailed && video.readyState >= 2;

      // Offline / pre-decode fallback: draw crisp photorealistic poster (or dark architectural base)
      if (!customUrl && !hasLiveVideo) {
        if (posterReady) {
          ctx.drawImage(posterImg, 0, 0, w, h);
        } else {
          const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, h * 0.05, w * 0.5, h * 0.48, w * 0.72);
          bg.addColorStop(0, "#151923");
          bg.addColorStop(1, "#06070a");
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
        }
      }

      const isApproach = p < 0.36;
      const isCapture = p >= 0.36 && p < 0.74;
      const isRecall = p >= 0.74;
      const settle = isCapture ? smoothstep(0.36, 0.50, p) : (isRecall ? 1 : 0);

      // 1. Subtle cinema optical lens vignette (enhances readability of AR HUD)
      const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.36, w / 2, h / 2, w * 0.66);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(3,4,6,.54)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Top gradient band for razor-sharp telemetry text legibility over bright concrete
      const topGrad = ctx.createLinearGradient(0, 0, 0, 32 * dpr * scale);
      topGrad.addColorStop(0, "rgba(4,5,8,.76)");
      topGrad.addColorStop(1, "rgba(4,5,8,0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, w, 32 * dpr * scale);

      // 2. Frame-accurate Computer Vision tracking over the real garage POV video
      if (!customUrl) {
        const cam = cameraAt(p);
        const pillar = mapBox(BOX_PILLAR, cam, w, h);
        const sign = mapBox(BOX_SIGN, cam, w, h);

        // Subtle SLAM visual feature points during approach & initial lock
        const slamAlpha = isApproach ? 0.55 : (isCapture ? 0.36 * (1 - settle * 0.65) : 0.14);
        if (slamAlpha > 0.02) {
          for (let i = 0; i < SLAM_PTS.length; i++) {
            const [sx, sy] = mapPt(SLAM_PTS[i], cam, w, h);
            if (sx < 8 * dpr || sx > w - 8 * dpr || sy < 24 * dpr || sy > h - 12 * dpr) continue;
            const pulse = 0.5 + 0.5 * sin(now * 0.005 + i * 1.1);
            const r = (1.6 + 0.8 * pulse) * dpr * scale;
            ctx.strokeStyle = `rgba(230,209,171,${(slamAlpha * (0.55 + 0.45 * pulse)).toFixed(3)})`;
            ctx.lineWidth = 0.9 * dpr;
            ctx.beginPath();
            ctx.moveTo(sx - r * 1.8, sy); ctx.lineTo(sx + r * 1.8, sy);
            ctx.moveTo(sx, sy - r * 1.8); ctx.lineTo(sx, sy + r * 1.8);
            ctx.stroke();
          }
        }

        // Animated scanning hairline while approaching / searching
        if (isApproach || (playing && isCapture && p < 0.48)) {
          const sweep = ((now * 0.00048) % 1);
          const sy = sweep * h;
          const scanGrad = ctx.createLinearGradient(0, sy - 16 * dpr, 0, sy + 2 * dpr);
          scanGrad.addColorStop(0, "rgba(230,209,171,0)");
          scanGrad.addColorStop(1, "rgba(250,237,214,.22)");
          ctx.fillStyle = scanGrad;
          ctx.fillRect(0, sy - 16 * dpr, w, 18 * dpr);
          ctx.fillStyle = "rgba(250,237,214,.52)";
          ctx.fillRect(0, sy, w, 1.1 * dpr);
        }

        // Magnetic OCR brackets locking onto B2/18 pillar & ELEVATOR sign
        const lockAlpha = isApproach ? smoothstep(0.18, 0.36, p) * 0.58 : (0.82 + 0.18 * settle);
        if (lockAlpha > 0.04) {
          const spread = (1 - settle) * 10 * dpr * scale;
          const pad = (3.5 * dpr * scale) + spread;
          const bLen = Math.max(7, 10.5 * scale) * dpr;

          // Subtle luminous spotlight fill inside locked boxes at capture & recall
          if (settle > 0.2) {
            const fillA = (isRecall ? 0.12 : 0.09) * settle;
            ctx.fillStyle = `rgba(230,209,171,${fillA.toFixed(3)})`;
            ctx.fillRect(pillar.x - pad, pillar.y - pad, pillar.w + pad * 2, pillar.h + pad * 2);
            ctx.fillRect(sign.x - pad, sign.y - pad, sign.w + pad * 2, sign.h + pad * 2);
          }

          drawBrackets(ctx, pillar.x - pad, pillar.y - pad, pillar.w + pad * 2, pillar.h + pad * 2, bLen,
            `rgba(250,237,214,${lockAlpha.toFixed(2)})`, 1.55 * dpr);
          drawBrackets(ctx, sign.x - pad, sign.y - pad, sign.w + pad * 2, sign.h + pad * 2, bLen * 0.9,
            `rgba(230,209,171,${(lockAlpha * 0.94).toFixed(2)})`, 1.35 * dpr);

          // Connecting spatial vector hairline between pillar & elevator sign once locked
          if (settle > 0.35) {
            ctx.save();
            ctx.setLineDash([3 * dpr, 3 * dpr]);
            ctx.strokeStyle = `rgba(230,209,171,${(0.32 * settle).toFixed(3)})`;
            ctx.lineWidth = 0.9 * dpr;
            ctx.beginPath();
            ctx.moveTo(pillar.x + pillar.w + pad, pillar.y + pillar.h * 0.35);
            ctx.lineTo(sign.x - pad, sign.y + sign.h * 0.65);
            ctx.stroke();
            ctx.restore();
          }

          // Crisp OCR readout chips anchored right below each real landmark
          if (!isApproach || p > 0.28) {
            const tagA = isApproach ? smoothstep(0.28, 0.36, p) * 0.8 : 0.96;
            const pillarTag = `OCR ${levelLabel}·${bayLabel} 0.98`;
            const elevTag = east
              ? (english ? "EAST ELEV · 0.96" : "东侧电梯 · 0.96")
              : (english ? "WEST ELEV · 0.96" : "西侧电梯 · 0.96");
            drawTag(ctx, pillar.x - pad, pillar.y + pillar.h + pad + 5 * dpr, pillarTag, dpr, scale, tagA, true);
            drawTag(ctx, sign.x - pad, sign.y + sign.h + pad + 5 * dpr, elevTag, dpr, scale, tagA * 0.94, false);
          }
        }

        // Crisp optical shutter capture ring + warm flash right at keyframe lock (p ~ 0.43)
        if (isCapture && p >= 0.38 && p <= 0.56) {
          const tFlash = (p - 0.38) / 0.18;
          const flash = Math.max(0, 1 - Math.abs(tFlash - 0.28) / 0.28);
          if (flash > 0.01) {
            ctx.fillStyle = `rgba(250,237,214,${(flash * 0.16).toFixed(3)})`;
            ctx.fillRect(0, 0, w, h);
          }
          const ringR = (18 + tFlash * 52) * dpr * scale;
          const ringA = Math.max(0, (1 - tFlash) * 0.72);
          ctx.strokeStyle = `rgba(250,237,214,${ringA.toFixed(3)})`;
          ctx.lineWidth = 1.4 * dpr;
          ctx.beginPath();
          ctx.arc(pillar.x + pillar.w * 0.5, pillar.y + pillar.h * 0.5, ringR, 0, PI * 2);
          ctx.stroke();
        }
      } else {
        // Custom user-uploaded video/photo AR viewfinder overlay
        const pad = 16 * dpr * scale;
        drawBrackets(ctx, pad, 26 * dpr * scale, w - pad * 2, h - 40 * dpr * scale, 12 * dpr * scale, "rgba(230,209,171,.55)", 1.2 * dpr);
        const userTag = `OCR ${levelLabel}·${bayLabel} · ${english ? "CUSTOM FEED" : "自定义素材"}`;
        drawTag(ctx, pad + 6 * dpr, h - 30 * dpr * scale, userTag, dpr, scale, 0.92, true);
      }

      // 3. Top-left smart-glasses optical mode badge & top-right live timecode
      const padX = 10 * dpr * scale, padY = 10 * dpr * scale;
      const dotR = 2.8 * dpr * scale;
      const dotPulse = playing ? (0.65 + 0.35 * sin(now * 0.01)) : 1;
      ctx.fillStyle = isCapture ? `rgba(229,157,132,${dotPulse.toFixed(2)})` : `rgba(230,209,171,${dotPulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(padX + dotR, padY + 3.5 * dpr * scale, dotR, 0, PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(248,245,238,.94)";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const badgeFs = Math.max(8, 9.2 * scale) * dpr;
      ctx.font = `600 ${badgeFs}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      const modeTag = customUrl
        ? (english ? "CUSTOM POV · LIVE" : "本地第一视角 · 实时")
        : isRecall
          ? (english ? "RECALLED FRAME · 09:16" : "召回关键帧 · 09:16")
          : isCapture
            ? (english ? "KEYFRAME → EVEROS" : "关键帧写入 EVEROS")
            : (english ? "POV CAM · 1080P · 30FPS" : "第一视角 · 1080P · 30FPS");
      ctx.fillText(modeTag, padX + dotR * 2 + 5 * dpr * scale, padY + 4 * dpr * scale);

      ctx.fillStyle = "rgba(222,226,234,.82)";
      ctx.textAlign = "right";
      const secs = isApproach ? Math.round((p / 0.36) * 18) : (isCapture ? Math.round(((p - 0.36) / 0.38) * 14) : 14);
      const clock = isApproach
        ? `09:14:${String(secs).padStart(2, "0")}`
        : `09:16:${String(10 + secs).padStart(2, "0")}`;
      ctx.fillText(clock, w - padX, padY + 4 * dpr * scale);

      // Bottom hairline timeline progress bar with 09:16 keyframe tick marker
      const barY = h - 7 * dpr;
      const barW = w - padX * 2;
      ctx.fillStyle = "rgba(255,255,255,.18)";
      ctx.fillRect(padX, barY, barW, 2 * dpr);
      // Keyframe capture notch at p = 0.43
      ctx.fillStyle = "rgba(250,237,214,.68)";
      ctx.fillRect(padX + barW * 0.43 - 1 * dpr, barY - 2 * dpr, 2 * dpr, 6 * dpr);
      ctx.fillStyle = "#faedd6";
      ctx.fillRect(padX, barY, barW * Math.max(0.02, Math.min(1, p)), 2 * dpr);
    }

    function tick(now) {
      if (!playing) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastNow) / 1000 || 0.016);
      lastNow = now;
      const video = els.video;
      const videoSynced = !customUrl && video && !videoFailed && video.readyState >= 2 &&
        !video.paused && Number.isFinite(video.duration) && video.duration > 0;
      if (videoSynced) {
        progress = Math.max(progress, Math.min(1, video.currentTime / video.duration));
      } else {
        progress = Math.min(1, progress + dt / playDuration);
      }
      drawFrame(progress, now);
      onProgress?.(progress);
      if (progress >= 0.996 || (videoSynced && video.ended)) {
        progress = 1;
        playing = false;
        cancelAnimationFrame(raf);
        raf = 0;
        if (video && !customUrl) video.pause();
        drawFrame(1, now);
        onEnd?.();
      }
    }

    function stop() {
      playing = false;
      cancelAnimationFrame(raf);
      raf = 0;
      if (els.video && !customUrl) {
        els.video.pause();
      }
    }

    function play(cbProgress, cbEnd, durationSec = NATIVE_DURATION) {
      stop();
      playDuration = durationSec || NATIVE_DURATION;
      onProgress = cbProgress;
      onEnd = cbEnd;
      if (customUrl && customKind === "video" && els.video) {
        els.video.currentTime = 0;
        els.video.play().catch(() => {});
        drawFrame(1);
        return;
      }
      attachDefaultVideo();
      if (reduced.matches) {
        progress = 0.92;
        if (els.video && Number.isFinite(els.video.duration) && els.video.duration > 0) {
          try { els.video.currentTime = els.video.duration * 0.92; } catch {}
        }
        drawFrame(progress);
        onProgress?.(progress);
        onEnd?.();
        return;
      }
      progress = 0;
      playing = true;
      lastNow = performance.now();
      const video = els.video;
      if (video && !videoFailed) {
        try {
          video.currentTime = 0;
          video.playbackRate = Math.max(0.75, Math.min(1.6, NATIVE_DURATION / playDuration));
        } catch {}
        video.play().catch(() => {});
      }
      drawFrame(0, lastNow);
      raf = requestAnimationFrame(tick);
    }

    function seek(p) {
      stop();
      progress = Math.max(0, Math.min(1, p));
      if (!customUrl) {
        attachDefaultVideo();
        const video = els.video;
        if (video && !videoFailed && Number.isFinite(video.duration) && video.duration > 0) {
          try { video.currentTime = Math.min(video.duration - 0.04, progress * video.duration); } catch {}
        }
      }
      drawFrame(progress);
    }

    function setMeta({level, bay, isEast, isEnglish}) {
      if (level) levelLabel = level;
      if (bay) bayLabel = bay;
      if (isEast != null) east = Boolean(isEast);
      if (isEnglish != null) english = Boolean(isEnglish);
      if (!playing) drawFrame(progress);
    }

    function setCustomMedia(url, kind) {
      stop();
      customUrl = url || null;
      customKind = kind || null;
      const video = els.video;
      const img = els.img;
      if (customUrl) {
        defaultLoaded = false;
        if (video) {
          video.replaceChildren();
          video.hidden = customKind !== "video";
          if (customKind === "video") {
            video.loop = true;
            video.src = customUrl;
            video.play().catch(() => {});
          } else {
            video.pause();
            video.removeAttribute("src");
            video.load();
          }
        }
        if (img) {
          img.hidden = customKind !== "image";
          if (customKind === "image") img.src = customUrl;
          else img.removeAttribute("src");
        }
      } else {
        if (img) {
          img.hidden = true;
          img.removeAttribute("src");
        }
        if (video) {
          video.removeAttribute("src");
          defaultLoaded = false;
          attachDefaultVideo();
        }
      }
      canvas.hidden = false;
      drawFrame(progress);
    }

    attachDefaultVideo();
    new ResizeObserver(() => {
      if (canvas.clientWidth) drawFrame(progress);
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

  const api = {createPovPlayer, cameraAt};
  if (typeof module === "object") module.exports = api;
  else root.PovVideo = api;
})(globalThis);
