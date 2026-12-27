import { ShapePageHost } from './shapePages';
import type { BeatEffect } from '../../engine/beatEffects';
import { useBeats } from '../../store/beatStore';
import { useBackHandler } from '../../platform/useBackHandler';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { setTextProps } from '../../store/textActions';
import { CustomFontsPage } from './CustomFontsPage';
import { PickerPage } from './PickerPage';
import { textPage } from './textPages';
import type { PageKey } from './textPages';

function TextOnlyPages({ layerId, page }: { layerId: string; page: PageKey | 'fontCustom' }) {
  const open = (next: string | null) =>
    useInspectorUi.getState().setTextPage(next === null ? null : { layerId, page: next });
  const fontSub = page === 'fontEnglish' || page === 'fontChinese' || page === 'fontCustom';
  const back = () => open(fontSub ? 'fontId' : null);
  useBackHandler(() => {
    back();
    return true;
  });
  if (page === 'fontCustom') return <CustomFontsPage layerId={layerId} onBack={back} />;

  const { title, options, note } = textPage(page, layerId);
  return (
    <PickerPage
      title={title}
      note={note}
      options={options}
      onBack={back}
      onSelect={(id) => {
        if (page === 'fontId') {
          open(id);
          return;
        }
        if (page === 'beatEffect') useBeats.setState({ effect: id as BeatEffect });
        else if (page === 'beatTarget') useBeats.setState({ target: id });
        else if (fontSub) setTextProps(layerId, { fontId: id });
        else if (page === 'textureId') setTextProps(layerId, { textureId: id === 'self' ? null : id });
        else setTextProps(layerId, { [page]: id });
        open(null);
      }}
    />
  );
}

export function TextPageHost({ layerId, page }: { layerId: string; page: string }) {
  if (page.startsWith('shape')) return <ShapePageHost layerId={layerId} page={page} />;
  return <TextOnlyPages layerId={layerId} page={page as PageKey | 'fontCustom'} />;
}
