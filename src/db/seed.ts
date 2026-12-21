import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adPlacements,
  articles,
  brands,
  phonePriceHistory,
  redirects,
  siteSettings,
  smartphones,
  type ArticleContentBlock,
  type GroupedSpecifications,
} from './schema.ts';

const IMG = {
  hero: '/src/assets/images/hero_flagship_showcase_1797759757224.jpg',
  titanium: '/src/assets/images/phone_titanium_pro_1797759754944.jpg',
  ultra: '/src/assets/images/phone_ultra_ceramic_1797759755001.jpg',
  fold: '/src/assets/images/phone_foldable_horizon_1797759755506.jpg',
  mid: '/src/assets/images/phone_midrange_sage_1797759757989.jpg',
  editorial: '/src/assets/images/editorial_camera_test_1797759757148.jpg',
};

const SEED_BRANDS = [
  { name: 'Samsung', slug: 'samsung', country: 'South Korea', monogram: 'SM', accentColor: '#1428a0', isPopular: true, displayOrder: 1, description: 'Global smartphone leader delivering flagship Galaxy S, foldable Z series, and value-driven Galaxy A models widely supported across Pakistan.' },
  { name: 'Apple', slug: 'apple', country: 'United States', monogram: 'AP', accentColor: '#0f172a', isPopular: true, displayOrder: 2, description: 'Precision-engineered iPhone smartphones powered by Apple silicon, known for longevity, video capabilities, and strong resale value.' },
  { name: 'Xiaomi', slug: 'xiaomi', country: 'China', monogram: 'XM', accentColor: '#ea580c', isPopular: true, displayOrder: 3, description: 'Performance-focused flagship, Leica-tuned camera, and Redmi Note smartphones balancing aggressive hardware specifications with competitive pricing.' },
  { name: 'OnePlus', slug: 'oneplus', country: 'China', monogram: 'OP', accentColor: '#b91c1c', isPopular: true, displayOrder: 4, description: 'Fast-charging Android flagships and Nord mid-range phones celebrated for clean software responsiveness and vivid AMOLED displays.' },
  { name: 'Google', slug: 'google', country: 'United States', monogram: 'GG', accentColor: '#0369a1', isPopular: true, displayOrder: 5, description: 'Reference Android smartphones featuring computational photography, Tensor processors, and seven years of direct OS security updates.' },
  { name: 'Vivo', slug: 'vivo', country: 'China', monogram: 'VV', accentColor: '#1d4ed8', isPopular: true, displayOrder: 6, description: 'Imaging-first smartphones co-engineered with optics specialists alongside slim V-series portrait devices popular across South Asia.' },
  { name: 'Oppo', slug: 'oppo', country: 'China', monogram: 'OO', accentColor: '#047857', isPopular: true, displayOrder: 7, description: 'Design-forward smartphones spanning Reno portrait phones, durable A-series handsets, and Find X ultra-camera flagships.' },
  { name: 'Infinix', slug: 'infinix', country: 'Hong Kong', monogram: 'IX', accentColor: '#0f766e', isPopular: true, displayOrder: 8, description: 'High-value smartphones tailored for emerging markets, offering large batteries, fast displays, and accessible pricing across Pakistan.' },
  { name: 'Realme', slug: 'realme', country: 'China', monogram: 'RM', accentColor: '#ca8a04', isPopular: false, displayOrder: 9, description: 'Fast-charging mid-range and GT performance smartphones focused on display brightness and gaming value.' },
  { name: 'Tecno', slug: 'tecno', country: 'Hong Kong', monogram: 'TC', accentColor: '#2563eb', isPopular: false, displayOrder: 10, description: 'Accessible camera-centric Camon, Spark, and Pova series devices engineered for everyday battery endurance in Pakistan.' },
];

interface SeedPhone {
  brandSlug: string;
  name: string;
  modelNumber: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  mainImage: string;
  galleryImages: string[];
  releaseDate: string;
  announcementDate: string;
  availability: 'in_stock' | 'upcoming' | 'rumored' | 'discontinued';
  launchStatus: 'released' | 'announced' | 'upcoming';
  officialPricePkr: number | null;
  estimatedPricePkr: number | null;
  officialPriceUsd: number | null;
  ptaApproved: boolean;
  priceSource: string;
  priceVerified: 'verified' | 'estimated' | 'pending';
  isFeatured: boolean;
  isPopular: boolean;
  displayOrder: number;
  pros: string[];
  cons: string[];
  specs: GroupedSpecifications;
  keyRamGb: number;
  keyStorageGb: number;
  keyBatteryMah: number;
  keyCameraMp: number;
  keyDisplayInches: number;
  keyRefreshHz: number;
  keyHas5g: boolean;
  keyOs: string;
  keyChipset: string;
  releaseYear: number;
  priceHistory?: { previousPricePkr: number | null; newPricePkr: number; source: string; date: string }[];
}

