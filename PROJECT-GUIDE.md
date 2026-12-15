# How Distance Window works

## From signup to a shared room

The browser draws the room. Cloudflare keeps the shared record. Each person has their own account, and the room has two numbered membership slots. Either person can create it. The second person signs in and joins with the pair code. Female and male starting characters work in either slot, including two people choosing the same character type. “Choose later” keeps the existing slot defaults until the person visits Character. Signing back in restores the saved avatar.

The backend normalizes the username and enforces uniqueness. It stores a salted PBKDF2 password verifier and issues a random session token in a Secure, HttpOnly, SameSite cookie. D1 stores the token digest and expiry. Membership tells the backend which room and avatar a request can change. Whoever owns the browser receives permission prompts for notifications on that device.

## Recovery and deletion

Signup displays a private recovery code once. Save it in a password manager. Existing members can generate one in **Room settings → Account and room management** with their current password. Generating a code invalidates the previous one. **Forgot password?** on the sign-in screen accepts the username, saved code and a new password. A successful reset consumes the code and revokes all sessions. Sign back in and generate a fresh recovery code. The server stores only the digest. An account without a saved code or its password has no self-service recovery path.

The room creator can permanently delete the room while keeping both accounts. Either member can delete their own account. As the confirmation explains, that also permanently erases the shared room for both people. Both operations require the current password, the confirmed room and typing **DELETE**. Transactional database triggers remove members, letter pieces and the shared snapshot. Account deletion also removes the person's sessions, push subscriptions, starter and recovery code. The other account survives and can create or join another room.

## What happens when someone taps an activity

1. The browser updates the actor locally and queues a request to `POST /api/update`. Working points the actor toward the keyboard at their assigned station. Studying and In college use a notebook on the same tabletop.
2. FastAPI validates the session and operation, reads the current room version, and applies the change to the authenticated person's slot.
3. D1 writes the new state only if the version still matches. On a collision the server rereads and retries up to five times. This also lets two people change different furnishing slots without overwriting each other.
4. After a committed edit, join, or sealed letter, the server sends the room version over a WebSocket (an open connection to each visible room screen). The browser asks `GET /api/state?version=…` for the latest saved state. Several quick changes can share one read.
5. A quiet connected screen checks once every two minutes as a safety measure. Returning to the screen or reconnecting triggers a catch-up read. When the channel is unavailable, the browser checks roughly every 4–10 seconds with backoff on errors. Hidden and offline screens pause. For opted-in phones the Worker encrypts a short Web Push message and submits it to the browser's push service. The service worker can display it when the site is closed. Opening an invitation notification takes the user to Together. OS permissions, Focus settings, connectivity and the push provider affect delivery.
6. Each browser calculates walking, seated poses, contacting hands, bedding, props, lighting and camera movement locally. Animation frames generate no Worker traffic.

## What is saved

| D1 table | What it stores |
|---|---|
| `accounts` | Account names, salts and password verifiers. |
| `recovery_codes` | One hashed, replaceable recovery code per account. |
| `account_starters` | Optional initial avatar appearance, applied when a person first occupies a room slot. Subsequent character edits live in the room. |
| `web_sessions` | Expiring session digests associated with each account. |
| `members` | Which account owns each slot. Unique constraints enforce one room per account and at most two members per room. |
| `account_rooms` | Room code, owner, version and a JSON snapshot containing avatar choices, activity, shared invitations, gifts, decor, photos, stickers, books and letter locations. |
| `letter_parts` | Text pieces keyed by room, sender, letter and part number. A reader requests the pieces of a published letter on demand. |
| `push_devices` | Push endpoint and subscription keys for an opted-in session. Expired sessions are excluded from sends. Deleting the session removes its subscription. |

Database triggers assign ownership, initialize a joining member's name and selected appearance, and clean up subscriptions. The `signup_with_character` view and insert trigger make creating an account and saving its initial appearance one atomic operation. The VAPID signing key lives in a Cloudflare Worker secret. Closing both browsers leaves the room in D1. Clearing cookies or switching devices requires another sign-in.

A letter uses a different write sequence from an ordinary edit. The client uploads numbered pieces of up to 32 KiB, retries matching pieces safely, and publishes the envelope after the pieces arrive. The shared snapshot contains its location and metadata. The recipient's character can walk to it before the reader opens. The service enforces request, room and platform storage limits.

## File and folder guide

Paths below are relative to the repository root.

### Entry points, configuration and deployment

