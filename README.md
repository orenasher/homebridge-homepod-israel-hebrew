<p align="center"><img src="assets/icon.png" width="140" alt="HomePod Israel Hebrew"></p>

<p align="center">
  <a href="https://github.com/homebridge/homebridge/wiki/Verified-Plugins"><img src="https://img.shields.io/badge/homebridge-verified-blueviolet?color=%23491F59&style=flat" alt="verified-by-homebridge" /></a>
  <a href="https://www.npmjs.com/package/homebridge-homepod-israel-hebrew"><img src="https://img.shields.io/npm/v/homebridge-homepod-israel-hebrew?color=F99211" /></a>
  <a href="https://paypal.me/orenasher"><img src="https://img.shields.io/badge/donate-PayPal-red" /></a>
</p>

# HomePod Israel Hebrew

**Natural-voice spoken announcements on your HomePods — from Apple Home switches, Siri and automations. Built for Hebrew, works in English too.**

🇮🇱 [מדריך בעברית](README.he.md) (default language of the plugin)

Type a sentence → it becomes a switch in Apple Home → turn it on and the HomePod says it. For every sentence you choose which HomePod speaks (one, several or all together), which voice and what volume.

<!-- community-links:start -->
<div align="center">

<a href="https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M"><img alt="Follow the WhatsApp channel" src="https://img.shields.io/badge/Follow%20the%20WhatsApp%20channel-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" height="64"></a>

<h3>Apple Home Israel · בית חכם</h3>

<b>New plugins, updates and smart-home tips – first on the WhatsApp channel</b><br>
<b>פלאגינים חדשים, עדכונים וטיפים לבית החכם – קודם כל בערוץ הוואטסאפ</b>

<a href="https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M"><b>👈 לחצו כאן ועקבו אחרי הערוץ בוואטסאפ 👉</b></a>

<a href="https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5"><img alt="WhatsApp community" src="https://img.shields.io/badge/WhatsApp%20community-128C7E?style=for-the-badge&logo=whatsapp&logoColor=white"></a>
<a href="https://www.facebook.com/share/g/1DbzBW7MWB/"><img alt="Facebook group" src="https://img.shields.io/badge/Facebook%20group-1877F2?style=for-the-badge&logo=facebook&logoColor=white"></a>
<a href="https://www.facebook.com/share/18DkzAx47R/"><img alt="Facebook page" src="https://img.shields.io/badge/Facebook%20page-0866FF?style=for-the-badge&logo=facebook&logoColor=white"></a>
<a href="https://t.me/homekitisrael"><img alt="Telegram" src="https://img.shields.io/badge/Telegram-229ED9?style=for-the-badge&logo=telegram&logoColor=white"></a>
<a href="https://www.instagram.com/homekitisrael"><img alt="Instagram" src="https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white"></a>
<a href="https://www.tiktok.com/@homekitisrael"><img alt="TikTok" src="https://img.shields.io/badge/TikTok-000000?style=for-the-badge&logo=tiktok&logoColor=white"></a>

</div>
<!-- community-links:end -->

## Highlights

- 🇮🇱 **Made for Israelis** — Hebrew by default, bilingual settings screen (Hebrew / English toggle).
- 💬 **One phrase = one switch.**
- 📁 **One group (optional)** — all switches inside a single accessory called "My voice files", keeping Apple Home tidy.
- 🚨 **Urgent phrases** — jump the queue and play even during quiet hours.
- 🌙 **Quiet hours** — at night announcements play quietly, or not at all — on all HomePods or only on the ones you pick (e.g. the bedroom).
- 🌅 **Good morning with today's weather** — day, date and forecast, free, no key.
- 🔢 **Changing values in phrases** — {time}, {weather}, {temp}… or your own values from the webhook.
- 🎵 **Music continues after an announcement** — the music pauses and picks up right after it.
- 🔔 **Chime before announcements (optional)** — ding-dong or a soft tone, with special beeps for urgent ones.
- 📡 **"Connected" sensor per HomePod** — know right away when one is unavailable.
- 🔊 **Pick the HomePods per phrase** — kitchen only, bedroom only, or both together.
- 🎙️ **Voice + style per phrase** — 16 truly different Gemini voices (free key), Microsoft's Hila & Avri, Google and ElevenLabs; 9 styles: cheerful, calm, whisper, announcer, urgent, warm, excited, playful.
- ▶️ **Test playback** right from the settings screen.
- 🔍 **Automatic HomePod discovery** — no IP hunting.
- 🔁 **Cache & fallback** — each phrase is generated once; if a voice service fails it falls back to a free voice.
- 🔗 **Webhook** — say any text from iPhone Shortcuts.
- 🧩 **Fully self-contained** — no other plugins, nothing to install by hand.

