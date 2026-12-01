export type CategoriaTipo = 'entrada' | 'saida' | 'patrimonio' | 'agenda';

export interface CategoriaItem {
  id: string;
  nome: string;
  tipo: CategoriaTipo;
  codigo?: string;
  descricao?: string;
  status?: 'Ativo' | 'Inativo';
  padrao?: boolean;
  origemBanco?: boolean;
  persistida?: boolean;
  usoCount?: number;
  totalValor?: number;
  deleted?: boolean;
}

export const CATEGORIA_TIPO_OPTIONS: { value: CategoriaTipo; label: string; shortLabel: string }[] = [
  { value: 'entrada', label: 'Financeiro — Entradas (Receitas)', shortLabel: 'Entradas' },
  { value: 'saida', label: 'Financeiro — Saídas (Despesas)', shortLabel: 'Saídas' },
  { value: 'patrimonio', label: 'Patrimônio & Bens', shortLabel: 'Patrimônio' },
  { value: 'agenda', label: 'Agenda & Eventos', shortLabel: 'Agenda' },
];

export const CATEGORIA_TIPO_LABELS: Record<CategoriaTipo, string> = {
  entrada: 'Financeiro · Entradas',
  saida: 'Financeiro · Saídas',
  patrimonio: 'Patrimônio & Bens',
  agenda: 'Agenda & Eventos',
};

export const DEFAULT_CATEGORIAS_ENTRADA: Array<{ nome: string; codigo: string; descricao: string }> = [
  { nome: 'Dízimo', codigo: '1.01', descricao: 'Devolução fiel de dízimos dos membros' },
  { nome: 'Oferta', codigo: '1.02', descricao: 'Ofertas voluntárias gerais' },
  { nome: 'Oferta de Culto', codigo: '1.03', descricao: 'Ofertas alçadas nos cultos regulares' },
  { nome: 'Oferta de Missões', codigo: '1.04', descricao: 'Recursos destinados à obra missionária' },
  { nome: 'Oferta Especial', codigo: '1.05', descricao: 'Ofertas de gratidão, primícias ou ocasiões especiais' },
  { nome: 'Campanha', codigo: '1.06', descricao: 'Arrecadações de campanhas e carnês' },
  { nome: 'Construção / Reforma', codigo: '1.07', descricao: 'Recursos voltados para obras e ampliação do templo' },
  { nome: 'Doação', codigo: '1.08', descricao: 'Doações avulsas de membros ou parceiros' },
  { nome: 'Eventos / Inscrições', codigo: '1.09', descricao: 'Inscrições em congressos, encontros e cursos' },
  { nome: 'Cantina / Livraria', codigo: '1.10', descricao: 'Entradas da cantina, livraria e loja da igreja' },
  { nome: 'Outros', codigo: '1.99', descricao: 'Demais receitas não classificadas acima' },
];

export const DEFAULT_CATEGORIAS_SAIDA: Array<{ nome: string; codigo: string; descricao: string }> = [
  { nome: 'Energia / Água / Internet', codigo: '2.01', descricao: 'Contas essenciais de concessionárias e conectividade' },
  { nome: 'Aluguel / Condomínio', codigo: '2.02', descricao: 'Locação de imóveis, salões e taxas condominiais' },
  { nome: 'Manutenção / Reforma', codigo: '2.03', descricao: 'Reparos prediais, pintura, elétrica e hidráulica' },
  { nome: 'Prebenda / Ajuda de Custo', codigo: '2.04', descricao: 'Sustento pastoral e auxílio ministerial' },
  { nome: 'Salários / Encargos', codigo: '2.05', descricao: 'Folha de pagamento, FGTS, INSS e encargos trabalhistas' },
  { nome: 'Missões', codigo: '2.06', descricao: 'Envio de sustento a missionários e projetos de campo' },
  { nome: 'Material de Limpeza / Expediente', codigo: '2.07', descricao: 'Itens de higiene, secretaria e escritório' },
  { nome: 'Equipamentos / Som / Mídia', codigo: '2.08', descricao: 'Compra e manutenção de áudio, vídeo e instrumentos' },
  { nome: 'Eventos / Congressos', codigo: '2.09', descricao: 'Despesas com festividades, conferências e confraternizações' },
  { nome: 'Ação Social', codigo: '2.10', descricao: 'Cestas básicas, assistência social e diaconia' },
  { nome: 'Impostos / Taxas / Contabilidade', codigo: '2.11', descricao: 'Honorários contábeis, cartório e taxas legais' },
  { nome: 'Transporte / Combustível', codigo: '2.12', descricao: 'Deslocamentos, passagens e abastecimento de frota' },
  { nome: 'Outros', codigo: '2.99', descricao: 'Demais despesas operacionais' },
];