| Path | Responsibility |
|---|---|
| `index.html` | Authored application shell, room canvas, dialogs, panel wiring, local state, camera, scene loop, account flow, synchronization and invitation client. It loads the authored scripts listed below. |
| `manifest.webmanifest` | Install name, launch URL, standalone mode, colors and app icons. |
| `icon-192.png`, `icon-512.png`, `window-180.png`, `icon.svg` | PNG launcher/notification icons, Apple Home Screen icon, and the earlier vector asset. |
| `sw.js` | Service-worker install and activation, network-first navigation, cached install assets, offline screen, push display and notification clicks. |
| `server.py`, `START-WINDOWS.bat` | Start the local Uvicorn server. The Windows launcher sets up its environment and opens the site. |
| `requirements-local.txt` | Dependencies for the local FastAPI/Uvicorn server. |
| `pyproject.toml`, `uv.lock`, `pylock.toml` | Cloud Python project and development dependencies, uv's resolved versions, and the Workers packaging lock. |
| `prepare_assets.py` | Builds browser bundles, copies install assets, produces content-hashed URLs, computes integrity hashes and writes the deployment headers. |
| `wrangler.toml` | Worker entry point, static asset routing, D1 binding, invitation Durable Object and migration, rate limiter and sampled logs. |
| `schema.sql` | D1 tables, indexes, triggers and signup view. The deployment reapplies its additive definitions. |
| `.github/workflows/deploy.yml` | Test-gated GitHub Actions deployment on main. It builds assets, provisions the Web Push signing secret when absent, applies the schema and deploys the Worker and assets. |
| `ops/`, `.github/workflows/monitor.yml`, `.github/workflows/alert.yml` | Local release gates, production probes, rollback guards and owner notifications. See the [runbook](ops/README.md). |
| `frontend/interface/recovery.js`, `src/distance_window/services/support.py` | Standalone crash UI and private report queue. Scheduled Worker delivery is separate from account email. |
| `test_api.py` | Local API and SQLite-backed D1 contract checks for accounts, isolation, persistence, subscriptions, invitations, letters and room edits. |
| `README.md`, `PROJECT-GUIDE.md`, `.gitignore` | Setup and deployment instructions, this architecture guide, and exclusions for local environments, databases, secrets and generated tooling. |

### Home tour

`prepare_assets.py` stamps the HTML with a content hash of the built page, app code, service worker, manifest and database schema. Rebuilding identical files leaves the hash alone. The next normal page load after a change opens the tour. Browsers remember the release and last chapter in local storage per guest or account. Clearing site data resets progress. There is no additional server endpoint, room event, polling timer or second scene.

To exercise the guide, build assets, start the local Worker with a local D1 database and the current schema on port 18742, then run `python tests/home_tour.py` with Playwright and Chromium installed. This creates disposable accounts in local D1.

### Browser source in frontend/

| Path | Responsibility |
|---|---|
| `characters/tailoring.js` | Garment profiles, fabric folds, seams and pockets. The `bottoms` field selects the cut separately from the `pants` color and `outfit` top. |
| `characters/shapes.js` | Body proportions, height and build selection, mesh construction and surface normals. |
| `characters/face.js` | Paints a cached expression atlas with open eyes, closed eyes, a broad smile and a thoughtful face. |
| `characters/performance.js` | Bends sleeves and trousers around the moving joints. Sets stride, head turns and nods for each activity. |
| `characters/styling.js` | Builds the hair layers, outerwear, cuffs, colors and outfit details in the character's local coordinates. |
| `characters/models.js` | WebGL renderer for the jointed 3D character, clothing, hair, glasses, limbs and head orientation. |
| `characters/motion.js` | Chooses destinations, waits for a partner, and transitions through walking, entering, holding and leaving a pose. |
| `characters/activities.js` | Activity hand targets, grip positions, held objects, pair spacing and sleeping quilts. |
| `characters/portraits.js` | Canvas portraits and animated fallback art for browsers without the 3D character renderer. |
| `characters/editor.js` | Character controls, type-specific build menu, rotatable preview and save operation. |
| `room/interior.js` | Builds the floor, walls, desk, seating, bed, shelves and other room geometry. |
| `room/workstations.js` | Defines chair and desktop coordinates. Selects the laptop or notebook for each station and positions the actor's wrists against it. |
| `room/furnishings.js` | Defines the selectable object slots, renders their controls and draws plushies, pillows, plants, snacks, cups and light strings. Plushies use a local pivot at the base, with a rotation for the supporting piece of furniture. |
| `room/decorations.js` | Detailed room geometry such as the window view, soft furnishings, bookshelf, cat, window herbs and clock. |
| `room/keepsakes.js` | Meshes and placement for gifts and envelopes, including reusable ceramic shapes. |
| `room/lighting.js` | Calculates light falloff and projected shadows for each floor. |
| `room/attic-effects.js` | Tracks the active floor’s bulbs, draws the glow pass and approximates light in the Canvas fallback. |
| `interface/light-switches.js` | Defines the switches shown for each floor. Sends only the changed key through the existing settings action. The server merges the patch and supplies defaults for older saves. |
| `tutorial/chapters.js` | Chapter copy, menu paths and example labels. Update these when adding new features. |
| `tutorial/illustrations.js` | Local SVG examples with two states per chapter. |
| `tutorial/guide.js`, `tutorial/guide.css` | Tour lifecycle, account progress, index, gestures, keyboard controls and responsive layout. |
| `interface/walking.js` | Combines the touch joystick and WASD in camera coordinates and keeps look gestures on a separate pointer. |
| `interface/controls.js`, `interface/controls.css` | Side controls and panel navigation, focus behavior, responsive layout and character studio styling. |
| `interface/sync.js` | Receives room signals, coalesces state reads and handles reconnects and fallback checks. |
| `interface/accounts.js` | Recovery-code display, password reset, deletion confirmations and clearing a removed room from the screen. |
| `interface/notifications.js` | Device permission, subscription registration, restoration and opt-out. |
| `letters/letters.js` | Compose, upload, seal, collect and read letters. Handles demo storage and the pickup transition. |
| `letters/placement.js`, `letters/letter-style.css` | Pointer, touch and keyboard map placement, plus the composer, marker and scrollable reader layout. |

