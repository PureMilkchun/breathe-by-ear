"""Run on a built APK. No prompts, sensors or light packets leave the test browser."""
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import mimetypes

origin = "https://appassets.androidplatform.net/"
bridge = """
window.calls=[],window.watches=[],window.lan=false,window.grants=0,window.settings=[]
window.Host={
 version:()=>'test',speak(){},canSpeak:()=>true,hasLAN:()=>lan,enableLAN(){grants++},
 watch:(ip,key)=>watches.push([ip,key]),settings:p=>settings.push(p),
 phase:(...args)=>calls.push(args),sentState:()=>!calls.length?'idle':calls.at(-1)[1]?'sent':'off'
}
window.samplePacket=(p={},ms=18,key=ticket)=>boardRead(key,{
 ok:true,fresh:true,warm:false,active:false,masked:false,flags:0,reset:false,
 levels:[-723,-611,-470],left:[3,75],right:[2,0],...p},ms)
window.assertMotion=cond=>{if(!cond)throw new Error("No current animation")}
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
    ok("id===1&&!grants&&!watched&&!calls.length&&!live&&!mirror&&!waveform")
    ev("panel(1)")
    ok("tools.open&&tools.scrollWidth<=tools.clientWidth+1")
    tap('#testLink')
    ok("grants===1&&!watches.length")
    ev("permissionDenied()")
    ok("!mirror&&!waveform&&!live&&!watched&&!$('#lan-settings').hidden")
    tap('#lan-settings')
    tap('.dev-actions button:first-child')
    ok('settings.join()=== "true,false"')
    ev("testMic();panel(0);lan=true;lanReady()")
    ok("!watched&&!watches.length&&!previewing")
    ev("panel(1);testMic()")
    ok("watched==='192.168.4.1'&&watches.length===1")
    ev("samplePacket({active:true,flags:4})")
    ok("$('#left').textContent==='≈ 75 bpm'&&$('#right').textContent.includes('Unsteady')&&$('#level').textContent==='-47.0 dBFS'&&$('#blow').textContent.includes('Blowing')")
    ok("!calls.length&&tools.scrollWidth<=tools.clientWidth+1")
    ev("samplePacket({flags:2,left:[-1,0],right:[4,0]})")
    ok("$('#left').textContent.includes('Offline')&&$('#right').textContent.includes('Saturated')&&$('#blow').textContent.includes('Clipping')")
    ev("samplePacket({warm:true});")
    ok("$('#blow').textContent.includes('Warming')")
    ev("samplePacket({masked:true});")
    ok("$('#blow').textContent.includes('Muted')")
    ev("samplePacket({fresh:false,levels:[],warm:true,masked:true})")
    ok("$('#left').textContent==='—'&&!levels.length")
    ev("samplePacket({},820)")
    ok("!levels.length&&response==='slow'")
    ev("boardRead(ticket,{error:'wifi'},10)")
    ok("$('#connection').textContent.includes('Wi-Fi')&&!levels.length")
    ev("window.old=ticket; $('#mic').value='8.8.8.8';saveAddresses()")
    ok("ticket===old&&micIP()==='192.168.4.1'")
    ev("$('#mic').value='10.0.2.2';saveAddresses();samplePacket({},10,old)")
    ok("ticket!==old&&!levels.length&&watched==='10.0.2.2'&&addr()==='192.168.4.1'")
    ev("resetAddress();testMic()")
    ok("!watched&&!levels.length&&micIP()===addr()")
    ev("testLED()")
    page.wait_for_timeout(190)
    ok("testing&&calls.length>1&&calls[0][1]===1&&!mirror")
    ev("panel(0)")
    ok("!testing&&!emitting&&calls.at(-1).slice(1).join()==='0,0,0,0,0'")
    ev("panel(1);testLED();leaveScreen()")
    ok("!testing&&!emitting&&!watched&&calls.at(-1)[1]===0")
    ev("returnToScreen();setMirror(true);setWave(true);samplePacket()")
    ok("!live&&waveform&&mirror&&watched&&levels.length===3")
    ev("tools.close()")
    page.wait_for_timeout(130)
    ok("!watched&&!levels.length&&watches.at(-1)[0]===''&&!testing")
    if not thorough:
        assert not errors, errors
        print("Link panel OK",lang,theme,width,flush=True)
        return
    ev("panel(1);calls=[];testLED()")
    wait("!testing",timeout=7500,polling=100)
    ok("calls.length>=28&&calls[0][1]===1&&calls.some(c=>c[1]===2)&&Math.max(...calls.map(c=>c[5]))>=980&&calls.at(-1)[1]===0")
    ev("panel(0);changeTime(9,-100);changeTime(10,-100);calls=[];startAt(9)")
    wait("id===9&&auto&&watched&&mirror&&waveform",timeout=13000)
    ev("samplePacket({active:true})")
    page.wait_for_timeout(350)
    ev("samplePacket({active:true})")
    ok("id===9&&!live&&calls.some(c=>c[1]===1&&c[3]===2000)&&!$('#ui .signal').classList.contains('idle')")
    ev("boardRead(ticket,{error:'offline'},20)")
    ok("id===9&&auto&&$('#ui .signal').classList.contains('idle')")
    wait("id===10",timeout=6400,polling=60)
    ev("samplePacket({active:false})")
    ok("completed===0&&calls.some(c=>c[1]===2&&c[2]===1&&c[3]===2000)")
    wait("id===9&&round===2",timeout=6700,polling=80)
    ev("backPressed()")
    ok("id===1&&!emitting&&!watched&&calls.at(-1)[1]===0&&calls.every(c=>c[4]<=c[3]&&c[5]>=0&&c[5]<=1000)")
    ev("panel(0);changeTime(9,120);changeTime(10,120);startAt(9)")
    ok("durations[9]===30&&durations[10]===30&&calls.at(-1)[3]===30000")
    ev("advance(9);leaveScreen()")
    ok("id===1&&!auto&&!emitting&&!watched&&calls.at(-1)[1]===0")
    ev("returnToScreen();durations[9]=durations[10]=2;panel(1);source(true);startAt(8)")
    def sample(active=False, wait=145, extra=''):
        page.wait_for_timeout(wait)
        ev("samplePacket({active:"+str(active).lower()+extra+"})")
    sample(True);sample(True)
    ok("id===8")
    ev("advance(8)")
    sample(True);sample(True)
    ok("id===9&&!armed")
    sample();sample()
    ok("armed")
    for _ in range(6):
        sample(False,320)
    ok("id===9&&wind.waiting()&&emitting")
    sample(True);sample(True)
    ok("id===10&&completed===0")
    sample(False,160,",masked:true")
    ok("id===22&&completed===0&&!emitting&&calls.at(-1)[1]===0")
    sample(True);sample(True)
    ok("id===9&&completed===0&&!armed")
    sample();sample();sample(True);sample(True)
    ok("id===10")
    sample(False,120,",reset:true")
    ok("id===9&&completed===0&&!armed")
    sample();sample()
    sample(True);sample(True)
    ok("id===10")
    wait("id===22",timeout=3800,polling=80)
    ok("completed===0&&!emitting&&!levels.length")
    ev('samplePacket({active:true,warm:true});samplePacket({active:true,flags:1})')
    ok("id===22")
    sample();sample();sample()
    ok("id===9&&armed")
    for i in range(3):
        if i:
            sample();sample()
        sample(True);sample(True)
        ok("id===10")
        sample();sample(False,120)
        ok("id===10")
        sample(False,210)
        ok(f"completed==={i+1}")
    ok("id===11&&!watched&&!emitting&&calls.at(-1)[1]===0")
    ev("backPressed();panel(1);startAt(9);boardRead(ticket,{error:'wifi'},15)")
    wait("id===22",timeout=4400,polling=60)
    ev("backPressed();panel(1);source(false);startAt(9);boardRead(ticket,{error:'permission'},0)")
    ok("id===9&&auto&&!live&&!watched&&!waveform&&!mirror")
    ev('backPressed()')
    page.reload()
    ok("id===1&&!live&&!watched&&!mirror&&!waveform")
    assert not errors, errors
    print("Lamp, timing, sensor edges and interruption OK",lang,theme,width,flush=True)

if __name__ == '__main__':
    with ZipFile(Path(__file__).resolve().parents[1]/"build/BreatheByEar.apk") as apk, sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
        for w,h,lang,theme,full in [(320,640,'en','C',False),(440,900,'zh','E',False),(390,844,'en','E',True),(410,900,'zh','C',True)]:
            page=browser.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
            page.set_default_timeout(4900)
            check(page,apk,w,lang,theme,full)
            page.close()
        browser.close()
