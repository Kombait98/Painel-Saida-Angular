import { Routes } from '@angular/router';
import { authGuard, loginGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [loginGuard],
    loadComponent: () => import('./pages/login/login').then(m => m.Login)
  },
  {
    path: 'cadastro-usuario',
    canActivate: [authGuard],
    data: { roles: ['Administrador'] },
    loadComponent: () => import('./pages/cadastro-usuario/cadastro-usuario').then(m => m.CadastroUsuario)
  },
  {
    path: 'reset-senha',
    canActivate: [authGuard],
    data: { roles: ['Administrador'] },
    loadComponent: () => import('./pages/reset-senha/reset-senha').then(m => m.ResetSenha)
  },
  {
    path: 'gestao',
    canActivate: [authGuard],
    data: { roles: ['Administrador', 'Professor'] },
    loadComponent: () => import('./pages/gestao-escolar/gestao-escolar').then(m => m.GestaoEscolar)
  },
  {
    path: '',
    canActivate: [authGuard],
    data: { roles: ['Administrador', 'Porteiro', 'Professor'] },
    loadComponent: () => import('./pages/home/home').then(m => m.Home)
  },
  {
    path: 'portaria',
    canActivate: [authGuard],
    data: { roles: ['Administrador', 'Porteiro'] },
    loadComponent: () => import('./pages/portaria/portaria').then(m => m.Portaria)
  },
  {
    path: 'sala',
    canActivate: [authGuard],
    data: { roles: ['Administrador', 'Professor'] },
    loadComponent: () => import('./pages/sala/sala').then(m => m.Sala)
  },
  {
    path: 'historico-saidas',
    canActivate: [authGuard],
    data: { roles: ['Administrador'] },
    loadComponent: () => import('./pages/historico-saidas/historico-saidas').then(m => m.HistoricoSaidas)
  },
  { path: '**', redirectTo: 'login' }
];
