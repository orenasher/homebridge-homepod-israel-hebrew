# Changelog

## 2.2.3

- 🚨 **The alarm works without internet** – the siren and every other alarm message are now prepared when Homebridge starts and kept for good, so the HomePods say them even when the internet is down.
- 🔔 **Never a silent siren** – if no voice is available, the HomePods play the urgent beeps instead.
- 🚨 **האזעקה עובדת גם בלי אינטרנט** – הסירנה וכל הודעות האזעקה מוכנות מראש כש-Homebridge עולה ונשמרות, כך שה-HomePod אומר אותן גם כשאין אינטרנט.
- 🔔 **הסירנה אף פעם לא שקטה** – אם אין אף קול זמין, ה-HomePod משמיע את הצפצופים הדחופים במקום.

## 2.2.2

- 🔒 **API keys stay out of the log** – a key that was pasted with a line break, or a broken webhook request, could show it in an error message.
- 📡 **Honest "connected" sensor** – until a HomePod was checked for the first time after a start, its sensor shows "No Response" instead of "connected".
- 🔒 **מפתחות API לא מופיעים בלוג** – מפתח שהודבק עם ירידת שורה, או בקשת webhook פגומה, יכלו לחשוף אותו בהודעת שגיאה.
- 📡 **חיישן "מחובר" אמין** – עד הבדיקה הראשונה של ה-HomePod אחרי הפעלה, החיישן מציג "לא מגיב" במקום "מחובר".

## 2.2.1

- 📢 **A bigger WhatsApp channel banner** – the **Apple Home Israel WhatsApp channel** is now big at the very top of the settings screen and the guide, and every link has its network's own logo: WhatsApp, Facebook, Telegram, Instagram and TikTok. Nothing changes in how the plugin works.
- 📢 **באנר גדול לערוץ הוואטסאפ** – **ערוץ הוואטסאפ של בית חכם – Apple Home Israel** מופיע עכשיו בגדול בראש מסך ההגדרות והמדריך, וליד כל קישור יש את הסמל של הרשת: וואטסאפ, פייסבוק, טלגרם, אינסטגרם וטיקטוק. בפעולת הפלאגין לא השתנה כלום.

## 2.2.0

- 🌙 **Quiet hours per HomePod** – in the quiet-hours settings, tick which HomePods they apply to (e.g. only the bedroom). The other HomePods keep speaking normally. With none ticked, quiet hours apply to all HomePods as before. Urgent phrases always play.

- 🌙 **שעות שקט לכל HomePod בנפרד** – בהגדרות שעות השקט מסמנים על אילו HomePods הן חלות (למשל רק חדר השינה). שאר ה-HomePods ממשיכים לדבר כרגיל. בלי סימון, שעות השקט חלות על כל ה-HomePods כמו קודם. משפטים דחופים תמיד מושמעים.

## 2.1.6

- 🗣️ **Hebrew numbers pronounced correctly** – numbers and times are written out as Hebrew words before speaking, and "שבע" (7) was read "shiv'a" instead of "sheva" (e.g. "השעה שבע בבוקר"). It now has vowel marks, as do "תשע", "עשר", "שבע עשרה" and "תשע עשרה". Phrases with these numbers are recorded again once, automatically.

- 🗣️ **הגייה נכונה של מספרים** – מספרים ושעות נכתבים כמילים לפני ההקראה, ו"שבע" נקרא "שבעה" במקום "שֶׁבַע" (למשל "השעה שבע בבוקר"). עכשיו יש לו ניקוד, וגם ל"תשע", "עשר", "שבע עשרה" ו"תשע עשרה". משפטים עם המספרים האלה מוקלטים מחדש פעם אחת, אוטומטית.

## 2.1.5

- 📅 **Hebrew date** – new `{hebdate}` / `{תאריך עברי}` value, and a "Hebrew date" tick box in "Good morning". The HomePod says e.g. "12 Tevet 5787" (in Hebrew: "י״ב בטבת תשפ״ז", with the day read letter by letter). It needs no internet.

- 📅 **תאריך עברי** – ערך חדש `{תאריך עברי}`, ותיבת סימון "תאריך עברי" ב"בוקר טוב". ה-HomePod יגיד למשל "י״ב בטבת תשפ״ז", והיום נקרא אות אחר אות: "יוּד בֵּית". לא צריך אינטרנט.

