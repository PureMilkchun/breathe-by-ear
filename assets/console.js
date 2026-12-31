// A hidden, full viewport control room. The normal experience stays touch-free.
const tools=$('#tools')
Object.defineProperty(tools,'open',{get:()=>!tools.hidden})
tools.close=()=>dismiss(true)
let tapSkip=localStorage.tapSkip!=='0'
const labels=['Home','Hold','Question','Listen','Follow up','Answer','Reflect','Position','Inhale','Exhale','Settle','Lift','Playback','Rest','Summary','Device','Privacy','Sound','Silence','Thinking','Pause','Reconnect','No signal','Quiet end']
const cn='首页 捧稳 发问 倾听 追问 补充 回应 吹口 吸气 轻吹 收尾 贴耳 回听 静息 练后回顾 设备 隐私 环境声 沉默 停顿 暂停 重连 无信号 安静结束'.split(' ')
const navItems=[
 [0,'流程','Flow','M5 5h14v14H5z M10 9l5 3-5 3z'],
 [3,'节奏','Timing','M9 3h6 M12 7v5l3 2 M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0'],
 [1,'硬件','Hardware','M6 7l11 10-5 4V3l5 4L6 17'],
 [4,'手机音','Phone','M3 10v4m4.5-8v12M12 3v18m4.5-14v10M21 9v6'],
 [2,'设置','Settings','M3 6h5m4 0h9M3 12h10m4 0h4M3 18h4m4 0h10M8 4v4h4V4zM13 10v4h4v-4zM7 16v4h4v-4z']
]
let currentTab=-1,selected=1,chosenRound=1,position=0,clip=null,reportTimer=0
let lastUpdate='',offered='',viewScroll={},confirmKey='',confirmTimer=0
const bi=(c,e)=>c+'<small>'+e+'</small>'
const duo=(c,e)=>c+' <em>'+e+'</em>'
const option=(text,action,on=false,attr='')=>`<button class="${on?'active':''}" onclick="${action}" ${attr}>${text}</button>`
const seg=(...buttons)=>'<div class="choices">'+buttons.join('')+'</div>'
const flag=(name,action,checked,key='')=>`<label class="split"><span>${name}</span><input type="checkbox" role="switch" ${key?'id="'+key+'"':''} ${checked?'checked':''} onchange="${action}"></label>`
const sw=(key,c,e)=>flag(duo(c,e),`alter('${key}',this.checked)`,tune[key],'sw-'+key)
const head=(c,e,action='')=>`<div class="cap"><strong>${duo(c,e)}</strong>${action}</div>`
const help=(c,e='')=>`<p class="help">${c}${e?'<small>'+e+'</small>':''}</p>`
const boxOf=(...rows)=>`<div class="paper">${rows.join('')}</div>`
const resetArea=area=>option('还原 · Reset',`resetGroup('${area}')`,false,'data-reset="'+area+'"')
const sourceWord=()=>manual?'按住 · Hold':'定时 · Timed'
function report(s){
 lastUpdate=s
 if(tools.open)notifyConsole(s,true)
}
function notifyConsole(s,update=false){
 if(!tools.open)return
 if(update){lastUpdate=s;if(currentTab===2){textAt('#updateState',s);return}}
 clearTimeout(reportTimer)
 textAt('#status',s)
 if(s)reportTimer=setTimeout(()=>textAt('#status',''),3800)
}
function updateReady(version){
 if(typeof version!=='string'||!/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version))return
 offered=version
 report('可更新至 · Available  v'+version)
 drawOffer()
}
function drawOffer(){
 const box=$('#updateOffer')
 if(!box)return
 box.hidden=!offered
 box.innerHTML=offered?help('从 GitHub 下载，校验后打开系统安装器。','Download, verify and open the Android installer.')+
  seg(option(bi('稍后','Later'),'answerUpdate(false)'),option(bi('下载并安装','Download'),'answerUpdate(true)',true,'id="downloadApp"')):''
}
function answerUpdate(accept){
 if(!tools.open||currentTab!==2||!offered)return
 const v=offered
 offered='';drawOffer();report(accept?'正在下载并验证 · Verifying…':'')
 window.Host?.answerUpdate?.(v,accept)
}
function checkUpdate(){
 offered='';drawOffer()
 lastUpdate='检查版本 · Checking GitHub…'
 textAt('#updateState',lastUpdate)
 if(window.Host?.update)window.Host.update(zh)
 else textAt('#updateState','请在安卓 App 内检查 · Open the Android app')
}
function panel(tab=1){
 if(shots.active){shots.exit();return}
 if(currentTab===5)shots.closeList()
 if(bench.take){bench.endTake(false);return}
 const opening=!tools.open
 if(opening){
  cancel();holdPlayer()
  selected=holdMark.page;chosenRound=isTraining(selected)?bound(holdMark.stageRound,1,tune.rounds):1
  position=holdMark.total?bound(holdMark.elapsed/holdMark.total,0,.999):0
  tools.hidden=false;$('#screen').inert=true;updateWatch()
  viewScroll={}
 }else if($('#inside'))viewScroll[currentTab]=$('#inside').scrollTop
 closeConfirm();stopAudition()
 if(tab!==1||currentTab!==1)deviceTab(tab)
 if(currentTab===tab&&tab===1)bench.cancel(false)
 currentTab=tab
 tools.className=design==='E'?'mist':'pine'
 const version=window.Host?.version?.()||'preview'
 tools.dataset.release=version
 if(tab===1){bench.open(opening);return}
 if(tab===5){panelOpen=true;shots.open();return}
 tools.innerHTML=`<div class="consoleTop"><div class="rail">
  <button id="close" aria-label="返回 · Return" onclick="tools.close()">${back}</button>
  <div><strong>拍摄设置 <em>App</em></strong><span id="consoleState"></span></div>
  <div class="consoleVersion"><i id="linkDot"></i><span id="versionHint">${version}</span><button id="returnShow" onclick="tools.close()">${bi('继续','Resume')}</button></div>
 </div></div>
 <div id="inside" tabindex="-1"></div><div id="playRow" hidden></div>
 <div class="dock" role="navigation" aria-label="调试页 · Tabs">${navItems.map(([key,c,e,path])=>`<button data-tab="${key}" aria-current="${tab===key?'page':'false'}" onclick="panel(${key})">${svg(24,24,'<path d="'+path+'"/>')}${bi(c,e)}</button>`).join('')}</div>
 <div id="status" role="status"></div>`
 const box=$('#inside')
 if(tab===0)renderFlow(box)
 if(tab===2)renderSettings(box)
 if(tab===3){
  renderTiming(box)
  tools.querySelectorAll('[data-caption]').forEach(el=>el.value=customLine(+el.dataset.caption))
 }
 if(tab===4)renderAudio(box)
 updateTop()
 addShortcuts(tab)
 box.scrollTop=viewScroll[tab]||0
}
function updateTop(){
 if(currentTab===5){shots.paint();return}
 if(currentTab===1)return
 if(!tools.open||!holdMark)return
 textAt('#consoleState',pad(holdMark.page)+' '+cn[holdMark.page-1]+' · '+(holdMark.playing?'已暂停  Paused':'预览  Preview'))
 const ret=$('#returnShow')
 if(ret)ret.hidden=!holdMark.playing
 textAt('#versionHint',holdMark.playing?'':tools.dataset.release)
 const d=$('#linkDot')
 if(d){d.dataset.state=fresh()?'on':watched?'wait':'off';d.title=linkNames[response]||''}
}
function dismiss(resume){
 if(currentTab===5)shots.closeList()
 if(!tools.open)return
 if(tools.contains(document.activeElement))document.activeElement.blur()
 cancel();stopAudition();deviceTab(-1);closeConfirm()
 currentTab=-1;tools.hidden=true;tools.replaceChildren()
 $('#screen').inert=false
 if(resume)resumePlayer()
 else holdMark=null
 updateWatch()
}
function alter(k,v){
 writeSetting(k,v)
 if(holdMark&&/^(shape|size|drift|glow|show|t\d|rounds|display|hrv|xunOn|replay|voiceOn|narration)/.test(k))holdMark.changed=true
 if(k==='rounds'){
  chosenRound=Math.min(chosenRound,tune.rounds)
  if(holdMark)holdMark.stageRound=Math.min(holdMark.stageRound,tune.rounds)
 }
 if(k.startsWith('show')||k==='shape')reflectStyle()
 if(clip)levelAudition()
 if((k==='voiceOn'&&!tune.voiceOn&&(clips.includes(activeClip)||['welcome','quiet'].includes(activeClip)))||(k==='xunOn'&&!tune.xunOn&&activeClip==='xun'))stopAudition()
 updateField(k)
 updateTotals()
}
function numeric(k,c,e,unit='',slider=true){
 const [,min,max,stepSize]=limits[k],title=c+' '+e
 return `<div class="param" data-key="${k}">
 <div class="paramHead"><label for="v_${k}">${bi(c,e)}</label><div class="adjust">
 <button aria-label="${c} 减少 · Decrease" onclick="nudge('${k}',-1)">−</button>
 <div><input id="v_${k}" type="number" aria-label="${title}" inputmode="${min<0?'text':stepSize===1?'numeric':'decimal'}" min="${min}" max="${max}" step="${stepSize}" value="${tune[k]}" onchange="alter('${k}',this.value)" onkeydown="if(event.key==='Enter')this.blur()"><span>${unit}</span></div>
 <button aria-label="${c} 增加 · Increase" onclick="nudge('${k}',1)">+</button></div></div>
 ${slider?`<input type="range" id="r_${k}" aria-label="${title}" value="${tune[k]}" min="${min}" max="${max}" step="${stepSize}" oninput="alter('${k}',this.value)">`:''}</div>`
}
function nudge(k,d){alter(k,tune[k]+d*limits[k][3])}
function updateField(k){
 const v=$('#v_'+k),r=$('#r_'+k)
 if(v)v.value=tune[k]
 if(r)r.value=tune[k]
}
function updateTotals(){
 textAt('#durationAll',clockText((durations[9]+durations[10])*tune.rounds))
 textAt('#reviewRate',+(60*tune.displayCount/tune.displayTime).toFixed(1)+' / min')
 textAt('#reviewLength',clockText(tune.displayTime))
}
function setSkip(value){tapSkip=value;localStorage.tapSkip=+value}
const actionGroup=(keys,title,en)=>head(title,en)+`<div class="stageGrid">${keys.map(n=>`<button data-scene="${n}" aria-pressed="${selected===n}" onclick="pickScene(${n})"><span>${pad(n)}</span><div>${bi(cn[n-1],labels[n-1])}</div></button>`).join('')}</div>`
function renderFlow(box){
 box.innerHTML='<button class="shotFromFlow" onclick="panel(5)">现场拍摄 · Shots　01 – 18　›</button>'+`<div class="now" id="nowScreen"></div>`+
  seg(option(bi('先聊一会','Check in'),'quickStart(false)'),option(bi('直接呼吸','Just breathe'),'quickStart(true)'),option(bi('循环练习','Loop breaths'),"startAt(9,'cycle',0)",false,'id="repeatSet"'))+
  flag(duo('单击跳过','Tap to skip'),'setSkip(this.checked)',tapSkip,'tapSkip')+
  flag(duo('按住画面模拟吹气','Hold to blow'),"source(this.checked?'finger':false);refreshSelection()",manual,'holdMode')+
  (holdMark.playing&&isTraining(holdMark.page)?option(duo('本轮后收尾','Finish this round'),'wrapUp()',false,'id="finishRound"'):'')+
  actionGroup([1,2,3,4,5,6,7,8],'准备和对话','Check-in')+
  actionGroup([9,10,11,12,13,14,15],'呼吸与回听','Practice')+
  actionGroup([16,17,18,19,20,21,22,23,24],'选项与分支','Other scenes')
 refreshSelection()
}
function pickScene(n){
 if(n!==selected){selected=n;position=n===holdMark.page&&holdMark.total?bound(holdMark.elapsed/holdMark.total,0,.999):0}
 refreshSelection()
}
function refreshSelection(){
 const n=selected,len=totalTime(n),training=isTraining(n),touch=manual
 const pct=position*100
 const timeSeek=len?`<div class="seek"><input id="seek" aria-label="阶段位置 · Seek" type="range" min="0" max="99.9" step=".1" value="${pct}" oninput="scrub(this.value)"><span id="seekValue">${(position*len).toFixed(1)} / ${+len.toFixed(2)} s</span></div>`:''
 $('#nowScreen').innerHTML=`<div class="nowTitle"><div>${duo('当前选择','Selected')}</div><span>${sourceWord()}</span></div><div class="nowName">
 <button aria-label="上一屏 · Previous" onclick="pickScene(${n===1?24:n-1})">${back}</button><b>${pad(n)}　${cn[n-1]} <em>${labels[n-1]}</em></b>
 <button aria-label="下一屏 · Next" onclick="pickScene(${n===24?1:n+1})">${more}</button></div>${timeSeek}
 ${training?`<div class="roundPick"><span>起始轮 · First round</span><button onclick="setRound(-1)">−</button><b id="roundPick">${chosenRound} / ${tune.rounds}</b><button onclick="setRound(1)">+</button></div>`:''}</div>`
 const row=$('#playRow');row.hidden=false
 const canLoop=len&&(!touch||![9,10,22,23].includes(n))
 row.innerHTML=`<div class="actionTitle"><span>${pad(n)} · ${cn[n-1]}　${labels[n-1]}</span><button onclick="$('#inside').scrollTop=0">定位 · Seek ↑</button></div>`+
 seg(option(bi('停在此屏','Still'),'preview()',false,'id="preview"'),
 option(bi('单屏循环','Repeat'),"startAt(selected,'single')",false,'id="repeat" '+(canLoop?'':'disabled')),
 option(bi(free(n)?'打开画面':'从此播放',free(n)?'Open':'Play here'),'playHere()',true,'id="playHere"'))
 for(const key of tools.querySelectorAll('[data-scene]'))key.setAttribute('aria-pressed',+key.dataset.scene===n)
}
function setRound(d){
 chosenRound=bound(chosenRound+d,1,tune.rounds)
 textAt('#roundPick',chosenRound+' / '+tune.rounds)
 if(holdMark&&selected===holdMark.page)holdMark.stageRound=chosenRound
}
function scrub(v){
 position=+v/100
 $('#seek').value=v
 textAt('#seekValue',(position*totalTime(selected)).toFixed(1)+' / '+(+totalTime(selected).toFixed(2))+' s')
 if(selected===holdMark.page){holdMark.changed=true;holdMark.elapsed=position*holdMark.total}
}
function quickStart(direct){dismiss(false);begin(direct)}
function preview(){
 const n=selected,at=position*totalTime(n)
 dismiss(false);jump(n,at,chosenRound)
}
function playHere(){startAt(selected,'flow',position)}
function startAt(n,mode='flow',at=0){
 const r=isTraining(n)?chosenRound:1
 dismiss(false);stop()
 if(free(n)){jump(n);return}
 if(manual&&n===10)n=9
 if(manual&&isTraining(n))at=0
 auto=true;quiet=n>=8;finishSoon=false;loopMode=mode
 round=bound(r,1,tune.rounds)
 completed=n>=11&&n<=14?tune.rounds:n>=9?round-1:0
 if(n<13||[19,20,23].includes(n))atmosphere()
 show(n,true,at*totalTime(n))
}

