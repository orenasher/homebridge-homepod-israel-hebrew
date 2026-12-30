'use strict';
// Offline test: mocks Homebridge, the TTS engines and the python/pyatv helper.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { EventEmitter } = require('events');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hih-'));
const callsLog = path.join(tmp, 'calls.log');
const fakePython = path.join(tmp, 'python');
// Fake python: argv = -I speak.py '<json>'
fs.writeFileSync(fakePython, `#!/usr/bin/env node
const reply = (a) => {
  require('fs').appendFileSync(${JSON.stringify(callsLog)}, JSON.stringify(a) + '\\n');
  if (a.cmd === 'warm') return { ok: true, known: (a.devices || []).length };
  if (a.cmd === 'ping') return { ok: true, online: a.host !== '10.0.0.99' };
  if (a.cmd === 'scan') return { ok: true, devices: [{ name: 'מטבח', host: '10.0.0.5', id: 'AA', homepod: true }] };
  if (a.host === '10.0.0.99') return { ok: false, error: 'HomePod not found on the network' };
  return { ok: true, previousVolume: 35, warnings: [] };
};
const first = JSON.parse(process.argv[4] || '{}');
if (first.cmd === 'serve') {
  require('fs').appendFileSync(${JSON.stringify(callsLog)}, JSON.stringify({ cmd: 'serve-start' }) + '\\n');
  console.log(JSON.stringify({ ok: true, ready: true }));
  require('readline').createInterface({ input: process.stdin }).on('line', (l) => {
    const a = JSON.parse(l); const r = reply(a); r.rid = a.rid;
    setTimeout(() => console.log(JSON.stringify(r)), 20);
  });
  return;
}
const a = first;
require('fs').appendFileSync(${JSON.stringify(callsLog)}, JSON.stringify(a) + '\\n');
if (a.cmd === 'check') { console.log(JSON.stringify({ ok: true, pyatv: 'test' })); process.exit(0); }
if (a.cmd === 'scan') { console.log(JSON.stringify({ ok: true, devices: [{ name: 'מטבח', host: '10.0.0.5', id: 'AA', homepod: true }] })); process.exit(0); }
if (a.host === '10.0.0.99') { console.log(JSON.stringify({ ok: false, error: 'HomePod not found on the network' })); process.exit(4); }
console.log(JSON.stringify({ ok: true, previousVolume: 35, warnings: [] }));
`);
fs.chmodSync(fakePython, 0o755);

const tts = require('../src/tts');
let edgeFail = false;
const generated = [];
tts.engines.edge = async (text, opts, out) => {
  if (edgeFail) throw new Error('edge down');
  generated.push({ voice: opts.voice, rate: opts.rate, pitch: opts.pitch, text });
  fs.writeFileSync(out, Buffer.alloc(1000, 1));
};
tts.engines.googletranslate = async (text, opts, out) => {
  generated.push({ voice: 'translate', text });
  fs.writeFileSync(out, Buffer.alloc(1000, 2));
};
tts.engines.googlecloud = async () => { throw new Error('API key is missing'); };

// --- minimal Homebridge mock
class Characteristic extends EventEmitter {
  constructor() { super(); this.value = false; }
  onGet(fn) { this.getter = fn; return this; }
  onSet(fn) { this.setter = fn; return this; }
  updateValue(v) { this.value = v; return this; }
}
class Service {
  constructor(name, type, subtype) { this.name = name; this.UUID = type; this.subtype = subtype; this.chars = new Map(); }
  setCharacteristic() { return this; }
  testCharacteristic() { return false; }
  addOptionalCharacteristic() {}
  updateCharacteristic(c, v) { this.getCharacteristic(c).updateValue(v); return this; }
  getCharacteristic(c) { if (!this.chars.has(c)) this.chars.set(c, new Characteristic()); return this.chars.get(c); }
}
class PlatformAccessory {
  constructor(name, uuid) { this.displayName = name; this.UUID = uuid; this.context = {}; this.services = [new Service('info', 'info')]; }
  getService(t) { return this.services.find((s) => s.UUID === (t.UUID || t)); }
  getServiceById(t, sub) { return this.services.find((s) => s.UUID === (t.UUID || t) && s.subtype === sub); }
  addService(t, n, sub) { const s = new Service(n, t.UUID || t, sub); this.services.push(s); return s; }
  removeService(s) { this.services = this.services.filter((x) => x !== s); }
}
const api = new EventEmitter();
api.hap = { Service: { AccessoryInformation: { UUID: 'info' }, Switch: { UUID: 'switch' }, ContactSensor: { UUID: 'contact' }, SecuritySystem: { UUID: 'security' } },
  Characteristic: { On: 'On', Name: 'Name', ConfiguredName: 'CN', Manufacturer: 'm', Model: 'mo', SerialNumber: 's',
    ContactSensorState: Object.assign('CSS', { CONTACT_DETECTED: 0, CONTACT_NOT_DETECTED: 1 }),
    SecuritySystemCurrentState: 'SSC', SecuritySystemTargetState: 'SST' },
  uuid: { generate: (s) => require('crypto').createHash('md5').update(s).digest('hex') } };
api.platformAccessory = PlatformAccessory;
api.user = { storagePath: () => tmp };
const registered = [];
api.registerPlatformAccessories = (p, n, a) => registered.push(...a);
api.updatePlatformAccessories = () => {};
api.unregisterPlatformAccessories = () => {};
const logs = [];
const log = { info: (m) => logs.push('I ' + m), warn: (m) => logs.push('W ' + m), error: (m) => logs.push('E ' + m), debug: () => {} };

let Platform;
require('../index')({ registerPlatform: (plugin, name, cls) => { Platform = cls; } });

