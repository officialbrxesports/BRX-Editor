import { t } from '../../i18n';
import { useHomeStore } from '../../store/homeStore';
import { useLibraryStore } from '../../store/libraryStore';
import { BottomSheet, SheetItem } from '../../components/BottomSheet';
import {
  CopyrightIcon,
  DuplicateIcon,
  ExportIcon,
  PencilIcon,
  ReplaceIcon,
  TrashIcon,
  ZipIcon,
} from '../../components/icons';

interface ProjectMenuSheetProps {
  id: string;
}

export function ProjectMenuSheet({ id }: ProjectMenuSheetProps) {
  const closeSheet = useHomeStore((s) => s.closeSheet);
  const removeMany = useLibraryStore((s) => s.removeMany);
  const duplicate = useLibraryStore((s) => s.duplicate);

  return (
    <BottomSheet onClose={closeSheet}>
      <SheetItem
        icon={<CopyrightIcon />}
        label={t('addCopyright')}
        onClick={() => {
          // TODO(next recording): copyright dialog.
          closeSheet();
        }}
      />
      <SheetItem
        icon={<ExportIcon />}
        label={t('exportVideo')}
        onClick={() => {
          // TODO(next recording): video export.
          closeSheet();
        }}
      />
      <SheetItem
        icon={<ZipIcon />}
        label={t('exportProject')}
        onClick={() => {
          // TODO(next recording): zip export.
          closeSheet();
        }}
      />
      <SheetItem
        icon={<ReplaceIcon />}
        label={t('replaceAssets')}
        onClick={() => {
          // TODO(next recording): replace assets.
          closeSheet();
        }}
      />
      <SheetItem
        icon={<TrashIcon />}
        label={t('delete')}
        onClick={() => {
          // TODO(next recording): confirm dialog is not shown in the references.
          removeMany('projects', [id]);
          closeSheet();
        }}
      />
      <SheetItem
        icon={<DuplicateIcon />}
        label={t('duplicate')}
        onClick={() => {
          duplicate(id);
          closeSheet();
        }}
      />
      <SheetItem
        icon={<PencilIcon />}
        label={t('rename')}
        onClick={() => {
          // TODO(next recording): rename dialog is not shown in the references.
          closeSheet();
        }}
      />
    </BottomSheet>
  );
}
