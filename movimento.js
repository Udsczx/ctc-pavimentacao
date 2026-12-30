(()=>{
'use strict';
const get=(q,e=document)=>e.querySelector(q), many=(q,e=document)=>Array.from(e.querySelectorAll(q));
const quiet=matchMedia('(prefers-reduced-motion: reduce)'), film=get('#film'), body=document.body;
const clamp=n=>Math.min(1,Math.max(0,n));
const smooth=n=>{n=clamp(n);return n*n*(3-2*n)};

function opening(){
 const video=get('video',film),portrait=matchMedia('(orientation: portrait)');
 const ready=()=>document.documentElement.classList.remove('pre-film');
 // Mantém o desenho original da marca até o último quadro do comboio.
 const cue=8.42,brand=get('.brand-film',film),logo=get('header .logo img');
 let run=0,frame=0,t=0,lastMotion=0,forced=false,outro=0,cleanup=0;
 const leaving=()=>film.classList.contains('leaving');
 const signing=()=>film.classList.contains('signing');
 function stopClock(){
  cancelAnimationFrame(frame);clearTimeout(outro);clearTimeout(cleanup);
 }
 function positionLogo(){
  // As duas marcas têm o mesmo traçado. A versão do filme tem margens
  // extras no viewBox, enquanto logo.svg mede 336 x 158 sem as margens.
  const target=logo.getBoundingClientRect(),scene=film.getBoundingClientRect();
  const view=get('svg',brand).viewBox.baseVal,unit=target.width/336;
  const width=parseFloat(getComputedStyle(brand).width);
  if(!width||!unit||!target.height)return false;
  const x=target.left+(view.x+view.width/2)*unit-scene.left-scene.width/2;
  const y=target.top+(view.y+view.height/2)*unit-scene.top-scene.height/2;
  brand.style.setProperty('--logo-x',x+'px');
  brand.style.setProperty('--logo-y',y+'px');
  brand.style.setProperty('--logo-scale',unit*view.width/width);
  return true
 }
 function done(){
  if(!film.open)return;
  run++;stopClock();
  window.removeEventListener('resize',positionLogo);
  window.removeEventListener('scroll',positionLogo);
  video.pause();film.close();
  film.classList.remove('leaving','signing','playing','still','docking');
  body.classList.remove('showing-film');
  if(forced&&location.hash==='#filme')history.replaceState(null,'',location.pathname+location.search)
 }
 function reveal(snap=false,dock=false){
  if(!film.open)return;
  if(!leaving()){
   stopClock();
   if(dock&&logo&&!quiet.matches&&!snap){
    film.classList.add('leaving','docking');
    if(positionLogo()){
     window.addEventListener('resize',positionLogo);
     window.addEventListener('scroll',positionLogo,{passive:true});
    }else film.classList.remove('docking')
   }else film.classList.add('leaving');
   body.classList.add('arrival');
   // A animação encerra no evento. A margem evita cortar a trajetória
   // se o navegador demorar a renderizar o primeiro quadro da página.
   cleanup=setTimeout(done,film.classList.contains('docking')?4000:1800)
  }
  if(snap||quiet.matches)done()
 }
 film.addEventListener('transitionend',e=>{
  if(e.target===film&&e.propertyName==='opacity'&&leaving())done()
 });
 brand.addEventListener('animationend',e=>{
  if(e.target!==brand||!film.open)return;
  if(e.animationName==='signature'&&signing()&&!leaving())reveal(false,true);
  if(e.animationName==='encaixe'&&leaving())done()
 });
 function sign(){
  if(!film.open||signing()||leaving())return;
  cancelAnimationFrame(frame);
  film.classList.add('signing');
  // Com movimento reduzido não há animationend. Também cobre interrupções.
  outro=setTimeout(()=>reveal(false,true),quiet.matches?840:4000)
 }
 function fallback(){
  if(!film.open||signing()||leaving())return;
  video.pause();film.classList.add('still');sign()
 }
 function tick(now){
  if(!film.open||signing()||leaving())return;
  if(video.currentTime>t+.001){lastMotion=now;t=video.currentTime}
  if(t>=cue||video.ended)return sign();
  if(document.hidden)lastMotion=now;
  if(now-lastMotion>8000)return fallback();
  frame=requestAnimationFrame(tick)
 }
 function play(){
  const id=run;lastMotion=performance.now();
  video.play()?.catch(err=>{
   if(id!==run||signing()||leaving())return;
   if(err.name!=='NotAllowedError')return fallback();
   video.muted=true;
   video.play()?.catch(()=>{if(id===run)fallback()});
  });
  cancelAnimationFrame(frame);frame=requestAnimationFrame(tick)
 }
 function orient(){
  const src=get(portrait.matches?'source[media]':'source:not([media])',video).src;
  if((video.src||video.currentSrc)===src||signing()||leaving())return;
  const resume=film.open?t:0,id=++run;
  video.pause();video.src=src;film.classList.remove('playing');
  video.addEventListener('loadedmetadata',()=>{
   if(run===id&&resume>0)video.currentTime=Math.min(resume,video.duration-.05)
  },{once:true});
  video.load();
  if(film.open)play()
 }
 function show(){
  if(film.open)return;
  stopClock();orient();run++;t=0;
  video.defaultMuted=false;video.muted=false;video.volume=1;
  if(video.currentTime>0)video.currentTime=0;
  body.classList.remove('arrival');body.classList.add('showing-film');
  film.showModal();ready();
  // A reprise também termina com o cabeçalho no lugar, mesmo após rolagem.
  window.scrollTo({top:0,left:0,behavior:'instant'});
  play();
 }
 function soundOnTap(e){
  if(!e.isTrusted||!video.muted||!film.open||signing()||leaving())return;
  const id=run;
  video.muted=false;
  video.play()?.catch(()=>{if(id!==run)return;video.muted=true;video.play()?.catch(()=>{})})
 }
 video.addEventListener('playing',()=>{
  if(!film.open||signing()||leaving())return;
  film.classList.add('playing');lastMotion=performance.now()
 });
 if(portrait.addEventListener)portrait.addEventListener('change',orient);
 else portrait.addListener(orient);
 film.addEventListener('click',soundOnTap);
 film.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')soundOnTap(e)});
 video.addEventListener('ended',sign);
 film.addEventListener('cancel',e=>{e.preventDefault();reveal()});
 window.addEventListener('pagehide',()=>reveal(true));
 if(!film.showModal){ready();return}
 many('.replay').forEach(b=>{b.hidden=false;b.onclick=show});
 function enter(){
  forced=location.hash==='#filme';
  if(forced||!location.hash){
   show()
  }else{ready();body.classList.add('arrival')}
 }
 enter();
 window.addEventListener('pageshow',e=>{if(e.persisted)enter()});
 window.addEventListener('hashchange',()=>{if(location.hash==='#filme'){forced=true;show()}});
}

function heroMotion(){
 const bg=get('#comboio'),button=get('.loop-toggle'),first=get('.s0');
 if(!bg||!button||!first)return;
 const intro=get('video',film);
 const clip=matchMedia('(max-width: 760px)').matches?bg.dataset.small:bg.dataset.large;
 let inView=true,paused=quiet.matches||!!navigator.connection?.saveData;
 let failed=false,fallback=null;
 bg.muted=true;
 // Reutiliza o mesmo MP4 fragmentado em uma linha do tempo contínua.
 // O atributo loop também funciona em navegadores sem MediaSource.
 function prepare(){
  if(bg.hasAttribute('src'))return;
  bg.preload='auto';
  const Source=window.MediaSource||window.ManagedMediaSource;
  const mime='video/mp4; codecs="avc1.640029"';
  if(!Source?.isTypeSupported(mime)||location.protocol==='file:'){
   bg.src=clip;return
  }
  const source=new Source(),url=URL.createObjectURL(source);
  let buffer,bytes;
  function native(){
   if(bg.getAttribute('src')!==url)return;
   bg.removeEventListener('timeupdate',fill);
   URL.revokeObjectURL(url);
   fallback=null;bg.src=clip;sync()
  }
  function fill(){
   if(source.readyState!=='open'||buffer.updating||!bytes)return;
   try{
    const ranges=buffer.buffered,t=bg.currentTime;
    const end=ranges.length?ranges.end(ranges.length-1):0;
    if(end-t>6.5)return;
    // Mantém somente algumas voltas em memória, inclusive em visitas longas.
    if(ranges.length&&t-ranges.start(0)>14)buffer.remove(0,t-7);
    else buffer.appendBuffer(bytes)
   }catch{native()}
  }
  fallback=native;
  source.addEventListener('sourceopen',async()=>{
   URL.revokeObjectURL(url);
   try{
    buffer=source.addSourceBuffer(mime);
    buffer.mode='sequence';
    buffer.addEventListener('error',native);
    buffer.addEventListener('updateend',fill);
    const response=await fetch(clip);
    if(!response.ok)throw Error();
    bytes=await response.arrayBuffer();
    bg.addEventListener('timeupdate',fill);
    fill()
   }catch{native()}
  },{once:true});
  bg.src=url
 }
 function controls(){
  button.hidden=first.hidden||failed;
  button.classList.toggle('paused',paused);
  button.setAttribute('aria-label',paused?'Reproduzir vídeo de fundo':'Pausar vídeo de fundo')
 }
 function sync(){
  controls();
  const behindIntro=film.open&&!film.classList.contains('leaving');
  if(failed||paused||document.hidden||first.hidden||!inView||behindIntro){
   if(!bg.paused)bg.pause();
   return
  }
  prepare();
  if(bg.paused)bg.play()?.catch(error=>{
   if(error.name==='AbortError')return;
   if(error.name==='NotAllowedError')paused=true;
   else if(fallback)return fallback();
   else failed=true;
   controls()
  })
 }
 // Dá prioridade à abertura. A marca encobre a preparação do primeiro quadro.
 function warmUp(){
  if(intro.currentTime<5||paused||first.hidden||document.hidden)return;
  intro.removeEventListener('timeupdate',warmUp);
  prepare()
 }
 intro.addEventListener('timeupdate',warmUp);
 button.addEventListener('click',()=>{paused=!paused;sync()});
 bg.addEventListener('error',()=>{
  if(fallback)return fallback();
  failed=true;controls()
 });
 const observer=new MutationObserver(sync);
 observer.observe(film,{attributes:true,attributeFilter:['class','open']});
 observer.observe(first,{attributes:true,attributeFilter:['hidden']});
 if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{
   inView=entry.isIntersecting;
   sync()
  }).observe(first)
 }
 document.addEventListener('visibilitychange',sync);
 if(quiet.addEventListener)quiet.addEventListener('change',()=>{
  paused=quiet.matches||!!navigator.connection?.saveData;sync()
 });
 sync()
}

