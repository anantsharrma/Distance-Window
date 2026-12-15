# The Distance Window V1.5 — FastAPI edition

V1.4 visuals, animated characters, movement, decorating, six photo frames, four sticker positions and 24 bookshelf slots are retained. The application now uses a real FastAPI backend for both local and cloud modes. Local mode uses Uvicorn and SQLite. Cloud mode uses Cloudflare Python Workers and D1; it is invoked on demand rather than running an always-on Uvicorn process. There is no Render-style 15-minute inactivity shutdown, no keep-alive pings, and no laptop required after deployment. Cold starts, platform outages, and free plan limits are still possible. There is no guarantee of uninterrupted or zero-latency service on a free plan.

The proposed Render/PostgreSQL/Supabase/WebSocket architecture was changed to meet the no-idle-suspension and zero-cost priorities. D1 is SQLite-compatible SQL, not PostgreSQL. Cloud sync uses room-change signals with a two-minute backup check. The local server checks roughly every 1.4 seconds. Anyone can register a personal account and pair with one partner. Each pair has its own persistent room.

See the [project and backend guide](PROJECT-GUIDE.md) for the current architecture, room lifecycle, database tables and file map.

## Take the home tour

The illustrated guide opens the first time you visit and again after an app update. Tap a picture to try a sample, swipe or use the arrows to turn the page, and open **Topics** to jump to a feature. Examples stay on this device and never change your room or send alerts.

Close it at any time. Choose **••• → Home tour** to resume, or choose **Topics → Start from the beginning** to replay. A notification link opens its destination first. The tour can wait until your next ordinary visit.

## Moving around the home

Open **Floors** on the right side of a paired room. Both partners start in the **Bedroom** (the former apartment). Go downstairs to the **Living room** or climb through the hatch to the **Starlight attic**. To travel between the living room and attic, stop in the bedroom. **Look around** changes your own camera without moving your partner. **Skip** or a device’s reduced-motion setting bypasses the travel animation on that device.

Downstairs, choose **Floors → Staircase** to look up at the bedroom. This is a fixed preview. Moving upstairs loads your shared bedroom decorations.

Downstairs, open **Decorate → Living room layout**. **Kitchen wing** keeps the sofa and TV in their original places and adds a separate kitchen to the right. **Window nook** moves the sofa to the window and mounts the TV on the stair wall, with a breakfast bar by the kitchen. Either partner can change the shared layout. The choice is saved when you go upstairs.

The living room has a TV, sofa, kitchen and dining nook. Change the TV picture and cabinet color in **Decorate**. Each floor’s wallpaper covers all four walls around its windows. The living room and attic look out on the same mountains. **Activity** lets you cook, watch TV or eat at the dining table. Both bedrooms offer reading, study, work, sleep and gym time. Activities unavailable on the current floor show as resting and resume when you return if still active.

In **Together**, invite your partner to cook, have dinner or watch a movie downstairs. Choose **Cook & chat** to cook while your partner sits on the counter. The inviter cooks. **Cook together** still gives both partners a cooking task. Upstairs you can read on the sofa, study together or cuddle in bed. Choose a location under **Make out** to include it in the invitation. Your partner must accept before the animation starts. Either partner can select **Return to activities**. The TV, desk and other props return to their saved setup automatically.

**Character** has 11 hairstyles, seven tops and six independently selectable bottoms. Pick straight jeans, baggy denim, parachute cargos, balloon sweats, wide pleats or slim trousers. Existing characters without a saved cut start in baggy denim and keep their own colors. Try a complete look, adjust hair, clothing and colors individually, then choose **Save character**. The close-up and rotation controls only affect your preview.

**Room settings** lists lights for the current floor. Use **All off** and then select the lights you want. The bedroom has six switches, the attic has eight and both living room layouts have eleven. If a fairy-light switch is unavailable, select a style under **Decorate → Room objects**. The TV screen has its own setting in Decorate.

Each floor remembers its decorations, lighting, photos, letters, gifts and books. Your avatars travel together. Moving ends any current together invitation or pose. All floors use one pair code and the same sync connection. Deleting the shared room removes all floors.

## Room controls

The round button on the right opens Activity, Character, Together, Gifts & letters, Decorate and Personalize. The **•••** button opens the camera controls, partner list and room settings. On phones the walking joystick is always available at the lower left. Drag in any direction to walk, push farther to go faster, and release to stop. Drag the room with another finger to look around. On desktop, use WASD or enable **Walking joystick** from **•••**. Incoming invitations also have a shortcut on the room screen.

Phone notifications are opt-in per device under **••• → Room settings**. On iPhone, add the app to the Home Screen and open the installed app before enabling alerts. Delivery requires system notification permission and a live push subscription.

In **Character**, rotate the preview and try a walk or wave. Choose a build, height, hairstyle, top, bottoms and colors, then select **Save character** to share your look with your partner.

## Local use (Windows)

