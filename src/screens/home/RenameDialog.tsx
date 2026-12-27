import '../settings/settings.css';
import { LineDialog } from '../../components/LineDialog';
import { useLibraryStore } from '../../store/libraryStore';

export function RenameDialog() {
  const renaming = useLibraryStore((s) => s.renaming);
  const cancel = useLibraryStore((s) => s.cancelRename);
  const confirm = useLibraryStore((s) => s.confirmRename);
  if (renaming === null) return null;
  return <LineDialog key={renaming.id} initial={renaming.name} onOk={confirm} onClose={cancel} />;
}
