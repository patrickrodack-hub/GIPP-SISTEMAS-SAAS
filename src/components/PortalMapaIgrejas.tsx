import React, { useState, useEffect, useMemo, useContext, useCallback } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  Navigation,
  Phone,
  MessageCircle,
  Clock,
  User,
  Search,
  Building2,
  ChevronLeft,
  Crosshair,
  Copy,
  Check,
  ExternalLink,
  Compass,
  List,
  Map as MapIcon,
  X,
  Car,
  Smartphone,
  AlertCircle,
  Loader2,
  Maximize2,
} from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';
import { CachedImage } from './CachedImage';
import { copyToClipboard } from '../utils/sharedHelpers';
import {
  ChurchMapLocation,
  buildChurchLocationsFromDb,
  calculateDistanceKm,
  formatDistanceLabel,
  getNavigationAppLinks,
  buildWhatsAppLink,
  resolveGoogleMapsClientKey,
} from '../utils/churchLocationHelpers';

const BRAZIL_DEFAULT_CENTER = { lat: -15.793889, lng: -47.882778 };
const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

interface MapCameraControllerProps {
  locations: ChurchMapLocation[];
  selectedLocation: ChurchMapLocation | null;
  userPosition: { lat: number; lng: number } | null;
  fitAllTrigger: number;
}

const MapCameraController: React.FC<MapCameraControllerProps> = ({
  locations,
  selectedLocation,
  userPosition,
  fitAllTrigger,
}) => {
  const map = useMap();
  const [hasInitializedBounds, setHasInitializedBounds] = useState(false);

  const fitAllMarkers = useCallback(() => {
    if (!map) return;
    const mapped = locations.filter((l) => l.hasCoords && l.lat !== null && l.lng !== null);
    if (mapped.length === 0) return;

    if (mapped.length === 1 && !userPosition) {
      map.panTo({ lat: mapped[0].lat!, lng: mapped[0].lng! });
      map.setZoom(16);
      return;
    }

    const gm = (window as any)?.google?.maps;
    if (!gm?.LatLngBounds) {
      map.panTo({ lat: mapped[0].lat!, lng: mapped[0].lng! });
      map.setZoom(13);
      return;
    }

    const bounds = new gm.LatLngBounds();
    mapped.forEach((loc) => {
      bounds.extend({ lat: loc.lat!, lng: loc.lng! });
    });
    if (userPosition) {
      bounds.extend(userPosition);
    }
    map.fitBounds(bounds, { top: 56, right: 44, bottom: 56, left: 44 });
  }, [map, locations, userPosition]);

  // Ajusta o enquadramento inicial uma única vez quando o mapa carregar
  useEffect(() => {
    if (!map || hasInitializedBounds) return;
    const mapped = locations.filter((l) => l.hasCoords);
    if (mapped.length > 0) {
      fitAllMarkers();
      setHasInitializedBounds(true);
    }
  }, [map, locations, hasInitializedBounds, fitAllMarkers]);

  // Re-enquadra quando o usuário clicar em "Ver todas"
  useEffect(() => {
    if (!map || fitAllTrigger === 0) return;
    fitAllMarkers();
  }, [map, fitAllTrigger, fitAllMarkers]);

  // Centraliza suavemente ao selecionar uma igreja específica
  useEffect(() => {
    if (!map || !selectedLocation?.hasCoords || selectedLocation.lat === null || selectedLocation.lng === null) {
      return;
    }
    map.panTo({ lat: selectedLocation.lat, lng: selectedLocation.lng });
    const currentZoom = map.getZoom();
    if (typeof currentZoom === 'number' && currentZoom < 15) {
      map.setZoom(16);
    }
  }, [map, selectedLocation?.id, selectedLocation?.lat, selectedLocation?.lng, selectedLocation?.hasCoords]);

  return null;
};

