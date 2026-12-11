import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  AuthUser,
  RegistrarUsuarioPayload,
  ResetSenhaPayload,
  TipoPessoaItem,
  UsuarioResumo
} from '../models/types';
import { environment } from '../../environments/environment';

export type UserRole = 'Administrador' | 'Porteiro' | 'Professor';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = `${environment.apiUrl}/auth`;
  private storageKey = 'painel_saida_user';

  public currentUser = signal<AuthUser | null>(this.loadStoredUser());

  private loadStoredUser(): AuthUser | null {
    try {
      const raw = sessionStorage.getItem(this.storageKey);
      if (!raw) return null;
      const parsed: AuthUser = JSON.parse(raw);
      if (!parsed?.token || this.isTokenExpired(parsed.token)) {
        sessionStorage.removeItem(this.storageKey);
        return null;
      }
      return parsed;
    } catch {
      sessionStorage.removeItem(this.storageKey);
      return null;
    }
  }

  getToken(): string | null {
    const user = this.currentUser();
    if (!user?.token) return null;
    if (this.isTokenExpired(user.token)) {
      this.clearSession();
      return null;
    }
    return user.token;
  }

  isTokenExpired(token: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return true;
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payload = JSON.parse(atob(padded));
      if (!payload?.exp) return true;
      return payload.exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  getUserRole(user: AuthUser | null = this.currentUser()): UserRole | null {
    if (!user) return null;
    if (user.tipoPessoaId === 5 || user.tipoPessoaNome?.toLowerCase() === 'administrador') {
      return 'Administrador';
    }
    if (user.tipoPessoaId === 4 || user.tipoPessoaNome?.toLowerCase() === 'porteiro') {
      return 'Porteiro';
    }
    if (user.tipoPessoaId === 3 || user.tipoPessoaNome?.toLowerCase() === 'professor') {
      return 'Professor';
    }
    return null;
  }

  hasRole(allowedRoles: UserRole[]): boolean {
    if (!this.isAuthenticated()) return false;
    const role = this.getUserRole();
    return role !== null && allowedRoles.includes(role);
  }

  getDefaultRoute(): string {
    const role = this.getUserRole();
    switch (role) {
      case 'Porteiro':
        return '/portaria';
      case 'Professor':
        return '/sala';
      case 'Administrador':
        return '/portaria';
      default:
        return '/login';
    }
  }

  async login(userId: string, senha: string): Promise<AuthUser> {
    const user = await firstValueFrom(
      this.http.post<AuthUser>(`${this.apiUrl}/login`, { userId, senha })
    );
    if (!user?.token) {
      throw new Error('Token de autenticação não retornado pela API.');
    }
    this.currentUser.set(user);
    sessionStorage.setItem(this.storageKey, JSON.stringify(user));
    return user;
  }

  async registrarUsuario(payload: RegistrarUsuarioPayload): Promise<AuthUser> {
    return firstValueFrom(
      this.http.post<AuthUser>(`${this.apiUrl}/registrar`, payload)
    );
  }

  async atualizarUsuario(id: number, payload: RegistrarUsuarioPayload): Promise<AuthUser> {
    return firstValueFrom(
      this.http.put<AuthUser>(`${this.apiUrl}/usuarios/${id}`, payload)
    );
  }

  async resetSenha(payload: ResetSenhaPayload): Promise<{ message: string }> {
    return firstValueFrom(
      this.http.post<{ message: string }>(`${this.apiUrl}/reset-senha`, payload)
    );
  }

  async getTiposPessoa(): Promise<TipoPessoaItem[]> {
    return firstValueFrom(
      this.http.get<TipoPessoaItem[]>(`${this.apiUrl}/tipos-pessoa`)
    );
  }

  async getUsuarios(): Promise<UsuarioResumo[]> {
    return firstValueFrom(
      this.http.get<UsuarioResumo[]>(`${this.apiUrl}/usuarios`)
    );
  }

  clearSession() {
    this.currentUser.set(null);
    sessionStorage.removeItem(this.storageKey);
  }

  logout() {
    this.clearSession();
    this.router.navigate(['/login']);
  }
}
