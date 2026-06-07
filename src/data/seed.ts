import { Profile, Location, Post, Review, MetadataTemplate, AppSettings } from '../utils/storage';

export const DEFAULT_PROFILE: Profile = {
  id: 'usr_1',
  email: 'carlos.silva@marketinglocal.com',
  fullName: 'Carlos Silva',
  credits: 5,
  isPro: false,
};

export const DEFAULT_LOCATIONS: Location[] = [
  {
    id: 'loc_1',
    userId: 'usr_1',
    googleId: 'g_rest_estrela_123',
    name: 'Estrela de Lisboa - Restaurante & Grill',
    address: 'Rua Augusta 147, 1100-053 Lisboa',
    latitude: 38.711822,
    longitude: -9.138435,
    zipCode: '1100-053',
    city: 'Lisboa',
    country: 'Portugal',
    website: 'https://estreladelisboa.pt',
    phone: '+351 21 345 6789'
  },
  {
    id: 'loc_2',
    userId: 'usr_1',
    googleId: 'g_barbearia_imperio',
    name: 'Barbearia Império Gourmet',
    address: 'Av. Paulista 1000, 01310-100 São Paulo',
    latitude: -23.561502,
    longitude: -46.656012,
    zipCode: '01310-100',
    city: 'São Paulo',
    country: 'Brasil',
    website: 'https://barbeariaimperio.com.br',
    phone: '+55 11 98888-7777'
  }
];

export const DEFAULT_TEMPLATES: MetadataTemplate[] = [
  {
    id: 'tpl_1',
    userId: 'usr_1',
    name: 'Lisboa GeoSEO Premium',
    artist: 'Carlos Silva',
    software: 'Conecta Rank Engine',
    rating: 5,
    mapsUrl: 'https://maps.google.com/?cid=1234567890123456',
    city: 'Lisboa',
    country: 'PRT',
    keywords: ['restaurante lisboa', 'melhor bacalhau lisboa', 'comida tipica portuguesa', 'onde comer em lisboa', 'restaurante rua augusta']
  },
  {
    id: 'tpl_2',
    userId: 'usr_1',
    name: 'São Paulo Barbearia Otimizado',
    artist: 'Carlos Silva',
    software: 'Conecta Rank Engine',
    rating: 5,
    mapsUrl: 'https://maps.google.com/?cid=9876543210987654',
    city: 'São Paulo',
    country: 'BRA',
    keywords: ['barbearia paulista', 'melhor barba sao paulo', 'corte de cabelo masculino', 'barber shop sp', 'barbearia gourmet paulista']
  }
];

export const DEFAULT_POSTS: Post[] = [
  {
    id: 'pst_1',
    userId: 'usr_1',
    locationId: 'loc_1',
    content: 'Procurando o melhor Bacalhau à Brás de Lisboa? Aqui no Estrela de Lisboa preparamos essa iguaria com ingredientes selecionados, azeite extra virgem de oliva de produtor local e aquele toque secreto do nosso Chef. Venha nos visitar na icônica Rua Augusta ou faça já sua reserva pelo nosso site. Garantimos uma experiência gastronômica autêntica e inesquecível no coração da capital!',
    status: 'published',
    ctaType: 'LEARN_MORE',
    ctaUrl: 'https://estreladelisboa.pt/reservas',
    imageUrl: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80',
    metadataJson: JSON.stringify(DEFAULT_TEMPLATES[0])
  },
  {
    id: 'pst_2',
    userId: 'usr_1',
    locationId: 'loc_1',
    content: 'O fim de semana está chegando e nada combina mais do que uma boa grelhada mista acompanhada por vinhos da região do Douro. Nossos cortes são selecionados e preparados na brasa no ponto exato. Reúna os amigos e a família para um almoço memorável. Reservas limitadas devido à alta procura no salão principal!',
    status: 'scheduled',
    scheduledAt: '2026-06-05T19:00',
    ctaType: 'BOOK',
    ctaUrl: 'https://estreladelisboa.pt/reservas',
    imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
    metadataJson: JSON.stringify(DEFAULT_TEMPLATES[0])
  }
];

export const DEFAULT_REVIEWS: Review[] = [
  {
    id: 'rev_1',
    locationId: 'loc_1',
    customerName: 'Maria Antónia Santos',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80',
    rating: 5,
    comment: 'Comida simplesmente deliciosa e atendimento fantástico! O bacalhau estava divinal, super macio e saboroso. A equipe é extremamente simpática e atenciosa, mesmo com a casa cheia na hora de almoço. Recomendo muito e com certeza voltarei na próxima viagem a Lisboa.',
    aiResponse: 'Olá Maria Antónia! Muito obrigado pela excelente avaliação e pelas amáveis palavras. Ficamos imensamente felizes em saber que apreciou o nosso bacalhau e que o atendimento esteve à altura das suas expectativas. Será sempre um enorme prazer recebê-la no Estrela de Lisboa. Até breve!',
    status: 'replied',
    date: '2026-05-28'
  },
  {
    id: 'rev_2',
    locationId: 'loc_1',
    customerName: 'Joao Pereira',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80',
    rating: 2,
    comment: 'O sabor da comida é excelente, mas o tempo de espera no salão foi absurdo. Demorou mais de 45 minutos para entregarem o prato principal e quando chegou as batatas fritas já estavam frias. Precisam melhorar urgentemente a organização dos garçons.',
    status: 'pending',
    date: '2026-05-30'
  },
  {
    id: 'rev_3',
    locationId: 'loc_1',
    customerName: 'Guillaume Dupont',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80',
    rating: 5,
    comment: 'Very authentic Portuguese restaurant! The service was fast, staff speaks good English. The octopus was cooked perfectly and the green wine suggestion was top notch. A bit touristy location but prices are fair.',
    status: 'pending',
    date: '2026-06-01'
  }
];

export const DEFAULT_SETTINGS: AppSettings = {};
