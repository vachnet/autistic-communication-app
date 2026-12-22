import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Speech from 'expo-speech';
import { createPlayback } from './playbackCore';

let volume = 0.7;
/** Parent-chosen loudness, 0.1–1, applied to Thai speech and recorded cards. */
export const setPlaybackVolume = (value: number) => { volume = Math.min(1, Math.max(0.1, value)); };
let rate = 0.8;
/** Thai speech speed. Recorded cards keep the speed they were recorded at. */
export const setSpeechRate = (value: number) => { rate = value; };
const controller = createPlayback({
  stopSpeech: () => Speech.stop(),
  prepare: () => setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }),
  speak: (text, onDone, onError) => Speech.speak(text, {
    language: 'th-TH', rate, volume, onDone, onStopped: onDone, onError,
  }),
  player: uri => {
    const player = createAudioPlayer(uri);
    player.volume = volume;
    return {
      play: () => player.play(),
      remove: () => player.remove(),
      subscribe: onFinish => player.addListener('playbackStatusUpdate', status => {
        if (status.didJustFinish) onFinish();
      }),
    };
  },
  schedule: (callback, ms) => setTimeout(callback, ms),
  clearTimer: timer => clearTimeout(timer as ReturnType<typeof setTimeout>),
});
export const speakWords = controller.play;
export const stopSpeaking = controller.stop;
