// Hardware is the first destination. All actions are explicit and foreground-only.
// The second signal is a driver report, never a generated copy of the first.
const bench=(()=>{
 const tabs=[
  ['sync','同步','Sync','M4 10V4m0 0h6M4 4l6 6m10 4v6m0 0h-6m6 0-6-6M14 4h6v6m0-6-6 6M4 14v6h6m-6 0 6-6'],
  ['audio','扬声器','Speaker','M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14'],
  ['pulse','心率','Pulse','M3 12h5l2-5 4 10 2-5h5M4 8c0-5 6-6 8-2 3-4 8-3 8 2M5 15l7 6 7-6'],
  ['mic','麦克风','Mic','M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6'],
  ['light','灯带','Lights','M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0']
 ]
 const ico=i=>svg(24,24,'<path d="'+tabs[i][3]+'"/>')
 const iconBt=svg(24,24,'<path d="M6 7l11 10-5 4V3l5 4L6 17"/>')
 const btn=(id,c,e,fn,primary=false)=>option(bi(c,e),'bench.'+fn,primary,'id="'+id+'"')
 const note=(s,t)=>'<p class="miniNote">'+s+(t?'<small>'+t+'</small>':'')+'</p>'
 const slider=(id,label,v,fn)=>`<div class="adjust"><label for="${id}">${label}</label><output id="${id}Text">${v}%</output><input aria-label="${label}" id="${id}" type="range" min="0" max="100" value="${v}" step="1" oninput="bench.${fn}(+this.value)"></div>`
 const set=(id,c,e)=>{const b=$('#'+id);if(!b||b.dataset.words===c+e)return;b.dataset.words=c+e;b.innerHTML=bi(c,e)}
 const disabled=(id,v)=>{const b=$('#'+id);if(b)b.disabled=!!v}
 const time=()=>performance.now()
 const pct=v=>Number.isFinite(v)?Math.round(v/10)+'%':'—'
 const isOpen=()=>tools.open&&currentTab===1
 const ready=()=>fresh()&&!suspended
 const enhanced=()=>ready()&&!!snapshot.extended&&!!window.Host?.instrument
 const hasDetails=()=>enhanced()&&!!report&&time()-report.at<430
 const serial=()=>{serialNum=serialNum%65535+1;return serialNum}
 let page='sync',serialNum=Math.floor(Math.random()*65534)+1
 let report=null,holdTake=null,command=null,ending=null,voice=null,syncResult=null,probe=null
 let volume=25,brightness=60,strip=5,streamTime=0,traceAt=0,boardNotice='',soundNote='',lastCheck=''
 let pulseRows=[], micRows=[],peak=null,lastDraw=0
 let lightAction=''
 const fwText=()=>ready()?(snapshot.liveLight?'02.11':snapshot.program?'02.10':snapshot.clock?'02.9':snapshot.rgb?'02.8':snapshot.extended?'02.7':'02.6'):'BLE'
 function open(opening){
  if(opening)page='sync'
  tools.classList.add('hardware')
  tools.innerHTML=`<div class="hwHead"><div class="rail">
    <button id="close" onclick="tools.close()" aria-label="返回 · Back">${back}</button>
    <strong>硬件测试 <em>Hardware</em></strong>
    <button class="appMore shotEntry" id="openShots" onclick="panel(5)">拍摄 <small>Shots</small></button>
    <button class="appMore" onclick="panel(2)">App 设置 <small>Settings</small></button></div>
   <div class="btBar"><span class="btIcon">${iconBt}</span><div><b id="unitName">Lull-0617</b><span id="connection" role="status"></span></div><button id="testLink" onclick="toggleLink()">连接</button></div>
   </div>
   <div id="inside" tabindex="-1"><div id="linkFix" hidden></div><div id="notice" role="status"></div><div id="hwPage"></div></div>
   <div class="dock" role="navigation" aria-label="硬件测试 · Tools">${tabs.map(([key,c,e],i)=>`<button data-tool="${key}" aria-current="false" onclick="bench.go('${key}')">${ico(i)}${bi(c,e)}</button>`).join('')}</div>
   <div id="status" role="status"></div>`
  go(page)
 }
 function go(where){
  if(!isOpen()||!tabs.some(t=>t[0]===where))return
  if(where!==page){cancel(false);syncResult=null;lightAction='';boardNotice='';soundNote='';probe=null}
  page=where
  if(page==='pulse'){streamTime=-5000;traceAt=0;pulseRows=[]}
  if(page==='mic')resetMeter()
  for(const b of tools.querySelectorAll('[data-tool]'))b.setAttribute('aria-current',b.dataset.tool===page?'page':'false')
  $('#hwPage').innerHTML=({sync:syncPage,audio:soundPage,pulse:pulsePage,mic:micPage,light:lampPage})[page]()
  if(page==='light')stripColor.mount()
  $('#inside').scrollTop=0;notice('');lastCheck=''
  paint()
 }
 function curveControl(){
  const smooth=tune.smoothTest,inUse=tune.smoothScene
  const sample=(v,cn,en,path)=>`<button id="curve${v?'Smooth':'Old'}" aria-pressed="${v===smooth}" onclick="bench.selectCurve(${v})"><svg viewBox="0 0 52 26" aria-hidden="true"><path d="${path}"/></svg><span>${cn}<small>${en}</small></span></button>`
  return `<div class="curveTitle"><b>试灯曲线 · Preview</b><span>吸 ${durations[9]} s　吹 ${durations[10]} s</span></div>
   <div class="curveOptions" role="group" aria-label="试灯曲线 · Preview curve">
    ${sample(true,'对灯同款','Smooth','M2 23 C11 23 12 3 21 3 C34 3 37 23 50 23')}
    ${sample(false,'原版曲线','Original','M2 23 C6 23 12 3 21 3 C24 3 22 11 30 16 C38 21 43 23 50 23')}
   </div>
   <div class="curveTarget"><span>练习和拍摄 · ${inUse?'对灯同款':'原版'}<small>Sessions &amp; shots</small></span>
    <button id="applyCurve" onclick="bench.applyCurve()" ${inUse===smooth?'disabled':''}>${inUse===smooth?'✓ 已应用 · In use':smooth?'用对灯同款 · Apply':'用原版 · Apply'}</button></div>`
 }
 function selectCurve(smooth,apply=false){
  if(!isOpen()||page!=='sync'||command||ending||holdTake)return
  writeSetting(apply?'smoothScene':'smoothTest',smooth)
  if(!apply)syncResult=null
  $('#curvePanel').innerHTML=curveControl()
  paint()
 }
 function applyCurve(){selectCurve(tune.smoothTest,true)}
 const softSelected=()=>holdTake?tune.smoothTest:tune.smoothScene
 // Board profile 0 is also the curve in the 4 second test. Only the
 // preview below is sampled on the phone. Strip pixels run on the xun.
 function predicted(out,dt,seconds){
  const t=bound(dt/seconds,0,1)
  const level=.5+(out ? .5 : -.5)*Math.cos(t*Math.PI)
  const tail=out?bound((seconds-dt)*5,0,1):1
  return Math.round(10*(tune.floor+(tune.ceiling-tune.floor)*Math.pow(level,tune.gamma)*tail*(2-tail)))
 }
 function syncPage(){
  return `<div class="hwTitle syncTitle"><b>手机与灯光</b><em>Sync test</em></div>
   <div class="twins">
    <div class="hwRun" id="checkName">等待测试</div>
    <div class="lampPair">
    <div><div class="lens" id="sendGlow"></div><span id="txLabel">手机发出 <em>App</em></span><strong id="appPower">—</strong></div>
    <div><div class="lens" id="recvGlow"></div><span id="rxLabel">陶埙回传 <em>Xun</em></span><strong id="boardPower">—</strong></div>
    </div>
    <div class="readLine"><span id="checkReturn">指令回传</span><b id="roundTrip">— ms</b></div>
   </div>
   <div class="taskHint" id="syncHint"></div>
   ${seg(btn('testLED','快速对灯','4 s test','quick()',true),btn('testTake','跟动画测一轮','One breath','one()'))}
   <div class="hwCard" id="curvePanel">${curveControl()}</div>
   <div class="hwCard settingRows">
    ${flag(duo('练习时同步灯光','Mirror light'),'setMirror(this.checked)',mirror,'mirrorToggle')}
    <div class="settingBtn" id="clockRow"><span>预制灯光</span><em id="clockOwner">陶埙计时 · Onboard</em></div>
    <button id="paceEdit" class="settingBtn" onclick="panel(3)"><span>吸气 ${durations[9]} 秒　吹气 ${durations[10]} 秒</span><em>调整 · Edit ›</em></button></div>
   <button id="syncColors" hidden onclick="bench.go('light')"></button>
   <button id="startFilm" class="film" onclick="bench.film()">开始同步练习 <small>Start guided breaths</small></button>
   <div id="soloBox" hidden>
   <button class="film" id="soloTest" onclick="bench.solo()">断蓝牙测一轮 <small>Offline test</small></button>
   <p class="miniNote" id="soloNote"></p></div>
   <details class="moreInfo"><summary>连接详情 · Connection</summary>
    <div class="dataRow"><span>收到数据 <em>Frames</em></span><b id="hwStats"></b></div>
    <div class="dataRow"><span>数据间隔 <em>Age</em></span><b id="hwAge"></b></div>
    <pre id="bleLog"></pre><button onclick="clearStats()">清空记录 · Clear</button></details>`
 }
 function soundPage(){
  return `<div class="hwTitle"><b>陶埙扬声器</b><em>Speaker</em></div>
   <div class="speakerFace">
    <div class="acoustic">${ico(1)}</div><b id="spTitle">从陶埙播放</b><small id="spTime">On the instrument</small>
    <div class="voiceTrack"><div id="playFill"></div></div>
   </div>
   <div id="spHint" class="taskHint"></div>
   ${seg(btn('playXun','播放埙声','Play xun','play(16)',true),btn('stopXun','立即停止','Stop','mute()'))}
   <div class="hwCard">${slider('spGain','陶埙音量 · Volume',volume,'gain')}
   ${note('先把陶埙放在桌上，从低音量试听。','Start low. Keep the speaker away from your ear.')}</div>
   <button class="film" id="playChime" onclick="bench.play(17)">播放两声测试音 <small>Two test tones</small></button>
   ${note('这里控制陶埙内的扬声器。手机端的音量在 App 设置里调。','Start low. The phone volume is separate.')}`
 }
 function pulsePage(){
  const h=(side,c,e)=>`<div class="hwCard pulseCard ${side}"><div class="handLine"><b>${c}<em>${e}</em></b><span id="${side}State">等待连接</span></div>
   <div class="pulseBody"><span><b id="${side}">—</b><em>bpm</em></span><canvas id="${side}Plot" aria-label="${c}脉搏波"></canvas></div>
   <div class="dataRow"><span>红光 <strong id="${side}Red">—</strong></span><span>红外 <strong id="${side}Ir">—</strong></span></div></div>`
  return `<div class="hwTitle"><b>左右手心率</b><em>Pulse sensors</em></div>
   ${h('left','左手','Left')+h('right','右手','Right')}
   <div id="pulseHint" class="taskHint"></div>
   <button class="film" id="rescan" onclick="bench.probeHands()">重新探测两路传感器 <small>Check both sensors</small></button>
   ${note('轻放两侧拇指约 8 秒。节律稳定后显示估算值，松手后清空。','Rest both thumbs gently. Only stable readings show a rate.')}`
 }
 function micPage(){
  return `<div class="hwTitle"><b>陶埙麦克风</b><em>Microphone</em></div>
   <div class="twins liveMic">
   <span id="micState">等待连接</span><div><strong id="level">—</strong> dBFS</div>
   <canvas id="micPlot" aria-label="麦克风音量变化"></canvas>
   <div class="readLine"><span>峰值 · Peak</span><b id="peak">—</b></div></div>
   <div class="taskHint" id="micHint"></div>
   <button class="film" id="clearPeak" onclick="bench.resetMeter()">清除峰值 <small>Reset peak</small></button>
   <div class="hwCard settingRows">${flag(duo('呼吸页显示收音','Show mic level'),'setWave(this.checked)',waveform,'waveToggle')}</div>
   ${note('这里显示陶埙收音强弱。演示节奏由手机控制，收音不会切换阶段。','The meter never advances the animation.')}`
 }
 function lampPage(){
  return `<div class="hwTitle stripTitle"><b>灯带调色</b><em>Light strips</em></div>
   <div class="twins strips">
    ${['A','B'].map((name,i)=>`<div class="stripLine"><b>${name}</b><div class="cells" id="row${i}">${'<i></i>'.repeat(12)}</div></div>`).join('')}
    <div class="readLine"><span id="lampSource">等待测试</span><b id="lampMask">—</b></div>
   </div>
   <div class="taskHint" id="lampHint"></div>
   <div class="choices" id="stripPick">${[3,4,5].map((v,i)=>btn('strip'+v,['仅 A','仅 B','一起亮'][i],['A only','B only','Both'][i],'strip('+v+')',v===strip)).join('')}</div>
   ${stripColor.markup()}
   <div id="oldBrightness" class="hwCard" hidden>${slider('holdLevel','暖白亮度 · Brightness',brightness,'bright')}
   ${note('当前固件仅支持低亮暖白，升级至 02.8 可自由调色。','Color requires firmware 02.8.')}</div>
   <div class="rgbSticky">${seg(btn('steady','亮 30 秒','Hold light','hold()',true),btn('offNow','全部熄灭','Lights off','cancel(true)'))}</div>
   ${stripColor.extra()}
   <details class="moreInfo"><summary>呼吸灯亮度 · Light curve</summary>${boxOf(numeric('floor','最低亮度','Min light','%'),numeric('ceiling','最高亮度','Max light','%'),numeric('gamma','曲线指数','Gamma'))}</details>`
 }

 function action(op,id,value=0){
  if(!watched||!snapshot?.extended)return
  if(op>=1&&op<=5&&stripColor.enabled())stripColor.wire(op,id,value)
  else window.Host?.instrument?.(ticket,op,id,value)
 }
 function measure(kind){
  if(!isOpen()||!ready()||command||ending||voice)return false
  boardNotice='';syncResult=null;lightAction=''
  if(hasDetails()&&(report.flags&4)){paint();return false}
  command={kind,ext:enhanced(),begin:time(),txAt:-1000,rxAt:0,power:null,back:null,mode:0,lit:0,tx:new Map(),
   tts:[],up:false,down:false,seen:0,peak:0,returned:0,deadline:0}
  testing=1;return true
 }
 // One clock per stage. Renew the same token, never stream brightness.
 const clockReady=()=>fresh()&&snapshot.clock&&stripColor.enabled()&&typeof window.Host?.timed==='function'
 let mirrorPhase={},soloUntil=0
 // Older installations kept a global streaming preference. No preset reads it.
 try{localStorage.removeItem('liveLamp')}catch{}
 const canRun=()=>clockReady()&&snapshot.program&&typeof window.Host?.program==='function'
 function schedule(r,kind,op,offset,count){
  const t=time(),id=serial(),up=kind===44?2000:Math.round(durations[9]*1000),down=kind===44?2000:Math.round(durations[10]*1000)
  const smooth=kind===43&&softSelected()
  r.plan={id,origin:t-offset-(op===2?up:0),up,down,first:round,count,smooth}
  if(r.tx)r.tx.set(id,{t,op,local:true,program:true,confirmed:false})
  const data=[op,id,up,down,offset,count,stripColor.pack(0),stripColor.pack(1),tune.floor,tune.ceiling,Math.round(20*tune.gamma)]
  if(smooth)window.Host.smooth(ticket,...data)
  else window.Host.program(ticket,kind,...data)
 }
 const hasGroup=()=>canRun()&&(!softSelected()||typeof window.Host?.smooth==='function')
 // One start time. The WebView never advances the board from animation frames.
 function prepareRun(n,elapsed){
  if((shots.active&&!shots.linked)||!clockReady()||manual||(!holdTake&&!mirror))return 0
  const r=holdTake?command:mirrorPhase
  if(!r||r.plan)return 0
  // Starting a full program clears the strip first on 02.11. A pre-lit
  // close-up instead enters FALL in-place with the board's phase clock.
  if(!hasGroup()||loopMode==='single'||shots.active&&(n===10||tune.floor>0)){
   timed(r,n===9?1:2,durations[n],elapsed,softSelected()?0:1,null)
   if(!holdTake)emitting=true
   return 0
  }
  const lead=!shots.active&&n===9&&elapsed===0?500:0
  schedule(r,43,n===9?1:2,Math.round(elapsed*1000)-lead,holdTake||shots.active?1:tune.rounds-round+1)
  if(!holdTake)emitting=true
  return lead
 }
 function atPhase(n){
  const p=(holdTake?command:mirrorPhase)?.plan
  if(!p)return null
  return p.origin+(round-p.first)*(p.up+p.down)+(n===10?p.up:0)
 }
 function solo(){
  if(!canRun()||typeof window.Host.detach!=='function'||durations[9]+durations[10]>60||!measure('solo'))return
  schedule(command,45,1,0,1);paint()
 }
 function detachSolo(r){
  const id=r.plan.id
  soloUntil=time()+500+r.plan.up+r.plan.down
  testing=0;command=null
  window.Host.detach(ticket,id)
  clearInterval(poller);poller=0;watched=false;++ticket
  clearReading();response='idle';delivery='idle'
  logBoard('已收到单板准备回报 · Offline test armed')
  paintLink()
 }

 // A segment has a fixed envelope. Android handles the identical watchdog
 // token. Animation frames never act as brightness samples in a timed run.
 function segment(op,id,ms,offset,lo,hi,gamma,profile){
  if(!clockReady()||hi<=lo)return
  window.Host.timed(ticket,op,id,ms,offset,stripColor.pack(0),stripColor.pack(1),lo,hi,gamma,profile)
 }
 function timed(r,op,seconds,dt,profile,value){
  const ms=Math.round(seconds*1000)
  const stamp=[ticket,snapshot.boot,op,ms,profile].join('/')
  r.mode=op
  if(value!==null){r.power=value;r.peak=Math.max(r.peak||0,value)}
  if(r.clock?.stamp===stamp)return
  const id=serial()
  r.clock={stamp,id,op,end:time()+ms-dt*1000}
  if(r.tx)r.tx.set(id,{t:time(),op,local:true,confirmed:false})
  segment(op,id,ms,bound(Math.round(dt*1000),0,ms),tune.floor,tune.ceiling,Math.round(20*tune.gamma),profile)
 }
 function clockMirror(out,dt,span,power){
  if(mirrorPhase.plan||!clockReady())return
  if(hasGroup()&&loopMode!=='single'&&!mirrorPhase.clock&&!(shots.active&&out)){
   schedule(mirrorPhase,43,out?2:1,Math.round(dt*1000),shots.active?1:tune.rounds-round+1)
   return
  }
  timed(mirrorPhase,out?2:1,span,dt,softSelected()?0:1,curve(power))
 }
 // Automatic completion must not cut the board's final few frames. An
 // explicit cut, a paused preview or an early finish always sends STOP.
 function ownTail(){
  const p=mirrorPhase.plan,c=mirrorPhase.clock
  if(p)return time()+20>=p.origin+(p.up+p.down)*p.count
  return !!c&&c.op===2&&tune.floor===0&&time()+20>=c.end
 }
 function resetClock(){mirrorPhase={}}
 // A successful Bluetooth write does not mean the strip driver accepted it.
 // The board still calculates every brightness, including during recovery.
 function quickStep(ms){
  const r=command
  if(!r.anyLit&&ms>=1450){
   // Do not send a bright FALL to a board that never confirmed its rise.
   finishTest(false)
   syncResult={kind:'quick',title:r.seen?'灯带未报亮 · No output':'未收到启动回报 · No start',
    msg:r.seen?'陶埙已接收，灯带未报亮。请检查两路灯色和亮度上限。':'没有收到启动回报。请重连，或在「灯带」点「亮 30 秒」。'}
   return
  }
  if(r.plan&&!r.anyLit&&ms>=(r.seen?780:420)&&clockReady()){
   // A missing 20-byte start gets one shorter, on-board phase command.
   // Carry the elapsed position, never jump back to the start or stream RGB.
   r.tx.delete(r.plan.id);r.plan=null;r.recovered=true
  }
  const op=ms<2000?1:2,v=curve(.5-.5*Math.cos(Math.PI*ms/2000))
  if(r.plan){r.mode=op;r.power=v;r.peak=Math.max(r.peak,v);return}
  if(clockReady())timed(r,op,2,ms/1000-(op-1)*2,0,v)
 }
 function emit(op,value){
  const r=command,now=time()
  if(!r||!ready()||suspended)return
  if(r.mode===op&&now-r.txAt<70)return
  r.txAt=now;r.power=value;r.mode=op;r.peak=Math.max(r.peak,value)
  if(r.ext){
   const token=serial()
   r.tx.set(token,{t:now,op,value})
   if(r.tx.size>70)r.tx.delete(r.tx.keys().next().value)
   action(op,token,value)
  }else window.Host.phase(ticket,op===2?2:1,value)
 }
 function quick(){
  if(command){cancel(true);return}
  if(watched&&!fresh())pollBoard(ticket)
  if(!clockReady()||lampIssue()||darkPair()||!measure('quick'))return
  if(canRun()){schedule(command,44,1,0,1);command.begin=command.plan.origin}
  quickStep(0);paint()
 }
 function changed(){
  syncResult=null
  if(command?.kind==='lamp'&&stripColor.enabled())emit(strip,1000)
  paint()
 }
 function mirrorRGB(out,v){action(out?2:1,serial(),v)}
 function hold(){
  if(!measure('lamp'))return
  if(!command.ext)strip=5
  emit(strip,stripColor.enabled()?1000:brightness*10);paint()
 }
 function chooseStrip(v){
  if(v!==5&&!enhanced())return
  strip=v
  if(command?.kind==='lamp')emit(strip,stripColor.enabled()?1000:brightness*10)
  paint()
 }
 function drive(out,value,dt,span){
  if(!holdTake||!command||preparing)return
  if(tune.smoothTest)value=predicted(out,dt,span)
  if(command.plan){command.power=value;command.mode=out?2:1;command.peak=Math.max(command.peak,value);return}
  if(clockReady())timed(command,out?2:1,span,dt,tune.smoothTest?0:1,value)
 }
 function one(){
  if(!clockReady()||lampIssue()||darkPair()||!measure('take'))return
  holdTake={mark:holdMark,id,auto,quiet,round,completed,finishSoon,loopMode,manual,sceneOffset,stageStart,stageLength}
  tools.hidden=true;$('#screen').inert=true
  document.body.insertAdjacentHTML('beforeend',`<div id="syncTake"><div><b id="takePhase">准备动画</b><span id="takeValues">等待第一帧 · Preparing</span></div><button onclick="bench.endTake(false)">停止 <small>Stop</small></button></div>`)
  auto=true;quiet=true;manual=false;round=1;completed=0;finishSoon=false;loopMode='flow'
  show(9,true)
 }
 function endTake(finished){
  const old=holdTake
  if(!old)return
  holdTake=null;clearScene();wind.stop();sent=0;emitting=false
  ;({id,auto,quiet,round,completed,finishSoon,loopMode,manual,sceneOffset,stageStart,stageLength}=old)
  holdMark=old.mark;holdMark.changed=true
  $('#syncTake')?.remove();tools.hidden=false
  finishTest(finished);paint()
 }
 function finishTest(finished){
  const r=command
  if(!r)return
  testing=0;command=null
  if(!watched)return
  if(finished&&r.plan){
   // The program sends its own final OFF with the original plan token.
   ending={...r,token:r.plan.id,deadline:time()+1200}
   if(hasDetails()&&report.token===r.plan.id&&!report.mode&&!report.mask&&!report.value)result(true)
   return
  }
  const token=serial()
  if(r.ext)action(0,token)
  else window.Host?.phase(ticket,0,0)
  if(r.kind==='lamp'){
   lightAction=finished?'30 秒已到，已发熄灯指令':'已发熄灯指令'
   return
  }
  if(!finished){syncResult={kind:r.kind,msg:'已停止测试',title:'已停止 · Stopped'};return}
  if(!r.ext){syncResult={msg:'02.6 没有灯光回传，请以实物亮暗为准。',title:'指令已发出 · Sent'};return}
  ending={...r,token,deadline:time()+820}
 }
 function result(ok){
  if(!ending)return
  const r=ending;ending=null
  const good=ok&&r.up&&r.down&&r.peak>0&&r.returned>=r.peak*.70
  const title=good?'亮、暗、停均有回传':r.kind!=='quick'?'回传不完整 · Incomplete':
   !ok?'未收到熄灯回报 · Stop':!r.up?'亮灯回报不足 · Rise':!r.down?'缺少渐暗回报 · Fade':'亮度回报偏低 · Peak'
  const msg=good?'已收到灯带驱动回报。请看实物是否同亮同暗。':!ok?'没有收到熄灯回报，请检查连接和实物。':
   r.kind!=='quick'?'没有收到完整的两段亮度变化，请重测。':
   !r.up?'亮起时的回报与灯带设置不符。请到「灯带」单独测试 A、B。':
   !r.down?'有亮灯和熄灯回报，但未读到中间的渐暗过程。':'最高回报偏低，请重测并观察实际亮度。'
  if(!ok&&r.kind==='quick'&&watched)window.Host?.phase(ticket,0,0)
  const times=r.tts.slice().sort((a,b)=>a-b)
  const recovered=r.kind==='quick'&&r.recovered
  syncResult={good,title,kind:r.kind,recovered,ms:times[Math.floor(times.length/2)],power:r.peak,back:r.seen?r.returned:null,
   msg:good&&recovered?'已切换为分段计时，陶埙已回报亮、暗、停。':msg}
 }
 function cancel(force=false){
  if(holdTake){endTake(false);return}
  const had=!!command
  if(command)finishTest(false)
  if(ending){ending=null;syncResult=null}
  if(force&&watched&&!had){
   if(enhanced())action(0,serial())
   else window.Host?.phase(ticket,0,0)
   lightAction='已发熄灯指令'
  }
  if(voice)mute()
  paint()
 }
 function play(op){
  if(!isOpen()||page!=='audio'||!enhanced()||voice||!hasDetails()||report.flags&8||!volume)return
  voice={id:serial(),op,start:time(),last:time(),confirmed:false,ms:0}
  soundNote='等待陶埙回传…'
  action(op,voice.id,volume);paint()
 }
 function mute(){
  if(watched&&snapshot?.extended)action(19,serial())
  voice=null;soundNote='已请求停声';paint()
 }
 function gain(v){
  volume=bound(Math.round(v),0,100);textAt('#spGainText',volume+'%')
  if(voice&&voice.confirmed){action(18,voice.id,volume);voice.last=time()}
  paint()
 }
 function bright(v){
  brightness=bound(Math.round(v),0,100);textAt('#holdLevelText',brightness+'%')
  if(command?.kind==='lamp'){command.txAt=-1000;emit(strip,stripColor.enabled()?1000:brightness*10)}
 }
 function probeHands(){
  if(!enhanced()||probe||page!=='pulse'||!isOpen())return
  probe={id:serial(),expires:time()+2300};boardNotice='正在重新探测…'
  pulseRows=[];traceAt=0;action(32,probe.id);paint()
 }
 function film(){
  if(!clockReady()||lampIssue()||command||ending)return
  cancel(false);source(false);setMirror(true);chosenRound=1;startAt(9,'flow',0)
 }
 function resetMeter(){
  micRows=[];peak=null;lastDraw=0
  if(isOpen()&&page==='mic'&&$('#waveToggle'))paint()
 }
 function clearTelemetry(){
  report=null;traceAt=0;pulseRows=[];micRows=[];peak=null;streamTime=-5000;probe=null
 }
 function lost(){
  const wasPlaying=!!voice, wasTesting=!!(command||ending)
  if(holdTake)endTake(false)
  if(command||voice||ending)cancel(false)
  if(wasTesting){
   syncResult={title:'测试中断 · Interrupted',msg:'连接曾中断，请等数据恢复后再测。'}
   lightAction='连接曾中断，灯带测试已停止。'
  }
  if(wasPlaying)soundNote='连接曾中断，已停声。可点播放重试。'
  boardNotice=''
  clearTelemetry()
 }
 function linkDown(){
  lost();syncResult=null;boardNotice='';soundNote='';lightAction=''
 }
 function leave(){
  cancel(false);boardNotice='';soundNote='';probe=null;syncResult=null;lightAction=''
 }
 function sample(f,t){
  if(!isOpen())return
  if(page==='mic'&&f.mic!==false){
   micRows.push({at:t,v:f.level/10})
   if(micRows.length>128)micRows.shift()
   if(!(f.flags&1))peak=peak===null?f.level/10:Math.max(peak,f.level/10)
  }
 }
 function receive(x,now){
  if(!enhanced()||x[0]>300)return
  const at=now-x[0]
  if(x[1]===1){
   if(shots.active)shots.trace(x,at)
   if(!isOpen()||page!=='pulse'||x.length!==10||pulseRows.at(-1)?.seq===x[2])return
   pulseRows.push({at,seq:x[2],mask:x[3],left:x.slice(4,7),right:x.slice(7,10)})
   if(pulseRows.length>125)pulseRows.shift()
   traceAt=at
   return
  }
  if(x.length!==12||x[1]!==0)return
  const [age,type,flags,token,value,mode,mask,sound,vol,audioId,probeId,played]=x
  report={at,flags,token,value,mode,mask,sound,vol,audioId,probeId,played}
  if(probe&&probeId===probe.id){boardNotice='两路已重新探测';probe=null;pulseRows=[];traceAt=0}
  if(voice&&audioId===voice.id){
   if(flags&(8|32|64|128)){
    voice=null;soundNote=flags&8?'电脑正在使用扬声器。':flags&64?'连接中断，已自动停声。':'音频输出未启动，请检查功放。'
   }else if(sound){
    voice.confirmed=true;voice.ms=played;soundNote='陶埙正在输出，请听实物。'
   }else if(voice.confirmed||played){
    voice=null;soundNote='播放结束 · Finished'
   }
  }else if(!voice&&!sound&&soundNote==='已请求停声')soundNote='已停止 · Stopped'
  const r=command||ending
  if(!r||!r.ext)return
  if(flags&(4|16)){cancel(false);return}
  if(ending&&token===ending.token&&mode===0&&mask===0&&value===0){result(true);return}
  const tx=r.tx.get(token)
  if(tx?.program){
   if(at<tx.t||token!==r.plan.id)return
   if(r.kind==='solo'){if(command===r&&mode===0&&!mask&&!value)detachSolo(r);return}
   if(mode!==1&&mode!==2)return
  }else if(!tx||tx.op!==mode||at<tx.t||(tx.local?token!==r.clock?.id:tx.value!==value))return
  if(!tx.local)r.tx.delete(token)
  if(!tx.confirmed){r.tts.push(Math.round(at-tx.t));tx.confirmed=true}
  r.rxAt=at;r.back=value;r.lit=mask;r.seen++
  if(mask&&value>0)r.anyLit=true
  r.returned=Math.max(r.returned,value)
  if(mode===1&&mask===(stripColor.enabled()?((stripColor.lit(3)?1:0)|(stripColor.lit(4)?2:0)):3)&&mask&&value>0)r.up=true
  if(mode===2&&r.up&&value+Math.min(80,(tune.ceiling-tune.floor)*4)<r.returned)r.down=true
 }
 function tick(t){
  if(!ready())return
  if(isOpen()&&page==='pulse'&&enhanced()&&t-streamTime>=850){
   streamTime=t;action(33,serial())
  }
  if(probe&&t>=probe.expires){boardNotice='没有收到探测回报，请等试音和试灯结束。';probe=null}
  if(voice){
   if(t-voice.start>(voice.op===16?12600:2400)||!hasDetails()||!voice.confirmed&&t-voice.start>950){
    mute();soundNote='未收到持续回报，已发送停声。'
   }else if(voice.confirmed&&t-voice.last>295){
    voice.last=t;action(18,voice.id,volume)
   }
  }
  if(ending&&time()>ending.deadline)result(false)
  if(command){
   const r=command,ms=t-r.begin
   if(r.kind==='solo'){
    if(ms>1250){cancel(true);notice('未收到单板确认，已取消 · No acknowledgment')}
   }else if(r.kind==='quick'){
    if(ms>=4000)finishTest(true)
    else quickStep(Math.max(0,ms))
   }else if(r.kind==='lamp'){
    if(ms>=30000)finishTest(true)
    else emit(strip,stripColor.enabled()?1000:brightness*10)
   }else if(holdTake){
    if(ms>20000&&preparing){endTake(false);return}
    textAt('#takePhase',preparing?'准备动画…':(id===9?'吸气 · 渐亮':'吹气 · 渐暗')+'　'+Math.max(0,stageLength-(performance.now()-stageStart)/1000).toFixed(1)+' s')
    textAt('#takeValues',(tune.smoothTest?'对灯同款':'原版')+' '+pct(r.power)+'　陶埙 '+(r.ext?pct(t-r.rxAt<430?r.back:null):'需目视'))
   }
  }
 }

 function figure(id,points,color,range){
  const c=$('#'+id);if(!c)return
  const r=Math.min(window.devicePixelRatio||1,3),w=Math.round(c.clientWidth*r),h=Math.round(c.clientHeight*r)
  if(c.width!==w)c.width=w;if(c.height!==h)c.height=h
  if(!w||!h)return
  const ctx=c.getContext('2d')
  ctx.clearRect(0,0,w,h);ctx.lineWidth=r;ctx.strokeStyle=color;ctx.globalAlpha=.15
  for(const y of [.21,.5,.79]){ctx.beginPath();ctx.moveTo(0,h*y);ctx.lineTo(w,h*y);ctx.stroke()}
  if(points.length<2)return
  const min=range?range[0]:Math.min(-24,...points.map(p=>p.v)),max=range?range[1]:Math.max(24,...points.map(p=>p.v))
  ctx.globalAlpha=1;ctx.lineJoin=ctx.lineCap='round';ctx.lineWidth=r*1.8;ctx.beginPath()
  let previous=0
  for(const point of points){
   const x=w*(1-(points.at(-1).at-point.at)/4800),y=h*(.94-.88*bound((point.v-min)/(max-min),0,1))
   if(!previous||point.at-previous>155)ctx.moveTo(x,y);else ctx.lineTo(x,y)
   previous=point.at
  }
  ctx.stroke()
 }
 function paintPulse(redraw){
  const sample=ready()?snapshot:null
  const trace=enhanced()&&time()-traceAt<340&&pulseRows.at(-1)
  for(const [side,key] of [['left',1],['right',2]]){
   const pair=sample?.[side],state=pair?.[0],ok=trace&&trace.mask&key&&state!==-1
   textAt('#'+side,pair&&state===3&&pair[1]>0?'≈'+pair[1]:'—')
   textAt('#'+side+'State',!pair?'等待连接':state===-1?'未检测到 · Absent':stateNames[state]||'—')
   textAt('#'+side+'Red',ok?String(trace[side][0]):'—')
   textAt('#'+side+'Ir',ok?String(trace[side][1]):'—')
   if(redraw||!ok)figure(side+'Plot',ok&&state>0&&state!==4?pulseRows.filter(row=>row.mask&key).map(row=>({at:row.at,v:row[side][2]})):[],key===1?'#13745d':'#286e9b')
  }
  const missing=sample&&(sample.left[0]===-1||sample.right[0]===-1)
  textAt('#pulseHint',!sample?'连接后分别查看左右手信号。':!enhanced()?'02.6 可看状态与估算值。波形和红光读数需 02.7。':probe||boardNotice?boardNotice:missing?'未检测到的一侧可重新探测。':trace?'曲线来自两侧传感器。红光和红外为原始读数。':'正在等候两路波形…')
  disabled('rescan',!enhanced()||probe)
 }
 function paintMic(redraw){
  const f=ready()?snapshot:null,ok=f&&f.mic!==false
  textAt('#level',ok?(f.level/10).toFixed(1):'—')
  textAt('#micState',!f?'等待连接 · Connect':!ok?'无采样 · No input':f.flags&1?'信号无变化 · Flat':f.flags&2?'接近满幅 · Clipping':'正在收音 · Live')
  textAt('#peak',ok&&peak!==null?peak.toFixed(1)+' dBFS':'—')
  textAt('#micHint',!ok&&f?'麦克风没有采样，请检查连接。':'对着吹口轻吹，看看曲线和峰值是否变化。')
  if(redraw||!ok)figure('micPlot',ok?micRows:[],'#a4efc7',[-100,0])
  disabled('clearPeak',!ok)
  $('#waveToggle').checked=waveform
 }
 function paintSound(){
  const detail=hasDetails(),busy=!!(detail&&(report.flags&8)),running=voice?.confirmed
  // The board starts its I2S driver on the first play request.
  const can=detail&&!busy&&!!volume&&!voice
  textAt('#spTitle',running?(voice.op===16?'正在播放埙声':'正在播放测试音'):voice?'正在启动…':busy?'电脑正在用喇叭':'从陶埙播放')
  const len=voice?.op===17?1.03:11.21
  textAt('#spTime',running?(voice.ms/1000).toFixed(1)+' / '+len.toFixed(1)+' s':'On the instrument')
  $('.speakerFace').classList.toggle('sounding',!!running)
  $('#playFill').style.width=(running?Math.min(100,voice.ms/(len*10)):0)+'%'
  const hint=!ready()?'连接后可试听陶埙里的埙声。':!enhanced()?'当前为 02.6。板端升级到 02.7 后可远程试音。':busy?'请先停止电脑端的试音。':!detail?'等待陶埙状态回传…':soundNote||(!volume?'音量为零，请先调高。':'同一段回听录音，约 11 秒。手机不外放。')
  textAt('#spHint',hint)
  disabled('playXun',!can);disabled('playChime',!can)
  disabled('stopXun',!enhanced()||!(voice||report?.sound))
 }
 function lampIssue(){
  if(hasDetails()&&report.flags&16)return '灯带写入异常，请检查主板。'
  if(hasDetails()&&report.flags&4)return '电脑占用灯光，请在整机台点「交还手机」。'
  return ''
 }
 function darkPair(){return ready()&&stripColor.enabled()&&!stripColor.lit(5)?'两路灯色或亮度为零。请到「灯带」选颜色并调亮。':''}
 function paintLights(){
  const ext=enhanced(),hw=hasDetails(),active=command?.kind==='lamp',issue=lampIssue()
  if(ready()&&!ext)strip=5
  for(const v of [3,4,5]){
   $('#strip'+v).classList.toggle('active',v===strip)
   disabled('strip'+v,v!==5&&!ext)
  }
  const mask=hw?report.mask:null
  for(let i=0;i<2;i++)$('#row'+i).classList.toggle('lit',!!(mask&(1<<i)))
  const legacy=ready()&&!stripColor.enabled()
  stripColor.display(legacy)
  textAt('#lampSource',hw?'灯带驱动回传 · Driver':ready()&&!ext?'02.6 · 请看实物':'等待回传')
  textAt('#lampMask',mask===null?'—':['均已熄灭','A','B','A + B'][mask])
  textAt('#lampHint',issue||(!ready()?'可先调色。连接 02.8 后点亮灯带。':!ext?'02.6 仅支持两条同亮。单独测 A、B 需 02.7。':active?'剩余 '+Math.ceil((30000-time()+command.begin)/1000)+' 秒。拖动调色，切换页面自动熄灯。':lightAction||legacy?'点击下方按钮试灯。':'点亮后可实时调色。切换页面自动熄灯。'))
  disabled('steady',active||!ready()||issue||(legacy?brightness===0:!stripColor.lit(strip)))
  disabled('offNow',!watched)
 }
 function paintSync(){
  stripColor.sync()
  const r=command||ending,ok=ready(),ext=enhanced(),issue=lampIssue()||darkPair(),done=!r&&syncResult
  const showBack=ext&&r&&time()-r.rxAt<430
  const waiting=command?.kind==='quick'&&!command.anyLit
  const a=waiting?null:r?r.power:done?done.power:null,b=showBack?r.back:done?done.back:null
  const label=issue?'请检查灯带':!ok?'等待连接 · Connect':ending?'等待停灯回报…':waiting?(r.recovered?'切换分段计时…':'等待陶埙启动…'):r?(r.mode===2?'渐暗 · Fading':'渐亮 · Rising'):done?done.title:'准备对灯 · Ready'
  const offline=soloUntil>time()&&!watched
  const tooLong=durations[9]+durations[10]>60
  $('#soloBox').hidden=!canRun()&&!offline
  textAt('#soloNote',offline?'已请求断开。请看实物，约 '+Math.ceil((soloUntil-time())/1000)+' 秒后可重连。':tooLong?'单板测试限一轮 60 秒以内，请先缩短时长。':'断蓝牙单测使用原版曲线。自动断开，半秒后吸 '+durations[9]+' 秒、吹 '+durations[10]+' 秒。期间手机无法停灯，结束后重连。')
  disabled('soloTest',!ok||!!r||issue||tooLong)
  textAt('#checkName',offline?'单板测试 · Offline':r?.kind==='solo'?'等待单板确认…':label)
  textAt('#txLabel',done?.good?'动画峰值 · App':'动画进度 · App');textAt('#rxLabel',done?.good?'回传峰值 · Xun':'陶埙回传 · Xun')
  textAt('#appPower',pct(a));textAt('#boardPower',pct(b))
  $('#sendGlow').style.setProperty('--lit',done?0:(a||0)/1000)
  $('#recvGlow').style.setProperty('--lit',done?0:(b||0)/1000)
  const ms=r?r.tts.at(-1):done?done.ms:null
  const supported=clockReady()
  textAt('#clockOwner',!ok?'陶埙计时 · Onboard':supported?'陶埙计时 · Onboard':'需 02.9+ · Update')
  const trial=r||done
  textAt('#checkReturn',trial?.kind==='quick'?(trial.recovered?'分段启动回传 · Phase':'启动回传 · Response'):canRun()?(trial?.kind==='take'?'启动至首帧 · 含 0.5 秒准备':'整组计时 · Onboard'):supported?'分段计时 · Onboard':'启动回传 · Response')
  textAt('#roundTrip',Number.isFinite(ms)?ms+' ms':'— ms')
  textAt('#syncHint',offline?'陶埙独立运行一轮，屏幕不模拟回传。':issue||(!ok?'连接陶埙后，可用「跟动画测一轮」试拍。':!supported?'定时灯光需 02.9 以上。仍可手动调光。':waiting?'收到灯带驱动回报后显示进度。':r?'左侧显示动画进度，右侧显示灯带驱动回传。':done?done.msg:'选好曲线，点「跟动画测一轮」。'))
  set('testLED',command?'停止测试':'快速对灯',command?'Stop':'4 s test')
  disabled('testLED',!command&&(!supported||ending||!!issue))
  disabled('testTake',!supported||!!r||issue)
  disabled('startFilm',!supported||!!r||issue)
  disabled('paceEdit',!!r)
  disabled('curveSmooth',!!r)
  disabled('curveOld',!!r)
  disabled('applyCurve',!!r||tune.smoothTest===tune.smoothScene)
  $('#mirrorToggle').checked=mirror
  textAt('#hwStats',receivedFrames+' · 缺 '+droppedFrames)
  textAt('#hwAge',ok?Math.round(time()-signalAt)+' ms':'—')
  textAt('#bleLog',eventsLog.join('\n'))
 }
 function paint(){
  if(!isOpen()||!$('#hwPage'))return
  const ok=ready(),st=response==='online'&&!ok?'stale':response
  const btn=$('#testLink')
  set('testLink',watched?'断开':pendingBLE?'授权中':'连接',watched?'Disconnect':pendingBLE?'Allow':'Connect')
  btn.disabled=pendingBLE;btn.classList.toggle('connected',watched)
  $('.btBar').classList.toggle('online',ok)
  textAt('#unitName','Lull-0617 · '+fwText())
  textAt('#connection',linkNames[st]||linkNames.idle)
  if(st!==lastCheck){
   lastCheck=st
   const auth=st==='permission',needs=failed.has(st)||st==='noSamples'
   const fix=$('#linkFix');fix.hidden=!needs
   if(needs)fix.innerHTML=note(auth?'请允许附近设备权限。':st==='disabled'?'请打开手机蓝牙。':'确认陶埙已开机，且没有连接另一台手机。')+
    option(auth?'打开应用权限 · Permissions':'蓝牙设置 · Bluetooth','openSystem('+auth+')')
  }
  const redraw=time()-lastDraw>55
  if(redraw)lastDraw=time()
  if(page==='sync')paintSync()
  if(page==='light')paintLights()
  if(page==='pulse')paintPulse(redraw)
  if(page==='mic')paintMic(redraw)
  if(page==='audio')paintSound()
 }
 function shotHold(level,token){
  if(!level){if(watched)window.Host?.phase(ticket,0,0);return}
  // A completed rise holds the same high endpoint as the following fall.
  const id=token||serial()
  segment(1,id,1000,1000,0,level,20,0)
  return id
 }
 function shotFade(rise,ms,lo,hi,offset=0,gamma=20){
  segment(rise?1:2,serial(),ms,offset,lo,hi,gamma,0)
 }
 function shotWave(){if(enhanced())action(33,serial())}
 return {shotHold,shotFade,shotWave,figure,lampIssue,fwText,clockReady,canRun,prepareRun,atPhase,solo,clockMirror,ownTail,resetClock,open,go,leave,linkDown,lost,sample,receive,tick,paint,clearTelemetry,resetMeter,get take(){return !!holdTake},
  selectCurve,applyCurve,changed,mirrorRGB,quick,hold,strip:chooseStrip,cancel,play,mute,gain,bright,probeHands,drive,one,endTake,film}
})()
