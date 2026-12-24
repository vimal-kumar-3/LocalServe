import React, { useState } from 'react';
import { Droplets, Hammer, Paintbrush, Wind, Wrench, Zap } from 'lucide-react';
import { cn } from '../../utils/format';

export const CATEGORY_ICON_MAP = {
  zap: Zap,
  droplets: Droplets,
  hammer: Hammer,
  paintbrush: Paintbrush,
  wind: Wind,
  wrench: Wrench,
};

export function ServiceIcon({ icon, className = 'w-5 h-5' }) {
  const Icon = CATEGORY_ICON_MAP[icon] || Wrench;
  return <Icon className={className} strokeWidth={2} aria-hidden="true" />;
}

/**
 * Framed service artwork tuned so illustrations cleanly FILL their container box
 * without awkward pale whitespace margins. Small badges (`sm`) render razor-sharp icons.
 */
export function ServiceArtwork({ category, size = 'md', className = '' }) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims = {
    sm: 'w-11 h-11 rounded-xl',
    md: 'w-20 h-20 rounded-xl',
    lg: 'w-32 h-32 sm:w-36 sm:h-36 rounded-2xl',
    card: 'w-full aspect-[4/3] rounded-xl',
  };

  // For compact icon badges, crisp vector icon on warm tinted surface reads much cleaner
  if (size === 'sm') {
    return (
      <div
        className={cn(
          'bg-terracotta-soft border border-terracotta/25 flex items-center justify-center text-terracotta-deep shrink-0',
          dims.sm,
          className
        )}
      >
        <ServiceIcon icon={category?.icon} className="w-5 h-5" />
      </div>
    );
  }

  if (category?.artwork && !imgFailed) {
    return (
      <div
        className={cn(
          'relative overflow-hidden bg-[#FCEFD9] border border-sand flex items-center justify-center shrink-0',
          dims[size] || dims.md,
          className
        )}
      >
        <img
          src={category.artwork}
          alt={category.name ? `${category.name} service illustration` : 'Service illustration'}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={cn(
            'w-full h-full object-cover object-center art-blend transition-transform duration-300',
            // Zoom cleanly past baked-in outer cream margins so the illustration fills the box boldly
            size === 'card'
              ? 'scale-[1.32] group-hover:scale-[1.38]'
              : size === 'lg'
                ? 'scale-[1.28] group-hover:scale-[1.33]'
                : 'scale-[1.35] group-hover:scale-[1.42]'
          )}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'bg-ochre-soft/80 border border-sand flex items-center justify-center text-terracotta-deep shrink-0',
        dims[size] || dims.md,
        className
      )}
    >
      <ServiceIcon
        icon={category?.icon}
        className={size === 'lg' ? 'w-11 h-11' : 'w-8 h-8'}
      />
    </div>
  );
}
