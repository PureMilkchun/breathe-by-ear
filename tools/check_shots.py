"""Touch, navigation, cue and LED regressions using the actual APK and an in-memory BLE double."""
from pathlib import Path
import os
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
from check_console import open_app, wait_for
from check_device import instrument

def run(browser,apk,w,h,theme,lang):
    p,errors=open_app(browser,apk,w,h,theme,lang)
    ev=p.evaluate
    def tap(s):
        p.locator(s).tap()
    def check(s):
        assert ev(s), (s,errors,ev("[id,auto,tools.open,currentTab,shots.active,document.body.className,shots.linked,rgb.length,rgb.at(-1),commands.at(-1)]"))
    def capture(name):
        if os.getenv("XUN_SHOTS"):
            p.screenshot(path=Path(os.environ["XUN_SHOTS"])/(theme+name+".png"))
    def trigger():
        p.touchscreen.tap(w-38,h-50)
    def longpress(x,y,ms):
        p.mouse.move(x,y)
        p.mouse.down()
        p.wait_for_timeout(ms)
        p.mouse.up()
    ev("localStorage.liveLamp='1'")  # previous version defaulted to streaming
    p.reload()
    assert ev("localStorage.liveLamp===undefined")
    ev(instrument)
    ev("""window.rgb=[];window.plans=[];
    Host.colors=(t,k,i,v,a,b)=>{rgb.push([k,v,a,b]);Host.instrument(t,k,i,v)};
    window.timers=[]; Host.program=(...a)=>plans.push(a);Host.timed=(...a)=>timers.push(a);
    window.origMedia=HTMLMediaElement.prototype.play;
    window.voices=[];
    HTMLMediaElement.prototype.play=function(){voices.push(Object.keys(BEA_SOUNDS).find(k=>this.src.endsWith(BEA_SOUNDS[k])));return origMedia.call(this)};
    window.savedLang=zh;applyPrefs({t9:1.5,t10:2,rounds:3,showMonitor:true});
    manual=true;setMirror(false);setSkip(true);panel()""")
    tap('#openShots')
    check("tools.open&&currentTab===5&&!watched&&!grants&&document.querySelectorAll('[data-shot]').length===18")
    check("$('#inside').scrollWidth<=$('#inside').clientWidth+1 && tools.scrollWidth<=innerWidth+1")
    capture("list")
    for cam,n in zip('ABCDE',[3,5,4,1,5]):
        tap('[data-camera="'+cam+'"]')
        check("document.querySelectorAll('[data-shot]').length==="+str(n))
    tap('[data-camera="all"]')
    tap('#shotOptions summary')
    check("$('#inside').scrollWidth<=$('#inside').clientWidth+1")
    capture("settings")
    tap('#shotOptions summary')
    # Arm without a connection. No autoplay. No visible watch/control overlay.
    tap('[data-shot="3"]')
    check("id===2&&!auto&&shots.active&&!shots.linked&&!tools.open&&$('#watchBar').hidden&&voices.length===0")
    p.touchscreen.tap(w//2,h//2)
    check("$('#shotMask').dataset.state==='ready'")
    trigger()
    check("$('#shotMask').dataset.state==='delay'&&voices.length===0")
    longpress(w-40,h-50,820)
    check("$('#shotMask').dataset.state==='ready'")
    p.wait_for_timeout(1330)
    check("voices.length===0&&!commands.length")
    longpress(w//2,59,1120)
    check("currentTab===5&&!shots.active&&tools.open&&$('#repeatShot')!==null")
    tap('.shotWait button:first-of-type')
    for i in [14,15,16]:
        tap('[data-shot="%d"]'%i)
        check("$('#shotMask').classList.contains('dark')&&!auto")
        trigger()
        ev("backPressed()")
    ev("""permitted=true;msg='online';f={boot:410,rgb:true,clock:true,extended:true,program:true,liveLight:true,left:[3,68],right:[1,0]};""")
    tap('#shotConnect')
    wait_for(p,"fresh()")
    check("$('#shotLink').textContent.includes('陶埙计时')")
    # The JS thread may be busy while the native BLE queue keeps receiving data.
    # An explicit arm reads that queue before deciding whether to light the prop.
    ev("timers.length=0;signalAt=performance.now()-680;shots.arm(3)")
    check("shots.linked&&timers.length===1&&timers[0][8]===30")
    ev("backPressed();timers.length=0;ageMs=700;signalAt=performance.now()-680;shots.arm(3)")
    check("!shots.linked&&timers.length===0")
    ev("ageMs=0")
    wait_for(p,"fresh()")
    check("!shots.linked&&timers.length===0")
    ev("backPressed()")
    for i in [1,2,3,4,5,6,7,8,9,10,11,12,13,17,18]:
        ev("voices.length=0;rgb.length=0;timers.length=0;plans.length=0;calls.length=0")
        tap('[data-shot="%d"]'%i)
        wait_for(p,'shots.active',22000)
        p.wait_for_timeout(260)
        check("!tools.open&&!auto&&shots.linked&&!manual&&mirror&&zh===false&&$('#shotMask').dataset.state==='ready'")
        check("voices.length===0 && $('#watchBar').hidden")
        if i in (1,2,3,4):
            check("timers.length===1 && timers[0][1]===1 && timers[0][3]===timers[0][4] && timers[0][8]===%d" % (40 if i==2 else 30))
        if i in (9,10):
            check("id===10&&timers.length===1&&timers[0][8]===100")
        if i==2:
            # Crossing the old standby cutoff must renew the same fixed pose.
            ev("shots.tick(performance.now()+31000)")
            check("timers.length===2&&timers[1].join()===timers[0].join()&&calls.length===cutCount")
        if i==13:
            p.wait_for_timeout(1600)
            check("id===15&&shots.shortReview")
            capture("13")
        ev("window.cutCount=calls.length")
        if i==2:
            p.touchscreen.tap(w//2,round(h*.47))
            wait_for(p,"!$('#tapIcon')",1400)
            xy=ev("(()=>{let r=$('#ui .action').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
            p.touchscreen.tap(*xy)
        else:
            trigger()
        p.wait_for_timeout(150)
        if i in (2,3,4,5,7,8,9,10,12):
            expected={2:"hold",3:"hold",4:"shotThumbs",5:"shotAsk",7:"in2",8:"in2",9:"out2",10:"out2",12:"shotEar"}[i]
            check("voices.join(',')==='"+expected+"'")
        if i in (1,6,13,17,18):
            check("voices.length===0")
        if i in (7,8,18):
            check("id===9&&auto")
            if i==18:check("$('#shotMask').classList.contains('dark')")
            # A software-rendered touch can take longer than the entire rise,
            # especially behind the opaque mask in 18. Check the actual turn
            # time against the original plan even if the tap returns late.
            ev("window.riseAt=bench.atPhase(9);window.riseMs=durations[9]*1000")
            check("Number.isFinite(riseAt)&&riseMs===plans[0][4]")
            p.touchscreen.tap(w//2,h//2)
            check("auto&&bench.atPhase(9)===riseAt&&(id===9||id===10)")
            wait_for(p,"id===10&&auto")
            check("stageStart>=riseAt+riseMs-3&&plans.length===1")
            wait_for(p,"id===11&&!auto")
            check("plans.length===1&&plans[0][1]===43&&plans[0][7]===1&&timers.length===0&&calls.length===cutCount")
            if i!=18:check("voices.join(',')==='in2,out2'")
            else:check("voices.length===0")
        if i in (9,10):
            check("timers.length===2&&timers[1][1]===2&&timers[1][3]===2000&&timers[1][10]===1")
            wait_for(p,"id===11&&!auto")
            check("timers.length===2&&plans.length===0&&calls.length===cutCount")
        if i==1:
            wait_for(p,"$('#shotMask').dataset.state==='held'",11000)
            check("timers.length===4&&timers[1][1]===1&&timers[2][1]===2&&timers[2][3]===2850&&timers[3][8]===30")
        if i==2:
            # Finishing the voice must not extinguish the prop or replay audio.
            wait_for(p,"$('#shotMask').dataset.state==='held'",12000)
            ev("shots.tick(performance.now()+32000)")
            check("shots.linked&&id===2&&voices.join(',')==='hold'&&timers.length>=4")
            check("timers.every(t=>t.join()===timers[0].join())&&calls.length===cutCount")
        if i==4:
            wait_for(p,"$('#shotMask').dataset.state==='held'")
            check("timers.length===2&&timers[1][1]===2&&timers[1][3]===3600&&timers[1][10]===0")
        if i==11:
            wait_for(p,"id===12&&voices[0]==='shotEar'")
        if i==12:
            check("id===12&&!timers.length&&calls.length===cutCount")
            wait_for(p,"id===13&&voices.join(',')==='shotEar,earTake'",6200)
            # Three notes, each with its own board-clock rise and fall.
            wait_for(p,"$('#shotMask').dataset.state==='held'",10000)
            check("speech.ended&&$('.track').style.getPropertyValue('--at')==='100%'")
            check("timers.map(t=>t[1]).join()==='1,2,1,2,1,2'&&calls.length>cutCount")
            check("timers.every(t=>t[3]>=1000&&t[4]<t[3]&&t[10]===0)")
        if i==17:
            wait_for(p,"$('#rateLeft').textContent.includes('68')")
            p.wait_for_timeout(700)
            capture('17')
            ev("ageMs=500")
            wait_for(p,"!$('#rateLeft').textContent.includes('68')")
            ev("ageMs=0")
            wait_for(p,"fresh()")
        check("rgb.length===0 && calls.every(c=>c[1]===0) && commands.every(c=>c[1]===0||c[1]===33)")
        ev('backPressed()')
        if i==2:
            check("calls.length>cutCount&&calls.at(-1)[1]===0")
        check("tools.open&&currentTab===5&&!shots.active&&zh===savedLang&&manual&&!mirror&&tune.showMonitor&&id===1")
        assert not errors,errors
        print(theme,lang,i,"OK",flush=True)
    # Imported dim settings and the skip-icon path must still use both configured strip peaks.
    ev("$('#shotOptions').open=true")
    check("$('#openGlow').value==='40'&&$('#shotOpenPeak').textContent==='40%'")
    for brightness in (1,63,100):
        ev(f"$('#openGlow').value={brightness};$('#openGlow').dispatchEvent(new Event('input'))")
        check(f"$('#shotOpenPeak').textContent==='{brightness}%'&&JSON.parse(localStorage.shoot21).openGlow==={brightness}")
        check(f"document.querySelector('[data-shot=\"2\"] .takeHint').textContent==='{brightness}%'")
    ev("shots.set('icon',false);shots.set('glow',5);tune.ceiling=42;timers.length=0;shots.arm(2)")
    wait_for(p,"shots.linked&&timers.length===1")
    check("!$('#tapIcon')&&timers[0][8]===100&&timers[0][5]===stripColor.pack(0)&&timers[0][6]===stripColor.pack(1)")
    ev("shots.tick(performance.now()+45000)")
    check("timers.length===2&&timers[0].join()===timers[1].join()")
    ev("backPressed();timers.length=0;shots.arm(3)")
    wait_for(p,"shots.linked&&timers.length===1")
    check("timers[0][8]===2&&tune.ceiling===42")
    ev("backPressed();tune.ceiling=100;shots.set('glow',30);shots.set('icon',true)")
    # Standalone program must contain just one round.
    ev("plans.length=0;shots.set('audio',false);shots.set('fullSide',true);shots.set('english',false);shots.arm(9)")
    wait_for(p,"shots.active")
    check("zh&&id===9&&!auto")
    trigger()
    check("plans.length===1&&plans[0][7]===1")
    wait_for(p,"id===10&&auto")
    wait_for(p,"id===11&&!auto")
    check("plans.length===1")
    ev("backPressed();shots.arm(3)")
    trigger()
    ev("leaveScreen()")
    check("!watched&&!auto&&!shots.active&&tools.open&&currentTab===5")
    ev('returnToScreen();tools.close()')
    check("!tools.open&&id===1&&zh===savedLang&&manual&&!mirror&&tune.showMonitor")
    assert not errors,errors
    p.close()

if __name__=="__main__":
    with ZipFile(Path(__file__).resolve().parents[1]/"build/BreatheByEar.apk") as apk,sync_playwright() as pw:
        b=pw.chromium.launch(args=["--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"])
        for args in [(393,873,"C","zh"),(320,640,"E","en")]:
            run(b,apk,*args)
        b.close()
        print("All shot tests passed")
