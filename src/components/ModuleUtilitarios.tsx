import React, { useState, useContext, useMemo, useEffect } from 'react';
import {
  Settings,
  Plus,
  Edit,
  Trash2,
  Search,
  Landmark,
  Truck,
  Layers,
  CheckCircle,
  Ban,
  Save,
  X,
  Database,
  Loader2,
} from 'lucide-react';
import { doc, setDoc, writeBatch } from 'firebase/firestore';

import {
  ChurchContext,
  GenericTable,
  safeText,
} from '../App';
import {
  CategoriaItem,
  CategoriaTipo,
  CATEGORIA_TIPO_LABELS,
  CATEGORIA_TIPO_OPTIONS,
  buildUnifiedCategoriasList,
  normalizeCategoryKey,
} from '../data/categoriasData';

const formatBRL = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const ModuleUtilitarios = () => {
  const {
    db,
    dbFirestore,
    appId,
    authUser,
    addToast,
    deleteItem,
    logAction,
  } = useContext(ChurchContext);

  const [tab, setTab] = useState<number>(1);

  // Estado do formulário de criação, modal de edição e filtros de Categorias
  const [catTipoFilter, setCatTipoFilter] = useState<'todas' | CategoriaTipo>('todas');
  const [catSearch, setCatSearch] = useState<string>('');
  const [catForm, setCatForm] = useState<{
    nome: string;
    tipo: CategoriaTipo;
    codigo: string;
    descricao: string;
    status: 'Ativo' | 'Inativo';
  }>({
    nome: '',
    tipo: 'entrada',
    codigo: '',
    descricao: '',
    status: 'Ativo',
  });
  const [editingCategoria, setEditingCategoria] = useState<CategoriaItem | null>(null);
  const [editCatForm, setEditCatForm] = useState<{
    nome: string;
    tipo: CategoriaTipo;
    codigo: string;
    descricao: string;
    status: 'Ativo' | 'Inativo';
  }>({
    nome: '',
    tipo: 'entrada',
    codigo: '',
    descricao: '',
    status: 'Ativo',
  });
  const [savingCategoria, setSavingCategoria] = useState<boolean>(false);
  const [savingEditCategoria, setSavingEditCategoria] = useState<boolean>(false);
  const [syncingDefaults, setSyncingDefaults] = useState<boolean>(false);

  useEffect(() => {
    if (!editingCategoria) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !savingEditCategoria) {
        setEditingCategoria(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingCategoria, savingEditCategoria]);

  // Processamento de dados: balanço de entradas e saídas de cada centro de custo
  const ccData = useMemo(() => {
    const centros = Array.isArray(db?.centro_custo) ? db.centro_custo : [];
    const financeiro = Array.isArray(db?.financeiro) ? db.financeiro : [];
    return centros.map((cc: any) => {
      const entradas = financeiro
        .filter((f: any) => !f.deleted && f.centro_custo_id === cc.id && f.tipo === 'entrada')
        .reduce((a: number, b: any) => a + (parseFloat(b.valor) || 0), 0);
      const saidas = financeiro
        .filter((f: any) => !f.deleted && f.centro_custo_id === cc.id && f.tipo === 'saida' && f.status === 'pago')
        .reduce((a: number, b: any) => a + (parseFloat(b.valor) || 0), 0);
      return {
        ...cc,
        total_entradas: entradas,
        total_saidas: saidas,
        saldo: entradas - saidas,
      };
    });
  }, [db?.centro_custo, db?.financeiro]);

  // Lista unificada de categorias (banco + padrões + descobertas em lançamentos)
  const categoriasUnificadas = useMemo(
    () => buildUnifiedCategoriasList(db),
    [db?.categorias, db?.financeiro, db?.patrimonio, db?.agenda]
  );

  const categoriaCounts = useMemo(() => {
    const counts = {
      todas: categoriasUnificadas.length,
      entrada: 0,
      saida: 0,
      patrimonio: 0,
      agenda: 0,
      naoPersistidas: 0,
      ativas: 0,
    };
    categoriasUnificadas.forEach((c) => {
      counts[c.tipo] += 1;
      if (!c.persistida) counts.naoPersistidas += 1;
      if (c.status !== 'Inativo') counts.ativas += 1;
    });
    return counts;
  }, [categoriasUnificadas]);

  const categoriasFiltradas = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    return categoriasUnificadas.filter((item) => {
      const matchTipo = catTipoFilter === 'todas' || item.tipo === catTipoFilter;
      const matchQuery =
        !q ||
        item.nome.toLowerCase().includes(q) ||
        (item.codigo || '').toLowerCase().includes(q) ||
        (item.descricao || '').toLowerCase().includes(q) ||
        CATEGORIA_TIPO_LABELS[item.tipo].toLowerCase().includes(q);
      return matchTipo && matchQuery;
    });
  }, [categoriasUnificadas, catTipoFilter, catSearch]);

  const resetCatForm = () => {
    setCatForm({
      nome: '',
      tipo: catTipoFilter === 'todas' ? 'entrada' : catTipoFilter,
      codigo: '',
      descricao: '',
      status: 'Ativo',
    });
  };

  const handleOpenEditCategoria = (item: CategoriaItem) => {
    setEditingCategoria(item);
    setEditCatForm({
      nome: item.nome,
      tipo: item.tipo,
      codigo: item.codigo || '',
      descricao: item.descricao || '',
      status: item.status === 'Inativo' ? 'Inativo' : 'Ativo',
    });
  };

  const handleCloseEditCategoria = () => {
    if (savingEditCategoria) return;
    setEditingCategoria(null);
  };

  const handleSaveCategoria = async (e: React.FormEvent) => {
    e.preventDefault();
    const nomeLimpo = catForm.nome.trim();
    if (!nomeLimpo) {
      addToast('Informe o nome da categoria.', 'warning');
      return;
    }
    if (!authUser || !dbFirestore || !appId) {
      addToast('Aguarde a conexão com o banco de dados para salvar.', 'warning');
      return;
    }

    const targetKey = normalizeCategoryKey(catForm.tipo, nomeLimpo);
    const duplicada = categoriasUnificadas.find(
      (c) => normalizeCategoryKey(c.tipo, c.nome) === targetKey
    );

    if (duplicada) {
      addToast(
        `Já existe a categoria "${duplicada.nome}" em ${CATEGORIA_TIPO_LABELS[catForm.tipo]}.`,
        'error'
      );
      return;
    }

    setSavingCategoria(true);
    try {
      const docId = `cat_${catForm.tipo}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const nowIso = new Date().toISOString();

      const payload = {
        id: docId,
        nome: nomeLimpo,
        tipo: catForm.tipo,
        codigo: catForm.codigo.trim(),
        descricao: catForm.descricao.trim(),
        status: catForm.status,
        padrao: false,
        deleted: false,
        created_at: nowIso,
        updated_at: nowIso,
      };

      await setDoc(
        doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'categorias', docId),
        payload,
        { merge: true }
      );

      if (logAction) {
        logAction(
          'CADASTRO_CATEGORIA',
          `Cadastrou categoria "${nomeLimpo}" (${CATEGORIA_TIPO_LABELS[catForm.tipo]})`,
          'categorias',
          docId
        );
      }

      addToast(
        `Categoria "${nomeLimpo}" cadastrada e já disponível nos lançamentos!`,
        'success'
      );
      resetCatForm();
    } catch (err: any) {
      console.error('Erro ao salvar categoria:', err);
      addToast(`Erro ao salvar categoria: ${err?.message || 'verifique a conexão.'}`, 'error');
    } finally {
      setSavingCategoria(false);
    }
  };

  const handleSaveEditCategoria = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategoria) return;

    const nomeLimpo = editCatForm.nome.trim();
    if (!nomeLimpo) {
      addToast('Informe o nome da categoria.', 'warning');
      return;
    }
    if (!authUser || !dbFirestore || !appId) {
      addToast('Aguarde a conexão com o banco de dados para salvar.', 'warning');
      return;
    }

    const targetKey = normalizeCategoryKey(editCatForm.tipo, nomeLimpo);
    const duplicada = categoriasUnificadas.find((c) => {
      if (c.id === editingCategoria.id) return false;
      return normalizeCategoryKey(c.tipo, c.nome) === targetKey;
    });

    if (duplicada) {
      addToast(
        `Já existe a categoria "${duplicada.nome}" em ${CATEGORIA_TIPO_LABELS[editCatForm.tipo]}.`,
        'error'
      );
      return;
    }

    setSavingEditCategoria(true);
    try {
      const isExistingPersisted = Boolean(editingCategoria.persistida && editingCategoria.id);
      const docId = isExistingPersisted
        ? editingCategoria.id
        : `cat_${editCatForm.tipo}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const nowIso = new Date().toISOString();

      const payload: Record<string, any> = {
        id: docId,
        nome: nomeLimpo,
        tipo: editCatForm.tipo,
        codigo: editCatForm.codigo.trim(),
        descricao: editCatForm.descricao.trim(),
        status: editCatForm.status,
        padrao: Boolean(editingCategoria.padrao),
        deleted: false,
        updated_at: nowIso,
      };

      if (!isExistingPersisted) {
        payload.created_at = nowIso;
        payload.origem_key = normalizeCategoryKey(editingCategoria.tipo, editingCategoria.nome);
      }

      await setDoc(
        doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'categorias', docId),
        payload,
        { merge: true }
      );

      if (logAction) {
        logAction(
          'EDICAO_CATEGORIA',
          `Atualizou categoria "${nomeLimpo}" (${CATEGORIA_TIPO_LABELS[editCatForm.tipo]})`,
          'categorias',
          docId
        );
      }

      addToast(`Categoria "${nomeLimpo}" atualizada e vinculada ao sistema!`, 'success');
      setEditingCategoria(null);
    } catch (err: any) {
      console.error('Erro ao atualizar categoria:', err);
      addToast(`Erro ao atualizar categoria: ${err?.message || 'verifique a conexão.'}`, 'error');
    } finally {
      setSavingEditCategoria(false);
    }
  };

  const handleToggleCategoriaStatus = async (item: CategoriaItem) => {
    if (!authUser || !dbFirestore || !appId) {
      addToast('Aguarde a conexão com o banco de dados.', 'warning');
      return;
    }
    const nextStatus: 'Ativo' | 'Inativo' = item.status === 'Inativo' ? 'Ativo' : 'Inativo';
    try {
      const docId = item.persistida
        ? item.id
        : `cat_${item.tipo}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      await setDoc(
        doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'categorias', docId),
        {
          id: docId,
          nome: item.nome,
          tipo: item.tipo,
          codigo: item.codigo || '',
          descricao: item.descricao || '',
          status: nextStatus,
          padrao: Boolean(item.padrao),
          deleted: false,
          updated_at: new Date().toISOString(),
        },
        { merge: true }
      );
      addToast(
        `Categoria "${item.nome}" marcada como ${nextStatus.toLowerCase()}.`,
        'success'
      );
    } catch (err: any) {
      console.error('Erro ao alterar status da categoria:', err);
      addToast('Não foi possível alterar o status da categoria.', 'error');
    }
  };

  const handleSyncAllToDatabase = async () => {
    if (!authUser || !dbFirestore || !appId) {
      addToast('Aguarde a conexão com o banco de dados.', 'warning');
      return;
    }
    const pending = categoriasUnificadas.filter((c) => !c.persistida);
    if (pending.length === 0) {
      addToast('Todas as categorias já estão gravadas oficialmente no banco de dados.', 'info');
      return;
    }

    setSyncingDefaults(true);
    try {
      const batch = writeBatch(dbFirestore);
      const nowIso = new Date().toISOString();
      pending.forEach((cat, idx) => {
        const slug = cat.nome
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '')
          .slice(0, 40);
        const docId = `cat_${cat.tipo}_${slug || idx}`;
        const ref = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'categorias', docId);
        batch.set(
          ref,
          {
            id: docId,
            nome: cat.nome,
            tipo: cat.tipo,
            codigo: cat.codigo || '',
            descricao: cat.descricao || '',
            status: cat.status || 'Ativo',
            padrao: Boolean(cat.padrao),
            deleted: false,
            created_at: nowIso,
            updated_at: nowIso,
          },
          { merge: true }
        );
      });
      await batch.commit();
      if (logAction) {
        logAction(
          'SINCRONIZACAO_CATEGORIAS',
          `Gravou ${pending.length} categorias padrão/existentes na coleção categorias`,
          'categorias',
          'lote'
        );
      }
      addToast(`${pending.length} categorias salvas oficialmente no banco de dados!`, 'success');
    } catch (err: any) {
      console.error('Erro ao sincronizar categorias no banco:', err);
      addToast(`Erro ao gravar categorias no banco: ${err?.message || 'tente novamente.'}`, 'error');
    } finally {
      setSyncingDefaults(false);
    }
  };

  const menuItems = [
    { id: 1, label: 'Centros de Custo', icon: Landmark },
    { id: 2, label: 'Fornecedores', icon: Truck },
    { id: 3, label: `Categorias (${categoriaCounts.todas})`, icon: Layers },
  ];

  const getTipoTextColor = (tipo: CategoriaTipo) => {
    switch (tipo) {
      case 'entrada':
        return 'text-emerald-700 dark:text-emerald-400';
      case 'saida':
        return 'text-rose-700 dark:text-rose-400';
      case 'patrimonio':
        return 'text-indigo-700 dark:text-indigo-400';
      case 'agenda':
        return 'text-amber-700 dark:text-amber-400';
    }
  };

  return (
    <div className="h-full flex flex-col space-y-5 animate-entrance">
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center shrink-0">
            <Settings size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Utilitários Financeiros
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              Gestão consolidada de Centros de Custo, Fornecedores e Categorias vinculadas ao sistema
              {' '}· {categoriaCounts.ativas} categorias ativas
            </p>
          </div>
        </div>
      </div>

      <div className="bg-slate-100/90 dark:bg-slate-800/80 p-1.5 rounded-2xl flex overflow-x-auto custom-scrollbar gap-1.5 border border-slate-200/80 dark:border-slate-700/80 w-full md:w-fit">
        {menuItems.map((item) => {
          const IconComp = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
              }`}
            >
              <IconComp size={15} /> {item.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto pr-0.5">
        {tab === 1 && (
          <GenericTable
            title="Painel de Centros de Custo"
            type="centro_custo"
            data={ccData}
            columns={[
              {
                header: 'Nome do Centro',
                key: 'nome',
                render: (c: any) => (
                  <span className="font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">
                    {safeText(c.nome)}
                  </span>
                ),
              },
              {
                header: 'Responsável',
                key: 'responsavel',
                render: (c: any) => (
                  <span className="text-slate-600 dark:text-slate-400">{safeText(c.responsavel) || '-'}</span>
                ),
              },
              {
                header: 'Total Entradas',
                key: 'total_entradas',
                render: (c: any) => (
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatBRL(c.total_entradas)}
                  </span>
                ),
              },
              {
                header: 'Total Saídas',
                key: 'total_saidas',
                render: (c: any) => (
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    {formatBRL(c.total_saidas)}
                  </span>
                ),
              },
              {
                header: 'Balanço',
                key: 'saldo',
                render: (c: any) => (
                  <span
                    className={`font-bold text-xs tabular-nums ${
                      c.saldo >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {formatBRL(c.saldo)}
                  </span>
                ),
              },
            ]}
          />
        )}

        {tab === 2 && (
          <GenericTable
            title="Painel de Fornecedores"
            type="fornecedor"
            data={db?.fornecedores || []}
            columns={[
              {
                header: 'Razão Social / Nome',
                key: 'nome',
                render: (f: any) => (
                  <span className="font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">
                    {safeText(f.nome)}
                  </span>
                ),
              },
              {
                header: 'CNPJ/CPF',
                key: 'cnpj',
                render: (f: any) => (
                  <span className="tabular-nums text-slate-600 dark:text-slate-400">{safeText(f.cnpj) || '-'}</span>
                ),
              },
              {
                header: 'Contato',
                key: 'telefone',
                render: (f: any) => (
                  <span className="tabular-nums text-slate-600 dark:text-slate-400">{safeText(f.telefone) || '-'}</span>
                ),
              },
              {
                header: 'E-mail',
                key: 'email',
                render: (f: any) => (
                  <span className="text-slate-600 dark:text-slate-400">{safeText(f.email) || '-'}</span>
                ),
              },
              {
                header: 'Status',
                key: 'status',
                render: (f: any) => (
                  <span
                    className={`text-xs font-semibold ${
                      f.status === 'Ativo' || !f.status
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {f.status || 'Ativo'}
                  </span>
                ),
              },
            ]}
          />
        )}

        {tab === 3 && (
          <div className="space-y-5 pb-6">
            {/* Formulário de Cadastro / Edição de Categoria */}
            <form
              onSubmit={handleSaveCategoria}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Cadastro de Categorias do Sistema
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    As categorias ativas ficam disponíveis imediatamente nos formulários de Entradas, Saídas, Patrimônio, Agenda, Atalho Rápido e Portal do Pastor.
                  </p>
                </div>

                {categoriaCounts.naoPersistidas > 0 && (
                  <button
                    type="button"
                    onClick={handleSyncAllToDatabase}
                    disabled={syncingDefaults}
                    className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 tabular-nums"
                    title="Gravar todas as categorias padrão e em uso na tabela oficial de categorias do banco"
                  >
                    {syncingDefaults ? (
                      <Loader2 size={14} className="animate-spin text-indigo-600 dark:text-indigo-400" />
                    ) : (
                      <Database size={14} className="text-indigo-600 dark:text-indigo-400" />
                    )}
                    Salvar Padrões no Banco ({categoriaCounts.naoPersistidas})
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Nome da Categoria <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={catForm.nome}
                    onChange={(e) => setCatForm((prev) => ({ ...prev, nome: e.target.value }))}
                    placeholder="Ex: Oferta de Construção, Internet Fibra..."
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Módulo / Tipo <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={catForm.tipo}
                    onChange={(e) =>
                      setCatForm((prev) => ({ ...prev, tipo: e.target.value as CategoriaTipo }))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 cursor-pointer"
                  >
                    {CATEGORIA_TIPO_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Código (Opcional)
                  </label>
                  <input
                    type="text"
                    value={catForm.codigo}
                    onChange={(e) => setCatForm((prev) => ({ ...prev, codigo: e.target.value }))}
                    placeholder="Ex: 1.11"
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Status
                  </label>
                  <select
                    value={catForm.status}
                    onChange={(e) =>
                      setCatForm((prev) => ({
                        ...prev,
                        status: e.target.value === 'Inativo' ? 'Inativo' : 'Ativo',
                      }))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="Ativo">Ativo (Visível nos formulários)</option>
                    <option value="Inativo">Inativo (Oculto para novos lançamentos)</option>
                  </select>
                </div>

                <div className="md:col-span-9">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Descrição / Finalidade (Opcional)
                  </label>
                  <input
                    type="text"
                    value={catForm.descricao}
                    onChange={(e) => setCatForm((prev) => ({ ...prev, descricao: e.target.value }))}
                    placeholder="Orientação breve sobre quando utilizar esta categoria nos lançamentos"
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="md:col-span-3 flex items-end gap-2">
                  <button
                    type="submit"
                    disabled={savingCategoria}
                    className="flex-1 h-10 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {savingCategoria ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Plus size={15} />
                    )}
                    Cadastrar Categoria
                  </button>
                </div>
              </div>
            </form>

            {/* Listagem Consolidada de Categorias do Banco & Sistema */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-xl overflow-x-auto custom-scrollbar">
                  <button
                    type="button"
                    onClick={() => setCatTipoFilter('todas')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      catTipoFilter === 'todas'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    Todas ({categoriaCounts.todas})
                  </button>
                  {CATEGORIA_TIPO_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCatTipoFilter(opt.value)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                        catTipoFilter === opt.value
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {opt.shortLabel} ({categoriaCounts[opt.value]})
                    </button>
                  ))}
                </div>

                <div className="relative w-full lg:w-72">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={catSearch}
                    onChange={(e) => setCatSearch(e.target.value)}
                    placeholder="Buscar categoria, código ou finalidade..."
                    className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>

              {categoriasFiltradas.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <table className="gipp-table min-w-full divide-y divide-slate-200/70 dark:divide-slate-800 tabular-nums">
                    <thead className="bg-slate-50/95 dark:bg-slate-900/95">
                      <tr>
                        <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400">
                          Categoria
                        </th>
                        <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400">
                          Módulo / Tipo
                        </th>
                        <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400">
                          Origem
                        </th>
                        <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400">
                          Uso no Banco
                        </th>
                        <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400">
                          Status
                        </th>
                        <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {categoriasFiltradas.map((item) => {
                        const isInactive = item.status === 'Inativo';
                        const isEditingRow = editingCategoria?.id === item.id;
                        return (
                          <tr
                            key={item.id}
                            className={`transition-colors ${
                              isEditingRow
                                ? 'bg-indigo-50/70 dark:bg-indigo-950/30'
                                : isInactive
                                  ? 'opacity-65'
                                  : ''
                            }`}
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-baseline gap-2">
                                {item.codigo && (
                                  <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                                    {item.codigo}
                                  </span>
                                )}
                                <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                                  {safeText(item.nome)}
                                </span>
                              </div>
                              {item.descricao && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                                  {safeText(item.descricao)}
                                </p>
                              )}
                            </td>

                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={`text-xs font-semibold ${getTipoTextColor(item.tipo)}`}>
                                {CATEGORIA_TIPO_LABELS[item.tipo]}
                              </span>
                            </td>

                            <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                              {item.persistida
                                ? 'Cadastrada no Banco'
                                : item.origemBanco
                                  ? 'Em uso no Banco'
                                  : 'Padrão do Sistema'}
                            </td>

                            <td className="px-4 py-3 whitespace-nowrap text-right text-xs">
                              <div className="font-semibold text-slate-800 dark:text-slate-200">
                                {item.usoCount || 0} {(item.usoCount || 0) === 1 ? 'registro' : 'registros'}
                              </div>
                              {(item.totalValor || 0) > 0 && (
                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {formatBRL(item.totalValor || 0)}
                                </div>
                              )}
                            </td>

                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={`text-xs font-semibold ${
                                  isInactive
                                    ? 'text-slate-500 dark:text-slate-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                                }`}
                              >
                                {isInactive ? 'Inativo' : 'Ativo'}
                              </span>
                            </td>

                            <td className="px-4 py-3 whitespace-nowrap text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditCategoria(item)}
                                  className="px-2.5 py-1.5 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
                                  title="Editar categoria"
                                >
                                  <Edit size={13} />
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleCategoriaStatus(item)}
                                  className={`p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors cursor-pointer ${
                                    isInactive
                                      ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
                                      : 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/60'
                                  }`}
                                  title={isInactive ? 'Reativar categoria' : 'Inativar categoria'}
                                >
                                  {isInactive ? <CheckCircle size={14} /> : <Ban size={14} />}
                                </button>
                                {item.persistida && (
                                  <button
                                    type="button"
                                    onClick={() => deleteItem('categoria', item.id)}
                                    className="p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors cursor-pointer"
                                    title="Mover categoria para a lixeira"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Nenhuma categoria encontrada para o filtro informado.
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ajuste a busca ou cadastre uma nova categoria no formulário acima.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal de Edição da Categoria Selecionada */}
      {editingCategoria && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={handleCloseEditCategoria}
        >
          <div
            className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-entrance"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center shrink-0">
                  <Edit size={18} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                    Editar Categoria
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                    {editingCategoria.nome}
                    {(editingCategoria.usoCount || 0) > 0
                      ? ` · ${editingCategoria.usoCount} ${editingCategoria.usoCount === 1 ? 'registro no banco' : 'registros no banco'}`
                      : ' · Sem lançamentos vinculados ainda'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseEditCategoria}
                disabled={savingEditCategoria}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                title="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEditCategoria} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-8">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Nome da Categoria <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={editCatForm.nome}
                    onChange={(e) => setEditCatForm((prev) => ({ ...prev, nome: e.target.value }))}
                    placeholder="Nome da categoria"
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Código (Opcional)
                  </label>
                  <input
                    type="text"
                    value={editCatForm.codigo}
                    onChange={(e) => setEditCatForm((prev) => ({ ...prev, codigo: e.target.value }))}
                    placeholder="Ex: 1.01"
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="sm:col-span-6">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Módulo / Tipo <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={editCatForm.tipo}
                    onChange={(e) =>
                      setEditCatForm((prev) => ({ ...prev, tipo: e.target.value as CategoriaTipo }))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 cursor-pointer"
                  >
                    {CATEGORIA_TIPO_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-6">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Status
                  </label>
                  <select
                    value={editCatForm.status}
                    onChange={(e) =>
                      setEditCatForm((prev) => ({
                        ...prev,
                        status: e.target.value === 'Inativo' ? 'Inativo' : 'Ativo',
                      }))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="Ativo">Ativo (Visível nos formulários)</option>
                    <option value="Inativo">Inativo (Oculto para novos lançamentos)</option>
                  </select>
                </div>

                <div className="sm:col-span-12">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Descrição / Finalidade (Opcional)
                  </label>
                  <textarea
                    rows={3}
                    value={editCatForm.descricao}
                    onChange={(e) =>
                      setEditCatForm((prev) => ({ ...prev, descricao: e.target.value }))
                    }
                    placeholder="Orientação breve sobre quando utilizar esta categoria nos lançamentos"
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 resize-none transition-colors"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleCloseEditCategoria}
                  disabled={savingEditCategoria}
                  className="h-10 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEditCategoria}
                  className="h-10 px-5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {savingEditCategoria ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Save size={15} />
                  )}
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModuleUtilitarios;
