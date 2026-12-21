'use strict';

/* Settings-screen backend: HomePod discovery, voice list, voice-engine status and live test playback. */

const path = require('path');
const { PyatvEnv } = require('../src/pyatv-env');
const { TtsService } = require('../src/tts');
const { Speaker } = require('../src/player');
const { listVoices, listStyles } = require('../src/voices');
const { audioDir } = require('../src/platform');
const { listCartesiaVoices, createElevenLabsClone } = require('../src/providers');
const { chimeFile } = require('../src/chime');
const { Weather } = require('../src/weather');
const { fillText, hasPlaceholders } = require('../src/dynamic');
const { version } = require('../package.json');

const quietLog = {
  info: (m) => console.log(m),
  warn: (m) => console.warn(m),
  error: (m) => console.error(m),
  debug: () => {},
};

(async () => {
  const mod = await import('@homebridge/plugin-ui-utils');
  const { HomebridgePluginUiServer, RequestError } = mod.HomebridgePluginUiServer ? mod : mod.default;

  class UiServer extends HomebridgePluginUiServer {
    constructor() {
      super();
      this.engine = new PyatvEnv(quietLog, { storagePath: this.homebridgeStoragePath });

      this.onRequest('/version', async () => ({ version }));
      this.onRequest('/voices', async () => listVoices());
      this.onRequest('/styles', async () => listStyles());

      this.onRequest('/status', async (body = {}) => {
        if (body.pythonPath) this.engine = new PyatvEnv(quietLog, { pythonPath: body.pythonPath, storagePath: this.homebridgeStoragePath });
        return { engine: this.engine.status(), error: this.engine.lastError || '' };
      });

      this.onRequest('/install', async () => {
        try {
          await this.engine.ensure();
          return { engine: 'ready' };
        } catch (err) {
          throw new RequestError(err.message, { engine: 'error' });
        }
      });

      this.onRequest('/cartesia-voices', async (body = {}) => {
        try {
          return await listCartesiaVoices(body.apiKey);
        } catch (err) {
          throw new RequestError(err.message, {});
        }
      });

      this.onRequest('/clone', async (body = {}) => {
        try {
          const files = (body.files || []).map((f) => ({ name: f.name, type: f.type, data: Buffer.from(f.data || '', 'base64') }))
            .filter((f) => f.data.length > 1000);
          if (!files.length) throw new Error('the recording is empty');
          return await createElevenLabsClone(body.apiKey, body.name, files);
        } catch (err) {
          throw new RequestError(err.message, {});
        }
      });

      this.onRequest('/weather', async (body = {}) => {
        try {
          const weather = new Weather(body.weather || {}, quietLog);
          const today = await weather.today();
          return { ...today, sentence: await weather.sentence(body.lang === 'en' ? 'en' : 'he') };
        } catch (err) {
          throw new RequestError(err.message, {});
        }
      });

      this.onRequest('/scan', async () => {
        try {
          await this.engine.ensure();
          const reply = await this.engine.helper({ cmd: 'scan', timeout: 6 }, 60000);
          return reply.devices;
        } catch (err) {
          throw new RequestError(err.message, {});
        }
      });

      this.onRequest('/test', async (body = {}) => {
        try {
          let text = String(body.text || '').trim();
          if (!text) throw new Error('empty text');
          if (hasPlaceholders(text)) {
            text = await fillText(text, {}, { weather: new Weather(body.weather || {}, quietLog), log: quietLog });
          }
          const speakers = (body.speakers || []).filter((s) => s && (s.host || s.id));
          if (!speakers.length) throw new Error('no HomePod selected');
          const tts = new TtsService(body.tts || {}, audioDir(this.homebridgeStoragePath), quietLog);
          const audio = await tts.getAudio(text, body.voice, body.style);
          const files = [audio.file];
          const chime = body.chime ? chimeFile(audioDir(this.homebridgeStoragePath), body.chime) : null;
          if (chime) files.unshift(chime);
          await this.engine.ensure();
          const results = await Promise.allSettled(speakers.map((s) => new Speaker(s, this.engine, quietLog)
            .play(files, {
              volume: (body.volumes && body.volumes[s.name]) ?? body.volume,
              restoreVolume: body.restoreVolume !== false,
            })));
          const failed = results.map((r, i) => (r.status === 'rejected' ? `${speakers[i].name}: ${r.reason.message}` : null))
            .filter(Boolean);
          if (failed.length === speakers.length) throw new Error(failed.join(' | '));
          return { voice: audio.voice, cached: audio.cached, failed, requested: audio.requested, fallbackReason: audio.fallbackReason };
        } catch (err) {
          throw new RequestError(err.message, {});
        }
      });

      this.ready();
    }
  }

  // eslint-disable-next-line no-new
  new UiServer();
})();
