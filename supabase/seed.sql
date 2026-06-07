-- ============================================
-- Conecta Rank — Seed SQL
-- ============================================

-- 1. EXTENSIONS
create extension if not exists "pgcrypto";

-- 2. TABLES

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  full_name text not null default '',
  credits int not null default 5,
  is_pro boolean not null default false,
  stripe_customer_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  google_id text not null default '',
  name text not null,
  address text not null default '',
  latitude numeric(10,7) not null default 0,
  longitude numeric(10,7) not null default 0,
  zip_code text not null default '',
  city text not null default '',
  country text not null default '',
  website text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  content text not null default '',
  image_url text not null default '',
  status text not null default 'draft' check (status in ('draft','scheduled','published')),
  scheduled_at timestamptz,
  cta_type text not null default 'NONE' check (cta_type in ('LEARN_MORE','CALL','BOOK','NONE')),
  cta_url text not null default '',
  metadata_json text,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  customer_name text not null default '',
  avatar_url text,
  rating int not null default 5 check (rating between 1 and 5),
  comment text not null default '',
  ai_response text,
  status text not null default 'pending' check (status in ('pending','replied','ignored')),
  date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.metadata_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  artist text not null default '',
  software text not null default 'Conecta Rank Engine',
  rating int not null default 5,
  maps_url text not null default '',
  city text not null default '',
  country text not null default '',
  keywords text[] not null default '{}',
  metadata_json text,
  created_at timestamptz not null default now()
);

-- 3. INDEXES
create index if not exists idx_locations_user_id on public.locations(user_id);
create index if not exists idx_posts_location_id on public.posts(location_id);
create index if not exists idx_reviews_location_id on public.reviews(location_id);
create index if not exists idx_metadata_templates_user_id on public.metadata_templates(user_id);

-- 4. ENABLE RLS
alter table public.profiles enable row level security;
alter table public.locations enable row level security;
alter table public.posts enable row level security;
alter table public.reviews enable row level security;
alter table public.metadata_templates enable row level security;

-- 5. RLS POLICIES
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can read own locations"
  on public.locations for select
  using (auth.uid() = user_id);

create policy "Users can insert own locations"
  on public.locations for insert
  with check (auth.uid() = user_id);

create policy "Users can update own locations"
  on public.locations for update
  using (auth.uid() = user_id);

create policy "Users can read own posts"
  on public.posts for select
  using (auth.uid() = user_id);

create policy "Users can insert own posts"
  on public.posts for insert
  with check (auth.uid() = user_id);

create policy "Users can update own posts"
  on public.posts for update
  using (auth.uid() = user_id);

create policy "Users can read own reviews"
  on public.reviews for select
  using (exists (select 1 from public.locations where id = reviews.location_id and user_id = auth.uid()));

create policy "Users can update own reviews"
  on public.reviews for update
  using (exists (select 1 from public.locations where id = reviews.location_id and user_id = auth.uid()));

create policy "Users can read own templates"
  on public.metadata_templates for select
  using (auth.uid() = user_id);

create policy "Users can insert own templates"
  on public.metadata_templates for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own templates"
  on public.metadata_templates for delete
  using (auth.uid() = user_id);

-- 6. SEED DATA (utilizador fictício para desenvolvimento)

insert into public.profiles (id, email, full_name, credits, is_pro) values
  ('00000000-0000-0000-0000-000000000001', 'carlos.silva@marketinglocal.com', 'Carlos Silva', 10, false)
on conflict (id) do nothing;

insert into public.locations (id, user_id, google_id, name, address, latitude, longitude, zip_code, city, country, website, phone) values
  ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001', 'g_rest_estrela_123', 'Estrela de Lisboa - Restaurante & Grill', 'Rua Augusta 147, 1100-053 Lisboa', 38.711822, -9.138435, '1100-053', 'Lisboa', 'Portugal', 'https://estreladelisboa.pt', '+351 21 345 6789'),
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'g_barbearia_imperio', 'Barbearia Império Gourmet', 'Av. Paulista 1000, 01310-100 São Paulo', -23.561502, -46.656012, '01310-100', 'São Paulo', 'Brasil', 'https://barbeariaimperio.com.br', '+55 11 98888-7777')
on conflict (id) do nothing;

