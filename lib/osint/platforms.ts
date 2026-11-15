import { SocialPlatform } from '../osint-types';

export interface PlatformConfig {
  name: string;
  urlPrefix?: string;
  placeholder: string;
  category: 'social' | 'chat' | 'code' | 'web' | 'crypto' | 'contact';
}

export const PLATFORM_REGISTRY: Record<SocialPlatform, PlatformConfig> = {
  twitter: {
    name: 'X (Twitter)',
    urlPrefix: 'https://x.com/',
    placeholder: '@username or username',
    category: 'social',
  },
  telegram: {
    name: 'Telegram',
    urlPrefix: 'https://t.me/',
    placeholder: '@channel or username',
    category: 'chat',
  },
  github: {
    name: 'GitHub',
    urlPrefix: 'https://github.com/',
    placeholder: 'username or org',
    category: 'code',
  },
  linkedin: {
    name: 'LinkedIn',
    urlPrefix: 'https://linkedin.com/in/',
    placeholder: 'in/username or full URL',
    category: 'social',
  },
  instagram: {
    name: 'Instagram',
    urlPrefix: 'https://instagram.com/',
    placeholder: '@username',
    category: 'social',
  },
  tiktok: {
    name: 'TikTok',
    urlPrefix: 'https://tiktok.com/@',
    placeholder: '@username',
    category: 'social',
  },
  reddit: {
    name: 'Reddit',
    urlPrefix: 'https://reddit.com/user/',
    placeholder: 'u/username',
    category: 'social',
  },
  discord: {
    name: 'Discord',
    placeholder: 'username or user ID',
    category: 'chat',
  },
  youtube: {
    name: 'YouTube',
    urlPrefix: 'https://youtube.com/@',
    placeholder: '@channel or link',
    category: 'social',
  },
  facebook: {
    name: 'Facebook',
    urlPrefix: 'https://facebook.com/',
    placeholder: 'profile or page slug',
    category: 'social',
  },
  mastodon: {
    name: 'Mastodon',
    placeholder: '@user@instance.social or URL',
    category: 'social',
  },
  darkweb: {
    name: 'Tor / Darkweb',
    placeholder: 'http://...onion',
    category: 'web',
  },
  website: {
    name: 'Personal / Blog Site',
    placeholder: 'https://example.com',
    category: 'web',
  },
  email: {
    name: 'Email Address',
    urlPrefix: 'mailto:',
    placeholder: 'target@domain.tld',
    category: 'contact',
  },
  phone: {
    name: 'Phone / Signal',
    urlPrefix: 'tel:',
    placeholder: '+1-555-0199',
    category: 'contact',
  },
  crypto_btc: {
    name: 'Bitcoin (BTC)',
    urlPrefix: 'https://www.blockchain.com/explorer/addresses/btc/',
    placeholder: 'bc1... or 1...',
    category: 'crypto',
  },
  crypto_eth: {
    name: 'Ethereum (ETH)',
    urlPrefix: 'https://etherscan.io/address/',
    placeholder: '0x...',
    category: 'crypto',
  },
  crypto_xmr: {
    name: 'Monero (XMR)',
    urlPrefix: 'https://xmrchain.net/search?value=',
    placeholder: '4... or 8...',
    category: 'crypto',
  },
  custom: {
    name: 'Custom Service',
    placeholder: 'username, profile ID, or URL',
    category: 'web',
  },
};

export const PLATFORM_SELECT_OPTIONS = Object.entries(PLATFORM_REGISTRY).map(([value, meta]) => ({
  value,
  label: meta.name,
}));

export function getPlatformShortLabel(platform: SocialPlatform, customLabel?: string): string {
  if (platform === 'custom') return customLabel || 'slot';
  if (platform.startsWith('crypto_')) return platform.replace('crypto_', '');
  return platform.slice(0, 4);
}

/**
 * Format slot value into an external hyperlink.
 * Returns null if the value is purely an identifier that cannot be resolved directly.
 */
export function formatPlatformUrl(platform: SocialPlatform, value: string): string | null {
  if (!value || typeof value !== 'string') return null;
  const clean = value.trim();
  if (!clean) return null;

  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    return clean;
  }

  if (platform === 'email') {
    return `mailto:${clean.replace(/^mailto:/i, '')}`;
  }

  if (platform === 'phone') {
    return `tel:${clean.replace(/[^\d+]/g, '')}`;
  }

  if (platform === 'mastodon') {
    const parts = clean.replace(/^@/, '').split('@');
    if (parts.length === 2 && parts[0] && parts[1]) {
      return `https://${parts[1]}/@${parts[0]}`;
    }
    return null;
  }

  const config = PLATFORM_REGISTRY[platform];
  if (!config?.urlPrefix) return null;

  let stripped = clean.replace(/^[@/]+/, '');
  if (platform === 'telegram') stripped = stripped.replace(/^(www\.)?(t\.me|telegram\.me)\//i, '');
  if (platform === 'twitter') stripped = stripped.replace(/^(www\.)?(x\.com|twitter\.com)\//i, '');
  if (platform === 'github') stripped = stripped.replace(/^(www\.)?(github\.com)\//i, '');
  if (platform === 'instagram') stripped = stripped.replace(/^(www\.)?(instagram\.com)\//i, '');
  if (platform === 'tiktok') {
    stripped = stripped.replace(/^(www\.)?(tiktok\.com\/@|tiktok\.com)\//i, '').replace(/^@/, '');
  }
  if (platform === 'facebook') stripped = stripped.replace(/^(www\.)?(facebook\.com)\//i, '');

  if (platform === 'linkedin') {
    stripped = stripped.replace(/^(www\.)?linkedin\.com\//i, '');
    if (/^(company|school|showcase)\//i.test(stripped)) {
      return `https://linkedin.com/${stripped}`;
    }
    stripped = stripped.replace(/^in\//i, '');
    return `${config.urlPrefix}${stripped}`;
  }

  if (platform === 'reddit') {
    stripped = stripped.replace(/^(www\.)?reddit\.com\//i, '');
    if (/^(r|user|u)\//i.test(stripped)) {
      const normalized = stripped.replace(/^u\//i, 'user/');
      return `https://reddit.com/${normalized}`;
    }
    return `${config.urlPrefix}${stripped}`;
  }

  if (platform === 'youtube') {
    stripped = stripped.replace(/^(www\.)?youtube\.com\//i, '');
    if (/^(c|channel|user)\//i.test(stripped) || stripped.startsWith('@')) {
      return `https://youtube.com/${stripped}`;
    }
    return `${config.urlPrefix}${stripped}`;
  }

  return `${config.urlPrefix}${stripped}`;
}
