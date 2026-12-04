import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';
import { authGuard, customerOnlyGuard, loginGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/home/home.component').then((m) => m.HomeComponent)
  },
  {
    path: 'pesquisa',
    loadComponent: () =>
      import('./features/pesquisa/pesquisa.component').then((m) => m.PesquisaComponent)
  },
  {
    path: 'temas/:slug',
    loadComponent: () =>
      import('./features/tema-vitrine/tema-vitrine.component').then((m) => m.TemaVitrineComponent)
  },
  {
    path: 'produtos/:id',
    loadComponent: () =>
      import('./features/produto/produto-detail/produto-detail.component').then(
        (m) => m.ProdutoDetailComponent
      )
  },
  {
    path: 'carrinho',
    canActivate: [customerOnlyGuard],
    loadComponent: () =>
      import('./features/carrinho/carrinho.component').then((m) => m.CarrinhoComponent)
  },
  {
    path: 'checkout',
    canActivate: [customerOnlyGuard],
    loadComponent: () =>
      import('./features/checkout/checkout.component').then((m) => m.CheckoutComponent)
  },
  {
    path: 'meus-pedidos',
    canActivate: [customerOnlyGuard],
    loadComponent: () =>
      import('./features/meus-pedidos/meus-pedidos-list/meus-pedidos-list.component').then(
        (m) => m.MeusPedidosListComponent
      )
  },
  {
    path: 'meus-pedidos/:id',
    canActivate: [customerOnlyGuard],
    loadComponent: () =>
      import('./features/meus-pedidos/meu-pedido-detail/meu-pedido-detail.component').then(
        (m) => m.MeuPedidoDetailComponent
      )
  },
  {
    path: 'lista-desejos',
    canActivate: [customerOnlyGuard],
    loadComponent: () =>
      import('./features/lista-desejos/lista-desejos.component').then(
        (m) => m.ListaDesejosComponent
      )
  },
  {
    path: 'minha-conta',
    canActivate: [customerOnlyGuard],
    loadComponent: () =>
      import('./features/minha-conta/minha-conta.component').then(
        (m) => m.MinhaContaComponent
      )
  },
  {
    path: 'login',
    canActivate: [loginGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'em-obras',
    redirectTo: '',
    pathMatch: 'full'
  },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard-admin.component').then(
            (m) => m.DashboardAdminComponent
          )
      },
      // A. Gestão de Pedidos e Simulação de Pagamentos
      {
        path: 'pedidos',
        loadComponent: () =>
          import('./features/pedido/pedido-list/pedido-list.component').then((m) => m.PedidoListComponent)
      },
      {
        path: 'pedidos/:id',
        loadComponent: () =>
          import('./features/pedido/pedido-detail/pedido-detail.component').then((m) => m.PedidoDetailComponent)
      },
      {
        path: 'pagamentos',
        loadComponent: () =>
          import('./features/pagamento/pagamento-list/pagamento-list.component').then((m) => m.PagamentoListComponent)
      },
      {
        path: 'avaliacoes',
        loadComponent: () =>
          import('./features/avaliacoes/admin/avaliacao-admin-list.component').then(
            (m) => m.AvaliacaoAdminListComponent
          )
      },

      // B. Gestão de Usuários
      {
        path: 'usuarios',
        loadComponent: () =>
          import('./features/usuario/usuario-list/usuario-list.component').then((m) => m.UsuarioListComponent)
      },

      // C. Gestão de Cupons
      {
        path: 'cupom',
        loadComponent: () =>
          import('./features/cupom/cupom-list/cupom-list.component').then((m) => m.CupomListComponent)
      },
      {
        path: 'cupom/novo',
        loadComponent: () =>
          import('./features/cupom/cupom-form/cupom-form.component').then((m) => m.CupomFormComponent)
      },
      {
        path: 'cupom/editar/:id',
        loadComponent: () =>
          import('./features/cupom/cupom-form/cupom-form.component').then((m) => m.CupomFormComponent)
      },

      // D. Catálogo: Temas, Fabricantes e Materiais
      {
        path: 'tema',
        loadComponent: () =>
          import('./features/tema/tema-list/tema-list.component').then((m) => m.TemaListComponent)
      },
      {
        path: 'tema/novo',
        loadComponent: () =>
          import('./features/tema/tema-form/tema-form.component').then((m) => m.TemaFormComponent)
      },
      {
        path: 'tema/editar/:id',
        loadComponent: () =>
          import('./features/tema/tema-form/tema-form.component').then((m) => m.TemaFormComponent)
      },
      {
        path: 'fabricante',
        loadComponent: () =>
          import('./features/fabricante/fabricante-list/fabricante-list.component').then((m) => m.FabricanteListComponent)
      },
      {
        path: 'fabricante/novo',
        loadComponent: () =>
          import('./features/fabricante/fabricante-form/fabricante-form.component').then((m) => m.FabricanteFormComponent)
      },
      {
        path: 'fabricante/editar/:id',
        loadComponent: () =>
          import('./features/fabricante/fabricante-form/fabricante-form.component').then((m) => m.FabricanteFormComponent)
      },
      {
        path: 'material',
        loadComponent: () =>
          import('./features/material/material-list/material-list.component').then((m) => m.MaterialListComponent)
      },
      {
        path: 'material/novo',
        loadComponent: () =>
          import('./features/material/material-form/material-form.component').then((m) => m.MaterialFormComponent)
      },
      {
        path: 'material/editar/:id',
        loadComponent: () =>
          import('./features/material/material-form/material-form.component').then((m) => m.MaterialFormComponent)
      },

      // E. Catálogo: Peças Avulsas
      {
        path: 'peca',
        loadComponent: () =>
          import('./features/peca/peca-list/peca-list.component').then((m) => m.PecaListComponent)
      },
      {
        path: 'peca/novo',
        loadComponent: () =>
          import('./features/peca/peca-form/peca-form.component').then((m) => m.PecaFormComponent)
      },
      {
        path: 'peca/editar/:id',
        loadComponent: () =>
          import('./features/peca/peca-form/peca-form.component').then((m) => m.PecaFormComponent)
      },

      // F. Catálogo: Kits de Peças
      {
        path: 'kit-peca',
        loadComponent: () =>
          import('./features/kit-peca/kit-peca-list/kit-peca-list.component').then((m) => m.KitPecaListComponent)
      },
      {
        path: 'kit-peca/novo',
        loadComponent: () =>
          import('./features/kit-peca/kit-peca-form/kit-peca-form.component').then((m) => m.KitPecaFormComponent)
      },
      {
        path: 'kit-peca/editar/:id',
        loadComponent: () =>
          import('./features/kit-peca/kit-peca-form/kit-peca-form.component').then((m) => m.KitPecaFormComponent)
      },

      // G. Catálogo: Tabuleiros
      {
        path: 'tabuleiro',
        loadComponent: () =>
          import('./features/tabuleiro/tabuleiro-list/tabuleiro-list.component').then((m) => m.TabuleiroListComponent)
      },
      {
        path: 'tabuleiro/novo',
        loadComponent: () =>
          import('./features/tabuleiro/tabuleiro-form/tabuleiro-form.component').then((m) => m.TabuleiroFormComponent)
      },
      {
        path: 'tabuleiro/editar/:id',
        loadComponent: () =>
          import('./features/tabuleiro/tabuleiro-form/tabuleiro-form.component').then((m) => m.TabuleiroFormComponent)
      },

      // H. Catálogo: Relógios (Polimórfico)
      {
        path: 'relogio',
        loadComponent: () =>
          import('./features/relogio/relogio-list/relogio-list.component').then((m) => m.RelogioListComponent)
      },
      {
        path: 'relogio/novo',
        loadComponent: () =>
          import('./features/relogio/relogio-form/relogio-form.component').then((m) => m.RelogioFormComponent)
      },
      {
        path: 'relogio/editar/:id',
        loadComponent: () =>
          import('./features/relogio/relogio-form/relogio-form.component').then((m) => m.RelogioFormComponent)
      },

      // I. Catálogo: Jogo de Xadrez Completo
      {
        path: 'jogo-xadrez',
        loadComponent: () =>
          import('./features/jogo-xadrez/jogo-xadrez-list/jogo-xadrez-list.component').then((m) => m.JogoXadrezListComponent)
      },
      {
        path: 'jogo-xadrez/novo',
        loadComponent: () =>
          import('./features/jogo-xadrez/jogo-xadrez-form/jogo-xadrez-form.component').then((m) => m.JogoXadrezFormComponent)
      },
      {
        path: 'jogo-xadrez/editar/:id',
        loadComponent: () =>
          import('./features/jogo-xadrez/jogo-xadrez-form/jogo-xadrez-form.component').then((m) => m.JogoXadrezFormComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
