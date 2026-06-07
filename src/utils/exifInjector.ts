import * as piexif from 'piexifjs';

// Registrar a tag Microsoft XPRating (0xbc01) que está ausente no dicionário padrão do piexifjs
if (piexif && (piexif as any).TAGS && (piexif as any).TAGS['Image']) {
  if (!(piexif as any).TAGS['Image'][0xbc01]) {
    (piexif as any).TAGS['Image'][0xbc01] = {
      name: 'XPRating',
      type: 'Short'
    };
  }
}

export interface GeoMetadata {
  latitude: number;
  longitude: number;
  artist: string;
  software: string;
  rating: number; // 1 to 5
  mapsUrl: string;
  city: string;
  country: string; // e.g., "PRT", "BRA"
  keywords: string[];
  title?: string;
  description?: string;

  // Advanced GeoSetter/EXIF/IPTC fields:
  altitude?: number;
  state?: string;
  sublocation?: string;
  captionWriter?: string;
  credits?: string;
  source?: string;
  objectName?: string;
  headline?: string;
  specialInstructions?: string;
  category?: string;

  // Contact details:
  contactAddress?: string;
  contactCity?: string;
  contactZipCode?: string;
  contactState?: string;
  contactCountry?: string;
  contactPhone?: string;
  contactEmail?: string;
  contactUrl?: string;

  // Adicionais GeoSetter Professional:
  gpsDirection?: number;
  destLatitude?: number;
  destLongitude?: number;
  contactByline?: string;
  contactBylineTitle?: string;
  supplementalCategories?: string[];
  captureDate?: string; // Formato YYYY:MM:DD HH:MM:SS
}

// Converte graus decimais para DMS (Graus, Minutos, Segundos) com denominador 1.000.000
export function decimalToDMS(decimal: number): number[][] {
  const absVal = Math.abs(decimal);
  const degrees = Math.floor(absVal);
  const minutes = Math.floor((absVal - degrees) * 60);
  const seconds = Math.round(((absVal - degrees) * 60 - minutes) * 60 * 1000000);
  return [
    [degrees, 1],
    [minutes, 1],
    [seconds, 1000000]
  ];
}

// Converte string para UTF-16LE (byte array terminado em duplo zero) para tags EXIF da Microsoft (XPTitle, XPKeywords, etc.)
function stringToUTF16LE(str: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    bytes.push(code & 0xff);
    bytes.push((code >> 8) & 0xff);
  }
  bytes.push(0, 0); // null terminator
  return bytes;
}

