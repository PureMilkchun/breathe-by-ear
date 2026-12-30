// Device links are opt-in. Playback always works without a board.
const boardAddress='192.168.4.1'
const addr=()=>localStorage.address||boardAddress
const micIP=()=>localStorage.micIP||boardAddress
let live=false,mirror=localStorage.mirror==='1',waveform=localStorage.waveform==='1'
let panelOpen=false,previewing=false,suspended=false,pendingLAN=null,permissionBlocked=false
let watched='',ticket=0,sent=0,emitting=false,testing=0
let snapshot=null,replyAt=0,signalAt=0,levels=[],response='idle',lastDelay=0
let previous=null,changed=0,armed=false,lastValid=0,lastSample=0
const bars=()=>'<i></i>'.repeat(32)
const sensorScene=()=>auto&&[8,9,10,22,23].includes(id)
const canLink=()=>window.Host?.hasLAN?.()===true
const textAt=(selector,value)=>{const el=$(selector);if(el&&el.textContent!==value)el.textContent=value}
function renderDevice(box){
 box.innerHTML=
 '<div class="dev-head"><b>Lull-0617</b><span id="devIp"></span></div>'+
 '<section class="dev-actions">'+option(bi('无线网络','Wi-Fi'),'openSystem(false)')+
 '<button id="testLink" class="active" onclick="testMic()"></button>'+
 '<button id="testLED" onclick="testLED()"></button></section>'+
 '<div class="data-card">'+
 '<div class="dev-line"><strong id="connection" role="status"></strong><span id="latency"></span></div>'+
 '<div class="mic-line"><div class="signal idle">'+bars()+'</div><div><b id="level"></b><span id="blow"></span></div></div>'+
 '<div class="hands"><div>左手 · Left<b id="left"></b></div><div>右手 · Right<b id="right"></b></div></div>'+
 '<div id="outbound"></div></div>'+
 '<button id="lan-settings" onclick="openSystem(true)">应用权限 · App permissions</button>'+
 '<div id="notice" role="status"></div>'+
 flag('同步灯光 · Mirror light','setMirror(this.checked)',mirror)+
 flag('呼吸页显示音量 · Show live level','setWave(this.checked)',waveform)+
 '<section id="timing">'+option(bi('定时演示','Timed demo'),'source(false)',!live)+option(bi('传感实验','Sensor test'),'source(true)',live)+'</section>'+
 '<p id="devMode"></p>'+
 '<details><summary>连接与地址 · Connection & IP</summary>'+
 '<p>连板子热点后选择保持连接。灯光请看实物，电脑控制时先交还手机。<br>Stay on this Wi-Fi without internet. Check the light on the xun. Release USB control first.</p>'+
 '<label>传感器 · Sensors<input id="mic" inputmode="decimal" spellcheck="false" maxlength="15" autocomplete="off"></label>'+
 '<label>灯光 · Light<input id="ip" inputmode="decimal" spellcheck="false" maxlength="15" autocomplete="off"></label>'+
 '<section>'+option(bi('直连默认值','Use direct IP'),'resetAddress()')+option(bi('保存地址','Save IPs'),'saveAddresses()',true)+'</section></details>'
 $('#ip').value=addr();$('#mic').value=micIP()
 permissionBlocked=!canLink()&&permissionBlocked
 refreshOptions();paintLink();updateMeter()
}
function deviceTab(tab){
 if(tab===1&&panelOpen)return
 panelOpen=tab===1;pendingLAN=null
 if(!panelOpen){previewing=false;stopTest();reconcile()}
}
function validIP(value){
 const a=value.trim(),p=a.split('.').map(Number)
 if(/^\d{1,3}(\.\d{1,3}){3}$/.test(a)&&p.every(x=>x<=255)&&p[3]!==255&&
    (p[0]===10||p[0]===192&&p[1]===168||p[0]===172&&p[1]>=16&&p[1]<=31))return p.join('.')
}
function saveAddresses(silent=false){
 const light=validIP($('#ip').value),sensor=validIP($('#mic').value)
 if(!light||!sensor){notice('请填写局域网地址 · Private IPv4 required');return false}
 if(light!==addr()){stopTest();endMirror();localStorage.address=light}
 localStorage.micIP=sensor
 $('#mic').value=sensor;$('#ip').value=light
 reconcile();paintLink()
 if(!silent)notice('地址已保存 · IPs saved')
 return true
}
function resetAddress(){
 $('#ip').value=$('#mic').value=boardAddress;saveAddresses()
}
function openSystem(permissions){
 stopTest()
 if(window.Host?.settings)window.Host.settings(permissions)
 else settingsUnavailable()
}
function settingsUnavailable(){notice('请到系统设置中打开 · Open system settings manually')}
function notice(s){textAt('#notice',s)}
function askLAN(callback){
 if(!panelOpen||suspended)return
 if(!window.Host?.hasLAN){notice('请在安卓应用内试连 · Open the Android app');refreshOptions();return}
 if(!saveAddresses(true)){refreshOptions();return}
 notice('')
 if(canLink()){permissionBlocked=false;callback();return}
 pendingLAN=callback;refreshOptions()
 window.Host.enableLAN()
}
function lanReady(){
 const act=pendingLAN;pendingLAN=null;permissionBlocked=false
 if(panelOpen&&!suspended&&act)act()
 if(panelOpen){refreshOptions();paintLink()}
}
function permissionDenied(){
 pendingLAN=null;permissionBlocked=true;previewing=false
 stopTest();endMirror();disconnectMic()
 const wasLive=live
 mirror=waveform=live=false;localStorage.mirror=localStorage.waveform='0'
 if(wasLive&&sensorScene())jump(1)
 if(panelOpen){refreshOptions();paintLink();notice('需允许访问本地网络 · Allow local network access')}
}
function refreshOptions(){
 if(!panelOpen||!$('#timing'))return
 const toggles=document.querySelectorAll('#inside input[type=checkbox]')
 toggles[0].checked=mirror;toggles[1].checked=waveform
 Array.from($('#timing').children).forEach((b,i)=>b.classList.toggle('active',!!i===live))
 textAt('#devMode',live?'先安静片刻，再吹气切换。重启回到定时。 · Pause briefly before blowing. Resets on restart.':'按设定时长推进，传感器只供观察。 · Sensors never change demo timing.')
 $('#lan-settings').hidden=!permissionBlocked
}
function testMic(){
 if(previewing){previewing=false;reconcile();paintLink();return}
 askLAN(()=>{previewing=true;reconcile();paintLink()})
}
function source(value){
 if(live===value)return
 const change=()=>{
  jump(1);live=value;previewing=value
  reconcile();refreshOptions();paintLink()
  notice(value?'开启实验，请从首页重新开始 · Sensor test ready. Start from home.':'已恢复定时 · Timed demo ready')
 }
 if(value)askLAN(change);else change()
}
function setMirror(value){
 const change=()=>{
  mirror=value;localStorage.mirror=+value
  if(!value){stopTest();endMirror()}
  refreshOptions();paintLink()
  notice(value?'吸气与吹气时发送 · Sends during breathing':'已关闭同步 · Sync off')
 }
 if(value)askLAN(change);else change()
}
function setWave(value){
 const change=()=>{
  waveform=value;localStorage.waveform=+value
  if(!value){$('#ui .signal')?.remove();previewing=false}
  if(value)previewing=true
  syncDevice(id);refreshOptions();paintLink()
 }
 if(value)askLAN(change);else change()
}

