'use client';

import React, { useState } from 'react';
import { User, Building2, Users, Shield } from 'lucide-react';
import { TargetCategory, TargetStatus } from '@/lib/osint-types';
import { isValidHttpUrl } from '@/lib/osint-engine';

export interface AstryxAvatarProps {
  src?: string;
  alt: string;
  category?: TargetCategory;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  statusRing?: 'active' | 'surveillance' | 'monitored' | 'flagged' | 'cold' | 'archived';
  status?: TargetStatus;
  className?: string;
}

export function AstryxAvatar({
  src,
  alt,
  category = 'individual',
  size = 'md',
  statusRing,
  status,
  className = '',
}: AstryxAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const resolvedStatus = status || statusRing;
  const imageError = Boolean(src && failedSrc === src);
  const loaded = Boolean(src && loadedSrc === src);

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-11 h-11 text-xs',
    lg: 'w-16 h-16 text-sm',
    xl: 'w-20 h-20 text-base',
  };

  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
    xl: 'w-10 h-10',
  };

  const ringStyles: Record<string, string> = {
    active: 'ring-2 ring-emerald-400/80 ring-offset-2 ring-offset-[#080f1d]',
    surveillance: 'ring-2 ring-amber-400/80 ring-offset-2 ring-offset-[#080f1d]',
    monitored: 'ring-2 ring-cyan-400/80 ring-offset-2 ring-offset-[#080f1d]',
    flagged: 'ring-2 ring-rose-400/80 ring-offset-2 ring-offset-[#080f1d]',
    cold: 'ring-1 ring-white/20 ring-offset-1 ring-offset-[#080f1d]',
    archived: 'ring-1 ring-white/12 ring-offset-1 ring-offset-[#080f1d]',
  };

  const getFallbackIcon = () => {
    const isize = iconSizes[size];
    switch (category) {
      case 'company':
        return <Building2 className={isize} strokeWidth={1.5} />;
      case 'syndicate':
        return <Users className={isize} strokeWidth={1.5} />;
      case 'asset':
        return <Shield className={isize} strokeWidth={1.5} />;
      case 'individual':
      default:
        return <User className={isize} strokeWidth={1.5} />;
    }
  };

  const getInitials = (name: string) => {
    return name
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase())
      .join('');
  };

  const ringClass = resolvedStatus ? ringStyles[resolvedStatus] || '' : '';
  const hasValidUrl = isValidHttpUrl(src);

  if (!hasValidUrl || imageError) {
    return (
      <div
        className={`relative flex items-center justify-center font-mono font-bold rounded-2xl border border-white/12 bg-[#0b1426]/80 text-white/85 shadow-inner select-none ${sizeClasses[size]} ${ringClass} ${className}`}
        title={`Astryx Client Avatar: ${alt}`}
      >
        <span className="text-white/75">{getFallbackIcon()}</span>
        {alt && size !== 'sm' && (
          <span className="absolute bottom-1 right-1 text-[9px] font-mono text-cyan-200 bg-[#050912]/90 px-1 rounded border border-white/12">
            {getInitials(alt)}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/12 bg-[#0b1426]/80 shadow-inner select-none ${sizeClasses[size]} ${ringClass} ${className}`}
    >
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#080f1e]/80 animate-pulse text-white/60">
          {getFallbackIcon()}
        </div>
      )}
      <img
        key={src}
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onLoad={() => setLoadedSrc(src)}
        onError={() => setFailedSrc(src)}
        className={`w-full h-full object-cover transition-opacity duration-200 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
