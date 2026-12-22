"""Run with Playwright for Python. Pass the site URL as the first argument."""
import shutil
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8765/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader"])
    for reduced in (True, False):
        page = browser.new_page(reduced_motion="reduce" if reduced else "no-preference")
        errors, requests = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: requests.append(r.url))
        page.on("response", lambda r: errors.append(r.url) if r.status>=400 else None)
        page.goto(url)
        page.evaluate("document.fonts.ready")
        if not reduced:
            mode = page.locator("#mode")
            mode.wait_for()
            if "Включить" in mode.text_content():
                mode.click()
            page.wait_for_selector("#mask.loaded")
            mode.click()
            page.wait_for_selector(".hero.original")
            mode.click()
        for width, height in [(1440,820),(1280,720),(768,1024),(660,680),(414,736),(360,640)]:
            page.set_viewport_size(dict(width=width,height=height))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        assert page.locator("#inspect").is_visible()
        assert "43e317035ca84ba89a598a6be6698eac" in page.locator("#blade a").get_attribute("href")
        for selector in ("#terrain", ".jewel [data-model]"):
            page.evaluate("s => document.querySelector(s).scrollIntoView({block:'center',behavior:'instant'})", selector)
            if not reduced:
                page.wait_for_selector(selector+".loaded")
        if reduced:
            assert not any(".glb" in x or "world.js" in x for x in requests)
        page.click("#reroll")
        assert page.evaluate("""document.querySelector('#feed').textContent.includes(
            document.querySelector('#terrain').dataset.site+' ·')""")
        page.click("#kiss")
        page.click("#drink")
        assert not errors, errors
        page.close()
    browser.close()
