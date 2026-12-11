import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DEFAULT_OPTIONS } from '@angular/material/dialog';

import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';
import { CarrinhoService } from './core/services/carrinho.service';
import { ListaDesejosService } from './core/services/lista-desejos.service';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAppInitializer(async () => {
      const authService = inject(AuthService);
      const carrinhoService = inject(CarrinhoService);
      const listaDesejosService = inject(ListaDesejosService);
      const authenticated = await authService.init();
      if (authenticated && !authService.isAdmin()) {
        await Promise.all([
          carrinhoService.carregarCarrinho(),
          listaDesejosService.carregarLista()
        ]);
      } else {
        carrinhoService.limparEstadoLocal();
        listaDesejosService.limparEstadoLocal();
      }
    }),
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