insert into public.metadata_templates (id, user_id, name, artist, software, rating, maps_url, city, country, keywords, metadata_json) values
  ('00000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000001', 'Lisboa GeoSEO Premium', 'Carlos Silva', 'Conecta Rank Engine', 5, 'https://maps.google.com/?cid=1234567890123456', 'Lisboa', 'PRT', '{restaurante lisboa, melhor bacalhau lisboa, comida tipica portuguesa, onde comer em lisboa, restaurante rua augusta}', null),
  ('00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000001', 'São Paulo Barbearia Otimizado', 'Carlos Silva', 'Conecta Rank Engine', 5, 'https://maps.google.com/?cid=9876543210987654', 'São Paulo', 'BRA', '{barbearia paulista, melhor barba sao paulo, corte de cabelo masculino, barber shop sp, barbearia gourmet paulista}', null)
on conflict (id) do nothing;

insert into public.posts (id, user_id, location_id, content, image_url, status, cta_type, cta_url) values
  ('00000000-0000-0000-0000-000000000030', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000010', 'Procurando o melhor Bacalhau à Brás de Lisboa? Aqui no Estrela de Lisboa preparamos essa iguaria com ingredientes selecionados, azeite extra virgem de oliva de produtor local e aquele toque secreto do nosso Chef. Venha nos visitar na icônica Rua Augusta ou faça já sua reserva pelo nosso site. Garantimos uma experiência gastronômica autêntica e inesquecível no coração da capital!', 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80', 'published', 'LEARN_MORE', 'https://estreladelisboa.pt/reservas'),
  ('00000000-0000-0000-0000-000000000031', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000010', 'O fim de semana está chegando e nada combina mais do que uma boa grelhada mista acompanhada por vinhos da região do Douro. Nossos cortes são selecionados e preparados na brasa no ponto exato. Reúna os amigos e a família para um almoço memorável. Reservas limitadas devido à alta procura no salão principal!', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80', 'scheduled', 'BOOK', 'https://estreladelisboa.pt/reservas')
on conflict (id) do nothing;

insert into public.reviews (id, location_id, customer_name, avatar_url, rating, comment, ai_response, status, date) values
  ('00000000-0000-0000-0000-000000000040', '00000000-0000-0000-0000-000000000010', 'Maria Antónia Santos', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80', 5, 'Comida simplesmente deliciosa e atendimento fantástico! O bacalhau estava divinal, super macio e saboroso. A equipe é extremamente simpática e atenciosa, mesmo com a casa cheia na hora de almoço. Recomendo muito e com certeza voltarei na próxima viagem a Lisboa.', 'Olá Maria Antónia! Muito obrigado pela excelente avaliação e pelas amáveis palavras. Ficamos imensamente felizes em saber que apreciou o nosso bacalhau e que o atendimento esteve à altura das suas expectativas. Será sempre um enorme prazer recebê-la no Estrela de Lisboa. Até breve!', 'replied', '2026-05-28'),
  ('00000000-0000-0000-0000-000000000041', '00000000-0000-0000-0000-000000000010', 'Joao Pereira', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80', 2, 'O sabor da comida é excelente, mas o tempo de espera no salão foi absurdo. Demorou mais de 45 minutos para entregarem o prato principal e quando chegou as batatas fritas já estavam frias. Precisam melhorar urgentemente a organização dos garçons.', null, 'pending', '2026-05-30'),
  ('00000000-0000-0000-0000-000000000042', '00000000-0000-0000-0000-000000000010', 'Guillaume Dupont', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80', 5, 'Very authentic Portuguese restaurant! The service was fast, staff speaks good English. The octopus was cooked perfectly and the green wine suggestion was top notch. A bit touristy location but prices are fair.', null, 'pending', '2026-06-01')
on conflict (id) do nothing;
