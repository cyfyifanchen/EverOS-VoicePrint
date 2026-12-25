"use strict";

// Interactive device state is distinct from the recorded API evidence.
// Adapts automatically to each scene's real modality:
//   - drive / robot (voiceprint): 2-speaker isolated simulation (Maya vs Jules)
//   - glasses (egocentric video): personal AR glasses trial with local video/photo upload + 3D garage sync
//   - pc (workspace context): personal cross-session bookmark & slide resume trial
const deviceTrial = (() => {
  const records = new Map();
  const fields = $("#fields"), submit = $("#commitTrial"), edit = $("#editTrial");
  const reset = $("#resetTrial"), prior = $("#prior"), hint = $("#previewHint");
  let active = false, key, draft, phase, moving = false;

  const isSingleOwner = () => cases[scene]?.modality !== "voiceprint";
  const owner = () => isSingleOwner() ? t("我的设备", "My device") : ["Maya", "Jules"][clip];
  const toKey = () => scene + ":" + (isSingleOwner() ? "self" : clip);
  const heading = text => { $("#task").textContent = text; };
  const zoneName = zone => [t("左侧", "Left"), t("中间", "Center"), t("右侧", "Right")][zone];
  const floorName = data => "B" + data.floor + " · " + String(data.bay).padStart(2, "0");
  const elevator = data => data.east ? t("东侧电梯", "East elevator") : t("西侧电梯", "West elevator");

  function selectors(title, labels, selected, update) {
    const buttons = element("div", "");
    buttons.className = "options";
    buttons.setAttribute("role", "group");
    buttons.setAttribute("aria-label", title);
    labels.forEach((text, i) => {
      const b = element("button", text);
      b.type = "button";
      pressed(b, selected === i);
      b.onclick = () => {
        [...buttons.children].forEach((btn, index) => pressed(btn, i === index));
        update(i);
      };
      buttons.append(b);
    });
    fields.append(element("span", title), buttons);
  }

  function cabin() {
    const temp = element("output", "");
    const range = document.createElement("input");
    range.type = "range";
    range.min = 17; range.max = 28;
    range.value = draft.degrees;
    range.id = "temperature";
    range.setAttribute("aria-label", t("温度（摄氏度）", "Temperature (Celsius)"));
    const row = element("div", "");
    row.className = "setpoint";
    row.append(temp, range);
    fields.append(row);
    range.oninput = () => {
      draft.degrees = +range.value;
      temp.textContent = draft.degrees + " °C";
      range.setAttribute("aria-valuetext", temp.textContent);
      display();
    };
    range.oninput();
    selectors(t("送风", "Airflow"), [t("座椅通风", "Ventilated seats"), t("风量一档", "Fan level 1")],
      draft.vent ? 0 : 1, i => { draft.vent = i === 0; display(); });
    selectors(t("路线", "Navigation"), [t("避开高速", "Avoid highways"), t("高速优先", "Prefer highways")],
      draft.avoid ? 0 : 1, i => { draft.avoid = i === 0; display(); });
  }

  function parking() {
    selectors(t("停车楼层", "Parking level"), ["B1", "B2", "B3", "B4"],
      draft.floor - 1, i => { draft.floor = i + 1; display(); });
    const label = element("label", t("车位号", "Space number"));
    label.htmlFor = "bay";
    const input = element("input", "");
    input.id = "bay";
    input.type = "number";
    input.min = 1; input.max = 999;
    input.required = true;
    input.value = draft.bay;
    input.oninput = () => {
      draft.bay = input.validity.valid ? +input.value : 0;
      display();
    };
    fields.append(label, input);
    selectors(t("最近的电梯", "Nearest elevator"), [t("东侧", "East"), t("西侧", "West")],
      draft.east ? 0 : 1, i => { draft.east = i === 0; display(); });

    // Supports BOTH local video clips (MP4 / WebM / MOV) AND parking photos!
    const mediaInput = element("input", "");
    mediaInput.type = "file";
    mediaInput.accept = "video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp";
    mediaInput.id = "bayPhoto";
    const attach = element("button", "");
    const image = document.createElement("img");
    const vid = document.createElement("video");
    vid.muted = true; vid.loop = true; vid.playsInline = true;
    attach.type = "button";
    attach.className = "text-link";
    image.alt = t("车位画面", "Parking frame");
    function refreshMedia() {
      const hasMedia = Boolean(draft.photo);
      attach.textContent = hasMedia
        ? t("移除本地素材", "Remove clip / photo")
        : t("导入第一视角视频或照片（可选）", "Attach POV video or photo (optional)");
      image.hidden = !hasMedia || draft.mediaKind === "video";
      vid.hidden = !hasMedia || draft.mediaKind !== "video";
      if (hasMedia && draft.mediaKind === "video") {
        vid.src = draft.photo;
        vid.play().catch(() => {});
        image.removeAttribute("src");
        window.povPlayer?.setCustomMedia(draft.photo, "video");
      } else if (hasMedia) {
        image.src = draft.photo;
        vid.pause();
        vid.removeAttribute("src");
        window.povPlayer?.setCustomMedia(draft.photo, "image");
      } else {
        image.removeAttribute("src");
        vid.pause();
        vid.removeAttribute("src");
        window.povPlayer?.setCustomMedia(null, null);
      }
    }
    attach.onclick = () => {
      if (!draft.photo) return mediaInput.click();
      discardPhoto();
      draft.photo = null;
      draft.mediaKind = null;
      refreshMedia();
    };
    mediaInput.onchange = async () => {
      const file = mediaInput.files[0];
      if (!file) return;
      mediaInput.value = "";
      const context = draft;
      const isVid = /^video\/(mp4|webm|quicktime)$/.test(file.type);
      const isImg = /^image\/(jpeg|png|webp)$/.test(file.type);
      const error = t("请使用 30 MB 以内的 MP4/WebM 视频或 10 MB 以内的图片。", "Use an MP4/WebM video under 30 MB or a JPEG/PNG/WebP under 10 MB.");
      if ((!isVid && !isImg) || file.size > (isVid ? 31457280 : 10485760)) {
        prior.textContent = error;
        return;
      }
      const url = URL.createObjectURL(file);
      submit.disabled = true;
      try {
        if (isImg) {
          const test = new Image();
          test.src = url;
          await test.decode();
        }
        if (draft !== context || phase !== "edit" || !mediaInput.isConnected) return URL.revokeObjectURL(url);
        discardPhoto();
        draft.photo = url;
        draft.mediaKind = isVid ? "video" : "image";
        prior.textContent = "";
        refreshMedia();
      } catch {
        URL.revokeObjectURL(url);
        if (draft === context) prior.textContent = error;
      } finally {
        if (draft === context) submit.disabled = false;
      }
    };
    mediaInput.hidden = true;
    const row = element("div", "");
    row.className = "photo-row";
    row.append(attach, mediaInput, image, vid);
    fields.append(row);
    refreshMedia();
  }
  function discardPhoto() {
    if (draft?.photo && draft.photo !== records.get(key)?.photo) URL.revokeObjectURL(draft.photo);
  }

  function slides() {
    const builds = [
      [t("冰霜双刃 · 熔岩巨像 P2", "Frost Blades · Colossus P2"), t("Boss 二阶段 38% 血量抬手前摇 0.8s 弱冰（×2.4）。切冰霜双刃 + 抗火药剂，侧闪绕背打断全屏震波。", "Obsidian Colossus P2 (38% HP) exposes a 0.8s frost weakpoint (×2.4). Equip Frost Blades + Fire Ward and flank-dodge to cancel the shockwave.")],
      [t("雷霆战斧 · 爆发硬直", "Storm Greataxe · Stagger"), t("高韧性蓄力重击压制 Boss 护甲条，适合双人联机时由前排强行打出倒地硬直窗口。", "Heavy charged stagger breaks armor poise fast, opening a knockdown burst window during co-op raids.")],
      [t("烈焰长弓 · 霜狼神殿破盾", "Ember Longbow · Frostwolf"), t("霜狼神殿护盾吃火伤。站 2 号石柱后蓄力抛射破盾，再二连跳躲冲锋，全程无伤风筝。", "Frostwolf’s barrier melts to fire. Hold behind Pillar 02 for charged ballistic breaks, then double-jump the lunge.")]
    ];
    const slide = element("div", "");
    slide.className = "slide";
    function showPage() {
      const idx = Math.min(2, Math.max(0, draft.page - 6));
      const [title, text] = builds[idx];
      if (phase === "recalled") heading(summary());
      slide.replaceChildren(
        element("small", t("战备配装 · EVEROS 战术方案", "TACTICAL LOADOUT · EVEROS") + "  /  0" + (idx + 1)),
        element("h3", title),
        element("p", text)
      );
      display();
    }
    fields.append(slide);
    selectors(t("切换武器与破防流派", "Choose combat loadout"), [
      t("冰霜双刃", "Frost Blades"),
      t("雷霆战斧", "Storm Axe"),
      t("烈焰长弓", "Ember Bow")
    ], draft.page - 6, i => { draft.page = 6 + i; showPage(); });
    showPage();
  }
  function arm() {
    selectors(t("选择样件落点", "Choose a drop zone"), [0, 1, 2].map(zoneName), draft.zone,
      i => { draft.zone = i; display(); });
    fields.append(element("p", t("从中央上料位夹取样件，抬高后转向目标托盘，再下降松爪。仅预览运动路径。", "The gripper lifts the part from the feeder, turns to the selected tray and lowers it before releasing. Simulation only.")));
  }

  function summary() {
    if (scene === "drive") return [draft.degrees + " °C", draft.vent ? t("座椅通风", "Ventilated seats") : t("风量一档", "Fan 1"),
      draft.avoid ? t("避开高速", "Avoid highways") : t("高速优先", "Prefer highways")].join(" · ");
    if (scene === "glasses") return draft.bay ? floorName(draft) + " · " + elevator(draft) : t("请填写有效车位号", "Enter a valid space");
    if (scene === "pc") {
      const names = [t("冰霜双刃 · 熔岩巨像 P2", "Frost Blades · Colossus P2"), t("雷霆战斧 · 爆发硬直", "Storm Axe · Stagger"), t("烈焰长弓 · 霜狼神殿", "Ember Bow · Frostwolf")];
      return names[Math.min(2, Math.max(0, draft.page - 6))];
    }
    return t("交接区 · ", "Tray · ") + zoneName(draft.zone);
  }
  function display() {
    const art = cases[scene].device;
    if (phase === "later") {
      draw(art, -1, "");
      hint.textContent = isSingleOwner()
        ? t("数小时后 · 等待从 EverOS 召回", "Hours later · Ready to recall")
        : t("等待找回 ", "Waiting for ") + owner() + t(" 的记录", "’s record");
      return;
    }
    if (scene === "drive") draw(art, (draft.degrees - 17) / 5.5, draft.degrees + " °C");
    if (scene === "glasses") {
      draw(art, draft.bay ? 1 : -1, draft.bay ? floorName(draft) : "");
      window.povPlayer?.setMeta({
        level: "B" + draft.floor,
        bay: String(draft.bay || 18).padStart(2, "0"),
        isEast: draft.east,
        isEnglish: english,
      });
    }
    if (scene === "pc") draw(art, draft.page - 6, String(draft.page));
    if (scene === "robot") draw(art, draft.zone, zoneName(draft.zone));
    hint.textContent = summary();
  }
  function move() {
    moving = true;
    $$("#fields button").forEach(b => b.disabled = true);
    submit.disabled = true;
    edit.disabled = true;
    hint.textContent = t("机械臂正在移交样件…", "Transferring the part…");
    draw.move(() => {
      moving = false;
      $$("#fields button").forEach(b => b.disabled = false);
      submit.disabled = edit.disabled = false;
      hint.textContent = t("模拟交接完成 · ", "Simulation complete · ") + zoneName(draft.zone);
    });
  }

  function openForSpeaker() {
    discardPhoto();
    key = toKey();
    const data = SpeakerMemory.describe(result.hit.summary);
    const initial = {...data, avoid: data.detail.includes("避开高速"), vent: data.detail.includes("座椅通风"), mediaKind: null};
    draft = {...(records.get(key) || initial)};
    phase = records.has(key) ? "later" : "edit";
    render();
  }
  function render() {
    if (moving) draw.stop();
    moving = false;
    fields.replaceChildren();
    prior.replaceChildren();
    submit.disabled = edit.disabled = false;
    edit.hidden = !records.has(key);
    reset.hidden = !records.has(key);
    $("#sampleLabel").textContent = isSingleOwner()
      ? t("交互体验 · 仅当前页面", "Interactive trial · This page only")
      : t("设备模拟 · 手动选人", "Simulation · Manual selection");
    $("#practiceLabel").textContent = owner() + t(" · 仅当前页面", " · This page only");
    $("#notice").textContent = t("体验输入与本地视频/照片仅在当前页面生效，刷新即清空，不上传至任何服务器。", "Trial inputs and local videos/photos stay in this page until reload. Nothing is uploaded.");
    if (phase === "edit") {
      heading(t(...cases[scene].action));
      ({drive: cabin, glasses: parking, pc: slides, robot: arm})[scene]();
      submit.textContent = ({
        drive: t("记住设置", "Save settings"), glasses: t("写入视觉记忆", "Save visual memory"),
        pc: t("记住当前页", "Save workspace"), robot: t("记住落点并演示", "Save and run")
      })[scene];
      edit.textContent = t("取消", "Cancel");
    } else if (phase === "later") {
      heading(({drive: t("下次上车", "Next drive"), glasses: t("5 小时后回来找车", "5 hours later · Back at garage"),
        pc: t("次日重新打开电脑", "Next morning · Reopen laptop"), robot: t("下一件样品", "Next part")})[scene]);
      fields.append(element("p", isSingleOwner()
        ? t("记忆已保存在当前页面。点击下方模拟跨时间找回。", "Saved in this tab. Click below to simulate recalling it later.")
        : t("已为 " + owner() + " 保存。换个人试试，或找回刚才的记录。", "Saved for " + owner() + ". Switch speakers or retrieve this record.")));
      submit.textContent = isSingleOwner()
        ? t("从 EverOS 召回", "Recall memory")
        : t("找回 " + owner() + " 的记录", "Recall for " + owner());
      edit.textContent = t("修改", "Edit");
    } else {
      heading(summary());
      prior.textContent = isSingleOwner()
        ? t("已跨时间召回刚才保存的记录。", "Recalled your saved memory in this session.")
        : t("已从本页找回 " + owner() + " 的记录。", "Retrieved " + owner() + "’s record from this page.");
      if (scene === "glasses" && draft.photo) {
        if (draft.mediaKind === "video") {
          const vid = document.createElement("video");
          vid.src = draft.photo;
          vid.muted = true; vid.loop = true; vid.controls = true; vid.playsInline = true;
          fields.append(vid);
          vid.play().catch(() => {});
        } else {
          const photo = new Image();
          photo.alt = t("已保存的车位画面", "Saved parking frame");
          photo.src = draft.photo;
          fields.append(photo);
        }
      }
      if (scene === "pc") slides();
      submit.textContent = scene === "robot" ? t("再演示一次", "Replay move") :
        scene === "pc" ? t("更新书签", "Update bookmark") :
        isSingleOwner() ? t("再试一次", "Try another") : t("切换说话人 →", "Switch speaker →");
      edit.textContent = scene === "pc" ? t("合上电脑", "Close laptop") : t("修改", "Edit");
    }
    display();
  }

  function change(index) {
    if (index === clip || (active && (index === 2 || isSingleOwner()))) return;
    clip = index;
    if (active) {
      result = SpeakerMemory.replay(samples, traces, scene, clip);
      openForSpeaker();
      $$("[data-clip]").forEach(btn => pressed(btn, Number(btn.dataset.clip) === clip));
    } else renderCase(scene === "robot");
  }
  function toggle(on) {
    active = on;
    for (const el of [$("#recorded"), $(".player"), $("#inspect"), $('[data-clip="2"]')]) el.hidden = on;
    $("#practice").hidden = hint.hidden = !on;
    $("#cases").classList.toggle("testing", on);
    $("#cases").classList.toggle("single-owner", on && isSingleOwner());
    if (typeof draw === "function" && draw.setShift) {
      draw.setShift(on && window.innerWidth > 860 ? 0.24 : 0);
    }
  }
  function revealStage() {
    const stage = $("#cases .stage");
    if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({block: "start"});
  }
  function enter() {
    toggle(true);
    openForSpeaker();
    revealStage();
    if (scene === "robot" && phase === "edit") move();
  }
  function exit() {
    if (!active) return;
    discardPhoto();
    window.povPlayer?.setCustomMedia(null, null);
    draft = null;
    moving = false;
    fields.replaceChildren();
    prior.replaceChildren();
    heading("");
    hint.textContent = "";
    draw.stop();
    toggle(false);
  }
  $("#leaveTrial").onclick = () => { exit(); renderCase(); revealStage(); };
  $("#deviceForm").onsubmit = e => {
    e.preventDefault();
    if (moving) return;
    if (phase === "edit" || (phase === "recalled" && scene === "pc")) {
      const old = records.get(key);
      if (old?.photo && old.photo !== draft.photo) URL.revokeObjectURL(old.photo);
      records.set(key, {...draft});
      phase = scene === "robot" ? "recalled" : "later";
    } else if (phase === "later") {
      draft = {...records.get(key)};
      phase = "recalled";
    } else if (scene !== "robot") {
      if (isSingleOwner()) { phase = "edit"; }
      else return change(1 - clip);
    }
    render();
    revealStage();
    if (scene === "robot") move();
  };
  edit.onclick = () => {
    discardPhoto();
    draft = {...records.get(key)};
    phase = phase === "edit" || scene === "pc" ? "later" : "edit";
    render();
    revealStage();
  };
  reset.onclick = () => {
    discardPhoto();
    const stored = records.get(key);
    if (stored?.photo) URL.revokeObjectURL(stored.photo);
    window.povPlayer?.setCustomMedia(null, null);
    draft = null;
    records.delete(key);
    openForSpeaker();
    prior.textContent = t("本条体验记录已清空，当前显示示例值。", "Trial record cleared. Showing example values.");
  };
  $$("[data-clip]").forEach(b => b.onclick = () => change(Number(b.dataset.clip)));
  return {get active() { return active; }, enter, exit, render};
})();
