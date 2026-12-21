(() => {
  const track=document.querySelector('.journey');
  const stage=track.querySelector('.hero');
  const canvas=document.querySelector('#scene');
  const title=stage.querySelector('.title-screen');
  const start=stage.querySelector('.start');
  const playback=stage.querySelector('.playback');
  const skip=stage.querySelector('.skip');
  const replay=stage.querySelector('.replay');
  const buttons=[...stage.querySelectorAll('.timeline button')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const stops=[0,.268,.445,.679,1];
  const boundaries=[.153,.339,.625,.74];
  const clamp=x=>Math.max(0,Math.min(1,x));
  let chosen=0, last=-1, active=-1, pending=0, playing=false, started=0;
  let distance=1,clock=0,lastTime=0;
  const render=createFlight(canvas,refresh,stage.querySelector('.sky'));

  function update(progress) {
    if (progress===last) return;
    last=progress;
    const era=boundaries.filter(value=>value<=progress).length;
    const arrived=progress>=.969;
    stage.style.setProperty('--arrival',clamp((progress-.95)/.032));
    if (era!==active) {
      active=era;
      track.dataset.era=String(era);
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===era)));
    }
    track.classList.toggle('arrived',arrived);
    title.hidden=progress>=.093;
    track.classList.toggle('departed',title.hidden);
    title.style.opacity=clamp(1-progress/.093);
    title.style.transform='translate3d(0,'+(-progress*140)+'%,0)';
    playback.hidden=progress<.07 && !playing;
    canvas.hidden=false;
    const i=Math.min(3,stops.filter(x=>x<=progress).length-1);
    const part=(progress-stops[i])/(stops[i+1]-stops[i]);
    stage.style.setProperty('--progress',25*(i+part)+'%');
    render(progress,clock);
    if (progress===0 || progress===1) startIdle();
  }

  // Use the document scroll position for playback as well as touch and keyboard.
  function tick(time) {
    pending=0;
    if (playing) {
      const p=clamp((time-started)/24500);
      window.scrollTo({top:p*distance,behavior:'instant'});
      if (p===1) pause();
      else schedule();
    }
    const target=reduced.matches ? chosen : clamp(scrollY/distance);
    const dt=Math.min(64,Math.max(1,time-lastTime));
    lastTime=time;
    // Ease over coarse touch deltas. Leave explicit jumps, anchors and playback exact.
    const delta=target-last;
    const follow=!playing && !reduced.matches && last>=0 && Math.abs(delta)<.26
      && Math.abs(delta)*distance>.55;
    const position=follow ? last+delta*(1-Math.exp(-dt/38)) : target;
    update(position);
    if(follow) schedule();
  }
  // Keep cloth motion continuous when a swipe interrupts the idle pose.
  let idleTimer,visible=true;
  const onScreen=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if (visible) startIdle();
  });
  onScreen.observe(canvas);
  function startIdle() {
    if (idleTimer || playing || reduced.matches || document.hidden || !visible) return;
    const delay=last===0?125:66;
    idleTimer=setTimeout(()=>{
      idleTimer=undefined;
      if ((last!==0 && last!==1) || playing || reduced.matches || document.hidden || !visible) return;
      if (last===0 || stage.querySelector('.sky').classList.contains('active')) {
        clock+=delay/1000;
        render(last,clock);
      }
      startIdle();
    },delay);
  }
  function schedule() {
    if (!pending) pending=requestAnimationFrame(tick);
  }
  function refresh() {
    if(last>=0) {
      render(last,clock);
      if (last===0 || last===1) startIdle();
    }
    schedule();
  }
  function resize() {
    const scale=Math.min(devicePixelRatio,2,1800/stage.clientWidth,1500/stage.clientHeight);
    const w=Math.round(stage.clientWidth*scale), h=Math.round(stage.clientHeight*scale);
    distance=Math.max(1,track.offsetHeight-stage.clientHeight);
    if(canvas.width!==w||canvas.height!==h) {
      canvas.width=w;
      canvas.height=h;
    }
    render.measure();
    refresh();
  }
  function pause() {
    if (!playing) return;
    playing=false;
    refresh();
    playback.innerHTML='<span>▶</span> Play';
    playback.setAttribute('aria-label','Play journey');
  }
  function play() {
    if(reduced.matches) {
      goTo(stops.find(stop=>stop>chosen)??1);
      return;
    }
    playing=true;
    started=performance.now()-clamp(scrollY/distance)*24500;
    playback.innerHTML='<span>Ⅱ</span> Pause';
    playback.setAttribute('aria-label','Pause journey');
    schedule();
  }
  function goTo(progress) {
    pause();
    chosen=progress;
    window.scrollTo({top:reduced.matches?0:distance*progress,behavior:'instant'});
    update(progress);
  }
  function setup() {
    pause();
    start.innerHTML=reduced.matches?'<span>▶</span> Next era':'<span>▶</span> Scroll to begin';
    start.setAttribute('aria-label',reduced.matches?'Next era':'Play the journey automatically or scroll to begin');
    resize();
  }
  // Anchors bypass the film, including when the browser has smooth scrolling on.
  stage.querySelector('a[href="#partner"]').onclick=event=>{
    event.preventDefault();
    pause();
    const section=document.querySelector('#partner');
    section.scrollIntoView({behavior:'instant'});
    section.setAttribute('tabindex','-1');
    section.focus({preventScroll:true});
  };
  start.onclick=play;
  playback.onclick=()=>playing?pause():play();
  skip.onclick=()=>{
    showWorld(0);
    goTo(1);
    stage.querySelector('.intro a').focus({preventScroll:true});
  };
  replay.onclick=()=>{
    showWorld(0);
    goTo(0);
    if (!reduced.matches) play();
  };
  stage.querySelector('.brand').onclick=e=>{
    e.preventDefault();
    goTo(0);
  };
  buttons.forEach((button,i)=>button.onclick=()=>goTo(stops[i]));
  window.addEventListener('scroll',schedule,{passive:true});
  for(const event of ['wheel','touchstart','pointerdown','keydown']) {
    window.addEventListener(event,e=>{
      if(!playback.contains(e.target) && !e.target.closest?.('.sound')) pause();
    },{passive:true});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause(); else refresh()});
  reduced.addEventListener('change',setup);
  track.classList.add('ready');
  new ResizeObserver(resize).observe(stage);
  setup();
  update(reduced.matches?0:clamp(scrollY/distance));
})();
