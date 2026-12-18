<div align="center">

<img src="public/icon.svg" width="96" alt="C.A.R.E Guardian icon" />

# C.A.R.E Guardian

**Web dashboard for the C.A.R.E smart wheelchair. Family and caregivers can watch, talk and help from any phone or laptop.**

![version](https://img.shields.io/badge/version-Version 3 (v7.0 + VoiceEye)-4f8ff7)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![Node](https://img.shields.io/badge/Node.js-18%2B-3c873a)
![platform](https://img.shields.io/badge/runs%20on-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey)

</div>

---

## ✨ What it does

| | |
|---|---|
| 🗺️ **Live map** | Where the wheelchair is right now (GPS) |
| ❤️ **Health** | Heart rate, SpO₂, temperature, live ECG-style trace |
| 💬 **Talk** | Speak or type to the patient. The wheelchair's AI says it out loud |
| 🚨 **Alerts** | Urgent requests and warnings, with acknowledge |
| 🦽 **Wheelchair** | Mode (manual / voice), stop, battery, signal |
| 🏠 **Home control** | Switch lights and fans (relays) |
| 📷 **Camera** | ESP32-CAM / MJPEG streams |
| 👨‍👩‍👧 **Family accounts** | Owner, guardian and viewer roles |
| 📴 **Works offline** | Installable app (PWA); messages wait and are sent later |

It has its **own MQTT broker built in**, so on the same Wi‑Fi the wheelchair finds it by itself. No extra setup.

---

## 📦 Versions

| Version | What's in it | Download |
|---|---|---|
| **Version 3** (newest ⭐) | Everything in Version 2 **+ VoiceEye link**: the patient's eye-control app sends needs, calls and messages straight to Guardian (Settings → link code) | [Release v3](../../releases/tag/v3) |
| **Version 2** | "Calm Glass" redesign: light/dark theme, sidebar on desktop, bottom tabs on phone (app v7.0) | [Release v2](../../releases/tag/v2) |
| **Version 1** (old) | "Desktop Glass" look: macOS-style dock, menu bar, ⌘K search, Talk sections (app v6.8) | [Release v1](../../releases/tag/v1) |

All three are full apps. Choose one, download its **Source code (zip)** from the release page, and follow the steps below. The steps are the same for both.

---

## 🚀 Setup on any laptop (step by step)

> ⏱️ About 10 minutes the first time. You only need to do steps 1–4 once.

### Step 1: Install Node.js
1. Open **https://nodejs.org**
2. Download the **LTS** version (the big green button) and install it (Next → Next → Finish).
3. Check it worked. Open a terminal:
   - **Windows:** Start menu → type `cmd` → Enter
   - **Mac:** `⌘ + Space` → type `Terminal` → Enter
   - **Linux:** `Ctrl + Alt + T`

   then type:
   ```bash
   node -v
   ```
   You should see a number like `v20.x.x` or higher. ✅

### Step 2: Download the app
- **Easy way:** Go to [Releases](../../releases), pick **Version 3** (newest) or an older one, click **Source code (zip)**, then unzip it (e.g. to your Desktop).
- **Git way:**
  ```bash
  git clone https://github.com/void0tty/CARE-Guardian.git
  ```

### Step 3: Open a terminal inside the folder
- **Windows:** open the folder, click the address bar, type `cmd`, press Enter.
- **Mac:** right-click the folder → **New Terminal at Folder** (or type `cd ` in Terminal and drag the folder in).
- **Linux:** right-click inside the folder → **Open in Terminal**.

### Step 4: Install (one time)
```bash
npm install
```
Wait until it finishes (1–3 minutes). Warnings are OK.

### Step 5: Start it
```bash
npm run fast
```
When you see `Ready` / `started server on … :3000`, open your browser at:

👉 **http://localhost:3000**

### Step 6: First login
1. The first page says **"Set up your care hub"**. Create the **owner** account (your name + password).
2. Done! Add family members later in **Settings → Account**.

### Next time
Just open a terminal in the folder and run `npm run fast` again. (Steps 1–4 are not needed again.)

To stop the app: press `Ctrl + C` in the terminal.

---

## 📱 Open it on your phone

1. Phone and laptop must be on the **same Wi‑Fi**.
2. Find the laptop's IP address:
   - **Windows:** `ipconfig` → "IPv4 Address"
   - **Mac:** System Settings → Wi‑Fi → Details → IP address
   - **Linux:** `hostname -I`
3. On the phone open `http://<that-ip>:3000`, e.g. `http://192.168.0.105:3000`
4. When the computer asks, **Allow** Node.js through the firewall.

> 🎤 The microphone (Talk page) works on `http://localhost` or **https** only. On the phone over plain http, typing still works.

---

## 🦽 Connect the wheelchair (Cardputer)

1. Keep **Settings → Connection → Broker URL** **empty**. The app runs its own broker on port `1883`.
2. On the Cardputer, set MQTT host to **`auto`**.
3. Both find each other on the same Wi‑Fi. The status turns **Online**. ✅
4. (Optional) **Settings → Connection → AI key (Gemini)**: paste the key once. It is stored only on your server and sent to the Cardputer.

Want to use your own broker (e.g. Mosquitto)? Put its URL in Broker URL, e.g. `mqtt://192.168.0.10:1883`, and press **Test connection**.

---

## ⚙️ Optional settings (`.env`)

Everything can be set inside the app, so this is **not needed**. For advanced use, copy `.env.example` to `.env` and fill in what you need:

| Variable | What it is |
|---|---|
| `AUTH_SECRET` | Secret for login cookies (auto-created if empty) |
| `CARE_DATA_DIR` | Where data is saved (default `./.care-data`) |
| `COOKIE_SECURE` | Set `1` only when served over https |
| `CARE_MQTT_URL` / `USER` / `PASS` / `PREFIX` | First-run broker defaults |

---

## 💾 Your data

Accounts, chat and settings are saved in the **`.care-data/`** folder (`db.json` + `secret.key`).
- **Back it up** by copying this folder.
- **Moving to a new laptop?** Copy `.care-data/` into the new app folder → everything is kept.
- It is in `.gitignore`. **Never upload it** to GitHub.

---

## 🛠️ Problems?

| Problem | Fix |
|---|---|
| `node` / `npm` not found | Install Node.js (Step 1), then **close and reopen** the terminal |
| `Port 3000 is already in use` | Close the other app, or run `npx next start -p 3001` and open `:3001` |
| Phone can't open the page | Same Wi‑Fi? Firewall allowed for Node? Use the laptop's IP, not `localhost` |
| Wheelchair stays Offline | Broker URL empty + Cardputer host `auto`; allow port `1883` in the firewall |
| Page looks old after update | Refresh with `Ctrl + Shift + R` (`⌘ + Shift + R` on Mac) |
| `npm install` errors | Delete the `node_modules` folder and run `npm install` again |

---

## 🧑‍💻 For developers

```bash
npm run dev     # dev mode with hot reload (slower)
npm run build   # production build
npm start       # run the production build
```

Stack: Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS · MQTT.js · Aedes (built-in broker).

The MQTT topics and the full version history are in [CHANGELOG.md](CHANGELOG.md).

> Data is stored in one JSON file, made for **one household / one server**. To use it outside your home network, put it behind https (Caddy / nginx) and set `COOKIE_SECURE=1`.
