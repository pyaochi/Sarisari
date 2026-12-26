"""Browser smoke tests. Run with python -m unittest discover -s tests."""
import functools
import http.server
import json
import threading
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import sync_playwright


class GameTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        root = Path(__file__).resolve().parents[1]
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root))
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.url = f"http://127.0.0.1:{cls.server.server_port}/"
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(channel="chrome")

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.page = self.browser.new_page(reduced_motion="reduce")
        self.page.set_default_timeout(5000)
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.on("response", lambda r: self.errors.append(r.url)
                     if r.url.startswith(self.url) and r.status >= 400 else None)

    def tearDown(self):
        self.page.close()
        self.assertEqual(self.errors, [])

    def test_scores(self):
        page = self.page
        page.goto(self.url)
        page.locator("#play").click()
        page.locator("#shopName").fill("Sample Shop")
        page.locator("#shopNaming [type=submit]").click()
        page.locator('[data-id="backToMenu"]').click()
        page.locator("#continue").wait_for()

        def issue(user, name, level, cash):
            data = json.dumps(dict(store=name, level=level, cash=cash))
            return dict(title="Sari-Sari Store high score", user=dict(id=user),
                        body=f"```json\n{data}\n```")

        issues = [issue(1, "Old", 2, 700), issue(1, "Mang Kanor", 18, 100000),
                  issue(2, "<b>Shop</b>", 18, 800), issue(3, "Invalid", 99, 50),
                  issue(4, "Other", 10, 200000), {"title": "Unrelated"}]
        page.route("https://api.github.com/**", lambda route: route.fulfill(json=issues))
        page.locator("#scores").click()
        page.locator("#rankings li").first.wait_for()
        self.assertEqual(page.locator("#rankings b").all_text_contents(),
                         ["Mang Kanor", "<b>Shop</b>", "Other"])
        self.assertIn("₱100,000", page.locator("#rankings li").first.inner_text())
        link = page.locator("#shareScore a").get_attribute("href")
        query = parse_qs(urlparse(link).query)
        self.assertEqual(json.loads(query["body"][0].splitlines()[1]),
                         dict(store="Sample Shop", level=1, cash=500))
        page.reload()
        page.locator("#scores").click()
        self.assertIn("Sample Shop", page.locator("#bestScore").inner_text())

    def test_practice_scan(self):
        page = self.page
        page.set_viewport_size({"width": 390, "height": 844})
        page.goto(self.url + "night-test.html#acashscan")
        frame = page.frame_locator("iframe")
        frame.locator('[data-id="phone"]').drag_to(frame.locator("#customerQR"))
        frame.locator('[data-id="give0"]').drag_to(frame.locator("#customerDrop > g").first)
        save = page.evaluate("JSON.parse(localStorage.getItem('sari-practice-1'))")
        self.assertEqual((save["cash"], save["acash"], save["sales"]), (6000, 1016, 1))
        self.assertIsNone(page.evaluate("localStorage.getItem('sari-best-1')"))

    def test_night_distribution(self):
        self.page.goto(self.url + "index.html?practice=sunny")
        counts = self.page.evaluate("""() => {
          const random=Math.random, counts={}
          try {
            for(let slot=0;slot<30;slot++){
              Math.random=()=>(slot+.5)/30
              const {kind}=planNight(1,nightStart)
              const result=hauntKinds.includes(kind)?'apparition':kind||'quiet'
              counts[result]=(counts[result]||0)+1
            }
          }finally{Math.random=random}
          return counts
        }""")
        self.assertEqual(counts, dict(quiet=9, apparition=7, robber=7, holdaper=7))

    def test_presyo_first_delivery_and_restock(self):
        page = self.page
        page.goto(self.url)
        page.locator("#play").click()
        page.locator("#shopName").fill("Presyo Test")
        page.locator("#shopNaming [type=submit]").click()
        self.assertEqual(page.locator('[data-id="prices"]').count(), 0)
        page.evaluate("placeOrder(new Map([[1,1]]))")
        self.assertEqual(page.evaluate("state.delivery[0].amount"), 45)
        page.evaluate("state.marketPrices[1]=15; unpack('slot0')")
        page.locator('[data-id="prices"]').click()
        self.assertEqual(page.locator("[data-price]").count(), 1)
        chichi = page.locator('[data-price="1"]')
        self.assertEqual(chichi.input_value(), "9.00")
        chichi.fill("12.50")
        chichi.press("Enter")
        page.evaluate("zoom.close();placeOrder(new Map([[0,1]]));unpack('storeParcel')")
        page.locator('[data-id="prices"]').click()
        self.assertEqual(page.locator("[data-price]").count(), 2)
        self.assertEqual(chichi.input_value(), "12.50")
        self.assertEqual(page.locator('[data-price="0"]').input_value(), "10.00")
        page.evaluate("zoom.close();state.stock[1]=state.displayed[1]=0;render();openTool('prices')")
        self.assertEqual(chichi.count(), 0)
        page.locator('[data-act="setAllPrices"]').click()
        self.assertEqual(page.evaluate("state.price[1]"), 12.5)
        page.reload()
        page.locator("#continue").click()
        page.evaluate("placeOrder(new Map([[1,1]]));unpack('slot0')")
        self.assertEqual(page.evaluate("state.price[1]"), 12.5)

    def test_calculator(self):
        page = self.page
        page.goto(self.url + "index.html?practice=summer")
        page.locator('[data-id="calc"]').click()
        page.locator(".calculator [data-act=keyC]").click()
        for key in "12.5+8":
            page.keyboard.press(key)
        page.keyboard.press("Enter")
        self.assertEqual(page.locator(".calculator .display").inner_text(), "20.5")
        for kind in ["bill", "coin"]:
            piece = page.locator(f".cashSlot .money.{kind}").first
            piece.hover()
            self.assertEqual(page.locator(".movingCash").count(), 0)
            piece.drag_to(page.locator("#counterTools .changeTray"))
            self.assertEqual(page.locator(f".changeTray .{kind}").count(), 1)

    def test_drinking_arms_stay_connected(self):
        page = self.page
        page.emulate_media(reduced_motion="no-preference")
        page.goto(self.url + "index.html?practice=sunny")
        gap = page.evaluate("""() => {
          pauseClock()
          state.minute = 1140
          const street = document.querySelector('#streetLife')
          street.querySelector('.neighbors').replaceChildren()
          street.dataset.activity = 'quiet'
          Math.random = () => 0
          neighborhoodLife.sync()
          const arms = [...street.querySelectorAll('.raiseGlass')]
          if (arms.length !== 2) throw Error('Expected two seated neighbors')
          const animations = street.getAnimations({subtree:true})
          for (const animation of animations) animation.pause()
          const at = (node,x,y) => new DOMPoint(x,y).matrixTransform(node.getScreenCTM())
          const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)
          let max = 0
          for (let ms=0; ms<=6000; ms+=125) {
            for (const animation of animations)
              if (animation.animationName==='streetSip') animation.currentTime=ms
            for (const arm of arms) {
              const forearm = arm.querySelector('.streetForearm')
              const glass = arm.querySelector('.streetGlass')
              max = Math.max(max,
                dist(at(arm.closest('.streetTorso'),5,-61),at(arm,0,0)),
                dist(at(arm,12,14),at(forearm,0,0)),
                dist(at(forearm,17,-5),at(glass,0,0)))
            }
          }
          return max
        }""")
        self.assertLess(gap, 0.01)
