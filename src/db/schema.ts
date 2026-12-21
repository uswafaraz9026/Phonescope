import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export interface GroupedSpecifications {
  general?: {
    os?: string;
    dimensions?: string;
    weight?: string;
    sim?: string;
    network?: string;
    build?: string;
  };
  display?: {
    size?: string;
    type?: string;
    resolution?: string;
    refreshRate?: string;
    protection?: string;
    brightness?: string;
  };
  processor?: {
    chipset?: string;
    cpu?: string;
    gpu?: string;
    process?: string;
  };
  memory?: {
    ram?: string;
    storage?: string;
    expandable?: string;
    storageType?: string;
  };
  camera?: {
    main?: string;
    secondary?: string;
    front?: string;
    video?: string;
    features?: string;
  };
  battery?: {
    capacity?: string;
    charging?: string;
    wirelessCharging?: string;
    type?: string;
  };
  connectivity?: {
    bands?: string;
    wifi?: string;
    bluetooth?: string;
    gps?: string;
    nfc?: string;
    usb?: string;
    audioJack?: string;
  };
  features?: {
    fingerprint?: string;
    faceUnlock?: string;
    sensors?: string;
    waterResistance?: string;
    colors?: string;
  };
}

export type ArticleContentBlock =
  | { type: 'heading'; level: 2 | 3; text: string; id: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'callout'; title: string; text: string };

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('Reader'),
  role: text('role').notNull().default('user'), // 'user' | 'editor' | 'admin'
  avatarUrl: text('avatar_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const brands = pgTable(
  'brands',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    country: text('country').notNull(),
    description: text('description').notNull(),
    monogram: text('monogram').notNull(),
    accentColor: text('accent_color').notNull().default('#0369a1'),
    websiteUrl: text('website_url'),
    isPopular: boolean('is_popular').notNull().default(false),
    displayOrder: integer('display_order').notNull().default(0),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('brands_slug_idx').on(table.slug), index('brands_popular_idx').on(table.isPopular)]
);

