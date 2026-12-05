import { useState } from 'react';

import {
  runPerformanceBenchmark,
  type PerformanceBenchmarkResult,
} from './performanceBenchmark';

export default function PerformanceBenchmarkControl() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<PerformanceBenchmarkResult | null>(null);
  const [error, setError] = useState('');

  const run = async () => {
    setRunning(true);
    setError('');
    setResult(null);
    try {
      setResult(await runPerformanceBenchmark());
    } catch (benchmarkError) {
      const message = benchmarkError instanceof Error
        ? benchmarkError.message
        : String(benchmarkError);
      setError(message);
      console.error('Performance benchmark failed', benchmarkError);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="settings-row">
      <div>
        <strong>Playback benchmark</strong>
        <span>10 seconds · synthetic 1080p source · three effects</span>
        {result && (
          <>
            <span aria-live="polite">
              {result.averageFps.toFixed(1)} fps avg · worst frame {result.worstFrameMs.toFixed(1)} ms
              {' '}· worst render {result.worstRenderMs.toFixed(1)} ms
            </span>
            <span>
              Last-frame passes: Glow {result.glowMs.toFixed(1)} ms
              {' '}· Light Streak {result.lightStreakMs.toFixed(1)} ms
              {' '}· Glow Scan {result.glowScanMs.toFixed(1)} ms
              {' '}· Total {result.effectPassMs.toFixed(1)} ms
            </span>
          </>
        )}
        {error && <span role="alert">{error}</span>}
      </div>
      <button
        type="button"
        className="primary-button"
        disabled={running}
        onClick={() => void run()}
      >
        {running ? 'Running...' : 'Run 10s benchmark'}
      </button>
    </div>
  );
}
