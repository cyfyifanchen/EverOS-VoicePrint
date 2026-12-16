"use strict";

// Sample the outlines and surfaces of each device once, then project the same
// particles from any angle. Coordinates are in device space with Y pointing up.
function deviceArt(canvas, choose) {
  const ctx = canvas.getContext("2d");
  const tau = Math.PI * 2, {sin, cos, hypot} = Math;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const silver = "#e2e5e6", gold = "#ffcf8d";
  let points, seed, target, yaw, pitch, center, width;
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

  function car() {
    yaw = .68; pitch = .32; center = .74; width = 5.9;
    target = [-.53, 1.02, .65];
    // Longitudinal sections of the body. The glass tapers in above the beltline.
    const profile = [
      [-2.4,.74,.72,.62], [-2.22,.89,.91,.74], [-1.65,.98,1,.87],
      [-1.16,1.02,.99,.9], [-.43,1.55,.97,.77], [.02,1.63,.97,.75],
      [.68,1.59,.98,.76], [1.54,1.1,1,.87], [2.17,1,.96,.83], [2.35,.84,.84,.74]
    ];
    const arch = x => .41 + Math.sqrt(Math.max(0, .456 ** 2 - (Math.abs(x) - 1.5) ** 2));
    for (const s of [-1, 1]) {
      const near = s > 0 ? 1 : .23;
      for (let j = 1; j < profile.length; ++j) {
        const a = profile[j - 1], b = profile[j];
        const section = u => a.map((n,i) => n + u * (b[i] - n));
        const glass = j === 4 || j === 7;
        const roof = (u,v) => {
          const [x,y,,w] = section(u);
          return [x,y - .09 * v * v, s * w * v];
        };
        const side = (u,v) => {
          const [x,y,w] = section(u);
          const low = Math.max(.24, arch(x) > .41 ? arch(x) : .24);
          return [x,low + (Math.min(.86 + .036 * (x + 1),y - .1) - low) * v,
            s * (w - .04 * cos(tau * v))];
        };
        const count = Math.ceil(31 * (b[0] - a[0]));
        field(roof, count, 30, glass ? .26 : .58, glass && j === 4);
        field(side, count, 23, .48 * near);
        curve(t => roof(t,1), count * 3, 1.45 * near);
        curve(t => side(t,1), count * 3, 1.22 * near);
        if (j === 4 || j === 7 || j === 1 || j === 9) {
          for (const end of [0,1]) curve(t => roof(end,t),64,.94);
        }
        if (j >= 4 && j <= 7) {
          const pane = (u,v) => roof(u,1).map((n,i) => n * v + side(u,1)[i] * (1 - v));
          field(pane, count, 17, .25 * near, true);
          if (j === 5 || j === 7) curve(t => pane(1,t), 46, 1.3 * near);
        }
      }
      for (const x of [-1.5, 1.5]) {
        const hub = [x,.41,s * 1.012];
        for (const r of [.41,.388,.312,.28,.08]) circle(hub,r,near * 1.28,false,true);
        curve(t => [x + .456 * cos(t * Math.PI),.41 + .456 * sin(t * Math.PI),s],110,1.4 * near);
        field((u,v) => [x + .4 * cos(tau*u),.41 + .4 * sin(tau*u),s * (.8 + .2*v)],92,9,.47 * near);
        for (let i = 0; i < 10; ++i) {
          const a = tau * i / 10;
          line(hub,[x + .28 * cos(a),.41 + .28 * sin(a),hub[2]],.84 * near);
        }
      }
      line([-.99,.24,s],[.99,.24,s],near);
      line([-.01,.26,s],[.03,1.51,.76*s],near);
      for (const x of [-.3,.75]) line([x,.76,1.02*s],[x+.19,.76,1.02*s],near);
      path([[-2.38,.59,.17*s],[-2.41,.62,.73*s],[-2.16,.7,.92*s]],2,true);
      line([-2.37,.26,0],[-2.37,.26,.76*s],1);
      for (let i=0; i<6; ++i) line([-2.39,.31+i*.035,0],[-2.39,.31+i*.035,.61*s],.5);
      path([[-.9,.96,.85*s],[-.84,1.02,1.15*s],[-.7,1,1.14*s],[-.9,.96,.85*s]],1.25);
    }
    // Airflow above the dashboard.
    for (let j = -3; j <= 3; ++j) {
      curve(t => [-.92 + t, .97 + .047 * j + .145 * sin(Math.PI*t), .38 + .14*j],66,.6+.25*value,true);
    }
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
    target = anchors[value];
    rect(panel,-.78,.4,2.28,1.47,.78);
    line(panel(-.6,1.65),panel(.37,1.65),1.38);
    line(panel(-.6,1.52),panel(.1,1.52),.76);
    const heights = [[2,5,3,4,8,7,10],[10,9,8,6,4,5,3],[3,5,8,4,7,9,6]][value];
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
function draw(t) {
    const w = canvas.width, h = canvas.height;
    if (!w || !h) return;
    const tall = name === "pc" || name === "robot";
    const scale = Math.min(w/width, h/(tall ? 4.55 : 3.96));
    const a = yaw + turn + .11*t, b = pitch + tilt + .04*t;
    const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    const mid = h*.49;
    ctx.clearRect(0,0,w,h);
    const projection = (x,y,z) => {
      const depth = z*ca-x*sa;
      return [w/2+(x*ca+z*sa)*scale, mid-((y-center)*cb-depth*sb)*scale];
    };
    const [tx,ty] = projection(...target);
    projected = anchors.map(p => projection(...p));
    const glow = ctx.createRadialGradient(tx,ty,0,tx,ty,scale*1.1);
    glow.addColorStop(0,"#f6bd6c1f");
    glow.addColorStop(1,"#f6bd6c00");
    ctx.fillStyle = glow;
    ctx.fillRect(0,0,w,h);
    const px = Math.max(scale/93,.82);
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
    for (const p of points) {
      const depth = p.z*ca-p.x*sa;
      const size = p.size * px;
      const scatter = scale * t * t * .65;
      ctx.globalAlpha = Math.min(1,p.light * (.83 + .146*depth)) * (1-t*.78);
      ctx.fillStyle = p.warm ? gold : silver;
      ctx.fillRect(w/2+(p.x*ca+p.z*sa)*scale + scatter*(p.size-1.2),
        mid-((p.y-center)*cb-depth*sb)*scale + scatter*(p.light-.52),size,size);
    }
    ctx.globalAlpha = 1;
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

  function animate(now) {
    start ??= now;
    const t = reduced.matches ? 0 : Math.max(0,1-(now-start)/690);
    if (!last || now-last>30 || !t) {
      draw(t*t);
      last = now;
    }
    frame = t ? requestAnimationFrame(animate) : null;
  }
  function refresh() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { frame = null; draw(0); });
  }
  new ResizeObserver(() => {
    const ratio = Math.min(2,devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth*ratio);
    canvas.height = Math.round(canvas.clientHeight*ratio);
    if (points && !frame) refresh();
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
    if (!drag || !e.isPrimary || hypot(e.clientX-drag.x,e.clientY-drag.y)>5) return;
    const r = canvas.getBoundingClientRect();
    const distances = projected.map(([x,y]) =>
      hypot(x*r.width/canvas.width+r.x-e.clientX,y*r.height/canvas.height+r.y-e.clientY));
    const best = Math.min(...distances);
    if (best < Math.max(18,r.width*.088)) choose(distances.indexOf(best));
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

  return (device, choice, readout) => {
    if (name === device && value === choice && label === readout) return;
    const changed = name !== device;
    if (changed) turn = tilt = 0;
    name = device;
    value = choice;
    label = readout;
    anchors = [];
    seed = 76;
    points = [];
    ({car, glasses, pc, robot})[name]();
    if (changed && !reduced.matches) {
      start = last = null;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(animate);
    } else refresh();
  };
}
