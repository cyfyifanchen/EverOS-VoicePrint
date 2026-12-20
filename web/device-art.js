"use strict";

// Sample the outlines and surfaces of each device once, then project the same
// particles from any angle. Coordinates are in device space with Y pointing up.
function deviceArt(canvas, choose) {
  const ctx = canvas.getContext("2d");
  const tau = Math.PI * 2, {sin, cos, hypot} = Math;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const silver = "#e2e5e6", gold = "#ffcf8d";
  let points, seed, target, yaw, pitch, center, width, screenStart;
  let name, value, label, drag, turn = 0, tilt = 0, frame, start, last;
  let anchors = [], projected = [];
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;

  function dot([x, y, z], light, warm = false) {
    points.push({x, y, z, warm, light: light * (.38 + .62 * random()), size: .72 + random() * .86});
  }
  function curve(fn, n, light = 1, warm = false) {
    for (let i = 0; i <= n; ++i) dot(fn(i / n), light, warm);
  }
  function line(a, b, light = 1, warm = false) {
    const delta = b.map((v, i) => v - a[i]);
    curve(t => delta.map((d, i) => a[i] + t * d), Math.ceil(71 * hypot(...delta)) || 1, light, warm);
  }
  function path(vertices, light, warm) {
    for (let i = 1; i < vertices.length; ++i) line(vertices[i - 1], vertices[i], light, warm);
  }
  function field(fn, cols, rows, light, warm = false) {
    for (let i = 0; i < cols; ++i) for (let j = 0; j < rows; ++j) {
      const p = fn((i + .65 * random()) / cols, (j + .65 * random()) / rows);
      if (p) dot(p, light, warm);
    }
  }
  function circle([x,y,z], r, light, warm = false, upright = false) {
    curve(t => [x + cos(t * tau) * r, y + (upright ? r * sin(t * tau) : 0),
      z + (upright ? 0 : r * sin(t * tau))], Math.ceil(430 * r), light, warm);
  }

  // The display, its temperature readout and the touch targets share a plane.
  const display = (x,y) => [.24+x,1.46+y,-.36-.28*y];

  function cockpit() {
    yaw = -.33; pitch = .31; center = 1.45; width = 6.04;
    target = display(0,0);
    anchors = [-.64,.64].map(x => display(x,0));
    const closed = (corners,light,warm) => path([...corners,corners[0]],light,warm);
    const round = n => n*(1.5-.5*n*n);
    const bezel = (plane,w,h,light,warm=false) =>
      curve(t => plane(w*round(cos(t*tau)),h*round(sin(t*tau))),280,light,warm);

    // Windshield pillars, roof rail, rear-view mirror and door trim.
    for (const side of [-1,1]) {
      const pillar = (u,v) => [side*(2.49-.42*u-.11*v),1.41+1.36*u-.10*v,-1.32+1.05*u];
      const roof = (u,v) => [side*u*(2.07-.11*v),2.92-.15*u*u-.10*v,-.19-.08*u];
      const door = (u,v) => [side*(2.49+.095*sin(Math.PI*u)-.11*v),
        1.41-.22*u-v*(.91+.11*u),-1.32+2.68*u-.15*v];
      for (const surface of [pillar,roof,door]) {
        for (const v of [0,1]) curve(t=>surface(t,v),142,v ? .74 : 1.16);
        field(surface,75,surface===door ? 28 : 6,surface===door ? .3 : .66);
      }
      line(door(1,0),door(1,1),.86);
      for (const v of [.22,.27,.52]) curve(t=>door(t,v),128,.8,v===.27);
      line(door(.52,.36),door(.8,.36),1.15);
    }
    line([0,2.88,-.22],[0,2.69,-.24],1.25);
    bezel((x,y)=>[x,y+2.59,-.24],.38,.105,1.24);
    field((u,v)=>[(u-.5)*.72,2.5+.18*v,-.24],30,8,.35);

    // The dash sweeps back from both doors towards the windscreen.
    const dash = (u,v) => {
      const x=5*u-2.5;
      return [x,1.41+.12*sin(Math.PI*v)-.011*x*x,-1.34+v*(.73+.051*x*x)];
    };
    field(dash,166,33,.42);
    for (const v of [0,1]) curve(t=>dash(t,v),300,.98);
    for (const side of [-1,1]) {
      const trim = (t,h) => {
        const x = .24+side*(.77+(1.71-.24*side)*t);
        return [x,1.08+h+.14*t*t,-.35+.06*x*x];
      };
      field((u,v)=>trim(u,-.5+.65*v),67,21,.41);
      for (const h of [-.31,0,.063,.204]) curve(t=>trim(t,h),118,h===0?1.25:.81);
      for (let j=0;j<4;j++) curve(t=>trim(.72+.27*t,.085+.029*j),28,.78);
      curve(t=>trim(t,.022),104,.79,true);
      path([trim(1,.204),trim(1,-.31),trim(1,-.5),trim(0,-.5)],.82);
    }
    // Instrument cluster recessed behind the steering wheel.
    bezel((x,y)=>[x-1.23,1.54+y,-.545],.69,.329,1.1);
    for (const x of [-1.55,-.91]) {
      const dial = (t,r) => [x+r*cos(t),1.54+r*sin(t),-.52];
      curve(t=>dial((.9-1.8*t)*Math.PI+.5*Math.PI,.267),115,.97);
      for (let j=0;j<21;j++) {
        const a = (1.34-1.68*j/20)*Math.PI;
        line(dial(a,j%5 ? .217 : .179),dial(a,.24),1.08);
      }
      line(dial(0,0),dial(x < -1 ? .76*Math.PI : .3*Math.PI,.18),1.5,true);
    }

    // A tilted three-spoke steering wheel with a slightly flattened lower rim.
    const wheel = (x,y,z=0) => [-1.18+x,1.17+y,.81-.31*y+z];
    const rim = (a,b) => {
      const r=.625+.061*cos(b);
      return wheel(r*cos(a),Math.max(-.55,.625*sin(a))+.061*cos(b)*sin(a),.058*sin(b));
    };
    field((u,v)=>rim(u*tau,v*tau),176,15,.79);
    for (const b of [0,Math.PI]) curve(t=>rim(t*tau,b),275,1.16);
    bezel((x,y)=>wheel(x,y,.035),.226,.178,1.43);
    field((u,v)=>wheel((u-.5)*.42,(v-.5)*.28,.03),21,16,.72);
    for (const s of [-1,1]) {
      path([wheel(s*.19,.133),wheel(s*.575,.085),wheel(s*.55,-.075),wheel(s*.19,-.074)],1.28);
      line(wheel(s*.115,-.162),wheel(s*.058,-.51),1.17);
      for (let i=0;i<3;i++) line(wheel(s*(.29+i*.071),0),wheel(s*(.29+i*.071),.05),1.22);
    }

    // Climate controls on the center display.
    bezel(display,.823,.533,1.47);
    bezel(display,.785,.492,.82);
    screenStart = points.length;
    for (const x of choose ? [-.64,.64] : []) {
      curve(t=>display(x+.114*cos(t*tau),.114*sin(t*tau)),58,.85,true);
      line(display(x-.064,0),display(x+.064,0),1.85,true);
      if (x>0) line(display(x,-.064),display(x,.064),1.85,true);
    }
    for (let i=0;i<33;i++) {
      const h = i%4 ? .035 : .065;
      line(display((i-16)*.038,-.363),display((i-16)*.038,-.363+h),.82);
    }
    if (label) {
      const x=(value-1)*.456;
      line(display(x,-.385),display(x,-.262),2,true);
      curve(t=>display(x+.043*cos(t*tau),-.287+.043*sin(t*tau)),29,1.8,true);
    }
    // Vents, center console, cup holders and a rotary dial.
    for (let i=0;i<4;i++) line([-.41,.7+.038*i,-.14],[.87,.7+.038*i,-.14],.91);
    const deck = (x,z) => [.23+x,.55-.077*z,z];
    for (const s of [-1,1]) {
      path([display(s*.77,-.51),deck(.53*s,.14),deck(.52*s,1.66),[.23+.5*s,.1,1.66]],.98);
      line(deck(.46*s,.15),deck(.46*s,1.58),1.04);
      field((u,v)=>[.23+.52*s,.13+.31*v,.14+1.52*u],46,14,.34);
    }
    line([-.27,.1,1.66],[.73,.1,1.66],.78);
    field((u,v)=>[u-.27,.10+.32*v,1.66],32,11,.47);
    field((u,v)=>[.24+(u-.5)*(1.05+.43*v),.54+.4*v,.14-.35*v],42,20,.42);
    closed([deck(-.52,.14),deck(.52,.14),deck(.52,1.66),deck(-.52,1.66)],.86);
    field((u,v)=>deck(u-.5,.15+1.5*v),38,55,.35);
    for (const x of [-.2,.2]) for (const r of [.151,.182]) {
      curve(t=>deck(x+r*cos(t*tau),1.18+r*sin(t*tau)),82,.91);
    }
    for (const h of [0,.13]) circle([.22,.51+h,.5],.19,1.17);
    field((u,v)=>[.22+.19*cos(u*tau),.51+.13*v,.5+.19*sin(u*tau)],54,8,.74);
  }

  function glasses() {
    yaw = -.55; pitch = .39; center = 1.01; width = 5.55;
    target = [1.75,1.27,1.05];
    const round = n => n * (1.5 - .5*n*n);
    for (const s of [-1,1]) {
      const lens = (a, scale) => {
        const u = round(cos(a)), v = round(sin(a));
        return [s*(.93 + (.78 + .08*v)*scale*u),1 + .56*scale*v + .05*u,
          1.13 - .1*u - .07*u*u + .06*v];
      };
      for (const k of [1.08,1.04,.94,.91]) curve(t=>lens(t*tau,k),350,1.22);
      field((u,v)=>lens(u*tau,.94+.13*v),215,11,.65);
      field((u,v)=>lens(u*tau,Math.sqrt(v)*.91),125,30,.29,s===1);
      // The temples fold down towards the ends.
      const arm = (u,v) => [s*(1.82 - .17*u**2),1.38 - .2*v - .51*u**6,1.06 - 2.74*u];
      field(arm,105,12,.69);
      for (const v of [0,1]) curve(t=>arm(t,v),210,1.28);
      for (const z of [.92,.99]) line([s*1.56,1.47,z],[s*1.85,1.45,z],1.4);
      line([s*1.85,1.45,1],[s*1.85,1.14,1],1.4);
      for (const r of [.095,.065,.025]) circle([s*1.74,1.31,1.1],r,1.55,s===1,true);
    }
    for (const h of [1.13,1.24]) curve(t => [-.2+.4*t,h+.08*sin(Math.PI*t),1.17],48,1.5);
    // A viewfinder on the right lens.
    for (const x of [-1,1]) for (const y of [-1,1]) {
      path([[.93+x*.23,1+y*.27,1.19],[.93+x*.44,1+y*.27,1.19],[.93+x*.44,1+y*.1,1.19]],1.8,true);
    }
  }

  function pc() {
    yaw = -.55; pitch = .41; center = 1.39; width = 6.15;
    const panel = (x,y) => [x,.21+y,-1.04-.21*y];
    const rect = (p,x,y,w,h,light,warm) =>
      path([p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h),p(x,y)],light,warm);
    const base = (x,z) => [x,.18,z];
    for (const h of [.095,.18]) rect((x,z)=>[x,h,z],-1.79,-1.06,3.58,2.45,1.4);
    field((u,v)=>base(-1.79+3.58*u,-1.06+2.45*v),125,86,.45);
    for (let i=0; i<12; ++i) for (let j=0; j<5; ++j) rect(base,i*.261-1.545,j*.224-.84,.216,.182,.72);
    rect(base,-.62,.5,1.24,.746,1.27);
    rect(panel,-1.79,0,3.58,2.28,1.55);
    rect(panel,-1.7,.11,3.4,2.08,1);
    field((u,v)=>panel(3.58*u-1.79,2.28*v),125,82,.2);
    for (let i=0; i<3; ++i) rect(panel,-1.53,1.54-.48*i,.57,.34,i===value ? 1.8 : .8,i===value);
    anchors = [0,1,2].map(i => panel(-1.24,1.71-.48*i));
    target = anchors[value < 0 ? 1 : value];
    rect(panel,-.78,.4,2.28,1.47,.78);
    line(panel(-.6,1.65),panel(.37,1.65),1.38);
    line(panel(-.6,1.52),panel(.1,1.52),.76);
    const heights = [[2,5,3,4,8,7,10],[10,9,8,6,4,5,3],[3,5,8,4,7,9,6]][value < 0 ? 1 : value];
    if (value < 0) return;
    heights.forEach((h,i)=>{
      const x = -.55+i*.27;
      field((u,v)=>panel(x+u*.15,.59+v*h*.081),10,h*4,1,true);
      rect(panel,x,.59,.15,h*.081,.88,true);
    });
  }

  function robot() {
    yaw = -.48; pitch = .36; center = 1.32; width = 5.95;
    const desk = [[-2.14,.05,-.96],[2.14,.05,-.96],[2.14,.05,1.3],[-2.14,.05,1.3]];
    path([...desk,desk[0]],.82);
    field((u,v)=>[-2.14+4.28*u,.05,-.96+2.26*v],97,53,.29);
    const cylinder = (x,y,z,r,h,warm=false) => {
      for (const dy of [0,h]) circle([x,y+dy,z],r,1.35,warm);
      field((u,v)=>[x+r*cos(tau*u),y+h*v,z+r*sin(tau*u)],Math.ceil(195*r),Math.ceil(h*32),.73,warm);
    };
    cylinder(-1.36,.06,-.31,.54,.21);
    cylinder(-1.36,.27,-.31,.39,.34);
    const joint = (x,y,r) => {
      for (const z of [-.55,-.07]) circle([x,y,z],r,1.4,false,true);
      circle([x,y,-.06],r*.59,1.45,true,true);
      field((u,v)=>[x+r*cos(u*tau),y+r*sin(u*tau),-.55+.48*v],58,17,.65);
    };
    const arm = (a,b,r) => {
      const [x,y] = a, dx = b[0]-x, dy = b[1]-y, d = hypot(dx,dy);
      const p = (u,v,z) => [x+u*dx+v*r*dy/d,y+u*dy-v*r*dx/d,z];
      for (const v of [-1,1]) {
        for (const z of [-.48,-.14]) line(p(0,v,z),p(1,v,z),1.42);
        field((u,w)=>p(u,v,-.48+.34*w),56,12,.62);
      }
      field((u,w)=>p(u,w*2-1,-.14),62,16,.52);
    };
    const joints = [[-1.36,.62],[-.83,2.67],[.99,2.04],[1.1,1.46]];
    joints.forEach((p,i)=>{
      if (i) arm(joints[i-1],p,.226-.035*i);
      joint(...p,[.32,.29,.23,.16][i]);
    });
    for (const s of [-1,1]) {
      path([[1.1,1.43,-.31],[1.1+.23*s,1.25,-.31],[1.1+.23*s,1.02,-.31],[1.1+.16*s,.94,-.31]],1.7);
    }
    anchors = [-1.37,0,1.37].map(x => [x,.065,.84]);
    anchors.forEach((point,i) => circle(point,.36,i===value?1.25:.86,i===value));
    const x = (value-1)*1.37;
    cylinder(x,.075,.84,.205,.44,true);
    curve(t=>[x+.185+.16*sin(t*Math.PI),.3+.137*cos(t*Math.PI),.84],55,1.5,true);
    target = [x,.514,.84];
  }

  // The public arm transfers a sample from the feed tray to a user-selected
  // station. Both links retain their lengths while the pedestal rotates in yaw.
  function workstation(t = 1) {
    yaw = -.31; pitch = .40; center = 1.25; width = 6.2;
    const active = value >= 0;
    const ease = (a,b) => {
      const f = Math.min(1,Math.max(0,(t-a)/(b-a)));
      return f*f*(3-2*f);
    };
    const pick = ease(.10,.20), drop = ease(.78,.87);
    const lift = .80 * (ease(.20,.37)-ease(.62,.78));
    const travel = ease(.34,.66);
    const dest = (active ? value-1 : 0)*1.57;
    const x = dest*travel, z = .22+.55*travel;
    const gap = .302-.101*(pick-drop);
    const wrist = .97+lift+.39*(1-ease(0,.10)+ease(.87,1));
    const base = [-.65,.59,-.77];
    const run = hypot(x-base[0],z-base[2]);
    const bearing = Math.atan2(z-base[2],x-base[0]);
    const orient = (r,h,side=0) => [base[0]+r*cos(bearing)-side*sin(bearing),h,base[2]+r*sin(bearing)+side*cos(bearing)];
    const height = wrist-base[1], reach = hypot(run,height);
    const upper = 1.81, lower = 1.75;
    const angle = Math.atan2(height,run)+Math.acos((upper**2+reach**2-lower**2)/(2*upper*reach));
    const elbow = [upper*cos(angle),base[1]+upper*sin(angle)];
    const deck = (x,y,z,w,d,warm=false) => {
      const p = (u,v) => [x+(u-.5)*w,y,z+(v-.5)*d];
      path([p(0,0),p(1,0),p(1,1),p(0,1),p(0,0)],1.12,warm);
    };
    const drum = (cx,y,cz,r,h,warm=false) => {
      for (const dh of [0,h]) circle([cx,y+dh,cz],r,1.25,warm);
      field((u,v)=>[cx+r*cos(u*tau),y+v*h,cz+r*sin(u*tau)],80,12,.76,warm);
    };
    deck(0,0,0,4.7,2.84);
    deck(0,.07,0,4.7,2.84);
    field((u,v)=>[(u-.5)*4.7,.07,(v-.5)*2.84],126,68,.32);
    for (const side of [-1,0,1]) {
      const selected = active && value===side+1;
      for (const a of [.89,1.05]) deck(side*1.57,.085,.77,a,a*.86,selected);
      if (selected) field((u,v)=>[dest+(u-.5)*.88,.09,.77+(v-.5)*.7],32,24,.48,true);
    }
    drum(base[0],.08,base[2],.48,.19);
    drum(base[0],.27,base[2],.36,.32);
    function hinge([r,h],radius) {
      for (const s of [-1,1]) {
        for (const k of [.61,1]) curve(a=>orient(r+cos(a*tau)*radius*k,h+sin(a*tau)*radius*k,s*.23),95,1.48,k<1);
      }
      field((a,b)=>orient(r+cos(a*tau)*radius,h+sin(a*tau)*radius,(b-.5)*.46),68,17,.84);
    }
    function link([r0,y0],[r1,y1],radius) {
      const dr = r1-r0, dy = y1-y0, d=hypot(dr,dy);
      const pos = (u,v,w) => orient(r0+u*dr+radius*v*dy/d,y0+u*dy-radius*v*dr/d,.17*w);
      for (const side of [-1,1]) {
        for (const edge of [-1,1]) line(pos(0,side,edge),pos(1,side,edge),1.6);
        field((u,v)=>pos(u,side,2*v-1),70,12,.67);
        field((u,v)=>pos(u,2*v-1,side),70,12,.63);
        line(pos(.15,0,side),pos(.85,0,side),1.16,true);
      }
    }
    link([0,base[1]],elbow,.2);
    link(elbow,[run,wrist],.16);
    hinge([0,base[1]],.3);
    hinge(elbow,.25);
    hinge([run,wrist],.19);
    drum(x,wrist-.37,z,.136,.29);
    for (const s of [-1,1]) {
      for (const dz of [-.071,.071]) {
        path([[x,wrist-.34,z+dz],[x+gap*s,wrist-.46,z+dz],[x+gap*s,wrist-.68,z+dz]],1.55,true);
      }
      field((u,v)=>[x+gap*s,wrist-.46-.22*u,z+(v-.5)*.14],18,13,1.16,true);
    }
    if (active) {
      drum(x,.10+lift,z,.196,.32,true);
      circle([x,.431+lift,z],.122,1.6,true);
      for (let i=0;i<48;i++) {
        const u=i/48;
        dot([u*dest,.14+.43*sin(u*Math.PI),.22+.55*u],.85,true);
      }
    }
    target = [x,.42+lift,z];
  }

  let room;
  function speakers() {
    room ??= buildParticles();
    yaw = 0; pitch = .34; center = 1.12; width = 5.45;
    target = [CENTERS[value][0], .96, CENTERS[value][2]+1.4];
    for (const {slot, start, count} of room.layers) {
      if (slot > 2) continue;
      for (let i=start; i<start+count; ++i) {
        const [x,y,z] = room.pos.subarray(i*3, i*3+3);
        const light = room.meta[4*i] === 5 ? .12 : .37 + room.normals[3*i+1]*.17;
        dot([x,y,z + 1.4], light * (value === slot ? 1.7 : .76), value === slot);
      }
    }
  }

  let playback, pulseFrame;
  function draw(t) {
    const w = canvas.width, h = canvas.height;
    if (!w || !h) return;
    const tall = name === "pc" || name === "robot";
    const scale = Math.min(w/width, h/(name === "robot" && !choose ? 3.87 : tall ? 4.35 : name === "glasses" ? 3.18 : 3.96));
    const a = yaw + turn + .11*t, b = pitch + tilt + .04*t;
    const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    const mid = h*.49;
    // Read the sample's measured amplitude envelope at the actual media time.
    const progress = playback ? playback.audio.currentTime / playback.audio.duration : 0;
    const power = playback ? playback.wave[Math.floor(progress * playback.wave.length)] || 0 : 0;
    const sweep = width * (progress - .5);
    ctx.clearRect(0,0,w,h);
    const projection = (x,y,z) => {
      const depth = z*ca-x*sa;
      return [w/2+(x*ca+z*sa)*scale, mid-((y-center)*cb-depth*sb)*scale];
    };
    const [tx,ty] = projection(...target);
    const screenVisible = name === "cockpit" && ca > .18;
    projected = name === "cockpit" && !screenVisible ? [] : anchors.map(p => projection(...p));
    const glow = ctx.createRadialGradient(tx,ty,0,tx,ty,scale*1.4);
    glow.addColorStop(0,value < 0 ? "#a0a8b511" : "#f6bd6c28");
    glow.addColorStop(1,"#f6bd6c00");
    ctx.fillStyle = glow;
    ctx.fillRect(0,0,w,h);
    const px = Math.max(scale/94,.9);
    const groundY = mid + (name === "glasses" ? .74 : center)*scale*cb;
    for (let j=1; j<16; ++j) {
      const r = scale*(.32+.16*j);
      ctx.fillStyle = silver;
      for (let k=0; k<j*22; ++k) {
        const theta = k*tau/(j*22)+.2*j;
        const y = groundY+r*sb*sin(theta);
        ctx.globalAlpha = (tall ? .12 : .19)*sin(j*Math.PI/16)*Math.min(1,Math.max(0,(h-y)/(.12*h)));
        ctx.fillRect(w/2+r*cos(theta),y,px,px);
      }
    }
    for (let i=0; i<points.length; i++) {
      if (i === screenStart && screenVisible) {
        // Hide the dashboard behind the screen, leaving its outer rim visible.
        ctx.save();
        ctx.transform(ca,-sa*sb,.28*sa,cb+.28*ca*sb,tx,ty);
        ctx.globalAlpha = .98*(1-t);
        ctx.fillStyle = "#171613";
        ctx.beginPath();
        ctx.roundRect(-.778*scale,-.485*scale,1.556*scale,.97*scale,.16*scale);
        ctx.fill();
        ctx.restore();
      }
      const p = points[i];
      const depth = p.z*ca-p.x*sa;
      const size = p.size * px * (p.warm && value >= 0 ? 1.12 : 1);
      // A traveling wave settles each layer from left to right.
      const scatter = scale * t * t * (1 + .23*p.x);
      const intensity = t > 0 ? Math.max(0,1-Math.abs(p.x+6*t-3)/.52) : 0;
      const pulse = power && Math.max(0,1-Math.abs(p.x*ca+p.z*sa-sweep)/.59)*power;
      ctx.globalAlpha = Math.min(1,p.light * (.87 + .146*depth + .52*intensity + pulse)) * (1-t*.78);
      ctx.fillStyle = value >= 0 && (p.warm || intensity>.68 || pulse>.26) ? gold : silver;
      ctx.fillRect(w/2+(p.x*ca+p.z*sa)*scale + scatter*(p.size-1.2),
        mid-((p.y-center)*cb-depth*sb)*scale + scatter*(p.light-.52),size,size);
    }
    ctx.globalAlpha = 1;
    if (name === "cockpit") {
      // Project the temperature with the screen, including its backward tilt.
      if (screenVisible) {
        ctx.save();
        ctx.transform(ca,-sa*sb,.28*sa,cb+.28*ca*sb,tx,ty);
        ctx.fillStyle = label ? gold : silver;
        ctx.textBaseline = "middle";
        ctx.textAlign = "center";
        ctx.font = "550 " + scale*.348 + "px system-ui, sans-serif";
        ctx.fillText(label.replace(" ","") || "– –",0,0,scale*.89);
        ctx.restore();
      }
      return;
    }
    if (value < 0 || name === "room") return;
    if (name === "pc" && !choose && ca > .2 && label) {
      const [x,y] = projection(1.03,1.94,-1.4);
      ctx.save();
      ctx.transform(ca,-sa*sb,.21*sa,cb+.21*ca*sb,x,y);
      ctx.fillStyle=gold;
      ctx.font="650 "+scale*.28+"px ui-monospace,monospace";
      ctx.fillText(label.padStart(2,"0"),-.22*scale,.09*scale);
      ctx.restore();
    }
    if (name === "robot" && !choose) return;
    ctx.strokeStyle = gold;
    ctx.lineWidth = px;
    ctx.beginPath();
    ctx.arc(tx,ty,px*9,0,tau);
    ctx.stroke();
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(tx,ty,px*3.7,0,tau);
    ctx.fill();
    if (name === "glasses" && label && ca > .4) {
      // Place the example parking sign in the plane of the lens.
      const [x,y] = projection(.93,1,1.19);
      ctx.save();
      ctx.transform(ca-.1*sa,-(sa+.1*ca)*sb-.05*cb,0,cb,x,y);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "600 " + scale*.23 + "px ui-monospace, monospace";
      ctx.fillText(label.replace(" · ","–"),0,0,scale*.77);
      ctx.restore();
    }
  }

  let duration, scatterAmount, motion = null;
  function animate(now) {
    start ??= now;
    const t = reduced.matches ? 0 : Math.max(0,1-(now-start)/duration);
    if (!last || now-last>30 || !t) {
      draw(t*t*scatterAmount);
      last = now;
    }
    frame = t ? requestAnimationFrame(animate) : null;
  }
  function refresh() {
    if (motion) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { frame = null; draw(0); });
  }
  new ResizeObserver(() => {
    const ratio = Math.min(2,devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth*ratio);
    canvas.height = Math.round(canvas.clientHeight*ratio);
    if (name && !frame) refresh();
  }).observe(canvas);
  const clamp = (n, bound) => Math.max(-bound,Math.min(bound,n));
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {x:e.clientX, y:e.clientY, turn, tilt};
  };
  canvas.onpointermove = e => {
    if (drag && canvas.hasPointerCapture(e.pointerId)) {
      turn = drag.turn + (e.clientX-drag.x)*.009;
      tilt = clamp(drag.tilt+(e.clientY-drag.y)*.004,.29);
      refresh();
    }
  };
  canvas.onpointerup = e => {
    if (!choose || !drag || !e.isPrimary || hypot(e.clientX-drag.x,e.clientY-drag.y)>5) return;
    const r = canvas.getBoundingClientRect();
    const distances = projected.map(([x,y]) =>
      hypot(x*r.width/canvas.width+r.x-e.clientX,y*r.height/canvas.height+r.y-e.clientY));
    const best = Math.min(...distances);
    if (name === "cockpit") {
      const button = distances.indexOf(best);
      if (best < Math.max(17,r.width*.055)) choose(Math.min(2,Math.max(0,value+(button ? 1 : -1))));
    } else if (best < Math.max(18,r.width*.088)) choose(distances.indexOf(best));
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onkeydown = e => {
    if (e.key === "ArrowLeft") turn -= .15;
    else if (e.key === "ArrowRight") turn += .15;
    else if (e.key === "Home") turn = tilt = 0;
    else return;
    e.preventDefault();
    refresh();
  };
  canvas.ondblclick = () => { turn = tilt = 0; refresh(); };

  function show(device, choice, readout) {
    if (name === device && value === choice && label === readout) return;
    const changed = name !== device;
    if (changed) turn = tilt = 0;
    show.stop();
    name = device;
    value = choice;
    label = readout;
    anchors = [];
    screenStart = null;
    seed = 76;
    points = [];
    ({room: speakers, cockpit, glasses, pc, robot: choose ? robot : workstation})[name]();
    if ((changed || !choose) && !reduced.matches) {
      duration = changed ? 830 : 460;
      scatterAmount = changed ? 1 : .35;
      start = last = null;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(animate);
    } else refresh();
  };
  show.playback = (audio, wave) => {
    cancelAnimationFrame(pulseFrame);
    if (!audio || reduced.matches || !name) {
      if (playback && name && !frame) refresh();
      playback = null;
      return;
    }
    const peak = Math.max(...wave,1);
    playback = {audio, wave: wave.map(x => Math.sqrt(x/peak))};
    let lastDraw = 0;
    const sweep = now => {
      if (now-lastDraw > 40 && !frame && !audio.paused) {
        draw(0);
        lastDraw = now;
      }
      pulseFrame = requestAnimationFrame(sweep);
    };
    pulseFrame = requestAnimationFrame(sweep);
  };
  show.stop = () => {
    show.playback(null);
    cancelAnimationFrame(frame);
    frame = null;
    motion = null;
    name = null;
  };
  show.move = onComplete => {
    if (name !== "robot" || value < 0 || choose) return;
    cancelAnimationFrame(frame);
    motion = {since:performance.now(), last:0};
    function next(now) {
      if (!motion) return;
      const progress = reduced.matches ? 1 : Math.min(1, (now-motion.since)/3100);
      if (now-motion.last >= 32 || progress === 1) {
        points.length = 0;
        seed = 76;
        workstation(progress);
        draw(0);
        motion.last = now;
      }
      if (progress < 1) frame = requestAnimationFrame(next);
      else {
        motion = frame = null;
        onComplete();
      }
    }
    frame = requestAnimationFrame(next);
  };
  return show;
}
