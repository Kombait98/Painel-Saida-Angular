import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StudentService } from '../../services/student';
import { HistoricoItem, HistoricoSaidaGeralItem } from '../../models/types';

type PeriodoRapido = 'ONTEM' | 'ULTIMOS_7' | 'ULTIMOS_30' | 'HOJE' | 'TODOS' | 'PERSONALIZADO';

@Component({
  selector: 'app-historico-saidas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './historico-saidas.html',
  styleUrl: './historico-saidas.css'
})
export class HistoricoSaidas implements OnInit {
  private studentService = inject(StudentService);

  classes = this.studentService.classes;
  registros = signal<HistoricoSaidaGeralItem[]>([]);
  loading = signal(false);
  errorMessage = signal<string | null>(null);

  periodoAtivo = signal<PeriodoRapido>('ULTIMOS_7');
  dataInicio = '';
  dataFim = '';
  turmaId = '';
  statusId = '';
  busca = '';

  // Modal de linha do tempo detalhada
  modalItem = signal<HistoricoSaidaGeralItem | null>(null);
  modalDetalhes = signal<HistoricoItem[]>([]);
  modalLoading = signal(false);

  totalEntregues = computed(() => this.registros().filter(r => r.statusId === 4).length);

  async ngOnInit() {
    this.selecionarPeriodo('ULTIMOS_7');
  }

  private formatarDataInput(date: Date): string {
    const ano = date.getFullYear();
    const mes = String(date.getMonth() + 1).padStart(2, '0');
    const dia = String(date.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  selecionarPeriodo(periodo: PeriodoRapido) {
    this.periodoAtivo.set(periodo);
    const hoje = new Date();

    if (periodo === 'HOJE') {
      const str = this.formatarDataInput(hoje);
      this.dataInicio = str;
      this.dataFim = str;
    } else if (periodo === 'ONTEM') {
      const ontem = new Date(hoje);
      ontem.setDate(hoje.getDate() - 1);
      const str = this.formatarDataInput(ontem);
      this.dataInicio = str;
      this.dataFim = str;
    } else if (periodo === 'ULTIMOS_7') {
      const inicio = new Date(hoje);
      inicio.setDate(hoje.getDate() - 7);
      const ontem = new Date(hoje);
      ontem.setDate(hoje.getDate() - 1);
      this.dataInicio = this.formatarDataInput(inicio);
      this.dataFim = this.formatarDataInput(ontem);
    } else if (periodo === 'ULTIMOS_30') {
      const inicio = new Date(hoje);
      inicio.setDate(hoje.getDate() - 30);
      const ontem = new Date(hoje);
      ontem.setDate(hoje.getDate() - 1);
      this.dataInicio = this.formatarDataInput(inicio);
      this.dataFim = this.formatarDataInput(ontem);
    } else if (periodo === 'TODOS') {
      this.dataInicio = '';
      this.dataFim = '';
    }

    this.buscar();
  }

  onDataChange() {
    this.periodoAtivo.set('PERSONALIZADO');
  }

  async buscar() {
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const dados = await this.studentService.getHistoricoGeral({
        dataInicio: this.dataInicio || undefined,
        dataFim: this.dataFim || undefined,
        turmaId: this.turmaId ? Number(this.turmaId) : null,
        statusId: this.statusId ? Number(this.statusId) : null,
        busca: this.busca
      });
      this.registros.set(dados);
    } catch {
      this.errorMessage.set('Não foi possível carregar o histórico de saídas.');
    } finally {
      this.loading.set(false);
    }
  }

  getResponsavelTexto(item: HistoricoSaidaGeralItem): string {
    if (item.nomeResponsavel) {
      return item.nomeResponsavel;
    }
    if (item.observacao) {
      const limpo = item.observacao
        .replace(/^Porteiro chamou o aluno — Outro responsável:\s*/i, '')
        .replace(/^Entregue na portaria — Outro responsável:\s*/i, '')
        .trim();
      return `Outro (${limpo})`;
    }
    return 'Não informado';
  }

  getStatusLabel(statusId: number, statusNome: string): string {
    switch (statusId) {
      case 1:
        return 'Chamado';
      case 2:
        return 'Arrumando';
      case 3:
        return 'A Caminho';
      case 4:
        return 'Entregue';
      case 5:
        return 'Cancelada';
      case 6:
        return 'Recusada';
      default:
        return statusNome || 'Desconhecido';
    }
  }

  async abrirDetalhes(item: HistoricoSaidaGeralItem) {
    this.modalItem.set(item);
    this.modalDetalhes.set([]);
    this.modalLoading.set(true);
    try {
      const detalhes = await this.studentService.getHistorico(item.solicitacaoSaidaId);
      this.modalDetalhes.set(detalhes);
    } finally {
      this.modalLoading.set(false);
    }
  }

  fecharDetalhes() {
    this.modalItem.set(null);
    this.modalDetalhes.set([]);
  }
}
