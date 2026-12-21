// Articulated in a 200-unit suit space. Turn runs from right profile to back view.
function drawExplorer(ctx,phase,stride,turn,wind) {
  const {sin,cos,PI}=Math;
  const side=cos(turn*PI/2), back=sin(turn*PI/2);
  const bob=3.2*stride*Math.abs(sin(phase));
  const dark='#201828', rim='#ffd194';
  const shell=['#ffcc8d','#ead6bd','#a3959a','#675968','#423747','#9c7980'];
  const rubber=['#cb8265','#524052','#2a2031','#1f1a2a','#5d4850'];
  const canvas=['#ffb874','#b09184','#786772','#524454','#362e40','#695261'];
  function blend(stops,x,y,u,v) {
    const g=ctx.createLinearGradient(x,y,u,v);
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
    return g;
  }
  function oval(x,y,rx,ry,color) {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,2*PI);
    ctx.fill();
  }
  function plate(x,y,w,h,r,colors) {
    ctx.fillStyle=Array.isArray(colors)?blend(colors,x,y,x+w,y):colors;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fill();
  }
  function line(color,width,...points) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.beginPath();
    ctx.moveTo(points[0],points[1]);
    for(let j=2;j<points.length;j+=2)ctx.lineTo(points[j],points[j+1]);
    ctx.stroke();
  }
  // A tapered, ribbed pressure sleeve fitted between the two joints.
  function sleeve(a,b,r,material,band) {
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    ctx.save();
    ctx.translate(...a);
    ctx.rotate(Math.atan2(a[0]-b[0],b[1]-a[1]));
    plate(-r,-r*.56,r*2,len+r,r*.85,material);
    for(let i=1;i<=7;i++) {
      const y=len*i/8, tilt=sin(i*7.3)*1.9;
      line('#311f364a',1.2,-r*.91,y+tilt,r*.25,y+1,r*.89,y-tilt);
      line('#ffdeaf57',.65,-r*.9,y+tilt-.8,0,y+.3);
    }
    line('#ffe3a3ad',.95,-r*.94,1,-r*.94,len*.68);
    if(band) {
      plate(-r-.5,len*.61,r*2+1,4,1,rubber);
      line('#ffd7a690',.8,-r,len*.61,0,len*.61);
    }
    ctx.restore();
  }
  function leg(sign) {
    const sweep=sign*cos(phase)*stride;
    const lift=Math.max(0,-sign*sin(phase))*stride;
    const hip=[sign*back*10,103-bob];
    const ankle=[sign*(back*16+side*2)+sweep*33,190-lift*20];
    const knee=[(hip[0]+ankle[0])*.5+lift*21+side*4,146-bob-lift*9];
    sleeve(hip,knee,11,canvas,true);
    sleeve(knee,ankle,9.4,canvas,false);
    oval(...knee,10,10,blend(rubber,knee[0]-10,0,knee[0]+10,0));
    plate(knee[0]-9+side*4,knee[1]-7,16,13,5,turn>.6?canvas:shell);
    if(sign===1)plate(hip[0]-8+sweep*7,108-bob,13,15,3,rubber);
    const [x,y]=ankle, toe=side*7+sign*4*back;
    plate(x-9,y-15,18,20,4,rubber);
    for(let j=0;j<3;j++)plate(x-9,y-14+j*4,18,1.5,.6,canvas);
    plate(x-10+Math.min(toe,0),y-4,20+Math.abs(toe),13,4,canvas);
    plate(x-10+Math.min(toe,0),y+6,20+Math.abs(toe),4,1.6,dark);
    line('#ffc78dcc',.95,x-9,y-3,x-10+Math.min(toe,0),y+6);
  }
  function arm(sign) {
    const swing=-sign*cos(phase)*stride;
    const shoulder=[sign*(4+back*17),43];
    const elbow=[sign*(6+back*22)+swing*23,73-5*Math.abs(swing)];
    const hand=[sign*(7+back*24)+swing*33+side*6,106-12*Math.abs(swing)];
    sleeve(shoulder,elbow,8.6,canvas,true);
    oval(...elbow,8,8,blend(rubber,elbow[0]-8,0,elbow[0]+8,0));
    sleeve(elbow,hand,7.6,shell,true);
    plate(hand[0]-6,hand[1]-3,12,16,5,rubber);
    for(let i=0;i<4;i++)line('#191327',.9,hand[0]-5+i*3,hand[1]+5,hand[0]-4+i*3,hand[1]+11);
    plate(shoulder[0]-10,shoulder[1]-8,20,17,7,shell);
    oval(shoulder[0]+2,shoulder[1]+2,4,4,'#583443');
    oval(shoulder[0]+2,shoulder[1]+2,3,3,'#eb7a33');
  }
  function pack() {
    const x=-side*18, r=9+back*9;
    plate(x-r-2,36,r*2+4,45,6,rubber);
    plate(x-r,37,r*2,41,5,shell);
    plate(x-r+3,41,r*2-6,30,3,canvas);
    for(let i=-1;i<=1;i+=2) {
      plate(x+i*(r-2)-1.5,41,3,34,1,rubber);
      oval(x+i*(r-2),44,1.2,1.2,rim);
      oval(x+i*(r-2),71,1.2,1.2,'#c08a6c');
    }
    for(let i=0;i<5;i++)plate(x-r*.53,58+2*i,r*1.06,1.4,.6,dark);
    plate(x-r*.55,46,r*1.10,8,1.6,rubber);
    plate(x-r*.4,49,4,2,.8,'#ffac51');
    plate(x-r*.4+6,49,3,2,.8,'#9bedff');
    line('#251628',2,x-r,69,x-r-1,83,x,90,14,80);
  }
  function helmet() {
    const sheen=ctx.createRadialGradient(-10,3,1,1,17,21);
    ['#fff3c7','#efc298','#aa8c91','#776080','#2e2134','#674859'].forEach((v,i)=>sheen.addColorStop(i/5,v));
    oval(0,16,16,16,sheen);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0,16,16,0,2*PI);
    ctx.clip();
    for(let i=0;i<5;i++)line('#55375180',.6,-16,20+i*1.6,0,22+i*1.6,16,20+i*1.6);
    const visor=blend(['#140e27','#3c2241','#eb865b','#774359','#190e27'],0,6,0,25);
    oval(29-20*side,16,12,10.5,dark);
    oval(30-20*side,16,12,9,visor);
    if(side>.5)line('#ffdb95',1.3,8,11,13,9);
    const earX=-16+10*side;
    oval(earX,17,4.6,6.5,dark);
    oval(earX,17,3.8,5.6,blend(shell,earX-4,12,earX+3,15));
    line('#ffffd2',1.2,-14,10,-11,6,-7,3);
    ctx.restore();
    for(let i=0;i<3;i++)line('#271d2f7d',.65,-10,18+i*2,0,19+i*2,12,18+i*2);
    plate(-12,26,24,6,3,rubber);
  }
  function scarf() {
    // Offset the inner and outer hems so the cloth folds as the wind catches it.
    const length=-60*side+back*77;
    function edge(u,v) {
      const ripple=sin(8*u-wind)*u*6+sin(14*u-wind*.71)*u*2+sin(wind*.5)*u*3;
      return [length*u-5*side,30+ripple-4*u*u+sin(PI*u)*7+v*(12+6*sin(PI*u)-8*u)];
    }
    const cloth=blend(['#602219','#be4a1d','#812915','#dc5f1c','#8c2a15','#f99731'],0,30,length,27);
    ctx.beginPath();
    for(let i=0;i<=44;i++)ctx.lineTo(...edge(i/44,0));
    for(let i=44;i>=0;i--)ctx.lineTo(...edge(i/44,1));
    ctx.closePath();
    ctx.fillStyle=cloth;
    ctx.fill();
    for(let i=0;i<7;i++) {
      ctx.beginPath();
      for(let j=0;j<=44;j++)ctx.lineTo(...edge(j/44,i/6+.12*sin(j*.23+i)));
      ctx.strokeStyle=i===0?'#ffbc57':i%2?'#ff852c9e':'#692110a3';
      ctx.lineWidth=i===0?1.15:.72;
      ctx.stroke();
    }
    for(let i=0;i<3;i++) {
      ctx.save();
      ctx.rotate((i-1)*.07);
      plate(-15,27+i*2.8,31,5,2.5,blend(['#ffb04f','#aa4019','#602119'],0,27+i*2.8,1,32+i*2.8));
      ctx.restore();
    }
  }
  ctx.save();
  ctx.translate(0,-200);
  ctx.lineJoin=ctx.lineCap='round';
  leg(-1);
  leg(1);
  ctx.translate(0,-bob);
  arm(-1);
  plate(-19,34,38,76,15,canvas);
  for(let i=0;i<4;i++)line('#26152e6b',1.4,-17,93+i*3,2,95+i*3,15,94+i*3);
  plate(-17,72,34,25,7,rubber);
  for(const direction of [-1,1])line('#392330',4,15*direction,38,8*direction,72,16*direction,89);
  plate(-19,89,38,7,3,rubber);
  pack();
  arm(1);
  helmet();
  scarf();
  ctx.restore();
}
