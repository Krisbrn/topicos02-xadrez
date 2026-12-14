import { describe, expect, it } from 'vitest';
import {
  PRODUCT_CARD_ASPECT_RATIO,
  applyDragDelta,
  calculateCropCssPosition,
  calculateSourceCropRect,
  createDefaultCropState,
  isDefaultCropState,
  normalizeCropState
} from './image-crop.utils';

describe('image-crop.utils', () => {
  it('deve calcular recorte centralizado 16:10 para imagem paisagem (1920x1080)', () => {
    const rect = calculateSourceCropRect(
      { width: 1920, height: 1080 },
      createDefaultCropState(),
      PRODUCT_CARD_ASPECT_RATIO
    );

    expect(rect.sh).toBeCloseTo(1080, 4);
    expect(rect.sw).toBeCloseTo(1728, 4);
    expect(rect.maxOffsetX).toBeCloseTo(192, 4);
    expect(rect.maxOffsetY).toBeCloseTo(0, 4);
    expect(rect.sx).toBeCloseTo(96, 4);
    expect(rect.sy).toBeCloseTo(0, 4);
  });

  it('deve calcular recorte no topo e na base para imagem retrato (1000x1500)', () => {
    const topRect = calculateSourceCropRect(
      { width: 1000, height: 1500 },
      { focalX: 0.5, focalY: 0, zoom: 1 }
    );
    expect(topRect.sw).toBeCloseTo(1000, 4);
    expect(topRect.sh).toBeCloseTo(625, 4);
    expect(topRect.sy).toBeCloseTo(0, 4);

    const bottomRect = calculateSourceCropRect(
      { width: 1000, height: 1500 },
      { focalX: 0.5, focalY: 1, zoom: 1 }
    );
    expect(bottomRect.sy).toBeCloseTo(875, 4);
  });

  it('deve reduzir a área recortada proporcionalmente ao zoom e liberar deslocamento nos dois eixos', () => {
    const rect = calculateSourceCropRect(
      { width: 1600, height: 1000 },
      { focalX: 1, focalY: 1, zoom: 2 }
    );

    expect(rect.sw).toBeCloseTo(800, 4);
    expect(rect.sh).toBeCloseTo(500, 4);
    expect(rect.sx).toBeCloseTo(800, 4);
    expect(rect.sy).toBeCloseTo(500, 4);
  });

  it('deve gerar estilo CSS 1:1 com o recorte de origem', () => {
    const css = calculateCropCssPosition(
      { width: 1600, height: 1000 },
      { focalX: 0.5, focalY: 0.5, zoom: 2 }
    );

    expect(css.widthPct).toBeCloseTo(200, 4);
    expect(css.heightPct).toBeCloseTo(200, 4);
    expect(css.leftPct).toBeCloseTo(-50, 4);
    expect(css.topPct).toBeCloseTo(-50, 4);
    expect(css.canPanX).toBe(true);
    expect(css.canPanY).toBe(true);
  });

  it('deve atualizar focalX e focalY corretamente ao arrastar e limitar entre 0 e 1', () => {
    const initial = { focalX: 0.5, focalY: 0.5, zoom: 2 };
    // Imagem 1600x1000 com zoom 2 => sw=800, sh=500, maxOffsetX=800, maxOffsetY=500
    // Viewport 400x250 => scale = 0.5 => mover 200px para a direita desloca sx em -400 => focalX 0.5 -> 0
    const moved = applyDragDelta(
      { width: 1600, height: 1000 },
      initial,
      200,
      -125,
      400,
      250
    );

    expect(moved.focalX).toBeCloseTo(0, 4);
    expect(moved.focalY).toBeCloseTo(1, 4);

    // Clamp além dos limites
    const clamped = applyDragDelta(
      { width: 1600, height: 1000 },
      initial,
      9999,
      -9999,
      400,
      250
    );
    expect(clamped.focalX).toBe(0);
    expect(clamped.focalY).toBe(1);
  });

  it('deve normalizar valores fora da faixa permitida e identificar estado padrão', () => {
    expect(normalizeCropState({ focalX: -2, focalY: 3, zoom: 9 })).toEqual({
      focalX: 0,
      focalY: 1,
      zoom: 3
    });
    expect(isDefaultCropState(createDefaultCropState())).toBe(true);
    expect(isDefaultCropState({ focalX: 0.2, focalY: 0.5, zoom: 1 })).toBe(false);
  });
});
