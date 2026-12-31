"""Run on a built APK. No prompts, sensors or light packets leave the test browser."""
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import mimetypes

origin = "https://appassets.androidplatform.net/"
import os
bridge = """
window.calls=[],window.watches=[],window.permitted=false,window.grants=0,window.settings=[]
window.msg='waiting',window.f={},window.seq=0,window.ageMs=0,window.dropped=false
window.Host={
 version:()=>'1.5.0',speak(){},canSpeak:()=>true,hasBluetooth:()=>permitted,enableBluetooth(){grants++},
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
def check(page, apk, width, lang, theme, thorough):
    errors = []
    def serve(route):
        url = route.request.url
        if not url.startswith(origin):
            errors.append(url)
            return route.abort()
        path = url[len(origin):]
        mime = "application/javascript" if path.endswith(".js") else mimetypes.guess_type(path)[0]
        route.fulfill(body=apk.read("assets/"+path),content_type=mime)
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.route("**/*",serve)
    page.add_init_script(bridge+f"localStorage.lang='{lang}';localStorage.look='{theme}'")
    page.goto(origin+"index.html")
    ev = page.evaluate
    def ok(expr):
        assert ev(expr), (expr, errors, ev("[id,auto,live,watched,ticket,round,completed,response,previous,armed]"))
    def wait(expr,timeout=6000,polling=90):
        for _ in range(timeout//polling):
            if ev(expr):
                return
            page.wait_for_timeout(polling)
        ok(expr)
    tap = lambda sel: page.locator(sel).tap()
    ok("id===1&&!grants&&!watched&&!calls.length&&!live&&!waveform")
    ev("panel(1)")
    ok("tools.open&&tools.scrollWidth<=tools.clientWidth+1&&!grants&&$('#testLED').disabled")
    tap('#testLink')
    ok("grants===1&&!watches.length")
    ev("permissionDenied()")
    ok("!live&&!watched&&!$('#ble-settings').hidden")
    tap('#ble-settings')
    tap('#testLED + button')
    ok('settings.join()=== "true,false"')
    ev("toggleLink();panel(0);permitted=true;bluetoothReady()")
    ok("!watched&&!watches.length")
    ev("panel(1);toggleLink();feed({},'noSamples')")
    ok("watched&&watches.length===1&&$('#connection').textContent.includes('No samples')&&$('#testLED').disabled")
    ev("feed()")
    ok("$('#left').textContent.includes('未检测到')&&$('#right').textContent.includes('未检测到')&&$('#level').textContent==='-67.9 dBFS'")
    ok("!calls.length&&tools.scrollWidth<=tools.clientWidth+1")
    ev("feed({active:true,flags:4,left:[3,75],right:[2,0],level:-470})")
    ok("$('#left').textContent==='≈ 75 bpm'&&$('#right').textContent.includes('Unsteady')&&$('#level').textContent==='-47.0 dBFS'&&$('#blow').textContent.includes('Blowing')")
    if os.getenv("XUN_SHOTS"):
        page.screenshot(path=Path(os.environ["XUN_SHOTS"])/("device-"+str(width)+".png"))
    ev("feed({flags:2,left:[-1,0],right:[4,0]})")
    ok("$('#right').textContent.includes('Saturated')&&$('#blow').textContent.includes('Clipping')")
    ev("feed({warm:true});")
    ok("$('#blow').textContent.includes('Warming')")
    ev("feed({masked:true,active:true})")
    ok("$('#blow').textContent.includes('Muted')")
    ev("feed({left:[3,0],right:[0,0]})")
    ok("!$('#left').textContent.includes('bpm')&&$('#right').textContent.includes('Waiting')")
    ev("feed({},'stale')")
    ok("!snapshot&&!levels.length&&$('#left').textContent==='—'&&$('#testLED').disabled")
    ev("feed();setMirror(false)")
    ok("!$('#syncWarning').hidden&&!mirror&&!$('#testLED').disabled")
    tap("#syncWarning")
    ok("$('#syncWarning').hidden&&mirror")
    ev("feed();testLED()")
    wait("calls.length>=3")
    ev("panel(0)")
    ok("!testing&&!emitting&&calls.at(-1)[1]===0&&watched")
    ev("panel(1);letBefore=ticket;toggleLink();toggleLink();pollBoard(letBefore)")
    ok("ticket!==letBefore&&watched&&!testing")
    for status in ('disabled','notFound','protocol','scanError','unsupported','lost'):
        ev(f"feed({{}},'{status}')")
        ok(f"!watched&&response==='{status}'&&!snapshot&&!emitting&&$('#testLED').disabled")
        ev("toggleLink()")
    ev("feed();testLED();leaveScreen();returnToScreen()")
    ok("!watched&&!live&&!snapshot&&!testing&&calls.at(-1)[1]===0&&!watches.at(-1)[0]")
    assert not errors, errors
    if not thorough:
        print("Permissions and device UI OK",lang,theme,width,flush=True)
        return
    ev("feed();toggleLink();feed();calls=[];testLED()")
    wait("!testing",timeout=6000)
    ok("calls.length>20&&calls.at(-1)[1]===0&&calls.at(-1)[2]===0&&calls.every(p=>p[2]>=0&&p[2]<=1000)&&Math.max(...calls.map(p=>p[2]))>980")
    ok("calls.findIndex(p=>p[1]===2)>0&&calls.slice(0,-1).every(p=>p[1]===1||p[1]===2)")
    ev("panel(0);alter('t9',-100);alter('t10',140)")
    ok("durations[9]===1&&durations[10]===120")
    ev("alter('t9',2);alter('t10',2);panel(1);setMirror(true);setWave(true);calls=[];startAt(9)")
    wait("id===9&&auto",timeout=25000)
    ev("feed({active:true,flags:4})")
    wait("calls.some(x=>x[1]===1)",timeout=1850,polling=45)
    ok("id===9&&watched&&!live&&!!$('#ui .signal')")
    wait("id===10&&calls.some(x=>x[1]===2)",timeout=4500)
    ev("feed({},'stale')")
    wait("completed===1&&id===9",timeout=4500)
    ok("!live&&!snapshot&&$('#ui .signal').classList.contains('idle')")
    ev("jump(1);panel(1);feed({flags:4,active:true});source(true);startAt(9)")
    wait("id===9&&live")
    page.wait_for_timeout(360)
    ok("id===9&&!armed&&!completed")
    for flag in ("warm:true","masked:true","flags:1"):
        ev("feed({"+flag+",active:true})")
        page.wait_for_timeout(380)
        ok("!armed&&completed===0&&id!==10")
    ev("feed()")
    wait("id===9&&armed")
    ev("feed({flags:4,active:true})")
    wait("id===10")
    ev("feed({flags:4,active:true,reset:true})")
    wait("id===9&&!armed&&!completed")
    ev("feed()")
    wait("armed")
    ev("feed({flags:4,active:true})")
    wait("id===10")
    ev("feed({},'retry')")
    ok("id===22&&!snapshot&&!completed&&!emitting")
    ev("feed({flags:4,active:true})")
    page.wait_for_timeout(300)
    ok("id===9&&!armed&&!completed")
    for i in (1,2,3):
        ev("feed()")
        wait("armed&&id===9")
        ev("feed({flags:4,active:true})")
        wait("id===10")
        ev("feed()")
        wait(f"completed==={i}")
    ok("id===11&&watched&&!emitting&&calls.at(-1)[1]===0")
    ev("jump(1);panel(1);feed({},'permission')")
    ok("!watched&&!live&&!snapshot&&permissionBlocked")
    assert not errors, errors
    print("Timed demo, lamp, sensor edges, recovery and stop OK",lang,theme,width,flush=True)

if __name__ == '__main__':
    with ZipFile(Path(__file__).resolve().parents[1]/"build/BreatheByEar.apk") as apk, sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
        for w,h,lang,theme,full in [(320,640,'en','C',False),(440,900,'zh','E',False),(390,844,'en','E',True),(410,900,'zh','C',True)]:
            page=browser.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
            page.set_default_timeout(4900)
            check(page,apk,w,lang,theme,full)
            page.close()
        browser.close()