## Independence & backup

- The plugin **installs and maintains its own AirPlay engine** (pyatv) in a private environment with pinned, known-good versions. No commands to run.
- **Settings** live in the Homebridge config, so they are part of the Homebridge **backup**.
- The voice engine and the generated audio are kept in folders that Homebridge leaves out of backups (`.venv` and `.cache`), so the plugin keeps your backup small enough to restore (Homebridge restores up to 25 MB).
- Restore Homebridge from a backup and everything comes back; the voice engine rebuilds itself on first start (a few minutes, one time) and the audio for your phrases is recreated in the background.

---

## Step-by-step setup

1. **Install** — Homebridge UI → **Plugins** → search **homebridge-homepod-israel-hebrew** → **Install**.
2. **Voice engine** — the first time Homebridge starts with the plugin set up, the plugin installs its voice engine **by itself**: it downloads **pyatv (about 75 MB)** into a folder inside the Homebridge storage folder (`homepod-israel-hebrew-engine`). Nothing is installed system-wide. This takes a few minutes, one time. You can also start it yourself: open the plugin settings (⚙️) and, if the badge says *"Voice engine not installed"*, tap **Install voice engine**.
3. **Add HomePods** — tap **🔍 Find HomePods**, then **Add** next to each. Rename them and set a default volume if you like. Tip: give each HomePod a fixed IP in your router.
4. **Write phrases** — tap **➕ Add phrase**. Type the text, tick **who speaks** (none ticked = all), pick a voice, optionally a custom volume, and tap **▶️ Play now** to hear it.
5. **Save** and restart Homebridge. The switches appear in Apple Home.
6. **Use it** — tap the switch, ask Siri, or trigger it from an Apple Home automation.

### ✏️ Changing what an existing phrase says
You can edit the text of a phrase in the settings and the switch stays the same: its name is kept, so automations keep working. A new switch is created only if you change the **Switch name** itself (or delete a phrase and add a new one).

### 📁 All switches in one group (optional)
Got many phrases? Collect all the switches into one accessory so Apple Home stays tidy.
1. In the plugin settings, under the phrase list, tick **"📁 All switches in one group"**.
2. Optionally rename the group (default: **"קבצי הקול שלי"** — "My voice files").
3. Save and restart Homebridge.
4. Apple Home shows one accessory; open it to find a switch for each phrase. (HomeKit allows about 100 switches per accessory, so beyond 90 phrases a second group "קבצי הקול שלי 2" is created automatically.)

> ⚠️ Switching between separate switches and the group (either way) recreates the switches, so existing automations and scenes need to be reconnected. Siri keeps working by switch name.
> 💡 If Apple Home shows the switches as separate tiles: long-press one of the switches → ⚙️ → turn off **Show as Separate Tiles**.

### 🚨 Alarm system
Turn your HomePods into an alarm, like the Aqara hub alarm:
1. In the **"🚨 Alarm system"** card tick **"Enable the HomePod alarm system"**.
2. Tap **"➕ Add sensor"** for each door, window or motion sensor: give it a name (e.g. *Front door*), pick its type, and tick the modes it should be active in (default: Away – everything, Night – doors and windows; Home – nothing).
3. Set the entry delay, exit delay, siren length and volume (defaults: 30 s, 30 s, 2 min, 100). **Save** and restart.
4. Apple Home now shows **"HomePod מערכת אזעקה"** (Home / Away / Night / Off) and a switch per sensor, e.g. **"HomePod אזעקה Front door"**.
5. Create **one automation per sensor**: *when the front door opens* → turn on **"HomePod אזעקה Front door"**. No conditions needed – the plugin checks the mode itself.

What happens: Away arms after the exit delay (with a spoken countdown). When an active sensor opens, the HomePods ask you to disarm within the entry delay; if you don't, the siren (urgent beeps + a spoken warning at full volume) plays until you disarm or the siren time ends, and Apple Home shows the alarm as **triggered** (turn on its notifications). Disarm from the Home app, Siri ("turn off the alarm") or any automation (e.g. when you arrive home).

