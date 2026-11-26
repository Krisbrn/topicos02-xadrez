export interface AuthUser {
  id?: string;
  username?: string;
  email?: string;
  nome?: string;
  roles: string[];
}

export interface AuthSessionResponse {
  authenticated: boolean;
  user: AuthUser | null;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: AuthUser | null;
}
