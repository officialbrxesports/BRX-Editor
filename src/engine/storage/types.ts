import type { Layer } from '../layers';
import type { Project } from '../project';

export interface SerializedMedia {
  mediaId: string;
  width: number;
  height: number;
  fileName: string;
}

export type SerializedLayer = Omit<Layer, 'media'> & { media: SerializedMedia | null };

export type SerializedProject = Omit<Project, 'layers'> & {
  version: 1;
  layers: SerializedLayer[];
};

export interface StoredMedia {
  /** `${projectId}:${mediaId}` */
  key: string;
  projectId: string;
  mediaId: string;
  blob: Blob;
  fileName: string;
}

export interface StoredProject {
  id: string;
  name: string;
  modified: number;
  sizeBytes: number;
  thumbnail: Blob | null;
  data: SerializedProject;
}

export interface ProjectSummary {
  author?: string;
  tag?: string;
  id: string;
  name: string;
  modified: number;
  sizeBytes: number;
  thumbnail: Blob | null;
}