### Python source in src/

| Path | Responsibility |
|---|---|
| `main.py` | Exposes the FastAPI application locally and adapts it for Cloudflare. Routes current and legacy WebSocket upgrades to the room service. |
| `distance_window/application.py` | Constructs FastAPI and registers routers and exception handlers. |
| `distance_window/config.py`, `distance_window/errors.py` | Build identifier, response headers and size limits, plus the application's HTTP error type. |
| `distance_window/routes/api.py` | HTTP entry points for health/configuration, registration, login, pairing, synchronized edits, letters, push key and device opt-in. Enforces JSON, origin and rate checks. |
| `distance_window/routes/http.py` | Reads size-limited JSON bodies and formats success and error replies. |
| `distance_window/routes/assets.py` | Allowlisted static-file serving for the local server. Cloudflare's asset service serves production files. |
| `distance_window/services/account_controls.py` | Verifies recovery codes, credentials and deletion permissions. |
| `distance_window/services/accounts.py` | Username/password checks, password hashing, session creation and lookup, account snapshots and pairing. |
| `distance_window/services/auth.py` | Resolves a request to its authorized room and member slot. |
| `distance_window/services/rooms.py` | Local create/join, version-aware reads, optimistic write retries and post-commit notification selection. |
| `distance_window/services/world.py` | Initial room and authoritative rules for avatars, shared invitations, gifts, pictures, books, stickers and decor. |
| `distance_window/services/characters.py` | Initial appearance from the signup choice and validation of body-type/build combinations. |
| `distance_window/services/validation.py` | Allowlisted avatar, furnishing, color and activity values. Checks images, stickers, books and edit payloads. |
| `distance_window/services/letters.py` | Validates letter pieces, coordinates, publication and room-scoped access. |
| `distance_window/services/room_events.py` | Signals a new room version after a successful change. |
| `distance_window/services/push.py` | Registers subscriptions, selects the partner's eligible devices, signs VAPID authorization, encrypts payloads and removes expired provider endpoints. |
| `distance_window/live.py` | Authorizes sockets and uses a hibernating Durable Object to signal room clients, retaining the older invitation protocol. |
| `distance_window/database/account_controls.py` | Atomic recovery, reset and deletion queries. |
| `distance_window/database/provider.py` | Chooses D1 for cloud requests or local SQLite for development. |
| `distance_window/database/d1.py` | Parameterized D1 queries for accounts, sessions, membership, state versions and letter storage. |
| `distance_window/database/sqlite.py` | Local database, room codes, demo connection tokens, room snapshots and letter operations. |
| `distance_window/database/encoding.py`, `distance_window/database/letters.py` | Compact JSON serialization with a room-size limit, and shared SQL for letter pieces and draft cleanup. |
| `__init__.py` in `distance_window/`, `database/`, `routes/`, `services/` | Python package markers. |

### Deployed files in public/