// Gera o segmento XML do XMP (APP1) com tags estendidas do GeoSetter
function createXmpSegment(data: GeoMetadata): Uint8Array {
  const xmpNamespace = "http://ns.adobe.com/xap/1.0/\x00";
  
  const keywordsXml = (data.keywords || []).map(kw => `            <rdf:li>${kw}</rdf:li>`).join('\n');
  
  let xmpXml = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Conecta Rank Engine">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about=""
        xmlns:xmp="http://ns.adobe.com/xap/1.0/"
        xmlns:dc="http://purl.org/dc/elements/1.1/"
        xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/"
        xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"
        xmlns:Iptc4xmpCore="http://iptc.org/std/Iptc4xmpCore/1.0/xmlns/">
      <xmp:Rating>${data.rating || 5}</xmp:Rating>
      <xmp:Source>${data.mapsUrl || ''}</xmp:Source>
      <xmp:SourceUrl>${data.mapsUrl || ''}</xmp:SourceUrl>
      <dc:source>${data.mapsUrl || ''}</dc:source>`;

  if (keywordsXml) {
    xmpXml += `
      <dc:subject>
        <rdf:Bag>
${keywordsXml}
        </rdf:Bag>
      </dc:subject>`;
  }

  if (data.title || data.objectName) {
    xmpXml += `
      <dc:title>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${data.objectName || data.title || ''}</rdf:li>
        </rdf:Alt>
      </dc:title>`;
  }

  if (data.description) {
    xmpXml += `
      <dc:description>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${data.description}</rdf:li>
        </rdf:Alt>
      </dc:description>`;
  }

  if (data.artist) {
    xmpXml += `
      <dc:creator>
        <rdf:Seq>
          <rdf:li>${data.artist}</rdf:li>
        </rdf:Seq>
      </dc:creator>`;
  }

  const rawCopyright = (data as any).copyright || `Copyright (c) ${data.artist || 'Conecta Rank'}`;
  const copyrightText = rawCopyright.replace(/©/g, 'Copyright (c)');
  xmpXml += `
      <dc:rights>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${copyrightText}</rdf:li>
        </rdf:Alt>
      </dc:rights>`;

  if (data.city) xmpXml += `\n      <photoshop:City>${data.city}</photoshop:City>`;
  if (data.state) xmpXml += `\n      <photoshop:State>${data.state}</photoshop:State>`;
  if (data.country) xmpXml += `\n      <photoshop:Country>${data.country}</photoshop:Country>`;
  if (data.headline) xmpXml += `\n      <photoshop:Headline>${data.headline}</photoshop:Headline>`;
  if (data.category) xmpXml += `\n      <photoshop:Category>${data.category}</photoshop:Category>`;
  if (data.captionWriter) xmpXml += `\n      <photoshop:AuthorsPosition>${data.captionWriter}</photoshop:AuthorsPosition>`;
  if (data.source) xmpXml += `\n      <photoshop:Source>${data.source}</photoshop:Source>`;
  if (data.credits) xmpXml += `\n      <photoshop:Credit>${data.credits}</photoshop:Credit>`;
  if (data.sublocation) xmpXml += `\n      <Iptc4xmpCore:Location>${data.sublocation}</Iptc4xmpCore:Location>`;
  if (data.country) xmpXml += `\n      <Iptc4xmpCore:CountryCode>${data.country.length > 3 ? data.country.substring(0, 3).toUpperCase() : data.country.toUpperCase()}</Iptc4xmpCore:CountryCode>`;
  if (data.specialInstructions) xmpXml += `\n      <Iptc4xmpCore:IntellectualGenre>${data.specialInstructions}</Iptc4xmpCore:IntellectualGenre>`;

  // Sincronização de Data/Hora no XMP
  if (data.captureDate) {
    const xmpDate = data.captureDate.replace(/:/g, '-').replace(' ', 'T');
    xmpXml += `\n      <xmp:CreateDate>${xmpDate}</xmp:CreateDate>`;
    xmpXml += `\n      <xmp:ModifyDate>${xmpDate}</xmp:ModifyDate>`;
    xmpXml += `\n      <photoshop:DateCreated>${xmpDate}</photoshop:DateCreated>`;
  }

  // Categorias Suplementares no XMP
  if (data.supplementalCategories && data.supplementalCategories.length > 0) {
    xmpXml += `\n      <photoshop:SupplementalCategories>`;
    xmpXml += `\n        <rdf:Bag>`;
    data.supplementalCategories.forEach(cat => {
      xmpXml += `\n          <rdf:li>${cat}</rdf:li>`;
    });
    xmpXml += `\n        </rdf:Bag>`;
    xmpXml += `\n      </photoshop:SupplementalCategories>`;
  }

  // Contact Info in XMP
  if (data.contactAddress || data.contactCity || data.contactZipCode || data.contactState || data.contactCountry || data.contactPhone || data.contactEmail || data.contactUrl) {
    xmpXml += `
      <Iptc4xmpCore:CreatorContactInfo rdf:parseType="Resource">`;
    if (data.contactAddress) xmpXml += `\n        <Iptc4xmpCore:CiAdrExtadr>${data.contactAddress}</Iptc4xmpCore:CiAdrExtadr>`;
    if (data.contactCity) xmpXml += `\n        <Iptc4xmpCore:CiAdrCity>${data.contactCity}</Iptc4xmpCore:CiAdrCity>`;
    if (data.contactZipCode) xmpXml += `\n        <Iptc4xmpCore:CiAdrPcode>${data.contactZipCode}</Iptc4xmpCore:CiAdrPcode>`;
    if (data.contactState) xmpXml += `\n        <Iptc4xmpCore:CiAdrRegion>${data.contactState}</Iptc4xmpCore:CiAdrRegion>`;
    if (data.contactCountry) xmpXml += `\n        <Iptc4xmpCore:CiAdrCtry>${data.contactCountry}</Iptc4xmpCore:CiAdrCtry>`;
    if (data.contactPhone) xmpXml += `\n        <Iptc4xmpCore:CiTelWork>${data.contactPhone}</Iptc4xmpCore:CiTelWork>`;
    if (data.contactEmail) xmpXml += `\n        <Iptc4xmpCore:CiEmailWork>${data.contactEmail}</Iptc4xmpCore:CiEmailWork>`;
    if (data.contactUrl) xmpXml += `\n        <Iptc4xmpCore:CiUrlWork>${data.contactUrl}</Iptc4xmpCore:CiUrlWork>`;
    xmpXml += `
      </Iptc4xmpCore:CreatorContactInfo>`;
  }

  xmpXml += `
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;

  const encoder = new TextEncoder();
  const xmpData = encoder.encode(xmpXml);
  const namespaceData = encoder.encode(xmpNamespace);
  
  const segmentLength = 2 + namespaceData.length + xmpData.length;
  const segment = new Uint8Array(2 + segmentLength); // APP1 marker + Length + Data
  
  segment[0] = 0xFF;
  segment[1] = 0xE1; // APP1 marker
  segment[2] = (segmentLength >> 8) & 0xFF;
  segment[3] = segmentLength & 0xFF;
  
  segment.set(namespaceData, 4);
  segment.set(xmpData, 4 + namespaceData.length);
  
  return segment;
}

