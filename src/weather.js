'use strict';

/*
 * Today's weather for the {weather} / {מזג_אוויר} placeholders, from Open-Meteo
 * (free, no key, no sign-up). The place can be a city name (looked up once) or lat/lon.
 */

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const CACHE_MS = 15 * 60 * 1000;
const fs = require('fs');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Local date as YYYY-MM-DD. */
function localDay(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// WMO weather codes → short descriptions
const CODES = {
  he: {
    0: 'בהיר', 1: 'בהיר ברובו', 2: 'מעונן חלקית', 3: 'מעונן', 45: 'ערפל', 48: 'ערפל',
    51: 'טפטוף קל', 53: 'טפטוף', 55: 'טפטוף חזק', 56: 'טפטוף קפוא', 57: 'טפטוף קפוא',
    61: 'גשם קל', 63: 'גשם', 65: 'גשם חזק', 66: 'גשם קפוא', 67: 'גשם קפוא',
    71: 'שלג קל', 73: 'שלג', 75: 'שלג כבד', 77: 'שלג', 80: 'ממטרים קלים', 81: 'ממטרים', 82: 'ממטרים חזקים',
    85: 'ממטרי שלג', 86: 'ממטרי שלג', 95: 'סופות רעמים', 96: 'סופות רעמים עם ברד', 99: 'סופות רעמים עם ברד',
  },
  en: {
    0: 'clear', 1: 'mostly clear', 2: 'partly cloudy', 3: 'cloudy', 45: 'foggy', 48: 'foggy',
    51: 'light drizzle', 53: 'drizzle', 55: 'heavy drizzle', 56: 'freezing drizzle', 57: 'freezing drizzle',
    61: 'light rain', 63: 'rain', 65: 'heavy rain', 66: 'freezing rain', 67: 'freezing rain',
    71: 'light snow', 73: 'snow', 75: 'heavy snow', 77: 'snow', 80: 'light showers', 81: 'showers', 82: 'heavy showers',
    85: 'snow showers', 86: 'snow showers', 95: 'thunderstorms', 96: 'thunderstorms with hail', 99: 'thunderstorms with hail',
  },
};

function describe(code, lang) {
  const map = CODES[lang] || CODES.he;
  if (map[code]) return map[code];
  // nearest lower known code (e.g. an unknown 62 → 61)
  const known = Object.keys(map).map(Number).filter((c) => c <= code).sort((a, b) => b - a);
  return known.length ? map[known[0]] : '';
}

async function getJson(url, fetchImpl, timeoutMs = 10000) {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`weather service answered ${res.status}`);
  return res.json();
}

class Weather {
  /**
   * @param {object} cfg {location, latitude, longitude}
   * @param {object} log
   * @param {Function} [fetchImpl] for tests
   * @param {{file?: string, retryDelayMs?: number}} [opts] file: where the last forecast is kept (survives restarts)
   */
  constructor(cfg, log, fetchImpl, opts = {}) {
    this.cfg = cfg || {};
    this.log = log;
    this.fetch = fetchImpl || globalThis.fetch;
    this.file = opts.file || null;
    this.retryDelayMs = opts.retryDelayMs ?? 3000;
    this.place = null;
    this.cache = null;
    this.inflight = null;
    this.loadSaved();
  }

  /** The last forecast saved on disk, if it is for the same place. */
  loadSaved() {
    if (!this.file) return;
    try {
      const saved = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      if (saved && saved.key === this.placeKey() && saved.data) {
        this.cache = { at: saved.at, data: saved.data };
        if (saved.place) this.place = saved.place;
      }
    } catch { /* no saved forecast yet */ }
  }

  save() {
    if (!this.file || !this.cache) return;
    try {
      fs.mkdirSync(require('path').dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file, JSON.stringify({ key: this.placeKey(), place: this.place, ...this.cache }));
    } catch (err) {
      this.log.debug(`Weather: could not save the forecast: ${err.message}`);
    }
  }

  placeKey() {
    const c = this.cfg;
    return `${String(c.location || '').trim()}|${c.latitude ?? ''}|${c.longitude ?? ''}`;
  }

  get configured() {
    const c = this.cfg;
    return !!(String(c.location || '').trim() || (isNum(c.latitude) && isNum(c.longitude)));
  }

