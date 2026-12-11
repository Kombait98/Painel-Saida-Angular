import { Component, computed, effect, inject, signal } from '@angular/core';
import { StudentService } from '../../services/student';
import { AuthService } from '../../services/auth';
import { CommonModule } from '@angular/common';
import { TimeAgoPipe } from '../../pipes/time-ago.pipe';
import { Student } from '../../models/types';

@Component({
  selector: 'app-sala',
  standalone: true,
  imports: [CommonModule, TimeAgoPipe],
  templateUrl: './sala.html',
  styleUrl: './sala.css'
})
export class Sala {
  studentService = inject(StudentService);
  authService = inject(AuthService);

  classes = this.studentService.classes;
  selectedClassId = signal<string | null>(null);

  constructor() {
    // Se o professor logado tiver uma turma vinculada no banco, seleciona automaticamente
    effect(() => {
      const user = this.authService.currentUser();
      if (user?.turmaId && !this.selectedClassId()) {
        this.selectedClassId.set(user.turmaId.toString());
      }
    });
  }

  students = computed(() => {
    const classId = this.selectedClassId();
    if (!classId) return [];
    return this.studentService.students().filter(s => s.classId === classId && s.status !== 'ENTREGUE');
  });

  selectClass(classId: string) {
    this.selectedClassId.set(classId);
  }

  getResponsavelDisplay(student: Student): string | null {
    // Se existe uma solicitação ativa sem ResponsavelPessoaId, a portaria selecionou "Outro"
    if (student.solicitacaoSaidaId && !student.responsavelSolicitacaoId) {
      if (student.observacaoSolicitacao) {
        const comentario = student.observacaoSolicitacao
          .replace(/^Porteiro chamou o aluno — Outro responsável:\s*/i, '')
          .replace(/^Entregue na portaria — Outro responsável:\s*/i, '')
          .trim();
        return `Outro (${comentario})`;
      }
      return 'Outro';
    }
    return student.nomeResponsavel ?? null;
  }

  updateStatus(studentId: string, newStatus: 'SE_ARRUMANDO' | 'A_CAMINHO') {
    const obs = newStatus === 'SE_ARRUMANDO'
      ? 'Professor informou que o aluno está se arrumando'
      : 'Professor liberou o aluno para a portaria';
    this.studentService.updateStudentStatus(studentId, newStatus, obs);
  }
}
