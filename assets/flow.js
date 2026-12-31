const seconds=(key,defaultValue)=>Math.max(2,Math.min(30,Number(localStorage[key])||defaultValue))
const durations={2:8.7,3:8.5,4:12,5:5.5,6:9,7:16,8:11.5,9:seconds('inhale',8),10:seconds('exhale',12),11:7.2,12:7.7,13:11.3,14:8,19:6,23:10,24:8}
const sample=k=>new Audio('data:audio/mpeg;base64,'+BEA_SOUNDS[k])
let speakingTimer,typeFrame,run=0
function promptForBlow(){
 if(auto&&live&&id===9)cue('out'+round,10)
}
function cue(k,scene=id){
 window.Host?.speak("");speech?.pause();speech=null
 if(!k||!auto||wire)return
 if(zh&&k!=='xun'){window.Host?.speak(lines[scene]||'');return}
 if(scene===10&&durations[10]<6&&round===1)k='out3'
 if(scene===9&&durations[9]<3&&round===3)k='in1'
 const x=speech=sample(k)
 if((scene===9||scene===10)&&durations[scene]<=2)x.playbackRate=1.13
 x.play().catch(()=>{})
 if(k==='xun')x.ontimeupdate=()=>{if(id===13&&$('.track'))$('.track').style.setProperty('--at',(x.currentTime/11.2)*100+'%')}
}
// One continuous loop from preview through home and the exercise.
let playingSound='none'
function atmosphere(){
 if(amb==='none'||wire||playingSound!==amb){
  bg?.pause();bg=null;playingSound='none'
 }
 if(amb==='none'||wire)return
 if(!bg){bg=sample(amb);bg.loop=true;playingSound=amb}
 bg.volume=.16
 if(bg.paused)bg.play().catch(e=>{if(e.name!=='AbortError')console.warn('Ambience:',e.name)})
}
function choose(i){amb=modes[i];localStorage.sound=amb;atmosphere();draw()}
function soundDone(){show(1);atmosphere()}
function begin(skip){stop(true);quiet=skip;auto=true;completed=0;round=1;finishSoon=false;atmosphere();show(2)}
function clearScene(){
 clearTimeout(startNotice)
 $('#windWait')?.remove()
 run++;clearTimeout(alarm);clearTimeout(speakingTimer);cancelAnimationFrame(typeFrame);cue(null)
}
function stop(keepSound=false){auto=false;clearScene();if(!keepSound)bg?.pause();endSceneLink()}
function jump(n){
 stop();quiet=false;completed=(n>=11&&n<=15)?3:0;round=1;restore=9;finishSoon=false
 show(n,true)
}
// Preserve the final text layout, including intentional line breaks, as the ink appears.
function typeReply(type,token){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const walker=document.createTreeWalker(type,NodeFilter.SHOW_TEXT),nodes=[]
 while(walker.nextNode())nodes.push(walker.currentNode)
 const letters=[]
 for(const node of nodes){
  const fragment=document.createDocumentFragment()
  for(const char of Array.from(node.data)){
   const span=document.createElement('span');span.textContent=char;span.style.opacity=0
   fragment.append(span);letters.push(span)
  }
  node.replaceWith(fragment)
 }
 const first=performance.now(),delay=zh?108:54
 let count=0
 function reveal(now){
  if(token!==run)return
  const end=Math.min(letters.length,Math.floor((now-first)/delay)+1)
  while(count<end)letters[count++].style.opacity=1
  if(count<letters.length)typeFrame=requestAnimationFrame(reveal)
 }
 typeFrame=requestAnimationFrame(reveal)
}
function reply(n,key,delay){
 const type=$('#ui .type'),token=run,card=document.createElement('div')
 card.className='thinking'
 card.innerHTML='<span><i></i><i></i><i></i></span>'+(zh?'正在想…':'Thinking…')
 type.style.visibility='hidden'
 const guide=$('#ui .guide')
 if(guide)guide.style.opacity=0
 type.after(card)
 card.style.top=(type.offsetTop+22)+'px'
 speakingTimer=setTimeout(()=>{
  if(token!==run)return
  card.remove();type.style.visibility='';typeReply(type,token);cue(key)
  if(guide)speakingTimer=setTimeout(()=>{if(token===run)guide.style.opacity=1},3400)
 },delay)
}
let startNotice
function show(n,direct=false){
 clearScene()
 if(auto&&[9,10].includes(n)&&!wind.prepared()){
  // Stay on the hold/position screen. Direct rehearsal jumps can start at
  // home, where a subtle indicator explains any first-load delay.
  const token=run
  if(id===1)startNotice=setTimeout(()=>{
   if(token!==run||!auto)return
   const banner=document.createElement('div')
   banner.id='windWait';banner.setAttribute('role','status')
   banner.textContent=zh?'正在准备呼吸动画…':'Preparing the breathing scene…'
   $('#screen').append(banner)
  },240)
  wind.prepare().then(()=>{if(token===run&&auto)show(n,direct)})
  return
 }
 const prev=id;id=n
 if(n===9){if(prev===10&&!direct)wind.turn(false);else wind.reset(7)}
 if(n===10){if(prev!==9||direct)wind.reset(8);else wind.turn(true)}
 if([13,14,15,21,22,24].includes(n))bg?.pause()
 if(n===11&&bg)bg.volume=.035
 if([1,15].includes(n)){auto=false;endSceneLink()}
 const key=({2:'hold',3:'ask',5:'again',7:'reply',8:'aim',9:'in'+round,10:'out'+round,11:'rest',12:'ear',13:'xun'})[n]
 const delay=auto&&(n===5||n===7)?(n===5?1450:1850):0
 draw()
 if(!auto)return
 if(delay)reply(n,key,delay);else if(n!==10||!live)cue(key)
 if(n===4||n===6)typeReply($('.quote'),run)
 if(n===2||n===8)wind.prepare()
 syncDevice(n)
 if(live&&[9,10,22,23].includes(n))return
 const token=run
 if(durations[n])alarm=setTimeout(()=>{if(token===run)advance(n)},durations[n]*1000+delay)
}
function finishBreath(){
 completed++
 if(completed>=3||finishSoon)show(11)
 else{round=completed+1;show(9)}
}
function advance(n){
 if(!auto||n!==id)return
 if(n===10){finishBreath();return}
 const next={2:quiet?8:3,3:4,4:5,5:6,6:7,7:8,8:9,9:10,11:12,12:13,13:14,14:15,19:8,23:completed?11:24,24:1}
 if(next[n])show(next[n])
}
