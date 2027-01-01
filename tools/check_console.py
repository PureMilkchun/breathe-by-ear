"""Browser tests of the exact assets in the signed APK. Only simulated BLE data."""
from pathlib import Path
from zipfile import ZipFile
import time
import mimetypes
import os
import sys

from playwright.sync_api import sync_playwright
from check_device import bridge, origin

shots = os.getenv("XUN_SHOTS")


def open_app(browser, apk, width, height, look="C", lang="en"):
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=True,
                            is_mobile=True, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    def serve(route):
        if not route.request.url.startswith(origin):
            errors.append(route.request.url)
            return route.abort()
        filename = route.request.url[len(origin):]
        mime = "text/javascript" if filename.endswith(".js") else mimetypes.guess_type(filename)[0]
        if os.getenv("XUN_SOURCE") and "/" not in filename:
            body = (Path(__file__).resolve().parents[1]/"assets"/filename).read_bytes()
        else:
            body = apk.read("assets/" + filename)
        route.fulfill(body=body, content_type=mime)

    page.route("**/*", serve)
    page.add_init_script(bridge + """
        window.say=[], window.updateCalls=[];
        Host.voice=(...args)=>say.push(args);
        Host.update=zh=>updateCalls.push(zh);
        Host.answerUpdate=(v,ok)=>updateCalls.push([v,ok]);
        if(!localStorage.look)localStorage.look='"""+look+"""';
        if(!localStorage.lang)localStorage.lang='"""+lang+"""';
    """)
    page.goto(origin + "index.html")
    page.set_default_timeout(7500)
    assert page.evaluate("id===1&&!tools.open&&!watched&&!manual&&!grants"), errors
    return page, errors


def wait_for(page, expression, timeout=7500):
    limit = time.monotonic()+timeout/1000
    while time.monotonic()<limit:
        if page.evaluate(expression):
            return
        page.wait_for_timeout(55)
    raise AssertionError((expression, page.evaluate("[id,auto,tools.open,round,wind.info(),activeClip]")))


def capture(p, name):
    if shots:
        p.screenshot(path=Path(shots)/(name+".png"))


def layout(browser, apk):
    for w, h, look, lang in ((320, 600, "E", "zh"), (360, 740, "C", "en"),
                             (393, 852, "C", "en"), (432, 920, "E", "zh"),
                             (640, 360, "C", "en")):
        p, errors = open_app(browser, apk, w, h, look, lang)
        ev = p.evaluate
        p.mouse.move(w/2, h*.09)
        p.mouse.down()
        wait_for(p, "tools.open", timeout=3000)
        p.mouse.up()
        assert ev("$('#screen').inert&&$('#tools').tagName==='DIV'")
        assert p.locator('[data-tool]').count() == 5
        p.locator('.appMore:not(.shotEntry)').tap()
        p.locator('[data-tab="0"]').tap()
        assert p.locator('[data-scene]').count() == 24
        for tab in (0, 3, 4, 2, 1):
            p.locator(f"[data-tab='{tab}']").tap()
            if tab == 1:
                ev("permitted=true;toggleLink();feed({left:[3,71],right:[2,0],level:-477,tick:4242})")
                ev("""levels=Array.from({length:32},(_,i)=>.1+Math.abs(Math.sin(i*.47)*Math.sin(i*.13))*.83);updateMeter()""")
            if tab == 0:
                ev("pickScene(9);scrub(36)")
            assert ev(f"tools.open&&currentTab==={tab}&&tools.clientWidth===innerWidth&&tools.clientHeight===innerHeight")
            overflow = ev("""[tools,$('#inside'),...document.querySelectorAll('#tools button,#tools .choices,#tools .paramHead,#tools .slot,#tools .dock')]
              .filter(el=>el.clientWidth && el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.innerText,el.scrollWidth-el.clientWidth])""")
            assert not overflow, (w, tab, overflow)
            assert ev("""[...tools.querySelectorAll('button')].every(b=>b.hidden||!b.clientWidth||b.getBoundingClientRect().height>=43)""")
            if w in (393, 320, 432):
                capture(p, f"tab-{w}-{tab}")
            ev("$('#inside').scrollTop=99999")
            if w == 393:
                capture(p, f"end-{tab}")
            assert ev("$('#inside').scrollTop+$('#inside').clientHeight>=$('#inside').scrollHeight-2")
        p.locator('#close').tap()
        assert ev("!tools.open&&!$('#screen').inert&&id===1")
        assert not errors, errors
        print("Five full viewport pages", w, h, look, lang, flush=True)
        p.close()


