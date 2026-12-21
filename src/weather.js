'use strict';

/*
 * Today's weather for the {weather} / {מזג_אוויר} placeholders, from Open-Meteo
 * (free, no key, no sign-up). The place can be a city name (looked up once) or lat/lon.
 */

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const CACHE_MS = 15 * 60 * 1000;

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

async function getJson(url, fetchImpl) {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`weather service answered ${res.status}`);
  return res.json();
}

class Weather {
  /**
   * @param {object} cfg {location, latitude, longitude}
   * @param {object} log
   * @param {Function} [fetchImpl] for tests
   */
  constructor(cfg, log, fetchImpl) {
    this.cfg = cfg || {};
    this.log = log;
    this.fetch = fetchImpl || globalThis.fetch;
    this.place = null;
    this.cache = null;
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
    const data = await getJson(url, this.fetch);
    const hit = data && data.results && data.results[0];
    if (!hit) throw new Error(`could not find the place "${name}" — try a nearby city or enter latitude/longitude`);
    this.place = { query: name, latitude: hit.latitude, longitude: hit.longitude, name: hit.name };
    this.log.info(`Weather location: ${hit.name}${hit.country ? `, ${hit.country}` : ''} (${hit.latitude}, ${hit.longitude})`);
    return this.place;
  }

  /** Today's forecast: {now, min, max, rain, code, place}. Cached for 15 minutes. */
  async today() {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS) return this.cache.data;
    const p = await this.locate();
    const url = `${FORECAST_URL}?latitude=${p.latitude}&longitude=${p.longitude}`
      + '&current=temperature_2m,weather_code'
      + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'
      + '&timezone=auto&forecast_days=1';
    const d = await getJson(url, this.fetch);
    const daily = d.daily || {};
    const pick = (k) => (Array.isArray(daily[k]) ? daily[k][0] : undefined);
    const data = {
      now: round(d.current && d.current.temperature_2m),
      min: round(pick('temperature_2m_min')),
      max: round(pick('temperature_2m_max')),
      rain: round(pick('precipitation_probability_max')),
      code: Number(pick('weather_code') ?? (d.current && d.current.weather_code) ?? 0),
      place: p.name,
    };
    this.cache = { at: Date.now(), data };
    return data;
  }

  /** One spoken sentence, e.g. "היום מעונן חלקית, בין 12 ל-19 מעלות. סיכוי לגשם 40 אחוז." */
  async sentence(lang = 'he') {
    return weatherSentence(await this.today(), lang);
  }
}

function weatherSentence(w0, lang = 'he') {
  const minus = lang === 'en' ? 'minus ' : 'מינוס ';
  const deg = (n) => (n < 0 ? `${minus}${-n}` : String(n));
  const w = { ...w0, min: deg(w0.min), max: deg(w0.max) };
  const desc = describe(w.code, lang);
  if (lang === 'en') {
    let s = `Today it will be ${desc}, between ${w.min} and ${w.max} degrees.`;
    if (w.rain >= 50) s += ` ${w.rain} percent chance of rain — take an umbrella.`;
    else if (w.rain >= 20) s += ` ${w.rain} percent chance of rain.`;
    else s += ' No rain expected.';
    return s;
  }
  let s = `היום ${desc}, בין ${w.min} ל-${w.max} מעלות.`;
  if (w.rain >= 50) s += ` סיכוי לגשם ${w.rain} אחוז, כדאי לקחת מטרייה.`;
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

module.exports = { Weather, weatherSentence, describe };