// Use the shader's own phase and amplitude. Never let a slow sensor request
// block drawing, or use microphone strength as the clock of the timed demo.
function sendPhase(out,dt,span,power){
 if(!mirror||!auto||suspended||![9,10].includes(id))return
 const now=performance.now()
 if(sent&&now-sent<80)return
 sent=now;emitting=true
 const length=Math.min(30000,Math.max(1000,Math.round(span*1000)))
 window.Host?.phase(addr(),out?2:1,round,length,Math.round(Math.min(length,dt*1000)),Math.round(1000*Math.min(1,Math.max(0,power))))
}
function endMirror(){
 if(emitting)window.Host?.phase(addr(),0,0,0,0,0)
 sent=0;emitting=false
}
function stopTest(){
 if(!testing)return
 clearInterval(testing);testing=0;endMirror()
 if(panelOpen)paintLink()
}
function testLED(){
 if(testing){stopTest();return}
 if(auto){notice('先回首页再试灯 · Go home to test the light');return}
 askLAN(()=>{
  if(auto||testing)return
  const start=performance.now()
  function frame(){
   const ms=Math.round(performance.now()-start)
   if(ms>=4000||!panelOpen||!tools.open||suspended||auto){stopTest();return}
   const level=Math.round(500-500*Math.cos(Math.PI*ms/2000))
   emitting=true;window.Host.phase(addr(),ms<2000?1:2,1,2000,ms%2000,level)
  }
  testing=setInterval(frame,80);frame();paintLink()
  notice('观察陶埙是否先亮后暗 · Check for a rise and fade')
 })
}
function stopTransitions(){previous=null;changed=0;armed=false}
function disconnectMic(){
 if(watched)window.Host?.watch('',++ticket)
 watched='';lastValid=lastSample=replyAt=signalAt=0
 levels=[];snapshot=null;response='idle';stopTransitions();updateMeter()
}
function disconnect(){stopTest();endMirror();disconnectMic()}
function reconcile(){
 const need=!suspended&&((panelOpen&&previewing)||(sensorScene()&&(live||waveform)))
 const dest=need?micIP():''
 if(watched===dest)return
 disconnectMic()
 if(!dest)return
 if(!canLink()){permissionDenied();return}
 watched=dest;response='pending';lastValid=performance.now()
 window.Host.watch(dest,++ticket)
}
function syncDevice(n){
 if(auto)stopTest()
 if(![9,10].includes(n))endMirror()
 if(waveform&&auto&&[9,10].includes(n)&&!$('#ui .signal')){
  $('#ui').insertAdjacentHTML('beforeend','<div class="signal idle">'+bars()+'</div>');updateMeter()
 }
 reconcile()
 if(live&&n===9){stopTransitions();lastValid=performance.now()}
}
function suspendDevice(){suspended=true;pendingLAN=null;disconnect()}
function resumeDevice(){
 suspended=false
 if(!canLink()&&(mirror||waveform||live||previewing))permissionDenied()
 if(panelOpen){if(canLink())permissionBlocked=false;reconcile();refreshOptions();paintLink()}
}
function updateMeter(){
 const fresh=levels.length>0&&performance.now()-signalAt<800
 document.querySelectorAll('.signal').forEach(el=>{
  el.classList.toggle('idle',!fresh)
  Array.from(el.children).forEach((bar,i)=>bar.style.height=(3+(fresh?(levels[i]||0)*42:0))+'px')
 })
}
const stateNames=['等待 · Waiting','采集 · Reading','不稳 · Unsteady','稳定 · Stable','饱和 · Saturated']
function handLabel(hand){
 if(!hand)return '—'
 if(hand[0]===-1)return '离线 · Offline'
 if(hand[0]===3&&hand[1]>0)return '≈ '+hand[1]+' bpm'
 return stateNames[hand[0]]||'—'
}
const linkNames={
 idle:'未试连 · Not tested',pending:'试连中 · Connecting',wifi:'请连接热点 · Join Wi-Fi',
 protocol:'检查固件 · Check firmware',offline:'未响应 · No response',
 ok:'数据连通 · Online',stale:'采样中断 · Stale data',slow:'延迟过高 · Delayed'
}
function paintLink(){
 if(!panelOpen||!$('#connection'))return
 const now=performance.now()
 const ok=response==='ok'&&now-replyAt<1250
 const valid=ok&&levels.length&&now-signalAt<800
 const packet=valid?snapshot:null
 const msg=response==='ok'&&!valid?'stale':response
 textAt('#devIp',addr()===micIP()?addr():'双地址 · Split IPs')
 const btn=(name,str)=>{const b=$(name);if(b.dataset.label!==str){b.dataset.label=str;b.innerHTML=str}}
 const automatic=sensorScene()&&(live||waveform)
 btn('#testLink',automatic?bi('训练中','In session'):previewing?bi('停止试连','Stop test'):bi('试连','Test link'))
 $('#testLink').disabled=automatic
 btn('#testLED',testing?bi('停止试灯','Stop light'):bi('试灯 4 秒','Test light'))
 $('#testLED').disabled=auto
 $('#testLED').title=auto?'先返回首页 · Start from home':''
 const link=$('#connection')
 link.className=msg==='ok'?'good':['idle','pending'].includes(msg)?'':'warn'
 textAt('#connection',linkNames[msg]||linkNames.offline)
 textAt('#latency',ok?lastDelay+' ms':'')
 textAt('#level',packet&&packet.level!=null?(packet.level/10).toFixed(1)+' dBFS':'— dBFS')
 textAt('#blow',!packet?'麦克风 · Mic':packet.masked?'屏蔽 · Muted':packet.warm?'预热 · Warming':packet.flags&1?'无信号 · Flat':packet.flags&2?'过载 · Clipping':packet.active?'吹气 · Blowing':'安静 · Quiet')
 for(const side of ['left','right'])textAt('#'+side,handLabel(packet?.[side]))
 const delivery=window.Host?.sentState?.()
 textAt('#outbound',({sent:'已发灯光指令 · Sent, check lamp',off:'已发熄灯指令 · Stop sent',error:'发送失败 · Send failed',wifi:'灯光未发送 · Check Wi-Fi'})[delivery]||'灯光待机 · Light idle')
}

