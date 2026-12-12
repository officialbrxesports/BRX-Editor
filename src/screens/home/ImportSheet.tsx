import { t } from '../../i18n';
import { useHomeStore } from '../../store/homeStore';
import { BottomSheet, SheetItem } from '../../components/BottomSheet';
import { ClapperIcon, FolderIcon } from '../../components/icons';

export function ImportSheet() {
  const closeSheet = useHomeStore((s) => s.closeSheet);

  return (
    <BottomSheet onClose={closeSheet}>
      <SheetItem
        tone="blue"
        icon={<FolderIcon />}
        label={t('loadProjectZip')}
        onClick={() => {
          // TODO(next recording): file picker + zip import.
          closeSheet();
        }}
      />
      <SheetItem
        icon={<ClapperIcon />}
        label={t('loadTemplateCode')}
        onClick={() => {
          // TODO(next recording): template code entry is not shown in the references.
          closeSheet();
        }}
      />
    </BottomSheet>
  );
}
