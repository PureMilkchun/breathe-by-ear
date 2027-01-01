"""Probe the actual quick-light UI in an isolated browser. No physical output."""
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
from check_device import instrument
from check_console import open_app, wait_for

def exercise(browser, apk, w, h, theme, locale):
    page,errors=open_app(browser,apk,w,h,theme,locale)
    js=page.evaluate
    js(instrument)
    js("""window.plans=[];window.phases=[];window.pixels=[];
        Host.program=(...args)=>plans.push(args);
        Host.timed=(...args)=>phases.push(args);
        Host.colors=(...args)=>pixels.push(args);
        panel(1);permitted=true;toggleLink()
        window.testHardware={boot:4,extended:true,clock:true,rgb:true,program:true,liveLight:true};
        feed(window.testHardware);ack=false""")
    wait_for(page,"fresh()&&!$('#testLED').disabled")
    press=lambda:page.locator("#testLED").tap()
    # A confirmed, custom-colour run. The app must not send more phases.
    js("bench.go('light');stripColor.choose(0);stripColor.level(31);stripColor.color('4879EE');bench.go('sync')")
    press()
    assert js("plans.length===1&&plans[0][1]===44&&plans[0][6]===0&&plans[0][8]===stripColor.pack(0)")
    js("feedback=[3,plans[0][3],153,1,3,0,0,0,0,0];ack=true;pollBoard(ticket)")
    wait_for(page,"$('#boardPower').innerText==='15%'")
    page.wait_for_timeout(670)
    assert js("!phases.length&&!pixels.length&&testing")
    press()
    assert js("!testing&&commands.at(-1)[1]===0")
    # Losing an immediate cue then tapping Stop must never launch a deferred retry.
    js("ack=false;plans=[]")
    press()
    press()
    page.wait_for_timeout(540)
    assert js("!testing&&plans.length===1&&!phases.length&&commands.at(-1)[1]===0")
    # Lose a whole program. Only the two short phase packets may replace it.
    js("plans=[]")
    press()
    wait_for(page,"phases.length===1")
    assert js("phases[0][1]===1&&phases[0][3]===2000&&phases[0][4]>=420&&phases[0][10]===0")
    assert js("$('#boardPower').innerText==='—'&&$('#appPower').innerText==='—'")
    js("feedback=[3,plans[0][3],899,1,3,0,0,0,0,0];ack=true;pollBoard(ticket)")
    assert js("$('#boardPower').innerText==='—'")  # late status from the replaced plan
    js("feedback=[3,phases[0][2],996,1,3,0,0,0,0,0];pollBoard(ticket)")
    wait_for(page,"phases.length===2",timeout=3500)
    assert js("phases[1][1]===2&&phases[1][3]===2000&&phases[0][2]!==phases[1][2]&&!pixels.length")
    js("feedback=[3,phases[1][2],435,2,3,0,0,0,0,0];pollBoard(ticket)")
    wait_for(page,"!testing&&!$('#testLED').disabled",timeout=4000)
    assert js("$('#checkName').innerText.includes('均有回传')&&$('#syncHint').innerText.includes('分段')")
    # Neither packet is confirmed. Never issue the bright second phase.
    js("ack=false;phases=[];plans=[]")
    press()
    wait_for(page,"!testing&&!$('#testLED').disabled",timeout=3300)
    assert js("plans.length===1&&phases.length===1&&phases[0][1]===1&&!pixels.length&&commands.at(-1)[1]===0")
    assert js("$('#checkName').innerText.includes('未收到启动')&&$('#syncHint').innerText.includes('没有收到')&&$('#boardPower').innerText==='—'")
    assert js("!$('#checkReturn').innerText.includes('0.5')")
    assert js("$('#inside').scrollWidth<=$('#inside').clientWidth+1")
    # Token echo alone must not advance a test if the driver never reports a lit strip.
    js("plans=[];phases=[];ack=true")
    press()
    js("feedback=[3,plans[0][3],0,1,0,0,0,0,0,0];pollBoard(ticket)")
    wait_for(page,"phases.length===1",timeout=2200)
    assert js("phases[0][4]>=780&&$('#appPower').innerText==='—'")
    js("feedback=[3,phases[0][2],0,1,0,0,0,0,0,0];pollBoard(ticket)")
    wait_for(page,"!testing&&!$('#testLED').disabled",timeout=2500)
    assert js("$('#checkName').innerText.includes('未报亮')&&phases.length===1&&commands.at(-1)[1]===0")
    # Isolate telemetry gaps in each remaining portion of the same program.
    for gap in ('渐暗','熄灯','偏低'):
        js("phases=[];plans=[];ack=true")
        press()
        js("feedback=[3,plans[0][3],"+('275' if gap=='偏低' else '955')+",1,3,0,0,0,0,0];pollBoard(ticket)")
        wait_for(page,"$('#appPower').innerText!=='—'")
        if gap!='渐暗':
            js("feedback[2]=45;feedback[3]=2;pollBoard(ticket)")
        if gap!='熄灯':
            js("feedback[2]=0;feedback[3]=0;feedback[4]=0;pollBoard(ticket)")
        wait_for(page,"!testing&&!$('#testLED').disabled",timeout=6800)
        assert gap in js("$('#checkName').innerText"),js("$('#checkName').innerText")
        assert js("phases.length===0&&!pixels.length")
    js("ack=false")
    # A deliberate zero output is respected, never silently overridden.
    js("bench.go('light');stripColor.level(0);bench.go('sync')")
    assert js("$('#testLED').disabled&&$('#syncHint').innerText.includes('为零')")
    js("bench.go('light');stripColor.level(22);bench.go('sync')")
    assert js("!$('#testLED').disabled")
    js("phases=[];plans=[]")
    press()
    js("bench.go('audio')")
    page.wait_for_timeout(510)
    assert js("!testing&&!phases.length&&!pixels.length&&commands.at(-1)[1]===0")
    assert not errors,errors
    print('Quick light OK',w,h,theme,locale,flush=True)
    page.close()

if __name__=='__main__':
    with ZipFile(Path(__file__).resolve().parents[1]/'build/BreatheByEar.apk') as apk,sync_playwright() as p:
        browser=p.chromium.launch(args=['--enable-unsafe-swiftshader'])
        for settings in [(390,844,'C','en'),(320,640,'E','zh')]:
            exercise(browser,apk,*settings)
        browser.close()
