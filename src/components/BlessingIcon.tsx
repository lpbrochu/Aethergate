import React from 'react';
import {
  Coins,
  Crown,
  Eye,
  Flame,
  Heart,
  Hourglass,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { DigitalBlessing } from '../types';

export function BlessingIcon({
  icon,
  className = 'w-4 h-4',
}: {
  icon: DigitalBlessing['icon'];
  className?: string;
}): React.ReactElement {
  switch (icon) {
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'shield':
      return <Shield className={className} aria-hidden="true" />;
    case 'coins':
      return <Coins className={className} aria-hidden="true" />;
    case 'flame':
      return <Flame className={className} aria-hidden="true" />;
    case 'heart':
      return <Heart className={className} aria-hidden="true" />;
    case 'swords':
      return <Swords className={className} aria-hidden="true" />;
    case 'eye':
      return <Eye className={className} aria-hidden="true" />;
    case 'crown':
      return <Crown className={className} aria-hidden="true" />;
    case 'hourglass':
      return <Hourglass className={className} aria-hidden="true" />;
  }
}