def scenes(browser, apk):
    p, errors = open_app(browser, apk, 393, 852)
    ev = p.evaluate
    tap = lambda s: p.locator(s).tap()
    wait = lambda s: wait_for(p, s, timeout=24000)
    for n in range(1, 25):
        ev("panel(0)")
        tap(f'[data-scene="{n}"]')
        tap('#preview')
        assert ev(f"!tools.open&&!auto&&id==={n}&&!!$('#ui').children.length"), (n, errors)
    ev("panel(3);timingPreset(1,1,2);alter('t3',1);alter('thought5',.1);alter('t5',1);panel(0);pickScene(3)")
    tap("#repeat")
    wait("id===3&&auto&&loopMode==='single'")
    start = ev('run')
    p.wait_for_timeout(1450)
    assert ev(f"id===3&&run>{start}")
    ev("panel(0);pickScene(5);scrub(55);playHere()")
    assert ev("id===5&&auto&&!$('.thinking')")
    wait("id===6")
    ev("panel(0);pickScene(9);setRound(1);scrub(24);playHere()")
    wait("id===9&&auto&&round===2")
    wait("id===10&&auto&&round===2")
    wait("id===11&&completed===2")
    ev("panel(0);chosenRound=1;startAt(9,'cycle')")
    wait("id===10&&round===2")
    wait("id===9&&round===1&&completed===0")
    ev("panel(0);alter('t9',6);alter('t10',3);pickScene(9);scrub(31);playHere()")
    wait("id===9&&round===1")
    p.wait_for_timeout(280)
    ev("panel(2);language(true);setTheme('E');panel(0)")
    t = ev("holdMark.elapsed")
    assert 1.8 <= t <= 3.6, t
    p.wait_for_timeout(600)
    assert ev("holdMark.elapsed") == t and ev("zh&&design==='E'&&tools.open")
    tap("#close")
    wait("wind.prepared()&&auto&&id===9&&!tools.open")
    assert ev("wind.info()[2]") >= t-.05
    ev("panel(0);scrub(66);backPressed()")
    assert 3.9 <= ev("wind.info()[2]") <= 5.5
    ev("panel(0)")
    tap("#holdMode")
    ev("startAt(9)")
    wait("id===9&&manual&&auto")
    p.mouse.move(150, 470)
    p.mouse.down()
    wait("id===10")
    p.wait_for_timeout(3450)
    assert ev("id===10&&auto&&round===1")
    p.mouse.up()
    wait("id===9&&round===2")
    p.mouse.down()
    wait("id===10")
    ev("panel(1)")
    p.mouse.up()
    ev("backPressed()")
    assert ev("!tools.open&&id===9&&manual&&round===2")
    ev("panel(1);source(false);panel(0);setSkip(false);startAt(3)")
    p.touchscreen.tap(200, 220)
    assert ev("id===3")
    ev("panel(0);setSkip(true);tools.close()")
    p.touchscreen.tap(200, 220)
    wait("id===4")
    assert not errors, errors
    p.close()
    print("All 24 stages, hold, scrub, pause, loops, step skip OK", flush=True)


