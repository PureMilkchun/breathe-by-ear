"""Exercise preview selection, explicit adoption and legacy controls using APK assets."""
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
from check_console import open_app,wait_for
from check_device import instrument

def exercise(browser,apk,width,height,theme,lang):
    p,errors=open_app(browser,apk,width,height,theme,lang)
    run=p.evaluate
    def connect():
        run(instrument)
        run("""window.segCalls=[];window.programs=[];window.softCalls=[];window.colorsSent=[];
          Host.timed=(...v)=>segCalls.push(v);Host.program=(...v)=>programs.push(v)
          Host.smooth=(...v)=>softCalls.push(v);Host.detach=()=>{};Host.colors=(...v)=>colorsSent.push(v)
          panel(1);permitted=true;toggleLink();
          feed({boot:240,rgb:true,clock:true,extended:true,program:true,liveLight:true})""")
        wait_for(p,"fresh()&&bench.clockReady()&&!$('#testLED').disabled")
    def press(b):
        p.locator('#'+b).tap()
    connect()
    assert run("tune.smoothTest&&!tune.smoothScene&&$('#curveSmooth').getAttribute('aria-pressed')==='true'")
    assert run("$('#inside').scrollWidth<=$('#inside').clientWidth+1&&$('#applyCurve').getBoundingClientRect().bottom<=$('.dock').getBoundingClientRect().top+1")
    press('curveOld')
    assert run("!tune.smoothTest&&!tune.smoothScene&&$('#applyCurve').disabled")
    press('curveSmooth')
    assert run("tune.smoothTest&&!tune.smoothScene&&!$('#applyCurve').disabled&&!softCalls.length")
    # Merely selecting a preview must not change a new shoot or persist a new default.
    p.reload()
    connect()
    assert run("tune.smoothTest&&!tune.smoothScene")
    press('testTake')
    wait_for(p,"bench.take&&id===9&&!preparing&&softCalls.length>0",timeout=30000)
    assert run("softCalls.length===1&&softCalls[0][3]===8000&&softCalls[0][4]===12000&&softCalls[0][5]===-500&&softCalls[0][6]===1&&!programs.length&&!segCalls.length")
    press_stop=lambda:p.locator('#syncTake button').tap()
    press_stop()
    assert run("!bench.take&&!tune.smoothScene&&commands.at(-1)[1]===0")
    press('curveOld')
    press('testTake')
    wait_for(p,"bench.take&&id===9&&!preparing&&programs.length>0",timeout=17000)
    assert run("programs.length===1&&programs[0][1]===43&&programs[0].slice(4).join()===softCalls[0].slice(3).join()")
    press_stop()
    press('curveSmooth')
    press('applyCurve')
    assert run("tune.smoothScene&&$('#applyCurve').disabled&&!colorsSent.length")
    p.reload()
    connect()
    assert run("tune.smoothTest&&tune.smoothScene")
    # The fixed four-second test and the standalone offline test keep their original protocols.
    press('testLED')
    assert run("programs.length===1&&programs[0][1]===44&&programs[0][4]===2000&&programs[0][5]===2000&&!softCalls.length")
    press('testLED')
    run("bench.solo()")
    assert run("programs.at(-1)[1]===45&&!softCalls.length")
    run("bench.cancel(true)")
    press('curveOld')
    assert run("!tune.smoothTest&&tune.smoothScene")
    press('applyCurve')
    assert run("!tune.smoothScene&&$('#applyCurve').disabled")
    # 02.9 with CLOCK only still gets local cosine rather than sampled RGB.
    run("feed({boot:240,rgb:true,clock:true,extended:true,program:false,liveLight:false})")
    wait_for(p,"fresh()&&!bench.canRun()&&bench.clockReady()")
    press('curveSmooth')
    press('testTake')
    wait_for(p,"id===9&&bench.take&&segCalls.length===1",timeout=27000)
    assert run("segCalls[0][1]===1&&segCalls[0][10]===0&&!colorsSent.length")
    press_stop()
    assert not errors,errors
    print('Preview, adopt, restore, fixed test, offline and old firmware OK',theme,lang,width,flush=True)
    p.close()

if __name__=='__main__':
    with ZipFile(Path(__file__).resolve().parents[1]/'build/BreatheByEar.apk') as apk,sync_playwright() as pw:
        b=pw.chromium.launch(args=['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
        for size in [(390,844,'C','en'),(320,640,'E','zh')]:
            exercise(b,apk,*size)
        b.close()
