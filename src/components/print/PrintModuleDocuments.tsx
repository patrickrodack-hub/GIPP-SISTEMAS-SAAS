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
import { SeloOficialGipp } from './SeloOficialGipp';
import { BODAS_CATALOGO, BodaInfo, getBodaInfoByYears } from '../../data/bodasData';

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
  // FOLHA DE PONTO (DP & CONTABILIDADE — dp_folha_ponto, dp_folha_ponto_lote, mode === true ou data.tipo === 'Ponto')
  // =========================================================================
  if (
    mode === true ||
    mode === 'dp_folha_ponto' ||
    mode === 'dp_folha_ponto_lote' ||
    data?.tipo === 'Ponto'
  ) {
    const mesesExtenso = [
      'Janeiro',
      'Fevereiro',
      'Março',
      'Abril',
      'Maio',
      'Junho',
      'Julho',
      'Agosto',
      'Setembro',
      'Outubro',
      'Novembro',
      'Dezembro',
    ];

    const formatCompetencia = (mesRaw?: string) => {
      if (!mesRaw) return 'Mês Atual';
      if (/^\d{4}-\d{2}/.test(mesRaw)) {
        const [y, m] = mesRaw.split('-');
        const mIdx = Math.max(0, Math.min(11, parseInt(m, 10) - 1));
        return `${m}/${y} (${mesesExtenso[mIdx]} de ${y})`;
      }
      return safeText(mesRaw);
    };

    const sheets: any[] =
      Array.isArray(data?.sheets) && data.sheets.length > 0
        ? data.sheets
        : [
            {
              colaboradorObj: data?.colaboradorObj || {},
              colaborador: data?.colaborador || data?.colaboradorObj?.nome || 'Colaborador',
              escala: data?.escala || 'Escala Padrão (08:00 às 12:00 / 13:00 às 17:00)',
              mes: data?.mes || data?.selectedMonth || '',
              modo: data?.modo || 'preenchido',
              rows: Array.isArray(data?.rows) ? data.rows : [],
              summary: data?.summary || null,
            },
          ];

    return (
      <div className="bg-white text-slate-900 space-y-6 select-text">
        {sheets.map((sheet: any, sheetIdx: number) => {
          const isBlank = sheet.modo === 'em_branco';
          const colabObj = sheet.colaboradorObj || {};
          const colabNome = safeText(
            colabObj.nome || sheet.colaborador || 'COLABORADOR NÃO IDENTIFICADO'
          );
          const colabCargo = safeText(
            colabObj.cargo ||
              (colabObj.tipo === 'pastor'
                ? 'Ministro do Evangelho / Pastor'
                : 'Colaborador / Obreiro')
          );
          const colabCpf = safeText(colabObj.cpf || '000.000.000-00');
          const colabMatricula = colabObj.matricula || colabObj.codigo || String(sheetIdx + 1).padStart(6, '0');
          const colabDepto = safeText(
            colabObj.departamento ||
              (colabObj.tipo === 'pastor' ? 'MINISTERIAL / ECLESIÁSTICO' : 'ADMINISTRATIVO / OPERACIONAL')
          ).toUpperCase();
          const colabRegime = safeText(
            colabObj.regime || (colabObj.tipo === 'pastor' ? 'PREBENDA MINISTERIAL' : 'CLT / MENSALISTA')
          ).toUpperCase();
          const colabAdmissao = colabObj.data_admissao || colabObj.admissao
            ? formatDateBR(colabObj.data_admissao || colabObj.admissao)
            : '—';
          const colabLotacao = safeText(
            colabObj.congregacao_nome || colabObj.lotacao || igreja?.nome || 'SEDE ADMINISTRATIVA'
          ).toUpperCase();
          const escalaStr = safeText(
            sheet.escala || colabObj.horario_trabalho || '08:00 às 12:00 • 13:00 às 17:00 (44h Semanais)'
          );
          const competenciaStr = formatCompetencia(sheet.mes || data?.mes);

          const rows: any[] = Array.isArray(sheet.rows) ? sheet.rows : [];

          // Consolidação automática dos indicadores do mês (idêntico aos 5 cards da tela)
          let calcTrabalhados = 0;
          let calcFaltas = 0;
          let calcAtestados = 0;
          let calcExtras = 0;
          let calcNegativas = 0;
          let calcHorasTotais = 0;

          rows.forEach((r) => {
            const tipo = r.tipo_registro || '';
            const hrs = Number(r.horas_trabalhadas ?? r.workedHours ?? 0);
            const isSun = Boolean(r.isSunday);

            if (tipo === 'falta') {
              calcFaltas += 1;
              calcNegativas += 8;
            } else if (tipo === 'atestado') {
              calcAtestados += 1;
            } else if (tipo === 'folga') {
              if (hrs > 0) {
                calcExtras += hrs;
                calcHorasTotais += hrs;
              }
            } else if (tipo === 'trabalhado' || (r.entrada && r.saida && !r.entrada.includes('_'))) {
              calcTrabalhados += 1;
              calcHorasTotais += hrs;
              if (isSun) {
                calcExtras += hrs;
              } else if (hrs > 8) {
                calcExtras += hrs - 8;
              } else if (hrs > 0 && hrs < 8) {
                calcNegativas += 8 - hrs;
              }
            }
          });

          const sum = sheet.summary || {
            totalTrabalhados: calcTrabalhados,
            totalFaltas: calcFaltas,
            totalAtestados: calcAtestados,
            totalExtras: calcExtras,
            totalNegativas: calcNegativas,
            totalHorasTrabalhadas: calcHorasTotais,
          };

          const totalHorasMes = Number(sum.totalHorasTrabalhadas ?? calcHorasTotais ?? 0);

          return (
            <div
              key={colabObj.id || sheetIdx}
              className={sheetIdx > 0 ? 'break-before-page pt-2' : ''}
            >
              <PrintHeader
                igreja={igreja}
                title={
                  isBlank
                    ? 'Folha Individual de Ponto — Formulário para Preenchimento'
                    : 'Relatório de Folha Individual de Ponto (Espelho Mensal)'
                }
                subtitle={`Competência: ${competenciaStr} • Modalidade: ${
                  isBlank ? 'Formulário em Branco p/ Apontamento Manual' : 'Folha Consolidada com Dados Preenchidos'
                }`}
                code={isBlank ? 'REL-DP-PONTO-FORM' : 'REL-DP-PONTO'}
                palette={palette}
                compact
              />

              {/* QUADRO DE IDENTIFICAÇÃO DO COLABORADOR E ESCALA */}
              <div
                className="border rounded-lg p-2.5 mb-2.5 text-[9.5px] avoid-break"
                style={{ borderColor: palette.border, backgroundColor: palette.primaryLight }}
              >
                <div className="grid grid-cols-12 gap-x-3 gap-y-1.5">
                  <div className="col-span-2">
                    <span className="text-[8px] font-bold uppercase text-slate-500 block leading-none">
                      Matrícula
                    </span>
                    <strong className="text-[10px] text-slate-900 font-mono">
                      {safeText(String(colabMatricula).padStart(6, '0'))}
                    </strong>
                  </div>
                  <div className="col-span-5">
                    <span className="text-[8px] font-bold uppercase text-slate-500 block leading-none">
                      Colaborador(a) / Obreiro(a)
                    </span>
                    <strong className="text-[10.5px] text-slate-950 uppercase truncate block">
                      {colabNome}
                    </strong>
                  </div>
                  <div className="col-span-3">
                    <span className="text-[8px] font-bold uppercase text-slate-500 block leading-none">
                      Cargo / Função
                    </span>
                    <strong className="text-[10px] text-slate-900 truncate block">
                      {colabCargo}
                    </strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[8px] font-bold uppercase text-slate-500 block leading-none">
                      CPF
                    </span>
                    <strong className="text-[10px] text-slate-900 tabular-nums">
                      {colabCpf}
                    </strong>
                  </div>

                  <div className="col-span-3 pt-1 border-t border-slate-200/80">
                    <span className="text-[8px] font-bold uppercase text-slate-500 block leading-none">
                      Departamento / Lotação
                    </span>
                    <span className="text-[9.5px] font-semibold text-slate-800 truncate block">
                      {colabDepto} • {colabLotacao}
                    </span>
                  </div>
                  <div className="col-span-2 pt-1 border-t border-slate-200/80">
                    <span className="text-[8px] font-bold uppercase text-slate-500 block leading-none">
                      Regime / Vínculo
                    </span>
                    <span className="text-[9.5px] font-semibold text-slate-800">
                      {colabRegime}
                    </span>
                  </div>
                  <div className="col-span-2 pt-1 border-t border-slate-200/80">
                    <span className="text-[8px] font-bold uppercase text-slate-500 block leading-none">
                      Data Admissão
                    </span>
                    <span className="text-[9.5px] font-semibold text-slate-800 tabular-nums">
                      {colabAdmissao}
                    </span>
                  </div>
                  <div className="col-span-5 pt-1 border-t border-slate-200/80">
                    <span className="text-[8px] font-bold uppercase text-slate-500 block leading-none">
                      Jornada / Escala Contratual
                    </span>
                    <span className="text-[9.5px] font-semibold text-slate-800 truncate block">
                      {escalaStr}
                    </span>
                  </div>
                </div>
              </div>

              {/* 5 CARDS DE RESUMO DA COMPETÊNCIA (IDÊNTICOS AO PAINEL DA IMAGEM) + CARGA HORÁRIA TOTAL */}
              <div className="grid grid-cols-6 gap-2 mb-2.5 avoid-break">
                <div
                  className="p-2 rounded-lg border bg-white"
                  style={{ borderColor: palette.border }}
                >
                  <span className="text-[7.5px] font-black uppercase text-slate-500 block leading-none">
                    Dias Trabalhados
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xs font-black text-slate-900 tabular-nums">
                      {isBlank ? '_____' : sum.totalTrabalhados}
                    </span>
                    <span className="text-[8px] text-slate-500 font-semibold">dias</span>
                  </div>
                </div>

                <div
                  className="p-2 rounded-lg border bg-white"
                  style={{ borderColor: palette.border }}
                >
                  <span className="text-[7.5px] font-black uppercase text-rose-600 block leading-none">
                    Total Faltas
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xs font-black text-rose-700 tabular-nums">
                      {isBlank ? '_____' : sum.totalFaltas}
                    </span>
                    <span className="text-[8px] text-rose-600 font-semibold">faltas</span>
                  </div>
                </div>

                <div
                  className="p-2 rounded-lg border bg-white"
                  style={{ borderColor: palette.border }}
                >
                  <span className="text-[7.5px] font-black uppercase text-blue-600 block leading-none">
                    Atestados Médicos
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xs font-black text-blue-700 tabular-nums">
                      {isBlank ? '_____' : sum.totalAtestados}
                    </span>
                    <span className="text-[8px] text-blue-600 font-semibold">abonos</span>
                  </div>
                </div>

                <div
                  className="p-2 rounded-lg border bg-white"
                  style={{ borderColor: palette.border }}
                >
                  <span className="text-[7.5px] font-black uppercase text-emerald-700 block leading-none">
                    Total Horas Extras
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xs font-black text-emerald-700 tabular-nums">
                      {isBlank ? '+_____' : `+${Number(sum.totalExtras || 0).toFixed(1)}`}
                    </span>
                    <span className="text-[8px] text-emerald-600 font-semibold">horas</span>
                  </div>
                </div>

                <div
                  className="p-2 rounded-lg border bg-white"
                  style={{ borderColor: palette.border }}
                >
                  <span className="text-[7.5px] font-black uppercase text-amber-700 block leading-none">
                    Saldo Negativo
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xs font-black text-amber-700 tabular-nums">
                      {isBlank ? '-_____' : `-${Number(sum.totalNegativas || 0).toFixed(1)}`}
                    </span>
                    <span className="text-[8px] text-amber-600 font-semibold">horas</span>
                  </div>
                </div>

                <div
                  className="p-2 rounded-lg border"
                  style={{ borderColor: palette.primary, backgroundColor: palette.accentBg }}
                >
                  <span className="text-[7.5px] font-black uppercase text-slate-700 block leading-none">
                    Total Hrs Cumpridas
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span
                      className="text-xs font-black tabular-nums"
                      style={{ color: palette.primaryDark }}
                    >
                      {isBlank ? '______' : `${totalHorasMes.toFixed(1)}`}
                    </span>
                    <span className="text-[8px] text-slate-600 font-semibold">horas</span>
                  </div>
                </div>
              </div>

              {/* TABELA DE APONTAMENTO INDIVIDUAL DIÁRIO (30 / 31 DIAS) */}
              <table className="w-full border-collapse text-[8.8px]">
                <thead>
                  <tr>
                    <th
                      className="py-1 px-1.5 border text-left font-bold uppercase w-[68px]"
                      style={thStyle}
                    >
                      Dia / Sem.
                    </th>
                    <th
                      className="py-1 px-1.5 border text-left font-bold uppercase w-[122px]"
                      style={thStyle}
                    >
                      Tipo Registro
                    </th>
                    <th
                      className="py-1 px-1 border text-center font-bold uppercase w-[58px]"
                      style={thStyle}
                    >
                      Entrada
                    </th>
                    <th
                      className="py-1 px-1 border text-center font-bold uppercase w-[62px]"
                      style={thStyle}
                    >
                      Saída Alm.
                    </th>
                    <th
                      className="py-1 px-1 border text-center font-bold uppercase w-[62px]"
                      style={thStyle}
                    >
                      Ret. Alm.
                    </th>
                    <th
                      className="py-1 px-1 border text-center font-bold uppercase w-[58px]"
                      style={thStyle}
                    >
                      Saída
                    </th>
                    <th
                      className="py-1 px-1 border text-center font-bold uppercase w-[52px]"
                      style={thStyle}
                    >
                      Hrs Trab.
                    </th>
                    <th
                      className="py-1 px-1 border text-center font-bold uppercase w-[58px]"
                      style={thStyle}
                    >
                      Créd./Déb.
                    </th>
                    <th
                      className="py-1 px-2 border text-left font-bold uppercase"
                      style={thStyle}
                    >
                      {isBlank
                        ? 'Rubrica do Colaborador / Justificativa / Ocorrência'
                        : 'Justificativa / Motivo de Ausência / Rubrica'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, idx) => {
                    const diaStr = String(r.dia || idx + 1).padStart(2, '0');
                    const semStr = safeText(r.diaSemana || '');
                    const isSun =
                      Boolean(r.isSunday) ||
                      semStr.toLowerCase().startsWith('dom');
                    const isSat = semStr.toLowerCase().startsWith('sáb') || semStr.toLowerCase().startsWith('sab');
                    const tipoReg = r.tipo_registro || (isSun ? 'folga' : 'trabalhado');

                    // Formatação de rótulo do Tipo Registro idêntico à tela
                    let tipoLabel = safeText(r.tipoLabel || '');
                    if (!tipoLabel) {
                      if (isBlank) {
                        tipoLabel = isSun
                          ? 'DSR / Folga Semanal'
                          : '[  ] Regular  [  ] Falta/Abono';
                      } else if (tipoReg === 'folga') {
                        tipoLabel = 'DSR / Folga Semanal';
                      } else if (tipoReg === 'trabalhado') {
                        tipoLabel = 'Trabalhado (Regular)';
                      } else if (tipoReg === 'falta') {
                        tipoLabel = 'Falta (Descontar)';
                      } else if (tipoReg === 'atestado') {
                        tipoLabel = 'Atestado / Abono';
                      } else {
                        tipoLabel = 'Não Batido / Vazio';
                      }
                    }

                    const isNoPunchDay =
                      !isBlank &&
                      (tipoReg === 'folga' ||
                        tipoReg === 'falta' ||
                        tipoReg === 'atestado' ||
                        tipoReg === 'pendente') &&
                      !r.entrada;

                    const entradaVal = isBlank
                      ? isSun
                        ? '— : —'
                        : ''
                      : isNoPunchDay
                        ? '--:--'
                        : safeText(r.entrada || '--:--');
                    const almSaidaVal = isBlank
                      ? isSun
                        ? '— : —'
                        : ''
                      : isNoPunchDay
                        ? '--:--'
                        : safeText(r.alm_saida || '--:--');
                    const almRetVal = isBlank
                      ? isSun
                        ? '— : —'
                        : ''
                      : isNoPunchDay
                        ? '--:--'
                        : safeText(r.alm_retorno || '--:--');
                    const saidaVal = isBlank
                      ? isSun
                        ? '— : —'
                        : ''
                      : isNoPunchDay
                        ? '--:--'
                        : safeText(r.saida || '--:--');

                    const hrsVal = isBlank
                      ? ''
                      : safeText(r.workedHoursStr || (r.horas_trabalhadas ? `${Number(r.horas_trabalhadas).toFixed(1)}h` : '0h'));
                    const credDebVal = isBlank
                      ? isSun
                        ? 'Folga'
                        : ''
                      : safeText(r.balanceStr || (isSun ? 'Folga' : 'Salvo'));

                    const obsVal = isBlank
                      ? ''
                      : safeText(r.justificativa || r.assinatura || '');

                    const rowBgClass = isSun
                      ? 'bg-amber-50/60'
                      : tipoReg === 'falta' && !isBlank
                        ? 'bg-rose-50/50'
                        : tipoReg === 'atestado' && !isBlank
                          ? 'bg-blue-50/50'
                          : isSat
                            ? 'bg-slate-50/60'
                            : idx % 2 === 1
                              ? 'bg-slate-50/30'
                              : 'bg-white';

                    return (
                      <tr key={idx} className={rowBgClass}>
                        <td className="py-[2.5px] px-1.5 border border-slate-300 font-semibold whitespace-nowrap">
                          <span className="inline-block font-extrabold bg-slate-100 border border-slate-300 px-1 rounded text-[8px] tabular-nums mr-1">
                            {diaStr}
                          </span>
                          <span className="lowercase text-slate-700">{semStr}</span>
                        </td>
                        <td
                          className={`py-[2.5px] px-1.5 border border-slate-300 font-semibold truncate ${
                            isSun
                              ? 'text-amber-800'
                              : tipoReg === 'falta' && !isBlank
                                ? 'text-rose-700 font-bold'
                                : tipoReg === 'atestado' && !isBlank
                                  ? 'text-blue-700 font-bold'
                                  : 'text-slate-800'
                          }`}
                        >
                          {tipoLabel}
                        </td>
                        <td className="py-[2.5px] px-1 border border-slate-300 text-center tabular-nums font-semibold text-slate-900">
                          {entradaVal}
                        </td>
                        <td className="py-[2.5px] px-1 border border-slate-300 text-center tabular-nums font-semibold text-slate-900">
                          {almSaidaVal}
                        </td>
                        <td className="py-[2.5px] px-1 border border-slate-300 text-center tabular-nums font-semibold text-slate-900">
                          {almRetVal}
                        </td>
                        <td className="py-[2.5px] px-1 border border-slate-300 text-center tabular-nums font-semibold text-slate-900">
                          {saidaVal}
                        </td>
                        <td className="py-[2.5px] px-1 border border-slate-300 text-center tabular-nums font-bold text-slate-900">
                          {hrsVal}
                        </td>
                        <td
                          className={`py-[2.5px] px-1 border border-slate-300 text-center tabular-nums font-bold ${
                            String(credDebVal).startsWith('+')
                              ? 'text-emerald-700'
                              : String(credDebVal).startsWith('-')
                                ? 'text-rose-700'
                                : credDebVal === 'Abonado'
                                  ? 'text-blue-700'
                                  : 'text-slate-600'
                          }`}
                        >
                          {credDebVal}
                        </td>
                        <td className="py-[2.5px] px-2 border border-slate-300 text-slate-700">
                          {obsVal}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* DECLARAÇÃO DE CONCORDÂNCIA E ASSINATURAS */}
              <div className="mt-2 text-[8.5px] text-slate-600 leading-snug avoid-break">
                <p>
                  <strong>Declaração de Reconhecimento de Jornada:</strong> Confirmo a exatidão dos horários de entrada, intervalo para repouso/alimentação, saída e ocorrências apontados nesta Folha Individual de Ponto referente à competência <strong>{competenciaStr}</strong>, para todos os efeitos trabalhistas, contábeis e eclesiásticos.
                </p>
              </div>

              <PrintFooter
                igreja={igreja}
                showSignatures
                leftName={colabNome}
                leftRole={`Colaborador(a) • CPF: ${colabCpf}`}
                rightRole="Departamento Pessoal / Pastor Presidente"
              />
            </div>
          );
        })}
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

        <div className="flex items-end justify-between gap-4 pt-2">
          <div className="flex-1 grid grid-cols-2 gap-6">
            <div className="text-center border-t border-slate-700 pt-1">
              <p className="text-[10px] font-bold uppercase text-slate-800">{isSaida ? pessoa : 'Tesouraria / Recebedor'}</p>
              <p className="text-[8.5px] text-slate-500 uppercase">{isSaida ? 'Assinatura do Favorecido' : safeText(igreja.nome || 'Igreja')}</p>
            </div>
            <div className="text-center border-t border-slate-700 pt-1">
              <p className="text-[10px] font-bold uppercase text-slate-800">Conferência / Visto</p>
              <p className="text-[8.5px] text-slate-500 uppercase">Motor de Impressão GIPP</p>
            </div>
          </div>
          {viaLabel.startsWith('1ª') && (
            <div className="shrink-0">
              <SeloOficialGipp
                igreja={igreja}
                tipoDocumento={isSaida ? 'Recibo de Pagamento' : 'Recibo de Contribuição'}
                protocolo={`REC-${numRecibo}`}
                titular={pessoa}
                cargoResponsavel="Tesouraria Geral"
                dataEmissao={item.data_pagamento || item.data || item.created_at}
                size="compact"
              />
            </div>
          )}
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
        <div className="font-serif text-[13px] leading-[1.95] text-justify whitespace-pre-wrap px-2 min-h-[340px]">
          {corpo}
        </div>
        <div className="mt-6 flex justify-end avoid-break">
          <SeloOficialGipp
            igreja={igreja}
            tipoDocumento="Livro de Atas"
            codigoSelo={item.hash_validacao || hash}
            protocolo={hash}
            titular={titulo}
            responsavel={safeText(item.secretario || item.moderador || igreja.pastor_presidente || igreja.pastor)}
            cargoResponsavel={item.secretario ? 'Secretário(a) da Mesa' : 'Secretaria Eclesiástica'}
            dataEmissao={item.data_registro || item.data || item.created_at}
            livro={safeText(item.livro || item.livro_id || '')}
            folha={safeText(item.folha || item.pagina_numero || '')}
            termo={safeText(item.termo || '')}
            size="standard"
          />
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
    const slips =
      mode === 'dp_contracheque_lote'
        ? Array.isArray(data?.slips)
          ? data.slips
          : []
        : [{ ...(data?.slip || {}), _colab: data?.colaborador }];
    const colabs: any[] = Array.isArray(data?.colaboradores) ? data.colaboradores : [];

    const formatNumBR = (val: any) => {
      const n = Number(val);
      return (Number.isFinite(n) ? n : 0).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    };

    const formatQtde = (val: any) => {
      if (val === undefined || val === null || val === '') return '1';
      if (typeof val === 'string') return val.replace('%', '');
      const n = Number(val);
      if (!Number.isFinite(n)) return '1';
      return Number.isInteger(n)
        ? String(n)
        : n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
    };

    const formatMesRefUpper = (mesRef?: string, extensoFallback?: string) => {
      const meses = [
        'JANEIRO',
        'FEVEREIRO',
        'MARÇO',
        'ABRIL',
        'MAIO',
        'JUNHO',
        'JULHO',
        'AGOSTO',
        'SETEMBRO',
        'OUTUBRO',
        'NOVEMBRO',
        'DEZEMBRO',
      ];
      if (mesRef && /^\d{4}-\d{2}/.test(mesRef)) {
        const [y, m] = mesRef.split('-');
        const idx = Math.max(0, Math.min(11, parseInt(m, 10) - 1));
        return `${meses[idx]}/${y}`;
      }
      if (extensoFallback) {
        return String(extensoFallback).replace(/\s+de\s+/i, '/').toUpperCase();
      }
      const now = new Date();
      return `${meses[now.getMonth()]}/${now.getFullYear()}`;
    };

    // Dados do Empregador (Igreja no Banco de Dados)
    const logoIgreja = igreja?.logo || igreja?.logo_url || '';
    const nomeEmpresa = safeText(igreja?.nome || 'IGREJA EVANGÉLICA • SISTEMA GIPP');
    const cnpjEmpresa = safeText(igreja?.cnpj || '00.000.000/0001-00');
    const enderecoEmpresa = safeText(
      [igreja?.endereco, igreja?.bairro].filter(Boolean).join(' - ') || 'SEDE ADMINISTRATIVA DA IGREJA'
    ).toUpperCase();
    const cepEmpresa = safeText(igreja?.cep || '00.000-000');
    const cidadeUfEmpresa = safeText(
      [igreja?.cidade, igreja?.uf || igreja?.estado].filter(Boolean).join(' - ') || 'SEDE MUNICIPAL - BR'
    ).toUpperCase();

    return (
      <div className="bg-white text-slate-950 space-y-6 select-text">
        {slips.map((slip: any, idx: number) => {
          const colab =
            slip._colab ||
            slip.colaborador ||
            colabs.find((c) => String(c.id) === String(slip.colaborador_id)) ||
            {};

          // Matrícula formatada com 6 dígitos (000001)
          const rawMatricula = colab.matricula || colab.codigo || String(idx + 1);
          const matriculaStr = /^\d+$/.test(String(rawMatricula))
            ? String(rawMatricula).padStart(6, '0')
            : safeText(rawMatricula).slice(0, 10).toUpperCase();

          const nomeColab = safeText(colab.nome || slip.colaborador_nome || 'COLABORADOR NÃO INFORMADO');
          const cpfColab = safeText(colab.cpf || '000.000.000-00');
          const cargoColab = safeText(
            colab.cargo ||
              (colab.tipo === 'pastor'
                ? 'Ministro do Evangelho / Pastor'
                : colab.tipo === 'prestador'
                  ? 'Prestador de Serviços'
                  : 'Auxiliar Administrativo')
          );
          const deptoColab = safeText(
            colab.departamento ||
              (colab.tipo === 'pastor' ? 'MINISTERIAL / ECLESIÁSTICO' : 'ADMINISTRATIVO / OPERACIONAL')
          ).toUpperCase();
          const dataAdmissao = formatDateBR(colab.data_admissao || colab.admissao || colab.created_at || new Date().toISOString());
          const lotacaoObra = safeText(
            colab.congregacao || colab.lotacao || colab.obra || `00001|${nomeEmpresa.slice(0, 26)}`
          );
          const ceiCno = safeText(colab.pis || colab.cei || igreja?.cno || cnpjEmpresa);

          const tipoFolha = safeText(
            colab.regime ||
              (colab.tipo === 'pastor'
                ? 'PREBENDA'
                : colab.tipo === 'prestador'
                  ? 'AUTÔNOMO'
                  : 'MENSALISTA')
          ).toUpperCase();
          const referenciaStr = formatMesRefUpper(
            slip.mes_referencia || data?.selectedMonth,
            data?.mesReferenciaExtenso
          );

          const salarioBase = Number(colab.salario || colab.salario_base || slip.salario_base || 0);

          // Montagem da lista real de Proventos do banco (slip.proventos) ou fallback
          const rawProventos: any[] =
            Array.isArray(slip.proventos) && slip.proventos.length > 0
              ? slip.proventos
              : [
                  {
                    codigo: '00101',
                    descricao:
                      colab.tipo === 'pastor'
                        ? 'Prebenda Pastoral / Sustento Ministerial'
                        : 'Salário Base Contratual',
                    qtde: colab.carga_horaria || '30,00',
                    valor: Number(slip.total_proventos || slip.bruto || salarioBase),
                  },
                  ...(Number(slip.adicionais || slip.horas_extras || 0) > 0
                    ? [
                        {
                          codigo: '00205',
                          descricao: 'Adicionais / Gratificações / Horas Extras',
                          qtde: '1',
                          valor: Number(slip.adicionais || 0) + Number(slip.horas_extras || 0),
                        },
                      ]
                    : []),
                ];

          const proventosList = rawProventos.map((item, pIdx) => {
            const cod = item.codigo || String(101 + pIdx * 2).padStart(5, '0');
            const desc = safeText(item.descricao || 'Provento');
            const cleanDesc = /^\d{3,5}-/.test(desc) ? desc : `${cod}-${desc}`;
            return {
              descricao: cleanDesc,
              qtde: formatQtde(item.qtde ?? item.referencia ?? (pIdx === 0 ? '30,00' : '1')),
              valor: Number(item.valor || 0),
            };
          });

          // Montagem da lista real de Descontos do banco (slip.descontos) ou fallback
          const rawDescontos: any[] =
            Array.isArray(slip.descontos) && slip.descontos.length > 0
              ? slip.descontos
              : [
                  ...(Number(slip.inss || 0) > 0
                    ? [{ codigo: '00935', descricao: 'INSS', qtde: '11', valor: Number(slip.inss) }]
                    : []),
                  ...(Number(slip.irrf || 0) > 0
                    ? [{ codigo: '00940', descricao: 'IRRF', qtde: '27,5', valor: Number(slip.irrf) }]
                    : []),
                  ...(Number(slip.outros_descontos || 0) > 0
                    ? [
                        {
                          codigo: '00106',
                          descricao: 'Adiantamento / Outros Descontos',
                          qtde: '1',
                          valor: Number(slip.outros_descontos),
                        },
                      ]
                    : []),
                ];

          const descontosList = rawDescontos.map((item, dIdx) => {
            const descRaw = safeText(item.descricao || 'Desconto');
            const pctMatch = descRaw.match(/\(([\d.,]+)%\)/);
            const isInss = /inss/i.test(descRaw);
            const isIrrf = /irrf|imposto de renda/i.test(descRaw);
            const cod =
              item.codigo ||
              (isInss ? '00935' : isIrrf ? '00940' : String(43 + dIdx * 17).padStart(5, '0'));
            const strippedDesc = descRaw.replace(/\s*\([\d.,]+%\)/, '');
            const cleanDesc = /^\d{3,5}-/.test(strippedDesc) ? strippedDesc : `${cod}-${strippedDesc}`;
            return {
              descricao: cleanDesc,
              qtde: formatQtde(item.qtde ?? item.referencia ?? (pctMatch ? pctMatch[1] : '1')),
              valor: Number(item.valor || 0),
              isInss,
              isIrrf,
            };
          });

          const totalProventos =
            proventosList.reduce((acc, it) => acc + it.valor, 0) ||
            Number(slip.total_proventos || slip.bruto || salarioBase);
          const totalDescontos =
            descontosList.reduce((acc, it) => acc + it.valor, 0) ||
            Number(slip.total_descontos || 0);
          const valorLiquido = Number(
            slip.valor_liquido ?? slip.salario_liquido ?? slip.liquido ?? Math.max(0, totalProventos - totalDescontos)
          );

          // Bases de Cálculo do Rodapé (Salário Base, Sal. Contrib. INSS, Base Cálc. FGTS, FGTS Mês, Base Cálc. IRRF)
          const inssTotalItem = descontosList
            .filter((d) => d.isInss)
            .reduce((acc, d) => acc + d.valor, 0);
          const isPastorOrVoluntario =
            colab.tipo === 'pastor' || (colab.tipo === 'colaborador' && salarioBase === 0);
          const salContribInss =
            colab.inss || inssTotalItem > 0 ? totalProventos : isPastorOrVoluntario ? 0 : salarioBase;
          const baseCalcFgts = isPastorOrVoluntario || colab.tipo === 'prestador' ? 0 : totalProventos;
          const fgtsMes =
            colab.fgts === false || isPastorOrVoluntario || colab.tipo === 'prestador'
              ? 0
              : Number((baseCalcFgts * 0.08).toFixed(2));
          const baseCalcIrrf = Math.max(0, totalProventos - inssTotalItem);

          return (
            <div
              key={slip.id || idx}
              className="border border-slate-700 bg-white text-slate-950 p-3.5 avoid-break shadow-xs"
              style={{ fontFamily: "'Courier New', Courier, monospace" }}
            >
              {/* 1. CABEÇALHO SUPERIOR: LOGO DA IGREJA + DADOS DO EMPREGADOR | TÍTULO RECIBO DE PAGAMENTO + REFERÊNCIA/FOLHA/VIA */}
              <div className="grid grid-cols-12 gap-3 pb-2.5 border-b border-slate-400 items-start">
                {/* Lado Esquerdo: Logo da Igreja do Banco + Razão Social, CNPJ, Endereço e CEP/Cidade */}
                <div className="col-span-6 flex items-start gap-2.5">
                  <div className="w-16 h-12 border border-slate-300 bg-white p-1 flex items-center justify-center shrink-0">
                    {logoIgreja ? (
                      <img
                        src={logoIgreja}
                        alt="Logo da Igreja"
                        crossOrigin="anonymous"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="font-sans font-black text-xs tracking-wider text-slate-800">
                        GIPP.®
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] leading-[1.35] min-w-0">
                    <p className="font-bold text-slate-950 truncate">{nomeEmpresa}</p>
                    <p className="text-slate-900 mt-1">CNPJ: {cnpjEmpresa}</p>
                  </div>
                </div>

                {/* Lado Direito: Título "Recibo de Pagamento" */}
                <div className="col-span-6 text-center">
                  <h2 className="text-[20px] font-bold tracking-tight text-slate-950 leading-none">
                    Recibo de Pagamento
                  </h2>
                </div>

                {/* Linha Inferior do Cabeçalho: Endereço/CEP à esquerda e Caixas Referência / Folha / Via à direita */}
                <div className="col-span-6 text-[10.5px] leading-[1.4] pt-0.5">
                  <p className="truncate">{enderecoEmpresa}</p>
                  <div className="flex items-center gap-6 mt-0.5">
                    <span>{cepEmpresa}</span>
                    <span className="truncate">{cidadeUfEmpresa}</span>
                  </div>
                </div>

                <div className="col-span-6 grid grid-cols-12 gap-2.5 pt-0.5 text-[10px]">
                  <div className="col-span-5 border-l border-b border-slate-500 pl-1.5 pb-0.5">
                    <span className="block text-[9.5px] leading-none text-slate-800">Referência</span>
                    <span className="block font-bold text-[10.5px] text-slate-950 mt-0.5">
                      {referenciaStr}
                    </span>
                  </div>
                  <div className="col-span-5 border-l border-b border-slate-500 pl-1.5 pb-0.5">
                    <span className="block text-[9.5px] leading-none text-slate-800">Folha</span>
                    <span className="block font-bold text-[10.5px] text-slate-950 mt-0.5">
                      {tipoFolha}
                    </span>
                  </div>
                  <div className="col-span-2 border-l border-b border-slate-500 pl-1.5 pb-0.5">
                    <span className="block text-[9.5px] leading-none text-slate-800">Via</span>
                    <span className="block font-bold text-[10.5px] text-slate-950 mt-0.5">
                      1º via
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. CORPO CENTRAL (11 COLUNAS ESQUERDA + 1 COLUNA VERTICAL CANHOTO DE ASSINATURA À DIREITA) */}
              <div className="grid grid-cols-12 gap-3 pt-2.5 items-stretch">
                {/* BLOCO PRINCIPAL ESQUERDO (11 COLUNAS) */}
                <div className="col-span-11 flex flex-col justify-between space-y-2.5">
                  {/* GRADE DE DADOS DO COLABORADOR (3 LINHAS COM BORDAS EM L IDÊNTICAS À IMAGEM) */}
                  <div className="space-y-2 text-[10.5px]">
                    {/* Linha 1: Matrícula | Nome */}
                    <div className="grid grid-cols-12 gap-3">
                      <div className="col-span-3 border-l border-b border-slate-500 pl-1.5 pb-0.5">
                        <span className="block font-bold text-[10px] leading-none text-slate-950">
                          Matrícula
                        </span>
                        <span className="block text-[11px] text-slate-950 mt-0.5">
                          {matriculaStr}
                        </span>
                      </div>
                      <div className="col-span-9 border-l border-b border-slate-500 pl-1.5 pb-0.5">
                        <span className="block font-bold text-[10px] leading-none text-slate-950">
                          Nome
                        </span>
                        <span className="block text-[11px] text-slate-950 mt-0.5 truncate">
                          {nomeColab}
                        </span>
                      </div>
                    </div>

                    {/* Linha 2: CPF | Cargo | Departamento */}
                    <div className="grid grid-cols-12 gap-3">
                      <div className="col-span-3 border-l border-b border-slate-500 pl-1.5 pb-0.5">
                        <span className="block font-bold text-[10px] leading-none text-slate-950">
                          CPF
                        </span>
                        <span className="block text-[11px] text-slate-950 mt-0.5">
                          {cpfColab}
                        </span>
                      </div>
                      <div className="col-span-5 border-l border-b border-slate-500 pl-1.5 pb-0.5">
                        <span className="block font-bold text-[10px] leading-none text-slate-950">
                          Cargo
                        </span>
                        <span className="block text-[11px] text-slate-950 mt-0.5 truncate">
                          {cargoColab}
                        </span>
                      </div>
                      <div className="col-span-4 border-l border-b border-slate-500 pl-1.5 pb-0.5">
                        <span className="block font-bold text-[10px] leading-none text-slate-950">
                          Departamento
                        </span>
                        <span className="block text-[11px] text-slate-950 mt-0.5 truncate">
                          {deptoColab}
                        </span>
                      </div>
                    </div>

                    {/* Linha 3: Data Admissão | Obra / Congregação | CEI / PIS */}
                    <div className="grid grid-cols-12 gap-3">
                      <div className="col-span-3 border-l border-b border-slate-500 pl-1.5 pb-0.5">
                        <span className="block font-bold text-[10px] leading-none text-slate-950">
                          Data Admissão
                        </span>
                        <span className="block text-[11px] text-slate-950 mt-0.5">
                          {dataAdmissao}
                        </span>
                      </div>
                      <div className="col-span-6 border-l border-b border-slate-500 pl-1.5 pb-0.5">
                        <span className="block font-bold text-[10px] leading-none text-slate-950">
                          Obra / Congregação
                        </span>
                        <span className="block text-[11px] text-slate-950 mt-0.5 truncate">
                          {lotacaoObra}
                        </span>
                      </div>
                      <div className="col-span-3 border-l border-b border-slate-500 pl-1.5 pb-0.5">
                        <span className="block font-bold text-[10px] leading-none text-slate-950">
                          CEI / CNPJ
                        </span>
                        <span className="block text-[11px] text-slate-950 mt-0.5 truncate">
                          {ceiCno}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* TABELAS LADO A LADO: PROVENTOS (ESQUERDA) | DESCONTOS (DIREITA) */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    {/* COLUNA ESQUERDA: PROVENTOS */}
                    <div className="flex flex-col justify-between">
                      <div>
                        <div className="bg-slate-200/90 border-l border-b border-slate-500 py-0.5 px-2 text-center font-bold text-[11px] text-slate-950">
                          Proventos
                        </div>
                        <div className="grid grid-cols-12 border-l border-b border-slate-500 py-0.5 px-1.5 font-bold text-[10px] text-slate-950">
                          <span className="col-span-7">Descrição</span>
                          <span className="col-span-2 text-right">Qtde</span>
                          <span className="col-span-3 text-right">Valor</span>
                        </div>
                        <div className="border-l border-slate-500 min-h-[155px] py-1.5 px-1.5 space-y-1 text-[10px]">
                          {proventosList.map((p, i) => (
                            <div key={i} className="grid grid-cols-12 items-baseline">
                              <span className="col-span-7 truncate pr-1">{p.descricao}</span>
                              <span className="col-span-2 text-right tabular-nums">{p.qtde}</span>
                              <span className="col-span-3 text-right tabular-nums">
                                {formatNumBR(p.valor)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        {/* TOTAL DE PROVENTOS */}
                        <div className="border-l border-b border-slate-500 py-1 px-1.5 flex items-center justify-between font-bold text-[10.5px] text-slate-950">
                          <span>TOTAL DE PROVENTOS</span>
                          <span className="tabular-nums text-[11.5px]">
                            {formatNumBR(totalProventos)}
                          </span>
                        </div>
                        {/* Espaço alinhado com a linha de Líquido a Receber da direita */}
                        <div className="h-[34px]" />
                      </div>
                    </div>

                    {/* COLUNA DIREITA: DESCONTOS + LÍQUIDO A RECEBER */}
                    <div className="flex flex-col justify-between">
                      <div>
                        <div className="bg-slate-200/90 border-l border-b border-slate-500 py-0.5 px-2 text-center font-bold text-[11px] text-slate-950">
                          Descontos
                        </div>
                        <div className="grid grid-cols-12 border-l border-b border-slate-500 py-0.5 px-1.5 font-bold text-[10px] text-slate-950">
                          <span className="col-span-7">Descrição</span>
                          <span className="col-span-2 text-right">Qtde</span>
                          <span className="col-span-3 text-right">Valor</span>
                        </div>
                        <div className="border-l border-slate-500 min-h-[155px] py-1.5 px-1.5 space-y-1 text-[10px]">
                          {descontosList.length > 0 ? (
                            descontosList.map((d, i) => (
                              <div key={i} className="grid grid-cols-12 items-baseline">
                                <span className="col-span-7 truncate pr-1">{d.descricao}</span>
                                <span className="col-span-2 text-right tabular-nums">{d.qtde}</span>
                                <span className="col-span-3 text-right tabular-nums">
                                  {formatNumBR(d.valor)}
                                </span>
                              </div>
                            ))
                          ) : (
                            <div className="text-slate-400 text-[9.5px] italic pt-1">
                              Sem descontos no período
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        {/* TOTAL DE DESCONTOS */}
                        <div className="border-l border-b border-slate-500 py-1 px-1.5 flex items-center justify-between font-bold text-[10.5px] text-slate-950">
                          <span>TOTAL DE DESCONTOS</span>
                          <span className="tabular-nums text-[11.5px]">
                            {formatNumBR(totalDescontos)}
                          </span>
                        </div>

                        {/* LÍQUIDO A RECEBER */}
                        <div className="border-l border-b border-slate-500 mt-2 py-1 px-1.5 flex items-center justify-between font-bold text-[11.5px] text-slate-950 bg-slate-50/70">
                          <span>LÍQUIDO A RECEBER</span>
                          <span className="tabular-nums text-[12.5px]">
                            {formatNumBR(valorLiquido)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RODAPÉ DE BASES DE CÁLCULO (5 CAIXAS IDÊNTICAS À IMAGEM) */}
                  <div className="grid grid-cols-5 gap-2.5 pt-3 text-[10px]">
                    <div className="border-l border-b border-slate-500 pl-1.5 pb-0.5">
                      <span className="block font-bold text-[9.5px] text-slate-950 leading-none">
                        Salário Base
                      </span>
                      <span className="block text-right font-bold text-[11px] text-slate-950 mt-1 tabular-nums pr-1">
                        {formatNumBR(salarioBase)}
                      </span>
                    </div>
                    <div className="border-l border-b border-slate-500 pl-1.5 pb-0.5">
                      <span className="block font-bold text-[9.5px] text-slate-950 leading-none">
                        Sal. Contrib. INSS
                      </span>
                      <span className="block text-right font-bold text-[11px] text-slate-950 mt-1 tabular-nums pr-1">
                        {formatNumBR(salContribInss)}
                      </span>
                    </div>
                    <div className="border-l border-b border-slate-500 pl-1.5 pb-0.5">
                      <span className="block font-bold text-[9.5px] text-slate-950 leading-none">
                        Base Cálc. FGTS
                      </span>
                      <span className="block text-right font-bold text-[11px] text-slate-950 mt-1 tabular-nums pr-1">
                        {formatNumBR(baseCalcFgts)}
                      </span>
                    </div>
                    <div className="border-l border-b border-slate-500 pl-1.5 pb-0.5">
                      <span className="block font-bold text-[9.5px] text-slate-950 leading-none">
                        FGTS Mês
                      </span>
                      <span className="block text-right font-bold text-[11px] text-slate-950 mt-1 tabular-nums pr-1">
                        {formatNumBR(fgtsMes)}
                      </span>
                    </div>
                    <div className="border-l border-b border-slate-500 pl-1.5 pb-0.5">
                      <span className="block font-bold text-[9.5px] text-slate-950 leading-none">
                        Base Cálc. IRRF
                      </span>
                      <span className="block text-right font-bold text-[11px] text-slate-950 mt-1 tabular-nums pr-1">
                        {formatNumBR(baseCalcIrrf)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* COLUNA VERTICAL DIREITA (1 COLUNA): CANHOTO CINZA DE ASSINATURA E DATA ("Recebi em ___/___/___") */}
                <div className="col-span-1 border-2 border-slate-500 bg-slate-200/80 flex flex-col items-center justify-between py-3 px-1 select-none">
                  <div
                    className="flex-1 flex items-center justify-center"
                    style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                  >
                    <span className="text-[9px] text-slate-700 tracking-wider uppercase">
                      Assinatura: ____________________________________
                    </span>
                  </div>
                  <div
                    className="pt-2 flex items-center justify-center"
                    style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                  >
                    <span className="font-bold text-[10.5px] text-slate-950 tracking-wide whitespace-nowrap">
                      Recebi em ___/___/_____
                    </span>
                  </div>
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
        <div className="mt-5 flex justify-end avoid-break">
          <SeloOficialGipp
            igreja={igreja}
            tipoDocumento="Termo de Voluntariado"
            protocolo="DP-VOL-9608"
            titular={safeText(colab.nome || 'Voluntário')}
            cargoResponsavel="Secretaria / DP"
            size="compact"
          />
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
        <div className="mt-5 flex justify-end avoid-break">
          <SeloOficialGipp
            igreja={igreja}
            tipoDocumento="Termo Rescisório TRCT"
            protocolo="DP-TRCT"
            titular={safeText(colab.nome || 'Colaborador')}
            cargoResponsavel="Departamento Pessoal"
            size="compact"
          />
        </div>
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
  // MINISTÉRIO DA FAMÍLIA — RELATÓRIO DE BODA E MINISTRAÇÃO BÍBLICA
  // =========================================================================
  if (mode === 'rel_familia_boda') {
    const anosNum = Number(data?.anos ?? data?.boda?.anos ?? 0);
    const boda: BodaInfo = data?.boda || getBodaInfoByYears(anosNum);
    const casalNome = safeText(data?.casal || '');
    const familiaNome = safeText(data?.familiaNome || '');
    const formattedDate = safeText(data?.formattedDate || (data?.dataCasamento ? formatDateBR(data.dataCasamento) : ''));
    const anosLabel = `${boda.anos} ${boda.anos === 1 ? 'ano' : 'anos'}`;
    const ministrationParagraphs = safeText(boda.ministracaoBiblica)
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    const docTitle = casalNome
      ? `${boda.nome} — ${casalNome}`
      : `${boda.nome} (${anosLabel} de Aliança)`;
    const docSubtitle = casalNome
      ? `Ministério da Família • Relatório Comemorativo e Ministração Bíblica (${anosLabel} de Casamento)`
      : `Ministério da Família • Significado das Bodas e Ministração Bíblica (Cap. 24 — Declaração de Fé)`;

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title={docTitle}
          subtitle={docSubtitle}
          code={`FAM-BODA-${String(boda.anos).padStart(2, '0')}`}
          palette={palette}
        />

        {/* Identificação da Boda / Casal */}
        <div
          className="rounded-lg border p-4 mb-5 avoid-break"
          style={{ borderColor: palette.border, backgroundColor: palette.primaryLight }}
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
            {casalNome ? (
              <div className="col-span-2">
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">Casal Homenageado</p>
                <p className="text-[13px] font-extrabold text-slate-900 mt-0.5">{casalNome}</p>
                {familiaNome && <p className="text-[10px] text-slate-600">{familiaNome}</p>}
              </div>
            ) : (
              <div className="col-span-2">
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">Marco Matrimonial</p>
                <p className="text-[13px] font-extrabold text-slate-900 mt-0.5">{boda.nome}</p>
                <p className="text-[10px] text-slate-600">Estudo Pastoral e Devocional de Bodas</p>
              </div>
            )}
            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">Tempo de Aliança</p>
              <p className="text-[12px] font-extrabold mt-0.5 tabular-nums" style={{ color: palette.primaryDark }}>
                {anosLabel}
              </p>
              <p className="text-[10px] text-slate-600">Símbolo: {boda.simbolo}</p>
            </div>
            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                {formattedDate ? 'Data do Casamento' : 'Referência Bíblica'}
              </p>
              <p className="text-[12px] font-extrabold text-slate-900 mt-0.5 tabular-nums">
                {formattedDate || boda.versiculoReferencia}
              </p>
              <p className="text-[10px] text-slate-600">
                {formattedDate ? boda.nome : 'Aliança Cristã'}
              </p>
            </div>
          </div>
        </div>

        {/* 1. Explanação Básica / Significado da Boda */}
        <div className="mb-5 avoid-break">
          <h2
            className="text-[11px] font-black uppercase tracking-wider pb-1 mb-2 border-b"
            style={{ color: palette.primaryDark, borderColor: palette.border }}
          >
            1. O Significado da Boda ({boda.simbolo})
          </h2>
          <p className="text-[11.5px] leading-[1.7] text-slate-800 text-justify">
            {boda.significadoBasico}
          </p>
        </div>

        {/* 2. Texto Bíblico de Fundamento */}
        <div
          className="mb-5 rounded-lg border p-4 avoid-break"
          style={{ borderColor: palette.border, backgroundColor: palette.accentBg }}
        >
          <p
            className="text-[9.5px] font-black uppercase tracking-widest mb-1.5"
            style={{ color: palette.accentText }}
          >
            2. Palavra Bíblica de Fundamento — {boda.versiculoReferencia}
          </p>
          <p className="text-[12px] italic font-semibold text-slate-900 leading-relaxed">
            “{boda.versiculoTexto}”
          </p>
        </div>

        {/* 3. Ministração Bíblica Pastoral */}
        <div className="mb-5">
          <h2
            className="text-[11px] font-black uppercase tracking-wider pb-1 mb-2 border-b"
            style={{ color: palette.primaryDark, borderColor: palette.border }}
          >
            3. Ministração Bíblica Pastoral
          </h2>
          <div className="space-y-2.5 text-[11.5px] leading-[1.75] text-slate-800 text-justify">
            {ministrationParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </div>

        {/* 4. Aplicação Prática e 5. Oração de Bênção */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 avoid-break">
          <div className="rounded-lg border p-3.5" style={{ borderColor: palette.border }}>
            <h3
              className="text-[10.5px] font-black uppercase tracking-wider mb-1.5"
              style={{ color: palette.primaryDark }}
            >
              4. Aplicação Prática para o Casal
            </h3>
            <p className="text-[11px] leading-[1.65] text-slate-700 text-justify">
              {boda.aplicacaoPratica}
            </p>
          </div>
          <div className="rounded-lg border p-3.5" style={{ borderColor: palette.border, backgroundColor: palette.primaryLight }}>
            <h3
              className="text-[10.5px] font-black uppercase tracking-wider mb-1.5"
              style={{ color: palette.primaryDark }}
            >
              5. Oração de Bênção Pastoral
            </h3>
            <p className="text-[11px] italic leading-[1.65] text-slate-800 text-justify">
              “{boda.oracaoSugerida}”
            </p>
          </div>
        </div>

        {/* Homenagem personalizada quando vinculado a um casal */}
        {casalNome && (
          <div
            className="mt-4 rounded-lg border p-3.5 text-center avoid-break"
            style={{ borderColor: palette.border, backgroundColor: palette.accentBg }}
          >
            <p className="text-[11px] font-bold text-slate-900">
              Parabéns, {casalNome}, pelos {anosLabel} de aliança abençoada ({boda.nome})!
            </p>
            <p className="text-[10px] text-slate-600 mt-1">
              Que o Senhor Jesus continue sendo o centro do vosso lar, renovando o amor, a paz e a comunhão a cada novo ano.
            </p>
          </div>
        )}

        <PrintFooter
          igreja={igreja}
          showSignatures
          leftRole="Pastor Presidente"
          rightRole="Coordenação do Ministério da Família"
          rightName={safeText(data?.coordenador || 'Ministério da Família')}
        />
      </div>
    );
  }

  // =========================================================================
  // MINISTÉRIO DA FAMÍLIA — CATÁLOGO COMPLETO DE BODAS E MINISTRAÇÕES
  // =========================================================================
  if (mode === 'rel_familia_bodas_catalogo') {
    const lista: BodaInfo[] = Array.isArray(data?.bodas) && data.bodas.length > 0 ? data.bodas : BODAS_CATALOGO;
    const subtitulo = safeText(
      data?.subtitulo || `Guia Pastoral de Bodas de Casamento e Ministrações Bíblicas (${lista.length} marcos)`
    );

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Catálogo Oficial de Bodas e Ministrações Bíblicas"
          subtitle={subtitulo}
          code="FAM-BODAS-CAT"
          palette={palette}
        />

        <div className="space-y-3">
          {lista.map((b) => (
            <div
              key={b.anos}
              className="rounded-lg border p-3 avoid-break"
              style={{ borderColor: palette.border }}
            >
              <div
                className="flex items-baseline justify-between gap-2 pb-1.5 mb-2 border-b"
                style={{ borderColor: palette.border }}
              >
                <div className="flex items-baseline gap-2">
                  <span
                    className="text-[11px] font-black tabular-nums px-1.5 py-0.5 rounded"
                    style={{ backgroundColor: palette.badgeBg, color: palette.badgeText }}
                  >
                    {b.anos === 0 ? '0 anos' : `${b.anos} ${b.anos === 1 ? 'ano' : 'anos'}`}
                  </span>
                  <h3 className="text-[12px] font-extrabold text-slate-900">{b.nome}</h3>
                </div>
                <span className="text-[10px] font-bold" style={{ color: palette.accentText }}>
                  {b.versiculoReferencia}
                </span>
              </div>

              <p className="text-[10.5px] leading-relaxed text-slate-800 mb-1.5">
                <strong>Significado:</strong> {b.significadoBasico}
              </p>
              <p className="text-[10.5px] leading-relaxed text-slate-700 mb-1.5">
                <strong>Ministração Bíblica:</strong> {b.ministracaoBiblica.split('\n')[0]}
              </p>
              <p className="text-[10px] italic text-slate-600">
                “{b.versiculoTexto}” ({b.versiculoReferencia})
              </p>
            </div>
          ))}
        </div>

        <PrintFooter
          igreja={igreja}
          showSignatures
          leftRole="Pastor Presidente"
          rightRole="Coordenação do Ministério da Família"
        />
      </div>
    );
  }

  // =========================================================================
  // MINISTÉRIO DA FAMÍLIA — RELATÓRIO DE PRÓXIMOS ANIVERSÁRIOS DE CASAMENTO
  // COM REFLEXÕES BÍBLICAS DAS BODAS
  // =========================================================================
  if (mode === 'rel_familia_aniversarios_casamento') {
    const casais: any[] = Array.isArray(data?.casais) ? data.casais : [];
    const mesAtualNome = safeText(data?.mesAtualNome || '');
    const periodoLabel = safeText(
      data?.periodoLabel || 'Próximos Aniversários de Casamento e Reflexões Bíblicas'
    );
    const totalMesAtual = casais.filter((c) => c?.isCurrentMonth).length;
    const proximo = casais[0] || null;

    return (
      <div className="bg-white text-slate-900">
        <PrintHeader
          igreja={igreja}
          title="Relatório de Aniversários de Casamento e Reflexões Bíblicas"
          subtitle={periodoLabel}
          code="FAM-ANIV-CAS"
          palette={palette}
        />

        {/* Resumo Executivo */}
        <div className="grid grid-cols-3 gap-2.5 mb-5 avoid-break">
          <div
            className="rounded-lg border px-3 py-2.5"
            style={{ borderColor: palette.border, backgroundColor: palette.lightBg }}
          >
            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
              Casais no Relatório
            </p>
            <p className="text-lg font-black tabular-nums mt-0.5" style={{ color: palette.primaryDark }}>
              {casais.length}
            </p>
          </div>
          <div
            className="rounded-lg border px-3 py-2.5"
            style={{ borderColor: palette.border, backgroundColor: palette.lightBg }}
          >
            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
              Celebrando em {mesAtualNome || 'Mês Atual'}
            </p>
            <p className="text-lg font-black tabular-nums mt-0.5 text-rose-700">
              {totalMesAtual}
            </p>
          </div>
          <div
            className="rounded-lg border px-3 py-2.5"
            style={{ borderColor: palette.border, backgroundColor: palette.lightBg }}
          >
            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
              Próxima Celebração
            </p>
            <p className="text-[11px] font-extrabold text-slate-900 truncate mt-1">
              {proximo ? safeText(proximo.casal) : '—'}
            </p>
            {proximo && (
              <p className="text-[9.5px] font-semibold tabular-nums text-slate-600 truncate">
                {safeText(proximo.dayMonth)} • {safeText(proximo.bodas)}
              </p>
            )}
          </div>
        </div>

        {/* Tabela Resumo de Próximos Aniversários */}
        <div className="mb-5">
          <h3
            className="text-[10.5px] font-black uppercase tracking-wider pb-1 mb-2.5 border-b"
            style={{ color: palette.primaryDark, borderColor: palette.border }}
          >
            1. Agenda Cronológica de Aniversários de Casamento
          </h3>

          {casais.length > 0 ? (
            <table className="w-full border-collapse text-[10px] tabular-nums">
              <thead>
                <tr style={{ backgroundColor: palette.tableHeaderBg, color: palette.tableHeaderText }}>
                  <th className="py-1.5 px-2 text-left font-bold uppercase tracking-wider border" style={{ borderColor: palette.border }}>
                    Dia / Mês
                  </th>
                  <th className="py-1.5 px-2 text-left font-bold uppercase tracking-wider border" style={{ borderColor: palette.border }}>
                    Casal / Família
                  </th>
                  <th className="py-1.5 px-2 text-center font-bold uppercase tracking-wider border" style={{ borderColor: palette.border }}>
                    Data Casamento
                  </th>
                  <th className="py-1.5 px-2 text-left font-bold uppercase tracking-wider border" style={{ borderColor: palette.border }}>
                    Tempo & Bodas
                  </th>
                  <th className="py-1.5 px-2 text-left font-bold uppercase tracking-wider border" style={{ borderColor: palette.border }}>
                    Base Bíblica
                  </th>
                </tr>
              </thead>
              <tbody>
                {casais.map((item, idx) => {
                  const boda: BodaInfo = item.bodaInfo || getBodaInfoByYears(Number(item.anos) || 0);
                  const highlightMonth = Boolean(item.isCurrentMonth);
                  return (
                    <tr
                      key={item.id || idx}
                      style={{
                        backgroundColor: highlightMonth
                          ? '#fff1f2'
                          : idx % 2 === 1
                            ? palette.tableStripeBg
                            : '#ffffff',
                      }}
                    >
                      <td className="py-1.5 px-2 border font-bold whitespace-nowrap" style={{ borderColor: palette.border }}>
                        <span className={highlightMonth ? 'text-rose-700' : 'text-slate-900'}>
                          {safeText(item.dayMonth)}
                        </span>
                        {item.isToday && (
                          <span className="ml-1 text-[8.5px] font-black uppercase text-rose-700">
                            (Hoje)
                          </span>
                        )}
                      </td>
                      <td className="py-1.5 px-2 border" style={{ borderColor: palette.border }}>
                        <div className="font-bold text-slate-900">{safeText(item.casal)}</div>
                        {item.familiaNome && (
                          <div className="text-[9px] text-slate-500">{safeText(item.familiaNome)}</div>
                        )}
                      </td>
                      <td className="py-1.5 px-2 border text-center text-slate-700 whitespace-nowrap" style={{ borderColor: palette.border }}>
                        {safeText(item.formattedDate)}
                      </td>
                      <td className="py-1.5 px-2 border whitespace-nowrap" style={{ borderColor: palette.border }}>
                        <div className="font-bold text-slate-900">
                          {item.anos} {Number(item.anos) === 1 ? 'ano' : 'anos'}
                        </div>
                        <div className="text-[9px] font-semibold text-rose-700">{safeText(boda.nome)}</div>
                      </td>
                      <td className="py-1.5 px-2 border font-semibold whitespace-nowrap" style={{ borderColor: palette.border, color: palette.accentText }}>
                        {safeText(boda.versiculoReferencia)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-slate-600 italic py-4">
              Nenhum aniversário de casamento registrado para o filtro selecionado.
            </p>
          )}
        </div>

        {/* Reflexões Bíblicas Individuais por Casal / Boda */}
        {casais.length > 0 && (
          <div className="space-y-3">
            <h3
              className="text-[10.5px] font-black uppercase tracking-wider pb-1 border-b"
              style={{ color: palette.primaryDark, borderColor: palette.border }}
            >
              2. Reflexões Bíblicas e Ministrações para Cada Celebração
            </h3>

            {casais.map((item, idx) => {
              const boda: BodaInfo = item.bodaInfo || getBodaInfoByYears(Number(item.anos) || 0);
              const firstParagraph = safeText(boda.ministracaoBiblica || '').split('\n')[0];
              const remainingParagraphs = safeText(boda.ministracaoBiblica || '')
                .split('\n')
                .slice(1)
                .map((p) => p.trim())
                .filter(Boolean);

              return (
                <div
                  key={`refl-${item.id || idx}`}
                  className="rounded-lg border p-3.5 avoid-break"
                  style={{
                    borderColor: item.isCurrentMonth ? '#fda4af' : palette.border,
                    backgroundColor: item.isCurrentMonth ? '#fffafb' : '#ffffff',
                  }}
                >
                  <div
                    className="flex items-baseline justify-between gap-3 pb-2 mb-2 border-b"
                    style={{ borderColor: palette.border }}
                  >
                    <div className="min-w-0">
                      <p className="text-[12px] font-extrabold text-slate-900">
                        {safeText(item.casal)}
                      </p>
                      <p className="text-[9.5px] text-slate-600 tabular-nums">
                        Celebração em <strong>{safeText(item.dayMonth)}</strong> • Casamento em {safeText(item.formattedDate)} •{' '}
                        <strong>
                          {item.anos} {Number(item.anos) === 1 ? 'ano' : 'anos'} ({safeText(boda.nome)})
                        </strong>
                      </p>
                    </div>
                    <span
                      className="text-[9.5px] font-bold px-2 py-0.5 rounded shrink-0"
                      style={{ backgroundColor: palette.badgeBg, color: palette.badgeText }}
                    >
                      {safeText(boda.versiculoReferencia)}
                    </span>
                  </div>

                  {/* Versículo em destaque */}
                  <div
                    className="rounded px-3 py-2 mb-2 text-[10px] italic text-slate-800"
                    style={{ backgroundColor: palette.lightBg, borderLeft: `3px solid ${palette.primary}` }}
                  >
                    “{safeText(boda.versiculoTexto)}”{' '}
                    <span className="not-italic font-bold" style={{ color: palette.accentText }}>
                      ({safeText(boda.versiculoReferencia)})
                    </span>
                  </div>

                  <p className="text-[10px] leading-relaxed text-slate-800 mb-1.5 text-justify">
                    <strong>Significado da Boda:</strong> {safeText(boda.significadoBasico)}
                  </p>

                  <p className="text-[10px] leading-relaxed text-slate-700 mb-1.5 text-justify">
                    <strong>Reflexão Bíblica:</strong> {firstParagraph}
                  </p>

                  {remainingParagraphs.length > 0 && (
                    <p className="text-[10px] leading-relaxed text-slate-700 mb-1.5 text-justify">
                      {remainingParagraphs.join(' ')}
                    </p>
                  )}

                  {boda.oracaoSugerida && (
                    <p className="text-[9.5px] leading-relaxed text-slate-600 italic mt-1.5 pt-1.5 border-t border-slate-100">
                      <strong className="not-italic text-slate-700">Oração Pastoral:</strong> {safeText(boda.oracaoSugerida)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <PrintFooter
          igreja={igreja}
          showSignatures
          leftRole="Pastor Presidente"
          rightRole="Coordenação do Ministério da Família"
        />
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
      const prestadorRaw = data?.prestador || igreja?.prestador_servico || {};
      const saasCfg = data?.saasConfig || {};

      // Deterministische verificatiecode & NF nummer gebaseerd op tenant + maand
      const now = new Date();
      const dataEmissaoBR = now.toLocaleDateString('pt-BR');
      const horaEmissaoBR = now.toLocaleTimeString('pt-BR');
      const competenciaStr = `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
      const rawSeed = `${safeText(tenant.id || tenant.nome || 'GIPP')}-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
      let hashNum = 0;
      for (let i = 0; i < rawSeed.length; i++) {
        hashNum = (hashNum * 31 + rawSeed.charCodeAt(i)) >>> 0;
      }
      const codVerificacao = (
        hashNum.toString(16).padStart(8, '0') +
        ((hashNum * 2654435761) >>> 0).toString(16).padStart(8, '0') +
        ((hashNum * 1597334677) >>> 0).toString(16).padStart(8, '0') +
        ((hashNum ^ 0x5bd1e995) >>> 0).toString(16).padStart(8, '0')
      ).slice(0, 32).toLowerCase();

      const numeroNf = Number(data?.numero_nf || ((hashNum % 9000) + 100));
      const numeroRps = Number(data?.numero_rps || ((hashNum % 900) + 10));
      const serieNf = safeText(data?.serie || 'GIPP-SAAS');

      // Dados do Prestador (GIPP Sistemas)
      const prestadorRazao = safeText(
        prestadorRaw.nome ||
          saasCfg.nome_desenvolvedor ||
          'GIPP TECNOLOGIA E SISTEMAS ECLESIÁSTICOS LTDA'
      );
      const prestadorFantasia = safeText(
        prestadorRaw.fantasia ||
          saasCfg.nome_sistema ||
          'GIPP.® SISTEMAS — GESTÃO INTEGRADA DE PORTAIS PASTORAIS'
      );
      const prestadorCnpj = safeText(prestadorRaw.cnpj || '48.921.583/0001-51');
      const prestadorInscMun = safeText(prestadorRaw.inscricao_municipal || '000020261');
      const prestadorInscEst = safeText(prestadorRaw.inscricao_estadual || 'ISENTO');
      const prestadorEndereco = safeText(
        prestadorRaw.endereco || 'Av. Central de Tecnologia e Inovação Digital, 1000 - Centro Empresarial'
      );
      const prestadorCidadeUf = safeText(prestadorRaw.cidade_uf || 'BRASÍLIA - DF');
      const prestadorCep = safeText(prestadorRaw.cep || '70040-010');
      const prestadorEmail = safeText(
        prestadorRaw.email || saasCfg.email || 'financeiro@gippsistemas.com.br'
      );
      const prestadorFone = safeText(
        prestadorRaw.telefone || saasCfg.whatsapp || '(61) 99999-0000'
      );
      const prestadorSite = safeText(
        prestadorRaw.site || saasCfg.site || (typeof window !== 'undefined' ? window.location.origin : 'https://gippsistemas.com.br')
      );
      const prestadorPix = safeText(
        saasCfg.chave_pix || prestadorRaw.chave_pix || igreja?.saas_chave_pix || prestadorCnpj
      );

      // Dados do Tomador (Igreja Licenciada)
      const tomadorRazao = safeText(
        tenant.nome || tenant.igreja || igreja?.nome || 'IGREJA CLIENTE LICENCIADA'
      );
      const tomadorCnpj = safeText(
        tenant.cnpj || tenant.cpf || tenant.contrato_saas?.cpf_contratante || igreja?.cnpj || 'Não Informado'
      );
      const tomadorInscEst = safeText(tenant.inscricao_estadual || 'ISENTO');
      const tomadorEndereco = safeText(
        [tenant.endereco || igreja?.endereco, tenant.bairro || igreja?.bairro]
          .filter(Boolean)
          .join(', ') || 'Endereço Cadastrado na Sede da Igreja'
      );
      const tomadorCidade = safeText(tenant.cidade || igreja?.cidade || 'Sede Municipal');
      const tomadorUf = safeText(tenant.uf || igreja?.uf || igreja?.estado || 'BR');
      const tomadorCep = safeText(tenant.cep || igreja?.cep || '00000-000');
      const tomadorEmail = safeText(tenant.email || igreja?.email || 'secretaria@igreja.org.br');
      const tomadorFone = safeText(tenant.telefone || igreja?.telefone || 'Não Informado');
      const tomadorRepresentante = safeText(
        tenant.contrato_saas?.representante_contratante ||
          tenant.pastor ||
          igreja?.pastor_presidente ||
          igreja?.pastor ||
          'Pastor Presidente / Representante Legal'
      );
      const planoNome = safeText(tenant.plano || 'Avançado').toUpperCase();
      const vencimentoLicenca = tenant.licenca_vencimento
        ? formatDateBR(tenant.licenca_vencimento)
        : `Dia ${safeText(tenant.contrato_saas?.vencimento_dia || 10)} do mês corrente`;

      // Cálculos Fiscais (padrão NFS-e)
      const valorServico = valor;
      const deducoes = Number(data?.deducoes || 0);
      const descIncond = Number(data?.desconto_incondicional || 0);
      const baseCalculo = Math.max(0, valorServico - deducoes - descIncond);
      const aliquotaIss = Number(data?.aliquota_iss ?? 2.0);
      const valorIss = Number(((baseCalculo * aliquotaIss) / 100).toFixed(2));
      const valInss = Number(data?.inss || 0);
      const valIr = Number(data?.ir || 0);
      const valCsll = Number(data?.csll || 0);
      const valCofins = Number(data?.cofins || 0);
      const valPis = Number(data?.pis || 0);
      const descDiversos = Number(data?.descontos_diversos || 0);
      const valorLiquido = Math.max(
        0,
        valorServico - valInss - valIr - valCsll - valCofins - valPis - descDiversos - descIncond
      );

      const formatDecimalBR = (n: number) =>
        (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

      // Logos Oficiais vindas do Banco de Dados (Logo do Sistema GIPP + Logo da Igreja)
      const logoSistemaUrl =
        saasCfg.icone_sistema ||
        igreja?.icone_sistema ||
        prestadorRaw.logo ||
        igreja?.saas_dev_imagem ||
        'https://cdn-icons-png.flaticon.com/512/3004/3004613.png';

      const logoIgrejaUrl =
        saasCfg.logo_igreja ||
        tenant.logo ||
        tenant.logo_url ||
        igreja?.logo ||
        igreja?.logo_url ||
        '';

      return (
        <div className="bg-white text-slate-950 font-sans text-[10.5px] leading-snug select-text">
          {/* MOLDURA PRINCIPAL DA NOTA FISCAL DE SERVIÇOS ELETRÔNICA (LAYOUT OFICIAL NFS-e) */}
          <div className="border-[1.5px] border-slate-900">
            
            {/* 1. CABEÇALHO SUPERIOR: LOGO OFICIAL DO SISTEMA GIPP (DO BANCO) | TÍTULO & AUTENTICAÇÃO | QR CODE */}
            <div className="grid grid-cols-12 border-b border-slate-900">
              {/* Coluna Esquerda: Logo Oficial do Sistema GIPP (cadastrada no banco) */}
              <div className="col-span-2 p-2.5 flex flex-col items-center justify-center border-r border-slate-900 bg-white">
                <div className="w-16 h-16 flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1">
                  <img
                    src={logoSistemaUrl}
                    alt="Logo Oficial GIPP"
                    crossOrigin="anonymous"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="text-[8px] font-black tracking-widest uppercase text-slate-900 mt-1 text-center leading-none">
                  GIPP.® SISTEMAS
                </span>
                <span className="text-[6.8px] font-bold uppercase text-slate-600 tracking-wider text-center mt-0.5">
                  SaaS Eclesiástico
                </span>
              </div>

              {/* Coluna Central: Títulos Institucionais e Código de Verificação */}
              <div className="col-span-7 p-2.5 flex flex-col items-center justify-center text-center border-r border-slate-900">
                <h1 className="text-[13.5px] font-black uppercase tracking-tight text-slate-950 leading-tight">
                  NOTA FISCAL DE SERVIÇOS ELETRÔNICA - NFSe
                </h1>
                <h2 className="text-[11.5px] font-extrabold text-slate-900 leading-tight mt-0.5">
                  Demonstrativo Oficial de Faturamento e Licenciamento SaaS
                </h2>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-800 mt-0.5">
                  GIPP.® SISTEMAS — CENTRAL DE FATURAMENTO E LICENÇAS DIGITAIS
                </p>
                <div className="mt-2 pt-1 border-t border-slate-300 w-full">
                  <p className="text-[9px] text-slate-800">
                    <span className="font-bold">Código de Verificação para Autenticação: </span>
                    <span className="font-mono font-bold text-slate-950">{codVerificacao}</span>
                  </p>
                </div>
              </div>

              {/* Coluna Direita: QR Code de Autenticidade + Data/Hora de Geração */}
              <div className="col-span-3 p-2 flex flex-col items-center justify-between bg-white">
                <QrCodeImg
                  value={`GIPP-NFSE|NF:${numeroNf}|COD:${codVerificacao}|TOMADOR:${tomadorRazao}|VALOR:${valorServico.toFixed(2)}`}
                  size={74}
                />
                <p className="text-[8px] font-semibold text-slate-800 tabular-nums mt-1 text-center">
                  Gerado em {dataEmissaoBR} {horaEmissaoBR}
                </p>
              </div>
            </div>

            {/* 2. GRADE DE METADADOS FISCAIS (2 LINHAS + COLUNA Nº DA NOTA FISCAL) */}
            <div className="grid grid-cols-12 border-b border-slate-900 text-[9.5px]">
              {/* Bloco Esquerdo (10 colunas divididas em 2 linhas) */}
              <div className="col-span-10 border-r border-slate-900">
                {/* Linha 1 de Metadados */}
                <div className="grid grid-cols-10 border-b border-slate-900">
                  <div className="col-span-2 p-1.5 border-r border-slate-900">
                    <span className="block text-[8px] font-bold text-slate-900 leading-none">Data de Emissão</span>
                    <span className="block text-[9.5px] font-semibold text-slate-950 mt-1 tabular-nums text-center">{dataEmissaoBR}</span>
                  </div>
                  <div className="col-span-3 p-1.5 border-r border-slate-900">
                    <span className="block text-[8px] font-bold text-slate-900 leading-none">Exigibilidade de ISS</span>
                    <span className="block text-[9px] text-slate-950 mt-1">Exigível / Tributação no Município</span>
                  </div>
                  <div className="col-span-2 p-1.5 border-r border-slate-900">
                    <span className="block text-[8px] font-bold text-slate-900 leading-none">Regime Tributário</span>
                    <span className="block text-[9px] text-slate-950 mt-1">Tributação Normal / SaaS</span>
                  </div>
                  <div className="col-span-2 p-1.5 border-r border-slate-900">
                    <span className="block text-[8px] font-bold text-slate-900 leading-none">Número RPS</span>
                    <span className="block text-[9.5px] font-semibold text-slate-950 mt-1 tabular-nums text-center">{numeroRps}</span>
                  </div>
                  <div className="col-span-1 p-1.5">
                    <span className="block text-[8px] font-bold text-slate-900 leading-none">Série</span>
                    <span className="block text-[8.5px] font-semibold text-slate-950 mt-1 text-center">{serieNf}</span>
                  </div>
                </div>

                {/* Linha 2 de Metadados */}
                <div className="grid grid-cols-10">
                  <div className="col-span-2 p-1.5 border-r border-slate-900">
                    <span className="block text-[8px] font-bold text-slate-900 leading-none">Tipo de Recolhimento</span>
                    <span className="block text-[9px] text-slate-950 mt-1 text-center">Não Retido</span>
                  </div>
                  <div className="col-span-2 p-1.5 border-r border-slate-900">
                    <span className="block text-[8px] font-bold text-slate-900 leading-none">Simples Nacional</span>
                    <span className="block text-[9px] text-slate-950 mt-1 text-center">Optante (LC 123/06)</span>
                  </div>
                  <div className="col-span-3 p-1.5 border-r border-slate-900">
                    <span className="block text-[8px] font-bold text-slate-900 leading-none">Local de Prestação</span>
                    <span className="block text-[9px] text-slate-950 mt-1">No Município / Nuvem SaaS</span>
                  </div>
                  <div className="col-span-3 p-1.5">
                    <span className="block text-[8px] font-bold text-slate-900 leading-none">Competência / Vencimento</span>
                    <span className="block text-[9px] font-semibold text-slate-950 mt-1 tabular-nums">
                      {competenciaStr} • Venc.: {vencimentoLicenca}
                    </span>
                  </div>
                </div>
              </div>

              {/* Coluna Direita (2 colunas mescladas verticalmente): Nº da Nota Fiscal */}
              <div className="col-span-2 p-1.5 flex flex-col items-center justify-between bg-slate-50/60">
                <span className="text-[8.5px] font-bold text-slate-900 leading-none text-center">Nº da Nota Fiscal</span>
                <span className="text-xl font-black text-slate-950 tabular-nums my-auto">{numeroNf}</span>
                <span className="text-[7.5px] font-mono text-slate-600 uppercase">Folha 1/1</span>
              </div>
            </div>

            {/* 3. SEÇÃO: PRESTADOR (SEM CAMPO DE LOGO, TEXTO ALINHADO CONFORME LAYOUT OFICIAL) */}
            <div className="border-b border-slate-900 bg-slate-100/70 py-1 px-2 text-center">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-950">PRESTADOR</span>
            </div>
            <div className="p-2.5 pl-20 border-b border-slate-900 text-[10px] leading-[1.45]">
              <p className="text-[11px] font-black text-slate-950 uppercase">
                Razão Social: {prestadorRazao}
              </p>
              <p className="text-slate-900">
                <span className="font-semibold">Nome Fantasia:</span> {prestadorFantasia}
              </p>
              <p className="text-slate-900">
                <span className="font-semibold">Endereço:</span> {prestadorEndereco}
              </p>
              <p className="text-slate-900">
                {prestadorCidadeUf} - <span className="font-semibold">CEP:</span> {prestadorCep}
              </p>
              <p className="text-slate-900">
                <span className="font-semibold">E-mail:</span> {prestadorEmail} - <span className="font-semibold">Fone/WhatsApp:</span> {prestadorFone} - <span className="font-semibold">Site:</span> {prestadorSite}
              </p>
              <p className="text-slate-900">
                <span className="font-semibold">Inscrição Estadual:</span> {prestadorInscEst} - <span className="font-semibold">Inscrição Municipal:</span> {prestadorInscMun} - <span className="font-semibold">CPF/CNPJ:</span> <span className="font-bold">{prestadorCnpj}</span>
              </p>
            </div>

            {/* 4. SEÇÃO: TOMADOR (COM CAMPO DE LOGO DA IGREJA VINDA DO BANCO DE DADOS) */}
            <div className="border-b border-slate-900 bg-slate-100/70 py-1 px-2 text-center">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-950">TOMADOR</span>
            </div>
            <div className="p-2.5 border-b border-slate-900 text-[10px] leading-[1.45]">
              <div className="flex items-start gap-3">
                {/* Campo Oficial da Logo do Tomador (Igreja) */}
                <div className="w-16 h-16 rounded border border-slate-400 bg-white p-1 flex flex-col items-center justify-center shrink-0 mt-0.5">
                  {logoIgrejaUrl ? (
                    <img
                      src={logoIgrejaUrl}
                      alt="Logo da Igreja Tomadora"
                      crossOrigin="anonymous"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-center leading-tight">
                      <span className="block text-[8px] font-black uppercase text-slate-700">LOGO</span>
                      <span className="block text-[7px] font-bold uppercase text-slate-500">IGREJA</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-black text-slate-950 uppercase">
                    Razão Social: {tomadorRazao}
                  </p>
                  <p className="text-slate-900">
                    <span className="font-semibold">Representante Legal:</span> {tomadorRepresentante} — <span className="font-semibold">Código da Instituição (App ID):</span> <span className="font-mono font-bold">{safeText(tenant.id || 'MATRIZ')}</span>
                  </p>
                  <p className="text-slate-900">
                    <span className="font-semibold">Endereço:</span> {tomadorEndereco}
                  </p>
                  <p className="text-slate-900">
                    {tomadorCidade} - {tomadorUf} - <span className="font-semibold">CEP:</span> {tomadorCep}
                  </p>
                  <p className="text-slate-900">
                    <span className="font-semibold">E-mail:</span> {tomadorEmail} - <span className="font-semibold">Fone/Celular:</span> {tomadorFone}
                  </p>
                  <p className="text-slate-900">
                    <span className="font-semibold">Inscrição Estadual:</span> {tomadorInscEst} - <span className="font-semibold">CPF/CNPJ:</span> <span className="font-bold">{tomadorCnpj}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* 5. SEÇÃO: SERVIÇO (ENQUADRAMENTO CNAE / LC 116/03) */}
            <div className="border-b border-slate-900 bg-slate-100/70 py-1 px-2 text-center">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-950">SERVIÇO</span>
            </div>
            <div className="p-2 border-b border-slate-900 text-[9.5px] font-bold text-slate-950 leading-snug">
              1.05 - Licenciamento ou cessão de direito de uso de programas de computação (Software SaaS em Nuvem), incluindo hospedagem de banco de dados criptografado, sincronização multi-dispositivos, atualizações evolutivas e suporte técnico especializado (LC 116/2003 • CNAE 6203-1/00).
            </div>

            {/* 6. SEÇÃO: DISCRIMINAÇÃO DOS SERVIÇOS */}
            <div className="border-b border-slate-900 bg-slate-100/70 py-1 px-2 text-center">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-950">DISCRIMINAÇÃO DOS SERVIÇOS</span>
            </div>
            <div className="p-3 border-b border-slate-900 min-h-[230px] flex flex-col justify-between text-[10px] leading-relaxed">
              <div className="space-y-2.5">
                <p className="font-bold text-slate-950 uppercase">
                  REFERENTE AO LICENCIAMENTO MENSAL DE USO DO SISTEMA GIPP.® — PLANO {planoNome} (COMPETÊNCIA {competenciaStr}):
                </p>

                <table className="w-full border-collapse text-[9.5px] mt-1">
                  <thead>
                    <tr className="border-b border-slate-400 text-slate-800 uppercase">
                      <th className="py-1 text-left font-bold w-12">Item</th>
                      <th className="py-1 text-left font-bold">Descrição Detalhada dos Serviços Prestados</th>
                      <th className="py-1 text-center font-bold w-14">Qtd.</th>
                      <th className="py-1 text-right font-bold w-24">Vlr. Unit. (R$)</th>
                      <th className="py-1 text-right font-bold w-24">Vlr. Total (R$)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="py-1.5 font-mono font-bold">001</td>
                      <td className="py-1.5">
                        <strong>Licença de Uso do Ecossistema GIPP.® ({planoNome})</strong> — Gestão Integrada de Secretaria Ministerial, Prontuário de Membros, Carteirinhas 3D com QR Code, Tesouraria e Contabilidade Eclesiástica, EBD, Universidade Teológica EAD (CGADB/CPAD), GIPP Kids, Púlpito & Projeção Multimídia, GIPP Docs/Planilhas e Portal Web/PWA do Membro.
                      </td>
                      <td className="py-1.5 text-center tabular-nums">01 Mês</td>
                      <td className="py-1.5 text-right tabular-nums">{formatDecimalBR(valorServico)}</td>
                      <td className="py-1.5 text-right font-bold tabular-nums">{formatDecimalBR(valorServico)}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 font-mono font-bold">002</td>
                      <td className="py-1.5">
                        <strong>Infraestrutura Cloud & Dual-Sync Offline</strong> — Hospedagem em nuvem de alta disponibilidade, backups automáticos criptografados, motor de impressão oficial GIPP e suporte técnico contínuo.
                      </td>
                      <td className="py-1.5 text-center tabular-nums">Incluso</td>
                      <td className="py-1.5 text-right tabular-nums">0,00</td>
                      <td className="py-1.5 text-right font-bold tabular-nums">0,00</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-4 pt-2 border-t border-dashed border-slate-300 space-y-1 text-[9.5px]">
                <p>
                  <span className="font-bold">VALOR POR EXTENSO:</span>{' '}
                  <span className="uppercase font-semibold">{valorPorExtenso(valorLiquido)}</span>.
                </p>
                <p>
                  <span className="font-bold">DADOS PARA LIQUIDAÇÃO / PIX OFICIAL DO SISTEMA:</span>{' '}
                  Chave PIX: <span className="font-mono font-bold">{prestadorPix}</span> • Favorecido: {prestadorRazao} • Status da Licença: <span className="font-bold uppercase">{safeText(tenant.licenca_status || 'ATIVO')}</span> (Vencimento: {vencimentoLicenca}).
                </p>
              </div>
            </div>

            {/* 7. TABELA DE VALORES E IMPOSTO MUNICIPAL (ISS) */}
            <div className="grid grid-cols-6 border-b border-slate-900 text-[9.5px]">
              <div className="p-1.5 border-r border-slate-900">
                <div className="flex items-center justify-between font-bold text-[8.5px] text-slate-900">
                  <span>VALOR SERVIÇO</span>
                  <span>(R$)</span>
                </div>
                <p className="text-right font-bold text-[10.5px] text-slate-950 mt-1 tabular-nums">
                  {formatDecimalBR(valorServico)}
                </p>
              </div>
              <div className="p-1.5 border-r border-slate-900">
                <div className="flex items-center justify-between font-bold text-[8.5px] text-slate-900">
                  <span>DEDUÇÕES</span>
                  <span>(R$)</span>
                </div>
                <p className="text-right font-semibold text-[10.5px] text-slate-950 mt-1 tabular-nums">
                  {formatDecimalBR(deducoes)}
                </p>
              </div>
              <div className="p-1.5 border-r border-slate-900">
                <div className="flex items-center justify-between font-bold text-[8.5px] text-slate-900">
                  <span>DESC. INCO.</span>
                  <span>(R$)</span>
                </div>
                <p className="text-right font-semibold text-[10.5px] text-slate-950 mt-1 tabular-nums">
                  {formatDecimalBR(descIncond)}
                </p>
              </div>
              <div className="p-1.5 border-r border-slate-900">
                <div className="flex items-center justify-between font-bold text-[8.5px] text-slate-900">
                  <span>BASE DE CÁLCULO</span>
                  <span>(R$)</span>
                </div>
                <p className="text-right font-bold text-[10.5px] text-slate-950 mt-1 tabular-nums">
                  {formatDecimalBR(baseCalculo)}
                </p>
              </div>
              <div className="p-1.5 border-r border-slate-900">
                <div className="flex items-center justify-between font-bold text-[8.5px] text-slate-900">
                  <span>ALÍQUOTA</span>
                  <span>(%)</span>
                </div>
                <p className="text-right font-semibold text-[10.5px] text-slate-950 mt-1 tabular-nums">
                  {formatDecimalBR(aliquotaIss)}
                </p>
              </div>
              <div className="p-1.5">
                <div className="flex items-center justify-between font-bold text-[8.5px] text-slate-900">
                  <span>ISS</span>
                  <span>(R$)</span>
                </div>
                <p className="text-right font-semibold text-[10.5px] text-slate-950 mt-1 tabular-nums">
                  {formatDecimalBR(valorIss)}
                </p>
              </div>
            </div>

            {/* 8. DEMONSTRATIVO DOS TRIBUTOS FEDERAIS | DESCONTOS DIVERSOS | VALOR LÍQUIDO */}
            <div className="grid grid-cols-12 border-b border-slate-900 text-[9.5px]">
              {/* Tributos Federais (7 colunas) */}
              <div className="col-span-7 border-r border-slate-900">
                <div className="border-b border-slate-900 bg-slate-100/70 py-1 px-2 text-center">
                  <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-950">
                    DEMONSTRATIVO DOS TRIBUTOS FEDERAIS
                  </span>
                </div>
                <div className="grid grid-cols-5">
                  <div className="p-1.5 border-r border-slate-900">
                    <div className="flex items-center justify-between font-bold text-[8px] text-slate-900">
                      <span>INSS</span>
                      <span>(R$)</span>
                    </div>
                    <p className="text-right font-semibold text-[10px] text-slate-950 mt-1 tabular-nums">
                      {formatDecimalBR(valInss)}
                    </p>
                  </div>
                  <div className="p-1.5 border-r border-slate-900">
                    <div className="flex items-center justify-between font-bold text-[8px] text-slate-900">
                      <span>IR</span>
                      <span>(R$)</span>
                    </div>
                    <p className="text-right font-semibold text-[10px] text-slate-950 mt-1 tabular-nums">
                      {formatDecimalBR(valIr)}
                    </p>
                  </div>
                  <div className="p-1.5 border-r border-slate-900">
                    <div className="flex items-center justify-between font-bold text-[8px] text-slate-900">
                      <span>CSLL</span>
                      <span>(R$)</span>
                    </div>
                    <p className="text-right font-semibold text-[10px] text-slate-950 mt-1 tabular-nums">
                      {formatDecimalBR(valCsll)}
                    </p>
                  </div>
                  <div className="p-1.5 border-r border-slate-900">
                    <div className="flex items-center justify-between font-bold text-[8px] text-slate-900">
                      <span>COFINS</span>
                      <span>(R$)</span>
                    </div>
                    <p className="text-right font-semibold text-[10px] text-slate-950 mt-1 tabular-nums">
                      {formatDecimalBR(valCofins)}
                    </p>
                  </div>
                  <div className="p-1.5">
                    <div className="flex items-center justify-between font-bold text-[8px] text-slate-900">
                      <span>PIS</span>
                      <span>(R$)</span>
                    </div>
                    <p className="text-right font-semibold text-[10px] text-slate-950 mt-1 tabular-nums">
                      {formatDecimalBR(valPis)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Descontos Diversos (2 colunas) */}
              <div className="col-span-2 border-r border-slate-900 p-1.5 flex flex-col justify-between">
                <div className="flex items-start justify-between font-bold text-[8.5px] text-slate-900 leading-tight">
                  <span>DESCONTOS DIVERSOS</span>
                  <span>(R$)</span>
                </div>
                <p className="text-right font-semibold text-[10.5px] text-slate-950 tabular-nums mt-auto">
                  {formatDecimalBR(descDiversos)}
                </p>
              </div>

              {/* Valor Líquido (3 colunas) */}
              <div className="col-span-3 p-1.5 flex flex-col justify-between bg-slate-50/70">
                <div className="flex items-center justify-between font-black text-[9.5px] text-slate-950">
                  <span>VALOR LÍQUIDO</span>
                  <span>(R$)</span>
                </div>
                <p className="text-right font-black text-[14px] text-slate-950 tabular-nums mt-auto">
                  {formatDecimalBR(valorLiquido)}
                </p>
              </div>
            </div>

            {/* 9. SEÇÃO: OUTRAS INFORMAÇÕES */}
            <div className="border-b border-slate-900 bg-slate-100/70 py-1 px-2 text-center">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-950">
                OUTRAS INFORMAÇÕES
              </span>
            </div>
            <div className="p-2.5 text-[9px] text-slate-900 space-y-1 min-h-[62px]">
              <p className="font-semibold">
                (Valor Líquido = Valor Serviço - INSS - IR - CSLL - COFINS - PIS - Descontos Diversos - ISS Retido - Desconto Incondicional)
              </p>
              <p>
                • Documento emitido eletronicamente pelo Motor de Faturamento Oficial <strong>GIPP.® SISTEMAS</strong>. Serviço de licenciamento de software isento de retenção na fonte conforme legislação aplicável a entidades religiosas sem fins lucrativos (Art. 150, VI, &quot;c&quot; da CF/88).
              </p>
              <p>
                • A quitação desta fatura renova automaticamente o ciclo de licenciamento e suporte técnico por +30 (trinta) dias para a instituição <strong>{tomadorRazao}</strong>.
              </p>
            </div>
          </div>

          {/* RODAPÉ EXTERNO DE CONSULTA DE AUTENTICIDADE (IDÊNTICO AO LAYOUT DE REFERÊNCIA) */}
          <div className="mt-2.5 text-right text-[9.5px] text-slate-800">
            Consulte a autenticidade deste documento acessando o site{' '}
            <span className="font-semibold underline">{prestadorSite}</span> • Código:{' '}
            <span className="font-mono font-bold">{codVerificacao}</span>
          </div>
        </div>
      );
    }

    // =========================================================================
    // CONTRATO OFICIAL DE LICENCIAMENTO DE SOFTWARE SaaS (PADRÃO CARTORÁRIO & JURÍDICO)
    // =========================================================================
    const prestadorRaw = data?.prestador || igreja?.prestador_servico || {};
    const saasCfg = data?.saasConfig || {};

    const logoSistemaContrato =
      saasCfg.icone_sistema ||
      igreja?.icone_sistema ||
      prestadorRaw.logo ||
      igreja?.saas_dev_imagem ||
      'https://cdn-icons-png.flaticon.com/512/3004/3004613.png';

    const logoIgrejaContrato =
      saasCfg.logo_igreja ||
      tenant.logo ||
      tenant.logo_url ||
      igreja?.logo ||
      igreja?.logo_url ||
      '';

    const protocoloContrato = safeText(
      contrato.protocolo ||
        `CTR-GIPP-${safeText(tenant.id || 'MATRIZ').slice(0, 6).toUpperCase()}-${new Date().getFullYear()}`
    );
    const hashContrato = safeText(
      contrato.hash_assinatura || `SHA256-${protocoloContrato}-GIPP-AUTH`
    );
    const dataEmissaoContrato = safeText(
      contrato.data_emissao || new Date().toLocaleDateString('pt-BR')
    );

    // Qualificação da CONTRATADA (Licenciante GIPP)
    const contratadaRazao = safeText(
      prestadorRaw.nome ||
        saasCfg.nome_desenvolvedor ||
        'GIPP TECNOLOGIA E SISTEMAS ECLESIÁSTICOS LTDA'
    );
    const contratadaFantasia = safeText(
      prestadorRaw.fantasia ||
        saasCfg.nome_sistema ||
        'GIPP.® SISTEMAS — GESTÃO INTEGRADA DE PORTAIS PASTORAIS'
    );
    const contratadaCnpj = safeText(prestadorRaw.cnpj || '48.921.583/0001-51');
    const contratadaEndereco = safeText(
      prestadorRaw.endereco || 'Av. Central de Tecnologia e Inovação Digital, 1000 - Centro Empresarial'
    );
    const contratadaCidadeUf = safeText(prestadorRaw.cidade_uf || 'BRASÍLIA - DF');
    const contratadaCep = safeText(prestadorRaw.cep || '70040-010');
    const contratadaEmail = safeText(
      prestadorRaw.email || saasCfg.email || 'juridico@gippsistemas.com.br'
    );
    const contratadaFone = safeText(
      prestadorRaw.telefone || saasCfg.whatsapp || '(61) 99999-0000'
    );
    const contratadaPix = safeText(
      saasCfg.chave_pix || prestadorRaw.chave_pix || igreja?.saas_chave_pix || contratadaCnpj
    );

    // Qualificação da CONTRATANTE (Igreja Licenciada)
    const contratanteRazao = safeText(
      tenant.nome || tenant.igreja || igreja?.nome || 'IGREJA EVANGÉLICA CONTRATANTE'
    );
    const contratanteCnpj = safeText(
      tenant.cnpj || igreja?.cnpj || contrato.cpf_contratante || 'Não Informado'
    );
    const contratanteEndereco = safeText(
      [tenant.endereco || igreja?.endereco, tenant.bairro || igreja?.bairro]
        .filter(Boolean)
        .join(', ') || 'Sede Administrativa da Instituição Religiosa'
    );
    const contratanteCidade = safeText(tenant.cidade || igreja?.cidade || 'Sede Municipal');
    const contratanteUf = safeText(tenant.uf || igreja?.uf || igreja?.estado || 'BR');
    const contratanteCep = safeText(tenant.cep || igreja?.cep || '00000-000');
    const contratanteEmail = safeText(tenant.email || igreja?.email || 'secretaria@igreja.org.br');
    const contratanteFone = safeText(tenant.telefone || igreja?.telefone || 'Não Informado');
    const contratanteRep = safeText(
      contrato.representante_contratante ||
        tenant.pastor ||
        igreja?.pastor_presidente ||
        igreja?.pastor ||
        'Pastor Presidente'
    );
    const contratanteCpf = safeText(contrato.cpf_contratante || tenant.cpf || 'Não Informado');
    const contratanteCargo = safeText(
      contrato.cargo_contratante || 'Pastor Presidente / Representante Legal'
    );
    const contratanteAppId = safeText(tenant.id || 'MATRIZ-GIPP');

    const planoContratado = safeText(contrato.plano || tenant.plano || 'Avançado').toUpperCase();
    const diaVencimento = safeText(contrato.vencimento_dia || 10);
    const valorAnual = valor * 12;

    return (
      <div className="bg-white text-slate-950 font-serif text-[10.5px] leading-[1.6] select-text">
        {/* MOLDURA CARTORÁRIA OFICIAL DO INSTRUMENTO CONTRATUAL */}
        <div className="border-[1.5px] border-slate-900 p-5 space-y-4">
          
          {/* 1. CABEÇALHO TABELIONATO / CARTORÁRIO COM LOGOS DO BANCO E QR CODE */}
          <div className="border-[1.5px] border-slate-900 grid grid-cols-12 font-sans">
            {/* Logo Oficial do Sistema GIPP (do Banco) */}
            <div className="col-span-2 p-2.5 border-r border-slate-900 flex flex-col items-center justify-center bg-white">
              <div className="w-16 h-16 rounded border border-slate-300 bg-white p-1 flex items-center justify-center">
                <img
                  src={logoSistemaContrato}
                  alt="Logo Oficial GIPP"
                  crossOrigin="anonymous"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="text-[7.5px] font-black uppercase tracking-widest text-slate-900 mt-1 text-center leading-none">
                GIPP.® SISTEMAS
              </span>
              <span className="text-[6.5px] font-bold uppercase text-slate-600 text-center">
                Licenciante Oficial
              </span>
            </div>

            {/* Título Jurídico Central */}
            <div className="col-span-8 p-3 border-r border-slate-900 flex flex-col items-center justify-center text-center">
              <span className="text-[8.5px] font-black uppercase tracking-[0.2em] text-slate-700">
                INSTRUMENTO PARTICULAR COM FORÇA DE TÍTULO EXECUTIVO EXTRAJUDICIAL
              </span>
              <h1 className="text-[13px] font-black uppercase tracking-tight text-slate-950 leading-snug mt-0.5">
                CONTRATO DE LICENCIAMENTO DE USO DE SOFTWARE (SaaS), HOSPEDAGEM EM NUVEM E SUPORTE TÉCNICO
              </h1>
              <div className="mt-2 pt-1.5 border-t border-slate-300 w-full flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5 text-[8.5px] text-slate-800">
                <span>
                  <strong>Protocolo de Registro:</strong>{' '}
                  <span className="font-mono font-bold text-slate-950">{protocoloContrato}</span>
                </span>
                <span>
                  <strong>Data de Lavratura:</strong> {dataEmissaoContrato}
                </span>
                <span>
                  <strong>Plano:</strong> {planoContratado}
                </span>
              </div>
              <p className="text-[8px] font-mono text-slate-700 mt-0.5">
                <strong>Hash SHA-256:</strong> {hashContrato}
              </p>
            </div>

            {/* QR Code de Validação + Logo da Igreja Contratante */}
            <div className="col-span-2 p-2 flex flex-col items-center justify-center bg-white">
              <QrCodeImg
                value={`GIPP-CONTRATO|PROT:${protocoloContrato}|HASH:${hashContrato}|IGREJA:${contratanteRazao}|VALOR:${valor.toFixed(2)}`}
                size={68}
              />
              <span className="text-[7px] font-bold uppercase tracking-wider text-slate-700 mt-1 text-center">
                Validação Digital
              </span>
            </div>
          </div>

          {/* 2. QUADRO DE QUALIFICAÇÃO DAS PARTES CONTRATANTES (COM LOGO DA IGREJA NO TOMADOR/CONTRATANTE) */}
          <div className="border border-slate-900 font-sans text-[9.5px] leading-snug">
            <div className="bg-slate-100 border-b border-slate-900 py-1 px-2.5 font-black uppercase tracking-wider text-center text-[10px]">
              I. IDENTIFICAÇÃO E QUALIFICAÇÃO JURÍDICA DAS PARTES CONTRATANTES
            </div>

            {/* I.1 - CONTRATADA (SEM LOGO NO CORPO, APENAS DADOS JURÍDICOS) */}
            <div className="p-2.5 border-b border-slate-900">
              <p className="font-black text-[10px] uppercase text-slate-950 mb-0.5">
                1. CONTRATADA (LICENCIANTE E PROVEDORA DA TECNOLOGIA SaaS):
              </p>
              <p className="text-justify text-slate-900">
                <strong>{contratadaRazao}</strong> (Nome Fantasia: <strong>{contratadaFantasia}</strong>), pessoa jurídica de direito privado, inscrita no CNPJ/MF sob o nº <strong>{contratadaCnpj}</strong>, com sede administrativa em {contratadaEndereco}, {contratadaCidadeUf}, CEP {contratadaCep}, endereço eletrônico oficial <strong>{contratadaEmail}</strong> e canal de atendimento <strong>{contratadaFone}</strong>, neste ato representada na forma de seus atos constitutivos, doravante denominada simplesmente <strong>CONTRATADA</strong> ou <strong>LICENCIANTE</strong>.
              </p>
            </div>

            {/* I.2 - CONTRATANTE (COM CAMPO OFICIAL DA LOGO DA IGREJA DO BANCO DE DADOS) */}
            <div className="p-2.5">
              <div className="flex items-start gap-3">
                <div className="w-16 h-16 rounded border border-slate-400 bg-white p-1 flex flex-col items-center justify-center shrink-0 mt-0.5">
                  {logoIgrejaContrato ? (
                    <img
                      src={logoIgrejaContrato}
                      alt="Logo da Igreja Contratante"
                      crossOrigin="anonymous"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-center leading-tight">
                      <span className="block text-[8px] font-black uppercase text-slate-700">LOGO</span>
                      <span className="block text-[7px] font-bold uppercase text-slate-500">IGREJA</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-black text-[10px] uppercase text-slate-950 mb-0.5">
                    2. CONTRATANTE (INSTITUIÇÃO ECLESIÁSTICA LICENCIADA / TOMADORA):
                  </p>
                  <p className="text-justify text-slate-900">
                    <strong>{contratanteRazao}</strong>, organização religiosa sem fins lucrativos (Art. 44, IV, do Código Civil Brasileiro — Lei nº 10.406/2002), inscrita no CNPJ/CPF sob o nº <strong>{contratanteCnpj}</strong>, código identificador de instância (App ID) <strong>{contratanteAppId}</strong>, sediada em {contratanteEndereco}, {contratanteCidade} - {contratanteUf}, CEP {contratanteCep}, e-mail <strong>{contratanteEmail}</strong>, telefone <strong>{contratanteFone}</strong>, neste ato legalmente representada por seu(sua) <strong>{contratanteCargo}</strong>, Sr.(a) <strong>{contratanteRep}</strong>, portador(a) do CPF nº <strong>{contratanteCpf}</strong>, doravante denominada simplesmente <strong>CONTRATANTE</strong> ou <strong>LICENCIADA</strong>.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* PREÂMBULO JURÍDICO */}
          <p className="text-justify indent-6 text-[10px]">
            As partes acima identificadas e qualificadas têm, entre si, justo e acertado o presente <strong>CONTRATO DE LICENCIAMENTO DE USO DE SOFTWARE COMO SERVIÇO (SaaS), HOSPEDAGEM EM NUVEM E SUPORTE TÉCNICO ESPECIALIZADO</strong>, que se regerá pelas disposições da Lei Federal nº 9.609/1998 (Lei do Software), Lei Federal nº 9.610/1998 (Direitos Autorais), Lei Federal nº 10.406/2002 (Código Civil Brasileiro), Lei Federal nº 12.965/2014 (Marco Civil da Internet), Lei Federal nº 13.709/2018 (Lei Geral de Proteção de Dados Pessoais — LGPD) e Medida Provisória nº 2.200-2/2001 (Validade Jurídica de Documentos Eletrônicos), mediante as cláusulas e condições a seguir estipuladas:
          </p>

          {/* CLÁUSULA PRIMEIRA - DO OBJETO */}
          <div className="space-y-1.5 text-justify text-[10px]">
            <h3 className="font-sans font-black text-[10.5px] uppercase text-slate-950 border-b border-slate-400 pb-0.5">
              CLÁUSULA PRIMEIRA — DO OBJETO CONTRATUAL
            </h3>
            <p>
              <strong>1.1.</strong> O presente instrumento tem por objeto a concessão, pela <strong>CONTRATADA</strong> à <strong>CONTRATANTE</strong>, de licença de direito de uso, em caráter não exclusivo, intransferível, temporário e oneroso, do sistema integrado de gestão eclesiástica denominado <strong>GIPP.® — GESTÃO INTEGRADA DE PORTAIS PASTORAIS</strong>, disponibilizado na modalidade <em>Software as a Service</em> (SaaS / Computação em Nuvem) e Aplicativo Web Progressivo (PWA) multi-dispositivos, no <strong>PLANO {planoContratado}</strong>.
            </p>
            <p>
              <strong>1.2.</strong> O licenciamento compreende a disponibilização da plataforma em ambiente de nuvem criptografada sob o identificador exclusivo de banco de dados (Tenant App ID) <strong>{contratanteAppId}</strong>, bem como a manutenção corretiva, atualizações evolutivas automáticas, sincronização híbrida (<em>Dual-Sync Online/Offline</em>) e suporte técnico operacional.
            </p>
          </div>

          {/* CLÁUSULA SEGUNDA - DA ESTRUTURA DO SOFTWARE E MÓDULOS OFERECIDOS */}
          <div className="space-y-2 text-justify text-[10px]">
            <h3 className="font-sans font-black text-[10.5px] uppercase text-slate-950 border-b border-slate-400 pb-0.5">
              CLÁUSULA SEGUNDA — DA ARQUITETURA DO SOFTWARE E ESCOPO FUNCIONAL ENTREGUE AO CLIENTE
            </h3>
            <p>
              <strong>2.1.</strong> Pela vigência deste contrato, a <strong>CONTRATADA</strong> disponibiliza à <strong>CONTRATANTE</strong> a arquitetura tecnológica completa do ecossistema <strong>GIPP.® SISTEMAS</strong>, estruturada nos seguintes núcleos operacionais e módulos funcionais:
            </p>

            {/* Tabela Estruturada de Módulos do Software */}
            <table className="w-full border-collapse border border-slate-900 font-sans text-[9px] my-1.5">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-900 text-slate-950 uppercase">
                  <th className="p-1.5 border-r border-slate-900 text-left w-1/4">Núcleo / Módulo do Sistema</th>
                  <th className="p-1.5 text-left">Especificação Técnica das Funcionalidades e Entregáveis ao Cliente</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400">
                <tr>
                  <td className="p-1.5 border-r border-slate-900 font-bold">1. Secretaria Ministerial &amp; Rol de Membros</td>
                  <td className="p-1.5">Prontuário completo de membros, congregados e obreiros; histórico eclesiástico, batismos, consagrações, emissão de cartas de recomendação/mudança, certidões oficiais, ficha cadastral e controle de filiais/congregações.</td>
                </tr>
                <tr>
                  <td className="p-1.5 border-r border-slate-900 font-bold">2. Estúdio de Credenciais 3D &amp; QR Code</td>
                  <td className="p-1.5">Geração individual e em lote de carteirinhas de membro e credenciais ministeriais com tecnologia de validação instantânea via QR Code, assinatura digitalizada e impressão em folha A4 ou PVC.</td>
                </tr>
                <tr>
                  <td className="p-1.5 border-r border-slate-900 font-bold">3. Tesouraria, Finanças &amp; Contabilidade / DP</td>
                  <td className="p-1.5">Livro caixa, controle de dízimos, ofertas, votos e campanhas, contas a pagar e receber, conciliação PIX/Boleto, balancetes mensais, folha de ponto, gestão de obreiros/RH, patrimônio, almoxarifado e mapa estatístico convencional.</td>
                </tr>
                <tr>
                  <td className="p-1.5 border-r border-slate-900 font-bold">4. Escola Bíblica (EBD) &amp; Universidade Teológica</td>
                  <td className="p-1.5">Gestão de classes, matrículas, chamada digital, relatórios pedagógicos, revista digital interativa e plataforma EAD Teológica estruturada nos 24 capítulos da Declaração de Fé (CGADB/CPAD), com emissão de certificados e histórico escolar.</td>
                </tr>
                <tr>
                  <td className="p-1.5 border-r border-slate-900 font-bold">5. Púlpito Digital, Louvor &amp; Projeção Multimídia</td>
                  <td className="p-1.5">Painel de condução de culto ao vivo, Bíblia de projeção em múltiplas versões, gerador de slides, integração Holyrics Studio, gestão de repertório/cifras e escalas ministeriais com notificações.</td>
                </tr>
                <tr>
                  <td className="p-1.5 border-r border-slate-900 font-bold">6. GIPP Kids, Eventos, Loja &amp; Suíte Office</td>
                  <td className="p-1.5">Segurança infantil com etiqueta e check-in/out por QR Code, gestão de congressos e inscrições com scanner de portaria, Loja Virtual com recibo fiscal, além de editores nativos GIPP Docs, GIPP Planilhas e integração opcional Google Workspace.</td>
                </tr>
                <tr>
                  <td className="p-1.5 border-r border-slate-900 font-bold">7. Motor de Impressão Oficial GIPP.® &amp; Portal PWA</td>
                  <td className="p-1.5">Motor proprietário de editoração A4 com exportação em alta definição (PDF/Impressão Direta), certidões, atas, certificados e Portal Exclusivo do Membro instalável em smartphones Android, iOS e Desktop.</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* CLÁUSULA TERCEIRA - DA DISPONIBILIDADE (SLA), HOSPEDAGEM E SUPORTE */}
          <div className="space-y-1.5 text-justify text-[10px]">
            <h3 className="font-sans font-black text-[10.5px] uppercase text-slate-950 border-b border-slate-400 pb-0.5">
              CLÁUSULA TERCEIRA — DO ACORDO DE NÍVEL DE SERVIÇO (SLA), INFRAESTRUTURA CLOUD E SUPORTE TÉCNICO
            </h3>
            <p>
              <strong>3.1.</strong> A <strong>CONTRATADA</strong> garante um Índice de Disponibilidade Mensal (<em>Uptime SLA</em>) de <strong>99,5% (noventa e nove vírgula cinco por cento)</strong> para os servidores de banco de dados em nuvem, operando com arquitetura redundante e tecnologia <em>Dual-Sync Offline</em>, que permite a continuidade das operações locais mesmo em caso de oscilação temporária da internet da <strong>CONTRATANTE</strong>.
            </p>
            <p>
              <strong>3.2.</strong> O suporte técnico será prestado remotamente pela equipe de engenharia e atendimento da <strong>CONTRATADA</strong> por meio de chat integrado ao sistema, WhatsApp oficial ({contratadaFone}) e e-mail ({contratadaEmail}), em dias úteis, das 08h00 às 18h00, com prazo máximo de resposta inicial de até 4 (quatro) horas úteis para chamados críticos.
            </p>
            <p>
              <strong>3.3.</strong> As atualizações tecnológicas, correções de segurança e melhorias de layout implementadas no núcleo do <strong>GIPP.® SISTEMAS</strong> serão disponibilizadas automaticamente à <strong>CONTRATANTE</strong> sem custo adicional dentro do plano contratado.
            </p>
          </div>

          {/* CLÁUSULA QUARTA - DO PREÇO, FORMA DE PAGAMENTO E REAJUSTE */}
          <div className="space-y-1.5 text-justify text-[10px]">
            <h3 className="font-sans font-black text-[10.5px] uppercase text-slate-950 border-b border-slate-400 pb-0.5">
              CLÁUSULA QUARTA — DO VALOR DO LICENCIAMENTO, FORMA DE PAGAMENTO E ENCARGOS MORATÓRIOS
            </h3>
            <p>
              <strong>4.1.</strong> Pelo licenciamento e serviços descritos neste contrato, a <strong>CONTRATANTE</strong> pagará à <strong>CONTRATADA</strong> a mensalidade fixa de <strong>{formatBRL(valor)} ({valorPorExtenso(valor)})</strong>, com vencimento todo dia <strong>{diaVencimento}</strong> de cada mês subsequente, perfazendo o valor global estimado de <strong>{formatBRL(valorAnual)} ({valorPorExtenso(valorAnual)})</strong> para o ciclo anual de 12 (doze) meses.
            </p>
            <p>
              <strong>4.2.</strong> Os pagamentos serão efetuados mediante transferência via <strong>PIX Oficial</strong> (Chave: <span className="font-mono font-bold">{contratadaPix}</span>), boleto bancário registrado ou link de faturamento emitido pelo painel financeiro do sistema, servindo o comprovante bancário ou a Nota Fiscal de Serviços Eletrônica (NFS-e) emitida pela <strong>CONTRATADA</strong> como recibo de quitação.
            </p>
            <p>
              <strong>4.3.</strong> O atraso no pagamento de qualquer parcela sujeitará a <strong>CONTRATANTE</strong>, independentemente de notificação prévia, à multa moratória de 2% (dois por cento) sobre o valor devido, acrescida de juros de mora de 1% (um por cento) ao mês <em>pro rata die</em> e correção monetária pelo índice IPCA/IBGE.
            </p>
            <p>
              <strong>4.4.</strong> Transcorridos 15 (quinze) dias de inadimplência após o vencimento sem a devida regularização, a <strong>CONTRATADA</strong> poderá suspender temporariamente o acesso de escrita ao painel administrativo (mantendo a integridade integral do banco de dados da igreja), sendo o acesso restabelecido imediatamente após a confirmação de pagamento.
            </p>
          </div>

          {/* CLÁUSULA QUINTA - DAS OBRIGAÇÕES E GARANTIAS DA CONTRATADA */}
          <div className="space-y-1.5 text-justify text-[10px]">
            <h3 className="font-sans font-black text-[10.5px] uppercase text-slate-950 border-b border-slate-400 pb-0.5">
              CLÁUSULA QUINTA — DAS OBRIGAÇÕES, DEVERES E RESPONSABILIDADES DA CONTRATADA (LICENCIANTE)
            </h3>
            <p>
              <strong>5.1.</strong> Constituem obrigações legais e contratuais da <strong>CONTRATADA</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-0.5">
              <li><strong>a)</strong> Manter o software <strong>GIPP.®</strong> em pleno funcionamento, assegurando a integridade, disponibilidade e confidencialidade dos registros armazenados na instância <strong>{contratanteAppId}</strong>;</li>
              <li><strong>b)</strong> Executar rotinas automatizadas de backup em nuvem com criptografia em trânsito (TLS/SSL) e em repouso, além de disponibilizar ferramenta nativa para exportação integral de backup local (formato JSON/Excel/PDF) a qualquer momento pela <strong>CONTRATANTE</strong>;</li>
              <li><strong>c)</strong> Garantir que o software não infringe direitos autorais, patentes ou segredos industriais de terceiros, responsabilizando-se integralmente pela regularidade técnica do código-fonte nos termos da Lei nº 9.609/1998;</li>
              <li><strong>d)</strong> Prestar suporte técnico qualificado e emitir mensalmente o Demonstrativo de Faturamento / Nota Fiscal de Serviços Eletrônica correspondente aos pagamentos recebidos.</li>
            </ul>
          </div>

          {/* CLÁUSULA SEXTA - DAS OBRIGAÇÕES E RESPONSABILIDADES DA CONTRATANTE */}
          <div className="space-y-1.5 text-justify text-[10px]">
            <h3 className="font-sans font-black text-[10.5px] uppercase text-slate-950 border-b border-slate-400 pb-0.5">
              CLÁUSULA SEXTA — DAS OBRIGAÇÕES, DEVERES E RESPONSABILIDADES DA CONTRATANTE (IGREJA LICENCIADA)
            </h3>
            <p>
              <strong>6.1.</strong> Constituem obrigações legais e contratuais da <strong>CONTRATANTE</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-0.5">
              <li><strong>a)</strong> Efetuar pontualmente o pagamento das mensalidades nas datas de vencimento pactuadas na Cláusula Quarta;</li>
              <li><strong>b)</strong> Zelar pelo sigilo e guarda das credenciais de acesso (logins e senhas de administradores, tesoureiros, secretários e professores), sendo de sua exclusiva responsabilidade todos os atos praticados por seus usuários credenciados;</li>
              <li><strong>c)</strong> Responsabilizar-se integralmente pela veracidade, exatidão e legalidade dos dados cadastrais, lançamentos financeiros, atas e documentos inseridos no sistema por seus prepostos;</li>
              <li><strong>d)</strong> Abster-se de ceder, sublicenciar, alugar, copiar, praticar engenharia reversa ou descompilar o código-fonte da plataforma <strong>GIPP.® SISTEMAS</strong>, sob pena de rescisão imediata e aplicação das sanções civis e penais previstas na Lei nº 9.609/1998.</li>
            </ul>
          </div>

          {/* CLÁUSULA SÉTIMA - DA PROPRIEDADE INTELECTUAL E TITULARIDADE DOS DADOS */}
          <div className="space-y-1.5 text-justify text-[10px]">
            <h3 className="font-sans font-black text-[10.5px] uppercase text-slate-950 border-b border-slate-400 pb-0.5">
              CLÁUSULA SÉTIMA — DA PROPRIEDADE INTELECTUAL DO SOFTWARE E TITULARIDADE DO BANCO DE DADOS
            </h3>
            <p>
              <strong>7.1. Propriedade do Software:</strong> Todos os direitos autorais, marcas, logotipos, código-fonte, algoritmos, arquitetura visual e o Motor de Impressão Oficial do sistema <strong>GIPP.®</strong> são de propriedade exclusiva da <strong>CONTRATADA</strong>, protegidos pela Lei Federal nº 9.609/1998 e pela Lei Federal nº 9.610/1998, não implicando este contrato em qualquer transferência de titularidade intelectual à <strong>CONTRATANTE</strong>.
            </p>
            <p>
              <strong>7.2. Titularidade Exclusiva dos Dados pela Igreja:</strong> Todo o acervo de dados inserido pela <strong>CONTRATANTE</strong> (cadastros de membros, fotos, históricos financeiros, atas, documentos e relatórios) pertence única e exclusivamente à <strong>CONTRATANTE ({contratanteRazao})</strong>, sendo vedado à <strong>CONTRATADA</strong> comercializar, compartilhar ou utilizar tais informações para finalidade diversa da execução técnica deste contrato.
            </p>
          </div>

          {/* CLÁUSULA OITAVA - DA PROTEÇÃO DE DADOS PESSOAIS (LGPD) E SIGILO */}
          <div className="space-y-1.5 text-justify text-[10px]">
            <h3 className="font-sans font-black text-[10.5px] uppercase text-slate-950 border-b border-slate-400 pb-0.5">
              CLÁUSULA OITAVA — DA CONFORMIDADE COM A LGPD (LEI Nº 13.709/2018) E CONFIDENCIALIDADE
            </h3>
            <p>
              <strong>8.1.</strong> Para os fins da Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD), a <strong>CONTRATANTE</strong> figura como <strong>CONTROLADORA</strong> dos dados pessoais de seus membros, obreiros e dizimistas, enquanto a <strong>CONTRATADA</strong> atua exclusivamente como <strong>OPERADORA</strong> tecnológica, realizando o tratamento e armazenamento seguro dos dados em estrita observância às instruções da Controladora.
            </p>
            <p>
              <strong>8.2.</strong> Ambas as partes comprometem-se a manter absoluto sigilo sobre todas as informações confidenciais, dados sensíveis de convicção religiosa (Art. 5º, II, da LGPD) e registros contábeis a que tiverem acesso em razão deste contrato, obrigação esta que subsistirá por prazo indeterminado mesmo após o encerramento da relação contratual.
            </p>
          </div>

          {/* CLÁUSULA NONA - DA VIGÊNCIA, RESCISÃO E PORTABILIDADE DOS DADOS */}
          <div className="space-y-1.5 text-justify text-[10px]">
            <h3 className="font-sans font-black text-[10.5px] uppercase text-slate-950 border-b border-slate-400 pb-0.5">
              CLÁUSULA NONA — DA VIGÊNCIA, DENÚNCIA, RESCISÃO E DEVOLUÇÃO INTEGRAL DO ACERVO DE DADOS
            </h3>
            <p>
              <strong>9.1.</strong> O presente contrato entra em vigor na data de sua assinatura/homologação ({dataEmissaoContrato}), vigorando pelo prazo inicial de 12 (doze) meses, renovando-se automaticamente por períodos sucessivos, salvo manifestação em contrário de qualquer das partes.
            </p>
            <p>
              <strong>9.2. Rescisão sem Multa Fidelidade:</strong> Qualquer das partes poderá resilir unilateralmente o presente instrumento a qualquer tempo, sem incidência de multa rescisória ou cláusula de fidelidade abusiva, mediante aviso prévio por escrito ou via sistema com antecedência mínima de <strong>30 (trinta) dias</strong>, permanecendo devidas apenas as mensalidades proporcionais aos serviços efetivamente utilizados até a data do encerramento.
            </p>
            <p>
              <strong>9.3. Portabilidade e Entrega de Backup Final:</strong> Em qualquer hipótese de término ou rescisão contratual, fica assegurado à <strong>CONTRATANTE</strong> o prazo de 30 (trinta) dias para exportar gratuitamente a cópia integral de seu banco de dados (membros, financeiro, documentos e relatórios) por meio do painel de backup do sistema.
            </p>
          </div>

          {/* CLÁUSULA DÉCIMA - DA VALIDADE JURÍDICA, TÍTULO EXECUTIVO E FORO */}
          <div className="space-y-1.5 text-justify text-[10px]">
            <h3 className="font-sans font-black text-[10.5px] uppercase text-slate-950 border-b border-slate-400 pb-0.5">
              CLÁUSULA DÉCIMA — DA VALIDADE JURÍDICA CARTORÁRIA E ELETRÔNICA, TÍTULO EXECUTIVO E FORO
            </h3>
            <p>
              <strong>10.1.</strong> As partes reconhecem a plena validade jurídica deste contrato, seja quando assinado fisicamente para reconhecimento de firma em Tabelionato de Notas / Registro de Títulos e Documentos, seja quando assinado eletronicamente mediante captura gráfica e hash criptográfico SHA-256, nos exatos termos do <strong>Art. 10, § 2º, da Medida Provisória nº 2.200-2/2001</strong> e do <strong>Art. 784, III e § 4º, do Código de Processo Civil (Lei nº 13.105/2015)</strong>, constituindo título executivo extrajudicial líquido, certo e exigível.
            </p>
            <p>
              <strong>10.2. Foro de Eleição:</strong> Para dirimir quaisquer controvérsias oriundas deste instrumento que não possam ser solucionadas amigavelmente, as partes elegem o Foro da Comarca de <strong>{contratanteCidade}/{contratanteUf}</strong>, com renúncia expressa a qualquer outro, por mais privilegiado que seja.
            </p>
          </div>

          {/* FECHO SOLENE DE LAVRATURA */}
          <p className="text-justify indent-6 text-[10px] pt-1 font-semibold">
            E, por estarem assim justas e contratadas, as partes firmam o presente instrumento em 02 (duas) vias de igual teor e forma, juntamente com 02 (duas) testemunhas idôneas, para que produza todos os seus efeitos legais, jurídicos e cartorários.
          </p>

          <p className="text-right font-sans font-bold text-[10.5px] pt-1">
            {contratanteCidade} - {contratanteUf}, {formatDataExtensoBR(contrato.data_emissao)}.
          </p>

          {/* 3. QUADRO DE ASSINATURAS DAS PARTES (CONTRATADA & CONTRATANTE COM ASSINATURA DIGITAL OU FÍSICA) */}
          <div className="grid grid-cols-2 gap-8 pt-6 pb-2 font-sans avoid-break">
            {/* Assinatura da CONTRATADA (GIPP Sistemas) */}
            <div className="border border-slate-900 p-3 flex flex-col justify-between min-h-[125px] bg-white">
              <div className="flex items-center justify-between border-b border-slate-300 pb-1">
                <span className="text-[8px] font-black uppercase tracking-wider text-slate-700">
                  ASSINATURA DA CONTRATADA (LICENCIANTE)
                </span>
                <span className="text-[7.5px] font-mono font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-300">
                  CHANCELA DIGITAL OFICIAL
                </span>
              </div>

              <div className="my-auto py-2 flex flex-col items-center justify-center text-center">
                <div className="font-serif italic text-base font-bold text-slate-900 tracking-wide">
                  {contratadaRazao}
                </div>
                <span className="text-[7.5px] font-mono text-slate-600">
                  Assinado Digitalmente • Chave Mestra GIPP.®
                </span>
              </div>

              <div className="border-t border-slate-900 pt-1.5 text-center">
                <p className="text-[9.5px] font-black uppercase text-slate-950 leading-tight">
                  {contratadaRazao}
                </p>
                <p className="text-[8.5px] font-bold text-slate-700">
                  CNPJ: {contratadaCnpj} • Licenciante Oficial GIPP.®
                </p>
              </div>
            </div>

            {/* Assinatura da CONTRATANTE (Igreja Cliente) */}
            <div className="border border-slate-900 p-3 flex flex-col justify-between min-h-[125px] bg-white">
              <div className="flex items-center justify-between border-b border-slate-300 pb-1">
                <span className="text-[8px] font-black uppercase tracking-wider text-slate-700">
                  ASSINATURA DA CONTRATANTE (LICENCIADA)
                </span>
                <span className="text-[7.5px] font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-300">
                  {contrato.assinatura_grafica ? 'ASSINADO DIGITALMENTE' : 'RECONHECIMENTO DE FIRMA'}
                </span>
              </div>

              <div className="my-auto py-1.5 flex flex-col items-center justify-center text-center min-h-[54px]">
                {contrato.assinatura_grafica ? (
                  <img
                    src={contrato.assinatura_grafica}
                    alt="Assinatura do Representante da Igreja"
                    className="h-14 object-contain mx-auto"
                  />
                ) : (
                  <span className="text-[8px] text-slate-400 uppercase tracking-widest mt-4">
                    (Assinatura Física do Representante Legal)
                  </span>
                )}
              </div>

              <div className="border-t border-slate-900 pt-1.5 text-center">
                <p className="text-[9.5px] font-black uppercase text-slate-950 leading-tight">
                  {contratanteRazao}
                </p>
                <p className="text-[8.5px] font-bold text-slate-800">
                  Rep.: {contratanteRep} ({contratanteCargo}) • CPF: {contratanteCpf}
                </p>
              </div>
            </div>
          </div>

          {/* 4. QUADRO DE TESTEMUNHAS INSTRUMENTÁRIAS (ART. 784, III, CPC) */}
          <div className="border border-slate-900 p-3 font-sans avoid-break">
            <p className="text-[8.5px] font-black uppercase tracking-wider text-slate-800 mb-4 text-center">
              TESTEMUNHAS INSTRUMENTÁRIAS (ART. 784, INCISO III, DO CÓDIGO DE PROCESSO CIVIL)
            </p>
            <div className="grid grid-cols-2 gap-8">
              <div className="border-t border-slate-900 pt-1.5 text-[8.5px]">
                <p className="font-bold text-slate-950">1ª TESTEMUNHA — Nome: ________________________________________________</p>
                <p className="text-slate-700 mt-0.5">CPF: ___________________________ RG: ___________________________</p>
              </div>
              <div className="border-t border-slate-900 pt-1.5 text-[8.5px]">
                <p className="font-bold text-slate-950">2ª TESTEMUNHA — Nome: ________________________________________________</p>
                <p className="text-slate-700 mt-0.5">CPF: ___________________________ RG: ___________________________</p>
              </div>
            </div>
          </div>

          {/* 5. ESPAÇO RESERVADO PARA CHANCELA CARTORÁRIA + CERTIFICAÇÃO DIGITAL SHA-256 */}
          <div className="grid grid-cols-12 border border-slate-900 font-sans text-[8.5px] avoid-break">
            <div className="col-span-7 p-2.5 border-r border-slate-900 space-y-1 bg-slate-50/60">
              <p className="font-black uppercase text-slate-950 text-[9px]">
                CERTIFICADO DE AUTENTICIDADE E REGISTRO ELETRÔNICO GIPP.®
              </p>
              <p className="text-slate-800">
                <strong>Protocolo Único:</strong> <span className="font-mono font-bold">{protocoloContrato}</span> • <strong>Instância (App ID):</strong> <span className="font-mono font-bold">{contratanteAppId}</span>
              </p>
              <p className="text-slate-800 break-all">
                <strong>Assinatura Hash Criptográfica (SHA-256):</strong> <span className="font-mono font-bold">{hashContrato}</span>
              </p>
              <p className="text-[8px] text-slate-600">
                Documento homologado no Banco de Dados Mestre GIPP.® em {dataEmissaoContrato}, dotado de integridade verificável via leitura do QR Code no cabeçalho.
              </p>
            </div>
            <div className="col-span-5 p-2 flex flex-col items-center justify-center bg-white">
              <SeloOficialGipp
                igreja={igreja}
                tipoDocumento="Contrato Oficial GIPP"
                codigoSelo={protocoloContrato}
                protocolo={protocoloContrato}
                titular={safeText(igreja.nome || 'Contratante')}
                cargoResponsavel="Registro Eletrônico GIPP"
                size="compact"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
