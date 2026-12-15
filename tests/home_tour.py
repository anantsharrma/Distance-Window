"""Run with Playwright and Chromium against a local Worker + local D1 on port 18742."""
import os
from secrets import token_hex
from shutil import which

from playwright.sync_api import expect, sync_playwright

URL = "http://localhost:18742"


def new_page(browser, mobile=False):
    page = browser.new_page(
        viewport={"width": 390, "height": 790} if mobile else {"width": 1152, "height": 720},
        has_touch=mobile, is_mobile=mobile, reduced_motion="reduce",
        service_workers="block",
    )
    # Rendering is independent of the tour. Avoid continuous GPU use in headless CI.
    page.add_init_script("""const raf = requestAnimationFrame;
        window.requestAnimationFrame = f => f.name==='loop'?0:raf.call(window,f)""")
    page.set_default_timeout(30000)
    page.on("pageerror", lambda error: issues.append(str(error)))
    page.on("console", lambda msg: issues.append(msg.text) if "Content Security Policy" in msg.text else None)
    return page


def check_pages(p):
    guide = p.locator("#homeGuide")
    expect(guide).to_be_visible()
    writes = []
    p.on("request", lambda r: writes.append(r.url) if r.method != "GET" else None)
    before = p.evaluate("JSON.stringify(state)")
    for i in range(10):
        expect(p.locator("#guideCount")).to_have_text(f"{i+1} / 10")
        assert p.evaluate("""() => {
            const g = document.querySelector('#homeGuide'), scroll = document.querySelector('#guideScroll');
            return g.scrollWidth === g.clientWidth && scroll.scrollWidth === scroll.clientWidth &&
                   g.getBoundingClientRect().bottom <= innerHeight;
        }""")
        example = p.locator("#guideTry")
        label = example.inner_text()
        example.click()
        assert example.inner_text() != label
        p.locator("#guideNext").click()
    expect(guide).to_be_hidden()
    assert before == p.evaluate("JSON.stringify(state)") and not writes


def reopen(p):
    p.locator("#moreActions").click()
    p.locator("#guideLaunch").click()
    expect(p.locator("#homeGuide")).to_be_visible()


def signup(p):
    p.locator("#username").fill("tour_" + token_hex(6))
    p.locator("#password").fill("For-local-testing-45")
    p.locator("#register").click()
    p.locator("#create").wait_for()


def check_account(p):
    p.goto(URL)
    check_pages(p)
    p.reload()
    p.locator("#username").wait_for()
    expect(p.locator("#homeGuide")).to_be_hidden()
    p.locator("#username").fill("draft")
    reopen(p)
    p.locator("#guideTopics").click()
    p.locator('[data-chapter="6"]').click()
    p.keyboard.press("ArrowRight")
    expect(p.locator("#guideTitle")).to_have_text("Set the mood")
    p.keyboard.press("Escape")
    expect(p.locator("#homeGuide")).to_be_hidden()
    expect(p.locator("#username")).to_have_value("draft")
    reopen(p)
    expect(p.locator("#guideTitle")).to_have_text("Set the mood")
    p.locator("#guideClose").click()
    signup(p)
    # The guest tour was just seen on this page, so avoid a second modal.
    expect(p.locator("#homeGuide")).to_be_hidden()
    p.locator("#create").click()
    p.locator("#floorButton").wait_for()
    p.reload()
    p.locator("#floorButton").wait_for()
    expect(p.locator("#homeGuide")).to_be_hidden()
    # Emulate a previously installed version and a notification opening first.
    p.evaluate("""() => {
        for(const key of Object.keys(localStorage))if(key.startsWith('dw-home-guide-'))
            localStorage.setItem(key,JSON.stringify({release:'previous',page:6}));
    }""")
    p.goto(URL + "/?view=together")
    p.locator("[data-together]").first.wait_for()
    expect(p.locator("#homeGuide")).to_be_hidden()
    p.goto(URL)
    expect(p.locator("#homeGuide")).to_be_visible()
    expect(p.locator("#guideNote")).to_contain_text("App updated")
    expect(p.locator("#guideCount")).to_have_text("1 / 10")
    expect(p.locator("#guideText")).to_contain_text("already home")
    p.locator("#guideClose").click()
    # A new account on this same browser gets its own guide.
    p.locator("#moreActions").click()
    p.locator('#viewMenu [data-panel="settings"]').click()
    p.locator("#disconnect").click()
    signup(p)
    expect(p.locator("#homeGuide")).to_be_visible()


if __name__ == "__main__":
    issues = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=None if os.getenv("CI") else which("chromium"),
            args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
        mobile = new_page(browser, True)
        check_account(mobile)
        mobile.close()
        desktop = new_page(browser)
        desktop.goto(URL)
        check_pages(desktop)
        for width, height in [(320, 568), (740, 340)]:
            desktop.set_viewport_size({"width": width, "height": height})
            reopen(desktop)
            check_pages(desktop)
        assert not issues, issues
        browser.close()
    print("PASS tour chapters, examples, replay, releases, accounts, deep links and small screens")
