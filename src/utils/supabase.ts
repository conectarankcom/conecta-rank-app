import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { storageService, Profile, Location, Post, Review, MetadataTemplate, AdminListResponse, AdminStats, AdminUserRow, Notification, NotificationType } from './storage';

// Cache para a instância do cliente Supabase e suas credenciais
let supabaseInstance: SupabaseClient | null = null;
let cachedUrl = '';
let cachedKey = '';

// Busca credenciais dinâmicas do LocalStorage ou do arquivo .env
export function getSupabaseConfig() {
  const envUrl = import.meta.env.VITE_SUPABASE_URL;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  
  if (envUrl && envKey) {
    return { supabaseUrl: envUrl, supabaseAnonKey: envKey };
  }

  const settings = storageService.getSettings();
  const supabaseUrl = (settings as any).supabaseUrl || '';
  const supabaseAnonKey = (settings as any).supabaseAnonKey || '';
  return { supabaseUrl, supabaseAnonKey };
}

// Inicializa o cliente do Supabase com verificação reativa de credenciais
export function getSupabaseClient(): SupabaseClient {
  const { supabaseUrl, supabaseAnonKey } = getSupabaseConfig();
  
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase não está configurado. Por favor, adicione a URL e a Anon Key nas Configurações ou no arquivo .env");
  }
  
  if (!supabaseInstance || cachedUrl !== supabaseUrl || cachedKey !== supabaseAnonKey) {
    try {
      supabaseInstance = createClient(supabaseUrl, supabaseAnonKey);
      cachedUrl = supabaseUrl;
      cachedKey = supabaseAnonKey;
    } catch (err) {
      console.error("Falha ao inicializar o Supabase:", err);
      throw err;
    }
  }
  
  return supabaseInstance;
}

// ==========================================
// 1. SERVIÇOS DE PERFIL (profiles)
// ==========================================
export async function dbGetProfile(userId: string): Promise<Profile> {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
    
  if (error) {
    console.error("Erro ao buscar perfis no Supabase:", error);
    throw error;
  }
  
  return mapProfileRow(data);
}

function mapProfileRow(data: any): Profile {
  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    credits: data.credits,
    isPro: data.is_pro,
    isAdmin: data.is_admin,
    isBanned: data.is_banned,
    bannedAt: data.banned_at,
    bannedReason: data.banned_reason,
    lastLoginAt: data.last_login_at,
    createdAt: data.created_at,
    stripeCustomerId: data.stripe_customer_id,
    stripeSubscriptionId: data.stripe_subscription_id,
    stripeSubscriptionStatus: data.stripe_subscription_status,
    stripeCurrentPeriodEnd: data.stripe_current_period_end
  };
}

export async function dbSaveProfile(profile: Profile): Promise<void> {
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: profile.id,
      email: profile.email,
      full_name: profile.fullName,
      credits: profile.credits,
      is_pro: profile.isPro,
      stripe_customer_id: profile.stripeCustomerId,
      stripe_subscription_id: profile.stripeSubscriptionId,
      stripe_subscription_status: profile.stripeSubscriptionStatus,
      stripe_current_period_end: profile.stripeCurrentPeriodEnd
    });

  if (error) {
    console.error("Erro ao salvar perfil no Supabase:", error);
    throw error;
  }
}

export async function dbUpdateProfile(profile: Profile): Promise<void> {
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from('profiles')
    .update({
      email: profile.email,
      full_name: profile.fullName,
      credits: profile.credits,
      is_pro: profile.isPro,
      stripe_customer_id: profile.stripeCustomerId,
      stripe_subscription_id: profile.stripeSubscriptionId,
      stripe_subscription_status: profile.stripeSubscriptionStatus,
      stripe_current_period_end: profile.stripeCurrentPeriodEnd
    })
    .eq('id', profile.id);

  if (error) {
    console.error("Erro ao atualizar perfil no Supabase:", error);
    throw error;
  }
}

export async function dbGetAllProfiles(): Promise<Profile[]> {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('full_name', { ascending: true });
    
  if (error) {
    console.error("Erro ao buscar todos os perfis no Supabase:", error);
    throw error;
  }
  
  return data.map(mapProfileRow);
}