// Do not treat the quiet period as measured inhalation. Require a baseline
// after every restart. A partial blow across an outage is never a completed one.
function sense(active,t){
 if(!live||!auto||![9,10,22,23].includes(id))return
 if(id===22){if(amb!=='none')atmosphere();show(9,true)}
 if(previous!==active){previous=active;changed=t;return}
 if(t-changed<(active?95:id===10?260:100))return
 if(!active&&(id===9||id===23)){armed=true;return}
 if(active&&armed&&(id===9||id===23)){armed=false;show(10)}
 else if(!active&&id===10)finishBreath()
}
function loseSample(){
 stopTransitions()
 if(live&&auto&&id===10)show(22)
}
function boardRead(serial,data,ms){
 if(suspended||serial!==ticket||!watched)return
 if(data.error==='permission'){permissionDenied();return}
 const now=performance.now()
 lastDelay=ms;replyAt=now
 response=!data.ok?(data.error||'offline'):ms>750?'slow':'ok'
 if(response!=='ok'||data.reset){
  snapshot=null;signalAt=0;levels=[];lastSample=0;updateMeter();loseSample()
 }
 if(response==='ok'){
  if(data.fresh&&data.levels.length){
   if(lastSample&&now-lastSample>800)loseSample()
   snapshot=data;snapshot.level=data.levels[data.levels.length-1]
   levels=levels.concat(data.levels.map(x=>Math.min(1,Math.max(0,(x+900)/750)))).slice(-32)
   lastSample=signalAt=now;updateMeter()
   if(data.warm||data.masked||(data.flags&1)){loseSample()}
   else{lastValid=now;sense(data.active,now)}
  }else if(data.masked||data.warm){levels=[];snapshot=null;updateMeter();loseSample()}
 }
 paintLink()
}
setInterval(()=>{
 if(suspended)return
 const t=performance.now()
 if(watched){
  if(levels.length&&t-signalAt>800){snapshot=null;levels=[];updateMeter();loseSample()}
  if(t-replyAt>1500&&replyAt&&response==='ok')response='offline'
  if(live&&auto&&[9,10,23].includes(id)&&t-lastValid>2600)show(22)
 }
 if(panelOpen)paintLink()
},250)
