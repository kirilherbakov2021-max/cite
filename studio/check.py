"""Run with Playwright for Python. Pass the site URL as the first argument."""
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8765/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader"])
    for reduced in (True, False):
        page = browser.new_page(reduced_motion="reduce" if reduced else "no-preference")
        errors, requests = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: requests.append(r.url))
        page.on("response", lambda r: errors.append(r.url) if r.status>=400 else None)
        page.goto(url)
        page.evaluate("document.fonts.ready")
        page.wait_for_selector("#intro", state="detached")
        assert page.locator("#kagune").is_visible() == (not reduced)
        if not reduced:
            page.wait_for_function("""() => {
              const c = document.querySelector('#kagune');
              const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
              return data.some((value, i) => (i % 4 === 3) && value > 128);
            }""", polling=250)
            mode = page.locator("#mode")
            mode.wait_for()
            if "Включить" in mode.text_content():
                mode.click()
            page.wait_for_selector("#mask.loaded")
            mode.click()
            page.wait_for_selector(".hero.original")
            mode.click()
        for width, height in [(1440,820),(1280,720),(768,1024),(660,680),(428,926),(414,736),(390,844),(360,640),(320,568)]:
            page.set_viewport_size(dict(width=width,height=height))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            assert page.evaluate("""() => {
                const rect = s => document.querySelector(s).getBoundingClientRect();
                return rect('h1').right <= innerWidth &&
                  rect('.actions').bottom <= rect('.base').top &&
                  rect('.base').bottom <= rect('.tape').top;
            }"""), (width, height)
        page.set_viewport_size(dict(width=428, height=926))
        page.locator('#cs').evaluate("e => e.scrollIntoView({behavior: 'instant'})")
        page.wait_for_function("document.querySelector('.brand').classList.contains('counting')")
        assert page.evaluate("""() => document.querySelector('#ghoul').getBoundingClientRect().right <
                  document.querySelector('.sound').getBoundingClientRect().left""")
        assert page.locator("#inspect").is_visible()
        assert "43e317035ca84ba89a598a6be6698eac" in page.locator("#blade a").get_attribute("href")
        for selector in ("#terrain", ".jewel [data-model]"):
            page.evaluate("s => document.querySelector(s).scrollIntoView({block:'center',behavior:'instant'})", selector)
            if not reduced:
                page.wait_for_selector(selector+".loaded")
        if reduced:
            assert not any(".glb" in x or "world.js" in x for x in requests)
        assert not any("sketchfab.com" in x for x in requests)
        page.click("#reroll")
        assert page.evaluate("""document.querySelector('#feed').textContent.includes(
            document.querySelector('#terrain').dataset.site+' ·')""")
        page.click("#kiss")
        page.click("#drink")
        assert not errors, errors
        page.close()
    browser.close()
