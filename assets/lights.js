// Strip peaks are independent of the animation clock. A single BLE write
// carries both colors with its phase, so dropped frames cannot split a pair.
const stripColor=(()=>{
 const presets=['FFD4A1','FFFFFF','FF5547','FF87BE','AF8AFF','529FFF','37EBDA','96DF68']
 const orders=['GRB','RGB','BRG','GBR','RBG','BGR']
 const fallback=()=>({hex:presets[0],level:6})
 const clean=v=>v&&/^[0-9A-F]{6}$/.test(v.hex)&&Number.isInteger(v.level)&&v.level>=0&&v.level<=100?{hex:v.hex,level:v.level}:fallback()
 let data={}
 try{data=JSON.parse(localStorage.stripV1||'{}')||{}}catch{}
 const pair=[clean(data.a),clean(data.b)]
 let order=orders.includes(data.order)?data.order:'GRB',linked=data.linked!==false,index=0
 if(linked)pair[1]={...pair[0]}
 const enabled=()=>!!snapshot?.rgb&&typeof window.Host?.colors==='function'
 function pack(i){
  const {hex,level}=pair[i]
  let n=0
  for(const c of order){
   const j=2*'RGB'.indexOf(c)
   n=n*256+Math.round(parseInt(hex.slice(j,j+2),16)*level/100)
  }
  return n
 }
 const wire=(op,id,v)=>window.Host.colors(ticket,op,id,v,pack(0),pack(1))
 const lit=op=>!!((op!==4&&pack(0))||(op!==3&&pack(1)))
 function save(){
  if(linked)pair[1-index]={...pair[index]}
  try{localStorage.stripV1=JSON.stringify({a:pair[0],b:pair[1],order,linked})}catch{}
  draw();bench.changed()
 }
 function choose(i){index=i;draw()}
 function link(){linked=!linked;save()}
 function color(hex){
  const v=hex.trim().replace(/^#/,'').toUpperCase()
  if(/^[0-9A-F]{6}$/.test(v)){pair[index].hex=v;save()}
  else draw()
 }
 function level(v){pair[index].level=bound(Math.round(+v),0,100);save()}
 function sequence(v){if(orders.includes(v)){order=v;save()}}
 function markup(){
  return `<div class="rgbPanel hwCard" id="palette">
   <div class="rgbTabs">${['A','B'].map((k,i)=>`<button id="color${k}" onclick="stripColor.choose(${i})"><i></i><b>${k}</b><span></span></button>`).join('')}
   <button id="match" onclick="stripColor.link()"></button></div>
   <div class="rgbRead"><label for="rgbPeak">亮度上限 · Peak</label><output id="peakValue"></output>
    <input id="hexCode" aria-label="颜色 HEX" maxlength="7" spellcheck="false" autocomplete="off" onchange="stripColor.color(this.value)" onkeydown="if(event.key==='Enter')this.blur()"></div>
   <input type="range" id="rgbPeak" min="0" max="100" step="1" oninput="stripColor.level(this.value)">
   <div id="spectrum" aria-label="拖动选色 · Hue and saturation"><i></i></div>
   <div class="chips">${presets.map((v,i)=>`<button aria-label="${['暖白','白','红','粉','紫','蓝','青','绿'][i]} #${v}" style="--chip:#${v}" onclick="stripColor.color('${v}')"></button>`).join('')}</div>
   <p class="miniNote" id="powerNote"></p></div>`
 }
 function mount(){
  const pad=$('#spectrum')
  if(!pad)return
  let drag=null
  function pick(e){
   if(drag!==e.pointerId)return
   const box=pad.getBoundingClientRect(),h=bound((e.clientX-box.left)/box.width,0,1)*6,s=bound(1-(e.clientY-box.top)/box.height,0,1)
   const hex=[5,3,1].map(n=>{const k=(n+h)%6;return Math.round(255*(1-s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')}).join('')
   color(hex)
   cursor(h/6,1-s)
  }
  pad.onpointerdown=e=>{if(!e.isPrimary)return;pad.setPointerCapture(e.pointerId);drag=e.pointerId;pick(e)}
  pad.onpointermove=pick
  pad.onlostpointercapture=()=>{drag=null}
  draw()
 }
 function cursor(x,y){const t=$('#spectrum i');t.style.left=x*100+'%';t.style.top=y*100+'%'}
 function draw(){
  if(!$('#palette'))return
  for(const i of [0,1]){
   const row=$('#color'+(i?'B':'A'))
   row.setAttribute('aria-pressed',index===i)
   row.querySelector('i').style.background='#'+pair[i].hex
   row.querySelector('span').textContent=pair[i].level+'%'
  }
  $('#match').setAttribute('aria-label',linked?'当前同调，点击分别编辑':'当前分调，点击将选中灯带的颜色与亮度复制给另一条')
  $('#match').setAttribute('aria-pressed',linked)
  $('#match').innerHTML=linked?'同调 <small>Linked</small>':'分调 <small>Separate</small>'
  const {hex,level}=pair[index]
  $('#rgbPeak').value=level;$('#peakValue').textContent=level+'%'
  $('#hexCode').value='#'+hex
  $('#wireOrder').value=order
  const [r,g,b]=hex.match(/../g).map(x=>parseInt(x,16)),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn
  let h=!d?0:mx===r?(g-b)/d:mx===g?2+(b-r)/d:4+(r-g)/d
  cursor(((h+6)%6)/6,mx?mn/mx:1)
  document.querySelectorAll('#palette .chips button').forEach((b,i)=>b.setAttribute('aria-pressed',presets[i]===hex))
  textAt('#powerNote',Math.max(pair[0].level,pair[1].level)>20?'高亮会增加耗电，USB 供电请避免满白。':'试灯与呼吸共用设置。点「同调」可分开调。')
 }
 function extra(){
  return `<details class="moreInfo" id="wiring"><summary>灯带色序 · Wire order</summary><label>颜色与实物不符时切换 <select aria-label="灯带色序" id="wireOrder" onchange="stripColor.sequence(this.value)">${orders.map(k=>'<option>'+k+'</option>').join('')}</select></label></details>`
 }
 let last=''
 function sync(){
  const b=$('#syncColors');if(!b)return
  b.hidden=!enabled()
  const k=pair.map(v=>v.hex+v.level).join(',')
  if((!b.hidden&&last!==k)||!b.children.length){
   b.innerHTML=pair.map((v,i)=>'<span><i style="background:#'+v.hex+'"></i>'+(i?'B':'A')+' '+v.level+'%</span>').join('')+'<b>调色 · Color ›</b>'
   last=k
  }
  for(const id of ['#sendGlow','#recvGlow']){
   const el=$(id)
   for(let i=0;i<2;i++)el.style.setProperty('--rgb'+i,enabled()&&pair[i].level?'#'+pair[i].hex:enabled()?'#1d3231':'#ffe9b7')
  }
 }
 function display(legacy){
  $('#palette').hidden=legacy;$('#wiring').hidden=legacy
  $('#oldBrightness').hidden=!legacy
  for(let i=0;i<2;i++)$('#row'+i).style.setProperty('--rgb',legacy?'#ffe2a9':'#'+pair[i].hex)
 }
 return {enabled,pack,wire,lit,markup,extra,mount,link,choose,color,level,sequence,display,sync}
})()
