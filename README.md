# Sari-Sari Store

[Play the game](https://pyaochi.github.io/Sarisari/) · [View High Scores](https://pyaochi.github.io/Sarisari/#scores) · [Shop practice](https://pyaochi.github.io/Sarisari/night-test.html)

Run a Filipino neighborhood store, stock the shelves, serve customers, and unlock upgrades through Level 21. Progress is saved in this browser. Practice uses a separate save.

## Community high scores

Open **High Scores** from the menu to see your personal best and the community top 10. The highest level wins; total cash (cash on hand plus Acash) breaks ties. Practice sessions do not count.

To enter, return to the menu and select **High Scores → Share best score on GitHub**. Sign in, review the public issue, and submit it with the generated title and body. Your GitHub account, store name, level, and cash will be public. The game never uploads your full save. Use a store name you are comfortable sharing.

To update your score, copy the new generated body into your existing issue. Only the best open submission per GitHub account counts. Closing an issue removes it from the board after refresh; the issue itself stays public. Scores are self-reported. Maintainers can close invalid entries. Reading uses GitHub's public API and may be temporarily limited; the personal best works offline.

## Run locally

From this directory run `python -m http.server 8000` and open `http://localhost:8000/`. No build step or API keys are required. `index.html` lists classic scripts in dependency order; they share a browser scope. Keep the HTML entry points at the site root so existing links, relative assets, and GitHub Pages project paths work.

## Where to make changes

| Folder | Responsibilities and entry points |
| --- | --- |
| `js/core/` | `state.js` creates and migrates saves; `clock-market.js` updates time and prices; `actions.js` routes `action()`; `session.js` starts and stops play. |
| `js/shop/` | `catalog.js` defines levels, `goods.js` products, `orders.js` customer arrivals and checkout, `management.js` restocking and deliveries, `counter.js` tray and tool illustrations, `register.js` register operations. |
| `js/ui/` | `calculator.js` builds the drawer and handles keyboard input; `drag.js` handles pointer input, payment targets, and item handover. |
| `js/phone/` | `phone.js` home and upgrades, `acash.js` transfers and services, `bills.js` electricity. |
| `js/menu/` | `welcome.js` title, settings, and practice setups; `scores.js` local records, GitHub issue format, and ranking. |
| `js/world/` | `layout.js` responsive scene composition, `render.js` layer updates and saving, `art.js` SVG primitives and characters, garden, neighborhood, and weather. |
| `js/encounters/` | `events.js` encounter timing, `night.js` visitors, `folklore.js` apparition art, `defense.js` weapons, `tanod.js` disputes. |
| `js/audio/` | Music and customer voices. Register and item sounds are triggered in `js/shop/register.js`. |
| `css/` | Shared rules in `style.css`; menu, shop, and world styles in their respective folders. |
| `assets/` | `audio/shop/` effects, `audio/voices/` recordings, `fonts/` typefaces and their `licenses/`. |

**Checkout path:** `next()` → `makeCustomerOrder()` → `beginPayment()` → `collectCash()` or `action('scanQR')` → `action('handover')`. Keep existing product IDs stable. Browser storage keys: `sari-shop-1`, `sari-practice-1`, `sari-best-1`.

## Test

- `night-test.html#acashqr` — regular orders with random cash or QR payment. `night-test.html#acashscan` — untimed scan practice.
- `weather-test.html` — seasons and storms. `apparitions.html` — night visitor gallery.
- With Chrome installed, run `python -m pip install playwright` and `python -m unittest discover -s tests -v`. The leaderboard test intercepts GitHub requests and never publishes sample scores.
