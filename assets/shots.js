// A take has three boundaries: standby, the cue, and a held last frame.
// Timing and playback are private to this page. No saved rehearsal preferences change.
const shots=(()=>{
 const plan=[
  ['A','发现微光','First glow','陶埙微亮，轻轻起伏一次。手机保持黑屏。'],
  ['B','点开 App','Open app','点图标打开首页，点 Check in first 进入捧起提示。亮度保持到换镜。'],
  ['C','捧起提示','Hold gently','画面停在捧起提示，播放双手捧起的引导。'],
  ['B','双手捧起','Thumbs','听到拇指提示后将陶埙捧起，微光渐暗。'],
  ['C','手机提问','Question','只问第一句，停在问题画面。'],
  ['D','闭眼回答','Answer','只显示回答字幕，留出同期声。'],
  ['C','吸气提示','Full cycle','手机和陶埙走完整一轮，停在收尾。'],
  ['B','吸气到收尾','08 + 10','肩后连拍一整轮，含 10 号灯光渐暗。'],
  ['A','靠近吹口','Blow','侧面轻吹，从最亮处渐暗。'],
  ['B','渐暗补拍','Dim insert','从吹气开始补拍 10。连拍请选 08。'],
  ['B','换手抬起','Lift','从双手放低切到贴耳提示，等待换手。'],
  ['A','贴耳回听','Listen','先听贴耳提示，再听三声埙音。声音走手机，静音拍摄也会起伏。'],
  ['C','练后回顾','Summary','停留在回顾页。展示示例数据。'],
  ['E','外壳试握','Grip','黑屏、停灯。转动外壳露出吹口。'],
  ['E','开壳','Open shell','黑屏、停灯。先手动断开全部电源再开壳。'],
  ['E','合壳','Reassemble','黑屏、停灯。断电合壳，装好后再上电。'],
  ['E','感应波形','Live pulse','只展示左右实时脉搏信号，轻触再松开。'],
  ['E','成品点灯','Light test','手机黑屏。陶埙按吸吹时长亮暗一轮。']
 ]
 const cameras={all:'全部',A:'窗侧',B:'肩后',C:'手机',D:'回答',E:'桌面'}
 const defaults={wait:2,openGlow:40,glow:30,english:true,audio:true,short:true,shortEar:true,fullSide:false,icon:true}
 let options={...defaults},filter='all',recent=0,scroll=0,session=null,pending=0,loading=0,issue=''
 const current=()=>tools.open&&currentTab===5
 const readInt=(key,lo,hi)=>bound(Math.trunc(Number(localStorage[key])||0),lo,hi)
 try{
  const v=JSON.parse(localStorage.shoot21||'{}')
  for(const k of Object.keys(defaults))if(typeof v[k]===typeof defaults[k])options[k]=v[k]
  if(![0,2,5,8].includes(options.wait))options.wait=2
  options.openGlow=bound(Math.round(options.openGlow),1,100)
  options.glow=bound(options.glow,5,100)
  if(Object.hasOwn(cameras,localStorage.shootCam))filter=localStorage.shootCam
  recent=readInt('shootLast',0,18)
 }catch{}
 const keep=()=>{try{localStorage.shoot21=JSON.stringify(options);localStorage.shootLast=String(recent);localStorage.shootCam=filter}catch{}}
 const choices=(key,values)=>values.map(([val,label])=>`<button aria-pressed="${options[key]===val}" data-choice="${key}" onclick="shots.set('${key}',${val})">${label}</button>`).join('')
 function set(key,v){
  if(!current()||!Object.hasOwn(defaults,key)||loading)return
  if(key==='openGlow')v=bound(Math.round(Number(v))||defaults.openGlow,1,100)
  options[key]=v;keep()
  if(key==='openGlow'){
   textAt('#shotOpenPeak',v+'%')
   const hint=$('[data-shot="2"] .takeHint')
   if(hint)hint.textContent=v+'%'
   return
  }
  if(key==='glow'){textAt('#shotPeak',v+'%');return}
  const top=$('#inside').scrollTop,expanded=$('#shotOptions').open
  fill();$('#shotOptions').open=expanded;$('#inside').scrollTop=top
 }
 function open(){
  tools.classList.add('hardware','shotDesk')
  tools.innerHTML=`<div class="hwHead">
   <div class="rail"><button id="close" aria-label="退出调试台 · Close" onclick="tools.close()">${back}</button>
   <strong>现场拍摄 <em>Shot list</em></strong>
   <button class="appMore" onclick="panel(1)">硬件 <small>Hardware</small></button>
   <button class="appMore" onclick="panel(2)">设置 <small>Settings</small></button></div>
   <div class="shotStatus"><i></i><b id="shotLink"></b><button id="shotConnect" onclick="toggleLink()"></button></div>
   <div id="notice" role="status"></div>
   <div class="cameras"></div></div>
   <div id="inside"></div>
   <div id="shotFoot"></div><div id="status" role="status"></div>`
  fill();$('#inside').scrollTop=scroll
  // Warm the same WebGL scene while choosing a shot, never advance the take.
  const token=pending
  setTimeout(()=>{
   if(current()&&pending===token&&!suspended&&!wind.prepared())wind.prepare()
  },350)
  if(issue){notifyConsole(issue);issue=''}
 }
 function select(k){
  if(!current()||loading)return
  filter=k;keep();scroll=0;fill();$('#inside').scrollTop=0
 }
 function full(i){return [7,8,18].includes(i)||i===9&&options.fullSide}
 function sceneNote(i){
  const t=durations[9]+' + '+durations[10]+'s'
  if(full(i))return t
  if(i===9||i===10)return '↓ '+durations[10]+'s'
  return ['','微光',options.openGlow+'%','微光','渐暗','一句','静音','','','','','提示',options.shortEar?'三声 6s':'三声 11s','示例','无灯','断电','断电','实时'][i]
 }
 function fill(){
  $('.cameras').innerHTML=Object.entries(cameras).map(([k,c])=>`<button data-camera="${k}" aria-pressed="${k===filter}" onclick="shots.select('${k}')">${k==='all'?'01–18':k}<small>${c}</small></button>`).join('')
  const details=(key,c,e)=>flag(duo(c,e),`shots.set('${key}',this.checked)`,options[key],'shot_'+key)
  $('#inside').innerHTML=`
   <div class="slateIntro">
    <div class="slateWords"><b>选好镜头，点右下角开拍</b><small>长按右下角重置 · 返回键换镜</small></div>
    <i class="slatePhone" aria-hidden="true"></i>
   </div>
   <div class="shotWait"><span>撤手等待 <small>Delay</small></span>${choices('wait',[[0,'立即'],[2,'2 s'],[5,'5 s'],[8,'8 s']])}</div>
   <details id="shotOptions">
    <summary>${design==='C'?'松石':'初荷'} · ${options.english?'EN':'中文'} · ${options.audio?'有声':'静音'}<b>拍摄选项</b></summary>
    <div class="shotSettings">
    ${details('english','拍摄用英文','English')}
    ${details('audio','手机提示与埙声','Phone audio')}
    ${details('icon','02 从图标开始','App icon')}
    <label class="shotLevel">02 点开亮度 · Brightness <b id="shotOpenPeak">${options.openGlow}%</b><input id="openGlow" type="range" min="1" max="100" step="1" value="${options.openGlow}" oninput="shots.set('openGlow',+this.value)"></label>
    <p>只改 02。100% 对应 A、B 灯带各自的亮度上限。</p>
    ${details('fullSide','09 从吸气开始','Full cycle')}
    ${details('shortEar','12 样片三声 · 6 秒','Film edit')}
    <p>12 关闭样片时长后使用约 11 秒的完整埙声。静音只关闭出声，保留三次灯光起伏。</p>
    ${details('short','13 三次 · 一分钟','Sample')}
    <label class="shotLevel">01、03、04 微光 <b id="shotPeak">${options.glow}%</b><input type="range" min="5" max="100" step="5" value="${options.glow}" oninput="shots.set('glow',+this.value)"></label>
    <div class="shotGo">${option('调色 · Lights',"panel(1);bench.go('light')")}${option('节奏 · Timing',"panel(3)")}</div>
    <p>02 跟着手指点按，不等倒计时。其余镜头右下角轻点开始，长按约 1 秒回到首帧。结束后保留画面，再点可重拍。长按顶部中央或按返回键换镜。</p>
    <p>02 保持设定亮度到换镜，提示只播一次，返回选镜即停。01、03、04、09、10 最多待机 30 秒，长按右下角可重新就位。</p><p>拍摄中隐藏调试条，关闭点按跳段和环境声。提示与回听沿用手机音量开关。灯色和亮度上限沿用硬件页，明暗变化由陶埙计时。离开拍摄自动恢复原设置。</p>
    </div>
   </details>
   ${filter==='E'||filter==='all'&&recent>=14?'<div class="shotSafety">15、16 需要手动断电。屏幕变黑和熄灯都不会切断电源。</div>':''}
   ${filter==='D'?'<div class="shotQuote">I’m home, but I’m still rehearsing tomorrow’s presentation.</div>':''}
   <div class="shotGrid">${plan.map(([cam,c,en,msg],k)=>{
    const i=k+1
    return filter==='all'||cam===filter?`<button class="shotCard" data-shot="${i}" onclick="shots.arm(${i})" aria-label="${pad(i)} ${c} ${cam} ${msg}" ${i===recent?'aria-current="true"':''}>
     <span class="takeId">${pad(i)}</span><span class="takeName">${c}<small>${en}</small></span><span class="takeCam">${cam}</span><span class="takeHint">${sceneNote(i)}</span></button>`:''
   }).join('')}</div>
   <div class="shotNotes">${plan.map(([cam,c,en,msg],i)=>filter==='all'||cam===filter?`<p><b>${pad(i+1)}</b>${i===8&&options.fullSide?'侧面拍完整轮，等吸完再靠近吹口。':i===1&&!options.icon?'在首页点第一项，进入捧起提示。亮度保持到换镜。':msg}</p>`:'').join('')}</div>
   <p class="shotSafety">拆装请手动断电。17 需要真机信号，13 为样例。</p>`
  footer();paint()
 }
 function footer(){
  const i=recent&& (filter==='all'||plan[recent-1][0]===filter)?recent:0
  const button=i?`<button id="repeatShot" onclick="shots.arm(${i})">重拍 ${pad(i)} · ${plan[i-1][1]} <span>↻</span></button>`:'<span>点镜号就位 · Tap a shot to set</span>'
  $('#shotFoot').innerHTML=loading?'<span>正在准备首帧…</span><button onclick="shots.abort()">取消</button>':`${button}<button id="blackout" onclick="shots.blackout()">停灯 <small>Light off</small></button>`
 }
 function paint(){
  if(!current()||!$('#shotLink'))return
  const ok=fresh(),alert=ok&&bench.lampIssue(),s=$('.shotStatus')
  s.classList.toggle('ok',!!ok&&!alert);s.classList.toggle('warn',!!alert)
  textAt('#shotLink',alert||(ok?(stripColor.enabled()&&!stripColor.lit(5)?'灯色上限为零 · Lights off':`Lull-0617 · ${bench.fwText()} · ${bench.clockReady()?(tune.smoothScene?'陶埙计时 · 柔和':'陶埙计时'):'预制灯光需 02.9+'}`):watched?linkNames[response]:'未连陶埙 · 仅手机预演'))
  textAt('#shotConnect',watched?'断开':pendingBLE?'授权中':'连接陶埙')
  $('#shotConnect').disabled=!!pendingBLE||!!loading
  $('#blackout')?.toggleAttribute('disabled',!ok)
 }
 function abort(){
  pending++;loading=0
  if(current()&&$('#shotFoot')){tools.classList.remove('loading');footer();paint()}
 }
 function closeList(){
  if($('#inside'))scroll=$('#inside').scrollTop
  pending++;loading=0
 }
 function blackout(){bench.cancel(true);notifyConsole('已发停灯指令 · Light off requested')}
 // Never send a lamp command until a shot has been selected. A lost link
 // stays disarmed until the next intentional take, even after BLE reconnects.
 const linked=()=>!!session?.hw&&watched&&ticket===session.ticket&&snapshot?.boot===session.boot
 function disconnect(){
  if(!session?.hw)return
  if(watched&&ticket===session.ticket)window.Host?.phase(ticket,0,0)
  session.hw=false;issue='联动中断，清场后请检查连接 · Check link'
  session.trace=[];session.lastTrace=0;plot()
 }
 // Send fixed poses or clocked envelopes only. No WebView brightness loop.
 function lamp(level){
  const r=session
  if(!r)return
  r.lamp=level
  if(linked()&&!suspended){
   r.pose=bench.shotHold(level,r.i===2?r.pose:undefined)
   r.renewAt=performance.now()+10000
  }
 }
 function off(natural=false){
  if(emitting){endMirror(natural);if(session)session.lamp=0}
  else if(session?.lamp)lamp(0)
 }
 function tick(t){
  const r=session
  if(!r)return
  if(r.hw&&(!watched||ticket!==r.ticket||snapshot&&snapshot.boot!==r.boot||!fresh()&&t-signalAt>700||bench.lampIssue()))disconnect()
  if(!linked()||!fresh()){if(r.i===17)plot();return}
  if(r.i===17){
   if(t-r.stream>780){bench.shotWave();r.stream=t}
   if(t-r.lastPlot>75)plot()
  }
  // Shot 02 spans the icon, home, a single voice cue and the held pose.
  // Renew the same fixed level while this take remains visible and paired.
  // Losing the UI still leaves the independent native hold deadline in force.
  if(r.i===2){
   if(r.lamp>0&&r.pose&&!document.hidden&&!suspended&&t>=r.renewAt)lamp(r.lamp)
   return
  }
  if(r.lamp>0&&r.state==='ready'&&t-r.at>30000){lamp(0);r.expired=true}
 }
 function trace(x,at){
  const r=session
  if(!linked()||r.i!==17||x.length!==10||r.trace.at(-1)?.seq===x[2])return
  r.trace.push({at,seq:x[2],mask:x[3],left:x[6],right:x[9]})
  if(r.trace.length>125)r.trace.shift()
  r.lastTrace=at
 }
 function plot(){
  const r=session
  if(r?.i!==17||!$('#shotLeft'))return
  const now=r.lastPlot=performance.now()
  const f=linked()&&fresh()?snapshot:null
  for(const [k,key,mask] of [['left','Left',1],['right','Right',2]]){
   const [state,bpm]=f?.[k]||[-1,0]
   const valid=f&&state>0&&state!==4&&now-r.lastTrace<340&&(r.trace.at(-1)?.mask&mask)
   const values=valid?r.trace.filter(a=>a.mask&mask).map(a=>({at:a.at,v:a[k]})):[]
   bench.figure('shot'+key,values,design==='E'?'#226781':'#17624c')
   const waiting=!f?(zh?'未连接':'Offline'):state===-1?(zh?'无传感器':'Unavailable'):state===4?(zh?'饱和':'Saturated'):state===0?(zh?'等待轻触':'No contact'):(zh?'采集中':'Reading')
   textAt('#rate'+key,valid&&state===3&&bpm>0?'≈ '+bpm+' bpm':waiting)
  }
 }
 function signalPage(){
  $('#ui').innerHTML=`<div class="nav"><div class="brand">${brand}${zh?'听息':'Breathe by Ear'}</div></div>
  <div class="optical"><h1>${zh?'指尖的脉搏':'Your pulse.'}</h1><p>${zh?'实时光学信号':'Live optical signal'}</p>
  ${['Left','Right'].map((k,i)=>`<div><b>${zh?(i?'右手':'左手'):k+' hand'}</b><span id="rate${k}"></span><canvas id="shot${k}"></canvas></div>`).join('')}</div>`
  plot()
 }
 const launcher=`<svg viewBox="0 0 108 108"><rect width="108" height="108" rx="26" fill="#193F37"/><path fill="#BAE1BE" d="M54 17C40 17 20 47 20 64C20 96 88 96 88 64C88 47 68 17 54 17"/><path fill="#F5F8DA" d="M20 64C46 67 50 39 78 37Q70 22 54 17C40 17 20 47 20 64"/><path stroke="#193F37" stroke-width="4" fill="none" d="M18 61C46 65 52 36 80 37M21 72C45 74 62 45 85 48M30 80C53 82 67 55 90 60"/></svg>`
 function iconPage(){
  const now=new Date()
  $('#ui').innerHTML=`<div class="shotIcon"><div>${pad(now.getHours())}:${pad(now.getMinutes())}</div><span id="tapIcon">${launcher}${zh?'听息':'Breathe by Ear'}</span></div>`
  $('#art').style.backgroundImage='none';lastBg=''
 }
 function voice(key,scene){
  silentSpeech()
  if(!options.audio||!key)return
  if(!tune.voiceOn||!tune.narration)return
  if(zh){
   const text=({shotAsk:'今天过得怎么样？',shotEar:'把陶埙贴近耳边。',shotThumbs:'拇指轻轻放在感应区。'})[key]||lines[scene]
   if(text)window.Host?.voice?.(text,tune.narration,100)
   return
  }
  const a=speech=sample(key);setAudio(a,key,scene);a.playbackRate=1
  a.play().catch(()=>{})
 }
 function state(value){
  session.state=value
  session.mask.dataset.state=value
 }
 function frame(n,playing=false,turn=false){
  clearScene();wind.stop();auto=playing;id=n;sceneOffset=0
  stageStart=performance.now();stageLength=totalTime(n)
  if(isTraining(n)){
   if(turn)wind.turn(true)
   else wind.reset(n===9?7:8)
  }
  draw()
 }
 function cancelJobs(){
  const r=session
  if(!r)return
  r.gen++;clearTimeout(r.next);cancelAnimationFrame(r.earFrame)
  clearScene();wind.stop();auto=false;bg?.pause();off()
 }
 function later(ms,fn){
  const r=session,gen=r.gen
  clearTimeout(r.next)
  r.next=setTimeout(()=>{if(r===session&&r.gen===gen&&!suspended)fn()},Math.max(0,ms))
 }
 function envelope(rise,ms,lo,hi){
  if(linked()&&fresh()&&!suspended&&hi>lo){
   session.lamp=hi
   bench.shotFade(rise,ms,lo,hi)
  }
 }
 function done(){
  // Keep the last picture in frame until the director explicitly calls a cut.
  auto=false;wind.stop()
  if(session.i!==2)off(true)
  state('held')
 }
 const openingLevel=i=>i===2?options.openGlow:upGlow()
 const upGlow=()=>bound(Math.round(tune.ceiling*options.glow/100),1,tune.ceiling)
 const dimOnly=i=>i===10||i===9&&!options.fullSide
 function first(i){
  if(i<=4)return i<=2?1:2
  if(i===5)return 3
  if(i===6)return 4
  if(i<=10||i===18)return dimOnly(i)?10:9
  return ({11:11,12:12,13:15})[i]||1
 }
 function ready(){
  const r=session,i=r.i
  cancelJobs()
  r.at=performance.now();r.expired=false;r.trace=[];r.stream=-2000;r.lastTrace=0
  r.hw=false;r.ticket=ticket;r.boot=snapshot?.boot
  state('ready')
  r.mask.classList.toggle('dark',[1,14,15,16,18].includes(i))
  r.home=i===2&&!options.icon
  frame(first(i))
  if(i===2&&options.icon)iconPage()
  if(i===6)$('#ui .quote')?.replaceChildren()
  // Drawing the first frame can outlast a WebView polling interval. Read
  // the native queue once, still requiring a fresh sample on the same link.
  if(watched&&!suspended&&!fresh())pollBoard(r.ticket)
  if(session!==r||suspended)return
  r.hw=r.ticket===ticket&&fresh()&&(r.boot==null||r.boot===snapshot.boot)&&!bench.lampIssue()
  r.boot=snapshot?.boot
  if(i===17)signalPage()
  if(i<=4)lamp(openingLevel(i))
  else if(dimOnly(i))lamp(tune.ceiling)
  else if([7,8,9].includes(i))lamp(tune.floor)
  else off()
 }
 function breathe(n,turn=false){
  const r=session
  const wait=bench.prepareRun(n,0)
  if(wait){later(wait,()=>breathe(n,turn));return}
  r.lamp=0
  frame(n,true,turn)
  const origin=bench.atPhase(n)??stageStart
  if(r.i!==18)voice(n===9?'in2':'out2',n)
  later(origin+durations[n]*1000-performance.now(),()=>{
   if(n===9){breathe(10,true);return}
   done()
   frame(11)
  })
 }
 // The shot and the ordinary practice player have separate edits. Each tuple
 // marks one note's onset, crest, release, relative peak and two easings.
 // CLOCK requires at least 1 s per segment. The xun fills in every LED step.
 const earScore={
  short:[[50,1050,2050,84,9,60],[2050,3050,4170,78,8,13],[4170,5170,6170,70,10,19]],
  long:[[340,1400,2620,84,11,16],[3460,4740,6800,78,8,10],[7510,8590,10370,70,9,15]]
 }
 // 12 is also shot independently. Carry the spoken tail of 11 into the
 // take, keeping the instrument dark until playback actually starts.
 function cueEar(){
  const r=session,gen=r.gen
  const valid=()=>session===r&&r.gen===gen&&r.state==='running'&&!suspended&&id===12
  const begin=()=>{if(valid()){clearTimeout(r.next);frame(13);listen()}}
  if(!options.audio||!tune.voiceOn||!tune.narration){begin();return}
  if(zh&&window.Host?.canSpeak?.()){
   voice('shotEar',12)
   const start=performance.now()
   function readyToHear(){
    if(!valid())return
    if(performance.now()-start<6500&&window.Host?.speaking?.())later(90,readyToHear)
    else begin()
   }
   later(2450,readyToHear)
   return
  }
  // The original local recording is also available offline if there is
  // no installed Chinese voice. An abandoned take cannot start the next one.
  silentSpeech()
  const cue=speech=sample('shotEar')
  setAudio(cue,'shotEar',12);cue.playbackRate=1
  const fail=()=>{
   if(!valid()||speech!==cue)return
   issue='贴耳提示播放失败，请重新选镜 · Cue failed'
   exit()
  }
  cue.onended=()=>{if(valid()&&speech===cue)later(90,begin)}
  cue.onerror=fail
  later(8000,fail)
  cue.play().catch(fail)
 }
 function listen(){
  const r=session,gen=r.gen,kind=options.shortEar?'short':'long'
  const score=earScore[kind],levels=EAR_LEVELS[kind],length=levels.length*40
  const track=$('#ui .track'),bars=track.querySelectorAll('i')
  const envelope=t=>{
   const x=bound(t/40-.5,0,levels.length-1),j=Math.floor(x)
   return (levels[j]+(levels[Math.min(j+1,levels.length-1)]-levels[j])*(x-j))/100
  }
  // A static outline of the actual waveform under the moving playhead.
  bars.forEach((bar,j)=>{
   const amp=envelope(length*(j+.5)/bars.length)
   bar.style.height=(5+amp*(47+6*Math.cos(j*1.5)))+'px'
  })
  track.classList.add('listening')
  const sound=options.audio&&tune.xunOn&&tune.replay>0
  const a=sound?sample(options.shortEar?'earTake':'xun'):null
  let anchor=performance.now(),last=-1,phase=-1,waiting=anchor
  function valid(){return session===r&&r.gen===gen&&r.state==='running'&&!suspended}
  function light(t){
   if(!linked()||!fresh()||!bench.clockReady())return
   const i=score.findIndex(([start,,end])=>t>=start&&t<end)
   if(i<0){if(r.lamp)lamp(0);phase=-1;return}
   const [start,top,end,peak,up,down]=score[i],rise=t<top,slot=2*i+(rise?0:1)
   if(slot===phase)return
   phase=slot
   const span=rise?top-start:end-top,offset=Math.floor(t-(rise?start:top))
   if(span-offset<65)return
   r.lamp=Math.max(1,Math.round(tune.ceiling*peak/100))
   bench.shotFade(rise,span,0,r.lamp,offset,rise?up:down)
  }
  function finish(problem){
   if(!valid())return
   cancelAnimationFrame(r.earFrame);clearTimeout(r.next)
   if(problem){issue='回听音频未能播放，请重拍 · Playback interrupted';silentSpeech()}
   track.style.setProperty('--at',problem?'0%':'100%')
   track.style.setProperty('--note','0')
   done()
  }
  function step(){
   if(!valid())return
   const now=performance.now()
   // Muted takes still run the identical visual score for dubbing.
   const t=a?a.currentTime*1000:now-anchor
   if(a?.ended||(!a&&t>=length)){finish(false);return}
   if(t>last){last=t;waiting=now}
   else if(now-waiting>1500){finish(true);return}
   const part=Math.min(1,t/length)
   track.style.setProperty('--at',(part*100)+'%')
   track.style.setProperty('--note',envelope(t).toFixed(3))
   light(t)
   r.earFrame=requestAnimationFrame(step)
  }
  later(length+3500,()=>finish(true))
  if(a){
   speech=a;setAudio(a,'xun',13)
   a.onended=()=>finish(false)
   a.play().catch(()=>finish(true))
  }
  step()
 }
 function roll(){
  const r=session,i=r.i
  if(r.hw&&!fresh())pollBoard(r.ticket)
  if(session!==r||suspended)return
  state('running')
  if(i===1){
   const low=upGlow(),high=Math.min(tune.ceiling,Math.round(low*1.35))
   envelope(true,2850,low,high)
   later(2850,()=>{
    envelope(false,2850,low,high)
    later(2850,()=>{lamp(low);later(2300,done)})
   })
  }else if(i===2||i===3||i===4){
   if(i===2)frame(2)
   voice(i===4?'shotThumbs':'hold',2)
   if(i===4){envelope(false,3600,0,upGlow());later(3600,done)}
   else later(9000,done)
  }else if(i===5){
   frame(3);voice('shotAsk',3);later(3400,done)
  }else if(i===6){
   frame(4);typeReply($('.quote'),run,0)
   later(Math.max(9000,(zh?108:54)*100/tune.typing*($('.quote')?.textContent.length||0)+2500),done)
  }else if(full(i)||dimOnly(i)){
   breathe(dimOnly(i)?10:9)
  }else if(i===11){
   later(950,()=>{frame(12);voice('shotEar',12);later(6800,done)})
  }else if(i===12){
   cueEar()
  }else if(i===13){
   // The summary is already visible at standby. Keep it in place.
   later(5200,done)
  }else if(i===17){
   r.trace=[];r.lastTrace=0;r.stream=-2000;plot()
  }else done()
 }
 function start(){
  if(!session||suspended)return
  const r=session
  if(r.state==='running'||r.state==='delay')return
  if(r.state==='held')ready()
  if(r.i===2&&!r.home){
   r.home=true;frame(1);r.at=performance.now();lamp(openingLevel(r.i));return
  }
  if(r.expired||r.lamp&&performance.now()-r.at>11500){
   if(dimOnly(r.i))lamp(tune.ceiling)
   else if(r.i<=4)lamp(openingLevel(r.i))
   else if(full(r.i)&&r.i!==18)lamp(tune.floor)
   r.expired=false
  }
  const delay=r.i===2?0:options.wait
  state('delay')
  if(delay)later(delay*1000,roll);else roll()
 }
 function controls(el){
  let focus=null,pressTimer
  const clear=()=>{clearTimeout(pressTimer);focus=null}
  const hit=(s,x,y)=>{
   const q=$(s)?.getBoundingClientRect()
   return !!q&&x>=q.left&&x<=q.right&&y>=q.top&&y<=q.bottom
  }
  el.onpointerdown=e=>{
   if(!session||!e.isPrimary||e.button!==0)return
   e.preventDefault();clear()
   const x=e.clientX,y=e.clientY,X=x/innerWidth,Y=y/innerHeight
   const top=Y<.16&&Math.abs(.5-X)<.26
   const corner=X>.70&&Y>.81
   const launch=session.i===2&&hit(session.home?'#ui .action':'#tapIcon',x,y)
   if(!corner&&!top&&!launch)return
   el.setPointerCapture(e.pointerId)
   focus={x,y,top,id:e.pointerId,time:performance.now()}
   if(top||corner)pressTimer=setTimeout(()=>{
    clear();if(!session)return
    if(top)exit();else ready()
   },top?950:700)
  }
  el.onpointermove=e=>{
   if(focus&&e.pointerId===focus.id&&Math.hypot(e.clientX-focus.x,e.clientY-focus.y)>22)clear()
  }
  el.onpointerup=e=>{
   const p=focus
   if(!p||e.pointerId!==p.id)return
   clear()
   if(!p.top&&performance.now()-p.time<560)start()
  }
  el.onpointercancel=el.onlostpointercapture=clear
  return clear
 }
 async function arm(i){
  if(!current()||loading||suspended||!plan[i-1])return
  if([15,16].includes(i)&&watched){
   blackout();notifyConsole('拆装前请手动断电，断开蓝牙后可进黑屏。');return
  }
  if((i<=4||i>=7&&i<=10||i===18)&&bench.lampIssue()){
   notifyConsole(bench.lampIssue());return
  }
  const request=++pending
  if(isTraining(first(i))&&!wind.prepared()){
   loading=i;tools.classList.add('loading');footer();paint()
   await wind.prepare()
   if(!current()||request!==pending||suspended){if(current()&&request===pending)abort();return}
  }
  recent=i;keep()
  dismiss(false);stop()
  const mask=document.createElement('div')
  mask.id='shotMask';mask.setAttribute('aria-hidden','true')
  session={i,mask,gen:0,hw:false,lamp:0,trace:[],lastPlot:0,
   saved:{zh,manual,mirror,quiet,loopMode,monitor:tune.showMonitor,language:tune.languageCue,amb,label}}
  mask.dataset.shot=pad(i)
  manual=false;mirror=true;quiet=true;loopMode='flow';amb='none'
  round=1;completed=0;finishSoon=false
  tune.showMonitor=false;tune.languageCue=0
  zh=!options.english;label=zh?['关闭','雨声','海浪']:['Off','Rain','Ocean']
  document.documentElement.lang=zh?'zh-CN':'en'
  $('#screen').inert=true;document.body.classList.add('taking')
  reflectStyle();updateWatch()
  session.clear=controls(mask)
  document.body.append(mask)
  ready()
 }
 function exit(){
  if(!session)return
  const r=session
  r.clear();cancelJobs()
  r.mask.remove();session=null
  document.body.classList.remove('taking')
  ;({zh,manual,mirror,quiet,loopMode,amb,label}=r.saved)
  tune.languageCue=r.saved.language;tune.showMonitor=r.saved.monitor
  document.documentElement.lang=zh?'zh-CN':'en'
  $('#screen').inert=false;reflectStyle()
  jump(1);panel(5)
 }
 return {open,closeList,abort,select,set,arm,exit,paint,trace,tick,disconnect,blackout,
  get active(){return !!session},get linked(){return linked()},get shortReview(){return session?.i===13&&options.short}}
})()
