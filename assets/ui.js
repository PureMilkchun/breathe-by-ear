
let svg=(w,h,p)=>'<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+p+'</svg>'
const cap=svg(68,14,'<g fill="currentColor" stroke="none"><rect y="8" width="3.3" height="4.5" rx=".85"/><rect x="4.8" y="6" width="3.3" height="6.5" rx=".85"/><rect x="9.6" y="3.7" width="3.3" height="8.8" rx=".85"/><rect x="14.4" y="1.5" width="3.3" height="11" rx=".85"/><rect x="43" y="3.1" width="19.9" height="8" rx="1.55"/><path d="M22 4q7.9-7 15.8 0l-1.6 1.9q-6.3-5.6-12.6 0zm2.7 3.2q5.2-4.6 10.4 0l-1.6 1.9q-3.6-3.1-7.2 0zm2.7 3q2.5-2 5 0l-2.5 2.9zM66 5q3.3 2.1 0 4"/></g><rect x="41.3" y="1.4" width="23.3" height="11.4" rx="3" opacity=".55" stroke-width="1"/>')
const close=svg(20,20,'<path d="M5 5l10 10M15 5L5 15"/>')
const sound=svg(21,21,'<path d="M3 8h3l4.4-4v13L6 13H3Zm10.2-.8q3.9 3.3 0 6.6m2.6-9.2q6 5.9 0 11.8"/>')
const brand=svg(26,26,'<path d="M13.3 3.8c3.5-.3 10.2 7 10.1 12.4-.2 4.3-4.4 6.5-10.2 6.6S2.4 20.6 2.6 16.3c.1-4.5 7.2-12.1 10.7-12.5Z"/><path d="M3 15c7.5.8 7.3-7.1 16-7.2M3.2 18c10 1 10-7.3 18.3-6.2M6.8 21.6c9.3.4 9-6.5 16.6-5.9"/>')
const icon=svg(31,18,'<path d="M.7 11c6.2 0 8.7-8 14.8-8s8.4 8 14.8 8M4 13C11 13 10 7 15.5 7S21 13 27 13M9 15c3.5 0 4-4 6.5-4s3.2 4 6.5 4"/>')
const bar=svg(22,22,'<g fill="currentColor" stroke="none"><rect x="5" y="3" width="4.1" height="16" rx="1.7"/><rect x="13" y="3" width="4.1" height="16" rx="1.7"/></g>')

