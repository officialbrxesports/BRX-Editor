import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/** A multiple of 3, so that the base64 pieces join up. */
const CHUNK = 3 * 1024 * 1024;

function base64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Android: writes the file to the cache and opens the share sheet. */
async function shareFile(blob: Blob, filename: string): Promise<void> {
  const file = { path: filename, directory: Directory.Cache };
  await Filesystem.writeFile({ ...file, data: await base64(blob.slice(0, CHUNK)) });
  for (let at = CHUNK; at < blob.size; at += CHUNK) {
    await Filesystem.appendFile({ ...file, data: await base64(blob.slice(at, at + CHUNK)) });
  }
  const { uri } = await Filesystem.getUri(file);
  try {
    await Share.share({ files: [uri] });
  } catch {
    // The share sheet was closed.
  }
}

/** Saves a file: share sheet on Android; download elsewhere (Electron shows its save dialog). */
export function downloadBlob(blob: Blob, filename: string): void {
  if (Capacitor.isNativePlatform()) {
    void shareFile(blob, filename).catch(() => window.alert(filename));
    return;
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