export const DEFAULT_CATEGORIAS_PATRIMONIO: Array<{ nome: string; codigo: string; descricao: string }> = [
  { nome: 'Mobiliário', codigo: '3.01', descricao: 'Bancos, cadeiras, púlpito, mesas e armários' },
  { nome: 'Som e Áudio', codigo: '3.02', descricao: 'Mesas de som, microfones, caixas acústicas e amplificadores' },
  { nome: 'Vídeo e Projeção', codigo: '3.03', descricao: 'Projetores, TVs, câmeras e painéis de LED' },
  { nome: 'Informática', codigo: '3.04', descricao: 'Computadores, notebooks, impressoras e roteadores' },
  { nome: 'Instrumentos Musicais', codigo: '3.05', descricao: 'Teclados, baterias, violões, baixos e metais' },
  { nome: 'Climatização', codigo: '3.06', descricao: 'Ar-condicionado, climatizadores e ventiladores' },
  { nome: 'Eletrodomésticos / Cozinha', codigo: '3.07', descricao: 'Geladeiras, fogões, bebedouros e utensílios' },
  { nome: 'Imóveis', codigo: '3.08', descricao: 'Templos, terrenos, casas pastorais e anexos' },
  { nome: 'Veículos', codigo: '3.09', descricao: 'Carros, vans e utilitários da igreja' },
  { nome: 'Ferramentas / Manutenção', codigo: '3.10', descricao: 'Equipamentos de reparo e jardinagem' },
  { nome: 'Outros', codigo: '3.99', descricao: 'Demais bens patrimoniais' },
];

export const DEFAULT_CATEGORIAS_AGENDA: Array<{ nome: string; codigo: string; descricao: string }> = [
  { nome: 'Culto', codigo: '4.01', descricao: 'Cultos públicos de louvor, doutrina e família' },
  { nome: 'Santa Ceia', codigo: '4.02', descricao: 'Celebração da Ceia do Senhor' },
  { nome: 'Ensaio', codigo: '4.03', descricao: 'Ensaios de louvor, corais e departamentos' },
  { nome: 'Reunião', codigo: '4.04', descricao: 'Reuniões ministeriais, administrativas e de liderança' },
  { nome: 'Congresso', codigo: '4.05', descricao: 'Congressos, conferências e festividades anuais' },
  { nome: 'EBD', codigo: '4.06', descricao: 'Escola Bíblica Dominical e capacitações' },
  { nome: 'Célula', codigo: '4.07', descricao: 'Encontros de células e pequenos grupos nos lares' },
  { nome: 'Evangelismo', codigo: '4.08', descricao: 'Ações evangelísticas, cruzadas e impacto comunitário' },
  { nome: 'Outro', codigo: '4.99', descricao: 'Demais compromissos da agenda' },
];

