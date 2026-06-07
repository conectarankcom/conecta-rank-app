export interface Profile {
  id: string;
  email: string;
  fullName: string;
  credits: number;
  isPro: boolean;
  isAdmin?: boolean;
  isBanned?: boolean;
  bannedAt?: string;
  bannedReason?: string;
  lastLoginAt?: string;
  createdAt?: string;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  stripeSubscriptionStatus?: 'active' | 'past_due' | 'canceled' | 'incomplete' | 'trialing' | 'unpaid' | 'incomplete_expired' | string;
  stripeCurrentPeriodEnd?: string;
}

export interface AdminUserRow {
  id: string;
  email: string;
  is_pro: boolean;
  credits: number;
  is_admin: boolean;
  is_banned: boolean;
  banned_at: string | null;
  banned_reason: string | null;
  last_login_at: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_status: string | null;
  stripe_current_period_end: number | null;
  created_at: string;
  updated_at: string;
}

export interface AdminListResponse {
  users: AdminUserRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminStats {
  totalUsers: number;
  totalPro: number;
  freeUsers: number;
  totalBanned: number;
  totalAdmins: number;
  activeSubs: number;
  pastDueSubs: number;
  canceledSubs: number;
  mrrEur: number;
  arrEur: number;
  conversionRate: number;
  auditLogEntries: number;
  recentSignups: { id: string; created_at: string }[];
  generatedAt: string;
}

export interface Location {
  id: string;
  userId: string;
  googleId: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  zipCode: string;
  city: string;
  country: string;
  website: string;
  phone: string;
}

export interface Post {
  id: string;
  userId: string;
  locationId: string;
  content: string;
  contentEn?: string;
  contentEs?: string;
  imageUrl?: string;
  status: 'draft' | 'scheduled' | 'published';
  scheduledAt?: string;
  publishedAt?: string;
  ctaType?: 'LEARN_MORE' | 'CALL' | 'BOOK' | 'NONE';
  ctaUrl?: string;
  metadataJson?: string; // Saved GeoMetadata configuration
}

export type NotificationType =
  | 'pro_granted'
  | 'pro_revoked'
  | 'credits_changed'
  | 'account_banned'
  | 'account_unbanned'
  | 'admin_granted'
  | 'admin_revoked'
  | 'system';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  metadata?: Record<string, any> | null;
  readAt?: string | null;
  createdAt: string;
}

export interface Review {
  id: string;
  locationId: string;
  customerName: string;
  avatarUrl?: string;
  rating: number;
  comment: string;
  aiResponse?: string;
  aiResponseEn?: string;
  aiResponseEs?: string;
  status: 'pending' | 'replied' | 'ignored';
  date: string;
}

export interface MetadataTemplate {
  id: string;
  userId: string;
  name: string;
  artist: string;
  software: string;
  rating: number;
  mapsUrl: string;
  city: string;
  country: string;
  keywords: string[];
  metadataJson?: string; // Campo opcional para gravar a configuração completa de metadados
}

