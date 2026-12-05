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

- Range effect parameters store both numeric endpoints, with one grouped keyframe containing both values.
- Unsupported and unknown effect definitions use a plain property fallback rather than changing the saved effect model.

## Effect rendering

- Enabled Glow, Light Streak, and Glow Scan effects render in stack order through the shared layer-canvas path used by the preview and track-matte passes. Parameters are evaluated at the rendered time, including animated ranges and colors.
- Layers without an enabled supported effect draw directly, without allocating an effect buffer. Effect buffers are cached per layer, downscaled to a maximum side of 960 px (640 px during playback), and padded for blur and streak expansion.
- Glow uses a luminance bright-pass and additive tinted blur; Light Streak adds a tinted, horizontally stretched bright-pass; Glow Scan supports channel masks, optional smooth shaping, combined Radius/Scattering blur, and the listed blend modes.
- Canvas filters and simple channel masks are approximations, not pixel-matched equivalents of Node Video. Project export currently serializes `.brxproj` JSON; the app has no rendered video/frame export path to verify.
- Browser smoke check: added all three effects to a text layer, adjusted Glow Scattering and Light Streak Stretch, toggled Glow, added a keyframe and played the timeline, and verified a second layer retains its own effect stack. Video footage was not available for this check.
