import { useRef, useState } from 'react';
import { Search, Sparkles, X, Eye, EyeOff, Trash2, ChevronDown, Diamond } from 'lucide-react';
import type { EditorLayerProperties, Keyframe } from '../../project/project.types';
import './AssetStore.css';

const catalog = {
  Lighten: ['Glow', 'Light Streak', 'Glow Scan', 'Saber (New)', 'Saber (Old)', 'Soft Glow', 'Flare', 'Bling', 'Rays', 'Light Rays', 'LightSweep', 'Light Trail'],
  Blur: ['Bubble Blur', 'Spot Blur', 'Glass Blur', 'Lens Blur (Fast)', 'Lens Blur', 'Shape Blur', 'Minimax', 'Gaussian Blur', 'Cross Blur', 'Directional Blur', 'Ray Blur', 'Spin Blur'],
  Distort: ['Lens Distortion', 'Tunnel', 'Split', 'Path Mirror', 'Mirror', 'Skew', 'Perspective Transform', 'Twirl', 'Polar Coordinates', 'Bend', 'Squeeze', 'Jiggle', 'Turbulent Distortion', 'Voronoi Distortion', 'Pinch & Bulge', 'Stretch Segment', 'Scale Wipe', 'Smear', 'Wave Warp'],
  Nature: ['Mercury', 'Snow', 'Snowflake', 'Fire Flies', 'Rain Drops', 'Rainy', 'Water Reflection (New)', 'Water Reflection (Old)', 'Frost', 'Cracked Glass', 'Droplets', 'Ripple', 'Ripple (Simple)', 'Random Ripples', 'Water', 'River', 'Heat Wave', 'Star Chain', 'Fire', 'SaberEdge'],
  Displacement: ['PolyTrace', 'Displacement Map', 'Mosaic', 'Hexagon', 'Circulate', 'Brick', 'LED', 'Halftone', 'Random Shift', 'Tile Shift', 'Tile Rotate', 'Luma Fade', 'Dissolve'],
  Glitch: ['Pixel Sort', 'Wave Glitch', 'Block Glitch', 'Line Glitch', 'Jump Glitch', 'Wind Glitch', 'Prism Glitch'],
  Stylize: ['Glass', 'Plastic', 'Blobbyize', 'Liquid Glass', 'Repetile', 'Motion Tile', 'Bump Map', 'Page Curl', 'Old Film', 'Old TV', 'Flicker', 'Grain', '8 bit', 'Find Edges', 'Emboss', 'Vignette', 'Invert', 'Sketch', 'Manga', 'Toon', 'Film Cutting'],
  '3D': ['Phone', 'Coin', 'Ocean', 'Sphere', 'Cube', 'Cylinder', 'Ring', 'Heart', 'Octahedron', 'Star', 'Glass Sphere', 'Glass Cube', 'Diamond'],
  RGB: ['RGB Displacement', 'RGB Blur', 'RGB Shift', 'RGB Radial', 'Prism'],
} as const;

type Category = keyof typeof catalog;
const categories = Object.keys(catalog) as Category[];
const supportsEffects = (type: EditorLayerProperties['type'] | undefined) =>
  !!type && !['audio', 'null', 'camera', 'light'].includes(type);

type AssetStoreProps = {
  compact?: boolean;
  selectedLayer: EditorLayerProperties | null;
  previewUrl?: string;
  onClose: () => void;
  onApply: (name: string) => void;
  onToggleEffect?: (effectId: string) => void;
  onRemoveEffect?: (effectId: string) => void;
  onUpdateEffect?: (effectId: string, properties: Record<string, number | boolean>, propertyKeyframes?: Record<string, Keyframe[]>) => void;
  currentTime?: number;
};

