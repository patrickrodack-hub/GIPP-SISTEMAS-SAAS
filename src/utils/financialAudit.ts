/**
 * Regras oficiais de Controladoria e Auditoria Financeira (GIPP)
 *
 * Princípio central:
 * - Nenhum lançamento pendente de confirmação bancária/conciliação (`conciliado === false`
 *   ou status pendente/cancelado/estornado) entra em planilhas validadas, saldos, DRE,
 *   gráficos consolidados ou informes fiscais (IRPF).
 * - Lançamentos legados (anteriores à introdução do campo `conciliado`, com `conciliado === undefined`
 *   e `status === 'pago'`) continuam preservados como válidos para não distorcer históricos antigos.
 */

export function isLancamentoValidado(item: any): boolean {
  if (!item || item.deleted === true) return false;
  if (item.conciliado === false) return false;

  const st = String(item.status || '').trim().toLowerCase();
  if (
    st === 'pendente' ||
    st === 'pendente_conciliacao' ||
    st === 'aguardando_confirmacao' ||
    st === 'cancelado' ||
    st === 'estornado'
  ) {
    return false;
  }

  return true;
}

export function isEntradaValidada(item: any): boolean {
  return Boolean(item && item.tipo === 'entrada' && isLancamentoValidado(item));
}

export function isSaidaPagaValidada(item: any): boolean {
  if (!item || item.tipo !== 'saida') return false;
  const st = String(item.status || '').trim().toLowerCase();
  return st === 'pago' && isLancamentoValidado(item);
}

export function isLancamentoPendenteConfirmacao(item: any): boolean {
  if (!item || item.deleted === true) return false;
  const st = String(item.status || '').trim().toLowerCase();
  if (st === 'cancelado' || st === 'estornado') return false;

  if (item.conciliado === false) return true;
  if (
    item.tipo === 'entrada' &&
    (st === 'pendente' || st === 'pendente_conciliacao' || st === 'aguardando_confirmacao')
  ) {
    return true;
  }
  return false;
}

export interface RealPixVerificationItemResult {
  id: string;
  txid?: string;
  confirmed: boolean;
  gatewayStatus: string;
  gatewayProvider?: string;
  gatewayPaymentId?: string;
  paidAt?: string;
  comprovante?: string;
  reason: string;
}

export interface RealPixVerificationResponse {
  success: boolean;
  gatewayConfigured: boolean;
  confirmedCount: number;
  pendingCount: number;
  results: RealPixVerificationItemResult[];
  logs: string[];
  error?: string;
}

/**
 * Consulta o servidor para verificar de forma REAL (sem simulação) se os lançamentos PIX
 * pendentes possuem confirmação bancária no gateway Asaas / registro oficial `pix_charges`.
 */
export async function verificarPixPendentesNoGateway(params: {
  appId: string;
  items: any[];
  bankApiKey?: string;
  bankSandbox?: boolean;
}): Promise<RealPixVerificationResponse> {
  const payload = {
    appId: params.appId,
    bankApiKey: params.bankApiKey || undefined,
    bankSandbox: params.bankSandbox,
    items: (params.items || []).map((item) => ({
      id: item.id,
      txid: item.pix_txid || item.tx_api_banco || item.txid || '',
      valor: Number(item.valor) || 0,
      descricao: item.descricao || '',
      membro_nome: item.membro_nome || '',
      data: item.data_competencia || item.data_pagamento || item.created_at || '',
    })),
  };

  const resp = await fetch('/api/financeiro/pix/verificar-conciliacao', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data.success) {
    throw new Error(data.error || `Falha na consulta ao servidor de conciliação (${resp.status}).`);
  }

  return data as RealPixVerificationResponse;
}
