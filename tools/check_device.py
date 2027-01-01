"""Run on a built APK. No prompts, sensors or light packets leave the test browser."""
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright


origin = "https://appassets.androidplatform.net/"
bridge = """
window.calls=[],window.watches=[],window.permitted=false,window.grants=0,window.settings=[]
window.msg='waiting',window.f={},window.seq=0,window.ageMs=0,window.dropped=false
window.Host={
 version:()=>'1.7.0',speak(){},canSpeak:()=>true,hasBluetooth:()=>permitted,enableBluetooth(){grants++},
 watch:(yes,key)=>watches.push([yes,key]),settings:p=>settings.push(p),
 phase:(...args)=>calls.push([...args,performance.now()]),
 readBoard(key){
  const samples=msg==='online'?[[ageMs,{seq:seq++,reset:false,warm:false,active:false,masked:false,
   flags:0,level:-679,left:[-1,0],right:[-1,0],...f}]]:[]
  const reply=JSON.stringify({state:msg,samples,skipped:dropped,light:!calls.length?'idle':calls.at(-1)[1]?'sent':'off'})
  dropped=false;f.reset=false;return reply
 }
}
window.feed=(value={},state='online')=>{msg=state;f=value;pollBoard(ticket)}
"""

# The hardware double only answers commands that have actually been sent.
# Suppressing reports must leave the device side of the display empty.
instrument = """
window.commands=[]; window.ack=true; window.feedback=[3,0,0,0,0,0,0,0,0,0];
window.traceMask=3; window.playedAt=0;
Host.instrument=(t,k,id,v)=>{
 commands.push([t,k,id,v])
 const r=feedback
 if(k<=5){r[1]=id;r[2]=v;r[3]=k;r[4]=k===0||v<72?0:k===3?1:k===4?2:3}
 if(k===16||k===17){r[5]=k-15;r[6]=v;r[7]=id;playedAt=performance.now()}
 if(k===18&&r[5]&&r[7]===id)r[6]=v
 if(k===19){r[5]=0;r[7]=id}
 if(k===32)r[8]=id
}
const read=Host.readBoard
Host.readBoard=t=>{
 const d=JSON.parse(read(t))
 if(!d.samples.length||!f.extended)return JSON.stringify(d)
 const a=d.samples[0][1], n=a.seq, r=feedback
 if(r[5]){
   r[9]=Math.round(performance.now()-playedAt)
   if(r[9]>(r[5]===2?1030:11209))r[5]=0
 }
 d.extra=[]
 if(ack)d.extra.push([0,0,...r])
 if(commands.some(c=>c[1]===33))
  d.extra.push([0,1,n,traceMask,128000,260300,Math.round(80*Math.sin(n)),41346,54321,Math.round(20*Math.cos(n))])
 return JSON.stringify(d)
}
"""


