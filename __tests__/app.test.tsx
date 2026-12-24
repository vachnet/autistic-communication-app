import React from 'react';
import { configure, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import App from '../App';
import { speakWords } from '../src/playback';
import { deleteMedia, loadData, saveData } from '../src/storage';
import { emptyData } from '../src/storageCore';
import { restoreCards } from '../src/backup';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-speech', () => ({ getAvailableVoicesAsync: jest.fn(async () => [{ language: 'th-TH' }]) }));
jest.mock('../src/playback', () => ({ speakWords: jest.fn(async () => {}), stopSpeaking: jest.fn(), setPlaybackVolume: jest.fn(), setSpeechRate: jest.fn() }));
jest.mock('../src/backup', () => ({ backupCards: jest.fn(), restoreCards: jest.fn() }));
jest.mock('../src/storage', () => ({
  loadData: jest.fn(async () => ({ words: [], usage: {}, preferences: { palette: 'sage', autoSpeak: true }, hidden: [], plan: [], phrases: [] })),
  saveData: jest.fn(async () => {}), keepMedia: jest.fn(), deleteMedia: jest.fn(),
}));
jest.mock('expo-audio', () => ({
  AudioModule: {}, RecordingPresets: { HIGH_QUALITY: {} },
  useAudioRecorder: () => ({ stop: jest.fn(async () => {}) }),
  useAudioRecorderState: () => ({ isRecording: false, durationMillis: 0 }),
  setAudioModeAsync: jest.fn(async () => {}),
}));
configure({ asyncUtilTimeout: 5000 }); // The first render can take over a second on a busy machine.
beforeEach(() => {
  jest.mocked(loadData).mockResolvedValue({ words: [], usage: {}, preferences: { palette: 'sage', autoSpeak: true, look: 'calm', sortByUse: false, volume: 0.7, speechRate: 0.8, cardsPerPage: 0, cardSize: 'medium', textSize: 'normal', showLabels: true, motion: true }, hidden: [], plan: [], phrases: [], practice: emptyData().practice, choices: [] });
});
afterEach(() => { jest.restoreAllMocks(); });
async function tapTwice(label: string) {
  const button = await screen.findByRole('button', { name: label });
  await fireEvent.press(button); await fireEvent.press(button);
}
async function adultMode() {
  await fireEvent(screen.getByTestId('preferences'), 'longPress');
  await fireEvent.press(screen.getByTestId('mode-adult'));
}
test('subject, verb, object and modifier screens lead to replayable summary and restart', async () => {
  await render(<App />);
  await tapTwice('ฉัน');
  await tapTwice('กิน');
  await tapTwice('ข้าว');
  await tapTwice('ร้อน');
  expect(await screen.findByText('นี่คือสิ่งที่ฉันอยากบอก')).toBeTruthy();
  expect(jest.mocked(speakWords).mock.calls.at(-1)?.[0].map(w => w.id)).toEqual(['i', 'eat', 'rice', 'hot']);
  await waitFor(() => expect(screen.getByRole('button', { name: '♫ พูดอีกครั้ง' })).toBeTruthy());
  await fireEvent.press(screen.getByRole('button', { name: '♫ พูดอีกครั้ง' }));
  await fireEvent.press(screen.getByRole('button', { name: '↺ เริ่มประโยคใหม่' }));
  expect(await screen.findByRole('header', { name: 'ใคร' })).toBeTruthy();
});
test('a sentence can stop after two words', async () => {
  await render(<App />); await tapTwice('ฉัน'); await tapTwice('นอน');
  await fireEvent.press(screen.getByRole('button', { name: '♫ พูดเลย' }));
  expect(await screen.findByText('นี่คือสิ่งที่ฉันอยากบอก')).toBeTruthy();
  expect(jest.mocked(speakWords).mock.calls.at(-1)?.[0].map(w => w.id)).toEqual(['i', 'sleep']);
});
test('a feeling completes the sentence instead of opening an empty step', async () => {
  await render(<App />); await tapTwice('ฉัน'); await tapTwice('กลัว');
  expect(await screen.findByText('นี่คือสิ่งที่ฉันอยากบอก')).toBeTruthy();
  expect(jest.mocked(speakWords).mock.calls.at(-1)?.[0].map(w => w.id)).toEqual(['i', 'scared']);
});
test('restored family cards are saved and shown; a bad file changes nothing', async () => {
  await render(<App />); await screen.findByRole('button', { name: 'ฉัน' });
  await fireEvent(screen.getByTestId('preferences'), 'longPress');
  expect(screen.getByTestId('backup-cards')).toBeDisabled();
  jest.mocked(restoreCards).mockRejectedValueOnce(new Error('Incomplete backup'));
  await fireEvent.press(screen.getByTestId('restore-cards'));
  expect(await screen.findByText(/กู้คืนไม่สำเร็จ/)).toBeTruthy();
  expect(saveData).not.toHaveBeenCalled();
  const card = { id: 'custom-9', stage: 'subject' as const, label: '', emoji: '📷', imageUri: 'file:///a.jpg', audioUri: 'file:///a.m4a' };
  jest.mocked(restoreCards).mockImplementationOnce(async (_known, save) => { await save([card]); return 1; });
  await fireEvent.press(screen.getByTestId('restore-cards'));
  expect(await screen.findByText('เพิ่มบัตรคำแล้ว 1 ใบ')).toBeTruthy();
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ words: [card] }));
  await fireEvent.press(screen.getByTestId('close-settings'));
  expect(await screen.findByTestId('word-custom-9')).toBeTruthy();
});
test('palette and automatic speech preferences can be changed and saved', async () => {
  await render(<App />); await screen.findByRole('button', { name: 'ฉัน' });
  await fireEvent(screen.getByTestId('preferences'), 'longPress');
  await fireEvent.press(screen.getByRole('button', { name: 'ครีมอุ่น' }));
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ preferences: { palette: 'sand', autoSpeak: true, look: 'calm', sortByUse: false, volume: 0.7, speechRate: 0.8, cardsPerPage: 0, cardSize: 'medium', textSize: 'normal', showLabels: true, motion: true } }));
  await fireEvent.press(screen.getByRole('switch', { name: 'พูดประโยคอัตโนมัติเมื่อเลือกเสร็จ' }));
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ preferences: { palette: 'sand', autoSpeak: false, look: 'calm', sortByUse: false, volume: 0.7, speechRate: 0.8, cardsPerPage: 0, cardSize: 'medium', textSize: 'normal', showLabels: true, motion: true } }));
  await fireEvent.press(screen.getByRole('button', { name: 'เบา' }));
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ preferences: { palette: 'sand', autoSpeak: false, look: 'calm', sortByUse: false, volume: 0.4, speechRate: 0.8, cardsPerPage: 0, cardSize: 'medium', textSize: 'normal', showLabels: true, motion: true } }));
  await fireEvent.press(screen.getByRole('button', { name: /กลาง/ }));
  await fireEvent.press(screen.getByRole('button', { name: /นุ่มนวล/ }));
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ preferences: { palette: 'sand', autoSpeak: false, look: 'soft', sortByUse: false, volume: 0.7, speechRate: 0.8, cardsPerPage: 0, cardSize: 'medium', textSize: 'normal', showLabels: true, motion: true } }));
  await fireEvent.press(screen.getByRole('switch', { name: 'เรียงบัตรคำตามที่ใช้บ่อย' }));
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ preferences: { palette: 'sand', autoSpeak: false, look: 'soft', sortByUse: true, volume: 0.7, speechRate: 0.8, cardsPerPage: 0, cardSize: 'medium', textSize: 'normal', showLabels: true, motion: true } }));
  await fireEvent.press(screen.getByRole('switch', { name: 'ให้รูปค่อย ๆ ปรากฏ' }));
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ preferences: expect.objectContaining({ motion: false }) }));
});
test('unreadable saved data shows an error and cannot be overwritten', async () => {
  jest.mocked(loadData).mockRejectedValueOnce(new Error('corrupt data'));
  await render(<App />);
  expect(await screen.findByText(/อ่านข้อมูลเดิมไม่ได้/)).toBeTruthy();
  await tapTwice('ฉัน');
  expect(saveData).not.toHaveBeenCalled();
});
test.each([
  [320, 568, 1], [568, 320, 1], [390, 844, 2], [844, 390, 2],
  [768, 1024, 1], [1024, 768, 2], [1024, 1366, 1], [280, 640, 3],
])('main flows render at %s×%s and font scale %s', async (width, height, fontScale) => {
  jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({ width, height, fontScale, scale: 2 });
  await render(<App />);
  await tapTwice('ฉัน'); await tapTwice('กิน'); await tapTwice('ข้าว'); await tapTwice('ร้อน');
  expect(await screen.findByText('นี่คือสิ่งที่ฉันอยากบอก')).toBeTruthy();
  expect(screen.getByRole('button', { name: '↺ เริ่มประโยคใหม่' })).toBeTruthy();
});
test('pain names a body part and completes the sentence', async () => {
  await render(<App />); await tapTwice('ฉัน'); await tapTwice('ปวด'); await tapTwice('ท้อง');
  expect(await screen.findByText('นี่คือสิ่งที่ฉันอยากบอก')).toBeTruthy();
  expect(jest.mocked(speakWords).mock.calls.at(-1)?.[0].map(w => w.id)).toEqual(['i', 'hurt', 'stomach']);
});
test('a saved sentence is spoken again with one tap and can be removed', async () => {
  await render(<App />); await tapTwice('ฉัน'); await tapTwice('กลัว');
  await fireEvent.press(await screen.findByTestId('save-sentence'));
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ phrases: [['i', 'scared']] }));
  await fireEvent.press(screen.getByTestId('restart-sentence'));
  await fireEvent.press(await screen.findByRole('button', { name: 'ฉัน กลัว' }));
  expect(jest.mocked(speakWords).mock.calls.at(-1)?.[0].map(w => w.id)).toEqual(['i', 'scared']);
  await fireEvent.press(screen.getByTestId('save-sentence'));
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ phrases: [] }));
});
test('a day plan is made, moved, followed and restarted', async () => {
  await render(<App />);
  await fireEvent.press(await screen.findByTestId('tab-today'));
  await adultMode();
  for (const id of ['eat', 'play', 'sleep']) await fireEvent.press(screen.getByTestId(`word-act-${id}`));
  await fireEvent.press(screen.getByRole('button', { name: 'เลื่อน เล่น ขึ้น' }));
  await fireEvent.press(screen.getByRole('button', { name: 'เอา นอน ออก' }));
  await fireEvent.press(screen.getByTestId('to-child'));
  await fireEvent.press(screen.getByTestId('plan-next'));
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ plan: [{ id: 'act-play', done: true }, { id: 'act-eat', done: false }] }));
  await fireEvent.press(screen.getByTestId('plan-next'));
  expect(screen.getByText('✓ ทำครบแล้ว')).toBeTruthy();
  await adultMode();
  await fireEvent.press(screen.getByTestId('plan-restart'));
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ plan: [{ id: 'act-play', done: false }, { id: 'act-eat', done: false }] }));
});
test('a finished sentence can be practised and gives a star', async () => {
  await render(<App />); await tapTwice('ฉัน'); await tapTwice('กลัว');
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ practice: expect.objectContaining({ recent: [['i', 'scared']] }) }));
  await fireEvent.press(screen.getByTestId('tab-practice'));
  await fireEvent.press(screen.getByTestId('practice-own-0'));
  await fireEvent.press(screen.getByTestId('word-i'));
  await fireEvent.press(screen.getByTestId('word-scared'));
  expect(jest.mocked(speakWords).mock.calls.at(-1)?.[0].map(w => w.id)).toEqual(['i', 'scared']);
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ practice: expect.objectContaining({ stars: 1, counts: { 'i scared': 1 } }) }));
});
test('an adult deletes a family card: confirmation first, then the card and its media go', async () => {
  const card = { id: 'custom-9', stage: 'subject' as const, label: 'ยาย', emoji: '📷', imageUri: 'file:///a.jpg', audioUri: 'file:///a.m4a' };
  jest.mocked(loadData).mockResolvedValue({ ...emptyData(), words: [card], phrases: [['custom-9', 'sleep']] });
  await render(<App />); await screen.findByTestId('word-custom-9');
  await adultMode();
  await fireEvent.press(screen.getByTestId('delete-custom-9'));
  expect(deleteMedia).not.toHaveBeenCalled();
  jest.mocked(saveData).mockRejectedValueOnce(new Error('disk full'));
  await fireEvent.press(screen.getByTestId('delete-yes-custom-9'));
  expect(await screen.findByText('ลบไม่สำเร็จ บัตรยังอยู่')).toBeTruthy();
  expect(deleteMedia).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId('delete-custom-9'));
  await fireEvent.press(screen.getByTestId('delete-yes-custom-9'));
  expect(await screen.findByText('ลบบัตรแล้ว')).toBeTruthy();
  expect(saveData).toHaveBeenLastCalledWith(expect.objectContaining({ words: [], phrases: [] }));
  expect(jest.mocked(deleteMedia).mock.calls.map(c => c[0])).toEqual(['file:///a.jpg', 'file:///a.m4a']);
});