export const ALL_DEFAULT_CATEGORIAS: Array<{
  nome: string;
  tipo: CategoriaTipo;
  codigo: string;
  descricao: string;
}> = [
  ...DEFAULT_CATEGORIAS_ENTRADA.map((c) => ({ ...c, tipo: 'entrada' as CategoriaTipo })),
  ...DEFAULT_CATEGORIAS_SAIDA.map((c) => ({ ...c, tipo: 'saida' as CategoriaTipo })),
  ...DEFAULT_CATEGORIAS_PATRIMONIO.map((c) => ({ ...c, tipo: 'patrimonio' as CategoriaTipo })),
  ...DEFAULT_CATEGORIAS_AGENDA.map((c) => ({ ...c, tipo: 'agenda' as CategoriaTipo })),
];

export const normalizeCategoryKey = (tipo: string, nome: string): string =>
  `${String(tipo || '').trim().toLowerCase()}::${String(nome || '').trim().toLowerCase()}`;

const getUsageStatsMap = (db: any): Map<string, { count: number; total: number }> => {
  const stats = new Map<string, { count: number; total: number }>();

  const bump = (tipo: CategoriaTipo, nomeRaw: any, valorRaw?: any) => {
    const nome = String(nomeRaw || '').trim();
    if (!nome) return;
    const key = normalizeCategoryKey(tipo, nome);
    const prev = stats.get(key) || { count: 0, total: 0 };
    const val = Number(valorRaw);
    stats.set(key, {
      count: prev.count + 1,
      total: prev.total + (Number.isFinite(val) ? val : 0),
    });
  };

  (Array.isArray(db?.financeiro) ? db.financeiro : []).forEach((f: any) => {
    if (!f || f.deleted) return;
    const tipo: CategoriaTipo = f.tipo === 'entrada' ? 'entrada' : 'saida';
    bump(tipo, f.categoria, f.valor);
  });

  (Array.isArray(db?.patrimonio) ? db.patrimonio : []).forEach((p: any) => {
    if (!p || p.deleted) return;
    bump('patrimonio', p.categoria, p.valor);
  });

  (Array.isArray(db?.agenda) ? db.agenda : []).forEach((a: any) => {
    if (!a || a.deleted) return;
    bump('agenda', a.categoria, 0);
  });

  return stats;
};

/**
 * Constrói a lista unificada de categorias para o módulo de Utilitários,
 * mesclando: (1) categorias cadastradas no banco (`db.categorias`),
 * (2) categorias padrão do sistema e (3) categorias já usadas em lançamentos
 * reais no banco (`financeiro`, `patrimonio`, `agenda`).
 */
