import '../settings/settings.css';
import { useEffect, useState } from 'react';
import { t } from '../../i18n';
import { LineDialog } from '../../components/LineDialog';
import { listAssets, replaceAsset, ACCEPT } from '../../engine/storage/assets';
import type { Asset } from '../../engine/storage/assets';
import { refreshThumbnail, updateProjectData } from '../../engine/storage/projectStore';
import { pickFile } from '../../platform/filePicker';
import { useBackHandler } from '../../platform/useBackHandler';
import { useHomeStore } from '../../store/homeStore';
import { useLibraryStore } from '../../store/libraryStore';

function ConfirmDelete() {
  const target = useLibraryStore((s) => s.deleting);
  const close = () => useLibraryStore.setState({ deleting: null });
  useBackHandler(() => {
    close();
    return true;
  });
  if (!target) return null;
  return (
    <div className="dialog-backdrop" onClick={close}>
      <div className="dialog" role="alertdialog" onClick={(e) => e.stopPropagation()}>
        <h2 className="dialog__title">{t('delete')}</h2>
        <p>{t('deleteAsk')}</p>
        <div className="dialog__buttons">
          <button type="button" className="dialog__btn dialog__btn--cancel" onClick={close}>
            {t('cancel')}
          </button>
          <button
            type="button"
            className="dialog__btn dialog__btn--confirm"
            onClick={() => {
              useLibraryStore.getState().removeMany(target.tab, target.ids);
              useHomeStore.getState().cancelManage();
              close();
            }}
          >
            {t('confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}

function CopyrightDialog({ id }: { id: string }) {
  const item = useLibraryStore((s) => s.projects.find((p) => p.id === id));
  const [values, setValues] = useState({ author: item?.author ?? '', info: '' });
  const [field, setField] = useState<'author' | 'info' | null>(null);
  const [help, setHelp] = useState(false);
  const close = () => useLibraryStore.setState({ copyrightId: null });
  useBackHandler(() => {
    close();
    return true;
  });
  useEffect(() => {
    void import('../../engine/storage/db').then(async ({ getProject }) => {
      const saved = (await getProject(id))?.data.copyright;
      if (saved) setValues(saved);
    });
  }, [id]);

  const save = async () => {
    await updateProjectData(id, { copyright: values });
    await useLibraryStore.getState().refresh();
    close();
  };

  return (
    <div className="dialog-backdrop" onClick={close}>
      <div className="dialog crd" role="dialog" onClick={(e) => e.stopPropagation()}>
        <h2 className="dialog__title">
          {t('copyrightTitle')}
          <button type="button" aria-label="?" onClick={() => setHelp(!help)}>?</button>
        </h2>
        {help ? <p>{t('copyrightHelp')}</p> : null}
        {(['author', 'info'] as const).map((key) => (
          <div className="crd__row" key={key}>
            <span>{t(key === 'author' ? 'copyrightAuthor' : 'copyrightInfo')}</span>
            <button type="button" onClick={() => setField(key)}>
              {values[key] || t('tapToEdit')}
            </button>
          </div>
        ))}
        <button type="button" className="crd__ok" onClick={() => void save()}>OK</button>
      </div>
      {field ? (
        <div onClick={(e) => e.stopPropagation()}>
          <LineDialog
            initial={values[field]}
            onOk={(text) => {
              setValues({ ...values, [field]: text });
              setField(null);
            }}
            onClose={() => setField(null)}
          />
        </div>
      ) : null}
    </div>
  );
}

function AssetsPage({ id }: { id: string }) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<{ id: string; percent: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const close = () => useLibraryStore.setState({ assetsId: null });
  useBackHandler(() => {
    close();
    return true;
  });
  useEffect(() => {
    let made: string[] = [];
    void listAssets(id).then((list) => {
      const images = list.filter((a) => a.kind === 'image');
      made = images.map((a) => URL.createObjectURL(a.blob));
      setUrls(Object.fromEntries(images.map((a, i) => [a.id, made[i]])));
      setAssets(list);
    });
    return () => made.forEach((url) => URL.revokeObjectURL(url));
  }, [id, version]);

  const replace = async (asset: Asset) => {
    const file = await pickFile(ACCEPT[asset.kind]);
    if (!file) return;
    setFailed(false);
    setBusy({ id: asset.id, percent: 0 });
    try {
      await replaceAsset(id, asset, file, (percent) => setBusy({ id: asset.id, percent }));
      await refreshThumbnail(id);
      await useLibraryStore.getState().refresh();
      setVersion((v) => v + 1);
    } catch {
      setFailed(true);
    }
    setBusy(null);
  };

  return (
    <div className="assets">
      <header>
        <button type="button" aria-label={t('back')} onClick={close}>‹</button>
        <h2>{t('replaceAssets')}</h2>
      </header>
      {failed ? <p>{t('importFailed')}</p> : null}
      {assets.map((a) => (
        <button type="button" key={a.id} disabled={busy !== null} onClick={() => void replace(a)}>
          {urls[a.id] ? <img src={urls[a.id]} alt="" /> : <i>{a.kind === 'video' ? '🎬' : a.kind === 'audio' ? '🔊' : 'Aa'}</i>}
          <span>{a.name}</span>
          <small>
            {busy?.id === a.id ? `Loading ${busy.percent}%` : `${a.kind} · ${(a.size / 1048576).toFixed(2)}M`}
          </small>
        </button>
      ))}
    </div>
  );
}

export function HomeDialogs() {
  const deleting = useLibraryStore((s) => s.deleting);
  const tagging = useLibraryStore((s) => s.tagging);
  const copyrightId = useLibraryStore((s) => s.copyrightId);
  const assetsId = useLibraryStore((s) => s.assetsId);
  const projects = useLibraryStore((s) => s.projects);

  const applyTag = async (tag: string) => {
    for (const id of tagging ?? []) await updateProjectData(id, { tag: tag || undefined });
    useLibraryStore.setState({ tagging: null });
    useHomeStore.getState().cancelManage();
    await useLibraryStore.getState().refresh();
  };

  return (
    <>
      {deleting ? <ConfirmDelete /> : null}
      {tagging ? (
        <LineDialog
          initial={projects.find((p) => p.id === tagging[0])?.tag ?? ''}
          onOk={(tag) => void applyTag(tag)}
          onClose={() => useLibraryStore.setState({ tagging: null })}
        />
      ) : null}
      {copyrightId ? <CopyrightDialog id={copyrightId} /> : null}
      {assetsId ? <AssetsPage id={assetsId} /> : null}
    </>
  );
}
