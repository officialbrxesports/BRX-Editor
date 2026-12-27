import { loadFonts } from '../textLayout';
import { importFont, useCustomFonts } from '../customFonts';
import { createId } from '../ids';
import { loadMediaFromBlob } from '../media';
import { getMediaForProject, getProject, putProject } from './db';
import type { SerializedLayer } from './types';

export interface Asset {
  /** Media id, or the custom font id. */
  id: string;
  name: string;
  kind: 'image' | 'video' | 'audio' | 'font';
  size: number;
  blob: Blob;
}

export const ACCEPT: Record<Asset['kind'], string> = {
  image: 'image/*',
  video: 'video/*',
  audio: '.mp3,.wav,.m4a,.aac,.ogg,.flac,audio/*',
  font: '.ttf,.otf,.woff,.woff2',
};

const kindOf = (layer: SerializedLayer): Asset['kind'] =>
  layer.kind === 'video' || layer.kind === 'audio' ? layer.kind : 'image';

export async function listAssets(projectId: string): Promise<Asset[]> {
  await loadFonts();
  const record = await getProject(projectId);
  if (!record) return [];
  const out: Asset[] = [];
  for (const item of await getMediaForProject(projectId)) {
    const layer = record.data.layers.find((l) => l.media?.mediaId === item.mediaId);
    if (!layer) continue;
    out.push({ id: item.mediaId, name: item.fileName, kind: kindOf(layer), size: item.blob.size, blob: item.blob });
  }
  for (const font of useCustomFonts.getState().fonts) {
    if (record.data.layers.some((l) => l.textProps?.fontId === font.id)) {
      out.push({ id: font.id, name: font.name, kind: 'font', size: font.data.size, blob: font.data });
    }
  }
  return out;
}

/** Puts `file` in place of the asset and updates every layer that uses it. */
export async function replaceAsset(
  projectId: string,
  asset: Asset,
  file: File,
  onProgress: (percent: number) => void,
): Promise<void> {
  const record = await getProject(projectId);
  if (!record) return;
  let layers = record.data.layers;

  if (asset.kind === 'font') {
    // Fonts are shared by all projects, so the old one stays installed.
    const fontId = await importFont(file);
    layers = layers.map((l) =>
      l.textProps?.fontId === asset.id ? { ...l, textProps: { ...l.textProps, fontId } } : l,
    );
    await putProject({ ...record, modified: Date.now(), data: { ...record.data, layers } }, []);
    return;
  }

  const media = await loadMediaFromBlob(file, file.name, createId(), onProgress);
  if ((media.kind ?? 'image') !== asset.kind) throw new Error('Different kind of file');
  layers = layers.map((l) => {
    if (l.media?.mediaId !== asset.id) return l;
    const next = {
      ...l,
      media: { mediaId: asset.id, width: media.width, height: media.height, fileName: file.name },
    };
    if (media.duration === undefined) return next;
    const trimIn = (l.av?.trimIn ?? 0) < media.duration ? (l.av?.trimIn ?? 0) : 0;
    const duration = Math.min(l.duration, (media.duration - trimIn) * l.stretch);
    return { ...next, beats: undefined, duration, av: { ...l.av, trimIn } };
  });
  // Writing under the same key removes the old file.
  await putProject(
    {
      ...record,
      modified: Date.now(),
      sizeBytes: record.sizeBytes - asset.size + file.size,
      data: { ...record.data, layers },
    },
    [{ key: `${projectId}:${asset.id}`, projectId, mediaId: asset.id, blob: file, fileName: file.name }],
  );
}
