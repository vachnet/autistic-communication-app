import { STAGES, type Word } from './domain.ts';

/** One JSON object per line, so a phone never holds every photo in memory at once. */
export interface BackupCard { id: string; stage: Word['stage']; label: string; image: string; audio: string; audioType: string }
const APP = 'communicate-together-cards';
const AUDIO_TYPES = ['m4a', 'mp4', 'aac', '3gp', 'caf', 'wav', 'mp3', 'webm'];

export const backupHeader = (cards: number) => `${JSON.stringify({ app: APP, version: 1, cards })}\n`;
export function backupLine(word: Word, image: string, audio: string) {
  const card: BackupCard = { id: word.id, stage: word.stage, label: word.label, image, audio, audioType: word.audioUri!.split('.').pop()!.toLowerCase() };
  return `${JSON.stringify(card)}\n`;
}
/** The file comes from outside the app: every field that becomes a filename or a card is checked. */
function parseCard(line: string): BackupCard {
  const c = JSON.parse(line) as BackupCard | null;
  if (!c || typeof c.id !== 'string' || !/^custom-[a-zA-Z0-9_-]{1,64}$/.test(c.id) || !STAGES.includes(c.stage) || typeof c.label !== 'string' ||
    typeof c.image !== 'string' || !c.image || typeof c.audio !== 'string' || !c.audio || !AUDIO_TYPES.includes(c.audioType)) throw new Error('Invalid backup card');
  return c;
}

/** Restores only the cards this device does not have. All or nothing: a damaged file leaves no media behind. */
export async function readBackup(read: () => Promise<Uint8Array>, known: readonly string[], io: {
  keep(name: string, base64: string): Promise<string>; drop(uri: string): void;
}): Promise<Word[]> {
  const seen = new Set(known);
  const words: Word[] = [];
  const kept: string[] = [];
  const decoder = new TextDecoder();
  let expected = -1;
  let found = 0;
  let text = '';
  const keep = async (name: string, data: string) => { const uri = await io.keep(name, data); kept.push(uri); return uri; };
  const onLine = async (line: string) => {
    if (expected < 0) {
      const header = JSON.parse(line) as { app?: unknown; version?: unknown; cards?: unknown } | null;
      if (header?.app !== APP || header.version !== 1 || !Number.isSafeInteger(header.cards)) throw new Error('Not a card backup');
      expected = header.cards as number;
      return;
    }
    const card = parseCard(line);
    found++;
    if (seen.has(card.id)) return;
    seen.add(card.id);
    words.push({ id: card.id, stage: card.stage, label: card.label, emoji: '📷',
      imageUri: await keep(`${card.id}.jpg`, card.image), audioUri: await keep(`${card.id}.${card.audioType}`, card.audio) });
  };
  try {
    for (let bytes = await read(); bytes.length; bytes = await read()) {
      text += decoder.decode(bytes, { stream: true });
      // A real header is short: stop early instead of loading a wrongly picked video.
      if (expected < 0 && text.length > 200 && !text.slice(0, 200).includes('\n')) throw new Error('Not a card backup');
      for (let end = text.indexOf('\n'); end >= 0; end = text.indexOf('\n')) {
        const line = text.slice(0, end);
        text = text.slice(end + 1);
        await onLine(line);
      }
    }
    if (text || found !== expected) throw new Error('Incomplete backup');
    return words;
  } catch (error) { kept.forEach(io.drop); throw error; }
}