export const smartphones = pgTable(
  'smartphones',
  {
    id: serial('id').primaryKey(),
    brandId: integer('brand_id')
      .notNull()
      .references(() => brands.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    modelNumber: text('model_number').notNull(),
    slug: text('slug').notNull().unique(),
    shortDescription: text('short_description').notNull(),
    fullDescription: text('full_description').notNull(),
    mainImage: text('main_image').notNull(),
    galleryImages: jsonb('gallery_images').$type<string[]>().notNull().default([]),
    releaseDate: text('release_date'), // YYYY-MM-DD or descriptive expected window
    announcementDate: text('announcement_date'),
    availability: text('availability').notNull().default('in_stock'), // 'in_stock' | 'upcoming' | 'rumored' | 'discontinued'
    launchStatus: text('launch_status').notNull().default('released'), // 'released' | 'announced' | 'upcoming'
    officialPricePkr: integer('official_price_pkr'),
    estimatedPricePkr: integer('estimated_price_pkr'),
    officialPriceUsd: integer('official_price_usd'),
    ptaApproved: boolean('pta_approved').notNull().default(true),
    priceSource: text('price_source').notNull().default('Official Retail Listing'),
    priceVerified: text('price_verified').notNull().default('verified'), // 'verified' | 'estimated' | 'pending'
    priceUpdatedAt: timestamp('price_updated_at').defaultNow().notNull(),
    isFeatured: boolean('is_featured').notNull().default(false),
    isPopular: boolean('is_popular').notNull().default(false),
    displayOrder: integer('display_order').notNull().default(0),
    viewCount: integer('view_count').notNull().default(0),
    pros: jsonb('pros').$type<string[]>().notNull().default([]),
    cons: jsonb('cons').$type<string[]>().notNull().default([]),
    specs: jsonb('specs').$type<GroupedSpecifications>().notNull(),
    // Indexed scalar columns for high-speed SQL filtering & sorting
    keyRamGb: integer('key_ram_gb'),
    keyStorageGb: integer('key_storage_gb'),
    keyBatteryMah: integer('key_battery_mah'),
    keyCameraMp: integer('key_camera_mp'),
    keyDisplayInches: real('key_display_inches'),
    keyRefreshHz: integer('key_refresh_hz'),
    keyHas5g: boolean('key_has_5g').notNull().default(true),
    keyOs: text('key_os'),
    keyChipset: text('key_chipset'),
    releaseYear: integer('release_year'),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('phones_brand_idx').on(table.brandId),
    index('phones_slug_idx').on(table.slug),
    index('phones_status_idx').on(table.launchStatus),
    index('phones_price_pkr_idx').on(table.officialPricePkr),
    index('phones_popular_idx').on(table.isPopular),
    index('phones_featured_idx').on(table.isFeatured),
    index('phones_ram_idx').on(table.keyRamGb),
    index('phones_year_idx').on(table.releaseYear),
  ]
);

export const phonePriceHistory = pgTable(
  'phone_price_history',
  {
    id: serial('id').primaryKey(),
    smartphoneId: integer('smartphone_id')
      .notNull()
      .references(() => smartphones.id, { onDelete: 'cascade' }),
    previousPricePkr: integer('previous_price_pkr'),
    newPricePkr: integer('new_price_pkr').notNull(),
    currency: text('currency').notNull().default('PKR'),
    country: text('country').notNull().default('Pakistan'),
    source: text('source').notNull(),
    verificationStatus: text('verification_status').notNull().default('verified'),
    recordedAt: timestamp('recorded_at').defaultNow().notNull(),
  },
  (table) => [index('price_history_phone_idx').on(table.smartphoneId)]
);

export const articles = pgTable(
  'articles',
  {
    id: serial('id').primaryKey(),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    excerpt: text('excerpt').notNull(),
    content: jsonb('content').$type<ArticleContentBlock[]>().notNull(),
    featuredImage: text('featured_image').notNull(),
    authorName: text('author_name').notNull(),
    authorRole: text('author_role').notNull(),
    category: text('category').notNull(),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    editorialRating: real('editorial_rating'), // only for hands-on reviews
    verdict: text('verdict'),
    relatedPhoneSlugs: jsonb('related_phone_slugs').$type<string[]>().notNull().default([]),
    readTimeMinutes: integer('read_time_minutes').notNull().default(5),
    isFeatured: boolean('is_featured').notNull().default(false),
    isPublished: boolean('is_published').notNull().default(true),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    publishedAt: timestamp('published_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('articles_slug_idx').on(table.slug), index('articles_category_idx').on(table.category)]
);

export const articleComments = pgTable(
  'article_comments',
  {
    id: serial('id').primaryKey(),
    articleId: integer('article_id')
      .notNull()
      .references(() => articles.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    authorName: text('author_name').notNull(),
    authorAvatar: text('author_avatar'),
    body: text('body').notNull(),
    status: text('status').notNull().default('approved'), // 'approved' | 'hidden'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('article_comments_article_idx').on(table.articleId)]
);

export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    smartphoneId: integer('smartphone_id')
      .notNull()
      .references(() => smartphones.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    authorName: text('author_name').notNull(),
    rating: integer('rating').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    pros: text('pros'),
    cons: text('cons'),
    status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('reviews_phone_idx').on(table.smartphoneId), index('reviews_status_idx').on(table.status)]
);

export const favorites = pgTable(
  'favorites',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    smartphoneId: integer('smartphone_id')
      .notNull()
      .references(() => smartphones.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('favorites_user_phone_uidx').on(table.userId, table.smartphoneId)]
);

export const savedComparisons = pgTable(
  'saved_comparisons',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    phoneSlugs: jsonb('phone_slugs').$type<string[]>().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('saved_comp_user_idx').on(table.userId)]
);

export const userSubmissions = pgTable('user_submissions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  smartphoneId: integer('smartphone_id').references(() => smartphones.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // 'price_correction' | 'spec_error' | 'contact'
  proposedPricePkr: integer('proposed_price_pkr'),
  message: text('message').notNull(),
  contactEmail: text('contact_email'),
  status: text('status').notNull().default('pending'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const adPlacements = pgTable('ad_placements', {
  id: serial('id').primaryKey(),
  slotKey: text('slot_key').notNull().unique(),
  label: text('label').notNull(),
  placementId: text('placement_id').notNull(),
  format: text('format').notNull().default('responsive'),
  minHeightPx: integer('min_height_px').notNull().default(90),
  isEnabled: boolean('is_enabled').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: jsonb('value').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const redirects = pgTable('redirects', {
  id: serial('id').primaryKey(),
  fromPath: text('from_path').notNull().unique(),
  toPath: text('to_path').notNull(),
  statusCode: integer('status_code').notNull().default(301),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const brandsRelations = relations(brands, ({ many }) => ({
  smartphones: many(smartphones),
}));

export const smartphonesRelations = relations(smartphones, ({ one, many }) => ({
  brand: one(brands, { fields: [smartphones.brandId], references: [brands.id] }),
  priceHistory: many(phonePriceHistory),
  reviews: many(reviews),
  favorites: many(favorites),
}));

export const priceHistoryRelations = relations(phonePriceHistory, ({ one }) => ({
  smartphone: one(smartphones, { fields: [phonePriceHistory.smartphoneId], references: [smartphones.id] }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  smartphone: one(smartphones, { fields: [reviews.smartphoneId], references: [smartphones.id] }),
  user: one(users, { fields: [reviews.userId], references: [users.id] }),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(users, { fields: [favorites.userId], references: [users.id] }),
  smartphone: one(smartphones, { fields: [favorites.smartphoneId], references: [smartphones.id] }),
}));
