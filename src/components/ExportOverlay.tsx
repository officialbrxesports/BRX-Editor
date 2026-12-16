import './export.css';
import { t } from '../i18n';
import type { TKey } from '../i18n';
import { useBackHandler } from '../platform/useBackHandler';
import { useExportStore } from '../store/exportStore';
import type { ExportState } from '../store/exportStore';

const TITLE_KEYS: Record<ExportState, TKey> = {
  running: 'exportingVideo',
  done: 'exportFinished',
  error: 'exportFailed',
  unsupported: 'exportUnsupported',
};

function ExportDialog() {
  const job = useExportStore((s) => s.job);
  const close = useExportStore((s) => s.close);

  // Back / Esc cancels a running export, or closes the result.
  useBackHandler(() => {
    const current = useExportStore.getState().job;
    if (current === null) return false;
    if (current.state === 'running') current.controller.abort();
    close();
    return true;
  });

  if (job === null) return null;
  const running = job.state === 'running';
  const percent = Math.round(job.progress * 100);

  return (
    <div className="xoverlay" role="alertdialog" aria-modal="true">
      <div className="xdialog">
        <h2 className="xdialog__title">{t(TITLE_KEYS[job.state])}</h2>
        {running ? (
          <>
            <div className="xbar">
              <div className="xbar__fill" style={{ width: `${percent}%` }} />
            </div>
            <p className="xdialog__pct">{percent}%</p>
            <button
              type="button"
              className="xdialog__btn"
              onClick={() => {
                job.controller.abort();
                close();
              }}
            >
              {t('cancel')}
            </button>
          </>
        ) : (
          <button type="button" className="xdialog__btn xdialog__btn--ok" onClick={close}>
            {t('ok')}
          </button>
        )}
      </div>
    </div>
  );
}

/** Progress / result dialog of "Export Video" (visible on every screen). */
export function ExportOverlay() {
  const active = useExportStore((s) => s.job !== null);
  return active ? <ExportDialog /> : null;
}
