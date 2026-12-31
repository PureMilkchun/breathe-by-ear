"""Exercise the Android release assets, without touching physical devices."""
from check_console import open_app, wait_for
from check_device import instrument
from playwright.sync_api import sync_playwright
from zipfile import ZipFile
from pathlib import Path


def color_test(page, errors):
    js = page.evaluate
    tap = lambda sel: page.locator(sel).tap()
    js(instrument)
    js("""window.colors=[]
    Host.colors=(t,k,id,l,a,b)=>{colors.push([k,l,a,b]);Host.instrument(t,k,id,l)}
    panel();permitted=true;toggleLink();feed({extended:true,rgb:true})""")
    wait_for(page, "fresh() && snapshot.rgb")
    tap('[data-tool="light"]')
    assert js("!$('#palette').hidden && !colors.length")
    tap('#match')
    js("stripColor.color('FF0000');stripColor.level(40)")
    tap('#colorB')
    js("stripColor.color('0000FF');stripColor.level(70)")
    assert js("!colors.length")
    tap('#steady')
    wait_for(page, "colors.length>0")
    assert js("colors[0]") == [5,1000,0x006600,179]
    js("stripColor.sequence('RGB')")
    wait_for(page, "colors.at(-1)[2]===0x660000")
    tap('#strip4')
    wait_for(page, "colors.at(-1)[0]===4")
    page.locator('#spectrum').tap(position={'x':12,'y':15})
    wait_for(page, "colors.at(-1)[3]!==179")
    tap('#offNow')
    assert js("!testing && commands.at(-1)[1]===0")
    saved = js("localStorage.stripV1")
    page.reload()
    js("panel();bench.go('light')")
    assert js("localStorage.stripV1") == saved
    assert js("$('#peakValue').textContent==='40%' && $('#hexCode').value==='#FF0000' && $('#wireOrder').value==='RGB'")
    assert js("inside.scrollWidth<=inside.clientWidth+1 && !watched")
    js("permitted=true;toggleLink();feed({extended:true,rgb:false})")
    wait_for(page, "$('#palette').hidden && !$('#oldBrightness').hidden")
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as w, ZipFile(Path(__file__).resolve().parents[1]/'build/BreatheByEar.apk') as apk:
        br = w.chromium.launch(args=['--enable-unsafe-swiftshader'])
        for width,height,look,lang in [(390,844,'C','en'),(320,640,'E','zh'),(412,918,'E','en')]:
            p, errors = open_app(br,apk,width,height,look,lang)
            color_test(p, errors)
            p.close()
            print('OK',width,height,look,lang,flush=True)
        br.close()