// ==========================================
// 2. SERVIÇOS DE LOCALIDADES (locations)
// ==========================================
export async function dbGetLocations(userId: string): Promise<Location[]> {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('locations')
    .select('*')
    .eq('user_id', userId)
    .order('name', { ascending: true });
    
  if (error) {
    console.error("Erro ao buscar localidades no Supabase:", error);
    throw error;
  }
  
  return data.map(item => ({
    id: item.id,
    userId: item.user_id,
    googleId: item.google_id,
    name: item.name,
    address: item.address,
    latitude: Number(item.latitude),
    longitude: Number(item.longitude),
    zipCode: item.zip_code,
    city: item.city,
    country: item.country,
    website: item.website,
    phone: item.phone
  }));
}

export async function dbAddLocation(loc: Location): Promise<void> {
  const supabase = getSupabaseClient();
  
  const { error } = await supabase
    .from('locations')
    .insert({
      id: loc.id,
      user_id: loc.userId,
      google_id: loc.googleId,
      name: loc.name,
      address: loc.address,
      latitude: loc.latitude,
      longitude: loc.longitude,
      zip_code: loc.zipCode,
      city: loc.city,
      country: loc.country,
      website: loc.website,
      phone: loc.phone
    });
    
  if (error) {
    console.error("Erro ao adicionar localidade no Supabase:", error);
    throw error;
  }
}

export async function dbUpdateLocation(loc: Location): Promise<void> {
  const supabase = getSupabaseClient();
  
  const { error } = await supabase
    .from('locations')
    .update({
      latitude: loc.latitude,
      longitude: loc.longitude,
      city: loc.city,
      country: loc.country,
      website: loc.website,
      phone: loc.phone,
      address: loc.address,
      zip_code: loc.zipCode,
      name: loc.name
    })
    .eq('id', loc.id);
    
  if (error) {
    console.error("Erro ao atualizar localidade no Supabase:", error);
    throw error;
  }
}

// ==========================================
// 3. SERVIÇOS DE POSTAGENS (posts)
// ==========================================
export async function dbGetPosts(locationId: string): Promise<Post[]> {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .eq('location_id', locationId)
    .order('id', { ascending: false });
    
  if (error) {
    console.error("Erro ao buscar postagens no Supabase:", error);
    throw error;
  }
  
  return data.map(item => ({
    id: item.id,
    userId: item.user_id,
    locationId: item.location_id,
    content: item.content,
    contentEn: item.content_en,
    contentEs: item.content_es,
    imageUrl: item.image_url,
    status: item.status,
    scheduledAt: item.scheduled_at,
    publishedAt: item.published_at,
    ctaType: item.cta_type,
    ctaUrl: item.cta_url,
    metadataJson: item.metadata_json
  }));
}

export async function dbAddPost(post: Post): Promise<void> {
  const supabase = getSupabaseClient();
  
  const { error } = await supabase
    .from('posts')
    .insert({
      id: post.id,
      user_id: post.userId,
      location_id: post.locationId,
      content: post.content,
      content_en: post.contentEn,
      content_es: post.contentEs,
      image_url: post.imageUrl,
      status: post.status,
      scheduled_at: post.scheduledAt,
      cta_type: post.ctaType,
      cta_url: post.ctaUrl,
      metadata_json: post.metadataJson
    });
    
  if (error) {
    console.error("Erro ao salvar postagem no Supabase:", error);
    throw error;
  }
}

// ==========================================
// 4. SERVIÇOS DE AVALIAÇÕES (reviews)
// ==========================================
export async function dbGetReviews(locationId: string): Promise<Review[]> {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('location_id', locationId)
    .order('date', { ascending: false });
    
  if (error) {
    console.error("Erro ao buscar avaliações no Supabase:", error);
    throw error;
  }
  
  return data.map(item => ({
    id: item.id,
    locationId: item.location_id,
    customerName: item.customer_name,
    avatarUrl: item.avatar_url,
    rating: item.rating,
    comment: item.comment,
    aiResponse: item.ai_response,
    aiResponseEn: item.ai_response_en,
    aiResponseEs: item.ai_response_es,
    status: item.status,
    date: item.date
  }));
}