export default function AssetStore({ compact = false, selectedLayer, previewUrl, onClose, onApply, onToggleEffect, onRemoveEffect, onUpdateEffect, currentTime = 0 }: AssetStoreProps) {
  const [category, setCategory] = useState<Category>('Lighten');
  const [query, setQuery] = useState('');
  const [selectedEffectId, setSelectedEffectId] = useState<string | null>(null);
  const [position, setPosition] = useState({ x: 38, y: 58 });
  const dragRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const compatible = supportsEffects(selectedLayer?.type) && !selectedLayer?.locked;
  const effects = catalog[category].filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()));
  const updateNumeric = (effectId: string, name: string, value: number, keyframes?: Record<string, Keyframe[]>) => {
    const effect = selectedLayer?.effects?.find((item) => item.id === effectId);
    if (!effect) return;
    const frames = keyframes?.[name] ?? effect.propertyKeyframes?.[name] ?? [];
    if (frames.length === 0) {
      onUpdateEffect?.(effectId, { ...effect.properties, [name]: value }, keyframes);
      return;
    }
    const found = frames.find((frame) => Math.abs(frame.time - currentTime) < 0.0001);
    const nextFrames = found
      ? frames.map((frame) => frame.id === found.id ? { ...frame, value } : frame)
      : [...frames, { id: crypto.randomUUID(), time: currentTime, value, interpolation: 'linear' as const }].sort((a, b) => a.time - b.time);
    onUpdateEffect?.(effectId, effect.properties, { ...effect.propertyKeyframes, ...keyframes, [name]: nextFrames });
  };
  const toggleNumericKeyframes = (effectId: string, name: string) => {
    const effect = selectedLayer?.effects?.find((item) => item.id === effectId);
    if (!effect) return;
    const currentFrames = effect.propertyKeyframes?.[name] ?? [];
    const nextFrames = currentFrames.length
      ? []
      : [{ id: crypto.randomUUID(), time: currentTime, value: Number(effect.properties[name] ?? 0), interpolation: 'linear' as const }];
    onUpdateEffect?.(effectId, effect.properties, { ...effect.propertyKeyframes, [name]: nextFrames });
  };
  const evaluatedValue = (effectId: string, name: string, fallback: number) => {
    const frames = selectedLayer?.effects?.find((item) => item.id === effectId)?.propertyKeyframes?.[name] ?? [];
    if (!frames.length) return fallback;
    const sorted = [...frames].sort((a, b) => a.time - b.time);
    const before = [...sorted].reverse().find((frame) => frame.time <= currentTime);
    const after = sorted.find((frame) => frame.time >= currentTime);
    if (!before) return after?.value ?? fallback;
    if (!after || before.id === after.id) return before.value;
    const progress = (currentTime - before.time) / Math.max(0.0001, after.time - before.time);
    return before.value + (after.value - before.value) * progress;
  };

  const beginDrag = (event: React.PointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('button,input')) return;
    dragRef.current = { x: event.clientX, y: event.clientY, left: position.x, top: position.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setPosition({
      x: Math.max(0, Math.min(window.innerWidth - 240, drag.left + event.clientX - drag.x)),
      y: Math.max(0, Math.min(window.innerHeight - 120, drag.top + event.clientY - drag.y)),
    });
  };

  return (
    <section className={`asset-store ${compact ? 'asset-store--compact' : ''}`} role={compact ? undefined : 'dialog'} aria-label="Asset Store" style={compact ? undefined : { left: position.x, top: position.y }}>
      {!compact && <header className="asset-store__header" onPointerDown={beginDrag} onPointerMove={moveDrag} onPointerUp={() => { dragRef.current = null; }}>
        <button type="button" className="asset-store__back" onClick={onClose} aria-label="Close Asset Store">‹</button>
        <strong>New Property <span>›</span> Asset Store</strong>
        <label className="asset-store__search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search assets" /></label>
        <button type="button" className="asset-store__close" onClick={onClose} aria-label="Close"><X size={16} /></button>
      </header>}
      {compact && <div className="asset-store__compact-search"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search assets" /></div>}
      <nav className="asset-store__categories" aria-label="Effect categories">
        {categories.map((item) => <button type="button" key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}
      </nav>
      {!selectedLayer && <p className="asset-store__notice">Pehle timeline mein layer select karein.</p>}
      {selectedLayer?.locked && <p className="asset-store__notice">Layer locked hai — effect add karne ke liye unlock karein.</p>}
      {selectedLayer && !supportsEffects(selectedLayer.type) && <p className="asset-store__notice">{selectedLayer.type} layer ke liye visual effects available nahi hain.</p>}
      <div className="asset-store__grid">
        {effects.map((name, index) => (
          <button type="button" key={name} className="asset-store__card" disabled={!compatible} title={compatible ? `Add ${name} to ${selectedLayer?.name}` : 'Select an unlocked visual layer'} onClick={() => onApply(name)}>
            <span className={`asset-store__thumb asset-store__thumb--${category.toLowerCase().replace(/[^a-z0-9]/g, '')}`} style={{ '--thumb-index': index } as React.CSSProperties}>
              {previewUrl ? <img src={previewUrl} alt="" /> : <span className="asset-store__sample">{category === '3D' ? '◇' : <Sparkles size={24} />}</span>}
            </span>
            <span className="asset-store__name">{name}</span>
          </button>
        ))}
        {effects.length === 0 && <p className="asset-store__empty">Is category mein matching effect nahi mila.</p>}
      </div>
      {selectedLayer && (selectedLayer.effects?.length ?? 0) > 0 && <div className="asset-store__applied">
        <strong className="asset-store__applied-title">Applied to {selectedLayer.name}</strong>
        {(selectedLayer.effects ?? []).map((effect) => <div className="asset-store__effect" key={effect.id}>
          <div className="asset-store__effect-head">
            <button type="button" className="asset-store__effect-name" aria-expanded={selectedEffectId === effect.id} onClick={() => setSelectedEffectId((id) => id === effect.id ? null : effect.id)}><ChevronDown size={13} className={selectedEffectId === effect.id ? '' : 'collapsed'} />{effect.name}</button>
            <button type="button" className="asset-store__effect-action" aria-label={effect.enabled ? `Disable ${effect.name}` : `Enable ${effect.name}`} disabled={selectedLayer.locked} onClick={() => onToggleEffect?.(effect.id)}>{effect.enabled ? <Eye size={14} /> : <EyeOff size={14} />}</button>
            <button type="button" className="asset-store__effect-action" aria-label={`Remove ${effect.name}`} disabled={selectedLayer.locked} onClick={() => onRemoveEffect?.(effect.id)}><Trash2 size={13} /></button>
          </div>
          {selectedEffectId === effect.id && <div className="asset-store__effect-settings">
            {Object.entries(effect.properties).map(([name, value]) => {
              const keyframes = effect.propertyKeyframes?.[name] ?? [];
              return <label className="asset-store__effect-setting" key={name}><span>{name}</span>{typeof value === 'boolean' ? <input type="checkbox" checked={value} disabled={selectedLayer.locked} onChange={(event) => onUpdateEffect?.(effect.id, { ...effect.properties, [name]: event.currentTarget.checked })} /> : <><input type="number" step="0.01" value={evaluatedValue(effect.id, name, value)} disabled={selectedLayer.locked} onChange={(event) => updateNumeric(effect.id, name, Number(event.currentTarget.value))} /><button type="button" className={`asset-store__keyframe ${keyframes.length ? 'is-active' : ''}`} title={keyframes.length ? `${keyframes.length} keyframes — click to clear` : 'Add keyframe at playhead'} disabled={selectedLayer.locked} onClick={() => toggleNumericKeyframes(effect.id, name)}><Diamond size={13} fill={keyframes.length ? 'currentColor' : 'none'} /></button></>}</label>;
            })}
          </div>}
        </div>)}
      </div>}
      {!compact && <footer className="asset-store__footer">Selected: {selectedLayer?.name ?? 'None'}{selectedLayer ? ` · ${selectedLayer.type}` : ''}</footer>}
    </section>
  );
}
