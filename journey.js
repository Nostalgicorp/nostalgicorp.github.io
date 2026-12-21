(() => {
  const track = document.querySelector('.journey');
  const stage = track.querySelector('.stage');
  const canvas = document.querySelector('#scene');
  const screen = canvas.getContext('2d', {alpha:false});
  // Keep separate pixel grids so a transition never resizes a buffer on every frame.
  const frames = Array.from({length:3}, () => document.createElement('canvas'));
  let ctx;
  const heading = stage.querySelector('h2');
  const buttons = [...stage.querySelectorAll('button')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const titles = [
    'A few pixels.\nA whole world.',
    'The sky fills\nwith color.',
    'The horizon\nhas depth.',
    'You’re back\nwhere it began.'
  ];
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => x * x * (3 - 2 * x);
  const noise = x => Math.abs(Math.sin(x * 253.8721 + 72.83) * 678.34) % 1;
  const backdrops = [null, new Image(), new Image(), document.querySelector('.sky')];
  backdrops[1].src = 'assets/sixteen.webp';
  backdrops[2].src = 'assets/polygon.webp';
  const comparison = document.querySelector('.comparison canvas');
  const pixel = comparison.getContext('2d');
  function drawStudy() {
    pixel.drawImage(backdrops[3], 0, 0, comparison.width, comparison.height);
  }
  if (backdrops[3].naturalWidth) drawStudy();
  else backdrops[3].addEventListener('load', drawStudy);

  function box(color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function polygon(color, ...points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fill();
  }

  // Scanline shapes keep the first sky on a fixed pixel grid, even on tall screens.
  function eightBit(w, h, travel) {
    const sky = ['#110e31','#201347','#302067','#4e2786','#7935a3','#b748ae','#eb609c','#ff966c'];
    sky.forEach((c, i) => box(c, 0, i ? h * (.32 + i * .04) : 0, w, h));
    for (let n = 0; n < 135; n++) {
      const x = noise(n) * w, y = noise(n + 375) * h * .5;
      box(n % 3 ? '#9a86f8' : '#fff2d1', x, y, 1, 1);
      if (n % 14 === 1) {
        box('#edcfff', x - 1, y, 3, 1);
        box('#edcfff', x, y - 1, 1, 3);
      }
    }
    const cx = w * .91 - travel * 5, cy = .16 * h, r = h * .43;
    for (let y = 0; y < h; y++) {
      const radius = Math.sqrt(r ** 2 - (cy - y) ** 2);
      if (!radius) continue;
      const left = cx - radius;
      box('#ffb6f0', left, y, radius * 2, 1);
      box('#9960df', left + 2, y, radius * 2 - 4, 1);
      box('#6633ad', left + radius * .11, y, radius * 1.89, 1);
      box('#472384', left + radius * .36, y, radius * 1.62, 1);
      if (y % 11 < 3) box('#8144c7', left + radius * .16, y, radius * .58, 1);
    }
    for (let x = 0; x < w; x++) {
      const dx = (x - cx) / h;
      const y = cy - dx * h * .38 + Math.sqrt(Math.max(0, .52 ** 2 - dx ** 2)) * h * .54;
      if (dx < -.52) continue;
      box('#dd94f1',x,y,1,2);
      box('#ffcaea',x,y+3,1,4);
      box('#ab67f2',x,y+9,1,1);
    }
    const sun = w * .62;
    for (let i = -9; i < 9; i++) {
      const k = Math.sqrt(81 - i*i);
      box('#fff3ba', sun-k, h*.61+i, k*2, 1);
    }
    for (let layer = 0; layer < 3; layer++) {
      for (let x = 0; x < w; x++) {
        const u = x + layer * 77 + travel * (12 + layer * 16);
        const y = (.64 + .052 * layer) * h - Math.abs(Math.sin(u * .046) * 8 + Math.cos(u * .148) * 3);
        box(['#99419a','#5d2f8c','#32195f'][layer],x,y,1,h-y);
      }
    }
    for (let i = 0; i < 27; i++) {
      const x = w * .48 + i - travel * 18;
      const y = h*.69 - (i === 15 ? 18 : noise(i)*8);
      box('#301454', x, y, 2, 14);
      box('#ffae77',x,y,1,1);
    }
  }

  function terrain(w, h, p, era) {
    const foot = Math.round(h * .77);
    const step = Math.max(3, Math.round(h * .053));
    const offset = p * h * 2.6;
    const start = Math.floor(offset / step);
    box('#171029', 0, foot, w, h);
    for (let i = start; i < start + w / step + 2; i++) {
      const x = Math.round(i * step - offset), y = foot + noise(i + 51) * step * .5;
      if (era < 2) {
        box('#895896',x,foot,step,step*.32);
        box('#f19b95',x,foot,step,1);
        box('#492568',x,foot+2,step,step*.25);
        box('#362053',x,y+3,step*.66,step*.59);
        box('#282044',x+step*.25,y+step*.74,step*.8,step*.71);
        if (i % 5 === 2) {
          for (let j=0; j<6; j++) box(j % 2 ? '#f7a577' : '#aa609c', x+j, foot-noise(i+j)*step*.5, 1, step*.33);
        }
      } else {
        polygon('#493155',x,foot,x+step,foot,x+step*.45,y+step);
        polygon('#855777',x,foot,x+step,foot,x+step*.2,y+step*.25);
        polygon('#302044',x,foot,x-step*.55,y+step,x+step*.45,y+step);
        polygon('#ffc6a0',x,foot,x+step,foot,x+step*.2,foot+2);
      }
    }
  }

  // Project faceted suit parts orthographically, sorting faces from far to near.
  // The model turns away from the viewer before settling into the final pose.
  function lowPolySuit(phase, stride, turn, lift) {
    const angle = turn * Math.PI / 2;
    const c = Math.cos(angle), s = Math.sin(angle);
    const faces = [];
    const suit = ['#544364','#9586a0','#c9b7c1','#fff1d3','#fff9ed'];
    const trim = ['#16132b','#241c37','#3e3453','#675878','#ab8f8b'];
    const glass = ['#16142c','#281b43','#664973','#f5955b','#ffe29d'];
    const orange = ['#a33516','#df4617','#ff6d16','#ff9632','#ffd373'];
    const project = ([x,y,z]) => [x*c+z*s, y, z*c-x*s];
    function face(points, palette) {
      const vertices = points.map(project);
      const [a,b,d] = vertices;
      const u = b.map((v,i) => v-a[i]), v = d.map((v,i) => v-a[i]);
      const nx = u[1]*v[2]-u[2]*v[1], ny = u[2]*v[0]-u[0]*v[2], nz = u[0]*v[1]-u[1]*v[0];
      const brightness = (-.7*nx-.7*ny+.15*nz) * Math.sign(nz) / (Math.hypot(nx,ny,nz)||1);
      const color = palette[Math.round(clamp(.44+brightness*.57)*4)];
      faces.push({vertices, color, depth:vertices.reduce((sum,v)=>sum+v[2],0)/vertices.length});
    }
    function part(a,b,r1,r2,palette,segments=8) {
      function section([x,y,z],r) {
        return Array.from({length:segments},(_,i) => {
          const t = (i+.5)*Math.PI*2/segments;
          return [x+Math.cos(t)*r, y, z+Math.sin(t)*r];
        });
      }
      const top = section(a,r1), base = section(b,r2);
      for(let i=0; i<segments; i++) {
        const n = (i+1)%segments;
        face([top[i],top[n],base[n],base[i]],palette);
      }
    }
    const at = (y,x=0,z=0) => [x,y-lift,z];
    for (const sign of [-1,1]) {
      const swing = sign*Math.cos(phase)*stride;
      const raise = Math.max(0,sign*Math.sin(phase))*11*stride;
      const knee = [swing*9+raise*.7,-23-raise*.5,sign*7];
      const foot = [swing*17,-7-raise,sign*9];
      part(at(-47,0,sign*6),knee,7,6,suit);
      part(knee,[knee[0],knee[1]+4,knee[2]],6.4,6.5,trim);
      part([knee[0],knee[1]+4,knee[2]],foot,6.7,5,suit);
      part(foot,[foot[0]+2,-raise,foot[2]],6,7,trim);
      const elbow = at(-51,-swing*11,sign*16);
      const wrist = at(-39-Math.abs(swing)*5,-swing*12+4*stride,sign*16);
      part(at(-70,0,sign*12),elbow,6,4.6,suit);
      part(elbow,wrist,5,4,suit);
      part(wrist,[wrist[0]+1,wrist[1]+6,wrist[2]],4.4,4,trim);
    }
    part(at(-75),at(-66),8,15,suit);
    part(at(-66),at(-46),15,11,suit);
    part(at(-46),at(-40),12,12,trim);
    part(at(-70,-10),at(-65,-11),5,9,trim);
    part(at(-65,-11),at(-46,-11),9,9,suit);
    part(at(-60,-11),at(-57,-11),9.3,9.3,trim);
    part(at(-47,-11),at(-44,-10),9,6,trim);
    part(at(-79),at(-71),10,13,orange);
    part(at(-100),at(-96),3,9,suit,12);
    part(at(-96),at(-90),9,11,suit,12);
    part(at(-90),at(-83),11,10,suit,12);
    part(at(-83),at(-78),10,7,trim,12);
    part(at(-95,6),at(-89,6),5,7,glass);
    part(at(-89,6),at(-82,6),7,5,glass);
    faces.sort((a,b)=>a.depth-b.depth);
    for (const {vertices,color} of faces) {
      polygon(color,...vertices.flatMap(([x,y])=>[x,y]));
      ctx.lineWidth = .28;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    // The scarf trails the shoulders with a travelling wave through the cloth.
    const length = 48 * Math.cos(turn*Math.PI);
    for (let j=0;j<18;j++) {
      const hem = t => [(-7-length*t)*Math.cos(turn*Math.PI*.12),-76-lift+t*(Math.sin(phase*.46-t*6)*4-6)];
      const [x,y]=hem(j/18), [a,b]=hem((j+1)/18);
      polygon('#f85316',x,y,a,b,a,b+6-j/6,x,y+6-j/6);
      polygon('#ff9e30',x,y,a,b,a,b+1.5,x,y+1.5);
    }
  }

  const sprite = [
    '...kkkkk....',
    '..kwwwwwk...',
    '.kwwwwwwwk..',
    '.kswkkkkkkk.',
    '.kswkbbbwkk.',
    '.kswkkkkkkk.',
    '..kswwwwwk..',
    '..krrrrrrk..',
    '.ksswwwsk...',
    '.kwskwwwk...',
    '.kswkswwk...',
    '.kswksssk...',
    '..kkkkkkk...'
  ];
  function pixelSuit(x, foot, phase, stride) {
    const colors = {k:'#1d103b',w:'#fff8df',s:'#9d86d2',b:'#6ae8ff',r:'#ff591b'};
    const unit = 2;
    const step = Math.round(Math.cos(phase)*stride*2);
    ctx.save();
    ctx.translate(Math.round(x),Math.round(foot));
    ctx.scale(unit,unit);
    for (const side of [-1,1]) {
      const leg = side*(step+2);
      const up = Math.round(Math.max(0,side*Math.sin(phase)*stride*2));
      box(colors.k,leg-2,-6,4,6-up);
      box(colors.s,leg-1,-5,2,4-up);
      box(colors.k,leg-2,-2-up,5,2);
    }
    ctx.translate(-6,-18-Math.abs(step)%2);
    for (let i=0;i<8;i++) {
      const y = 7+Math.round(Math.sin(phase-i*.5));
      box(colors.r,3-i,y,1,2);
      box('#ffbf56',3-i,y,1,1);
    }
    sprite.forEach((row,y)=>[...row].forEach((key,x)=>{
      if (colors[key]) box(colors[key],x,y,1,1);
    }));
    box(colors.k,4-step,9,4,4);
    box(colors.w,5-step,9,2,3);
    ctx.restore();
  }

  // Joint positions in suit space. The stance foot plants as the other knee lifts.
  function explorer(x, foot, size, p, era) {
    const phase = p * Math.PI * 26;
    const turn = ease(clamp((p - .625) / .175));
    const stride = (1 - turn) * clamp(p * 35);
    if (era === 0) return pixelSuit(x,foot,phase,stride);
    const lift = Math.abs(Math.sin(phase)) * 2.8 * stride;
    const dark = '#201535', shade = '#83789f', light = '#fff1d5';
    ctx.save();
    ctx.translate(Math.round(x),Math.round(foot));
    ctx.scale(size/100,size/100);
    if (era === 2) {
      lowPolySuit(phase,stride,turn,lift);
      ctx.restore();
      return;
    }
    function limb(ax,ay,bx,by,r,c) {
      const angle = Math.atan2(by-ay,bx-ax), dx = Math.sin(angle)*r, dy = -Math.cos(angle)*r;
      polygon(dark,ax+dx,ay+dy,bx+dx,by+dy,bx-dx,by-dy,ax-dx,ay-dy);
      polygon(c,ax+dx*.73,ay+dy*.73,bx+dx*.73,by+dy*.73,bx-dx*.73,by-dy*.73,ax-dx*.73,ay-dy*.73);
      if (era > 0) polygon('#c7b8cf',ax+dx*.7,ay+dy*.7,bx+dx*.7,by+dy*.7,bx,by);
    }
    function leg(side) {
      const swing = side * Math.cos(phase) * stride;
      const raise = Math.max(0,side*Math.sin(phase)) * 12 * stride;
      const hip = side * (4 + turn * 3);
      const boot = side * (7 + 4*turn) + swing*14;
      const knee = (hip+boot)*.5 + raise*.72;
      const c = side < 0 ? shade : light;
      limb(hip,-40-lift,knee,-22-raise*.5,8,c);
      limb(knee,-22-raise*.5,boot,-5-raise,7,c);
      box(dark,boot-6,-9-raise,14,9);
      box(shade,boot-4,-9-raise,9,5);
    }
    function arm(side) {
      const sx = side * (8+turn*7);
      const ex = sx - side*Math.cos(phase)*stride*13;
      const hand = ex + stride*6;
      limb(sx,-63,ex,-48,7,side < 0 ? shade : light);
      limb(ex,-48,hand,-37-Math.abs(ex-sx)*.5,6,light);
      box(dark,hand-4,-40-Math.abs(ex-sx)*.5,9,9);
    }
    leg(-1);
    leg(1);
    ctx.translate(0,-lift);
    arm(-1);
    polygon(dark,-15,-68,12,-68,14,-35,-14,-35);
    box(light,-10,-64,21,23);
    box(shade,-11,-60,6,19);
    arm(1);
    box(dark,-18,-65,11,25);
    box(shade,-16,-63,7,20);
    box(light,-16,-63,7,4);
    box('#ffa067',-15,-55,5,3);
    const radius = 16;
    const headY = -100+radius;
    function helmet(r, color, dx, dy) {
      const points = [];
      for (let i=0;i<12;i++) {
        const a = i*Math.PI/6;
        points.push(Math.cos(a)*r+dx,Math.sin(a)*r+headY+dy);
      }
      polygon(color,...points);
    }
    helmet(radius+1,dark,0,0);
    helmet(radius-1,light,0,0);
    helmet(radius-3,shade,-1,2);
    const visor = (radius*1.26)*(1-turn);
    if (visor>2) {
      box('#221833',radius-visor,headY-5,visor,12);
      box('#77dcff',radius-visor+2,headY-4,visor*.64,3);
    }
    const neck = headY+radius-2;
    box('#b94117',-9,neck,18,-61-neck);
    box('#fc5520',-13,neck,27,7);
    box('#ffbd64',-12,neck,24,2);
    const length = 43 * Math.cos(turn * Math.PI);
    for (let i=0;i<22;i++) {
      const z=i/21;
      const y = neck+2+z*(Math.sin(phase*.58-z*6)*6-5);
      box('#f54b1a',-length*z,y,4,7-z*3);
      box('#ffac52',-length*z,y,4,1.6);
    }
    ctx.restore();
  }


  function renderLayer(era, p) {
    const ratio = canvas.width / canvas.height;
    const h = [192, 300, Math.min(canvas.height, 900), canvas.height][era];
    const w = Math.round(h * ratio);
    const image = backdrops[era];
    const bh = Math.max(h, w * 941/1672);
    const bw = bh * 1672/941;
    // Anchor the final pose to the boots in the full-resolution key art.
    const left = (w-bw) * .74, top = (h-bh) * .67;
    if (era === 3) {
      if (image.naturalWidth) screen.drawImage(image,left,top,bw,bh);
      else renderLayer(2,p);
      return;
    }
    const frame = frames[era];
    if (frame.width !== w || frame.height !== h) {
      frame.width = w;
      frame.height = h;
    }
    ctx = frame.getContext('2d');
    if (!image?.naturalWidth) eightBit(w,h,p);
    else ctx.drawImage(image, left, top, bw, bh);
    terrain(w,h,p,era);
    const x = w * (.23 + .51 * ease(clamp(p / .8)));
    const size = h * (.17 + .175 * ease(clamp(p/.8)));
    explorer(x,h*.77,size,p,era);
    screen.imageSmoothingEnabled = era > 1;
    screen.drawImage(frame,0,0,canvas.width,canvas.height);
  }

  let last = -1, active = -1, pending = 0, chosen = 0;
  function paint() {
    pending = 0;
    const rect = track.getBoundingClientRect();
    const height = stage.clientHeight;
    const p = reduced.matches ? chosen/3 : clamp(-rect.top / Math.max(1, rect.height - height));
    if (p === last) return;
    last = p;
    const era = Math.round(p * 3);
    if (active !== era) {
      active = era;
      heading.textContent = titles[era];
      buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(i === era)));
    }
    stage.style.setProperty('--progress', (p*75) + '%');
    const step = Math.min(2, Math.floor(p * 3));
    const reveal = ease(clamp((p*3-step-.30)/.40));
    if (reveal < 1) renderLayer(step,p);
    if (reveal > 0) {
      const x = Math.ceil(reveal*canvas.width);
      screen.save();
      screen.beginPath();
      screen.rect(0,0,x,canvas.height);
      screen.clip();
      renderLayer(step+1,p);
      screen.restore();
      if (reveal < 1) {
        const glow = screen.createLinearGradient(x-32,0,x+32,0);
        glow.addColorStop(0,'#c3afff00');
        glow.addColorStop(.47,'#daccff6b');
        glow.addColorStop(.5,'#fff');
        glow.addColorStop(.53,'#ffe0bd6b');
        glow.addColorStop(1,'#ffe0bd00');
        screen.fillStyle = glow;
        screen.fillRect(x-32,0,64,canvas.height);
      }
    }
  }
  function schedule() {
    if (!pending) pending = requestAnimationFrame(paint);
  }
  function resize() {
    const scale = Math.min(devicePixelRatio, 2, 1920/stage.clientWidth, 1500/stage.clientHeight);
    canvas.width = Math.round(stage.clientWidth*scale);
    canvas.height = Math.round(stage.clientHeight*scale);
    last = -1;
    schedule();
  }
  for (const img of backdrops.slice(1)) img.addEventListener('load', () => {
    last = -1;
    schedule();
  });
  buttons.forEach((button,i) => {
    button.onclick = () => {
      chosen = i;
      if (reduced.matches) schedule();
      else {
        const rect = track.getBoundingClientRect();
        const top = scrollY + rect.top + (rect.height - stage.clientHeight)*i/3;
        window.scrollTo({top,behavior:'smooth'});
      }
    };
  });
  window.addEventListener('scroll',schedule,{passive:true});
  reduced.addEventListener('change', resize);
  new ResizeObserver(resize).observe(stage);
  resize();
})();
