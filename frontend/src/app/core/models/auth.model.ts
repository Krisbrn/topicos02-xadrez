export interface KeycloakUser {
  id?: string;
  username?: string;
  email?: string;
  nome?: string;
  roles: string[];
}

export interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  user: KeycloakUser | null;
}