interface ChurchAdvancedMarkerProps {
  location: ChurchMapLocation;
  isSelected: boolean;
  isInfoOpen: boolean;
  distanceLabel: string;
  onSelect: (loc: ChurchMapLocation, openInfo: boolean) => void;
  onCloseInfo: () => void;
  onOpenRouteModal: (loc: ChurchMapLocation) => void;
}

const ChurchAdvancedMarker: React.FC<ChurchAdvancedMarkerProps> = ({
  location,
  isSelected,
  isInfoOpen,
  distanceLabel,
  onSelect,
  onCloseInfo,
  onOpenRouteModal,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  if (!location.hasCoords || location.lat === null || location.lng === null) {
    return null;
  }

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: location.lat, lng: location.lng }}
        title={location.nome}
        zIndex={isSelected ? 35 : location.isSede ? 25 : 15}
        onClick={() => onSelect(location, true)}
      >
        <Pin
          background={location.isSede ? '#059669' : isSelected ? '#4f46e5' : '#2563eb'}
          borderColor={isSelected ? '#ffffff' : location.isSede ? '#047857' : '#1d4ed8'}
          glyphColor="#ffffff"
          scale={isSelected ? 1.3 : location.isSede ? 1.18 : 1.0}
        />
      </AdvancedMarker>

      {isInfoOpen && marker && (
        <InfoWindow anchor={marker} onCloseClick={onCloseInfo} maxWidth={270}>
          <div className="p-1 text-slate-900 font-sans">
            <div className="flex items-center gap-1.5 mb-1">
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                  location.isSede
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-indigo-100 text-indigo-800'
                }`}
              >
                {location.isSede ? 'Templo Sede' : 'Congregação'}
              </span>
              {distanceLabel && (
                <span className="text-[10px] font-bold text-slate-500">
                  • {distanceLabel}
                </span>
              )}
            </div>
            <h4 className="font-extrabold text-sm text-slate-900 leading-snug">
              {location.nome}
            </h4>
            {location.fullAddress && (
              <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                {location.fullAddress}
              </p>
            )}
            {location.dirigente && (
              <p className="text-[11px] text-slate-500 mt-1 font-medium">
                {location.isSede ? 'Pastor:' : 'Dirigente:'} {location.dirigente}
              </p>
            )}
            <button
              type="button"
              onClick={() => onOpenRouteModal(location)}
              className="mt-2.5 w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Navigation size={13} /> Traçar Rota
            </button>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface PortalMapaIgrejasProps {
  user?: any;
  db: any;
  setView: (view: string) => void;
}

const PortalMapaIgrejas: React.FC<PortalMapaIgrejasProps> = ({ user, db, setView }) => {
  const { addToast } = useContext(ChurchContext);

  const [mapsApiKey, setMapsApiKey] = useState<string>('');
  const [keyLoading, setKeyLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterType, setFilterType] = useState<'todas' | 'sede' | 'congregacoes'>('todas');
  const [mobileTab, setMobileTab] = useState<'mapa' | 'lista'>('mapa');
  const [selectedId, setSelectedId] = useState<string>('sede');
  const [infoWindowId, setInfoWindowId] = useState<string | null>(null);
  const [routeModalLocation, setRouteModalLocation] = useState<ChurchMapLocation | null>(null);
  const [userPosition, setUserPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingUser, setLocatingUser] = useState<boolean>(false);
  const [fitAllTrigger, setFitAllTrigger] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    resolveGoogleMapsClientKey().then((key) => {
      if (mounted) {
        setMapsApiKey(key);
        setKeyLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const allLocations = useMemo(() => buildChurchLocationsFromDb(db), [db?.igreja, db?.congregacoes, db?.membros]);

  const distanceById = useMemo(() => {
    const mapDist: Record<string, number | null> = {};
    allLocations.forEach((loc) => {
      if (userPosition && loc.hasCoords && loc.lat !== null && loc.lng !== null) {
        mapDist[loc.id] = calculateDistanceKm(userPosition.lat, userPosition.lng, loc.lat, loc.lng);
      } else {
        mapDist[loc.id] = null;
      }
    });
    return mapDist;
  }, [allLocations, userPosition]);

  const filteredLocations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const filtered = allLocations.filter((loc) => {
      if (filterType === 'sede' && !loc.isSede) return false;
      if (filterType === 'congregacoes' && loc.isSede) return false;
      if (!q) return true;
      const hay = [
        loc.nome,
        loc.subtitulo,
        loc.dirigente,
        loc.endereco,
        loc.bairro,
        loc.cidade,
        loc.uf,
        loc.pontoReferencia,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    if (userPosition) {
      return [...filtered].sort((a, b) => {
        const da = distanceById[a.id];
        const dbVal = distanceById[b.id];
        if (da !== null && dbVal !== null) return da - dbVal;
        if (da !== null) return -1;
        if (dbVal !== null) return 1;
        return a.isSede ? -1 : b.isSede ? 1 : 0;
      });
    }
    return filtered;
  }, [allLocations, filterType, searchTerm, userPosition, distanceById]);

  const mappedLocations = useMemo(
    () => filteredLocations.filter((l) => l.hasCoords && l.lat !== null && l.lng !== null),
    [filteredLocations]
  );

  // Seleciona automaticamente a congregação do membro ou a Sede ao abrir
  useEffect(() => {
    if (allLocations.length === 0) return;
    const stillExists = allLocations.some((l) => l.id === selectedId);
    if (stillExists) return;

    const memberBranch = user?.congregacao_id
      ? allLocations.find((l) => l.id === user.congregacao_id)
      : null;
    const firstMapped = allLocations.find((l) => l.hasCoords);
    setSelectedId(memberBranch?.id || firstMapped?.id || allLocations[0].id);
  }, [allLocations, selectedId, user?.congregacao_id]);

  const selectedLocation = useMemo(() => {
    return (
      filteredLocations.find((l) => l.id === selectedId) ||
      allLocations.find((l) => l.id === selectedId) ||
      filteredLocations[0] ||
      allLocations[0] ||
      null
    );
  }, [filteredLocations, allLocations, selectedId]);

  const initialCenter = useMemo(() => {
    const first = mappedLocations[0] || allLocations.find((l) => l.hasCoords);
    if (first && first.lat !== null && first.lng !== null) {
      return { lat: first.lat, lng: first.lng };
    }
    return BRAZIL_DEFAULT_CENTER;
  }, [mappedLocations, allLocations]);

  const totalMappedAll = useMemo(
    () => allLocations.filter((l) => l.hasCoords).length,
    [allLocations]
  );

  const handleSelectLocation = (loc: ChurchMapLocation, openInfo = false) => {
    setSelectedId(loc.id);
    if (openInfo && loc.hasCoords) {
      setInfoWindowId(loc.id);
    } else if (!openInfo) {
      setInfoWindowId(loc.hasCoords ? loc.id : null);
    }
  };

  const handleLocateMe = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      addToast('Geolocalização não suportada neste dispositivo.', 'warning');
      return;
    }
    setLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextPos = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setUserPosition(nextPos);
        setLocatingUser(false);
        setFitAllTrigger((n) => n + 1);
        addToast('Sua localização foi ativada! As igrejas foram ordenadas pela proximidade.', 'success');
      },
      () => {
        setLocatingUser(false);
        addToast('Não foi possível acessar o GPS. Autorize a permissão de localização no aparelho.', 'warning');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCopyAddress = (loc: ChurchMapLocation) => {
    const textToCopy = loc.fullAddress || (loc.hasCoords ? `${loc.lat}, ${loc.lng}` : loc.nome);
    copyToClipboard(textToCopy);
    setCopiedId(loc.id);
    addToast('Endereço copiado para a área de transferência!', 'success');
    setTimeout(() => setCopiedId((prev) => (prev === loc.id ? null : prev)), 2200);
  };

  const routeOptions = useMemo(() => {
    if (!routeModalLocation) return [];
    return getNavigationAppLinks(routeModalLocation);
  }, [routeModalLocation]);

  const getAppIcon = (id: string) => {
    switch (id) {
      case 'google_maps':
        return <MapPin size={18} />;
      case 'waze':
        return <Compass size={18} />;
      case 'apple_maps':
        return <Navigation size={18} />;
      case 'uber':
        return <Car size={18} />;
      default:
        return <Smartphone size={18} />;
    }
  };

  const renderDetailCard = (loc: ChurchMapLocation | null) => {
    if (!loc) return null;
    const distLabel = formatDistanceLabel(distanceById[loc.id] ?? null);
    const whatsappHref = buildWhatsAppLink(loc.whatsapp || loc.telefone, loc.nome);
    const hasRouteDestination = Boolean(loc.hasCoords || loc.fullAddress || loc.endereco);

    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        {/* Banner da Fachada (se cadastrado) */}
        {loc.fotoFachada && (
          <div className="relative h-36 sm:h-40 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <img
              src={loc.fotoFachada}
              alt={`Fachada - ${loc.nome}`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
              <span
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                  loc.isSede
                    ? 'bg-emerald-500 text-white'
                    : 'bg-indigo-600 text-white'
                }`}
              >
                {loc.isSede ? 'Templo Sede' : 'Congregação / Filial'}
              </span>
              {distLabel && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-950/75 text-white text-[11px] font-bold tabular-nums">
                  {distLabel}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="p-4 sm:p-5 space-y-4">
          {/* Cabeçalho da igreja selecionada */}
          <div className="flex items-start gap-3">
            {!loc.fotoFachada && (
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 overflow-hidden border ${
                  loc.isSede
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                    : 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {loc.logo ? (
                  <CachedImage
                    src={loc.logo}
                    cacheKey={loc.isSede ? 'church_logo_main' : `cong_logo_${loc.id}`}
                    mediaType="logo"
                    className="w-full h-full object-contain p-1"
                    alt={loc.nome}
                    fallback={<Building2 size={22} />}
                  />
                ) : (
                  <Building2 size={22} />
                )}
              </div>
            )}

            <div className="flex-1 min-w-0">
              {!loc.fotoFachada && (
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                      loc.isSede
                        ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                        : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300'
                    }`}
                  >
                    {loc.isSede ? 'Templo Sede' : 'Congregação'}
                  </span>
                  {distLabel && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold tabular-nums">
                      A {distLabel}
                    </span>
                  )}
                  {!loc.hasCoords && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                      Sem pino GPS
                    </span>
                  )}
                </div>
              )}

              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                {loc.nome}
              </h3>

              {loc.dirigente && (
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                  <User size={13} className="text-slate-400 shrink-0" />
                  <span>
                    {loc.isSede ? 'Pastor:' : 'Dirigente:'}{' '}
                    <strong className="text-slate-700 dark:text-slate-200">{loc.dirigente}</strong>
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Informações de Endereço e Cultos */}
          <div className="space-y-2.5 text-xs bg-slate-50/80 dark:bg-slate-800/50 rounded-xl p-3.5 border border-slate-200/70 dark:border-slate-700/60">
            <div className="flex items-start gap-2.5">
              <MapPin size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Endereço
                </span>
                <p className="text-slate-800 dark:text-slate-100 font-semibold leading-relaxed mt-0.5">
                  {loc.fullAddress || 'Endereço completo ainda não informado pela secretaria.'}
                </p>
                {loc.pontoReferencia && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Referência: {loc.pontoReferencia}
                  </p>
                )}
              </div>
            </div>

            {loc.horariosCultos && (
              <div className="flex items-start gap-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                <Clock size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Horários de Cultos
                  </span>
                  <p className="text-slate-700 dark:text-slate-200 font-medium whitespace-pre-line leading-relaxed mt-0.5">
                    {loc.horariosCultos}
                  </p>
                </div>
              </div>
            )}

            {(loc.telefone || loc.whatsapp) && (
              <div className="flex items-center gap-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                <Phone size={15} className="text-slate-500 dark:text-slate-400 shrink-0" />
                <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                  {loc.telefone || loc.whatsapp}
                </span>
              </div>
            )}
          </div>

          {/* Ações Principais (48px touch targets para uso fácil no celular) */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              disabled={!hasRouteDestination}
              onClick={() => setRouteModalLocation(loc)}
              className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Navigation size={17} />
              <span>Traçar Rota</span>
            </button>

            <div className="flex gap-2">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-none min-h-[48px] px-4 py-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle size={16} />
                  <span>WhatsApp</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => handleCopyAddress(loc)}
                className="flex-1 sm:flex-none min-h-[48px] px-3.5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title="Copiar endereço"
              >
                {copiedId === loc.id ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
                <span>{copiedId === loc.id ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4 sm:space-y-5 animate-entrance pb-8">
      {/* Cabeçalho do Módulo */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/25 flex items-center justify-center shrink-0">
            <MapPin size={22} />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
              Igrejas &amp; Rotas
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              Localize o Templo Sede e as congregações ({allLocations.length}{' '}
              {allLocations.length === 1 ? 'unidade' : 'unidades'} • {totalMappedAll}{' '}
              {totalMappedAll === 1 ? 'no mapa' : 'no mapa'}).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locatingUser}
            className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
              userPosition
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            {locatingUser ? <Loader2 size={14} className="animate-spin" /> : <Crosshair size={14} />}
            <span>{userPosition ? 'GPS Ativo' : 'Perto de Mim'}</span>
          </button>

          {mappedLocations.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setInfoWindowId(null);
                setFitAllTrigger((n) => n + 1);
                setMobileTab('mapa');
              }}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Maximize2 size={14} />
              <span>Ver Todas</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setView('portal_home')}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ChevronLeft size={15} />
            <span>Início</span>
          </button>
        </div>
      </div>

      {/* Barra de Busca, Filtros e Alternador Mobile Mapa / Lista */}
      <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome, bairro, cidade ou pastor..."
            className="w-full h-11 pl-10 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-sm font-medium text-slate-900 dark:text-slate-100 outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Limpar busca"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Filtro Sede / Filiais */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/70 dark:border-slate-700">
            {[
              { id: 'todas', label: `Todas (${allLocations.length})` },
              { id: 'sede', label: 'Sede' },
              { id: 'congregacoes', label: `Filiais (${Math.max(0, allLocations.length - 1)})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  filterType === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Alternador Mobile: Mapa vs Lista */}
          <div className="flex lg:hidden items-center bg-emerald-50 dark:bg-emerald-950/50 p-1 rounded-xl border border-emerald-200/70 dark:border-emerald-800/60">
            <button
              type="button"
              onClick={() => setMobileTab('mapa')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                mobileTab === 'mapa'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-emerald-700 dark:text-emerald-300'
              }`}
            >
              <MapIcon size={14} /> Mapa
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('lista')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                mobileTab === 'lista'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-emerald-700 dark:text-emerald-300'
              }`}
            >
              <List size={14} /> Lista
            </button>
          </div>
        </div>
      </div>

      {/* Área Principal: Split Desktop (Lista + Mapa) / Tabs Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Coluna Esquerda: Lista de Igrejas & Congregações */}
        <div
          className={`lg:col-span-5 space-y-3 ${
            mobileTab === 'lista' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="space-y-2.5 max-h-[540px] lg:max-h-[calc(100dvh-290px)] overflow-y-auto pr-0.5 custom-scrollbar">
            {filteredLocations.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center">
                <MapPin size={28} className="mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Nenhuma igreja encontrada
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Tente ajustar o termo de busca ou o filtro acima.
                </p>
              </div>
            ) : (
              filteredLocations.map((loc) => {
                const isSelected = selectedLocation?.id === loc.id;
                const distLabel = formatDistanceLabel(distanceById[loc.id] ?? null);
                return (
                  <div
                    key={loc.id}
                    onClick={() => {
                      handleSelectLocation(loc, true);
                      if (loc.hasCoords) setMobileTab('mapa');
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectLocation(loc, true);
                        if (loc.hasCoords) setMobileTab('mapa');
                      }
                    }}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-600 shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          loc.isSede
                            ? 'bg-emerald-600 text-white'
                            : 'bg-indigo-600 text-white'
                        }`}
                      >
                        <Building2 size={18} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider ${
                              loc.isSede
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-indigo-700 dark:text-indigo-400'
                            }`}
                          >
                            {loc.isSede ? 'Templo Sede' : 'Congregação'}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {distLabel && (
                              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                                {distLabel}
                              </span>
                            )}
                            {!loc.hasCoords && (
                              <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                                Sem pino
                              </span>
                            )}
                          </div>
                        </div>

                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mt-0.5 leading-snug">
                          {loc.nome}
                        </h4>

                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                          {loc.fullAddress || 'Endereço não cadastrado'}
                        </p>

                        <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800">
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                            {loc.dirigente ? `${loc.isSede ? 'Pr.' : 'Dir.'} ${loc.dirigente}` : loc.bairro || loc.cidade || 'Unidade ativa'}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedId(loc.id);
                              setRouteModalLocation(loc);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                          >
                            <Navigation size={12} /> Traçar Rota
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Coluna Direita: Mapa Interativo Google Maps + Cartão Detalhado da Igreja Selecionada */}
        <div
          className={`lg:col-span-7 space-y-4 ${
            mobileTab === 'mapa' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Container do Google Maps com altura explícita */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="relative w-full h-[390px] sm:h-[450px] lg:h-[470px]">
              {keyLoading ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 gap-2">
                  <Loader2 size={24} className="animate-spin text-emerald-600" />
                  <span className="text-xs font-semibold">Carregando Google Maps...</span>
                </div>
              ) : !mapsApiKey ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800/70 p-6 text-center">
                  <AlertCircle size={28} className="text-amber-500 mb-2" />
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Mapa interativo temporariamente indisponível
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                    Você ainda pode visualizar todas as unidades cadastradas e clicar em &quot;Traçar Rota&quot; para abrir o trajeto no aplicativo de GPS do seu celular.
                  </p>
                </div>
              ) : (
                <APIProvider
                  apiKey={mapsApiKey}
                  language="pt-BR"
                  region="BR"
                  libraries={['marker']}
                >
                  <GoogleMap
                    mapId="DEMO_MAP_ID"
                    internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
                    defaultCenter={initialCenter}
                    defaultZoom={mappedLocations.length > 0 ? 14 : 4}
                    gestureHandling="greedy"
                    mapTypeControl={false}
                    streetViewControl={false}
                    fullscreenControl={true}
                    className="w-full h-full"
                  >
                    <MapCameraController
                      locations={mappedLocations}
                      selectedLocation={selectedLocation}
                      userPosition={userPosition}
                      fitAllTrigger={fitAllTrigger}
                    />

                    {mappedLocations.map((loc) => (
                      <ChurchAdvancedMarker
                        key={loc.id}
                        location={loc}
                        isSelected={selectedLocation?.id === loc.id}
                        isInfoOpen={infoWindowId === loc.id}
                        distanceLabel={formatDistanceLabel(distanceById[loc.id] ?? null)}
                        onSelect={handleSelectLocation}
                        onCloseInfo={() => setInfoWindowId(null)}
                        onOpenRouteModal={(target) => setRouteModalLocation(target)}
                      />
                    ))}

                    {userPosition && (
                      <AdvancedMarker
                        position={userPosition}
                        title="Sua localização atual"
                        zIndex={40}
                      >
                        <div className="relative flex items-center justify-center">
                          <span className="absolute w-7 h-7 rounded-full bg-sky-500/30 animate-ping" />
                          <span className="w-4 h-4 rounded-full bg-sky-500 border-2 border-white shadow-md" />
                        </div>
                      </AdvancedMarker>
                    )}
                  </GoogleMap>
                </APIProvider>
              )}

              {/* Legenda Compacta sobre o Mapa */}
              {mapsApiKey && (
                <div className="absolute top-3 left-3 z-10 flex items-center gap-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700 shadow-sm text-[11px] font-bold text-slate-700 dark:text-slate-200 pointer-events-none">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> Sede
                  </span>
                  <span className="text-slate-300 dark:text-slate-600">•</span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /> Filiais
                  </span>
                </div>
              )}
            </div>

            {totalMappedAll === 0 && (
              <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-500/10 border-t border-amber-200/70 dark:border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 font-medium flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>
                  As coordenadas GPS ainda não foram fixadas no painel administrativo. Você já pode usar &quot;Traçar Rota&quot; usando o endereço cadastrado.
                </span>
              </div>
            )}
          </div>

          {/* Seletor horizontal rápido no Mobile (quando na aba Mapa) */}
          {filteredLocations.length > 1 && (
            <div className="flex lg:hidden gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {filteredLocations.map((loc) => {
                const active = selectedLocation?.id === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleSelectLocation(loc, true)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-all cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <MapPin size={13} />
                    <span>{loc.isSede ? 'Sede' : loc.nome}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Cartão de Detalhes da Igreja Selecionada */}
          {renderDetailCard(selectedLocation)}
        </div>
      </div>

      {/* Modal / Bottom Sheet: Escolher Aplicativo de Rotas no Celular */}
      {routeModalLocation && (
        <div
          className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
          onClick={() => setRouteModalLocation(null)}
        >
          <div
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border-t sm:border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Handle mobile */}
            <div className="sm:hidden w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3" />

            {/* Cabeçalho */}
            <div className="px-5 pt-4 pb-3.5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Escolher Aplicativo de Rotas
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug mt-0.5 truncate">
                  {routeModalLocation.nome}
                </h3>
                {routeModalLocation.fullAddress && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {routeModalLocation.fullAddress}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setRouteModalLocation(null)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer shrink-0"
                aria-label="Fechar seletor de rotas"
              >
                <X size={16} />
              </button>
            </div>

            {/* Lista de Apps Instalados / Links Diretos */}
            <div className="p-4 sm:p-5 space-y-2.5 overflow-y-auto">
              {routeOptions.map((opt) => (
                <a
                  key={opt.id}
                  href={opt.url}
                  target={opt.openInNewTab ? '_blank' : undefined}
                  rel={opt.openInNewTab ? 'noopener noreferrer' : undefined}
                  onClick={() => setRouteModalLocation(null)}
                  className={`w-full min-h-[56px] p-3.5 rounded-2xl border ${opt.borderColor} ${opt.accentBg} hover:brightness-97 active:scale-[0.99] transition-all flex items-center justify-between gap-3`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl bg-white dark:bg-slate-900/90 shadow-xs flex items-center justify-center shrink-0 ${opt.accentText}`}>
                      {getAppIcon(opt.id)}
                    </div>
                    <div className="min-w-0">
                      <span className={`block text-sm font-extrabold leading-tight ${opt.accentText}`}>
                        {opt.name}
                      </span>
                      <span className="block text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                        {opt.subtitle}
                      </span>
                    </div>
                  </div>
                  <ExternalLink size={16} className={`shrink-0 opacity-75 ${opt.accentText}`} />
                </a>
              ))}

              <button
                type="button"
                onClick={() => handleCopyAddress(routeModalLocation)}
                className="w-full min-h-[48px] mt-1 p-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copiedId === routeModalLocation.id ? (
                  <>
                    <Check size={15} className="text-emerald-600" />
                    <span>Endereço Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy size={15} />
                    <span>Copiar Endereço Completo</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PortalMapaIgrejas;
export { PortalMapaIgrejas };
