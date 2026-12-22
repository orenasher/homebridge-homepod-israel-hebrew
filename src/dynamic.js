'use strict';

/*
 * Phrases with changing values: "{name}" in a phrase is replaced right before it is spoken.
 *
 * Built in (Hebrew or English name):
 *   {שעה} {time}          the time now ("08:20" → spoken as "שמונה ועשרים בבוקר")
 *   {יום} {day}           the day ("יום שני")
 *   {תאריך} {date}        the date ("21 בדצמבר")
 *   {תאריך עברי} {hebdate} the Hebrew date ("י״ב בטבת תשפ״ז", spoken "יוּד בֵּית בטבת, תשפ״ז")
 *   {מזג אוויר} {weather} today's forecast as a sentence
 *   {טמפרטורה} {temp}     the temperature outside now
 *   {מקסימום} {max}  {מינימום} {min}  {גשם} {rain}   today's high, low and chance of rain
 *   {לבוש} {clothes}      what to wear today (morning / midday / evening, umbrella)
 * Anything else comes from the webhook: /announce?name=...&temp=55 fills {temp}.
 */

const PLACEHOLDER = /\{([^{}]{1,40})\}/g;

/** "מזג אוויר", "מזג_אוויר", "Weather" → one key. */
function norm(key) {
  return String(key).toLowerCase().replace(/[\s_\-־]+/g, '');
}

const ALIASES = {
  time: 'time', שעה: 'time', השעה: 'time',
  day: 'day', יום: 'day', היום: 'day',
  date: 'date', תאריך: 'date', התאריך: 'date',
  hebdate: 'hebdate', hebrewdate: 'hebdate', תאריךעברי: 'hebdate', התאריךהעברי: 'hebdate', עברי: 'hebdate',
  weather: 'weather', מזגאוויר: 'weather', מזגהאוויר: 'weather', תחזית: 'weather',
  temp: 'temp', temperature: 'temp', טמפרטורה: 'temp', טמפ: 'temp',
  max: 'max', high: 'max', מקסימום: 'max', מקסימלית: 'max',
  min: 'min', low: 'min', מינימום: 'min', מינימלית: 'min',
  rain: 'rain', גשם: 'rain',
  clothes: 'clothes', wear: 'clothes', לבוש: 'clothes', ביגוד: 'clothes', מהללבוש: 'clothes',
};
const WEATHER_KEYS = new Set(['weather', 'temp', 'max', 'min', 'rain', 'clothes']);

function hasPlaceholders(text) {
  return /\{[^{}]{1,40}\}/.test(String(text || ''));
}

function builtIn(key) {
  return ALIASES[norm(key)] || null;
}

function pad(n) {
  return String(n).padStart(2, '0');
}

const ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
const TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
const HUNDREDS = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
// how each letter is said, so "י״ב" is read "יוּד בֵּית" and not as a word
const LETTER_NAMES = {
  א: 'אָלֶף', ב: 'בֵּית', ג: 'גִּימֶל', ד: 'דָּלֶת', ה: 'הֵא', ו: 'וָו', ז: 'זַיִן', ח: 'חֵית', ט: 'טֵית', י: 'יוּד', כ: 'כָּף', ל: 'לָמֶד',
};

/** 12 → "יב", 15 → "טו", 787 → "תשפז" (letters only, no gershayim) */
function gematriaLetters(n) {
  const h = Math.floor((n % 1000) / 100);
  const rest = n % 100;
  let out = HUNDREDS[h];
  if (rest === 15) return `${out}טו`;
  if (rest === 16) return `${out}טז`;
  out += TENS[Math.floor(rest / 10)] + ONES[rest % 10];
  return out;
}

/** "יב" → "י״ב", "ה" → "ה׳" */
function withGeresh(letters) {
  return letters.length > 1 ? `${letters.slice(0, -1)}״${letters.slice(-1)}` : `${letters}׳`;
}