def preferences(browser, apk):
    p, errors = open_app(browser, apk, 393, 852)
    ev = p.evaluate
    tap = lambda s: p.locator(s).tap()
    ev("panel(3)")
    def enter(k, x):
        el = p.locator("#v_"+k)
        el.fill(str(x))
        el.press("Enter")
    enter("t9", 12.3)
    enter("t10", 125)
    enter("rounds", 120)
    assert ev("durations[9]===12.3&&durations[10]===120&&tune.rounds===99")
    ev("alter('t9',10);alter('t10',14.5);alter('rounds',4);panel(2)")
    tap('[data-theme="E"]')
    tap('#toChinese')
    tap('[data-pick="shape2"]')
    tap('#sw-showClock')
    tap('#updateApp')
    assert ev("tune.shape===2&&tune.showClock&&updateCalls.length===1&&updateCalls[0]")
    ev("updateReady('1.6.1')")
    assert ev("!$('#updateOffer').hidden&&updateCalls.length===1")
    tap('#updateOffer button:first-child')
    assert ev("$('#updateOffer').hidden&&updateCalls[1][0]==='1.6.1'&&!updateCalls[1][1]")
    ev("updateReady('1.6.1');panel(3);panel(2)")
    tap('#downloadApp')
    assert ev("updateCalls[2][1]&&$('#updateOffer').hidden&&updateCalls.length===3")
    tap('[data-save="1"]')
    ev("alter('rounds',1);setTheme('C');language(false)")
    tap('[data-load="1"]')
    assert ev("tune.rounds===4&&design==='E'&&zh&&tune.shape===2&&tune.showClock")
    p.reload()
    assert ev("tune.rounds===4&&design==='E'&&zh&&tune.shape===2&&tune.showClock&&durations[10]===14.5&&!manual")
    ev("panel(2);alter('hrvFirst',999);alter('hrvLast',112);alter('displayTime',5999);alter('displayCount',999);startAt(15)")
    for lang in ("zh", "en"):
        if lang == "en":
            ev("panel(2);language(false);tools.close()")
        assert ev("id===15&&$('session-review').shadowRoot.querySelector('.value').textContent.includes('999')")
        v = ev("""[...$('session-review').shadowRoot.querySelectorAll('.value,h1,.sheet,.stats>div')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.innerText)""")
        p.wait_for_timeout(1750)
        assert ev("""(()=>{const r=$('session-review').shadowRoot;
          return r.querySelector('.hrv .unit').getBoundingClientRect().right<r.querySelector('.graph').getBoundingClientRect().left &&
           r.querySelector('.stats .unit').getBoundingClientRect().right<=r.querySelector('.stats>div:nth-child(2)').getBoundingClientRect().left;})()""")
        capture(p, "extreme-"+lang)
        assert not v, v
    ev("panel(2)")
    tap('#resetAll')
    assert ev("tune.rounds===4")
    tap('#resetAll')
    assert ev("tune.rounds===3&&durations[9]===8&&durations[10]===12&&tune.shape===1&&!tune.showClock&&!!readSlot(1)")
    ev("panel(4)")
    tap('[data-sound="rain"]')
    wait_for(p, "clip&&!clip.paused")
    ev("alter('ambient',39)")
    assert abs(ev("clip.volume")-.39)<.005
    tap('[data-clip="ask"]')
    wait_for(p, "activeClip==='ask'&&clip&&!clip.paused")
    ev("alter('narration',52);alter('speed',125)")
    assert ev("Math.abs(clip.volume-.52)<.005&&clip.playbackRate===1.25")
    tap('[data-pick="languageCue2"]')
    tap('[data-clip="ask"]')
    assert ev("say.length===1&&say[0][1]===52&&say[0][2]===125")
    tap('[data-clip="xun"]')
    wait_for(p, "activeClip==='xun'&&clip&&!clip.paused")
    ev("panel(0)")
    assert ev("!clip&&!activeClip")
    ev("startAt(1);panel(4);audioChoice('ocean');tools.close()")
    wait_for(p, "!tools.open&&!clip&&bg&&!bg.paused&&playingSound==='ocean'")
    ev("panel(4);audioChoice('none');tools.close()")
    assert ev("amb==='none'&&(!bg||bg.paused)")
    assert not errors, errors
    p.close()
    print("Numeric input, persistence, presets, sample data, clips and voice levels OK",flush=True)


