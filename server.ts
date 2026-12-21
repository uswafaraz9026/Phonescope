import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, asc, desc, eq, gte, ilike, inArray, lte, notInArray, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  adPlacements,
  articleComments,
  articles,
  brands,
  favorites,
  newsletterSubscribers,
  phonePriceHistory,
  redirects,
  reviews,
  savedComparisons,
  siteSettings,
  smartphones,
  userSubmissions,
  users,
} from './src/db/schema.ts';
import { createHash } from 'crypto';
import { optionalAuth, requireAdmin, requireAuth, requireSuperAdmin, type AuthRequest } from './src/middleware/auth.ts';
import { slugify } from './src/lib/format.ts';

function isSafeHttpOrRelativeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeHttpOrRelativeUrl, 'URL must be a relative path or an http/https URL.');

function formatZodError(error: z.ZodError, fallback = 'Invalid input payload.'): string {
  const issue = error.issues[0];
  if (!issue) return fallback;
  const field = issue.path.length > 0 ? issue.path.join('.') : '';
  return field ? `${field}: ${issue.message}` : issue.message;
}

const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => {
    if (typeof val === 'string' && val.trim() === '') return undefined;
    return val;
  }, schema);

const optionalWebsiteUrlSchema = z.preprocess((val) => {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return trimmed;
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
    if (/^[\w.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) return `https://${trimmed}`;
    return trimmed;
  }
  return val;
}, safeUrlSchema.nullable().optional());

const normalizedHexColorSchema = z.preprocess((val) => {
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    const [, r, g, b] = withHash.match(/^#(.)(.)(.)$/)!;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return withHash;
}, z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Accent color must be a valid hex code like #0369a1.'));

const optionalNullableText = (max: number) =>
  z.preprocess((val) => {
    if (typeof val === 'string' && val.trim() === '') return null;
    return val;
  }, z.string().trim().max(max).nullable().optional());

function csvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function getCloudinaryConfig() {
  const cloudName = (process.env['CLOUDINARY_CLOUD_NAME'] ?? '').trim();
  const apiKey = (process.env['CLOUDINARY_API_KEY'] ?? '').trim();
  const apiSecret = (process.env['CLOUDINARY_API_SECRET'] ?? '').trim();
  const configured = Boolean(cloudName && apiKey && apiSecret);
  return { configured, cloudName, apiKey, apiSecret };
}

function deriveReleaseYear(releaseDate: string | null | undefined, launchStatus: string): number {
  if (releaseDate) {
    const match = releaseDate.match(/^(\d{4})/);
    if (match) return Number(match[1]);
  }
  const currentYear = new Date().getFullYear();
  return launchStatus === 'upcoming' ? currentYear + 1 : currentYear;
}

const ALLOWED_UPLOAD_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_UPLOAD_FOLDERS = new Set(['smartphones', 'brands', 'articles']);

const pgErrorCode = (error: unknown): string | undefined => {
  if (!error || typeof error !== 'object') return undefined;
  const err = error as { code?: string; cause?: { code?: string } };
  return err.code ?? err.cause?.code;
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Simple sliding-window rate limiter for public write endpoints
const rateBuckets = new Map<string, number[]>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.ip || 'anon'}:${req.path}`;
    const now = Date.now();
    const recent = (rateBuckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    next();
  };
}

async function getSiteSetting<T extends Record<string, unknown>>(key: string, fallback: T): Promise<T> {
  try {
    const [row] = await db.select().from(siteSettings).where(eq(siteSettings.key, key)).limit(1);
    if (!row || !row.value || typeof row.value !== 'object') return fallback;
    return { ...fallback, ...(row.value as Partial<T>) };
  } catch {
    return fallback;
  }
}

async function upsertSiteSetting(key: string, value: Record<string, unknown>): Promise<void> {
  await db
    .insert(siteSettings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: { value, updatedAt: new Date() },
    });
}

async function getDraftPhoneIds(): Promise<number[]> {
  try {
    const [row] = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, 'smartphone_draft_ids'))
      .limit(1);
    const ids = (row?.value as { ids?: unknown } | undefined)?.ids;
    if (!Array.isArray(ids)) return [];
    return ids.filter((v): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0);
  } catch {
    return [];
  }
}

const DEFAULT_GENERAL_SETTINGS = {
  siteName: 'PhoneScope',
  siteTagline: 'Global smartphone specs, prices, and comparisons',
  contactEmail: 'editorial@phonescope.pk',
  defaultCurrency: 'PKR',
  phonesPerPage: 12,
  allowUserReviews: true,
  allowArticleComments: true,
  maintenanceMode: false,
  footerNotice: 'Retail prices in Pakistan are subject to dealer updates.',
};

const DEFAULT_SEO_SETTINGS = {
  defaultTitle: 'PhoneScope – Smartphone Prices, Full Specs & Comparisons',
  titleTemplate: '%s | PhoneScope',
  defaultDescription: 'Explore verified Pakistan and global smartphone prices, full technical specifications, side-by-side phone comparisons, upcoming launches, and hands-on reviews on PhoneScope.',
  ogImage: '',
  twitterHandle: '@phonescope',
  robotsTxtCustom: '',
  googleVerification: '',
  canonicalBase: '',
  enableJsonLd: true,
};

const DEFAULT_CUSTOMIZATION = {
  brandColor: '#0369a1',
  heroHeadline: 'Find the right smartphone for your budget',
  heroSubheadline: 'Verified Pakistan prices, full technical specs, and side-by-side comparisons.',
  showAnnouncementBanner: false,
  announcementText: '',
  announcementLink: '/upcoming-mobiles',
  defaultListingSort: 'newest',
};

// Helper to map smartphone + brand join
function selectPhoneWithBrand() {
  return db
    .select({
      id: smartphones.id,
      brandId: smartphones.brandId,
      brandName: brands.name,
      brandSlug: brands.slug,
      name: smartphones.name,
      modelNumber: smartphones.modelNumber,
      slug: smartphones.slug,
      shortDescription: smartphones.shortDescription,
      fullDescription: smartphones.fullDescription,
      mainImage: smartphones.mainImage,
      galleryImages: smartphones.galleryImages,
      releaseDate: smartphones.releaseDate,
      announcementDate: smartphones.announcementDate,
      availability: smartphones.availability,
      launchStatus: smartphones.launchStatus,
      officialPricePkr: smartphones.officialPricePkr,
      estimatedPricePkr: smartphones.estimatedPricePkr,
      officialPriceUsd: smartphones.officialPriceUsd,
      ptaApproved: smartphones.ptaApproved,
      priceSource: smartphones.priceSource,
      priceVerified: smartphones.priceVerified,
      priceUpdatedAt: smartphones.priceUpdatedAt,
      isFeatured: smartphones.isFeatured,
      isPopular: smartphones.isPopular,
      displayOrder: smartphones.displayOrder,
      viewCount: smartphones.viewCount,
      pros: smartphones.pros,
      cons: smartphones.cons,
      specs: smartphones.specs,
      keyRamGb: smartphones.keyRamGb,
      keyStorageGb: smartphones.keyStorageGb,
      keyBatteryMah: smartphones.keyBatteryMah,
      keyCameraMp: smartphones.keyCameraMp,
      keyDisplayInches: smartphones.keyDisplayInches,
      keyRefreshHz: smartphones.keyRefreshHz,
      keyHas5g: smartphones.keyHas5g,
      keyOs: smartphones.keyOs,
      keyChipset: smartphones.keyChipset,
      releaseYear: smartphones.releaseYear,
      seoTitle: smartphones.seoTitle,
      seoDescription: smartphones.seoDescription,
    })
    .from(smartphones)
    .innerJoin(brands, eq(smartphones.brandId, brands.id));
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// SEO: Dynamic robots.txt
app.get('/robots.txt', (req, res) => {
  const siteUrl = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
  res
    .type('text/plain')
    .send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\nDisallow: /api/\n\nSitemap: ${siteUrl.replace(/\/$/, '')}/sitemap.xml\n`
    );
});

