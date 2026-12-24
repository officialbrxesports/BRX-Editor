import type { LanguageId } from '../index';

export type TimelineKey = 'timelineRoot' | 'clipStart' | 'clipDuration';

export const timelineStrings: Record<LanguageId, Record<TimelineKey, string>> = {
  en: { timelineRoot: 'Time Line(Root)', clipStart: 'Start', clipDuration: 'Duration' },
  zh: { timelineRoot: '时间线(根)', clipStart: '开始', clipDuration: '时长' },
  ja: { timelineRoot: 'タイムライン(ルート)', clipStart: '開始', clipDuration: '長さ' },
  ko: { timelineRoot: '타임라인(루트)', clipStart: '시작', clipDuration: '길이' },
  ru: { timelineRoot: 'Таймлайн(Корень)', clipStart: 'Начало', clipDuration: 'Длительность' },
  fr: { timelineRoot: 'Chronologie(Racine)', clipStart: 'Début', clipDuration: 'Durée' },
  de: { timelineRoot: 'Zeitleiste(Stamm)', clipStart: 'Start', clipDuration: 'Dauer' },
  es: { timelineRoot: 'Línea de tiempo(Raíz)', clipStart: 'Inicio', clipDuration: 'Duración' },
  ar: { timelineRoot: 'الخط الزمني(الجذر)', clipStart: 'البداية', clipDuration: 'المدة' },
  pt: { timelineRoot: 'Linha do tempo(Raiz)', clipStart: 'Início', clipDuration: 'Duração' },
};