const SEED_PHONES: SeedPhone[] = [
  {
    brandSlug: 'samsung',
    name: 'Samsung Galaxy S26 Ultra',
    modelNumber: 'SM-S948B',
    slug: 'samsung-galaxy-s26-ultra',
    shortDescription: 'Brushed titanium flagship with 200MP quad camera, anti-reflective LTPO AMOLED display, and Snapdragon 8 Elite Gen 5.',
    fullDescription: 'The Galaxy S26 Ultra refines Samsung’s productivity flagship with a lighter Grade 5 titanium frame, improved anti-reflective Gorilla Armor glass, and a faster next-generation silicon-carbon battery. Designed for power users, mobile photographers, and long-term owners with seven years of guaranteed Android updates.',
    mainImage: IMG.hero,
    galleryImages: [IMG.hero, IMG.titanium, IMG.editorial],
    releaseDate: '2026-02-07',
    announcementDate: '2026-01-22',
    availability: 'in_stock',
    launchStatus: 'released',
    officialPricePkr: 429999,
    estimatedPricePkr: null,
    officialPriceUsd: 1299,
    ptaApproved: true,
    priceSource: 'Samsung Pakistan Official Store',
    priceVerified: 'verified',
    isFeatured: true,
    isPopular: true,
    displayOrder: 1,
    pros: ['Class-leading anti-reflective 6.9-inch AMOLED screen', 'Versatile 200MP main plus dual telephoto optics', 'Seven years of OS and security updates', 'Built-in stylus productivity'],
    cons: ['Premium PKR pricing compared to rivals', 'Wired charging remains slower than Chinese flagships', 'No microSD expansion'],
    keyRamGb: 16,
    keyStorageGb: 512,
    keyBatteryMah: 5500,
    keyCameraMp: 200,
    keyDisplayInches: 6.9,
    keyRefreshHz: 120,
    keyHas5g: true,
    keyOs: 'Android 16',
    keyChipset: 'Snapdragon 8 Elite Gen 5',
    releaseYear: 2026,
    specs: {
      general: { os: 'Android 16, One UI 8', dimensions: '162.4 x 77.2 x 7.9 mm', weight: '214 g', sim: 'Dual Nano-SIM + eSIM', network: '5G / 4G LTE / 3G / 2G', build: 'Grade 5 Titanium frame, matte Gorilla Glass' },
      display: { size: '6.9 inches', type: 'Dynamic LTPO AMOLED 2X', resolution: '1440 x 3120 pixels', refreshRate: '1–120Hz adaptive', protection: 'Corning Gorilla Armor 2', brightness: '2800 nits peak' },
      processor: { chipset: 'Snapdragon 8 Elite Gen 5', cpu: 'Octa-core (2x 4.6 GHz + 6x 3.6 GHz)', gpu: 'Adreno 840', process: '3 nm' },
      memory: { ram: '12 GB / 16 GB', storage: '256 GB / 512 GB / 1 TB', expandable: 'No', storageType: 'UFS 4.1' },
      camera: { main: '200 MP, f/1.7, OIS, Laser AF', secondary: '50 MP 5x periscope + 50 MP ultrawide + 12 MP 3x telephoto', front: '12 MP, f/2.2, Dual Pixel AF', video: '8K@30fps, 4K@60/120fps HDR10+', features: 'LOG video, Raw Expert mode, Super Steady' },
      battery: { capacity: '5500 mAh', charging: '60W wired fast charging', wirelessCharging: '25W Qi2 wireless', type: 'Silicon-Carbon Li-Ion' },
      connectivity: { bands: 'SA/NSA/Sub6 5G, PTA band compatible', wifi: 'Wi-Fi 7 (802.11be)', bluetooth: 'Bluetooth 5.4', gps: 'Dual-band GPS, GLONASS, Galileo', nfc: 'Yes', usb: 'USB Type-C 3.2, DisplayPort', audioJack: 'No' },
      features: { fingerprint: 'Ultrasonic under-display', faceUnlock: 'Yes (2D)', sensors: 'Accelerometer, Gyro, Compass, Barometer', waterResistance: 'IP68 dust & water resistant', colors: 'Titanium Natural, Titanium Graphite, Titanium Ice' },
    },
    priceHistory: [
      { previousPricePkr: null, newPricePkr: 449999, source: 'Launch Retail Price', date: '2026-02-07' },
      { previousPricePkr: 449999, newPricePkr: 439999, source: 'Authorized Dealer Survey', date: '2026-05-15' },
      { previousPricePkr: 439999, newPricePkr: 434999, source: 'Karachi & Lahore Market Check', date: '2026-08-20' },
      { previousPricePkr: 434999, newPricePkr: 429999, source: 'Samsung Pakistan Official Store', date: '2026-11-10' },
    ],
  },
  {
    brandSlug: 'apple',
    name: 'Apple iPhone 17 Pro Max',
    modelNumber: 'A3412',
    slug: 'apple-iphone-17-pro-max',
    shortDescription: 'Precision titanium smartphone with A19 Pro chip, 48MP triple camera array, and industry-leading ProRes video recording.',
    fullDescription: 'The iPhone 17 Pro Max delivers sustained efficiency from Apple’s 3nm A19 Pro chip, upgrades all three rear cameras to 48MP sensors, and brings longer multi-day battery life alongside an exceptionally bright outdoor OLED panel.',
    mainImage: IMG.titanium,
    galleryImages: [IMG.titanium, IMG.hero],
    releaseDate: '2025-09-22',
    announcementDate: '2025-09-09',
    availability: 'in_stock',
    launchStatus: 'released',
    officialPricePkr: 489999,
    estimatedPricePkr: null,
    officialPriceUsd: 1199,
    ptaApproved: true,
    priceSource: 'Mercantile / Authorized Reseller',
    priceVerified: 'verified',
    isFeatured: false,
    isPopular: true,
    displayOrder: 2,
    pros: ['Unmatched 4K ProRes Log video workflow', 'Consistent long-term iOS performance and resale value', 'Upgraded 48MP telephoto lens', 'All-day battery efficiency'],
    cons: ['High official PTA-approved price in Pakistan', 'Charging speed lags Android flagships', 'eSIM-only variants in some import regions'],
    keyRamGb: 12,
    keyStorageGb: 256,
    keyBatteryMah: 4850,
    keyCameraMp: 48,
    keyDisplayInches: 6.9,
    keyRefreshHz: 120,
    keyHas5g: true,
    keyOs: 'iOS 19',
    keyChipset: 'Apple A19 Pro',
    releaseYear: 2025,
    specs: {
      general: { os: 'iOS 19', dimensions: '163.0 x 77.6 x 8.2 mm', weight: '225 g', sim: 'Nano-SIM + eSIM (Global)', network: '5G / 4G LTE / 3G / 2G', build: 'Titanium frame, Ceramic Shield front' },
      display: { size: '6.9 inches', type: 'LTPO Super Retina XDR OLED', resolution: '1320 x 2868 pixels', refreshRate: '1–120Hz ProMotion', protection: 'Ceramic Shield (2nd Gen)', brightness: '2600 nits peak' },
      processor: { chipset: 'Apple A19 Pro', cpu: '6-core CPU', gpu: '6-core Apple GPU', process: '3 nm' },
      memory: { ram: '12 GB', storage: '256 GB / 512 GB / 1 TB', expandable: 'No', storageType: 'NVMe' },
      camera: { main: '48 MP, f/1.78, sensor-shift OIS', secondary: '48 MP 5x tetraprism + 48 MP ultrawide', front: '24 MP TrueDepth, f/1.9', video: '4K@120fps Dolby Vision, ProRes Log', features: 'Photonic Engine, Spatial Video' },
      battery: { capacity: '4850 mAh', charging: '35W wired fast charging', wirelessCharging: '25W MagSafe / Qi2', type: 'Li-Ion' },
      connectivity: { bands: '5G Sub-6, Gigabit LTE', wifi: 'Wi-Fi 7', bluetooth: 'Bluetooth 5.4', gps: 'Dual-frequency GPS', nfc: 'Yes', usb: 'USB Type-C 3.2 (10Gbps)', audioJack: 'No' },
      features: { fingerprint: 'No', faceUnlock: 'Face ID (3D)', sensors: 'LiDAR, Gyro, Proximity, Barometer', waterResistance: 'IP68 (6m / 30 min)', colors: 'Natural Titanium, Slate Black, Sand Titanium' },
    },
    priceHistory: [
      { previousPricePkr: null, newPricePkr: 519999, source: 'Official Launch Import', date: '2025-10-01' },
      { previousPricePkr: 519999, newPricePkr: 504999, source: 'Authorized Reseller Update', date: '2026-02-14' },
      { previousPricePkr: 504999, newPricePkr: 489999, source: 'Mercantile / Authorized Reseller', date: '2026-09-28' },
    ],
  },
  {
    brandSlug: 'xiaomi',
    name: 'Xiaomi 16 Ultra',
    modelNumber: '2602BPN68G',
    slug: 'xiaomi-16-ultra',
    shortDescription: 'Ceramic-backed photography flagship packing a 1-inch main sensor, periscope telephoto, and 90W rapid charging.',
    fullDescription: 'Built around a precision circular optics island, the Xiaomi 16 Ultra targets serious mobile photographers with a variable-aperture 1-inch sensor, 200MP periscope zoom lens, and a massive silicon-carbon battery capable of topping up rapidly.',
    mainImage: IMG.ultra,
    galleryImages: [IMG.ultra, IMG.editorial],
    releaseDate: '2026-03-10',
    announcementDate: '2026-02-24',
    availability: 'in_stock',
    launchStatus: 'released',
    officialPricePkr: 349999,
    estimatedPricePkr: null,
    officialPriceUsd: 1099,
    ptaApproved: true,
    priceSource: 'MiStore Pakistan',
    priceVerified: 'verified',
    isFeatured: false,
    isPopular: true,
    displayOrder: 3,
    pros: ['Standout 1-inch main camera & periscope zoom', 'Huge 6000 mAh battery with 90W wired charging', 'Sharp LTPO 2K OLED display'],
    cons: ['Large camera module adds top-heavy weight', 'HyperOS includes minor preinstalled apps'],
    keyRamGb: 16,
    keyStorageGb: 512,
    keyBatteryMah: 6000,
    keyCameraMp: 200,
    keyDisplayInches: 6.73,
    keyRefreshHz: 120,
    keyHas5g: true,
    keyOs: 'Android 16',
    keyChipset: 'Snapdragon 8 Elite Gen 5',
    releaseYear: 2026,
    specs: {
      general: { os: 'Android 16, HyperOS 3', dimensions: '161.8 x 75.3 x 9.1 mm', weight: '226 g', sim: 'Dual Nano-SIM + eSIM', network: '5G / 4G LTE / 3G / 2G', build: 'Ceramic back, aluminum frame' },
      display: { size: '6.73 inches', type: 'LTPO AMOLED', resolution: '1440 x 3200 pixels', refreshRate: '1–120Hz', protection: 'Xiaomi Shield Glass', brightness: '3200 nits peak' },
      processor: { chipset: 'Snapdragon 8 Elite Gen 5', cpu: 'Octa-core', gpu: 'Adreno 840', process: '3 nm' },
      memory: { ram: '16 GB', storage: '512 GB / 1 TB', expandable: 'No', storageType: 'UFS 4.1' },
      camera: { main: '50 MP 1-inch sensor, variable f/1.6–4.0, OIS', secondary: '200 MP 4.3x periscope + 50 MP ultrawide + 50 MP 3x', front: '32 MP, f/2.0', video: '8K@30fps, 4K@120fps 10-bit Log', features: 'Optical monochrome filter, Pro RAW' },
      battery: { capacity: '6000 mAh', charging: '90W wired HyperCharge', wirelessCharging: '80W wireless', type: 'Silicon-Carbon Li-Ion' },
      connectivity: { bands: 'Global 5G bands', wifi: 'Wi-Fi 7', bluetooth: 'Bluetooth 5.4', gps: 'Dual-band GPS', nfc: 'Yes', usb: 'USB Type-C 3.2', audioJack: 'No' },
      features: { fingerprint: 'Ultrasonic under-display', faceUnlock: 'Yes', sensors: 'IR blaster, Color spectrum, Gyro', waterResistance: 'IP68', colors: 'Obsidian Slate, Matte Silver' },
    },
    priceHistory: [
      { previousPricePkr: null, newPricePkr: 369999, source: 'Launch Pre-order', date: '2026-03-10' },
      { previousPricePkr: 369999, newPricePkr: 359999, source: 'MiStore Pakistan', date: '2026-06-18' },
      { previousPricePkr: 359999, newPricePkr: 349999, source: 'MiStore Pakistan', date: '2026-10-05' },
    ],
  },
  {
    brandSlug: 'samsung',
    name: 'Samsung Galaxy Z Fold 8',
    modelNumber: 'SM-F976B',
    slug: 'samsung-galaxy-z-fold-8',
    shortDescription: 'Ultra-thin graphite foldable with precision-machined hinge, expansive 8-inch inner OLED, and full flagship optics.',
    fullDescription: 'Engineered to close completely flat at under 9mm, the Galaxy Z Fold 8 brings flagship productivity to a pocketable book-style foldable form factor with reinforced titanium hinge architecture and improved crease suppression.',
    mainImage: IMG.fold,
    galleryImages: [IMG.fold, IMG.hero],
    releaseDate: '2026-08-12',
    announcementDate: '2026-07-24',
    availability: 'in_stock',
    launchStatus: 'released',
    officialPricePkr: 579999,
    estimatedPricePkr: null,
    officialPriceUsd: 1799,
    ptaApproved: true,
    priceSource: 'Samsung Pakistan Official Store',
    priceVerified: 'verified',
    isFeatured: false,
    isPopular: true,
    displayOrder: 4,
    pros: ['Thinnest book-style hinge design yet', 'Expansive 8.0-inch multitasking canvas', 'Solid IP48 water & particle rating'],
    cons: ['Very expensive flagship tier', 'Charging speed capped at 45W'],
    keyRamGb: 16,
    keyStorageGb: 512,
    keyBatteryMah: 5000,
    keyCameraMp: 200,
    keyDisplayInches: 8.0,
    keyRefreshHz: 120,
    keyHas5g: true,
    keyOs: 'Android 16',
    keyChipset: 'Snapdragon 8 Elite Gen 5',
    releaseYear: 2026,
    specs: {
      general: { os: 'Android 16, One UI 8', dimensions: '158.2 x 143.1 x 4.2 mm (unfolded)', weight: '215 g', sim: 'Nano-SIM + Dual eSIM', network: '5G / 4G LTE / 3G / 2G', build: 'Armor Aluminum hinge, Gorilla Glass Victus 2' },
      display: { size: '8.0 inches (main) / 6.5 inches (cover)', type: 'Foldable Dynamic LTPO AMOLED 2X', resolution: '1968 x 2184 pixels', refreshRate: '1–120Hz', protection: 'Ultra Thin Glass (UTG)', brightness: '2600 nits peak' },
      processor: { chipset: 'Snapdragon 8 Elite Gen 5', cpu: 'Octa-core', gpu: 'Adreno 840', process: '3 nm' },
      memory: { ram: '16 GB', storage: '512 GB / 1 TB', expandable: 'No', storageType: 'UFS 4.1' },
      camera: { main: '200 MP, f/1.7, OIS', secondary: '12 MP ultrawide + 10 MP 3x telephoto', front: '10 MP cover + 10 MP inner', video: '8K@30fps, 4K@60fps', features: 'FlexCam capture, Dual preview' },
      battery: { capacity: '5000 mAh', charging: '45W wired', wirelessCharging: '15W wireless', type: 'Dual-cell Li-Ion' },
      connectivity: { bands: '5G Sub-6', wifi: 'Wi-Fi 7', bluetooth: 'Bluetooth 5.4', gps: 'Yes', nfc: 'Yes', usb: 'USB Type-C 3.2', audioJack: 'No' },
      features: { fingerprint: 'Side-mounted capacitive', faceUnlock: 'Yes', sensors: 'Hall, Barometer, Gyro', waterResistance: 'IP48', colors: 'Graphite Shadow, Silver Mist' },
    },
    priceHistory: [
      { previousPricePkr: null, newPricePkr: 589999, source: 'Launch Retail Price', date: '2026-08-12' },
      { previousPricePkr: 589999, newPricePkr: 579999, source: 'Samsung Pakistan Official Store', date: '2026-11-04' },
    ],
  },
  {
    brandSlug: 'oneplus',
    name: 'OnePlus 14',
    modelNumber: 'CPH2749',
    slug: 'oneplus-14',
    shortDescription: 'Clean-software flagship with 6100 mAh battery, 100W fast charging, and bright flat LTPO OLED screen.',
    fullDescription: 'OnePlus 14 delivers flagship silicon, a remarkably balanced flat OLED screen, and multi-day stamina at a significantly sharper price point than traditional ultra-premium competitors.',
    mainImage: IMG.mid,
    galleryImages: [IMG.mid, IMG.ultra],
    releaseDate: '2026-01-18',
    announcementDate: '2026-01-05',
    availability: 'in_stock',
    launchStatus: 'released',
    officialPricePkr: 249999,
    estimatedPricePkr: null,
    officialPriceUsd: 799,
    ptaApproved: true,
    priceSource: 'Verified Distributor Listing',
    priceVerified: 'verified',
    isFeatured: false,
    isPopular: true,
    displayOrder: 5,
    pros: ['Superb battery endurance and 100W charging', 'Smooth, clutter-free OxygenOS interface', 'Strong flagship price-to-performance ratio'],
    cons: ['Limited official brick-and-mortar retail network in Pakistan', 'Ultrawide camera lags main sensor at night'],
    keyRamGb: 16,
    keyStorageGb: 256,
    keyBatteryMah: 6100,
    keyCameraMp: 50,
    keyDisplayInches: 6.78,
    keyRefreshHz: 120,
    keyHas5g: true,
    keyOs: 'Android 16',
    keyChipset: 'Snapdragon 8 Elite Gen 5',
    releaseYear: 2026,
    specs: {
      general: { os: 'Android 16, OxygenOS 16', dimensions: '162.1 x 75.8 x 8.4 mm', weight: '208 g', sim: 'Dual Nano-SIM + eSIM', network: '5G / 4G LTE' },
      display: { size: '6.78 inches', type: 'LTPO AMOLED', resolution: '1264 x 2780 pixels', refreshRate: '1–120Hz', protection: 'Gorilla Glass Victus 2', brightness: '3000 nits peak' },
      processor: { chipset: 'Snapdragon 8 Elite Gen 5', cpu: 'Octa-core', gpu: 'Adreno 840', process: '3 nm' },
      memory: { ram: '12 GB / 16 GB', storage: '256 GB / 512 GB', expandable: 'No', storageType: 'UFS 4.0' },
      camera: { main: '50 MP, f/1.6, OIS', secondary: '50 MP 3x telephoto + 50 MP ultrawide', front: '32 MP', video: '4K@60fps Dolby Vision' },
      battery: { capacity: '6100 mAh', charging: '100W SuperVOOC wired', wirelessCharging: '50W AirVOOC', type: 'Silicon-Carbon' },
      connectivity: { bands: '5G SA/NSA', wifi: 'Wi-Fi 7', bluetooth: 'Bluetooth 5.4', gps: 'Dual-band GPS', nfc: 'Yes', usb: 'USB Type-C 3.2', audioJack: 'No' },
      features: { fingerprint: 'Ultrasonic under-display', faceUnlock: 'Yes', sensors: 'IR blaster, Gyro, Compass', waterResistance: 'IP69', colors: 'Silver Mist, Obsidian Black' },
    },
    priceHistory: [
      { previousPricePkr: null, newPricePkr: 264999, source: 'Initial Import Survey', date: '2026-01-24' },
      { previousPricePkr: 264999, newPricePkr: 249999, source: 'Verified Distributor Listing', date: '2026-09-12' },
    ],
  },
  {
    brandSlug: 'google',
    name: 'Google Pixel 10 Pro',
    modelNumber: 'G4QUR',
    slug: 'google-pixel-10-pro',
    shortDescription: 'Compact flagship camera specialist running clean Android with Tensor G5 silicon and 7-year OS update promise.',
    fullDescription: 'The Pixel 10 Pro combines one-handed ergonomics with Google’s reliable computational camera pipeline, upgraded TSMC-built Tensor G5 efficiency, and timely direct software releases.',
    mainImage: IMG.titanium,
    galleryImages: [IMG.titanium, IMG.editorial],
    releaseDate: '2025-10-14',
    announcementDate: '2025-08-20',
    availability: 'in_stock',
    launchStatus: 'released',
    officialPricePkr: 319999,
    estimatedPricePkr: null,
    officialPriceUsd: 999,
    ptaApproved: false,
    priceSource: 'Non-PTA Import Market Estimate',
    priceVerified: 'verified',
    isFeatured: false,
    isPopular: true,
    displayOrder: 6,
    pros: ['Consistent point-and-shoot photography', 'Clean Android experience with rapid updates', 'Refined compact 6.3-inch flagship footprint'],
    cons: ['No official Google retail presence in Pakistan', 'Charging speed modest compared to peers'],
    keyRamGb: 16,
    keyStorageGb: 256,
    keyBatteryMah: 4900,
    keyCameraMp: 50,
    keyDisplayInches: 6.3,
    keyRefreshHz: 120,
    keyHas5g: true,
    keyOs: 'Android 16',
    keyChipset: 'Google Tensor G5',
    releaseYear: 2025,
    specs: {
      general: { os: 'Android 16', dimensions: '152.8 x 72.0 x 8.5 mm', weight: '199 g', sim: 'Nano-SIM + eSIM', network: '5G / 4G LTE' },
      display: { size: '6.3 inches', type: 'Super Actua LTPO OLED', resolution: '1280 x 2856 pixels', refreshRate: '1–120Hz', protection: 'Gorilla Glass Victus 2', brightness: '3000 nits peak' },
      processor: { chipset: 'Google Tensor G5', cpu: 'Octa-core', gpu: 'PowerVR DXT', process: '3 nm' },
      memory: { ram: '16 GB', storage: '128 GB / 256 GB / 512 GB', expandable: 'No', storageType: 'UFS 4.0' },
      camera: { main: '50 MP Octa PD, f/1.68, OIS', secondary: '48 MP 5x periscope + 48 MP ultrawide', front: '42 MP ultrawide', video: '4K@60fps HDR' },
      battery: { capacity: '4900 mAh', charging: '30W wired', wirelessCharging: '15W Qi2', type: 'Li-Ion' },
      connectivity: { bands: '5G Sub-6', wifi: 'Wi-Fi 7', bluetooth: 'Bluetooth 5.4', gps: 'Dual-band GPS', nfc: 'Yes', usb: 'USB Type-C 3.2', audioJack: 'No' },
      features: { fingerprint: 'Ultrasonic under-display', faceUnlock: 'Class 3 Face Unlock', sensors: 'Temperature sensor, Barometer, Gyro', waterResistance: 'IP68', colors: 'Porcelain, Obsidian, Slate' },
    },
  },
  {
    brandSlug: 'samsung',
    name: 'Samsung Galaxy A56 5G',
    modelNumber: 'SM-A566E',
    slug: 'samsung-galaxy-a56-5g',
    shortDescription: 'Balanced upper-midrange 5G smartphone with aluminum edges, IP67 durability, and 120Hz Super AMOLED display.',
    fullDescription: 'The Galaxy A56 5G anchors the mid-range segment in Pakistan with strong official warranty backing, crisp daylight photography, dependable battery life, and extended security patching.',
    mainImage: IMG.mid,
    galleryImages: [IMG.mid],
    releaseDate: '2026-03-22',
    announcementDate: '2026-03-02',
    availability: 'in_stock',
    launchStatus: 'released',
    officialPricePkr: 129999,
    estimatedPricePkr: null,
    officialPriceUsd: 449,
    ptaApproved: true,
    priceSource: 'Samsung Pakistan Official Store',
    priceVerified: 'verified',
    isFeatured: false,
    isPopular: true,
    displayOrder: 7,
    pros: ['Bright 120Hz Super AMOLED display', 'IP67 water and dust resistance', 'Strong resale & official warranty network'],
    cons: ['No charger inside the box', 'No dedicated telephoto lens'],
    keyRamGb: 8,
    keyStorageGb: 256,
    keyBatteryMah: 5000,
    keyCameraMp: 50,
    keyDisplayInches: 6.7,
    keyRefreshHz: 120,
    keyHas5g: true,
    keyOs: 'Android 16',
    keyChipset: 'Exynos 1580',
    releaseYear: 2026,
    specs: {
      general: { os: 'Android 16, One UI 8', dimensions: '162.2 x 77.5 x 7.4 mm', weight: '198 g', sim: 'Dual Nano-SIM + eSIM', network: '5G / 4G LTE' },
      display: { size: '6.7 inches', type: 'Super AMOLED', resolution: '1080 x 2340 pixels', refreshRate: '120Hz', protection: 'Gorilla Glass Victus+', brightness: '1900 nits HBM' },
      processor: { chipset: 'Exynos 1580', cpu: 'Octa-core', gpu: 'Xclipse 540', process: '4 nm' },
      memory: { ram: '8 GB / 12 GB', storage: '128 GB / 256 GB', expandable: 'No', storageType: 'UFS 3.1' },
      camera: { main: '50 MP, f/1.8, OIS', secondary: '12 MP ultrawide + 5 MP macro', front: '12 MP', video: '4K@30fps' },
      battery: { capacity: '5000 mAh', charging: '45W wired', wirelessCharging: 'No', type: 'Li-Ion' },
      connectivity: { bands: '5G Sub-6', wifi: 'Wi-Fi 6', bluetooth: 'Bluetooth 5.3', gps: 'GPS, GLONASS', nfc: 'Yes', usb: 'USB Type-C 2.0', audioJack: 'No' },
      features: { fingerprint: 'Optical under-display', faceUnlock: 'Yes', sensors: 'Gyro, Compass, Proximity', waterResistance: 'IP67', colors: 'Awesome Silver, Awesome Graphite' },
    },
    priceHistory: [
      { previousPricePkr: null, newPricePkr: 139999, source: 'Launch Retail Price', date: '2026-03-22' },
      { previousPricePkr: 139999, newPricePkr: 134999, source: 'Dealer Survey', date: '2026-07-02' },
      { previousPricePkr: 134999, newPricePkr: 129999, source: 'Samsung Pakistan Official Store', date: '2026-10-19' },
    ],
  },
  {
    brandSlug: 'xiaomi',
    name: 'Redmi Note 15 Pro+ 5G',
    modelNumber: '25090RA98G',
    slug: 'redmi-note-15-pro-plus-5g',
    shortDescription: 'Value powerhouse combining IP69 protection, 6200 mAh battery, curved 1.5K AMOLED, and 90W fast charging.',
    fullDescription: 'Redmi Note 15 Pro+ focuses on practical durability and fast-charging stamina for Pakistani buyers seeking flagship-like display clarity without crossing PKR 150,000.',
    mainImage: IMG.ultra,
    galleryImages: [IMG.ultra, IMG.mid],
    releaseDate: '2026-04-06',
    announcementDate: '2026-03-19',
    availability: 'in_stock',
    launchStatus: 'released',
    officialPricePkr: 114999,
    estimatedPricePkr: null,
    officialPriceUsd: 389,
    ptaApproved: true,
    priceSource: 'MiStore Pakistan',
    priceVerified: 'verified',
    isFeatured: false,
    isPopular: false,
    displayOrder: 8,
    pros: ['6200 mAh battery delivers two-day endurance', 'IP68/IP69 water protection at mid-range pricing', 'Charger included in box'],
    cons: ['Secondary macro lens is basic', 'Curved edges prone to accidental touches'],
    keyRamGb: 12,
    keyStorageGb: 256,
    keyBatteryMah: 6200,
    keyCameraMp: 200,
    keyDisplayInches: 6.67,
    keyRefreshHz: 120,
    keyHas5g: true,
    keyOs: 'Android 15',
    keyChipset: 'Snapdragon 7s Gen 4',
    releaseYear: 2026,
    specs: {
      general: { os: 'Android 15, HyperOS 2', dimensions: '162.5 x 74.7 x 8.7 mm', weight: '205 g', sim: 'Dual Nano-SIM', network: '5G / 4G LTE' },
      display: { size: '6.67 inches', type: 'AMOLED 1.5K', resolution: '1220 x 2712 pixels', refreshRate: '120Hz', protection: 'Gorilla Glass Victus 2', brightness: '3000 nits peak' },
      processor: { chipset: 'Snapdragon 7s Gen 4', cpu: 'Octa-core', gpu: 'Adreno 810', process: '4 nm' },
      memory: { ram: '8 GB / 12 GB', storage: '256 GB / 512 GB', expandable: 'No', storageType: 'UFS 2.2' },
      camera: { main: '200 MP, f/1.65, OIS', secondary: '8 MP ultrawide + 2 MP macro', front: '20 MP', video: '4K@30fps' },
      battery: { capacity: '6200 mAh', charging: '90W wired', wirelessCharging: 'No', type: 'Silicon-Carbon' },
      connectivity: { bands: '5G Sub-6', wifi: 'Wi-Fi 6', bluetooth: 'Bluetooth 5.4', gps: 'GPS, GLONASS', nfc: 'Yes', usb: 'USB Type-C 2.0', audioJack: 'No' },
      features: { fingerprint: 'Optical under-display', faceUnlock: 'Yes', sensors: 'IR blaster, Gyro', waterResistance: 'IP69', colors: 'Frost Blue, Midnight Black' },
    },
  },
  {
    brandSlug: 'vivo',
    name: 'Vivo V50 5G',
    modelNumber: 'V2427',
    slug: 'vivo-v50-5g',
    shortDescription: 'Ultra-slim portrait specialist featuring dual 50MP cameras, Aura Light ring flash, and 6000 mAh battery.',
    fullDescription: 'Slim enough to forget in a pocket despite a 6000 mAh battery, the Vivo V50 brings studio-styled portrait lighting and balanced mid-range performance backed by widespread retail availability in Pakistan.',
    mainImage: IMG.mid,
    galleryImages: [IMG.mid],
    releaseDate: '2026-02-28',
    announcementDate: '2026-02-17',
    availability: 'in_stock',
    launchStatus: 'released',
    officialPricePkr: 139999,
    estimatedPricePkr: null,
    officialPriceUsd: 429,
    ptaApproved: true,
    priceSource: 'Vivo Pakistan Authorized Retail',
    priceVerified: 'verified',
    isFeatured: false,
    isPopular: false,
    displayOrder: 9,
    pros: ['Standout portrait photography & Aura Light', 'Slim body housing a 6000 mAh cell', 'Fast 90W charging included'],
    cons: ['Mono-style low-light ultrawide softness', 'Price overlaps flagship killers'],
    keyRamGb: 12,
    keyStorageGb: 256,
    keyBatteryMah: 6000,
    keyCameraMp: 50,
    keyDisplayInches: 6.77,
    keyRefreshHz: 120,
    keyHas5g: true,
    keyOs: 'Android 15',
    keyChipset: 'Snapdragon 7 Gen 3',
    releaseYear: 2026,
    specs: {
      general: { os: 'Android 15, Funtouch OS 15', dimensions: '163.3 x 76.7 x 7.4 mm', weight: '189 g', sim: 'Dual Nano-SIM', network: '5G / 4G LTE' },
      display: { size: '6.77 inches', type: 'AMOLED', resolution: '1080 x 2392 pixels', refreshRate: '120Hz', protection: 'Diamond Shield Glass', brightness: '4500 nits local peak' },
      processor: { chipset: 'Snapdragon 7 Gen 3', cpu: 'Octa-core', gpu: 'Adreno 720', process: '4 nm' },
      memory: { ram: '12 GB', storage: '256 GB / 512 GB', expandable: 'No', storageType: 'UFS 2.2' },
      camera: { main: '50 MP, f/1.88, OIS', secondary: '50 MP ultrawide', front: '50 MP AF', video: '4K@30fps' },
      battery: { capacity: '6000 mAh', charging: '90W FlashCharge', wirelessCharging: 'No', type: 'Silicon-Carbon' },
      connectivity: { bands: '5G Sub-6', wifi: 'Wi-Fi 6', bluetooth: 'Bluetooth 5.4', gps: 'GPS', nfc: 'Yes', usb: 'USB Type-C 2.0', audioJack: 'No' },
      features: { fingerprint: 'Optical under-display', faceUnlock: 'Yes', sensors: 'Gyro, Compass', waterResistance: 'IP68/IP69', colors: 'Titanium Gray, Satin Blue' },
    },
  },
  {
    brandSlug: 'infinix',
    name: 'Infinix Note 50 Pro',
    modelNumber: 'X6855',
    slug: 'infinix-note-50-pro',
    shortDescription: 'Metal-framed budget standout with 144Hz AMOLED screen, 90W fast charging, and wireless MagCharge support.',
    fullDescription: 'Infinix Note 50 Pro pushes metal frame design and fast wireless charging into the accessible PKR 75,000 bracket, making it one of Pakistan’s most practical daily drivers under 80k.',
    mainImage: IMG.mid,
    galleryImages: [IMG.mid],
    releaseDate: '2026-03-14',
    announcementDate: '2026-03-03',
    availability: 'in_stock',
    launchStatus: 'released',
    officialPricePkr: 74999,
    estimatedPricePkr: null,
    officialPriceUsd: 249,
    ptaApproved: true,
    priceSource: 'Infinix Pakistan Official Store',
    priceVerified: 'verified',
    isFeatured: false,
    isPopular: false,
    displayOrder: 10,
    pros: ['Aluminum alloy frame feels well above its price', '144Hz AMOLED screen with crisp colors', 'Includes wired & magnetic wireless charging'],
    cons: ['4G-only chipset in base regional SKU', 'Software updates shorter than Samsung'],
    keyRamGb: 12,
    keyStorageGb: 256,
    keyBatteryMah: 5200,
    keyCameraMp: 50,
    keyDisplayInches: 6.78,
    keyRefreshHz: 144,
    keyHas5g: false,
    keyOs: 'Android 15',
    keyChipset: 'MediaTek Helio G100 Ultimate',
    releaseYear: 2026,
    specs: {
      general: { os: 'Android 15, XOS 15', dimensions: '163.3 x 74.4 x 7.3 mm', weight: '198 g', sim: 'Dual Nano-SIM', network: '4G LTE / 3G / 2G' },
      display: { size: '6.78 inches', type: 'AMOLED', resolution: '1080 x 2436 pixels', refreshRate: '144Hz', brightness: '1300 nits peak' },
      processor: { chipset: 'MediaTek Helio G100 Ultimate', cpu: 'Octa-core', gpu: 'Mali-G57 MC2', process: '6 nm' },
      memory: { ram: '8 GB / 12 GB', storage: '256 GB', expandable: 'No', storageType: 'UFS 2.2' },
      camera: { main: '50 MP, f/1.88, OIS', secondary: '8 MP ultrawide', front: '32 MP', video: '1440p@30fps' },
      battery: { capacity: '5200 mAh', charging: '90W wired', wirelessCharging: '30W MagCharge', type: 'Li-Ion' },
      connectivity: { bands: '4G LTE', wifi: 'Wi-Fi 5', bluetooth: 'Bluetooth 5.4', gps: 'GPS', nfc: 'Yes', usb: 'USB Type-C 2.0', audioJack: 'No' },
      features: { fingerprint: 'Optical under-display', faceUnlock: 'Yes', sensors: 'Gyro, IR blaster', waterResistance: 'IP64', colors: 'Titanium Grey, Enchanted Silver' },
    },
  },
  // Upcoming Phones (clearly labeled estimated!)
  {
    brandSlug: 'samsung',
    name: 'Samsung Galaxy S27 Ultra',
    modelNumber: 'SM-S958B (Expected)',
    slug: 'samsung-galaxy-s27-ultra',
    shortDescription: 'Expected 2027 flagship tipped to introduce a next-gen 2nm chipset, brighter display, and larger battery capacity.',
    fullDescription: 'Early supply-chain reports suggest the Galaxy S27 Ultra will refine thermal dissipation, adopt a next-generation 2nm mobile platform, and expand optical telephoto zoom capabilities. All specifications and pricing below remain preliminary estimates pending official announcement.',
    mainImage: IMG.hero,
    galleryImages: [IMG.hero],
    releaseDate: '2027-02-05',
    announcementDate: '2027-01-21',
    availability: 'upcoming',
    launchStatus: 'upcoming',
    officialPricePkr: null,
    estimatedPricePkr: 465000,
    officialPriceUsd: 1349,
    ptaApproved: true,
    priceSource: 'Preliminary Analyst Estimate',
    priceVerified: 'estimated',
    isFeatured: false,
    isPopular: false,
    displayOrder: 11,
    pros: ['Expected 2nm flagship efficiency leap', 'Projected silicon-carbon battery upgrade'],
    cons: ['Final specifications not yet officially confirmed', 'Expected launch pricing remains high'],
    keyRamGb: 16,
    keyStorageGb: 512,
    keyBatteryMah: 5800,
    keyCameraMp: 200,
    keyDisplayInches: 6.9,
    keyRefreshHz: 144,
    keyHas5g: true,
    keyOs: 'Android 17',
    keyChipset: 'Next-Gen 2nm Flagship SoC (Expected)',
    releaseYear: 2027,
    specs: {
      general: { os: 'Android 17 (Expected)', network: '5G / 4G LTE', sim: 'Dual Nano-SIM + eSIM' },
      display: { size: '6.9 inches (Expected)', type: 'LTPO AMOLED 2X', refreshRate: '1–144Hz (Expected)' },
      processor: { chipset: 'Next-Gen 2nm Flagship SoC (Expected)', process: '2 nm' },
      memory: { ram: '16 GB (Expected)', storage: '256 GB / 512 GB / 1 TB' },
      camera: { main: '200 MP upgraded sensor (Expected)', secondary: 'Dual telephoto + ultrawide' },
      battery: { capacity: '5800 mAh (Expected)', charging: '65W wired (Expected)' },
      connectivity: { wifi: 'Wi-Fi 7', bluetooth: 'Bluetooth 6.0 (Expected)', nfc: 'Yes' },
      features: { waterResistance: 'IP68/IP69 (Expected)' },
    },
  },
  {
    brandSlug: 'oppo',
    name: 'Oppo Find X9 Pro',
    modelNumber: 'PKH110 (Expected)',
    slug: 'oppo-find-x9-pro',
    shortDescription: 'Upcoming dual-periscope flagship focusing on optical zoom reach and high-density silicon-carbon endurance.',
    fullDescription: 'Previewed ahead of its global rollout, the Oppo Find X9 Pro is expected to combine Dimensity flagship power with dual telephoto optics and rapid wireless charging. Specifications remain subject to change at official launch.',
    mainImage: IMG.ultra,
    galleryImages: [IMG.ultra],
    releaseDate: '2027-03-18',
    announcementDate: '2027-02-28',
    availability: 'upcoming',
    launchStatus: 'upcoming',
    officialPricePkr: null,
    estimatedPricePkr: 335000,
    officialPriceUsd: 1049,
    ptaApproved: true,
    priceSource: 'Preliminary Market Estimate',
    priceVerified: 'estimated',
    isFeatured: false,
    isPopular: false,
    displayOrder: 12,
    pros: ['Tipped dual periscope optical zoom setup', 'Large expected silicon-carbon battery'],
    cons: ['Official Pakistan launch window not confirmed'],
    keyRamGb: 16,
    keyStorageGb: 512,
    keyBatteryMah: 6300,
    keyCameraMp: 50,
    keyDisplayInches: 6.78,
    keyRefreshHz: 120,
    keyHas5g: true,
    keyOs: 'Android 17',
    keyChipset: 'Dimensity 9500 (Expected)',
    releaseYear: 2027,
    specs: {
      general: { os: 'Android 17, ColorOS 17 (Expected)', network: '5G / 4G LTE' },
      display: { size: '6.78 inches (Expected)', type: 'LTPO OLED', refreshRate: '120Hz' },
      processor: { chipset: 'MediaTek Dimensity 9500 (Expected)', process: '3 nm' },
      memory: { ram: '16 GB', storage: '512 GB' },
      camera: { main: '50 MP OIS (Expected)', secondary: 'Dual periscope telephoto' },
      battery: { capacity: '6300 mAh (Expected)', charging: '80W wired / 50W wireless' },
    },
  },
  {
    brandSlug: 'realme',
    name: 'Realme GT 8 Pro',
    modelNumber: 'RMX5090 (Expected)',
    slug: 'realme-gt-8-pro',
    shortDescription: 'Expected performance flagship targeting aggressive pricing with 6500 mAh battery and 2K 144Hz flat OLED.',
    fullDescription: 'The Realme GT 8 Pro aims at gamers and value-minded power users anticipating high-refresh flat displays and rapid wired charging. Estimated figures are labeled as preliminary until retail announcement.',
    mainImage: IMG.mid,
    galleryImages: [IMG.mid],
    releaseDate: '2027-01-29',
    announcementDate: '2027-01-12',
    availability: 'rumored',
    launchStatus: 'upcoming',
    officialPricePkr: null,
    estimatedPricePkr: 199999,
    officialPriceUsd: 649,
    ptaApproved: true,
    priceSource: 'Preliminary Market Estimate',
    priceVerified: 'estimated',
    isFeatured: false,
    isPopular: false,
    displayOrder: 13,
    pros: ['Competitive expected flagship pricing', 'Projected 6500 mAh battery capacity'],
    cons: ['Specs based on pre-launch leaks'],
    keyRamGb: 12,
    keyStorageGb: 256,
    keyBatteryMah: 6500,
    keyCameraMp: 50,
    keyDisplayInches: 6.78,
    keyRefreshHz: 144,
    keyHas5g: true,
    keyOs: 'Android 16',
    keyChipset: 'Snapdragon 8 Elite Gen 5 (Expected)',
    releaseYear: 2027,
    specs: {
      general: { os: 'Android 16, Realme UI 7 (Expected)', network: '5G / 4G LTE' },
      display: { size: '6.78 inches', type: 'Flat OLED 2K', refreshRate: '144Hz' },
      processor: { chipset: 'Snapdragon 8 Elite Gen 5 (Expected)' },
      memory: { ram: '12 GB / 16 GB', storage: '256 GB / 512 GB' },
      battery: { capacity: '6500 mAh (Expected)', charging: '120W wired (Expected)' },
    },
  },
  {
    brandSlug: 'tecno',
    name: 'Tecno Camon 40 Pro 5G',
    modelNumber: 'CM7',
    slug: 'tecno-camon-40-pro-5g',
    shortDescription: 'Everyday camera smartphone bringing IP68 durability, curved AMOLED screen, and OIS photography under PKR 95,000.',
    fullDescription: 'Targeting Pakistan’s popular mid-tier price band, the Tecno Camon 40 Pro 5G pairs reliable Sony OIS main optics with water resistance and clean everyday battery endurance.',
    mainImage: IMG.mid,
    galleryImages: [IMG.mid],
    releaseDate: '2026-04-28',
    announcementDate: '2026-04-04',
    availability: 'in_stock',
    launchStatus: 'released',
    officialPricePkr: 89999,
    estimatedPricePkr: null,
    officialPriceUsd: 299,
    ptaApproved: true,
    priceSource: 'Tecno Pakistan Authorized Retail',
    priceVerified: 'verified',
    isFeatured: false,
    isPopular: false,
    displayOrder: 14,
    pros: ['Rare IP68/IP69 rating below PKR 95,000', 'Reliable daylight Sony OIS camera', '144Hz AMOLED display'],
    cons: ['45W charging is moderate', 'Night ultrawide shows visible noise'],
    keyRamGb: 8,
    keyStorageGb: 256,
    keyBatteryMah: 5200,
    keyCameraMp: 50,
    keyDisplayInches: 6.78,
    keyRefreshHz: 144,
    keyHas5g: true,
    keyOs: 'Android 15',
    keyChipset: 'MediaTek Dimensity 7300 Ultimate',
    releaseYear: 2026,
    specs: {
      general: { os: 'Android 15, HiOS 15', dimensions: '164.3 x 74.6 x 7.3 mm', weight: '179 g', sim: 'Dual Nano-SIM', network: '5G / 4G LTE' },
      display: { size: '6.78 inches', type: 'AMOLED', resolution: '1080 x 2436 pixels', refreshRate: '144Hz', protection: 'Gorilla Glass 7i' },
      processor: { chipset: 'MediaTek Dimensity 7300 Ultimate', cpu: 'Octa-core', process: '4 nm' },
      memory: { ram: '8 GB / 12 GB', storage: '256 GB', expandable: 'No', storageType: 'UFS 2.2' },
      camera: { main: '50 MP Sony LYT-700C, OIS', secondary: '8 MP ultrawide', front: '50 MP AF', video: '4K@30fps' },
      battery: { capacity: '5200 mAh', charging: '45W wired', wirelessCharging: 'No', type: 'Li-Ion' },
      connectivity: { bands: '5G Sub-6', wifi: 'Wi-Fi 6', bluetooth: 'Bluetooth 5.3', gps: 'GPS', nfc: 'Yes', usb: 'USB Type-C 2.0', audioJack: 'No' },
      features: { fingerprint: 'Optical under-display', faceUnlock: 'Yes', waterResistance: 'IP68/IP69', colors: 'Emerald Lake, Galaxy Black, Glacier White' },
    },
  },
];

