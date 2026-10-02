import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'jogos',
    pathMatch: 'full'
  },
  {
    path: 'jogos',
    loadComponent: () =>
      import('./features/jogo-xadrez/jogo-xadrez-list/jogo-xadrez-list.component').then(
        (m) => m.JogoXadrezListComponent
      )
  },
  {
    path: 'jogos/novo',
    loadComponent: () =>
      import('./features/jogo-xadrez/jogo-xadrez-form/jogo-xadrez-form.component').then(
        (m) => m.JogoXadrezFormComponent
      )
  },
  {
    path: 'jogos/editar/:id',
    loadComponent: () =>
      import('./features/jogo-xadrez/jogo-xadrez-form/jogo-xadrez-form.component').then(
        (m) => m.JogoXadrezFormComponent
      )
  },
  {
    path: 'kits',
    loadComponent: () =>
      import('./features/kit-peca/kit-peca-list/kit-peca-list.component').then(
        (m) => m.KitPecaListComponent
      )
  },
  {
    path: 'kits/novo',
    loadComponent: () =>
      import('./features/kit-peca/kit-peca-form/kit-peca-form.component').then(
        (m) => m.KitPecaFormComponent
      )
  },
  {
    path: 'kits/editar/:id',
    loadComponent: () =>
      import('./features/kit-peca/kit-peca-form/kit-peca-form.component').then(
        (m) => m.KitPecaFormComponent
      )
  },
  {
    path: 'clientes',
    loadComponent: () =>
      import('./features/cliente/cliente-list/cliente-list.component').then(
        (m) => m.ClienteListComponent
      )
  },
  {
    path: 'clientes/novo',
    loadComponent: () =>
      import('./features/cliente/cliente-form/cliente-form.component').then(
        (m) => m.ClienteFormComponent
      )
  },
  {
    path: 'clientes/editar/:id',
    loadComponent: () =>
      import('./features/cliente/cliente-form/cliente-form.component').then(
        (m) => m.ClienteFormComponent
      )
  },
  {
    path: '**',
    redirectTo: 'jogos'
  }
];