## 2.1.4

- ☀️ **More reliable weather** – the weather service sometimes does not answer in time (seen early in the morning), and the announcement said the forecast was not available. Now today's forecast is fetched ahead of time and refreshed every hour, a request that fails is tried again, and if the service is still down, today's latest forecast is used. The last forecast is also kept across restarts.

- ☀️ **מזג אוויר אמין יותר** – לפעמים שירות מזג האוויר לא עונה בזמן (קרה מוקדם בבוקר), וההכרזה אמרה שהתחזית לא זמינה. עכשיו תחזית היום מגיעה מראש ומתעדכנת כל שעה, בקשה שנכשלת נשלחת שוב, ואם השירות עדיין לא זמין משתמשים בתחזית האחרונה של אותו יום. התחזית האחרונה נשמרת גם אחרי הפעלה מחדש.

## 2.1.3

- 📋 **Settings first, phrases last** – the settings screen now shows all the settings (voice, general settings, HomePods, weather & good morning, alarm, voice cloning, webhook and advanced) at the top, and the list of phrases at the end. With many phrases there is no more scrolling past all of them to reach the settings.

- 📋 **ההגדרות קודם, המשפטים בסוף** – במסך ההגדרות כל ההגדרות (קול, הגדרות כלליות, HomePods, מזג אוויר ובוקר טוב, אזעקה, שיבוט קול, Webhook ומתקדם) נמצאות עכשיו למעלה, ורשימת המשפטים בסוף. כשיש הרבה משפטים, כבר לא צריך לגלול מעבר לכולם כדי להגיע להגדרות.

## 2.1.2

- ☑️ **Choose what "Good morning" says** – in the weather card, tick the parts you want: day, date, time, temperature now, weather, what to wear and a closing "Have a great day". A preview shows how it will sound. An existing "Good morning" phrase updates by itself, keeping the same switch, so automations keep working.

- ☑️ **בוחרים מה "בוקר טוב" אומר** – בכרטיס מזג האוויר מסמנים ✓ את מה שרוצים: יום, תאריך, שעה, טמפרטורה עכשיו, מזג אוויר, מה ללבוש וברכת "שיהיה יום מעולה". מתחת רואים איך זה יישמע. משפט "בוקר טוב" קיים מתעדכן לבד ונשאר אותו מתג, כך שהאוטומציות ממשיכות לעבוד.

## 2.1.1

- 👕 **What to wear today** – new `{clothes}` / `{לבוש}` value: the HomePod says what to wear based on how warm it will feel in the morning, at midday and in the evening, e.g. "In the morning wear a sweatshirt, and at midday you can switch to a T-shirt", and reminds you of a coat or an umbrella when needed.
- 🌅 The "Good morning" phrase added from the settings now includes `{clothes}`, and "מעולה" is pronounced correctly.
- Existing phrases, switches and automations stay exactly the same.

- 👕 **מה ללבוש היום** – ערך חדש `{לבוש}`: ה-HomePod אומר מה כדאי ללבוש לפי הטמפרטורה המורגשת בבוקר, בצהריים ובערב, למשל "בבוקר כדאי ללבוש סווטשירט, ובצהריים אפשר לעבור לחולצה קצרה", ומזכיר מעיל או מטרייה כשצריך.
- 🌅 משפט "בוקר טוב" שמוסיפים מההגדרות כולל עכשיו גם את `{לבוש}`, ו"מעולה" נאמר נכון.
- המשפטים, המתגים והאוטומציות הקיימים נשארים בדיוק אותו דבר.

## 2.1.0

- 🌅 **Good morning with today's weather** – a new "Weather & good morning" card: enter your city, tap "Add a Good morning phrase", and create an automation at the time you want. The HomePod says the day, the date and today's forecast (sky, high and low, chance of rain, and a reminder to take an umbrella). Free, no key needed (Open-Meteo).
- 🔢 **Phrases with changing values** – write a word in curly brackets and it is filled in just before speaking: {time}, {day}, {date}, {weather}, {temp}, {max}, {min}, {rain} (Hebrew names work too: {שעה}, {מזג אוויר}…). Any other name, like {boiler}, gets its value from the webhook (`/announce?name=...&boiler=55`), e.g. from the iPhone Shortcuts app reading a sensor.
- 🎵 **Music continues after an announcement** – if music was playing on the HomePod, it pauses for the announcement and continues right after it. On by default; can be turned off in the general settings.
- Existing phrases, switches and automations stay exactly the same.

