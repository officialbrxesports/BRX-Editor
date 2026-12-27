import { loadFonts } from '../textLayout';
import { prepareFrames } from '../videoFrames';
import { createId } from '../ids';
import { renderProject } from '../render';
import type { Project } from '../project';
import { createZip, readZip } from '../zip';
import {
  deleteProjectRecords,
  getAllProjects,
  getMediaForProject,
  getProject,
  putProject,
} from './db';
import { deserializeProject, serializeProject } from './serialize';
import type { ProjectSummary, SerializedProject, StoredMedia } from './types';

/** JSON of the last saved version of each project (to skip saving when nothing changed). */
const savedJson = new Map<string, string>();

const THUMBNAIL_SIDE = 256;

async function makeThumbnail(project: Project): Promise<Blob | null> {
  const scale = THUMBNAIL_SIDE / Math.max(project.width, project.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(project.width * scale));
  canvas.height = Math.max(1, Math.round(project.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  await loadFonts();
  await prepareFrames(project.layers, 0);
  renderProject(ctx, project.layers, {
    width: project.width,
    height: project.height,
    scale: canvas.width / project.width,
    selectedId: null,
    mode: 'full',
    time: 0,
  });
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.8));
}

function totalBytes(json: string, media: readonly StoredMedia[]): number {
  return json.length + media.reduce((sum, m) => sum + m.blob.size, 0);
}

/**
 * Saves the project. Returns false when nothing was written: nothing changed, or it is a
 * brand-new project with no layers yet.
 */
export async function saveProject(project: Project): Promise<boolean> {
  const { data, media } = serializeProject(project);
  const json = JSON.stringify(data);
  const known = savedJson.get(project.id);
  if (known === json) return false;
  if (known === undefined && project.layers.length === 0) return false;

  const thumbnail = await makeThumbnail(project);
  await putProject(
    {
      id: project.id,
      name: project.name,
      modified: Date.now(),
      sizeBytes: totalBytes(json, media),
      thumbnail,
      data,
    },
    media,
  );
  savedJson.set(project.id, json);
  return true;
}

export async function loadProject(id: string): Promise<Project | null> {
  const record = await getProject(id);
  if (!record) return null;
  const project = await deserializeProject(record.data, await getMediaForProject(id));
  savedJson.set(id, JSON.stringify(serializeProject(project).data));
  return project;
}

export async function listProjects(): Promise<ProjectSummary[]> {
  const records = await getAllProjects();
  return records.map((r) => ({
    id: r.id,
    name: r.name,
    modified: r.modified,
    sizeBytes: r.sizeBytes,
    thumbnail: r.thumbnail,
    author: r.data.copyright?.author,
    tag: r.data.tag,
  }));
}

export async function deleteProject(id: string): Promise<void> {
  await deleteProjectRecords(id);
  savedJson.delete(id);
}

/** Assumption: the copy keeps the same name. Returns the new id. */
export async function duplicateProject(id: string): Promise<string | null> {
  const record = await getProject(id);
  if (!record) return null;
  const newId = createId();
  const media = (await getMediaForProject(id)).map((m) => ({
    ...m,
    key: `${newId}:${m.mediaId}`,
    projectId: newId,
  }));
  await putProject(
    { ...record, id: newId, modified: Date.now(), data: { ...record.data, id: newId } },
    media,
  );
  return newId;
}

export async function renameProject(id: string, name: string): Promise<void> {
  const record = await getProject(id);
  if (!record) return;
  await putProject({ ...record, name, data: { ...record.data, name } }, []);
}

function safeName(name: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|]/g, '_').trim();
  return cleaned === '' ? 'Untitled' : cleaned;
}

export function projectFileName(name: string, extension: string): string {
  return `${safeName(name)}.${extension}`;
}

interface ProjectFile {
  app: 'brx-editor';
  kind: 'project';
  project: SerializedProject;
}

/** Writes a project and its media into a ZIP (project.json + media/<id>). */
export async function exportProjectZip(id: string): Promise<{ blob: Blob; name: string } | null> {
  const record = await getProject(id);
  if (!record) return null;
  const media = await getMediaForProject(id);

  const file: ProjectFile = { app: 'brx-editor', kind: 'project', project: record.data };
  const entries = [{ name: 'project.json', data: new TextEncoder().encode(JSON.stringify(file)) }];
  for (const item of media) {
    entries.push({ name: `media/${item.mediaId}`, data: new Uint8Array(await item.blob.arrayBuffer()) });
  }
  return { blob: createZip(entries), name: record.name };
}

function parseProjectFile(raw: unknown): SerializedProject {
  if (typeof raw !== 'object' || raw === null) throw new Error('Not a project file');
  const file = raw as Partial<ProjectFile>;
  const project = file.project;
  if (file.app !== 'brx-editor' || file.kind !== 'project' || !project) {
    throw new Error('Not a BRX Editor project');
  }
  if (project.version !== 1 || !Array.isArray(project.layers)) throw new Error('Unsupported project');
  return project;
}

/** Imports a project ZIP as a new project. Returns its id; throws if the file is not valid. */
export async function importProjectZip(file: File): Promise<string> {
  const entries = await readZip(await file.arrayBuffer());
  const jsonEntry = entries.find((e) => e.name === 'project.json');
  if (!jsonEntry) throw new Error('project.json missing');
  const data = parseProjectFile(JSON.parse(new TextDecoder().decode(jsonEntry.data)) as unknown);

  const newId = createId();
  const media: StoredMedia[] = [];
  for (const layer of data.layers) {
    const ref = layer.media;
    if (ref === null || media.some((m) => m.mediaId === ref.mediaId)) continue;
    const entry = entries.find((e) => e.name === `media/${ref.mediaId}`);
    if (!entry) continue;
    media.push({
      key: `${newId}:${ref.mediaId}`,
      projectId: newId,
      mediaId: ref.mediaId,
      blob: new Blob([entry.data as BlobPart]),
      fileName: ref.fileName,
    });
  }

  const imported: SerializedProject = { ...data, id: newId };
  await putProject(
    {
      id: newId,
      name: data.name,
      modified: Date.now(),
      sizeBytes: totalBytes(JSON.stringify(imported), media),
      thumbnail: null,
      data: imported,
    },
    media,
  );

  // Draw the thumbnail from the freshly stored project.
  const project = await loadProject(newId);
  const record = await getProject(newId);
  if (project && record) {
    await putProject({ ...record, thumbnail: await makeThumbnail(project) }, []);
  }
  return newId;
}

/** Changes project fields from Home, without opening the editor. */
export async function updateProjectData(
  id: string,
  patch: Partial<Pick<SerializedProject, 'copyright' | 'tag'>>,
): Promise<void> {
  const record = await getProject(id);
  if (!record) return;
  await putProject({ ...record, data: { ...record.data, ...patch } }, []);
  savedJson.delete(id);
}

export async function refreshThumbnail(id: string): Promise<void> {
  const project = await loadProject(id);
  const record = await getProject(id);
  if (project && record) await putProject({ ...record, thumbnail: await makeThumbnail(project) }, []);
}
