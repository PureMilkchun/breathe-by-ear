// Assembly 02.6. BLE is opt-in for this foreground session. Only display
// preferences persist. Neither the device address nor samples are stored.
let live=false,mirror=localStorage.mirror!=='0',waveform=localStorage.waveform==='1'
let panelOpen=false,suspended=false,pendingBLE=false,permissionBlocked=false
let watched=false,ticket=0,sent=0,emitting=false,testing=0,poller=0
let snapshot=null,signalAt=0,levels=[],response='idle',delivery='idle'
let previous=null,changed=0,armed=false,lastValid=0
// Drop obsolete private LAN endpoints stored by the previous Wi-Fi build.
for(const k of ['address','micIP'])localStorage.removeItem(k)
const bars=()=>'<i></i>'.repeat(32)
const sensorScene=()=>auto&&[8,9,10,22,23].includes(id)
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
let manual=false,holdLevel=28,trial='',untilTime=0,lastPower=0,gateActive=false
let receivedFrames=0,droppedFrames=0,restarts=0,streamBoot=null,streamSeq=null,eventsLog=[]
function logBoard(s){
 const now=new Date()
 eventsLog.unshift(pad(now.getHours())+':'+pad(now.getMinutes())+':'+pad(now.getSeconds())+'  '+s)
 eventsLog.length=Math.min(12,eventsLog.length)
 textAt('#bleLog',eventsLog.join('\n'))
}
function renderDevice(box){
 box.innerHTML=
 '<div class="dev-head"><b>Lull-0617</b><span>BLE · 02.6</span></div>'+
 '<div class="data-card">'+
 '<div class="dev-line"><strong id="connection" role="status"></strong><span id="seq"></span></div>'+
 '<div class="mic-line"><div class="signal idle">'+bars()+'</div><div><b id="level"></b><span id="blow"></span></div></div>'+
 '<div class="hands"><div>左手 · Left<b id="left"></b></div><div>右手 · Right<b id="right"></b></div></div>'+
 '<div id="outbound"></div><button id="syncWarning" hidden onclick="setMirror(true)">练习同步已关，点此开启<small>Mirror off · Tap to enable</small></button></div>'+
 seg(option('','toggleLink()',true,'id="testLink"'),option('','testLED()',false,'id="testLED"'),option(bi('蓝牙设置','Bluetooth'),'openSystem(false)'))+
 '<button id="ble-settings" onclick="openSystem(true)">应用权限 · App permissions</button>'+
 '<div id="notice" role="status"></div>'+
 head('呼吸控制','Breath input')+
 '<div id="timing" class="choices">'+option(bi('定时','Timed'),'source(false)')+option(bi('按住吹气','Hold'),"source('finger')")+option(bi('传感实验','Sensor'),'source(true)')+'</div>'+
 '<p id="devMode" class="help"></p>'+
 boxOf(flag(duo('同步灯光','Mirror light'),'setMirror(this.checked)',mirror,'mirrorToggle'),
 flag(duo('呼吸页音量波形','Live level'),'setWave(this.checked)',waveform,'waveToggle'))+
 seg(option(bi('开始练习','Start breaths'),"startAt(9,'flow')"),option(bi('连续循环','Loop breaths'),"startAt(9,'cycle')"))+
 head('手动试灯','Light test')+
 boxOf('<div class="lightHold"><label for="holdLevel">'+duo('恒亮','Steady')+'</label><output id="holdValue">'+holdLevel+'%</output></div>'+
 '<input aria-label="恒亮 · Steady" id="holdLevel" type="range" min="0" max="100" step="1" value="'+holdLevel+'" oninput="steadyLevel(this.value)">'+
 seg(option(bi('恒亮 30 秒','Hold light'),"testLED('steady')",false,'id="steady"'),option(bi('熄灯','Lights off'),'offNow()',false,'id="offNow"')))+
 help('百分比对应固件亮度上限。两条灯带一起变化。电脑控灯后请先点「交还手机」。','Both strips share a capped level. Release USB control first.')+
 head('跟随动画','Light curve',resetArea('lamp'))+
 boxOf(numeric('floor','最低亮度','Min light','%'),numeric('ceiling','最高亮度','Max light','%'),numeric('gamma','曲线指数','Gamma'))+
 help('4 秒试灯使用这条曲线。恒亮单独调节。','The 4 s test follows this curve. Steady mode is independent.')+
 head('吹气判定','Detection',resetArea('sensor'))+
 selectOptions('micMode',[['板子判断','Board flag'],['手机设阈值','Level gate']])+
 (tune.micMode?boxOf(numeric('gate','触发电平','Trigger','dB'),numeric('hysteresis','回差','Hysteresis','dB')):'')+
 boxOf(numeric('arm','开始前安静','Quiet first','ms'),numeric('attack','吹气确认','Onset','ms'),numeric('release','结束确认','Release','ms'))+
 help('使用陶埙麦克风数据。只影响传感实验，空档按吸气演示。','Uses xun data in sensor mode. A gap stands for an inhale.')+
 head('蓝牙诊断','Diagnostics',option('清空 · Clear','clearStats()'))+
 boxOf('<div class="diag">'+[['seqInfo','序号 · Seq'],['frameAge','帧龄 · Age'],['readCount','收帧 · RX'],['dropCount','缺号 · Gaps'],['boardMs','板时 · Tick'],['newBoot','重启 · Boot'],['flagInfo','标志 · Flags'],['gateInfo','判定 · Gate']].map(([key,label])=>'<div><span>'+label+'</span><b id="'+key+'">—</b></div>').join('')+'</div><pre id="bleLog"></pre>')+
 help('打开蓝牙后就近连接，无需系统配对。切到其他应用后请重新连接。灯光状态只表示手机发出，实际效果请看样机。','Use one phone. Reconnect after leaving the app. Check the actual lamp for confirmation.')
 permissionBlocked=!canLink()&&permissionBlocked
 textAt('#bleLog',eventsLog.join('\n'))
 refreshOptions();paintLink();updateMeter()
}
function clearStats(){
 receivedFrames=droppedFrames=restarts=0;eventsLog=[];streamSeq=null;streamBoot=null
 textAt('#bleLog','');paintLink()
}
function refreshOptions(){
 if(!panelOpen||!$('#timing'))return
 $('#mirrorToggle').checked=mirror;$('#waveToggle').checked=waveform
 $('#syncWarning').hidden=mirror
 Array.from($('#timing').children).forEach((b,i)=>b.classList.toggle('active',i===(live?2:manual?1:0)))
 textAt('#devMode',live?'先安静片刻，再吹气。 · Pause briefly before blowing.':manual?'按住画面吹气，松开即吸气。 · Hold to blow, release to inhale.':'跟随设定时长。传感器只供观察。 · Timed guidance, sensors are read-only.')
 $('#ble-settings').hidden=!permissionBlocked
}
function source(value){
 if(value===true&&!fresh()){notice('先连接并等待数据 · Connect and wait for data');return}
 live=value===true;manual=value==='finger'
 stopTransitions();stopTest()
 if(holdMark){holdMark.changed=true;holdMark.modeChanged=true}
 if((manual||live)&&loopMode==='single')loopMode='flow'
 refreshOptions();paintLink()
 notice(live?'已切到传感实验 · Sensor mode':manual?'按住画面中下部 · Hold below the top edge':'已恢复定时 · Timed demo ready')
}
function steadyLevel(v){holdLevel=bound(+v,0,100);textAt('#holdValue',holdLevel+'%')}
function curve(value){return Math.round(10*(tune.floor+(tune.ceiling-tune.floor)*Math.pow(bound(value,0,1),tune.gamma)))}
function offNow(){
 const active=!!testing
 stopTest()
 if(watched&&!active){window.Host?.phase(ticket,0,0);emitting=false}
 lastPower=0;paintLink()
}
function testLED(type='ramp'){
 if(testing){stopTest();return}
 if(!panelOpen||!fresh()||!tools.open||suspended)return
 const start=performance.now()
 trial=type;untilTime=start+(type==='steady'?30000:4000)
 function frame(){
  const ms=Math.round(performance.now()-start)
  if(!panelOpen||!tools.open||!fresh()||suspended){stopTest();return}
  if(performance.now()>=untilTime){stopTest(true);return}
  lastPower=type==='steady'?Math.round(holdLevel*10):curve(.5-.5*Math.cos(Math.PI*ms/2000))
  emitting=true;window.Host.phase(ticket,type==='steady'||ms<2000?1:2,lastPower)
 }
 testing=setInterval(frame,40);frame();paintLink()
 notice(type==='steady'?'30 秒后自动熄灯 · Auto-off in 30 s':'观察陶埙是否先亮后暗 · Check for a rise and fade')
}
function deviceTab(tab){
 if(tab===1&&panelOpen)return
 panelOpen=tab===1
 if(!panelOpen){pendingBLE=false;stopTest()}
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

// The shader owns the timed animation. Native writes are serialized and paced
// independently of microphone samples. Never synthesize an LED acknowledgment.
function sendPhase(out,dt,span,power){
 if(tools.open||!mirror||!auto||suspended||!watched||![9,10].includes(id)||!['online','stale'].includes(response))return
 const now=performance.now()
 if(sent&&now-sent<40)return
 sent=now;emitting=true
 window.Host.phase(ticket,out?2:1,curve(power))
}
function endMirror(){
 if(emitting&&watched)window.Host?.phase(ticket,0,0)
 sent=0;emitting=false
}
function stopTest(finished=false){
 if(!testing)return
 clearInterval(testing);testing=0;trial="";lastPower=0;endMirror()
 if(panelOpen){
  notice(finished?'试灯结束，请核对实物 · Test ended. Check the LEDs.':'试灯中止 · Light test stopped')
  paintLink()
 }
}
function stopTransitions(){previous=null;changed=0;armed=false;gateActive=false}
function clearReading(){
 snapshot=null;signalAt=0;levels=[];stopTransitions();updateMeter()
}
// A scene change only ends its light output. Keep the link during a session,
// during replays and between takes until explicitly closed or backgrounded.
function endSceneLink(){stopTest();endMirror();stopTransitions()}
function closeBoard(reason='idle'){
 const wasLive=live
 if(watched||reason!==response)logBoard(linkNames[reason])
 live=false;pendingBLE=false
 endSceneLink()
 clearInterval(poller);poller=0
 if(watched)window.Host?.watch(false,ticket)
 watched=false;++ticket
 lastValid=0;clearReading();response=reason;delivery='idle'
 if(wasLive&&sensorScene()){
  if(!tools.open)jump(1)
  else if(holdMark){auto=false;holdMark.changed=true;holdMark.playing=false;holdMark.linkLost=true}
 }
 updateTop()
 if(panelOpen){notice(holdMark?.linkLost?'实验暂停，连接后重新开始 · Paused, reconnect to restart':'');refreshOptions();paintLink()}
}
function syncDevice(n){
 if(auto)stopTest()
 if(![9,10].includes(n))endMirror()
 if(waveform&&auto&&[9,10].includes(n)&&!$('#ui .signal')){
  $('#ui').insertAdjacentHTML('beforeend','<div class="signal idle">'+bars()+'</div>');updateMeter()
 }
 if(live&&n===9){stopTransitions();lastValid=performance.now()}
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
 if(!panelOpen||!$('#connection'))return
 const valid=fresh(),packet=valid?snapshot:null
 const msg=response==='online'&&!valid?'stale':response
 const btn=(name,str)=>{const b=$(name);if(b.dataset.label!==str){b.dataset.label=str;b.innerHTML=str}}
 btn('#testLink',watched?bi('断开','Disconnect'):pendingBLE?bi('授权中','Allow'):bi('连接','Connect'))
 $('#testLink').disabled=pendingBLE
 btn('#testLED',testing?bi('停止试灯','Stop light'):bi('试灯 4 秒','Test light'))
 $('#testLED').disabled=!valid&&!testing
 $('#steady').disabled=!valid&&!testing
 $('#offNow').disabled=!watched
 btn('#steady',trial==='steady'?bi('停止恒亮','Stop light'):bi('恒亮 30 秒','Hold light'))
 if(trial==='ramp')$('#steady').disabled=true
 const age=packet?Math.max(0,Math.round(performance.now()-signalAt)):null
 textAt('#frameAge',age===null?'—':age+' ms')
 textAt('#seqInfo',packet?'#'+packet.seq:'—')
 textAt('#readCount',String(receivedFrames));textAt('#dropCount',String(droppedFrames))
 textAt('#boardMs',packet?.tick!=null?Math.floor(packet.tick/1000)+' s':'—')
 textAt('#newBoot',String(restarts))
 textAt('#flagInfo',packet?'0x'+(packet.flags|(packet.warm?8:0)|(packet.masked?16:0)).toString(16).padStart(2,'0'):'—')
 textAt('#gateInfo',!packet||packet.warm||packet.masked||(packet.flags&1)?'—':(tune.micMode?gateActive:packet.active)?'吹气 · Blow':'空档 · Gap')
 $('#timing').lastElementChild.disabled=!valid&&!live
 const link=$('#connection')
 link.className=valid?'good':failed.has(msg)||['stale','noSamples'].includes(msg)?'warn':''
 textAt('#connection',linkNames[msg]||linkNames.idle)
 textAt('#seq',packet?'#'+packet.seq:'')
 textAt('#level',packet?(packet.level/10).toFixed(1)+' dBFS':'— dBFS')
 textAt('#blow',!packet?'麦克风 · Mic':packet.masked?'屏蔽 · Muted':packet.warm?'预热 · Warming':packet.flags&1?'无信号 · Flat':packet.flags&2?'过载 · Clipping':packet.active?'吹气 · Blowing':'安静 · Quiet')
 for(const side of ['left','right'])textAt('#'+side,handLabel(packet?.[side]))
 textAt('#outbound',testing?(lastPower/10).toFixed(1)+'% · '+Math.max(0,Math.ceil((untilTime-performance.now())/1000))+' s · '+(delivery==='error'?'发送失败 · Error':'试灯 · Test'):({sent:'已发灯光指令 · Sent, check lamp',off:'已发熄灯指令 · Stop sent',error:'发送失败 · Send failed'})[delivery]||(mirror?'已启用灯光同步 · Mirror on':'仅手动试灯 · Test only'))
}

// A fresh quiet baseline must precede each new exhalation. An interrupted
// exhalation never counts. Quiet time does not constitute measured inhalation.
function sense(active,t){
 if(tools.open||!live||!auto||![9,10,22,23].includes(id))return
 if(id===22){if(amb!=='none')atmosphere();show(9,true)}
 if(previous!==active){previous=active;changed=t}
 if(t-changed<(active?tune.attack:id===10?tune.release:tune.arm))return
 if(!active&&(id===9||id===23)){armed=true;return}
 if(active&&armed&&(id===9||id===23)){armed=false;show(10)}
 else if(!active&&id===10)finishBreath()
}
function loseSample(){
 stopTransitions()
 if(!tools.open&&live&&auto&&id===10)show(22)
}
function sensorFrame(f,t){
 if(f.reset||snapshot&&t-signalAt>300){clearReading();loseSample();stopTest()}
 if(streamSeq!==null){
  if(f.boot!=null&&streamBoot!=null&&f.boot!==streamBoot){restarts++;logBoard('设备重启 · Restart')}
  else{const gap=(f.seq-streamSeq+65536)%65536;if(gap>1&&gap<32768)droppedFrames+=gap-1}
 }
 streamSeq=f.seq;streamBoot=f.boot;receivedFrames++
 snapshot=f;signalAt=t
 levels.push(Math.min(1,Math.max(0,(f.level+900)/750)))
 if(levels.length>32)levels.shift()
 if(f.warm||f.masked||(f.flags&1)){loseSample();return}
 gateActive=f.level/10>=(tune.gate-(gateActive?tune.hysteresis:0))
 lastValid=t;sense(tune.micMode?gateActive:f.active,t)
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
 response=data.state;delivery=data.light
 if(data.skipped||response!=='online'||snapshot&&now-signalAt>300&&!data.samples.length){
  if(snapshot||testing){clearReading();loseSample();stopTest()}
 }
 if(response==='online'){
  for(const [age,f] of data.samples)if(age<=300)sensorFrame(f,now-age)
  if(data.samples.length)updateMeter()
 }
 if(!tools.open&&live&&auto&&[9,10,23].includes(id)&&now-lastValid>300)show(22)
 paintLink()
}
