import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  validateImageFile
} from './image-url.utils';

export const PRODUCT_CARD_ASPECT_RATIO = 16 / 10;
export const DEFAULT_EXPORT_WIDTH = 1280;
export const DEFAULT_EXPORT_HEIGHT = 800;
export const MIN_CROP_ZOOM = 1;
export const MAX_CROP_ZOOM = 3;

export interface ImageCropState {
  /** Posição horizontal normalizada (0 = esquerda, 0.5 = centro, 1 = direita). */
  focalX: number;
  /** Posição vertical normalizada (0 = topo, 0.5 = centro, 1 = base). */
  focalY: number;
  /** Fator de zoom sobre o encaixe cover (1 a 3). */
  zoom: number;
}

export interface ImageNaturalDimensions {
  width: number;
  height: number;
}

export interface SourceCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  maxOffsetX: number;
  maxOffsetY: number;
}

export interface CropCssPosition {
  widthPct: number;
  heightPct: number;
  leftPct: number;
  topPct: number;
  canPanX: boolean;
  canPanY: boolean;
}

export interface JogoImagePreviewState {
  imageUrl: string | null;
  naturalDimensions: ImageNaturalDimensions | null;
  cropState: ImageCropState;
  markedForRemoval: boolean;
}

export interface RenderCroppedImageOptions {
  fileName?: string;
  mimeType?: string;
  aspectRatio?: number;
  maxWidth?: number;
  quality?: number;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

export function createDefaultCropState(): ImageCropState {
  return {
    focalX: 0.5,
    focalY: 0.5,
    zoom: MIN_CROP_ZOOM
  };
}

export function normalizeCropState(crop: ImageCropState): ImageCropState {
  return {
    focalX: clamp(crop.focalX, 0, 1),
    focalY: clamp(crop.focalY, 0, 1),
    zoom: clamp(crop.zoom, MIN_CROP_ZOOM, MAX_CROP_ZOOM)
  };
}

export function isDefaultCropState(crop: ImageCropState, epsilon = 0.001): boolean {
  return (
    Math.abs(crop.focalX - 0.5) <= epsilon &&
    Math.abs(crop.focalY - 0.5) <= epsilon &&
    Math.abs(crop.zoom - MIN_CROP_ZOOM) <= epsilon
  );
}

export function calculateSourceCropRect(
  natural: ImageNaturalDimensions,
  crop: ImageCropState,
  aspectRatio = PRODUCT_CARD_ASPECT_RATIO
): SourceCropRect {
  const safeCrop = normalizeCropState(crop);
  const safeWidth = Math.max(1, natural.width);
  const safeHeight = Math.max(1, natural.height);
  const safeAspect = aspectRatio > 0 ? aspectRatio : PRODUCT_CARD_ASPECT_RATIO;
  const naturalAspect = safeWidth / safeHeight;

  let baseWidth: number;
  let baseHeight: number;

  if (naturalAspect >= safeAspect) {
    baseHeight = safeHeight;
    baseWidth = safeHeight * safeAspect;
  } else {
    baseWidth = safeWidth;
    baseHeight = safeWidth / safeAspect;
  }

  const sw = Math.min(safeWidth, baseWidth / safeCrop.zoom);
  const sh = Math.min(safeHeight, baseHeight / safeCrop.zoom);

  const maxOffsetX = Math.max(0, safeWidth - sw);
  const maxOffsetY = Math.max(0, safeHeight - sh);

  const sx = safeCrop.focalX * maxOffsetX;
  const sy = safeCrop.focalY * maxOffsetY;

  return {
    sx,
    sy,
    sw,
    sh,
    maxOffsetX,
    maxOffsetY
  };
}

export function calculateCropCssPosition(
  natural: ImageNaturalDimensions,
  crop: ImageCropState,
  aspectRatio = PRODUCT_CARD_ASPECT_RATIO
): CropCssPosition {
  const rect = calculateSourceCropRect(natural, crop, aspectRatio);
  const safeWidth = Math.max(1, natural.width);
  const safeHeight = Math.max(1, natural.height);

  return {
    widthPct: (safeWidth / rect.sw) * 100,
    heightPct: (safeHeight / rect.sh) * 100,
    leftPct: -(rect.sx / rect.sw) * 100,
    topPct: -(rect.sy / rect.sh) * 100,
    canPanX: rect.maxOffsetX > 0.5,
    canPanY: rect.maxOffsetY > 0.5
  };
}

export function applyDragDelta(
  natural: ImageNaturalDimensions,
  crop: ImageCropState,
  deltaX: number,
  deltaY: number,
  viewportWidth: number,
  viewportHeight: number,
  aspectRatio = PRODUCT_CARD_ASPECT_RATIO
): ImageCropState {
  const safeCrop = normalizeCropState(crop);
  if (viewportWidth <= 0 || viewportHeight <= 0) {
    return safeCrop;
  }

  const rect = calculateSourceCropRect(natural, safeCrop, aspectRatio);
  const scaleX = viewportWidth / rect.sw;
  const scaleY = viewportHeight / rect.sh;

  const nextFocalX =
    rect.maxOffsetX > 0.5
      ? clamp(safeCrop.focalX - deltaX / (scaleX * rect.maxOffsetX), 0, 1)
      : safeCrop.focalX;

  const nextFocalY =
    rect.maxOffsetY > 0.5
      ? clamp(safeCrop.focalY - deltaY / (scaleY * rect.maxOffsetY), 0, 1)
      : safeCrop.focalY;

  return {
    focalX: nextFocalX,
    focalY: nextFocalY,
    zoom: safeCrop.zoom
  };
}

function resolveMimeType(mimeType?: string): string {
  const normalized = (mimeType || '').toLowerCase().trim();
  if (ALLOWED_IMAGE_MIME_TYPES.includes(normalized)) {
    return normalized;
  }
  return 'image/webp';
}

function extensionForMime(mimeType: string): string {
  switch (mimeType) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
    default:
      return 'webp';
  }
}

