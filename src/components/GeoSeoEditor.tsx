import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Upload,
  Download,
  Plus,
  X,
  Save,
  Trash2,
  FolderDown,
  MapPin,
  FileImage,
  Sparkles,
  RefreshCw,
  FolderOpen,
  Tag,
  Mail,
  FileText,
  Calendar
} from 'lucide-react';
import { injectMetadata, GeoMetadata } from '../utils/exifInjector';
import { storageService, MetadataTemplate, Location, Profile } from '../utils/storage';
import { dbAddTemplate, dbDeleteTemplate, dbUpdateLocation } from '../utils/supabase';
import { trackEvent, captureError } from '../utils/monitoring';
import MapSelector from './MapSelector';
import JSZip from 'jszip';
import { useToast } from './Toast';
import EmptyState from './EmptyState';
import ConfirmDialog from './ConfirmDialog';

// Converte graus decimais para string Sexagesimal (e.g. 42.019612 -> N42°1'10.60")
export function decimalToSexagesimalStr(val: number | undefined, isLat: boolean): string {
  if (val === undefined || isNaN(val)) return '';
  const ref = isLat ? (val >= 0 ? 'N' : 'S') : (val >= 0 ? 'E' : 'W');
  const absVal = Math.abs(val);
  const degrees = Math.floor(absVal);
  const minutesVal = (absVal - degrees) * 60;
  const minutes = Math.floor(minutesVal);
  const seconds = ((minutesVal - minutes) * 60).toFixed(2);
  return `${ref}${degrees}°${minutes}'${seconds}"`;
}

