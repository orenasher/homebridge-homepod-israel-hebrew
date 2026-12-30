'use strict';

/*
 * HomePod alarm system: a HomeKit "Security System" (Home / Away / Night / Off) whose siren and
 * spoken warnings play on the HomePods.
 *
 * A Homebridge plugin cannot read other Apple Home accessories, so every door / window / motion
 * sensor gets its own "trigger" switch. One simple Apple Home automation per sensor turns that
 * switch on ("when the front door opens → turn on HomePod Alarm front door"); the plugin itself
 * decides, from the current mode, whether to ignore it, start the entry countdown or sound the siren.
 */

const MODE = { home: 0, away: 1, night: 2, off: 3 }; // HomeKit SecuritySystemTargetState values
const TRIGGERED = 4; // SecuritySystemCurrentState.ALARM_TRIGGERED
const MODE_NAMES = ['home', 'away', 'night', 'off'];

const DEFAULT_MODES = {
  door: ['away', 'night'],
  window: ['away', 'night'],
  motion: ['away'],
};

// No voice ready after this long (no internet)? The beeps are played alone; the voice joins when it is ready.
const SIREN_VOICE_WAIT_MS = 3000;
const ENTRY_VOICE_WAIT_MS = 6000;

const TEXTS = {
  he: {
    arming: 'האזעקה תידרך בעוד {seconds} שניות.',
    armedAway: 'האזעקה דרוכה. אף אחד לא בבית.',
    armedHome: 'האזעקה דרוכה במצב בבית.',
    armedNight: 'מצב לילה הופעל. לילה טוב.',
    disarmed: 'האזעקה נוטרלה.',
    entry: 'זוהתה {sensor}. נא לנטרל את האזעקה תוך {seconds} שניות.',
    siren: 'אזהרה! פריצה לבית. {sensor}.',
    sirenEnded: 'הסירנה הופסקה. האזעקה נשארת דרוכה.',
  },
  en: {
    arming: 'The alarm will be armed in {seconds} seconds.',
    armedAway: 'The alarm is armed. Nobody is home.',
    armedHome: 'The alarm is armed in home mode.',
    armedNight: 'Night mode is on. Good night.',
    disarmed: 'The alarm is off.',
    entry: '{sensor} detected. Please disarm the alarm within {seconds} seconds.',
    siren: 'Warning! Intrusion. {sensor}.',
    sirenEnded: 'The siren stopped. The alarm stays armed.',
  },
};

const fill = (text, vars) => String(text).replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
const styleFor = (urgent) => (urgent ? 'urgent' : undefined);
const clampNum = (v, def, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def;
};

class Alarm {
  /**
   * @param {import('./platform').HomePodIsraelHebrewPlatform} platform
   * @param {object} cfg config.alarm
   */
  constructor(platform, cfg) {
    this.platform = platform;
    this.log = platform.log;
    this.cfg = cfg || {};
    const lang = this.cfg.language === 'en' ? 'en' : 'he';
    this.texts = { ...TEXTS[lang], ...(this.cfg.texts || {}) };
    this.entryDelay = clampNum(this.cfg.entryDelay, 30, 0, 300);
    this.exitDelay = clampNum(this.cfg.exitDelay, 30, 0, 300);
    this.sirenMs = clampNum(this.cfg.sirenMinutes, 2, 0.25, 30) * 60000;
    this.volume = clampNum(this.cfg.volume, 100, 0, 100);
    this.speakers = Array.isArray(this.cfg.speakers) && this.cfg.speakers.length ? this.cfg.speakers : undefined;

    this.target = MODE.off;
    this.current = MODE.off;
    this.timers = new Set();
    this.pending = null; // { sensor, timer } during the entry countdown
    this.sirenUntil = 0;
    this.service = null;
    this.accessory = null;
  }

