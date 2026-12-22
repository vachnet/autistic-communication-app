import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStorage, type SavedData } from './storageCore';

const storage = createStorage(AsyncStorage, name => name);
export const loadData = storage.load;
// shortcut: browser photo/audio links die with the page, so demo cards are not saved; use IndexedDB if web becomes a real product.
export const saveData = (data: SavedData) => storage.save({ ...data, words: [] });
export type { SavedData } from './storageCore';

export const keepMedia = (uri: string, _name: string): string => uri;
export function deleteMedia(_uri?: string) {}