1. Extract into a new folder and close older local servers.
2. Install Python 3.10 or newer (https://python.org/downloads/) if missing.
3. Double-click START-WINDOWS.bat. The first launch installs FastAPI and Uvicorn into a virtual environment, so internet is required initially.
4. Visit http://127.0.0.1:8315/. Keep the terminal open.
5. To check the actual API: http://127.0.0.1:8315/api/health should return {"ok":true,"build":"1.5","backend":"FastAPI"}.

You can also open index.html directly as a local demo without installing dependencies. Direct-file mode does not synchronize. Local data is not automatically imported into the cloud. A fresh port also means fresh browser-local storage.

## Releases and support

Use the [release and recovery guide](ops/README.md) for production. GitHub Actions tests pull requests, automatically deploys verified main commits, checks the live site and attempts a guarded Worker rollback on failed release checks.

Open **••• → Report a bug** to submit a private description. Include only what the developer needs to reproduce the problem. If the renderer stops, try **Simpler graphics**. Reloading can lose unsaved changes.

## Initial cloud setup — Windows CMD

1. Create a Cloudflare account at https://dash.cloudflare.com/sign-up. Stay on Workers Free. No paid add-ons or domain purchase is required.
2. Install Node.js LTS from https://nodejs.org/ and uv using the official Windows instructions at https://docs.astral.sh/uv/getting-started/installation/. Open a NEW CMD after installation. Check `node --version`, `npm --version`, and `uv --version`. Cloudflare's Python worker tooling uses Python 3.13; uv can install it with `uv python install 3.13`.
3. Extract the ZIP and open CMD in the directory that contains wrangler.toml and pyproject.toml. Use these commands:

    npx wrangler@latest login
    uv python install 3.13
    uv sync --python 3.13

4. If you never deployed V1.4, create a D1 database:

    npx wrangler@latest d1 create distance-window-db

   If you already have that database, run `npx wrangler@latest d1 info distance-window-db` instead. Copy its UUID into `wrangler.toml`, replacing REPLACE_WITH_DATABASE_ID. If the CLI adds a binding automatically, keep only one DB binding. Retain the database and Worker names on future upgrades.

5. Initialize the remote database (safe to rerun, does not overwrite an existing world):

    npx wrangler@latest d1 execute distance-window-db --remote --file=./schema.sql
    npx wrangler@latest d1 execute distance-window-db --remote --file=./database/room_packages.sql

6. Deploy the Python Worker:

    uv run pywrangler deploy

   Use the free workers.dev subdomain if prompted. If asked to choose a paid plan, stop and verify you're using Workers Free. The terminal will print your actual HTTPS address.

7. Open the deployed website and go to Settings. Each person chooses a username and password and selects **Create account**. One chooses **Create shared room** and gives the pair code to the other, who enters it and selects **Join shared room**. Each account belongs to one room. Usernames are unique across all accounts, ignoring capitalization. New passwords need 12–128 characters including an uppercase letter, a lowercase letter, and a number.

   D1 stores memberships and room state, including when everyone is offline. The browser keeps a Secure, HttpOnly session cookie for up to 30 days and reloads the room from D1. Reopening the website or installed phone app restores the session when its browser storage is available. On a new phone, after clearing site data, or if the installed app uses separate storage, sign in with the same username and password to recover the room. Sign-out ends that device session. Opening and synchronizing the app requires connectivity.

8. Optional: install from Chrome's menu (Install app or Add to Home screen). No VPN or additional app is required. Your laptop may be off.

## Free plan and limitations

The Workers Free allowance is 100,000 dynamic requests per account per day. D1 Free includes 5 million rows read and 100,000 rows written per day. The daily quotas reset at 00:00 UTC (05:30 IST). The app uses D1 for accounts and rooms. It uses zero Workers AI neurons and makes no KV or scheduled calls.

The HTML, scripts, artwork, and public runtime configuration are Cloudflare static assets. Versioned scripts and styles can stay in the browser cache for a year. Private API responses use `Cache-Control: no-store`. The Worker checks a session, membership, and room version in one indexed D1 query per poll. An unchanged room returns just its version.

An open room subscribes to change signals. When someone edits the room, joins, or places a letter, visible clients fetch the saved state. A quiet connected screen makes one safety read every two minutes, or about 60 reads per hour for a pair with two screens open. Opening or resuming the room also checks for missed changes. Hidden and offline screens pause. If the connection fails, visible clients check every 4–10 seconds, with backoff on server errors.

The hibernating room socket carries only a version and sends no heartbeat. Phone notifications use a separate opt-in Web Push service. Earlier installed clients can still use the original invitation endpoint.

In the Cloudflare dashboard, open **Workers & Pages → distance-window → Metrics** for requests, CPU time and errors. Under **D1 → distance-window-db → Metrics**, check rows read and written. Worker logs sample 1% of invocations. Selected scanner paths are routed to static assets, and authentication rate limits protect database and password work. Requests reaching the Worker still count against the daily allowance.

- https://developers.cloudflare.com/workers/languages/python/packages/fastapi/
- https://developers.cloudflare.com/d1/examples/query-d1-from-python-workers/
- https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/d1/platform/pricing/

Photos and stickers are stored as compressed data in the D1 room record, and access is restricted by account tokens. They are not end-to-end encrypted; do not upload sensitive intimate photos. Cloud room contents are held in browser memory while open; sign out on shared devices. This is a private two-person prototype, not a production multi-tenant system.

## Updates and backup

Keep the same Worker name and database ID. If you edit the top-level frontend, run `uv run python prepare_assets.py` before `uv run pywrangler deploy` to copy assets. The schema is idempotent. Backup with `npx wrangler@latest d1 export distance-window-db --remote --output=./backup.sql`. Keep backups private.

## Tests performed

`python test_api.py` (requires httpx in addition to local requirements) exercises the actual FastAPI app locally and with a D1-shaped SQLite test adapter: account sign-in, unauthorized access, local pairing, account ownership, avatar updates, all four joint interactions and acceptance rules, gifts, settings, photos, stickers, books, version polling, persistent data after reopening the repository, and private source file access. JavaScript syntax checked using Node. The photo payload in the unit test is a validator fixture, not a visual rendering test. The actual Cloudflare Python runtime, CPU limits, physical phones, Windows launcher, and live deployment have not been tested in this environment.

## Backend structure

The browser renders the room and sends actions to FastAPI. The server resolves the member's avatar slot, validates the action, and saves a versioned JSON document. Clients poll for changes using their last known version.

| Location | Responsibility |
| --- | --- |
| `src/main.py` | Uvicorn and Cloudflare Worker entry points. |
| `src/distance_window/application.py` | Assemble FastAPI, routes, and error handlers. |
| `routes/api.py`, `routes/http.py`, `routes/assets.py` | Dispatch API requests, handle JSON and errors, and serve local frontend assets. |
| `services/auth.py` | Resolve account sessions and room membership. |
| `services/rooms.py` | Coordinate room creation, joining, polling, and version-checked update retries. |
| `services/world.py`, `services/validation.py` | Define initial state, validate input, and apply gifts, decor, invitations, and other room actions. |
| `database/provider.py` | Choose local SQLite or the Worker D1 binding. |
| `database/sqlite.py`, `database/d1.py`, `database/encoding.py` | Read and write room data, check versions on update, and enforce encoded state limits. |
| `config.py`, `errors.py` | Shared settings, response headers, and application errors. |

Backend subdirectories are relative to src/distance_window/. The browser entry point is index.html. The frontend/room folder contains the interior geometry, decorations, keepsakes and lighting. frontend/characters contains the animated WebGL models and Canvas portraits. frontend/letters owns composing, placement, delivery and reader styles. Run prepare_assets.py after editing the root frontend assets to refresh public/. Run python test_api.py to exercise local SQLite and simulated D1 through the HTTP API.

## Gifts and letters

Open **Gifts & letters → Write a letter**, write your message, and tap or drag the marker on the room map to choose a clear floor spot or a green writing surface. Select **Seal & leave**. Either member can tap the envelope or select it in the gifts panel to walk over, pick it up and read. The letter stays in the room for rereading. Arrow keys move the placement cursor when the map has focus.

Letter text is sent in ordered pieces and fetched when opened. Only sealed envelope locations and small descriptors travel with room polling. There is no application character limit on a letter. Device memory and the database storage quota still apply. In a standalone demo the browser stores letter text in IndexedDB. Shared rooms use SQLite locally and D1 on Cloudflare. Select **View in room** beside a placed gift to see it close up. The link `/?view=gifts` opens the panel after sign-in and pairing.

## Window decorations and phone alerts

Open **Decorate → Room objects** for curtain position, fabric, trim and wallpaper. The room saves these choices for both partners. Closing the curtains also dims the light from the window.

Open **••• → Room settings → Enable phone notifications**, then **Send a test to this device**. The test registers the current subscription and reports whether the phone’s push service accepted the message. On iOS 16.4 or newer, open the installed Home Screen app before enabling alerts. Check the app’s notification permission and Focus if the service accepts the test and the alert stays silent.

## Email signup and recovery

Distance Window can send branded verification and password recovery emails through Resend. To turn on live delivery, verify a sender domain in Resend and create a sending-only key for that domain. In **Cloudflare → Workers & Pages → distance-window → Settings → Variables and Secrets**, add two **Secret** values and deploy the settings.

| Secret | Value |
| --- | --- |
| `RESEND_API_KEY` | The Resend sending key |
| `EMAIL_FROM` | The verified sender, such as `Distance Window <hello@your-domain.example>` |

The public `/api/config` field `emailDeliveryConfigured` shows whether both settings are present. A successful inbox test confirms that the provider accepts the sender. Username registration and saved recovery codes work independently of these settings.

Register with an email address or add one to a username account under **Account and room management**. Enter the 16-character code in the app to verify ownership. A verified address works for sign-in and **Recover by email**. Codes expire after 15 minutes and can be redeemed once. A successful password reset signs out all sessions. Email delivery is capped at six attempts per recipient and 90 across the app per UTC day.
