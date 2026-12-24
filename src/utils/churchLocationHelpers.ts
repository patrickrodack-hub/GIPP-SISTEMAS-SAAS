export interface ChurchMapLocation {
  id: string;
  isSede: boolean;
  nome: string;
  subtitulo: string;
  dirigente: string;
  endereco: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
  pontoReferencia: string;
  fullAddress: string;
  telefone: string;
  whatsapp: string;
  email: string;
  horariosCultos: string;
  logo: string;
  fotoFachada: string;
  lat: number | null;
  lng: number | null;
  hasCoords: boolean;
  dataAbertura?: string;
}

export interface NavigationAppOption {
  id: 'google_maps' | 'waze' | 'apple_maps' | 'uber' | 'geo_native';
  name: string;
  subtitle: string;
  url: string;
  openInNewTab: boolean;
  accentBg: string;
  accentText: string;
  borderColor: string;
}

export function parseCoordinate(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const cleaned = typeof val === 'string' ? val.trim().replace(',', '.') : val;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  return num;
}

export function isValidLatLng(lat: number | null, lng: number | null): boolean {
  if (lat === null || lng === null) return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return false;
  if (lat === 0 && lng === 0) return false;
  return true;
}

export function formatFullChurchAddress(source: {
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  cep?: string;
}): string {
  const streetPart = [
    (source.endereco || '').trim(),
    (source.numero || '').trim() ? `nº ${(source.numero || '').trim()}` : '',
    (source.complemento || '').trim(),
  ]
    .filter(Boolean)
    .join(', ');

  const districtCity = [
    (source.bairro || '').trim(),
    [
      (source.cidade || '').trim(),
      (source.uf || '').trim().toUpperCase(),
    ]
      .filter(Boolean)
      .join(' - '),
  ]
    .filter(Boolean)
    .join(', ');

  const cepPart = (source.cep || '').trim() ? `CEP ${(source.cep || '').trim()}` : '';

  return [streetPart, districtCity, cepPart].filter(Boolean).join(' • ');
}