export async function dbUpdateReview(id: string, fields: Partial<Review>): Promise<void> {
  const supabase = getSupabaseClient();
  
  const dbFields: any = {};
  if (fields.status) dbFields.status = fields.status;
  if (fields.aiResponse !== undefined) dbFields.ai_response = fields.aiResponse;
  if (fields.aiResponseEn !== undefined) dbFields.ai_response_en = fields.aiResponseEn;
  if (fields.aiResponseEs !== undefined) dbFields.ai_response_es = fields.aiResponseEs;
  
  const { error } = await supabase
    .from('reviews')
    .update(dbFields)
    .eq('id', id);
    
  if (error) {
    console.error("Erro ao atualizar review no Supabase:", error);
    throw error;
  }
}

// ==========================================
// 5. SERVIÇOS DE TEMPLATES DE METADADOS (metadata_templates)
// ==========================================
export async function dbGetTemplates(userId: string): Promise<MetadataTemplate[]> {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('metadata_templates')
    .select('*')
    .eq('user_id', userId);
    
  if (error) {
    console.error("Erro ao buscar templates no Supabase:", error);
    throw error;
  }
  
  return data.map(item => ({
    id: item.id,
    userId: item.user_id,
    name: item.name,
    artist: item.artist,
    software: item.software,
    rating: item.rating,
    mapsUrl: item.maps_url,
    city: item.city,
    country: item.country,
    keywords: item.keywords,
    metadataJson: item.metadata_json // Mapear coluna metadata_json (se existir)
  }));
}

export async function dbAddTemplate(tpl: MetadataTemplate): Promise<void> {
  const supabase = getSupabaseClient();
  
  // Tentar inserir primeiro com a nova coluna metadata_json
  const { error } = await supabase
    .from('metadata_templates')
    .insert({
      id: tpl.id,
      user_id: tpl.userId,
      name: tpl.name,
      artist: tpl.artist,
      software: tpl.software,
      rating: tpl.rating,
      maps_url: tpl.mapsUrl,
      city: tpl.city,
      country: tpl.country,
      keywords: tpl.keywords,
      metadata_json: tpl.metadataJson
    });
    
  if (error) {
    // Se o erro for de coluna inexistente no banco remoto, realiza o fallback salvando apenas os campos padrão
    if (error.message && (error.message.includes('metadata_json') || error.message.includes('column'))) {
      console.warn("A coluna metadata_json não existe na tabela metadata_templates do Supabase. Salvando em modo de compatibilidade.");
      const { error: fallbackError } = await supabase
        .from('metadata_templates')
        .insert({
          id: tpl.id,
          user_id: tpl.userId,
          name: tpl.name,
          artist: tpl.artist,
          software: tpl.software,
          rating: tpl.rating,
          maps_url: tpl.mapsUrl,
          city: tpl.city,
          country: tpl.country,
          keywords: tpl.keywords
        });
      if (fallbackError) {
        throw fallbackError;
      }
    } else {
      throw error;
    }
  }
}

export async function dbDeleteTemplate(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  
  const { error } = await supabase
    .from('metadata_templates')
    .delete()
    .eq('id', id);
    
  if (error) {
    console.error("Erro ao deletar template no Supabase:", error);
    throw error;
  }
}

// Subtrai 1 crédito do usuário e sincroniza com o banco de dados remoto
export async function dbDeductCredit(profile: Profile): Promise<boolean> {
  if (profile.isPro) return true;
  if (profile.credits <= 0) return false;

  const updatedProfile = {
    ...profile,
    credits: profile.credits - 1
  };

  await dbSaveProfile(updatedProfile);
  return true;
}

// ==========================================
// 6. EXPORTAÇÃO E ELIMINAÇÃO DE CONTA (LGPD / RGPD)
// ==========================================
export interface UserDataExport {
  exportedAt: string;
  userId: string;
  profile: Profile | null;
  locations: Location[];
  posts: Post[];
  reviews: Review[];
  templates: MetadataTemplate[];
}