const arrow=svg(22,22,'<path d="M3 11h15M12 5l6 6-6 6"/>'),tri=svg(22,22,'<path fill="currentColor" d="M6 4v14l12-7Z"/>'),check=svg(20,20,'<path d="M3 11l4 4L17 5"/>'),back=svg(20,20,'<path d="M13 4l-6 6 6 6"/>')
const step=(a,b='',small='')=>'<div class="type">'+(small?'<div class="kicker">'+small+'</div>':'')+'<h1>'+a+'</h1>'+(b?'<p>'+b+'</p>':'')+'</div>'
const foot=(n,s,sub='',to=6)=>'<div class="bottom">'+(sub?btn(to,sub,'link'):'')+btn(n,s+(n===1?'':arrow))+'</div>'
const hand=k=>'<div class="drawing"><div class="ink"><img src="'+files.gestures+'" alt="" style="left:-'+k*100+'%"></div></div>'
const voiceBars=(n=47)=>'<div class="waves">'+Array.from({length:n},(_,j)=>'<i style="--d:-'+(j*.18).toFixed(3)+'s;height:'+Math.round(4+Math.pow(Math.sin((j+.35)*Math.PI*3/n),2)*(18+18*Math.sin(j*.73)**2+19*Math.cos(j*1.8)**2))+'px"></i>').join('')+'</div>'
const $=s=>document.querySelector(s),pad=n=>String(n).padStart(2,'0'),q=new URLSearchParams(location.search)
const freeze=q.has('still'),demo=true,voice=true
let id=1,base=1,round=1,quiet=false,auto=false,completed=0,amb='none',bg,speech,alarm,restore=2,finishSoon=false,ending=false,skip=false
const classes=[0,1,2,3,4,14,15,5,6,7,8,9,10,11,12,24,25,26,27,21,22,16,18,20,28]
const plates=[0,4,4,1,1,1,1,4,2,2,2,5,5,3,1,4,2,4,1,4,1,4,4,2,5]
const stages=['准备','倾诉','呼吸','回听','准备选项','其他情况']
const group=n=>n<=2?0:n<=7?1:n<=11?2:n<=15?3:n<=18?4:5
const free=n=>[1,15,16,17,18].includes(n)
const btn=(label,act,kind='action')=>'<button class="'+kind+'" onclick="'+act+'">'+label+(kind==='action'?arrow:'')+'</button>'
const more=svg(20,20,'<path d="M7 5l5 5-5 5"/>')
const yes=svg(22,22,'<path d="M3 10l5 5L19 5"/>')
const audioIcon=svg(22,22,'<path d="M2 10v2m4-6v10m5-13v16m5-13v10m4-6v2"/>')
const smallstep=(n,k)=>'<div class="guide">'+(k||'')+'<span>'+n+'</span></div>'
let label=zh?['关闭','雨声','海浪']:['Off','Rain','Ocean'],modes=['none','rain','ocean']
const steps=(s,t,a,b)=>step(s,t)+'<div class="bottom">'+a+(b||'')+'</div>'
const drops='<div class="ripples"><i></i><i></i><i></i></div>'
const line=(s)=>'<div class="transcript"><div class="quote">'+s+'</div>'+voiceBars()+'</div>'
const utterance='“I’m home, but I’m still rehearsing tomorrow’s presentation.”'
const dot='<span class="breathdot"></span>'
function english(n){
 switch(n){
 case 1:return steps('Welcome<br>home.','Set your phone in front of you.',btn('Check in first','begin(false)'),btn('Just breathe','begin(true)','link'))+btn(audioIcon+'Sound · '+label[modes.indexOf(amb)]+more,'show(18)','setting')
 case 2:return step('Hold it<br>gently.','Rest your thumbs on the xun.')+hand(0)+smallstep('Waiting for contact',dot)
 case 3:return step('How do you<br>feel today?','Take your time.')+smallstep('Listening',audioIcon)
 case 4:return step('I’m listening.')+line(utterance)
 case 5:return step('Which part<br>stays with you?','Take your time.')+smallstep('Listening',audioIcon)
 case 6:return step('I’m listening.')+line('“Just the first line. I keep changing it.”')
 case 7:return step('That first line<br>can wait.','Let’s take a few breaths together.')+veil()
 case 8:return step('Find the<br>opening.','Breathe in away from the xun.<br>Blow gently into the opening.')+hand(1)
 case 9:case 10:return '<div class="type"><div class="cycle">'+icon+pad(round)+' <i>/ '+pad(tune.rounds)+'</i></div>'+(tune.showClock?'<span class="remaining"></span>':'')+'<h1>'+(n===9?'Breathe in.':'Blow gently.')+'</h1></div>'
 case 11:return step('At your<br>own pace.','Lower your hands when you’re ready.')+drops
 case 12:return step('Hold it to<br>your ear.','Listen for the sound of each breath.')+hand(2)
 case 13:return step('Your breath,<br>in sound.')+'<div class="track">'+voiceBars(53)+'</div>'
 case 14:return step('Until<br>next time.','You can put the xun down now.')+drops

 case 16:return steps('Meet<br>your xun.','Choose a device in the hidden menu.',btn('Device settings','panel(1)'))+'<div class="pairicon">'+brand+'</div>'
 case 17:return steps('A little<br>privacy.','This demo uses sample dialogue. Your microphone stays off.',btn('Continue with voice','begin(false)'),btn('Just breathe','begin(true)','link'))+veil()
 case 18:return steps('Background<br>sound.',tune.voiceOn&&tune.narration?'You’ll still hear the voice cues.':'Voice cues are off.',btn('Done','soundDone()'))+'<div class="sounds">'+label.map((l,j)=>btn(l+(amb===modes[j]?yes:''),'choose('+j+')','row '+(amb===modes[j]?'chosen':''))).join('')+'</div>'
 case 19:return step('No rush.','We can start with a breath.')+veil()
 case 20:return step('Take your<br>time.')+line('“I’m home, but I’m still…”')
 case 21:return step('Take a<br>moment.','Hold the xun again when you’re ready.')+smallstep('Paused',dot)
 case 22:return step('Reconnecting.','You can keep holding the xun.')+smallstep('Looking for your xun',dot)
 case 23:return step('A little<br>closer.','Bring the xun closer to your lips.<br>Blow when you’re ready.')+hand(1)
 case 24:return step('Rest here.','You can put the xun down now.')+drops
 }
}
function veil(){
 const a=Array.from({length:12},(_,i)=>'<path d="M0 '+(37+i)+' C65 '+(38+i)+',90 '+(1+i*2.7)+',150 '+(30+i)+' S232 '+(63-i*2.5)+',321 24" opacity="'+(.25+.65*Math.sin(i*.27))+'"/>').join('')
 return '<div class="whisper">'+svg(321,80,a)+'</div>'
}
let lastBg=''
function draw(){
 const s=id,training=s===9||s===10,ph=group(s)
 base=s
 $('main').className=design+' s'+classes[s]+' n'+s+(training?' b':'')+(wire?' wire':'')
 $('#screen').classList.toggle('free',free(s))
 if(s===15){
  wind.stop()
  $('#ui').innerHTML='<session-review></session-review>'
  return
 }
 if(!wire&&plates[s]!==lastBg){lastBg=plates[s];$('#art').style.backgroundImage='url("'+files[design+lastBg]+'")'}
 $('#ui').innerHTML='<div class="os">'+cap+'</div><div class="nav"><div class="brand">'+brand+''+(zh?'听息':'Breathe by Ear')+'</div></div>'+layout(s)+'<div class="home"></div>'
 const answer=customLine(s)
 if(answer&&$('#ui .quote'))$('#ui .quote').textContent='“'+answer+'”'
 if(training)wind.start();else wind.stop()
 if(!freeze&&!training&&!matchMedia('(prefers-reduced-motion:reduce)').matches)$('#ui').animate([{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'})
}