`public/index.html` is the deployable page. Its script references point to integrity-pinned files under `public/static/`. Each hash identifies the exact contents of a bundle. Older hashes stay available to previously installed clients.

| Output | Source |
|---|---|
| `characters.js` | Character geometry, faces, portraits, activities, movement, renderer and editor. |
| `keepsakes.js` | Room geometry, furnishings, workstations, gifts and lighting. |
| `controls.js`, `controls.css` | Interface controls, notifications and layout. |
| `letters.js`, `letter-style.css` | Letter composer, placement and reader. |
| `static/<name>.<hash>.js` and `.css` | Immutable releases of the corresponding bundle or stylesheet. |
| `_headers` | Content Security Policy and security and cache headers. |
| `runtime-config.json` | Tells the production page to use the cloud account and synchronization flow. |
| `manifest.webmanifest`, `sw.js`, `icon.svg`, `icon-192.png`, `icon-512.png`, `window-180.png` | Built copies of the installation and service-worker assets. |

For a frontend change, edit the authored files and run `python prepare_assets.py`. For backend changes, run `python test_api.py`. Direct-file demo mode saves browser-local state. The local server uses SQLite. The deployed site uses Cloudflare's persistent D1 database and authenticated accounts.

### Email, curtains and installed icons

- `frontend/interface/email.js` provides the verification and recovery dialogs. `services/email.py` in the backend validates addresses, creates one-time codes, renders HTML and plain-text email, and submits messages to Resend. `database/email.py` manages the verified addresses, hashed challenges, and send budgets in D1. Room snapshots shared with partners contain neither an email address nor a code.
- `frontend/room/furnishings.js` lists the decoration choices. `decorations.js` draws the curtains and wallpaper, and `lighting.js` adjusts window light for the curtain position. Shared decor changes follow the existing room update path.
- `icons/` holds the moon-window artwork at install sizes, including the Android maskable icon. The manifest, iOS touch icon, favicon and service worker use the same artwork. The device test in `frontend/interface/notifications.js` registers the browser’s subscription, then calls the authenticated `push-test` endpoint. It sends through the same encrypted Web Push function as partner alerts.

### Floor activities

`src/distance_window/services/activities.py` defines the allowed solo actions, invitations and durations. `services/world.py` checks each new choice against the current floor and accepts only the original invitation from the other partner. A private invitation has a generic lock-screen message. `frontend/interface/activity-menu.js` builds both menus, selects camera angles and handles temporary activity fallbacks. `frontend/characters/moments.js` provides floor-specific destinations, poses and animated props. The browser animates locally using the existing room state and invitation clock. No frame or gesture requires a server request.

### Room package storage and rendering

The downstairs layout is one setting, `decor.livingLayout`. It uses the existing settings update and room connection. `frontend/room/living-plans.js` maps the shared furniture, activities, walkable areas, camera views and keepsakes into either layout. `living-architecture.js` builds only the selected kitchen and arch. A switch rebuilds the current mesh in place. The server keeps one set of living room decorations, with no extra floor, timer or socket.

The bedroom glimpse above the stairs is static scenery in `stairs.js`. It uses the default bedroom palette and the existing stair lights. It shares the living room's geometry buffer. Looking up never fetches another package or starts a timer or connection.

The active package lives in the existing room row. Existing rooms default to the bedroom (stored as `apartment`). A move must start or end in the bedroom, with `living` below and `attic` above. A package switch uses one guarded database statement through the view in `database/room_packages.sql`. Its trigger archives the outgoing decor and keepsakes, activates the destination with current avatars, and removes the destination’s archive. Up to two inactive floors are saved without sockets, timers or background jobs. Ordinary state checks still read the active row. Published letter text remains in room-scoped pieces and draft cleanup preserves pieces referenced by the archive.

`database/packages.py` under `src/distance_window` builds the switch statement. Each activation has a fresh ID, so delayed writes from a previous visit cannot land in the newly active room. `frontend/room/packages.js` provides floor defaults and decoration choices. `frontend/room/travel.js` drives the Floors menu, camera shortcuts and avatar travel. `stairs.js` provides stair dimensions, ladder, hatch and bean bag. `living.js` builds the lounge, `kitchen.js` the cooking and dining area, `home-layout.js` the photo slots and avatar destinations, and `home-views.js` the TV screen. `attic-sky.js` and `attic-canvas.js` supply the mountain view to both the living room and attic. `frontend/room/attic.js` builds the pitched shell, night sky, bedside alcove and attic furniture. The scene builder reuses the existing WebGL buffer and releases the previous photo textures when the package changes. Only the active snapshot is sent to a browser.
