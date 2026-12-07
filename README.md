# ParkPath 🅿️

[![CI](https://github.com/jinosabu1999/ParkPath/actions/workflows/ci.yml/badge.svg)](https://github.com/jinosabu1999/ParkPath/actions/workflows/ci.yml)

**Never forget where you parked.** One tap when you step out, a glowing compass arrow when you walk back, and a parking-meter timer that nags you before the ticket does.

> 100% free · zero dependencies · no paid API, no paid library, no servers, no accounts.
> Everything stays on your device.

---

## ✨ Features

| Feature | What you get |
|---|---|
| **🛝 Slide-to-PARK** | One deliberate slide locks your GPS fix (no accidental pocket taps) — then a **parking-ticket sheet** with a torn perforation and "PARKED" stamp lets you name the bay, snap a photo, set the meter, and reuse old spot names with one tap. The home screen is a live dashboard: clock, place context, active-spot banner and daily stats. |
| **🛰 Honest GPS status** | The header chip shows the true signal state — `gps ready`, `weak gps`, `locating…`, `location blocked`, `needs https`. **Tap it for a precise diagnosis** with the exact remedy, automatic retry after timeouts, and live reaction to permission changes. |
| **🔦 Compass walk-back** | A live heading-up radar: distance in huge digits, a needle that points at your car, and a heading tape like an aircraft HUD. When you're facing the car it turns **green** and beeps. |
| **📡 Distance mode** | No compass sensor? No problem. ParkPath watches whether you're getting **closer ↘** or going the **wrong way ↗** — works even in underground garages. |
| **⏱ Parking meter** | Set 30m/1h/2h/4h when you park. A live countdown sits on the Find screen, and when it expires you get a notification, vibration and a one-tap **+15m** snooze. |
| **📷 Spot photo** | Snap your bay number, the level sign, or your car. Auto-compressed on-device, shown as a thumbnail on the walk-back screen. |
| **🕘 History** | Every spot with relative time, distance from *you right now*, active/found/meter badges, notes, and one-tap **walk to it** / **share**. |
| **📲 Share** | Prefilled WhatsApp message with coordinates + a Google Maps link (free `wa.me` deep link — great for the group park). Web Share API on mobile. |
| **📦 Export / import** | Backup everything as a JSON file. Move between phones with no account. |
| **📴 Offline-first** | A service worker caches the whole app. In a concrete garage with zero bars, it still works — GPS doesn't need the network. |
| **🔒 Private** | No analytics, no telemetry, no third-party requests. Your movements are nobody's business but yours. |
| **🫧 iOS 27 Liquid Glass UI** | Floating glass tab bar with a morphing selection pill, minimize-on-scroll, darkened edges + specular highlights, springy sheets, segmented-control timer, and a Reduce Transparency accessibility fallback. |

## 🆓 The free pledge

* **No paid APIs** — GPS is the browser's; direction comes from device sensors; distance/bearing are hand-rolled haversine math. No map tiles, no geocoding, no AI calls.
* **No paid libraries** — pure HTML + CSS + vanilla JS. Zero `node_modules`, zero build step, zero `package.json`.
* **No hosting cost** — static files; runs on GitHub Pages, Netlify, Cloudflare Pages (all free tiers) or any `python3 -m http.server`.
* **No ads, no accounts, no subscriptions.** Ever.

## 🚀 Run it

```bash
# any static server works — e.g.
python3 -m http.server 8000 --bind 0.0.0.0
# then open http://localhost:8000
```

Or just deploy the folder as-is:

* **GitHub Pages** → push the `parkpath/` folder, Settings → Pages → deploy from branch.
* **Netlify** → drag-and-drop the folder at app.netlify.com/drop.

> Geolocation & the compass require **HTTPS** (or `localhost`) — every free host above gives you that automatically.

## 📱 Install as an app

Open it in mobile Chrome/Safari → **Share → Add to Home Screen**. It installs as a standalone app (manifest included) and works fully offline after the first load.

## 🧭 Browser notes

* **iOS Safari** asks for motion permission the first time you tap *compass* — allow it, then hold the phone flat.
* **Android Chrome** gives absolute compass heading out of the box; if the needle sits off, run the **guided figure-8 calibration** in Settings — it reads the live magnetometer and tells you exactly when the sensor has seen enough of the field.
* No sensor at all? You'll be in **distance mode** (closer / wrong-way guidance) — still gets you back to the car.
* Vibration is Android-only (iOS blocks it); notifications on iOS need the installed PWA.

## 🗂 Repo layout

```
parkpath/
├── .github/workflows/
│   └── sync-sw-version.yml  # auto-bumps the sw.js cache version on push
├── index.html      # the whole app — markup + CSS + JS in one file
├── sw.js           # offline app-shell service worker
├── manifest.json   # PWA manifest
├── icon.png        # app icon
└── README.md
```

> **Single-file app:** everything lives in `index.html` — open it in the repo and you can read the
> entire project top to bottom without jumping between files. Still zero dependencies, still no build step.

## 🔄 Automatic cache versioning

`sw.js` stores the offline cache under a versioned key (`const CACHE = 'parkpath-…'`).
Whenever you push a change to `index.html`, `manifest.json`, or `icon.png`, the
**`sync-sw-version.yml`** GitHub Actions workflow:

1. computes a **content hash** of those three files,
2. rewrites the `CACHE` line in `sw.js` to match,
3. checks the syntax (`node --check`) and commits the change back.

Every deploy therefore busts stale caches automatically — no manual version bumps, ever.

**Loop-safe by design:** the workflow only *triggers* on the three assets, but the bot only ever
*commits* `sw.js` (which can't re-trigger it), and the commit message carries `[skip ci]` as a
second guard. The hash is deterministic, so a re-run with unchanged assets is a no-op.

> Requires **Settings → Actions → General → Workflow permissions → "Read and write permissions"**
> (or the `permissions: contents: write` block already in the file, which covers new repos).

## 🔐 Privacy

All data lives in your browser's IndexedDB (localStorage fallback). There is no backend to send it to. Clear it anytime in **Settings → Clear all data**, or export it first.