function normalizeFileName(fileName: string | undefined, mimeType: string): string {
  const ext = extensionForMime(mimeType);
  const base = (fileName || 'jogo-xadrez')
    .replace(/\.[^/.]+$/, '')
    .trim();
  const safeBase = base || 'jogo-xadrez';
  return `${safeBase}.${ext}`;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Não foi possível gerar a imagem recortada.'));
        }
      },
      mimeType,
      quality
    );
  });
}

export async function renderCroppedImageFile(
  imageElement: HTMLImageElement,
  crop: ImageCropState,
  options: RenderCroppedImageOptions = {}
): Promise<File> {
  const naturalWidth = imageElement.naturalWidth;
  const naturalHeight = imageElement.naturalHeight;

  if (!naturalWidth || !naturalHeight) {
    throw new Error('A imagem ainda não terminou de carregar para recorte.');
  }

  const aspectRatio = options.aspectRatio ?? PRODUCT_CARD_ASPECT_RATIO;
  const maxWidth = options.maxWidth ?? DEFAULT_EXPORT_WIDTH;
  const quality = options.quality ?? 0.9;

  const rect = calculateSourceCropRect(
    { width: naturalWidth, height: naturalHeight },
    crop,
    aspectRatio
  );

  const targetWidth = Math.min(maxWidth, Math.max(1, Math.round(rect.sw)));
  const targetHeight = Math.max(1, Math.round(targetWidth / aspectRatio));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto Canvas 2D indisponível neste navegador.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  let outputMime = resolveMimeType(options.mimeType);

  if (outputMime === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  ctx.drawImage(
    imageElement,
    rect.sx,
    rect.sy,
    rect.sw,
    rect.sh,
    0,
    0,
    targetWidth,
    targetHeight
  );

  let blob = await canvasToBlob(
    canvas,
    outputMime,
    outputMime === 'image/png' ? undefined : quality
  );

  if (blob.size > MAX_IMAGE_SIZE_BYTES && outputMime === 'image/png') {
    outputMime = 'image/webp';
    blob = await canvasToBlob(canvas, outputMime, quality);
  }

  if (blob.size > MAX_IMAGE_SIZE_BYTES && outputMime !== 'image/jpeg') {
    outputMime = 'image/jpeg';
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.globalCompositeOperation = 'source-over';
    blob = await canvasToBlob(canvas, outputMime, 0.85);
  }

  const file = new File([blob], normalizeFileName(options.fileName, outputMime), {
    type: outputMime
  });

  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  return file;
}
