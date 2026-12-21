// Positions are functions of distance through the page so every move can run in reverse.
function createFlight(canvas, repaint, destination) {
  const screen = canvas.getContext('2d', {alpha:false});
  const small = document.createElement('canvas');
  const pixel = small.getContext('2d', {alpha:false});
  const art = {};
  function request(name) {
    if (art[name]) return;
    const img = new Image();
    img.onload = () => {
      // Blend the top of the two rising horizons into open space.
      if (name==='sixteen'||name==='polygon') {
        const layer=document.createElement('canvas');
        layer.width=img.naturalWidth;
        layer.height=img.naturalHeight;
        const paint=layer.getContext('2d');
        paint.drawImage(img,0,0);
        const edge=paint.createLinearGradient(0,0,0,layer.height*.24);
        edge.addColorStop(0,'transparent');
        edge.addColorStop(1,'black');
        paint.globalCompositeOperation='destination-in';
        paint.fillStyle=edge;
        paint.fillRect(0,0,layer.width,layer.height);
        art[name]=layer;
      }
      repaint();
    };
    img.src = 'assets/' + name + '.webp';
    art[name] = img;
  }
  const pi = Math.PI;
  const {sin,cos} = Math;
  const clamp = x => Math.max(0,Math.min(1,x));
  const mix = (a,b,t) => a+(b-a)*t;
  const noise = n => Math.abs(Math.sin(n*253.8721+72.83)*678.34)%1;
  let ctx,w,h,p,unit,idle;
  let heroHeight=1,heroX=.32,heroY=.51;
  function measure() {
    const style=getComputedStyle(destination);
    [heroX,heroY]=style.objectPosition.split(' ').map(v=>parseFloat(v)/100);
    heroHeight=destination.clientHeight/canvas.parentElement.clientHeight;
  }
  // Follow the final artwork's responsive crop so the boots meet the ground
  // even when the mobile layout puts the copy underneath the scene.
  function landingCamera() {
    const walk=ease(.868,.974);
    const pullback=ease(.907,.985);
    const height=h*mix(1,heroHeight,pullback);
    const bh=Math.max(height,w*941/1671),bw=bh*1671/941;
    const x=(w-bw)*mix(.49,heroX,pullback);
    const y=(height-bh)*mix(.55,heroY,pullback)-bh*.065*ease(.74,.802)*(1-pullback);
    const pad=w*.33;
    // Aim at the final crop, not the moving horizon. On a phone the ridge
    // starts beyond the right edge and pans into view during the walk.
    const finalWidth=Math.max(w,h*heroHeight*1671/941);
    const goal=(w-finalWidth)*heroX+finalWidth*.744;
    const position=mix(pad-.036*Math.min(w*.61,h*.82),goal,walk);
    const terrain=(screenX)=>{
      const u=(screenX-x)/bw;
      return y+bh*(.888-.116*smoothStep(.37,.74,u));
    };
    return {x,y,bw,bh,ground:terrain(pad),foot:terrain(position),position,walk};
  }
  function smoothStep(a,b,t) {
    const s=clamp((t-a)/(b-a));
    return s*s*(3-2*s);
  }
  const range = (a,b) => clamp((p-a)/(b-a));
  function ease(a,b) {
    const t=range(a,b);
    return t*t*(3-2*t);
  }
  function box(color,x,y,width,height) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(width),Math.round(height));
  }
  function polygon(color,...points) {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();
    ctx.fill();
  }
  function glow(x,y,r,color) {
    const fill=ctx.createRadialGradient(x,y,0,x,y,r);
    fill.addColorStop(0,color);
    fill.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle=fill;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function backdrop(name,alpha=1,anchor=.5,offset=0) {
    if (alpha<=0) return;
    const img=art[name];
    if (!img?.width) return;
    const ratio=img.width/img.height;
    const bh=Math.max(h,w/ratio), bw=bh*ratio;
    ctx.globalAlpha=alpha;
    const top=(h-bh)*.55+offset;
    ctx.drawImage(img,(w-bw)*anchor,top,bw,bh);
    ctx.globalAlpha=1;
  }
  function sky() {
    box('#0e0831',0,0,w,h);
    if(p<.365) {
      const tall=w/h<=.8;
      const bg=art[tall?'portrait':'dawn'];
      // Keep the whole skyline in view on both portrait and wide screens.
      if(bg?.naturalWidth && p<.3) {
        const bh=tall?h*.91:h*.96;
        const bw=Math.max(w,bh*(tall?.47:1.5));
        ctx.globalAlpha=1-ease(.18,.223);
        ctx.drawImage(bg,(w-bw)*(tall?.52:.64),0,bw,bh);
        ctx.globalAlpha=1;
      }
      backdrop('sixteen',ease(.148,.214),.68,h*.45*ease(.245,.355));
    }
    if(p>=.29 && p<.65) {
      const a=ease(.29,.372);
      ctx.fillStyle='rgba(9,5,32,'+a+')';
      ctx.fillRect(0,0,w,h);
      backdrop('polygon',a*(1-ease(.38,.48)),.55,h*(.14+.68*ease(.355,.49)));
      glow(.54*w,h*.4,h*.78,'#56209378');
    }
    if (p>.60 && p<.74) backdrop('stratosphere',ease(.60,.636),.55);
    if (p>=.74 && art.summit.naturalWidth) {
      const cam=landingCamera();
      const end=cam.y+cam.bh;
      ctx.drawImage(art.summit,cam.x,cam.y,cam.bw,cam.bh);
      const mist=ctx.createLinearGradient(0,end-.15*cam.bh,0,end);
      mist.addColorStop(0,'#0c091400');
      mist.addColorStop(1,'#0c0914');
      ctx.fillStyle=mist;
      ctx.fillRect(0,end-.15*cam.bh,w,h);
      ctx.globalAlpha=1;
    }
    if (p<.62) {
      for(let i=0;i<155;i++) {
        const x=noise(i)*w, y=noise(i+556)*h*.68;
        if (p<.32 && y>h*.48) continue;
        const r = unit*(i%13? .0017:.004);
        if (idle && i%4===2) ctx.globalAlpha=.6+.4*sin(idle*2.4+i);
        box(i%5?'#f7dfffaa':'#fff7db',x,y,Math.max(1,r),Math.max(1,r));
        ctx.globalAlpha=1;
      }
    }
  }

  function platform(floor,start,end) {
    box('#100d29',0,h*.905,w,h);
    const left=Math.round(mix(start,end,.385)), right=Math.round(mix(start,end,.605));
    const side=Math.round(unit*.035);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,floor-30,left,h);
    ctx.rect(right,floor-30,w-right,h);
    ctx.clip();
    box('#100d29',0,floor,w,h);
    for(let i=0;i<w/side+1;i++){
      const x=side*i, d=Math.floor(noise(i+42)*side);
      box('#34205b',x,floor+1,side,3+d);
      box('#20163d',x+1,floor+3,side-1,3+d);
      box('#5b3585',x,floor,side,1+Math.round(d*.31));
      box('#ab60b8',x,floor,side,2);
      box('#ffb98a',x,floor,side,1);
      if(i%3===1) {
        box('#70408b',x+2,floor-d*.5,1,d*.5);
        box('#ff8e86',x+1,floor-d*.5,2,1);
      }
    }
    ctx.restore();
    // Landing lights mark the gap and the ends of the runway.
    for(const x of [left-2,right+2,.05*w,.945*w]) {
      box('#1c1039',x-1,floor-5,3,5);
      box('#ffc17a',x-1,floor-6,3,2);
      glow(x,floor-5,8+sin(idle*5)*3,'#ff633bb9');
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
  function pixelSuit(x, foot, phase, stride, climbing) {
    const colors = {k:'#1d103b',w:'#fff8df',s:'#9d86d2',b:'#6ae8ff',r:'#ff591b'};
    const unit = Math.max(1,Math.round(Math.min(w*.151,h*.112)/18));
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
      const y = 7+Math.round(Math.sin(phase-i*.5+idle*4));
      box(colors.r,3-i,y,1,2);
      box('#ffbf56',3-i,y,1,1);
    }
    sprite.forEach((row,y)=>[...row].forEach((key,x)=>{
      if (colors[key]) box(colors[key],x,y,1,1);
    }));
    const hand = climbing ? 6 + step : 9;
    box(colors.k,4-step,hand,4,4);
    box(colors.w,5-step,hand,2,3);
    ctx.restore();
  }


  // Build a tapered hull, canopy, swept wings and twin thrusters in local 3D space.
  function ship(x,y,length,yaw,bank,thrust,gear,door) {
    const c=cos(yaw),s=sin(yaw), tilt=s*.37;
    const faces=[];
    const detailed=p>.618;
    const hull=detailed?['#292139','#725573','#d3a591','#fff1d1']:['#41395f','#76729b','#c7c6de','#fff2d6'];
    const trim=['#140f2b','#28203f','#473c68','#807895'];
    const stripe=['#852f34','#bf4121','#fd7033','#ffbd66'];
    const glass=['#0a1233','#15316a','#32a8d2','#c6fbff'];
    const project=([a,b,d]) => {
      const depth=d*c-a*s;
      return [a*c+d*s,b+depth*tilt,depth];
    };
    function face(color,...vertices) {
      const pts=vertices.map(project);
      faces.push({color,coords:pts.flatMap(v=>v.slice(0,2)),depth:pts.reduce((sum,v)=>sum+v[2],0)/pts.length});
    }
    function tube(sections,z,palette) {
      const rings=sections.map(([a,b,r,d])=>Array.from({length:8},(_,i)=>{
        const t=(i+.5)*pi/4;
        return [a,b+sin(t)*r,z+cos(t)*d];
      }));
      for(let k=1;k<rings.length;k++) {
        const a=rings[k-1],b=rings[k];
        for(let i=0;i<8;i++) {
          const j=(i+1)%8;
          face(palette[[1,0,0,1,2,3,3,2][i]],a[i],a[j],b[j],b[i]);
        }
      }
      face(palette[0],...rings[0]);
    }
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(bank);
    ctx.scale(length/100,length/100);
    if(gear>0) {
      for(const side of [-1,1]) {
        const a=side*21,b=side*(21+gear*5);
        polygon('#160f33',a-2,4,a+2,4,b+2,22*gear,b-2,22*gear);
        box('#ada6c2',b-5,gear*22-2,10,2);
        box('#2a1d40',b-6,gear*22,12,2);
      }
    }
    for(const side of [-1,1]) {
      const wing=side*52;
      face(hull[1],[-32,2,0],[19,2,0],[-28,-3,wing],[-42,-3,wing]);
      face(hull[3],[19,2,0],[24,2,0],[-27,-3,wing],[-32,-3,wing]);
      face(stripe[2],[-39,-3,wing],[-15,0,wing*.52],[-10,0,wing*.52],[-34,-3,wing]);
      face(stripe[2],[-38,0,side*19],[-43,-21,side*24],[-35,-21,side*24],[-14,0,side*19]);
      face(hull[3],[-42,-17,side*24],[-43,-21,side*24],[-35,-21,side*24],[-32,-17,side*24]);
      tube([[-43,1,6,6],[-38,1,8,8],[-17,1,8,8],[-4,1,4,4]],side*24,hull);
      if (detailed) {
        // Raised braces, navigation lights and panel seams appear after the jump.
        for(const a of [-33,-29,-25]) {
          tube([[a,1,8.3,8.3],[a+1,1,8.3,8.3]],side*24,trim);
        }
        tube([[-45,-3,1.4,1.4],[-28,-3,1.6,1.6],[-23,-3,.5,.5]],wing,hull);
        face('#7a5360',[-35,-5,wing],[-24,-2,wing*.36],[-22,-2,wing*.36],[-33,-5,wing]);
      }
      tube([[-48,1,5,5],[-40,1,6,6]],side*24,trim);
      tube([[-39,1,8.1,8.1],[-34,1,8.1,8.1]],side*24,stripe);
    }
    tube([[-36,0,10,11],[-18,0,14,14],[20,0,13,12],[42,1,6,6],[54,2,1,1]],0,hull);
    tube([[34,.5,9,9],[40,1,7,7]],0,stripe);
    tube([[-11,-8,6,9],[2,-12,10,10],[16,-12,9,9],[31,-6,4,5]],0,trim);
    tube([[-6,-11,5,8],[3,-14,8,9],[15,-14,7,8],[28,-9,4,4]],0,glass);
    faces.sort((a,b)=>a.depth-b.depth);
    for(const f of faces) {
      polygon(f.color,...f.coords);
      ctx.lineWidth=.42;
      ctx.strokeStyle=f.color;
      ctx.stroke();
    }
    if (detailed) {
      for(const side of [-1,1]) {
        const [xx,yy]=project([-44,-3,52*side]);
        glow(xx,yy,6,side===1?'#71f7ffda':'#ff6034f1');
        box('#fff9e3',xx,yy,1,1);
      }
      const [xx,yy]=project([-36,0,0]);
      if(s>.65) {
        ctx.save();
        ctx.translate(xx,yy);
        ctx.scale(s,.94);
        for(const [r,color] of [[8,'#c2967a'],[7,'#45374b'],[5.5,'#151326'],[3.7,'#936877'],[3,'#241734']]) {
          ctx.beginPath();
          ctx.ellipse(0,0,r,r,0,0,pi*2);
          ctx.fillStyle=color;
          ctx.fill();
        }
        glow(0,0,12,'#ff9269bd');
        ctx.restore();
      }
    }
    if(yaw<.3) {
      polygon('#180f32',-6,-12,0,-19,14,-19,26,-11,28,-7,-6,-7);
      polygon('#3ea7df',-4,-12,1,-18,13,-18,24,-12,25,-9,-4,-9);
      polygon('#9ef6ff',-3,-12,2,-17,10,-17,3,-12);
      polygon('#193970',-3,-10,23,-12,25,-9,-3,-9);
      polygon('#282043',9,-18,11,-18,14,-8,12,-8);
      polygon('#fa692d',1,-4,25,-4,42,0,24,-1,1,-1);
      for(let i=0;i<3;i++) box('#433968',7+i*3,3,2,3);
      box('#211831',-28,-4,10,5);
      box('#6bdfed',-27,-3,7,2);
      for(let i=0;i<3;i++) box('#ffcd78',-27+i*4,4,2,1);
      box('#302346',-13,-9,16,20);
      box('#afa9c5',-12,-8,14,18);
      box('#e9dfce',-11,-7,12,16);
      box('#433968',-10,-6,10,5);
      box('#4184b8',-9,-5,8,3);
      box('#a0eaff',-9,-5,4,1);
      box('#695675',-10,2,3,2);
      box('#fa7434',-11,6,12,2);
      if(detailed) {
        glow(12,-17,16,'#ffe08c92');
        for(const a of [-31,-15,19,22]) box('#764e5c55',a,-5,.8,12);
      }
      if(door>0) {
        box('#170e27',-12,10-door*18,14,door*18);
        box('#ffaf55',-11,9-door*17,12,2);
        for(const a of [-12,1]) box('#ffd19b',a,10,1.3,14*door);
        for(let j=0;j<4*door;j++) box('#c9c3de',-12,10+j*4,14,1.5);
      }
    }
    if(thrust>0) {
      for(const side of [-1,1]) {
        const [a,b]=project([-48,1,side*24]);
        const tail=thrust*(38+sin(881*p)*5);
        const endX=a-tail*c,endY=b+tail*(s*.7+gear*2);
        const dx=5*(s+gear),dy=5*c;
        polygon('#fc6337bb',a+dx,b-dy,endX,endY,a-dx,b+dy);
        polygon('#ffe388',a+dx*.6,b-dy*.6,endX*.75+a*.25,endY*.75+b*.25,a-dx*.6,b+dy*.6);
        if (detailed && thrust>.3) {
          ctx.save();
          ctx.globalCompositeOperation='lighter';
          const plume=ctx.createLinearGradient(a,b,endX,endY);
          plume.addColorStop(0,'#fff4cdcd');
          plume.addColorStop(.24,'#ff914792');
          plume.addColorStop(1,'#ee35a000');
          polygon(plume,a+dx,b-dy,endX+dx*.7,endY-dy*.7,endX-dx*.7,endY+dy*.7,a-dx,b+dy);
          ctx.restore();
        }
        glow(a,b,thrust*21,'#ff8644eb');
        ctx.fillStyle='#fffdc8';
        ctx.beginPath();
        ctx.ellipse(a,b,1.5+4*s,4.5,0,0,2*pi);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function dust(x,y,span,strength) {
    if(!strength)return;
    ctx.save();
    ctx.globalAlpha=strength*.8;
    for(let i=0;i<70;i++){
      const age=(noise(i)+p*19)%1, side=i%2?1:-1;
      const xx=x+side*span*(.16+age*noise(i+8)*.6);
      const yy=y-span*(1-age)*age*noise(i+2)*.45;
      const radius=span*noise(i+47)*.06;
      if (p<.3) box('#ffd1a9',xx,yy,radius*.6,radius*.4);
      else glow(xx,yy,radius,'#f9b481c9');
    }
    ctx.restore();
  }

  function launch() {
    const span=Math.min(.39*w,.51*h);
    const start=w*.185, padX=w*.735, hatch=padX-.05*span;
    const lift=ease(.192,.309), floor=h*(.79+.32*ease(.225,.32));
    platform(floor,start,hatch);
    const climb=ease(.104,.15);
    const charge=ease(.168,.215);
    const gear=1-ease(.209,.254);
    const x=mix(padX,.41*w,ease(.239,.31));
    const y=mix(h*.79-span*.24,h*.45,lift);
    const door=ease(.067,.10)*(1-ease(.15,.175));
    dust(x,floor,span,charge*(1-ease(.21,.262)));
    ship(x,y,span,0,-.39*ease(.222,.31),charge,gear,door);
    if (p<.155) {
      const walk=range(0,.104);
      const jump=range(.03,.074);
      const rise=4*jump*(1-jump)*Math.min(h*.154,w*.26);
      const feet=floor-rise-climb*span*.155;
      const phase=walk*9*pi+climb*4*pi;
      const stride=ease(0,.016)*(1-ease(.145,.155));
      ctx.save();
      ctx.globalAlpha=1-ease(.14,.155);
      const scale=mix(1,.69,ease(.072,.132));
      ctx.translate(Math.round(mix(start,hatch,walk)),Math.round(feet));
      ctx.scale(scale,scale);
      pixelSuit(0,0,phase,stride,climb>0);
      ctx.restore();
    }
  }

  function rocks() {
    // Each rock accelerates past the camera with perspective. Triangular facets
    // share vertices and rotate as the camera passes the asteroid.
    const travel=range(.365,.539);
    for(let i=0;i<42;i++) {
      const z=1.07+noise(i)*1.4-travel*2.44;
      if (z<.04||z>1.5) continue;
      const theta=i*2.4;
      const x=w*(.5+cos(theta)*.21/z),y=h*(.46+sin(theta)*.17/z);
      const size=unit*(.012+noise(i+110)*.035)/z;
      if(x<-size||x>w+size||y<-size||y>h+size)continue;
      ctx.globalAlpha=clamp((1.5-z)*2)*(1-ease(.48,.54));
      const vertices=[];
      for(let j=0;j<9;j++) {
        const a=j*2*pi/9+travel*(1+i%3);
        const r=size*(.67+.34*noise(j+i*4));
        vertices.push([x+r*cos(a),y+r*sin(a)]);
      }
      for(let j=0;j<9;j++) {
        const light=cos(j*2*pi/9+travel*(1+i%3)+1.9);
        const color=['#211736','#3e3056','#675083','#94769b','#dc9ca1'][Math.round(2+light*2)];
        polygon(color,x-.26*size,y-.35*size,...vertices[j],...vertices[(j+1)%9]);
      }
    }
    ctx.globalAlpha=1;
  }

  function warp() {
    const t=range(.46,.636);
    const enter=ease(.483,.551);
    const exit=ease(.588,.63);
    const alpha=ease(.46,.491)*(1-ease(.604,.636));
    if(!alpha)return;
    const radius=unit*.18+enter*Math.hypot(w,h)*.69;
    const centerX=w*(.5+.14*sin(11*t)*enter*(1-exit));
    const centerY=h*(.414+.08*sin(15*t)*enter);
    ctx.save();
    ctx.globalAlpha=alpha;
    glow(centerX,centerY,radius*1.5,'#9950ffdc');
    ctx.beginPath();
    ctx.arc(centerX,centerY,radius,0,pi*2);
    ctx.fillStyle='#0e0729';
    ctx.fill();
    ctx.strokeStyle='#c2b2ff';
    ctx.lineWidth=unit*.006;
    ctx.stroke();
    ctx.clip();
    const rim=ctx.createRadialGradient(centerX,centerY,radius*.68,centerX,centerY,radius);
    rim.addColorStop(0,'#29006d00');
    rim.addColorStop(.84,'#ac45ff52');
    rim.addColorStop(1,'#fbdbffde');
    ctx.fillStyle=rim;
    ctx.fillRect(0,0,w,h);
    glow(centerX,centerY,radius,'#391e87');
    ctx.globalCompositeOperation='lighter';
    const rings=[];
    // Vary both the centerline and the wall radius with depth to make the bend visible.
    for(let i=0;i<42;i++) {
      const u=(i+1)/42;
      const r=radius*u*u;
      const x=mix(centerX,w*.5,u)+sin(u*8-t*16)*u*(1-u)*radius*.32;
      const y=mix(centerY,h*.45,u)+cos(u*6-t*18)*u*(1-u)*radius*.21;
      const ring=[];
      for(let j=0;j<64;j++) {
        const a=j*pi/32+u*3.7+t*5;
        const d=r*(1+.047*sin(a*5-u*12+t*16)+.04*cos(a*3+t*20));
        ring.push([x+d*cos(a),y+d*sin(a)]);
      }
      rings.push(ring);
      const surge=.5+.5*sin(44*u-t*45);
      ctx.strokeStyle=i%3?'#9157ff':'#47ceff';
      ctx.globalAlpha=alpha*(.19+.42*surge);
      ctx.lineWidth=.7+unit*.003*u*surge;
      ctx.beginPath();
      for(const [xx,yy] of ring) ctx.lineTo(xx,yy);
      ctx.closePath();
      ctx.stroke();
    }
    for(let i=0;i<64;i++) {
      ctx.strokeStyle=['#a892ff','#5e64ff','#eb81de','#ffb88b'][i%4];
      ctx.globalAlpha=alpha*(.25+.55*noise(i));
      ctx.lineWidth=.7+noise(i+5)*unit*.004;
      const from=Math.floor(32*((noise(i+2)+t*4)%1));
      ctx.beginPath();
      for(let j=from;j<Math.min(42,from+6+Math.ceil(12*noise(i)));j++)ctx.lineTo(...rings[j][i]);
      ctx.stroke();
    }
    ctx.globalAlpha=alpha;
    glow(centerX,centerY,radius*(.13+exit*1.5),'#fff4ee');
    glow(centerX,centerY,radius*(.04+exit*.55),'#ffc575');
    ctx.restore();
  }

  // A solid cloud bank passes between the camera and the ship. Both shots
  // meet inside its opaque core, so the old and new ships never overlap.
  const clouds=[];
  function cloudBank(layer) {
    const bank=document.createElement('canvas');
    bank.width=640;
    bank.height=512;
    const c=bank.getContext('2d');
    c.fillStyle=layer?'#efb89c':'#f9cec1';
    c.fillRect(0,124,640,264);
    for (let i=0;i<220;i++) {
      const n=i+layer*2317;
      const x=noise(n)*766-63;
      const k=i%2;
      const y=(k?340:165)+sin(x*.019+layer)*16+55*(noise(n+27)-.5);
      const r=36+noise(n+134)*79;
      const cloud=c.createRadialGradient(x,y,0,x,y,r);
      const shade=noise(n+97);
      cloud.addColorStop(0,k?'#ffe0bf':'#fff3ca');
      cloud.addColorStop(.53,shade>.55?'#ffd2aa':'#ffc197');
      cloud.addColorStop(.79,k?'#a07398c9':'#fff2d09f');
      cloud.addColorStop(1,'#f6ad9900');
      c.fillStyle=cloud;
      c.fillRect(x-r,y-r,2*r,2*r);
    }
    const fill=c.createLinearGradient(0,0,0,512);
    fill.addColorStop(0,'#ebc0ff00');
    fill.addColorStop(.27,'#ffeedba3');
    fill.addColorStop(.5,'#ffe3bd');
    fill.addColorStop(.76,'#99639086');
    fill.addColorStop(1,'#64337800');
    c.globalCompositeOperation='source-atop';
    c.fillStyle=fill;
    c.fillRect(0,0,640,512);
    if (art.vapor.naturalWidth) {
      c.globalCompositeOperation='source-in';
      c.drawImage(art.vapor,0,0,bank.width,bank.height);
    }
    return bank;
  }
  function throughClouds() {
    const t=range(.712,.768);
    for(let i=0;i<2;i++) {
      clouds[i]??=cloudBank(i);
      const height=h*(1.86+i*.35);
      const width=Math.max(w*1.15,height*1.45);
      const center=h*(.5+(1+i*.25)*3.56*(.5-t));
      const left=(w-width)*(.41+.18*t);
      ctx.globalAlpha=i===0?1:.36;
      ctx.drawImage(clouds[i],left,center-height*.5,width,height);
      ctx.globalAlpha=1;
    }
  }
  function lander(x,y,size,gear,door,thrust) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(-.09*(1-ease(.751,.812)));
    ctx.scale(size/100,size/100);
    for (const side of [-1,1]) {
      const mount=side*21,base=mount+side*5*gear;
      const low=6+gear*12;
      const steel=ctx.createLinearGradient(mount-2,0,mount+2,0);
      steel.addColorStop(0,'#191424');
      steel.addColorStop(.42,'#e7c1a8');
      steel.addColorStop(1,'#2d192e');
      if (gear>0) {
        polygon(steel,mount-1.7,4,mount+1.7,4,base+1,low,base-1,low);
        polygon('#492f44',mount-side*7,5,mount-side*4,5,base,low-1,base-1,low-1);
        ctx.fillStyle='#21192e';
        ctx.fillRect(base-4,low,8,1.2);
        ctx.fillStyle='#ae876d';
        ctx.fillRect(base-4,low,8,.36);
      }
      if (thrust>0) {
        const a=side*13;
        ctx.save();
        ctx.globalCompositeOperation='lighter';
        const flame=ctx.createLinearGradient(0,6,0,6+32*thrust);
        flame.addColorStop(0,'#ffc684');
        flame.addColorStop(.3,'#ff82389c');
        flame.addColorStop(1,'#ed5c1e00');
        polygon(flame,a-1.8,6,a+1.8,6,a+6,6+32*thrust,a-6,6+32*thrust);
        glow(a,7,thrust*9,'#ffe597');
        ctx.restore();
      }
    }
    ctx.drawImage(art.lander,-50,-21,100,100/3);
    if(thrust>0)glow(-48,0,15*thrust,'#ffa456dc');
    if(door>0) {
      // Two rails telescope down from the sill as the hatch retracts.
      const opening=door*9.1,step=door*15;
      ctx.fillStyle='#1b1121';
      ctx.beginPath();
      ctx.roundRect(-6.8,4.1-opening,6.3,opening,.7);
      ctx.fill();
      ctx.fillStyle='#ffbf78';
      ctx.fillRect(-6.6,4.2-opening,5.9,.42);
      for(const rail of [-6.8,-.9]) {
        ctx.fillStyle='#372845';
        ctx.fillRect(rail,4,.6,step);
        ctx.fillStyle='#f6c99c';
        ctx.fillRect(rail,4,.25,step);
      }
      for(let k=0;k<6;k++) {
        ctx.fillStyle='#918390';
        ctx.fillRect(-6.8,4+step*k/6,6.2,.51);
      }
      glow(-3,4-opening,5*door,'#fd9b555f');
    }
    ctx.restore();
  }
  function touchdown() {
    const cam=landingCamera();
    const landing=ease(.735,.818);
    const width=Math.min(w*.61,h*.82);
    const size=mix(unit*.47,width,landing);
    const hatch=ease(.816,.839);
    const gear=ease(.758,.80);
    const thrust=.92*(1-ease(.803,.824));
    const x=mix(w*.5,w*.33,landing)-cam.walk*w*.69;
    const y=mix(h*.56,cam.ground-width*.192,landing);
    ctx.save();
    ctx.fillStyle='rgba(16,8,22,'+landing*.7+')';
    ctx.beginPath();
    ctx.ellipse(x,cam.ground,width*.45,width*.034,0,0,2*pi);
    ctx.fill();
    dust(x,cam.ground,width,ease(.784,.811)*(1-ease(.819,.863)));
    if (art.lander.naturalWidth) lander(x,y,size,gear,hatch,thrust);
    else ship(x,y-size*.048,size,0,0,thrust,gear,hatch);
    ctx.restore();

    if(p<=.828)return;
    const exit=ease(.828,.872);
    const turn=ease(.924,.962);
    const phase=exit*3*pi+cam.walk*(w>h?12:8)*pi;
    const stride=(1-turn)*Math.min(1,exit*3);
    const height=mix(width*.146,Math.max(h*heroHeight,w*941/1671)*.349,cam.walk);
    const foot=mix(cam.ground-(1-exit)*width*.15,cam.foot,cam.walk);
    const position=cam.position;
    if(exit===1) {
      ctx.fillStyle='#160f26ac';
      ctx.beginPath();
      ctx.ellipse(position,foot,height*.19,height*.024,0,0,2*pi);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(position,foot);
    ctx.scale(height/200,height/200);
    ctx.globalAlpha=ease(.828,.838);
    drawExplorer(ctx,phase,stride,turn,phase*.48+idle*2.8);
    ctx.restore();
  }

  function cruise() {
    if(p<.55)rocks();
    warp();
    const turn=ease(.31,.415), out=ease(.693,.741);
    const yaw=(turn-out)*pi/2;
    const dodge=range(.38,.537), bank=sin(dodge*pi*3)*sin(pi*dodge);
    const tunnel=range(.526,.637);
    const clouds=range(.63,.725);
    const glide=sin(clouds*pi*2);
    const x=w*(mix(.41,.5,turn)+.17*bank+.085*sin(tunnel*pi*2)+.1*glide);
    const y=h*(mix(.45,.59,turn)+.06*sin(dodge*4*pi)-.07*sin(tunnel*pi)+.06*sin(clouds*pi));
    const length=mix(Math.min(w*.39,h*.51),unit*.46,turn);
    const span=length*(1-.52*sin(tunnel*pi));
    const angle=-.39*(1-turn)+bank*.56+.6*sin(4*pi*tunnel)+glide*.34;
    const power=.94-.55*ease(.67,.751);
    const speed=ease(.305,.422)*(1-ease(.68,.748));
    if(speed>0) {
      ctx.save();
      for(let i=0;i<154;i++) {
        const a=i*2.4, z=(noise(i)+p*21)%1;
        const r=.06+.65*z*z;
        const len=.005+speed*.085*z;
        ctx.strokeStyle='#f1e8ff';
        ctx.globalAlpha=speed*z*.8;
        ctx.lineWidth=unit*.0017;
        ctx.beginPath();
        ctx.moveTo((.5+cos(a)*r)*w,(.46+sin(a)*r)*h);
        ctx.lineTo((.5+cos(a)*(r+len))*w,(.46+sin(a)*(r+len))*h);
        ctx.stroke();
      }
      ctx.restore();
    }
    if(p<.74) ship(x,y,span,yaw,angle,power,0,0);
    else touchdown();
    if (p>.712 && p<.768) throughClouds();
    const burst=ease(.603,.625)*(1-ease(.625,.655));
    if(burst) {
      ctx.globalAlpha=burst*.85;
      box('#fff1dd',0,0,w,h);
      ctx.globalAlpha=1;
    }
  }

  function render(distance,time=0) {
    idle=time;
    p=distance;
    const ratio=canvas.width/canvas.height;
    request(ratio<=.8?'portrait':'dawn');
    for (const name of ['sixteen','polygon','stratosphere','summit','lander','vapor']) request(name);
    const retro=p<.339;
    if (retro) {
      const height=Math.round(Math.max(p<.153?302:502,(p<.153?236:282)/ratio));
      const width=Math.round(height*ratio);
      if (small.height!==height || small.width!==width) {
        small.width=width;
        small.height=height;
      }
    }
    ctx=retro?pixel:screen;
    w=ctx.canvas.width;
    h=ctx.canvas.height;
    unit=Math.min(w,h);
    if(p>=.74 && art.summit.complete && !art.summit.naturalWidth && destination.naturalWidth) {
      const cam=landingCamera();
      box('#0c0914',0,0,w,h);
      screen.drawImage(destination,cam.x,cam.y,cam.bw,cam.bh);
      return;
    }
    sky();
    if (p<.31) launch();
    else cruise();
    if (p>.91 && w>h) {
      const shadow=ctx.createLinearGradient(0,0,w*.59,0);
      shadow.addColorStop(0,'#0c081782');
      shadow.addColorStop(.7,'#0c081763');
      shadow.addColorStop(1,'#0c081700');
      ctx.globalAlpha=ease(.91,.976);
      ctx.fillStyle=shadow;
      ctx.fillRect(0,0,w,h);
      ctx.globalAlpha=1;
    }
    const shade=ctx.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#090420a1');
    shade.addColorStop(.19,'#08031600');
    shade.addColorStop(.75,'#08031600');
    shade.addColorStop(1,'#07041af5');
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,w,h);
    if (retro) {
      screen.imageSmoothingEnabled=false;
      screen.drawImage(small,0,0,canvas.width,canvas.height);
      screen.imageSmoothingEnabled=true;
    }
  }
  render.measure=measure;
  return render;
}
