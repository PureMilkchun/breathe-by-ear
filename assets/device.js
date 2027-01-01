// Assemblies 02.6 and 02.7. BLE is opt-in for this foreground session. Only display
// preferences persist. Neither the device address nor samples are stored.
let mirror=localStorage.mirror!=='0',waveform=localStorage.waveform==='1'
let panelOpen=false,suspended=false,pendingBLE=false,permissionBlocked=false
let watched=false,ticket=0,sent=0,emitting=false,testing=0,poller=0
let snapshot=null,signalAt=0,levels=[],response='idle',delivery='idle'
// Drop obsolete private LAN endpoints stored by the previous Wi-Fi build.
for(const k of ['address','micIP'])localStorage.removeItem(k)
const bars=()=>'<i></i>'.repeat(32)
const canLink=()=>window.Host?.hasBluetooth?.()===true
const fresh=()=>watched&&response==='online'&&snapshot!==null&&performance.now()-signalAt<=300
const textAt=(selector,value)=>{const el=$(selector);if(el&&el.textContent!==value)el.textContent=value}
const failed=new Set(['lost','notFound','scanError','protocol','disabled','unsupported','permission'])
const linkNames={
 idle:'未连接 · Disconnected',scanning:'搜索陶埙 · Searching',connecting:'正在连接 · Connecting',
 discovering:'识别服务 · Finding service',subscribing:'订阅数据 · Subscribing',
 waiting:'等待第一帧 · Awaiting data',noSamples:'请检查采样 · No samples',
 online:'数据连通 · Online',stale:'采样中断 · Stale data',retry:'重新连接 · Reconnecting',
 notFound:'未找到陶埙 · Not found',disabled:'请打开蓝牙 · Bluetooth off',
 unsupported:'不支持低功耗蓝牙 · BLE unavailable',permission:'需要授权 · Permission required',
 protocol:'检查固件 · Check firmware',scanError:'扫描失败 · Scan failed',lost:'连接断开 · Link lost'
}
let manual=false
let receivedFrames=0,droppedFrames=0,restarts=0,streamBoot=null,streamSeq=null,eventsLog=[]
function logBoard(s){
 const now=new Date()
 eventsLog.unshift(pad(now.getHours())+':'+pad(now.getMinutes())+':'+pad(now.getSeconds())+'  '+s)
 eventsLog.length=Math.min(12,eventsLog.length)
 textAt('#bleLog',eventsLog.join('\n'))
}
function refreshOptions(){
 if(panelOpen&&tools.open)bench.paint()
}
function clearStats(){
 receivedFrames=droppedFrames=restarts=0;eventsLog=[];streamSeq=null;streamBoot=null
 textAt('#bleLog','');paintLink()
}
function source(value){
 // Only a deliberate manual rehearsal can replace the phone's clock.
 manual=value==='finger'
 stopTest()
 if(holdMark){holdMark.changed=true;holdMark.modeChanged=true}
 if(manual&&loopMode==='single')loopMode='flow'
 refreshOptions();paintLink()
}
function curve(value){return Math.round(10*(tune.floor+(tune.ceiling-tune.floor)*Math.pow(bound(value,0,1),tune.gamma)))}
function stopTest(){bench.cancel(false)}
function deviceTab(tab){
 if(tab===1&&panelOpen)return
 panelOpen=tab===1
 if(!panelOpen){pendingBLE=false;bench.leave()}
}
function openSystem(permissions){
 stopTest()
 if(window.Host?.settings)window.Host.settings(permissions)
 else settingsUnavailable()
}
function settingsUnavailable(){notice('请到系统设置中打开 · Open system settings manually')}
function notice(s){textAt('#notice',s)}
function toggleLink(){
 if(!panelOpen||suspended||pendingBLE)return
 if(watched){closeBoard();return}
 if(!window.Host?.hasBluetooth){notice('请在安卓应用内连接 · Open the Android app');return}
 notice('');pendingBLE=true
 if(canLink())bluetoothReady()
 else{paintLink();window.Host.enableBluetooth()}
}
function bluetoothReady(){
 const requested=pendingBLE
 pendingBLE=false;permissionBlocked=false
 if(panelOpen&&!suspended&&requested&&!watched){
  clearStats();logBoard(linkNames.scanning);watched=true;response='scanning';delivery='idle'
  window.Host.watch(true,++ticket)
  const key=ticket
  poller=setInterval(()=>pollBoard(key),40)
 }
 refreshOptions();paintLink()
}
function permissionDenied(){
 pendingBLE=false;permissionBlocked=true
 closeBoard('permission')
 notice('请允许附近设备权限 · Allow nearby devices')
}
function setMirror(value){
 mirror=value;localStorage.mirror=+value
 if(!value){stopTest();endMirror()}
 refreshOptions();paintLink()
 notice(value?'已连接时跟随动画 · Follows the animation when connected':'已关闭同步 · Sync off')
}
function setWave(value){
 waveform=value;localStorage.waveform=+value
 if(!value)$('#ui .signal')?.remove()
 if(!tools.open)syncDevice(id);refreshOptions();paintLink()
}