- 🌅 **בוקר טוב עם מזג האוויר של היום** – כרטיס חדש "מזג אוויר ובוקר טוב": כותבים את העיר, לוחצים "הוסף משפט בוקר טוב", ויוצרים אוטומציה בשעה שרוצים. ה-HomePod אומר את היום, התאריך ותחזית היום (מעונן או בהיר, טמפרטורה גבוהה ונמוכה, סיכוי לגשם ותזכורת לקחת מטרייה). חינם, בלי מפתח (Open-Meteo).
- 🔢 **משפטים עם ערך משתנה** – כותבים מילה בתוך סוגריים מסולסלים והיא מתמלאת רגע לפני ההכרזה: {שעה}, {יום}, {תאריך}, {מזג אוויר}, {טמפרטורה}, {מקסימום}, {מינימום}, {גשם}. כל שם אחר, למשל {טמפרטורה_בדוד}, מקבל ערך מה-Webhook (`/announce?name=...&טמפרטורה_בדוד=55`), למשל מקיצור באייפון שקורא חיישן.
- 🎵 **המוזיקה ממשיכה אחרי הכרזה** – אם התנגנה מוזיקה ב-HomePod, היא נעצרת להכרזה וממשיכה מיד אחריה. פועל כברירת מחדל, ואפשר לכבות בהגדרות הכלליות.
- המשפטים, המתגים והאוטומציות הקיימים נשארים בדיוק אותו דבר.

## 2.0.6

- 🗣️ **The last words are really not cut off now** – the silence added in 2.0.4 was played as a separate AirPlay session, and a HomePod drops what it still has buffered when a session ends, so the end of a sentence could still be lost (e.g. "Oren opened" instead of "Oren opened the door"). Now the chime, the announcement and the silent tail are joined into one audio stream, so only the silence can ever be cut. If joining is not possible, the plugin falls back to the old way.
- Voices, settings and switches stay exactly the same.

- 🗣️ **סוף המשפט באמת לא נחתך עכשיו** – השקט שנוסף ב-2.0.4 הושמע כסשן AirPlay נפרד, וה-HomePod זורק את מה שעוד נשאר לו בזיכרון כשסשן נגמר, ולכן סוף המשפט עדיין יכול היה להיחתך (למשל "אורן פתח" במקום "אורן פתח את הדלת"). עכשיו הצליל, ההכרזה והשקט שבסוף מחוברים לזרם שמע אחד, כך שרק השקט יכול להיחתך. אם החיבור לא מצליח, הפלאגין חוזר לשיטה הקודמת.
- הקולות, ההגדרות והמתגים נשארים בדיוק אותו דבר.


## 2.0.5

- ❤️ **Verified by Homebridge** – the plugin passed the Homebridge team review. Thank you!
- 🔑 **Safer webhook** – turning the webhook on now creates a token automatically, the settings have a "Generate token" button and a warning when no token is set, and the log warns at startup if the webhook runs without a token.
- 📖 **Clearer install guide** – says that on first start the plugin downloads its voice engine (pyatv, about 75 MB) into the Homebridge storage folder by itself.
- 🛠️ **Fixed** the command-line helper (`src/cli.js`), which could not start.

- ❤️ **מאומת על ידי Homebridge** – הפלאגין עבר את בדיקת הצוות של Homebridge. תודה!
- 🔑 **Webhook בטוח יותר** – כשמפעילים את ה-Webhook נוצר טוקן אוטומטית, בהגדרות יש כפתור "צור טוקן" ואזהרה כשאין טוקן, והלוג מזהיר בהפעלה אם ה-Webhook רץ בלי טוקן.
- 📖 **מדריך התקנה ברור יותר** – מוסבר שבהפעלה הראשונה הפלאגין מוריד לבד את מנוע הקול (pyatv, כ-75MB) לתיקיית Homebridge.
- 🛠️ **תוקן** כלי שורת הפקודה (`src/cli.js`) שלא עלה.


