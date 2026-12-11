import { Component, computed, inject, signal } from '@angular/core';
import { StudentService } from '../../services/student';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TimeAgoPipe } from '../../pipes/time-ago.pipe';
import { HistoricoItem, Student } from '../../models/types';

export type ResponsavelSelecao = number | 'OUTRO' | null;

@Component({
  selector: 'app-portaria',
  standalone: true,
  imports: [CommonModule, FormsModule, TimeAgoPipe],
  templateUrl: './portaria.html',
  styleUrl: './portaria.css'
})
export class Portaria {
  studentService = inject(StudentService);

  classes = this.studentService.classes;
  selectedClassId = signal<string | null>(null);
  filtroEntregues = signal<'TODAS' | 'TURMA'>('TODAS');

  // Guarda o ResponsavelPessoaId selecionado (ou 'OUTRO') na Portaria por alunoId
  selectedResponsavelPorAluno: Record<string, ResponsavelSelecao> = {};
  // Comentário obrigatório quando 'OUTRO' é selecionado
  outroComentarioPorAluno: Record<string, string> = {};
  // Mensagem de validação inline por alunoId
  erroPorAluno: Record<string, string> = {};

  historicoModalStudent = signal<Student | null>(null);
  historicoItems = signal<HistoricoItem[]>([]);

  students = computed(() => {
    const classId = this.selectedClassId();
    if (!classId) return [];
    return this.studentService.students().filter(s => s.classId === classId && s.status !== 'ENTREGUE');
  });

  deliveredStudents = computed(() => {
    const classId = this.selectedClassId();
    const filtro = this.filtroEntregues();
    return this.studentService
      .students()
      .filter(s => {
        if (s.status !== 'ENTREGUE') return false;
        if (filtro === 'TURMA' && classId) {
          return s.classId === classId;
        }
        return true;
      })
      .sort((a, b) => b.lastUpdatedAt - a.lastUpdatedAt);
  });

  selectClass(classId: string) {
    this.selectedClassId.set(classId);
  }

  getResponsavelSelecionado(student: Student): ResponsavelSelecao {
    if (this.selectedResponsavelPorAluno[student.id] !== undefined) {
      return this.selectedResponsavelPorAluno[student.id];
    }
    if (student.solicitacaoSaidaId && !student.responsavelSolicitacaoId) {
      return 'OUTRO';
    }
    if (student.responsavelSolicitacaoId) {
      return student.responsavelSolicitacaoId;
    }
    const principal =
      student.responsaveis?.find(r => r.podeRetirar && r.responsavelPrincipal) ??
      student.responsaveis?.find(r => r.podeRetirar);
    return principal ? principal.responsavelPessoaId : 'OUTRO';
  }

  setResponsavelSelecionado(studentId: string, selecao: ResponsavelSelecao) {
    this.selectedResponsavelPorAluno[studentId] = selecao;
    delete this.erroPorAluno[studentId];
  }

  isOutroSelecionado(student: Student): boolean {
    return this.getResponsavelSelecionado(student) === 'OUTRO';
  }

  getOutroComentario(student: Student): string {
    if (this.outroComentarioPorAluno[student.id] !== undefined) {
      return this.outroComentarioPorAluno[student.id];
    }
    if (student.solicitacaoSaidaId && !student.responsavelSolicitacaoId && student.observacaoSolicitacao) {
      return student.observacaoSolicitacao
        .replace(/^Porteiro chamou o aluno — Outro responsável:\s*/i, '')
        .replace(/^Entregue na portaria — Outro responsável:\s*/i, '')
        .trim();
    }
    return '';
  }

  setOutroComentario(studentId: string, comentario: string) {
    this.outroComentarioPorAluno[studentId] = comentario;
    if (comentario.trim()) {
      delete this.erroPorAluno[studentId];
    }
  }

  callStudent(studentOrId: Student | string) {
    const student =
      typeof studentOrId === 'string'
        ? this.students().find(s => s.id === studentOrId)
        : studentOrId;
    if (!student) return;

    const selecao = this.getResponsavelSelecionado(student);

    if (selecao === 'OUTRO') {
      const comentario = this.getOutroComentario(student).trim();
      if (!comentario) {
        this.erroPorAluno[student.id] = 'Informe quem está retirando o aluno (ex: Babá da criança).';
        return;
      }
      delete this.erroPorAluno[student.id];
      const obs = `Porteiro chamou o aluno — Outro responsável: ${comentario}`;
      this.studentService.updateStudentStatus(student.id, 'CHAMADO', obs, null);
      return;
    }

    delete this.erroPorAluno[student.id];
    const respObj = student.responsaveis?.find(r => r.responsavelPessoaId === Number(selecao));
    const obs = respObj
      ? `Porteiro chamou o aluno para retirada por ${respObj.nomeResponsavel} (${respObj.tipoVinculoNome})`
      : 'Porteiro solicitou encaminhamento do aluno';

    this.studentService.updateStudentStatus(
      student.id,
      'CHAMADO',
      obs,
      selecao ? Number(selecao) : null
    );
  }

  markAsDelivered(studentOrId: Student | string) {
    const student =
      typeof studentOrId === 'string'
        ? this.students().find(s => s.id === studentOrId)
        : studentOrId;
    if (!student) return;

    const selecao = this.getResponsavelSelecionado(student);

    if (selecao === 'OUTRO') {
      const comentario = this.getOutroComentario(student).trim();
      if (!comentario) {
        this.erroPorAluno[student.id] = 'Informe quem está retirando o aluno (ex: Babá da criança).';
        return;
      }
      delete this.erroPorAluno[student.id];
      const obs = `Entregue na portaria — Outro responsável: ${comentario}`;
      this.studentService.updateStudentStatus(student.id, 'ENTREGUE', obs, null);
      return;
    }

    delete this.erroPorAluno[student.id];
    const respObj = student.responsaveis?.find(r => r.responsavelPessoaId === Number(selecao));
    const obs = respObj
      ? `Entregue na portaria ao responsável: ${respObj.nomeResponsavel} (${respObj.tipoVinculoNome})`
      : 'Porteiro validou a entrega ao responsável';

    this.studentService.updateStudentStatus(
      student.id,
      'ENTREGUE',
      obs,
      selecao ? Number(selecao) : null
    );
  }

  async openHistorico(student: Student) {
    if (!student.solicitacaoSaidaId) return;
    this.historicoModalStudent.set(student);
    const items = await this.studentService.getHistorico(student.solicitacaoSaidaId);
    this.historicoItems.set(items);
  }

  closeHistorico() {
    this.historicoModalStudent.set(null);
    this.historicoItems.set([]);
  }

  async resetAll() {
    this.selectedResponsavelPorAluno = {};
    this.outroComentarioPorAluno = {};
    this.erroPorAluno = {};
    await this.studentService.resetAllSolicitacoes();
  }
}