// SEO: Dynamic XML Sitemap from published DB records
app.get('/sitemap.xml', async (req, res) => {
  try {
    const base = (process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const [phoneRows, brandRows, articleRows, draftIds] = await Promise.all([
      db.select({ id: smartphones.id, slug: smartphones.slug, updatedAt: smartphones.updatedAt }).from(smartphones),
      db.select({ slug: brands.slug }).from(brands),
      db
        .select({ slug: articles.slug, category: articles.category, updatedAt: articles.updatedAt })
        .from(articles)
        .where(eq(articles.isPublished, true)),
      getDraftPhoneIds(),
    ]);
    const draftSet = new Set(draftIds);
    const publishedPhoneRows = phoneRows.filter((p) => !draftSet.has(p.id));

    const staticPaths = [
      '/',
      '/mobiles',
      '/brands',
      '/compare',
      '/prices',
      '/upcoming-mobiles',
      '/news',
      '/reviews',
      '/about',
      '/contact',
      '/privacy-policy',
      '/terms',
      '/cookies',
    ];

    const urls: string[] = [];
    for (const p of staticPaths) {
      urls.push(`<url><loc>${escapeXml(base + p)}</loc><changefreq>daily</changefreq></url>`);
    }
    for (const p of publishedPhoneRows) {
      urls.push(
        `<url><loc>${escapeXml(`${base}/mobiles/${p.slug}`)}</loc><lastmod>${p.updatedAt.toISOString().slice(0, 10)}</lastmod></url>`
      );
    }
    for (const b of brandRows) {
      urls.push(`<url><loc>${escapeXml(`${base}/brands/${b.slug}`)}</loc></url>`);
    }
    for (const a of articleRows) {
      const prefix = a.category === 'Reviews' ? '/reviews/' : '/news/';
      urls.push(
        `<url><loc>${escapeXml(`${base}${prefix}${a.slug}`)}</loc><lastmod>${a.updatedAt.toISOString().slice(0, 10)}</lastmod></url>`
      );
    }

    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`);
  } catch (error) {
    console.error('Sitemap error:', error);
    res.status(500).type('text/plain').send('Failed to generate sitemap');
  }
});

// Redirect handling from database redirects table
app.use(async (req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.startsWith('/src/') || req.path.includes('.')) {
    next();
    return;
  }
  try {
    const [found] = await db
      .select()
      .from(redirects)
      .where(eq(redirects.fromPath, req.path))
      .limit(1);
    if (found && found.toPath.startsWith('/')) {
      res.redirect(found.statusCode === 302 ? 302 : 301, found.toPath);
      return;
    }
  } catch {
    // Allow navigation to continue cleanly
  }
  next();
});

// ---------- PUBLIC API ROUTES ----------

app.get('/api/homepage', async (_req, res) => {
  try {
    const [rawAllPhones, brandRows, articleRows, adRows, settingsRows, draftIds] = await Promise.all([
      selectPhoneWithBrand().orderBy(asc(smartphones.displayOrder), desc(smartphones.updatedAt)),
      db.select().from(brands).orderBy(asc(brands.displayOrder)),
      db
        .select()
        .from(articles)
        .where(eq(articles.isPublished, true))
        .orderBy(desc(articles.publishedAt)),
      db.select().from(adPlacements),
      db.select().from(siteSettings).where(eq(siteSettings.key, 'homepage_sections')).limit(1),
      getDraftPhoneIds(),
    ]);
    const draftSet = new Set(draftIds);
    const allPhones = draftSet.size > 0 ? rawAllPhones.filter((p) => !draftSet.has(p.id)) : rawAllPhones;

    // Count phones per brand
    const countMap = new Map<number, number>();
    for (const p of allPhones) {
      countMap.set(p.brandId, (countMap.get(p.brandId) ?? 0) + 1);
    }

    const featuredPhone = allPhones.find((p) => p.isFeatured) ?? allPhones[0] ?? null;
    const releasedPhones = allPhones.filter((p) => p.launchStatus === 'released');
    const upcomingPhones = allPhones.filter((p) => p.launchStatus === 'upcoming').slice(0, 4);
    const popularPhones = releasedPhones.filter((p) => p.isPopular).slice(0, 6);
    const latestPhones = [...releasedPhones]
      .sort((a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? ''))
      .slice(0, 6);
    const latestPrices = [...releasedPhones]
      .filter((p) => p.officialPricePkr != null)
      .sort((a, b) => new Date(b.priceUpdatedAt).getTime() - new Date(a.priceUpdatedAt).getTime())
      .slice(0, 6);

    const allBrands = brandRows.map((b) => ({
      ...b,
      phoneCount: countMap.get(b.id) ?? 0,
    }));

    const popularBrands = allBrands.filter((b) => b.isPopular).slice(0, 8);

    const bySlug = new Map(allPhones.map((p) => [p.slug, p]));
    const compPairs = [
      {
        title: 'Flagship Titans',
        subtitle: 'Titanium slab vs. ProRes video ecosystem',
        slugs: ['samsung-galaxy-s26-ultra', 'apple-iphone-17-pro-max'],
      },
      {
        title: 'Camera Flagships',
        subtitle: '1-inch variable aperture vs. 200MP quad optics',
        slugs: ['xiaomi-16-ultra', 'samsung-galaxy-s26-ultra'],
      },
      {
        title: 'Under PKR 150,000',
        subtitle: 'Official warranty mid-range contenders in Pakistan',
        slugs: ['samsung-galaxy-a56-5g', 'redmi-note-15-pro-plus-5g'],
      },
    ];
    const comparisons = compPairs
      .map((pair) => ({
        ...pair,
        phones: pair.slugs.map((s) => bySlug.get(s)).filter(Boolean),
      }))
      .filter((c) => c.phones.length === 2);

    const latestReviews = articleRows.filter((a) => a.category === 'Reviews').slice(0, 3);
    const buyingGuides = articleRows.filter((a) => a.category === 'Buying Guides').slice(0, 3);
    const latestArticles = articleRows.slice(0, 6);

    const adMap: Record<string, typeof adRows[number]> = {};
    for (const ad of adRows) adMap[ad.slotKey] = ad;

    const sections = {
      showHero: true,
      showLatest: true,
      showUpcoming: true,
      showPopularBrands: true,
      showComparisons: true,
      showEditorial: true,
      showNewsletter: true,
      ...(settingsRows[0]?.value ?? {}),
    };

    res.json({
      featuredPhone,
      latestPhones,
      upcomingPhones,
      popularPhones,
      catalogPhones: allPhones,
      allBrands,
      popularBrands,
      latestPrices,
      comparisons,
      latestArticles,
      latestReviews,
      buyingGuides,
      adPlacements: adMap,
      sections,
    });
  } catch (error) {
    console.error('Homepage query failed:', error);
    res.status(500).json({ error: 'Unable to load homepage data.' });
  }
});

app.get('/api/phones', async (req, res) => {
  try {
    const schema = z.object({
      brand: z.string().optional(),
      minPrice: z.coerce.number().int().min(0).optional(),
      maxPrice: z.coerce.number().int().min(0).optional(),
      ram: z.coerce.number().int().min(0).optional(),
      storage: z.coerce.number().int().min(0).optional(),
      camera: z.coerce.number().int().min(0).optional(),
      battery: z.coerce.number().int().min(0).optional(),
      displaySize: z.coerce.number().min(0).optional(),
      maxDisplaySize: z.coerce.number().min(0).optional(),
      refreshRate: z.coerce.number().int().min(0).optional(),
      has5g: z.enum(['true', 'false']).optional(),
      pta: z.enum(['true', 'false']).optional(),
      os: z.string().optional(),
      year: z.coerce.number().int().optional(),
      status: z.enum(['released', 'upcoming', 'announced', 'all']).optional(),
      q: z.string().max(120).optional(),
      sort: z
        .enum(['newest', 'oldest', 'price_asc', 'price_desc', 'popular', 'updated'])
        .optional(),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(48).default(12),
    });

    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid filter parameters.' });
      return;
    }

    const f = parsed.data;
    const conditions = [];
    const draftIds = await getDraftPhoneIds();
    if (draftIds.length > 0) conditions.push(notInArray(smartphones.id, draftIds));

    if (f.brand && f.brand !== 'all') conditions.push(eq(brands.slug, f.brand));
    if (f.status && f.status !== 'all') conditions.push(eq(smartphones.launchStatus, f.status));
    if (f.minPrice !== undefined) conditions.push(gte(smartphones.officialPricePkr, f.minPrice));
    if (f.maxPrice !== undefined) conditions.push(lte(smartphones.officialPricePkr, f.maxPrice));
    if (f.ram !== undefined) conditions.push(gte(smartphones.keyRamGb, f.ram));
    if (f.storage !== undefined) conditions.push(gte(smartphones.keyStorageGb, f.storage));
    if (f.camera !== undefined) conditions.push(gte(smartphones.keyCameraMp, f.camera));
    if (f.battery !== undefined) conditions.push(gte(smartphones.keyBatteryMah, f.battery));
    if (f.displaySize !== undefined) conditions.push(gte(smartphones.keyDisplayInches, f.displaySize));
    if (f.maxDisplaySize !== undefined) conditions.push(lte(smartphones.keyDisplayInches, f.maxDisplaySize));
    if (f.refreshRate !== undefined) conditions.push(gte(smartphones.keyRefreshHz, f.refreshRate));
    if (f.has5g === 'true') conditions.push(eq(smartphones.keyHas5g, true));
    if (f.has5g === 'false') conditions.push(eq(smartphones.keyHas5g, false));
    if (f.pta === 'true') conditions.push(eq(smartphones.ptaApproved, true));
    if (f.pta === 'false') conditions.push(eq(smartphones.ptaApproved, false));
    if (f.os && f.os !== 'all') conditions.push(ilike(smartphones.keyOs, `%${f.os}%`));
    if (f.year !== undefined) conditions.push(eq(smartphones.releaseYear, f.year));
    if (f.q && f.q.trim().length > 0) {
      const term = `%${f.q.trim()}%`;
      conditions.push(
        or(
          ilike(smartphones.name, term),
          ilike(brands.name, term),
          ilike(smartphones.modelNumber, term),
          ilike(smartphones.keyChipset, term),
          ilike(smartphones.shortDescription, term)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    let orderClause = desc(smartphones.releaseDate);
    switch (f.sort) {
      case 'oldest':
        orderClause = asc(smartphones.releaseDate);
        break;
      case 'price_asc':
        orderClause = asc(sql`COALESCE(${smartphones.officialPricePkr}, ${smartphones.estimatedPricePkr}, 9999999)`);
        break;
      case 'price_desc':
        orderClause = desc(sql`COALESCE(${smartphones.officialPricePkr}, ${smartphones.estimatedPricePkr}, 0)`);
        break;
      case 'popular':
        orderClause = desc(smartphones.isPopular);
        break;
      case 'updated':
        orderClause = desc(smartphones.updatedAt);
        break;
      default:
        orderClause = desc(smartphones.releaseDate);
    }

    const offset = (f.page - 1) * f.limit;
    const [items, countRes] = await Promise.all([
      selectPhoneWithBrand()
        .where(whereClause)
        .orderBy(orderClause, asc(smartphones.displayOrder))
        .limit(f.limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(smartphones)
        .innerJoin(brands, eq(smartphones.brandId, brands.id))
        .where(whereClause),
    ]);

    res.json({
      items,
      total: countRes[0]?.count ?? 0,
      page: f.page,
      limit: f.limit,
      totalPages: Math.max(1, Math.ceil((countRes[0]?.count ?? 0) / f.limit)),
    });
  } catch (error) {
    console.error('Phone listing query failed:', error);
    res.status(500).json({ error: 'Unable to load smartphones.' });
  }
});

app.get('/api/phones/:slug', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const slug = String(req.params.slug || '');
    const rows = await selectPhoneWithBrand().where(eq(smartphones.slug, slug)).limit(1);
    const phone = rows[0];
    if (!phone) {
      res.status(404).json({ error: 'Smartphone not found.' });
      return;
    }

    // Increment view count quietly
    db.update(smartphones)
      .set({ viewCount: sql`${smartphones.viewCount} + 1` })
      .where(eq(smartphones.id, phone.id))
      .catch(() => {});

    const [historyRows, approvedReviews, allBrandsPhones, allArticles, adRows] = await Promise.all([
      db
        .select()
        .from(phonePriceHistory)
        .where(eq(phonePriceHistory.smartphoneId, phone.id))
        .orderBy(asc(phonePriceHistory.recordedAt)),
      db
        .select()
        .from(reviews)
        .where(and(eq(reviews.smartphoneId, phone.id), eq(reviews.status, 'approved')))
        .orderBy(desc(reviews.createdAt)),
      selectPhoneWithBrand().orderBy(asc(smartphones.displayOrder)),
      db.select().from(articles).where(eq(articles.isPublished, true)).orderBy(desc(articles.publishedAt)),
      db.select().from(adPlacements).where(eq(adPlacements.slotKey, 'detail_mid')).limit(1),
    ]);

    const refPrice = phone.officialPricePkr ?? phone.estimatedPricePkr ?? 150000;
    const similarPhones = allBrandsPhones
      .filter((p) => p.slug !== phone.slug)
      .sort((a, b) => {
        const diffA = Math.abs((a.officialPricePkr ?? a.estimatedPricePkr ?? 0) - refPrice);
        const diffB = Math.abs((b.officialPricePkr ?? b.estimatedPricePkr ?? 0) - refPrice);
        return diffA - diffB;
      })
      .slice(0, 4);

    const relatedArticles = allArticles
      .filter((a) => Array.isArray(a.relatedPhoneSlugs) && a.relatedPhoneSlugs.includes(phone.slug))
      .slice(0, 3);

    let isFavorite = false;
    if (req.dbUser) {
      const [fav] = await db
        .select({ id: favorites.id })
        .from(favorites)
        .where(and(eq(favorites.userId, req.dbUser.id), eq(favorites.smartphoneId, phone.id)))
        .limit(1);
      isFavorite = Boolean(fav);
    }

    const avgRating =
      approvedReviews.length > 0
        ? approvedReviews.reduce((acc, r) => acc + r.rating, 0) / approvedReviews.length
        : null;

    res.json({
      phone,
      priceHistory: historyRows,
      reviews: approvedReviews,
      averageRating: avgRating,
      similarPhones,
      relatedArticles,
      isFavorite,
      adPlacement: adRows[0] ?? null,
    });
  } catch (error) {
    console.error('Phone detail query failed:', error);
    res.status(500).json({ error: 'Unable to load smartphone details.' });
  }
});

app.get('/api/brands', async (_req, res) => {
  try {
    const [brandRows, counts] = await Promise.all([
      db.select().from(brands).orderBy(asc(brands.displayOrder)),
      db
        .select({ brandId: smartphones.brandId, count: sql<number>`count(*)::int` })
        .from(smartphones)
        .groupBy(smartphones.brandId),
    ]);
    const countMap = new Map(counts.map((c) => [c.brandId, c.count]));
    res.json({
      items: brandRows.map((b) => ({ ...b, phoneCount: countMap.get(b.id) ?? 0 })),
    });
  } catch (error) {
    console.error('Brands query failed:', error);
    res.status(500).json({ error: 'Unable to load brands.' });
  }
});

app.get('/api/brands/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug || '');
    const [brand] = await db.select().from(brands).where(eq(brands.slug, slug)).limit(1);
    if (!brand) {
      res.status(404).json({ error: 'Brand not found.' });
      return;
    }
    const phoneRows = await selectPhoneWithBrand()
      .where(eq(smartphones.brandId, brand.id))
      .orderBy(desc(smartphones.releaseDate));

    res.json({ brand: { ...brand, phoneCount: phoneRows.length }, phones: phoneRows });
  } catch (error) {
    console.error('Brand detail query failed:', error);
    res.status(500).json({ error: 'Unable to load brand details.' });
  }
});

app.get('/api/compare', async (req, res) => {
  try {
    const raw = String(req.query.slugs || '');
    const slugs = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);

    if (slugs.length === 0) {
      res.json({ phones: [] });
      return;
    }

    const rows = await selectPhoneWithBrand().where(inArray(smartphones.slug, slugs));
    const ordered = slugs.map((s) => rows.find((r) => r.slug === s)).filter(Boolean);
    res.json({ phones: ordered });
  } catch (error) {
    console.error('Compare query failed:', error);
    res.status(500).json({ error: 'Unable to load comparison.' });
  }
});

app.get('/api/search', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().slice(0, 120);
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 12));

    if (!q) {
      const popular = await selectPhoneWithBrand()
        .where(eq(smartphones.isPopular, true))
        .limit(6);
      res.json({ query: '', phones: popular, articles: [] });
      return;
    }

    const lowerQ = q.toLowerCase();
    const structuredFilters = [];
    let residual = lowerQ;

    // Extract "under / below / max <price>" and "above / over / min <price>"
    const underMatch = residual.match(/\b(?:under|below|less\s+than|max)\s+(?:pkr|rs\.?)?\s*(\d{2,7})(k)?\b/i);
    if (underMatch) {
      const cap = Number(underMatch[1]) * (underMatch[2] ? 1000 : 1);
      if (cap >= 1000) {
        structuredFilters.push(lte(sql`COALESCE(${smartphones.officialPricePkr}, ${smartphones.estimatedPricePkr})`, cap));
        residual = residual.replace(underMatch[0], ' ');
      }
    }
    const overMatch = residual.match(/\b(?:above|over|more\s+than|min)\s+(?:pkr|rs\.?)?\s*(\d{2,7})(k)?\b/i);
    if (overMatch) {
      const floor = Number(overMatch[1]) * (overMatch[2] ? 1000 : 1);
      if (floor >= 1000) {
        structuredFilters.push(gte(sql`COALESCE(${smartphones.officialPricePkr}, ${smartphones.estimatedPricePkr})`, floor));
        residual = residual.replace(overMatch[0], ' ');
      }
    }

    // Extract "5g" / "4g"
    if (/\b5g\b/i.test(residual)) {
      structuredFilters.push(eq(smartphones.keyHas5g, true));
      residual = residual.replace(/\b5g\b/gi, ' ');
    }

    // Extract battery like "6000mah" or "6000 mah"
    const batteryMatch = residual.match(/\b(\d{4,5})\s*mah\b/i);
    if (batteryMatch) {
      structuredFilters.push(gte(smartphones.keyBatteryMah, Number(batteryMatch[1])));
      residual = residual.replace(batteryMatch[0], ' ');
    }

    // Extract camera like "200mp" or "50 mp"
    const cameraMatch = residual.match(/\b(\d{2,3})\s*mp\b/i);
    if (cameraMatch) {
      structuredFilters.push(gte(smartphones.keyCameraMp, Number(cameraMatch[1])));
      residual = residual.replace(cameraMatch[0], ' ');
    }

    // Extract RAM like "12gb ram" or "16gb"
    const ramMatch = residual.match(/\b(\d{1,2})\s*gb(?:\s+ram)?\b/i);
    if (ramMatch) {
      const gb = Number(ramMatch[1]);
      if (gb >= 4 && gb <= 32) {
        structuredFilters.push(gte(smartphones.keyRamGb, gb));
        residual = residual.replace(ramMatch[0], ' ');
      }
    }

    // Extract refresh rate like "120hz" or "144 hz"
    const hzMatch = residual.match(/\b(\d{2,3})\s*hz\b/i);
    if (hzMatch) {
      structuredFilters.push(gte(smartphones.keyRefreshHz, Number(hzMatch[1])));
      residual = residual.replace(hzMatch[0], ' ');
    }

    const cleanResidual = residual.replace(/\s+/g, ' ').trim();
    const term = `%${q}%`;
    const residualTerm = `%${cleanResidual}%`;

    const wherePhone =
      structuredFilters.length > 0
        ? cleanResidual.length >= 2
          ? and(
              ...structuredFilters,
              or(
                ilike(smartphones.name, residualTerm),
                ilike(brands.name, residualTerm),
                ilike(smartphones.modelNumber, residualTerm),
                ilike(smartphones.keyChipset, residualTerm),
                ilike(smartphones.keyOs, residualTerm),
                ilike(smartphones.shortDescription, residualTerm)
              )
            )
          : and(...structuredFilters)
        : (() => {
            const numericVal = /^\d+$/.test(q) ? Number(q) : NaN;
            const phoneConds = [
              ilike(smartphones.name, term),
              ilike(brands.name, term),
              ilike(smartphones.modelNumber, term),
              ilike(smartphones.keyChipset, term),
              ilike(smartphones.shortDescription, term),
              ilike(smartphones.keyOs, term),
            ];
            if (!Number.isNaN(numericVal)) {
              if (numericVal >= 4 && numericVal <= 32) phoneConds.push(eq(smartphones.keyRamGb, numericVal));
              if (numericVal >= 64 && numericVal <= 1024) phoneConds.push(eq(smartphones.keyStorageGb, numericVal));
              if (numericVal >= 4000 && numericVal <= 8000) phoneConds.push(gte(smartphones.keyBatteryMah, numericVal));
              if (numericVal >= 20000 && numericVal <= 1000000) {
                phoneConds.push(lte(smartphones.officialPricePkr, numericVal));
              }
            }
            return or(...phoneConds);
          })();

    const [phoneRows, articleRows] = await Promise.all([
      selectPhoneWithBrand()
        .where(wherePhone)
        .orderBy(desc(smartphones.isPopular), desc(smartphones.releaseDate))
        .limit(limit),
      db
        .select()
        .from(articles)
        .where(
          and(
            eq(articles.isPublished, true),
            or(ilike(articles.title, term), ilike(articles.excerpt, term), ilike(articles.category, term))
          )
        )
        .limit(6),
    ]);

    res.json({ query: q, phones: phoneRows, articles: articleRows });
  } catch (error) {
    console.error('Search query failed:', error);
    res.status(500).json({ error: 'Search failed. Please try again.' });
  }
});

app.get('/api/articles', async (req, res) => {
  try {
    const category = String(req.query.category || '').trim();
    const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 20));
    const conditions = [eq(articles.isPublished, true)];
    if (category && category !== 'All') {
      conditions.push(eq(articles.category, category));
    }
    const items = await db
      .select()
      .from(articles)
      .where(and(...conditions))
      .orderBy(desc(articles.publishedAt))
      .limit(limit);
    res.json({ items });
  } catch (error) {
    console.error('Articles query failed:', error);
    res.status(500).json({ error: 'Unable to load articles.' });
  }
});

app.get('/api/articles/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug || '');
    const [article] = await db
      .select()
      .from(articles)
      .where(and(eq(articles.slug, slug), eq(articles.isPublished, true)))
      .limit(1);
    if (!article) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }

    const [relatedPhones, allArticles, adRows, commentRows] = await Promise.all([
      article.relatedPhoneSlugs.length > 0
        ? selectPhoneWithBrand().where(inArray(smartphones.slug, article.relatedPhoneSlugs))
        : Promise.resolve([]),
      db
        .select()
        .from(articles)
        .where(eq(articles.isPublished, true))
        .orderBy(desc(articles.publishedAt))
        .limit(6),
      db.select().from(adPlacements).where(eq(adPlacements.slotKey, 'article_inline')).limit(1),
      db
        .select()
        .from(articleComments)
        .where(and(eq(articleComments.articleId, article.id), eq(articleComments.status, 'approved')))
        .orderBy(desc(articleComments.createdAt)),
    ]);

    const relatedArticles = allArticles.filter((a) => a.slug !== article.slug).slice(0, 3);
    res.json({
      article,
      relatedPhones,
      relatedArticles,
      adPlacement: adRows[0] ?? null,
      comments: commentRows,
    });
  } catch (error) {
    console.error('Article detail query failed:', error);
    res.status(500).json({ error: 'Unable to load article.' });
  }
});

app.post('/api/articles/:slug/comments', rateLimit(8, 60_000), requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    body: z.string().trim().min(2, 'Comment is too short.').max(1500, 'Comment must be under 1500 characters.'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please enter a valid comment.' });
    return;
  }

  try {
    const slug = String(req.params.slug || '');
    const [article] = await db
      .select({ id: articles.id })
      .from(articles)
      .where(and(eq(articles.slug, slug), eq(articles.isPublished, true)))
      .limit(1);

    if (!article) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const user = req.dbUser!;
    const [created] = await db
      .insert(articleComments)
      .values({
        articleId: article.id,
        userId: user.id,
        authorName: user.displayName || user.email.split('@')[0] || 'Reader',
        authorAvatar: user.avatarUrl,
        body: parsed.data.body,
        status: 'approved',
      })
      .returning();

    res.status(201).json({ comment: created });
  } catch (error) {
    console.error('Comment creation failed:', error);
    res.status(500).json({ error: 'Unable to post comment right now.' });
  }
});

app.delete('/api/comments/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid comment ID.' });
    return;
  }

  try {
    const [existing] = await db
      .select()
      .from(articleComments)
      .where(eq(articleComments.id, id))
      .limit(1);

    if (!existing) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }

    const user = req.dbUser!;
    const isAdminOrEditor = user.role === 'admin' || user.role === 'editor';
    if (existing.userId !== user.id && !isAdminOrEditor) {
      res.status(403).json({ error: 'You can only delete your own comments.' });
      return;
    }

    await db.delete(articleComments).where(eq(articleComments.id, id));
    res.json({ deleted: true });
  } catch (error) {
    console.error('Comment deletion failed:', error);
    res.status(500).json({ error: 'Unable to delete comment.' });
  }
});

app.get('/api/ad-placements', async (_req, res) => {
  try {
    const rows = await db.select().from(adPlacements);
    const map: Record<string, typeof rows[number]> = {};
    for (const r of rows) map[r.slotKey] = r;
    res.json({ placements: map });
  } catch {
    res.json({ placements: {} });
  }
});

app.post('/api/newsletter', rateLimit(5, 60_000), async (req, res) => {
  const schema = z.object({ email: z.string().email().max(180) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  try {
    await db
      .insert(newsletterSubscribers)
      .values({ email: parsed.data.email.toLowerCase() })
      .onConflictDoNothing();
    res.status(201).json({ message: 'Subscribed to PhoneScope price alerts and reviews.' });
  } catch (error) {
    console.error('Newsletter signup failed:', error);
    res.status(500).json({ error: 'Unable to subscribe right now.' });
  }
});

app.post('/api/submissions', rateLimit(10, 60_000), optionalAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    type: z.enum(['price_correction', 'spec_error', 'contact']),
    smartphoneId: z.number().int().positive().optional(),
    proposedPricePkr: z.number().int().min(1000).max(5_000_000).optional(),
    message: z.string().min(8).max(2000),
    contactEmail: z.string().email().max(180).optional().or(z.literal('')),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required fields cleanly.' });
    return;
  }
  try {
    await db.insert(userSubmissions).values({
      userId: req.dbUser?.id ?? null,
      smartphoneId: parsed.data.smartphoneId ?? null,
      type: parsed.data.type,
      proposedPricePkr: parsed.data.proposedPricePkr ?? null,
      message: parsed.data.message.trim(),
      contactEmail: parsed.data.contactEmail || req.dbUser?.email || null,
      status: 'pending',
    });
    res.status(201).json({ message: 'Thank you. Your submission has been queued for editorial review.' });
  } catch (error) {
    console.error('Submission insert failed:', error);
    res.status(500).json({ error: 'Unable to submit right now.' });
  }
});

// ---------- AUTHENTICATED USER ROUTES ----------

app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.dbUser!;
    const [favRows, compRows, myReviews] = await Promise.all([
      db
        .select({
          id: smartphones.id,
          brandId: smartphones.brandId,
          brandName: brands.name,
          brandSlug: brands.slug,
          name: smartphones.name,
          modelNumber: smartphones.modelNumber,
          slug: smartphones.slug,
          shortDescription: smartphones.shortDescription,
          fullDescription: smartphones.fullDescription,
          mainImage: smartphones.mainImage,
          galleryImages: smartphones.galleryImages,
          releaseDate: smartphones.releaseDate,
          announcementDate: smartphones.announcementDate,
          availability: smartphones.availability,
          launchStatus: smartphones.launchStatus,
          officialPricePkr: smartphones.officialPricePkr,
          estimatedPricePkr: smartphones.estimatedPricePkr,
          officialPriceUsd: smartphones.officialPriceUsd,
          ptaApproved: smartphones.ptaApproved,
          priceSource: smartphones.priceSource,
          priceVerified: smartphones.priceVerified,
          priceUpdatedAt: smartphones.priceUpdatedAt,
          isFeatured: smartphones.isFeatured,
          isPopular: smartphones.isPopular,
          displayOrder: smartphones.displayOrder,
          viewCount: smartphones.viewCount,
          pros: smartphones.pros,
          cons: smartphones.cons,
          specs: smartphones.specs,
          keyRamGb: smartphones.keyRamGb,
          keyStorageGb: smartphones.keyStorageGb,
          keyBatteryMah: smartphones.keyBatteryMah,
          keyCameraMp: smartphones.keyCameraMp,
          keyDisplayInches: smartphones.keyDisplayInches,
          keyRefreshHz: smartphones.keyRefreshHz,
          keyHas5g: smartphones.keyHas5g,
          keyOs: smartphones.keyOs,
          keyChipset: smartphones.keyChipset,
          releaseYear: smartphones.releaseYear,
          seoTitle: smartphones.seoTitle,
          seoDescription: smartphones.seoDescription,
        })
        .from(favorites)
        .innerJoin(smartphones, eq(favorites.smartphoneId, smartphones.id))
        .innerJoin(brands, eq(smartphones.brandId, brands.id))
        .where(eq(favorites.userId, user.id))
        .orderBy(desc(favorites.createdAt)),
      db
        .select()
        .from(savedComparisons)
        .where(eq(savedComparisons.userId, user.id))
        .orderBy(desc(savedComparisons.createdAt)),
      db
        .select({
          id: reviews.id,
          smartphoneId: reviews.smartphoneId,
          smartphoneName: smartphones.name,
          smartphoneSlug: smartphones.slug,
          authorName: reviews.authorName,
          rating: reviews.rating,
          title: reviews.title,
          body: reviews.body,
          pros: reviews.pros,
          cons: reviews.cons,
          status: reviews.status,
          createdAt: reviews.createdAt,
        })
        .from(reviews)
        .innerJoin(smartphones, eq(reviews.smartphoneId, smartphones.id))
        .where(eq(reviews.userId, user.id))
        .orderBy(desc(reviews.createdAt)),
    ]);

    res.json({ user, favorites: favRows, savedComparisons: compRows, reviews: myReviews });
  } catch (error) {
    console.error('Account fetch failed:', error);
    res.status(500).json({ error: 'Unable to load your profile.' });
  }
});

app.patch('/api/me', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({ displayName: z.string().min(2).max(60) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Display name must be between 2 and 60 characters.' });
    return;
  }
  try {
    const [updated] = await db
      .update(users)
      .set({ displayName: parsed.data.displayName.trim(), updatedAt: new Date() })
      .where(eq(users.id, req.dbUser!.id))
      .returning({
        id: users.id,
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
        avatarUrl: users.avatarUrl,
      });
    res.json({ user: updated });
  } catch (error) {
    console.error('Profile update failed:', error);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
});

app.post('/api/favorites/toggle', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({ smartphoneId: z.number().int().positive() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid smartphone reference.' });
    return;
  }
  try {
    const userId = req.dbUser!.id;
    const smartphoneId = parsed.data.smartphoneId;
    const [existing] = await db
      .select()
      .from(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.smartphoneId, smartphoneId)))
      .limit(1);

    if (existing) {
      await db.delete(favorites).where(eq(favorites.id, existing.id));
      res.json({ isFavorite: false });
      return;
    }

    await db.insert(favorites).values({ userId, smartphoneId }).onConflictDoNothing();
    res.json({ isFavorite: true });
  } catch (error) {
    console.error('Favorite toggle failed:', error);
    res.status(500).json({ error: 'Unable to update favorites.' });
  }
});

app.post('/api/comparisons/save', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    title: z.string().min(2).max(120),
    phoneSlugs: z.array(z.string().min(1)).min(2).max(3),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Select 2 or 3 phones to save a comparison.' });
    return;
  }
  try {
    const slug = parsed.data.phoneSlugs.join('-vs-');
    const [row] = await db
      .insert(savedComparisons)
      .values({
        userId: req.dbUser!.id,
        slug,
        title: parsed.data.title.trim(),
        phoneSlugs: parsed.data.phoneSlugs,
      })
      .returning();
    res.status(201).json({ item: row });
  } catch (error) {
    console.error('Save comparison failed:', error);
    res.status(500).json({ error: 'Unable to save comparison.' });
  }
});

app.delete('/api/comparisons/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid comparison ID.' });
    return;
  }
  try {
    await db
      .delete(savedComparisons)
      .where(and(eq(savedComparisons.id, id), eq(savedComparisons.userId, req.dbUser!.id)));
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete comparison failed:', error);
    res.status(500).json({ error: 'Unable to remove comparison.' });
  }
});

app.post('/api/reviews', rateLimit(5, 60_000), requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    smartphoneId: z.number().int().positive(),
    rating: z.number().int().min(1).max(5),
    title: z.string().min(3).max(120),
    body: z.string().min(15).max(2000),
    pros: z.string().max(300).optional(),
    cons: z.string().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a rating, headline, and at least 15 characters.' });
    return;
  }
  try {
    const [row] = await db
      .insert(reviews)
      .values({
        smartphoneId: parsed.data.smartphoneId,
        userId: req.dbUser!.id,
        authorName: req.dbUser!.displayName,
        rating: parsed.data.rating,
        title: parsed.data.title.trim(),
        body: parsed.data.body.trim(),
        pros: parsed.data.pros?.trim() || null,
        cons: parsed.data.cons?.trim() || null,
        status: 'pending',
      })
      .returning();
    res.status(201).json({
      review: row,
      message: 'Review submitted and pending moderation before publishing.',
    });
  } catch (error) {
    console.error('Review submit failed:', error);
    res.status(500).json({ error: 'Unable to submit review.' });
  }
});

// ---------- ADMIN / EDITORIAL CMS ROUTES ----------

// Ensure admin panel always reads fresh live database records (no browser/proxy caching)
app.use('/api/admin', (_req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  next();
});

app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  try {
    const [
      phoneList,
      brandList,
      reviewList,
      submissionList,
      adList,
      settingsRow,
      subCount,
      articleList,
      commentCountRows,
      userCountRows,
      redirectCountRows,
      draftPhoneIds,
      recentPriceChanges,
      recentUsers,
      recentArticleComments,
    ] = await Promise.all([
      selectPhoneWithBrand().orderBy(desc(smartphones.updatedAt)),
      db.select().from(brands).orderBy(asc(brands.displayOrder)),
      db
        .select({
          id: reviews.id,
          smartphoneId: reviews.smartphoneId,
          smartphoneName: smartphones.name,
          authorName: reviews.authorName,
          rating: reviews.rating,
          title: reviews.title,
          body: reviews.body,
          status: reviews.status,
          createdAt: reviews.createdAt,
        })
        .from(reviews)
        .innerJoin(smartphones, eq(reviews.smartphoneId, smartphones.id))
        .orderBy(desc(reviews.createdAt))
        .limit(50),
      db
        .select({
          id: userSubmissions.id,
          type: userSubmissions.type,
          proposedPricePkr: userSubmissions.proposedPricePkr,
          message: userSubmissions.message,
          contactEmail: userSubmissions.contactEmail,
          status: userSubmissions.status,
          smartphoneName: smartphones.name,
          createdAt: userSubmissions.createdAt,
        })
        .from(userSubmissions)
        .leftJoin(smartphones, eq(userSubmissions.smartphoneId, smartphones.id))
        .orderBy(desc(userSubmissions.createdAt))
        .limit(50),
      db.select().from(adPlacements).orderBy(asc(adPlacements.id)),
      db.select().from(siteSettings).where(eq(siteSettings.key, 'homepage_sections')).limit(1),
      db.select({ count: sql<number>`count(*)::int` }).from(newsletterSubscribers),
      db
        .select({
          id: articles.id,
          title: articles.title,
          slug: articles.slug,
          category: articles.category,
          isPublished: articles.isPublished,
          updatedAt: articles.updatedAt,
          publishedAt: articles.publishedAt,
          authorName: articles.authorName,
        })
        .from(articles)
        .orderBy(desc(articles.updatedAt)),
      db
        .select({
          status: articleComments.status,
          count: sql<number>`count(*)::int`,
        })
        .from(articleComments)
        .groupBy(articleComments.status),
      db.select({ count: sql<number>`count(*)::int` }).from(users),
      db.select({ count: sql<number>`count(*)::int` }).from(redirects),
      getDraftPhoneIds(),
      db
        .select({
          id: phonePriceHistory.id,
          smartphoneName: smartphones.name,
          previousPricePkr: phonePriceHistory.previousPricePkr,
          newPricePkr: phonePriceHistory.newPricePkr,
          source: phonePriceHistory.source,
          recordedAt: phonePriceHistory.recordedAt,
        })
        .from(phonePriceHistory)
        .innerJoin(smartphones, eq(phonePriceHistory.smartphoneId, smartphones.id))
        .orderBy(desc(phonePriceHistory.recordedAt))
        .limit(8),
      db
        .select({
          id: users.id,
          displayName: users.displayName,
          email: users.email,
          role: users.role,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt))
        .limit(5),
      db
        .select({
          id: articleComments.id,
          authorName: articleComments.authorName,
          body: articleComments.body,
          status: articleComments.status,
          articleTitle: articles.title,
          createdAt: articleComments.createdAt,
        })
        .from(articleComments)
        .innerJoin(articles, eq(articleComments.articleId, articles.id))
        .orderBy(desc(articleComments.createdAt))
        .limit(8),
    ]);

    const draftSet = new Set(draftPhoneIds);
    const publishedPhones = phoneList.filter((p) => !draftSet.has(p.id)).length;
    const upcomingPhones = phoneList.filter((p) => p.launchStatus === 'upcoming').length;
    const totalViews = phoneList.reduce((acc, p) => acc + (p.viewCount || 0), 0);

    const hiddenComments = commentCountRows.find((c) => c.status === 'hidden')?.count ?? 0;
    const pendingArticleComments = commentCountRows.find((c) => c.status === 'pending')?.count ?? 0;
    const totalComments = commentCountRows.reduce((acc, c) => acc + c.count, 0);

    const countByBrand = new Map<number, number>();
    for (const p of phoneList) {
      countByBrand.set(p.brandId, (countByBrand.get(p.brandId) ?? 0) + 1);
    }

    const brandDistribution = brandList
      .map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        accentColor: b.accentColor,
        count: countByBrand.get(b.id) ?? 0,
      }))
      .sort((a, b) => b.count - a.count);

    const popularPhones = [...phoneList]
      .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
      .slice(0, 6);

    const activityItems: {
      id: string;
      type: 'phone' | 'price' | 'article' | 'review' | 'comment' | 'submission' | 'user';
      title: string;
      detail: string;
      timestamp: string;
    }[] = [
      ...recentArticleComments.map((c) => ({
        id: `comment-${c.id}`,
        type: 'comment' as const,
        title: `Comment (${c.status}): ${c.authorName}`,
        detail: `On "${c.articleTitle}" · "${c.body.slice(0, 90)}${c.body.length > 90 ? '...' : ''}"`,
        timestamp: c.createdAt.toISOString(),
      })),
      ...recentPriceChanges.map((pc) => ({
        id: `price-${pc.id}`,
        type: 'price' as const,
        title: `Price updated: ${pc.smartphoneName}`,
        detail: `${pc.previousPricePkr ? `PKR ${pc.previousPricePkr.toLocaleString('en-PK')} -> ` : ''}PKR ${pc.newPricePkr.toLocaleString('en-PK')} (${pc.source})`,
        timestamp: pc.recordedAt.toISOString(),
      })),
      ...reviewList.slice(0, 6).map((r) => ({
        id: `review-${r.id}`,
        type: 'review' as const,
        title: `Review (${r.status}): ${r.smartphoneName}`,
        detail: `${r.authorName} rated ${r.rating}/5 - "${r.title}"`,
        timestamp: r.createdAt.toISOString(),
      })),
      ...submissionList.slice(0, 6).map((s) => ({
        id: `sub-${s.id}`,
        type: 'submission' as const,
        title: `Report (${s.type.replace('_', ' ')})`,
        detail: `${s.smartphoneName || 'General'} - ${s.status}`,
        timestamp: s.createdAt.toISOString(),
      })),
      ...articleList.slice(0, 5).map((a) => ({
        id: `article-${a.id}`,
        type: 'article' as const,
        title: `Article: ${a.title}`,
        detail: `${a.category} · ${a.isPublished ? 'Published' : 'Draft'} · ${a.authorName}`,
        timestamp: a.updatedAt.toISOString(),
      })),
      ...recentUsers.map((u) => ({
        id: `user-${u.id}`,
        type: 'user' as const,
        title: `User registered: ${u.displayName}`,
        detail: `${u.email} · Role: ${u.role}`,
        timestamp: u.createdAt.toISOString(),
      })),
    ]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 15);

    res.json({
      stats: {
        phones: phoneList.length,
        publishedPhones,
        draftPhones: phoneList.length - publishedPhones,
        upcomingPhones,
        brands: brandList.length,
        totalArticles: articleList.length,
        publishedArticles: articleList.filter((a) => a.isPublished).length,
        pendingReviews: reviewList.filter((r) => r.status === 'pending').length,
        pendingComments: pendingArticleComments + hiddenComments + reviewList.filter((r) => r.status === 'pending').length,
        totalComments,
        pendingSubmissions: submissionList.filter((s) => s.status === 'pending').length,
        newsletterSubscribers: subCount[0]?.count ?? 0,
        registeredUsers: userCountRows[0]?.count ?? 0,
        totalRedirects: redirectCountRows[0]?.count ?? 0,
        totalViews,
      },
      draftPhoneIds,
      phones: phoneList,
      popularPhones,
      brands: brandList.map((b) => ({ ...b, phoneCount: countByBrand.get(b.id) ?? 0 })),
      brandDistribution,
      articles: articleList,
      reviews: reviewList,
      submissions: submissionList,
      recentActivity: activityItems,
      adPlacements: adList,
      homepageSections: settingsRow[0]?.value ?? {
        showHero: true,
        showLatest: true,
        showUpcoming: true,
        showPopularBrands: true,
        showComparisons: true,
        showEditorial: true,
        showNewsletter: true,
      },
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load admin dashboard.' });
  }
});

app.post('/api/admin/phones', requireAdmin, async (req, res) => {
  const schema = z.object({
    brandId: z.coerce.number().int().positive(),
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
    slug: emptyToUndefined(z.string().trim().min(2).max(140).optional()),
    modelNumber: z.string().trim().min(1, 'Model number is required.').max(60),
    shortDescription: z.string().trim().min(3, 'Short description must be at least 3 characters.').max(400),
    fullDescription: emptyToUndefined(z.string().trim().min(3, 'Full description must be at least 3 characters.').max(5000).optional()),
    mainImage: emptyToUndefined(safeUrlSchema.optional()),
    galleryImages: z.array(safeUrlSchema).max(12).optional(),
    launchStatus: z.enum(['released', 'announced', 'upcoming']),
    availability: z.enum(['in_stock', 'upcoming', 'rumored', 'discontinued']),
    officialPricePkr: z.number().int().positive().nullable().optional(),
    estimatedPricePkr: z.number().int().positive().nullable().optional(),
    officialPriceUsd: z.number().int().positive().nullable().optional(),
    priceSource: emptyToUndefined(z.string().trim().min(2).max(120).optional()),
    priceVerified: z.enum(['verified', 'estimated', 'pending']).optional(),
    isFeatured: z.boolean().optional(),
    isPopular: z.boolean().optional(),
    displayOrder: z.number().int().min(0).max(9999).optional(),
    pros: z.array(z.string().trim().min(1).max(200)).max(12).optional(),
    cons: z.array(z.string().trim().min(1).max(200)).max(12).optional(),
    specs: z.record(z.string(), z.record(z.string(), z.string().max(300).optional())).optional(),
    keyRamGb: z.number().int().positive().nullable().optional(),
    keyStorageGb: z.number().int().positive().nullable().optional(),
    keyBatteryMah: z.number().int().positive().nullable().optional(),
    keyCameraMp: z.number().int().positive().nullable().optional(),
    keyDisplayInches: z.number().positive().nullable().optional(),
    keyRefreshHz: z.number().int().positive().nullable().optional(),
    keyChipset: optionalNullableText(120),
    keyOs: optionalNullableText(80),
    keyHas5g: z.boolean().default(true),
    ptaApproved: z.boolean().default(true),
    releaseDate: optionalNullableText(30),
    announcementDate: optionalNullableText(30),
    releaseYear: z.number().int().min(2000).max(2035).nullable().optional(),
    seoTitle: optionalNullableText(160),
    seoDescription: optionalNullableText(320),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error, 'Invalid smartphone details.') });
    return;
  }

  try {
    const d = parsed.data;
    const slug = slugify(d.slug || d.name);
    if (!slug) {
      res.status(400).json({ error: 'Unable to generate a valid slug from smartphone name.' });
      return;
    }

    const [existingSlug] = await db
      .select({ id: smartphones.id })
      .from(smartphones)
      .where(eq(smartphones.slug, slug))
      .limit(1);
    if (existingSlug) {
      res.status(409).json({ error: `A smartphone with slug "${slug}" already exists.` });
      return;
    }

    const [brandRow] = await db.select({ id: brands.id }).from(brands).where(eq(brands.id, d.brandId)).limit(1);
    if (!brandRow) {
      res.status(400).json({ error: 'Selected brand does not exist.' });
      return;
    }

    const defaultImage = '/src/assets/images/phone_midrange_sage_1797759757989.jpg';
    const mainImage = d.mainImage || defaultImage;
    const galleryImages = d.galleryImages && d.galleryImages.length > 0 ? d.galleryImages : [mainImage];
    const releaseDate = d.releaseDate === null ? null : (d.releaseDate || new Date().toISOString().slice(0, 10));
    const releaseYear = d.releaseYear ?? deriveReleaseYear(releaseDate, d.launchStatus);
    const isUpcoming = d.launchStatus === 'upcoming';
    const priceVerified = d.priceVerified ?? (isUpcoming ? 'estimated' : 'verified');

    const [created] = await db
      .insert(smartphones)
      .values({
        brandId: d.brandId,
        name: d.name,
        modelNumber: d.modelNumber,
        slug,
        shortDescription: d.shortDescription,
        fullDescription: d.fullDescription || d.shortDescription,
        mainImage,
        galleryImages,
        releaseDate,
        announcementDate: d.announcementDate ?? null,
        launchStatus: d.launchStatus,
        availability: d.availability,
        officialPricePkr: d.officialPricePkr ?? null,
        estimatedPricePkr: d.estimatedPricePkr ?? null,
        officialPriceUsd: d.officialPriceUsd ?? null,
        ptaApproved: d.ptaApproved,
        priceSource: d.priceSource || (isUpcoming ? 'Preliminary Estimate' : 'Editorial Entry'),
        priceVerified,
        isFeatured: d.isFeatured ?? false,
        isPopular: d.isPopular ?? false,
        displayOrder: d.displayOrder ?? 0,
        pros: d.pros ?? [],
        cons: d.cons ?? [],
        keyRamGb: d.keyRamGb ?? null,
        keyStorageGb: d.keyStorageGb ?? null,
        keyBatteryMah: d.keyBatteryMah ?? null,
        keyCameraMp: d.keyCameraMp ?? null,
        keyDisplayInches: d.keyDisplayInches ?? null,
        keyRefreshHz: d.keyRefreshHz ?? null,
        keyChipset: d.keyChipset ?? null,
        keyOs: d.keyOs ?? null,
        keyHas5g: d.keyHas5g,
        releaseYear,
        specs: d.specs && Object.keys(d.specs).length > 0 ? d.specs : {
          general: {
            ...(d.keyOs ? { os: d.keyOs } : {}),
            network: d.keyHas5g ? '5G / 4G LTE' : '4G LTE',
          },
          display: d.keyDisplayInches
            ? { size: `${d.keyDisplayInches} inches`, refreshRate: d.keyRefreshHz ? `${d.keyRefreshHz}Hz` : undefined }
            : undefined,
          processor: d.keyChipset ? { chipset: d.keyChipset } : undefined,
          memory: {
            ram: d.keyRamGb ? `${d.keyRamGb} GB` : undefined,
            storage: d.keyStorageGb ? `${d.keyStorageGb} GB` : undefined,
          },
          camera: d.keyCameraMp ? { main: `${d.keyCameraMp} MP` } : undefined,
          battery: d.keyBatteryMah ? { capacity: `${d.keyBatteryMah} mAh` } : undefined,
        },
        seoTitle: d.seoTitle ?? `${d.name} Price in Pakistan & Full Specs | PhoneScope`,
        seoDescription: d.seoDescription ?? d.shortDescription,
      })
      .returning();

    if (created.officialPricePkr && !isUpcoming) {
      await db.insert(phonePriceHistory).values({
        smartphoneId: created.id,
        previousPricePkr: null,
        newPricePkr: created.officialPricePkr,
        currency: 'PKR',
        country: 'Pakistan',
        source: created.priceSource,
        verificationStatus: created.priceVerified,
      });
    }

    res.status(201).json({ phone: created });
  } catch (error) {
    if (pgErrorCode(error) === '23505') {
      res.status(409).json({ error: 'A smartphone with this slug already exists.' });
      return;
    }
    console.error('Create phone failed:', error);
    res.status(500).json({ error: 'Unable to add smartphone.' });
  }
});

app.patch('/api/admin/phones/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    brandId: z.coerce.number().int().positive().optional(),
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120).optional(),
    slug: emptyToUndefined(z.string().trim().min(2).max(140).optional()),
    modelNumber: z.string().trim().min(1, 'Model number is required.').max(60).optional(),
    shortDescription: z.string().trim().min(3, 'Short description must be at least 3 characters.').max(400).optional(),
    fullDescription: emptyToUndefined(z.string().trim().min(3, 'Full description must be at least 3 characters.').max(5000).optional()),
    mainImage: emptyToUndefined(safeUrlSchema.optional()),
    galleryImages: z.array(safeUrlSchema).max(12).optional(),
    releaseDate: optionalNullableText(30),
    announcementDate: optionalNullableText(30),
    launchStatus: z.enum(['released', 'announced', 'upcoming']).optional(),
    availability: z.enum(['in_stock', 'upcoming', 'rumored', 'discontinued']).optional(),
    officialPricePkr: z.number().int().positive().nullable().optional(),
    estimatedPricePkr: z.number().int().positive().nullable().optional(),
    officialPriceUsd: z.number().int().positive().nullable().optional(),
    ptaApproved: z.boolean().optional(),
    priceSource: emptyToUndefined(z.string().trim().min(2).max(120).optional()),
    priceVerified: z.enum(['verified', 'estimated', 'pending']).optional(),
    isFeatured: z.boolean().optional(),
    isPopular: z.boolean().optional(),
    displayOrder: z.number().int().min(0).max(9999).optional(),
    pros: z.array(z.string().trim().min(1).max(200)).max(12).optional(),
    cons: z.array(z.string().trim().min(1).max(200)).max(12).optional(),
    specs: z.record(z.string(), z.record(z.string(), z.string().max(300).optional())).optional(),
    keyRamGb: z.number().int().positive().nullable().optional(),
    keyStorageGb: z.number().int().positive().nullable().optional(),
    keyBatteryMah: z.number().int().positive().nullable().optional(),
    keyCameraMp: z.number().int().positive().nullable().optional(),
    keyDisplayInches: z.number().positive().nullable().optional(),
    keyRefreshHz: z.number().int().positive().nullable().optional(),
    keyHas5g: z.boolean().optional(),
    keyOs: optionalNullableText(80),
    keyChipset: optionalNullableText(120),
    releaseYear: z.number().int().min(2000).max(2035).nullable().optional(),
    seoTitle: optionalNullableText(160),
    seoDescription: optionalNullableText(320),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: parsed.success ? 'Invalid smartphone ID.' : formatZodError(parsed.error, 'Invalid update payload.') });
    return;
  }
  try {
    const [existing] = await db.select().from(smartphones).where(eq(smartphones.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Smartphone not found.' });
      return;
    }

    const d = parsed.data;
    const updates: Record<string, unknown> = { updatedAt: new Date() };

    if (d.slug !== undefined) {
      const nextSlug = slugify(d.slug);
      if (!nextSlug) {
        res.status(400).json({ error: 'Invalid slug.' });
        return;
      }
      if (nextSlug !== existing.slug) {
        const [dup] = await db.select({ id: smartphones.id }).from(smartphones).where(eq(smartphones.slug, nextSlug)).limit(1);
        if (dup) {
          res.status(409).json({ error: `Slug "${nextSlug}" is already in use.` });
          return;
        }
        updates.slug = nextSlug;
      }
    }

    if (d.brandId !== undefined) {
      const [brandRow] = await db.select({ id: brands.id }).from(brands).where(eq(brands.id, d.brandId)).limit(1);
      if (!brandRow) {
        res.status(400).json({ error: 'Selected brand does not exist.' });
        return;
      }
      updates.brandId = d.brandId;
    }

    const directFields: (keyof typeof d)[] = [
      'name',
      'modelNumber',
      'shortDescription',
      'fullDescription',
      'mainImage',
      'galleryImages',
      'releaseDate',
      'announcementDate',
      'launchStatus',
      'availability',
      'officialPriceUsd',
      'ptaApproved',
      'priceSource',
      'priceVerified',
      'isFeatured',
      'isPopular',
      'displayOrder',
      'pros',
      'cons',
      'specs',
      'keyRamGb',
      'keyStorageGb',
      'keyBatteryMah',
      'keyCameraMp',
      'keyDisplayInches',
      'keyRefreshHz',
      'keyHas5g',
      'keyOs',
      'keyChipset',
      'releaseYear',
      'seoTitle',
      'seoDescription',
    ];
    for (const key of directFields) {
      if (d[key] !== undefined) updates[key] = d[key];
    }

    const nextLaunchStatus = d.launchStatus ?? existing.launchStatus;

    if (d.estimatedPricePkr !== undefined) {
      updates.estimatedPricePkr = d.estimatedPricePkr;
      updates.priceUpdatedAt = new Date();
      if (nextLaunchStatus === 'upcoming' && d.priceVerified === undefined) {
        updates.priceVerified = 'estimated';
      }
    }

    if (d.officialPricePkr !== undefined) {
      updates.officialPricePkr = d.officialPricePkr;
      updates.priceUpdatedAt = new Date();
      if (d.officialPricePkr != null && nextLaunchStatus !== 'upcoming' && d.priceVerified === undefined) {
        updates.priceVerified = 'verified';
      }
      if (
        d.officialPricePkr != null &&
        nextLaunchStatus !== 'upcoming' &&
        d.officialPricePkr !== existing.officialPricePkr
      ) {
        await db.insert(phonePriceHistory).values({
          smartphoneId: id,
          previousPricePkr: existing.officialPricePkr,
          newPricePkr: d.officialPricePkr,
          currency: 'PKR',
          country: 'Pakistan',
          source: d.priceSource || existing.priceSource,
          verificationStatus: d.priceVerified ?? 'verified',
        });
      }
    }

    const [updated] = await db
      .update(smartphones)
      .set(updates)
      .where(eq(smartphones.id, id))
      .returning();
    res.json({ phone: updated });
  } catch (error) {
    if (pgErrorCode(error) === '23505') {
      res.status(409).json({ error: 'A smartphone with this slug already exists.' });
      return;
    }
    console.error('Update phone failed:', error);
    res.status(500).json({ error: 'Unable to update smartphone.' });
  }
});

app.delete('/api/admin/phones/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid smartphone ID.' });
    return;
  }
  try {
    const [deleted] = await db.delete(smartphones).where(eq(smartphones.id, id)).returning({ id: smartphones.id });
    if (!deleted) {
      res.status(404).json({ error: 'Smartphone not found.' });
      return;
    }
    res.json({ deleted: true, id: deleted.id });
  } catch (error) {
    console.error('Delete phone failed:', error);
    res.status(500).json({ error: 'Unable to delete smartphone.' });
  }
});

// Duplicate smartphone into a draft copy
app.post('/api/admin/phones/:id/duplicate', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid smartphone ID.' });
    return;
  }
  try {
    const [source] = await db.select().from(smartphones).where(eq(smartphones.id, id)).limit(1);
    if (!source) {
      res.status(404).json({ error: 'Smartphone not found.' });
      return;
    }
    const suffix = Date.now().toString(36).slice(-5);
    const nextSlug = `${source.slug}-copy-${suffix}`;
    const [created] = await db
      .insert(smartphones)
      .values({
        brandId: source.brandId,
        name: `${source.name} (Copy)`,
        modelNumber: `${source.modelNumber}-COPY`,
        slug: nextSlug,
        shortDescription: source.shortDescription,
        fullDescription: source.fullDescription,
        mainImage: source.mainImage,
        galleryImages: source.galleryImages,
        releaseDate: source.releaseDate,
        announcementDate: source.announcementDate,
        availability: source.availability,
        launchStatus: source.launchStatus,
        officialPricePkr: source.officialPricePkr,
        estimatedPricePkr: source.estimatedPricePkr,
        officialPriceUsd: source.officialPriceUsd,
        ptaApproved: source.ptaApproved,
        priceSource: source.priceSource,
        priceVerified: 'pending',
        isFeatured: false,
        isPopular: false,
        displayOrder: source.displayOrder + 1,
        viewCount: 0,
        pros: source.pros,
        cons: source.cons,
        specs: source.specs,
        keyRamGb: source.keyRamGb,
        keyStorageGb: source.keyStorageGb,
        keyBatteryMah: source.keyBatteryMah,
        keyCameraMp: source.keyCameraMp,
        keyDisplayInches: source.keyDisplayInches,
        keyRefreshHz: source.keyRefreshHz,
        keyHas5g: source.keyHas5g,
        keyOs: source.keyOs,
        keyChipset: source.keyChipset,
        releaseYear: source.releaseYear,
        seoTitle: source.seoTitle,
        seoDescription: source.seoDescription,
      })
      .returning();

    const currentDrafts = await getDraftPhoneIds();
    await upsertSiteSetting('smartphone_draft_ids', { ids: Array.from(new Set([...currentDrafts, created.id])) });

    res.status(201).json({ phone: created, isDraft: true });
  } catch (error) {
    console.error('Duplicate phone failed:', error);
    res.status(500).json({ error: 'Unable to duplicate smartphone.' });
  }
});

// Toggle smartphone Published / Draft status via siteSettings (non-destructive)
app.patch('/api/admin/phones/:id/publish', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({ published: z.boolean() });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid publish toggle payload.' });
    return;
  }
  try {
    const [existing] = await db.select({ id: smartphones.id }).from(smartphones).where(eq(smartphones.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Smartphone not found.' });
      return;
    }
    const currentDrafts = await getDraftPhoneIds();
    const nextDrafts = parsed.data.published
      ? currentDrafts.filter((item) => item !== id)
      : Array.from(new Set([...currentDrafts, id]));
    await upsertSiteSetting('smartphone_draft_ids', { ids: nextDrafts });
    res.json({ id, published: parsed.data.published, draftPhoneIds: nextDrafts });
  } catch (error) {
    console.error('Publish toggle failed:', error);
    res.status(500).json({ error: 'Unable to update publication status.' });
  }
});

// Price history feed for Phone Prices module
app.get('/api/admin/price-history', requireAdmin, async (_req, res) => {
  try {
    const items = await db
      .select({
        id: phonePriceHistory.id,
        smartphoneId: phonePriceHistory.smartphoneId,
        smartphoneName: smartphones.name,
        smartphoneSlug: smartphones.slug,
        brandName: brands.name,
        previousPricePkr: phonePriceHistory.previousPricePkr,
        newPricePkr: phonePriceHistory.newPricePkr,
        currency: phonePriceHistory.currency,
        country: phonePriceHistory.country,
        source: phonePriceHistory.source,
        verificationStatus: phonePriceHistory.verificationStatus,
        recordedAt: phonePriceHistory.recordedAt,
      })
      .from(phonePriceHistory)
      .innerJoin(smartphones, eq(phonePriceHistory.smartphoneId, smartphones.id))
      .innerJoin(brands, eq(smartphones.brandId, brands.id))
      .orderBy(desc(phonePriceHistory.recordedAt))
      .limit(100);
    res.json({ items });
  } catch (error) {
    console.error('Price history query failed:', error);
    res.status(500).json({ error: 'Unable to load price history.' });
  }
});

// Brand CRUD
app.post('/api/admin/brands', requireAdmin, async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2, 'Brand name must be at least 2 characters.').max(80),
    slug: emptyToUndefined(z.string().trim().min(2).max(100).optional()),
    country: z.string().trim().min(2, 'Country must be at least 2 characters.').max(80),
    description: z.string().trim().min(3, 'Description must be at least 3 characters.').max(1000),
    monogram: emptyToUndefined(z.string().trim().min(1).max(3).optional()),
    accentColor: normalizedHexColorSchema.optional(),
    websiteUrl: optionalWebsiteUrlSchema,
    isPopular: z.boolean().optional(),
    displayOrder: z.number().int().min(0).max(9999).optional(),
    seoTitle: optionalNullableText(160),
    seoDescription: optionalNullableText(320),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error, 'Invalid brand payload.') });
    return;
  }
  try {
    const d = parsed.data;
    const slug = slugify(d.slug || d.name);
    if (!slug) {
      res.status(400).json({ error: 'Unable to generate a valid brand slug.' });
      return;
    }
    const [created] = await db
      .insert(brands)
      .values({
        name: d.name,
        slug,
        country: d.country,
        description: d.description,
        monogram: (d.monogram || d.name.slice(0, 2)).toUpperCase(),
        accentColor: d.accentColor || '#0369a1',
        websiteUrl: d.websiteUrl ?? null,
        isPopular: d.isPopular ?? false,
        displayOrder: d.displayOrder ?? 0,
        seoTitle: d.seoTitle ?? `${d.name} Mobile Prices in Pakistan & Specs | PhoneScope`,
        seoDescription: d.seoDescription ?? d.description,
      })
      .returning();
    res.status(201).json({ brand: created });
  } catch (error) {
    if (pgErrorCode(error) === '23505') {
      res.status(409).json({ error: 'A brand with this slug already exists.' });
      return;
    }
    console.error('Create brand failed:', error);
    res.status(500).json({ error: 'Unable to create brand.' });
  }
});

app.patch('/api/admin/brands/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    name: z.string().trim().min(2, 'Brand name must be at least 2 characters.').max(80).optional(),
    slug: emptyToUndefined(z.string().trim().min(2).max(100).optional()),
    country: z.string().trim().min(2, 'Country must be at least 2 characters.').max(80).optional(),
    description: z.string().trim().min(3, 'Description must be at least 3 characters.').max(1000).optional(),
    monogram: emptyToUndefined(z.string().trim().min(1).max(3).optional()),
    accentColor: normalizedHexColorSchema.optional(),
    websiteUrl: optionalWebsiteUrlSchema,
    isPopular: z.boolean().optional(),
    displayOrder: z.number().int().min(0).max(9999).optional(),
    seoTitle: optionalNullableText(160),
    seoDescription: optionalNullableText(320),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: parsed.success ? 'Invalid brand ID.' : formatZodError(parsed.error, 'Invalid brand update payload.') });
    return;
  }
  try {
    const d = parsed.data;
    const updates: Record<string, unknown> = { ...d };
    if (d.slug !== undefined) {
      const nextSlug = slugify(d.slug);
      if (!nextSlug) {
        res.status(400).json({ error: 'Invalid slug.' });
        return;
      }
      updates.slug = nextSlug;
    }
    if (d.monogram !== undefined) updates.monogram = d.monogram.toUpperCase();

    const [updated] = await db.update(brands).set(updates).where(eq(brands.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: 'Brand not found.' });
      return;
    }
    res.json({ brand: updated });
  } catch (error) {
    if (pgErrorCode(error) === '23505') {
      res.status(409).json({ error: 'A brand with this slug already exists.' });
      return;
    }
    console.error('Update brand failed:', error);
    res.status(500).json({ error: 'Unable to update brand.' });
  }
});

app.delete('/api/admin/brands/:id', requireSuperAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid brand ID.' });
    return;
  }
  try {
    const [deleted] = await db.delete(brands).where(eq(brands.id, id)).returning({ id: brands.id });
    if (!deleted) {
      res.status(404).json({ error: 'Brand not found.' });
      return;
    }
    res.json({ deleted: true, id: deleted.id });
  } catch (error) {
    if (pgErrorCode(error) === '23503') {
      res.status(409).json({ error: 'Cannot delete brand while smartphones are linked to it.' });
      return;
    }
    console.error('Delete brand failed:', error);
    res.status(500).json({ error: 'Unable to delete brand.' });
  }
});

// Articles / Editorial CRUD
const articleContentBlockSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('heading'), level: z.union([z.literal(2), z.literal(3)]), text: z.string().min(1).max(300), id: z.string().min(1).max(120) }),
  z.object({ type: z.literal('paragraph'), text: z.string().min(1).max(5000) }),
  z.object({ type: z.literal('list'), items: z.array(z.string().min(1).max(500)).min(1).max(50) }),
  z.object({ type: z.literal('table'), headers: z.array(z.string().max(120)).min(1).max(10), rows: z.array(z.array(z.string().max(300))).max(100) }),
  z.object({ type: z.literal('callout'), title: z.string().min(1).max(200), text: z.string().min(1).max(2000) }),
]);

app.get('/api/admin/articles', requireAdmin, async (_req, res) => {
  try {
    const items = await db.select().from(articles).orderBy(desc(articles.updatedAt));
    res.json({ items });
  } catch (error) {
    console.error('Admin articles query failed:', error);
    res.status(500).json({ error: 'Unable to load articles.' });
  }
});

app.post('/api/admin/articles', requireAdmin, async (req, res) => {
  const schema = z.object({
    title: z.string().trim().min(5).max(200),
    slug: z.string().trim().min(3).max(220).optional(),
    excerpt: z.string().trim().min(10).max(500),
    content: z.array(articleContentBlockSchema).min(1).max(200),
    featuredImage: safeUrlSchema.optional(),
    authorName: z.string().trim().min(2).max(100),
    authorRole: z.string().trim().min(2).max(100),
    category: z.string().trim().min(2).max(80),
    tags: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
    editorialRating: z.number().min(0).max(10).nullable().optional(),
    verdict: z.string().trim().max(1000).nullable().optional(),
    relatedPhoneSlugs: z.array(z.string().trim().min(1).max(140)).max(20).optional(),
    readTimeMinutes: z.number().int().min(1).max(60).optional(),
    isFeatured: z.boolean().optional(),
    isPublished: z.boolean().optional(),
    seoTitle: z.string().trim().max(160).nullable().optional(),
    seoDescription: z.string().trim().max(320).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid article payload.' });
    return;
  }
  try {
    const d = parsed.data;
    const slug = slugify(d.slug || d.title);
    if (!slug) {
      res.status(400).json({ error: 'Unable to generate a valid article slug.' });
      return;
    }
    const [created] = await db
      .insert(articles)
      .values({
        title: d.title,
        slug,
        excerpt: d.excerpt,
        content: d.content,
        featuredImage: d.featuredImage || '/src/assets/images/editorial_camera_test_1797759757148.jpg',
        authorName: d.authorName,
        authorRole: d.authorRole,
        category: d.category,
        tags: d.tags ?? [],
        editorialRating: d.editorialRating ?? null,
        verdict: d.verdict ?? null,
        relatedPhoneSlugs: d.relatedPhoneSlugs ?? [],
        readTimeMinutes: d.readTimeMinutes ?? 5,
        isFeatured: d.isFeatured ?? false,
        isPublished: d.isPublished ?? false,
        seoTitle: d.seoTitle ?? `${d.title} | PhoneScope`,
        seoDescription: d.seoDescription ?? d.excerpt,
      })
      .returning();
    res.status(201).json({ article: created });
  } catch (error) {
    if (pgErrorCode(error) === '23505') {
      res.status(409).json({ error: 'An article with this slug already exists.' });
      return;
    }
    console.error('Create article failed:', error);
    res.status(500).json({ error: 'Unable to create article.' });
  }
});

app.patch('/api/admin/articles/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    title: z.string().trim().min(5).max(200).optional(),
    slug: z.string().trim().min(3).max(220).optional(),
    excerpt: z.string().trim().min(10).max(500).optional(),
    content: z.array(articleContentBlockSchema).min(1).max(200).optional(),
    featuredImage: safeUrlSchema.optional(),
    authorName: z.string().trim().min(2).max(100).optional(),
    authorRole: z.string().trim().min(2).max(100).optional(),
    category: z.string().trim().min(2).max(80).optional(),
    tags: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
    editorialRating: z.number().min(0).max(10).nullable().optional(),
    verdict: z.string().trim().max(1000).nullable().optional(),
    relatedPhoneSlugs: z.array(z.string().trim().min(1).max(140)).max(20).optional(),
    readTimeMinutes: z.number().int().min(1).max(60).optional(),
    isFeatured: z.boolean().optional(),
    isPublished: z.boolean().optional(),
    seoTitle: z.string().trim().max(160).nullable().optional(),
    seoDescription: z.string().trim().max(320).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid article update payload.' });
    return;
  }
  try {
    const updates: Record<string, unknown> = { ...parsed.data, updatedAt: new Date() };
    if (parsed.data.slug !== undefined) {
      const nextSlug = slugify(parsed.data.slug);
      if (!nextSlug) {
        res.status(400).json({ error: 'Invalid slug.' });
        return;
      }
      updates.slug = nextSlug;
    }
    const [updated] = await db.update(articles).set(updates).where(eq(articles.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    res.json({ article: updated });
  } catch (error) {
    if (pgErrorCode(error) === '23505') {
      res.status(409).json({ error: 'An article with this slug already exists.' });
      return;
    }
    console.error('Update article failed:', error);
    res.status(500).json({ error: 'Unable to update article.' });
  }
});

app.delete('/api/admin/articles/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid article ID.' });
    return;
  }
  try {
    const [deleted] = await db.delete(articles).where(eq(articles.id, id)).returning({ id: articles.id });
    if (!deleted) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    res.json({ deleted: true, id: deleted.id });
  } catch (error) {
    console.error('Delete article failed:', error);
    res.status(500).json({ error: 'Unable to delete article.' });
  }
});

// Article comment moderation
app.get('/api/admin/comments', requireAdmin, async (_req, res) => {
  try {
    const items = await db
      .select({
        id: articleComments.id,
        articleId: articleComments.articleId,
        articleTitle: articles.title,
        articleSlug: articles.slug,
        articleCategory: articles.category,
        authorName: articleComments.authorName,
        authorAvatar: articleComments.authorAvatar,
        authorEmail: users.email,
        body: articleComments.body,
        status: articleComments.status,
        createdAt: articleComments.createdAt,
      })
      .from(articleComments)
      .innerJoin(articles, eq(articleComments.articleId, articles.id))
      .leftJoin(users, eq(articleComments.userId, users.id))
      .orderBy(desc(articleComments.createdAt))
      .limit(200);
    res.json({ items });
  } catch (error) {
    console.error('Admin comments query failed:', error);
    res.status(500).json({ error: 'Unable to load comments.' });
  }
});

app.patch('/api/admin/comments/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({ status: z.enum(['approved', 'hidden', 'pending']) });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid comment moderation payload.' });
    return;
  }
  try {
    const [updated] = await db
      .update(articleComments)
      .set({ status: parsed.data.status })
      .where(eq(articleComments.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    res.json({ comment: updated });
  } catch (error) {
    console.error('Comment moderation failed:', error);
    res.status(500).json({ error: 'Unable to update comment status.' });
  }
});

app.delete('/api/admin/comments/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid comment ID.' });
    return;
  }
  try {
    const [deleted] = await db.delete(articleComments).where(eq(articleComments.id, id)).returning({ id: articleComments.id });
    if (!deleted) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    res.json({ deleted: true, id: deleted.id });
  } catch (error) {
    console.error('Admin delete comment failed:', error);
    res.status(500).json({ error: 'Unable to delete comment.' });
  }
});

// Newsletter subscribers management & CSV export
app.get('/api/admin/subscribers', requireSuperAdmin, async (_req, res) => {
  try {
    const items = await db
      .select()
      .from(newsletterSubscribers)
      .orderBy(desc(newsletterSubscribers.createdAt))
      .limit(500);
    res.json({ items });
  } catch (error) {
    console.error('Subscribers query failed:', error);
    res.status(500).json({ error: 'Unable to load subscribers.' });
  }
});

app.get('/api/admin/subscribers/export', requireSuperAdmin, async (_req, res) => {
  try {
    const items = await db
      .select()
      .from(newsletterSubscribers)
      .orderBy(desc(newsletterSubscribers.createdAt));
    const lines = ['id,email,subscribed_at'];
    for (const s of items) {
      lines.push([csvCell(s.id), csvCell(s.email), csvCell(s.createdAt.toISOString())].join(','));
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="phonescope-subscribers.csv"');
    res.send(lines.join('\n'));
  } catch (error) {
    console.error('Subscriber export failed:', error);
    res.status(500).json({ error: 'Unable to export subscribers.' });
  }
});

app.delete('/api/admin/subscribers/:id', requireSuperAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid subscriber ID.' });
    return;
  }
  try {
    const [deleted] = await db
      .delete(newsletterSubscribers)
      .where(eq(newsletterSubscribers.id, id))
      .returning({ id: newsletterSubscribers.id });
    if (!deleted) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }
    res.json({ deleted: true, id: deleted.id });
  } catch (error) {
    console.error('Subscriber delete failed:', error);
    res.status(500).json({ error: 'Unable to delete subscriber.' });
  }
});

// Redirects CRUD (relative paths only to prevent open redirects)
const relativePathSchema = z
  .string()
  .trim()
  .min(1)
  .max(240)
  .refine((p) => p.startsWith('/') && !p.startsWith('//'), 'Path must start with a single "/".');

app.get('/api/admin/redirects', requireAdmin, async (_req, res) => {
  try {
    const items = await db.select().from(redirects).orderBy(desc(redirects.createdAt));
    res.json({ items });
  } catch (error) {
    console.error('Redirects query failed:', error);
    res.status(500).json({ error: 'Unable to load redirects.' });
  }
});

app.post('/api/admin/redirects', requireSuperAdmin, async (req, res) => {
  const schema = z.object({
    fromPath: relativePathSchema,
    toPath: relativePathSchema,
    statusCode: z.union([z.literal(301), z.literal(302)]).default(301),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid redirect payload.' });
    return;
  }
  if (parsed.data.fromPath === parsed.data.toPath) {
    res.status(400).json({ error: 'Source and destination paths cannot be identical.' });
    return;
  }
  try {
    const [created] = await db.insert(redirects).values(parsed.data).returning();
    res.status(201).json({ redirect: created });
  } catch (error) {
    if (pgErrorCode(error) === '23505') {
      res.status(409).json({ error: 'A redirect for this source path already exists.' });
      return;
    }
    console.error('Create redirect failed:', error);
    res.status(500).json({ error: 'Unable to create redirect.' });
  }
});

app.patch('/api/admin/redirects/:id', requireSuperAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    fromPath: relativePathSchema,
    toPath: relativePathSchema,
    statusCode: z.union([z.literal(301), z.literal(302)]).default(301),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: parsed.success ? 'Invalid redirect ID.' : parsed.error.issues[0]?.message || 'Invalid redirect payload.' });
    return;
  }
  if (parsed.data.fromPath === parsed.data.toPath) {
    res.status(400).json({ error: 'Source and destination paths cannot be identical.' });
    return;
  }
  try {
    const [updated] = await db
      .update(redirects)
      .set(parsed.data)
      .where(eq(redirects.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Redirect not found.' });
      return;
    }
    res.json({ redirect: updated });
  } catch (error) {
    if (pgErrorCode(error) === '23505') {
      res.status(409).json({ error: 'A redirect for this source path already exists.' });
      return;
    }
    console.error('Update redirect failed:', error);
    res.status(500).json({ error: 'Unable to update redirect.' });
  }
});

app.delete('/api/admin/redirects/:id', requireSuperAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid redirect ID.' });
    return;
  }
  try {
    const [deleted] = await db.delete(redirects).where(eq(redirects.id, id)).returning({ id: redirects.id });
    if (!deleted) {
      res.status(404).json({ error: 'Redirect not found.' });
      return;
    }
    res.json({ deleted: true, id: deleted.id });
  } catch (error) {
    console.error('Delete redirect failed:', error);
    res.status(500).json({ error: 'Unable to delete redirect.' });
  }
});

// User & Role Management (strict admin role only)
app.get('/api/admin/users', requireSuperAdmin, async (_req, res) => {
  try {
    const items = await db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
        avatarUrl: users.avatarUrl,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(200);
    res.json({ items });
  } catch (error) {
    console.error('Users query failed:', error);
    res.status(500).json({ error: 'Unable to load users.' });
  }
});

app.patch('/api/admin/users/:id/role', requireSuperAdmin, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const schema = z.object({ role: z.enum(['user', 'editor', 'admin']) });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid role update payload.' });
    return;
  }
  if (req.dbUser?.id === id && parsed.data.role !== 'admin') {
    res.status(400).json({ error: 'You cannot remove your own administrator role.' });
    return;
  }
  try {
    const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (target.role === 'admin' && parsed.data.role !== 'admin') {
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(eq(users.role, 'admin'));
      if (count <= 1) {
        res.status(400).json({ error: 'At least one administrator account must remain.' });
        return;
      }
    }
    const [updated] = await db
      .update(users)
      .set({ role: parsed.data.role, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
        avatarUrl: users.avatarUrl,
      });
    res.json({ user: updated });
  } catch (error) {
    console.error('Role update failed:', error);
    res.status(500).json({ error: 'Unable to update user role.' });
  }
});

// Secure Cloudinary Signed Upload Endpoints (secret stays server-side only)
app.get('/api/admin/uploads/status', requireAdmin, (_req, res) => {
  const { configured } = getCloudinaryConfig();
  res.json({
    configured,
    provider: configured ? 'cloudinary' : null,
    maxBytes: MAX_UPLOAD_BYTES,
    allowedMimeTypes: Array.from(ALLOWED_UPLOAD_MIMES),
    allowedFolders: Array.from(ALLOWED_UPLOAD_FOLDERS),
  });
});

app.post('/api/admin/uploads/signature', requireAdmin, (req, res) => {
  const { configured, cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  if (!configured) {
    res.status(503).json({
      error: 'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in environment settings.',
    });
    return;
  }

  const schema = z.object({
    folder: z.enum(['smartphones', 'brands', 'articles']).default('smartphones'),
    contentType: z.string().trim(),
    fileSize: z.number().int().positive(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid upload request metadata.' });
    return;
  }
  if (!ALLOWED_UPLOAD_MIMES.has(parsed.data.contentType)) {
    res.status(400).json({ error: 'Unsupported image format. Allowed: JPEG, PNG, WebP, AVIF.' });
    return;
  }
  if (parsed.data.fileSize > MAX_UPLOAD_BYTES) {
    res.status(400).json({ error: 'Image exceeds the 5 MB upload limit.' });
    return;
  }
  if (!ALLOWED_UPLOAD_FOLDERS.has(parsed.data.folder)) {
    res.status(400).json({ error: 'Invalid target folder.' });
    return;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `phonescope/${parsed.data.folder}`;
  const allowedFormats = 'jpg,jpeg,png,webp,avif';
  const stringToSign = `allowed_formats=${allowedFormats}&folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash('sha1').update(stringToSign).digest('hex');

  res.json({
    cloudName,
    apiKey,
    timestamp,
    folder,
    allowedFormats,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
  });
});

app.patch('/api/admin/reviews/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({ status: z.enum(['approved', 'rejected', 'pending']) });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid review moderation payload.' });
    return;
  }
  try {
    const [updated] = await db
      .update(reviews)
      .set({ status: parsed.data.status })
      .where(eq(reviews.id, id))
      .returning();
    res.json({ review: updated });
  } catch (error) {
    console.error('Review moderation failed:', error);
    res.status(500).json({ error: 'Unable to update review status.' });
  }
});