// Gera o segmento IPTC (APP13) para NAP e Metadados estendidos do GeoSetter
function createIptcSegment(data: GeoMetadata): Uint8Array {
  const photoshopHeader = "Photoshop 3.0\x008BIM\x04\x04\x00\x00\x00\x00";
  const encoder = new TextEncoder();
  const headerData = encoder.encode(photoshopHeader);
  
  const iptcChunks: Uint8Array[] = [];
  
  function writeIptcTag(record: number, dataset: number, value: string): Uint8Array {
    const rawData = encoder.encode(value);
    const chunk = new Uint8Array(5 + rawData.length);
    chunk[0] = 0x1C;
    chunk[1] = record;
    chunk[2] = dataset;
    chunk[3] = (rawData.length >> 8) & 0xFF;
    chunk[4] = rawData.length & 0xFF;
    chunk.set(rawData, 5);
    return chunk;
  }

  // IPTC Core mappings
  if (data.city) iptcChunks.push(writeIptcTag(2, 90, data.city));
  if (data.state) iptcChunks.push(writeIptcTag(2, 95, data.state));
  if (data.country) {
    const countryCode = data.country.length > 3 ? data.country.substring(0, 3).toUpperCase() : data.country.toUpperCase();
    iptcChunks.push(writeIptcTag(2, 101, countryCode));
  }
  if (data.sublocation) iptcChunks.push(writeIptcTag(2, 100, data.sublocation));
  
  // By-line (Byline do contacto ou artist por padrão) e By-line Title (título profesional)
  const bylineVal = data.contactByline || data.artist;
  if (bylineVal) iptcChunks.push(writeIptcTag(2, 80, bylineVal));
  if (data.contactBylineTitle) iptcChunks.push(writeIptcTag(2, 85, data.contactBylineTitle));
  
  // Writer/Editor (Autor da Legenda) no IPTC 2:122
  if (data.captionWriter) iptcChunks.push(writeIptcTag(2, 122, data.captionWriter));
  
  if (data.headline) iptcChunks.push(writeIptcTag(2, 105, data.headline));
  if (data.credits) iptcChunks.push(writeIptcTag(2, 110, data.credits));
  if (data.source) iptcChunks.push(writeIptcTag(2, 115, data.source));
  
  const rawCopyright = (data as any).copyright || `Copyright (c) ${data.artist || 'Conecta Rank'}`;
  const copyrightText = rawCopyright.replace(/©/g, 'Copyright (c)');
  iptcChunks.push(writeIptcTag(2, 116, copyrightText));
  
  if (data.description) iptcChunks.push(writeIptcTag(2, 120, data.description));
  if (data.objectName) iptcChunks.push(writeIptcTag(2, 5, data.objectName));
  if (data.category) iptcChunks.push(writeIptcTag(2, 15, data.category));
  if (data.specialInstructions) iptcChunks.push(writeIptcTag(2, 40, data.specialInstructions));
  
  // Categorias Suplementares no IPTC 2:20
  if (data.supplementalCategories && data.supplementalCategories.length > 0) {
    data.supplementalCategories.forEach(cat => {
      iptcChunks.push(writeIptcTag(2, 20, cat));
    });
  }

  // Data de Captura no IPTC
  if (data.captureDate) {
    const parts = data.captureDate.split(' ');
    if (parts.length === 2) {
      const ymd = parts[0].replace(/:/g, ''); // YYYYMMDD
      const hms = parts[1].replace(/:/g, ''); // HHMMSS
      iptcChunks.push(writeIptcTag(2, 55, ymd));
      iptcChunks.push(writeIptcTag(2, 60, hms + "+0000"));
    }
  }
  
  // Keywords
  const cleanKeywords = (data.keywords || []).map(k => k.trim()).filter(Boolean);
  if (cleanKeywords.length > 0) {
    iptcChunks.push(writeIptcTag(2, 25, cleanKeywords.join('; ')));
  }

  // Contact (Dataset 2:118)
  const contactParts = [];
  if (data.contactAddress) contactParts.push(`Endereço: ${data.contactAddress}`);
  if (data.contactCity) contactParts.push(`Cidade: ${data.contactCity}`);
  if (data.contactZipCode) contactParts.push(`CP: ${data.contactZipCode}`);
  if (data.contactState) contactParts.push(`Estado: ${data.contactState}`);
  if (data.contactCountry) contactParts.push(`País: ${data.contactCountry}`);
  if (data.contactPhone) contactParts.push(`Tel: ${data.contactPhone}`);
  if (data.contactEmail) contactParts.push(`Email: ${data.contactEmail}`);
  if (data.contactUrl) contactParts.push(`URL: ${data.contactUrl}`);
  
  if (contactParts.length > 0) {
    iptcChunks.push(writeIptcTag(2, 118, contactParts.join('\n')));
  }
  
  // Calcula tamanho total dos blocos IPTC
  const iptcTotalLength = iptcChunks.reduce((acc, curr) => acc + curr.length, 0);
  const iptcBlock = new Uint8Array(iptcTotalLength);
  let offset = 0;
  for (const chunk of iptcChunks) {
    iptcBlock.set(chunk, offset);
    offset += chunk.length;
  }
  
  // Tamanho do IRB (Image Resource Block) do Photoshop
  const irbLength = 4 + 2 + 2 + 4 + iptcBlock.length;
  const irb = new Uint8Array(irbLength);
  
  irb[0] = 0x38; irb[1] = 0x42; irb[2] = 0x49; irb[3] = 0x4D; // '8BIM'
  irb[4] = 0x04; irb[5] = 0x04; // ID 0x0404
  irb[6] = 0; irb[7] = 0;
  irb[8] = (iptcBlock.length >> 24) & 0xFF;
  irb[9] = (iptcBlock.length >> 16) & 0xFF;
  irb[10] = (iptcBlock.length >> 8) & 0xFF;
  irb[11] = iptcBlock.length & 0xFF;
  irb.set(iptcBlock, 12);
  
  // Tamanho total do segmento APP13
  const segmentLength = headerData.length + irb.length;
  const segment = new Uint8Array(4 + segmentLength);
  
  segment[0] = 0xFF;
  segment[1] = 0xED; // APP13 marker
  segment[2] = ((segmentLength + 2) >> 8) & 0xFF;
  segment[3] = (segmentLength + 2) & 0xFF;
  segment.set(headerData, 4);
  segment.set(irb, 4 + headerData.length);
  
  return segment;
}

