export function formatPkr(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return 'Price TBD';
  return `PKR ${new Intl.NumberFormat('en-PK').format(Math.round(amount))}`;
}

export function formatRs(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return 'Coming Soon';
  return `Rs. ${new Intl.NumberFormat('en-PK').format(Math.round(amount))}`;
}

export function formatUsd(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return '';
  return `$${new Intl.NumberFormat('en-US').format(Math.round(amount))}`;
}

export function formatDate(input: string | Date | null | undefined): string {
  if (!input) return 'TBD';
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return String(input);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthYear(input: string | Date | null | undefined): string {
  if (!input) return 'Expected Soon';
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return String(input);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
  });
}

export function daysUntil(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const target = new Date(dateStr).getTime();
  if (Number.isNaN(target)) return null;
  const diff = target - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function safeImageUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (url.startsWith('/') || url.startsWith('https://') || url.startsWith('http://')) {
    return url;
  }
  return '';
}

export const SPEC_GROUP_LABELS: Record<string, string> = {
  general: 'General',
  display: 'Display',
  processor: 'Processor',
  memory: 'Memory',
  camera: 'Camera',
  battery: 'Battery',
  connectivity: 'Connectivity',
  features: 'Features',
};

export const SPEC_FIELD_LABELS: Record<string, string> = {
  os: 'Operating System',
  dimensions: 'Dimensions',
  weight: 'Weight',
  sim: 'SIM',
  network: 'Network',
  build: 'Build Materials',
  size: 'Screen Size',
  type: 'Display Technology',
  resolution: 'Resolution',
  refreshRate: 'Refresh Rate',
  protection: 'Protection',
  brightness: 'Peak Brightness',
  chipset: 'Chipset',
  cpu: 'CPU',
  gpu: 'GPU',
  process: 'Manufacturing Process',
  ram: 'RAM',
  storage: 'Internal Storage',
  expandable: 'Expandable Storage',
  storageType: 'Storage Standard',
  main: 'Main Camera',
  secondary: 'Secondary Cameras',
  front: 'Front Camera',
  video: 'Video Recording',
  features: 'Camera Features',
  capacity: 'Capacity',
  charging: 'Wired Charging',
  wirelessCharging: 'Wireless Charging',
  bands: '2G / 3G / 4G / 5G Bands',
  wifi: 'Wi-Fi',
  bluetooth: 'Bluetooth',
  gps: 'GPS',
  nfc: 'NFC',
  usb: 'USB',
  audioJack: '3.5mm Audio Jack',
  fingerprint: 'Fingerprint Sensor',
  faceUnlock: 'Face Unlock',
  sensors: 'Sensors',
  waterResistance: 'Water Resistance',
  colors: 'Available Colors',
};

export function availabilityLabel(status: string): string {
  switch (status) {
    case 'in_stock':
      return 'Available';
    case 'upcoming':
      return 'Upcoming';
    case 'rumored':
      return 'Rumored';
    case 'discontinued':
      return 'Discontinued';
    default:
      return 'Check Status';
  }
}

export function priceVerificationLabel(status: string): string {
  switch (status) {
    case 'verified':
      return 'Verified Market Price';
    case 'estimated':
      return 'Estimated Launch Price';
    default:
      return 'Pending Verification';
  }
}
