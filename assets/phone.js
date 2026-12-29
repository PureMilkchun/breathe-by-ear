const tr=(en,cn)=>zh?cn:en
const tools=$('#tools')
let live=localStorage.input==='device',connected=false,changed=0,previous=null,disconnectAt=0
const addr=()=>localStorage.address||'192.168.4.1'
const labels=['Home','Hold','Question','Listen','Follow up','Answer','Reflect','Position','Inhale','Exhale','Settle','Lift','Playback','Rest','Replay','Device','Privacy','Sound','Silence','Thinking','Pause','Reconnect','No signal','Quiet end']
const report=s=>{if($('#status'))$('#status').textContent=s}
function language(){localStorage.lang=zh?'en':'zh';location.reload()}
function theme(k){if(k!==design){localStorage.look=k;location.reload()}}
function selectSource(use){
 const a=$('#ip').value.trim()
 const parts=a.split('.').map(Number)
 if(use&&(!/^\d{1,3}(\.\d{1,3}){3}$/.test(a)||parts.some(x=>x>255)||!(parts[0]===10||parts[0]===192&&parts[1]===168||parts[0]===172&&parts[1]>=16&&parts[1]<=31))){
 report(tr('Enter a private IPv4 address.','请填写局域网 IPv4 地址。'));return}
 if(use)localStorage.address=parts.join('.')
 jump(1);live=use;localStorage.input=use?'device':'script';panel()
 if(use){report(tr('Checking device…','正在检查设备…'));window.Host?.probe(addr())}
}
function panel(){
 if(!tools.open)tools.showModal()
 const option=(text,action,on)=>'<button class="'+(on?'active':'')+'" onclick="'+action+'">'+text+'</button>'
 tools.innerHTML='<button id="close" onclick="tools.close()">×</button><h2>'+tr('Rehearsal','演示调试')+'</h2><p>Breathe by Ear · '+(window.Host?.version()||'preview')+'</p>'+
 '<section>'+option('English',zh?'language()':'',!zh)+option('简体中文',zh?'':'language()',zh)+'</section><p>'+tr('Scene · changing language or scene restarts the demo','画面 · 切换语言或画面会回到首页')+'</p><section>'+
 option(tr('Pine & Stone','松石'),"theme('C')",design==='C')+option(tr('First Lotus','初荷'),"theme('E')",design==='E')+'</section>'+
 '<p>'+tr('Breath input · other stages are scripted','呼吸输入 · 其他环节均按脚本演示')+'</p><section>'+option(tr('Script','自动演示'),'selectSource(false)',!live)+option(tr('Xun Wi-Fi','陶埙 Wi-Fi'),'selectSource(true)',live)+'</section>'+
 '<section><input inputmode="decimal" id="ip" aria-label="IP"><button onclick="selectSource(true)">'+tr('Connect','连接')+'</button></section>'+
 '<p>'+tr('Preview a screen · stops autoplay','单屏预览 · 暂停自动播放')+'</p><select onchange="jump(+this.value);tools.close()">'+labels.map((l,i)=>'<option value="'+(i+1)+'" '+(i+1===id?'selected':'')+'>'+pad(i+1)+'　'+(zh?'首页 捧稳 发问 倾听 追问 补充 回应 吹口 吸气 轻吹 收尾 贴耳 回听 静息 重听 设备 隐私 环境声 沉默 停顿 暂停 重连 无信号 安静结束'.split(' ')[i]:l)+'</option>').join('')+'</select>'+
 '<p>'+tr('Start from here','从这里开始演示')+'</p><section>'+option(tr('Home','首页'),'startAt(1)')+option(tr('Breathing','呼吸'),'startAt(8)')+option(tr('Listen','回听'),'startAt(12)')+'</section>'+
 '<p id="status" role="status"></p><button id="update" class="confirm" onclick="checkUpdate()">'+tr('Check for updates','检查更新')+'</button>'
 $('#ip').value=addr()
 report((zh?(window.Host?.canSpeak()?'中文引导使用系统离线语音。':'缺少中文离线语音，保留字幕。'):'Offline demo · no microphone access.')+(live?' '+addr():''))
}
function checkUpdate(){report(tr('Checking GitHub…','正在检查 GitHub…'));window.Host?.update(zh)}
function startAt(n){
 tools.close();jump(1)
 if(n!==1){auto=true;quiet=true;if(n===8)atmosphere();show(n)}
}
function disconnect(){if(connected)window.Host?.watch('');connected=false;previous=null;disconnectAt=0;changed=0}
function syncDevice(n){
 if(!live||![8,9,10,22,23].includes(n)){disconnect();return}
 if(!connected){connected=true;window.Host?.watch(addr())}
}
// Only transitions from valid, sustained device readings can complete a breath.
function reading(ok,active,valid){
 if(!connected||!live||!auto)return
 const t=performance.now()
 if(!ok||!valid){
  previous=null
  disconnectAt||=t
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
function probeResult(ok){
 report(ok?tr('Device responded. Start a session.','设备已响应，可以开始。'):tr('No valid response. Check Wi-Fi, permission, IP and firmware.','未收到有效数据，请检查网络、权限、地址和固件。'))
}
function fit(){let s=$('#screen');s.style.setProperty('--sx',s.clientWidth/390);s.style.setProperty('--sy',s.clientHeight/844)}
new ResizeObserver(fit).observe($('#screen'));fit()
let press,x0,y0
function cancel(){clearTimeout(press)}
addEventListener('pointerdown',e=>{
 cancel();if(tools.open||Math.abs(e.clientX/innerWidth-.5)>.26||e.clientY/innerHeight>.16)return
 x0=e.clientX;y0=e.clientY;press=setTimeout(panel,1200)
})
addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x0,e.clientY-y0)>18)cancel()})
for(const event of ['pointerup','pointercancel','blur'])addEventListener(event,cancel)
document.addEventListener('contextmenu',e=>{if(!tools.open)e.preventDefault()})
function backPressed(){if(tools.open)tools.close();else if(id===1)window.Host?.leave();else jump(1)}
function leaveScreen(){cancel();if(auto||id===18)jump(1)}
amb=modes.includes(localStorage.sound)?localStorage.sound:'none';jump(1)

