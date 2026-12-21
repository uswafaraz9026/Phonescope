import type { ArticleContentBlock, GroupedSpecifications } from '../db/schema.ts';

export interface BrandDTO {
  id: number;
  name: string;
  slug: string;
  country: string;
  description: string;
  monogram: string;
  accentColor: string;
  websiteUrl: string | null;
  isPopular: boolean;
  displayOrder: number;
  phoneCount?: number;
}

export interface SmartphoneDTO {
  id: number;
  brandId: number;
  brandName: string;
  brandSlug: string;
  name: string;
  modelNumber: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  mainImage: string;
  galleryImages: string[];
  releaseDate: string | null;
  announcementDate: string | null;
  availability: string;
  launchStatus: string;
  officialPricePkr: number | null;
  estimatedPricePkr: number | null;
  officialPriceUsd: number | null;
  ptaApproved: boolean;
  priceSource: string;
  priceVerified: string;
  priceUpdatedAt: string;
  isFeatured: boolean;
  isPopular: boolean;
  displayOrder: number;
  viewCount: number;
  pros: string[];
  cons: string[];
  specs: GroupedSpecifications;
  keyRamGb: number | null;
  keyStorageGb: number | null;
  keyBatteryMah: number | null;
  keyCameraMp: number | null;
  keyDisplayInches: number | null;
  keyRefreshHz: number | null;
  keyHas5g: boolean;
  keyOs: string | null;
  keyChipset: string | null;
  releaseYear: number | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface PriceHistoryDTO {
  id: number;
  previousPricePkr: number | null;
  newPricePkr: number;
  currency: string;
  country: string;
  source: string;
  verificationStatus: string;
  recordedAt: string;
}

export interface ArticleDTO {
  id: number;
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
  isPublished: boolean;
  publishedAt: string;
  updatedAt: string;
}

export interface ReviewDTO {
  id: number;
  smartphoneId: number;
  smartphoneName?: string;
  smartphoneSlug?: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  pros: string | null;
  cons: string | null;
  status: string;
  createdAt: string;
}

export interface ArticleCommentDTO {
  id: number;
  articleId: number;
  userId: number;
  authorName: string;
  authorAvatar: string | null;
  body: string;
  status: string;
  createdAt: string;
}

export interface AdPlacementDTO {
  id: number;
  slotKey: string;
  label: string;
  placementId: string;
  format: string;
  minHeightPx: number;
  isEnabled: boolean;
}

export interface HomepageSectionsConfig {
  showHero: boolean;
  showLatest: boolean;
  showUpcoming: boolean;
  showPopularBrands: boolean;
  showComparisons: boolean;
  showEditorial: boolean;
  showNewsletter: boolean;
}

export interface HomepagePayload {
  featuredPhone: SmartphoneDTO | null;
  latestPhones: SmartphoneDTO[];
  upcomingPhones: SmartphoneDTO[];
  popularPhones: SmartphoneDTO[];
  catalogPhones?: SmartphoneDTO[];
  allBrands?: BrandDTO[];
  popularBrands: BrandDTO[];
  latestPrices: SmartphoneDTO[];
  comparisons: { title: string; subtitle: string; slugs: string[]; phones: SmartphoneDTO[] }[];
  latestArticles: ArticleDTO[];
  latestReviews: ArticleDTO[];
  buyingGuides: ArticleDTO[];
  adPlacements: Record<string, AdPlacementDTO>;
  sections: HomepageSectionsConfig;
}

export interface UserProfileDTO {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: string;
  avatarUrl: string | null;
}

export interface SavedComparisonDTO {
  id: number;
  slug: string;
  title: string;
  phoneSlugs: string[];
  createdAt: string;
}
