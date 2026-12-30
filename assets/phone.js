const tools=$('#tools')
let tapSkip=localStorage.tapSkip!=='0'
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
 deviceTab(tab)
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
  renderDevice(box)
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
function preview(){const n=+$('#scene').value;tools.close();deviceTab(-1);jump(n)}
function playHere(){
 const n=+$('#scene').value
 if([16,17,18,20,21,22].includes(n)){report('此页仅供预览 · Preview only');return}
 startAt(n)
}
function startAt(n){
 tools.close();deviceTab(-1);jump(1)
 if(live&&n===10)n=9
 if([1,15].includes(n)){if(n===15)jump(n);return}
 auto=true;quiet=n>=8;completed=n>=11&&n<=14?3:0
 if(n<12)atmosphere()
 show(n,true)
}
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
function backPressed(){if(tools.open)tools.close();else if(id===1&&!auto)window.Host?.leave();else if(id===18)soundDone();else jump(1)}
let resumeAmbience=false
function leaveScreen(){
 suspendDevice()
 $('session-review')?.pause()
 cancel()
 resumeAmbience=(id===1||id===18)&&!!bg&&!bg.paused
 if(auto||id===18)jump(1)
 else bg?.pause()
}
function returnToScreen(){
 resumeDevice()
 if(resumeAmbience&&id===1)atmosphere()
 resumeAmbience=false
}
tools.addEventListener('close',()=>{if(!tools.open)deviceTab(-1)})
if(window.Host?.hasLAN&&!canLink()&&(waveform||mirror))permissionDenied()
amb=modes.includes(localStorage.sound)?localStorage.sound:'none';jump(1)
