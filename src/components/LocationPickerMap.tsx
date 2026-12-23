import React, { useEffect, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import { Crosshair, Loader2, MapPin, Navigation, Search } from 'lucide-react';
import {
  buildGeocodeQueryAddress,
  geocodeAddressViaProxy,
  isValidLatLng,
  parseCoordinate,
  resolveGoogleMapsClientKey,
} from '../utils/churchLocationHelpers';

const DEFAULT_BRAZIL_CENTER = { lat: -15.793889, lng: -47.882778 };

interface MapCameraSyncProps {
  lat: number | null;
  lng: number | null;
}

const MapCameraSync: React.FC<MapCameraSyncProps> = ({ lat, lng }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    if (isValidLatLng(lat, lng) && lat !== null && lng !== null) {
      map.panTo({ lat, lng });
      const currentZoom = map.getZoom();
      if (!currentZoom || currentZoom < 15) {
        map.setZoom(16);
      }
    }
  }, [map, lat, lng]);

  return null;
};

export interface LocationPickerMapProps {
  latitude?: string | number | null;
  longitude?: string | number | null;
  endereco?: string;
  numero?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  cep?: string;
  title?: string;
  isSede?: boolean;
  disabled?: boolean;
  onCoordsChange: (lat: number, lng: number, formattedAddress?: string) => void;
  onNotify?: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const LocationPickerMap: React.FC<LocationPickerMapProps> = ({
  latitude,
  longitude,
  endereco,
  numero,
  bairro,
  cidade,
  uf,
  cep,
  title = 'Localização no Mapa',
  isSede = false,
  disabled = false,
  onCoordsChange,
  onNotify,
}) => {
  const [apiKey, setApiKey] = useState<string>(() =>
    String((import.meta as any)?.env?.VITE_GOOGLE_MAPS_API_KEY || '').trim()
  );
  const [loadingKey, setLoadingKey] = useState<boolean>(!apiKey);
  const [geocoding, setGeocoding] = useState<boolean>(false);
  const [locatingGps, setLocatingGps] = useState<boolean>(false);

  const parsedLat = parseCoordinate(latitude);
  const parsedLng = parseCoordinate(longitude);
  const hasCoords = isValidLatLng(parsedLat, parsedLng);

  useEffect(() => {
    if (apiKey) {
      setLoadingKey(false);
      return;
    }
    let mounted = true;
    resolveGoogleMapsClientKey().then((resolved) => {
      if (mounted) {
        setApiKey(resolved);
        setLoadingKey(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, [apiKey]);

  const handleGeocodeFromAddress = async () => {
    if (disabled) return;
    const query = buildGeocodeQueryAddress({ endereco, numero, bairro, cidade, uf, cep });
    if (!query || query === 'Brasil') {
      onNotify?.('Preencha ao menos o endereço e a cidade antes de buscar no mapa.', 'warning');
      return;
    }

    setGeocoding(true);
    try {
      const result = await geocodeAddressViaProxy({ address: query });
      if (result.success && typeof result.lat === 'number' && typeof result.lng === 'number') {
        onCoordsChange(
          Number(result.lat.toFixed(6)),
          Number(result.lng.toFixed(6)),
          result.formattedAddress
        );
        onNotify?.('Coordenadas encontradas e marcadas no mapa!', 'success');
      } else {
        onNotify?.(result.error || 'Endereço não localizado no mapa.', 'warning');
      }
    } finally {
      setGeocoding(false);
    }
  };

  const handleUseCurrentGps = () => {
    if (disabled) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onNotify?.('Geolocalização não suportada neste dispositivo.', 'warning');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        onCoordsChange(lat, lng);
        onNotify?.('Localização GPS capturada com sucesso!', 'success');
      },
      () => {
        setLocatingGps(false);
        onNotify?.('Não foi possível obter o GPS. Verifique a permissão de localização do navegador.', 'warning');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const initialCenter =
    hasCoords && parsedLat !== null && parsedLng !== null
      ? { lat: parsedLat, lng: parsedLng }
      : DEFAULT_BRAZIL_CENTER;

  return (
    <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 overflow-hidden space-y-3 p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <MapPin size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
              {title}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {hasCoords
                ? `Pin definido (${parsedLat?.toFixed(5)}, ${parsedLng?.toFixed(5)}) — clique no mapa para ajustar`
                : 'Busque pelo endereço ou clique diretamente no mapa para posicionar o pino'}
            </p>
          </div>
        </div>

        {!disabled && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleGeocodeFromAddress}
              disabled={geocoding}
              className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {geocoding ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
              Buscar pelo Endereço
            </button>
            <button
              type="button"
              onClick={handleUseCurrentGps}
              disabled={locatingGps}
              className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {locatingGps ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Crosshair size={13} />
              )}
              Usar GPS Atual
            </button>
          </div>
        )}
      </div>

      {/* Container com altura explícita (CF2) */}
      <div className="w-full h-[250px] sm:h-[270px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 relative bg-slate-100 dark:bg-slate-800">
        {loadingKey ? (
          <div className="w-full h-full flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 size={16} className="animate-spin text-emerald-600" />
            Carregando mapa...
          </div>
        ) : !apiKey ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center gap-2">
            <Navigation size={24} className="text-slate-400" />
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Mapa interativo indisponível sem chave do Google Maps Platform configurada.
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm">
              Você ainda pode informar latitude e longitude manualmente ou usar o botão de GPS acima.
            </p>
          </div>
        ) : (
          <APIProvider apiKey={apiKey} language="pt-BR" region="BR" libraries={['marker']}>
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={initialCenter}
              defaultZoom={hasCoords ? 16 : 4}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={false}
              fullscreenControl={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              onClick={(ev) => {
                if (disabled) return;
                const latLng = ev.detail?.latLng;
                if (latLng && Number.isFinite(latLng.lat) && Number.isFinite(latLng.lng)) {
                  onCoordsChange(
                    Number(latLng.lat.toFixed(6)),
                    Number(latLng.lng.toFixed(6))
                  );
                }
              }}
              className="w-full h-full"
            >
              <MapCameraSync lat={parsedLat} lng={parsedLng} />
              {hasCoords && parsedLat !== null && parsedLng !== null && (
                <AdvancedMarker
                  position={{ lat: parsedLat, lng: parsedLng }}
                  title={title}
                >
                  <Pin
                    background={isSede ? '#059669' : '#4f46e5'}
                    borderColor={isSede ? '#064e3b' : '#312e81'}
                    glyphColor="#ffffff"
                    scale={isSede ? 1.2 : 1.05}
                  />
                </AdvancedMarker>
              )}
            </GoogleMap>
          </APIProvider>
        )}
      </div>
    </div>
  );
};

export default LocationPickerMap;
