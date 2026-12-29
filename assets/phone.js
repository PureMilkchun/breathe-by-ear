const tools=$('#tools')
let live=false,connected=false,changed=0,previous=null,disconnectAt=0
let mirror=localStorage.mirror==='1',waveform=localStorage.waveform==='1',tapSkip=localStorage.tapSkip!=='0'
const addr=()=>localStorage.address||'192.168.4.1'
const labels=['Home','Hold','Question','Listen','Follow up','Answer','Reflect','Position','Inhale','Exhale','Settle','Lift','Playback','Rest','Summary','Device','Privacy','Sound','Silence','Thinking','Pause','Reconnect','No signal','Quiet end']
const cn='首页 捧稳 发问 倾听 追问 补充 回应 吹口 吸气 轻吹 收尾 贴耳 回听 静息 练后回顾 设备 隐私 环境声 沉默 停顿 暂停 重连 无信号 安静结束'.split(' ')
const report=s=>{if($('#status'))$('#status').textContent=s}
function language(){stop();localStorage.lang=zh?'en':'zh';location.reload()}
function theme(k){if(k!==design){stop();localStorage.look=k;location.reload()}}
const option=(text,action,on=false)=>'<button class="'+(on?'active':'')+'" onclick="'+action+'">'+text+'</button>'
const bi=(c,e)=>c+'<small>'+e+'</small>'
const flag=(label,action,checked)=>'<label class="split"><input type="checkbox" '+(checked?'checked':'')+' onchange="'+action+'">'+label+'</label>'
function tempoRow(n){
 return '<div class="number"><strong>'+(n===9?'吸气 Inhale':'吹气 Exhale')+'</strong><div>'+option('−','changeTime('+n+',-1)')+'<output id="s'+n+'">'+durations[n]+'s</output>'+option('+','changeTime('+n+',1)')+'</div></div>'
}
function changeTime(n,d){
 const value=Math.max(2,Math.min(30,durations[n]+d))
 durations[n]=value;localStorage[n===9?'inhale':'exhale']=value;$('#s'+n).textContent=value+'s'
}
function panel(tab=0){
 $('session-review')?.pause()
 cancel();if(!tools.open)tools.showModal()
 tools.innerHTML='<button id="close" onclick="tools.close()">×</button><h2>调试 · Rehearsal</h2><p>Breathe by Ear　'+(window.Host?.version()||'preview')+'</p>'+
 '<section class="tabbar">'+['演示|Demo','联动|Device','设置|Settings'].map((s,i)=>option(bi(...s.split('|')),'panel('+i+')',i===tab)).join('')+'</section>'+
 '<div id="inside"></div><p id="status" role="status"></p>'
 const box=$('#inside')
 if(tab===0){
  box.innerHTML='<p>单击跳过当前一步 · Tap once to skip</p><section>'+option(bi('开启','On'),'setSkip(true)',tapSkip)+option(bi('关闭','Off'),'setSkip(false)',!tapSkip)+'</section>'+
  '<p>每段 2–30 秒，下段生效 · Applies next phase</p><div class="tempo">'+tempoRow(9)+tempoRow(10)+'</div>'+
  '<p>开始播放 · Play from</p><section>'+[1,3,9,12].map((n,i)=>option(bi(['首页','对话','呼吸','回听'][i],['Home','Talk','Breathe','Listen'][i]),'startAt('+n+')')).join('')+'</section>'+
  '<p>指定画面 · Jump to screen</p><select id="scene">'+labels.map((l,i)=>'<option value="'+(i+1)+'" '+(i+1===id?'selected':'')+'>'+pad(i+1)+'　'+cn[i]+' · '+l+'</option>').join('')+'</select>'+
  '<section>'+option(bi('停在此页','Preview'),'preview()')+option(bi('从此页播放','Play here'),'playHere()',true)+'</section>'
  report(live?'传感实验 · Sensor test':'演示按设定时长推进 · Timed demo')
 }else if(tab===1){
  box.innerHTML='<p>节奏来源 · Breath timing</p><section>'+option(bi('定时演示','Timed demo'),'source(false)',!live)+option(bi('传感实验','Sensor test'),'source(true)',live)+'</section>'+
  '<p>灯光接收端 · Light receiver IP</p><section><input id="ip" aria-label="Light IP" inputmode="decimal">'+option(bi('保存','Save'),'saveIP()')+'</section>'+
  flag('同步灯光 · Mirror light (UDP)','setMirror(this.checked)',mirror)+
  '<p>麦克风地址 · Microphone IP</p><section><input id="mic" aria-label="Mic IP" inputmode="decimal">'+option(bi('试连','Test'),'testMic()')+'</section>'+
  flag('显示实测音量 · Show live level','setWave(this.checked)',waveform)+
  '<div class="signal idle">'+bars()+'</div><p id="meter"></p><p>演示时声音只影响波形。<br>In demo mode, audio never controls timing.</p>'
  $('#ip').value=addr();$('#mic').value=micIP()
  updateMeter()
  report(live?'实验模式仅本次有效 · Sensor test lasts until restart':'UDP 端口 47831 · Requires a receiver')
 }else{
  box.innerHTML='<p>界面语言 · Language</p><section>'+option('English',zh?'language()':'',!zh)+option('简体中文',zh?'':'language()',zh)+'</section>'+
  '<p>画面 · Scene</p><section>'+option(bi('松石','Pine & Stone'),"theme('C')",design==='C')+option(bi('初荷','First Lotus'),"theme('E')",design==='E')+'</section>'+
  '<p>切换画面或语言会回到首页。<br>Switching scene or language restarts the demo.</p>'+
  '<button class="confirm" onclick="checkUpdate()">检查更新 · Check for updates</button>'
  report(window.Host?.canSpeak()?'中文离线语音就绪 · Chinese voice ready':'中文使用字幕 · Chinese captions only')
 }
 tools.scrollTop=0
}
function checkUpdate(){report('检查版本 · Checking GitHub…');window.Host?.update(zh)}
function setSkip(v){tapSkip=v;localStorage.tapSkip=+v;panel(0)}
function preview(){const n=+$('#scene').value;tools.close();jump(n)}
function playHere(){
 const n=+$('#scene').value
 if([16,17,18,20,21,22].includes(n)){report('此页仅供预览 · Preview only');return}
 startAt(n)
}
function startAt(n){
 tools.close();jump(1)
 if([1,15].includes(n)){if(n===15)jump(n);return}
 auto=true;quiet=n>=8;completed=n>=11&&n<=14?3:0
 if(n<12)atmosphere()
 show(n,true)
}
function validIP(a){
 const parts=a.split('.').map(Number)
 if(/^\d{1,3}(\.\d{1,3}){3}$/.test(a)&&parts.every(x=>x<=255)&&(parts[0]===10||parts[0]===192&&parts[1]===168||parts[0]===172&&parts[1]>=16&&parts[1]<=31))return parts.join('.')
 report('请输入局域网 IPv4 · Private IPv4 required')
}
function saveIP(){
 const a=validIP($('#ip').value.trim());if(!a)return false
 endMirror();localStorage.address=a;report('地址已保存 · Address saved');return true
}
const micIP=()=>localStorage.micIP||'192.168.4.1'
function saveMic(){
 const a=validIP($('#mic').value.trim());if(!a)return false
 localStorage.micIP=a;return true
}
function testMic(){
 if(!saveMic())return
 if(connected){report('请先返回首页 · Return home first');return}
 report('正在试连 · Connecting…');window.Host?.probe(micIP())
}
function source(v){
 if(v&&!saveMic())return
 jump(1);live=v;panel(1);if(v)testMic()
}
function setMirror(v){
 if(v&&!saveIP()){$('#inside input[type=checkbox]').checked=false;return}
 mirror=v;localStorage.mirror=+v
 if(v)window.Host?.enableLAN();else endMirror()
 report(v?'已启用发送，接收端另行确认 · UDP enabled, check receiver':'同步已关闭 · Sync off')
}
function setWave(v){
 if(v&&!saveMic()){panel(1);report('请输入局域网 IPv4 · Private IPv4 required');return}
 waveform=v;localStorage.waveform=+v
 if(v)window.Host?.enableLAN()
 if(auto&&[8,9,10].includes(id)){disconnectMic();syncDevice(id)}
 updateMeter()
}
function permissionDenied(){
 mirror=waveform=live=false;localStorage.mirror=localStorage.waveform='0'
 disconnect();jump(1);panel(1);report('未获得局域网权限，已切回定时演示 · LAN denied, timed demo restored')
}
let sent=0,emitting=false
function sendPhase(out,dt,span,power){
 if(!mirror||!auto||![9,10].includes(id))return
 const now=performance.now()
 if(sent&&now-sent<80)return
 sent=now;emitting=true
 window.Host?.phase(addr(),out?2:1,round,Math.round(span*1000),Math.round(Math.min(span,dt)*1000),Math.round(1000*power))
}
function endMirror(){
 if(emitting)window.Host?.phase(addr(),0,0,0,0,0)
 sent=0;emitting=false
}
const bars=()=>'<i></i>'.repeat(32)
let levels=[],signalAt=-10000
function updateMeter(){
 const fresh=performance.now()-signalAt<900
 document.querySelectorAll('.signal').forEach(el=>{
  el.classList.toggle('idle',!fresh)
  Array.from(el.children).forEach((bar,i)=>bar.style.height=(3+(fresh?(levels[i]||0)*46:0))+'px')
 })
 if($('#meter'))$('#meter').textContent=fresh?'实测音量 · Live level':'暂无音量数据 · No live samples'
}
setInterval(()=>{if(levels.length&&performance.now()-signalAt>900){levels=[];updateMeter()}},500)
function disconnectMic(){
 if(connected)window.Host?.watch('')
 connected=false;previous=null;disconnectAt=0;changed=0;levels=[];signalAt=-10000
}
function disconnect(){endMirror();disconnectMic()}
function syncDevice(n){
 if(![9,10].includes(n))endMirror()
 if(![8,9,10,22,23].includes(n)||!(live||waveform)){disconnectMic();return}
 if(waveform&&[9,10].includes(n)&&!$('#ui .signal')){
  $('#ui').insertAdjacentHTML('beforeend','<div class="signal idle">'+bars()+'</div>');updateMeter()
 }
 if(!connected){connected=true;window.Host?.watch(micIP())}
}
function reading(ok,active,valid,samples=[]){
 if(!connected||!auto)return
 const t=performance.now()
 if(ok&&samples.length){
  levels=levels.concat(samples.map(x=>Math.min(1,Math.max(0,(x+850)/750)))).slice(-32);signalAt=t;updateMeter()
 }
 if(!live)return
 if(!ok||!valid){
  previous=null;disconnectAt||=t
  if(t-disconnectAt>2600&&id!==22){restore=id;show(22)}
  return
 }
 disconnectAt=0
 if(id===22){show(restore===8?8:9);previous=null}
 if(previous!==active){previous=active;changed=t;return}
 if(t-changed<(active?95:260))return
 if(active&&[8,9,23].includes(id))show(10)
 else if(!active&&id===10)finishBreath()
}
function probeResult(ok){report(ok?'设备已响应 · Device ready':'未收到有效数据 · Check IP, Wi-Fi and firmware')}
function fit(){let s=$('#screen');s.style.setProperty('--sx',s.clientWidth/390);s.style.setProperty('--sy',s.clientHeight/844)}
new ResizeObserver(fit).observe($('#screen'));fit()
let press,gesture,lastTap=-1000
function cancel(){clearTimeout(press);gesture=null}
addEventListener('pointerdown',e=>{
 cancel();if(tools.open||!e.isPrimary||e.button!==0||e.target.closest('button,input,select'))return
 const x=e.clientX,y=e.clientY
 gesture={x,y,t:performance.now(),token:run}
 if(Math.abs(x/innerWidth-.5)<.26&&y/innerHeight<.16)press=setTimeout(()=>{cancel();panel()},1200)
})
addEventListener('pointermove',e=>{if(gesture&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>16)cancel()})
addEventListener('pointerup',e=>{
 const g=gesture;cancel()
 if(!g||tools.open||!auto||!tapSkip||g.token!==run||live&&[9,10,22].includes(id))return
 const now=performance.now()
 if(now-g.t>420||now-lastTap<260)return
 lastTap=now;advance(id)
})
for(const event of ['pointercancel','blur'])addEventListener(event,cancel)
document.addEventListener('contextmenu',e=>{if(!tools.open)e.preventDefault()})
function backPressed(){if(tools.open)tools.close();else if(id===1)window.Host?.leave();else if(id===18)soundDone();else jump(1)}
let resumeAmbience=false
function leaveScreen(){
 $('session-review')?.pause()
 cancel()
 resumeAmbience=(id===1||id===18)&&!!bg&&!bg.paused
 if(auto||id===18)jump(1)
 else bg?.pause()
}
function returnToScreen(){
 if(resumeAmbience&&id===1)atmosphere()
 resumeAmbience=false
}
amb=modes.includes(localStorage.sound)?localStorage.sound:'none';jump(1)
