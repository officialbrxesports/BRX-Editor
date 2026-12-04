# BRX Editor change notes

## Keyframe and effect model

- Transform keyframes are grouped in code for Position, Scale, Pivot, Rotation, and Opacity while the saved `positionX/positionY`, `scaleX/scaleY`, and `anchorX/anchorY` fields remain unchanged.
- Frame-based creation and updates merge duplicates by frame number. Loading normalizes keyframe arrays by frame and keeps the last entry for a duplicate frame.
- Pivot changes continue to compensate the layer position so the rendered content stays fixed. This preserves the existing project model and avoids changing saved fields.

## Asset Store and Applied Effects

- The floating Asset Store is opened from the toolbar and stores its position, size, and size history in `brx-editor-asset-store-panel`.
- Effect settings live in the right panel's Applied Effects section. Each layer has an independent effect stack.
- Effect values use a typed registry for Glow, Light Streak, and Glow Scan. Old effects are migrated with defaults for missing parameters.

## Interpretation

- Range effect parameters are represented in the project model as a single numeric value plus schema metadata; the UI labels the parameter as a range.
- Unsupported and unknown effect definitions use a plain property fallback rather than changing the saved effect model.
