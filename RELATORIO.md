# Relatório Técnico — Conecta Rank v1.0.0

## 1. Visão Geral

| Item | Status |
|------|--------|
| Nome | Conecta Rank |
| Versão | 1.0.0 |
| Tipo | SaaS Web App (Geo-SEO / Google Business Profile) |
| Idioma | Português (PT-PT) |
| Licença | Privado |
| node_modules | Instalado |
| Arquivo `.env` | **AUSENTE** |

## 2. Stack Tecnológico

| Camada | Tecnologia |
|--------|-----------|
| Frontend | React 18 + TypeScript 5.2 |
| Build | Vite 5 + SWC |
| Estilização | TailwindCSS 3.4 + PostCSS |
| Ícones | Lucide React |
| Mapas | Leaflet + OpenStreetMap |
| Charts | Recharts 2.12 |
| Backend/BaaS | Supabase (Auth, DB, Edge Functions, Storage) |
| AI | OpenAI GPT-4o (via Edge Function ou proxy Vite) |
| Pagamentos | Stripe (webhook) |
| Manipulação EXIF | piexifjs + JSZip |

## 3. Estrutura de Diretórios

```
conecta-rank/
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── search_strings.js
├── public/
│   └── media__1780306494358.png
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── components/
│   │   ├── AdminPanel.tsx
│   │   ├── Auth.tsx
│   │   ├── Dashboard.tsx
│   │   ├── DirectoryScanner.tsx
│   │   ├── GeoSeoEditor.tsx
│   │   ├── LandingPage.tsx
│   │   ├── MapSelector.tsx
│   │   ├── PostGenerator.tsx
│   │   ├── PricingModal.tsx
│   │   ├── PrivacyPolicy.tsx
│   │   ├── ReviewsReply.tsx
│   │   ├── Settings.tsx
│   │   ├── Sidebar.tsx
│   │   └── TermsOfService.tsx
│   ├── types/
│   │   └── piexifjs.d.ts
│   └── utils/
│       ├── exifInjector.ts
│       ├── mockData.ts
│       ├── storage.ts
│       └── supabase.ts
└── supabase/
    ├── config.toml
    ├── functions/
    │   ├── openai-completion/
    │   │   └── index.ts
    │   └── stripe-webhook/
    │       └── index.ts
    └── .temp/
```

## 4. Componentes (14)

| Componente | Função |
|-----------|--------|
| `LandingPage` | Página pública completa (hero, simulador, pricing, FAQ, cookie banner) |
| `Auth` | Autenticação via Supabase |
| `Sidebar` | Navegação interna com menu e card de upgrade |
| `Dashboard` | Gráficos Recharts com dados mockados de desempenho |
| `GeoSeoEditor` | Editor de injeção de metadados EXIF/IPTC/XMP |
| `PostGenerator` | Geração de posts para Google Meu Negócio com IA |
| `ReviewsReply` | Resposta automática a avaliações via IA |
| `DirectoryScanner` | Scanner de consistência NAP em diretórios portugueses |
| `AdminPanel` | Gerenciamento de usuários e créditos (admin) |
| `Settings` | Configurações (OpenAI key, Supabase, locais) |
| `PricingModal` | Modal de planos e upgrade |
| `MapSelector` | Seletor de mapa Leaflet |
| `PrivacyPolicy` | Política de privacidade |
| `TermsOfService` | Termos de serviço |

## 5. Integrações

### Backend (Supabase)
- **Auth**: Autenticação por email/senha
- **Database**: Tabelas `profiles`, `locations`, `posts`, `reviews`, `metadata_templates`
- **Edge Functions**:
  - `openai-completion`: Proxy para GPT-4o (protege chave da API)
  - `stripe-webhook`: Processa checkout.session.completed e subscription.deleted

### Frontend
- **OpenAI**: Fallback direto via proxy Vite (`/api/openai`) quando Edge Function falha
- **Stripe**: Integração via webhook (sem client-side Stripe.js aparente)
- **Leaflet**: Mapas OpenStreetMap com tema escuro customizado
- **Recharts**: Gráficos de área e barras no Dashboard

## 6. Problemas Identificados

### Críticos

| # | Problema | Impacto |
|---|----------|---------|
| 1 | **`.env` ausente** — Sem `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | App não conecta com Supabase em produção |
| 2 | **Sem `seed.sql`** — `config.toml` referencia `./seed.sql` mas o arquivo não existe | Migrações de banco quebradas |
| 3 | **Chave OpenAI exposta** — Fallback direto no frontend (`mockData.ts:72-100`) via proxy Vite | Risco de vazamento da API key |

### Médios

| # | Problema | Impacto |
|---|----------|---------|
| 4 | **TS Strict** — `noUnusedLocals` e `noUnusedParameters` ativados (`tsconfig.json:19-20`) | Build pode falhar com variáveis não usadas |
| 5 | **Dados mockados com dados reais misturados** — Lógica de fallback complexa em `App.tsx` e `mockData.ts` | Difícil debug e manutenção |
| 6 | **Upgrade PRO simulado** — `handleUpgradeToPro` em `App.tsx` apenas altera `isPro` no banco sem integração Stripe real | Apenas para testes |

### Leves

| # | Problema | Impacto |
|---|----------|---------|
| 7 | **Leaflet via CDN** — CSS/JS carregados de `unpkg.com` sem fallback offline | App não funciona sem internet |
| 8 | **Strings grandes hardcoded** — `simulateLocalAiPost` em `mockData.ts` contém textos fixos em português | Difícil manutenção e tradução |
| 9 | **Cookie banner** — Apenas simulado no `localStorage` sem consentimento real (LGPD/GDPR) | Não compliant com leis de privacidade |
| 10 | **MapSelector.tsx** — Pode ser componente não implementado ou incompleto | Verificar se está funcional |

## 7. Recomendações

### Imediatas

1. **Criar arquivo `.env`** na raiz com:
   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-anon-key
   VITE_OPENAI_API_KEY=sk-suachaveaqui
   ```

2. **Rodar `npm run build`** para verificar erros de TypeScript estrito.

3. **Criar `supabase/seed.sql`** com as tabelas necessárias.

4. **Remover fallback direto da OpenAI** do frontend — usar apenas Edge Function do Supabase.

### Curtíssimo Prazo

5. **Configurar segredos no Supabase**:
   ```bash
   supabase secrets set OPENAI_API_KEY=sua_chave
   supabase secrets set STRIPE_API_KEY=sua_chave
   supabase secrets set STRIPE_WEBHOOK_SECRET=seu_secret
   ```

6. **Integrar Stripe.js** no frontend para redirecionar ao checkout real.

7. **Adicionar tratamento de erros** para quando Supabase não estiver configurado (UX amigável).

### Médio Prazo

8. **Extrair textos do `simulateLocalAiPost`** para arquivo JSON separado.

9. **Implementar banner de cookies** em conformidade com o Regulamento Geral de Proteção de Dados (RGPD).

10. **Avaliar desempenho do `exifInjector.ts`** com lotes grandes de imagens (o loop `atob` pode ser custoso).