// Presets only start on-board clocks. Only manual breath control may
// translate a visual frame into an outbound brightness value.
// 02.11. Only remap the exhale light, never the underlying cloth motion.
function lampPower(out,p){
 if(!out||!snapshot?.liveLight)return p
 const z=bound((p-.12)/.29,0,1)
 return p*(1-.195*(1-Math.exp(-10*(1-p)))*z*z*(3-2*z))
}
function sendPhase(out,dt,span,power){
 power=lampPower(out,power)
 if(bench.take){bench.drive(out,curve(power),dt,span);return}
 if(shots.active&&!shots.linked)return
 if(tools.open||!mirror||!auto||suspended||!watched||![9,10].includes(id)||!['online','stale'].includes(response))return
 const now=performance.now()
 if(sent&&now-sent<40)return
 sent=now;emitting=true
 if(!manual||shots.active){bench.clockMirror(out,dt,span,power);return}
 if(fresh()&&stripColor.enabled())bench.mirrorRGB(out,curve(power))
 else if(!snapshot?.rgb&&fresh())window.Host.phase(ticket,out?2:1,curve(power))
}
function endMirror(natural=false){
 const autonomous=natural&&bench.ownTail()
 bench.resetClock()
 if(emitting&&watched&&!autonomous)window.Host?.phase(ticket,0,0)
 sent=0;emitting=false
}
function clearReading(keepSchedule=false){
 // Late sensor notifications do not invalidate a running board timer.
 if(!keepSchedule)bench.resetClock()
 bench.clearTelemetry(); snapshot=null;signalAt=0;levels=[];updateMeter()
}
// A scene change only ends its light output. Keep the link during a session,
// during replays and between takes until explicitly closed or backgrounded.
function endSceneLink(){stopTest();endMirror()}
function closeBoard(reason='idle'){
 shots.disconnect();bench.linkDown()
 if(watched||reason!==response)logBoard(linkNames[reason])
 pendingBLE=false
 endSceneLink()
 clearInterval(poller);poller=0
 if(watched)window.Host?.watch(false,ticket)
 watched=false;++ticket
 clearReading();response=reason;delivery='idle'
 updateTop()
 if(panelOpen){notice('');refreshOptions();paintLink()}
}
function syncDevice(n){
 if(auto&&!bench.take)stopTest()
 if(![9,10].includes(n))endMirror(n===11)
 if(waveform&&auto&&[9,10].includes(n)&&!$('#ui .signal')){
  $('#ui').insertAdjacentHTML('beforeend','<div class="signal idle">'+bars()+'</div>');updateMeter()
 }
}
function suspendDevice(){suspended=true;closeBoard()}
function resumeDevice(){
 suspended=false
 if(panelOpen){if(canLink())permissionBlocked=false;refreshOptions();paintLink()}
}
function updateMeter(){
 const valid=levels.length>0&&fresh()
 document.querySelectorAll('.signal').forEach(el=>{
  el.classList.toggle('idle',!valid)
  Array.from(el.children).forEach((bar,i)=>bar.style.height=(3+(valid?(levels[i]||0)*42:0))+'px')
 })
}
const stateNames=['等待 · Waiting','采集 · Reading','不稳 · Unsteady','稳定 · Stable','饱和 · Saturated']
function handLabel(hand){
 if(!hand)return '—'
 if(hand[0]===-1)return '未检测到 · Absent'
 if(hand[0]===3&&hand[1]>0)return '≈ '+hand[1]+' bpm'
 return stateNames[hand[0]]||'—'
}
function paintLink(){
 updateTop()
 if(panelOpen&&tools.open)bench.paint()
}
function sensorFrame(f,t){
 if(f.reset){bench.lost();clearReading(f.boot===streamBoot)}
 if(streamSeq!==null){
  if(f.boot!=null&&streamBoot!=null&&f.boot!==streamBoot){restarts++;logBoard('设备重启 · Restart')}
  else{const gap=(f.seq-streamSeq+65536)%65536;if(gap>1&&gap<32768)droppedFrames+=gap-1}
 }
 streamSeq=f.seq;streamBoot=f.boot;receivedFrames++
 snapshot=f;signalAt=t
 if(f.mic===false)levels=[]
 else {
  levels.push(Math.min(1,Math.max(0,(f.level+900)/750)))
  if(levels.length>32)levels.shift()
 }
 bench.sample(f,t)
}
function pollBoard(key){
 if(suspended||key!==ticket||!watched)return
 const raw=window.Host.readBoard(key)
 if(!raw)return
 const data=JSON.parse(raw),now=performance.now()
 if(data.state==='permission'){permissionDenied();return}
 if(failed.has(data.state)){closeBoard(data.state);return}
 if(data.state!==response)logBoard(linkNames[data.state]||linkNames.idle)
 if(data.light==='error'&&delivery!==data.light)logBoard('发送失败 · Send failed')
 if(!['online','stale'].includes(data.state))bench.resetClock()
 response=data.state;delivery=data.light
 // First GL compilation can block the WebView. The native queue discards old frames.
 // A current frame from the same uninterrupted BLE session is still usable.
 const current=data.samples.some(([age])=>age<=300)
 if(response!=='online'||!current&&(data.skipped||snapshot&&now-signalAt>300)){
  if(snapshot||testing||bench.take){bench.lost();clearReading(response==='online'||response==='stale')}
 }
 if(response==='online'){
  for(const [age,f] of data.samples)if(age<=300)sensorFrame(f,now-age)
  for(const x of data.extra||[])bench.receive(x,now)
  if(data.samples.length)updateMeter()
 }
 bench.tick(now);shots.tick(now)
 paintLink()
}