interface SeedArticle {
  title: string;
  slug: string;
  excerpt: string;
  content: ArticleContentBlock[];
  featuredImage: string;
  authorName: string;
  authorRole: string;
  category: string;
  tags: string[];
  editorialRating: number | null;
  verdict: string | null;
  relatedPhoneSlugs: string[];
  readTimeMinutes: number;
  isFeatured: boolean;
}

const SEED_ARTICLES: SeedArticle[] = [
  {
    title: 'Samsung Galaxy S26 Ultra Review: Refined Titanium, Sharper Optics',
    slug: 'samsung-galaxy-s26-ultra-review',
    excerpt: 'After three weeks of daily shooting across daylight and dusk, the Galaxy S26 Ultra remains the most complete Android slab for long-term buyers.',
    featuredImage: IMG.editorial,
    authorName: 'Tariq Mahmood',
    authorRole: 'Senior Hardware Editor',
    category: 'Reviews',
    tags: ['Samsung', 'Flagship', 'Camera Test', 'Review'],
    editorialRating: 9.1,
    verdict: 'The Galaxy S26 Ultra nails display legibility, thermal stability, and multi-day silicon-carbon endurance without redesigning what already works.',
    relatedPhoneSlugs: ['samsung-galaxy-s26-ultra', 'apple-iphone-17-pro-max', 'xiaomi-16-ultra'],
    readTimeMinutes: 7,
    isFeatured: true,
    content: [
      { type: 'heading', level: 2, text: 'Design and Everyday Ergonomics', id: 'design' },
      { type: 'paragraph', text: 'Trimming 4 grams and shaving the corner radius into a softer contour makes the Galaxy S26 Ultra noticeably more comfortable during one-handed reading. The brushed Grade 5 titanium rails resist fingerprints better than polished alternatives, while the matte back glass delivers reassuring grip.' },
      { type: 'heading', level: 2, text: 'Anti-Reflective Display Outdoors', id: 'display' },
      { type: 'paragraph', text: 'Bright afternoon glare in Karachi and Lahore exposes weak smartphone panels quickly. The updated Gorilla Armor coating cuts specular reflections dramatically, letting lower brightness levels stay legible while saving battery charge.' },
      { type: 'table', headers: ['Metric', 'Galaxy S26 Ultra', 'iPhone 17 Pro Max'], rows: [['Screen Size', '6.9 in LTPO AMOLED', '6.9 in LTPO OLED'], ['Battery Capacity', '5500 mAh', '4850 mAh'], ['Wired Charging', '60W', '35W'], ['Official Price (PKR)', '429,999', '489,999']] },
      { type: 'heading', level: 2, text: 'Camera Performance and Zoom Consistency', id: 'camera' },
      { type: 'paragraph', text: 'The 200MP primary sensor retains natural skin tones without the over-sharpened halos seen on earlier generations. More importantly, color consistency between the 3x and 5x telephoto cameras now holds up during sunset transitions.' },
      { type: 'callout', title: 'Who Should Buy It', text: 'Best suited for professionals, frequent travelers, and buyers who intend to keep one flagship device across four to seven years of OS updates.' },
    ],
  },
  {
    title: 'Best Smartphones Under PKR 150,000 in Pakistan (Late 2026 Guide)',
    slug: 'best-smartphones-under-150000-pakistan',
    excerpt: 'Comparing official PTA-approved Galaxy A56 5G, Redmi Note 15 Pro+, Vivo V50, and Tecno Camon 40 Pro across battery, warranty, and camera value.',
    featuredImage: IMG.mid,
    authorName: 'Ayesha Siddiqui',
    authorRole: 'Market & Pricing Analyst',
    category: 'Buying Guides',
    tags: ['Pakistan Prices', 'Buying Guide', 'Mid-Range', '5G'],
    editorialRating: null,
    verdict: null,
    relatedPhoneSlugs: ['samsung-galaxy-a56-5g', 'redmi-note-15-pro-plus-5g', 'vivo-v50-5g', 'tecno-camon-40-pro-5g'],
    readTimeMinutes: 6,
    isFeatured: true,
    content: [
      { type: 'heading', level: 2, text: 'What Actually Matters Below PKR 150,000', id: 'criteria' },
      { type: 'paragraph', text: 'In Pakistan’s most competitive price bracket, official PTA approval, authorized warranty coverage, and durable IP67/IP69 water protection matter just as much as raw synthetic benchmarks.' },
      { type: 'list', items: ['Choose Samsung Galaxy A56 5G (PKR 129,999) for long software support and strong resale value.', 'Choose Redmi Note 15 Pro+ 5G (PKR 114,999) if a 6200 mAh cell and 90W charger inside the box top your priority list.', 'Choose Vivo V50 5G (PKR 139,999) for slim ergonomics and portrait flash photography.', 'Choose Tecno Camon 40 Pro 5G (PKR 89,999) to keep spending below 90k without losing OIS or IP68 durability.'] },
      { type: 'heading', level: 2, text: 'PTA Approval and Box Contents Reminder', id: 'pta' },
      { type: 'paragraph', text: 'Always verify the IMEI sticker on the official distributor seal via DIRBS before completing retail checkout. Check whether a fast charger is bundled, since replacement USB-PD adapters add PKR 5,000–9,000 to total ownership cost.' },
    ],
  },
  {
    title: 'Xiaomi 16 Ultra Camera Deep Dive: Is the 1-Inch Sensor Still King?',
    slug: 'xiaomi-16-ultra-camera-review',
    excerpt: 'Hands-on evaluation of natural bokeh, 200MP periscope reach, and dynamic range against competing ultra-flagships.',
    featuredImage: IMG.ultra,
    authorName: 'Bilal Qureshi',
    authorRole: 'Imaging Specialist',
    category: 'Reviews',
    tags: ['Xiaomi', 'Camera', 'Review'],
    editorialRating: 8.8,
    verdict: 'For pure photographic flexibility and physical depth of field, the Xiaomi 16 Ultra stands at the front of the 2026 pack.',
    relatedPhoneSlugs: ['xiaomi-16-ultra', 'samsung-galaxy-s26-ultra'],
    readTimeMinutes: 5,
    isFeatured: false,
    content: [
      { type: 'heading', level: 2, text: 'Variable Aperture in Real Lighting', id: 'aperture' },
      { type: 'paragraph', text: 'Switching between f/1.6 and f/4.0 solves the classic close-up softness of large smartphone sensors, keeping documents, product frames, and group portraits uniformly sharp corner to corner.' },
      { type: 'heading', level: 2, text: 'Periscope Low-Light Discipline', id: 'periscope' },
      { type: 'paragraph', text: 'The 200MP 4.3x telephoto maintains clean shadow detail indoors without relying on heavy smoothing. Combined with the 6000 mAh battery, full-day shooting sessions rarely trigger range anxiety.' },
    ],
  },
  {
    title: 'Silicon-Carbon Batteries Explained: Why 6000 mAh Phones Stay Thin',
    slug: 'silicon-carbon-batteries-explained',
    excerpt: 'How anode chemistry shifts finally broke the 5000 mAh ceiling in 2026 smartphones without thickening pocketable frames.',
    featuredImage: IMG.fold,
    authorName: 'Zainab Raza',
    authorRole: 'Technology Correspondent',
    category: 'Technology News',
    tags: ['Batteries', 'Hardware', '2026 Tech'],
    editorialRating: null,
    verdict: null,
    relatedPhoneSlugs: ['oneplus-14', 'xiaomi-16-ultra', 'vivo-v50-5g'],
    readTimeMinutes: 4,
    isFeatured: false,
    content: [
      { type: 'heading', level: 2, text: 'Higher Energy Density Without Bulk', id: 'density' },
      { type: 'paragraph', text: 'Traditional graphite anodes plateaued in energy density years ago. Blending silicon into carbon structures enables roughly 15–20% more milliamp-hours inside the exact same internal footprint.' },
      { type: 'paragraph', text: 'Brands like OnePlus, Xiaomi, and Vivo now ship 6000–6200 mAh cells in frames under 8.5mm thick—directly benefitting users in warm climates or areas with irregular power availability.' },
    ],
  },
];

