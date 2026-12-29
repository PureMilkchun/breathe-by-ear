const durations={2:8.7,3:8.5,4:12,5:5.5,6:9,7:16,8:11.5,9:8,10:12,11:7.2,12:7.7,13:11.3,14:8,19:6,23:10,24:8}
const sample=k=>new Audio('data:audio/mpeg;base64,'+BEA_SOUNDS[k])
function cue(k){
 window.Host?.speak("");speech?.pause();speech=null
 if(!k||!auto||wire)return
 if(zh&&k!=='xun'){window.Host?.speak(lines[id]||'');return}
 const x=speech=sample(k)
 x.play().catch(()=>{})
 if(k==='xun')x.ontimeupdate=()=>{if(id===13&&$('.track'))$('.track').style.setProperty('--at',(x.currentTime/11.2)*100+'%')}
}
function atmosphere(){
 bg?.pause();bg=null
 if(amb!=='none'&&!wire){bg=sample(amb);bg.loop=true;bg.volume=.16;bg.play().catch(()=>{})}
}
function choose(i){amb=modes[i];localStorage.sound=amb;atmosphere();draw()}
function soundDone(){stop();show(1)}
function begin(skip){stop();quiet=skip;auto=true;completed=0;round=1;finishSoon=false;atmosphere();show(2)}
function stop(){auto=false;cue(null);clearTimeout(alarm);bg?.pause()}
function replay(){stop();auto=true;show(12)}
function jump(n){disconnect();
 stop();quiet=false;completed=(n>=11&&n<=15)?3:0;round=1;restore=9;finishSoon=false
 show(n,true)
}
function show(n,direct=false){
 clearTimeout(alarm)
 const prev=id;id=n
 if(n===9){if(prev===10&&!direct)wind.turn(false);else wind.reset(7)}
 if(n===10){if(prev!==9||direct)wind.reset(8);else wind.turn(true)}
 if([13,14,15,21,22,24].includes(n))bg?.pause()
 if(n===11&&bg)bg.volume=.035
 if([1,15].includes(n)){auto=false;disconnect()}
 cue(({2:'hold',3:'ask',5:'again',7:'reply',8:'aim',9:'in'+round,10:'out'+round,11:'rest',12:'ear',13:'xun'})[n])
 draw()
 if(!auto)return
 syncDevice(n);if(live&&[9,10,22,23].includes(n))return
 if(durations[n])alarm=setTimeout(()=>advance(n),durations[n]*1000)
}
function finishBreath(){
 completed++
 if(completed>=3||finishSoon)show(11)
 else{round=completed+1;show(9)}
}

// Presentation timing never advances an exhale when device input is selected.
function advance(n){
 if(!auto||n!==id)return
 if(n===10){finishBreath();return}
 const next={2:quiet?8:3,3:4,4:5,5:6,6:7,7:8,8:9,9:10,11:12,12:13,13:14,14:15,19:8,23:completed?11:24,24:1}
 if(next[n])show(next[n])
}