## 2.0.4

- 🗣️ **The last words are no longer cut off** – sometimes a HomePod stopped a moment too early and the end of the sentence was lost (for example "Ori is leaving" instead of "Ori is leaving the home area"). Every announcement now ends with 1.5 seconds of silence, so if anything is cut, it is only the silence. The volume also goes back to its previous level only after the words have finished.
- Voices, audio files, settings and switches stay exactly the same.

- 🗣️ **סוף המשפט כבר לא נחתך** – לפעמים ה-HomePod הפסיק לנגן רגע מוקדם מדי והמילים האחרונות הלכו לאיבוד (למשל "אורי עוזב" במקום "אורי עוזב את אזור הבית"). עכשיו כל הכרזה מסתיימת ב-1.5 שניות של שקט, כך שאם משהו נחתך – זה רק השקט. גם עוצמת הקול חוזרת לקודמת רק אחרי שהמילים הסתיימו.
- הקולות, קבצי הקול, ההגדרות והמתגים נשארים בדיוק אותו דבר.

## 2.0.3

- 💾 **Homebridge backups can be restored again** – the voice engine (about 75 MB) and the generated audio files went into every Homebridge backup and made it bigger than the 25 MB that Homebridge can restore ("Backup file exceeds maximum restore file size"). They now live in folders that Homebridge leaves out of backups (`.venv` and `.cache`), so the plugin adds almost nothing to your backup.
- ✅ **Nothing changes in how it sounds or works** – same voices, same engine, same settings and switches. The engine you already have is moved, not reinstalled, and your existing audio files are kept.
- 🔁 After restoring from a backup, the plugin rebuilds the voice engine by itself (a few minutes, one time) and recreates the audio for your phrases in the background.

- 💾 **אפשר שוב לשחזר גיבוי של Homebridge** – מנוע הקול (כ-75MB) וקבצי הקול שנוצרו נכנסו לכל גיבוי של Homebridge והגדילו אותו מעבר ל-25MB, הגודל המקסימלי ש-Homebridge יכול לשחזר ("Backup file exceeds maximum restore file size"). עכשיו הם נשמרים בתיקיות ש-Homebridge משאיר מחוץ לגיבוי (`.venv` ו-`.cache`), כך שהפלאגין כמעט לא מוסיף לגודל הגיבוי.
- ✅ **שום דבר לא משתנה בקול או בפעולה** – אותם קולות, אותו מנוע, אותן הגדרות ואותם מתגים. המנוע הקיים מועבר ולא מותקן מחדש, וקבצי הקול הקיימים נשמרים.
- 🔁 אחרי שחזור מגיבוי, הפלאגין בונה את מנוע הקול מחדש לבד (כמה דקות, פעם אחת) ויוצר מחדש ברקע את הקול של המשפטים שלכם.

## 2.0.2

- 📢 **A new look for the community links** – a fresh banner at the top of the settings screen and in the guide, led by the **Apple Home Israel WhatsApp channel** (new plugins and updates are posted there first), plus the WhatsApp community, the Facebook group and page, and Telegram. Nothing changes in how the plugin works.
- 📢 **עיצוב חדש לקישורי הקהילה** – באנר חדש בראש מסך ההגדרות ובמדריך, ובמרכזו **ערוץ הוואטסאפ של בית חכם – Apple Home Israel** (פלאגינים חדשים ועדכונים מתפרסמים שם קודם), ולצידו הקהילה בוואטסאפ, הקבוצה והדף בפייסבוק והטלגרם. בפעולת הפלאגין לא השתנה כלום.

## 2.0.1

- 💬 **Join the Apple Home Israel community on WhatsApp** – links to the WhatsApp community and channel now appear at the top of the settings screen and in the guide. Get help with setup, ask questions and be the first to hear about new plugins and updates. Nothing changes in how the plugin works.
- 💬 **הצטרפו לקהילת בית חכם – Apple Home Israel בוואטסאפ** – קישורים לקהילה ולערוץ בוואטסאפ מופיעים עכשיו בראש מסך ההגדרות ובמדריך. מקבלים עזרה בהתקנה, שואלים שאלות ושומעים ראשונים על פלאגינים חדשים ועדכונים. בפעולת הפלאגין לא השתנה כלום.

