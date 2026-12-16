import type { LanguageId } from '../index';

// Editor E7 strings (KeyFrames lane, property menu). Missing entries fall back to English.
export const keyframeEn = {
  keyFrames: 'KeyFrames',
  audioReactor: 'Audio Reactor',
  wiggleEditor: 'Wiggle Editor',
  curveEditor: 'Curve Editor',
  expressionEditor: 'Expression Editor',
} as const;

export type KeyframeKey = keyof typeof keyframeEn;

export const keyframeStrings: Record<LanguageId, Partial<Record<KeyframeKey, string>>> = {
  en: {},
  zh: {
    keyFrames: '关键帧',
    audioReactor: '音频响应',
    wiggleEditor: '抖动编辑器',
    curveEditor: '曲线编辑器',
    expressionEditor: '表达式编辑器',
  },
  ja: {
    keyFrames: 'キーフレーム',
    audioReactor: 'オーディオリアクター',
    wiggleEditor: 'ウィグルエディター',
    curveEditor: 'カーブエディター',
    expressionEditor: 'エクスプレッションエディター',
  },
  ko: {
    keyFrames: '키프레임',
    audioReactor: '오디오 리액터',
    wiggleEditor: '위글 편집기',
    curveEditor: '커브 편집기',
    expressionEditor: '표현식 편집기',
  },
  ru: {
    keyFrames: 'Ключевые кадры',
    audioReactor: 'Аудиореактор',
    wiggleEditor: 'Редактор покачивания',
    curveEditor: 'Редактор кривой',
    expressionEditor: 'Редактор выражений',
  },
  fr: {
    keyFrames: 'Images clés',
    audioReactor: 'Réacteur audio',
    wiggleEditor: 'Éditeur de vibration',
    curveEditor: 'Éditeur de courbe',
    expressionEditor: 'Éditeur d’expression',
  },
  de: {
    keyFrames: 'Keyframes',
    audioReactor: 'Audio-Reaktor',
    wiggleEditor: 'Wiggle-Editor',
    curveEditor: 'Kurveneditor',
    expressionEditor: 'Ausdruckseditor',
  },
  es: {
    keyFrames: 'Fotogramas clave',
    audioReactor: 'Reactor de audio',
    wiggleEditor: 'Editor de oscilación',
    curveEditor: 'Editor de curvas',
    expressionEditor: 'Editor de expresiones',
  },
  ar: {
    keyFrames: 'الإطارات الرئيسية',
    audioReactor: 'متفاعل الصوت',
    wiggleEditor: 'محرر الاهتزاز',
    curveEditor: 'محرر المنحنى',
    expressionEditor: 'محرر التعبيرات',
  },
  pt: {
    keyFrames: 'Quadros-chave',
    audioReactor: 'Reator de áudio',
    wiggleEditor: 'Editor de oscilação',
    curveEditor: 'Editor de curva',
    expressionEditor: 'Editor de expressões',
  },
};