def screen(p, errors, width):
    e = p.evaluate
    tap = lambda sel: p.locator(sel).tap()
    e(instrument)
    e("panel()")
    assert e("currentTab===1&&!grants&&!watched&&$('#testLED').disabled")
    # Hardware first, no prompts until connect.
    assert e("document.querySelectorAll('[data-tool]').length===5")
    tap('#testLink')
    assert e("grants===1&&!watched")
    e("permissionDenied()")
    assert e("!$('#linkFix').hidden&&!watched")
    tap('#linkFix button')
    assert e("settings.length===1&&settings[0]===true")
    e("permitted=true")
    tap('#testLink')
    e("feed({},'noSamples')")
    assert e("watched&&$('#testLED').disabled&&$('#connection').innerText.includes('No samples')")
    e("feed({left:[3,71],right:[2,95]})")
    for tool in ['sync','audio','pulse','mic','light']:
        tap('[data-tool="'+tool+'"]')
        assert e("tools.open&&tools.clientWidth===innerWidth&&tools.clientHeight===innerHeight")
        problems=e("""[tools,$('#inside'),...tools.querySelectorAll('#hwPage button,.btBar,.hwHead,.dock button,#hwPage,.hand,.hwCard,.taskHint')]
         .filter(el=>el.clientWidth&&(el.scrollWidth>el.clientWidth+1||el.tagName==='BUTTON'&&el.getBoundingClientRect().height<43))
         .map(el=>[el.id,el.className,el.innerText,el.scrollWidth-el.clientWidth,el.clientHeight])""")
        assert not problems,(width,tool,problems)
        assert e("$('#inside').scrollHeight<=$('#inside').clientHeight+$('#inside').scrollTop+2||getComputedStyle($('#inside')).overflowY==='auto'")
        if tool == 'audio':
            assert e("$('#playXun').disabled&&$('#spHint').textContent.includes('02.6')")
        if tool == 'pulse':
            assert e("$('#rescan').disabled&&$('#left').innerText==='≈71'&&$('#right').innerText==='—'")
        if tool == 'light':
            assert e("$('#strip3').disabled&&$('#strip4').disabled&&!$('#steady').disabled")
    assert e("!commands.length")
    e("feed({extended:true,left:[3,71],right:[3,78],mic:true})")
    e("bench.go('pulse');pollBoard(ticket);pollBoard(ticket)")
    assert e("$('#leftIr').innerText==='260300'&&$('#rightRed').innerText==='41346'&&$('#right').innerText==='≈78'")
    e("traceMask=2;feed({extended:true,left:[-1,0],right:[1,0]})")
    assert e("$('#leftRed').innerText==='—'&&$('#rightIr').innerText==='54321'&&$('#right').innerText==='—'")
    tap('#rescan')
    e("pollBoard(ticket)")
    assert e("commands.some(c=>c[1]===32)&&!$('#rescan').disabled")
    e("bench.go('mic');feed({extended:true,mic:false})")
    assert e("$('#level').innerText==='—'&&$('#clearPeak').disabled")
    e("feed({extended:true,mic:true,level:-523})")
    assert e("$('#level').innerText==='-52.3'&&$('#peak').innerText.includes('-52.3')")
    e("bench.go('audio');feedback[0]=2;pollBoard(ticket)")
    # I2S starts lazily on the board. First play must work with an idle amp.
    tap('#playXun')
    e("pollBoard(ticket);bench.gain(40);pollBoard(ticket)")
    assert e("feedback[5]===1&&feedback[6]===40&&!$('#stopXun').disabled&&!clip")
    tap('#stopXun')
    assert e("feedback[5]===0")
    e("bench.play(17);pollBoard(ticket);bench.go('light')")
    assert e("!feedback[5]&&commands.at(-1)[1]===19")
    e("bench.strip(3);bench.hold();pollBoard(ticket)")
    assert e("feedback[4]===1&&$('#lampMask').innerText==='A'")
    e("bench.strip(4);pollBoard(ticket)")
    assert e("feedback[4]===2&&$('#lampMask').innerText==='B'")
    e("bench.strip(5);pollBoard(ticket)")
    assert e("feedback[4]===3&&$('#lampMask').innerText==='A + B'")
    e("bench.go('sync');pollBoard(ticket)")
    assert e("feedback[4]===0&&!testing")
    e("feedback[0]=4;pollBoard(ticket)")
    assert e("$('#testLED').disabled&&$('#startFilm').disabled")
    e("feedback[0]=3;pollBoard(ticket);ack=false;bench.quick()")
    assert e("!testing&&$('#testLED').disabled")
    e("Host.colors=()=>{};Host.timed=()=>{};feed({extended:true,rgb:true,clock:true});bench.quick()")
    p.wait_for_timeout(250)
    assert e("testing&&$('#appPower').innerText==='—'&&$('#boardPower').innerText==='—'&&$('#checkName').innerText.includes('等待陶埙')")
    e("bench.cancel(true);ack=true;pollBoard(ticket);bench.go('audio');bench.play(16);pollBoard(ticket)")
    e("ageMs=670;feed({extended:true})")
    p.wait_for_timeout(380)
    assert e("!fresh()&&!feedback[5]&&$('#playXun').disabled")
    e("ageMs=0;feed({extended:true});bench.go('light');bench.hold();leaveScreen();returnToScreen()")
    assert e("!watched&&!snapshot&&!testing&&!emitting&&feedback[4]===0")
    for failure in ['scanError','disabled','protocol','lost','notFound','unsupported']:
        e("msg='waiting';toggleLink();feed({},'"+failure+"')")
        assert e("!watched&&!snapshot&&!$('#linkFix').hidden&&response==='"+failure+"'")
    assert not errors,errors
    print("Hardware and fallback",width,flush=True)


if __name__ == '__main__':
    from check_console import open_app
    with ZipFile(Path(__file__).resolve().parents[1]/"build/BreatheByEar.apk") as apk, sync_playwright() as pw:
        browser=pw.chromium.launch(args=["--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"])
        for w,h,theme,lang in [(320,600,'C','zh'),(360,740,'E','en'),(393,852,'C','en'),(432,920,'E','zh'),(740,360,'C','en')]:
            page,errors=open_app(browser,apk,w,h,theme,lang)
            screen(page,errors,w)
            page.close()
        browser.close()
