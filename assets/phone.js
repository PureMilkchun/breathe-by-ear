function fit(){
 const s=$('#screen')
 s.style.setProperty('--sx',s.clientWidth/390)
 s.style.setProperty('--sy',s.clientHeight/844)
}
new ResizeObserver(fit).observe($('#screen'));fit()
let press,gesture,lastTap=-1000,fingerId=null
function cancel(){clearTimeout(press);gesture=null}
function dropFinger(){fingerId=null}
addEventListener('pointerdown',e=>{
 if(shots.active||!e.isPrimary||e.button!==0||tools.open||suspended||bench.take)return
 cancel()
 if(e.composedPath().some(el=>el.matches?.('button,input,select,textarea')))return
 const x=e.clientX,y=e.clientY
 if(Math.abs(x/innerWidth-.5)<.26&&y/innerHeight<.16){
  press=setTimeout(()=>{cancel();panel()},1200)
 }else if(manual&&auto&&id===9&&!preparing){
  fingerId=e.pointerId;show(10);return
 }
 gesture={x,y,t:performance.now(),token:run}
})
addEventListener('pointermove',e=>{if(gesture&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>16)cancel()})
addEventListener('pointerup',e=>{
 if(!e.isPrimary)return
 const g=gesture;cancel()
 if(fingerId===e.pointerId){
  dropFinger()
  if(manual&&auto&&id===10&&!tools.open&&!suspended)finishBreath()
  return
 }
 if(!g||tools.open||!auto||preparing||!tapSkip||g.token!==run||manual&&isTraining(id))return
 const now=performance.now()
 if(now-g.t>420||now-lastTap<260)return
 lastTap=now
 if(loopMode==='single')loopMode='flow'
 if(isTraining(id))bench.resetClock()
 advance(id)
})
for(const event of ['pointercancel','blur'])addEventListener(event,()=>{
 cancel()
 if(fingerId!==null){
  dropFinger()
  if(manual&&auto&&id===10&&!tools.open&&!suspended)show(9,true)
 }
})
document.addEventListener('contextmenu',e=>{if(!tools.open)e.preventDefault()})
function backPressed(){
 if(shots.active){shots.exit();return}
 if(bench.take){bench.endTake(false);return}
 if(tools.open)tools.close()
 else if(id===1&&!auto)window.Host?.leave()
 else if(id===18)soundDone()
 else jump(1)
}
let resumeAmbience=false
function leaveScreen(){
 if(shots.active)shots.exit()
 else if(currentTab===5)shots.abort()
 if(bench.take)bench.endTake(false)
 stopAudition();suspendDevice();updateWatch()
 $('session-review')?.pause()
 cancel();dropFinger()
 if(tools.open)return
 resumeAmbience=(id===1||id===18)&&!!bg&&!bg.paused
 if(auto||id===18)jump(1)
 else bg?.pause()
}
function returnToScreen(){
 resumeDevice();updateWatch()
 if(resumeAmbience&&id===1&&!tools.open)atmosphere()
 resumeAmbience=false
}
amb=modes.includes(localStorage.sound)?localStorage.sound:'none';jump(1);updateWatch()