function crossSection(){
 const scene=get('.cross'),cv=get('#estrada'),ctx=cv.getContext('2d'),mount=get('.mount');
 if(!ctx)return;
 const buttons=many('[data-level]',scene),descriptions=many('.spec p',scene);
 const images=[],thickness=[.218,.149,.135,.093],corners=[[-.95,-1.17],[.95,-1.17],[.95,1.17],[-.95,1.17]];
 let level=3, separation=0, target=0, angle=0, delta=0, playing=0, active=false, started=false, grip=null;
 let spin=0, offset=0, focus=[0,0,0,1], visible=true;
 function render(){
  const w=cv.width,h=cv.height,scale=w/3.4,a=angle+spin,co=Math.cos(a),si=Math.sin(a);
  const elevation=.355+.075*(1-separation), up=Math.cos(elevation),front=Math.sin(elevation);
  const gap=.168*separation,total=thickness.reduce((t,v)=>t+v,0)+gap*3;
  const iso=([x,z],v)=>[w*.5+(x*co+z*si)*scale,h*.49+((x*si-z*co)*front-(v-total*.5)*up)*scale];
  const path=(arr)=>{ctx.beginPath();arr.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()};
  function textured(p,q,r,img,id,side,dim){
   const H=side?thickness[id]*.53:1;
   ctx.save();
   ctx.setTransform(q[0]-p[0],q[1]-p[1],r[0]-p[0],r[1]-p[1],p[0],p[1]);
   ctx.fillStyle=['#80492f','#b27d50','#968f83','#40454a'][id];ctx.fillRect(0,0,1,1);
   if(img&&img.complete&&img.naturalWidth)ctx.drawImage(img,0,side?167:0,640,640*H,0,0,1,1);
   const gradient=ctx.createLinearGradient(0,0,side?0:.72,1);
   if(side){
    gradient.addColorStop(0,'rgba(255,222,179,.19)');
    gradient.addColorStop(.12,'rgba(0,0,0,'+dim+')');
    gradient.addColorStop(1,'rgba(5,6,8,'+(dim+.21)+')');
   }else{
    gradient.addColorStop(0,'rgba(0,1,8,.42)');gradient.addColorStop(1,'rgba(255,239,206,.15)');
    if(id===3){
      ctx.fillStyle='#e2ddcb';for(const x of [.055,.937])ctx.fillRect(x,0,.009,1);
      ctx.fillStyle='#ffba1a';for(const x of [.477,.507])ctx.fillRect(x,0,.016,1);
      ctx.fillStyle='#ffffff12';ctx.fillRect(.17,0,.09,1);ctx.fillRect(.71,0,.09,1);
    }
   }
   ctx.fillStyle=gradient;ctx.fillRect(0,0,1,1);
   ctx.fillStyle='rgba(6,10,17,'+(.35*separation*(1-focus[id]))+')';ctx.fillRect(0,0,1,1);
   ctx.restore();
  }
  ctx.clearRect(0,0,w,h);
  let base=0;
  for(let j=0;j<4;j++){
   const z0=base,z1=base+thickness[j],upper=corners.map(p=>iso(p,z1)),lower=corners.map(p=>iso(p,z0));
   base=z1+gap;
   ctx.save();ctx.shadowColor='#000c';ctx.shadowBlur=scale*(.04+.068*separation);ctx.shadowOffsetY=scale*.056;
   path(lower);ctx.fillStyle='#111';ctx.fill();ctx.restore();
   for(let k=0;k<4;k++){
    const m=(k+1)%4;
    if(upper[m][0]<=upper[k][0]+.05)continue;
    const brightness=.5-.33*(k===0?-si:k===1?co:k===2?si:-co);
    textured(upper[k],upper[m],lower[k],images[j],j,true,Math.max(.13,brightness*.78))
   }
   textured(upper[0],upper[1],upper[3],images[j],j,false,0);
   ctx.save();path(upper);ctx.strokeStyle='rgba(255,246,220,.28)';ctx.lineWidth=w*.00096;ctx.stroke();
   if(focus[j]*separation>.001){
    ctx.shadowColor='#fdab07';ctx.shadowBlur=scale*.044;ctx.strokeStyle='rgba(255,184,21,'+focus[j]*separation+')';
    ctx.lineWidth=scale*.0066;ctx.stroke();
   }
   ctx.restore();
  }
 }
 function step(){
  const factor=quiet.matches?1:.106;
  separation+=(target-separation)*factor;angle+=(delta-angle)*factor;
  let rest=Math.abs(target-separation)+Math.abs(delta-angle);
  focus=focus.map((f,i)=>{let goal=Number(i===level);rest+=Math.abs(f-goal);return f+(goal-f)*factor});
  render();playing=0;
  if(rest>.002&&visible)request();
 }
 function request(){if(!playing)playing=requestAnimationFrame(step)}
 function setExpand(on){
  active=true;target=on?1:0;
  mount.textContent=on?'Juntar camadas':'Separar camadas';
  request()
 }
 function choose(n){
  level=n;buttons.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.level)===n)));
  descriptions.forEach((p,i)=>p.hidden=i!==n);
  delta=.21+n*.155;setExpand(true);
 }
 buttons.forEach(b=>b.onclick=()=>choose(Number(b.dataset.level)));
 mount.hidden=false;mount.onclick=()=>setExpand(target<.5);
 cv.onpointerdown=e=>{if(e.button!==0)return;grip=e.clientX;offset=spin;cv.setPointerCapture(e.pointerId)};
 cv.onpointermove=e=>{if(grip!==null){spin=offset+(e.clientX-grip)*.011;request()}};
 cv.onpointerup=cv.onlostpointercapture=cv.onpointercancel=()=>grip=null;
 cv.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){spin+=(e.key==='ArrowLeft'?-1:1)*.16;e.preventDefault();request()}};
 function begin(){
  if(started)return;
  started=true;
  for(let i=0;i<4;i++){
   let image=new Image();images.push(image);image.onload=request;image.src='./cinema/piso-'+i+'.webp';
  }
  request()
 }
 function scroll(){
  if(!visible||active)return;
  const box=cv.getBoundingClientRect();
  const progress=quiet.matches?1:smooth((innerHeight-box.top)/(box.height*.73+innerHeight*.15));
  target=progress;delta=.04+.635*progress;
  mount.textContent=target>.5?'Juntar camadas':'Separar camadas';request();
 }
 if('IntersectionObserver'in window){
  const reveal=new IntersectionObserver(items=>{visible=items[0].isIntersecting;if(visible){begin();scroll();request()}},{rootMargin:'220px'});
  reveal.observe(scene)
 }else{begin();scroll()}
 addEventListener('scroll',scroll,{passive:true});addEventListener('resize',scroll);
}

function details(){
 if(quiet.matches)return;
 if('IntersectionObserver'in window){
  const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{
   if(e.isIntersecting){e.target.classList.add('in');reveal.unobserve(e.target)}
  }),{rootMargin:'0px 0px -3% 0px',threshold:.02});
  many('.head,.card,.layer-heading,.layer-copy,.split>img,.split>div,.tile,.band .row,.panel:not([hidden]),.intro,main aside').forEach(el=>{
   if(el.matches('.card,.tile'))el.style.setProperty('--stagger',(Array.from(el.parentNode.children).indexOf(el)%3)*85+'ms');
   el.classList.add('rise');reveal.observe(el)
  });
 }
 const stage=get('.hero');
 if(!stage)return;
 let anim=0;
 function onScroll(){
  if(anim)return;
  anim=requestAnimationFrame(()=>{
   anim=0;
   stage.style.setProperty('--drift',Math.min(scrollY*.11,stage.clientHeight*.11)+'px');
  });
 }
 addEventListener('scroll',onScroll,{passive:true});
}
if(film){opening();heroMotion()}
if(get('#estrada'))crossSection();
details();
})();
