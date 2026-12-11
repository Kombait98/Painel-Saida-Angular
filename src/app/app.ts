import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth';

interface NavItem {
  label: string;
  route: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  title = 'painel-saida';
  authService = inject(AuthService);
  currentUser = this.authService.currentUser;

  navItems = computed<NavItem[]>(() => {
    const user = this.currentUser();
    if (!user || !this.authService.isAuthenticated()) {
      return [];
    }

    const role = this.authService.getUserRole(user);

    if (role === 'Porteiro') {
      return [
        { label: 'Portaria', route: '/portaria' }
      ];
    }

    if (role === 'Professor') {
      return [
        { label: 'Sala', route: '/sala' },
        { label: 'Alunos & Turmas', route: '/gestao' }
      ];
    }

    if (role === 'Administrador') {
      return [
        { label: 'Portaria', route: '/portaria' },
        { label: 'Sala', route: '/sala' },
        { label: 'Alunos & Turmas', route: '/gestao' },
        { label: 'Histórico', route: '/historico-saidas' },
        { label: 'Novo Usuário', route: '/cadastro-usuario' },
        { label: 'Reset Senha', route: '/reset-senha' }
      ];
    }

    return [];
  });

  logout() {
    this.authService.logout();
  }
}
