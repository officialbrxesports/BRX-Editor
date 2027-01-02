import { useState } from 'react';
import { t } from '../../i18n';
import { ChevronLeftIcon } from '../../components/navIcons';
import { fontFamilyOf, importFont, removeFont, useCustomFonts } from '../../engine/customFonts';
import { textOf } from '../../engine/textProps';
import { useEditorStore } from '../../store/editorStore';
import { setTextProps } from '../../store/textActions';
import { TrashIcon } from './timeline/icons';

export function CustomFontsPage({ layerId, onBack }: { layerId: string; onBack: () => void }) {
  const frac = useEditorStore((s) => s.inspectorFrac);
  const layer = useEditorStore((s) => s.project.layers.find((l) => l.id === layerId));
  const fonts = useCustomFonts((s) => s.fonts);
  const [asking, setAsking] = useState<string | null>(null);
  const selected = layer ? textOf(layer).fontId : '';

  const pick = (file: File | undefined) => {
    if (!file) return;
    importFont(file)
      .then((fontId) => setTextProps(layerId, { fontId }))
      .catch(() => window.alert(t('fontBad')));
  };

  return (
    <div className="picker" style={{ width: `${frac * 100}%` }}>
      <header className="picker__header">
        <button type="button" className="picker__back" aria-label={t('back')} onClick={onBack}>
          <ChevronLeftIcon />
        </button>
        <h2 className="picker__title">{`${t('propFont')} > ${t('fontCustom')}`}</h2>
      </header>
      <div className="fgrid">
        <label className="fcell">
          + {t('fontImport')}
          <input type="file" accept=".ttf,.otf,.woff,.woff2" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        {fonts.map((font) => (
          <div key={font.id} className={font.id === selected ? 'fcell is-on' : 'fcell'}>
            <button
              type="button"
              style={{ fontFamily: fontFamilyOf(font.id) }}
              onClick={() => setTextProps(layerId, { fontId: font.id })}
            >
              {font.id === selected ? 'âœ“ ' : ''}
              {font.name}
            </button>
            {asking === font.id ? (
              <>
                <button type="button" onClick={() => void removeFont(font.id)}>
                  {t('delete')}?
                </button>
                <button type="button" onClick={() => setAsking(null)}>âœ•</button>
              </>
            ) : (
              <button type="button" aria-label={t('delete')} onClick={() => setAsking(font.id)}>
                <TrashIcon />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
