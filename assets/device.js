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
function renderDevice(box){
 box.innerHTML=
 '<div class="dev-head"><b>Lull-0617</b><span>BLE · 02.6</span></div>'+
 '<section class="dev-actions"><button id="testLink" class="active" onclick="toggleLink()"></button>'+
 '<button id="testLED" onclick="testLED()"></button>'+option(bi('蓝牙设置','Bluetooth'),'openSystem(false)')+'</section>'+
 '<div class="data-card">'+
 '<div class="dev-line"><strong id="connection" role="status"></strong><span id="seq"></span></div>'+
 '<div class="mic-line"><div class="signal idle">'+bars()+'</div><div><b id="level"></b><span id="blow"></span></div></div>'+
 '<div class="hands"><div>左手 · Left<b id="left"></b></div><div>右手 · Right<b id="right"></b></div></div>'+
 '<div id="outbound"></div></div>'+
 '<button id="ble-settings" onclick="openSystem(true)">应用权限 · App permissions</button>'+
 '<div id="notice" role="status"></div>'+
 flag('同步灯光 · Mirror light','setMirror(this.checked)',mirror)+
 flag('呼吸页显示音量 · Show live level','setWave(this.checked)',waveform)+
 '<section id="timing">'+option(bi('定时演示','Timed demo'),'source(false)',!live)+option(bi('传感实验','Sensor test'),'source(true)',live)+'</section>'+
 '<p id="devMode"></p>'+
 '<details><summary>连接提示 · Connection tips</summary>'+
 '<p>打开蓝牙，靠近陶埙，点连接。无需系统配对。一次只连一台手机。<br>Enable Bluetooth and connect nearby. No pairing needed. One phone at a time.</p>'+
 '<p>电脑控制过灯光时，先点「交还手机」。请观察实物确认灯效。<br>Release USB control first. Check the light on the xun.</p>'+
 '<p>离开应用或切换画面、语言后请重新连接。<br>Reconnect after leaving the app or switching theme or language.</p></details>'
 permissionBlocked=!canLink()&&permissionBlocked
 refreshOptions();paintLink();updateMeter()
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
  watched=true;response='scanning';delivery='idle'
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
function refreshOptions(){
 if(!panelOpen||!$('#timing'))return
 const toggles=document.querySelectorAll('#inside input[type=checkbox]')
 toggles[0].checked=mirror;toggles[1].checked=waveform
 Array.from($('#timing').children).forEach((b,i)=>b.classList.toggle('active',!!i===live))
 textAt('#devMode',live?'先安静片刻，再吹气切换。 · Pause briefly before blowing.':'按设定时长推进，传感器只供观察。 · Sensors never change demo timing.')
 $('#ble-settings').hidden=!permissionBlocked
}
function source(value){
 if(live===value)return
 if(value&&!fresh()){notice('先连接并等待数据 · Connect and wait for data');return}
 jump(1);live=value
 refreshOptions();paintLink()
 notice(value?'开启实验，请从首页重新开始 · Sensor test ready. Start from home.':'已恢复定时 · Timed demo ready')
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
 syncDevice(id);refreshOptions();paintLink()
}

// The shader owns the timed animation. Native writes are serialized and paced
// independently of microphone samples. Never synthesize an LED acknowledgment.
function sendPhase(out,dt,span,power){
 if(!mirror||!auto||suspended||!watched||![9,10].includes(id)||!['online','stale'].includes(response))return
 const now=performance.now()
 if(sent&&now-sent<40)return
 sent=now;emitting=true
 window.Host.phase(ticket,out?2:1,Math.round(1000*Math.min(1,Math.max(0,power))))
}
function endMirror(){
 if(emitting&&watched)window.Host?.phase(ticket,0,0)
 sent=0;emitting=false
}
function stopTest(finished=false){
 if(!testing)return
 clearInterval(testing);testing=0;endMirror()
 if(panelOpen){
  notice(finished?'试灯结束，请核对实物 · Test ended. Check the LEDs.':'试灯中止 · Light test stopped')
  paintLink()
 }
}
function testLED(){
 if(testing){stopTest();return}
 if(!panelOpen||!fresh()||auto||suspended)return
 const start=performance.now()
 function frame(){
  const ms=Math.round(performance.now()-start)
  if(!panelOpen||!tools.open||!fresh()||suspended||auto){stopTest();return}
  if(ms>=4000){stopTest(true);return}
  const level=Math.round(500-500*Math.cos(Math.PI*ms/2000))
  emitting=true;window.Host.phase(ticket,ms<2000?1:2,level)
 }
 testing=setInterval(frame,40);frame();paintLink()
 notice('观察陶埙是否先亮后暗 · Check for a rise and fade')
}
function stopTransitions(){previous=null;changed=0;armed=false}
function clearReading(){
 snapshot=null;signalAt=0;levels=[];stopTransitions();updateMeter()
}
// A scene change only ends its light output. Keep the link during a session,
// during replays and between takes until explicitly closed or backgrounded.
function endSceneLink(){stopTest();endMirror();stopTransitions()}
function closeBoard(reason='idle'){
 const wasLive=live
 live=false;pendingBLE=false
 endSceneLink()
 clearInterval(poller);poller=0
 if(watched)window.Host?.watch(false,ticket)
 watched=false;++ticket
 lastValid=0;clearReading();response=reason;delivery='idle'
 if(wasLive&&sensorScene())jump(1)
 if(panelOpen){notice('');refreshOptions();paintLink()}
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
 if(!panelOpen||!$('#connection'))return
 const valid=fresh(),packet=valid?snapshot:null
 const msg=response==='online'&&!valid?'stale':response
 const btn=(name,str)=>{const b=$(name);if(b.dataset.label!==str){b.dataset.label=str;b.innerHTML=str}}
 btn('#testLink',watched?bi('断开','Disconnect'):pendingBLE?bi('授权中','Allow'):bi('连接','Connect'))
 $('#testLink').disabled=pendingBLE
 btn('#testLED',testing?bi('停止试灯','Stop light'):bi('试灯 4 秒','Test light'))
 $('#testLED').disabled=auto||!valid&&!testing
 $('#testLED').title=auto?'先返回首页 · Start from home':''
 $('#timing').lastElementChild.disabled=!valid&&!live
 const link=$('#connection')
 link.className=valid?'good':failed.has(msg)||['stale','noSamples'].includes(msg)?'warn':''
 textAt('#connection',linkNames[msg]||linkNames.idle)
 textAt('#seq',packet?'#'+packet.seq:'')
 textAt('#level',packet?(packet.level/10).toFixed(1)+' dBFS':'— dBFS')
 textAt('#blow',!packet?'麦克风 · Mic':packet.masked?'屏蔽 · Muted':packet.warm?'预热 · Warming':packet.flags&1?'无信号 · Flat':packet.flags&2?'过载 · Clipping':packet.active?'吹气 · Blowing':'安静 · Quiet')
 for(const side of ['left','right'])textAt('#'+side,handLabel(packet?.[side]))
 textAt('#outbound',({sent:'已发灯光指令 · Sent, check lamp',off:'已发熄灯指令 · Stop sent',error:'发送失败 · Send failed'})[delivery]||'灯光待机 · Light idle')
}

// A fresh quiet baseline must precede each new exhalation. An interrupted
// exhalation never counts. Quiet time does not constitute measured inhalation.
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
function sensorFrame(f,t){
 if(f.reset||snapshot&&t-signalAt>300){clearReading();loseSample()}
 snapshot=f;signalAt=t
 levels.push(Math.min(1,Math.max(0,(f.level+900)/750)))
 if(levels.length>32)levels.shift()
 if(f.warm||f.masked||(f.flags&1)){loseSample();return}
 lastValid=t;sense(f.active,t)
}
function pollBoard(key){
 if(suspended||key!==ticket||!watched)return
 const raw=window.Host.readBoard(key)
 if(!raw)return
 const data=JSON.parse(raw),now=performance.now()
 if(data.state==='permission'){permissionDenied();return}
 if(failed.has(data.state)){closeBoard(data.state);return}
 response=data.state;delivery=data.light
 if(data.skipped||response!=='online'||snapshot&&now-signalAt>300&&!data.samples.length){
  if(snapshot||testing){clearReading();loseSample();stopTest()}
 }
 if(response==='online'){
  for(const [age,f] of data.samples)if(age<=300)sensorFrame(f,now-age)
  if(data.samples.length)updateMeter()
 }
 if(live&&auto&&[9,10,23].includes(id)&&now-lastValid>300)show(22)
 paintLink()
}