def device(browser, apk):
    p, errors = open_app(browser, apk, 393, 852)
    ev = p.evaluate
    ev("panel(1);permitted=true;toggleLink();feed();bench.go('light');bench.bright(34);bench.hold()")
    wait_for(p,"calls.length>=4")
    assert ev("calls.at(-1)[2]===340&&testing&&watched")
    ev("bench.bright(71)")
    wait_for(p,"calls.at(-1)[2]===710")
    ev("bench.cancel(true)")
    assert ev("calls.at(-1)[1]===0&&!testing&&!emitting")
    ev("bench.hold();panel(3)")
    assert ev("calls.at(-1)[1]===0&&!testing&&!emitting&&watched")
    ev("panel(1);bench.go('sync');alter('floor',13);alter('ceiling',66);alter('gamma',1.6);calls=[];bench.quick()")
    assert ev("!testing&&!calls.length&&$('#testLED').disabled")  # no automatic streaming on a legacy board
    ev("""window.plans=[];window.streams=[];window.segments=[]
       Host.colors=(...v)=>streams.push(v);Host.timed=(...v)=>segments.push(v);Host.program=(...v)=>plans.push(v)
       window.supported={boot:4,extended:true,rgb:true,clock:true,program:true,liveLight:true}
       feed(supported);bench.quick()""")
    wait_for(p,"plans.length===1&&!testing",timeout=6900)
    assert ev("plans[0][1]===44&&plans[0][4]===2000&&plans[0][5]===2000&&plans[0][10]===13&&plans[0][11]===66&&plans[0][12]===32&&!streams.length")
    # No board reports in this fixture. Only a timed rise may be retried.
    assert ev("segments.length===1&&segments[0][1]===1&&segments[0][3]===2000&&segments[0][4]>=420&&!testing")
    ev("segments.length=0;panel(2);setTheme('E');language(true);panel(1)")
    assert ev("watched&&watches.length===1&&fresh()")
    ev("alter('t9',2);alter('t10',2);alter('rounds',3);setWave(true);bench.film()")
    wait_for(p, "id===9&&auto&&wind.prepared()&&emitting",timeout=26000)
    assert ev("plans.length===2&&plans[1][1]===43&&plans[1][7]===3&&!streams.length")
    ev("feed({...supported,active:true,level:-250})")
    p.wait_for_timeout(380)
    assert ev("id===9&&auto&&!!$('#ui .signal')")
    wait_for(p,"id===10")
    ev("feed({...supported,active:false,level:-980})")
    p.wait_for_timeout(380)
    assert ev("id===10&&!completed")
    ev("panel();feed({...supported,level:-700})")
    p.wait_for_timeout(520)
    assert ev("tools.open&&id===10&&!completed&&!emitting&&watched")
    ev("tools.close()")
    wait_for(p,"id===9&&completed===1")
    assert ev("!streams.length&&!segments.length&&plans.length===3&&plans[2][2]===2")
    ev("feed({},'lost')")
    assert ev("!watched&&!emitting&&!testing&&auto&&!snapshot")
    ev("leaveScreen();returnToScreen()")
    assert ev("!auto&&id===1&&!watched")
    assert not errors,errors
    p.close()
    print("Steady light, curve, BLE retention, hands-free timing, disconnect and pause OK",flush=True)


