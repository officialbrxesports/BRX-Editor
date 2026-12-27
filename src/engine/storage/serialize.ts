import { computeDuration } from '../clips';
import type { Layer } from '../layers';
import { loadMediaFromBlob } from '../media';
import type { MediaInfo } from '../media';
import type { Project } from '../project';
import type { SerializedLayer, SerializedMedia, SerializedProject, StoredMedia } from './types';

export function serializeProject(project: Project): { data: SerializedProject; media: StoredMedia[] } {
  const media = new Map<string, StoredMedia>();

  const layers: SerializedLayer[] = project.layers.map((layer) => {
    const { media: info, ...rest } = layer;
    if (info === null) return { ...rest, media: null };
    media.set(info.id, {
      key: `${project.id}:${info.id}`,
      projectId: project.id,
      mediaId: info.id,
      blob: info.blob,
      fileName: info.fileName,
    });
    return {
      ...rest,
      media: { mediaId: info.id, width: info.width, height: info.height, fileName: info.fileName },
    };
  });

  const data: SerializedProject = {
    version: 1,
    id: project.id,
    name: project.name,
    ratio: project.ratio,
    width: project.width,
    height: project.height,
    fps: project.fps,
    previewResolution: project.previewResolution,
    previewRenderMode: project.previewRenderMode,
    duration: project.duration,
    bookmarks: project.bookmarks,
    copyright: project.copyright,
    tag: project.tag,
    layers,
  };
  return { data, media: [...media.values()] };
}

/** Rebuilds a project (decoding its images) from stored data. */
export async function deserializeProject(
  data: SerializedProject,
  records: readonly StoredMedia[],
): Promise<Project> {
  const byId = new Map(records.map((r) => [r.mediaId, r] as const));
  const loaded = new Map<string, MediaInfo | null>();

  const getMedia = async (ref: SerializedMedia): Promise<MediaInfo | null> => {
    const cached = loaded.get(ref.mediaId);
    if (cached !== undefined) return cached;
    const record = byId.get(ref.mediaId);
    let info: MediaInfo | null = null;
    if (record) {
      try {
        info = await loadMediaFromBlob(record.blob, record.fileName, ref.mediaId);
      } catch {
        info = null;
      }
    }
    loaded.set(ref.mediaId, info);
    return info;
  };

  const layers: Layer[] = [];
  for (const layer of data.layers) {
    const { media: ref, ...rest } = layer;
    // Projects saved before the timeline have no timing.
    layers.push({
      ...rest,
      start: rest.start ?? 0,
      duration: rest.duration ?? (rest.kind === 'image' ? 5 : 10),
      stretch: rest.stretch ?? 1,
      media: ref === null ? null : await getMedia(ref),
    });
  }

  return {
    id: data.id,
    name: data.name,
    ratio: data.ratio,
    width: data.width,
    height: data.height,
    fps: data.fps,
    previewResolution: data.previewResolution,
    previewRenderMode: data.previewRenderMode,
    duration: computeDuration(layers),
    bookmarks: data.bookmarks ?? [],
    copyright: data.copyright,
    tag: data.tag,
    layers,
  };
}
