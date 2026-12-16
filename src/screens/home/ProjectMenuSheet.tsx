import { t } from '../../i18n';
import { useHomeStore } from '../../store/homeStore';
import { useLibraryStore } from '../../store/libraryStore';
import { exportStoredVideo, exportStoredZip } from '../../store/exportActions';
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
  const startRename = useLibraryStore((s) => s.startRename);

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
          closeSheet();
          void exportStoredVideo(id);
        }}
      />
      <SheetItem
        icon={<ZipIcon />}
        label={t('exportProject')}
        onClick={() => {
          closeSheet();
          void exportStoredZip(id);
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
          closeSheet();
          startRename(id);
        }}
      />
    </BottomSheet>
  );
}
