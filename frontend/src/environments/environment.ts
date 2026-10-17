export const environment = {
  production: false,
  // Prefixo /api redirecionado pelo proxy do Angular (proxy.conf.json) para http://localhost:8080
  apiUrl: '/api',
  keycloak: {
    url: 'http://localhost:8180',
    realm: 'xadrez-e-comerce',
    clientId: 'frontend-spa'
  }
};
