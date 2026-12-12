import { environment } from '../../../environments/environment';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp'
];

export const ALLOWED_IMAGE_ACCEPT = ALLOWED_IMAGE_MIME_TYPES.join(',');

export function resolveImageUrl(
  imagemUrl?: string | null,
  cacheBuster?: number
): string | null {
  if (!imagemUrl || !imagemUrl.trim()) {
    return null;
  }

  const trimmed = imagemUrl.trim();
  let fullUrl: string;

  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
    fullUrl = trimmed;
  } else {
    const base = environment.apiUrl.replace(/\/$/, '');
    const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    fullUrl = `${base}${path}`;
  }

  if (cacheBuster && !fullUrl.startsWith('blob:') && !fullUrl.startsWith('data:')) {
    const hasVersionParam = /[?&]v=/.test(fullUrl);
    const paramName = hasVersionParam ? 'cb' : 'v';
    const separator = fullUrl.includes('?') ? '&' : '?';
    return `${fullUrl}${separator}${paramName}=${cacheBuster}`;
  }

  return fullUrl;
}

export function validateImageFile(file: File | null | undefined): string | null {
  if (!file) {
    return 'Selecione um arquivo de imagem.';
  }

  if (file.size <= 0) {
    return 'O arquivo selecionado está vazio.';
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'A imagem excede o limite máximo de 5 MB.';
  }

  const mime = (file.type || '').toLowerCase().trim();
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(mime)) {
    return 'Formato não suportado. Utilize arquivos JPEG, PNG ou WEBP.';
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