export interface AppSettings {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

import {
  DEFAULT_PROFILE,
  DEFAULT_LOCATIONS,
  DEFAULT_TEMPLATES,
  DEFAULT_POSTS,
  DEFAULT_REVIEWS,
  DEFAULT_SETTINGS,
} from '../data/seed';

// Chaves do LocalStorage
const KEYS = {
  PROFILE: 'conectarank_profile',
  LOCATIONS: 'conectarank_locations',
  POSTS: 'conectarank_posts',
  REVIEWS: 'conectarank_reviews',
  TEMPLATES: 'conectarank_templates',
  SETTINGS: 'conectarank_settings',
};

// Funções Helpers para ler/escrever no LocalStorage com suporte a seed inicial
export const storageService = {
  init() {
    if (!localStorage.getItem(KEYS.PROFILE)) {
      localStorage.setItem(KEYS.PROFILE, JSON.stringify(DEFAULT_PROFILE));
      localStorage.setItem(KEYS.LOCATIONS, JSON.stringify(DEFAULT_LOCATIONS));
      localStorage.setItem(KEYS.TEMPLATES, JSON.stringify(DEFAULT_TEMPLATES));
      localStorage.setItem(KEYS.POSTS, JSON.stringify(DEFAULT_POSTS));
      localStorage.setItem(KEYS.REVIEWS, JSON.stringify(DEFAULT_REVIEWS));
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    }
  },

  // Perfil
  getProfile(): Profile {
    this.init();
    return JSON.parse(localStorage.getItem(KEYS.PROFILE) || '{}');
  },
  saveProfile(profile: Profile): void {
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  },
  deductCredits(amount: number): boolean {
    const profile = this.getProfile();
    if (profile.isPro) return true; // Créditos ilimitados para Pro
    if (profile.credits < amount) return false;
    profile.credits -= amount;
    this.saveProfile(profile);
    return true;
  },
  addCredits(amount: number): void {
    const profile = this.getProfile();
    profile.credits += amount;
    this.saveProfile(profile);
  },

  // Locais (Locations)
  getLocations(): Location[] {
    this.init();
    return JSON.parse(localStorage.getItem(KEYS.LOCATIONS) || '[]');
  },
  saveLocations(locations: Location[]): void {
    localStorage.setItem(KEYS.LOCATIONS, JSON.stringify(locations));
  },
  addLocation(location: Location): void {
    const locations = this.getLocations();
    locations.push(location);
    this.saveLocations(locations);
  },

  // Templates
  getTemplates(): MetadataTemplate[] {
    this.init();
    return JSON.parse(localStorage.getItem(KEYS.TEMPLATES) || '[]');
  },
  saveTemplates(templates: MetadataTemplate[]): void {
    localStorage.setItem(KEYS.TEMPLATES, JSON.stringify(templates));
  },
  addTemplate(template: MetadataTemplate): void {
    const templates = this.getTemplates();
    templates.push(template);
    this.saveTemplates(templates);
  },
  deleteTemplate(id: string): void {
    const templates = this.getTemplates();
    const filtered = templates.filter(t => t.id !== id);
    this.saveTemplates(filtered);
  },

  // Posts
  getPosts(): Post[] {
    this.init();
    return JSON.parse(localStorage.getItem(KEYS.POSTS) || '[]');
  },
  savePosts(posts: Post[]): void {
    localStorage.setItem(KEYS.POSTS, JSON.stringify(posts));
  },
  addPost(post: Post): void {
    const posts = this.getPosts();
    posts.unshift(post); // adiciona no início
    this.savePosts(posts);
  },
  updatePost(id: string, updatedFields: Partial<Post>): void {
    const posts = this.getPosts();
    const index = posts.findIndex(p => p.id === id);
    if (index !== -1) {
      posts[index] = { ...posts[index], ...updatedFields };
      this.savePosts(posts);
    }
  },

  // Reviews
  getReviews(): Review[] {
    this.init();
    return JSON.parse(localStorage.getItem(KEYS.REVIEWS) || '[]');
  },
  saveReviews(reviews: Review[]): void {
    localStorage.setItem(KEYS.REVIEWS, JSON.stringify(reviews));
  },
  updateReview(id: string, updatedFields: Partial<Review>): void {
    const reviews = this.getReviews();
    const index = reviews.findIndex(r => r.id === id);
    if (index !== -1) {
      reviews[index] = { ...reviews[index], ...updatedFields };
      this.saveReviews(reviews);
    }
  },

  // Configurações
  getSettings(): AppSettings {
    this.init();
    return JSON.parse(localStorage.getItem(KEYS.SETTINGS) || '{}');
  },
  saveSettings(settings: AppSettings): void {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  },

  // Reset Geral para Padrão (Simula F5 inicial limpo)
  resetDatabase(): void {
    localStorage.removeItem(KEYS.PROFILE);
    localStorage.removeItem(KEYS.LOCATIONS);
    localStorage.removeItem(KEYS.TEMPLATES);
    localStorage.removeItem(KEYS.POSTS);
    localStorage.removeItem(KEYS.REVIEWS);
    localStorage.removeItem(KEYS.SETTINGS);
    this.init();
  }
};
