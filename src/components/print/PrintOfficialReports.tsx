import React from 'react';
import { safeText } from '../../utils/appFormatters';
import {
  PrintPaletteTheme,
  PrintHeader,
  PrintFooter,
  formatBRL,
  formatDateBR,
  formatDataExtensoBR,
  QrCodeImg,
} from './printConfig';
import { SeloOficialGipp } from './SeloOficialGipp';

const MESES_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const filterFinanceiro = (list: any[], dataInicio?: string, dataFim?: string, congregacaoId?: string) => {
  return (Array.isArray(list) ? list : []).filter((item) => {
    if (!item || item.deleted) return false;
    if (congregacaoId && congregacaoId !== 'todas') {
      const itemCong = item.congregacao_id || 'sede';
      if (itemCong !== congregacaoId) return false;
    }
    const rawDate = item.data_pagamento || item.data_competencia || item.data || item.data_vencimento || item.created_at;
    if (dataInicio && rawDate && String(rawDate).slice(0, 10) < dataInicio) return false;
    if (dataFim && rawDate && String(rawDate).slice(0, 10) > dataFim) return false;
    return true;
  });
};

export const PrintOfficialReportView: React.FC<{
  mode: string;
  data: any;
  palette: PrintPaletteTheme;
}> = ({ mode, data, palette }) => {
  const igreja = data?.igreja || {};

  const thStyle: React.CSSProperties = {
    backgroundColor: palette.tableHeadBg,
    color: palette.tableHeadText,
    borderColor: palette.border,
  };

  // =========================================================================
  // 1. FLUXO DE CAIXA
  // =========================================================================
  if (mode === 'rel_fluxo') {
    const items = filterFinanceiro(data?.financeiro, data?.data_inicio, data?.data_fim, data?.congregacao_id).sort(
      (a, b) =>
        String(a.data_pagamento || a.data || a.created_at || '').localeCompare(
          String(b.data_pagamento || b.data || b.created_at || '')
        )
    );
    const totalEntradas = items
      .filter((i) => i.tipo === 'entrada' || i.tipo === 'receita')
      .reduce((s, i) => s + (Number(i.valor) || 0), 0);
    const totalSaidas = items
      .filter((i) => i.tipo === 'saida' || i.tipo === 'despesa')
      .reduce((s, i) => s + (Number(i.valor) || 0), 0);
    const saldo = totalEntradas - totalSaidas;
    const periodoLabel =
      data?.data_inicio || data?.data_fim
        ? `Período: ${data?.data_inicio ? formatDateBR(data.data_inicio) : 'Início'} até ${data?.data_fim ? formatDateBR(data.data_fim) : 'Hoje'}`
        : 'Período Completo Registrado';

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Relatório de Fluxo de Caixa"
          subtitle={`${periodoLabel} • ${items.length} lançamento(s)`}
          code="REL-FIN-01"
          palette={palette}
        />

        <div className="grid grid-cols-3 gap-3 mb-5 avoid-break">
          <div className="p-3 rounded-lg border" style={{ borderColor: palette.border, backgroundColor: palette.primaryLight }}>
            <span className="text-[9.5px] font-bold uppercase text-slate-500 block">Total de Entradas</span>
            <p className="text-base font-black text-emerald-700 tabular-nums mt-0.5">{formatBRL(totalEntradas)}</p>
          </div>
          <div className="p-3 rounded-lg border" style={{ borderColor: palette.border, backgroundColor: palette.primaryLight }}>
            <span className="text-[9.5px] font-bold uppercase text-slate-500 block">Total de Saídas</span>
            <p className="text-base font-black text-rose-700 tabular-nums mt-0.5">{formatBRL(totalSaidas)}</p>
          </div>
          <div className="p-3 rounded-lg border" style={{ borderColor: palette.primary, backgroundColor: palette.accentBg }}>
            <span className="text-[9.5px] font-bold uppercase text-slate-600 block">Saldo Líquido do Período</span>
            <p className="text-base font-black tabular-nums mt-0.5" style={{ color: saldo >= 0 ? palette.primaryDark : '#b91c1c' }}>
              {formatBRL(saldo)}
            </p>
          </div>
        </div>

        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr>
              <th className="p-2 border text-left font-bold uppercase" style={thStyle}>Data</th>
              <th className="p-2 border text-left font-bold uppercase" style={thStyle}>Descrição / Histórico</th>
              <th className="p-2 border text-left font-bold uppercase" style={thStyle}>Categoria</th>
              <th className="p-2 border text-center font-bold uppercase" style={thStyle}>Tipo</th>
              <th className="p-2 border text-right font-bold uppercase" style={thStyle}>Valor (R$)</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => {
              const isIn = item.tipo === 'entrada' || item.tipo === 'receita';
              return (
                <tr key={item.id || idx} className={idx % 2 === 1 ? 'bg-slate-50/70' : ''}>
                  <td className="p-2 border border-slate-200 tabular-nums whitespace-nowrap">
                    {formatDateBR(item.data_pagamento || item.data || item.data_vencimento || item.created_at)}
                  </td>
                  <td className="p-2 border border-slate-200 font-medium">
                    {safeText(item.descricao || item.membro_nome || 'Lançamento Financeiro')}
                  </td>
                  <td className="p-2 border border-slate-200">{safeText(item.categoria || 'Geral')}</td>
                  <td className="p-2 border border-slate-200 text-center font-bold uppercase text-[9.5px]">
                    <span className={isIn ? 'text-emerald-700' : 'text-rose-700'}>{isIn ? 'Entrada' : 'Saída'}</span>
                  </td>
                  <td className={`p-2 border border-slate-200 text-right font-bold tabular-nums whitespace-nowrap ${isIn ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {isIn ? '+' : '-'} {formatBRL(item.valor)}
                  </td>
                </tr>
              );
            })}
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-slate-500 border border-slate-200">
                  Nenhum lançamento financeiro encontrado para os filtros informados.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <PrintFooter igreja={igreja} showSignatures leftRole="Pastor Presidente" rightRole="Tesoureiro Geral" />
      </div>
    );
  }

  // =========================================================================
  // 2. RELATÓRIO EBD
  // =========================================================================
  if (mode === 'rel_ebd') {
    const turmas: any[] = Array.isArray(data?.turmas) ? data.turmas : [];
    const alunos: any[] = Array.isArray(data?.alunos) ? data.alunos : [];
    const membros: any[] = Array.isArray(data?.membros) ? data.membros : [];
    const getNomeMembro = (id: string) => membros.find((m) => String(m.id) === String(id))?.nome || '';

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Relatório Geral da Escola Bíblica Dominical (EBD)"
          subtitle={`${turmas.length} Classe(s) Ativa(s) • ${alunos.length} Aluno(s) Matriculado(s)`}
          code="REL-EBD-02"
          palette={palette}
        />

        <div className="space-y-5">
          {turmas.map((turma, idx) => {
            const profs = [turma.prof1_id, turma.prof2_id, turma.prof3_id]
              .map(getNomeMembro)
              .filter(Boolean);
            const turmaAlunos = alunos.filter((a) => String(a.turma_id) === String(turma.id));
            return (
              <div key={turma.id || idx} className="border rounded-lg overflow-hidden avoid-break" style={{ borderColor: palette.border }}>
                <div className="px-3.5 py-2.5 flex items-center justify-between border-b" style={{ backgroundColor: palette.tableHeadBg, borderColor: palette.border }}>
                  <div>
                    <h3 className="text-xs font-black uppercase" style={{ color: palette.tableHeadText }}>
                      {safeText(turma.nome || `Turma ${idx + 1}`)}
                    </h3>
                    <p className="text-[10px] text-slate-600">
                      Professor(es): <strong>{profs.length > 0 ? profs.join(', ') : safeText(turma.professor || 'Não designado')}</strong>
                      {turma.faixa_etaria ? ` • Faixa Etária: ${safeText(turma.faixa_etaria)}` : ''}
                    </p>
                  </div>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-800">
                    {turmaAlunos.length} aluno(s)
                  </span>
                </div>
                <table className="w-full border-collapse text-[10px]">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="p-1.5 border-b border-r border-slate-200 text-left w-10">#</th>
                      <th className="p-1.5 border-b border-r border-slate-200 text-left">Nome do Aluno</th>
                      <th className="p-1.5 border-b border-r border-slate-200 text-left">Telefone / Contato</th>
                      <th className="p-1.5 border-b border-slate-200 text-center">Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {turmaAlunos.map((al, aIdx) => {
                      const m = membros.find((mb) => String(mb.id) === String(al.membro_id));
                      return (
                        <tr key={al.id || aIdx} className="border-t border-slate-100">
                          <td className="p-1.5 border-r border-slate-200 text-slate-500 tabular-nums">{aIdx + 1}</td>
                          <td className="p-1.5 border-r border-slate-200 font-semibold">{safeText(al.nome || m?.nome || 'Aluno')}</td>
                          <td className="p-1.5 border-r border-slate-200">{safeText(al.telefone || m?.telefone || '—')}</td>
                          <td className="p-1.5 text-center font-semibold">{safeText(al.status || 'Matriculado')}</td>
                        </tr>
                      );
                    })}
                    {turmaAlunos.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-3 text-center text-slate-400 italic">
                          Nenhum aluno matriculado nesta classe.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            );
          })}
          {turmas.length === 0 && (
            <p className="text-center text-xs text-slate-500 py-8 border rounded-lg">Nenhuma turma da EBD cadastrada.</p>
          )}
        </div>

        <PrintFooter igreja={igreja} showSignatures leftRole="Pastor Presidente" rightRole="Superintendência EBD" />
      </div>
    );
  }

  // =========================================================================
  // 3. MISSÕES
  // =========================================================================
  if (mode === 'rel_missoes') {
    const missionarios: any[] = Array.isArray(data?.missionarios) ? data.missionarios : [];
    const agencias: any[] = Array.isArray(data?.agencias) ? data.agencias : [];
    const fin = filterFinanceiro(data?.financeiro, data?.data_inicio, data?.data_fim, data?.congregacao_id);
    const entradas = fin.filter((f) => f.tipo === 'entrada').reduce((s, f) => s + (Number(f.valor) || 0), 0);
    const saidas = fin.filter((f) => f.tipo === 'saida').reduce((s, f) => s + (Number(f.valor) || 0), 0);

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Relatório Consolidado de Missões"
          subtitle={`${missionarios.length} Missionário(s) • ${agencias.length} Agência(s)/Campo(s) • ${fin.length} Lançamento(s)`}
          code="REL-MIS-03"
          palette={palette}
        />

        <div className="grid grid-cols-3 gap-3 mb-5 avoid-break">
          <div className="p-3 rounded-lg border" style={{ borderColor: palette.border, backgroundColor: palette.primaryLight }}>
            <span className="text-[9.5px] font-bold uppercase text-slate-500">Arrecadação Missionária</span>
            <p className="text-base font-black text-emerald-700 tabular-nums">{formatBRL(entradas)}</p>
          </div>
          <div className="p-3 rounded-lg border" style={{ borderColor: palette.border, backgroundColor: palette.primaryLight }}>
            <span className="text-[9.5px] font-bold uppercase text-slate-500">Sustentos / Remessas</span>
            <p className="text-base font-black text-rose-700 tabular-nums">{formatBRL(saidas)}</p>
          </div>
          <div className="p-3 rounded-lg border" style={{ borderColor: palette.primary, backgroundColor: palette.accentBg }}>
            <span className="text-[9.5px] font-bold uppercase text-slate-600">Saldo Fundo Missões</span>
            <p className="text-base font-black tabular-nums" style={{ color: palette.primaryDark }}>{formatBRL(entradas - saidas)}</p>
          </div>
        </div>

        {missionarios.length > 0 && (
          <div className="mb-5 avoid-break">
            <h3 className="text-xs font-black uppercase mb-2" style={{ color: palette.primaryDark }}>Missionários em Campo</h3>
            <table className="w-full border-collapse text-[10.5px]">
              <thead>
                <tr>
                  <th className="p-2 border text-left uppercase" style={thStyle}>Missionário(a)</th>
                  <th className="p-2 border text-left uppercase" style={thStyle}>Campo / Região</th>
                  <th className="p-2 border text-right uppercase" style={thStyle}>Sustento Mensal</th>
                  <th className="p-2 border text-center uppercase" style={thStyle}>Status</th>
                </tr>
              </thead>
              <tbody>
                {missionarios.map((m, idx) => (
                  <tr key={m.id || idx}>
                    <td className="p-2 border border-slate-200 font-semibold">{safeText(m.nome)}</td>
                    <td className="p-2 border border-slate-200">{safeText(m.campo || m.cidade || m.pais || '—')}</td>
                    <td className="p-2 border border-slate-200 text-right tabular-nums font-bold">{formatBRL(m.valor_sustento || m.sustento || 0)}</td>
                    <td className="p-2 border border-slate-200 text-center">{safeText(m.status || 'Ativo')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <h3 className="text-xs font-black uppercase mb-2" style={{ color: palette.primaryDark }}>Movimentação Financeira de Missões</h3>
        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr>
              <th className="p-2 border text-left uppercase" style={thStyle}>Data</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Histórico</th>
              <th className="p-2 border text-center uppercase" style={thStyle}>Tipo</th>
              <th className="p-2 border text-right uppercase" style={thStyle}>Valor</th>
            </tr>
          </thead>
          <tbody>
            {fin.map((f, idx) => (
              <tr key={f.id || idx}>
                <td className="p-2 border border-slate-200 tabular-nums">{formatDateBR(f.data_pagamento || f.data || f.created_at)}</td>
                <td className="p-2 border border-slate-200">{safeText(f.descricao || 'Movimentação Missionária')}</td>
                <td className="p-2 border border-slate-200 text-center uppercase font-bold text-[9.5px]">{f.tipo === 'entrada' ? 'Entrada' : 'Saída'}</td>
                <td className="p-2 border border-slate-200 text-right font-bold tabular-nums">{formatBRL(f.valor)}</td>
              </tr>
            ))}
            {fin.length === 0 && (
              <tr>
                <td colSpan={4} className="p-4 text-center text-slate-500 border border-slate-200">Sem lançamentos financeiros de Missões no período.</td>
              </tr>
            )}
          </tbody>
        </table>

        <PrintFooter igreja={igreja} showSignatures leftRole="Pastor Presidente" rightRole="Secretaria de Missões" />
      </div>
    );
  }

  // =========================================================================
  // 4. CARNÊS
  // =========================================================================
  if (mode === 'rel_carnes') {
    const carnes: any[] = Array.isArray(data?.carnes) ? data.carnes : [];
    const membros: any[] = Array.isArray(data?.membros) ? data.membros : [];

    let totalPrevisto = 0;
    let totalArrecadado = 0;
    const rows = carnes.map((c) => {
      const parcelas = Array.isArray(c.parcelas) ? c.parcelas : [];
      const pagas = parcelas.filter((p: any) => p.status === 'Pago' || p.pago);
      const previsto = parcelas.reduce((s: number, p: any) => s + (Number(p.valor) || 0), 0);
      const arrec = pagas.reduce((s: number, p: any) => s + (Number(p.valor) || 0), 0);
      totalPrevisto += previsto;
      totalArrecadado += arrec;
      const m = membros.find((mb) => String(mb.id) === String(c.membro_id));
      return {
        id: c.id,
        contribuinte: safeText(m?.nome || c.membro_nome || 'Contribuinte'),
        titulo: safeText(c.titulo || 'Campanha'),
        pagas: pagas.length,
        total: parcelas.length,
        previsto,
        arrec,
      };
    });

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Relatório de Carnês e Encontro de Contas"
          subtitle={`${rows.length} Carnê(s) Emitido(s) • Adimplência Geral: ${totalPrevisto > 0 ? Math.round((totalArrecadado / totalPrevisto) * 100) : 0}%`}
          code="REL-CAR-04"
          palette={palette}
        />

        <div className="grid grid-cols-3 gap-3 mb-5 avoid-break">
          <div className="p-3 rounded-lg border" style={{ borderColor: palette.border, backgroundColor: palette.primaryLight }}>
            <span className="text-[9.5px] font-bold uppercase text-slate-500">Valor Previsto Total</span>
            <p className="text-base font-black text-slate-900 tabular-nums">{formatBRL(totalPrevisto)}</p>
          </div>
          <div className="p-3 rounded-lg border" style={{ borderColor: palette.border, backgroundColor: palette.primaryLight }}>
            <span className="text-[9.5px] font-bold uppercase text-slate-500">Total Arrecadado</span>
            <p className="text-base font-black text-emerald-700 tabular-nums">{formatBRL(totalArrecadado)}</p>
          </div>
          <div className="p-3 rounded-lg border" style={{ borderColor: palette.border, backgroundColor: palette.accentBg }}>
            <span className="text-[9.5px] font-bold uppercase text-slate-600">Saldo a Receber</span>
            <p className="text-base font-black text-amber-700 tabular-nums">{formatBRL(Math.max(0, totalPrevisto - totalArrecadado))}</p>
          </div>
        </div>

        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr>
              <th className="p-2 border text-left uppercase" style={thStyle}>Contribuinte</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Campanha / Propósito</th>
              <th className="p-2 border text-center uppercase" style={thStyle}>Parcelas</th>
              <th className="p-2 border text-right uppercase" style={thStyle}>Previsto</th>
              <th className="p-2 border text-right uppercase" style={thStyle}>Recebido</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={r.id || idx}>
                <td className="p-2 border border-slate-200 font-semibold">{r.contribuinte}</td>
                <td className="p-2 border border-slate-200">{r.titulo}</td>
                <td className="p-2 border border-slate-200 text-center tabular-nums font-bold">{r.pagas}/{r.total}</td>
                <td className="p-2 border border-slate-200 text-right tabular-nums">{formatBRL(r.previsto)}</td>
                <td className="p-2 border border-slate-200 text-right tabular-nums font-bold text-emerald-700">{formatBRL(r.arrec)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="p-5 text-center text-slate-500 border border-slate-200">Nenhum carnê registrado.</td>
              </tr>
            )}
          </tbody>
        </table>

        <PrintFooter igreja={igreja} showSignatures leftRole="Pastor Presidente" rightRole="Tesouraria" />
      </div>
    );
  }

  // =========================================================================
  // 5. CADASTRO IGREJA (FICHA INSTITUCIONAL)
  // =========================================================================
  if (mode === 'rel_igreja') {
    const campos = [
      ['Razão Social / Denominação', igreja.nome],
      ['CNPJ', igreja.cnpj],
      ['Pastor Presidente', igreja.pastor_presidente || igreja.pastor],
      ['Data de Fundação', formatDateBR(igreja.data_fundacao)],
      ['Endereço Completo', igreja.endereco],
      ['Bairro', igreja.bairro],
      ['Cidade / UF', [igreja.cidade, igreja.uf || igreja.estado].filter(Boolean).join(' / ')],
      ['CEP', igreja.cep],
      ['Telefone / WhatsApp', igreja.telefone],
      ['E-mail Oficial', igreja.email],
      ['Website', igreja.site],
      ['Chave PIX Oficial', igreja.chave_pix],
      ['Banco / Agência / Conta', [igreja.banco, igreja.agencia, igreja.conta].filter(Boolean).join(' • ')],
      ['Convenção / Filiação', igreja.convencao || 'CGADB / Convenção Estadual'],
    ];

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Ficha Cadastral Institucional da Igreja"
          subtitle="Registro Oficial da Entidade Religiosa • Dados Canônicos"
          code="REL-IGR-05"
          palette={palette}
        />

        <div className="border rounded-xl overflow-hidden mb-6" style={{ borderColor: palette.border }}>
          <div className="px-4 py-2.5 border-b font-bold text-xs uppercase" style={thStyle}>
            Dados Institucionais e Legais
          </div>
          <div className="grid grid-cols-2 divide-y divide-slate-200 text-xs">
            {campos.map(([label, val], idx) => (
              <div key={idx} className={`p-3 ${idx % 2 === 0 ? 'border-r border-slate-200' : ''}`}>
                <span className="text-[9.5px] font-bold uppercase text-slate-500 block">{label}</span>
                <span className="font-bold text-slate-900 mt-0.5 block">{safeText(val || '—')}</span>
              </div>
            ))}
          </div>
        </div>

        <PrintFooter igreja={igreja} showSignatures leftRole="Pastor Presidente" rightRole="1º Secretário(a)" />
      </div>
    );
  }

  // =========================================================================
  // 6a. LISTAGEM GERAL DE MEMBROS
  // =========================================================================
  if (mode === 'rel_membros_lista') {
    const membros: any[] = Array.isArray(data?.membros) ? data.membros : [];
    const currentMonth = new Date().getMonth() + 1;
    const ativos = membros.filter((m) => (m.status || 'Ativo').toLowerCase() === 'ativo').length;

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Listagem Geral de Membros"
          subtitle={`Total: ${membros.length} registro(s) • Ativos: ${ativos} • Destaque (★) para aniversariantes de ${MESES_PT[currentMonth - 1]}`}
          code="REL-MEM-06A"
          palette={palette}
        />

        <table className="w-full border-collapse text-[10px]">
          <thead>
            <tr>
              <th className="p-2 border text-left uppercase" style={thStyle}>Matr.</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Nome Completo</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Cargo</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Telefone</th>
              <th className="p-2 border text-center uppercase" style={thStyle}>Nascimento</th>
              <th className="p-2 border text-center uppercase" style={thStyle}>Batismo</th>
              <th className="p-2 border text-center uppercase" style={thStyle}>Status</th>
            </tr>
          </thead>
          <tbody>
            {membros.map((m, idx) => {
              const nascMonth = m.data_nascimento ? Number(String(m.data_nascimento).split('-')[1]) : 0;
              const isBday = nascMonth === currentMonth;
              return (
                <tr key={m.id || idx} className={isBday ? 'bg-amber-50/70' : idx % 2 === 1 ? 'bg-slate-50/70' : ''}>
                  <td className="p-2 border border-slate-200 font-mono">{safeText(m.numero_registro || idx + 1)}</td>
                  <td className="p-2 border border-slate-200 font-semibold">
                    {isBday ? '★ ' : ''}{safeText(m.nome)}
                  </td>
                  <td className="p-2 border border-slate-200">{safeText(m.cargo || 'Membro')}</td>
                  <td className="p-2 border border-slate-200 whitespace-nowrap">{safeText(m.telefone || m.celular || '—')}</td>
                  <td className="p-2 border border-slate-200 text-center tabular-nums">{formatDateBR(m.data_nascimento)}</td>
                  <td className="p-2 border border-slate-200 text-center tabular-nums">{formatDateBR(m.data_batismo)}</td>
                  <td className="p-2 border border-slate-200 text-center font-bold">{safeText(m.status || 'Ativo')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <PrintFooter igreja={igreja} showSignatures leftRole="Pastor Presidente" rightRole="Secretaria de Membresia" />
      </div>
    );
  }

  // =========================================================================
  // 6b. FICHA CADASTRAL INDIVIDUAL DO MEMBRO (PREENCHIDA OU EM BRANCO)
  // =========================================================================
  if (mode === 'rel_ficha_membro') {
    const m = data?.membro || null;
    const isBlank = !m;
    const field = (val: any) => (isBlank ? '_____________________________________' : safeText(val || '—'));

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title={isBlank ? 'Ficha Cadastral de Membro (Em Branco)' : 'Ficha Cadastral Individual do Membro'}
          subtitle={isBlank ? 'Formulário Oficial para Preenchimento Manual e Arquivo na Secretaria' : `Matrícula: ${safeText(m.numero_registro || m.id?.slice(-6)?.toUpperCase() || '—')} • Status: ${safeText(m.status || 'Ativo')}`}
          code="REL-MEM-06B"
          palette={palette}
        />

        <div className="flex gap-5 mb-5 avoid-break">
          <div className="w-[105px] h-[135px] border-2 border-slate-400 rounded-lg bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
            {m?.foto ? (
              <img src={m.foto} alt="" crossOrigin="anonymous" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[10px] font-bold text-slate-400 uppercase text-center px-2">Foto 3x4</span>
            )}
          </div>
          <div className="flex-1 grid grid-cols-2 gap-3 text-xs">
            <div className="col-span-2 border-b border-slate-200 pb-1.5">
              <span className="text-[9px] font-bold uppercase text-slate-500 block">Nome Completo</span>
              <strong className="text-sm uppercase">{field(m?.nome)}</strong>
            </div>
            <div className="border-b border-slate-200 pb-1.5">
              <span className="text-[9px] font-bold uppercase text-slate-500 block">CPF</span>
              <strong>{field(m?.cpf)}</strong>
            </div>
            <div className="border-b border-slate-200 pb-1.5">
              <span className="text-[9px] font-bold uppercase text-slate-500 block">RG</span>
              <strong>{field(m?.rg)}</strong>
            </div>
            <div className="border-b border-slate-200 pb-1.5">
              <span className="text-[9px] font-bold uppercase text-slate-500 block">Data de Nascimento</span>
              <strong>{isBlank ? '____/____/________' : formatDateBR(m?.data_nascimento)}</strong>
            </div>
            <div className="border-b border-slate-200 pb-1.5">
              <span className="text-[9px] font-bold uppercase text-slate-500 block">Estado Civil / Sexo</span>
              <strong>{isBlank ? '______________________' : `${safeText(m?.estado_civil || '—')} / ${safeText(m?.sexo || '—')}`}</strong>
            </div>
          </div>
        </div>

        <div className="space-y-4 text-xs">
          <div className="border rounded-lg p-3.5 avoid-break" style={{ borderColor: palette.border }}>
            <h3 className="text-[10.5px] font-black uppercase mb-2.5 pb-1 border-b" style={{ color: palette.primaryDark, borderColor: palette.border }}>
              1. Filiação e Contato
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Nome do Pai</span><span>{field(m?.pai)}</span></div>
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Nome da Mãe</span><span>{field(m?.mae)}</span></div>
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Cônjuge</span><span>{field(m?.conjuge)}</span></div>
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Telefone / WhatsApp</span><span>{field(m?.telefone || m?.celular)}</span></div>
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block">E-mail</span><span>{field(m?.email)}</span></div>
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Profissão</span><span>{field(m?.profissao)}</span></div>
              <div className="col-span-2"><span className="text-[9px] font-bold uppercase text-slate-500 block">Endereço Residencial</span><span>{field([m?.endereco, m?.bairro, m?.cidade, m?.uf, m?.cep].filter(Boolean).join(', '))}</span></div>
            </div>
          </div>

          <div className="border rounded-lg p-3.5 avoid-break" style={{ borderColor: palette.border }}>
            <h3 className="text-[10.5px] font-black uppercase mb-2.5 pb-1 border-b" style={{ color: palette.primaryDark, borderColor: palette.border }}>
              2. Dados Eclesiásticos
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Cargo / Função</span><strong>{field(m?.cargo)}</strong></div>
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Congregação</span><span>{field(m?.congregacao || 'Sede')}</span></div>
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Data de Conversão</span><span>{isBlank ? '____/____/______' : formatDateBR(m?.data_conversao)}</span></div>
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Batismo nas Águas</span><span>{isBlank ? '____/____/______' : formatDateBR(m?.data_batismo)}</span></div>
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Data de Admissão</span><span>{isBlank ? '____/____/______' : formatDateBR(m?.data_admissao)}</span></div>
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Procedência</span><span>{field(m?.procedencia)}</span></div>
            </div>
          </div>

          <div className="border rounded-lg p-3.5 avoid-break" style={{ borderColor: palette.border }}>
            <h3 className="text-[10.5px] font-black uppercase mb-1.5" style={{ color: palette.primaryDark }}>3. Observações Pastorais / Secretaria</h3>
            <p className="min-h-[48px] text-slate-700 whitespace-pre-wrap">{m?.obs || m?.observacoes || (isBlank ? '' : 'Sem observações registradas.')}</p>
          </div>
        </div>

        <PrintFooter igreja={igreja} showSignatures leftRole="Assinatura do Membro" leftName={m?.nome || 'Assinatura do Membro'} rightRole="Secretaria / Pastor Presidente" />
      </div>
    );
  }

  // =========================================================================
  // 7. CARTA CONVITE OFICIAL
  // =========================================================================
  if (mode === 'rel_carta_convite') {
    const cfg = data?.config || {};
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Carta Convite Oficial"
          subtitle="Convite Eclesiástico para Festividade / Culto Especial"
          code="REL-CNV-07"
          palette={palette}
        />

        <div className="font-serif text-[13.5px] leading-[1.9] space-y-5 px-2">
          <p className="text-right text-xs font-sans text-slate-600">
            {safeText(igreja.cidade || 'Brasil')}, {formatDataExtensoBR()}
          </p>

          <div className="space-y-1">
            <p><strong>À {safeText(cfg.igreja_convidada || 'Igreja Coirmã')}</strong></p>
            <p>A/C: <strong>{safeText(cfg.pastor_convidado || 'Pastor Dirigente e Igreja')}</strong></p>
          </div>

          <p>Saudações na Santa e Gloriosa Paz do Senhor Jesus Cristo!</p>

          <p className="text-justify">
            Com grande alegria no Senhor, a <strong>{safeText(igreja.nome || 'nossa Igreja')}</strong> tem a honra de convidar
            o amado Pastor, sua digníssima família e toda a igreja, em especial o departamento/conjunto{' '}
            <strong>{safeText(cfg.conjunto || 'convidado')}</strong>, para participar conosco de nosso culto especial de celebração e louvor ao Senhor.
          </p>

          <div className="p-5 rounded-xl border-2 space-y-2 font-sans text-xs avoid-break" style={{ borderColor: palette.primary, backgroundColor: palette.primaryLight }}>
            {cfg.data_evento && <p><strong>Data e Horário:</strong> {safeText(cfg.data_evento)}</p>}
            {cfg.preletor && <p><strong>Preletor(a) / Cantor(a):</strong> {safeText(cfg.preletor)}</p>}
            {cfg.tema && <p><strong>Tema / Divisa Bíblica:</strong> <em>“{safeText(cfg.tema)}”</em></p>}
            <p><strong>Local:</strong> {safeText([igreja.nome, igreja.endereco, igreja.bairro, igreja.cidade].filter(Boolean).join(' — '))}</p>
          </div>

          <p className="text-justify">
            Certos de que a presença dos amados irmãos será motivo de grande regozijo e edificação espiritual para todos nós,
            despedimo-nos rogando as mais ricas bênçãos celestiais sobre o vosso ministério.
          </p>

          <p>Fraternalmente em Cristo Jesus,</p>
        </div>

        <div className="mt-6 flex justify-end avoid-break">
          <SeloOficialGipp
            igreja={igreja}
            tipoDocumento="Carta Convite Oficial"
            titular={safeText(cfg.igreja_convidada || 'Igreja Coirmã')}
            protocolo={`CNV-${new Date().getFullYear()}`}
            size="compact"
          />
        </div>

        <PrintFooter igreja={igreja} showSignatures leftRole="Pastor Presidente" rightRole="Secretaria / Coordenação" />
      </div>
    );
  }

  // =========================================================================
  // 8. MINISTÉRIOS E DEPARTAMENTOS
  // =========================================================================
  if (mode === 'rel_ministerios') {
    const ministerios: any[] = Array.isArray(data?.ministerios) ? data.ministerios : [];
    const membros: any[] = Array.isArray(data?.membros) ? data.membros : [];

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Relatório de Ministérios e Departamentos"
          subtitle={`${ministerios.length} Ministério(s) / Departamento(s) cadastrado(s)`}
          code="REL-MIN-08"
          palette={palette}
        />

        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr>
              <th className="p-2 border text-left uppercase" style={thStyle}>Departamento / Ministério</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Líder / Coordenador</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Descrição / Atuação</th>
              <th className="p-2 border text-center uppercase" style={thStyle}>Integrantes</th>
            </tr>
          </thead>
          <tbody>
            {ministerios.map((dep, idx) => {
              const liderObj = membros.find((m) => String(m.id) === String(dep.lider_id));
              const integrantes = membros.filter(
                (m) => m.departamento_id === dep.id || (Array.isArray(m.departamentos) && m.departamentos.includes(dep.id))
              );
              return (
                <tr key={dep.id || idx}>
                  <td className="p-2 border border-slate-200 font-bold">{safeText(dep.nome || dep.titulo)}</td>
                  <td className="p-2 border border-slate-200">{safeText(liderObj?.nome || dep.lider || dep.responsavel || '—')}</td>
                  <td className="p-2 border border-slate-200">{safeText(dep.descricao || '—')}</td>
                  <td className="p-2 border border-slate-200 text-center font-bold tabular-nums">{integrantes.length || (dep.membros?.length ?? 0)}</td>
                </tr>
              );
            })}
            {ministerios.length === 0 && (
              <tr><td colSpan={4} className="p-5 text-center text-slate-500 border border-slate-200">Nenhum departamento cadastrado.</td></tr>
            )}
          </tbody>
        </table>

        <PrintFooter igreja={igreja} showSignatures leftRole="Pastor Presidente" rightRole="Secretaria Geral" />
      </div>
    );
  }

  // =========================================================================
  // 9. CORPO MINISTERIAL
  // =========================================================================
  if (mode === 'rel_corpo_ministerial') {
    const membros: any[] = Array.isArray(data?.membros) ? data.membros : [];
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Relação Oficial do Corpo Ministerial"
          subtitle={`Total: ${membros.length} Obreiro(s) e Ministro(s) Ordenados`}
          code="REL-OBR-09"
          palette={palette}
        />

        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr>
              <th className="p-2 border text-left uppercase" style={thStyle}>Nome do Obreiro</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Cargo Eclesiástico</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Congregação</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Telefone</th>
              <th className="p-2 border text-center uppercase" style={thStyle}>Admissão / Consagração</th>
            </tr>
          </thead>
          <tbody>
            {membros.map((m, idx) => (
              <tr key={m.id || idx}>
                <td className="p-2 border border-slate-200 font-bold">{safeText(m.nome)}</td>
                <td className="p-2 border border-slate-200 font-semibold uppercase">{safeText(m.cargo)}</td>
                <td className="p-2 border border-slate-200">{safeText(m.congregacao || 'Sede')}</td>
                <td className="p-2 border border-slate-200">{safeText(m.telefone || '—')}</td>
                <td className="p-2 border border-slate-200 text-center tabular-nums">{formatDateBR(m.data_consagracao || m.data_admissao)}</td>
              </tr>
            ))}
            {membros.length === 0 && (
              <tr><td colSpan={5} className="p-5 text-center text-slate-500 border border-slate-200">Nenhum obreiro encontrado no cadastro.</td></tr>
            )}
          </tbody>
        </table>

        <PrintFooter igreja={igreja} showSignatures leftRole="Pastor Presidente" rightRole="Secretário do Ministério" />
      </div>
    );
  }

  // =========================================================================
  // 10. RELATÓRIO PARA CONTADOR / AUDITORIA
  // =========================================================================
  if (mode === 'rel_contador') {
    const items = filterFinanceiro(data?.financeiro, data?.data_inicio, data?.data_fim, data?.congregacao_id);
    const fornecedores: any[] = Array.isArray(data?.fornecedores) ? data.fornecedores : [];
    const byCat: Record<string, { entradas: number; saidas: number }> = {};
    let totIn = 0;
    let totOut = 0;

    items.forEach((i) => {
      const cat = safeText(i.categoria || 'Sem Categoria');
      if (!byCat[cat]) byCat[cat] = { entradas: 0, saidas: 0 };
      const val = Number(i.valor) || 0;
      if (i.tipo === 'entrada' || i.tipo === 'receita') {
        byCat[cat].entradas += val;
        totIn += val;
      } else {
        byCat[cat].saidas += val;
        totOut += val;
      }
    });

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Balancete Analítico para Contabilidade e Auditoria"
          subtitle={`Período: ${data?.data_inicio ? formatDateBR(data.data_inicio) : 'Início'} a ${data?.data_fim ? formatDateBR(data.data_fim) : 'Atual'} • ${items.length} documento(s)`}
          code="REL-CONT-10"
          palette={palette}
        />

        <h3 className="text-xs font-black uppercase mb-2" style={{ color: palette.primaryDark }}>Resumo por Plano de Contas / Categoria</h3>
        <table className="w-full border-collapse text-[10px] mb-5">
          <thead>
            <tr>
              <th className="p-2 border text-left uppercase" style={thStyle}>Categoria Contábil</th>
              <th className="p-2 border text-right uppercase" style={thStyle}>Entradas (Crédito)</th>
              <th className="p-2 border text-right uppercase" style={thStyle}>Saídas (Débito)</th>
              <th className="p-2 border text-right uppercase" style={thStyle}>Resultado</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(byCat).map(([cat, vals]) => (
              <tr key={cat}>
                <td className="p-2 border border-slate-200 font-semibold">{cat}</td>
                <td className="p-2 border border-slate-200 text-right tabular-nums text-emerald-700">{formatBRL(vals.entradas)}</td>
                <td className="p-2 border border-slate-200 text-right tabular-nums text-rose-700">{formatBRL(vals.saidas)}</td>
                <td className="p-2 border border-slate-200 text-right tabular-nums font-bold">{formatBRL(vals.entradas - vals.saidas)}</td>
              </tr>
            ))}
            <tr className="bg-slate-100 font-black">
              <td className="p-2 border border-slate-300 uppercase">Totais Gerais</td>
              <td className="p-2 border border-slate-300 text-right tabular-nums">{formatBRL(totIn)}</td>
              <td className="p-2 border border-slate-300 text-right tabular-nums">{formatBRL(totOut)}</td>
              <td className="p-2 border border-slate-300 text-right tabular-nums">{formatBRL(totIn - totOut)}</td>
            </tr>
          </tbody>
        </table>

        <h3 className="text-xs font-black uppercase mb-2" style={{ color: palette.primaryDark }}>Razão Analítico de Lançamentos</h3>
        <table className="w-full border-collapse text-[9.5px]">
          <thead>
            <tr>
              <th className="p-1.5 border text-left uppercase" style={thStyle}>Data</th>
              <th className="p-1.5 border text-left uppercase" style={thStyle}>Histórico / Favorecido</th>
              <th className="p-1.5 border text-left uppercase" style={thStyle}>Categoria</th>
              <th className="p-1.5 border text-left uppercase" style={thStyle}>Forma Pgto</th>
              <th className="p-1.5 border text-right uppercase" style={thStyle}>Valor</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => {
              const forn = fornecedores.find((f) => String(f.id) === String(item.fornecedor_id));
              const isIn = item.tipo === 'entrada' || item.tipo === 'receita';
              return (
                <tr key={item.id || idx}>
                  <td className="p-1.5 border border-slate-200 tabular-nums whitespace-nowrap">{formatDateBR(item.data_pagamento || item.data || item.created_at)}</td>
                  <td className="p-1.5 border border-slate-200">
                    {safeText(item.descricao || item.membro_nome || 'Lançamento')}
                    {forn?.nome ? ` (${safeText(forn.nome)})` : ''}
                  </td>
                  <td className="p-1.5 border border-slate-200">{safeText(item.categoria || 'Geral')}</td>
                  <td className="p-1.5 border border-slate-200">{safeText(item.forma_pagamento || item.metodo || '—')}</td>
                  <td className={`p-1.5 border border-slate-200 text-right font-bold tabular-nums ${isIn ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {isIn ? '+' : '-'} {formatBRL(item.valor)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <PrintFooter igreja={igreja} showSignatures leftRole="Tesoureiro / Conselho Fiscal" rightRole="Contador Responsável (CRC)" />
      </div>
    );
  }

  // =========================================================================
  // 11. ATA DE REUNIÃO PADRÃO AD
  // =========================================================================
  if (mode === 'rel_ata_reuniao') {
    const cfg = data?.config || {};
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Ata Oficial de Reunião Eclesiástica"
          subtitle="Documento Notarial Padrão • Livro de Atas da Secretaria"
          code="REL-ATA-11"
          palette={palette}
        />

        <div className="font-serif text-[13px] leading-[1.95] text-justify whitespace-pre-wrap px-2 min-h-[420px]">
          {safeText(cfg.texto_ata || 'Nenhum texto de ata foi informado.')}
        </div>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4 avoid-break">
          <SeloOficialGipp
            igreja={igreja}
            tipoDocumento="Ata Oficial de Reunião"
            protocolo={`ATA-REU-${new Date().getFullYear()}`}
            cargoResponsavel="1º Secretário(a)"
            size="standard"
          />
          <p className="font-serif text-xs text-right text-slate-600">
            {safeText(igreja.cidade || 'Brasil')}, {formatDataExtensoBR()}.
          </p>
        </div>

        <PrintFooter igreja={igreja} showSignatures leftRole="Pastor Presidente" rightRole="1º Secretário(a)" />
      </div>
    );
  }

  // =========================================================================
  // 12. ANIVERSARIANTES
  // =========================================================================
  if (mode === 'rel_aniversariantes') {
    const membros: any[] = Array.isArray(data?.membros) ? data.membros : [];
    const mesFilter = data?.mes ? Number(data.mes) : 0;
    const list = membros
      .filter((m) => m.data_nascimento)
      .map((m) => {
        const parts = String(m.data_nascimento).split('-');
        const month = Number(parts[1] || 0);
        const day = Number(parts[2] || 0);
        return { ...m, _month: month, _day: day };
      })
      .filter((m) => m._month >= 1 && m._month <= 12 && (!mesFilter || m._month === mesFilter))
      .sort((a, b) => (a._month !== b._month ? a._month - b._month : a._day - b._day));

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title={mesFilter ? `Aniversariantes de ${MESES_PT[mesFilter - 1]}` : 'Calendário Anual de Aniversariantes'}
          subtitle={`${list.length} aniversariante(s) listado(s)`}
          code="REL-ANI-12"
          palette={palette}
        />

        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr>
              <th className="p-2 border text-center uppercase" style={thStyle}>Dia / Mês</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Nome do Membro</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Cargo</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Telefone / WhatsApp</th>
            </tr>
          </thead>
          <tbody>
            {list.map((m, idx) => (
              <tr key={m.id || idx}>
                <td className="p-2 border border-slate-200 text-center font-black tabular-nums">
                  {String(m._day).padStart(2, '0')}/{String(m._month).padStart(2, '0')}
                </td>
                <td className="p-2 border border-slate-200 font-semibold">{safeText(m.nome)}</td>
                <td className="p-2 border border-slate-200">{safeText(m.cargo || 'Membro')}</td>
                <td className="p-2 border border-slate-200">{safeText(m.telefone || m.celular || '—')}</td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr><td colSpan={4} className="p-5 text-center text-slate-500 border border-slate-200">Nenhum aniversariante encontrado para este período.</td></tr>
            )}
          </tbody>
        </table>

        <PrintFooter igreja={igreja} />
      </div>
    );
  }

  // =========================================================================
  // 13. PLANEJAMENTO ANUAL (METAS VS REALIZADO)
  // =========================================================================
  if (mode === 'rel_planejamento_anual') {
    const orcamentos: any[] = Array.isArray(data?.orcamentos) ? data.orcamentos : [];
    const centros: any[] = Array.isArray(data?.centro_custo) ? data.centro_custo : [];
    const fin: any[] = Array.isArray(data?.financeiro) ? data.financeiro : [];
    const ano = Number(data?.ano) || new Date().getFullYear();

    const rows = orcamentos.map((o) => {
      const cc = centros.find((c) => String(c.id) === String(o.centro_custo_id));
      const previsto = Number(o.valor_previsto || o.valor || o.meta || 0);
      const realizado = fin
        .filter((f) => {
          const sameCc = String(f.centro_custo_id || '') === String(o.centro_custo_id || '') || (o.categoria && f.categoria === o.categoria);
          const yr = Number(String(f.data_pagamento || f.data || f.created_at || '').slice(0, 4));
          return sameCc && (!yr || yr === ano);
        })
        .reduce((s, f) => s + (Number(f.valor) || 0), 0);
      const pct = previsto > 0 ? Math.round((realizado / previsto) * 100) : 0;
      return {
        nome: safeText(o.titulo || o.categoria || cc?.nome || 'Centro de Custo'),
        previsto,
        realizado,
        desvio: previsto - realizado,
        pct,
      };
    });

    const totPrev = rows.reduce((s, r) => s + r.previsto, 0);
    const totReal = rows.reduce((s, r) => s + r.realizado, 0);

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title={`Planejamento Orçamentário Anual — Exercício ${ano}`}
          subtitle={`Comparativo Metas Previstas vs Realizado • ${rows.length} rubrica(s)`}
          code="REL-PLN-13"
          palette={palette}
        />

        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr>
              <th className="p-2 border text-left uppercase" style={thStyle}>Rubrica / Centro de Custo</th>
              <th className="p-2 border text-right uppercase" style={thStyle}>Orçado (Meta)</th>
              <th className="p-2 border text-right uppercase" style={thStyle}>Realizado</th>
              <th className="p-2 border text-right uppercase" style={thStyle}>Saldo / Desvio</th>
              <th className="p-2 border text-center uppercase" style={thStyle}>% Exec.</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={idx}>
                <td className="p-2 border border-slate-200 font-semibold">{r.nome}</td>
                <td className="p-2 border border-slate-200 text-right tabular-nums">{formatBRL(r.previsto)}</td>
                <td className="p-2 border border-slate-200 text-right tabular-nums font-bold">{formatBRL(r.realizado)}</td>
                <td className={`p-2 border border-slate-200 text-right tabular-nums font-bold ${r.desvio >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {formatBRL(r.desvio)}
                </td>
                <td className="p-2 border border-slate-200 text-center tabular-nums font-bold">{r.pct}%</td>
              </tr>
            ))}
            <tr className="bg-slate-100 font-black">
              <td className="p-2 border border-slate-300 uppercase">Total Consolidado</td>
              <td className="p-2 border border-slate-300 text-right tabular-nums">{formatBRL(totPrev)}</td>
              <td className="p-2 border border-slate-300 text-right tabular-nums">{formatBRL(totReal)}</td>
              <td className="p-2 border border-slate-300 text-right tabular-nums">{formatBRL(totPrev - totReal)}</td>
              <td className="p-2 border border-slate-300 text-center tabular-nums">
                {totPrev > 0 ? Math.round((totReal / totPrev) * 100) : 0}%
              </td>
            </tr>
          </tbody>
        </table>

        <PrintFooter igreja={igreja} showSignatures leftRole="Pastor Presidente" rightRole="Tesoureiro / Planejamento" />
      </div>
    );
  }

  // =========================================================================
  // 14. CARTA DE RECOMENDAÇÃO / DESLIGAMENTO
  // =========================================================================
  if (mode === 'rel_carta_desligamento_recomendacao') {
    const cfg = data?.config || {};
    const membro = data?.membro || {};
    const isRec = cfg.documento_tipo !== 'desligamento';
    const docHash = `GIPP-${isRec ? 'REC' : 'DES'}-${new Date().getFullYear()}`;

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title={isRec ? 'Carta Oficial de Recomendação Eclesiástica' : 'Carta Oficial de Desligamento / Transferência'}
          subtitle={`Titular: ${safeText(membro.nome || 'Membro')}${membro.cargo ? ` • Cargo: ${safeText(membro.cargo)}` : ''}`}
          code={docHash}
          palette={palette}
        />

        <div className="font-serif text-[13px] leading-[1.9] text-justify whitespace-pre-wrap px-2 min-h-[380px]">
          {safeText(cfg.texto_carta || 'Texto oficial da carta.')}
        </div>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 pt-4 avoid-break">
          <SeloOficialGipp
            igreja={igreja}
            tipoDocumento={isRec ? 'Carta de Recomendação' : 'Carta de Desligamento'}
            codigoSelo={docHash}
            titular={safeText(membro.nome || 'Membro')}
            cargoResponsavel="Secretaria Geral"
            size="standard"
          />
          <div className="text-right">
            <p className="font-serif text-xs text-slate-700">
              {safeText(igreja.cidade || 'Brasil')}, {formatDataExtensoBR()}.
            </p>
            <p className="text-[9.5px] text-slate-500 mt-1">Válida por 30 dias a partir da emissão</p>
          </div>
        </div>

        <PrintFooter igreja={igreja} docHash={docHash} showSignatures leftRole="Pastor Presidente" rightRole="Secretaria Geral" />
      </div>
    );
  }

  // =========================================================================
  // CONSTRUTOR DINÂMICO DE RELATÓRIOS (rel_dinamico)
  // =========================================================================
  if (mode === 'rel_dinamico') {
    const colunas: any[] = Array.isArray(data?.colunas) ? data.colunas : [];
    const registros: any[] = Array.isArray(data?.registros) ? data.registros : [];
    const totais: Record<string, any> = data?.totais || {};

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title={safeText(data?.titulo || 'Relatório Dinâmico Consolidado')}
          subtitle={safeText(data?.subtitulo || `${registros.length} registro(s)`)}
          code="REL-DIN-GIPP"
          palette={palette}
        />

        <table className="w-full border-collapse text-[10px]">
          <thead>
            <tr>
              {colunas.map((col, idx) => (
                <th
                  key={col.key || idx}
                  className={`p-2 border uppercase font-bold ${col.isNumeric ? 'text-right' : 'text-left'}`}
                  style={thStyle}
                >
                  {safeText(col.label || col.key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {registros.map((row, rIdx) => (
              <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50/70' : ''}>
                {colunas.map((col, cIdx) => {
                  const val = row[col.key];
                  return (
                    <td
                      key={cIdx}
                      className={`p-2 border border-slate-200 ${col.isNumeric ? 'text-right tabular-nums font-semibold' : 'text-left'}`}
                    >
                      {col.isNumeric && typeof val === 'number' ? formatBRL(val) : safeText(val ?? '—')}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        {Object.keys(totais).length > 0 && (
          <div className="mt-4 p-3 rounded-lg border flex flex-wrap gap-4 justify-end text-xs font-bold avoid-break" style={{ borderColor: palette.primary, backgroundColor: palette.accentBg }}>
            {Object.entries(totais).map(([k, v]) => (
              <span key={k} className="tabular-nums">
                {k}: <strong style={{ color: palette.primaryDark }}>{formatBRL(v)}</strong>
              </span>
            ))}
          </div>
        )}

        <PrintFooter igreja={igreja} />
      </div>
    );
  }

  return null;
};
