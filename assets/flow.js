const sample=k=>new Audio('data:audio/mpeg;base64,'+BEA_SOUNDS[k])
let speakingTimer,typeFrame,run=0,stageStart=0,stageLength=0,preparing=0,loopMode='flow'
let startNotice,holdMark=null,sceneOffset=0
const voiceIds={2:'hold',3:'ask',5:'again',7:'reply',8:'aim',11:'rest',12:'ear',13:'xun'}
function cueId(n,r=round){
 if(!isTraining(n))return voiceIds[n]
 // The third recording says “one more”. Keep it for a real final round.
 const finalRound=r===tune.rounds&&r>1&&loopMode==='flow'
 const take=finalRound?3:1+(r-1)%2
 if(n===10&&durations[10]<6&&take===1)return 'out3'
 if(n===9&&durations[9]<3&&take===3)return 'in1'
 return (n===9?'in':'out')+take
}
function promptForBlow(){
 if(auto&&manual&&!tools.open&&id===9)cue(cueId(10),10)
}
function silentSpeech(){
 window.Host?.speak('');speech?.pause();speech=null
}
function saySystem(scene){
 const text=lines[scene]||''
 if(window.Host?.voice)window.Host.voice(text,tune.narration,tune.speed)
 else window.Host?.speak(text)
}
function setAudio(x,role,scene){
 x.volume=(role==='xun'?tune.xunOn?tune.replay:0:tune.voiceOn?tune.narration:0)/100
 if(role!=='xun')x.playbackRate=tune.speed/100*(isTraining(scene)&&durations[scene]<=2?1.13:1)
}
function cue(k,scene=id,elapsed=0){
 silentSpeech()
 if(!k||!auto||wire||tools.open||bench.take)return
 if(k!=='xun'&&(!tune.voiceOn||!tune.narration))return
 if(useChinese()&&k!=='xun'){
  if(elapsed<.24)saySystem(scene)
  return
 }
 const x=speech=sample(k)
 setAudio(x,k,scene)
 if(elapsed>0)x.currentTime=elapsed*x.playbackRate
 if(k==='xun')x.ontimeupdate=()=>{if(id===13&&$('.track'))$('.track').style.setProperty('--at',Math.min(100,x.currentTime/11.2*100)+'%')}
 x.play().catch(()=>{})
}
let playingSound='none'
function atmosphere(){
 if(tools.open)return
 if(amb==='none'||wire||playingSound!==amb){
  bg?.pause();bg=null;playingSound='none'
 }
 if(amb==='none'||wire)return
 if(!bg){bg=sample(amb);bg.loop=true;playingSound=amb}
 bg.volume=tune.ambient/100*(id===11?.21875:1)
 if(bg.paused)bg.play().catch(()=>{})
}
function choose(i){amb=modes[i];localStorage.sound=amb;atmosphere();draw()}
function soundDone(){show(1);atmosphere()}
function begin(skip){
 stop(true);quiet=skip;auto=true;completed=0;round=1;finishSoon=false
 loopMode='flow';atmosphere();show(2)
}
function clearScene(){
 clearTimeout(startNotice);preparing=0
 $('#windWait')?.remove()
 run++;clearTimeout(alarm);clearTimeout(speakingTimer);cancelAnimationFrame(typeFrame);silentSpeech()
}
function stop(keepSound=false){
 auto=false;clearScene();wind.stop()
 if(!keepSound)bg?.pause()
 endSceneLink();dropFinger();holdMark=null
}
function jump(n,at=null,r=1){
 stop();quiet=false;round=bound(r,1,tune.rounds)
 completed=n>=11&&n<=15?tune.rounds:round-1
 restore=9;finishSoon=false;loopMode='flow'
 show(n,true,at??(isTraining(n)?durations[n]*.45:0))
}
function typeReply(type,token,elapsed=0){
 if(!tune.typeOn||!type||matchMedia('(prefers-reduced-motion: reduce)').matches)return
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
 const first=performance.now()-elapsed*1000,delay=(zh?108:54)*100/tune.typing
 let count=0
 function reveal(now){
  if(token!==run||tools.open)return
  const end=Math.min(letters.length,Math.floor((now-first)/delay)+1)
  while(count<end)letters[count++].style.opacity=1
  if(count<letters.length)typeFrame=requestAnimationFrame(reveal)
 }
 reveal(performance.now())
}
function reply(n,key,delay,elapsed){
 const type=$('#ui .type'),token=run,card=document.createElement('div')
 const guide=$('#ui .guide'),past=Math.max(0,elapsed-delay)
 function answer(){
  if(token!==run||tools.open)return
  card.remove();type.style.visibility='';typeReply(type,token,past);cue(key,n,past)
  if(guide&&past<3.4){
   guide.style.opacity=0
   speakingTimer=setTimeout(()=>{if(token===run)guide.style.opacity=1},(3.4-past)*1000)
  }
 }
 if(elapsed>=delay){answer();return}
 card.className='thinking'
 card.innerHTML='<span><i></i><i></i><i></i></span>'+(zh?'正在想…':'Thinking…')
 type.style.visibility='hidden'
 if(guide)guide.style.opacity=0
 type.after(card);card.style.top=(type.offsetTop+22)+'px'
 speakingTimer=setTimeout(answer,(delay-elapsed)*1000)
}
function show(n,direct=false,elapsed=0,preserveWind=false){
 clearScene()
 if(auto&&isTraining(n)&&!wind.prepared()){
  const token=run
  preparing=n
  if(id===1)startNotice=setTimeout(()=>{
   if(token!==run||!auto||tools.open)return
   const banner=document.createElement('div')
   banner.id='windWait';banner.setAttribute('role','status')
   banner.textContent=zh?'正在准备呼吸动画…':'Preparing the breathing scene…'
   $('#screen').append(banner)
  },240)
  wind.prepare().then(()=>{if(token===run&&auto&&(!tools.open||bench.take))show(n,direct,elapsed)})
  return
 }
 if(auto&&isTraining(n)&&!manual){
  const wait=bench.prepareRun(n,elapsed)
  if(wait){
   const token=run;preparing=n
   alarm=setTimeout(()=>{if(token===run&&auto&&!suspended)show(n,direct,elapsed,preserveWind)},wait)
   return
  }
 }
 const prev=id,alreadyPrompted=!direct&&n===10&&prev===9&&manual&&wind.waiting()
 id=n;sceneOffset=elapsed
 if(isTraining(n)&&!preserveWind){
  if((n===9&&prev===10||n===10&&prev===9)&&!direct)wind.turn(n===10)
  else{wind.reset(n===9?7:8);wind.seek(elapsed)}
 }
 if([13,14,15,21,22,24].includes(n))bg?.pause()
 if(n===11&&bg)bg.volume=tune.ambient*.0021875
 if(n===12&&bg)bg.volume=tune.ambient*.0021875
 if(free(n)){auto=false;endSceneLink()}
 const key=cueId(n)
 stageStart=(auto&&isTraining(n)&&!manual?bench.atPhase(n):null)??(performance.now()-elapsed*1000);stageLength=totalTime(n)
 draw()
 if(!auto)return
 if(n===5||n===7)reply(n,key,thinkingTime(n),elapsed)
 else if(!alreadyPrompted)cue(key,n,elapsed)
 if(n===4||n===6||n===20)typeReply($('.quote'),run,elapsed)
 if(n===2||n===8)wind.prepare()
 syncDevice(n)
 if(manual&&isTraining(n))return
 const token=run
 if(stageLength)alarm=setTimeout(()=>{if(token===run&&(!tools.open||bench.take))advance(n)},Math.max(20,stageStart+stageLength*1000-performance.now()))
}
function finishBreath(){
 if(bench.take){bench.endTake(true);return}
 completed++
 if(finishSoon){show(11);return}
 if(completed>=tune.rounds){
  if(loopMode!=='cycle'){show(11);return}
  completed=0;bench.resetClock()
 }
 round=completed+1;show(9)
}
function advance(n){
 if(!auto||n!==id||tools.open)return
 if(loopMode==='single'&&totalTime(n)&&(!manual||!isTraining(n))){if(isTraining(n))bench.resetClock();show(n,true);return}
 if(n===10){finishBreath();return}
 const next={2:quiet?8:3,3:4,4:5,5:6,6:7,7:8,8:9,9:10,11:12,12:13,13:14,14:15,19:8,20:5,21:9,22:9,23:completed?11:24,24:1}
 if(next[n]){
  if([21,22].includes(n)&&amb!=='none')atmosphere()
  show(next[n])
 }
}