  /** {latitude, longitude, name} of the configured place. */
  async locate() {
    const c = this.cfg;
    if (isNum(c.latitude) && isNum(c.longitude)) {
      return { latitude: Number(c.latitude), longitude: Number(c.longitude), name: c.location || '' };
    }
    const name = String(c.location || '').trim();
    if (!name) throw new Error('no weather location set — add your city in the plugin settings');
    if (this.place && this.place.query === name) return this.place;
    const url = `${GEOCODE_URL}?count=1&language=he&format=json&name=${encodeURIComponent(name)}`;
    let data;
    for (let i = 0; ; i++) {
      try { data = await getJson(url, this.fetch); break; } catch (err) {
        if (i >= 2) throw err;
        await sleep(this.retryDelayMs);
      }
    }
    const hit = data && data.results && data.results[0];
    if (!hit) throw new Error(`could not find the place "${name}" — try a nearby city or enter latitude/longitude`);
    this.place = { query: name, latitude: hit.latitude, longitude: hit.longitude, name: hit.name };
    this.save();
    this.log.info(`Weather location: ${hit.name}${hit.country ? `, ${hit.country}` : ''} (${hit.latitude}, ${hit.longitude})`);
    return this.place;
  }

  /**
   * Today's forecast: {now, min, max, rain, code, place, day}. Cached for 15 minutes.
   * The weather service sometimes does not answer in time (e.g. early in the morning), so:
   * it tries up to 3 times, and if it still fails, today's last forecast is used instead.
   */
  async today() {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS && this.cache.data.day === localDay()) return this.cache.data;
    if (!this.inflight) this.inflight = this.refresh().finally(() => { this.inflight = null; });
    return this.inflight;
  }

  async refresh() {
    const stale = this.cache && this.cache.data.day === localDay() ? this.cache : null;
    // with today's forecast at hand, don't keep the announcement waiting for long
    const attempts = stale ? 2 : 3;
    let lastErr;
    for (let i = 0; i < attempts; i++) {
      try {
        const data = await this.fetchToday(stale ? 6000 : 10000);
        this.cache = { at: Date.now(), data };
        this.save();
        return data;
      } catch (err) {
        lastErr = err;
        if (i < attempts - 1) await sleep(this.retryDelayMs);
      }
    }
    if (stale) {
      const at = new Date(stale.at);
      this.log.warn(`Weather: ${lastErr.message} — using the forecast from ${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}.`);
      return stale.data;
    }
    throw lastErr;
  }

  /** Get the forecast ahead of time, so it is ready when an announcement needs it. */
  prefetch() {
    if (!this.configured) return;
    this.today().catch((err) => this.log.debug(`Weather (ahead of time): ${err.message}`));
  }

  async fetchToday(timeoutMs) {
    const p = await this.locate();
    const url = `${FORECAST_URL}?latitude=${p.latitude}&longitude=${p.longitude}`
      + '&current=temperature_2m,weather_code'
      + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'
      + '&hourly=apparent_temperature'
      + '&timezone=auto&forecast_days=1';
    const d = await getJson(url, this.fetch, timeoutMs);
    const daily = d.daily || {};
    const pick = (k) => (Array.isArray(daily[k]) ? daily[k][0] : undefined);
    const data = {
      now: round(d.current && d.current.temperature_2m),
      min: round(pick('temperature_2m_min')),
      max: round(pick('temperature_2m_max')),
      rain: round(pick('precipitation_probability_max')),
      code: Number(pick('weather_code') ?? (d.current && d.current.weather_code) ?? 0),
      place: p.name,
      day: (Array.isArray(daily.time) && daily.time[0]) || localDay(),
      // how warm it feels in the morning, at midday and in the evening (for {clothes})
      feels: feelsByPart(d.hourly),
    };
    this.cache = { at: Date.now(), data };
    return data;
  }

  /** One spoken sentence, e.g. "היום מעונן חלקית, בין 12 ל-19 מעלות. סיכוי לגשם 40 אחוז." */
  async sentence(lang = 'he') {
    return weatherSentence(await this.today(), lang);
  }
}

/** Average "feels like" temperature for morning (7–9), midday (12–15) and evening (18–21). */
function feelsByPart(hourly) {
  const out = { morning: null, noon: null, evening: null };
  if (!hourly || !Array.isArray(hourly.time) || !Array.isArray(hourly.apparent_temperature)) return out;
  const parts = { morning: [7, 9], noon: [12, 15], evening: [18, 21] };
  for (const [part, [from, to]] of Object.entries(parts)) {
    const vals = [];
    hourly.time.forEach((t, i) => {
      const h = Number(String(t).slice(11, 13));
      const v = Number(hourly.apparent_temperature[i]);
      if (h >= from && h <= to && Number.isFinite(v)) vals.push(v);
    });
    if (vals.length) out[part] = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }
  return out;
}