// Injeta metadados completos (EXIF, IPTC, XMP) em um arquivo JPEG em Base64
export function injectMetadata(base64Image: string, data: GeoMetadata): string {
  let cleanBase64 = base64Image;
  if (base64Image.startsWith('data:image/jpeg;base64,')) {
    cleanBase64 = base64Image.substring('data:image/jpeg;base64,'.length);
  }
  
  const rawCopyright = (data as any).copyright || `Copyright (c) ${data.artist || 'Conecta Rank'}`;
  const copyrightVal = rawCopyright.replace(/©/g, 'Copyright (c)');
  
  // 2. Prepara dados EXIF usando piexifjs
  const exifObj: piexif.ExifDict = {
    '0th': {},
    'Exif': {},
    'GPS': {},
    'Interop': {},
    '1st': {}
  };
  
  // Tags Obrigatórias 0th
  exifObj['0th']![piexif.ImageIFD.Artist] = data.artist || 'Conecta Rank Client';
  exifObj['0th']![piexif.ImageIFD.Software] = data.software || 'Conecta Rank Engine';
  exifObj['0th']![piexif.ImageIFD.Copyright] = copyrightVal;
  
  if (data.title) {
    exifObj['0th']![0x9c9b] = stringToUTF16LE(data.title); // XPTitle
  }
  if (data.description) {
    exifObj['0th']![piexif.ImageIFD.ImageDescription] = data.description; // ImageDescription
    exifObj['0th']![0x9c9c] = stringToUTF16LE(data.description); // XPComment
  }
  if (data.artist) {
    exifObj['0th']![0x9c9d] = stringToUTF16LE(data.artist); // XPAuthor
  }
  
  // Mapeamento correto de XPKeywords (0x9c9e) para Windows Explorer com separador '; '
  const cleanKeywords = (data.keywords || []).map(k => k.trim()).filter(Boolean);
  if (cleanKeywords.length > 0) {
    const keywordsStr = cleanKeywords.join('; ');
    exifObj['0th']![0x9c9e] = stringToUTF16LE(keywordsStr);
  }
  
  // Tag XPRating (0xbc01) e Rating (0x4746) com o valor numérico das estrelas
  const ratingValue = data.rating || 5;
  exifObj['0th']![0xbc01] = ratingValue;
  exifObj['0th']![0x4746] = ratingValue;
  
  exifObj['0th']![0x9c9f] = stringToUTF16LE("Local Geo-SEO"); // XPSubject
  
  // Tags de GPS
  const latRef = data.latitude >= 0 ? 'N' : 'S';
  const lonRef = data.longitude >= 0 ? 'E' : 'W';
  
  exifObj['GPS']![piexif.GPSIFD.GPSLatitudeRef] = latRef;
  exifObj['GPS']![piexif.GPSIFD.GPSLatitude] = decimalToDMS(data.latitude);
  exifObj['GPS']![piexif.GPSIFD.GPSLongitudeRef] = lonRef;
  exifObj['GPS']![piexif.GPSIFD.GPSLongitude] = decimalToDMS(data.longitude);
  
  // GPS Altitude
  if (data.altitude !== undefined) {
    const altVal = Number(data.altitude);
    exifObj['GPS']![piexif.GPSIFD.GPSAltitudeRef] = altVal >= 0 ? 0 : 1;
    exifObj['GPS']![piexif.GPSIFD.GPSAltitude] = [Math.round(Math.abs(altVal) * 100), 100];
  }

  // GPS Direção da Imagem
  if (data.gpsDirection !== undefined && !isNaN(data.gpsDirection)) {
    const dirVal = Number(data.gpsDirection);
    exifObj['GPS']![0x0010] = 'T'; // True direction
    exifObj['GPS']![0x0011] = [Math.round(dirVal * 100), 100];
  }

  // GPS Destino Latitude e Longitude
  if (data.destLatitude !== undefined && !isNaN(data.destLatitude)) {
    const destLatRef = data.destLatitude >= 0 ? 'N' : 'S';
    exifObj['GPS']![0x0013] = destLatRef;
    exifObj['GPS']![0x0014] = decimalToDMS(data.destLatitude);
  }
  if (data.destLongitude !== undefined && !isNaN(data.destLongitude)) {
    const destLonRef = data.destLongitude >= 0 ? 'E' : 'W';
    exifObj['GPS']![0x0015] = destLonRef;
    exifObj['GPS']![0x0016] = decimalToDMS(data.destLongitude);
  }

  // Data de Captura no EXIF
  if (data.captureDate) {
    exifObj['Exif']![0x9003] = data.captureDate; // DateTimeOriginal
    exifObj['Exif']![0x9004] = data.captureDate; // DateTimeDigitized
    exifObj['0th']![0x0132] = data.captureDate; // DateTime
  }
  
  // Converte EXIF em bytes
  const exifBytesStr = piexif.dump(exifObj);
  
  // Injeta EXIF na imagem via piexifjs
  const imageWithExifStr = piexif.insert(exifBytesStr, 'data:image/jpeg;base64,' + cleanBase64);
  const imageWithExifBase64 = imageWithExifStr.substring('data:image/jpeg;base64,'.length);
  
  // 3. Injeta IPTC e XMP manualmente manipulando os bytes
  const rawBytes = Uint8Array.from(atob(imageWithExifBase64), c => c.charCodeAt(0));
  
  // Cria os blocos binários de IPTC e XMP
  const xmpSegment = createXmpSegment(data);
  const iptcSegment = createIptcSegment(data);
  
  // Procura onde inserir (logo após o cabeçalho SOI 0xFFD8 e o primeiro bloco APP1 de EXIF se existir)
  let insertIndex = 2; // logo após SOI 0xFFD8 por padrão
  
  if (rawBytes[0] === 0xFF && rawBytes[1] === 0xD8) {
    let offset = 2;
    while (offset < rawBytes.length - 1) {
      if (rawBytes[offset] === 0xFF) {
        const marker = rawBytes[offset + 1];
        if (marker === 0xD9 || marker === 0xDA) {
          break;
        }
        
        const size = (rawBytes[offset + 2] << 8) + rawBytes[offset + 3];
        if (marker === 0xE1) {
          insertIndex = offset + 2 + size;
          break;
        }
        offset += 2 + size;
      } else {
        offset++;
      }
    }
  }
  
  // Monta a nova imagem juntando os segmentos
  const finalLength = rawBytes.length + xmpSegment.length + iptcSegment.length;
  const finalBytes = new Uint8Array(finalLength);
  
  finalBytes.set(rawBytes.subarray(0, insertIndex), 0);
  
  let currentOffset = insertIndex;
  finalBytes.set(xmpSegment, currentOffset);
  currentOffset += xmpSegment.length;
  
  finalBytes.set(iptcSegment, currentOffset);
  currentOffset += iptcSegment.length;
  
  finalBytes.set(rawBytes.subarray(insertIndex), currentOffset);
  
  let binaryString = '';
  const chunkSize = 8192;
  for (let i = 0; i < finalBytes.length; i += chunkSize) {
    binaryString += String.fromCharCode.apply(null, Array.from(finalBytes.subarray(i, i + chunkSize)));
  }
  
  return 'data:image/jpeg;base64,' + btoa(binaryString);
}
