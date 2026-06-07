declare module 'piexifjs' {
  export interface ExifDict {
    '0th'?: Record<number, any>;
    'Exif'?: Record<number, any>;
    'GPS'?: Record<number, any>;
    'Interop'?: Record<number, any>;
    '1st'?: Record<number, any>;
    'thumbnail'?: string | null;
  }

  export function load(data: string): ExifDict;
  export function dump(exifObj: ExifDict): string;
  export function insert(exifObjDumped: string, jpegData: string): string;
  export function remove(jpegData: string): string;

  export const ImageIFD: Record<string, number>;
  export const ExifIFD: Record<string, number>;
  export const GPSIFD: Record<string, number>;
}
