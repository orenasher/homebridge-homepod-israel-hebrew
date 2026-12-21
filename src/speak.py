#!/usr/bin/env python3
"""Small pyatv helper used by homebridge-homepod-israel-hebrew.

Usage: speak.py '<json>'
  {"cmd": "speak", "host": "10.0.0.5", "id": "AA:BB:...", "files": ["/chime.wav", "/x.mp3"], "volume": 50, "restore": true, "resume": true}
  {"cmd": "ping", "host": "10.0.0.5", "id": "AA:BB:..."}
  {"cmd": "scan", "timeout": 6}
  {"cmd": "check"}
Prints one JSON line. Exit codes: 0 ok, 2 bad input, 3 pyatv missing, 4 device not found, 5 playback error.
"""
import asyncio
import json
import os
import sys
import wave


def out(obj):
    sys.stdout.write(json.dumps(obj, ensure_ascii=False) + "\n")
    sys.stdout.flush()


TAIL_SECONDS = 1.5


def tail_silence(files):
    """A short silent WAV played after the announcement.

    AirPlay ends the session as soon as the last audio is sent, while the HomePod may still be
    playing what it buffered — and the volume is set back right then. Without a pad the last word
    or two can be cut off or played at the old volume. With it, only silence is affected.
    """
    try:
        folder = os.path.dirname(os.path.abspath(files[-1]))
        path = os.path.join(folder, f"tail-silence-{TAIL_SECONDS}s-v1.wav")
        if not os.path.exists(path):
            rate = 44100
            tmp = f"{path}.{os.getpid()}.tmp"
            with wave.open(tmp, "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(rate)
                w.writeframes(b"\x00\x00" * int(rate * TAIL_SECONDS))
            os.replace(tmp, path)
        return path
    except Exception:
        return None


try:
    import pyatv
    from pyatv.const import Protocol
except Exception as exc:  # pragma: no cover
    out({"ok": False, "error": f"pyatv not available: {exc}"})
    sys.exit(3)


async def find(loop, host, ident, timeout):
    attempts = []
    if host and ident:
        attempts.append({"hosts": [host], "identifier": ident})
    if host:
        attempts.append({"hosts": [host]})
    if ident:
        attempts.append({"identifier": ident})
    for kw in attempts:
        found = await pyatv.scan(loop, timeout=timeout, **kw)
        if found:
            return found[0]
    return None


class SpeakError(Exception):
    def __init__(self, reply, code):
        super().__init__(reply.get("error", "failed"))
        self.reply, self.code = reply, code


async def speak(args, cache=None):
    """One-shot mode: prints the reply and returns an exit code."""
    try:
        reply = await speak_reply(args, cache)
    except SpeakError as err:
        out(err.reply)
        return err.code
    out(reply)
    return 0


async def speak_reply(args, cache=None):
    files = args.get("files") or ([args["file"]] if args.get("file") else [])
    if not files:
        raise SpeakError({"ok": False, "error": "missing file"}, 2)
    loop = asyncio.get_running_loop()
    key = f'{args.get("host") or ""}|{args.get("id") or ""}'
    conf = cache.get(key) if cache is not None else None
    fresh = conf is None
    if conf is None:
        conf = await find(loop, args.get("host"), args.get("id"), args.get("timeout", 4))
    if conf is None:
        raise SpeakError({"ok": False, "error": "HomePod not found on the network"}, 4)
    try:
        atv = await pyatv.connect(conf, loop)
    except Exception:
        if fresh:
            raise
        # cached details went stale (new IP, reboot…) — look it up again once
        cache.pop(key, None)
        conf = await find(loop, args.get("host"), args.get("id"), args.get("timeout", 4))
        if conf is None:
            raise SpeakError({"ok": False, "error": "HomePod not found on the network"}, 4)
        atv = await pyatv.connect(conf, loop)
    if cache is not None:
        cache[key] = conf
    previous = None
    volume = args.get("volume")
    warnings = []
    # Was music playing? AirPlay cannot mix two sounds, so the announcement interrupts it —
    # afterwards we press play again so the music continues where it stopped.
    resume = bool(args.get("resume")) and await is_playing(atv, warnings)
    try:
        if volume is not None:
            target = float(volume)
            if args.get("restore", True):
                try:
                    previous = float(atv.audio.volume)
                except Exception as exc:
                    warnings.append(f"read volume: {exc}")
            try:
                await atv.audio.set_volume(target)
            except Exception as exc:
                warnings.append(f"set volume: {exc}")
        # Best: chime + announcement + silent tail joined into one stream (see joined_audio).
        joined = joined_audio(files) if files else None
        play_list = [joined] if joined else files
        # Otherwise several files play back to back on one connection.
        for index, file in enumerate(play_list):
            try:
                await atv.stream.stream_file(file)
            except Exception as exc:
                # A sleeping HomePod sometimes drops the very first connection — reconnect once and retry.
                warnings.append(f"retry after: {exc}")
                pending = atv.close()
                if pending:
                    await asyncio.wait(pending, timeout=3)
                await asyncio.sleep(1)
                atv = await pyatv.connect(conf, loop)
                try:
                    await atv.stream.stream_file(file)
                except Exception as exc2:
                    if index < len(play_list) - 1:
                        warnings.append(f"skipped {file}: {exc2}")
                        continue
                    raise SpeakError({"ok": False, "error": f"playback failed: {exc2}", "warnings": warnings}, 5)
        # Silence at the end, so the last words are never cut off (see tail_silence).
        pad = tail_silence(files) if files and not joined else None
        if pad:
            try:
                await atv.stream.stream_file(pad)
            except Exception as exc:
                warnings.append(f"tail silence: {exc}")
        if previous is not None and volume is not None and abs(previous - float(volume)) > 0.5:
            try:
                await atv.audio.set_volume(previous)
            except Exception as exc:
                warnings.append(f"restore volume: {exc}")
        if resume:
            await resume_music(atv, warnings)
    finally:
        pending = atv.close()
        if pending:
            await asyncio.wait(pending, timeout=3)
    return {"ok": True, "previousVolume": previous, "resumed": resume, "warnings": warnings}


async def is_playing(atv, warnings):
    """True if the HomePod is playing music right now (best effort, never blocks for long)."""
    try:
        from pyatv.const import DeviceState
        playing = await asyncio.wait_for(atv.metadata.playing(), 3)
        return playing.device_state == DeviceState.Playing
    except Exception as exc:
        warnings.append(f"music state: {exc or exc.__class__.__name__}")
        return False


async def resume_music(atv, warnings):
    """Press play so the music that the announcement interrupted continues."""
    await asyncio.sleep(0.8)  # let the HomePod finish closing the announcement first
    for attempt in range(2):
        try:
            await asyncio.wait_for(atv.remote_control.play(), 4)
            return
        except Exception as exc:
            if attempt:
                warnings.append(f"resume music: {exc or exc.__class__.__name__}")
            else:
                await asyncio.sleep(1)


def joined_audio(files):
    """All parts (chime, announcement) plus the silent tail as ONE WAV file.

    Every stream_file() call is a separate AirPlay session, and when a session ends the HomePod
    drops whatever it still had buffered — so a separate silence file did not protect the last
    words. Played as one stream, the end of the session only ever cuts the silence.
    Returns None if this is not possible (then the files are played one by one, as before).
    """
    try:
        import hashlib
        import miniaudio  # installed together with pyatv
        folder = os.path.dirname(os.path.abspath(files[-1]))
        sig = "|".join(f"{os.path.abspath(f)}:{os.path.getsize(f)}:{int(os.path.getmtime(f))}" for f in files)
        digest = hashlib.sha1(f"{sig}|{TAIL_SECONDS}|v1".encode()).hexdigest()[:20]
        path = os.path.join(folder, f"joined-{digest}.wav")
        if os.path.exists(path) and os.path.getsize(path) > 1000:
            os.utime(path)  # keep it from being pruned while in use
            return path
        rate, channels = 44100, 2
        tmp = f"{path}.{os.getpid()}.tmp"
        with wave.open(tmp, "wb") as w:
            w.setnchannels(channels)
            w.setsampwidth(2)
            w.setframerate(rate)
            for f in files:
                sound = miniaudio.decode_file(
                    f, output_format=miniaudio.SampleFormat.SIGNED16, nchannels=channels, sample_rate=rate)
                w.writeframes(sound.samples.tobytes())
            w.writeframes(b"\x00\x00" * channels * int(rate * TAIL_SECONDS))
        os.replace(tmp, path)
        return path
    except Exception:
        return None


async def serve():
    """Long-running mode: pyatv stays loaded and HomePod details are remembered between
    announcements, so each announcement starts much faster. One JSON request per line on stdin,
    one JSON reply (with the same "rid") per line on stdout."""
    loop = asyncio.get_running_loop()
    reader = asyncio.StreamReader()
    await loop.connect_read_pipe(lambda: asyncio.StreamReaderProtocol(reader), sys.stdin)
    cache = {}
    out({"ok": True, "ready": True, "pyatv": getattr(pyatv, "__version__", "unknown")})

    async def handle(req):
        rid = req.get("rid")
        try:
            cmd = req.get("cmd", "speak")
            if cmd == "speak":
                reply = await speak_reply(req, cache)
            elif cmd == "scan":
                reply = await scan_reply(req)
            elif cmd == "ping":
                reply = await ping_reply(req, cache)
            elif cmd == "warm":
                for d in req.get("devices", []):
                    key = f'{d.get("host") or ""}|{d.get("id") or ""}'
                    if key not in cache:
                        conf = await find(loop, d.get("host"), d.get("id"), 4)
                        if conf is not None:
                            cache[key] = conf
                reply = {"ok": True, "known": len(cache)}
            else:
                reply = {"ok": True, "pyatv": getattr(pyatv, "__version__", "unknown")}
        except SpeakError as err:
            reply = err.reply
        except Exception as exc:
            reply = {"ok": False, "error": str(exc) or exc.__class__.__name__}
        reply["rid"] = rid
        out(reply)

    while True:
        line = await reader.readline()
        if not line:
            break
        try:
            req = json.loads(line)
        except Exception:
            continue
        asyncio.ensure_future(handle(req))


async def ping_reply(args, cache=None):
    """Is the HomePod answering on the network? (a short look-up, nothing is played)"""
    loop = asyncio.get_running_loop()
    conf = await find(loop, args.get("host"), args.get("id"), args.get("timeout", 3))
    if conf is not None and cache is not None:
        cache[f'{args.get("host") or ""}|{args.get("id") or ""}'] = conf
    return {"ok": True, "online": conf is not None}


async def scan(args):
    out(await scan_reply(args))
    return 0


async def scan_reply(args):
    loop = asyncio.get_running_loop()
    found = await pyatv.scan(loop, timeout=args.get("timeout", 6))
    devices = []
    for conf in found:
        raop = conf.get_service(Protocol.RAOP)
        airplay = conf.get_service(Protocol.AirPlay)
        if not (raop or airplay):
            continue
        try:
            model = conf.device_info.model_str
        except Exception:
            model = ""
        needs_pairing = False
        try:
            svc = raop or airplay
            needs_pairing = str(svc.pairing).endswith("Mandatory") or bool(svc.requires_password)
        except Exception:
            pass
        devices.append({
            "name": conf.name,
            "host": str(conf.address),
            "id": conf.identifier,
            "model": model,
            "homepod": "HomePod" in (model or ""),
            "needsPairing": needs_pairing,
        })
    devices.sort(key=lambda d: (not d["homepod"], d["name"]))
    return {"ok": True, "devices": devices}


async def main():
    try:
        args = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}
    except Exception:
        out({"ok": False, "error": "bad arguments"})
        return 2
    cmd = args.get("cmd", "speak")
    if cmd == "check":
        out({"ok": True, "pyatv": getattr(pyatv, "__version__", "unknown")})
        return 0
    if cmd == "scan":
        return await scan(args)
    if cmd == "ping":
        out(await ping_reply(args))
        return 0
    if cmd == "serve":
        await serve()
        return 0
    return await speak(args)


if __name__ == "__main__":
    try:
        sys.exit(asyncio.run(main()))
    except Exception as exc:
        out({"ok": False, "error": str(exc) or exc.__class__.__name__})
        sys.exit(5)
