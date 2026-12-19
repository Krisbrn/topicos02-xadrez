import { Directive, input } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';
import { HlmCardConfig, injectHlmCardConfig } from './hlm-card.token';

@Directive({
  selector: '[hlmCard],hlm-card',
  exportAs: 'hlmCard',
  host: {
    'data-slot': 'card',
    '[attr.data-size]': 'size()'
  }
})
export class HlmCard {
  private readonly _defaultConfig = injectHlmCardConfig();
  public readonly size = input<HlmCardConfig['size']>(this._defaultConfig.size);

  constructor() {
    classes(() => 'spartan-card group/card flex flex-col');
  }
}

@Directive({
  selector: '[hlmCardHeader],hlm-card-header',
  exportAs: 'hlmCardHeader',
  host: { 'data-slot': 'card-header' }
})
export class HlmCardHeader {
  constructor() {
    classes(() => 'spartan-card-header');
  }
}

@Directive({
  selector: '[hlmCardTitle]',
  exportAs: 'hlmCardTitle',
  host: { 'data-slot': 'card-title' }
})
export class HlmCardTitle {
  constructor() {
    classes(() => 'spartan-card-title');
  }
}

@Directive({
  selector: '[hlmCardDescription]',
  exportAs: 'hlmCardDescription',
  host: { 'data-slot': 'card-description' }
})
export class HlmCardDescription {
  constructor() {
    classes(() => 'spartan-card-description');
  }
}

@Directive({
  selector: '[hlmCardContent]',
  exportAs: 'hlmCardContent',
  host: { 'data-slot': 'card-content' }
})
export class HlmCardContent {
  constructor() {
    classes(() => 'spartan-card-content');
  }
}

@Directive({
  selector: '[hlmCardFooter],hlm-card-footer',
  exportAs: 'hlmCardFooter',
  host: { 'data-slot': 'card-footer' }
})
export class HlmCardFooter {
  constructor() {
    classes(() => 'spartan-card-footer flex items-center');
  }
}

export const HlmCardImports = [
  HlmCard,
  HlmCardHeader,
  HlmCardTitle,
  HlmCardDescription,
  HlmCardContent,
  HlmCardFooter
] as const;
