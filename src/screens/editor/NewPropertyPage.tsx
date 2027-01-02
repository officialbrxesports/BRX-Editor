import { useState } from 'react';
import { t } from '../../i18n';
import { EFFECT_DEFS, defOf } from '../../engine/fxCatalog';
import { useBackHandler } from '../../platform/useBackHandler';
import { addEffect, useNewProperty } from '../../store/fxStore';
import { showToast } from '../../store/toastStore';

const CATEGORIES = [
  ['recent', 'npRecent'],
  ['effect', 'npEffect'],
  ['store', 'npStore'],
  ['fill', 'secFill'],
  ['mask', 'npMask'],
  ['anim', 'npAnim'],
  ['cc', 'npCc'],
  ['ai', 'npAi'],
] as const;

// TODO: none of these exists yet.
const AI = ['Remove Background', 'Auto Captions', 'Upscale'];

export function NewPropertyPage({ page }: { page: string }) {
  const recent = useNewProperty((s) => s.recent);
  const [query, setQuery] = useState<string | null>(null);
  const back = () => {
    if (query !== null) setQuery(null);
    else useNewProperty.setState({ page: page === 'root' ? null : 'root' });
  };
  useBackHandler(() => {
    back();
    return true;
  });

  const category = CATEGORIES.find((c) => c[0] === page);
  const found = query
    ? EFFECT_DEFS.filter((d) => d.name.toLowerCase().includes(query.toLowerCase()))
    : page === 'recent'
      ? recent.flatMap((type) => defOf(type) ?? [])
      : EFFECT_DEFS.filter((d) => d.category === page);

  return (
    <div className="np">
      <header>
        <button type="button" aria-label={t('back')} onClick={back}>â€¹</button>
        {query === null ? (
          <h2>{category ? t(category[1]) : t('npTitle')}</h2>
        ) : (
          <input value={query} autoFocus onChange={(e) => setQuery(e.target.value)} />
        )}
        <button type="button" aria-label={t('npSearch')} onClick={() => setQuery(query === null ? '' : null)}>ðŸ”</button>
      </header>
      {!query && page === 'root' ? (
        <div className="np__grid">
          {CATEGORIES.map(([id, label]) => (
            <button type="button" key={id} onClick={() => useNewProperty.setState({ page: id })}>
              {id === 'store' ? <i className="np__dot" /> : null}
              <span>{t(label)}</span>
              <b>&gt;</b>
            </button>
          ))}
        </div>
      ) : (
        <div className="np__grid">
          {!query && page === 'store' ? <p>{t('npStoreSoon')}</p> : null}
          {!query && page === 'ai'
            ? AI.map((name) => (
                <button type="button" key={name} onClick={() => showToast(t('npNotYet'))}>
                  <span>{name}</span>
                </button>
              ))
            : found.map((d) => (
                <button type="button" key={d.type} onClick={() => addEffect(d.type)}>
                  <span>{d.name}</span>
                </button>
              ))}
        </div>
      )}
    </div>
  );
}