  /** Sensors from the config, with their names cleaned and default modes filled in. */
  sensors() {
    const out = [];
    const seen = new Set();
    for (const raw of this.cfg.sensors || []) {
      const name = String((raw && raw.name) || '').trim();
      if (!name || seen.has(name)) continue;
      seen.add(name);
      const type = ['door', 'window', 'motion'].includes(raw.type) ? raw.type : 'door';
      const modes = Array.isArray(raw.modes) && raw.modes.length ? raw.modes.filter((m) => MODE_NAMES.includes(m)) : DEFAULT_MODES[type];
      out.push({ name, type, modes, delay: raw.delay !== false });
    }
    return out;
  }

  /* ------------------------------------------------------------ HomeKit */

  /** Called by the platform while it syncs accessories. Returns the UUIDs it owns. */
  sync(ensureAccessory, label, switchName) {
    const { Service, Characteristic, uuid: hapUuid } = this.platform.api.hap;
    const PLATFORM = this.platform.constructor.PLATFORM_NAME || 'HomePodIsraelHebrew';
    const uuids = [];

    const alarmUuid = hapUuid.generate(`${PLATFORM}:alarm`);
    uuids.push(alarmUuid);
    const alarmName = switchName(this.cfg.name || 'מערכת אזעקה');
    ensureAccessory(alarmUuid, label(alarmName), (accessory) => {
      this.accessory = accessory;
      accessory.context.alarm = true;
      const saved = accessory.context.alarmMode;
      if (Number.isInteger(saved) && saved >= 0 && saved <= 3) {
        this.target = saved;
        this.current = saved;
      }
      const service = accessory.getService(Service.SecuritySystem)
        || accessory.addService(Service.SecuritySystem, accessory.displayName);
      this.service = service;
      service.getCharacteristic(Characteristic.SecuritySystemCurrentState).onGet(() => this.current);
      service.getCharacteristic(Characteristic.SecuritySystemTargetState)
        .onGet(() => this.target)
        .onSet((value) => this.setTarget(Number(value)));
    });

    for (const sensor of this.sensors()) {
      const uuid = hapUuid.generate(`${PLATFORM}:alarm-sensor:${sensor.name}`);
      uuids.push(uuid);
      const name = switchName(`אזעקה ${sensor.name}`);
      ensureAccessory(uuid, label(name), (accessory) => {
        accessory.context.alarmSensor = sensor.name;
        const service = accessory.getService(Service.Switch) || accessory.addService(Service.Switch, label(name));
        service.setCharacteristic(Characteristic.Name, label(name));
        const on = service.getCharacteristic(Characteristic.On);
        on.onGet(() => false);
        on.onSet((value) => {
          if (!value) return;
          setTimeout(() => on.updateValue(false), 1000); // momentary
          this.sensorTriggered(sensor);
        });
      });
    }
    return uuids;
  }

  pushState() {
    if (!this.service) return;
    const { Characteristic } = this.platform.api.hap;
    this.service.updateCharacteristic(Characteristic.SecuritySystemTargetState, this.target);
    this.service.updateCharacteristic(Characteristic.SecuritySystemCurrentState, this.current);
    if (this.accessory) {
      this.accessory.context.alarmMode = this.target;
      try { this.platform.api.updatePlatformAccessories([this.accessory]); } catch { /* ignore */ }
    }
  }

  /* ------------------------------------------------------------ logic */

  later(ms, fn) {
    const t = setTimeout(() => { this.timers.delete(t); fn(); }, ms);
    this.timers.add(t);
    return t;
  }

  clearTimers() {
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    this.pending = null;
  }

  /**
   * Everything the alarm can say, the siren first. The platform prepares these at the start and keeps them,
   * so the alarm works without internet. `urgent` must be the same as when the text is said (it sets the style).
   */
  messages() {
    const out = [];
    const sensors = this.sensors();
    for (const s of sensors) out.push({ text: fill(this.texts.siren, { sensor: s.name }), urgent: true });
    if (this.entryDelay > 0) {
      for (const s of sensors) if (s.delay) out.push({ text: fill(this.texts.entry, { sensor: s.name, seconds: this.entryDelay }), urgent: true });
    }
    out.push({ text: this.texts.disarmed }, { text: this.texts.armedAway }, { text: this.texts.armedHome }, { text: this.texts.armedNight }, { text: this.texts.sirenEnded });
    if (this.exitDelay > 0) out.push({ text: fill(this.texts.arming, { seconds: this.exitDelay }) });
    return out.filter((m) => String(m.text || '').trim()).map((m) => ({ text: m.text, style: styleFor(m.urgent) }));
  }