// What to wear by "feels like" temperature, from warmest to coldest
const CLOTHES = {
  he: [[24, 'חולצה קצרה'], [20, 'חולצה ארוכה דקה'], [16, 'סווטשירט'], [12, "ג'קט"], [-99, 'מעיל חם']],
  en: [[24, 'a T-shirt'], [20, 'a light long-sleeve shirt'], [16, 'a sweatshirt'], [12, 'a jacket'], [-99, 'a warm coat']],
};

function clothesLevel(t) {
  return CLOTHES.he.findIndex(([min]) => t >= min);
}

/**
 * Advice on what to wear today, e.g. "בבוקר כדאי ללבוש סווטשירט, ובצהריים אפשר לעבור לחולצה קצרה."
 * @param {object} w result of today()
 * @param {string} lang
 * @param {boolean} [umbrella=true] add an umbrella reminder when rain is likely
 */
function clothesSentence(w, lang = 'he', umbrella = true) {
  const list = CLOTHES[lang] || CLOTHES.he;
  const f = w.feels || {};
  const morning = f.morning ?? f.noon ?? w.min;
  const noon = f.noon ?? w.max;
  const evening = f.evening;
  const lm = clothesLevel(morning);
  const ln = clothesLevel(noon);
  const item = (l) => list[l][1];
  const en = lang === 'en';
  let s;
  if (lm === ln) {
    s = en ? `Today, ${item(lm)} will be just right.` : `היום כדאי ללבוש ${item(lm)}.`;
  } else if (ln < lm) {
    // warmer at midday
    s = en ? `In the morning wear ${item(lm)}, and at midday you can switch to ${item(ln)}.`
      : `בבוקר כדאי ללבוש ${item(lm)}, ובצהריים אפשר לעבור ל${item(ln)}.`;
  } else {
    s = en ? `In the morning ${item(lm)} is enough, but it gets colder at midday — take ${item(ln)}.`
      : `בבוקר מספיק ${item(lm)}, אבל בצהריים מתקרר, כדאי לקחת ${item(ln)}.`;
  }
  if (evening !== null && evening !== undefined) {
    const le = clothesLevel(evening);
    if (le > Math.max(ln, lm)) {
      const colder = ln > lm; // it was already getting colder at midday
      if (en) s += colder ? ` And in the evening it gets even colder — ${item(le)} too.` : ` It gets cold in the evening, so take ${item(le)} too.`;
      else s += colder ? ` ובערב עוד יותר קר, אז כדאי גם ${item(le)}.` : ` בערב מתקרר, אז כדאי לקחת גם ${item(le)}.`;
    }
  }
  if (umbrella && w.rain >= 50) s += en ? ' And don\'t forget an umbrella.' : ' ואל תשכחו מטרייה.';
  return s;
}

function weatherSentence(w0, lang = 'he', umbrella = true) {
  const minus = lang === 'en' ? 'minus ' : 'מינוס ';
  const deg = (n) => (n < 0 ? `${minus}${-n}` : String(n));
  const w = { ...w0, min: deg(w0.min), max: deg(w0.max) };
  const desc = describe(w.code, lang);
  if (lang === 'en') {
    let s = `Today it will be ${desc}, between ${w.min} and ${w.max} degrees.`;
    if (w.rain >= 50) s += umbrella ? ` ${w.rain} percent chance of rain — take an umbrella.` : ` ${w.rain} percent chance of rain.`;
    else if (w.rain >= 20) s += ` ${w.rain} percent chance of rain.`;
    else s += ' No rain expected.';
    return s;
  }
  let s = `היום ${desc}, בין ${w.min} ל-${w.max} מעלות.`;
  if (w.rain >= 50) s += umbrella ? ` סיכוי לגשם ${w.rain} אחוז, כדאי לקחת מטרייה.` : ` סיכוי לגשם ${w.rain} אחוז.`;
  else if (w.rain >= 20) s += ` סיכוי לגשם ${w.rain} אחוז.`;
  else s += ' לא צפוי גשם.';
  return s;
}

function isNum(v) {
  return v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v));
}

function round(v) {
  return Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0;
}

module.exports = { Weather, weatherSentence, clothesSentence, describe, localDay };
