import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { backupHeader, backupLine, readBackup } from './backupCore';
import type { Word } from './domain';
import { deleteMedia } from './storage';

const cancelled = (error: unknown) => /cancel/i.test(String((error as { code?: string })?.code) + String(error));

/** Saves the cards into a folder the parent picks. Returns how many were saved, or undefined if the parent cancelled. */
export async function backupCards(words: Word[]): Promise<number | undefined> {
  const ready = words.filter(w => new File(w.imageUri!).exists && new File(w.audioUri!).exists);
  let folder: Directory;
  try { folder = await Directory.pickDirectoryAsync(); } catch (error) { if (cancelled(error)) return undefined; throw error; }
  const stamp = new Date().toISOString().slice(0, 19).replace(/\D/g, '-');
  const file = folder.createFile(`communicate-together-${stamp}.cards`, 'application/octet-stream');
  try {
    await file.write(backupHeader(ready.length));
    for (const word of ready) {
      await file.write(backupLine(word, await new File(word.imageUri!).base64(), await new File(word.audioUri!).base64()), { append: true });
    }
  } catch (error) { try { file.delete(); } catch { /* Best effort cleanup. */ } throw error; }
  return ready.length;
}

/** Copies the missing cards from a backup file into the app; `save` must store them. Returns how many were added. */
export async function restoreCards(known: readonly string[], save: (words: Word[]) => Promise<void>): Promise<number | undefined> {
  const picked = await File.pickFileAsync();
  if (picked.canceled) return undefined;
  const handle = picked.result.open(FileMode.ReadOnly);
  let words: Word[];
  try {
    words = await readBackup(() => handle.readBytes(1 << 20), known, {
      keep: async (name, base64) => { const file = new File(Paths.document, name); await file.write(base64, { encoding: 'base64' }); return file.uri; },
      drop: deleteMedia,
    });
  } finally { handle.close(); }
  try { if (words.length) await save(words); }
  catch (error) { words.forEach(w => { deleteMedia(w.imageUri); deleteMedia(w.audioUri); }); throw error; }
  return words.length;
}
