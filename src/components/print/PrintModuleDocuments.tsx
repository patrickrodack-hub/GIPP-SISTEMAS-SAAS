import React from 'react';
import { safeText } from '../../utils/appFormatters';
import {
  PrintPaletteTheme,
  PrintHeader,
  PrintFooter,
  formatBRL,
  formatDateBR,
  formatDataExtensoBR,
  valorPorExtenso,
  QrCodeImg,
} from './printConfig';

export const PrintModuleDocumentView: React.FC<{
  mode: string | boolean;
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
  // FOLHA DE PONTO (DP & CONTABILIDADE — setPrintMode(true) ou data.tipo === 'Ponto')
  // =========================================================================
  if (mode === true || data?.tipo === 'Ponto') {
    const rows: any[] = Array.isArray(data?.rows) ? data.rows : [];
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Folha Individual de Registro de Ponto"
          subtitle={`Colaborador(a): ${safeText(data?.colaborador || '—')} • Escala: ${safeText(data?.escala || 'Padrão')} • Competência: ${safeText(data?.mes || '—')}`}
          code="DP-PONTO"
          palette={palette}
          compact
        />

        <table className="w-full border-collapse text-[9.5px]">
          <thead>
            <tr>
              <th className="p-1.5 border text-center uppercase w-12" style={thStyle}>Dia</th>
              <th className="p-1.5 border text-center uppercase w-16" style={thStyle}>Sem.</th>
              <th className="p-1.5 border text-center uppercase" style={thStyle}>Entrada</th>
              <th className="p-1.5 border text-center uppercase" style={thStyle}>Saída Almoço</th>
              <th className="p-1.5 border text-center uppercase" style={thStyle}>Retorno</th>
              <th className="p-1.5 border text-center uppercase" style={thStyle}>Saída</th>
              <th className="p-1.5 border text-left uppercase" style={thStyle}>Assinatura / Observação</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={idx}>
                <td className="p-1 border border-slate-300 text-center font-bold tabular-nums">{String(r.dia).padStart(2, '0')}</td>
                <td className="p-1 border border-slate-300 text-center uppercase text-slate-600">{safeText(r.diaSemana)}</td>
                <td className="p-1 border border-slate-300 text-center tabular-nums">{safeText(r.entrada)}</td>
                <td className="p-1 border border-slate-300 text-center tabular-nums">{safeText(r.alm_saida)}</td>
                <td className="p-1 border border-slate-300 text-center tabular-nums">{safeText(r.alm_retorno)}</td>
                <td className="p-1 border border-slate-300 text-center tabular-nums">{safeText(r.saida)}</td>
                <td className="p-1 border border-slate-300">{safeText(r.assinatura)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <PrintFooter
          igreja={igreja}
          showSignatures
          leftName={safeText(data?.colaborador || 'Colaborador')}
          leftRole="Assinatura do Colaborador"
          rightRole="Departamento Pessoal / Responsável"
        />
      </div>
    );
  }

  // =========================================================================
  // RECIBO OFICIAL EM 2 VIAS (FINANCEIRO & CARNÊS)
  // =========================================================================
  if (mode === 'recibo') {
    const item = data?.item || {};
    const membros: any[] = Array.isArray(data?.membros) ? data.membros : [];
    const fornecedores: any[] = Array.isArray(data?.fornecedores) ? data.fornecedores : [];

    // Se vier um objeto de carnê inteiro, calcular total pago
    const isCarneQuitacao = Array.isArray(item.parcelas);
    const valorTotal = isCarneQuitacao
      ? item.parcelas
          .filter((p: any) => p.status === 'Pago' || p.pago)
          .reduce((s: number, p: any) => s + (Number(p.valor) || 0), 0)
      : Number(item.valor) || 0;

    const membroObj = membros.find((m) => String(m.id) === String(item.membro_id));
    const fornObj = fornecedores.find((f) => String(f.id) === String(item.fornecedor_id));
    const pessoa = safeText(
      item.membro_nome || membroObj?.nome || fornObj?.nome || item.favorecido || item.pagador || 'Contribuinte / Favorecido'
    );
    const isSaida = item.tipo === 'saida' || item.tipo === 'despesa';
    const descricao = isCarneQuitacao
      ? `Quitação de parcelas da campanha/carnê "${safeText(item.titulo || 'Campanha')}"`
      : safeText(item.descricao || item.categoria || 'Contribuição / Lançamento Financeiro');
    const dataRecibo = formatDataExtensoBR(item.data_pagamento || item.data || item.created_at);
    const numRecibo = safeText(item.id ? String(item.id).slice(-6).toUpperCase() : Math.floor(100000 + Math.random() * 899999));

    const renderVia = (viaLabel: string) => (
      <div className="border-2 rounded-xl p-5 avoid-break bg-white" style={{ borderColor: palette.primary }}>
        <div className="flex items-center justify-between gap-3 border-b pb-3 mb-4" style={{ borderColor: palette.border }}>
          <div className="flex items-center gap-3 min-w-0">
            {igreja?.logo && (
              <img src={igreja.logo} alt="" crossOrigin="anonymous" className="w-11 h-11 object-contain shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-black uppercase text-slate-900 truncate">{safeText(igreja.nome || 'Igreja Evangélica')}</p>
              <p className="text-[9.5px] text-slate-500 truncate">
                {safeText([igreja.cnpj ? `CNPJ: ${igreja.cnpj}` : '', igreja.endereco, igreja.cidade].filter(Boolean).join(' • '))}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded" style={{ backgroundColor: palette.badgeBg, color: palette.badgeText }}>
              {viaLabel} • Nº {numRecibo}
            </span>
            <p className="text-lg font-black tabular-nums mt-1" style={{ color: palette.primaryDark }}>
              {formatBRL(valorTotal)}
            </p>
          </div>
        </div>

        <h2 className="text-center text-sm font-black uppercase tracking-widest mb-3" style={{ color: palette.primaryDark }}>
          {isSaida ? 'Recibo de Pagamento' : 'Recibo Oficial de Contribuição / Recebimento'}
        </h2>

        <p className="text-xs leading-relaxed text-justify mb-3">
          {isSaida ? (
            <>
              Recebi(emos) da <strong>{safeText(igreja.nome || 'Igreja')}</strong> a importância líquida de{' '}
              <strong>{formatBRL(valorTotal)}</strong> (<em>{valorPorExtenso(valorTotal)}</em>), paga a{' '}
              <strong>{pessoa}</strong>, referente a: <strong>{descricao}</strong>.
            </>
          ) : (
            <>
              Recebemos de <strong>{pessoa}</strong> a importância de <strong>{formatBRL(valorTotal)}</strong> (
              <em>{valorPorExtenso(valorTotal)}</em>), referente a: <strong>{descricao}</strong>
              {item.categoria ? ` (${safeText(item.categoria)})` : ''}.
            </>
          )}
        </p>

        <p className="text-xs text-slate-600 text-right mb-6">
          {safeText(igreja.cidade || 'Brasil')}, {dataRecibo}.
        </p>

        <div className="grid grid-cols-2 gap-10 pt-2">
          <div className="text-center border-t border-slate-700 pt-1">
            <p className="text-[10px] font-bold uppercase text-slate-800">{isSaida ? pessoa : 'Tesouraria / Recebedor'}</p>
            <p className="text-[8.5px] text-slate-500 uppercase">{isSaida ? 'Assinatura do Favorecido' : safeText(igreja.nome || 'Igreja')}</p>
          </div>
          <div className="text-center border-t border-slate-700 pt-1">
            <p className="text-[10px] font-bold uppercase text-slate-800">Conferência / Visto</p>
            <p className="text-[8.5px] text-slate-500 uppercase">Motor de Impressão GIPP</p>
          </div>
        </div>
      </div>
    );

    return (
      <div className="bg-white text-slate-900 space-y-6">
        {renderVia('1ª VIA — CONTRIBUINTE / FAVORECIDO')}
        <div className="border-t-2 border-dashed border-slate-400 relative my-4">
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-white px-3 text-[9px] font-bold uppercase tracking-widest text-slate-400">
            ✂ Destacar aqui
          </span>
        </div>
        {renderVia('2ª VIA — ARQUIVO DA TESOURARIA')}
      </div>
    );
  }

  // =========================================================================
  // RELATÓRIO DE INADIMPLENTES
  // =========================================================================
  if (mode === 'rel_inadimplentes') {
    const pending: any[] = Array.isArray(data?.pending) ? data.pending : [];
    const total = pending.reduce((s, p) => s + (Number(p.valor) || 0), 0);
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Relatório de Pendências e Inadimplência"
          subtitle={`${pending.length} pendência(s) • Total em Aberto: ${formatBRL(total)}`}
          code="REL-INAD"
          palette={palette}
        />
        <table className="w-full border-collapse text-[10px]">
          <thead>
            <tr>
              <th className="p-2 border text-left uppercase" style={thStyle}>Membro / Contribuinte</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Campanha / Descrição</th>
              <th className="p-2 border text-center uppercase" style={thStyle}>Vencimento</th>
              <th className="p-2 border text-right uppercase" style={thStyle}>Valor Pendente</th>
            </tr>
          </thead>
          <tbody>
            {pending.map((p, idx) => (
              <tr key={idx}>
                <td className="p-2 border border-slate-200 font-semibold">{safeText(p.membroNome || p.membro_nome || p.nome || '—')}</td>
                <td className="p-2 border border-slate-200">{safeText(p.carneTitulo || p.titulo || p.descricao || 'Parcela em aberto')}</td>
                <td className="p-2 border border-slate-200 text-center tabular-nums">{formatDateBR(p.vencimento || p.data_vencimento)}</td>
                <td className="p-2 border border-slate-200 text-right font-bold tabular-nums text-rose-700">{formatBRL(p.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <PrintFooter igreja={igreja} showSignatures leftRole="Tesouraria" rightRole="Pastor Presidente" />
      </div>
    );
  }

  // =========================================================================
  // AUDITORIA FINANCEIRA MENSAL
  // =========================================================================
  if (mode === 'rel_auditoria_financeira') {
    const fin: any[] = Array.isArray(data?.financeiro) ? data.financeiro : [];
    const totIn = fin.filter((f) => f.tipo === 'entrada').reduce((s, f) => s + (Number(f.valor) || 0), 0);
    const totOut = fin.filter((f) => f.tipo === 'saida').reduce((s, f) => s + (Number(f.valor) || 0), 0);
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Relatório de Auditoria Financeira do Mês"
          subtitle={`${fin.length} lançamento(s) auditado(s) • Saldo: ${formatBRL(totIn - totOut)}`}
          code="AUD-FIN"
          palette={palette}
        />
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="p-3 rounded-lg border" style={{ borderColor: palette.border }}>
            <span className="text-[9.5px] font-bold uppercase text-slate-500">Entradas</span>
            <p className="text-sm font-black text-emerald-700 tabular-nums">{formatBRL(totIn)}</p>
          </div>
          <div className="p-3 rounded-lg border" style={{ borderColor: palette.border }}>
            <span className="text-[9.5px] font-bold uppercase text-slate-500">Saídas</span>
            <p className="text-sm font-black text-rose-700 tabular-nums">{formatBRL(totOut)}</p>
          </div>
          <div className="p-3 rounded-lg border" style={{ borderColor: palette.primary }}>
            <span className="text-[9.5px] font-bold uppercase text-slate-500">Saldo Auditado</span>
            <p className="text-sm font-black tabular-nums">{formatBRL(totIn - totOut)}</p>
          </div>
        </div>
        <table className="w-full border-collapse text-[10px]">
          <thead>
            <tr>
              <th className="p-2 border text-left uppercase" style={thStyle}>Data</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Descrição</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Categoria</th>
              <th className="p-2 border text-right uppercase" style={thStyle}>Valor</th>
            </tr>
          </thead>
          <tbody>
            {fin.map((f, idx) => (
              <tr key={f.id || idx}>
                <td className="p-2 border border-slate-200 tabular-nums">{formatDateBR(f.data_pagamento || f.data_competencia || f.created_at)}</td>
                <td className="p-2 border border-slate-200">{safeText(f.descricao || f.membro_nome || 'Lançamento')}</td>
                <td className="p-2 border border-slate-200">{safeText(f.categoria || 'Geral')}</td>
                <td className="p-2 border border-slate-200 text-right font-bold tabular-nums">{formatBRL(f.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <PrintFooter igreja={igreja} showSignatures leftRole="Conselho Fiscal" rightRole="Tesouraria" />
      </div>
    );
  }

  // =========================================================================
  // AUDITORIA DE LOGS DO SISTEMA
  // =========================================================================
  if (mode === 'rel_auditoria_sistema') {
    const logs: any[] = Array.isArray(data?.logs) ? data.logs : [];
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Relatório de Auditoria e Segurança do Sistema"
          subtitle={`Registros: ${logs.length}${data?.userFilter ? ` • Usuário: ${safeText(data.userFilter)}` : ''}${data?.startDate ? ` • De ${formatDateBR(data.startDate)}` : ''}${data?.endDate ? ` até ${formatDateBR(data.endDate)}` : ''}`}
          code="AUD-SYS"
          palette={palette}
        />
        <table className="w-full border-collapse text-[9.5px]">
          <thead>
            <tr>
              <th className="p-1.5 border text-left uppercase" style={thStyle}>Data / Hora</th>
              <th className="p-1.5 border text-left uppercase" style={thStyle}>Usuário</th>
              <th className="p-1.5 border text-center uppercase" style={thStyle}>Ação</th>
              <th className="p-1.5 border text-left uppercase" style={thStyle}>Módulo / Detalhes</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l, idx) => (
              <tr key={l.id || idx}>
                <td className="p-1.5 border border-slate-200 whitespace-nowrap tabular-nums">
                  {l.data_hora || l.created_at ? new Date(l.data_hora || l.created_at).toLocaleString('pt-BR') : '—'}
                </td>
                <td className="p-1.5 border border-slate-200 font-semibold">{safeText(l.usuario_nome || l.usuario || 'Sistema')}</td>
                <td className="p-1.5 border border-slate-200 text-center font-bold uppercase">{safeText(l.acao || l.tipo || 'LOG')}</td>
                <td className="p-1.5 border border-slate-200">{safeText(l.detalhes || l.descricao || l.mensagem || '—')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <PrintFooter igreja={igreja} />
      </div>
    );
  }

  // =========================================================================
  // RELATÓRIO DE GESTÃO DE FROTAS
  // =========================================================================
  if (mode === 'rel_frotas') {
    const subType = data?.subType || 'resumo';
    const veiculos: any[] = Array.isArray(data?.veiculos) ? data.veiculos : [];
    const despesas: any[] = Array.isArray(data?.despesas) ? data.despesas : [];
    const multas: any[] = Array.isArray(data?.multas) ? data.multas : [];
    const veicManut: any[] = Array.isArray(data?.veiculosManutencao) ? data.veiculosManutencao : [];

    const totalDesp = despesas.reduce((s, d) => s + (Number(d.valor) || 0), 0);
    const totalMultas = multas.reduce((s, m) => s + (Number(m.valor) || 0), 0);

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title={
            veicManut.length > 0
              ? 'Relatório Gerencial de Manutenções de Frota'
              : subType === 'despesas'
              ? 'Relatório de Despesas e Abastecimentos de Frotas'
              : subType === 'multas'
              ? 'Relatório de Controle de Multas e Infrações'
              : 'Relatório Consolidado de Gestão de Frotas'
          }
          subtitle={`${veiculos.length} Veículo(s) • Despesas: ${formatBRL(totalDesp)} • Multas: ${formatBRL(totalMultas)}`}
          code="REL-FROTAS"
          palette={palette}
        />

        {veicManut.length > 0 ? (
          <div className="space-y-4">
            {veicManut.map((vm: any, idx: number) => (
              <div key={idx} className="border rounded-lg p-3 avoid-break" style={{ borderColor: palette.border }}>
                <div className="flex justify-between items-center border-b pb-1.5 mb-2">
                  <strong className="text-xs uppercase">{safeText(vm.veiculo?.modelo || vm.modelo)} — {safeText(vm.veiculo?.placa || vm.placa)}</strong>
                  <strong className="text-xs tabular-nums">{formatBRL(vm.totalGasto || vm.total || 0)}</strong>
                </div>
                <table className="w-full border-collapse text-[9.5px]">
                  <thead>
                    <tr>
                      <th className="p-1.5 border text-left" style={thStyle}>Data</th>
                      <th className="p-1.5 border text-left" style={thStyle}>Serviço / Descrição</th>
                      <th className="p-1.5 border text-right" style={thStyle}>Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(vm.manutencoes || vm.itens || []).map((it: any, i: number) => (
                      <tr key={i}>
                        <td className="p-1.5 border border-slate-200 tabular-nums">{formatDateBR(it.data)}</td>
                        <td className="p-1.5 border border-slate-200">{safeText(it.descricao || it.tipo_servico || it.categoria)}</td>
                        <td className="p-1.5 border border-slate-200 text-right font-bold tabular-nums">{formatBRL(it.valor)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        ) : subType === 'despesas' ? (
          <table className="w-full border-collapse text-[10px]">
            <thead>
              <tr>
                <th className="p-2 border text-left uppercase" style={thStyle}>Data</th>
                <th className="p-2 border text-left uppercase" style={thStyle}>Veículo</th>
                <th className="p-2 border text-left uppercase" style={thStyle}>Categoria / Descrição</th>
                <th className="p-2 border text-right uppercase" style={thStyle}>Valor</th>
              </tr>
            </thead>
            <tbody>
              {despesas.map((d, idx) => (
                <tr key={d.id || idx}>
                  <td className="p-2 border border-slate-200 tabular-nums">{formatDateBR(d.data)}</td>
                  <td className="p-2 border border-slate-200 font-semibold">{safeText(d.veiculo_placa || d.veiculo_nome || '—')}</td>
                  <td className="p-2 border border-slate-200">{safeText(d.categoria || d.tipo)} — {safeText(d.descricao || '')}</td>
                  <td className="p-2 border border-slate-200 text-right font-bold tabular-nums">{formatBRL(d.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : subType === 'multas' ? (
          <table className="w-full border-collapse text-[10px]">
            <thead>
              <tr>
                <th className="p-2 border text-left uppercase" style={thStyle}>Data</th>
                <th className="p-2 border text-left uppercase" style={thStyle}>Veículo / Motorista</th>
                <th className="p-2 border text-left uppercase" style={thStyle}>Infração</th>
                <th className="p-2 border text-center uppercase" style={thStyle}>Status</th>
                <th className="p-2 border text-right uppercase" style={thStyle}>Valor</th>
              </tr>
            </thead>
            <tbody>
              {multas.map((m, idx) => (
                <tr key={m.id || idx}>
                  <td className="p-2 border border-slate-200 tabular-nums">{formatDateBR(m.data)}</td>
                  <td className="p-2 border border-slate-200 font-semibold">{safeText(m.veiculo_placa || m.motorista_nome || '—')}</td>
                  <td className="p-2 border border-slate-200">{safeText(m.descricao || m.infracao || '—')}</td>
                  <td className="p-2 border border-slate-200 text-center font-bold">{safeText(m.status || 'Pendente')}</td>
                  <td className="p-2 border border-slate-200 text-right font-bold tabular-nums">{formatBRL(m.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full border-collapse text-[10px]">
            <thead>
              <tr>
                <th className="p-2 border text-left uppercase" style={thStyle}>Placa</th>
                <th className="p-2 border text-left uppercase" style={thStyle}>Marca / Modelo</th>
                <th className="p-2 border text-center uppercase" style={thStyle}>Ano</th>
                <th className="p-2 border text-right uppercase" style={thStyle}>KM Atual</th>
                <th className="p-2 border text-center uppercase" style={thStyle}>Status</th>
              </tr>
            </thead>
            <tbody>
              {veiculos.map((v, idx) => (
                <tr key={v.id || idx}>
                  <td className="p-2 border border-slate-200 font-mono font-bold uppercase">{safeText(v.placa)}</td>
                  <td className="p-2 border border-slate-200 font-semibold">{safeText(v.marca)} {safeText(v.modelo)}</td>
                  <td className="p-2 border border-slate-200 text-center tabular-nums">{safeText(v.ano || '—')}</td>
                  <td className="p-2 border border-slate-200 text-right tabular-nums">{Number(v.km_atual || v.km || 0).toLocaleString('pt-BR')} km</td>
                  <td className="p-2 border border-slate-200 text-center font-bold">{safeText(v.status || 'Ativo')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <PrintFooter igreja={igreja} showSignatures leftRole="Gestor de Frotas" rightRole="Tesouraria / Administração" />
      </div>
    );
  }

  // =========================================================================
  // FOLHA DE CIFRA MUSICAL (MINISTÉRIO DE LOUVOR & PORTAL REPERTÓRIO)
  // =========================================================================
  if (mode === 'rel_cifra_musica') {
    const song = data?.song || data || {};
    const fontSize = Number(data?.fontSize) || 12;
    const rawLyrics = String(song.letra_cifra || song.cifra || data?.conteudo || '');
    const chordLineRegex = /^\s*([A-G][#b]?(m|maj|min|dim|aug|sus|add)?\d*(\/[A-G][#b]?)?(\s+|$|\(|\))+)+$/;

    return (
      <div className="bg-white text-slate-900">
        <div className="border-b-2 pb-3 mb-4 flex items-end justify-between gap-4" style={{ borderColor: palette.primary }}>
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-widest text-slate-500">
              {safeText(igreja.nome || 'Ministério de Louvor')} • Repertório {safeText(data?.pasta || song.pasta || 'Geral')}
            </p>
            <h1 className="text-xl font-black uppercase text-slate-900 leading-tight mt-0.5">
              {safeText(song.titulo || data?.titulo || 'Cifra de Louvor')}
            </h1>
            <p className="text-xs text-slate-600 font-semibold">
              {safeText(song.artista || data?.subtitulo || 'Ministério de Louvor')}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 text-xs">
            <div className="px-3 py-1.5 rounded-lg border text-center" style={{ borderColor: palette.primary, backgroundColor: palette.accentBg }}>
              <span className="text-[8.5px] font-bold uppercase block text-slate-500">Tom</span>
              <strong className="text-base font-black" style={{ color: palette.primaryDark }}>{safeText(song.tom || 'C')}</strong>
            </div>
            {song.forma_capo && (
              <div className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-center">
                <span className="text-[8.5px] font-bold uppercase block text-slate-500">Forma Capo</span>
                <strong className="text-sm font-black">{safeText(song.forma_capo)}</strong>
              </div>
            )}
            {song.bpm && (
              <div className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-center">
                <span className="text-[8.5px] font-bold uppercase block text-slate-500">BPM</span>
                <strong className="text-sm font-black tabular-nums">{safeText(song.bpm)}</strong>
              </div>
            )}
          </div>
        </div>

        <pre
          className="font-mono whitespace-pre-wrap leading-relaxed text-slate-900"
          style={{ fontSize: `${fontSize}px` }}
        >
          {rawLyrics.split('\n').map((line, i) => {
            const isChord = chordLineRegex.test(line.trim()) && line.trim().length > 0;
            const isSection = /^\s*\[.+\]\s*$/.test(line);
            return (
              <div
                key={i}
                className={
                  isSection
                    ? 'font-sans font-black uppercase text-xs mt-3 mb-1 tracking-wider'
                    : isChord
                    ? 'font-extrabold'
                    : ''
                }
                style={isChord || isSection ? { color: palette.primaryDark } : undefined}
              >
                {line || ' '}
              </div>
            );
          })}
        </pre>

        <PrintFooter igreja={igreja} />
      </div>
    );
  }

  // =========================================================================
  // ESCALA DE COMPROMISSOS DO MEMBRO
  // =========================================================================
  if (mode === 'membro_escala_print') {
    const membro = data?.membro || {};
    const allTarefas: any[] = Array.isArray(data?.tarefas) ? data.tarefas : [];
    const minhas = allTarefas.filter(
      (t) =>
        String(t.membro_id) === String(membro.id) ||
        String(t.responsavel_id) === String(membro.id) ||
        (Array.isArray(t.participantes) && t.participantes.includes(membro.id))
    );
    const list = minhas.length > 0 ? minhas : allTarefas;

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Escala Individual de Compromissos e Tarefas"
          subtitle={`Obreiro / Membro: ${safeText(membro.nome || '—')} • Cargo: ${safeText(membro.cargo || 'Membro')}`}
          code="ESC-MEM"
          palette={palette}
        />
        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr>
              <th className="p-2 border text-left uppercase" style={thStyle}>Data</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Compromisso / Atividade</th>
              <th className="p-2 border text-left uppercase" style={thStyle}>Departamento / Local</th>
              <th className="p-2 border text-center uppercase" style={thStyle}>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.map((t, idx) => (
              <tr key={t.id || idx}>
                <td className="p-2 border border-slate-200 tabular-nums whitespace-nowrap">{formatDateBR(t.data || t.prazo)} {safeText(t.hora || '')}</td>
                <td className="p-2 border border-slate-200 font-semibold">{safeText(t.titulo || t.descricao || 'Compromisso')}</td>
                <td className="p-2 border border-slate-200">{safeText(t.departamento || t.local || 'Templo Sede')}</td>
                <td className="p-2 border border-slate-200 text-center font-bold">{safeText(t.status || 'Agendado')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <PrintFooter igreja={igreja} />
      </div>
    );
  }

  // =========================================================================
  // RELATÓRIO DE CÉLULA
  // =========================================================================
  if (mode === 'celula_relatorio') {
    const rel = data?.relatorio || {};
    const cel = data?.celula || {};
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title={`Relatório de Reunião de Célula — ${safeText(cel.nome || 'Célula')}`}
          subtitle={`Data: ${formatDateBR(rel.data)} • Líder: ${safeText(cel.lider || '—')} • Local: ${safeText(cel.endereco || cel.local || '—')}`}
          code="REL-CEL"
          palette={palette}
        />
        <div className="grid grid-cols-3 gap-3 mb-5 text-xs">
          <div className="p-3 border rounded-lg" style={{ borderColor: palette.border }}>
            <span className="text-[9px] font-bold uppercase text-slate-500 block">Presentes (Membros)</span>
            <strong className="text-base tabular-nums">{Array.isArray(rel.presentes) ? rel.presentes.length : safeText(rel.qtd_membros ?? '—')}</strong>
          </div>
          <div className="p-3 border rounded-lg" style={{ borderColor: palette.border }}>
            <span className="text-[9px] font-bold uppercase text-slate-500 block">Visitantes</span>
            <strong className="text-base tabular-nums">{Array.isArray(rel.visitantes) ? rel.visitantes.length : safeText(rel.qtd_visitantes ?? '0')}</strong>
          </div>
          <div className="p-3 border rounded-lg" style={{ borderColor: palette.border }}>
            <span className="text-[9px] font-bold uppercase text-slate-500 block">Oferta da Reunião</span>
            <strong className="text-base tabular-nums">{formatBRL(rel.oferta || 0)}</strong>
          </div>
        </div>
        <div className="border rounded-lg p-4 text-xs leading-relaxed whitespace-pre-wrap" style={{ borderColor: palette.border }}>
          <h3 className="font-bold uppercase text-[10px] text-slate-500 mb-2">Resumo da Reunião / Palavra Ministrada</h3>
          {safeText(rel.relatorio || rel.observacoes || 'Sem resumo registrado.')}
        </div>
        <PrintFooter igreja={igreja} showSignatures leftRole="Líder da Célula" rightRole="Supervisão de Células" />
      </div>
    );
  }

  // =========================================================================
  // LIVRO DE ATAS / ASSENTAMENTO NOTARIAL / ATA PASTORAL
  // =========================================================================
  if (mode === 'livro_ata_registro' || mode === 'secretaria_livro_atas' || mode === 'pastor_ata') {
    const item = data?.item || data || {};
    const titulo = safeText(item.titulo || item.assunto || (mode === 'secretaria_livro_atas' ? 'Assentamento de Consagração Ministerial' : 'Registro Oficial em Livro de Atas'));
    const corpo = safeText(
      item.conteudo ||
        item.texto ||
        item.pauta ||
        (data?.membro
          ? `Aos ${formatDataExtensoBR()}, reunida a diretoria e o ministério da ${safeText(igreja.nome)}, lavrou-se o presente assentamento registrando a aprovação e consagração ministerial de ${safeText(data.membro.nome)} ao cargo de ${safeText(data.extra?.cargo || data.membro.cargo || 'Obreiro')}.`
          : '')
    );
    const hash = safeText(item.hash || data?.docHash || `ATA-${new Date().getFullYear()}`);

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title={titulo}
          subtitle={`${item.livro ? `Livro ${safeText(item.livro)} • ` : ''}${item.folha ? `Folha ${safeText(item.folha)} • ` : ''}Data: ${formatDateBR(item.data || item.created_at)}`}
          code={hash}
          palette={palette}
        />
        <div className="font-serif text-[13px] leading-[1.95] text-justify whitespace-pre-wrap px-2 min-h-[380px]">
          {corpo}
        </div>
        <PrintFooter igreja={igreja} docHash={hash} showSignatures leftRole="Pastor Presidente" rightRole="Secretário(a) da Mesa" />
      </div>
    );
  }

  // =========================================================================
  // SECRETARIA INTEGRADA (CONTATO, LISTA CONTATOS, EVENTO ÚNICO)
  // =========================================================================
  if (mode === 'ficha_secretaria_contato') {
    const c = data?.contato || {};
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader igreja={igreja} title="Ficha de Contato — Secretaria Integrada" subtitle={safeText(c.nome || 'Contato')} code="SEC-CNT" palette={palette} />
        <div className="grid grid-cols-2 gap-3 text-xs border rounded-lg p-4" style={{ borderColor: palette.border }}>
          <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Nome / Razão</span><strong>{safeText(c.nome)}</strong></div>
          <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Categoria / Vínculo</span><strong>{safeText(c.categoria || c.tipo || '—')}</strong></div>
          <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Telefone / WhatsApp</span><strong>{safeText(c.telefone || '—')}</strong></div>
          <div><span className="text-[9px] font-bold uppercase text-slate-500 block">E-mail</span><strong>{safeText(c.email || '—')}</strong></div>
          <div className="col-span-2"><span className="text-[9px] font-bold uppercase text-slate-500 block">Endereço</span><strong>{safeText([c.endereco, c.cidade, c.uf].filter(Boolean).join(', ') || '—')}</strong></div>
          <div className="col-span-2"><span className="text-[9px] font-bold uppercase text-slate-500 block">Observações</span><p className="whitespace-pre-wrap mt-1">{safeText(c.observacoes || c.notas || '—')}</p></div>
        </div>
        <PrintFooter igreja={igreja} />
      </div>
    );
  }

  if (mode === 'rel_secretaria_contatos') {
    const contatos: any[] = Array.isArray(data?.contatos) ? data.contatos : [];
    const cols: string[] = Array.isArray(data?.colunasSelecionadas) && data.colunasSelecionadas.length > 0
      ? data.colunasSelecionadas
      : ['nome', 'categoria', 'telefone', 'email', 'cidade'];
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader igreja={igreja} title="Relatório de Contatos — Secretaria Integrada" subtitle={`${contatos.length} contato(s) selecionado(s)`} code="SEC-LISTA" palette={palette} />
        <table className="w-full border-collapse text-[10px]">
          <thead>
            <tr>
              {cols.map((col) => (
                <th key={col} className="p-2 border text-left uppercase" style={thStyle}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {contatos.map((c, idx) => (
              <tr key={c.id || idx}>
                {cols.map((col) => (
                  <td key={col} className="p-2 border border-slate-200">{safeText(c[col] || '—')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <PrintFooter igreja={igreja} />
      </div>
    );
  }

  if (mode === 'rel_evento_unico') {
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader igreja={igreja} title={safeText(data?.titulo || 'Comunicado de Evento Oficial')} subtitle={`Data: ${formatDateBR(data?.data)} ${data?.hora ? `às ${safeText(data.hora)}` : ''}`} code="SEC-EVT" palette={palette} />
        <div className="border rounded-xl p-5 space-y-3 text-xs" style={{ borderColor: palette.border }}>
          <p><strong>Local:</strong> {safeText(data?.local || 'Templo Sede')}</p>
          {data?.responsavel && <p><strong>Responsável / Departamento:</strong> {safeText(data.responsavel)}</p>}
          <div className="pt-2 border-t border-slate-200 whitespace-pre-wrap leading-relaxed">
            {safeText(data?.descricao || data?.observacoes || 'Evento oficial da agenda da igreja.')}
          </div>
        </div>
        <PrintFooter igreja={igreja} />
      </div>
    );
  }

  // =========================================================================
  // DP & CONTABILIDADE (CONTRACHEQUE, LOTE, LISTAS, VOLUNTARIADO, RESCISÃO)
  // =========================================================================
  if (mode === 'dp_contracheque' || mode === 'dp_contracheque_lote') {
    const slips = mode === 'dp_contracheque_lote'
      ? (Array.isArray(data?.slips) ? data.slips : [])
      : [{ ...(data?.slip || {}), _colab: data?.colaborador }];
    const colabs: any[] = Array.isArray(data?.colaboradores) ? data.colaboradores : [];

    return (
      <div className="bg-white text-slate-900 space-y-8">
        {slips.map((slip: any, idx: number) => {
          const colab = slip._colab || slip.colaborador || colabs.find((c) => String(c.id) === String(slip.colaborador_id)) || {};
          const salarioBase = Number(slip.salario_base || colab.salario_base || colab.salario || 0);
          const proventos = Number(slip.total_proventos || slip.bruto || salarioBase);
          const descontos = Number(slip.total_descontos || (Number(slip.inss || 0) + Number(slip.irrf || 0) + Number(slip.outros_descontos || 0)));
          const liquido = Number(slip.salario_liquido ?? slip.liquido ?? (proventos - descontos));
          const refLabel = safeText(data?.mesReferenciaExtenso || slip.mes_referencia || 'Competência');

          return (
            <div key={slip.id || idx} className="border-2 border-slate-800 rounded-lg p-5 avoid-break">
              <div className="flex justify-between items-start border-b-2 border-slate-800 pb-3 mb-3">
                <div>
                  <p className="text-xs font-black uppercase">{safeText(igreja.nome || 'Empregador')}</p>
                  <p className="text-[10px] text-slate-600">CNPJ: {safeText(igreja.cnpj || '—')}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-black uppercase">Recibo de Pagamento / Holerite</p>
                  <p className="text-[10px] font-bold uppercase text-slate-600">{refLabel}</p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-[10px] bg-slate-50 border border-slate-300 rounded p-2.5 mb-3">
                <div className="col-span-2"><span className="text-[8.5px] font-bold uppercase text-slate-500 block">Colaborador / Ministro</span><strong>{safeText(colab.nome || slip.colaborador_nome || '—')}</strong></div>
                <div><span className="text-[8.5px] font-bold uppercase text-slate-500 block">CPF</span><strong>{safeText(colab.cpf || '—')}</strong></div>
                <div><span className="text-[8.5px] font-bold uppercase text-slate-500 block">Cargo / Regime</span><strong>{safeText(colab.cargo || colab.regime || '—')}</strong></div>
              </div>

              <table className="w-full border-collapse text-[10px] mb-3">
                <thead>
                  <tr>
                    <th className="p-1.5 border text-left uppercase" style={thStyle}>Cód</th>
                    <th className="p-1.5 border text-left uppercase" style={thStyle}>Descrição</th>
                    <th className="p-1.5 border text-right uppercase" style={thStyle}>Vencimentos</th>
                    <th className="p-1.5 border text-right uppercase" style={thStyle}>Descontos</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="p-1.5 border border-slate-200 font-mono">001</td>
                    <td className="p-1.5 border border-slate-200 font-semibold">{colab.regime === 'Prebenda' ? 'Prebenda Pastoral / Sustento Ministerial' : 'Salário Base / Remuneração Mensal'}</td>
                    <td className="p-1.5 border border-slate-200 text-right tabular-nums">{formatBRL(salarioBase)}</td>
                    <td className="p-1.5 border border-slate-200 text-right tabular-nums">—</td>
                  </tr>
                  {Number(slip.adicionais || slip.horas_extras || 0) > 0 && (
                    <tr>
                      <td className="p-1.5 border border-slate-200 font-mono">002</td>
                      <td className="p-1.5 border border-slate-200">Adicionais / Gratificações / Horas Extras</td>
                      <td className="p-1.5 border border-slate-200 text-right tabular-nums">{formatBRL(Number(slip.adicionais || 0) + Number(slip.horas_extras || 0))}</td>
                      <td className="p-1.5 border border-slate-200 text-right tabular-nums">—</td>
                    </tr>
                  )}
                  {Number(slip.inss || 0) > 0 && (
                    <tr>
                      <td className="p-1.5 border border-slate-200 font-mono">101</td>
                      <td className="p-1.5 border border-slate-200">INSS Previdência Oficial</td>
                      <td className="p-1.5 border border-slate-200 text-right tabular-nums">—</td>
                      <td className="p-1.5 border border-slate-200 text-right tabular-nums">{formatBRL(slip.inss)}</td>
                    </tr>
                  )}
                  {Number(slip.irrf || 0) > 0 && (
                    <tr>
                      <td className="p-1.5 border border-slate-200 font-mono">102</td>
                      <td className="p-1.5 border border-slate-200">IRRF Imposto de Renda Retido na Fonte</td>
                      <td className="p-1.5 border border-slate-200 text-right tabular-nums">—</td>
                      <td className="p-1.5 border border-slate-200 text-right tabular-nums">{formatBRL(slip.irrf)}</td>
                    </tr>
                  )}
                  {Number(slip.outros_descontos || 0) > 0 && (
                    <tr>
                      <td className="p-1.5 border border-slate-200 font-mono">109</td>
                      <td className="p-1.5 border border-slate-200">Outros Descontos / Vale Transporte / Adiantamento</td>
                      <td className="p-1.5 border border-slate-200 text-right tabular-nums">—</td>
                      <td className="p-1.5 border border-slate-200 text-right tabular-nums">{formatBRL(slip.outros_descontos)}</td>
                    </tr>
                  )}
                </tbody>
              </table>

              <div className="grid grid-cols-3 gap-3 bg-slate-100 border border-slate-300 rounded p-2.5 text-xs">
                <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Total Vencimentos</span><strong className="tabular-nums">{formatBRL(proventos)}</strong></div>
                <div><span className="text-[9px] font-bold uppercase text-slate-500 block">Total Descontos</span><strong className="tabular-nums text-rose-700">{formatBRL(descontos)}</strong></div>
                <div className="text-right"><span className="text-[9px] font-bold uppercase text-slate-600 block">Valor Líquido a Receber</span><strong className="text-base tabular-nums">{formatBRL(liquido)}</strong></div>
              </div>

              <div className="mt-4 pt-3 border-t border-dashed border-slate-400 flex justify-between items-end text-[9.5px]">
                <span>Declaro ter recebido a importância líquida discriminada neste recibo.</span>
                <div className="text-right">
                  <span className="block mb-3">Data: ____/____/________</span>
                  <span className="border-t border-slate-700 pt-1 inline-block min-w-[200px] text-center font-bold uppercase">
                    Assinatura do Colaborador
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (mode === 'dp_funcionarios_lista') {
    const colabs: any[] = Array.isArray(data?.colaboradores) ? data.colaboradores : [];
    const folhas: any[] = Array.isArray(data?.folhas) ? data.folhas : [];
    const isFolha = data?.reportType === 'folha_analitica';
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title={isFolha ? 'Relatório Analítico da Folha de Pagamento' : 'Relatório de Colaboradores & Prebendas — DP'}
          subtitle={`Competência: ${safeText(data?.selectedMonth || data?.reportParams?.ano || 'Atual')} • ${isFolha ? folhas.length : colabs.length} registro(s)`}
          code="DP-REL"
          palette={palette}
        />
        {isFolha ? (
          <table className="w-full border-collapse text-[10px]">
            <thead>
              <tr>
                <th className="p-2 border text-left uppercase" style={thStyle}>Competência</th>
                <th className="p-2 border text-left uppercase" style={thStyle}>Colaborador</th>
                <th className="p-2 border text-right uppercase" style={thStyle}>Bruto</th>
                <th className="p-2 border text-right uppercase" style={thStyle}>Descontos</th>
                <th className="p-2 border text-right uppercase" style={thStyle}>Líquido</th>
              </tr>
            </thead>
            <tbody>
              {folhas.map((f, idx) => (
                <tr key={f.id || idx}>
                  <td className="p-2 border border-slate-200 tabular-nums">{safeText(f.mes_referencia || '—')}</td>
                  <td className="p-2 border border-slate-200 font-semibold">{safeText(f.colaborador?.nome || f.colaborador_nome || '—')}</td>
                  <td className="p-2 border border-slate-200 text-right tabular-nums">{formatBRL(f.total_proventos || f.salario_base || 0)}</td>
                  <td className="p-2 border border-slate-200 text-right tabular-nums text-rose-700">{formatBRL(f.total_descontos || 0)}</td>
                  <td className="p-2 border border-slate-200 text-right font-bold tabular-nums">{formatBRL(f.salario_liquido || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full border-collapse text-[10px]">
            <thead>
              <tr>
                <th className="p-2 border text-left uppercase" style={thStyle}>Nome</th>
                <th className="p-2 border text-left uppercase" style={thStyle}>CPF</th>
                <th className="p-2 border text-left uppercase" style={thStyle}>Cargo / Regime</th>
                <th className="p-2 border text-right uppercase" style={thStyle}>Salário / Prebenda</th>
              </tr>
            </thead>
            <tbody>
              {colabs.map((c, idx) => (
                <tr key={c.id || idx}>
                  <td className="p-2 border border-slate-200 font-semibold">{safeText(c.nome)}</td>
                  <td className="p-2 border border-slate-200 tabular-nums">{safeText(c.cpf || '—')}</td>
                  <td className="p-2 border border-slate-200">{safeText(c.cargo || '—')} ({safeText(c.regime || 'CLT')})</td>
                  <td className="p-2 border border-slate-200 text-right font-bold tabular-nums">{formatBRL(c.salario_base || c.salario || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <PrintFooter igreja={igreja} showSignatures leftRole="Departamento Pessoal" rightRole="Tesouraria / Pastor Presidente" />
      </div>
    );
  }

  if (mode === 'dp_termo_voluntariado') {
    const colab = data?.colaborador || {};
    const contrato = data?.contrato || {};
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Termo de Adesão ao Serviço Voluntário (Lei nº 9.608/98)"
          subtitle={`Voluntário(a): ${safeText(colab.nome || contrato.titulo || '—')}`}
          code="DP-VOL-9608"
          palette={palette}
        />
        <div className="font-serif text-[12.5px] leading-[1.85] text-justify space-y-4 px-2">
          <p>
            Pelo presente instrumento particular de <strong>Termo de Adesão ao Serviço Voluntário</strong>, nos termos da Lei Federal nº 9.608, de 18 de fevereiro de 1998, de um lado <strong>{safeText(igreja.nome || 'Instituição Religiosa')}</strong>, inscrita no CNPJ sob nº <strong>{safeText(igreja.cnpj || '—')}</strong>, e de outro lado <strong>{safeText(colab.nome || 'Voluntário')}</strong>, portador(a) do CPF nº <strong>{safeText(colab.cpf || '—')}</strong>, exercendo a atividade voluntária de <strong>{safeText(colab.cargo || 'Voluntário Ministerial')}</strong>, acordam as seguintes condições:
          </p>
          <p className="whitespace-pre-wrap">
            {safeText(
              contrato.clausulas ||
                contrato.descricao ||
                'O serviço voluntário ora pactuado é prestado de forma espontânea, sem fins lucrativos e não gera vínculo empregatício, nem obrigação de natureza trabalhista, previdenciária ou afim, conforme Art. 1º, parágrafo único da Lei nº 9.608/98.'
            )}
          </p>
          <p className="text-right text-xs font-sans text-slate-600 pt-4">
            {safeText(igreja.cidade || 'Brasil')}, {formatDataExtensoBR()}.
          </p>
        </div>
        <PrintFooter igreja={igreja} showSignatures leftName={safeText(colab.nome)} leftRole="Assinatura do Voluntário(a)" rightRole="Representante Legal da Igreja" />
      </div>
    );
  }

  if (mode === 'dp_rescisao_trct') {
    const colab = data?.colaborador || {};
    const resc = data?.rescisao || {};
    const res = resc.resultado || {};
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Termo de Rescisão de Contrato de Trabalho (TRCT — Demonstrativo)"
          subtitle={`Colaborador: ${safeText(colab.nome)} • CPF: ${safeText(colab.cpf || '—')} • Admissão: ${formatDateBR(resc.dataAdmissao)}`}
          code="DP-TRCT"
          palette={palette}
        />
        <div className="grid grid-cols-3 gap-3 mb-4 text-xs">
          <div className="p-3 border rounded-lg" style={{ borderColor: palette.border }}>
            <span className="text-[9px] font-bold uppercase text-slate-500 block">Salário Base</span>
            <strong className="text-sm tabular-nums">{formatBRL(resc.salarioBase || 0)}</strong>
          </div>
          <div className="p-3 border rounded-lg" style={{ borderColor: palette.border }}>
            <span className="text-[9px] font-bold uppercase text-slate-500 block">Total Verbas Brutas</span>
            <strong className="text-sm tabular-nums text-emerald-700">{formatBRL(res.totalBruto || res.bruto || 0)}</strong>
          </div>
          <div className="p-3 border rounded-lg" style={{ borderColor: palette.primary }}>
            <span className="text-[9px] font-bold uppercase text-slate-500 block">Total Líquido Rescisório</span>
            <strong className="text-sm tabular-nums">{formatBRL(res.totalLiquido || res.liquido || 0)}</strong>
          </div>
        </div>
        <table className="w-full border-collapse text-[10px]">
          <thead>
            <tr>
              <th className="p-2 border text-left uppercase" style={thStyle}>Rubrica Rescisória</th>
              <th className="p-2 border text-right uppercase" style={thStyle}>Valor (R$)</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(res)
              .filter(([, v]) => typeof v === 'number' || typeof v === 'string')
              .map(([k, v]) => (
                <tr key={k}>
                  <td className="p-2 border border-slate-200 font-semibold capitalize">{k.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}</td>
                  <td className="p-2 border border-slate-200 text-right tabular-nums font-bold">
                    {typeof v === 'number' ? formatBRL(v) : safeText(v)}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        <PrintFooter igreja={igreja} showSignatures leftName={safeText(colab.nome)} leftRole="Assinatura do Empregado" rightRole="Empregador / DP" />
      </div>
    );
  }

  // =========================================================================
  // MINISTÉRIO DA FAMÍLIA (IA ACONSELHAMENTO & CULTO DOMÉSTICO)
  // =========================================================================
  if (mode === 'rel_ia_aconselhamento' || mode === 'rel_ia_culto_domestico') {
    const isDev = mode === 'rel_ia_culto_domestico';
    const dev = data?.devResult || {};
    const title = isDev
      ? safeText(dev.titulo_devocional || 'Roteiro de Culto Doméstico')
      : `Estratégia Pastoral de Aconselhamento — ${safeText(data?.familia?.nome || 'Família')}`;
    const bodyText = isDev
      ? [
          dev.versiculo_chave ? `VERSÍCULO-CHAVE:\n${dev.versiculo_chave}` : '',
          dev.reflexao ? `REFLEXÃO BÍBLICA:\n${dev.reflexao}` : '',
          Array.isArray(dev.perguntas) ? `PERGUNTAS PARA DIÁLOGO EM FAMÍLIA:\n${dev.perguntas.map((p: string, i: number) => `${i + 1}. ${p}`).join('\n')}` : '',
          dev.oracao_final ? `ORAÇÃO FINAL:\n${dev.oracao_final}` : '',
          typeof dev === 'string' ? dev : '',
        ]
          .filter(Boolean)
          .join('\n\n')
      : typeof data?.strategy === 'string'
      ? data.strategy
      : JSON.stringify(data?.strategy || {}, null, 2);

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader igreja={igreja} title={title} subtitle="Ministério da Família • Documento Pastoral" code={isDev ? 'FAM-DEV' : 'FAM-ACO'} palette={palette} />
        <div className="text-xs leading-relaxed whitespace-pre-wrap">{bodyText}</div>
        <PrintFooter igreja={igreja} />
      </div>
    );
  }

  // =========================================================================
  // EBD IMPRIMIR LIÇÃO & APOSTILA DE TEOLOGIA
  // =========================================================================
  if (mode === 'rel_ebd_imprimir' || mode === 'rel_apostila') {
    const title = safeText(data?.titulo_licao || data?.titulo || data?.title || 'Material Didático Oficial GIPP');
    const sub = safeText(data?.revista || data?.subtitulo || data?.modulo || 'Estudo Bíblico e Teológico');
    const body = safeText(
      data?.conteudo_estudo ||
        data?.conteudo ||
        data?.texto ||
        (Array.isArray(data?.paginas) ? data.paginas.map((p: any) => `${p.titulo || ''}\n${p.conteudo || p.texto || ''}`).join('\n\n') : '')
    );
    return (
      <div className="bg-white text-slate-900">
        <PrintHeader igreja={igreja} title={title} subtitle={sub} code={mode === 'rel_apostila' ? 'TEO-APO' : 'EBD-LIC'} palette={palette} />
        <div className="text-xs leading-[1.85] whitespace-pre-wrap text-justify">{body}</div>
        <PrintFooter igreja={igreja} />
      </div>
    );
  }

  // =========================================================================
  // MÓDULO DESENVOLVEDOR (NF SERVIÇO & CONTRATO SAAS)
  // =========================================================================
  if (mode === 'nf_servico' || mode === 'contrato_saas') {
    const tenant = data?.tenant || {};
    const contrato = data?.contrato || {};
    const valor = Number(data?.valor || contrato.valor || 0);

    if (mode === 'nf_servico') {
      return (
        <div className="bg-white text-slate-900">
          <PrintHeader igreja={igreja} title="Demonstrativo / Fatura de Licença de Software SaaS — GIPP" subtitle={`Licenciado: ${safeText(tenant.nome || tenant.igreja || 'Igreja Cliente')}`} code="GIPP-NF" palette={palette} />
          <div className="border rounded-xl p-5 space-y-3 text-xs" style={{ borderColor: palette.border }}>
            <div className="flex justify-between"><span><strong>Plano Contratado:</strong> {safeText(tenant.plano || 'Avançado').toUpperCase()}</span><strong className="text-base tabular-nums">{formatBRL(valor)}</strong></div>
            <p><strong>Valor por Extenso:</strong> {valorPorExtenso(valor)}</p>
            <p><strong>Descrição do Serviço:</strong> Licenciamento mensal de uso da plataforma GIPP — Gestão Integrada de Igrejas, hospedagem em nuvem, suporte técnico e atualizações contínuas.</p>
          </div>
          <PrintFooter igreja={igreja} showSignatures leftRole="GIPP Sistemas — Licenciante" rightRole="Responsável Contratante" />
        </div>
      );
    }

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader igreja={igreja} title="Contrato de Licenciamento de Software SaaS — Sistema GIPP" subtitle={`Contratante: ${safeText(tenant.nome || 'Igreja')} • Plano ${safeText(contrato.plano || 'Avançado').toUpperCase()}`} code={safeText(contrato.hash_assinatura || 'GIPP-SAAS')} palette={palette} />
        <div className="font-serif text-xs leading-[1.85] text-justify space-y-3">
          <p><strong>CONTRATANTE:</strong> {safeText(tenant.nome || igreja.nome)}, representada por {safeText(contrato.cargo_contratante || 'Pastor Presidente')}.</p>
          <p><strong>OBJETO:</strong> Licenciamento de uso não exclusivo do sistema de gestão eclesiástica <strong>GIPP</strong> no plano <strong>{safeText(contrato.plano || 'Avançado')}</strong>, pelo valor mensal de <strong>{formatBRL(valor)}</strong> ({valorPorExtenso(valor)}), com vencimento todo dia <strong>{safeText(contrato.vencimento_dia || 10)}</strong>.</p>
          {contrato.assinatura_grafica && (
            <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-sans font-bold uppercase text-slate-500">Assinatura Digital Registrada</p>
                <img src={contrato.assinatura_grafica} alt="Assinatura" className="h-16 object-contain mt-1" />
                <p className="font-mono text-[9px] text-slate-500">Hash: {safeText(contrato.hash_assinatura)}</p>
              </div>
              <QrCodeImg value={`GIPP-SAAS|${safeText(contrato.hash_assinatura)}|${safeText(tenant.nome)}`} size={64} />
            </div>
          )}
        </div>
        <PrintFooter igreja={igreja} docHash={safeText(contrato.hash_assinatura)} />
      </div>
    );
  }

  return null;
};
