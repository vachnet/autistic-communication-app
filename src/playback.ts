import { createAudioPlayer, setAudioModeAsync, type AudioSource } from 'expo-audio';
import * as Speech from 'expo-speech';
import { createPlayback, type PlaybackPlayer } from './playbackCore';
import { SPEECH_RATES } from './storageCore';
import { VOICE_CLIPS } from './voiceClips';

let volume = 0.7;
/** Parent-chosen loudness, 0.1–1, applied to Thai speech and recorded cards. */
export const setPlaybackVolume = (value: number) => { volume = Math.min(1, Math.max(0.1, value)); };
let rate = SPEECH_RATES.normal;
/** Thai speech speed. Recorded cards keep the speed they were recorded at. */
export const setSpeechRate = (value: number) => { rate = value; };
function play(source: AudioSource, speed = 1): PlaybackPlayer {
  const player = createAudioPlayer(source);
  player.volume = volume;
  if (speed !== 1) { player.shouldCorrectPitch = true; player.setPlaybackRate(speed, 'high'); }
  return {
    play: () => player.play(),
    remove: () => player.remove(),
    subscribe: onFinish => player.addListener('playbackStatusUpdate', status => {
      if (status.didJustFinish) onFinish();
    }),
  };
}
const controller = createPlayback({
  stopSpeech: () => Speech.stop(),
  prepare: () => setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }),
  speak: (text, onDone, onError) => Speech.speak(text, {
    language: 'th-TH', rate, volume, onDone, onStopped: onDone, onError,
  }),
  // Clips are recorded at normal speed, so only the difference is applied.
  clip: label => VOICE_CLIPS[label] === undefined ? undefined : play(VOICE_CLIPS[label], rate / SPEECH_RATES.normal),
  player: uri => play(uri),
  schedule: (callback, ms) => setTimeout(callback, ms),
  clearTimer: timer => clearTimeout(timer as ReturnType<typeof setTimeout>),
});
export const speakWords = controller.play;
export const stopSpeaking = controller.stop;
