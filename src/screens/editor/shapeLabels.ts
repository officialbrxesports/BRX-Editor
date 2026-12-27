import type { TKey } from '../../i18n';
import type { ShapeType } from '../../engine/shapes';

export const SHAPE_LABELS: Record<ShapeType, TKey> = {
  ellipse: 'typeEllipse',
  rect: 'typeRect',
  round: 'typeRound',
  triangle: 'typeTriangle',
  polygon: 'typePolygon',
  star: 'typeStar',
  heart: 'typeHeart',
  line: 'typeLine',
};