const groups={
 times:['rounds','thought5','thought7','typing','typeOn',...Object.keys(stageDefaults).map(n=>'t'+n)],
 motion:['showMonitor','shape','glow','drift','size','showClock','showCue','showBrand','showRound','showQuote','showBars','showGesture'],
 audio:['voiceOn','xunOn','ambient','narration','replay','languageCue','speed'],
 review:['displayCount','displayTime','hrvFirst','hrvLast'],
 lamp:['floor','ceiling','gamma']
}
function resetGroup(groupName){
 if(groupName==='audio')stopAudition()
 if(groupName==='lamp')stopTest()
 for(const k of groups[groupName])alter(k,k in switches?switches[k]:limits[k][0])
 panel(currentTab)
 notifyConsole('本组已还原 · Section reset')
}
function timingPreset(a,b,r){
 for(const [key,val] of [['t9',a],['t10',b],['rounds',r]])alter(key,val)
 chosenRound=1;panel(3)
}
function stageRows(list){return list.map(n=>numeric('t'+n,pad(n)+'　'+cn[n-1],labels[n-1],'s',false)).join('')}
function renderTiming(box){
 box.innerHTML=`<div class="statband"><div>${bi('练习总长','Breathing time')}</div><b id="durationAll"></b></div>`+
 seg(option(bi('走位','2 + 3 s × 1'),'timingPreset(2,3,1)'),option(bi('短版','4 + 6 s × 3'),'timingPreset(4,6,3)'),option(bi('原版','8 + 12 s × 3'),'timingPreset(8,12,3)'))+
 head('呼吸节奏','Breathing',resetArea('times'))+
 boxOf(numeric('rounds','练习轮数','Rounds','',false),numeric('t9','吸气','Inhale','s'),numeric('t10','吹气','Exhale','s'))+
 help('点数字直接输入，或用加减微调。时间按秒计。','Tap any number to edit. Times are in seconds.')+
 head('对话动画','Conversation')+
 boxOf(sw('typeOn','逐字显示','Typewriter'),numeric('thought5','追问前思考','Before follow-up','s'),numeric('thought7','回应前思考','Before reply','s'),numeric('typing','打字速度','Type speed','%'))+
 help('思考时间另计。缩短画面可能会截断语音。','Thinking adds time. Short scenes can cut off a cue.')+
 transcriptRows()+head('开场与对话','Opening')+boxOf(stageRows([2,3,4,5,6,7,8]))+
 head('收尾与回听','Playback')+boxOf(stageRows([11,12,13,14]))+
 head('分支画面','Other scenes')+boxOf(stageRows([19,20,21,22,23,24]))+
 help('首页、回顾和选项页等你操作。呼吸由手机计时。','Interactive pages wait for you. The phone keeps time.')
 updateTotals()
}
function language(value=!zh){
 if(zh===value)return
 zh=value;localStorage.lang=zh?'zh':'en'
 label=zh?['关闭','雨声','海浪']:['Off','Rain','Ocean']
 document.documentElement.lang=zh?'zh-CN':'en'
 if(tools.open){holdMark.changed=true;panel(2)}else draw()
}
function setTheme(k){
 if(k===design)return
 design=k;localStorage.look=k;lastBg=''
 if(tools.open){holdMark.changed=true;panel(2)}else draw()
}
function decide(k,v){
 alter(k,v)
 panel(currentTab)
}
function selectOptions(key,choices){
 return seg(...choices.map(([c,e],i)=>option(bi(c,e),`decide('${key}',${i})`,tune[key]===i,`data-pick="${key}${i}"`)))
}
function renderSettings(box){
 const thumb=(key,name,eng)=>option(bi(name,eng),`setTheme('${key}')`,design===key,`data-theme="${key}" style="--photo:url('${files[key+'1']}')"`)
 box.innerHTML=`<div class="updateCard"><div><strong>Breathe by Ear</strong><small>Android · ${window.Host?.version?.()||'preview'}</small></div>${option(bi('检查更新','Update'),'checkUpdate()',true,'id="updateApp"')}</div><div role="status" id="updateState"></div><div id="updateOffer" hidden></div>`+
 head('界面语言','Language')+
 seg(option('简体中文','language(true)',zh,'id="toChinese"'),option('English','language(false)',!zh,'id="toEnglish"'))+
 head('画面','Scene')+seg(thumb('C','松石','Pine & Stone'),thumb('E','初荷','First Lotus'))+
 head('呼吸动画','Motion',resetArea('motion'))+
 selectOptions('shape',[['陶埙风纹','Contours'],['风与薄纱','Silk'],['流动细砂','Sand']])+
 boxOf(numeric('size','主体大小','Scale','%'),numeric('glow','背景流光','Glow','%'),numeric('drift','流光速度','Motion','%'))+
 seg(option(bi('看吸气','Inhale'),"startAt(9)"),option(bi('看吹气','Exhale'),"startAt(10)"))+
 head('画面元素','Visibility')+boxOf(
 sw('showMonitor','调试状态条','Live monitor'),sw('showBrand','顶部标识','Brand'),sw('showCue','呼吸提示','Breathing text'),sw('showRound','呼吸轮次','Counter'),
 sw('showClock','呼吸计时','Timer'),sw('showGesture','手势插画','Gestures'),sw('showQuote','对话字幕','Transcript'),sw('showBars','声音波形','Playback waves'))+
 head('回顾示例','Summary sample',resetArea('review'))+
 boxOf(numeric('displayCount','呼吸次数','Breaths','',false),numeric('displayTime','练习时长','Duration','s',false),
 numeric('hrvFirst','开始 HRV','Start','ms',false),numeric('hrvLast','结束 HRV','End','ms',false))+
 `<div class="summaryLine"><b id="reviewLength"></b> · <span id="reviewRate"></span>${option(duo('查看回顾','Preview'),'startAt(15)')}</div>`+
 help('仅用于演示，和设备读数分开。','Sample values only, independent of sensors.')+
 head('拍摄预设','Presets')+boxOf([1,2,3].map(slotRow).join(''))+
 help('仅保存在本机。载入后回到定时模式，保留蓝牙连接。','Saved locally. Loading uses timed mode and keeps BLE connected.')+
 option('全部还原 · Restore defaults',"confirmAction('all',this)",false,'id="resetAll"')
 updateTotals();drawOffer()
 textAt('#updateState',lastUpdate)
}
const slotKey=n=>'console15.slot.'+n
function readSlot(n){
 try{const data=JSON.parse(localStorage.getItem(slotKey(n)));return data&&typeof data.values==='object'&&data.values?data:null}catch{return null}
}
function slotRow(n){
 const d=readSlot(n)
 return `<div class="slot"><div>${bi('预设 '+n,d?(d.look==='E'?'初荷':'松石')+' · '+tidy('t9',d.values.t9)+' + '+tidy('t10',d.values.t10)+' s':'Empty')}</div>${option(bi('保存','Save'),`confirmAction('slot${n}',this)`,false,'data-save="'+n+'"')}${option(bi('载入','Load'),`recall(${n})`,false,'data-load="'+n+'" '+(d?'':'disabled'))}</div>`
}
function closeConfirm(){
 clearTimeout(confirmTimer);confirmKey=''
 const b=$('#tools .confirming')
 if(b){b.innerHTML=b.dataset.prev;b.classList.remove('confirming')}
}
function confirmAction(key,el){
 const n=+key.slice(-1)
 if(confirmKey!==key&&(key==='all'||readSlot(n))){
  closeConfirm();confirmKey=key;el.dataset.prev=el.innerHTML
  el.classList.add('confirming');el.innerHTML=key==='all'?'再点一次全部还原 · Confirm reset':bi('覆盖','Replace')
  confirmTimer=setTimeout(closeConfirm,4500);return
 }
 closeConfirm()
 if(key==='all'){recall(0);return}
 localStorage.setItem(slotKey(n),JSON.stringify({values:tune,look:design,zh,amb,mirror,waveform,tapSkip}))
 panel(2);notifyConsole('已保存预设 '+n+' · Saved')
}
function recall(n){
 const slot=n?readSlot(n):{}
 if(!slot)return
 stopTest();applyPrefs(slot.values);persistTuning()
 manual=false
 design=slot.look==='E'?'E':'C';localStorage.look=design;lastBg=''
 zh=!!slot.zh;localStorage.lang=zh?'zh':'en';document.documentElement.lang=zh?'zh-CN':'en'
 label=zh?['关闭','雨声','海浪']:['Off','Rain','Ocean']
 setSkip(slot.tapSkip!==false);mirror=slot.mirror!==false;waveform=!!slot.waveform
 localStorage.mirror=+mirror;localStorage.waveform=+waveform
 amb=modes.includes(slot.amb)?slot.amb:'none';localStorage.sound=amb
 holdMark.changed=true;holdMark.sound=amb!=='none'
 chosenRound=1;reflectStyle();panel(2)
 notifyConsole(n?'已载入预设 '+n+' · Loaded':'已还原，保留预设 · Reset, presets kept')
}
const clips=['hold','ask','again','reply','aim','in1','out1','in2','out2','in3','out3','rest','ear']
const clipStage=[2,3,5,7,8,9,10,9,10,9,10,11,12]
let activeClip='',clipTimeout=0
function stopAudition(){
 if(clip){clip.pause();clip.onended=null;clip=null}
 if(activeClip)window.Host?.speak('')
 activeClip='';clearTimeout(clipTimeout)
 tools.querySelectorAll('[data-clip]').forEach(b=>b.classList.remove('listening'))
}
function levelAudition(){
 if(!clip)return
 if(['rain','ocean'].includes(activeClip))clip.volume=tune.ambient/100
 else {
  setAudio(clip,activeClip,clipStage[clips.indexOf(activeClip)])
  if(activeClip.startsWith('shot'))clip.playbackRate=1
 }
}
function audition(k){
 const same=activeClip===k
 stopAudition()
 if(same||!tools.open||suspended)return
 const idx=clips.indexOf(k)
 if(((idx>=0||k==='welcome'||k==='quiet'||k.startsWith('shot'))&&(!tune.voiceOn||!tune.narration))||(k==='xun'&&(!tune.xunOn||!tune.replay))||(['rain','ocean'].includes(k)&&!tune.ambient)){
  notifyConsole('此声道已静音 · Channel muted');return
 }
 activeClip=k
 tools.querySelector('[data-clip="'+k+'"]')?.classList.add('listening')
 if(idx>=0&&useChinese()){
  if(!isSystemVoice()){notifyConsole('未找到中文离线语音 · Captions only');stopAudition();return}
  saySystem(clipStage[idx]);clipTimeout=setTimeout(stopAudition,17000);return
 }
 clip=sample(k);levelAudition()
 clip.loop=k==='ocean'||k==='rain'
 clip.onended=stopAudition
 const playing=clip
 clip.play().catch(()=>{if(clip===playing){stopAudition();notifyConsole('无法试听 · Playback failed')}})
}
function audioChoice(k){
 stopAudition();amb=k;localStorage.sound=k;holdMark.sound=k!=='none'
 holdMark.changed=true
 tools.querySelectorAll('[data-sound]').forEach(b=>b.classList.toggle('active',b.dataset.sound===k))
 if(k!=='none')audition(k)
}
function listenBtn(key,c,e){return option(bi(c,e),`audition('${key}')`,false,'data-clip="'+key+'"')}
function renderAudio(box){
 box.innerHTML=help('这里调手机外放。要让陶埙出声，去硬件页。','Phone playback only.')+seg(option(bi('去陶埙扬声器','Xun speaker'),"panel(1);bench.go('audio')"))+head('环境声','Ambience',resetArea('audio'))+
 seg(...modes.map((k,i)=>option(bi(['关闭','雨声','海浪'][i],['Off','Rain','Ocean'][i]),`audioChoice('${k}')`,amb===k,'data-sound="'+k+'" data-clip="'+k+'"')))+
 boxOf(numeric('ambient','环境音量','Ambience','%'))+
 head('语音引导','Voice cues')+
 selectOptions('languageCue',[['跟随界面','Auto'],['英文录音','English'],['中文语音','System CN']])+
 boxOf(sw('voiceOn','播放提示音','Voice on'),numeric('narration','语音音量','Volume','%'),numeric('speed','语速','Speed','%'))+
 help(useChinese()?(isSystemVoice()?'使用本机中文离线语音。':'未找到中文离线语音，将显示字幕。'):'使用项目原版英文录音。',useChinese()?(isSystemVoice()?'Offline system voice.':'Chinese captions only.'):'Original English recordings.')+
 head('埙声回听','Xun')+
 boxOf(sw('xunOn','播放埙声','Playback on'),numeric('replay','埙声音量','Xun volume','%'))+
 head('逐条试听','Audition',option('停止 · Stop','stopAudition()'))+
 `<div class="audioGrid">${clips.map((k,i)=>listenBtn(k,cn[clipStage[i]-1]+(isTraining(clipStage[i])?' '+k.slice(-1):''),labels[clipStage[i]-1])).join('')}${listenBtn('xun','埙声','Xun')}</div>`+
 seg(listenBtn('welcome','开场 · 英文','Welcome'),listenBtn('quiet','静息 · 英文','Quiet'))+
 head('拍摄短句 · 英文','Shot cues')+
 seg(listenBtn('shotThumbs','04 拇指','Thumbs'),listenBtn('shotAsk','05 提问','Question'),listenBtn('shotEar','11 贴耳','To ear'))+help('试听不推进演示。切换调试页会停止试听。','Auditions stop when you leave this tab.')
}
function addShortcuts(tab){
 const shortcuts={
  2:[['呼吸动画','动画','Motion'],['画面元素','显隐','Layers'],['回顾示例','回顾','Recap'],['拍摄预设','预设','Slots']],
  3:[['对话动画','思考','Typing'],['开场与对话','对话','Talk'],['收尾与回听','收尾','Ending'],['分支画面','分支','Other']],
  4:[['语音引导','语音','Voice'],['埙声回听','埙声','Xun'],['逐条试听','试听','Listen']]
 }[tab]
 if(!shortcuts)return
 const strip=document.createElement('div');strip.className='shortcuts'
 const sections=[...tools.querySelectorAll('.cap')]
 for(const [title,c,en] of shortcuts){
  const target=sections.find(el=>el.textContent.startsWith(title))
  if(!target)continue
  const b=document.createElement('button')
  b.innerHTML=bi(c,en)
  b.onclick=()=>target.scrollIntoView({block:'start'})
  strip.appendChild(b)
 }
 $('#inside').prepend(strip)
}