const config = {
  platform: 'HomePodIsraelHebrew',
  pythonPath: fakePython,
  speakers: [
    { name: 'מטבח', id: 'AA', host: '10.0.0.5', volume: 40 },
    { name: 'חדר שינה הורים', id: 'BB', host: '10.0.0.6' },
    { name: 'Broken', host: '10.0.0.99' },
  ],
  phrases: [
    'ארוחת ערב מוכנה! כולם לשולחן',                                  // legacy string → all speakers
    { text: 'הכביסה מוכנה', speakers: ['מטבח'], voice: 'avri-deep', volume: 70 },
    { text: 'לילה טוב', name: 'Good night', speakers: ['מטבח', 'חדר שינה הורים'] },
    { text: '   ' },
  ],
  voice: 'hila-calm',
  webhook: { enabled: true, port: 18096, token: 'secret' },
};

function req(method, p, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request({ host: '127.0.0.1', port: 18096, path: p, method, headers }, (res) => {
      let d = ''; res.on('data', (c) => (d += c)); res.on('end', () => resolve({ status: res.statusCode, json: JSON.parse(d) }));
    });
    r.on('error', reject);
    if (body) r.write(body);
    r.end();
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const calls = () => (fs.existsSync(callsLog) ? fs.readFileSync(callsLog, 'utf8').trim().split('\n').map(JSON.parse) : []);
const speakCalls = () => calls().filter((c) => c.cmd === 'speak');

(async () => {
  const platform = new Platform(log, config, api);
  api.emit('didFinishLaunching');
  await sleep(400);

  assert.deepStrictEqual(registered.map((a) => a.displayName), ['HomePod ארוחת ערב מוכנה כולם לשולחן', 'HomePod הכביסה מוכנה', 'HomePod Good night'],
    '"HomePod" is shown in front of every switch name by default');
  // the switch identity (and so every Apple Home automation) does not depend on the shown name
  const md5 = (x) => require('crypto').createHash('md5').update(x).digest('hex');
  assert.deepStrictEqual(registered.map((a) => a.UUID), ['ארוחת ערב מוכנה כולם לשולחן', 'הכביסה מוכנה', 'Good night'].map((n) => md5(`HomePodIsraelHebrew:${n}`)));
  {
    const off = new Platform(log, { ...config, homepodPrefix: false, webhook: { enabled: false } }, Object.assign(new EventEmitter(), {}));
    assert.strictEqual(off.label('הכביסה מוכנה'), 'הכביסה מוכנה', 'prefix can be turned off');
    assert.strictEqual(platform.label('HomePod כבר כתוב'), 'HomePod כבר כתוב', 'no double prefix');
  }
  assert.ok(generated.some((g) => g.voice === 'he-IL-AvriNeural' && g.pitch === '-4Hz'), 'legacy avri-deep → avri + announcer style');
  assert.ok(generated.some((g) => g.voice === 'he-IL-HilaNeural' && g.rate === '-18%'), 'legacy hila-calm → hila + calm style');

  // 1. phrase with one speaker + volume
  fs.rmSync(callsLog, { force: true });
  registered[1].getService('switch').getCharacteristic('On').setter(true);
  await sleep(300);
  let sc = speakCalls();
  assert.strictEqual(sc.length, 1);
  assert.strictEqual(sc[0].host, '10.0.0.5');
  assert.strictEqual(sc[0].volume, 70);
  assert.strictEqual(sc[0].restore, true);

  // 2. phrase with two speakers → both, in parallel; default speaker volume used
  fs.rmSync(callsLog, { force: true });
  registered[2].getService('switch').getCharacteristic('On').setter(true);
  await sleep(300);
  sc = speakCalls();
  assert.deepStrictEqual(sc.map((c) => c.host).sort(), ['10.0.0.5', '10.0.0.6']);
  assert.strictEqual(sc.find((c) => c.host === '10.0.0.5').volume, 40);
  assert.strictEqual(sc.find((c) => c.host === '10.0.0.6').volume, null);

  // fast mode: one long-running helper for everything so far, HomePods warmed at startup
  const allCalls = calls();
  assert.ok(!allCalls.some((c) => c.cmd === 'serve-start'), 'log was reset after start');

  // 3. phrase with no speakers → all, broken one fails but others play
  fs.rmSync(callsLog, { force: true });
  const r0 = await platform.announce(platform.items()[0]);
  assert.deepStrictEqual(r0.failed, ['Broken']);
  assert.strictEqual(speakCalls().length, 3);

  assert.strictEqual(platform.engine.daemon && platform.engine.daemon.alive, true, 'fast-mode helper is running');
  const pidBefore = platform.engine.daemon.child.pid;

  // 4. webhook
  let r = await req('GET', '/say?text=hi');
  assert.strictEqual(r.status, 401);
  r = await req('POST', '/say', JSON.stringify({ text: 'שלום', speakers: 'חדר שינה הורים', voice: 'avri' }),
    { 'Content-Type': 'application/json', Authorization: 'Bearer secret' });
  assert.strictEqual(r.status, 200, JSON.stringify(r.json));
  assert.strictEqual(r.json.voice, 'avri');
  r = await req('GET', '/announce?token=secret&name=good%20night&wait=0');
  assert.strictEqual(r.status, 202);
  r = await req('GET', '/status?token=secret');
  assert.strictEqual(r.json.voiceEngine, 'ready');

  assert.strictEqual(platform.engine.daemon.child.pid, pidBefore, 'same helper process reused');
  // helper crash → next announcement restarts it transparently
  platform.engine.daemon.child.kill();
  await sleep(200);
  const rr = await platform.say('אחרי קריסה', { speakers: 'מטבח' });
  assert.deepStrictEqual(rr.failed, []);
  assert.notStrictEqual(platform.engine.daemon.child.pid, pidBefore, 'helper restarted');

  // 5. fallback: google without key → hila → translate when edge is down
  const a1 = await platform.tts.getAudio('טקסט', 'google-kore');
  assert.strictEqual(a1.voice, 'hila');
  edgeFail = true;
  const a2 = await platform.tts.getAudio('טקסט אחר', 'google-kore');
  assert.strictEqual(a2.voice, 'translate');
  edgeFail = false;

  // 6. voices
  const { resolveVoice, listVoices } = require('../src/voices');
  assert.strictEqual(resolveVoice('edge').voice, 'he-IL-HilaNeural', 'legacy 1.0 engine name');
  assert.strictEqual(resolveVoice('he-IL-Chirp3-HD-Puck', { googleApiKey: 'k' }).engine, 'googlecloud');
  assert.ok(listVoices().filter((v) => v.gender === 'f').length >= 10 && listVoices().filter((v) => v.gender === 'm').length >= 10);

  // 7. pyatv env: installs into a private venv using a fake system python
  const { PyatvEnv } = require('../src/pyatv-env');
  const fakeSys = path.join(tmp, 'sys');
  fs.mkdirSync(path.join(fakeSys, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(fakeSys, 'bin', 'python3'), `#!/bin/sh
# python3 -m venv <dir>  → create <dir>/bin/python that is our fake helper python
if [ "$1" = "-m" ] && [ "$2" = "venv" ]; then mkdir -p "$3/bin"; cp ${JSON.stringify(fakePython)} "$3/bin/python"; exit 0; fi
exit 1
`);
  fs.chmodSync(path.join(fakeSys, 'bin', 'python3'), 0o755);
  const oldPath = process.env.PATH;
  const engine = new PyatvEnv(log, { baseDir: path.join(tmp, 'env') });
  engine.findSystemPython = async () => path.join(fakeSys, 'bin', 'python3');
  // pip calls go to the fake python, which fails on non-JSON args → make pip a no-op by wrapping
  const realHelper = engine.helper.bind(engine);
  const { execFile } = require('child_process');
  assert.strictEqual(engine.status(), 'missing');
  // patch: fake venv python treats "-m pip ..." as success
  fs.writeFileSync(fakePython + '-pipok', '');
  const origCp = fs.readFileSync(fakePython, 'utf8');
  fs.writeFileSync(fakePython, origCp.replace('const reply = (a) =>', "if (process.argv[2] === '-m') process.exit(0);\nconst reply = (a) =>"));
  await engine.ensure();
  assert.strictEqual(engine.status(), 'ready');
  await Promise.all([engine.ensure(), engine.ensure()]);
  assert.ok(engine.venv.endsWith(`${path.sep}.venv`), 'engine is in .venv (skipped by Homebridge backups)');

  // 7a. upgrade from 2.0.2: the old "venv" is renamed to ".venv" — no reinstall
  {
    const base = path.join(tmp, 'env-old');
    const e2 = new PyatvEnv(log, { baseDir: base });
    fs.mkdirSync(path.join(base, 'venv', 'bin'), { recursive: true });
    fs.copyFileSync(fakePython, path.join(base, 'venv', 'bin', 'python'));
    fs.chmodSync(path.join(base, 'venv', 'bin', 'python'), 0o755);
    fs.writeFileSync(e2.stamp, fs.readFileSync(engine.stamp));
    let installed = false;
    e2.doInstall = async () => { installed = true; };
    await e2.ensure();
    assert.strictEqual(installed, false, 'old engine reused, not reinstalled');
    assert.ok(fs.existsSync(path.join(base, '.venv', 'bin', 'python')) && !fs.existsSync(path.join(base, 'venv')));
    assert.strictEqual(e2.status(), 'ready');
  }

  // 7a2. old audio files move into the .cache folder
  {
    const { moveAudioIntoCache, audioDir, CACHE_DIR } = require('../src/platform');
    const st = path.join(tmp, 'store-old');
    fs.mkdirSync(path.join(st, CACHE_DIR), { recursive: true });
    fs.writeFileSync(path.join(st, CACHE_DIR, 'edge-abc.mp3'), 'x'.repeat(300));
    assert.strictEqual(moveAudioIntoCache(st, log), 1);
    assert.ok(fs.existsSync(path.join(audioDir(st), 'edge-abc.mp3')));
    assert.ok(audioDir(st).endsWith(`${path.sep}.cache`));
    assert.strictEqual(moveAudioIntoCache(st, log), 0, 'nothing to move the second time');
  }
  process.env.PATH = oldPath;
  void realHelper; void execFile;

  // 7b. Gemini: real voices + styles, PCM → WAV, falls back to the older model on 404
  const realFetch = global.fetch;
  const seen = [];
  global.fetch = async (url, init) => {
    seen.push({ url, body: JSON.parse(init.body) });
    if (url.includes('gemini-3.1')) return new Response('not found', { status: 404, statusText: 'Not Found' });
    const pcm = Buffer.alloc(4800, 7).toString('base64');
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: pcm } }] } }] }), { status: 200 });
  };
  const realGemini = require('../src/tts').engines.gemini;
  const { TtsService } = require('../src/tts');
  const gsvc = new TtsService({ geminiApiKey: 'k' }, path.join(tmp, 'gcache'), log);
  const g1 = await gsvc.getAudio('שלום לכולם', 'gemini-puck', 'whisper');
  assert.strictEqual(g1.voice, 'gemini-puck');
  assert.ok(g1.file.endsWith('.wav'));
  const wav = fs.readFileSync(g1.file);
  assert.strictEqual(wav.toString('ascii', 0, 4), 'RIFF');
  assert.strictEqual(wav.readUInt32LE(24), 24000);
  assert.strictEqual(seen.length, 2, 'tried 3.1 then 2.5');
  assert.ok(seen[1].body.contents[0].parts[0].text.startsWith('Whisper'), 'style sent as instruction');
  assert.strictEqual(seen[1].body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, 'Puck');
  const g2 = await gsvc.getAudio('שלום לכולם', 'gemini-puck', 'cheerful');
  assert.notStrictEqual(g2.file, g1.file, 'different style → different audio');
  global.fetch = realFetch;
  void realGemini;
  const { resolveVoice: rv } = require('../src/voices');
  assert.strictEqual(rv('elevenlabs', { elevenlabsVoiceId: 'x' }, 'whisper').tag, '[whispers]');
  assert.strictEqual(rv('hila', {}, 'excited').pitch, '+18Hz');

  // 7c. OpenAI, Cartesia (API-version fallback) and ElevenLabs voice cloning
  const calls2 = [];
  global.fetch = async (url, init) => {
    calls2.push({ url, init });
    if (url.includes('api.openai.com')) return new Response(Buffer.alloc(900, 1), { status: 200 });
    if (url.includes('cartesia') && init.headers['Cartesia-Version'] === '2026-08-14') {
      return new Response('{"error":"invalid Cartesia-Version"}', { status: 400, statusText: 'Bad Request' });
    }
    if (url.includes('cartesia.ai/tts')) return new Response(Buffer.alloc(900, 2), { status: 200 });
    if (url.includes('cartesia.ai/voices')) {
      return new Response(JSON.stringify({ data: [{ id: 'v1', name: 'Ayala', language: 'he', gender: 'feminine' }, { id: 'v2', name: 'Noam', language: 'he', gender: 'masculine' }, { id: 'v3', name: 'Bob', language: 'en' }], has_more: false }), { status: 200 });
    }
    if (url.includes('elevenlabs.io/v1/voices/add')) return new Response('{"voice_id":"CLONE123"}', { status: 200 });
    return new Response('nope', { status: 500 });
  };
  const osvc = new TtsService({ openaiApiKey: 'o', cartesiaApiKey: 'c' }, path.join(tmp, 'ocache'), log);
  const o1 = await osvc.getAudio('שלום', 'openai-onyx', 'urgent');
  assert.strictEqual(o1.voice, 'openai-onyx');
  const ob = JSON.parse(calls2[0].init.body);
  assert.strictEqual(ob.voice, 'onyx');
  assert.ok(ob.instructions.includes('urgently') && ob.instructions.includes('Israeli'));
  const c1 = await osvc.getAudio('שלום', 'cartesia:v1');
  assert.strictEqual(c1.voice, 'cartesia:v1');
  const cb = JSON.parse(calls2.find((c) => c.url.includes('tts/bytes') && c.init.headers['Cartesia-Version'] !== '2026-08-14').init.body);
  assert.strictEqual(cb.language, 'he');
  assert.strictEqual(cb.voice.id, 'v1');
  const { listCartesiaVoices, createElevenLabsClone } = require('../src/providers');
  const cv = await listCartesiaVoices('c');
  assert.deepStrictEqual(cv.map((v) => [v.name, v.gender]), [['Ayala', 'f'], ['Noam', 'm']]);
  const clone = await createElevenLabsClone('e', 'הקול של אורן', [{ name: 'a.m4a', type: 'audio/mp4', data: Buffer.alloc(5000, 3) }]);
  assert.strictEqual(clone.id, 'CLONE123');
  const cl = calls2.find((c) => c.url.includes('voices/add'));
  assert.ok(cl.init.body instanceof FormData && cl.init.body.get('name') === 'הקול של אורן');
  assert.strictEqual(rv('clone:CLONE123', { elevenlabsApiKey: 'e' }).voice, 'CLONE123');
  global.fetch = realFetch;

  // 8. switchName
  const { switchName } = require('../src/platform');
  assert.strictEqual(switchName('מזגן דולק וחלון פתוח בחדר של תומר, נא לסגור את החלון בבקשה'), 'מזגן דולק וחלון פתוח בחדר של תומר נא');

  // 8a. a voice without its API key falls back to Hila and says so
  {
    const { TtsService } = require('../src/tts');
    const t = new TtsService({}, path.join(tmp, 'fb-cache'), log);
    const a = await t.getAudio('בדיקת מפתח', 'openai-onyx');
    assert.strictEqual(a.voice, 'hila');
    assert.strictEqual(a.requested, 'openai-onyx');
    assert.ok(/key is missing/i.test(a.fallbackReason), a.fallbackReason);
    const b = await t.getAudio('בדיקת מפתח', 'openai-onyx'); // cached fallback still reports it
    assert.strictEqual(b.requested, 'openai-onyx');
    const c = await t.getAudio('בדיקת מפתח', 'hila');
    assert.strictEqual(c.requested, undefined);
  }

  // 8b. repeat guard: a burst of triggers on one switch speaks only once
  {
    const before = speakCalls().length;
    platform.lastTrigger.clear();
    const on = registered[1].getService('switch').getCharacteristic('On');
    for (let i = 0; i < 15; i++) on.setter(true);
    await sleep(600);
    const burst = speakCalls().slice(before);
    assert.strictEqual(burst.length, 1, `burst of 15 triggers played ${burst.length} times`);
    assert.ok(logs.some((l) => l.includes('triggered again while still playing')), 'repeat warning logged');
  }

  // 9. group mode: one accessory, a switch per phrase
  {
    const reg2 = [];
    let unreg = [];
    const api2 = Object.assign(new EventEmitter(), api, {
      registerPlatformAccessories: (p, n, a) => reg2.push(...a),
      unregisterPlatformAccessories: (p, n, a) => { unreg = a; },
    });
    const gp = new Platform(log, { ...config, webhook: {}, pregenerate: false, groupSwitches: true }, api2);
    for (const a of registered) gp.configureAccessory(a); // the old per-phrase switches are cached
    gp.speakers = platform.speakers; gp.tts = platform.tts; gp.engine = platform.engine;
    gp.syncAccessories();
    assert.strictEqual(reg2.length, 1, 'one group accessory');
    assert.strictEqual(reg2[0].displayName, 'קבצי הקול שלי');
    const sw = reg2[0].services.filter((x) => x.UUID === 'switch');
    assert.deepStrictEqual(sw.map((x) => x.subtype), ['ארוחת ערב מוכנה כולם לשולחן', 'הכביסה מוכנה', 'Good night']);
    assert.strictEqual(unreg.length, 3, 'old single switches removed');
    const before = speakCalls().length;
    sw[1].getCharacteristic('On').setter(true);
    await sleep(400);
    const last = speakCalls().slice(before);
    assert.ok(last.length >= 1 && last.every((c) => c.host === '10.0.0.5'), 'group switch speaks its own phrase on its HomePod');

    // more than 90 phrases continue in a second group
    const many = Array.from({ length: 95 }, (_, i) => `משפט מספר ${i + 1}`);
    gp.config = { ...gp.config, phrases: many };
    gp.syncAccessories();
    const groups = reg2.filter((a) => a.context.group && a.services.some((x) => x.UUID === 'switch'));
    assert.deepStrictEqual(groups.map((a) => a.displayName), ['קבצי הקול שלי', 'קבצי הקול שלי 2']);
    assert.strictEqual(groups[0].services.filter((x) => x.UUID === 'switch').length, 90);
    assert.strictEqual(groups[1].services.filter((x) => x.UUID === 'switch').length, 5);

    // a removed phrase disappears from the group; back to single switches removes the group
    gp.config = { ...gp.config, phrases: [config.phrases[1]] };
    gp.syncAccessories();
    assert.deepStrictEqual(reg2[0].services.filter((x) => x.UUID === 'switch').map((x) => x.subtype), ['הכביסה מוכנה']);
    gp.config = { ...gp.config, groupSwitches: false };
    gp.syncAccessories();
    assert.strictEqual(unreg[0], reg2[0], 'group accessory removed when grouping is off');
  }

  /* ---------- 1.6.0: urgent, quiet hours, chime, availability ---------- */
  {
    const { Speaker } = require('../src/player');
    const { quietNow } = require('../src/platform');
    // priority queue: urgent jumps ahead of waiting announcements; announcements that arrive together
    // are played back to back in one go; a runaway burst is capped
    const order = [];
    const fakeEngine = { ensure: async () => {}, helper: async (a) => { order.push(a.files); await sleep(30); return { ok: true }; } };
    const sp = new Speaker({ name: 'x', volume: 60 }, fakeEngine, log);
    const names = Array.from({ length: 10 }, (_, i) => `n${i + 1}`);
    const jobs = names.map((f) => sp.play(f, { chime: 'ding' }).catch(() => 'dropped'));
    const dropped = sp.play('n11').catch(() => 'dropped');
    const u = sp.play('u1', { urgent: true });
    const loud = sp.play('alarm', { volume: 100, urgent: true });
    await Promise.all([...jobs, u, loud]);
    assert.strictEqual(await dropped, 'dropped', 'normal announcement dropped when 10 are already waiting');
    assert.deepStrictEqual(order, [['ding', 'n1'], ['u1'], ['alarm'], ['n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10']],
      'urgent first, a different volume separately, the rest together without another chime');
    // quiet-hours volume cap
    const caps = [];
    const capEngine = { ensure: async () => {}, helper: async (a) => { caps.push(a.volume); return { ok: true }; } };
    const sp2 = new Speaker({ name: 'y', volume: 60 }, capEngine, log);
    await sp2.play('a', { maxVolume: 20 });
    await sp2.play('a', { volume: 10, maxVolume: 20 });
    await sp2.play('a', {});
    assert.deepStrictEqual(caps, [20, 10, 60]);

    const at = (h, m) => new Date(2026, 0, 1, h, m);
    const qc = { quietHours: { enabled: true, start: '22:00', end: '07:00', volume: 15 } };
    assert.deepStrictEqual(quietNow(qc, at(23, 30)), { mute: false, volume: 15 });
    assert.deepStrictEqual(quietNow(qc, at(6, 59)), { mute: false, volume: 15 });
    assert.strictEqual(quietNow(qc, at(7, 0)), null);
    assert.strictEqual(quietNow(qc, at(12, 0)), null);
    assert.strictEqual(quietNow({ quietHours: { ...qc.quietHours, start: '13:00', end: '15:00' } }, at(14, 0)).volume, 15);
    assert.strictEqual(quietNow({ quietHours: { ...qc.quietHours, enabled: false } }, at(23, 0)), null);
    assert.strictEqual(quietNow({ quietHours: { ...qc.quietHours, mode: 'mute' } }, at(23, 0)).mute, true);

    // chime WAV + chime before the speech, urgent beeps for urgent phrases
    const { chimeFile } = require('../src/chime');
    const cf = chimeFile(path.join(tmp, 'chimes'), 'dingdong');
    assert.strictEqual(fs.readFileSync(cf).toString('ascii', 0, 4), 'RIFF');
    assert.strictEqual(chimeFile(tmp, 'nope'), null);

    const reg3 = [];
    const api3 = Object.assign(new EventEmitter(), {
      hap: api.hap, platformAccessory: api.platformAccessory, user: api.user, updatePlatformAccessories: () => {},
      registerPlatformAccessories: (p, n, a) => reg3.push(...a), unregisterPlatformAccessories: () => {},
    });
    const cp = new Platform(log, {
      ...config,
      webhook: { enabled: false },
      phrases: [{ text: 'רגיל', speakers: ['מטבח'] }, { text: 'אזעקה', speakers: ['מטבח'], urgent: true }],
      chime: { enabled: true, sound: 'dingdong' },
      quietHours: { enabled: true, start: '00:00', end: '23:59', mode: 'mute' },
      availability: { enabled: true, intervalMinutes: 5 },
    }, api3);
    api3.emit('didFinishLaunching');
    await sleep(600);
    const sensors = reg3.filter((a) => a.context.sensorFor);
    assert.deepStrictEqual(sensors.map((a) => a.displayName), ['HomePod מטבח מחובר', 'HomePod חדר שינה הורים מחובר', 'HomePod Broken מחובר']);
    assert.ok(calls().some((c) => c.cmd === 'ping'), 'availability checked at startup');
    const css = (a) => a.getService('contact').getCharacteristic(api.hap.Characteristic.ContactSensorState);
    assert.strictEqual(css(sensors[0]).getter(), 0, 'reachable HomePod → closed');
    assert.strictEqual(css(sensors[2]).getter(), 1, 'unreachable HomePod → open');

    const now = new Date();
    const muted = now.getHours() * 60 + now.getMinutes() < 23 * 60 + 59;
    fs.rmSync(callsLog, { force: true });
    const r1 = await cp.say('רגיל', { speakers: ['מטבח'] });
    if (muted) {
      assert.strictEqual(r1.quiet, 'muted');
      assert.strictEqual(speakCalls().length, 0, 'quiet hours (mute) → nothing played');
    }
    const r2 = await cp.say('אזעקה', { speakers: ['מטבח'], urgent: true });
    assert.ok(!r2.quiet, 'urgent ignores quiet hours');
    const last = speakCalls().pop();
    assert.ok(/chime-urgent/.test(last.files[0]) && last.files.length === 2, 'urgent beeps before the speech');
    cp.config = { ...cp.config, quietHours: { enabled: false } };
    cp.speakers.get('מטבח').lastEnd = 0;
    await cp.say('רגיל', { speakers: ['מטבח'] });
    assert.ok(/chime-dingdong/.test(speakCalls().pop().files[0]), 'ding-dong before normal speech');
    cp.config = { ...cp.config, chime: { enabled: false } };
    await cp.say('רגיל', { speakers: ['מטבח'] });
    assert.strictEqual(speakCalls().pop().files.length, 1, 'no chime when disabled');

    // quiet hours for the bedroom only: the kitchen keeps speaking normally
    {
      const kitchenHost = cp.speakers.get('מטבח').host;
      const bedroomHost = cp.speakers.get('חדר שינה הורים').host;
      const allDay = { enabled: true, start: '00:00', end: '23:59', speakers: ['חדר שינה הורים'] };
      const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
      if (nowMin < 23 * 60 + 59) {
        cp.config = { ...cp.config, quietHours: { ...allDay, mode: 'mute' } };
        fs.rmSync(callsLog, { force: true });
        const r = await cp.say('רגיל', { speakers: ['מטבח', 'חדר שינה הורים'] });
        assert.deepStrictEqual(r.speakers, ['מטבח'], 'muted only in the bedroom');
        assert.deepStrictEqual(speakCalls().map((c) => c.host), [kitchenHost]);
        const rb = await cp.say('רגיל', { speakers: ['חדר שינה הורים'] });
        assert.strictEqual(rb.quiet, 'muted');
        const ru = await cp.say('אזעקה', { speakers: ['חדר שינה הורים'], urgent: true });
        assert.deepStrictEqual(ru.speakers, ['חדר שינה הורים'], 'urgent still plays in the bedroom');

        cp.config = { ...cp.config, quietHours: { ...allDay, mode: 'lower', volume: 10 } };
        fs.rmSync(callsLog, { force: true });
        await cp.say('רגיל', { speakers: ['מטבח', 'חדר שינה הורים'], volume: 70 });
        const byHost = Object.fromEntries(speakCalls().map((c) => [c.host, c.volume]));
        assert.strictEqual(byHost[kitchenHost], 70, 'kitchen at the normal volume');
        assert.strictEqual(byHost[bedroomHost], 10, 'bedroom lowered');
      }
      cp.config = { ...cp.config, quietHours: { enabled: false } };
    }

    // per-phrase chime: on even when the general chime is off, or skipped
    assert.strictEqual(cp.chimeFor(false, true) && /chime-dingdong/.test(cp.chimeFor(false, true)), true, 'phrase chime with general chime off');
    assert.ok(/chime-urgent/.test(cp.chimeFor(true, true)), 'urgent phrase chime → urgent beeps');
    assert.strictEqual(cp.chimeFor(false), null, 'no phrase chime and general off → none');
    cp.config = { ...cp.config, chime: { enabled: true } };
    assert.strictEqual(cp.chimeFor(false, false), null, 'phrase can skip the chime');
    cp.config = { ...cp.config, chime: { enabled: false } };

    // separate volume per HomePod: the per-HomePod value wins, others use the phrase volume
    fs.rmSync(callsLog, { force: true });
    await cp.announce({ text: 'רגיל', speakers: ['מטבח', 'חדר שינה הורים'], volume: 60, volumes: { 'מטבח': 30 } });
    const vols = Object.fromEntries(speakCalls().map((c) => [c.host, c.volume]));
    const hostOf = (n) => config.speakers.find((x) => x.name === n).host;
    assert.strictEqual(vols[hostOf('מטבח')], 30);
    assert.strictEqual(vols[hostOf('חדר שינה הורים')], 60);
    api3.emit('shutdown');
  }

  // digits are read as Hebrew words (some voices skip digits)
  {
    const { hebrewNumbers } = require('../src/numbers');
    assert.strictEqual(hebrewNumbers('לילה טוב השעה 8 בערב'), 'לילה טוב השעה שמונה בערב');
    assert.strictEqual(hebrewNumbers('השעה 20:00'), 'השעה שמונה בערב');
    assert.strictEqual(hebrewNumbers('השעה 20:00 בערב'), 'השעה שמונה בערב');
    assert.strictEqual(hebrewNumbers('7:30'), 'שֶׁבַע וחצי בבוקר');
    assert.strictEqual(hebrewNumbers('השעה 07:00'), 'השעה שֶׁבַע בבוקר');
    assert.strictEqual(hebrewNumbers('ב-8 בבוקר'), 'בשמונה בבוקר');
    assert.strictEqual(hebrewNumbers('סוללה 15%'), 'סוללה חמש עשרה אחוז');
    assert.strictEqual(hebrewNumbers('1,500'), 'אלף וחמש מאות');
    assert.strictEqual(hebrewNumbers('123'), 'מאה עשרים ושלוש');
    assert.strictEqual(hebrewNumbers('בלי מספרים'), 'בלי מספרים');
  }

  /* ---------- 2.0.0: HomePod alarm system ---------- */
  {
    const regA = [];
    const apiA = Object.assign(new EventEmitter(), {
      hap: api.hap, platformAccessory: api.platformAccessory, user: api.user, updatePlatformAccessories: () => {},
      registerPlatformAccessories: (p, n, a) => regA.push(...a), unregisterPlatformAccessories: () => {},
    });
    const ap = new Platform(log, {
      ...config, webhook: { enabled: false }, phrases: [],
      alarm: { enabled: true, entryDelay: 0.3, exitDelay: 0.3, sensors: [
        { name: 'דלת כניסה', type: 'door' }, { name: 'תנועה סלון', type: 'motion' }, { name: 'חלון', type: 'window', delay: false }] },
    }, apiA);
    apiA.emit('didFinishLaunching');
    await sleep(500);
    const alarmAcc = regA.find((a) => a.context.alarm);
    assert.ok(alarmAcc, 'alarm accessory registered');
    assert.deepStrictEqual(regA.filter((a) => a.context.alarmSensor).map((a) => a.displayName),
      ['HomePod אזעקה דלת כניסה', 'HomePod אזעקה תנועה סלון', 'HomePod אזעקה חלון']);
    const sec = alarmAcc.getService('security');
    const target = sec.getCharacteristic('SST');
    const current = sec.getCharacteristic('SSC');
    const sw = (n) => regA.find((a) => a.context.alarmSensor === n).getService('switch').getCharacteristic('On');
    const spoken = () => speakCalls().length;
    const A = ap.alarm;
    A.sirenMs = 700;

    // off: sensors are ignored
    fs.rmSync(callsLog, { force: true });
    sw('דלת כניסה').setter(true);
    await sleep(200);
    assert.strictEqual(spoken(), 0, 'alarm off → nothing');

    // night: motion ignored, door → entry warning, then siren, then back to armed
    target.setter(2);
    await sleep(300);
    assert.strictEqual(current.getter(), 2, 'night armed right away');
    fs.rmSync(callsLog, { force: true });
    sw('תנועה סלון').setter(true);
    await sleep(200);
    assert.strictEqual(spoken(), 0, 'motion is not active at night');
    sw('דלת כניסה').setter(true);
    await sleep(200);
    assert.strictEqual(current.getter(), 2, 'still armed during the entry delay');
    await sleep(400);
    assert.strictEqual(current.getter(), 4, 'triggered after the entry delay');
    const siren = speakCalls().filter((c) => c.volume === 100);
    assert.ok(siren.length >= 2 && /chime-urgent/.test(siren[0].files[0]), 'entry warning + siren with urgent beeps at volume 100');
    await sleep(1200);
    assert.strictEqual(current.getter(), 2, 'back to armed after the siren time');

    // disarm during the entry delay → no siren
    sw('דלת כניסה').setter(true);
    await sleep(100);
    target.setter(3);
    await sleep(500);
    assert.strictEqual(current.getter(), 3, 'disarmed');

    // away: exit delay, then a window (no entry delay) triggers right away
    target.setter(1);
    await sleep(100);
    assert.strictEqual(current.getter(), 3, 'still off during the exit delay');
    sw('חלון').setter(true);
    await sleep(100);
    assert.strictEqual(current.getter(), 3, 'sensors ignored while arming');
    await sleep(400);
    assert.strictEqual(current.getter(), 1, 'away armed after the exit delay');
    sw('חלון').setter(true);
    await sleep(150);
    assert.strictEqual(current.getter(), 4, 'window without entry delay triggers at once');
    target.setter(3);
    await sleep(300);
    assert.strictEqual(current.getter(), 3);
    assert.strictEqual(alarmAcc.context.alarmMode, 3, 'mode kept for restarts');
    apiA.emit('shutdown');
  }

  /* ---------- 2.2.3: the alarm works without internet ---------- */
  {
    const mkApi = () => Object.assign(new EventEmitter(), {
      hap: api.hap, platformAccessory: api.platformAccessory, user: api.user, updatePlatformAccessories: () => {},
      registerPlatformAccessories: () => {}, unregisterPlatformAccessories: () => {},
    });
    const cfg = (name, extra = {}) => ({
      ...config, webhook: { enabled: false }, phrases: [], ...extra,
      alarm: { enabled: true, entryDelay: 5, exitDelay: 5, sensors: [{ name, type: 'door' }] },
    });
    const { edge, googletranslate } = tts.engines;
    const down = () => { tts.engines.edge = async () => { throw new Error('no internet'); }; tts.engines.googletranslate = tts.engines.edge; };
    const hang = () => { tts.engines.edge = () => new Promise(() => {}); tts.engines.googletranslate = tts.engines.edge; };
    const up = () => { tts.engines.edge = edge; tts.engines.googletranslate = googletranslate; };

    // everything is prepared at the start (siren + entry per sensor), then the internet goes down: it still speaks
    const a1 = mkApi();
    const p1 = new Platform(log, cfg('דלת מרפסת'), a1);
    a1.emit('didFinishLaunching');
    await sleep(500);
    const keep = p1.keepFiles();
    down();
    for (const m of p1.alarm.messages()) assert.ok((await p1.tts.getAudio(m.text, p1.defaultVoice, m.style || p1.config.style)).cached, `prepared: ${m.text}`);
    fs.rmSync(callsLog, { force: true });
    await p1.alarm.say('אזהרה! פריצה לבית. דלת מרפסת.', true, 3000);
    let f = speakCalls()[0].files;
    assert.ok(/chime-urgent/.test(f[0]) && /edge-/.test(f[1]), 'spoken siren without internet');

    // the cleanup never deletes them, however old, nor audio being prepared right now
    const dir = p1.tts.cacheDir;
    const old = new Date(Date.now() - 400 * 86400000);
    const saved = fs.readdirSync(dir).filter((n) => keep.has(n));
    assert.ok(saved.length >= 7, `kept files: ${saved.length}`);
    fs.writeFileSync(`${dir}/other.mp3`, 'x'); fs.writeFileSync(`${dir}/new.tmp`, 'x'); fs.writeFileSync(`${dir}/old.tmp`, 'x');
    for (const n of [...saved, 'other.mp3', 'old.tmp']) fs.utimesSync(`${dir}/${n}`, old, old);
    await p1.tts.prune(90, keep);
    const left = new Set(fs.readdirSync(dir));
    assert.ok(saved.every((n) => left.has(n)), 'alarm audio kept');
    assert.ok(!left.has('other.mp3') && !left.has('old.tmp') && left.has('new.tmp'), 'the rest is cleaned');
    fs.rmSync(`${dir}/new.tmp`);
    a1.emit('shutdown');

    // no voice was ever saved: beeps, also when the urgent sound is off or the voice service does not answer
    for (const [n, mode, extra] of [[1, down, {}], [2, down, { chime: { enabled: true, urgentSound: 'none' } }], [3, hang, {}]]) {
      mode();
      const a2 = mkApi();
      const p2 = new Platform(log, cfg(`חיישן ${'אבג'[n - 1]}`, extra), a2);
      a2.emit('didFinishLaunching');
      await sleep(300);
      fs.rmSync(callsLog, { force: true });
      const t0 = Date.now();
      await p2.alarm.say('אזהרה! פריצה לבית.' + n, true, 500);
      f = speakCalls()[0].files;
      assert.ok(f.length >= 3 && f.every((x) => /chime-urgent/.test(x)), `beeps only (${n})`);
      assert.ok(Date.now() - t0 < 2500, 'not late');
      if (mode === down) {
        // the internet is back: the retry prepares everything
        assert.ok(p2.alarmPrepTimer, 'will try again');
        clearTimeout(p2.alarmPrepTimer);
        up();
        await p2.prepareAlarm();
        assert.strictEqual(p2.alarmPrepFailed, false);
        // an ordinary announcement still fails with an error, as before
        down();
        await assert.rejects(p2.say(`הודעה רגילה ${n}`), /all voices failed/);
      }
      a2.emit('shutdown');
    }
    up();
  }

  // phrases with changing values: {time}, {weather}, values from the webhook
  {
    const { fillText, hasPlaceholders } = require('../src/dynamic');
    const { Weather } = require('../src/weather');
    const quiet = { info() {}, warn() {}, debug() {}, error() {} };
    let calls = 0;
    const fakeFetch = async (url) => {
      calls++;
      return { ok: true, json: async () => (url.includes('geocoding')
        ? { results: [{ name: 'כפר יונה', latitude: 32.3, longitude: 34.9 }] }
        : { current: { temperature_2m: 14.6, weather_code: 2 }, daily: { weather_code: [61], temperature_2m_max: [18.7], temperature_2m_min: [10.2], precipitation_probability_max: [65] } }) };
    };
    const w = new Weather({ location: 'כפר יונה' }, quiet, fakeFetch);
    const now = new Date(2026, 11, 22, 7, 15);
    assert.ok(!hasPlaceholders('שלום'));
    const morning = await fillText('בוקר טוב! {יום}, {תאריך}. {מזג אוויר}', {}, { weather: w, log: quiet, now });
    assert.ok(morning.includes('יום שלישי') && morning.includes('22 בדצמבר'), morning);
    assert.ok(morning.includes('גשם קל, בין 10 ל-19 מעלות') && morning.includes('מטרייה'), morning);
    assert.strictEqual(await fillText('{שעה} {טמפרטורה} {מזג_אוויר}', {}, { weather: w, log: quiet, now }).then((x) => x.slice(0, 9)), '07:15 15 ');
    assert.strictEqual(calls, 2, 'place looked up once, forecast cached');
    assert.strictEqual(await fillText('בדוד {טמפרטורה_בדוד} מעלות', { 'טמפרטורה בדוד': 55 }, { log: quiet, now }), 'בדוד 55 מעלות');
    assert.strictEqual(await fillText('{weather}', {}, { weather: new Weather({}, quiet), log: quiet, now, lang: 'en' }), 'The weather forecast is not available right now.');
    // the weather service does not answer: retry, then fall back to today's saved forecast
    {
      const os = require('os');
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wx-')), 'weather.json');
      let fail = 0;
      const flaky = async (url) => {
        if (!url.includes('geocoding') && fail > 0) { fail--; throw new Error('The operation was aborted due to timeout'); }
        return fakeFetch(url);
      };
      const w1 = new Weather({ location: 'כפר יונה' }, quiet, flaky, { file, retryDelayMs: 1 });
      fail = 2; // fails twice, works the third time
      assert.strictEqual((await w1.today()).max, 19);
      // after a restart: the saved forecast is used when the service is down
      const w2 = new Weather({ location: 'כפר יונה' }, quiet, flaky, { file, retryDelayMs: 1 });
      w2.cache.at -= 60 * 60 * 1000; // an hour old
      fail = 99;
      assert.strictEqual((await w2.today()).max, 19, 'falls back to today\'s saved forecast');
      // a different city does not use the saved forecast
      const w3 = new Weather({ location: 'אילת' }, quiet, flaky, { file, retryDelayMs: 1 });
      assert.strictEqual(w3.cache, null);
    }
    assert.strictEqual(await fillText('{תאריך עברי}', {}, { now: new Date(2026, 11, 22) }), 'יוּד בֵּית בטבת, תשפ״ז');
    assert.strictEqual(await fillText('{hebdate}', {}, { now: new Date(2026, 11, 25), lang: 'en' }), '15 Tevet 5787');
    const { clothesSentence } = require('../src/weather');
    assert.strictEqual(clothesSentence({ rain: 0, feels: { morning: 14, noon: 25, evening: 14 } }), "בבוקר כדאי ללבוש ג'קט, ובצהריים אפשר לעבור לחולצה קצרה.");
    assert.strictEqual(clothesSentence({ rain: 70, feels: { morning: 17, noon: 17, evening: 17 } }), 'היום כדאי ללבוש סווטשירט. ואל תשכחו מטרייה.');
    const both = await fillText('{מזג אוויר} {לבוש}', {}, { weather: w, log: quiet, now });
    assert.strictEqual((both.match(/מטרייה/g) || []).length, 1, `umbrella said once: ${both}`);
  }

  // music that was playing continues after the announcement (on by default)
  {
    const speaks = fs.readFileSync(callsLog, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((c) => c.cmd === 'speak');
    assert.ok(speaks.length && speaks.every((c) => c.resume === true), 'every announcement asks to resume the music');
  }

  {
    const { version } = require('../package.json');
    const ui = fs.readFileSync(path.join(__dirname, '../homebridge-ui/public/index.html'), 'utf8');
    assert.ok(ui.includes(`'${version}': {`), `WHATS_NEW in the settings screen has no entry for ${version}`);
    assert.ok(fs.readFileSync(path.join(__dirname, '../CHANGELOG.md'), 'utf8').includes(`## ${version}\n`), `CHANGELOG.md has no ${version} section`);
  }

  api.emit('shutdown');
  console.log('All tests passed');
  console.log(logs.filter((l) => l.startsWith('E') || l.startsWith('W')).join('\n'));
  process.exit(0);
})().catch((e) => { console.error(e); console.error(logs.join('\n')); process.exit(1); });
