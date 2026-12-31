// Settings shared by the player and the full-screen rehearsal console.
// Device readings, connection state, repeats and experimental modes are session-only.
const stageDefaults=Object.freeze({2:8.7,3:8.5,4:12,5:5.5,6:9,7:16,8:11.5,9:8,10:12,11:7.2,12:7.7,13:11.3,14:8,19:6,20:5,21:5,22:5,23:10,24:8})
const limits={
 rounds:[3,1,99,1],thought5:[1.45,0,12,.05],thought7:[1.85,0,12,.05],typing:[100,25,400,5],
 shape:[1,0,2,1],drift:[100,0,200,5],glow:[100,0,140,5],size:[100,75,130,1],
 ambient:[16,0,100,1],narration:[100,0,100,1],replay:[100,0,100,1],speed:[100,60,150,5],
 languageCue:[0,0,2,1],ceiling:[100,1,100,1],floor:[0,0,99,1],gamma:[1,.4,3,.05],
 micMode:[0,0,1,1],gate:[-45,-100,-5,1],hysteresis:[4,0,20,1],attack:[95,0,1500,5],release:[260,0,2000,5],arm:[100,0,1500,5],
 displayCount:[18,1,999,1],displayTime:[180,1,5999,1],hrvFirst:[42,1,999,1],hrvLast:[56,1,999,1]
}
for(const [n,value] of Object.entries(stageDefaults))limits['t'+n]=[value, n==9||n==10?1:.5,n==9||n==10?120:300,.1]
const switches={showMonitor:false,typeOn:true,showBrand:true,showCue:true,showRound:true,showClock:false,showGesture:true,showQuote:true,showBars:true,voiceOn:true,xunOn:true}
let prefs={},tune={},durations={}
const bound=(v,min,max)=>Math.min(max,Math.max(min,v))
const tidy=(k,v)=>{
 const [def,min,max,stepSize]=limits[k]
 if(v==null||v===''||!Number.isFinite(+v))return def
 return +bound(Math.round(+v/stepSize)*stepSize,min,max).toFixed(3)
}
function applyPrefs(obj={}){
 for(const k in limits)tune[k]=tidy(k,obj[k])
 for(const k in switches)tune[k]=typeof obj[k]==='boolean'?obj[k]:switches[k]
 tune.floor=Math.min(tune.floor,tune.ceiling-1)
 for(const n in stageDefaults)durations[n]=tune['t'+n]
}
function persistTuning(){
 localStorage.inhale=durations[9];localStorage.exhale=durations[10]
 localStorage.console15=JSON.stringify(tune)
}
function writeSetting(k,value){
 if(k in switches)tune[k]=!!value
 else if(Object.hasOwn(limits,k)){
  tune[k]=tidy(k,value)
  if(k==='floor')tune.floor=Math.min(tune.floor,tune.ceiling-1)
  if(k==='ceiling')tune.ceiling=Math.max(tune.ceiling,tune.floor+1)
  if(/^t\d+$/.test(k))durations[k.slice(1)]=tune[k]
 }
 persistTuning()
}
try{prefs=JSON.parse(localStorage.console15||'{}')||{}}catch{}
applyPrefs({...prefs,t9:localStorage.inhale||prefs.t9,t10:localStorage.exhale||prefs.t10})
const clockText=sec=>pad(Math.floor(sec/60))+':'+pad(Math.floor(sec%60))
const isTraining=n=>n===9||n===10
const phaseTime=n=>durations[n]||0
const thinkingTime=n=>n===5?tune.thought5:n===7?tune.thought7:0
const totalTime=n=>phaseTime(n)+thinkingTime(n)
const useChinese=()=>tune.languageCue===0?zh:tune.languageCue===2
const isSystemVoice=()=>useChinese()&&!!window.Host?.canSpeak?.()
function reflectStyle(){
 document.body.dataset.motion=String(tune.shape)
 document.body.classList.toggle('hideClock',!tune.showClock)
 document.body.classList.toggle('hideBrand',!tune.showBrand)
 document.body.classList.toggle('hideCue',!tune.showCue)
 document.body.classList.toggle('hideRound',!tune.showRound)
 document.body.classList.toggle('hideGesture',!tune.showGesture)
 document.body.classList.toggle('hideQuote',!tune.showQuote)
 document.body.classList.toggle('hideBars',!tune.showBars)
}
reflectStyle()