export function buildGeocodeQueryAddress(source: {
  endereco?: string;
  numero?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  cep?: string;
}): string {
  const parts = [
    [source.endereco, source.numero].filter((v) => v && String(v).trim()).join(', '),
    source.bairro,
    source.cidade,
    source.uf,
    source.cep,
    'Brasil',
  ]
    .map((v) => String(v || '').trim())
    .filter(Boolean);
  return parts.join(', ');
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistanceLabel(km: number | null): string {
  if (km === null || !Number.isFinite(km)) return '';
  if (km < 1) {
    return `${Math.max(10, Math.round(km * 1000))} m`;
  }
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export function buildChurchLocationsFromDb(db: any): ChurchMapLocation[] {
  const locations: ChurchMapLocation[] = [];
  const igreja = db?.igreja || {};
  const membros: any[] = Array.isArray(db?.membros) ? db.membros : [];
  const congregacoes: any[] = Array.isArray(db?.congregacoes) ? db.congregacoes : [];

  // 1. Igreja Sede (Templo Principal)
  const sedeLat = parseCoordinate(igreja.latitude ?? igreja.lat);
  const sedeLng = parseCoordinate(igreja.longitude ?? igreja.lng);
  const sedeHasCoords = isValidLatLng(sedeLat, sedeLng);

  locations.push({
    id: 'sede',
    isSede: true,
    nome: igreja.nome || 'Igreja Sede',
    subtitulo: 'Templo Sede',
    dirigente: igreja.pastor || igreja.pastor_presidente || '',
    endereco: igreja.endereco || '',
    numero: igreja.numero || '',
    complemento: igreja.complemento || '',
    bairro: igreja.bairro || '',
    cidade: igreja.cidade || '',
    uf: igreja.uf || '',
    cep: igreja.cep || '',
    pontoReferencia: igreja.ponto_referencia || '',
    fullAddress: formatFullChurchAddress(igreja),
    telefone: igreja.telefone || '',
    whatsapp: igreja.whatsapp || igreja.telefone || '',
    email: igreja.email || '',
    horariosCultos: igreja.horarios_cultos || '',
    logo: igreja.logo || '',
    fotoFachada: igreja.foto_fachada || '',
    lat: sedeHasCoords ? sedeLat : null,
    lng: sedeHasCoords ? sedeLng : null,
    hasCoords: sedeHasCoords,
    dataAbertura: igreja.data_fundacao || '',
  });

  // 2. Congregações / Filiais cadastradas
  for (const cong of congregacoes) {
    if (!cong || cong.ativa_mapa === false) continue;
    const dirigenteObj = cong.dirigente_id
      ? membros.find((m) => m.id === cong.dirigente_id)
      : null;
    const lat = parseCoordinate(cong.latitude ?? cong.lat);
    const lng = parseCoordinate(cong.longitude ?? cong.lng);
    const hasCoords = isValidLatLng(lat, lng);

    locations.push({
      id: cong.id || `cong_${locations.length}`,
      isSede: false,
      nome: cong.nome || 'Congregação',
      subtitulo: 'Congregação / Filial',
      dirigente: dirigenteObj?.nome || cong.dirigente_nome || '',
      endereco: cong.endereco || '',
      numero: cong.numero || '',
      complemento: cong.complemento || '',
      bairro: cong.bairro || '',
      cidade: cong.cidade || igreja.cidade || '',
      uf: cong.uf || igreja.uf || '',
      cep: cong.cep || '',
      pontoReferencia: cong.ponto_referencia || '',
      fullAddress: formatFullChurchAddress({
        ...cong,
        cidade: cong.cidade || igreja.cidade,
        uf: cong.uf || igreja.uf,
      }),
      telefone: cong.telefone || '',
      whatsapp: cong.whatsapp || cong.telefone || '',
      email: cong.email || '',
      horariosCultos: cong.horarios_cultos || '',
      logo: cong.logo || igreja.logo || '',
      fotoFachada: cong.foto_fachada || '',
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
      hasCoords,
      dataAbertura: cong.data_abertura || '',
    });
  }

  return locations;
}

export function getNavigationAppLinks(location: ChurchMapLocation): NavigationAppOption[] {
  const destQuery = location.hasCoords
    ? `${location.lat},${location.lng}`
    : buildGeocodeQueryAddress(location) || location.fullAddress || location.nome;

  const encodedDest = encodeURIComponent(destQuery);
  const encodedLabel = encodeURIComponent(location.nome || 'Igreja');
  const encodedAddress = encodeURIComponent(location.fullAddress || destQuery);

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodedDest}&travelmode=driving`;

  const wazeUrl = location.hasCoords
    ? `https://waze.com/ul?ll=${location.lat},${location.lng}&navigate=yes`
    : `https://waze.com/ul?q=${encodedDest}&navigate=yes`;

  const appleMapsUrl = location.hasCoords
    ? `https://maps.apple.com/?daddr=${location.lat},${location.lng}&dirflg=d`
    : `https://maps.apple.com/?daddr=${encodedDest}&dirflg=d`;

  const uberUrl = location.hasCoords
    ? `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[latitude]=${location.lat}&dropoff[longitude]=${location.lng}&dropoff[nickname]=${encodedLabel}&dropoff[formatted_address]=${encodedAddress}`
    : `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[formatted_address]=${encodedAddress}&dropoff[nickname]=${encodedLabel}`;

  const geoNativeUrl = location.hasCoords
    ? `geo:${location.lat},${location.lng}?q=${location.lat},${location.lng}(${encodedLabel})`
    : `geo:0,0?q=${encodedDest}`;

  return [
    {
      id: 'google_maps',
      name: 'Google Maps',
      subtitle: 'Navegação passo a passo e trânsito em tempo real',
      url: googleMapsUrl,
      openInNewTab: true,
      accentBg: 'bg-emerald-50 dark:bg-emerald-500/15',
      accentText: 'text-emerald-700 dark:text-emerald-300',
      borderColor: 'border-emerald-200/80 dark:border-emerald-500/30',
    },
    {
      id: 'waze',
      name: 'Waze',
      subtitle: 'Rotas inteligentes com alertas de trânsito',
      url: wazeUrl,
      openInNewTab: true,
      accentBg: 'bg-sky-50 dark:bg-sky-500/15',
      accentText: 'text-sky-700 dark:text-sky-300',
      borderColor: 'border-sky-200/80 dark:border-sky-500/30',
    },
    {
      id: 'apple_maps',
      name: 'Apple Mapas',
      subtitle: 'Navegação nativa para iPhone e iPad (iOS)',
      url: appleMapsUrl,
      openInNewTab: true,
      accentBg: 'bg-indigo-50 dark:bg-indigo-500/15',
      accentText: 'text-indigo-700 dark:text-indigo-300',
      borderColor: 'border-indigo-200/80 dark:border-indigo-500/30',
    },
    {
      id: 'uber',
      name: 'Uber',
      subtitle: 'Solicitar corrida direto para o endereço da igreja',
      url: uberUrl,
      openInNewTab: true,
      accentBg: 'bg-slate-100 dark:bg-slate-800',
      accentText: 'text-slate-900 dark:text-slate-100',
      borderColor: 'border-slate-200 dark:border-slate-700',
    },
    {
      id: 'geo_native',
      name: 'Escolher app do celular',
      subtitle: 'Abre o seletor nativo de GPS do aparelho (99, Maps, Waze...)',
      url: geoNativeUrl,
      openInNewTab: false,
      accentBg: 'bg-amber-50 dark:bg-amber-500/15',
      accentText: 'text-amber-700 dark:text-amber-300',
      borderColor: 'border-amber-200/80 dark:border-amber-500/30',
    },
  ];
}

export function buildWhatsAppLink(rawPhone: string, churchName?: string): string {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  const withCountry = digits.length <= 11 ? `55${digits}` : digits;
  const text = churchName
    ? encodeURIComponent(`Olá! Gostaria de mais informações sobre ${churchName}.`)
    : '';
  return `https://wa.me/${withCountry}${text ? `?text=${text}` : ''}`;
}

export function getClientEnvMapsKey(): string {
  const env = (import.meta as any)?.env || {};
  return String(
    env.VITE_GOOGLE_MAPS_API_KEY ||
      env.VITE_GOOGLE_MAPS_KEY ||
      ''
  ).trim();
}

export async function resolveGoogleMapsClientKey(): Promise<string> {
  const envKey = getClientEnvMapsKey();
  if (envKey) return envKey;
  try {
    const res = await fetch('/api/maps/client-config', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data?.apiKey && typeof data.apiKey === 'string') {
        return data.apiKey.trim();
      }
    }
  } catch {}
  return '';
}