app.patch('/api/admin/submissions/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({ status: z.enum(['pending', 'reviewed', 'resolved']) });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid submission status.' });
    return;
  }
  try {
    const [updated] = await db
      .update(userSubmissions)
      .set({ status: parsed.data.status })
      .where(eq(userSubmissions.id, id))
      .returning();
    res.json({ submission: updated });
  } catch (error) {
    console.error('Submission update failed:', error);
    res.status(500).json({ error: 'Unable to update submission.' });
  }
});

app.delete('/api/admin/reviews/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid review ID.' });
    return;
  }
  try {
    const [deleted] = await db.delete(reviews).where(eq(reviews.id, id)).returning({ id: reviews.id });
    if (!deleted) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ deleted: true, id: deleted.id });
  } catch (error) {
    console.error('Delete review failed:', error);
    res.status(500).json({ error: 'Unable to delete review.' });
  }
});

app.delete('/api/admin/submissions/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid submission ID.' });
    return;
  }
  try {
    const [deleted] = await db.delete(userSubmissions).where(eq(userSubmissions.id, id)).returning({ id: userSubmissions.id });
    if (!deleted) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }
    res.json({ deleted: true, id: deleted.id });
  } catch (error) {
    console.error('Delete submission failed:', error);
    res.status(500).json({ error: 'Unable to delete submission.' });
  }
});

