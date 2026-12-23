"use strict";

// Interactive device state is distinct from the recorded API evidence. These
// labels never become speaker IDs in the local voice room or in EverOS.
const deviceTrial = (() => {
  const records = new Map();
  const fields = $("#fields"), submit = $("#commitTrial"), edit = $("#editTrial");
  const reset = $("#resetTrial"), prior = $("#prior"), hint = $("#previewHint");
  let active = false, key, draft, phase, moving = false;
  const owner = () => ["Maya", "Jules"][clip];
  const toKey = () => scene + ":" + clip;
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
      draft.floor-1, i => { draft.floor = i+1; display(); });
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
    const photo = element("input", "");
    photo.type = "file";
    photo.accept = "image/jpeg,image/png,image/webp";
    photo.id = "bayPhoto";
    const attach = element("button", ""), image = document.createElement("img");
    attach.type = "button";
    attach.className = "text-link";
    image.alt = t("车位照片", "Parking photo");
    function refreshPhoto() {
      attach.textContent = draft.photo ? t("移除照片", "Remove photo") : t("附上车位照片（可选）", "Attach parking photo (optional)");
      image.hidden = !draft.photo;
      if (draft.photo) image.src = draft.photo;
      else image.removeAttribute("src");
    }
    attach.onclick = () => {
      if (!draft.photo) return photo.click();
      discardPhoto();
      draft.photo = null;
      refreshPhoto();
    };
    photo.onchange = async () => {
      const file = photo.files[0];
      if (!file) return;
      photo.value = "";
      const context = draft;
      const error = t("请使用 10 MB 以内的 JPEG、PNG 或 WebP 图片。", "Use a JPEG, PNG or WebP under 10 MB.");
      if (file.size > 10485760 || !["image/jpeg","image/png","image/webp"].includes(file.type)) {
        prior.textContent = error;
        return;
      }
      const test = new Image();
      test.src = URL.createObjectURL(file);
      submit.disabled = true;
      try {
        await test.decode();
        if (draft !== context || phase !== "edit" || !photo.isConnected) return URL.revokeObjectURL(test.src);
        discardPhoto();
        draft.photo = test.src;
        prior.textContent = "";
        refreshPhoto();
      } catch {
        URL.revokeObjectURL(test.src);
        if (draft === context) prior.textContent = error;
      } finally {
        if (draft === context) submit.disabled = false;
      }
    };
    photo.hidden = true;
    const row = element("div", "");
    row.className = "photo-row";
    row.append(attach, photo, image);
    fields.append(row);
    refreshPhoto();
  }
  function discardPhoto() {
    if (draft?.photo && draft.photo !== records.get(key)?.photo) URL.revokeObjectURL(draft.photo);
  }

  function slides() {
    const pages = [
      [t("分版本崩溃率", "Crashes by version"), t("Android 14 为 0.7%，高于 0.5% 的放量门槛。先核对全新安装与升级安装的差异。", "Android 14 is at 0.7%, above the 0.5% threshold. Compare clean installs with upgrades.")],
      [t("灰度计划", "Rollout plan"), t("维持 10% 灰度。只有崩溃率连续 24 小时低于门槛，才进入下一轮评审。", "Keep rollout at 10%. Review again after 24 continuous hours below the crash threshold.")],
      [t("回滚预案", "Rollback plan"), t("Priya 验证上一稳定版本，Jules 复测两种安装路径。发布负责人确认后执行回滚。", "Priya verifies the stable build. Jules checks both install paths. The release owner approves the rollback.")]
    ];
    const slide = element("div", "");
    slide.className = "slide";
    function showPage() {
      const [title, text] = pages[draft.page-6];
      if (phase === "recalled") heading(summary());
      slide.replaceChildren(element("small", t("发布评审 · 示例", "Release review · Example") + "  /  0" + draft.page),
        element("h3", title), element("p", text));
      display();
    }
    fields.append(slide);
    selectors(t("跳转到页", "Go to slide"), ["06", "07", "08"], draft.page-6, i => { draft.page = 6+i; showPage(); });
    showPage();
  }
  function arm() {
    selectors(t("选择样件落点", "Choose a drop zone"), [0,1,2].map(zoneName), draft.zone,
      i => { draft.zone = i; display(); });
    fields.append(element("p", t("从中央上料位夹取样件，抬高后转向目标托盘，再下降松爪。仅预览运动路径。", "The gripper lifts the part from the feeder, turns to the selected tray and lowers it before releasing. Simulation only.")));
  }

  function summary() {
    if (scene === "drive") return [draft.degrees + " °C", draft.vent ? t("座椅通风", "Ventilated seats") : t("风量一档", "Fan 1"),
      draft.avoid ? t("避开高速", "Avoid highways") : t("高速优先", "Prefer highways")].join(" · ");
    if (scene === "glasses") return draft.bay ? floorName(draft) + " · " + elevator(draft) : t("请填写有效车位号", "Enter a valid space");
    if (scene === "pc") return t("发布评审 · 第 " + draft.page + " 页", "Release review · Slide " + draft.page);
    return t("交接区 · ", "Tray · ") + zoneName(draft.zone);
  }
  function display() {
    const art = cases[scene].device;
    if (phase === "later") {
      draw(art,-1,"");
      hint.textContent = t("等待找回 ", "Waiting for ") + owner() + t(" 的记录", "’s record");
      return;
    }
    if (scene === "drive") draw(art,(draft.degrees-17)/5.5, draft.degrees + " °C");
    if (scene === "glasses") draw(art,draft.bay ? 1 : -1,draft.bay ? floorName(draft) : "");
    if (scene === "pc") draw(art,draft.page-6,String(draft.page));
    if (scene === "robot") draw(art,draft.zone,zoneName(draft.zone));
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
    const initial = {...data, avoid: data.detail.includes("避开高速"), vent: data.detail.includes("座椅通风")};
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
    $("#sampleLabel").textContent = t("设备模拟 · 手动选人", "Simulation · Manual selection");
    $("#practiceLabel").textContent = owner() + t(" · 仅当前页面", " · This page only");
    $("#notice").textContent = t("手动选择人物后，设置和照片只保存在当前页面，按设备和人物分开，刷新即清空。", "The simulation stores your inputs per device and speaker in this page until reload. Nothing is sent to EverOS.");
    if (phase === "edit") {
      heading(t(...cases[scene].action));
      ({drive:cabin, glasses:parking, pc:slides, robot:arm})[scene]();
      submit.textContent = ({
        drive:t("记住设置", "Save settings"), glasses:t("记住车位", "Save space"),
        pc:t("记住当前页", "Bookmark slide"), robot:t("记住落点并演示", "Save and run")
      })[scene];
      edit.textContent = t("取消", "Cancel");
    } else if (phase === "later") {
      heading(({drive:t("下次上车", "Next drive"), glasses:t("回来找车", "Back at the garage"),
        pc:t("重新打开文稿", "Reopen review"), robot:t("下一件样品", "Next part")})[scene]);
      fields.append(element("p", t("已为 " + owner() + " 保存。换个人试试，或找回刚才的记录。",
        "Saved for " + owner() + ". Switch speakers or retrieve this record.")));
      submit.textContent = t("找回 " + owner() + " 的记录", "Recall for " + owner());
      edit.textContent = t("修改", "Edit");
    } else {
      heading(summary());
      prior.textContent = t("已从本页找回 " + owner() + " 的记录。", "Retrieved " + owner() + "’s record from this page.");
      if (scene === "glasses" && draft.photo) {
        const photo = new Image();
        photo.alt = t("已保存的车位照片", "Saved parking photo");
        photo.src = draft.photo;
        fields.append(photo);
      }
      if (scene === "pc") slides();
      submit.textContent = scene === "robot" ? t("再演示一次", "Replay move") :
        scene === "pc" ? t("更新书签", "Update bookmark") : t("切换说话人 →", "Switch speaker →");
      edit.textContent = scene === "pc" ? t("关闭文稿", "Close slides") : t("修改", "Edit");
    }
    display();
  }

  function change(index) {
    if (index === clip || (active && index === 2)) return;
    clip = index;
    if (active) {
      result = SpeakerMemory.replay(samples, traces, scene, clip);
      openForSpeaker();
      $$("[data-clip]").forEach(btn => pressed(btn, Number(btn.dataset.clip) === clip));
    } else renderCase();
  }
  function toggle(on) {
    active = on;
    for (const el of [$("#recorded"), $(".player"), $("#inspect"), $('[data-clip="2"]')]) el.hidden = on;
    $("#practice").hidden = hint.hidden = !on;
    $("#cases").classList.toggle("testing", on);
    $("#sampleLabel").textContent = t("合成语音 · 普通话", "Synthetic voices · Mandarin");
    if (typeof draw === "function" && draw.setShift) {
      draw.setShift(on && window.innerWidth > 860 ? 0.24 : 0);
    }
  }
  function revealStage() {
    // Mobile browsers often keep the tapped action in place as the panel changes.
    // Keep the particle model in view while the user edits or runs the action.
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
    draft = null;
    moving = false;
    fields.replaceChildren();
    prior.replaceChildren();
    heading("");
    hint.textContent = "";
    toggle(false);
    draw.stop();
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
    } else if (scene !== "robot") return change(1-clip);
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
    draft = null;
    records.delete(key);
    openForSpeaker();
    prior.textContent = t("本人的本条记录已清空，当前显示示例值。", "Record cleared. Showing example values.");
  };
  $$("[data-clip]").forEach(b => b.onclick = () => change(Number(b.dataset.clip)));
  return {get active() { return active; }, enter, exit, render};
})();