export const buildUnifiedCategoriasList = (db: any): CategoriaItem[] => {
  const usageMap = getUsageStatsMap(db);
  const byKey = new Map<string, CategoriaItem>();

  // 1. Categorias padrão do sistema
  ALL_DEFAULT_CATEGORIAS.forEach((def, idx) => {
    const key = normalizeCategoryKey(def.tipo, def.nome);
    const usage = usageMap.get(key);
    byKey.set(key, {
      id: `default_${def.tipo}_${idx}`,
      nome: def.nome,
      tipo: def.tipo,
      codigo: def.codigo,
      descricao: def.descricao,
      status: 'Ativo',
      padrao: true,
      persistida: false,
      origemBanco: Boolean(usage && usage.count > 0),
      usoCount: usage?.count || 0,
      totalValor: usage?.total || 0,
    });
  });

  // 2. Categorias encontradas em registros existentes no banco (financeiro, patrimonio, agenda)
  const addDiscovered = (tipo: CategoriaTipo, nomeRaw: any) => {
    const nome = String(nomeRaw || '').trim();
    if (!nome) return;
    const key = normalizeCategoryKey(tipo, nome);
    if (byKey.has(key)) return;
    const usage = usageMap.get(key);
    byKey.set(key, {
      id: `discovered_${tipo}_${nome.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      nome,
      tipo,
      codigo: '',
      descricao: 'Categoria identificada em registros existentes no banco de dados',
      status: 'Ativo',
      padrao: false,
      persistida: false,
      origemBanco: true,
      usoCount: usage?.count || 0,
      totalValor: usage?.total || 0,
    });
  };

  (Array.isArray(db?.financeiro) ? db.financeiro : []).forEach((f: any) => {
    if (!f || f.deleted) return;
    addDiscovered(f.tipo === 'entrada' ? 'entrada' : 'saida', f.categoria);
  });
  (Array.isArray(db?.patrimonio) ? db.patrimonio : []).forEach((p: any) => {
    if (!p || p.deleted) return;
    addDiscovered('patrimonio', p.categoria);
  });
  (Array.isArray(db?.agenda) ? db.agenda : []).forEach((a: any) => {
    if (!a || a.deleted) return;
    addDiscovered('agenda', a.categoria);
  });

  // 3. Categorias salvas oficialmente na coleção `categorias` sobrescrevem padrões/descobertas
  const savedList: any[] = Array.isArray(db?.categorias) ? db.categorias : [];
  savedList.forEach((saved) => {
    if (!saved || saved.deleted) return;
    const nome = String(saved.nome || '').trim();
    const tipo: CategoriaTipo =
      saved.tipo === 'entrada' || saved.tipo === 'saida' || saved.tipo === 'patrimonio' || saved.tipo === 'agenda'
        ? saved.tipo
        : 'entrada';
    if (!nome) return;
    const key = normalizeCategoryKey(tipo, nome);
    const origemKey = typeof saved.origem_key === 'string' ? saved.origem_key : '';
    const existing = byKey.get(key) || (origemKey ? byKey.get(origemKey) : undefined);
    if (origemKey && origemKey !== key && byKey.has(origemKey)) {
      const prevEntry = byKey.get(origemKey);
      if (prevEntry && !prevEntry.persistida) {
        byKey.delete(origemKey);
      }
    }
    const usage = usageMap.get(key);
    byKey.set(key, {
      id: saved.id,
      nome,
      tipo,
      codigo: saved.codigo !== undefined ? saved.codigo : (existing?.codigo || ''),
      descricao: saved.descricao !== undefined ? saved.descricao : (existing?.descricao || ''),
      status: saved.status === 'Inativo' ? 'Inativo' : 'Ativo',
      padrao: Boolean(saved.padrao || existing?.padrao),
      persistida: true,
      origemBanco: Boolean(usage && usage.count > 0),
      usoCount: usage?.count || 0,
      totalValor: usage?.total || 0,
    });
  });

  const tipoOrder: Record<CategoriaTipo, number> = {
    entrada: 1,
    saida: 2,
    patrimonio: 3,
    agenda: 4,
  };

  return Array.from(byKey.values()).sort((a, b) => {
    if (tipoOrder[a.tipo] !== tipoOrder[b.tipo]) {
      return tipoOrder[a.tipo] - tipoOrder[b.tipo];
    }
    if (a.codigo && b.codigo && a.codigo !== b.codigo) {
      return a.codigo.localeCompare(b.codigo, 'pt-BR', { numeric: true });
    }
    return a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
  });
};

/**
 * Retorna os nomes das categorias ativas de um módulo específico,
 * combinando as cadastradas pelo usuário, as padrões e as existentes no banco,
 * preservando sempre o valor atual quando em modo de edição.
 */
export const getActiveCategoryNames = (
  db: any,
  tipo: CategoriaTipo,
  currentValue?: string
): string[] => {
  const unified = buildUnifiedCategoriasList(db);
  const names = unified
    .filter((c) => c.tipo === tipo && c.status !== 'Inativo')
    .map((c) => c.nome);

  const uniqueNames: string[] = [];
  const seen = new Set<string>();
  names.forEach((n) => {
    const k = n.trim().toLowerCase();
    if (k && !seen.has(k)) {
      seen.add(k);
      uniqueNames.push(n);
    }
  });

  const cur = String(currentValue || '').trim();
  if (cur && !seen.has(cur.toLowerCase())) {
    return [cur, ...uniqueNames];
  }
  return uniqueNames;
};
