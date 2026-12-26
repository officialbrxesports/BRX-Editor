import { useEffect } from 'react';
import { audioContext } from '../../engine/audioContext';
import { startMix } from '../../engine/audioEngine';
import { setVideoPlaying } from '../../engine/videoFrames';
import { useEditorStore } from '../../store/editorStore';
import { useTimeStore } from '../../store/timeStore';

/** Plays the sound of the clips while the timeline is playing (scrubbing is silent). */
export function usePlaybackSound(): void {
  const playing = useTimeStore((s) => s.playing);
  const layers = useEditorStore((s) => s.project.layers);

  useEffect(() => {
    if (!playing) return;
    setVideoPlaying(true);
    const mix = startMix(layers, useTimeStore.getState().time, audioContext().destination);
    const off = useTimeStore.subscribe((s) => mix.update(s.time));
    return () => {
      off();
      mix.stop();
      setVideoPlaying(false);
    };
  }, [playing, layers]);
}
