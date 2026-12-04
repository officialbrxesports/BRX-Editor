import { useRef, useState } from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import type { EditorLayerProperties } from '../../project/project.types';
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
  currentTime?: number;
  fps?: number;
};

export default function AssetStore({ compact = false, selectedLayer, previewUrl, onClose, onApply }: AssetStoreProps) {
  const [category, setCategory] = useState<Category>('Lighten');
  const [query, setQuery] = useState('');
  const [position, setPosition] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('brx-editor-asset-store-panel') ?? 'null') as { x?: number; y?: number; width?: number; height?: number } | null;
      return { x: saved?.x ?? 38, y: saved?.y ?? 58, width: saved?.width, height: saved?.height };
    } catch {
      return { x: 38, y: 58, width: undefined, height: undefined };
    }
  });
  const [flashing, setFlashing] = useState<string | null>(null);
  const dragRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const compatible = supportsEffects(selectedLayer?.type) && !selectedLayer?.locked;
  const effects = catalog[category].filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()));

  const beginDrag = (event: React.PointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('button,input')) return;
    dragRef.current = { x: event.clientX, y: event.clientY, left: position.x, top: position.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setPosition({
      ...position,
      x: Math.max(0, Math.min(window.innerWidth - 240, drag.left + event.clientX - drag.x)),
      y: Math.max(0, Math.min(window.innerHeight - 120, drag.top + event.clientY - drag.y)),
    });
  };
  const persistPanel = (element?: HTMLElement) => {
    try {
      localStorage.setItem('brx-editor-asset-store-panel', JSON.stringify({
        x: position.x,
        y: position.y,
        width: element?.offsetWidth,
        height: element?.offsetHeight,
      }));
    } catch {}
  };

  return (
    <section className={`asset-store ${compact ? 'asset-store--compact' : ''}`} role={compact ? undefined : 'dialog'} aria-label="Asset Store" style={compact ? undefined : { left: position.x, top: position.y, width: position.width, height: position.height }} onPointerUp={(event) => { if (!compact) persistPanel(event.currentTarget); }}>
      {!compact && <header className="asset-store__header" onPointerDown={beginDrag} onPointerMove={moveDrag} onPointerUp={(event) => { dragRef.current = null; persistPanel(event.currentTarget.parentElement ?? undefined); }}>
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
          <button type="button" key={name} className={`asset-store__card ${flashing === name ? 'is-flashing' : ''}`} disabled={!compatible} title={compatible ? `Add ${name} to ${selectedLayer?.name}` : 'Select an unlocked visual layer'} onClick={() => { onApply(name); setFlashing(name); window.setTimeout(() => setFlashing((value) => value === name ? null : value), 500); }}>
            <span className={`asset-store__thumb asset-store__thumb--${category.toLowerCase().replace(/[^a-z0-9]/g, '')}`} style={{ '--thumb-index': index } as React.CSSProperties}>
              {previewUrl ? <img src={previewUrl} alt="" /> : <span className="asset-store__sample">{category === '3D' ? '◇' : <Sparkles size={24} />}</span>}
            </span>
            <span className="asset-store__name">{name}</span>
          </button>
        ))}
        {effects.length === 0 && <p className="asset-store__empty">Is category mein matching effect nahi mila.</p>}
      </div>
      {!compact && <footer className="asset-store__footer">Selected: {selectedLayer?.name ?? 'None'}{selectedLayer ? ` · ${selectedLayer.type}` : ''}</footer>}
    </section>
  );
}
