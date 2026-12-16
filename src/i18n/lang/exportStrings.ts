import type { LanguageId } from '../index';

// Editor E8 strings (export and project loading). Missing entries fall back to English.
export const exportEn = {
  exportingVideo: 'Exporting video...',
  exportFinished: 'Export finished',
  exportFailed: 'Export failed',
  exportUnsupported: 'Video export is not supported here',
  projectImportFailed: 'Could not load this project',
} as const;

export type ExportKey = keyof typeof exportEn;

export const exportStrings: Record<LanguageId, Partial<Record<ExportKey, string>>> = {
  en: {},
  zh: {
    exportingVideo: '正在导出视频...',
    exportFinished: '导出完成',
    exportFailed: '导出失败',
    exportUnsupported: '此设备不支持视频导出',
    projectImportFailed: '无法加载此项目',
  },
  ja: {
    exportingVideo: 'ビデオを書き出し中...',
    exportFinished: '書き出しが完了しました',
    exportFailed: '書き出しに失敗しました',
    exportUnsupported: 'この環境では動画の書き出しに対応していません',
    projectImportFailed: 'このプロジェクトを読み込めません',
  },
  ko: {
    exportingVideo: '동영상 내보내는 중...',
    exportFinished: '내보내기 완료',
    exportFailed: '내보내기 실패',
    exportUnsupported: '이 환경에서는 동영상 내보내기를 지원하지 않습니다',
    projectImportFailed: '이 프로젝트를 불러올 수 없습니다',
  },
  ru: {
    exportingVideo: 'Экспорт видео...',
    exportFinished: 'Экспорт завершён',
    exportFailed: 'Ошибка экспорта',
    exportUnsupported: 'Экспорт видео здесь не поддерживается',
    projectImportFailed: 'Не удалось загрузить проект',
  },
  fr: {
    exportingVideo: 'Exportation de la vidéo...',
    exportFinished: 'Exportation terminée',
    exportFailed: 'Échec de l’exportation',
    exportUnsupported: 'L’exportation vidéo n’est pas prise en charge ici',
    projectImportFailed: 'Impossible de charger ce projet',
  },
  de: {
    exportingVideo: 'Video wird exportiert...',
    exportFinished: 'Export abgeschlossen',
    exportFailed: 'Export fehlgeschlagen',
    exportUnsupported: 'Videoexport wird hier nicht unterstützt',
    projectImportFailed: 'Dieses Projekt konnte nicht geladen werden',
  },
  es: {
    exportingVideo: 'Exportando vídeo...',
    exportFinished: 'Exportación finalizada',
    exportFailed: 'Error al exportar',
    exportUnsupported: 'La exportación de vídeo no es compatible aquí',
    projectImportFailed: 'No se pudo cargar este proyecto',
  },
  ar: {
    exportingVideo: 'جارٍ تصدير الفيديو...',
    exportFinished: 'اكتمل التصدير',
    exportFailed: 'فشل التصدير',
    exportUnsupported: 'تصدير الفيديو غير مدعوم هنا',
    projectImportFailed: 'تعذر تحميل هذا المشروع',
  },
  pt: {
    exportingVideo: 'Exportando vídeo...',
    exportFinished: 'Exportação concluída',
    exportFailed: 'Falha na exportação',
    exportUnsupported: 'A exportação de vídeo não é compatível aqui',
    projectImportFailed: 'Não foi possível carregar este projeto',
  },
};
