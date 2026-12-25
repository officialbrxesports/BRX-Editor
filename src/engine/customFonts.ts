import { create } from 'zustand';

export interface CustomFont {
  id: string;
  name: string;
  data: Blob;
}

export const useCustomFonts = create<{ fonts: CustomFont[] }>(() => ({ fonts: [] }));
export const fontFamilyOf = (id: string): string => `brx-${id}`;

async function store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('brx-fonts', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('fonts', { keyPath: 'id' });
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  return db.transaction('fonts', mode).objectStore('fonts');
}

function done<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function register(font: CustomFont): Promise<void> {
  const face = new FontFace(fontFamilyOf(font.id), await font.data.arrayBuffer());
  await face.load();
  document.fonts.add(face);
}

export async function loadCustomFonts(): Promise<void> {
  const fonts = (await done((await store('readonly')).getAll())) as CustomFont[];
  await Promise.allSettled(fonts.map(register));
  useCustomFonts.setState({ fonts });
}

/** Rejects if the file is not a usable font. */
export async function importFont(file: File): Promise<string> {
  const font: CustomFont = { id: `f${Date.now().toString(36)}`, name: file.name, data: file };
  await register(font);
  await done((await store('readwrite')).put(font));
  useCustomFonts.setState((s) => ({ fonts: [...s.fonts, font] }));
  return font.id;
}

export async function removeFont(id: string): Promise<void> {
  await done((await store('readwrite')).delete(id));
  useCustomFonts.setState((s) => ({ fonts: s.fonts.filter((f) => f.id !== id) }));
}