  /** @param {number} [maxWait] ms to wait for the voice before the beeps are played alone */
  say(text, urgent = true, maxWait) {
    return this.platform.say(text, {
      speakers: this.speakers, volume: this.volume, urgent, chime: urgent, style: styleFor(urgent), label: 'Alarm',
      preferCached: true, beepsIfNoVoice: urgent, maxWait,
    }).catch((err) => this.log.error(`Alarm announcement failed: ${err.message}`));
  }

  setTarget(mode) {
    if (!Number.isInteger(mode) || mode < 0 || mode > 3) return;
    this.clearTimers();
    this.sirenUntil = 0;
    this.target = mode;
    this.log.info(`Alarm → ${MODE_NAMES[mode]}`);

    if (mode === MODE.off) {
      this.current = MODE.off;
      this.pushState();
      this.say(this.texts.disarmed, false);
      return;
    }
    const armedText = { [MODE.home]: this.texts.armedHome, [MODE.away]: this.texts.armedAway, [MODE.night]: this.texts.armedNight }[mode];
    if (mode === MODE.away && this.exitDelay > 0) {
      // Time to leave the house: stay "disarmed" until the countdown ends.
      this.current = MODE.off;
      this.pushState();
      this.say(fill(this.texts.arming, { seconds: this.exitDelay }), false);
      this.later(this.exitDelay * 1000, () => {
        this.current = mode;
        this.pushState();
        this.say(armedText, false);
      });
      return;
    }
    this.current = mode;
    this.pushState();
    this.say(armedText, false);
  }

  /** A door / window / motion trigger switch was turned on. */
  sensorTriggered(sensor) {
    if (this.current === TRIGGERED) return; // siren already going
    if (this.target === MODE.off || this.current === MODE.off) {
      this.log.debug(`Alarm: "${sensor.name}" ignored (alarm off or still arming).`);
      return;
    }
    const mode = MODE_NAMES[this.current];
    if (!sensor.modes.includes(mode)) {
      this.log.debug(`Alarm: "${sensor.name}" is not active in ${mode} mode.`);
      return;
    }
    if (this.pending) return; // entry countdown already running
    this.log.warn(`Alarm: "${sensor.name}" detected in ${mode} mode.`);
    if (sensor.delay && this.entryDelay > 0) {
      this.say(fill(this.texts.entry, { sensor: sensor.name, seconds: this.entryDelay }), true, ENTRY_VOICE_WAIT_MS);
      this.pending = { sensor, timer: this.later(this.entryDelay * 1000, () => { this.pending = null; this.trigger(sensor); }) };
      return;
    }
    this.trigger(sensor);
  }

  trigger(sensor) {
    if (this.target === MODE.off) return;
    this.log.error(`ALARM: intrusion — ${sensor.name}`);
    this.current = TRIGGERED;
    this.pushState(); // Apple Home shows "Triggered" and can send a critical alert
    this.sirenUntil = Date.now() + this.sirenMs;
    const loop = async () => {
      while (this.current === TRIGGERED && Date.now() < this.sirenUntil) {
        await this.say(fill(this.texts.siren, { sensor: sensor.name }), true, SIREN_VOICE_WAIT_MS);
        await new Promise((r) => setTimeout(r, 300));
      }
      if (this.current === TRIGGERED && this.target !== MODE.off) {
        // siren time is over: back to armed, ready for the next event
        this.current = this.target;
        this.pushState();
        this.say(this.texts.sirenEnded, false);
      }
    };
    loop();
  }

  stop() {
    this.clearTimers();
    this.sirenUntil = 0;
  }
}

module.exports = { Alarm, MODE, TRIGGERED, DEFAULT_MODES, TEXTS };
