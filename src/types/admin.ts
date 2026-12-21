import type { ArticleContentBlock, GroupedSpecifications } from '../db/schema.ts';
import type { AdPlacementDTO, HomepageSectionsConfig, SmartphoneDTO } from './api';

export type AdminSection =
  | 'dashboard'
  | 'smartphones'
  | 'add-smartphone'
  | 'brands'
  | 'specifications'
  | 'prices'
  | 'upcoming'
  | 'articles'
  | 'comments'
  | 'subscribers'
  | 'redirects'
  | 'users'
  | 'roles'
  | 'media'
  | 'seo'
  | 'ads'
  | 'customization'
  | 'analytics'
  | 'activity-logs'
  | 'settings';

export type UserRole = 'user' | 'editor' | 'admin';

export interface AdminStats {
  phones: number;
  publishedPhones: number;
  draftPhones: number;
  upcomingPhones: number;
  brands: number;
  totalArticles: number;
  publishedArticles: number;
  pendingReviews: number;
  pendingComments: number;
  totalComments: number;
  pendingSubmissions: number;
  newsletterSubscribers: number;
  registeredUsers: number;
  totalRedirects: number;
  totalViews: number;
}

export interface AdminBrand {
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
  seoTitle?: string | null;
  seoDescription?: string | null;
  phoneCount?: number;
  createdAt?: string;
}

export interface AdminBrandDistribution {
  id: number;
  name: string;
  slug: string;
  accentColor: string;
  count: number;
}

export interface AdminArticleSummary {
  id: number;
  title: string;
  slug: string;
  category: string;
  isPublished: boolean;
  updatedAt: string;
  publishedAt: string;
  authorName: string;
}

export interface AdminArticle {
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
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string;
  updatedAt: string;
}

export interface AdminReview {
  id: number;
  smartphoneId: number;
  smartphoneName: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  status: 'pending' | 'approved' | 'rejected' | string;
  createdAt: string;
}

export interface AdminComment {
  id: number;
  articleId: number;
  articleTitle: string;
  articleSlug: string;
  articleCategory?: string;
  authorName: string;
  authorAvatar?: string | null;
  authorEmail?: string | null;
  body: string;
  status: 'approved' | 'hidden' | 'pending' | string;
  createdAt: string;
}

export interface AdminSubmission {
  id: number;
  type: string;
  proposedPricePkr: number | null;
  message: string;
  contactEmail: string | null;
  status: 'pending' | 'reviewed' | 'resolved' | string;
  smartphoneName: string | null;
  createdAt: string;
}

export interface AdminRecentActivityItem {
  id: string;
  type: 'phone' | 'price' | 'article' | 'review' | 'comment' | 'submission' | 'user';
  title: string;
  detail: string;
  timestamp: string;
}

export interface AdminOverviewPayload {
  stats: AdminStats;
  draftPhoneIds: number[];
  phones: SmartphoneDTO[];
  popularPhones: SmartphoneDTO[];
  brands: AdminBrand[];
  brandDistribution: AdminBrandDistribution[];
  articles: AdminArticleSummary[];
  reviews: AdminReview[];
  submissions: AdminSubmission[];
  recentActivity: AdminRecentActivityItem[];
  adPlacements: AdPlacementDTO[];
  homepageSections: HomepageSectionsConfig;
}

export interface AdminSubscriber {
  id: number;
  email: string;
  createdAt: string;
}

export interface AdminRedirect {
  id: number;
  fromPath: string;
  toPath: string;
  statusCode: number;
  createdAt: string;
}

export interface AdminUser {
  id: number;
  email: string;
  displayName: string;
  role: UserRole;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPriceHistoryItem {
  id: number;
  smartphoneId: number;
  smartphoneName: string;
  smartphoneSlug: string;
  brandName: string;
  previousPricePkr: number | null;
  newPricePkr: number;
  currency: string;
  country: string;
  source: string;
  verificationStatus: string;
  recordedAt: string;
}

export interface AdminMediaItem {
  id: string;
  url: string;
  label: string;
  folder: 'smartphones' | 'brands' | 'articles';
  source: 'cloudinary' | 'catalog';
  createdAt: string;
}

export interface AdminUploadStatus {
  configured: boolean;
  provider: string | null;
  maxBytes: number;
  allowedMimeTypes: string[];
  allowedFolders: string[];
}

export interface AdminAnalyticsPayload {
  summary: {
    totalViews: number;
    totalPhones: number;
    totalBrands: number;
    totalArticles: number;
    totalReviews: number;
    totalSubscribers: number;
    avgOfficialPricePkr: number;
    avgReviewRating: number | null;
  };
  phonesByBrand: { name: string; count: number; views: number }[];
  topViewedPhones: { id: number; name: string; brandName: string; slug: string; views: number; pricePkr: number | null }[];
  launchStatusBreakdown: { name: string; value: number }[];
  priceBrackets: { label: string; count: number }[];
  articlesByCategory: { name: string; count: number }[];
  reviewRatings: { rating: string; count: number }[];
  networkBreakdown: { name: string; value: number }[];
  ptaBreakdown: { name: string; value: number }[];
}

export interface AdminActivityLogItem {
  id: string;
  entity: string;
  action: string;
  subject: string;
  detail: string;
  timestamp: string;
}

export interface SiteGeneralSettings {
  siteName: string;
  siteTagline: string;
  contactEmail: string;
  defaultCurrency: 'PKR' | 'USD';
  phonesPerPage: number;
  allowUserReviews: boolean;
  allowArticleComments: boolean;
  maintenanceMode: boolean;
  footerNotice: string;
}

export interface SiteSeoSettings {
  defaultTitle: string;
  titleTemplate: string;
  defaultDescription: string;
  ogImage: string;
  twitterHandle: string;
  robotsTxtCustom: string;
  googleVerification: string;
  canonicalBase: string;
  enableJsonLd: boolean;
}

export interface SiteCustomizationSettings {
  brandColor: string;
  heroHeadline: string;
  heroSubheadline: string;
  showAnnouncementBanner: boolean;
  announcementText: string;
  announcementLink: string;
  defaultListingSort: 'newest' | 'price_asc' | 'price_desc' | 'popular';
}

export interface AdminAllSettingsPayload {
  homepageSections: HomepageSectionsConfig;
  site: SiteGeneralSettings;
  seo: SiteSeoSettings;
  customization: SiteCustomizationSettings;
}

export interface PhoneFormPayload {
  brandId: number;
  name: string;
  slug?: string;
  modelNumber: string;
  shortDescription: string;
  fullDescription?: string;
  mainImage?: string;
  galleryImages?: string[];
  launchStatus: 'released' | 'announced' | 'upcoming';
  availability: 'in_stock' | 'upcoming' | 'rumored' | 'discontinued';
  officialPricePkr?: number | null;
  estimatedPricePkr?: number | null;
  officialPriceUsd?: number | null;
  ptaApproved?: boolean;
  priceSource?: string;
  priceVerified?: 'verified' | 'estimated' | 'pending';
  isFeatured?: boolean;
  isPopular?: boolean;
  displayOrder?: number;
  pros?: string[];
  cons?: string[];
  specs?: GroupedSpecifications;
  keyRamGb?: number | null;
  keyStorageGb?: number | null;
  keyBatteryMah?: number | null;
  keyCameraMp?: number | null;
  keyDisplayInches?: number | null;
  keyRefreshHz?: number | null;
  keyChipset?: string | null;
  keyOs?: string | null;
  keyHas5g?: boolean;
  releaseDate?: string | null;
  announcementDate?: string | null;
  releaseYear?: number | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  kind: ToastKind;
  text: string;
}