// Opening the console holds the player and lamp at a single logical boundary.
// The BLE reader stays alive so sensors can be inspected during the hold.
function holdPlayer(){
 if(holdMark)return
 const page=preparing||id
 const elapsed=preparing?0:auto?Math.max(0,(performance.now()-stageStart)/1000):sceneOffset
 holdMark={page,elapsed,total:totalTime(page),playing:auto,sound:!!bg&&!bg.paused,
  style:design+tune.shape,lang:zh,waiting:!!preparing,mode:manual?'finger':'timed',
  stageRound:round}
 $('session-review')?.pause()
 clearScene();wind.stop();bg?.pause();dropFinger();endSceneLink()
}
function resumePlayer(){
 const mark=holdMark;holdMark=null
 if(!mark||suspended)return
 const n=mark.page
 if(!mark.playing){
  auto=false
  if(mark.sound&&[1,18].includes(n))atmosphere()
  if(mark.changed||mark.lang!==zh||mark.style!==design+tune.shape)jumpPreview(mark)
  else if(isTraining(id))wind.start()
  return
 }
 if(n<13||[19,20,23].includes(n))atmosphere()
 round=bound(mark.stageRound,1,tune.rounds);completed=round-1
 if(n>=11&&n<=15)completed=tune.rounds
 auto=true
 if((manual||mark.modeChanged)&&isTraining(n)){show(9,true);return}
 const at=mark.total?bound(mark.elapsed/mark.total,0,.999)*totalTime(n):0
 show(n,true,at,isTraining(n)&&n===id&&!mark.waiting&&!mark.changed&&mark.style===design+tune.shape&&mark.total===totalTime(n))
}
function jumpPreview(mark){
 round=bound(mark.stageRound,1,tune.rounds)
 show(mark.page,true,mark.total?Math.min(1,mark.elapsed/mark.total)*totalTime(mark.page):0)
}
