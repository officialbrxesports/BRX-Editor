let frameDisplay = false;

export function setFrameDisplay(value: boolean): void {
  frameDisplay = value;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Formats seconds as H:MM:SS:FF, frames counted from the project FPS. */
export function formatTimecode(seconds: number, fps: number): string {
  const base = Math.max(1, Math.round(fps));
  const totalFrames = Math.floor(seconds * fps + 1e-6);
  if (frameDisplay) return String(totalFrames);
  const frames = totalFrames % base;
  const totalSeconds = Math.floor(totalFrames / base);
  const sec = totalSeconds % 60;
  const min = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  return `${hours}:${pad2(min)}:${pad2(sec)}:${pad2(frames)}`;
}
