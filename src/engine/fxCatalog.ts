export interface NumberParam {
  key: string;
  label: string;
  def: number;
  min: number;
  max: number;
  step: number;
}

export interface EffectDef {
  type: string;
  category: 'effect' | 'cc' | 'fill' | 'mask' | 'anim';
  name: string;
  numbers: NumberParam[];
  colors?: [string, string, string][];
  choices?: [string, string, string[]][];
}

/** "Label:key:default:min:max" */
const n = (spec: string): NumberParam => {
  const [label, key, def, min, max] = spec.split(':');
  return { key, label, def: Number(def), min: Number(min), max: Number(max), step: (Number(max) - Number(min)) / 400 };
};
const def = (category: EffectDef['category'], type: string, name: string, numbers: string[], more: Partial<EffectDef> = {}): EffectDef => ({
  category,
  type,
  name,
  numbers: numbers.map(n),
  ...more,
});

const BLEND: [string, string, string[]] = ['blend', 'Blend Mode', ['Normal', 'Multiply', 'Screen', 'Overlay', 'Add']];
const mask = (type: string, name: string) =>
  def('mask', type, name, ['Center X:cx:0.5:-1:2', 'Center Y:cy:0.5:-1:2', 'Width:w:0.6:0:3', 'Height:h:0.6:0:3', 'Rotation:deg:0:-360:360', 'Feather:feather:0:0:1'], {
    choices: [['invert', 'Invert', ['Off', 'On']], ['mode', 'Mode', ['Add', 'Subtract', 'Intersect']]],
  });
const anim = (type: string, name: string, amount = 1) =>
  def('anim', type, name, ['Duration (s):duration:1:0.05:10', 'Delay (s):delay:0:0:10', `Amount:amount:${amount}:0:3`], {
    choices: [['easing', 'Easing', ['Linear', 'Ease In', 'Ease Out', 'Ease In-Out']]],
  });

// TODO(next recording): the lists and ranges are our own judgement.
export const EFFECT_DEFS: EffectDef[] = [
  def('effect', 'gaussian', 'Gaussian Blur', ['Radius:radius:0.1:0:1']),
  def('effect', 'dirblur', 'Directional Blur', ['Amount:amount:0.2:0:1', 'Angle:angle:0:-360:360']),
  def('effect', 'radblur', 'Radial Blur', ['Amount:amount:0.2:0:1']),
  def('effect', 'glow', 'Glow', ['Threshold:threshold:0.6:0:1', 'Radius:radius:0.2:0:1', 'Intensity:intensity:1:0:3'], { colors: [['color', 'Color', '#ffffff']] }),
  def('effect', 'sharpen', 'Sharpen', ['Amount:amount:0.5:0:3']),
  def('effect', 'pixelate', 'Pixelate', ['Size:size:0.02:0:0.2']),
  def('effect', 'vignette', 'Vignette', ['Amount:amount:0.6:0:1', 'Softness:softness:0.5:0:1']),
  def('effect', 'chroma', 'Chromatic Aberration', ['Amount:amount:0.3:0:1', 'Angle:angle:0:-360:360']),
  def('effect', 'noise', 'Noise', ['Amount:amount:0.2:0:1']),
  def('effect', 'posterize', 'Posterize', ['Levels:levels:4:2:32']),
  def('effect', 'invert', 'Invert', ['Amount:amount:1:0:1']),
  def('effect', 'wave', 'Wave Distortion', ['Amount:amount:0.1:0:1', 'Frequency:frequency:4:0:30', 'Phase:phase:0:-10:10']),
  def('effect', 'mirror', 'Mirror', ['Offset:offset:0:-0.5:0.5'], { choices: [['axis', 'Axis', ['Horizontal', 'Vertical']]] }),
  def('effect', 'tile', 'Tile', ['Count:count:2:1:10']),
  def('cc', 'bricon', 'Brightness/Contrast', ['Brightness:brightness:0:-1:1', 'Contrast:contrast:1:0:3']),
  def('cc', 'hsl', 'Hue/Saturation/Lightness', ['Hue:hue:0:-180:180', 'Saturation:saturation:1:0:3', 'Lightness:lightness:0:-1:1']),
  def('cc', 'exposure', 'Exposure', ['Exposure:exposure:0.5:-3:3']),
  def('cc', 'temptint', 'Temperature/Tint', ['Temperature:temperature:0.2:-1:1', 'Tint:tint:0:-1:1']),
  def('cc', 'bw', 'Black & White', ['Amount:amount:1:0:1']),
  def('cc', 'sepia', 'Sepia', ['Amount:amount:1:0:1']),
  def('cc', 'levels', 'Levels', ['Input Black:black:0:0:1', 'Input White:white:1:0:1', 'Gamma:gamma:1:0.1:4']),
  def('fill', 'solid', 'Solid Color', ['Opacity:opacity:1:0:1'], { colors: [['color', 'Color', '#ff3b30']], choices: [BLEND] }),
  def('fill', 'gradient', 'Gradient', ['Opacity:opacity:1:0:1'], {
    colors: [['start', 'Start Color', '#000000'], ['end', 'End Color', '#ffffff']],
    choices: [['axis', 'Axis', ['Horizontal', 'Vertical']], BLEND],
  }),
  mask('mrect', 'Rectangle'),
  mask('mellipse', 'Ellipse'),
  mask('mround', 'Rounded Rectangle'),
  mask('mstar', 'Star'),
  anim('fadein', 'Fade In'),
  anim('fadeout', 'Fade Out'),
  anim('slidel', 'Slide Left'),
  anim('slider', 'Slide Right'),
  anim('slideu', 'Slide Up'),
  anim('slided', 'Slide Down'),
  anim('zoomin', 'Zoom In'),
  anim('zoomout', 'Zoom Out'),
  anim('rotatein', 'Rotate In'),
  anim('shake', 'Shake'),
];

export const defOf = (type: string): EffectDef | undefined => EFFECT_DEFS.find((d) => d.type === type);