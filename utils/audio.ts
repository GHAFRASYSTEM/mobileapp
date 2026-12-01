// utils/audio.ts
//
// Thin layer over expo-audio (expo-av was removed in SDK 55). Every screen
// plays and records through here, so audio session settings stay consistent
// and only one clip plays at a time.

import {
  createAudioPlayer,
  setAudioModeAsync,
  requestRecordingPermissionsAsync,
  type AudioPlayer,
  type AudioStatus,
} from 'expo-audio';
import * as LegacyFS from 'expo-file-system/legacy';

export { RecordingPresets, useAudioRecorder, useAudioRecorderState } from 'expo-audio';

let current: AudioPlayer | null = null;
let currentDone: (() => void) | null = null;

/** Speaker playback, audible in silent mode, ducks other apps. */
export async function setPlaybackSession() {
  await setAudioModeAsync({
    playsInSilentMode:          true,
    allowsRecording:            false,
    shouldRouteThroughEarpiece: false,
    interruptionMode:           'duckOthers',
    shouldPlayInBackground:     false,
  });
}

/** Mic + speaker together (voice chat). Output stays on the loudspeaker. */
export async function setVoiceChatSession() {
  await setAudioModeAsync({
    playsInSilentMode:          true,
    allowsRecording:            true,
    shouldRouteThroughEarpiece: false,
    interruptionMode:           'doNotMix',
    shouldPlayInBackground:     false,
  });
}

export async function ensureMicPermission(): Promise<boolean> {
  const { granted } = await requestRecordingPermissionsAsync();
  return granted;
}

/** Stops whatever is playing (e.g. when the user interrupts the tutor). */
export function stopPlayback() {
  const p = current;
  const done = currentDone;
  current = null;
  currentDone = null;
  if (p) {
    try { p.pause(); } catch {}
    try { p.remove(); } catch {}
  }
  done?.();
}

export type PlayHandle = {
  player:   AudioPlayer;
  /** Resolves when playback ends, is stopped, or fails. */
  finished: Promise<void>;
  stop:     () => void;
};

/**
 * Plays a local or remote URI, replacing anything already playing.
 * `onStatus` receives progress updates (for karaoke-style highlighting, etc.).
 */
export function playUri(
  uri: string,
  opts: { onStatus?: (s: AudioStatus) => void; rate?: number; keepSession?: boolean } = {},
): PlayHandle {
  stopPlayback();

  const player = createAudioPlayer({ uri }, { updateInterval: 100 });
  current = player;

  let resolveFinished!: () => void;
  const finished = new Promise<void>(r => { resolveFinished = r; });
  let settled = false;
  const settle = () => {
    if (settled) return;
    settled = true;
    if (safety) clearTimeout(safety);
    sub.remove();
    if (current === player) { current = null; currentDone = null; try { player.remove(); } catch {} }
    resolveFinished();
  };
  currentDone = settle;

  // Safety net: some devices never emit didJustFinish. Finish when playback
  // reaches the end, or shortly after the known duration has elapsed.
  let safety: ReturnType<typeof setTimeout> | null = setTimeout(() => settle(), 90_000);
  let armed = false;
  const sub = player.addListener('playbackStatusUpdate', status => {
    opts.onStatus?.(status);
    if (status.didJustFinish || status.error) { settle(); return; }
    if (status.duration > 0) {
      if (!armed) {
        armed = true;
        if (safety) clearTimeout(safety);
        safety = setTimeout(() => settle(), status.duration * 1000 / (opts.rate ?? 1) + 2000);
      }
      if (!status.playing && status.currentTime >= status.duration - 0.15) settle();
    }
  });

  (async () => {
    try {
      if (!opts.keepSession) await setPlaybackSession();
      if (opts.rate && opts.rate !== 1) player.setPlaybackRate(opts.rate);
      player.play();
    } catch (err) {
      console.warn('[audio] play failed', err);
      settle();
    }
  })();

  return { player, finished, stop: () => { if (current === player) stopPlayback(); else settle(); } };
}

/** Writes base64 audio to the cache and returns its file URI. */
export async function base64ToCacheFile(base64: string, ext = 'mp3'): Promise<string> {
  const uri = `${LegacyFS.cacheDirectory}audio-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  await LegacyFS.writeAsStringAsync(uri, base64, { encoding: LegacyFS.EncodingType.Base64 });
  return uri;
}

/** Plays base64 audio (as returned by the tutor API). */
export async function playBase64(base64: string, ext = 'mp3', opts?: Parameters<typeof playUri>[1]): Promise<PlayHandle> {
  return playUri(await base64ToCacheFile(base64, ext), opts);
}
