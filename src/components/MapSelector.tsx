import { useEffect, useRef, useState } from 'react';
import { Locate, MapIcon, Loader2, MousePointerClick } from 'lucide-react';
import { useToast } from './Toast';

interface MapSelectorProps {
  latitude: number;
  longitude: number;
  onSelectCoordinates: (lat: number, lng: number) => void;
}

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_CSS_INTEGRITY = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
const LEAFLET_JS_INTEGRITY = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
const AUTO_ACTIVATE_MS = 800;

let leafletLoadPromise: Promise<void> | null = null;

function loadLeaflet(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (typeof (window as any).L !== 'undefined' && typeof (window as any).L.map === 'function') {
    return Promise.resolve();
  }
  if (leafletLoadPromise) return leafletLoadPromise;

  leafletLoadPromise = new Promise<void>((resolve, reject) => {
    const existingCss = document.querySelector(`link[href="${LEAFLET_CSS}"]`);
    if (!existingCss) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = LEAFLET_CSS;
      link.integrity = LEAFLET_CSS_INTEGRITY;
      link.crossOrigin = '';
      document.head.appendChild(link);
    }

    const existingScript = document.querySelector(`script[src="${LEAFLET_JS}"]`) as HTMLScriptElement | null;
    if (existingScript) {
      if (typeof (window as any).L !== 'undefined' && typeof (window as any).L.map === 'function') {
        resolve();
      } else {
        existingScript.addEventListener('load', () => resolve());
        existingScript.addEventListener('error', () => reject(new Error('Falha ao carregar Leaflet')));
      }
      return;
    }

    const script = document.createElement('script');
    script.src = LEAFLET_JS;
    script.integrity = LEAFLET_JS_INTEGRITY;
    script.crossOrigin = '';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Falha ao carregar Leaflet'));
    document.head.appendChild(script);
  });

  return leafletLoadPromise;
}

export default function MapSelector({ latitude, longitude, onSelectCoordinates }: MapSelectorProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerInstanceRef = useRef<any>(null);
  const [mapError, setMapError] = useState(false);
  const [isLoadingMap, setIsLoadingMap] = useState(false);
  const [isActivated, setIsActivated] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    if (isActivated) return;
    const timer = window.setTimeout(() => setIsActivated(true), AUTO_ACTIVATE_MS);
    return () => window.clearTimeout(timer);
  }, [isActivated]);

  useEffect(() => {
    if (!isActivated) return;
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
      markerInstanceRef.current = null;
    }

    setIsLoadingMap(true);
    let cancelled = false;

    loadLeaflet()
      .then(() => {
        if (cancelled) return;
        const Leaflet = (window as any).L;
        if (!Leaflet || typeof Leaflet.map !== 'function') {
          setMapError(true);
          setIsLoadingMap(false);
          return;
        }

        const map = Leaflet.map(mapContainerRef.current).setView([latitude, longitude], 13);
        mapInstanceRef.current = map;

        Leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);

        const customIcon = Leaflet.icon({
          iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
          shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41],
        });

        const marker = Leaflet.marker([latitude, longitude], { draggable: true, icon: customIcon }).addTo(map);
        markerInstanceRef.current = marker;

        marker.on('dragend', () => {
          const position = marker.getLatLng();
          onSelectCoordinates(position.lat, position.lng);
        });

        map.on('click', (e: any) => {
          const { lat, lng } = e.latlng;
          marker.setLatLng([lat, lng]);
          onSelectCoordinates(lat, lng);
        });

        setIsLoadingMap(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Falha ao inicializar o Leaflet Map:", err);
        setMapError(true);
        setIsLoadingMap(false);
      });

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerInstanceRef.current = null;
      }
    };
  }, [isActivated]);

  useEffect(() => {
    if (mapInstanceRef.current && markerInstanceRef.current && !mapError && !isLoadingMap) {
      const currentLatLng = markerInstanceRef.current.getLatLng();
      if (Math.abs(currentLatLng.lat - latitude) > 0.00001 || Math.abs(currentLatLng.lng - longitude) > 0.00001) {
        markerInstanceRef.current.setLatLng([latitude, longitude]);
        mapInstanceRef.current.setView([latitude, longitude], 13);
      }
    }
  }, [latitude, longitude, isLoadingMap, mapError]);

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      addToast('warning', 'Geolocalização não é suportada por este navegador.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onSelectCoordinates(position.coords.latitude, position.coords.longitude);
        addToast('success', 'Localização atual obtida com sucesso.');
      },
      () => addToast('error', 'Não foi possível aceder à localização. Verifique as permissões.')
    );
  };

  if (mapError) {
    return (
      <div className="h-64 w-full rounded-xl border border-slate-800 bg-slate-900/50 flex flex-col items-center justify-center gap-3 text-slate-500">
        <MapIcon className="h-10 w-10 text-slate-600" />
        <p className="text-xs font-bold">Mapa indisponível</p>
        <p className="text-[10px] text-slate-600 text-center max-w-xs">
          O mapa Leaflet não foi carregado. As coordenadas podem ser inseridas manualmente: <br />
          <span className="font-mono text-slate-400">{latitude.toFixed(6)}, {longitude.toFixed(6)}</span>
        </p>
      </div>
    );
  }

  if (!isActivated) {
    return (
      <button
        type="button"
        onClick={() => setIsActivated(true)}
        onMouseEnter={() => setIsActivated(true)}
        onFocus={() => setIsActivated(true)}
        className="h-64 w-full rounded-xl border border-dashed border-slate-700 bg-slate-900/40 hover:bg-slate-900/70 hover:border-violet-500/40 transition-all cursor-pointer flex flex-col items-center justify-center gap-2.5 group text-left"
      >
        <div className="h-12 w-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
          <MapIcon className="h-6 w-6 text-violet-400" />
        </div>
        <div className="text-center px-4">
          <p className="text-xs font-bold text-slate-200">Carregar mapa interativo</p>
          <p className="text-[10px] text-slate-500 mt-1 max-w-xs">
            Clica para carregar o mapa (≈150&nbsp;KB). Podes também inserir as coordenadas manualmente nos campos abaixo.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-violet-300 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded mt-1">
          <MousePointerClick className="h-3 w-3" /> Otimizado para carregamento rápido
        </span>
      </button>
    );
  }

  return (
    <div className="relative">
      <div ref={mapContainerRef} className="h-64 w-full rounded-xl border border-slate-800 shadow-inner z-10" />
      {isLoadingMap && (
        <div className="absolute inset-0 z-15 rounded-xl bg-slate-900/70 backdrop-blur-sm flex flex-col items-center justify-center gap-2 text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-violet-400" />
          <p className="text-[10px] font-bold uppercase tracking-wider">A carregar mapa...</p>
        </div>
      )}
      <button
        type="button"
        onClick={handleGetCurrentLocation}
        title="Usar minha localização atual"
        className="absolute bottom-4 right-4 z-20 p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 shadow-lg cursor-pointer transition-all active:scale-95"
      >
        <Locate className="h-4.5 w-4.5" />
      </button>
    </div>
  );
}
