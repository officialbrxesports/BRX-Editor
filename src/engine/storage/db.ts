import type { StoredMedia, StoredProject } from './types';

const DB_NAME = 'brx-editor';
const DB_VERSION = 1;
const PROJECTS = 'projects';
const MEDIA = 'media';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise === null) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore(PROJECTS, { keyPath: 'id' });
        const media = db.createObjectStore(MEDIA, { keyPath: 'key' });
        media.createIndex('projectId', 'projectId');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return dbPromise;
}

function finished(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function answer<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function putProject(record: StoredProject, media: readonly StoredMedia[]): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([PROJECTS, MEDIA], 'readwrite');
  const done = finished(tx);
  tx.objectStore(PROJECTS).put(record);
  const mediaStore = tx.objectStore(MEDIA);
  for (const item of media) mediaStore.put(item);
  await done;
}

export async function getProject(id: string): Promise<StoredProject | null> {
  const db = await openDb();
  const record = (await answer(db.transaction(PROJECTS).objectStore(PROJECTS).get(id))) as
    | StoredProject
    | undefined;
  return record ?? null;
}

export async function getAllProjects(): Promise<StoredProject[]> {
  const db = await openDb();
  return (await answer(db.transaction(PROJECTS).objectStore(PROJECTS).getAll())) as StoredProject[];
}

export async function getMediaForProject(projectId: string): Promise<StoredMedia[]> {
  const db = await openDb();
  const index = db.transaction(MEDIA).objectStore(MEDIA).index('projectId');
  return (await answer(index.getAll(projectId))) as StoredMedia[];
}

export async function deleteProjectRecords(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([PROJECTS, MEDIA], 'readwrite');
  const done = finished(tx);
  tx.objectStore(PROJECTS).delete(id);
  const mediaStore = tx.objectStore(MEDIA);
  const keys = mediaStore.index('projectId').getAllKeys(id);
  keys.onsuccess = () => {
    for (const key of keys.result) mediaStore.delete(key);
  };
  await done;
}