### 🛡️ Security announcements
Got security sensors in Apple Home for your home network – from your router's plugin or any network-security plugin (for example **homebridge-linksys-velop** for Linksys Velop routers)? They can trigger spoken warnings:
1. In the phrases card tap **"🛡️ Add security announcements"** – 5 phrases are added (router impersonation, network scan, router settings changed, rogue DHCP server, unknown device). The first four are urgent and start with a chime.
2. Tap **Save** and restart Homebridge.
3. In Apple Home create an automation per sensor: *when the sensor detects* → turn on the matching "HomePod Security …" switch.

### 🔔 Chime per phrase
Tick **"🔔 Chime"** next to a phrase to always start it with a chime, even when the general chime is off.

### 🏷️ "HomePod" in front of switch names
By default every switch shows up in Apple Home with **HomePod** in front, e.g. "HomePod Dinner is ready", so announcement switches are easy to tell apart.
- To turn it off: **General settings** → untick **"Add HomePod in front of every switch name"** → Save → restart (`"homepodPrefix": false`).
- Only the shown name changes. The switch stays the same, so **existing automations keep working**.
- For switches that already exist, Apple Home sometimes keeps the old name. You can rename them by hand in the switch settings — that doesn't affect automations either.

### 🔊 Separate volume per HomePod
When a phrase plays on more than one HomePod you can give it a different volume on each:
1. Under the phrase tick **"Separate volume per HomePod"**.
2. A slider appears for each HomePod — set each one (e.g. Kitchen 80, Bedroom 35).
3. Tap **Save** and restart.

Priority: the phrase's per-HomePod volume → the phrase volume → the HomePod's default volume.
In `config.json`: `"volumes": { "Kitchen": 80, "Bedroom": 35 }`.

### 🔢 Numbers and times
You can type digits. The plugin turns them into Hebrew words before speaking:
- `השעה 8 בערב` → "השעה שמונה בערב"
- `20:00` → "שמונה בערב", `7:30` → "שבע וחצי בבוקר"
- `15%` → "חמש עשרה אחוז", `24°` → "עשרים וארבע מעלות"

