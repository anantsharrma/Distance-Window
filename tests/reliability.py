"""End-to-end release checks against disposable local D1 accounts only."""
from playwright.sync_api import sync_playwright, expect
from home_tour import URL, new_page, signup, which, os
import home_tour


def ready(p):
    p.goto(URL)
    p.locator("#guideClose").click()
    signup(p)


def paired(browser):
    a,b = new_page(browser),new_page(browser, True)
    ready(a)
    a.locator("#create").click()
    a.locator("#floorButton").wait_for()
    ready(b)
    b.locator("#pair").fill(a.evaluate("sync.code"))
    b.locator("#join").click()
    for page in [a,b]:
        page.locator("#floorButton").wait_for()
        page.locator("[data-close]").click()
        for _ in range(50):
            if page.evaluate("roomSocket?.readyState===1"):break
            page.wait_for_timeout(200)
        else:raise AssertionError("No live connection")
    a.locator("#roomActions").click()
    a.locator('[data-panel="together"]').click()
    a.locator('[data-together="Hug"]').click()
    b.locator("#inviteNotice").click()
    b.locator("#accept").click()
    expect(a.locator("#end")).to_have_text("Return to activities", timeout=15000)
    a.locator("#floorButton").click()
    a.locator('[data-floor="attic"]').click()
    for page in [a,b]:
        for _ in range(80):
            if page.evaluate("isAttic() && !travel"):break
            page.wait_for_timeout(200)
        else:raise AssertionError("Shared floor did not change")
    a.context.set_offline(True)
    expect(a.locator("#networkWarning")).to_be_visible()
    a.context.set_offline(False)
    expect(a.locator("#networkWarning")).to_be_hidden()
    a.reload()
    a.locator("#floorButton").wait_for()
    assert a.evaluate("isAttic()")
    a.close()
    b.close()


def recovery(browser):
    p=new_page(browser, True)
    p.goto(URL)
    p.locator("#guideClose").click()
    p.locator("#moreActions").click()
    p.locator("#reportLaunch").click()
    p.locator("#reportDetail").fill("Local test only. The chair was missing.")
    p.locator("#reportSend").click()
    expect(p.locator("#reportStatus")).to_contain_text("Saved for delivery",timeout=15000)
    p.locator("#reportClose").click()
    p.evaluate("document.querySelector('#world').dispatchEvent(new Event('webglcontextlost'))")
    expect(p.locator("#recoveryDialog")).to_be_visible()
    p.locator("#safeGraphics").click()
    p.wait_for_url("**/?safe=1")
    p.locator("#username").wait_for()
    assert p.evaluate("soft")
    p.route("**/static/controls.*.js",lambda route: route.abort())
    p.goto(URL)
    p.locator("#reportCrash").click()
    p.route("**/api/bug-report", lambda route: route.fulfill(status=503,body="unavailable"))
    p.locator("#reportDetail").fill("Local test. Keep my draft after a network failure.")
    p.locator("#reportSend").click()
    expect(p.locator("#reportStatus")).to_contain_text("try again")
    assert "Keep my draft" in p.locator("#reportDetail").input_value()
    p.locator("#reportClose").click()
    p.unroute("**/static/controls.*.js")
    p.locator("#retryRoom").click()
    p.locator("#username").wait_for()
    expect(p.locator("#recoveryDialog")).to_be_hidden()
    p.close()


with sync_playwright() as pw:
    home_tour.issues=[]
    browser = pw.chromium.launch(executable_path=None if os.getenv("CI") else which("chromium"),
        args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    paired(browser)
    assert not home_tour.issues, home_tour.issues
    recovery(browser)  # A missing bundle intentionally raises startup errors.
    browser.close()
print("PASS two accounts, live pairing, shared activity, floor persistence, offline and crash recovery")