// Converte string Sexagesimal para graus decimais
export function sexagesimalStrToDecimal(sexStr: string): number | null {
  if (!sexStr) return null;
  const match = sexStr.trim().match(/^([NSEW])\s*(\d+)\s*[°\s]\s*(\d+)\s*['\s]\s*([\d.]+)\s*"?/i);
  if (!match) return null;
  const ref = match[1].toUpperCase();
  const deg = parseInt(match[2], 10);
  const min = parseInt(match[3], 10);
  const sec = parseFloat(match[4]);
  let dec = deg + min / 60 + sec / 3600;
  if (ref === 'S' || ref === 'W') dec = -dec;
  return dec;
}

// Converte data HTML "YYYY-MM-DDTHH:MM:SS" para EXIF "YYYY:MM:DD HH:MM:SS"
function htmlToExifDate(htmlDate: string): string {
  if (!htmlDate) return '';
  const parts = htmlDate.split('T');
  if (parts.length === 2) {
    const ymd = parts[0].replace(/-/g, ':');
    let hms = parts[1];
    if (hms.length === 5) hms += ':00';
    return `${ymd} ${hms}`;
  }
  return htmlDate.replace(/-/g, ':');
}

// Converte data EXIF "YYYY:MM:DD HH:MM:SS" para HTML "YYYY-MM-DDTHH:MM:SS"
function exifToHtmlDate(exifDate: string): string {
  if (!exifDate) return '';
  const parts = exifDate.split(' ');
  if (parts.length === 2) {
    const ymd = parts[0].replace(/:/g, '-');
    return `${ymd}T${parts[1]}`;
  }
  return exifDate.replace(/:/g, '-');
}

// Obtém altitude da API da Open-Meteo
const fetchElevationFromCoords = async (lat: number, lng: number): Promise<number | null> => {
  try {
    const response = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lng}`);
    if (!response.ok) throw new Error("elevation_api_error");
    const data = await response.json();
    if (data && Array.isArray(data.elevation) && data.elevation.length > 0) {
      return Number(data.elevation[0].toFixed(1));
    } else if (data && typeof data.elevation === 'number') {
      return Number(data.elevation.toFixed(1));
    }
  } catch (err) {
    console.error("Erro ao obter altitude:", err);
  }
  return null;
};

// Obtém endereço da API do OpenStreetMap
const fetchAddressFromCoords = async (lat: number, lng: number) => {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
      headers: {
        'Accept-Language': 'pt-PT,pt;q=0.9,en;q=0.8'
      }
    });
    if (!response.ok) throw new Error("geocoder_api_error");
    const data = await response.json();
    if (data && data.address) {
      const addr = data.address;
      const countryCode = (addr.country_code || '').toUpperCase();
      const countryName = addr.country || '';
      const stateName = addr.state || addr.region || addr.county || '';
      const cityName = addr.city || addr.town || addr.village || addr.municipality || '';
      const sublocationName = addr.suburb || addr.neighbourhood || addr.road || addr.quarter || '';
      const postCode = addr.postcode || '';
      
      const road = addr.road || '';
      const houseNumber = addr.house_number || '';
      const fullAddress = houseNumber ? `${road}, ${houseNumber}` : road;

      return {
        countryCode,
        countryName,
        stateName,
        cityName,
        sublocationName,
        postCode,
        fullAddress
      };
    }
  } catch (err) {
    console.error("Erro no reverse geocoding:", err);
  }
  return null;
};

interface GeoSeoEditorProps {
  activeLocation: Location | null;
  templates: MetadataTemplate[];
  profile: Profile;
  onRefreshTemplates: () => void;
  onUpdateActiveLocation?: (loc: Location) => void;
}

interface UploadedFile {
  id: string;
  name: string;
  base64: string;
  size: string;
  status: 'pending' | 'processed';
  processedBase64?: string;
}

export default function GeoSeoEditor({ activeLocation, templates, profile, onRefreshTemplates, onUpdateActiveLocation }: GeoSeoEditorProps) {
  const { t } = useTranslation();
  const { addToast } = useToast();
  // Arquivos carregados
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  
  // Guard para controle de re-renderização em troca de janela
  const lastLoadedLocationIdRef = useRef<string | null>(null);
  
  // Controlled Components para o estado do formulário (GeoSetter inputs)
  const [_formName, _setFormName] = useState('');
  const [latitude, setLatitude] = useState(38.711822);
  const [longitude, setLongitude] = useState(-9.138435);
  const [latSex, setLatSex] = useState('');
  const [lngSex, setLngSex] = useState('');
  const [artist, setArtist] = useState('');
  const [software, setSoftware] = useState('Conecta Rank Engine');
  const [rating, setRating] = useState(5);
  const [mapsUrl, setMapsUrl] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [kwInput, setKwInput] = useState('');

  // Estados adicionais do GeoSetter Professional
  const [altitude, setAltitude] = useState(2.0);
  const [state, setState] = useState('');
  const [sublocation, setSublocation] = useState('');
  const [captionWriter, setCaptionWriter] = useState('');
  const [credits, setCredits] = useState('');
  const [source, setSource] = useState('');
  const [objectName, setObjectName] = useState('');
  const [headline, setHeadline] = useState('');
  const [description, setDescription] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [category, setCategory] = useState('');

  const [contactAddress, setContactAddress] = useState('');
  const [contactCity, setContactCity] = useState('');
  const [contactZipCode, setContactZipCode] = useState('');
  const [contactState, setContactState] = useState('');
  const [contactCountry, setContactCountry] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactUrl, setContactUrl] = useState('');

  // Novos campos adicionais GeoSetter Professional
  const [gpsDirection, setGpsDirection] = useState<number | ''>('');
  const [destLatitude, setDestLatitude] = useState<number | ''>('');
  const [destLongitude, setDestLongitude] = useState<number | ''>('');
  const [destLatSex, setDestLatSex] = useState('');
  const [destLngSex, setDestLngSex] = useState('');
  const [contactByline, setContactByline] = useState('');
  const [contactBylineTitle, setContactBylineTitle] = useState('');
  const [supplementalCategories, setSupplementalCategories] = useState<string[]>([]);
  const [suppCatInput, setSuppCatInput] = useState('');
  const [captureDate, setCaptureDate] = useState('');

  // Estados de loading do geocodificador web
  const [isFetchingElevation, setIsFetchingElevation] = useState(false);
  const [isFetchingAddress, setIsFetchingAddress] = useState(false);

  // Controle de sub-abas de metadados
  const [activeFormTab, setActiveFormTab] = useState<'localizacao' | 'fonte' | 'palavras' | 'contacto' | 'data'>('localizacao');
  
  // Seleções adicionais
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [isDeleteTemplateDialogOpen, setIsDeleteTemplateDialogOpen] = useState(false);
  const [isDeletingTemplate, setIsDeletingTemplate] = useState(false);

  // 💡 Extra Instruction: Função resetForm() usada para carregar dados do banco de dados (neste caso, do local ativo ou do template)
  // Isso garante consistência total e evita perda de dados e problemas de sincronização em F5.
  const resetForm = (data: Partial<GeoMetadata> & { name?: string }) => {
    const latVal = Number(data.latitude ?? 38.711822);
    const lngVal = Number(data.longitude ?? -9.138435);
    setLatitude(latVal);
    setLongitude(lngVal);
    setLatSex(decimalToSexagesimalStr(latVal, true));
    setLngSex(decimalToSexagesimalStr(lngVal, false));
    setArtist(data.artist ?? '');
    setSoftware(data.software ?? 'Conecta Rank Engine');
    setRating(data.rating ?? 5);
    setMapsUrl(data.mapsUrl ?? '');
    setCity(data.city ?? '');
    setCountry(data.country ?? '');
    setKeywords(data.keywords ?? []);
    if (data.name) {
      _setFormName(data.name);
    }
    setAltitude(Number(data.altitude ?? 2.0));
    setState(data.state ?? '');
    setSublocation(data.sublocation ?? '');
    setCaptionWriter(data.captionWriter ?? '');
    setCredits(data.credits ?? '');
    setSource(data.source ?? '');
    setObjectName(data.objectName ?? '');
    setHeadline(data.headline ?? '');
    setDescription(data.description ?? '');
    setSpecialInstructions(data.specialInstructions ?? '');
    setCategory(data.category ?? '');
    setContactAddress(data.contactAddress ?? '');
    setContactCity(data.contactCity ?? '');
    setContactZipCode(data.contactZipCode ?? '');
    setContactState(data.contactState ?? '');
    setContactCountry(data.contactCountry ?? '');
    setContactPhone(data.contactPhone ?? '');
    setContactEmail(data.contactEmail ?? '');
    setContactUrl(data.contactUrl ?? '');

    // Novos campos
    setGpsDirection(data.gpsDirection ?? '');
    const dLat = data.destLatitude;
    const dLng = data.destLongitude;
    setDestLatitude(dLat !== undefined && !isNaN(dLat) ? dLat : '');
    setDestLongitude(dLng !== undefined && !isNaN(dLng) ? dLng : '');
    setDestLatSex(dLat !== undefined && !isNaN(dLat) ? decimalToSexagesimalStr(dLat, true) : '');
    setDestLngSex(dLng !== undefined && !isNaN(dLng) ? decimalToSexagesimalStr(dLng, false) : '');
    setContactByline(data.contactByline ?? data.artist ?? '');
    setContactBylineTitle(data.contactBylineTitle ?? '');
    setSupplementalCategories(data.supplementalCategories ?? []);
    
    const now = new Date();
    const offsetMs = now.getTimezoneOffset() * 60 * 1000;
    const localISOTime = (new Date(now.getTime() - offsetMs)).toISOString().slice(0, 19);
    setCaptureDate(data.captureDate ? exifToHtmlDate(data.captureDate) : localISOTime);
  };

  const handleFetchElevation = async () => {
    setIsFetchingElevation(true);
    const elevation = await fetchElevationFromCoords(latitude, longitude);
    if (elevation !== null) {
      setAltitude(elevation);
    } else {
      addToast('error', t('geoSeoEditor.toasts.elevationError'));
    }
    setIsFetchingElevation(false);
  };

  const handleFetchAddress = async () => {
    setIsFetchingAddress(true);
    const result = await fetchAddressFromCoords(latitude, longitude);
    if (result) {
      setCountry(result.countryCode === 'PT' ? 'PRT' : result.countryCode === 'BR' ? 'BRA' : result.countryCode);
      setContactCountry(result.countryName);
      setState(result.stateName);
      setCity(result.cityName);
      setSublocation(result.sublocationName || result.fullAddress);

      if (result.fullAddress) setContactAddress(result.fullAddress);
      if (result.cityName) setContactCity(result.cityName);
      if (result.postCode) setContactZipCode(result.postCode);
      if (result.stateName) setContactState(result.stateName);
      if (result.countryName) setContactCountry(result.countryName);
    } else {
      addToast('error', t('geoSeoEditor.toasts.addressError'));
    }
    setIsFetchingAddress(false);
  };

  // Carrega dados da localização ativa no formulário ao montar o componente ou mudar de localidade
  useEffect(() => {
    if (activeLocation) {
      if (lastLoadedLocationIdRef.current === activeLocation.id) {
        // Evita resetar campos modificados pelo utilizador caso seja a mesma localização global
        return;
      }
      lastLoadedLocationIdRef.current = activeLocation.id;

      const defaultTemplate = templates.find(t => t.city.toLowerCase() === activeLocation.city.toLowerCase()) || templates[0];
      const countryCode = activeLocation.country === 'Portugal' || activeLocation.country === 'PRT' ? 'PRT' : activeLocation.country === 'Brasil' || activeLocation.country === 'BRA' ? 'BRA' : activeLocation.country;
      
      resetForm({
        latitude: activeLocation.latitude,
        longitude: activeLocation.longitude,
        artist: storageService.getProfile().fullName,
        software: 'Conecta Rank Engine',
        rating: 5,
        mapsUrl: activeLocation.website || 'https://maps.google.com',
        city: activeLocation.city,
        country: countryCode,
        keywords: defaultTemplate?.keywords || ['negocio local', activeLocation.name.toLowerCase()],
        altitude: 2.0,
        state: activeLocation.city,
        sublocation: activeLocation.address.split(',')[0],
        captionWriter: storageService.getProfile().fullName,
        credits: activeLocation.name,
        source: activeLocation.name,
        objectName: activeLocation.name,
        headline: activeLocation.name,
        description: defaultTemplate?.keywords ? defaultTemplate.keywords.map(k => '#' + k.replace(/\s+/g, '')).join(', ') : `#${activeLocation.name.toLowerCase().replace(/\s+/g, '')}`,
        specialInstructions: `#${activeLocation.name.toLowerCase().replace(/\s+/g, '')}`,
        category: 'Negócio Local',
        contactAddress: activeLocation.address,
        contactCity: activeLocation.city,
        contactZipCode: activeLocation.zipCode,
        contactState: activeLocation.city,
        contactCountry: activeLocation.country,
        contactPhone: activeLocation.phone,
        contactEmail: profile.email || `geral@${activeLocation.name.toLowerCase().replace(/[^a-z0-9]/g, '')}.pt`,
        contactUrl: activeLocation.website,
      });
    }
  }, [activeLocation]);

  // Handler de arquivos arrastados/selecionados
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const uploaded: UploadedFile[] = [];
    
    for (let i = 0; i < e.target.files.length; i++) {
      const file = e.target.files[i];
      if (!file.type.match('image/jpeg') && !file.type.match('image/jpg')) {
        addToast('warning', t('geoSeoEditor.toasts.invalidFormat'));
        continue;
      }
      
      const base64 = await fileToBase64(file);
      const sizeStr = (file.size / 1024).toFixed(1) + ' KB';
      
      uploaded.push({
        id: 'file_' + Math.random().toString(36).substring(2, 9),
        name: file.name,
        base64: base64,
        size: sizeStr,
        status: 'pending'
      });
    }
    
    if (uploaded.length > 0) {
      setFiles(prev => [...prev, ...uploaded]);
      if (!activeFileId) {
        setActiveFileId(uploaded[0].id);
      }
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const activeFile = files.find(f => f.id === activeFileId) || null;

  // Adiciona palavra-chave
  const handleAddKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = kwInput.trim().toLowerCase();
    if (clean && !keywords.includes(clean)) {
      setKeywords(prev => [...prev, clean]);
      setKwInput('');
    }
  };

  // Remove palavra-chave
  const handleRemoveKeyword = (indexToRemove: number) => {
    setKeywords(prev => prev.filter((_, i) => i !== indexToRemove));
  };

  // Aplica um template salvo
  const handleApplyTemplate = (templateId: string) => {
    const tpl = templates.find(t => t.id === templateId);
    if (tpl) {
      let fullData: Partial<GeoMetadata> = {
        artist: tpl.artist,
        software: tpl.software,
        rating: tpl.rating,
        mapsUrl: tpl.mapsUrl,
        city: tpl.city,
        country: tpl.country,
        keywords: tpl.keywords,
      };

      if (tpl.metadataJson) {
        try {
          const parsed = JSON.parse(tpl.metadataJson);
          fullData = { ...fullData, ...parsed };
        } catch (e) {
          console.error("Erro ao fazer parse do metadataJson do template:", e);
        }
      }

      resetForm({
        ...fullData,
        // Mantém as coordenadas do local atual se aplicável
        latitude: activeLocation ? activeLocation.latitude : (fullData.latitude ?? latitude),
        longitude: activeLocation ? activeLocation.longitude : (fullData.longitude ?? longitude),
      });
      setSelectedTemplateId(templateId);
    }
  };

  // Salva novos dados como template
  const handleSaveTemplate = () => {
    if (!newTemplateName.trim()) {
      addToast('warning', t('geoSeoEditor.toasts.templateNameRequired'));
      return;
    }

    const fullFormMetadata: GeoMetadata = {
      latitude,
      longitude,
      artist,
      software,
      rating,
      mapsUrl,
      city,
      country,
      keywords,
      altitude,
      state,
      sublocation,
      captionWriter,
      credits,
      source,
      objectName,
      headline,
      description,
      specialInstructions,
      category,
      contactAddress,
      contactCity,
      contactZipCode,
      contactState,
      contactCountry,
      contactPhone,
      contactEmail,
      contactUrl,
      gpsDirection: gpsDirection !== '' ? Number(gpsDirection) : undefined,
      destLatitude: destLatitude !== '' ? Number(destLatitude) : undefined,
      destLongitude: destLongitude !== '' ? Number(destLongitude) : undefined,
      contactByline,
      contactBylineTitle,
      supplementalCategories,
      captureDate: captureDate ? htmlToExifDate(captureDate) : undefined
    };

    const newTpl: MetadataTemplate = {
      id: 'tpl_' + Math.random().toString(36).substring(2, 9),
      userId: profile.id || 'usr_1',
      name: newTemplateName.trim(),
      artist: artist,
      software: software,
      rating: rating,
      mapsUrl: mapsUrl,
      city: city,
      country: country,
      keywords: keywords,
      metadataJson: JSON.stringify(fullFormMetadata)
    };

    storageService.addTemplate(newTpl);
    dbAddTemplate(newTpl).then(() => {}).catch(() => {});
    trackEvent('template_created', { templateId: newTpl.id });
    onRefreshTemplates();
    setSelectedTemplateId(newTpl.id);
    setIsSavingTemplate(false);
    setNewTemplateName('');
    addToast('success', t('geoSeoEditor.toasts.templateSaved'));
  };

  const handleDeleteTemplate = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedTemplateId || !templates.find(t => t.id === selectedTemplateId)) {
      addToast('warning', t('geoSeoEditor.toasts.selectTemplateToDelete'));
      return;
    }
    setIsDeleteTemplateDialogOpen(true);
  };

  const handleConfirmDeleteTemplate = async () => {
    const tplName = templates.find(t => t.id === selectedTemplateId)?.name || '';
    setIsDeletingTemplate(true);
    try {
      storageService.deleteTemplate(selectedTemplateId);
      try { await dbDeleteTemplate(selectedTemplateId); } catch {}
      trackEvent('template_deleted', { templateId: selectedTemplateId });
      onRefreshTemplates();
      setSelectedTemplateId('');
      setIsDeleteTemplateDialogOpen(false);
      addToast('success', t('geoSeoEditor.toasts.templateDeleted', { name: tplName }));
    } finally {
      setIsDeletingTemplate(false);
    }
  };

  // Validação de Consistência de Geolocalização (IA Deep Scan)
  const checkCoordinateConsistency = () => {
    const allText = [city, ...keywords].map(s => s.toLowerCase());
    
    const hasLisboa = allText.some(t => t.includes('lisboa') || t.includes('lisbon'));
    const hasPorto = allText.some(t => t.includes('porto'));
    const hasBraga = allText.some(t => t.includes('braga'));
    const hasFaro = allText.some(t => t.includes('faro'));

    if (hasLisboa) {
      const inLat = latitude >= 38.65 && latitude <= 38.85;
      const inLng = longitude >= -9.30 && longitude <= -9.05;
      if (!inLat || !inLng) return false;
    }
    if (hasPorto) {
      const inLat = latitude >= 41.10 && latitude <= 41.25;
      const inLng = longitude >= -8.75 && longitude <= -8.55;
      if (!inLat || !inLng) return false;
    }
    if (hasBraga) {
      const inLat = latitude >= 41.50 && latitude <= 41.65;
      const inLng = longitude >= -8.50 && longitude <= -8.35;
      if (!inLat || !inLng) return false;
    }
    if (hasFaro) {
      const inLat = latitude >= 36.95 && latitude <= 37.10;
      const inLng = longitude >= -8.05 && longitude <= -7.85;
      if (!inLat || !inLng) return false;
    }

    return true;
  };

  // Salva alterações da localização no Supabase e localmente
  const handleSaveChanges = async () => {
    if (!activeLocation) {
      addToast('warning', t('geoSeoEditor.toasts.noActiveLocation'));
      return;
    }

    const updatedLoc: Location = {
      ...activeLocation,
      latitude: Number(latitude),
      longitude: Number(longitude),
      city: city || contactCity || activeLocation.city,
      country: country || contactCountry || activeLocation.country,
      website: mapsUrl || contactUrl || activeLocation.website,
      phone: contactPhone || activeLocation.phone,
      address: contactAddress || activeLocation.address,
      zipCode: contactZipCode || activeLocation.zipCode,
    };

    try {
      // 1. Atualiza no Supabase via dbUpdateLocation
      await dbUpdateLocation(updatedLoc);
      
      // 2. Atualiza localmente no localStorage
      const localLocs = storageService.getLocations();
      const idx = localLocs.findIndex(l => l.id === activeLocation.id);
      if (idx !== -1) {
        localLocs[idx] = updatedLoc;
        storageService.saveLocations(localLocs);
      }

      // 3. Atualiza estado no componente pai
      if (onUpdateActiveLocation) {
        onUpdateActiveLocation(updatedLoc);
      }

      addToast('success', t('geoSeoEditor.toasts.locationSaved'));
    } catch (err: any) {
      console.error("Erro ao salvar alterações da empresa:", err);
      addToast('error', t('geoSeoEditor.toasts.saveError', { error: err.message || err }));
    }
  };

  // Faz a injeção tripla e inicia download da imagem ativa
  const handleInjectAndDownload = () => {
    if (!activeFile) {
      addToast('warning', t('geoSeoEditor.toasts.uploadFirst'));
      return;
    }

    try {
      const geoMetadata: GeoMetadata = {
        latitude,
        longitude,
        artist,
        software,
        rating,
        mapsUrl,
        city,
        country,
        keywords,
        title: activeLocation?.name || 'Local SEO Photo',
        description,
        altitude,
        state,
        sublocation,
        captionWriter,
        credits,
        source,
        objectName,
        headline,
        specialInstructions,
        category,
        contactAddress,
        contactCity,
        contactZipCode,
        contactState,
        contactCountry,
        contactPhone,
        contactEmail,
        contactUrl,
        gpsDirection: gpsDirection !== '' ? Number(gpsDirection) : undefined,
        destLatitude: destLatitude !== '' ? Number(destLatitude) : undefined,
        destLongitude: destLongitude !== '' ? Number(destLongitude) : undefined,
        contactByline,
        contactBylineTitle,
        supplementalCategories,
        captureDate: captureDate ? htmlToExifDate(captureDate) : undefined
      };

      const processedBase64 = injectMetadata(activeFile.base64, geoMetadata);

      // Atualiza o estado local do arquivo
      setFiles(prev => prev.map(f => f.id === activeFile.id ? { ...f, status: 'processed', processedBase64 } : f));

      // Trigger download
      const link = document.createElement('a');
      link.href = processedBase64;
      link.download = `optimized_${activeFile.name}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      trackEvent('image_optimized', { mode: 'single', locationId: activeLocation?.id });
      storageService.deductCredits(1);

    } catch (err: any) {
      console.error(err);
      captureError(err, { context: 'image_inject', mode: 'single' });
      addToast('error', t('geoSeoEditor.toasts.injectError', { error: err?.message || err }));
    }
  };

  // Otimização industrial em massa com download em arquivo ZIP via JSZip
  const handleBulkOptimize = async () => {
    if (files.length === 0) {
      addToast('warning', t('geoSeoEditor.toasts.bulkUploadFirst'));
      return;
    }

    const zip = new JSZip();
    const geoMetadata: GeoMetadata = {
      latitude,
      longitude,
      artist,
      software,
      rating,
      mapsUrl,
      city,
      country,
      keywords,
      title: activeLocation?.name || 'Local SEO Photo',
      description,
      altitude,
      state,
      sublocation,
      captionWriter,
      credits,
      source,
      objectName,
      headline,
      specialInstructions,
      category,
      contactAddress,
      contactCity,
      contactZipCode,
      contactState,
      contactCountry,
      contactPhone,
      contactEmail,
      contactUrl,
      gpsDirection: gpsDirection !== '' ? Number(gpsDirection) : undefined,
      destLatitude: destLatitude !== '' ? Number(destLatitude) : undefined,
      destLongitude: destLongitude !== '' ? Number(destLongitude) : undefined,
      contactByline,
      contactBylineTitle,
      supplementalCategories,
      captureDate: captureDate ? htmlToExifDate(captureDate) : undefined
    };

    try {
      for (const file of files) {
        const processedBase64 = injectMetadata(file.base64, geoMetadata);
        // Extrai a parte pura do base64 (sem data:image/jpeg;base64,)
        const rawBase64 = processedBase64.substring(processedBase64.indexOf(',') + 1);
        zip.file(`optimized_${file.name}`, rawBase64, { base64: true });
      }

      const content = await zip.generateAsync({ type: 'blob' });
      
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `conectarank_bulk_seo_${activeLocation?.city || 'images'}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Atualiza todos para processados
      setFiles(prev => prev.map(f => ({ ...f, status: 'processed' })));
      trackEvent('image_optimized', { mode: 'bulk', count: files.length, locationId: activeLocation?.id });
      storageService.deductCredits(2); // deduz 2 créditos fixos em lote
      addToast('success', t('geoSeoEditor.toasts.bulkSuccess'));
    } catch (err: any) {
      console.error(err);
      captureError(err, { context: 'image_inject', mode: 'bulk' });
      addToast('error', t('geoSeoEditor.toasts.bulkError', { error: err?.message || err }));
    }
  };

  // Remove arquivo da lista
  const handleRemoveFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    if (activeFileId === id) {
      const remaining = files.filter(f => f.id !== id);
      setActiveFileId(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  return (
    <div className="flex-1 p-6 lg:p-8 overflow-y-auto space-y-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <MapPin className="h-6 w-6 text-violet-400" />
            {t('geoSeoEditor.header.title')}
          </h2>
          <p className="text-slate-400 text-sm mt-1">{t('geoSeoEditor.header.subtitle')}</p>
        </div>

        {/* Templates Selector */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-900 border border-slate-800 p-1.5 rounded-xl">
          <FolderOpen className="h-4 w-4 text-slate-500 ml-2" />
          <select
            value={selectedTemplateId}
            onChange={(e) => handleApplyTemplate(e.target.value)}
            className="bg-transparent text-slate-200 text-xs rounded-lg px-2 py-1.5 focus:outline-none cursor-pointer font-semibold"
          >
            <option value="" disabled className="bg-slate-950">{t('geoSeoEditor.header.selectTemplate')}</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id} className="bg-slate-950">
                💾 {t.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => setIsSavingTemplate(true)}
            className="p-1.5 rounded-lg bg-violet-600/20 text-violet-400 hover:bg-violet-600 hover:text-white transition-all"
            title={t('geoSeoEditor.header.saveTemplateTitle')}
          >
            <Save className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleDeleteTemplate}
            disabled={!selectedTemplateId}
            className="p-1.5 rounded-lg bg-rose-600/20 text-rose-400 hover:bg-rose-600 hover:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            title={t('geoSeoEditor.header.deleteTemplateTitle')}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Modal de Novo Template */}
      {isSavingTemplate && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-panel p-6 rounded-2xl max-w-md w-full border border-violet-500/30">
            <h3 className="text-base font-bold text-white mb-2">{t('geoSeoEditor.saveModal.title')}</h3>
            <p className="text-xs text-slate-400 mb-4">{t('geoSeoEditor.saveModal.subtitle')}</p>
            <input
              type="text"
              placeholder={t('geoSeoEditor.saveModal.namePlaceholder')}
              value={newTemplateName}
              onChange={(e) => setNewTemplateName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 mb-4"
            />
            <div className="flex justify-end gap-3 text-xs font-bold">
              <button
                onClick={() => setIsSavingTemplate(false)}
                className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200"
              >
                {t('geoSeoEditor.saveModal.cancel')}
              </button>
              <button
                onClick={handleSaveTemplate}
                className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white"
              >
                {t('geoSeoEditor.saveModal.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Editor Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Coluna 1: Lista de Arquivos e Previews */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col space-y-6">
          <h3 className="text-base font-bold text-white border-b border-slate-800/60 pb-3 flex items-center gap-2">
            <FileImage className="h-4.5 w-4.5 text-violet-400" />
            {t('geoSeoEditor.gallery.title')}
          </h3>

          {/* Drag & Drop Upload */}
          <label className="border border-dashed border-slate-800 hover:border-violet-500/50 bg-slate-950/40 rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 group">
            <Upload className="h-8 w-8 text-slate-500 group-hover:text-violet-400 group-hover:scale-110 transition-all duration-300" />
            <span className="text-xs font-bold text-slate-300 mt-3 group-hover:text-violet-400 transition-colors">{t('geoSeoEditor.gallery.dropText')}</span>
            <span className="text-[10px] text-slate-500 mt-1">{t('geoSeoEditor.gallery.formatHint')}</span>
            <input
              type="file"
              multiple
              accept=".jpg,.jpeg"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {/* Lista de Arquivos Uploaded */}
          <div className="flex-1 max-h-72 overflow-y-auto space-y-2 pr-1">
            {files.length === 0 ? (
              <EmptyState
                icon={FileImage}
                title={t('geoSeoEditor.gallery.emptyTitle')}
                description={t('geoSeoEditor.gallery.emptyDesc')}
                variant="inline"
              />
            ) : (
              files.map((file) => {
                const isActive = file.id === activeFileId;
                return (
                  <div
                    key={file.id}
                    onClick={() => setActiveFileId(file.id)}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition-all ${
                      isActive
                        ? 'bg-violet-600/10 border-violet-500/30'
                        : 'bg-slate-950/20 border-slate-900 hover:border-slate-800'
                    }`}
                  >
                    <img
                      src={file.base64}
                      alt={file.name}
                      className="h-10 w-10 rounded-lg object-cover border border-slate-800"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-200 truncate leading-tight">{file.name}</p>
                      <span className="text-[10px] text-slate-500">{file.size}</span>
                    </div>
                    {/* Status Badge */}
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md ${
                      file.status === 'processed'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    }`}>
                      {file.status === 'processed' ? t('geoSeoEditor.gallery.statusInjected') : t('geoSeoEditor.gallery.statusPending')}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveFile(file.id);
                      }}
                      className="p-1 rounded-md text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Preview Ampliado do Arquivo Ativo */}
          {activeFile && (
            <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950 p-2 space-y-2">
              <img 
                src={activeFile.base64} 
                alt="Active Preview" 
                className="w-full h-40 object-cover rounded-lg border border-slate-900" 
              />
              <p className="text-[10px] text-slate-400 text-center truncate">{activeFile.name}</p>
            </div>
          )}
        </div>

        {/* Coluna 2 e 3: Formulário de Injeção GeoSetter */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl flex flex-col space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/60 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="h-4.5 w-4.5 text-violet-400" />
              {t('geoSeoEditor.params.title')}
            </h3>
            <button
              onClick={() => {
                if (activeLocation) {
                  // Reseta de volta para o padrão original da localização
                  resetForm({
                    latitude: activeLocation.latitude,
                    longitude: activeLocation.longitude,
                    artist: storageService.getProfile().fullName,
                    software: 'Conecta Rank Engine',
                    rating: 5,
                    mapsUrl: activeLocation.website || 'https://maps.google.com',
                    city: activeLocation.city,
                    country: activeLocation.country === 'Portugal' ? 'PRT' : activeLocation.country === 'Brasil' ? 'BRA' : activeLocation.country,
                    keywords: templates[0]?.keywords || ['negocio local'],
                  });
                }
              }}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" /> {t('geoSeoEditor.params.resetButton')}
            </button>
          </div>

          {/* Navegação de Abas do Form (Padrão GeoSetter) */}
          <div className="flex flex-wrap bg-slate-900 border border-slate-800/80 p-1 rounded-xl text-xs font-bold shadow-md select-none gap-1">
            <button
              type="button"
              onClick={() => setActiveFormTab('localizacao')}
              className={`flex-1 flex items-center justify-center py-2.5 px-3 rounded-lg transition-all gap-1.5 min-w-[120px] ${
                activeFormTab === 'localizacao' ? 'bg-violet-600 text-white shadow-inner' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MapPin className="h-4 w-4" /> {t('geoSeoEditor.tabs.location')}
            </button>
            <button
              type="button"
              onClick={() => setActiveFormTab('fonte')}
              className={`flex-1 flex items-center justify-center py-2.5 px-3 rounded-lg transition-all gap-1.5 min-w-[120px] ${
                activeFormTab === 'fonte' ? 'bg-violet-600 text-white shadow-inner' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="h-4 w-4" /> {t('geoSeoEditor.tabs.source')}
            </button>
            <button
              type="button"
              onClick={() => setActiveFormTab('palavras')}
              className={`flex-1 flex items-center justify-center py-2.5 px-3 rounded-lg transition-all gap-1.5 min-w-[120px] ${
                activeFormTab === 'palavras' ? 'bg-violet-600 text-white shadow-inner' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Tag className="h-4 w-4" /> {t('geoSeoEditor.tabs.keywords')}
            </button>
            <button
              type="button"
              onClick={() => setActiveFormTab('contacto')}
              className={`flex-1 flex items-center justify-center py-2.5 px-3 rounded-lg transition-all gap-1.5 min-w-[120px] ${
                activeFormTab === 'contacto' ? 'bg-violet-600 text-white shadow-inner' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Mail className="h-4 w-4" /> {t('geoSeoEditor.tabs.contact')}
            </button>
            <button
              type="button"
              onClick={() => setActiveFormTab('data')}
              className={`flex-1 flex items-center justify-center py-2.5 px-3 rounded-lg transition-all gap-1.5 min-w-[120px] ${
                activeFormTab === 'data' ? 'bg-violet-600 text-white shadow-inner' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Calendar className="h-4 w-4" /> {t('geoSeoEditor.tabs.date')}
            </button>
          </div>

          {/* Form container */}
          <div className="flex-1">
            
            {activeFormTab === 'localizacao' && (
              /* ABA 1: LOCALIZAÇÃO & GPS */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">{t('geoSeoEditor.tabLocation.mapTitle')}</span>
                    <p className="text-[11px] text-slate-500">{t('geoSeoEditor.tabLocation.mapHint')}</p>
                  </div>

                  {/* Mapa Interativo */}
                  <MapSelector
                    latitude={latitude}
                    longitude={longitude}
                    onSelectCoordinates={(lat, lng) => {
                      setLatitude(lat);
                      setLongitude(lng);
                      setLatSex(decimalToSexagesimalStr(lat, true));
                      setLngSex(decimalToSexagesimalStr(lng, false));
                    }}
                  />

                  {/* Coordenadas GPS */}
                  <div className="bg-slate-950/40 p-4 border border-slate-850 rounded-xl space-y-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('geoSeoEditor.tabLocation.gpsInfoTitle')}</span>

                    {/* Latitude Decimal / Sexagesimal */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.latDecimal')}</label>
                        <input
                          type="number"
                          step="0.000001"
                          value={latitude}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setLatitude(val);
                            setLatSex(decimalToSexagesimalStr(val, true));
                          }}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.latSexagesimal')}</label>
                        <input
                          type="text"
                          value={latSex}
                          onChange={(e) => {
                            const val = e.target.value;
                            setLatSex(val);
                            const dec = sexagesimalStrToDecimal(val);
                            if (dec !== null) setLatitude(dec);
                          }}
                          placeholder={t('geoSeoEditor.tabLocation.latPlaceholder')}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                        />
                      </div>
                    </div>

                    {/* Longitude Decimal / Sexagesimal */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.lngDecimal')}</label>
                        <input
                          type="number"
                          step="0.000001"
                          value={longitude}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setLongitude(val);
                            setLngSex(decimalToSexagesimalStr(val, false));
                          }}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.lngSexagesimal')}</label>
                        <input
                          type="text"
                          value={lngSex}
                          onChange={(e) => {
                            const val = e.target.value;
                            setLngSex(val);
                            const dec = sexagesimalStrToDecimal(val);
                            if (dec !== null) setLongitude(dec);
                          }}
                          placeholder={t('geoSeoEditor.tabLocation.lngPlaceholder')}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                        />
                      </div>
                    </div>

                    {/* Direção e Altitude */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.direction')}</label>
                        <input
                          type="number"
                          min={0}
                          max={360}
                          value={gpsDirection}
                          onChange={(e) => setGpsDirection(e.target.value === '' ? '' : Number(e.target.value))}
                          placeholder={t('geoSeoEditor.tabLocation.directionPlaceholder')}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.altitude')}</label>
                          <button
                            type="button"
                            onClick={handleFetchElevation}
                            disabled={isFetchingElevation}
                            className="text-[9px] text-violet-400 hover:text-white font-bold transition-all disabled:opacity-50"
                          >
                            {isFetchingElevation ? t('geoSeoEditor.tabLocation.fetching') : t('geoSeoEditor.tabLocation.fetchFromWeb')}
                          </button>
                        </div>
                        <input
                          type="number"
                          step="0.1"
                          value={altitude}
                          onChange={(e) => setAltitude(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                        />
                      </div>
                    </div>

                    {/* Dest. Latitude e Dest. Longitude */}
                    <div className="border-t border-slate-800/60 pt-3 mt-1 space-y-2">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">{t('geoSeoEditor.tabLocation.destTitle')}</span>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[9px] text-slate-500 font-bold uppercase font-sans">{t('geoSeoEditor.tabLocation.destLat')}</label>
                          <input
                            type="number"
                            step="0.000001"
                            value={destLatitude}
                            onChange={(e) => {
                              const val = e.target.value === '' ? '' : Number(e.target.value);
                              setDestLatitude(val);
                              if (typeof val === 'number') setDestLatSex(decimalToSexagesimalStr(val, true));
                              else setDestLatSex('');
                            }}
                            placeholder={t('geoSeoEditor.tabLocation.decimalPlaceholder')}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] text-slate-500 font-bold uppercase font-sans">{t('geoSeoEditor.tabLocation.destLatSex')}</label>
                          <input
                            type="text"
                            value={destLatSex}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDestLatSex(val);
                              const dec = sexagesimalStrToDecimal(val);
                              if (dec !== null) setDestLatitude(dec);
                            }}
                            placeholder={t('geoSeoEditor.tabLocation.latPlaceholder')}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[9px] text-slate-500 font-bold uppercase font-sans">{t('geoSeoEditor.tabLocation.destLng')}</label>
                          <input
                            type="number"
                            step="0.000001"
                            value={destLongitude}
                            onChange={(e) => {
                              const val = e.target.value === '' ? '' : Number(e.target.value);
                              setDestLongitude(val);
                              if (typeof val === 'number') setDestLngSex(decimalToSexagesimalStr(val, false));
                              else setDestLngSex('');
                            }}
                            placeholder={t('geoSeoEditor.tabLocation.decimalPlaceholder')}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] text-slate-500 font-bold uppercase font-sans">{t('geoSeoEditor.tabLocation.destLngSex')}</label>
                          <input
                            type="text"
                            value={destLngSex}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDestLngSex(val);
                              const dec = sexagesimalStrToDecimal(val);
                              if (dec !== null) setDestLongitude(dec);
                            }}
                            placeholder={t('geoSeoEditor.tabLocation.lngPlaceholder')}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                          />
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* IA Deep Scan - Consistency Check */}
                  <div className="p-3.5 bg-slate-950/60 border border-slate-850 rounded-xl space-y-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                      <span className="text-xs font-bold text-slate-300">{t('geoSeoEditor.tabLocation.iaScanTitle')}</span>
                      <span className="ml-auto text-[9px] font-bold text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded border border-violet-500/20">
                        {t('geoSeoEditor.tabLocation.iaScanActive')}
                      </span>
                    </div>
                    {!checkCoordinateConsistency() ? (
                      <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-lg flex items-start gap-2">
                        <span className="text-xs mt-0.5">⚠️</span>
                        <p className="text-[11px] text-rose-300 font-semibold leading-normal">
                          {t('geoSeoEditor.tabLocation.iaScanWarning')}
                        </p>
                      </div>
                    ) : (
                      <div className="p-2.5 bg-emerald-500/5 border border-emerald-500/10 rounded-lg flex items-start gap-2">
                        <span className="text-[11px] text-emerald-400 font-bold">✓</span>
                        <p className="text-[11px] text-slate-400 leading-normal">
                          {t('geoSeoEditor.tabLocation.iaScanOk')}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sub-campos de Localidade */}
                <div className="space-y-4">
                  <div className="bg-slate-950/40 p-4 border border-slate-850 rounded-xl space-y-3">
                    <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('geoSeoEditor.tabLocation.locationTitle')}</span>
                      <button
                        type="button"
                        onClick={handleFetchAddress}
                        disabled={isFetchingAddress}
                        className="text-[10px] bg-violet-600/10 hover:bg-violet-600/25 border border-violet-500/20 text-violet-400 font-bold px-2 py-1 rounded transition-all disabled:opacity-50"
                      >
                        {isFetchingAddress ? t('geoSeoEditor.tabLocation.fetchingAddress') : t('geoSeoEditor.tabLocation.fetchFromWeb')}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.countryCode')}</label>
                        <input
                          type="text"
                          maxLength={3}
                          value={country}
                          onChange={(e) => setCountry(e.target.value.toUpperCase())}
                          placeholder={t('geoSeoEditor.tabLocation.countryCodePlaceholder')}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.country')}</label>
                        <input
                          type="text"
                          value={contactCountry}
                          onChange={(e) => setContactCountry(e.target.value)}
                          placeholder={t('geoSeoEditor.tabLocation.countryPlaceholder')}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.state')}</label>
                      <input
                        type="text"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        placeholder={t('geoSeoEditor.tabLocation.statePlaceholder')}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.city')}</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder={t('geoSeoEditor.tabLocation.cityPlaceholder')}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.sublocation')}</label>
                      <input
                        type="text"
                        value={sublocation}
                        onChange={(e) => setSublocation(e.target.value)}
                        placeholder={t('geoSeoEditor.tabLocation.sublocationPlaceholder')}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-950/40 p-4 border border-slate-850 rounded-xl space-y-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('geoSeoEditor.tabLocation.authorship')}</span>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.artist')}</label>
                      <input
                        type="text"
                        value={artist}
                        onChange={(e) => {
                          setArtist(e.target.value);
                          if (!contactByline) setContactByline(e.target.value);
                        }}
                        placeholder={t('geoSeoEditor.tabLocation.artistPlaceholder')}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.captionWriter')}</label>
                      <input
                        type="text"
                        value={captionWriter}
                        onChange={(e) => setCaptionWriter(e.target.value)}
                        placeholder={t('geoSeoEditor.tabLocation.captionWriterPlaceholder')}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabLocation.credits')}</label>
                      <input
                        type="text"
                        value={credits}
                        onChange={(e) => setCredits(e.target.value)}
                        placeholder={t('geoSeoEditor.tabLocation.creditsPlaceholder')}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeFormTab === 'fonte' && (
              /* ABA 2: FONTE & DESCRIÇÃO */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabSource.artist')}</label>
                    <input
                      type="text"
                      value={artist}
                      onChange={(e) => setArtist(e.target.value)}
                      placeholder={t('geoSeoEditor.tabSource.artistPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabSource.captionWriter')}</label>
                    <input
                      type="text"
                      value={captionWriter}
                      onChange={(e) => setCaptionWriter(e.target.value)}
                      placeholder={t('geoSeoEditor.tabSource.captionWriterPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabSource.credits')}</label>
                    <input
                      type="text"
                      value={credits}
                      onChange={(e) => setCredits(e.target.value)}
                      placeholder={t('geoSeoEditor.tabSource.creditsPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabSource.source')}</label>
                    <input
                      type="text"
                      value={source}
                      onChange={(e) => setSource(e.target.value)}
                      placeholder={t('geoSeoEditor.tabSource.sourcePlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabSource.mapsUrl')}</label>
                    <input
                      type="text"
                      value={mapsUrl}
                      onChange={(e) => setMapsUrl(e.target.value)}
                      placeholder={t('geoSeoEditor.tabSource.mapsUrlPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabSource.copyright')}</label>
                    <input
                      type="text"
                      value={artist ? t('geoSeoEditor.tabSource.copyrightWith', { artist }) : t('geoSeoEditor.tabSource.copyrightFallback')}
                      disabled
                      className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-400 focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabSource.objectName')}</label>
                      <input
                        type="text"
                        value={objectName}
                        onChange={(e) => setObjectName(e.target.value)}
                        placeholder={t('geoSeoEditor.tabSource.objectNamePlaceholder')}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabSource.category')}</label>
                      <input
                        type="text"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        placeholder={t('geoSeoEditor.tabSource.categoryPlaceholder')}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabSource.suppCategories')}</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={suppCatInput}
                        onChange={(e) => setSuppCatInput(e.target.value)}
                        placeholder={t('geoSeoEditor.tabSource.suppCategoriesPlaceholder')}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                      <button
                        type="button"
                        onClick={(_e) => {
                          const clean = suppCatInput.trim().toLowerCase();
                          if (clean && !supplementalCategories.includes(clean)) {
                            setSupplementalCategories(prev => [...prev, clean]);
                            setSuppCatInput('');
                          }
                        }}
                        className="px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-all flex items-center justify-center"
                      >
                        <Plus className="h-4.5 w-4.5" />
                      </button>
                    </div>
                    {/* Listagem das categorias */}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {supplementalCategories.length === 0 ? (
                        <span className="text-[9px] text-slate-500 italic">{t('geoSeoEditor.tabSource.suppCategoriesEmpty')}</span>
                      ) : (
                        supplementalCategories.map((cat, idx) => (
                          <span
                            key={idx}
                            className="text-[9px] bg-slate-900 border border-slate-800 text-slate-350 font-bold px-2.5 py-1 rounded-md flex items-center gap-1.5 hover:border-violet-500/30 transition-colors animate-fadeIn"
                          >
                            {cat}
                            <button
                              type="button"
                              onClick={() => setSupplementalCategories(prev => prev.filter((_, i) => i !== idx))}
                              className="hover:text-red-400 transition-colors"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabSource.headline')}</label>
                    <input
                      type="text"
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder={t('geoSeoEditor.tabSource.headlinePlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabSource.description')}</label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={t('geoSeoEditor.tabSource.descriptionPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabSource.specialInstructions')}</label>
                    <textarea
                      rows={2}
                      value={specialInstructions}
                      onChange={(e) => setSpecialInstructions(e.target.value)}
                      placeholder={t('geoSeoEditor.tabSource.specialInstructionsPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono text-[10px]"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeFormTab === 'palavras' && (
              /* ABA 3: PALAVRAS-CHAVE / RATING */
              <div className="space-y-6 animate-fadeIn">
                {/* Estrelas Windows (XP Rating) */}
                <div className="space-y-2 bg-slate-950/40 p-4 border border-slate-850 rounded-xl">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('geoSeoEditor.tabKeywords.rating')}</label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 hover:scale-110 transition-transform"
                      >
                        <span className={`text-2xl ${star <= rating ? 'text-amber-400' : 'text-slate-700'}`}>★</span>
                      </button>
                    ))}
                    <span className="text-xs text-slate-400 ml-3 font-bold bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-md">
                      {t('geoSeoEditor.tabKeywords.ratingRecorded', { count: rating })}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('geoSeoEditor.tabKeywords.addKeywords')}</label>
                    <form onSubmit={handleAddKeyword} className="flex gap-2">
                      <input
                        type="text"
                        value={kwInput}
                        onChange={(e) => setKwInput(e.target.value)}
                        placeholder={t('geoSeoEditor.tabKeywords.keywordPlaceholder')}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                      <button
                        type="submit"
                        className="px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs transition-all active:scale-95 flex items-center justify-center"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </form>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabKeywords.software')}</label>
                      <input
                        type="text"
                        value={software}
                        disabled
                        className="w-full bg-slate-950/40 border border-slate-850 rounded-xl px-3 py-2.5 text-xs text-slate-455 focus:outline-none font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('geoSeoEditor.tabKeywords.activeKeywords')}</span>
                    <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-3 border border-slate-850 bg-slate-950/20 rounded-xl min-h-[120px] align-content-start">
                      {keywords.length === 0 ? (
                        <span className="text-[10px] text-slate-500 italic m-auto">{t('geoSeoEditor.tabKeywords.emptyKeywords')}</span>
                      ) : (
                        keywords.map((kw, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] bg-slate-900 border border-slate-800 text-slate-350 font-bold px-2.5 py-1 rounded-md flex items-center gap-1.5 hover:border-violet-500/30 transition-colors"
                          >
                            {kw}
                            <button
                              type="button"
                              onClick={() => handleRemoveKeyword(idx)}
                              className="hover:text-red-400 transition-colors"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeFormTab === 'contacto' && (
              /* ABA 4: CONTACTO (DADOS NAP) */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('geoSeoEditor.tabContact.byline')}</label>
                    <input
                      type="text"
                      value={contactByline}
                      onChange={(e) => setContactByline(e.target.value)}
                      placeholder={t('geoSeoEditor.tabContact.bylinePlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('geoSeoEditor.tabContact.bylineTitle')}</label>
                    <input
                      type="text"
                      value={contactBylineTitle}
                      onChange={(e) => setContactBylineTitle(e.target.value)}
                      placeholder={t('geoSeoEditor.tabContact.bylineTitlePlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('geoSeoEditor.tabContact.address')}</label>
                    <input
                      type="text"
                      value={contactAddress}
                      onChange={(e) => setContactAddress(e.target.value)}
                      placeholder={t('geoSeoEditor.tabContact.addressPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('geoSeoEditor.tabContact.contactCity')}</label>
                    <input
                      type="text"
                      value={contactCity}
                      onChange={(e) => setContactCity(e.target.value)}
                      placeholder={t('geoSeoEditor.tabContact.contactCityPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('geoSeoEditor.tabContact.zip')}</label>
                    <input
                      type="text"
                      value={contactZipCode}
                      onChange={(e) => setContactZipCode(e.target.value)}
                      placeholder={t('geoSeoEditor.tabContact.zipPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('geoSeoEditor.tabContact.state')}</label>
                    <input
                      type="text"
                      value={contactState}
                      onChange={(e) => setContactState(e.target.value)}
                      placeholder={t('geoSeoEditor.tabContact.statePlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('geoSeoEditor.tabContact.country')}</label>
                    <input
                      type="text"
                      value={contactCountry}
                      onChange={(e) => setContactCountry(e.target.value)}
                      placeholder={t('geoSeoEditor.tabContact.countryPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('geoSeoEditor.tabContact.phone')}</label>
                    <input
                      type="text"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder={t('geoSeoEditor.tabContact.phonePlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('geoSeoEditor.tabContact.email')}</label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder={t('geoSeoEditor.tabContact.emailPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('geoSeoEditor.tabContact.url')}</label>
                    <input
                      type="url"
                      value={contactUrl}
                      onChange={(e) => setContactUrl(e.target.value)}
                      placeholder={t('geoSeoEditor.tabContact.urlPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeFormTab === 'data' && (
              /* ABA 5: DATA */
              <div className="max-w-md mx-auto space-y-4 animate-fadeIn">
                <div className="bg-slate-950/40 p-6 border border-slate-850 rounded-xl space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-900 pb-3">
                    <Calendar className="h-5 w-5 text-violet-400" />
                    <span className="text-sm font-bold text-slate-350 uppercase tracking-wider">{t('geoSeoEditor.tabDate.title')}</span>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed font-sans">
                    {t('geoSeoEditor.tabDate.body')}
                  </p>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('geoSeoEditor.tabDate.label')}</label>
                    <input
                      type="datetime-local"
                      step="1"
                      value={captureDate}
                      onChange={(e) => setCaptureDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const now = new Date();
                        const offsetMs = now.getTimezoneOffset() * 60 * 1000;
                        const localISOTime = (new Date(now.getTime() - offsetMs)).toISOString().slice(0, 19);
                        setCaptureDate(localISOTime);
                      }}
                      className="flex-1 py-2.5 px-3 text-xs bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold border border-slate-800 rounded-xl transition-all"
                    >
                      {t('geoSeoEditor.tabDate.useNow')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCaptureDate('');
                      }}
                      className="py-2.5 px-3 text-xs bg-slate-900 hover:bg-slate-800 text-red-400 font-bold border border-slate-800 rounded-xl transition-all"
                    >
                      {t('geoSeoEditor.tabDate.removeDate')}
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Rodapé de Ações do Formulário */}
          <div className="pt-6 border-t border-slate-800/60 mt-4 flex flex-col sm:flex-row justify-end gap-3">
            <button
              onClick={handleSaveChanges}
              disabled={!activeLocation}
              className={`py-3 px-5 rounded-xl text-xs font-bold transition-all duration-300 border flex items-center justify-center gap-2 cursor-pointer ${
                !activeLocation
                  ? 'bg-slate-900 border-slate-850 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-900 border-slate-700 hover:border-slate-500 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Save className="h-4.5 w-4.5 text-violet-400" />
              {t('geoSeoEditor.actions.saveChanges')}
            </button>
            <button
              onClick={handleBulkOptimize}
              disabled={files.length === 0}
              className={`py-3 px-5 rounded-xl text-xs font-bold transition-all duration-300 border flex items-center justify-center gap-2 cursor-pointer ${
                files.length === 0
                  ? 'bg-slate-900 border-slate-850 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-900 border-slate-700 hover:border-slate-500 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <FolderDown className="h-4.5 w-4.5 text-cyan-400" />
              {t('geoSeoEditor.actions.bulkOptimize')}
            </button>
            <button
              onClick={handleInjectAndDownload}
              disabled={!activeFile}
              className={`py-3 px-5 rounded-xl text-xs font-bold transition-all duration-300 border flex items-center justify-center gap-2 cursor-pointer ${
                !activeFile
                  ? 'bg-slate-900 border-slate-850 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-violet-600 to-indigo-600 border-violet-500 hover:shadow-lg hover:shadow-violet-600/20 text-white'
              }`}
            >
              <Download className="h-4.5 w-4.5" />
              {t('geoSeoEditor.actions.injectDownload')}
            </button>
          </div>
        </div>

      </div>

      <ConfirmDialog
        open={isDeleteTemplateDialogOpen}
        title={t('geoSeoEditor.confirmDelete.title')}
        message={t('geoSeoEditor.confirmDelete.message', { name: templates.find(t => t.id === selectedTemplateId)?.name || '' })}
        confirmLabel={t('geoSeoEditor.confirmDelete.confirm')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        isLoading={isDeletingTemplate}
        onConfirm={handleConfirmDeleteTemplate}
        onCancel={() => setIsDeleteTemplateDialogOpen(false)}
      />
    </div>
  );
}
