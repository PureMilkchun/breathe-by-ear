// Screen 15 shares the existing plates, symbol, typeface and recorded xun.
// Keep the sample measurements separate from microphone and lighting events.
customElements.define('session-review',class extends HTMLElement {
 connectedCallback(){
  const onSet=shots.active
  const root=this.shadowRoot || this.attachShadow({mode:'open'})
  const $=selector=>root.querySelector(selector)
  root.innerHTML=`<style>

*{box-sizing:border-box;margin:0;padding:0}
main{position:absolute;transform-origin:top left;width:390px;height:844px;overflow:hidden;isolation:isolate;--ink:#163b29;--muted:#345641;--glass:#f6ffe5;--line:#3153382f;--solid:#163c2b;--deep:#355a36;--soft:#b5dd7b;color:var(--ink);background:#fbf6e9}
main.E{--ink:#143e53;--muted:#295069;--glass:#eefbff;--line:#234b6230;--solid:#174559;--deep:#32667d;--soft:#59bfc5;background:#d8eafe}
#art,.light,.mist,.wash{position:absolute;inset:0;pointer-events:none}
#art{background-position:center 32px;background-repeat:no-repeat;background-size:cover;z-index:-4}
.light{z-index:-3;inset:-95px;mix-blend-mode:soft-light;filter:blur(30px);background:radial-gradient(ellipse 36% 23% at 32% 45%,#fffbea,transparent),radial-gradient(ellipse 30% 30% at 78% 64%,var(--soft),transparent)}
svg{width:20px;height:20px;stroke:currentColor;stroke-width:1.65;fill:none;stroke-linecap:round;stroke-linejoin:round;flex:none}
.brand, .flex,button,.caption,.stat-label{display:flex;align-items:center}
.brand{position:absolute;top:54px;left:0;right:0;justify-content:center;height:36px;gap:7px;font-size:14.5px;font-weight:580;letter-spacing:-.045em}
.brand svg{width:24px;height:24px;stroke-width:1.45}
.heading{position:absolute;top:122px;left:24px;right:24px}
.E .heading{text-align:center}
h1{font-size:49px;letter-spacing:-.063em;font-weight:610;line-height:1.07}
.heading p{margin-top:12px;font-size:16px;font-weight:440;line-height:1.42;letter-spacing:-.025em;color:var(--muted)}
.film{position:absolute;top:215px;left:0;width:390px;height:230px}
.mist{background:radial-gradient(ellipse 92% 11% at 50% 40%,#fffef0d4,transparent);z-index:-1}
#silk{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
button{cursor:pointer;font:inherit;border:0;background:none;color:inherit;justify-content:center;transition:transform .18s,filter .2s}
button:active{transform:scale(.964)}button:focus-visible{outline:3px solid #b4672b;outline-offset:3px}
.listen{position:absolute;top:723px;left:21px;width:216px;height:60px;padding:0 10px;gap:9px;border-radius:40px;white-space:nowrap;box-shadow:0 4px 24px #1c45371a,inset 0 1px 0 #fff8;border:1px solid #ffffffcd;background:linear-gradient(134deg,#ffffffe6,#ffffff91);backdrop-filter:blur(19px) saturate(130%);font-size:16px;letter-spacing:-.027em;font-weight:570}
.listen svg{width:18px;height:18px;fill:currentColor;stroke:none}
.listen .stamp{border-left:1px solid var(--line);padding-left:11px;margin-left:2px;color:var(--muted);font-size:13px;letter-spacing:-.018em;font-weight:500;font-variant-numeric:tabular-nums}
.sheet{position:absolute;inset:505px 20px auto;height:194px;border-radius:34px;background:linear-gradient(128deg,#ffffffa8,#ffffff5c 68%,#ffffff86);border:1px solid #fffe;box-shadow:inset 0 1px 1px #fff8,0 9px 44px #0f482615;backdrop-filter:blur(32px) saturate(124%);padding:21px 22px}
.stats{display:grid;grid-template-columns:56% 44%;padding-bottom:17px;border-bottom:1px solid var(--line)}
.stats>div+div{padding-left:17px;border-left:1px solid var(--line)}
.stat-label{gap:6px;letter-spacing:-.022em;font-size:13.5px;color:var(--muted);font-weight:515;white-space:nowrap;line-height:20px}
.stat-label svg{width:17px;height:17px;stroke-width:1.75}
.value{display:flex;align-items:baseline;font-size:32px;letter-spacing:-.056em;font-weight:550;gap:8px;line-height:36px;margin-top:5px}
.unit{font-size:14px;font-weight:460;line-height:20px;letter-spacing:-.024em;color:var(--muted)}
.hrv{padding-top:15px;position:relative}
.hrv .value svg{align-self:center;width:20px;height:20px;stroke-width:1.45}
.graph{position:absolute;right:1px;bottom:0px;width:109px;height:47px;overflow:visible}
.done{position:absolute;top:723px;left:248px;right:21px;height:60px;background:linear-gradient(117deg,var(--solid),var(--deep));box-shadow:0 7px 20px #193c321b,inset 0 1px 1px #fff4;opacity:.96;color:white;border-radius:36px;font-size:17px;font-weight:540;letter-spacing:-.026em}
:lang(zh) .brand{font-size:16px;letter-spacing:.1em}
:lang(zh) h1{font-size:44px;letter-spacing:-.036em;line-height:1.16}
:lang(zh) .heading p,:lang(zh) .stat-label,:lang(zh) button{letter-spacing:.02em}
:lang(zh) .stat-label{font-size:14px}
@media(prefers-reduced-motion:no-preference){.light{animation:drift 9s ease-in-out infinite alternate}
.summary.show .heading,.summary.show .sheet,.summary.show button{animation:arrive .9s ease both}
.summary.show .listen{animation-delay:.4s}
.summary.show .sheet{animation-delay:.48s}
.summary.show .done{animation-delay:.55s}}
@keyframes drift{0%{transform:translate(-7%,2%) rotate(-8deg)}100%{transform:translate(9%,4%) rotate(11deg)}}
@keyframes arrive{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.E #art{background-size:100% 100%;background-position:0 -44px;background-repeat:no-repeat;background-color:#ceeede}
.C .wash{background:linear-gradient(180deg,#fbf6eb 4%,transparent 20%,#ffffed72 38%,transparent 49%,#e1f1c92b 84%,#ecf7debb 101%)}
:lang(zh) .listen{font-size:15px;gap:7px}
:lang(zh) .unit{font-size:13px}
.E .graph{color:#245e6d}
.C .graph{color:#2a5a3b}
.E .wash{background:linear-gradient(180deg,#d6ebff 3%,#e6f3ff80 24%,#f1faff5c 41%,transparent 56%,#dcf4ff25 88%,#dbfaff 94%)}
:host{display:block;position:absolute;inset:0;letter-spacing:-.028em}
.demo{position:absolute;top:793px;width:100%;text-align:center;font-size:11px;letter-spacing:.01em;color:var(--muted)}
</style>
<main class="${design}">
<div id="art"></div><div class="light"></div><div class="wash"></div>
<div class="brand">${brand}<span data-t="brand"></span></div>
<section class="summary ${onSet?'':'show'}">
<div class="heading"><h1 data-t="title"></h1><p data-t="copy"></p></div>
<div class="film"><div class="mist"></div><canvas aria-hidden="true" id="silk" width="1170" height="690"></canvas></div>
<button class="listen" id="listen"><svg viewBox="0 0 20 20"><path id="symbol"/></svg><span id="playText"></span><span class="stamp">0:11</span></button>
<section class="sheet">
<div class="stats"><div><div class="stat-label"><svg viewBox="0 0 24 24"><path d="M2 8h10a3 3 0 1 0-3-3M2 12h16a3 3 0 1 1-3 3M2 16h5a3 3 0 1 1-3 3"/></svg><span data-t="breaths"></span></div>
<div class="value">18<span class="unit" data-t="rate"></span></div></div>
<div><div class="stat-label"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.4"/><path d="M12 6v6l4 2"/></svg><span data-t="time"></span></div>
<div class="value">03:00</div></div></div>
<div class="hrv"><div class="stat-label"><svg viewBox="0 0 24 24"><path d="M2 12h5l3-9 4 18 3-9h5"/></svg><span data-t="hrv"></span></div>
<div class="value">42<svg viewBox="0 0 20 20"><path d="M2 10h16M12 4l6 6-6 6"/></svg>56<span class="unit">ms</span></div>
<svg class="graph" viewBox="0 0 109 47" aria-hidden="true"><defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".19"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient><path id="trace" d="M0 35 C6 35 9 25 15 27S22 34 28 31S37 16 43 20S50 28 56 23S63 10 69 13S78 25 83 21S90 9 95 11S102 8 106 5"/></defs><use href="#trace" stroke-width="1.55"/><path id="area" fill="url(#shade)" stroke="none"/><circle cx="106" cy="5" r="3" fill="currentColor" stroke="none"/></svg>
</div></section>
<button class="done" data-t="done"></button></section>
<div class="demo" data-t="demo"></div></main>`
  $('#art').style.backgroundImage='url("'+files[design+'4']+'")'
  const motion=matchMedia('(prefers-reduced-motion:reduce)'),lotus=design==='E'
  const ctx=$('#silk').getContext('2d',onSet?{willReadFrequently:true}:undefined)
  if(onSet)$('.light').style.animation='none'
  const audio=sample('xun')
  audio.volume=tune.xunOn?tune.replay/100:0
  const count=shots.shortReview?3:tune.displayCount,seconds=shots.shortReview?60:tune.displayTime
  const rate=+(count*60/seconds).toFixed(1)
  const stats=root.querySelectorAll('.value')
  stats[0].firstChild.nodeValue=String(count)
  stats[1].textContent=clockText(seconds)
  stats[2].firstChild.nodeValue=String(tune.hrvFirst)
  stats[2].childNodes[2].nodeValue=String(tune.hrvLast)
  if(count>99||rate>=10)stats[0].style.fontSize='26px'
  if(zh&&rate>99){stats[0].style.fontSize='24px';stats[0].style.gap='5px'}
  if(rate>999)stats[0].querySelector('.unit').style.fontSize='11px'
  const chart=$('.graph')
  if(tune.hrvLast<tune.hrvFirst)chart.style.transform='scaleY(-1)'
  if(tune.hrvLast===tune.hrvFirst){
   $('#trace').setAttribute('d','M0 23 Q12 20 24 23 T48 23 T72 23 T96 23 L106 23')
   chart.querySelector('circle').setAttribute('cy','23')
  }
  if(!tune.showBrand||tune.showMonitor)root.querySelector('.brand')?.style.setProperty('visibility','hidden')
  const events=new AbortController()
  const epoch=performance.now()
  let raf=0,failed=false,lastFrame=-Infinity
  const en={brand:'Breathe by Ear',title:'Your rhythm.',copy:'You made time for yourself today.',breaths:'Breaths',rate:rate+' / min',time:'Duration',hrv:'Heart rate variability',listen:'Last 3 breaths',pause:'Pause',resume:'Resume',done:'Done',demo:'Sample data',preview:'Replay the last three breaths',error:'Try again'}
  const chinese={brand:'听息',title:'你的呼吸节奏',copy:seconds===180?'今天，你为自己留了三分钟。':'今天，你给自己留了一点时间。',breaths:'呼吸次数',rate:'次 · '+rate+' 次/分',time:'练习时长',hrv:'心率变异性',listen:'最后三次呼吸',pause:'暂停',resume:'继续聆听',done:'完成',demo:'示例数据',preview:'回听最后三次呼吸',error:'再试一次'}
  function update(){
   let playing=!audio.paused, partial=audio.currentTime>0&&!audio.ended
   $('#symbol').setAttribute('d',playing?'M4 3H8V17H4ZM12 3H16V17H12Z':'M5 3Q5 1 7 2L18 9Q19.4 10 18 11L7 18Q5 19 5 17Z')
   $('#playText').textContent=failed?words.error:playing?words.pause:partial?words.resume:words.listen
   $('#listen').setAttribute('aria-label',partial||failed?$('#playText').textContent:words.preview)
   $('.stamp').textContent='0:'+String(partial?Math.floor(audio.currentTime):11).padStart(2,'0')
  }

  const words=zh?chinese:en
  root.querySelectorAll('[data-t]').forEach(n=>n.textContent=words[n.dataset.t])
  $('#area').setAttribute('d',$('#trace').getAttribute('d')+'V47H0Z')
  $('.done').onclick=()=>jump(1)
  $('#listen').onclick=async()=>{
   if(!audio.paused){ audio.pause();return }
   failed=false
   try { await audio.play() }
   catch(e){ if(e.name!=='AbortError'&&this.isConnected){failed=true;update()} }
  }
  for(const name of ['pause','play','timeupdate','ended']){
   audio.addEventListener(name,()=>{update();start()},{signal:events.signal})
  }
  this.pause=()=>audio.pause()
  this.cleanup=()=>{
   events.abort()
   cancelAnimationFrame(raf)
   audio.pause()
   audio.removeAttribute('src')
   audio.load()
  }
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){audio.pause();cancelAnimationFrame(raf);raf=0}
   else start()
  },{signal:events.signal})
  motion.addEventListener('change',start,{signal:events.signal})

  // Recorded note onsets, offsets (seconds) and ribbon heights (logical pixels).
  const {sin,cos,PI}=Math
  const colors=lotus?['#447b95','#0a7997','#5eb6ad','#f5ffff','#93c8d8','#feb8ab','#316081']:['#355637','#28694a','#739c5b','#ffffec','#cbd786','#ffcf88','#235340']
  const spans=[[.52,2.49,39],[3.62,6.70,58],[7.67,10.13,46]]
  const X=t=>7+390*t/11.2
  ctx.scale(3,3)
  function grad(x1,y1,x2,y2,stops){let g=ctx.createLinearGradient(x1,y1,x2,y2);for(let [pos,c] of stops)g.addColorStop(pos,c);return g}
  function smooth(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
  function draw(t,sec){
   const c=ctx,p=colors,where=X(sec),a=smooth(t/1.95),intro=1-a,time=t*1.04
   c.clearRect(0,0,390,230)
   c.lineCap='round';c.lineJoin='round'
   const n=140,off=105
   let st=grad(0,0,390,0,[[0,p[0]+'00'],[.11,p[0]+'8c'],[.48,p[6]+'af'],[.91,p[0]+'8c'],[1,p[0]+'00']])
   c.beginPath();c.moveTo(0,off);c.lineTo(390,off);c.strokeStyle=st;c.lineWidth=.63;c.globalAlpha=a*.62;c.stroke()
   for(let id=0;id<3;id++){
    let [beg,end,amp]=spans[id],hot=sec>0?smooth((sec-beg+.2)/.36)*smooth((end+.23-sec)/.43):0
    let left=(X(beg)-31)*a+id*130*(1-a),right=(X(end)+31)*a+(id+1)*130*(1-a)
    let points=[]
    for(let i=0;i<=n;i++){
     let u=i/n,x=left+(right-left)*u,phi=u*PI,edge=sin(phi)**2.85
     let v=sin(time*1.27+id*1.8),turn=sin(time*.74+1.8*id)
     let l=amp*edge*(1+.055*v+.09*hot)*(1-.22*sin(2*phi))
     let swell=Math.max(0,sin(PI*x/390))**1.3
     let y=off - a*l*(.08-.09*cos(phi*2-.47+.3*v)) + a*4*sin(x*.038-.5+sin(time)*.41) - intro*swell*(33*sin(x/90+.5)+6)+a*edge*turn*3
     let height=a*l*.76+intro*34*swell,fold=phi*1.54-.81+turn*.29+id*.26
     points.push({x,y,height,fold,edge})
    }
    for(let k=0;k<3;k++){
     let layers=29
     function line(q){
      for(let i=0;i<points.length;i++){
       let {x,y,height:h,fold:f,edge}=points[i]
       let shift=k===0?-.84*cos(f-.72*q-.71)+.69*q-.06:k===1?.81*cos(f-2.28+q+.32*sin(time*.78+id))-.78*q+.17:.49*sin(f*1.4+.5+.48*sin(time*1.27+id*1.8))-.75*q-.31
       let Y=y+h*(a*shift+intro*(q-.5)*cos(x*.023+q*.45+k))+intro*12*sin(.02*x+q*3+k)+edge*1.4*sin(.042*x+time+q+k)
       if(i===0)c.moveTo(x,Y);else c.lineTo(x,Y)
      }
     }
     c.beginPath();line(0);c.closePath()
     let g=grad(a*left,0,a*right+intro*390,0,[[0,p[0]+'00'],[.14,p[k===0?6:2]],[.36,p[k===1?5:1]],[.58,p[k===2?3:2]],[.8,p[k===1?6:1]],[1,p[0]+'00']])
     c.globalAlpha=a*(.16+hot*.19);c.fillStyle=g;c.fill()
     for(let j=0;j<=layers;j++){
      let q=j/layers
      c.beginPath();line(q);c.strokeStyle=j===0||j===layers?(k===1?p[3]:g):g;c.globalAlpha=((j===0||j===layers) ? .9 : .53+.16*sin(q*7+k))*(.74+.26*a);c.lineWidth=j===0?1.03:.52;c.stroke()
     }
    }
   }
   c.globalAlpha=1
   if(sec>0&&sec<11.19){
    let x=where,y=off
    for(let [b,e,h] of spans)if(sec>=b&&sec<=e)y-=h*.37*sin(PI*(sec-b)/(e-b))**1.8
    let glow=c.createRadialGradient(x,y,0,x,y,31);glow.addColorStop(0,'#ffffff');glow.addColorStop(.2,p[5]+'cc');glow.addColorStop(1,p[5]+'00');c.fillStyle=glow;c.fillRect(x-32,y-32,64,64)
    c.beginPath();c.arc(x,y,4.5,0,PI*2);c.fillStyle=p[6];c.fill();c.lineWidth=1.8;c.strokeStyle='#fff';c.stroke()
   }
  }

  function frame(now){
   raf=0
   if(document.hidden)return
   if(now-lastFrame>=30||motion.matches||freeze){
    lastFrame=now
    draw(motion.matches||freeze?4.8:(now-epoch)/1000,audio.ended?0:audio.currentTime)
   }
   if((!motion.matches&&!freeze)||!audio.paused)start()
  }
  function start(){if(!onSet&&!raf)raf=requestAnimationFrame(frame)}
  update()
  // Hold the complete card from the first frame. It is a stationary insert.
  if(onSet)draw(4.8,0)
  else start()
 }
 disconnectedCallback(){this.cleanup?.()}
})
