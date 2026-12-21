import { authFetch } from './firebase';
import type {
  AdminActivityLogItem,
  AdminAllSettingsPayload,
  AdminAnalyticsPayload,
  AdminArticle,
  AdminBrand,
  AdminComment,
  AdminMediaItem,
  AdminOverviewPayload,
  AdminPriceHistoryItem,
  AdminRedirect,
  AdminSubscriber,
  AdminUploadStatus,
  AdminUser,
  PhoneFormPayload,
  SiteCustomizationSettings,
  SiteGeneralSettings,
  SiteSeoSettings,
  UserRole,
} from '../types/admin';
import type { AdPlacementDTO, HomepageSectionsConfig } from '../types/api';

export class AdminApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await authFetch(url, init);
  if (!res.ok) {
    let message = `Request failed (HTTP ${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      // keep fallback message
    }
    if (res.status === 401) {
      throw new AdminApiError(message || 'Your session expired. Please sign in again.', 401);
    }
    if (res.status === 403) {
      throw new AdminApiError(message || 'You do not have permission for this action.', 403);
    }
    throw new AdminApiError(message, res.status);
  }
  return (await res.json()) as T;
}

export const adminApi = {
  getOverview: () => requestJson<AdminOverviewPayload>('/api/admin/overview'),

  // Smartphones
  createPhone: (payload: PhoneFormPayload) =>
    requestJson<{ phone: { id: number; name: string; slug: string } }>('/api/admin/phones', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePhone: (id: number, payload: Partial<PhoneFormPayload>) =>
    requestJson<{ phone: { id: number; name: string; slug: string } }>(`/api/admin/phones/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deletePhone: (id: number) =>
    requestJson<{ deleted: boolean; id: number }>(`/api/admin/phones/${id}`, { method: 'DELETE' }),

  duplicatePhone: (id: number) =>
    requestJson<{ phone: { id: number; name: string; slug: string }; isDraft: boolean }>(`/api/admin/phones/${id}/duplicate`, {
      method: 'POST',
    }),

  setPhonePublished: (id: number, published: boolean) =>
    requestJson<{ id: number; published: boolean; draftPhoneIds: number[] }>(`/api/admin/phones/${id}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ published }),
    }),

  // Price History
  getPriceHistory: () => requestJson<{ items: AdminPriceHistoryItem[] }>('/api/admin/price-history'),

  // Brands
  createBrand: (payload: Omit<AdminBrand, 'id' | 'phoneCount' | 'createdAt'>) =>
    requestJson<{ brand: AdminBrand }>('/api/admin/brands', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateBrand: (id: number, payload: Partial<Omit<AdminBrand, 'id' | 'phoneCount' | 'createdAt'>>) =>
    requestJson<{ brand: AdminBrand }>(`/api/admin/brands/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteBrand: (id: number) =>
    requestJson<{ deleted: boolean; id: number }>(`/api/admin/brands/${id}`, { method: 'DELETE' }),

  // Articles
  getArticles: () => requestJson<{ items: AdminArticle[] }>('/api/admin/articles'),

  createArticle: (payload: Omit<AdminArticle, 'id' | 'publishedAt' | 'updatedAt'>) =>
    requestJson<{ article: AdminArticle }>('/api/admin/articles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateArticle: (id: number, payload: Partial<Omit<AdminArticle, 'id' | 'publishedAt' | 'updatedAt'>>) =>
    requestJson<{ article: AdminArticle }>(`/api/admin/articles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteArticle: (id: number) =>
    requestJson<{ deleted: boolean; id: number }>(`/api/admin/articles/${id}`, { method: 'DELETE' }),

  // Comments, Reviews & Submissions
  getComments: () => requestJson<{ items: AdminComment[] }>('/api/admin/comments'),

  moderateComment: (id: number, status: 'approved' | 'hidden' | 'pending') =>
    requestJson<{ comment: AdminComment }>(`/api/admin/comments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteComment: (id: number) =>
    requestJson<{ deleted: boolean; id: number }>(`/api/admin/comments/${id}`, { method: 'DELETE' }),

  moderateReview: (id: number, status: 'approved' | 'rejected' | 'pending') =>
    requestJson(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteReview: (id: number) =>
    requestJson<{ deleted: boolean; id: number }>(`/api/admin/reviews/${id}`, { method: 'DELETE' }),

  updateSubmission: (id: number, status: 'pending' | 'reviewed' | 'resolved') =>
    requestJson(`/api/admin/submissions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteSubmission: (id: number) =>
    requestJson<{ deleted: boolean; id: number }>(`/api/admin/submissions/${id}`, { method: 'DELETE' }),

  // Subscribers (Super Admin)
  getSubscribers: () => requestJson<{ items: AdminSubscriber[] }>('/api/admin/subscribers'),

  deleteSubscriber: (id: number) =>
    requestJson<{ deleted: boolean; id: number }>(`/api/admin/subscribers/${id}`, { method: 'DELETE' }),

  exportSubscribersCsv: async (): Promise<void> => {
    const res = await authFetch('/api/admin/subscribers/export');
    if (!res.ok) {
      let msg = `Export failed (HTTP ${res.status})`;
      try {
        const j = (await res.json()) as { error?: string };
        if (j.error) msg = j.error;
      } catch {
        // ignore
      }
      throw new AdminApiError(msg, res.status);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'phonescope-subscribers.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  // Redirects
  getRedirects: () => requestJson<{ items: AdminRedirect[] }>('/api/admin/redirects'),

  createRedirect: (payload: { fromPath: string; toPath: string; statusCode: 301 | 302 }) =>
    requestJson<{ redirect: AdminRedirect }>('/api/admin/redirects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateRedirect: (id: number, payload: { fromPath: string; toPath: string; statusCode: 301 | 302 }) =>
    requestJson<{ redirect: AdminRedirect }>(`/api/admin/redirects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteRedirect: (id: number) =>
    requestJson<{ deleted: boolean; id: number }>(`/api/admin/redirects/${id}`, { method: 'DELETE' }),

  // Users & Roles (Super Admin)
  getUsers: () => requestJson<{ items: AdminUser[] }>('/api/admin/users'),

  updateUserRole: (id: number, role: UserRole) =>
    requestJson<{ user: AdminUser }>(`/api/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  // Cloudinary signed uploads & Media library
  getUploadStatus: () => requestJson<AdminUploadStatus>('/api/admin/uploads/status'),

  getMedia: () => requestJson<{ items: AdminMediaItem[]; cloudinaryConfigured: boolean }>('/api/admin/media'),

  registerMedia: (payload: { url: string; label: string; folder: 'smartphones' | 'brands' | 'articles' }) =>
    requestJson<{ item: AdminMediaItem }>('/api/admin/media', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteMedia: (id: string) =>
    requestJson<{ deleted: boolean; id: string }>(`/api/admin/media/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  uploadToCloudinary: async (file: File, folder: 'smartphones' | 'brands' | 'articles'): Promise<string> => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (!allowed.includes(file.type)) {
      throw new AdminApiError('Unsupported image format. Use JPEG, PNG, WebP, or AVIF.', 400);
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new AdminApiError('File exceeds the 5 MB upload limit.', 400);
    }

    const sig = await requestJson<{
      cloudName: string;
      apiKey: string;
      timestamp: number;
      folder: string;
      allowedFormats: string;
      signature: string;
      uploadUrl: string;
    }>('/api/admin/uploads/signature', {
      method: 'POST',
      body: JSON.stringify({ folder, contentType: file.type, fileSize: file.size }),
    });

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', sig.apiKey);
    formData.append('timestamp', String(sig.timestamp));
    formData.append('folder', sig.folder);
    formData.append('allowed_formats', sig.allowedFormats);
    formData.append('signature', sig.signature);

    const uploadRes = await fetch(sig.uploadUrl, { method: 'POST', body: formData });
    if (!uploadRes.ok) {
      const errData = (await uploadRes.json().catch(() => ({}))) as { error?: { message?: string } };
      throw new AdminApiError(errData?.error?.message || 'Cloudinary upload failed.', uploadRes.status);
    }
    const result = (await uploadRes.json()) as { secure_url?: string };
    if (!result.secure_url) {
      throw new AdminApiError('Cloudinary did not return a secure image URL.', 500);
    }
    return result.secure_url;
  },

  // Ads
  updateAd: (id: number, payload: Partial<Pick<AdPlacementDTO, 'isEnabled' | 'placementId' | 'label' | 'format' | 'minHeightPx'>>) =>
    requestJson<{ placement: AdPlacementDTO }>(`/api/admin/ads/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Settings
  getAllSettings: () => requestJson<AdminAllSettingsPayload>('/api/admin/settings/all'),

  updateHomepageSections: (payload: HomepageSectionsConfig) =>
    requestJson<{ homepageSections: HomepageSectionsConfig }>('/api/admin/settings/homepage', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateSiteSettings: (payload: SiteGeneralSettings) =>
    requestJson<{ site: SiteGeneralSettings }>('/api/admin/settings/site', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateSeoSettings: (payload: SiteSeoSettings) =>
    requestJson<{ seo: SiteSeoSettings }>('/api/admin/settings/seo', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateCustomizationSettings: (payload: SiteCustomizationSettings) =>
    requestJson<{ customization: SiteCustomizationSettings }>('/api/admin/settings/customization', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Analytics & Activity Logs
  getAnalytics: () => requestJson<AdminAnalyticsPayload>('/api/admin/analytics'),

  getActivityLogs: (type = 'all') =>
    requestJson<{ items: AdminActivityLogItem[] }>(`/api/admin/activity-logs?type=${encodeURIComponent(type)}`),
};

export function isSuperAdmin(role: string | undefined): boolean {
  return role === 'admin';
}

export function isAdminOrEditor(role: string | undefined): boolean {
  return role === 'admin' || role === 'editor';
}
