"""Check the signed APK's WebView assets offline, including both entrances and audio teardown."""
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import mimetypes
import os


def check(browser, apk, theme, lang, quiet):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(6500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    origin = "https://appassets.androidplatform.net/"

    def serve(route):
        url = route.request.url
        if not url.startswith(origin):
            errors.append(url)
            return route.abort()
        filename = url[len(origin):]
        mime = "text/javascript" if filename.endswith(".js") else mimetypes.guess_type(filename)[0]
        route.fulfill(body=apk.read("assets/" + filename), content_type=mime)

    page.route("**/*", serve)
    page.add_init_script(f"localStorage.lang='{lang}'; localStorage.look='{theme}';")
    page.add_init_script("""window.playedClips=[];window.Audio=class extends Audio{
      constructor(...args){super(...args);playedClips.push(this)}
    };""")
    page.goto(origin + "index.html")
    ev = page.evaluate
    def wait(predicate, timeout=6000):
        for _ in range(timeout//100):
            if ev(predicate):
                return
            page.wait_for_timeout(100)
        raise AssertionError((predicate, errors, ev("id")))
    tap = lambda selector: page.locator(selector).tap()
    assert ev("id===1"), errors
    ev("for(const n in durations) durations[n]=0.18")
    tap(".link" if quiet else ".action")
    wait("id===15", timeout=20000)
    page.wait_for_timeout(2250)
    assert not errors, errors
    assert page.locator("session-review main").get_attribute("class") == theme
    assert page.locator("session-review h1").inner_text() == ("Your rhythm." if lang=="en" else "你的呼吸节奏")
    assert ev("!auto && !watched && !emitting && playedClips.every(c=>c.paused)")
    assert ev("""Array.from(document.querySelector('session-review').shadowRoot.querySelectorAll('button,.value,h1,.sheet')).every(el=>
          el.clientWidth+1>=el.scrollWidth && el.getBoundingClientRect().bottom<=innerHeight)""")
    if os.getenv("XUN_SHOTS"):
        page.screenshot(path=Path(os.environ["XUN_SHOTS"]) / (theme+lang+".png"))
    tap("#listen")
    wait("playedClips.at(-1).currentTime>0.12")
    tap("#listen")
    assert ev("playedClips.at(-1).paused")
    tap("#listen")
    wait("!playedClips.at(-1).paused")
    ev("leaveScreen();returnToScreen()")
    assert ev("id===15 && playedClips.at(-1).paused")
    tap("#listen")
    tap(".done")
    assert ev("id===1 && playedClips.every(c=>c.paused) && !document.querySelector('session-review')")
    ev("panel(0)")
    tap('button[data-scene="15"]')
    tap("button[onclick='preview()']")
    tap("#listen")
    wait("playedClips.at(-1).currentTime>0.1")
    ev("playedClips.at(-1).currentTime=11.05")
    wait("playedClips.at(-1).ended")
    tap("#listen")
    wait("!playedClips.at(-1).paused")
    ev("backPressed()")
    assert ev("id===1 && playedClips.every(c=>c.paused)")
    assert not errors, errors
    page.close()
    print("Summary OK", theme, lang, "direct" if quiet else "conversation")


if __name__ == "__main__":
    with ZipFile(Path(__file__).resolve().parents[1]/"build/BreatheByEar.apk") as apk, sync_playwright() as p:
        browser = p.chromium.launch(args=["--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"])
        for theme in ("C","E"):
            for lang in ("en","zh"):
                check(browser, apk, theme, lang, (theme=="E") == (lang=="en"))
        browser.close()