def rehearsal(browser, apk):
    p, errors = open_app(browser, apk, 393, 852, "C", "en")
    ev=p.evaluate
    tap=lambda x:p.locator(x).tap()
    assert ev("$('#watchBar').hidden&&!tools.open")
    ev("panel(2)")
    tap("#sw-showMonitor")
    tap("#sw-showBrand")
    tap("#sw-showClock")
    ev("panel(3)")
    p.locator('[data-caption="4"]').fill("I need a moment <to think>.")
    p.locator('[data-caption="6"]').fill("The light feels warm.")
    ev("panel(0);pickScene(4);preview()")
    assert ev("$('#ui .quote').textContent.includes('<to think>')&&!$('#ui .quote to')")
    assert ev("getComputedStyle($('#ui .nav')).visibility==='hidden'&&!$('#watchBar').hidden")
    tap('#watchBar')
    assert ev("tools.open&&holdMark.page===4")
    ev("panel(2);language(true);panel(0);pickScene(4);preview()")
    assert ev("!$('#ui .quote').textContent.includes('think')")
    ev("panel(2);language(false);panel(0);pickScene(6);preview()")
    assert ev("$('#ui .quote').textContent.includes('warm.')")
    ev("panel(3);timingPreset(6,2,6);panel(0);pickScene(9);scrub(36);playHere()")
    wait_for(p,"id===9&&!!$('#ui .remaining')&&$('#watchBar').textContent.includes('1/6')",28000)
    capture(p, "monitor")
    tap('#watchBar')
    assert ev("holdMark.playing&&id===9&&$('#watchBar').hidden")
    capture(p, "paused")
    tap('.appMore:not(.shotEntry)')
    tap('[data-tab="0"]')
    tap('#finishRound')
    wait_for(p, "completed===1&&id===11",13000)
    ev("panel(2);panel(3);clearLines();panel(0);pickScene(4);preview()")
    assert ev("!$('#ui .quote').textContent.includes('think>')")
    ev("panel(4);decide('languageCue',1)")
    assert ev("Object.keys(BEA_SOUNDS).every(k=>!!document.querySelector('[data-clip='+k+']'))")
    for key in ev("Object.keys(BEA_SOUNDS)"):
        ev(f"audition('{key}')")
        wait_for(p, "clip&&!clip.paused&&clip.currentTime>0.02")
    ev("panel(2);alter('showMonitor',false);startAt(1)")
    assert ev("!clip&&$('#watchBar').hidden&&id===1")
    ev("panel(3);alter('thought5',.8);alter('t5',1);alter('typing',80);startAt(5)")
    assert ev("!!$('.thinking')&&$('.type').style.visibility==='hidden'")
    wait_for(p,"!$('.thinking')&&$('.type').style.visibility===''")
    ev("panel(2);alter('showClock',false);alter('showRound',false);alter('showCue',false);startAt(10)")
    wait_for(p,"id===10&&wind.info()[0]")
    assert ev("!$('#ui .remaining')&&getComputedStyle($('#ui h1')).visibility==='hidden'&&getComputedStyle($('#ui .cycle')).visibility==='hidden'")
    assert not errors,errors
    p.close()
    print("Local captions, rehearsal bar, wrap-up, all project sounds and overlays OK",flush=True)


def motions(browser, apk):
    p, errors = open_app(browser, apk, 393, 852)
    ev = p.evaluate
    for design in ("C", "E"):
        for shape in (0, 1, 2):
            ev(f"panel(2);setTheme('{design}');alter('shape',{shape});panel(0);pickScene(9);scrub(49);preview()")
            wait_for(p, "wind.prepared()",timeout=38000)
            assert ev("wind.info()[0]&&!wind.info()[1]&&wind.info()[4]===0"), (design,shape,ev("wind.info()"))
            p.wait_for_timeout(280)
            capture(p, f"art-{design}{shape}")
            assert ev("!auto&&!emitting&&!calls.length")
            print("GPU ready",design,shape,flush=True)
    assert not errors,errors
    p.close()


if __name__ == "__main__":
    with ZipFile(Path(__file__).resolve().parents[1]/"build/BreatheByEar.apk") as apk, sync_playwright() as pw:
        browser=pw.chromium.launch(args=["--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"])
        for case in (layout, preferences, motions, scenes, device, rehearsal):
            if len(sys.argv)==1 or case.__name__ in sys.argv[1:]:
                case(browser, apk)
        browser.close()