## 2.0.0

- 🚨 **HomePod alarm system** – an Apple Home "Security System" accessory with Home / Away / Night / Off, like the Aqara hub alarm. Turn it on in the new "Alarm system" card.
- 🚪 **A trigger switch per sensor** – add your doors, windows and motion sensors and choose the modes each one is active in (by default: Away – everything, Night – doors and windows). Create one simple automation per sensor ("when it opens → turn on HomePod אזעקה <sensor>"); the plugin decides from the current mode whether to react.
- ⏱️ **Exit and entry delays with spoken countdowns** – "The alarm will be armed in 30 seconds", "Please disarm within 30 seconds". Then a siren on the HomePods (urgent beeps + a warning at volume 100) for 2 minutes or until you disarm. Apple Home shows the alarm as triggered and can alert your iPhone.
- 🔔 Urgent announcements now always start with their beeps, even right after another announcement.
- Nothing changes for existing phrases, switches or automations; the alarm is off until you turn it on.

- 🚨 **מערכת אזעקה ב-HomePod** – אביזר "מערכת אזעקה" בבית של אפל עם המצבים בבית / לא בבית / לילה / כבויה, כמו האזעקה של Aqara. מפעילים בכרטיס החדש "מערכת אזעקה".
- 🚪 **מתג טריגר לכל חיישן** – מוסיפים דלתות, חלונות וחיישני תנועה, ובוחרים באילו מצבים כל אחד פעיל (ברירת מחדל: לא בבית – הכל, לילה – דלתות וחלונות). יוצרים אוטומציה פשוטה אחת לכל חיישן ("כשנפתח ← מדליקים HomePod אזעקה <חיישן>"), והפלאגין מחליט לבד לפי המצב אם להגיב.
- ⏱️ **זמן ליציאה ולנטרול עם הכרזה קולית** – "האזעקה תידרך בעוד 30 שניות", "נא לנטרל תוך 30 שניות". אחר כך סירנה ב-HomePod (צפצוף דחוף + אזהרה בעוצמת קול 100) למשך 2 דקות או עד שמנטרלים. הבית של אפל מציג שהאזעקה הופעלה ויכול להתריע באייפון.
- 🔔 הכרזות דחופות תמיד מתחילות בצפצוף, גם מיד אחרי הכרזה אחרת.
- אין שינוי במשפטים, מתגים או אוטומציות קיימים; האזעקה כבויה עד שמפעילים אותה.


## 1.9.1

