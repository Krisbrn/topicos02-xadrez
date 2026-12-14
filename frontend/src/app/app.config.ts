import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners
} from '@angular/core';
import { Location } from '@angular/common';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DEFAULT_OPTIONS } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';
import { CarrinhoService } from './core/services/carrinho.service';
import { ListaDesejosService } from './core/services/lista-desejos.service';
import { PendingActionService } from './core/services/pending-action.service';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';

export async function initializeAppSession(): Promise<void> {
  const authService = inject(AuthService);
  const carrinhoService = inject(CarrinhoService);
  const listaDesejosService = inject(ListaDesejosService);
  const pendingActionService = inject(PendingActionService);
  const location = inject(Location);

  const authenticated = await authService.init();
  if (!authenticated || authService.isAdmin()) {
    pendingActionService.clear();
    carrinhoService.limparEstadoLocal();
    listaDesejosService.limparEstadoLocal();
    return;
  }

  const pendingAction = pendingActionService.consume();
  if (pendingAction?.type === 'ADD_TO_CART') {
    const [added] = await Promise.all([
      firstValueFrom(
        carrinhoService.adicionarItem(pendingAction.jogoId, pendingAction.quantidade, false)
      ),
      listaDesejosService.carregarLista()
    ]);

    if (added) {
      location.replaceState('/carrinho');
    } else {
      await carrinhoService.carregarCarrinho();
    }
    return;
  }

  if (pendingAction?.type === 'BUY_NOW') {
    const [added] = await Promise.all([
      firstValueFrom(
        carrinhoService.adicionarItem(pendingAction.jogoId, pendingAction.quantidade, false)
      ),
      listaDesejosService.carregarLista()
    ]);

    if (added) {
      location.replaceState('/checkout');
    } else {
      await carrinhoService.carregarCarrinho();
    }
    return;
  }

  if (pendingAction?.type === 'ADD_TO_WISHLIST') {
    const [added] = await Promise.all([
      firstValueFrom(listaDesejosService.adicionar(pendingAction.jogoId, false)),
      carrinhoService.carregarCarrinho()
    ]);

    if (added) {
      location.replaceState('/lista-desejos');
    } else {
      await listaDesejosService.carregarLista();
    }
    return;
  }

  await Promise.all([
    carrinhoService.carregarCarrinho(),
    listaDesejosService.carregarLista()
  ]);
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAppInitializer(initializeAppSession),
    provideRouter(routes),
    provideHttpClient(
      withFetch(),
      withInterceptors([authInterceptor, loadingInterceptor, errorInterceptor])
    ),
    provideNativeDateAdapter(),
    provideAnimationsAsync(),
    {
      provide: MAT_DIALOG_DEFAULT_OPTIONS,
      useValue: { maxWidth: '95vw', maxHeight: '90vh' }
    }
  ]
};
