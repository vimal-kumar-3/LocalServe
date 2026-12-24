import React, { useState } from 'react';
import { ExternalLink, LocateFixed, MapPin, Minus, Plus } from 'lucide-react';
import { SERVICE_AREAS } from '../../data/devSeedData';
import { cn } from '../../utils/format';

/**
 * Custom interactive neighborhood map crafted strictly in Takumi's warm palette
 * (zero generic blue/green tiles, smooth scrolling without wheel hijacking).
 */
export function ServiceAreaMap({
  coords = { x: 64, y: 42 },
  selectedArea = 'Indiranagar',
  addressLabel = '',
  interactive = true,
  onChangeCoords,
  onAreaSelect,
  heightClass = 'h-64 sm:h-72',
  showDirectionsLink = false,
  className = '',
}) {
  const [zoom, setZoom] = useState(1);

  const handleMapClick = (e) => {
    if (!interactive || !onChangeCoords) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * 100;
    const relY = ((e.clientY - rect.top) / rect.height) * 100;
    const clampedX = Math.max(8, Math.min(92, Math.round(relX)));
    const clampedY = Math.max(10, Math.min(90, Math.round(relY)));
    onChangeCoords({ x: clampedX, y: clampedY });

    // Gently match nearest service area label when clicked
    if (onAreaSelect) {
      let nearest = SERVICE_AREAS[0];
      let minDist = Infinity;
      SERVICE_AREAS.forEach((a) => {
        const d = Math.hypot(a.coords.x - clampedX, a.coords.y - clampedY);
        if (d < minDist) {
          minDist = d;
          nearest = a;
        }
      });
      if (minDist < 18) onAreaSelect(nearest);
    }
  };

  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${addressLabel ? addressLabel + ', ' : ''}${selectedArea}, Bengaluru`
  )}`;

  return (
    <div className={cn('rounded-takumi border border-sand bg-ivory overflow-hidden', className)}>
      <div className={cn('relative overflow-hidden select-none', heightClass)}>
        <div
          onClick={handleMapClick}
          role={interactive ? 'application' : 'img'}
          aria-label={interactive ? 'Interactive local service map. Click anywhere to move the pin.' : `Service location map centered on ${selectedArea}`}
          className={cn(
            'relative w-full h-full transition-transform duration-300 ease-out origin-center',
            interactive ? 'cursor-crosshair' : 'cursor-default'
          )}
          style={{ transform: `scale(${zoom})` }}
        >
          {/* Warm cartographic SVG grid, avenues & parks in earthy sand/ochre tones */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="w-full h-full"
            aria-hidden="true"
          >
            <rect width="100" height="100" fill="#F6EBDC" />

            {/* Soft architectural blocks */}
            <g fill="#EFE1CD">
              <rect x="6" y="10" width="18" height="14" rx="2" />
              <rect x="30" y="8" width="22" height="16" rx="2" />
              <rect x="58" y="12" width="19" height="18" rx="2" />
              <rect x="81" y="10" width="14" height="20" rx="2" />
              <rect x="8" y="34" width="16" height="22" rx="2" />
              <rect x="32" y="34" width="20" height="18" rx="2" />
              <rect x="58" y="36" width="17" height="20" rx="2" />
              <rect x="80" y="38" width="15" height="18" rx="2" />
              <rect x="10" y="64" width="18" height="22" rx="2" />
              <rect x="35" y="62" width="18" height="24" rx="2" />
              <rect x="60" y="64" width="16" height="22" rx="2" />
              <rect x="80" y="64" width="14" height="24" rx="2" />
            </g>

            {/* Warm muted ochre courtyard / park patches */}
            <g fill="#E5D5B6" fillOpacity="0.65">
              <ellipse cx="48" cy="48" rx="6" ry="4.5" />
              <ellipse cx="22" cy="54" rx="4.5" ry="3.5" />
              <ellipse cx="75" cy="24" rx="4" ry="3" />
            </g>

            {/* Main roads */}
            <g stroke="#FFF8EE" strokeLinecap="round" fill="none">
              <path d="M0 30 Q 35 28, 100 32" strokeWidth="2.8" />
              <path d="M0 58 Q 50 54, 100 60" strokeWidth="2.6" />
              <path d="M26 0 L 29 100" strokeWidth="2.2" />
              <path d="M55 0 Q 53 45, 57 100" strokeWidth="3" />
              <path d="M78 0 L 76 100" strokeWidth="2" />
              <path d="M12 88 Q 52 78, 98 84" strokeWidth="1.6" strokeDasharray="3 2" />
            </g>

            {/* Subtle road centerlines */}
            <g stroke="#DECBB3" strokeWidth="0.35" strokeDasharray="2 2" fill="none">
              <path d="M0 30 Q 35 28, 100 32" />
              <path d="M55 0 Q 53 45, 57 100" />
            </g>
          </svg>

          {/* Service area neighborhood labels */}
          {SERVICE_AREAS.map((area) => {
            const isSelected = area.name === selectedArea;
            return (
              <button
                key={area.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!interactive) return;
                  onChangeCoords?.(area.coords);
                  onAreaSelect?.(area);
                }}
                style={{ left: `${area.coords.x}%`, top: `${area.coords.y}%` }}
                className={cn(
                  'absolute -translate-x-1/2 translate-y-2.5 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide transition-colors whitespace-nowrap',
                  isSelected
                    ? 'bg-brown text-cream shadow-sm'
                    : 'bg-cream/90 text-cocoa border border-sand hover:text-brown'
                )}
              >
                {area.name}
              </button>
            );
          })}

          {/* Selected terracotta location pin */}
          <div
            style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-full pointer-events-none transition-all duration-200 ease-out"
          >
            <div className="relative flex flex-col items-center">
              <div className="w-9 h-9 rounded-full bg-terracotta text-white border-2 border-white shadow-md flex items-center justify-center">
                <MapPin className="w-4 h-4 fill-white/25" strokeWidth={2.2} />
              </div>
              <div className="w-2.5 h-1.5 rounded-full bg-brown/25 -mt-0.5" />
            </div>
          </div>
        </div>

        {/* Map Controls */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.2).toFixed(1))))}
            aria-label="Zoom in map"
            className="w-9 h-9 rounded-lg bg-white/95 border border-sand-deep text-brown hover:bg-ivory flex items-center justify-center shadow-sm"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(1))))}
            aria-label="Zoom out map"
            className="w-9 h-9 rounded-lg bg-white/95 border border-sand-deep text-brown hover:bg-ivory flex items-center justify-center shadow-sm"
          >
            <Minus className="w-4 h-4" />
          </button>
          {interactive && (
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                const match = SERVICE_AREAS.find((a) => a.name === selectedArea) || SERVICE_AREAS[0];
                onChangeCoords?.(match.coords);
              }}
              aria-label="Recenter pin"
              className="w-9 h-9 rounded-lg bg-white/95 border border-sand-deep text-terracotta hover:bg-ivory flex items-center justify-center shadow-sm"
            >
              <LocateFixed className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Interactive hint pill */}
        <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-white/95 border border-sand text-[11px] font-semibold text-cocoa shadow-sm">
          {interactive ? 'Tap map to fine-tune pin' : `Area: ${selectedArea}`}
        </div>
      </div>

      {/* Footer caption */}
      <div className="px-4 py-2.5 bg-white border-t border-sand flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-cocoa truncate">
          {addressLabel ? `${addressLabel} · ` : ''}
          <strong className="text-brown font-semibold">{selectedArea}</strong>
          <span className="text-cocoa-light ml-2">(Interactive preview map)</span>
        </span>
        {showDirectionsLink && (
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-terracotta hover:text-terracotta-deep"
          >
            Open directions
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}
