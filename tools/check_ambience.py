"""Regression test for the Android web bundle. Requires Playwright and Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


def wait_until(page, predicate, arg=None):
    for _ in range(50):
        if page.evaluate(predicate, arg):
            return
        page.wait_for_timeout(100)
    raise AssertionError(predicate)


def check(browser, lang, sound):
    page = browser.new_page(viewport={"width":393,"height":852}, is_mobile=True, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("localStorage.lang = " + repr(lang))
    page.goto(f"http://127.0.0.1:{server.server_port}/index.html")
    tap = lambda selector: page.locator(selector).tap()
    tap(".setting")
    page.locator(".sounds .row").nth(sound).tap()
    page.evaluate("window.original = bg; void 0")
    wait_until(page, "() => original.currentTime > 0.08")
    for selector, state in [(".action", 1), (".link", 2)]:
        position = page.evaluate("original.currentTime")
        tap(selector)
        assert page.evaluate("id") == state, errors
        wait_until(page, "t => bg===original && !bg.paused && bg.currentTime>t+0.08", arg=position)
    page.evaluate("leaveScreen()")
    assert page.evaluate("original.paused")
    tap(".setting")
    page.locator(".sounds .row").first.tap()
    tap(".action")
    assert page.evaluate("id===1 && !bg && original.paused")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    directory = Path(__file__).resolve().parents[1] / "assets"
    handler = partial(SimpleHTTPRequestHandler, directory=str(directory))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch()
        for lang in ("en", "zh"):
            for sound in (1, 2):
                check(browser, lang, sound)
        browser.close()
        server.shutdown()
        print("Audio continuity OK")