app.patch('/api/admin/ads/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    isEnabled: z.boolean().optional(),
    placementId: z.string().trim().min(2).max(80).optional(),
    label: z.string().trim().min(2).max(80).optional(),
    format: z.string().trim().min(2).max(40).optional(),
    minHeightPx: z.number().int().min(32).max(600).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid ad slot payload.' });
    return;
  }
  try {
    const [updated] = await db
      .update(adPlacements)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(adPlacements.id, id))
      .returning();
    res.json({ placement: updated });
  } catch (error) {
    console.error('Ad placement update failed:', error);
    res.status(500).json({ error: 'Unable to update ad slot.' });
  }
});

app.patch('/api/admin/settings/homepage', requireAdmin, async (req, res) => {
  const schema = z.object({
    showHero: z.boolean(),
    showLatest: z.boolean(),
    showUpcoming: z.boolean(),
    showPopularBrands: z.boolean(),
    showComparisons: z.boolean(),
    showEditorial: z.boolean(),
    showNewsletter: z.boolean(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid section visibility settings.' });
    return;
  }
  try {
    await db
      .insert(siteSettings)
      .values({ key: 'homepage_sections', value: parsed.data, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value: parsed.data, updatedAt: new Date() },
      });
    res.json({ homepageSections: parsed.data });
  } catch (error) {
    console.error('Homepage settings update failed:', error);
    res.status(500).json({ error: 'Unable to save homepage settings.' });
  }
});

// Real database analytics endpoint
app.get('/api/admin/analytics', requireAdmin, async (_req, res) => {
  try {
    const [phoneList, brandList, articleList, reviewList, subscriberList] = await Promise.all([
      selectPhoneWithBrand(),
      db.select().from(brands),
      db.select().from(articles),
      db.select().from(reviews),
      db.select({ id: newsletterSubscribers.id, createdAt: newsletterSubscribers.createdAt }).from(newsletterSubscribers),
    ]);

    const brandCounts = new Map<number, { name: string; count: number; views: number }>();
    for (const b of brandList) {
      brandCounts.set(b.id, { name: b.name, count: 0, views: 0 });
    }
    for (const p of phoneList) {
      const entry = brandCounts.get(p.brandId) ?? { name: p.brandName, count: 0, views: 0 };
      entry.count += 1;
      entry.views += p.viewCount || 0;
      brandCounts.set(p.brandId, entry);
    }

    const phonesByBrand = Array.from(brandCounts.values())
      .filter((b) => b.count > 0)
      .sort((a, b) => b.count - a.count);

    const topViewedPhones = [...phoneList]
      .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
      .slice(0, 10)
      .map((p) => ({
        id: p.id,
        name: p.name,
        brandName: p.brandName,
        slug: p.slug,
        views: p.viewCount || 0,
        pricePkr: p.officialPricePkr ?? p.estimatedPricePkr,
      }));

    const statusMap = new Map<string, number>();
    for (const p of phoneList) {
      statusMap.set(p.launchStatus, (statusMap.get(p.launchStatus) ?? 0) + 1);
    }
    const launchStatusBreakdown = Array.from(statusMap.entries()).map(([name, value]) => ({ name, value }));

    const brackets = [
      { label: 'Under 50k', min: 0, max: 49999, count: 0 },
      { label: '50k - 100k', min: 50000, max: 99999, count: 0 },
      { label: '100k - 200k', min: 100000, max: 199999, count: 0 },
      { label: '200k - 350k', min: 200000, max: 349999, count: 0 },
      { label: '350k+', min: 350000, max: Infinity, count: 0 },
    ];
    for (const p of phoneList) {
      const price = p.officialPricePkr ?? p.estimatedPricePkr;
      if (price == null) continue;
      const b = brackets.find((br) => price >= br.min && price <= br.max);
      if (b) b.count += 1;
    }

    const categoryMap = new Map<string, number>();
    for (const a of articleList) {
      categoryMap.set(a.category, (categoryMap.get(a.category) ?? 0) + 1);
    }
    const articlesByCategory = Array.from(categoryMap.entries()).map(([name, count]) => ({ name, count }));

    const ratings = [1, 2, 3, 4, 5].map((star) => ({
      rating: `${star} Star`,
      count: reviewList.filter((r) => r.rating === star).length,
    }));

    const networkBreakdown = [
      { name: '5G Capable', value: phoneList.filter((p) => p.keyHas5g).length },
      { name: '4G LTE Only', value: phoneList.filter((p) => !p.keyHas5g).length },
    ];

    const ptaBreakdown = [
      { name: 'PTA Approved', value: phoneList.filter((p) => p.ptaApproved).length },
      { name: 'Non-PTA', value: phoneList.filter((p) => !p.ptaApproved).length },
    ];

    const totalViews = phoneList.reduce((acc, p) => acc + (p.viewCount || 0), 0);
    const avgPrice = (() => {
      const priced = phoneList.map((p) => p.officialPricePkr).filter((n): n is number => n != null);
      if (priced.length === 0) return 0;
      return Math.round(priced.reduce((a, b) => a + b, 0) / priced.length);
    })();

    res.json({
      summary: {
        totalViews,
        totalPhones: phoneList.length,
        totalBrands: brandList.length,
        totalArticles: articleList.length,
        totalReviews: reviewList.length,
        totalSubscribers: subscriberList.length,
        avgOfficialPricePkr: avgPrice,
        avgReviewRating:
          reviewList.length > 0
            ? Number((reviewList.reduce((a, r) => a + r.rating, 0) / reviewList.length).toFixed(2))
            : null,
      },
      phonesByBrand,
      topViewedPhones,
      launchStatusBreakdown,
      priceBrackets: brackets.map(({ label, count }) => ({ label, count })),
      articlesByCategory,
      reviewRatings: ratings,
      networkBreakdown,
      ptaBreakdown,
    });
  } catch (error) {
    console.error('Analytics query failed:', error);
    res.status(500).json({ error: 'Unable to compute analytics.' });
  }
});

// Aggregated real database activity logs
app.get('/api/admin/activity-logs', requireAdmin, async (req, res) => {
  try {
    const filterType = String(req.query.type || 'all');
    const [phoneRows, brandRows, articleRows, reviewRows, commentRows, subRows, priceRows, userRows, redirectRows] =
      await Promise.all([
        db.select({ id: smartphones.id, name: smartphones.name, slug: smartphones.slug, updatedAt: smartphones.updatedAt, launchStatus: smartphones.launchStatus }).from(smartphones).orderBy(desc(smartphones.updatedAt)).limit(25),
        db.select({ id: brands.id, name: brands.name, country: brands.country, createdAt: brands.createdAt }).from(brands).orderBy(desc(brands.createdAt)).limit(15),
        db.select({ id: articles.id, title: articles.title, category: articles.category, isPublished: articles.isPublished, authorName: articles.authorName, updatedAt: articles.updatedAt }).from(articles).orderBy(desc(articles.updatedAt)).limit(20),
        db.select({ id: reviews.id, authorName: reviews.authorName, rating: reviews.rating, status: reviews.status, smartphoneName: smartphones.name, createdAt: reviews.createdAt }).from(reviews).innerJoin(smartphones, eq(reviews.smartphoneId, smartphones.id)).orderBy(desc(reviews.createdAt)).limit(20),
        db.select({ id: articleComments.id, authorName: articleComments.authorName, status: articleComments.status, articleTitle: articles.title, createdAt: articleComments.createdAt }).from(articleComments).innerJoin(articles, eq(articleComments.articleId, articles.id)).orderBy(desc(articleComments.createdAt)).limit(20),
        db.select({ id: userSubmissions.id, type: userSubmissions.type, status: userSubmissions.status, contactEmail: userSubmissions.contactEmail, createdAt: userSubmissions.createdAt }).from(userSubmissions).orderBy(desc(userSubmissions.createdAt)).limit(20),
        db.select({ id: phonePriceHistory.id, smartphoneName: smartphones.name, previousPricePkr: phonePriceHistory.previousPricePkr, newPricePkr: phonePriceHistory.newPricePkr, source: phonePriceHistory.source, recordedAt: phonePriceHistory.recordedAt }).from(phonePriceHistory).innerJoin(smartphones, eq(phonePriceHistory.smartphoneId, smartphones.id)).orderBy(desc(phonePriceHistory.recordedAt)).limit(25),
        db.select({ id: users.id, displayName: users.displayName, email: users.email, role: users.role, updatedAt: users.updatedAt }).from(users).orderBy(desc(users.updatedAt)).limit(20),
        db.select({ id: redirects.id, fromPath: redirects.fromPath, toPath: redirects.toPath, statusCode: redirects.statusCode, createdAt: redirects.createdAt }).from(redirects).orderBy(desc(redirects.createdAt)).limit(15),
      ]);

    const entries = [
      ...phoneRows.map((p) => ({
        id: `phone-${p.id}`,
        entity: 'smartphone',
        action: 'Catalog entry updated',
        subject: p.name,
        detail: `Status: ${p.launchStatus} · Slug: /mobiles/${p.slug}`,
        timestamp: p.updatedAt.toISOString(),
      })),
      ...brandRows.map((b) => ({
        id: `brand-${b.id}`,
        entity: 'brand',
        action: 'Brand created',
        subject: b.name,
        detail: `Origin: ${b.country}`,
        timestamp: b.createdAt.toISOString(),
      })),
      ...articleRows.map((a) => ({
        id: `article-${a.id}`,
        entity: 'article',
        action: a.isPublished ? 'Article published' : 'Article draft saved',
        subject: a.title,
        detail: `${a.category} · Author: ${a.authorName}`,
        timestamp: a.updatedAt.toISOString(),
      })),
      ...priceRows.map((pc) => ({
        id: `price-${pc.id}`,
        entity: 'price',
        action: 'Price recorded',
        subject: pc.smartphoneName,
        detail: `${pc.previousPricePkr ? `PKR ${pc.previousPricePkr.toLocaleString('en-PK')} -> ` : ''}PKR ${pc.newPricePkr.toLocaleString('en-PK')} · ${pc.source}`,
        timestamp: pc.recordedAt.toISOString(),
      })),
      ...reviewRows.map((r) => ({
        id: `review-${r.id}`,
        entity: 'review',
        action: `Review ${r.status}`,
        subject: r.smartphoneName,
        detail: `${r.authorName} · ${r.rating}/5 stars`,
        timestamp: r.createdAt.toISOString(),
      })),
      ...commentRows.map((c) => ({
        id: `comment-${c.id}`,
        entity: 'comment',
        action: `Comment ${c.status}`,
        subject: c.articleTitle,
        detail: `Posted by ${c.authorName}`,
        timestamp: c.createdAt.toISOString(),
      })),
      ...subRows.map((s) => ({
        id: `sub-${s.id}`,
        entity: 'submission',
        action: `Report ${s.status}`,
        subject: s.type.replace('_', ' '),
        detail: s.contactEmail ? `From ${s.contactEmail}` : 'Anonymous reader report',
        timestamp: s.createdAt.toISOString(),
      })),
      ...userRows.map((u) => ({
        id: `user-${u.id}`,
        entity: 'user',
        action: 'Account activity',
        subject: u.displayName,
        detail: `${u.email} · Role: ${u.role}`,
        timestamp: u.updatedAt.toISOString(),
      })),
      ...redirectRows.map((r) => ({
        id: `redirect-${r.id}`,
        entity: 'redirect',
        action: `Redirect (${r.statusCode}) added`,
        subject: r.fromPath,
        detail: `Target: ${r.toPath}`,
        timestamp: r.createdAt.toISOString(),
      })),
    ]
      .filter((item) => filterType === 'all' || item.entity === filterType)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 120);

    res.json({ items: entries });
  } catch (error) {
    console.error('Activity logs query failed:', error);
    res.status(500).json({ error: 'Unable to load activity logs.' });
  }
});