/** {day, month, year} of the Hebrew calendar. */
function hebrewParts(now) {
  const parts = new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(now);
  const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
  return { day: Number(get('day')), month: get('month'), year: Number(get('year')) };
}

/** Spoken Hebrew date: "יוּד בֵּית בטבת, תשפ״ז" (or "12 Tevet 5787" in English). */
function hebrewDate(now, lang) {
  if (lang === 'en') {
    return new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
  }
  const { day, month, year } = hebrewParts(now);
  const dayLetters = gematriaLetters(day);
  const spokenDay = [...dayLetters].map((c) => LETTER_NAMES[c] || c).join(' ');
  return `${spokenDay} ב${month}, ${withGeresh(gematriaLetters(year))}`;
}

function dateValues(now, lang) {
  const locale = lang === 'en' ? 'en-US' : 'he-IL';
  const month = new Intl.DateTimeFormat(locale, { month: 'long' }).format(now);
  return {
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    day: new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(now),
    date: lang === 'en' ? `${month} ${now.getDate()}` : `${now.getDate()} ב${month}`,
    hebdate: hebrewDate(now, lang),
  };
}

/**
 * Replace the placeholders in `text`.
 * @param {string} text
 * @param {object} [values] values sent with the request (webhook parameters)
 * @param {{weather?: import('./weather').Weather, lang?: string, now?: Date, log?: object}} [ctx]
 * @returns {Promise<string>}
 */
async function fillText(text, values = {}, ctx = {}) {
  const s = String(text || '');
  if (!hasPlaceholders(s)) return s;
  const lang = ctx.lang || (/[\u0590-\u05FF]/.test(s) ? 'he' : 'en');
  const given = {};
  for (const [k, v] of Object.entries(values || {})) {
    if (v !== undefined && v !== null && typeof v !== 'object') given[norm(k)] = String(v);
  }
  const keys = [...s.matchAll(PLACEHOLDER)].map((m) => m[1]);
  const needWeather = keys.some((k) => given[norm(k)] === undefined && WEATHER_KEYS.has(builtIn(k)));

  let weather = null;
  let weatherError = null;
  if (needWeather) {
    if (!ctx.weather || !ctx.weather.configured) {
      weatherError = new Error('no weather location set — add your city in the plugin settings');
    } else {
      try {
        weather = await ctx.weather.today();
      } catch (err) {
        weatherError = err;
      }
    }
    if (weatherError && ctx.log) ctx.log.warn(`Weather: ${weatherError.message}`);
  }

  const dates = dateValues(ctx.now || new Date(), lang);
  const unknown = lang === 'en' ? 'unknown' : 'לא ידוע';
  const { weatherSentence, clothesSentence } = require('./weather');
  // when both are used, the umbrella reminder is said once (with the clothes)
  const both = keys.some((k) => builtIn(k) === 'clothes') && keys.some((k) => builtIn(k) === 'weather');

  return s.replace(PLACEHOLDER, (all, key) => {
    const own = given[norm(key)];
    if (own !== undefined) return own;
    const b = builtIn(key);
    if (!b) {
      if (ctx.log) ctx.log.warn(`No value for {${key}} — send it with the webhook (e.g. &${key}=...).`);
      return unknown;
    }
    if (b in dates) return dates[b];
    if (!weather) {
      if (b === 'weather') return lang === 'en' ? 'The weather forecast is not available right now.' : 'תחזית מזג האוויר לא זמינה כרגע.';
      if (b === 'clothes') return '';
      return unknown;
    }
    if (b === 'weather') return weatherSentence(weather, lang, !both);
    if (b === 'clothes') return clothesSentence(weather, lang);
    if (b === 'temp') return String(weather.now);
    return String(weather[b]);
  }).replace(/\s+/g, ' ').trim();
}

module.exports = { fillText, hasPlaceholders, hebrewDate, gematriaLetters };