export async function dbExportUserData(userId: string): Promise<UserDataExport> {
  const [profileRes, locationsRes, templatesRes] = await Promise.all([
    getSupabaseClient().from('profiles').select('*').eq('id', userId).maybeSingle(),
    getSupabaseClient().from('locations').select('*').eq('user_id', userId),
    getSupabaseClient().from('metadata_templates').select('*').eq('user_id', userId)
  ]);

  const locationIds = (locationsRes.data || []).map(l => l.id);

  const [postsRes, reviewsRes] = await Promise.all([
    locationIds.length > 0
      ? getSupabaseClient().from('posts').select('*').in('location_id', locationIds)
      : Promise.resolve({ data: [] as Post[], error: null }),
    locationIds.length > 0
      ? getSupabaseClient().from('reviews').select('*').in('location_id', locationIds)
      : Promise.resolve({ data: [] as Review[], error: null })
  ]);

  const profile: Profile | null = profileRes.data ? mapProfileRow(profileRes.data) : null;

  return {
    exportedAt: new Date().toISOString(),
    userId,
    profile,
    locations: (locationsRes.data || []).map(item => ({
      id: item.id,
      userId: item.user_id,
      googleId: item.google_id,
      name: item.name,
      address: item.address,
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
      zipCode: item.zip_code,
      city: item.city,
      country: item.country,
      website: item.website,
      phone: item.phone
    })),
    posts: (postsRes.data || []).map(item => ({
      id: item.id,
      userId: item.user_id,
      locationId: item.location_id,
      content: item.content,
      contentEn: item.content_en,
      contentEs: item.content_es,
      imageUrl: item.image_url,
      status: item.status,
      scheduledAt: item.scheduled_at,
      ctaType: item.cta_type,
      ctaUrl: item.cta_url,
      metadataJson: item.metadata_json
    })),
    reviews: (reviewsRes.data || []).map(item => ({
      id: item.id,
      locationId: item.location_id,
      customerName: item.customer_name,
      avatarUrl: item.avatar_url,
      rating: item.rating,
      comment: item.comment,
      aiResponse: item.ai_response,
      aiResponseEn: item.ai_response_en,
      aiResponseEs: item.ai_response_es,
      status: item.status,
      date: item.date
    })),
    templates: (templatesRes.data || []).map(item => ({
      id: item.id,
      userId: item.user_id,
      name: item.name,
      artist: item.artist,
      software: item.software,
      rating: item.rating,
      mapsUrl: item.maps_url,
      city: item.city,
      country: item.country,
      keywords: item.keywords,
      metadataJson: item.metadata_json
    }))
  };
}

export async function dbDeleteAccount(userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Sessão inválida. Faça login novamente para eliminar a conta.');
  }

  if (session.user.id !== userId) {
    throw new Error('Identificador de utilizador inconsistente. Faça login novamente.');
  }

  const { data, error } = await supabase.functions.invoke('delete-user-account', {
    headers: { Authorization: `Bearer ${session.access_token}` },
    body: { userId }
  });

  if (error) {
    throw new Error(error.message || 'Erro ao eliminar a conta no servidor.');
  }

  if (data && data.success === false) {
    throw new Error(data.message || 'A eliminação da conta falhou.');
  }
}

// ==========================================
// 7. STRIPE CUSTOMER PORTAL (auto-gestão de subscrição)
// ==========================================
export async function dbOpenBillingPortal(userId: string): Promise<string> {
  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Sessão inválida. Faça login novamente para gerir a subscrição.');
  }
  if (session.user.id !== userId) {
    throw new Error('Identificador de utilizador inconsistente.');
  }

  const { data, error } = await supabase.functions.invoke('create-billing-portal-session', {
    headers: { Authorization: `Bearer ${session.access_token}` },
    body: { userId }
  });

  if (error) {
    throw new Error(error.message || 'Erro ao abrir o portal de faturação.');
  }
  if (!data?.url) {
    throw new Error('Resposta inválida. Verifica se STRIPE_API_KEY está configurada no Supabase.');
  }
  return data.url;
}

// ==========================================
// 8. ADMIN PANEL (admin-gated Edge Functions)
// ==========================================

export interface AdminUpdatePayload {
  targetUserId: string;
  action: 'toggle_pro' | 'set_credits' | 'ban' | 'unban' | 'toggle_admin';
  credits?: number;
  reason?: string;
}