// Media library aggregated from existing records + siteSettings custom uploads
interface StoredMediaItem {
  id: string;
  url: string;
  label: string;
  folder: 'smartphones' | 'brands' | 'articles';
  source: 'cloudinary' | 'catalog';
  createdAt: string;
}

app.get('/api/admin/media', requireAdmin, async (_req, res) => {
  try {
    const [phoneRows, articleRows, librarySetting] = await Promise.all([
      db.select({ id: smartphones.id, name: smartphones.name, mainImage: smartphones.mainImage, galleryImages: smartphones.galleryImages, updatedAt: smartphones.updatedAt }).from(smartphones),
      db.select({ id: articles.id, title: articles.title, featuredImage: articles.featuredImage, updatedAt: articles.updatedAt }).from(articles),
      db.select().from(siteSettings).where(eq(siteSettings.key, 'media_library')).limit(1),
    ]);

    const seen = new Set<string>();
    const items: StoredMediaItem[] = [];

    const savedList = ((librarySetting[0]?.value as { items?: StoredMediaItem[] } | undefined)?.items) ?? [];
    for (const entry of savedList) {
      if (!entry?.url || seen.has(entry.url)) continue;
      seen.add(entry.url);
      items.push(entry);
    }

    for (const p of phoneRows) {
      const urls = [p.mainImage, ...(Array.isArray(p.galleryImages) ? p.galleryImages : [])];
      urls.forEach((url, idx) => {
        if (!url || seen.has(url)) return;
        seen.add(url);
        items.push({
          id: `phone-${p.id}-${idx}`,
          url,
          label: idx === 0 ? p.name : `${p.name} (Gallery ${idx})`,
          folder: 'smartphones',
          source: url.includes('cloudinary.com') ? 'cloudinary' : 'catalog',
          createdAt: p.updatedAt.toISOString(),
        });
      });
    }

    for (const a of articleRows) {
      if (!a.featuredImage || seen.has(a.featuredImage)) continue;
      seen.add(a.featuredImage);
      items.push({
        id: `article-${a.id}`,
        url: a.featuredImage,
        label: a.title,
        folder: 'articles',
        source: a.featuredImage.includes('cloudinary.com') ? 'cloudinary' : 'catalog',
        createdAt: a.updatedAt.toISOString(),
      });
    }

    const { configured } = getCloudinaryConfig();
    res.json({ items, cloudinaryConfigured: configured });
  } catch (error) {
    console.error('Media library query failed:', error);
    res.status(500).json({ error: 'Unable to load media library.' });
  }
});

