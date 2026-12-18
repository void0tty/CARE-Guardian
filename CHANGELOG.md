# C.A.R.E Guardian v6 (v3 Desktop Glass look + all v5 features)

Real web app for the C.A.R.E wheelchair: login, live MQTT, talk with the patient, history, settings.

## Run
```
npm install
npm run build && npm start      # http://localhost:3000   (or: npm run dev)
```
First visit → "Set up your care hub" creates the **owner** account. After that, add family/caregivers in Settings → Account.
Data lives in `.care-data/` (db.json + secret.key). Back it up; do not commit it.

## MQTT (server-side)
The Next.js server connects to your broker (so passwords never reach the browser). Set it in **Settings → Connection** (use *Test connection*), or via `.env`.
Local Mosquitto example (`/etc/mosquitto/conf.d/care.conf`): `listener 1883` + `allow_anonymous false` + password file.
URL examples: `mqtt://192.168.0.10:1883`, `ws://192.168.0.10:9001`.

Topics (prefix `care`, same as the Cardputer firmware):
| topic | dir | payload |
|---|---|---|
| care/device/status | device→web | {"online":true} retained / LWT |
| care/device/state | device→web | mode, dir, phase, ai, rssi, bat, pitch, roll, gyro, esp, txok, txfail, ip |
| care/chat | device→web | {from:"patient"/"ai"/"request", text, urgent} |
| care/event | device→web | {type,a,b} |
| care/gps | device→web | {lat,lng,sat,spd,alt,src:"cardputer"/"lora"} — Cap LoRa-1262 GPS, drives the live map |
| care/config | web→device | retained {patient,guardian,contacts} — the AI and the offline panel use it |
| care/guardian/say | web→device | {text,from} |
| care/cmd | web→device | {cmd:"mode",value:"manual"/"voice"} or {cmd:"stop"} |
| wheelchair/data | hub→web | hr, spo2, roomTemp, hum, engineTemp, lat, lng |
| care/home/<id>/set | web→relay | {on:true/false,…} |

## Talk with patient
Talk page → mic button → browser asks permission → your speech becomes text (Chrome/Edge, Bangla or English) → `care/guardian/say` → the Cardputer's Gemini AI rephrases it and speaks to the patient. The patient's words come back on `care/chat` and appear live. Microphone needs `http://localhost` or **https**.

## Roles
owner = everything · guardian = talk/control/acknowledge · viewer = read only.

## Notes
- Camera tab shows MJPEG/snapshot URLs you add (ESP32-CAM etc.). Browsers block http streams on https pages.
- Single-process JSON storage is meant for one household. Keep one server instance.
- Put it behind https (Caddy/nginx) if you expose it outside your home network, and set COOKIE_SECURE=1.

## v5: live map, offline behaviour
- **Overview** is a full-screen live map (GPS from the Cardputer cap, or LoRa gateway, or the sensor hub as last resort) with the heart trace, chair status, needs and conversation floating on top. Tiles come from OpenStreetMap; without internet the map shows a grid + the trail, and tiles you have seen are cached.
- **Server down / no network on the phone?** The page is a PWA (service worker, `public/sw.js`): the last pages and map tiles load from cache (needs `https` or `localhost`). Messages written while the server is unreachable wait in the browser outbox and are sent when it is back.
- **Device offline?** Family messages are queued on the server and sent the moment the Cardputer reconnects (marked "waiting for Cardputer").
- **Server/broker unreachable but the chair is near?** Open the Cardputer's own panel (Wheelchair → Local panel, or its own Wi‑Fi `CARE-xxxx`, http://192.168.4.1).
- Everything that needs the internet by nature (Gemini AI, map tiles first time) is the only part that stops without it.

## v6.1 — AI key + speed
- Settings → Connection → "AI key (Gemini)": paste the key once. It is stored on the server only (never in the browser or in this zip) and pushed to the Cardputer as a one-shot MQTT command (`<prefix>/cmd {cmd:"key"}`, not retained). If the device is offline it is re-sent when it reconnects; the card shows "Cardputer confirmed" when the device acknowledges.
- Use a private broker or TLS; a public broker can be read by anyone.
- Speed: for daily use run `npm run fast` (production build). `npm run dev` is always slower. Also: static background, lighter blur, no page-wide filter in transitions, ECG at 30 fps and paused off-screen, sensor updates throttled to 1/s, map lazy-loaded.

## v6.7 — zero-config
The server starts its own MQTT broker (port 1883, LAN only) and announces itself on the WiFi. Leave Settings > Connection > Broker URL EMPTY and set the Cardputer MQTT host to `auto`: they connect by themselves. If the sensor hub publishes to another broker (e.g. broker.hivemq.com), put it into "Sensor hub broker". The AI can switch the devices of the Automation page. Run `npm install` after unzipping (new package: aedes). Allow incoming connections for node in the macOS firewall.

## v6.8
Talk page: sections (Everything / Patient / AI / Family / Requests) with counts, and a Clear button (owner) that deletes the current section; every open browser updates immediately. Settings > Advanced > Delete Conversation now also updates open pages.

## v7.0 — "Calm Glass" redesign
- New simple, soft look (light-blue glass). **Light, dark or follow the device** (switch in the sidebar / top bar / Settings > Account).
- Desktop: left sidebar. Phone: top bar + bottom tab bar (Home, Health, Talk, Alerts, More). The macOS-style dock, menu bar and ⌘K search are gone.
- All pages restyled the same way (Home, Health, Talk, Alerts, Wheelchair, Location, Home control, Camera, History, Settings, Login).
- Update: unzip over the old folder, then `npm run fast` (the service worker cache is now `care-v7`).