export async function geocodeAddressViaProxy(payload: {
  address?: string;
  addressLines?: string;
  locality?: string;
  administrativeArea?: string;
  postalCode?: string;
}): Promise<{
  success: boolean;
  lat?: number;
  lng?: number;
  formattedAddress?: string;
  error?: string;
  quotaExceeded?: boolean;
}> {
  try {
    const res = await fetch('/api/maps/geocode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429 || data?.quotaExceeded || data?.status === 'RESOURCE_EXHAUSTED' || data?.status === 'OVER_QUERY_LIMIT') {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      return {
        success: false,
        quotaExceeded: true,
        error: data?.error || 'Limite de cota da API do Google Maps atingido.',
      };
    }
    if (!res.ok || !data?.success) {
      return {
        success: false,
        error: data?.error || 'Não foi possível localizar o endereço informado.',
      };
    }
    return {
      success: true,
      lat: Number(data.lat),
      lng: Number(data.lng),
      formattedAddress: data.formattedAddress || '',
    };
  } catch {
    return {
      success: false,
      error: 'Erro de conexão ao consultar o serviço de geocodificação.',
    };
  }
}

export async function lookupBrazilianCep(rawCep: string): Promise<{
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
} | null> {
  const digits = String(rawCep || '').replace(/\D/g, '');
  if (digits.length !== 8) return null;
  try {
    const resp = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
    if (!resp.ok) return null;
    const data = await resp.json();
    if (data?.erro) return null;
    return {
      logradouro: data.logradouro || '',
      bairro: data.bairro || '',
      localidade: data.localidade || '',
      uf: data.uf || '',
    };
  } catch {
    return null;
  }
}