app.post('/api/admin/media', requireAdmin, async (req, res) => {
  const schema = z.object({
    url: safeUrlSchema,
    label: z.string().trim().min(1).max(160),
    folder: z.enum(['smartphones', 'brands', 'articles']).default('smartphones'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid media item.' });
    return;
  }
  try {
    const [row] = await db.select().from(siteSettings).where(eq(siteSettings.key, 'media_library')).limit(1);
    const existing = ((row?.value as { items?: StoredMediaItem[] } | undefined)?.items) ?? [];
    const created: StoredMediaItem = {
      id: `upload-${Date.now().toString(36)}`,
      url: parsed.data.url,
      label: parsed.data.label,
      folder: parsed.data.folder,
      source: parsed.data.url.includes('cloudinary.com') ? 'cloudinary' : 'catalog',
      createdAt: new Date().toISOString(),
    };
    const nextItems = [created, ...existing.filter((item) => item.url !== created.url)].slice(0, 200);
    await upsertSiteSetting('media_library', { items: nextItems });
    res.status(201).json({ item: created });
  } catch (error) {
    console.error('Media save failed:', error);
    res.status(500).json({ error: 'Unable to save media item.' });
  }
});

app.delete('/api/admin/media/:id', requireAdmin, async (req, res) => {
  const id = String(req.params.id || '');
  try {
    const [row] = await db.select().from(siteSettings).where(eq(siteSettings.key, 'media_library')).limit(1);
    const existing = ((row?.value as { items?: StoredMediaItem[] } | undefined)?.items) ?? [];
    const nextItems = existing.filter((item) => item.id !== id);
    await upsertSiteSetting('media_library', { items: nextItems });
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Media delete failed:', error);
    res.status(500).json({ error: 'Unable to remove media entry.' });
  }
});

// Unified site, SEO, and customization settings via siteSettings table
app.get('/api/admin/settings/all', requireAdmin, async (_req, res) => {
  try {
    const [homepageSections, site, seo, customization] = await Promise.all([
      getSiteSetting('homepage_sections', {
        showHero: true,
        showLatest: true,
        showUpcoming: true,
        showPopularBrands: true,
        showComparisons: true,
        showEditorial: true,
        showNewsletter: true,
      }),
      getSiteSetting('site_general_settings', DEFAULT_GENERAL_SETTINGS),
      getSiteSetting('site_seo_settings', DEFAULT_SEO_SETTINGS),
      getSiteSetting('site_theme_customization', DEFAULT_CUSTOMIZATION),
    ]);
    res.json({ homepageSections, site, seo, customization });
  } catch (error) {
    console.error('Load settings failed:', error);
    res.status(500).json({ error: 'Unable to load settings.' });
  }
});

app.patch('/api/admin/settings/site', requireSuperAdmin, async (req, res) => {
  const schema = z.object({
    siteName: z.string().trim().min(2).max(80),
    siteTagline: z.string().trim().max(180),
    contactEmail: z.string().trim().email().max(180),
    defaultCurrency: z.enum(['PKR', 'USD']),
    phonesPerPage: z.number().int().min(6).max(48),
    allowUserReviews: z.boolean(),
    allowArticleComments: z.boolean(),
    maintenanceMode: z.boolean(),
    footerNotice: z.string().trim().max(260),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid site settings.' });
    return;
  }
  try {
    await upsertSiteSetting('site_general_settings', parsed.data);
    res.json({ site: parsed.data });
  } catch (error) {
    console.error('Site settings update failed:', error);
    res.status(500).json({ error: 'Unable to save site settings.' });
  }
});

app.patch('/api/admin/settings/seo', requireAdmin, async (req, res) => {
  const schema = z.object({
    defaultTitle: z.string().trim().min(4).max(160),
    titleTemplate: z.string().trim().min(2).max(100),
    defaultDescription: z.string().trim().min(10).max(320),
    ogImage: z.string().trim().max(500).refine((v) => v === '' || isSafeHttpOrRelativeUrl(v), 'Invalid OG image URL.'),
    twitterHandle: z.string().trim().max(60),
    robotsTxtCustom: z.string().max(1000),
    googleVerification: z.string().trim().max(160),
    canonicalBase: z.string().trim().max(240).refine((v) => v === '' || isSafeHttpOrRelativeUrl(v), 'Invalid canonical URL.'),
    enableJsonLd: z.boolean(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid SEO settings.' });
    return;
  }
  try {
    await upsertSiteSetting('site_seo_settings', parsed.data);
    res.json({ seo: parsed.data });
  } catch (error) {
    console.error('SEO settings update failed:', error);
    res.status(500).json({ error: 'Unable to save SEO settings.' });
  }
});

app.patch('/api/admin/settings/customization', requireAdmin, async (req, res) => {
  const schema = z.object({
    brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    heroHeadline: z.string().trim().min(4).max(140),
    heroSubheadline: z.string().trim().min(4).max(260),
    showAnnouncementBanner: z.boolean(),
    announcementText: z.string().trim().max(200),
    announcementLink: z.string().trim().max(200).refine((v) => v === '' || isSafeHttpOrRelativeUrl(v), 'Invalid announcement link.'),
    defaultListingSort: z.enum(['newest', 'price_asc', 'price_desc', 'popular']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid customization settings.' });
    return;
  }
  try {
    await upsertSiteSetting('site_theme_customization', parsed.data);
    res.json({ customization: parsed.data });
  } catch (error) {
    console.error('Customization update failed:', error);
    res.status(500).json({ error: 'Unable to save customization settings.' });
  }
});

// Unknown API routes return clean JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// ---------- VITE DEV / STATIC PROD MOUNTING ----------
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Prevent Vite 8's client script from attempting a WebSocket connection to port 24678
    // in environments where HMR is disabled (keeps updateStyle/CSS modules fully functional).
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code.replace(
          'await wsTransport.connect(handlers);',
          'return;'
        );
        res.setHeader('Content-Type', 'application/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`PhoneScope server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