- ✏️ **Security announcements are for any router** – the help text no longer suggests they are only for Linksys. They work with any security sensor in Apple Home (a router plugin, a network-security plugin, etc.); homebridge-linksys-velop is just one example. No code changes.
- ✏️ **הכרזות האבטחה מתאימות לכל ראוטר** – ההסבר כבר לא נשמע כאילו הן רק ל-Linksys. הן עובדות עם כל חיישן אבטחה בבית של אפל (פלאגין של ראוטר, פלאגין אבטחת רשת וכו'), ו-homebridge-linksys-velop הוא רק דוגמה. אין שינוי בקוד.


## 1.9.0

- 🔔 **Chime per phrase** – tick "Chime" next to a phrase and it starts with a chime even when the general chime is off (urgent phrases get the urgent beeps). Config: `"chime": true` on the phrase.
- 🛡️ **Ready-made security announcements** – the new "Add security announcements" button adds 5 home-network warnings for any security sensor in Apple Home (for example from homebridge-linksys-velop): router impersonation, network scan, router security settings changed, rogue DHCP server (all four urgent, with a chime) and unknown device. They use the serious "Announcer" style, and their switch names start with "Security" / "אבטחה". Existing phrases and switches are not touched.
- 🔔 **צליל פתיחה לכל משפט** – מסמנים "צליל פתיחה" ליד משפט, והוא יתחיל בצליל גם אם הצליל הכללי כבוי (במשפט דחוף – צפצוף דחוף).
- 🛡️ **הכרזות אבטחה מוכנות** – כפתור חדש, "הוסף הכרזות אבטחה", מוסיף 5 הכרזות אזהרה לרשת הבית, לכל חיישן אבטחה בבית של אפל (למשל של homebridge-linksys-velop): התחזות לראוטר, סריקת רשת, שינוי הגדרות האבטחה של הראוטר, שרת כתובות זר (ארבעתם דחופים ועם צליל) ומכשיר לא מוכר. בקול "כרוז רשמי" רציני, ושמות המתגים מתחילים ב"אבטחה". משפטים ומתגים קיימים לא משתנים.


## 1.8.1

- ✅ **Node.js 26 support** – the plugin is now marked compatible with Node 26 in Homebridge UI. No code changes.
- ✅ **תמיכה ב‑Node.js 26** – הפלאגין מסומן עכשיו כתואם ל‑Node 26 ב‑Homebridge UI. אין שינוי בקוד, והעדכון בטוח לחלוטין.

## 1.8.0

- 🏷️ **"HomePod" in front of every switch name** – e.g. "HomePod Dinner is ready", so the announcement switches are easy to tell apart from other switches in Apple Home. On by default; turn it off in General settings ("Add HomePod in front of every switch name"). Only the shown name changes — the switches stay the same, so existing automations keep working.
- 🏷️ **"HomePod" בתחילת שם כל מתג** – למשל "HomePod השואב עצר", כדי שקל להבדיל בין מתגי ההכרזות למתגים אחרים בבית של אפל. פועל כברירת מחדל, ואפשר לכבות ב"הגדרות כלליות". רק השם שמוצג משתנה — המתגים נשארים אותם מתגים, והאוטומציות הקיימות ממשיכות לעבוד.


## 1.7.2

- New versions are published to npm straight from GitHub (verified, with provenance). Nothing changes in the plugin itself.
- גרסאות חדשות מתפרסמות ל‑npm ישירות מ‑GitHub (מאומת, עם מקור מוצהר). בפלאגין עצמו לא השתנה כלום.

## 1.7.1
- Clearer Hebrew wording in the settings screen: "עוצמת קול" instead of "ווליום", and the per-HomePod option is now called "עוצמת קול נפרדת לכל HomePod".
- "What's new" in the settings screen now lists every change since the last version you saw, even when versions were skipped.

## 1.7.0
- **Separate volume per HomePod 🔊** — a phrase that plays on more than one HomePod can now have its own volume on each one (e.g. loud in the kitchen, quiet in the bedroom). Tick "Separate volume per HomePod" under the phrase and move each slider. Config: `"volumes": { "Kitchen": 80, "Bedroom": 35 }`.

## 1.6.1
- **Numbers are read as words 🔢** — some voices skipped digits ("השעה 8 בערב" came out as "השעה בערב"). Digits, clock times (20:00 → "שמונה בערב"), percentages and degrees are now turned into Hebrew words before speaking. Phrases without digits are not affected.
- **Announcements that arrive together all play 📢** — when several automations fire at once (e.g. a few windows opened while the AC is on) they now play back to back in one go, with a single chime, instead of some being skipped. The waiting line holds up to 10 announcements per HomePod.

## 1.6.0
- **Urgent phrases 🚨** — tick "Urgent" on a phrase: it jumps ahead of waiting announcements, is never dropped when the line is full, and plays even during quiet hours.
- **Quiet hours 🌙** (General settings) — between two times announcements play at a lower volume, or not at all. Urgent phrases play normally.
- **Chime before announcements 🔔** (optional) — ding-dong or a soft tone before each announcement, and special beeps (or the same chime, or none) for urgent ones. The tones are generated locally.
- **HomePod "connected" sensor 📡** (optional) — a contact sensor per HomePod in Apple Home: closed = connected, open = unavailable. Checked every few minutes and after every announcement.
- The default voice is now at the top of the settings screen, followed by the new General settings.
- After an update the settings screen shows "What's new" once.
- Webhook: `urgent=1` on `/say` and `/announce`.

## 1.5.5
- Editing the text of an existing phrase in the settings keeps its switch name, so the switch and its Apple Home automations stay the same. Only the "Switch name" field creates a new switch.

## 1.5.4
- Group mode: more than 90 phrases continue automatically in a second group ("קבצי הקול שלי 2", ...), since HomeKit allows about 100 switches per accessory.

## 1.5.3
- Voices from a provider without an API key (OpenAI, Google Chirp, Gemini, ElevenLabs, Cartesia) are marked 🔒 "key needed" in the voice lists — without a key they fall back to Hila.
- ▶️ Test now warns when another voice was used instead of the chosen one, and why.
- Removed "Brian (multilingual)": Microsoft's free service does not speak Hebrew with it (it fell back to Hila). Phrases that used it now use Andrew.

## 1.5.2
- Fix: a burst of triggers on one switch (e.g. an automation loop) no longer makes the HomePod repeat the phrase over and over. Repeats are ignored while it plays and for 10 seconds after (setting: *Repeat guard*), with a warning in the log.
- At most 5 announcements can wait in line per HomePod.

## 1.5.1
- Homebridge verification checks: `supports-hap` keyword, standard `required` arrays in the config schema, no environment-variable access.

## 1.5.0
- **New (optional): all switches in one group** — one accessory in Apple Home (default name "קבצי הקול שלי") with a switch for each phrase inside. Off by default.

## 1.4.1
- Stability: if the voice helper exits at the exact moment a phrase is sent, the error is now logged instead of being able to stop Homebridge.
- New blue-and-white icon.

## 1.4.0
- The voice engine (pyatv) now lives in the Homebridge storage directory (`homepod-israel-hebrew-engine`), so it is part of Homebridge backups. It is set up again automatically on first start (a few minutes); the old `~/.homepod-israel-hebrew` folder is removed once the new one is ready.
- Prepared for "Verified by Homebridge".

## 1.3.1
- Docs: step-by-step Cartesia key guide (Hebrew and English).
- Docs: every voice provider is now marked free 🆓 or paid 💳, with a note that no payment is needed.

## 1.3.0
- **Voice cloning:** upload a short recording and the HomePod speaks in your own voice (ElevenLabs Instant Voice Clone).
- **Cartesia:** native Hebrew voices — paste the key, tap "Load Hebrew voices" and add the ones you like.
- **OpenAI:** 13 voices (gpt-4o-mini-tts) that follow the speaking style as an instruction.
- Gemini key guide: new `AQ.` key format, "Import projects" window.

## 1.2.0
- Voices that really sound different: 16 Gemini voices (free API key, no credit card) — men and women, each with its own character.
- Speaking styles for every phrase: cheerful, calm, whisper, announcer, urgent, warm, excited, playful. Gemini really performs them; ElevenLabs v3 gets matching audio tags; Microsoft voices get a stronger speed/pitch change.
- Voice and style are now two separate choices (old presets are converted automatically).
- A sleeping HomePod that drops the first connection is retried automatically.
- New plugin icon.
- Faster announcements: a fast mode keeps the voice engine loaded and remembers where each HomePod is, so playback starts without Python start-up or a network search (HomePods are located once at startup). Falls back automatically if needed.
- Settings screen: no more "Not connected to the Homebridge UI server" error while the backend is still starting — requests retry automatically.

## 1.1.0
- New bilingual settings screen — Hebrew by default, with an English toggle.
- Choose which HomePods speak for every phrase (one, several or all together), plus voice and volume per phrase.
- "Find HomePods" button (automatic discovery) and "Play now" test button.
- Voice catalog: Hila and Avri in several styles, multilingual voices, 16 Google Chirp 3 HD voices, ElevenLabs.
- Fully self-contained: the plugin installs and maintains its own pinned pyatv environment — no manual steps, no other plugins.
  Fixes the srptools 2.x incompatibility ("SRPClientSession takes 2 positional arguments").
- Faster playback: one connection per announcement (volume, play, restore) through a small helper.
- 1.0 configs are upgraded automatically.

## 1.0.0
- First release: HomeKit switches that speak configured sentences on HomePods.
- Phrases list: just type the text — each phrase becomes its own switch.
- Voice engines: ElevenLabs, Google Cloud (Chirp 3 HD), Microsoft Edge, Google Translate, with automatic fallback.
- Audio cache with automatic cleanup and pre-generation at startup.
- Per-announcement speakers and volume, with previous volume restored.
- Optional webhook (`/say`, `/announce`, `/status`) with token, for iPhone Shortcuts.
- No install scripts — clear instructions when pyatv is missing.