function wrapUp(){
 if(!holdMark?.playing||!isTraining(holdMark.page))return
 finishSoon=true;loopMode='flow';tools.close()
}
// Only the two silent user subtitles can be edited. They stay in memory and
// never go into the BLE channel, a preset or an HTML string.
const sceneLines={en:{},zh:{}}
const customLine=n=>sceneLines[zh?'zh':'en'][n]||''
function transcriptRows(){
 const field=(n,c,e)=>`<label class="lineField">${duo(c,e)}<textarea data-caption="${n}" spellcheck="false" rows="2" maxlength="${zh?48:116}" placeholder="${zh?'留空使用原台词':'Leave blank for the original'}" oninput="saveLine(${n},this.value)"></textarea></label>`
 return head('用户台词','Your lines',option('清空 · Clear','clearLines()'))+boxOf(field(4,'04　倾听','First answer'),field(6,'06　补充','Second answer'))+
  help('仅替换'+(zh?'中文':'英文')+'示例字幕。只在本次打开期间保留。','Captions only. Not stored in presets.')
}
function saveLine(n,value){
 sceneLines[zh?'zh':'en'][n]=value.replace(/\s+/gu,' ').trim()
 holdMark.changed=true
}
function clearLines(){
 for(const n of [4,6]){saveLine(n,'');tools.querySelector('[data-caption="'+n+'"]').value=''}
}
let watchTimer=0
function updateWatch(){
 const watch=$('#watchBar')
 clearInterval(watchTimer);watchTimer=0
 watch.hidden=tools.open||suspended||shots.active||!tune.showMonitor
 document.body.classList.toggle('monitoring',!watch.hidden)
 if(watch.hidden)return
 function drawWatch(){
  const n=preparing||id,parts=[pad(n)+' '+cn[n-1]]
  if(isTraining(n))parts.push(round+'/'+tune.rounds)
  const elapsed=preparing?0:auto?(performance.now()-stageStart)/1000:sceneOffset
  if(totalTime(n))parts.push(elapsed.toFixed(1)+(isTraining(n)&&manual?'':'/'+Number(totalTime(n).toFixed(1)))+'s')
  parts.push(watched?(fresh()?'BLE ✓':'BLE …'):'BLE –')
  if(isTraining(n))parts.push(manual?'按住':loopMode==='cycle'?'循环':'定时')
  textAt('#watchBar',parts.join('  ·  '))
 }
 drawWatch();watchTimer=setInterval(drawWatch,125)
}