### 🌅 Good morning with today's weather
1. In the settings, open the **☀️ Weather & good morning** card and type your city (for example `Kfar Yona`). Tap **🔍 Check forecast** to make sure it is found.
2. Tick ✓ what the HomePod should say: day, date, Hebrew date, time, temperature now, weather, what to wear and "Have a great day". The preview below shows how it will sound. If you already have a "Good morning" phrase, it updates by itself — same switch, automations keep working.
3. Tap **🌅 Add a "Good morning" phrase** (only if you don't have one yet). A phrase is added: `Good morning! It is {day}, {date}. {weather} {clothes} Have a great day!` You can change the wording.
4. Tap **Save** and restart Homebridge.
5. In Apple Home, create an automation: **A time of day occurs** → 7:00 → turn on **HomePod Good morning**.

Every morning the HomePod says something like: "Good morning! It is Tuesday, December 22. Today it will be light rain, between 10 and 19 degrees. 65 percent chance of rain. In the morning wear a jacket, and at midday you can switch to a sweatshirt. And don't forget an umbrella."
The forecast comes from Open-Meteo: free, no key, no sign-up.

### 🔢 Phrases with changing values
Write a word in curly brackets and it is replaced with the current value just before the phrase is spoken:

| Write | Says |
|---|---|
| `{time}` / `{שעה}` | the time now |
| `{day}` / `{יום}` | the day of the week |
| `{date}` / `{תאריך}` | the date |
| `{hebdate}` / `{תאריך עברי}` | the Hebrew date (e.g. 12 Tevet 5787; in Hebrew: י״ב בטבת תשפ״ז) |
| `{weather}` / `{מזג אוויר}` | today's forecast as one sentence |
| `{clothes}` / `{לבוש}` | what to wear today: morning, midday and evening (by the "feels like" temperature), plus an umbrella reminder |
| `{temp}` / `{טמפרטורה}` | the temperature outside now |
| `{max}` `{min}` `{rain}` | today's high, low and chance of rain (%) |

**Your own values** (for example the boiler temperature): use any other name, like `{boiler}`, and send the value with the webhook:
```
http://<Homebridge-IP>:8095/announce?name=Boiler%20temperature&boiler=55&token=...
```
In the iPhone **Shortcuts** app: *Get the state of* the sensor → *Get contents of URL* with the address above, putting the sensor value after `boiler=`. A switch with changing values does not prepare its audio in advance — the text is different each time.

### 🎵 Music continues after an announcement
AirPlay can't mix two sounds, so an announcement interrupts music playing on the HomePod. The plugin notices the music was playing and presses play again right after the announcement, so it continues from the same spot. On by default; to turn it off, uncheck **🎵 Resume the music after the announcement** in the general settings.

### 📢 Several announcements at once
When several automations fire together, the announcements play back to back, with a single chime first (if enabled). Each HomePod queues up to 10 announcements.

### 🚨 Urgent phrases
Every phrase has an **"🚨 Urgent"** checkbox. An urgent phrase:
- jumps the queue (plays right after the announcement that is playing now),
- is always accepted, even when many announcements are already waiting,
- plays at its normal volume even during quiet hours,
- and, if the chime is on, starts with urgent beeps.

Great for alarms, a door left open, a water leak, etc.

### ⚙️ General settings
At the top of the settings screen, under the default voice:
1. **🌙 Quiet hours** — tick it, pick from/until (e.g. 22:00 to 07:00) and choose *Lower the volume to* (move the slider) or *Do not play at all*. Under **On which HomePod?** tick the HomePods the quiet hours apply to — e.g. only the bedroom, so the kitchen keeps speaking normally. None ticked = all HomePods.
2. **🔔 Chime before every announcement** — tick it and pick *Ding-dong* or *Soft tone*. Next to "For urgent ones" pick *Urgent beeps*, *Same chime* or *No chime*. ▶️ plays a sample on the first HomePod.
3. **📡 "Connected" sensor for each HomePod** — tick it and choose how often to check (default every 5 minutes). After saving and restarting, Apple Home shows a contact sensor per HomePod, e.g. **"Kitchen מחובר"**: *closed* = connected, *open* = unavailable. Turn on its notifications or use it in an automation.

After changes tap **Save** and restart Homebridge.

---


> 📢 **Stay updated:** [follow the WhatsApp channel](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M) for new plugins and updates first. Need help? Ask in the [WhatsApp community](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5), the [Facebook group](https://www.facebook.com/share/g/1DbzBW7MWB/) or on [Telegram](https://t.me/homekitisrael). Also on [Instagram](https://www.instagram.com/homekitisrael) and [TikTok](https://www.tiktok.com/@homekitisrael).

## Voices & styles

Every phrase has a **voice** (who speaks) and a **style** (how they speak).

| Voices | How many | Free or paid? |
|---|---|---|
| 🎙️ **Gemini** — Zephyr, Kore, Leda, Sulafat, Puck, Charon, Algenib… | 16 truly different voices, 8 female / 8 male | 🆓 **Free** — free key, no credit card |
| 👩👨 **Microsoft** — Hila, Avri | 2 native Hebrew voices | 🆓 **Free**, no key |
| 👩👨 Multilingual — Ava, Emma, Andrew | 3 (may have an accent) | 🆓 **Free**, no key |
| 👩👨 **Cartesia** — native Hebrew voices | from their library | 🆓 **Free up to a quota** — 20,000 characters/month, no credit card |
| 🎤 **Your own voice** — voice cloning | The HomePod speaks in your voice | 💳 **Paid** — ElevenLabs plan with Voice Cloning |
| 👩👨 **OpenAI** — Coral, Nova, Onyx, Ash… | 13 voices | 💳 **Paid** — pay-as-you-go, credit card required |
| ⭐ ElevenLabs | any voice from the library | 💳 **Paid** (small free quota) |
| 👩👨 Google Chirp 3 HD | 12 | 💳 **Needs a Google Cloud billing account** (monthly free quota) |

> 💡 **You don't have to pay anything.** Gemini, Microsoft and Cartesia (free quota) are plenty. Paid voices are an optional extra.
> Each phrase is generated **once** and cached — replaying it uses no quota.

**Styles:** normal · cheerful · calm · whisper · announcer · urgent · warm · excited · playful.
Gemini voices really *perform* the style; for Microsoft voices a style is only a speed/pitch change — so for real variety use Gemini.

**Gemini (free, 2 minutes):** open [aistudio.google.com/apikey](https://aistudio.google.com/apikey) (if an *Import projects* window opens, just close it) → **Create API key** → pick any project → **Copy** → paste it in the yellow box in the settings → pick a Gemini voice.
The key starts with `AQ.` (Google's new format) or `AIza` (old format) — both work. 🔒 Keep it private; if it was exposed, delete it in AI Studio and create a new one.

**🎤 Voice cloning (💳 paid):** set an ElevenLabs key (a plan with Voice Cloning is required) → record 1–2 minutes of clear speech (e.g. Voice Memos) → settings → **Voice cloning** → name it, pick the file, **Create voice**. Only clone your own voice or someone who agreed.

**Cartesia (🆓 free up to 20,000 characters/month):**
1. Sign up at [play.cartesia.ai](https://play.cartesia.ai) (Google sign-in works).
2. On **"How did you hear about us?"** tap **Skip** (bottom left).
3. On the next screen tap **Start with Models** (top card). You don't need **Agents**.
4. Open the menu (☰) or **Settings** → **API Keys** → **New / Create API Key** → name it, e.g. `homebridge`.
5. Copy the key **right away** — it's shown only once. It starts with `sk_car_`.
6. In the plugin settings → **Premium voices** → paste it in the Cartesia box → **Load Hebrew voices**.
7. Tap **Add** next to the voices you like → **Save**. They appear in every phrase's voice list; test each with ▶️.

For Cartesia voices the style only changes speed. 🔒 Paste the key only into the plugin settings — never share it.

**OpenAI (💳 paid):** [platform.openai.com/api-keys](https://platform.openai.com/api-keys) → paste under **Premium voices** → pick an OpenAI voice (may have a slight accent in Hebrew).

**ElevenLabs (💳 paid):** [elevenlabs.io](https://elevenlabs.io) → **API Keys**; copy a **Voice ID** from the Voice Library; paste both under **Premium voices**.

**Google Chirp 3 HD (💳 billing account):** enable **Cloud Text-to-Speech API** in [Google Cloud Console](https://console.cloud.google.com), create an API key, paste it under **Premium voices**.

---

## Webhook — say any text from iPhone Shortcuts

Enable **Webhook** in the settings (default port `8095`). A token is created for you when you turn it on (or tap **🔑 Generate token**). **Always keep a token:** without one, anyone on your network can make the HomePods speak.

| Request | What it does |
|---|---|
| `GET /say?text=Hello&speakers=Kitchen,Bedroom&voice=avri&volume=50&token=…` | Say any text |
| `POST /say` with JSON `{"text":"…","speakers":"Kitchen"}` | Same, for long text |
| `GET /announce?name=Laundry done&token=…` | Play a configured phrase |
| add `&urgent=1` to either | Treat it as urgent (jumps the queue, ignores quiet hours) |
| `GET /status?token=…` | State, HomePods and phrases |

Shortcut: *Text* → *Get Contents of URL* `http://<homebridge-ip>:8095/say`, Method **POST**, Request Body **JSON** with `text` and `token`.

---

## Config example (for reference — the settings screen writes this for you)

```json
{
  "platform": "HomePodIsraelHebrew",
  "name": "HomePod Israel Hebrew",
  "language": "he",
  "voice": "hila",
  "speakers": [
    { "name": "Kitchen", "host": "192.168.1.50", "id": "AA:BB:CC:DD:EE:FF", "volume": 50 },
    { "name": "Bedroom", "host": "192.168.1.51", "id": "11:22:33:44:55:66" }
  ],
  "phrases": [
    { "text": "The laundry is done", "speakers": ["Kitchen"], "voice": "avri-deep", "volume": 60 },
    { "text": "Good night everyone", "name": "Good night", "speakers": ["Kitchen", "Bedroom"] },
    { "text": "Dinner is ready" },
    { "text": "The front door is open", "urgent": true }
  ],
  "quietHours": { "enabled": true, "start": "22:00", "end": "07:00", "mode": "lower", "volume": 25 },
  "chime": { "enabled": true, "sound": "dingdong", "urgentSound": "urgent" },
  "availability": { "enabled": true, "intervalMinutes": 5 },
  "webhook": { "enabled": true, "port": 8095, "token": "change-me" }
}
```

## Troubleshooting

- **Voice engine can't install** — run once in the terminal: `sudo apt install -y python3-venv`, then tap *Install voice engine* again.
- **"HomePod not found on the network"** — check the IP and that Homebridge and the HomePod are on the same network.
- **Permission error** — Home app → Home Settings → *Allow Speaker & TV Access* → *Everyone on the same network*.
- **The HomePod repeats the same phrase over and over** — an automation is probably firing the switch in a loop. The plugin ignores repeat triggers of a phrase while it plays and for 10 seconds after (adjustable under *Advanced*) and logs a warning. Check the automations that turn the switch on.
- **Devices marked "needs pairing"** (TVs, Apple TV) are not supported — HomePods and open AirPlay speakers only.

## Support

If this plugin helps you, [buy me a coffee ☕](https://paypal.me/orenasher). Issues and ideas: [GitHub](https://github.com/orenasher/homebridge-homepod-israel-hebrew/issues).

MIT © Oren Asher

<!-- community-links-footer:start -->
## 📢 Community · קהילה

<div align="center">

<a href="https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M"><img alt="Follow the WhatsApp channel" src="https://img.shields.io/badge/Follow%20the%20WhatsApp%20channel-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" height="64"></a>

</div>

**English** – Join **Apple Home Israel**, Israel's Apple Home community. The best way to stay in the loop is the **WhatsApp channel**: new plugins, updates and smart-home tips are posted there first.

| | Where | |
|:--:|---|---|
| ![](https://img.shields.io/badge/WhatsApp-25D366?style=flat-square&logo=whatsapp&logoColor=white) | **WhatsApp channel** – news first ⭐ | **[Follow](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M)** |
| ![](https://img.shields.io/badge/WhatsApp-128C7E?style=flat-square&logo=whatsapp&logoColor=white) | WhatsApp community – questions and help | [Join](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5) |
| ![](https://img.shields.io/badge/Facebook-1877F2?style=flat-square&logo=facebook&logoColor=white) | Facebook group – Apple HomeKit Israel | [Join](https://www.facebook.com/share/g/1DbzBW7MWB/) |
| ![](https://img.shields.io/badge/Facebook-0866FF?style=flat-square&logo=facebook&logoColor=white) | Facebook page | [Like](https://www.facebook.com/share/18DkzAx47R/) |
| ![](https://img.shields.io/badge/Telegram-229ED9?style=flat-square&logo=telegram&logoColor=white) | Telegram channel | [Join](https://t.me/homekitisrael) |
| ![](https://img.shields.io/badge/Instagram-E4405F?style=flat-square&logo=instagram&logoColor=white) | Instagram | [Follow](https://www.instagram.com/homekitisrael) |
| ![](https://img.shields.io/badge/TikTok-000000?style=flat-square&logo=tiktok&logoColor=white) | TikTok | [Follow](https://www.tiktok.com/@homekitisrael) |

**עברית** – הצטרפו ל‑**בית חכם – Apple Home Israel**, קהילת הבית החכם של אפל בישראל. הדרך הכי טובה להתעדכן היא **ערוץ הוואטסאפ**: פלאגינים חדשים, עדכונים וטיפים מתפרסמים שם קודם.

| | איפה | |
|:--:|---|---|
| ![](https://img.shields.io/badge/WhatsApp-25D366?style=flat-square&logo=whatsapp&logoColor=white) | **ערוץ הוואטסאפ** – החדשות קודם כל ⭐ | **[עקבו](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M)** |
| ![](https://img.shields.io/badge/WhatsApp-128C7E?style=flat-square&logo=whatsapp&logoColor=white) | הקהילה בוואטסאפ – שאלות ועזרה | [הצטרפו](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5) |
| ![](https://img.shields.io/badge/Facebook-1877F2?style=flat-square&logo=facebook&logoColor=white) | הקבוצה בפייסבוק – Apple HomeKit ישראל | [הצטרפו](https://www.facebook.com/share/g/1DbzBW7MWB/) |
| ![](https://img.shields.io/badge/Facebook-0866FF?style=flat-square&logo=facebook&logoColor=white) | הדף בפייסבוק | [לייק](https://www.facebook.com/share/18DkzAx47R/) |
| ![](https://img.shields.io/badge/Telegram-229ED9?style=flat-square&logo=telegram&logoColor=white) | ערוץ הטלגרם | [הצטרפו](https://t.me/homekitisrael) |
| ![](https://img.shields.io/badge/Instagram-E4405F?style=flat-square&logo=instagram&logoColor=white) | אינסטגרם | [עקבו](https://www.instagram.com/homekitisrael) |
| ![](https://img.shields.io/badge/TikTok-000000?style=flat-square&logo=tiktok&logoColor=white) | טיקטוק | [עקבו](https://www.tiktok.com/@homekitisrael) |
<!-- community-links-footer:end -->