async function runSeed() {
  console.log('Seeding PhoneScope PostgreSQL database...');

  // 1. Brands
  const brandMap = new Map<string, number>();
  for (const b of SEED_BRANDS) {
    await db
      .insert(brands)
      .values(b)
      .onConflictDoUpdate({
        target: brands.slug,
        set: {
          name: b.name,
          country: b.country,
          description: b.description,
          monogram: b.monogram,
          accentColor: b.accentColor,
          isPopular: b.isPopular,
          displayOrder: b.displayOrder,
        },
      });
    const [row] = await db.select().from(brands).where(eq(brands.slug, b.slug)).limit(1);
    if (row) brandMap.set(b.slug, row.id);
  }

  // 2. Smartphones + Price History
  for (const p of SEED_PHONES) {
    const brandId = brandMap.get(p.brandSlug);
    if (!brandId) continue;

    await db
      .insert(smartphones)
      .values({
        brandId,
        name: p.name,
        modelNumber: p.modelNumber,
        slug: p.slug,
        shortDescription: p.shortDescription,
        fullDescription: p.fullDescription,
        mainImage: p.mainImage,
        galleryImages: p.galleryImages,
        releaseDate: p.releaseDate,
        announcementDate: p.announcementDate,
        availability: p.availability,
        launchStatus: p.launchStatus,
        officialPricePkr: p.officialPricePkr,
        estimatedPricePkr: p.estimatedPricePkr,
        officialPriceUsd: p.officialPriceUsd,
        ptaApproved: p.ptaApproved,
        priceSource: p.priceSource,
        priceVerified: p.priceVerified,
        isFeatured: p.isFeatured,
        isPopular: p.isPopular,
        displayOrder: p.displayOrder,
        pros: p.pros,
        cons: p.cons,
        specs: p.specs,
        keyRamGb: p.keyRamGb,
        keyStorageGb: p.keyStorageGb,
        keyBatteryMah: p.keyBatteryMah,
        keyCameraMp: p.keyCameraMp,
        keyDisplayInches: p.keyDisplayInches,
        keyRefreshHz: p.keyRefreshHz,
        keyHas5g: p.keyHas5g,
        keyOs: p.keyOs,
        keyChipset: p.keyChipset,
        releaseYear: p.releaseYear,
        seoTitle: `${p.name} Price in Pakistan & Full Specs | PhoneScope`,
        seoDescription: p.shortDescription,
      })
      .onConflictDoUpdate({
        target: smartphones.slug,
        set: {
          name: p.name,
          mainImage: p.mainImage,
          galleryImages: p.galleryImages,
          officialPricePkr: p.officialPricePkr,
          estimatedPricePkr: p.estimatedPricePkr,
          officialPriceUsd: p.officialPriceUsd,
          priceSource: p.priceSource,
          priceVerified: p.priceVerified,
          specs: p.specs,
          isFeatured: p.isFeatured,
          isPopular: p.isPopular,
          updatedAt: new Date(),
        },
      });

    const [phoneRow] = await db
      .select({ id: smartphones.id })
      .from(smartphones)
      .where(eq(smartphones.slug, p.slug))
      .limit(1);

    if (phoneRow && p.priceHistory && p.priceHistory.length > 0) {
      const existingHistory = await db
        .select({ id: phonePriceHistory.id })
        .from(phonePriceHistory)
        .where(eq(phonePriceHistory.smartphoneId, phoneRow.id))
        .limit(1);

      if (existingHistory.length === 0) {
        for (const h of p.priceHistory) {
          await db.insert(phonePriceHistory).values({
            smartphoneId: phoneRow.id,
            previousPricePkr: h.previousPricePkr,
            newPricePkr: h.newPricePkr,
            currency: 'PKR',
            country: 'Pakistan',
            source: h.source,
            verificationStatus: 'verified',
            recordedAt: new Date(h.date),
          });
        }
      }
    }
  }

  // 3. Articles & Reviews
  for (const a of SEED_ARTICLES) {
    await db
      .insert(articles)
      .values({
        title: a.title,
        slug: a.slug,
        excerpt: a.excerpt,
        content: a.content,
        featuredImage: a.featuredImage,
        authorName: a.authorName,
        authorRole: a.authorRole,
        category: a.category,
        tags: a.tags,
        editorialRating: a.editorialRating,
        verdict: a.verdict,
        relatedPhoneSlugs: a.relatedPhoneSlugs,
        readTimeMinutes: a.readTimeMinutes,
        isFeatured: a.isFeatured,
        isPublished: true,
        seoTitle: `${a.title} | PhoneScope`,
        seoDescription: a.excerpt,
      })
      .onConflictDoUpdate({
        target: articles.slug,
        set: {
          title: a.title,
          excerpt: a.excerpt,
          featuredImage: a.featuredImage,
          content: a.content,
          updatedAt: new Date(),
        },
      });
  }

  // 4. Ad Placements (disabled by default until publisher connects real AdSense IDs)
  const slots = [
    { slotKey: 'homepage_mid', label: 'Homepage Leaderboard Slot', placementId: 'ps-home-mid-01', format: 'horizontal', minHeightPx: 90, isEnabled: true },
    { slotKey: 'listing_inline', label: 'Mobile Catalog Inline Slot', placementId: 'ps-list-inline-01', format: 'responsive', minHeightPx: 100, isEnabled: true },
    { slotKey: 'detail_mid', label: 'Smartphone Detail Slot', placementId: 'ps-detail-mid-01', format: 'responsive', minHeightPx: 100, isEnabled: true },
    { slotKey: 'article_inline', label: 'Article In-Content Slot', placementId: 'ps-article-mid-01', format: 'responsive', minHeightPx: 100, isEnabled: true },
    { slotKey: 'sidebar', label: 'Editorial Sidebar Slot', placementId: 'ps-sidebar-01', format: 'rectangle', minHeightPx: 250, isEnabled: true },
    { slotKey: 'header', label: 'Header Banner Slot', placementId: 'ps-header-01', format: 'horizontal', minHeightPx: 90, isEnabled: false },
    { slotKey: 'footer', label: 'Footer Banner Slot', placementId: 'ps-footer-01', format: 'horizontal', minHeightPx: 90, isEnabled: false },
  ];
  for (const s of slots) {
    await db
      .insert(adPlacements)
      .values(s)
      .onConflictDoNothing({ target: adPlacements.slotKey });
  }

  // 5. Default site settings & sample redirect
  await db
    .insert(siteSettings)
    .values({
      key: 'homepage_sections',
      value: {
        showHero: true,
        showLatest: true,
        showUpcoming: true,
        showPopularBrands: true,
        showComparisons: true,
        showEditorial: true,
        showNewsletter: true,
      },
    })
    .onConflictDoNothing({ target: siteSettings.key });

  await db
    .insert(redirects)
    .values({ fromPath: '/phones', toPath: '/mobiles', statusCode: 301 })
    .onConflictDoNothing({ target: redirects.fromPath });

  console.log('PhoneScope seed complete.');
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