export async function dbListUsers(params: {
  page: number;
  pageSize: number;
  search: string;
  filter: 'all' | 'pro' | 'free' | 'banned' | 'admins';
}): Promise<AdminListResponse> {
  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Sessão inválida. Faça login novamente.');
  }

  const { data, error } = await supabase.functions.invoke('admin-list-users', {
    headers: { Authorization: `Bearer ${session.access_token}` },
    body: params,
  });

  if (error) {
    throw new Error(error.message || 'Erro ao listar utilizadores.');
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  return data as AdminListResponse;
}

export async function dbUpdateUser(payload: AdminUpdatePayload): Promise<{ success: boolean; action: string; user: AdminUserRow }> {
  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Sessão inválida. Faça login novamente.');
  }

  const { data, error } = await supabase.functions.invoke('admin-update-user', {
    headers: { Authorization: `Bearer ${session.access_token}` },
    body: payload,
  });

  if (error) {
    throw new Error(error.message || 'Erro ao atualizar utilizador.');
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  return data;
}

export async function dbGetAdminStats(): Promise<AdminStats> {
  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Sessão inválida. Faça login novamente.');
  }

  const { data, error } = await supabase.functions.invoke('admin-get-stats', {
    headers: { Authorization: `Bearer ${session.access_token}` },
  });

  if (error) {
    throw new Error(error.message || 'Erro ao obter estatísticas.');
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  return data as AdminStats;
}

// ==========================================
// 9. PUBLICAÇÃO AUTOMÁTICA DE POSTS AGENDADOS
// ==========================================

export interface PublishedPost {
  id: string;
  content: string;
  scheduled_at: string;
  published_at: string;
  location_id: string;
}

export interface PublishResult {
  published: PublishedPost[];
  count: number;
  scannedAt: string;
}

export async function dbPublishScheduledPosts(): Promise<PublishResult> {
  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Sessão inválida. Faça login novamente.');
  }

  const { data, error } = await supabase.functions.invoke('publish-scheduled-posts', {
    headers: { Authorization: `Bearer ${session.access_token}` },
  });

  if (error) {
    throw new Error(error.message || 'Erro ao publicar posts agendados.');
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  return data as PublishResult;
}

// ==========================================
// 10. SERVIÇOS DE NOTIFICAÇÕES (notifications)
// ==========================================
export interface NotificationRow {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  metadata: Record<string, any> | null;
  read_at: string | null;
  created_at: string;
}

function mapNotificationRow(row: NotificationRow): Notification {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    body: row.body,
    metadata: row.metadata,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

export async function dbListNotifications(options: { limit?: number; onlyUnread?: boolean } = {}): Promise<Notification[]> {
  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) {
    return [];
  }

  let query = supabase
    .from('notifications')
    .select('*')
    .eq('user_id', session.user.id)
    .order('created_at', { ascending: false })
    .limit(options.limit ?? 30);

  if (options.onlyUnread) {
    query = query.is('read_at', null);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Erro ao listar notificações:', error);
    throw error;
  }
  return ((data || []) as NotificationRow[]).map(mapNotificationRow);
}

export async function dbMarkNotificationRead(notificationId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) {
    throw new Error('Sessão inválida.');
  }

  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId)
    .eq('user_id', session.user.id);

  if (error) {
    console.error('Erro ao marcar notificação como lida:', error);
    throw error;
  }
}

export async function dbMarkAllNotificationsRead(): Promise<void> {
  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) {
    throw new Error('Sessão inválida.');
  }

  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', session.user.id)
    .is('read_at', null);

  if (error) {
    console.error('Erro ao marcar todas as notificações como lidas:', error);
    throw error;
  }
}

export async function dbSendTestNotification(): Promise<void> {
  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) {
    throw new Error('Sessão inválida.');
  }

  const { error } = await supabase.from('notifications').insert({
    user_id: session.user.id,
    type: 'system',
    title: 'Notificação de teste',
    body: 'Esta é uma notificação de teste enviada pelo painel de administração.',
    metadata: { source: 'admin-test-button' },
  });

  if (error) {
    console.error('Erro ao enviar notificação de teste:', error);
    throw error;
  }
}
