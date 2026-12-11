import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private authService = inject(AuthService);
  private router = inject(Router);

  userId = '';
  senha = '';
  loading = signal(false);
  errorMessage = signal<string | null>(null);

  async onSubmit() {
    if (!this.userId.trim() || !this.senha.trim()) {
      this.errorMessage.set('Preencha o usuário e a senha.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      await this.authService.login(this.userId.trim(), this.senha.trim());
      this.router.navigate([this.authService.getDefaultRoute()]);
    } catch (err: unknown) {
      if (err instanceof HttpErrorResponse && err.status === 429) {
        this.errorMessage.set('Muitas tentativas de login. Aguarde um minuto e tente novamente.');
      } else if (err instanceof HttpErrorResponse && err.error?.message) {
        this.errorMessage.set(err.error.message);
      } else {
        this.errorMessage.set('Usuário ou senha inválidos, ou API indisponível.');
      }
    } finally {
      this.loading.set(false);
    }
  }
}
