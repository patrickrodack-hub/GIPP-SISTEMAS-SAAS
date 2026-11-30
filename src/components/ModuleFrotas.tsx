import React, { useState, useContext, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  Truck, Users, DollarSign, AlertTriangle, Calendar, FileText, Plus, Edit, Trash2, Search, X, 
  MapPin, CheckCircle, Clock, Info, Shield, RefreshCw, BarChart, Settings, Sliders, ArrowUpRight,
  TrendingUp, HelpCircle, Activity, Award, Phone, Mail, FileCheck, Check, Printer as PrinterIcon
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend, BarChart as RechartsBarChart, Bar
} from 'recharts';
import { collection, doc, addDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { ChurchContext } from '../context/ChurchContext';

export interface Vehicle {
  id: string;
  marca: string;
  modelo: string;
  placa: string;
  ano: number;
  cor: string;
  tipo: 'Carro' | 'Van' | 'Ônibus' | 'Moto' | 'Utilitário' | 'Outro';
  renavam: string;
  chassi: string;
  data_licenciamento: string; // YYYY-MM-DD
  data_ipva: string; // YYYY-MM-DD
  status: 'Disponível' | 'Em Uso' | 'Em Manutenção' | 'Inativo';
  congregacao_id: string;
  documento_anexo?: string;
  documento_nome?: string;
}

export interface Driver {
  id: string;
  nome: string;
  cnh_numero: string;
  cnh_categoria: string; // A, B, C, D, E, AB etc.
  cnh_vencimento: string; // YYYY-MM-DD
  telefone: string;
  email: string;
  status: 'Ativo' | 'Suspenso' | 'Inativo';
  membro_id?: string; // opcional vínculo com membro do banco de dados
  congregacao_id: string;
  documento_anexo?: string;
  documento_nome?: string;
}

export interface Expense {
  id: string;
  veiculo_id: string;
  motorista_id?: string;
  data: string; // YYYY-MM-DD
  tipo: 'Combustível' | 'Manutenção Preventiva' | 'Manutenção Corretiva' | 'Seguro' | 'Lavagem' | 'Estacionamento' | 'Outros';
  valor: number;
  descricao: string;
  odometro?: number;
  comprovante?: string; // base64 ou URL
  congregacao_id: string;
}

export interface Fine {
  id: string;
  veiculo_id: string;
  motorista_id?: string;
  data_multa: string; // YYYY-MM-DD
  data_vencimento?: string; // YYYY-MM-DD
  infracao: string;
  pontos: number;
  valor: number;
  auto_infracao: string; // código da multa
  status: 'Paga' | 'Pendente' | 'Em Recurso' | 'Vencida';
  congregacao_id: string;
}

const ModuleFrotas = () => {
  const { db, addToast, dbFirestore, appId, user, setPrintMode, setPrintData, setPreviewOpen, setConfirmDialog } = useContext(ChurchContext);
  
  const handlePrintReport = (subType: 'resumo' | 'veiculos' | 'despesas' | 'multas') => {
    setPrintData({
      subType,
      veiculos,
      motoristas,
      despesas,
      multas,
      igreja: db.igreja,
      congregacoes: db.congregacoes
    });
    setPrintMode('rel_frotas');
    setPreviewOpen(true);
  };

  const handlePrintMaintenanceReport = () => {
    // Filtra veículos por congregação ativa no filtro da tela
    const eligibleVehicles = veiculos.filter(v => {
      if (congregacaoFilter !== 'todas') {
        return v.congregacao_id === congregacaoFilter;
      }
      return true;
    });

    const minCostLimit = parseFloat(mReportMinCost) || 0;

    // Mapeia veículos aos seus históricos de manutenção dentro dos filtros de datas e tipo de serviço
    const veiculosManutencao = eligibleVehicles.map(veh => {
      const logs = despesas.filter(d => {
        if (d.veiculo_id !== veh.id) return false;
        if (d.tipo !== 'Manutenção Preventiva' && d.tipo !== 'Manutenção Corretiva') return false;
        if (mReportStartDate && d.data < mReportStartDate) return false;
        if (mReportEndDate && d.data > mReportEndDate) return false;
        if (mReportServiceType !== 'todos' && d.tipo !== mReportServiceType) return false;
        return true;
      });

      const totalAcumulado = logs.reduce((sum, item) => sum + (Number(item.valor) || 0), 0);

      return {
        ...veh,
        logs: logs.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime()),
        totalAcumulado
      };
    }).filter(vm => {
      // Retorna apenas se tiver o custo mínimo exigido e tiver manutenções no período
      return vm.totalAcumulado >= minCostLimit && vm.logs.length > 0;
    });

    // Ordena pelo custo acumulado descendente de gasto para realçar investimentos maiores
    veiculosManutencao.sort((a, b) => b.totalAcumulado - a.totalAcumulado);

    const totalCost = veiculosManutencao.reduce((sum, item) => sum + item.totalAcumulado, 0);

    setPrintData({
      subType: 'manutencoes',
      veiculos,
      motoristas,
      despesas,
      multas,
      igreja: db.igreja,
      congregacoes: db.congregacoes,
      manutencoesFilters: {
        startDate: mReportStartDate,
        endDate: mReportEndDate,
        tipoServico: mReportServiceType,
        minCost: minCostLimit,
        totalCost
      },
      veiculosManutencao
    });

    setPrintMode('rel_frotas');
    setPreviewOpen(true);
    setMaintenanceReportModalOpen(false);
  };

  // Tabs: 1: Painel Geral, 2: Veículos, 3: Motoristas, 4: Despesas, 5: Multas
  const [activeTab, setActiveTab] = useState<number>(1);
  const [congregacaoFilter, setCongregacaoFilter] = useState<string>('todas');

  // Search and status filters
  const [searchVeiculos, setSearchVeiculos] = useState('');
  const [filterStatusVeiculo, setFilterStatusVeiculo] = useState('todos');
  const [searchMotoristas, setSearchMotoristas] = useState('');
  const [filterTipoDespesa, setFilterTipoDespesa] = useState('todos');
  const [filterStatusMulta, setFilterStatusMulta] = useState('todos');

  const [vehColFilters, setVehColFilters] = useState({
    modelo_marca: '',
    placa: '',
    tipo: '',
    licenciamento: '',
    ipva: '',
    status: ''
  });

  const [expColFilters, setExpColFilters] = useState({
    data: '',
    veiculo: '',
    tipo: '',
    motorista: '',
    descricao: '',
    odometro: '',
    valor: ''
  });

  const [fineColFilters, setFineColFilters] = useState({
    auto: '',
    veiculo: '',
    infracao: '',
    motorista: '',
    pontuacao: '',
    status: '',
    valor: ''
  });

  // Modals visibility states
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [driverModalOpen, setDriverModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [fineModalOpen, setFineModalOpen] = useState(false);
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
  const [maintenanceReportModalOpen, setMaintenanceReportModalOpen] = useState(false);

  // States for generating the consolidated maintenance report
  const [mReportStartDate, setMReportStartDate] = useState(`${new Date().getFullYear()}-01-01`);
  const [mReportEndDate, setMReportEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [mReportServiceType, setMReportServiceType] = useState('todos');
  const [mReportMinCost, setMReportMinCost] = useState('');

  // Maintenance Log Modal status & forms
  const [selectedVehicleForMaintenance, setSelectedVehicleForMaintenance] = useState<Vehicle | null>(null);
  const [mDate, setMDate] = useState(new Date().toISOString().split('T')[0]);
  const [mType, setMType] = useState<'Manutenção Preventiva' | 'Manutenção Corretiva'>('Manutenção Preventiva');
  const [mValue, setMValue] = useState('');
  const [mDescription, setMDescription] = useState('');
  const [mOdometer, setMOdometer] = useState('');

  // Editing Items
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editingFine, setEditingFine] = useState<Fine | null>(null);

  // Form Fields - Vehicle
  const [vMarca, setVMarca] = useState('');
  const [vModelo, setVModelo] = useState('');
  const [vPlaca, setVPlaca] = useState('');
  const [vAno, setVAno] = useState(new Date().getFullYear());
  const [vCor, setVCor] = useState('');
  const [vTipo, setVTipo] = useState<'Carro' | 'Van' | 'Ônibus' | 'Moto' | 'Utilitário' | 'Outro'>('Carro');
  const [vRenavam, setVRenavam] = useState('');
  const [vChassi, setVChassi] = useState('');
  const [vDataLicenciamento, setVDataLicenciamento] = useState('');
  const [vDataIpva, setVDataIpva] = useState('');
  const [vStatus, setVStatus] = useState<'Disponível' | 'Em Uso' | 'Em Manutenção' | 'Inativo'>('Disponível');
  const [vDocumentoAnexo, setVDocumentoAnexo] = useState<string>('');
  const [vDocumentoNome, setVDocumentoNome] = useState<string>('');

  // Form Fields - Driver
  const [dNome, setDNome] = useState('');
  const [dCnhNumero, setDCnhNumero] = useState('');
  const [dCnhCategoria, setDCnhCategoria] = useState('B');
  const [dCnhVencimento, setDCnhVencimento] = useState('');
  const [dTelefone, setDTelefone] = useState('');
  const [dEmail, setDEmail] = useState('');
  const [dStatus, setDStatus] = useState<'Ativo' | 'Suspenso' | 'Inativo'>('Ativo');
  const [dMembroId, setDMembroId] = useState('');
  const [dDocumentoAnexo, setDDocumentoAnexo] = useState<string>('');
  const [dDocumentoNome, setDDocumentoNome] = useState<string>('');

  // Form Fields - Expense
  const [eVeiculoId, setEVeiculoId] = useState('');
  const [eMotoristaId, setEMoristaId] = useState('');
  const [eData, setEData] = useState(new Date().toISOString().split('T')[0]);
  const [eTipo, setETipo] = useState<'Combustível' | 'Manutenção Preventiva' | 'Manutenção Corretiva' | 'Seguro' | 'Lavagem' | 'Estacionamento' | 'Outros'>('Combustível');
  const [eValor, setEValor] = useState('');
  const [eDescricao, setEDescricao] = useState('');
  const [eOdometro, setEOdometro] = useState('');

  // Form Fields - Fine
  const [fVeiculoId, setFVeiculoId] = useState('');
  const [fMotoristaId, setFMoristaId] = useState('');
  const [fDataMulta, setFDataMulta] = useState(new Date().toISOString().split('T')[0]);
  const [fDataVencimento, setFDataVencimento] = useState('');
  const [fInfracao, setFInfracao] = useState('');
  const [fPontos, setFPontos] = useState('');
  const [fValor, setFValor] = useState('');
  const [fAutoInfracao, setFAutoInfracao] = useState('');
  const [fStatus, setFStatus] = useState<'Paga' | 'Pendente' | 'Em Recurso' | 'Vencida'>('Pendente');

  // Retrieve records from context db (with safe fallbacks)
  const veiculos: Vehicle[] = useMemo(() => {
    const raw = db.frotas_veiculos || [];
    return raw.filter((v: any) => 
      !v.deleted && 
      (congregacaoFilter === 'todas' || v.congregacao_id === congregacaoFilter)
    );
  }, [db.frotas_veiculos, congregacaoFilter]);

  const motoristas: Driver[] = useMemo(() => {
    const raw = db.frotas_motoristas || [];
    return raw.filter((d: any) => 
      !d.deleted && 
      (congregacaoFilter === 'todas' || d.congregacao_id === congregacaoFilter)
    );
  }, [db.frotas_motoristas, congregacaoFilter]);

  const despesas: Expense[] = useMemo(() => {
    const raw = db.frotas_despesas || [];
    return raw.filter((e: any) => 
      !e.deleted && 
      (congregacaoFilter === 'todas' || e.congregacao_id === congregacaoFilter)
    );
  }, [db.frotas_despesas, congregacaoFilter]);

  const multas: Fine[] = useMemo(() => {
    const raw = db.frotas_multas || [];
    return raw.filter((f: any) => 
      !f.deleted && 
      (congregacaoFilter === 'todas' || f.congregacao_id === congregacaoFilter)
    );
  }, [db.frotas_multas, congregacaoFilter]);

  // Vínculos listagem congregacao para campos
  const activeBranch = user?.congregacao_id || 'sede';

  // DOCUMENTATION ANALYSIS SCRIPT
  const docStatus = (dateStr: string) => {
    if (!dateStr) return { label: 'Sem data', status: 'error', color: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/50' };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const targetDate = new Date(dateStr + 'T00:00:00');
    const diffTime = targetDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { label: `Vencido há ${Math.abs(diffDays)} dias`, status: 'vencido', color: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/50' };
    } else if (diffDays <= 30) {
      return { label: `Vence em ${diffDays} dias`, status: 'alerta', color: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/50' };
    }
    return { label: 'Regular (Em Dia)', status: 'regular', color: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/50' };
  };

  // ----------------------------------------------------
  // --- DATABASE HELPERS ---
  // ----------------------------------------------------
  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vMarca || !vModelo || !vPlaca) {
      addToast('Preencha os campos obrigatórios (Marca, Modelo, Placa).', 'warning');
      return;
    }

    const payload = {
      marca: vMarca,
      modelo: vModelo,
      placa: vPlaca.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
      ano: Number(vAno),
      cor: vCor,
      tipo: vTipo,
      renavam: vRenavam,
      chassi: vChassi,
      data_licenciamento: vDataLicenciamento,
      data_ipva: vDataIpva,
      status: vStatus,
      documento_anexo: vDocumentoAnexo || null,
      documento_nome: vDocumentoNome || null,
      congregacao_id: editingVehicle ? editingVehicle.congregacao_id : activeBranch,
    };

    try {
      if (editingVehicle) {
        const docRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_veiculos', editingVehicle.id);
        await setDoc(docRef, payload, { merge: true });
        addToast('Veículo atualizado com sucesso!', 'success');
      } else {
        const colRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_veiculos');
        await addDoc(colRef, { ...payload, created_at: new Date().toISOString() });
        addToast('Veículo cadastrado com sucesso!', 'success');
      }
      setVehicleModalOpen(false);
      resetVehicleForm();
    } catch (err: any) {
      addToast(`Erro ao salvar veículo: ${err.message}`, 'error');
    }
  };

  const resetVehicleForm = () => {
    setEditingVehicle(null);
    setVMarca('');
    setVModelo('');
    setVPlaca('');
    setVAno(new Date().getFullYear());
    setVCor('');
    setVTipo('Carro');
    setVRenavam('');
    setVChassi('');
    setVDataLicenciamento('');
    setVDataIpva('');
    setVStatus('Disponível');
    setVDocumentoAnexo('');
    setVDocumentoNome('');
  };

  const handleEditVehicle = (veh: Vehicle) => {
    setEditingVehicle(veh);
    setVMarca(veh.marca || '');
    setVModelo(veh.modelo || '');
    setVPlaca(veh.placa || '');
    setVAno(veh.ano || new Date().getFullYear());
    setVCor(veh.cor || '');
    setVTipo(veh.tipo || 'Carro');
    setVRenavam(veh.renavam || '');
    setVChassi(veh.chassi || '');
    setVDataLicenciamento(veh.data_licenciamento || '');
    setVDataIpva(veh.data_ipva || '');
    setVStatus(veh.status || 'Disponível');
    setVDocumentoAnexo(veh.documento_anexo || '');
    setVDocumentoNome(veh.documento_nome || '');
    setVehicleModalOpen(true);
  };

  const handleDeleteVehicle = async (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: "Confirmar Remoção de Veículo",
      message: "Deseja realmente remover este veículo?",
      confirmText: "Remover",
      cancelText: "Cancelar",
      variant: "danger",
      onConfirm: async () => {
        try {
          const docRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_veiculos', id);
          await setDoc(docRef, { deleted: true }, { merge: true });
          addToast('Veículo movido para a lixeira.', 'success');
        } catch (err: any) {
          addToast(`Erro ao excluir: ${err.message}`, 'error');
        }
      }
    });
  };

  // Motoristas Functions
  const handleSaveDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dNome || !dCnhNumero) {
      addToast('Preencha os campos obrigatórios (Nome, CNH).', 'warning');
      return;
    }

    const payload = {
      nome: dNome,
      cnh_numero: dCnhNumero,
      cnh_categoria: dCnhCategoria,
      cnh_vencimento: dCnhVencimento,
      telefone: dTelefone,
      email: dEmail,
      status: dStatus,
      membro_id: dMembroId || null,
      documento_anexo: dDocumentoAnexo || null,
      documento_nome: dDocumentoNome || null,
      congregacao_id: editingDriver ? editingDriver.congregacao_id : activeBranch,
    };

    try {
      if (editingDriver) {
        const docRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_motoristas', editingDriver.id);
        await setDoc(docRef, payload, { merge: true });
        addToast('Motorista atualizado com sucesso!', 'success');
      } else {
        const colRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_motoristas');
        await addDoc(colRef, { ...payload, created_at: new Date().toISOString() });
        addToast('Motorista cadastrado com sucesso!', 'success');
      }
      setDriverModalOpen(false);
      resetDriverForm();
    } catch (err: any) {
      addToast(`Erro ao salvar motorista: ${err.message}`, 'error');
    }
  };

  const resetDriverForm = () => {
    setEditingDriver(null);
    setDNome('');
    setDCnhNumero('');
    setDCnhCategoria('B');
    setDCnhVencimento('');
    setDTelefone('');
    setDEmail('');
    setDStatus('Ativo');
    setDMembroId('');
    setDDocumentoAnexo('');
    setDDocumentoNome('');
  };

  const handleEditDriver = (dri: Driver) => {
    setEditingDriver(dri);
    setDNome(dri.nome || '');
    setDCnhNumero(dri.cnh_numero || '');
    setDCnhCategoria(dri.cnh_categoria || 'B');
    setDCnhVencimento(dri.cnh_vencimento || '');
    setDTelefone(dri.telefone || '');
    setDEmail(dri.email || '');
    setDStatus(dri.status || 'Ativo');
    setDMembroId(dri.membro_id || '');
    setDDocumentoAnexo(dri.documento_anexo || '');
    setDDocumentoNome(dri.documento_nome || '');
    setDriverModalOpen(true);
  };

  const handleDeleteDriver = async (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: "Confirmar Remoção de Motorista",
      message: "Deseja realmente remover este motorista?",
      confirmText: "Remover",
      cancelText: "Cancelar",
      variant: "danger",
      onConfirm: async () => {
        try {
          const docRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_motoristas', id);
          await setDoc(docRef, { deleted: true }, { merge: true });
          addToast('Motorista removido.', 'success');
        } catch (err: any) {
          addToast(`Erro ao excluir: ${err.message}`, 'error');
        }
      }
    });
  };

  // Expenses functions
  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eVeiculoId || !eValor || !eData) {
      addToast('Selecione o veículo, insira o valor e a data.', 'warning');
      return;
    }

    const numericValue = Number(eValor);
    const vehicle = veiculos.find(v => v.id === eVeiculoId);
    const driver = motoristas.find(m => m.id === eMotoristaId);
    const targetBranch = editingExpense ? editingExpense.congregacao_id : activeBranch;
    
    const descPersonalizada = `[FROTA: ${vehicle ? `${vehicle.modelo} - ${vehicle.placa}` : 'VEÍCULO'}] ${eDescricao || ''}${driver ? ` | Condutor: ${driver.nome}` : ''}`.toUpperCase();

    try {
      if (editingExpense) {
        // 1. If we are editing, update the corresponding frotas_despesas entry
        const expenseDocRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_despesas', editingExpense.id);
        
        let finId = (editingExpense as any).financeiro_id || null;
        if (finId) {
          // Update corresponding financeiro saida
          const finDocRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro', finId);
          await setDoc(finDocRef, {
            valor: numericValue,
            descricao: descPersonalizada,
            data_competencia: eData,
            data_vencimento: eData,
            congregacao_id: targetBranch
          }, { merge: true });
        } else {
          // If for some reason there is no linked financeiro entry, create one!
          const finColRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro');
          const finDocRef = await addDoc(finColRef, {
            tipo: 'saida',
            valor: numericValue,
            categoria: 'Veículos / Frotas',
            descricao: descPersonalizada,
            data_competencia: eData,
            data_vencimento: eData,
            forma_pagamento: 'OUTROS',
            status: 'pago',
            conciliado: false,
            congregacao_id: targetBranch,
            created_at: new Date().toISOString()
          });
          finId = finDocRef.id;
        }

        const payload = {
          veiculo_id: eVeiculoId,
          motorista_id: eMotoristaId || null,
          data: eData,
          tipo: eTipo,
          valor: numericValue,
          descricao: eDescricao,
          odometro: eOdometro ? Number(eOdometro) : null,
          congregacao_id: targetBranch,
          financeiro_id: finId
        };
        await setDoc(expenseDocRef, payload, { merge: true });
        addToast('Lançamento de despesa e financeiro atualizados!', 'success');
      } else {
        // 2. If we are creating new: First, write to financeiro collection
        const finColRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro');
        const finDocRef = await addDoc(finColRef, {
          tipo: 'saida',
          valor: numericValue,
          categoria: 'Veículos / Frotas',
          descricao: descPersonalizada,
          data_competencia: eData,
          data_vencimento: eData,
          forma_pagamento: 'OUTROS',
          status: 'pago',
          conciliado: false,
          congregacao_id: targetBranch,
          created_at: new Date().toISOString()
        });

        // Secondly, write to frotas_despesas with financeiro_id
        const payload = {
          veiculo_id: eVeiculoId,
          motorista_id: eMotoristaId || null,
          data: eData,
          tipo: eTipo,
          valor: numericValue,
          descricao: eDescricao,
          odometro: eOdometro ? Number(eOdometro) : null,
          congregacao_id: targetBranch,
          financeiro_id: finDocRef.id
        };
        const colRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_despesas');
        await addDoc(colRef, { ...payload, created_at: new Date().toISOString() });
        addToast('Gasto salvo e despesa enviada ao módulo de despesas do sistema!', 'success');
      }
      setExpenseModalOpen(false);
      resetExpenseForm();
    } catch (err: any) {
      addToast(`Erro ao salvar no sistema de despesas: ${err.message}`, 'error');
    }
  };

  const resetExpenseForm = () => {
    setEditingExpense(null);
    setEVeiculoId('');
    setEMoristaId('');
    setEData(new Date().toISOString().split('T')[0]);
    setETipo('Combustível');
    setEValor('');
    setEDescricao('');
    setEOdometro('');
  };

  const handleEditExpense = (exp: Expense) => {
    setEditingExpense(exp);
    setEVeiculoId(exp.veiculo_id || '');
    setEMoristaId(exp.motorista_id || '');
    setEData(exp.data || new Date().toISOString().split('T')[0]);
    setETipo(exp.tipo || 'Combustível');
    setEValor(String(exp.valor) || '');
    setEDescricao(exp.descricao || '');
    setEOdometro(exp.odometro ? String(exp.odometro) : '');
    setExpenseModalOpen(true);
  };

  const handleDeleteExpense = async (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: "Confirmar Exclusão de Despesa",
      message: "Deseja excluir este registro de despesa? (Removerá também do Financeiro)",
      confirmText: "Excluir",
      cancelText: "Cancelar",
      variant: "danger",
      onConfirm: async () => {
        try {
          const rawExp = despesas.find((e: any) => e.id === id);
          if (rawExp && (rawExp as any).financeiro_id) {
            // Soft-delete linked financeiro entry
            const finDocRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'financeiro', (rawExp as any).financeiro_id);
            await setDoc(finDocRef, { deleted: true }, { merge: true });
          }
          const docRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_despesas', id);
          await setDoc(docRef, { deleted: true }, { merge: true });
          addToast('Lançamento e despesa do financeiro excluídos com sucesso.', 'success');
        } catch (err: any) {
          addToast(`Erro ao excluir: ${err.message}`, 'error');
        }
      }
    });
  };

  const handleSaveMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicleForMaintenance) return;
    if (!mValue || !mDescription) {
      addToast('Preencha os campos obrigatórios (Custo e Descrição do Serviço).', 'warning');
      return;
    }

    const payload = {
      veiculo_id: selectedVehicleForMaintenance.id,
      data: mDate,
      tipo: mType,
      valor: Number(mValue),
      descricao: mDescription,
      odometro: mOdometer ? Number(mOdometer) : null,
      congregacao_id: selectedVehicleForMaintenance.congregacao_id,
    };

    try {
      const colRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_despesas');
      await addDoc(colRef, { ...payload, created_at: new Date().toISOString() });
      addToast('Manutenção registrada com sucesso!', 'success');
      setMValue('');
      setMDescription('');
      setMOdometer('');
    } catch (err: any) {
      addToast(`Erro ao salvar manutenção: ${err.message}`, 'error');
    }
  };

  // Fines functions
  const handleSaveFine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fVeiculoId || !fValor || !fInfracao) {
      addToast('Preencha veículo, infração e valor.', 'warning');
      return;
    }

    const payload = {
      veiculo_id: fVeiculoId,
      motorista_id: fMotoristaId || null,
      data_multa: fDataMulta,
      data_vencimento: fDataVencimento || null,
      infracao: fInfracao,
      pontos: fPontos ? Number(fPontos) : 0,
      valor: Number(fValor),
      auto_infracao: fAutoInfracao,
      status: fStatus,
      congregacao_id: editingFine ? editingFine.congregacao_id : activeBranch,
    };

    try {
      if (editingFine) {
        const docRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_multas', editingFine.id);
        await setDoc(docRef, payload, { merge: true });
        addToast('Lançamento de multa atualizado!', 'success');
      } else {
        const colRef = collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_multas');
        await addDoc(colRef, { ...payload, created_at: new Date().toISOString() });
        addToast('Multa registrada com sucesso!', 'success');
      }
      setFineModalOpen(false);
      resetFineForm();
    } catch (err: any) {
      addToast(`Erro ao salvar multa: ${err.message}`, 'error');
    }
  };

  const resetFineForm = () => {
    setEditingFine(null);
    setFVeiculoId('');
    setFMoristaId('');
    setFDataMulta(new Date().toISOString().split('T')[0]);
    setFDataVencimento('');
    setFInfracao('');
    setFPontos('');
    setFValor('');
    setFAutoInfracao('');
    setFStatus('Pendente');
  };

  const handleEditFine = (fin: Fine) => {
    setEditingFine(fin);
    setFVeiculoId(fin.veiculo_id || '');
    setFMoristaId(fin.motorista_id || '');
    setFDataMulta(fin.data_multa || new Date().toISOString().split('T')[0]);
    setFDataVencimento(fin.data_vencimento || '');
    setFInfracao(fin.infracao || '');
    setFPontos(fin.pontos ? String(fin.pontos) : '');
    setFValor(String(fin.valor) || '');
    setFAutoInfracao(fin.auto_infracao || '');
    setFStatus(fin.status || 'Pendente');
    setFineModalOpen(true);
  };

  const handleDeleteFine = async (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: "Confirmar Exclusão de Multa",
      message: "Excluir este lançamento de multa?",
      confirmText: "Excluir",
      cancelText: "Cancelar",
      variant: "danger",
      onConfirm: async () => {
        try {
          const docRef = doc(dbFirestore, 'artifacts', appId, 'public', 'data', 'frotas_multas', id);
          await setDoc(docRef, { deleted: true }, { merge: true });
          addToast('Multa excluída de forma lógica.', 'success');
        } catch (err: any) {
          addToast(`Erro ao remover multa: ${err.message}`, 'error');
        }
      }
    });
  };

  // ----------------------------------------------------
  // --- STATS CALCULATION ---
  // ----------------------------------------------------
  const stats = useMemo(() => {
    const totalV = veiculos.length;
    const activeD = motoristas.filter(m => m.status === 'Ativo').length;
    
    // Total expenses
    const totalExp = despesas.reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0);
    
    // Pending fine value
    const pendingFines = multas.filter(f => f.status === 'Pendente');
    const totalFinesValue = pendingFines.reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0);
    const countFines = pendingFines.length;

    // Filter documentation alerts
    let docAlertsCount = 0;
    veiculos.forEach(v => {
      if (docStatus(v.data_licenciamento).status !== 'regular') docAlertsCount++;
      if (docStatus(v.data_ipva).status !== 'regular') docAlertsCount++;
    });
    motoristas.forEach(d => {
      if (docStatus(d.cnh_vencimento).status !== 'regular') docAlertsCount++;
    });

    return {
      totalV,
      activeD,
      totalExp,
      totalFinesValue,
      countFines,
      docAlertsCount
    };
  }, [veiculos, motoristas, despesas, multas]);

  // CHARTS MODEL PREPARATION
  const expensesByTypeChart = useMemo(() => {
    const categories: Record<string, number> = {};
    despesas.forEach(d => {
      const cat = d.tipo || 'Outros';
      categories[cat] = (categories[cat] || 0) + Number(d.valor);
    });

    const colors = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#6b7280'];
    return Object.keys(categories).map((name, i) => ({
      name,
      value: categories[name],
      color: colors[i % colors.length]
    }));
  }, [despesas]);

  const expensesByVehicleChart = useMemo(() => {
    const vehiclesExp: Record<string, number> = {};
    despesas.forEach(d => {
      const veh = veiculos.find(v => v.id === d.veiculo_id);
      const name = veh ? `${veh.modelo} (${veh.placa})` : 'Outros';
      vehiclesExp[name] = (vehiclesExp[name] || 0) + Number(d.valor);
    });

    return Object.keys(vehiclesExp).map(name => ({
      name,
      Valor: vehiclesExp[name]
    })).slice(0, 5); // top 5
  }, [despesas, veiculos]);

  const fuelChartData = useMemo(() => {
    const fuelExps = despesas.filter(d => d.tipo === 'Combustível');
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    
    const monthlyMap: Record<string, Record<string, number>> = {};
    const monthsOrder: string[] = [];

    const sortedFuelExps = [...fuelExps].sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());

    sortedFuelExps.forEach(d => {
      if (!d.data) return;
      const date = new Date(d.data + 'T00:00:00');
      if (isNaN(date.getTime())) return;
      
      const monthName = months[date.getMonth()];
      const year = date.getFullYear();
      const key = `${monthName}/${year}`;
      
      if (!monthlyMap[key]) {
        monthlyMap[key] = {};
        monthsOrder.push(key);
      }
      
      const veh = veiculos.find(v => v.id === d.veiculo_id);
      const label = veh ? `${veh.modelo} (${veh.placa})` : 'Desvinculado';
      
      monthlyMap[key][label] = (monthlyMap[key][label] || 0) + Number(d.valor);
    });

    const last6Keys = monthsOrder.slice(-6);

    return last6Keys.map(key => ({
      month: key,
      ...monthlyMap[key]
    }));
  }, [despesas, veiculos]);

  const uniqueFuelVehicles = useMemo(() => {
    const fuelExps = despesas.filter(d => d.tipo === 'Combustível');
    const setOfVehicles = new Set<string>();
    
    fuelExps.forEach(d => {
      const veh = veiculos.find(v => v.id === d.veiculo_id);
      const label = veh ? `${veh.modelo} (${veh.placa})` : 'Desvinculado';
      setOfVehicles.add(label);
    });
    
    return Array.from(setOfVehicles);
  }, [despesas, veiculos]);

  // Filters results
  const filteredVeiculos = useMemo(() => {
    return veiculos.filter(v => {
      const matchesSearch = `${v.marca} ${v.modelo} ${v.placa}`.toLowerCase().includes(searchVeiculos.toLowerCase());
      const matchesStatus = filterStatusVeiculo === 'todos' || v.status === filterStatusVeiculo;

      // Column filters
      const matchColModeloMarca = !vehColFilters.modelo_marca || `${v.marca || ''} ${v.modelo || ''}`.toLowerCase().includes(vehColFilters.modelo_marca.toLowerCase());
      const matchColPlaca = !vehColFilters.placa || (v.placa || '').toLowerCase().includes(vehColFilters.placa.toLowerCase());
      const matchColTipo = !vehColFilters.tipo || (v.tipo || '').toLowerCase().includes(vehColFilters.tipo.toLowerCase());
      const matchColLic = !vehColFilters.licenciamento || (v.data_licenciamento || '').toLowerCase().includes(vehColFilters.licenciamento.toLowerCase());
      const matchColIpva = !vehColFilters.ipva || (v.data_ipva || '').toLowerCase().includes(vehColFilters.ipva.toLowerCase());
      const matchColStatus = !vehColFilters.status || (v.status || '').toLowerCase().includes(vehColFilters.status.toLowerCase());

      return matchesSearch && matchesStatus && matchColModeloMarca && matchColPlaca && matchColTipo && matchColLic && matchColIpva && matchColStatus;
    });
  }, [veiculos, searchVeiculos, filterStatusVeiculo, vehColFilters]);

  const filteredMotoristas = useMemo(() => {
    return motoristas.filter(m => {
      return m.nome.toLowerCase().includes(searchMotoristas.toLowerCase());
    });
  }, [motoristas, searchMotoristas]);

  const filteredDespesas = useMemo(() => {
    return despesas.filter(d => {
      const matchesType = filterTipoDespesa === 'todos' || d.tipo === filterTipoDespesa;

      // Column filters
      const veh = veiculos.find(v => v.id === d.veiculo_id);
      const motorista = motoristas.find(m => m.id === d.motorista_id);
      
      const rowData = d.data || '';
      const rowVeiculo = veh ? `${veh.marca} ${veh.modelo} (${veh.placa})` : '';
      const rowTipo = d.tipo || '';
      const rowMotorista = motorista ? motorista.nome : '';
      const rowDesc = d.descricao || '';
      const rowOdo = d.odometro ? d.odometro.toString() : '';
      const rowVal = d.valor ? d.valor.toString() : '';

      const matchColData = !expColFilters.data || rowData.toLowerCase().includes(expColFilters.data.toLowerCase());
      const matchColVeh = !expColFilters.veiculo || rowVeiculo.toLowerCase().includes(expColFilters.veiculo.toLowerCase());
      const matchColTipo = !expColFilters.tipo || rowTipo.toLowerCase().includes(expColFilters.tipo.toLowerCase());
      const matchColMot = !expColFilters.motorista || rowMotorista.toLowerCase().includes(expColFilters.motorista.toLowerCase());
      const matchColDesc = !expColFilters.descricao || rowDesc.toLowerCase().includes(expColFilters.descricao.toLowerCase());
      const matchColOdo = !expColFilters.odometro || rowOdo.toLowerCase().includes(expColFilters.odometro.toLowerCase());
      const matchColVal = !expColFilters.valor || rowVal.toLowerCase().includes(expColFilters.valor.toLowerCase());

      return matchesType && matchColData && matchColVeh && matchColTipo && matchColMot && matchColDesc && matchColOdo && matchColVal;
    });
  }, [despesas, filterTipoDespesa, veiculos, motoristas, expColFilters]);

  const filteredMultas = useMemo(() => {
    return multas.filter(f => {
      const matchesStatus = filterStatusMulta === 'todos' || f.status === filterStatusMulta;

      // Column filters
      const veh = veiculos.find(v => v.id === f.veiculo_id);
      const motorista = motoristas.find(m => m.id === f.motorista_id);

      const rowAuto = f.auto_infracao || '';
      const rowVeiculo = veh ? `${veh.marca} ${veh.modelo} (${veh.placa})` : '';
      const rowInf = f.infracao || '';
      const rowMot = motorista ? motorista.nome : '';
      const rowPont = f.pontos ? f.pontos.toString() : '';
      const rowStatus = f.status || '';
      const rowVal = f.valor ? f.valor.toString() : '';

      const matchColAuto = !fineColFilters.auto || rowAuto.toLowerCase().includes(fineColFilters.auto.toLowerCase());
      const matchColVeh = !fineColFilters.veiculo || rowVeiculo.toLowerCase().includes(fineColFilters.veiculo.toLowerCase());
      const matchColInf = !fineColFilters.infracao || rowInf.toLowerCase().includes(fineColFilters.infracao.toLowerCase());
      const matchColMot = !fineColFilters.motorista || rowMot.toLowerCase().includes(fineColFilters.motorista.toLowerCase());
      const matchColPont = !fineColFilters.pontuacao || rowPont.toLowerCase().includes(fineColFilters.pontuacao.toLowerCase());
      const matchColStatus = !fineColFilters.status || rowStatus.toLowerCase().includes(fineColFilters.status.toLowerCase());
      const matchColVal = !fineColFilters.valor || rowVal.toLowerCase().includes(fineColFilters.valor.toLowerCase());

      return matchesStatus && matchColAuto && matchColVeh && matchColInf && matchColMot && matchColPont && matchColStatus && matchColVal;
    });
  }, [multas, filterStatusMulta, veiculos, motoristas, fineColFilters]);

  return (
    <div className="h-full flex flex-col space-y-6 animate-entrance text-slate-900 dark:text-slate-100">
      
      {/* HEADER DE MÓDULO */}
      <div className="flex flex-wrap justify-between items-center gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200/70 dark:border-blue-900/60 flex items-center justify-center shrink-0">
            <Truck size={22}/>
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Gestão de Frotas & Veículos</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Controle de veículos, motoristas, combustíveis, revisões e multas</p>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          <select 
            value={congregacaoFilter} 
            onChange={e => setCongregacaoFilter(e.target.value)} 
            className="bg-slate-50 dark:bg-slate-800/80 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors cursor-pointer"
          >
            <option value="todas">Filtro: Todas as Congregações</option>
            <option value="sede">Sede Principal</option>
            {(db.congregacoes || []).map((c: any) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>

          {/* Botões de Relatório no padrão do sistema */}
          <button
            onClick={() => handlePrintReport('resumo')}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-xl shadow-xs cursor-pointer transition-colors whitespace-nowrap shrink-0"
            title="Visualizar/Imprimir Relatório de Frotas Geral"
          >
            <PrinterIcon size={14} /> Relatório Geral
          </button>

          <button
            onClick={() => handlePrintReport('despesas')}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-800 text-xs font-medium rounded-xl cursor-pointer transition-colors whitespace-nowrap shrink-0"
            title="Visualizar/Imprimir Relatório de Despesas"
          >
            <PrinterIcon size={14} /> Despesas
          </button>

          <button
            onClick={() => handlePrintReport('multas')}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-800 text-xs font-medium rounded-xl cursor-pointer transition-colors whitespace-nowrap shrink-0"
            title="Visualizar/Imprimir Relatório de Multas"
          >
            <PrinterIcon size={14} /> Multas
          </button>

          <button
            onClick={() => setMaintenanceReportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-violet-700 dark:text-violet-400 border border-slate-200 dark:border-slate-700 hover:border-violet-300 dark:hover:border-violet-800 text-xs font-medium rounded-xl cursor-pointer transition-colors whitespace-nowrap shrink-0"
            title="Consolidar e Imprimir Relatório de Manutenções"
          >
            <PrinterIcon size={14} /> Manutenções
          </button>
        </div>
      </div>

      {/* MÉTRICAS E KPIs PRINCIPAIS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1">Veículos</span>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{stats.totalV}</h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Frota cadastrada</span>
          </div>
          <span className="w-10 h-10 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center shrink-0">
            <Truck size={18} />
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1">Motoristas</span>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{stats.activeD}</h3>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Habilitados ativos</span>
          </div>
          <span className="w-10 h-10 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center shrink-0">
            <Users size={18} />
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1">Gastos Totais</span>
            <h3 className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums truncate">R$ {stats.totalExp.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Consumos registrados</span>
          </div>
          <span className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center shrink-0">
            <DollarSign size={18} />
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1">Multas Pendentes</span>
            <h3 className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">{stats.countFines}</h3>
            <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium tabular-nums">Total: R$ {stats.totalFinesValue.toFixed(2)}</span>
          </div>
          <span className="w-10 h-10 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-xl flex items-center justify-center shrink-0">
            <AlertTriangle size={18} />
          </span>
        </div>

        <div className={`p-5 rounded-2xl border shadow-xs flex items-center justify-between gap-3 transition-colors ${
          stats.docAlertsCount > 0
            ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200'
            : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-white'
        }`}>
          <div className="min-w-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1">Exigências Doc</span>
            <h3 className="text-2xl font-bold tabular-nums">{stats.docAlertsCount} <span className="text-sm font-semibold">pendências</span></h3>
            <span className="text-[11px] opacity-80">Licenciamento / CNH / IPVA</span>
          </div>
          <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            stats.docAlertsCount > 0
              ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          }`}>
            <Calendar size={18} />
          </span>
        </div>
      </div>

      {/* SELEÇÃO DE ABAS */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/70 dark:border-slate-700/60 overflow-x-auto">
        <button 
          onClick={() => setActiveTab(1)} 
          className={`px-4 py-2 font-medium text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 1
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Painel Geral
        </button>
        <button 
          onClick={() => setActiveTab(2)} 
          className={`px-4 py-2 font-medium text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
            activeTab === 2
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Frota / Veículos ({veiculos.length})
        </button>
        <button 
          onClick={() => setActiveTab(3)} 
          className={`px-4 py-2 font-medium text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
            activeTab === 3
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Motoristas ({motoristas.length})
        </button>
        <button 
          onClick={() => setActiveTab(4)} 
          className={`px-4 py-2 font-medium text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 4
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Gastos & Despesas
        </button>
        <button 
          onClick={() => setActiveTab(5)} 
          className={`px-4 py-2 font-medium text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 5
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Controle de Multas
        </button>
      </div>

      {/* CONTEÚDO DAS ABAS */}
      <div className="flex-1">
        
        {/* === ABA 1: PAINEL GERAL (RESUMOS E ALERTAS) === */}
        {activeTab === 1 && (
          <div className="space-y-6 animate-fadeIn">
            {/* ALERTAS CRÍTICOS DE COMPLIANCE */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <h4 className="font-semibold text-slate-900 dark:text-white text-sm mb-4 flex items-center gap-2">
                <AlertTriangle size={16} className="text-amber-500"/> Alertas de Vencimento de Documentos
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <h5 className="text-xs font-medium text-slate-500 dark:text-slate-400">Situação da Frota (Licenciamento e IPVA)</h5>
                  {veiculos.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">Nenhum veículo cadastrado para verificação.</p>
                  ) : (
                    <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                      {veiculos.flatMap(v => {
                        const licStatus = docStatus(v.data_licenciamento);
                        const ipvaStatus = docStatus(v.data_ipva);
                        const alerts = [];
                        if (licStatus.status !== 'regular') {
                          alerts.push({ name: `${v.modelo} - Licenciamento`, info: licStatus.label, color: licStatus.color });
                        }
                        if (ipvaStatus.status !== 'regular') {
                          alerts.push({ name: `${v.modelo} - IPVA`, info: ipvaStatus.label, color: ipvaStatus.color });
                        }
                        return alerts;
                      }).length === 0 ? (
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 font-medium flex items-center gap-2">
                          <CheckCircle size={15}/> Toda a documentação da frota está rigorosamente em dia!
                        </div>
                      ) : (
                        veiculos.flatMap(v => {
                          const licStatus = docStatus(v.data_licenciamento);
                          const ipvaStatus = docStatus(v.data_ipva);
                          const alerts = [];
                          if (licStatus.status !== 'regular') {
                            alerts.push({ id: v.id + '_lic', plate: v.placa, name: `${v.modelo} - Outorga de Licenciamento`, info: licStatus.label, color: licStatus.color });
                          }
                          if (ipvaStatus.status !== 'regular') {
                            alerts.push({ id: v.id + '_ipva', plate: v.placa, name: `${v.modelo} - Pagamento IPVA`, info: ipvaStatus.label, color: ipvaStatus.color });
                          }
                          return alerts;
                        }).map(alert => (
                          <div key={alert.id} className={`p-3 rounded-xl border flex justify-between items-center gap-3 text-xs ${alert.color}`}>
                            <div className="min-w-0">
                              <span className="font-semibold block truncate">{alert.name}</span>
                              <p className="text-[11px] font-mono opacity-80 mt-0.5 tabular-nums">Placa: {alert.plate}</p>
                            </div>
                            <span className="font-semibold text-[11px] whitespace-nowrap shrink-0">{alert.info}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <h5 className="text-xs font-medium text-slate-500 dark:text-slate-400">Situação dos Motoristas (CNH e Habilitações)</h5>
                  {motoristas.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">Nenhum motorista com CNH registrada.</p>
                  ) : (
                    <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                      {motoristas.filter(m => docStatus(m.cnh_vencimento).status !== 'regular').length === 0 ? (
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 font-medium flex items-center gap-2">
                          <CheckCircle size={15}/> Todas as CNHs dos motoristas estão válidas e seguras!
                        </div>
                      ) : (
                        motoristas.filter(m => docStatus(m.cnh_vencimento).status !== 'regular').map(m => {
                          const cnhStatus = docStatus(m.cnh_vencimento);
                          return (
                            <div key={m.id} className={`p-3 rounded-xl border flex justify-between items-center gap-3 text-xs ${cnhStatus.color}`}>
                              <div className="min-w-0">
                                <span className="font-semibold block truncate">{m.nome} (CNH)</span>
                                <p className="text-[11px] opacity-80 mt-0.5 tabular-nums">Registro: {m.cnh_numero} · Cat. {m.cnh_categoria}</p>
                              </div>
                              <span className="font-semibold text-[11px] whitespace-nowrap shrink-0">{cnhStatus.label}</span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* GRÁFICOS E MÉTRICAS DE GASTOS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Despesas por Categoria */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between h-[360px]">
                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">Distribuição de Gastos com Frota</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Total investido nos veículos agrupado pelas principais rubricas</p>
                </div>
                
                <div className="flex-1 flex gap-4 items-center">
                  {expensesByTypeChart.length === 0 ? (
                    <div className="flex-1 text-center py-10 text-xs text-slate-500 dark:text-slate-400">Lance gastos na aba específica para alimentar o gráfico.</div>
                  ) : (
                    <>
                      <div className="w-1/2 h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={expensesByTypeChart}
                              cx="50%"
                              cy="50%"
                              innerRadius={50}
                              outerRadius={80}
                              paddingAngle={3}
                              dataKey="value"
                            >
                              {expensesByTypeChart.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <RechartsTooltip formatter={(v: any) => `R$ ${Number(v).toFixed(2)}`} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      
                      <div className="flex-1 space-y-2.5 max-h-[220px] overflow-y-auto pr-2 custom-scrollbar">
                        {expensesByTypeChart.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs gap-2">
                            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-medium truncate">
                              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                              <span className="truncate">{item.name}</span>
                            </span>
                            <span className="text-slate-900 dark:text-white font-semibold tabular-nums whitespace-nowrap">R$ {(item?.value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Maiores Gastadores da Frota */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between h-[360px]">
                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">Maiores Consumos por Veículo</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Os 5 veículos da congregação com maior carga de custos operacionais acumulados</p>
                </div>
                
                <div className="flex-1 h-[250px] pt-4">
                  {expensesByVehicleChart.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center h-full text-slate-500 dark:text-slate-400 text-xs">Sem dados suficientes para consolidação.</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsBarChart data={expensesByVehicleChart}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                        <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                        <RechartsTooltip formatter={(v: any) => `R$ ${Number(v).toFixed(2)}`} />
                        <Bar dataKey="Valor" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                      </RechartsBarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

            </div>

            {/* Consumo Mensal de Combustível por Veículo */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between h-[380px]">
              <div>
                <h4 className="font-semibold text-slate-900 dark:text-white text-sm mb-1 flex items-center gap-2">
                  <BarChart size={16} className="text-blue-600 dark:text-blue-400" /> Consumo Mensal de Combustível por Veículo
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">Evolução dos gastos com Combustível agrupados por veículo nos últimos 6 meses (R$)</p>
              </div>
              
              <div className="flex-1 h-[270px] pt-4">
                {fuelChartData.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center h-full text-slate-500 dark:text-slate-400 text-xs">
                    Sem registros de gastos com "Combustível" para visualizar a evolução mensal.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart data={fuelChartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <RechartsTooltip formatter={(v: any) => `R$ ${Number(v).toFixed(2)}`} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: 10 }} />
                      {uniqueFuelVehicles.map((vehicleLabel, index) => {
                        const colors = ['#2563eb', '#10b981', '#f59e0b', '#dc2626', '#8b5cf6', '#ec4899', '#06b6d4', '#14b8a6'];
                        return (
                          <Bar 
                            key={vehicleLabel} 
                            dataKey={vehicleLabel} 
                            stackId="fuelStack" 
                            fill={colors[index % colors.length]} 
                            radius={[index === uniqueFuelVehicles.length - 1 ? 6 : 0, index === uniqueFuelVehicles.length - 1 ? 6 : 0, 0, 0]} 
                          />
                        );
                      })}
                    </RechartsBarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        )}

        {/* === ABA 2: LISTAGEM DE VEÍCULOS / FROTA === */}
        {activeTab === 2 && (
          <div className="space-y-4 animate-fadeIn">
            <div className="flex justify-between items-center flex-wrap gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 w-full md:w-80 focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:border-blue-500 transition-colors">
                <Search size={15} className="text-slate-400 shrink-0"/>
                <input 
                  type="text" 
                  placeholder="Pesquisar por placa, marca ou modelo..." 
                  value={searchVeiculos}
                  onChange={e => setSearchVeiculos(e.target.value)}
                  className="bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none w-full font-medium"
                />
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <select 
                  value={filterStatusVeiculo}
                  onChange={e => setFilterStatusVeiculo(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors cursor-pointer"
                >
                  <option value="todos">Status: Todos</option>
                  <option value="Disponível">Disponível</option>
                  <option value="Em Uso">Em Uso</option>
                  <option value="Em Manutenção">Em Manutenção</option>
                  <option value="Inativo">Inativo</option>
                </select>

                <button 
                  onClick={() => { resetVehicleForm(); setVehicleModalOpen(true); }}
                  className="bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 text-xs font-medium px-4 py-2 rounded-xl transition-colors shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus size={15}/> Novo Veículo
                </button>
              </div>
            </div>

            {/* ALERTA VISUAL - LICENCIAMENTO / IPVA PENDENTES OU PRÓXIMOS AO VENCIMENTO */}
            {veiculos.filter(v => {
              const licStatus = docStatus(v.data_licenciamento);
              const ipvaStatus = docStatus(v.data_ipva);
              return licStatus.status !== 'regular' || ipvaStatus.status !== 'regular';
            }).length > 0 && (
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-4 flex gap-3 animate-fadeIn">
                <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1.5 min-w-0">
                  <h4 className="text-xs font-semibold text-amber-900 dark:text-amber-200">Atenção: Veículos com Licenciamento ou IPVA Pendentes</h4>
                  <p className="text-xs text-amber-800 dark:text-amber-300/90">Os seguintes veículos necessitam de regularização nos próximos dias ou estão vencidos:</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {veiculos.filter(v => {
                      const licStatus = docStatus(v.data_licenciamento);
                      const ipvaStatus = docStatus(v.data_ipva);
                      return licStatus.status !== 'regular' || ipvaStatus.status !== 'regular';
                    }).map(v => {
                      const lic = docStatus(v.data_licenciamento);
                      const ipva = docStatus(v.data_ipva);
                      return (
                        <span key={v.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/70 rounded-lg text-[11px] font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                          <strong className="font-semibold">{v.modelo} ({v.placa})</strong>:
                          {lic.status !== 'regular' && <span className="text-amber-700 dark:text-amber-300">Lic ({lic.label})</span>}
                          {lic.status !== 'regular' && ipva.status !== 'regular' && <span className="text-slate-400">·</span>}
                          {ipva.status !== 'regular' && <span className="text-amber-700 dark:text-amber-300">IPVA ({ipva.label})</span>}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TABELA DE VEÍCULOS */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-semibold">
                      <th className="p-3 pl-5">
                        <div className="flex flex-col gap-1.5">
                          <span>Modelo / Marca</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={vehColFilters.modelo_marca} 
                            onChange={e => setVehColFilters({...vehColFilters, modelo_marca: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Placa</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={vehColFilters.placa} 
                            onChange={e => setVehColFilters({...vehColFilters, placa: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Tipo / Detalhes</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={vehColFilters.tipo} 
                            onChange={e => setVehColFilters({...vehColFilters, tipo: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Licenciamento</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={vehColFilters.licenciamento} 
                            onChange={e => setVehColFilters({...vehColFilters, licenciamento: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>IPVA</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={vehColFilters.ipva} 
                            onChange={e => setVehColFilters({...vehColFilters, ipva: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Status</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={vehColFilters.status} 
                            onChange={e => setVehColFilters({...vehColFilters, status: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3 text-right pr-5 align-top pt-3.5">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredVeiculos.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">Nenhum veículo encontrado com os filtros selecionados.</td>
                      </tr>
                    ) : (
                      filteredVeiculos.map(veh => {
                        const licStatus = docStatus(veh.data_licenciamento);
                        const ipvaStatus = docStatus(veh.data_ipva);
                        const isWarningOrExpired = licStatus.status !== 'regular' || ipvaStatus.status !== 'regular';
                        const rowHighlightClass = isWarningOrExpired 
                          ? 'bg-amber-50/40 dark:bg-amber-950/15 hover:bg-amber-50/80 dark:hover:bg-amber-950/25'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40';

                        return (
                          <tr
                            key={veh.id}
                            onDoubleClick={(e) => {
                              const target = e.target as HTMLElement;
                              if (target.closest('button, a, input, select, textarea, label')) return;
                              handleEditVehicle(veh);
                            }}
                            title="Clique duas vezes para editar este veículo"
                            className={`${rowHighlightClass} transition-colors cursor-pointer`}
                          >
                            <td className="p-4 pl-5">
                              <span className="text-slate-900 dark:text-white text-sm font-semibold block">{veh.modelo}</span>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">{veh.marca} · Ano {veh.ano} · Cor {veh.cor || 'não informada'}</p>
                            </td>
                            <td className="p-4">
                              <span className="font-mono text-xs font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border border-blue-200/80 dark:border-blue-900/60 px-2.5 py-1 rounded-lg tracking-wider uppercase inline-block tabular-nums">
                                {veh.placa}
                              </span>
                            </td>
                            <td className="p-4 text-xs text-slate-700 dark:text-slate-200 font-medium">
                              {veh.tipo || 'Carro'}
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5 tabular-nums" title="Renavam / Chassi">R: {veh.renavam || '-'} / C: {veh.chassi || '-'}</p>
                              {veh.documento_anexo && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const link = document.createElement('a');
                                    link.href = veh.documento_anexo!;
                                    link.download = veh.documento_nome || `doc_veiculo_${veh.placa}.pdf`;
                                    link.click();
                                  }}
                                  className="text-[11px] text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-200 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200/80 dark:border-indigo-900/60 rounded-lg px-2 py-0.5 mt-1.5 font-medium inline-flex items-center gap-1 transition-colors w-fit cursor-pointer"
                                  title="Baixar Documento do Carro"
                                >
                                  <FileText size={11} /> {veh.documento_nome || 'Doc do Carro'}
                                </button>
                              )}
                            </td>
                            <td className="p-4 md:whitespace-nowrap">
                              <span className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border inline-block ${licStatus.color}`}>
                                {licStatus.label}
                              </span>
                            </td>
                            <td className="p-4 md:whitespace-nowrap">
                              <span className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border inline-block ${ipvaStatus.color}`}>
                                {ipvaStatus.label}
                              </span>
                            </td>
                            <td className="p-4 text-xs">
                              <span className={`px-2.5 py-1 rounded-lg text-[11px] font-medium inline-block ${
                                veh.status === 'Disponível' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' :
                                veh.status === 'Em Uso' ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300' :
                                veh.status === 'Em Manutenção' ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300' :
                                'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                              }`}>
                                {veh.status || 'Disponível'}
                              </span>
                            </td>
                            <td className="p-4 text-right pr-5">
                              <div className="flex gap-1.5 justify-end">
                                <button
                                  onClick={() => { setSelectedVehicleForMaintenance(veh); setMaintenanceModalOpen(true); }}
                                  className="px-2.5 py-1.5 text-xs text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-900/60 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer font-medium whitespace-nowrap"
                                  type="button"
                                  title="Ver/Lançar Histórico de Manutenção"
                                >
                                  <Sliders size={12} /> Manutenção
                                </button>
                                <button 
                                  onClick={() => handleEditVehicle(veh)}
                                  className="px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer font-medium"
                                  title="Editar veículo"
                                >
                                  <Edit size={12}/> Editar
                                </button>
                                <button 
                                  onClick={() => handleDeleteVehicle(veh.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                                  title="Excluir veículo"
                                >
                                  <Trash2 size={14}/>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* === ABA 3: CADASTRO DE MOTORISTAS === */}
        {activeTab === 3 && (
          <div className="space-y-4 animate-fadeIn">
            <div className="flex justify-between items-center flex-wrap gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 w-full md:w-80 focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:border-blue-500 transition-colors">
                <Search size={15} className="text-slate-400 shrink-0"/>
                <input 
                  type="text" 
                  placeholder="Pesquisar motorista..." 
                  value={searchMotoristas}
                  onChange={e => setSearchMotoristas(e.target.value)}
                  className="bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none w-full font-medium"
                />
              </div>

              <button 
                onClick={() => { resetDriverForm(); setDriverModalOpen(true); }}
                className="bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 text-xs font-medium px-4 py-2 rounded-xl transition-colors shadow-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus size={15}/> Novo Motorista
              </button>
            </div>

            {/* LISTAGEM DE MOTORISTAS */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredMotoristas.length === 0 ? (
                <div className="col-span-full text-center p-10 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
                  Nenhum motorista cadastrado na congregação.
                </div>
              ) : (
                filteredMotoristas.map(dri => {
                  const cnhStatus = docStatus(dri.cnh_vencimento);
                  return (
                    <div key={dri.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4 hover:border-blue-300 dark:hover:border-blue-800 transition-colors flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="font-semibold text-slate-900 dark:text-white text-sm truncate">{dri.nome}</h4>
                            <span className="text-xs text-slate-500 dark:text-slate-400">Habilitação Registrada</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-lg text-[11px] font-medium shrink-0 ${
                            dri.status === 'Ativo' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' :
                            dri.status === 'Suspenso' ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300' :
                            'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}>
                            {dri.status || 'Ativo'}
                          </span>
                        </div>

                        {/* Detalhes da Habilitação */}
                        <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 space-y-2 text-xs">
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-slate-500 dark:text-slate-400">Nº CNH:</span>
                            <span className="font-mono font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{dri.cnh_numero} (Cat {dri.cnh_categoria})</span>
                          </div>
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-slate-500 dark:text-slate-400">Validade:</span>
                            <span className={`font-medium px-2 py-0.5 rounded-md border text-[11px] tabular-nums ${cnhStatus.color}`}>
                              {dri.cnh_vencimento ? `${dri.cnh_vencimento.split('-').reverse().join('/')} (${cnhStatus.label})` : 'Não informada'}
                            </span>
                          </div>
                        </div>

                        {/* Contato do Motorista */}
                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                            <Phone size={13} className="text-slate-400 shrink-0" />
                            <span className="font-medium truncate tabular-nums">{dri.telefone || 'Sem telefone'}</span>
                          </div>
                          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                            <Mail size={13} className="text-slate-400 shrink-0" />
                            <span className="font-medium truncate">{dri.email || 'Não informado'}</span>
                          </div>
                        </div>

                        {dri.documento_anexo && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const link = document.createElement('a');
                              link.href = dri.documento_anexo!;
                              link.download = dri.documento_nome || `cnh_${dri.nome.toLowerCase().replace(/\s+/g, '_')}.pdf`;
                              link.click();
                            }}
                            className="text-xs text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-900/60 rounded-xl px-3 py-2 mt-2 font-medium flex items-center justify-center gap-1.5 transition-colors w-full cursor-pointer"
                            title="Baixar Documento de Habilitação / CNH"
                          >
                            <FileText size={13} /> {dri.documento_nome || 'Baixar CNH / Habilitação'}
                          </button>
                        )}
                      </div>

                      {/* Ações */}
                      <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                        <button 
                          onClick={() => handleEditDriver(dri)}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Edit size={13}/> Editar Cadastro
                        </button>
                        <button 
                          onClick={() => handleDeleteDriver(dri.id)}
                          className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1.5 rounded-lg transition-colors cursor-pointer"
                          title="Remover motorista"
                        >
                          <Trash2 size={14}/>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* === ABA 4: GASTOS & DESPESAS === */}
        {activeTab === 4 && (
          <div className="space-y-4 animate-fadeIn">
            <div className="flex justify-between items-center flex-wrap gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2">
                <select 
                  value={filterTipoDespesa}
                  onChange={e => setFilterTipoDespesa(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors cursor-pointer"
                >
                  <option value="todos">Categoria: Todas as despesas</option>
                  <option value="Combustível">Combustível</option>
                  <option value="Manutenção Preventiva">Manutenção Preventiva</option>
                  <option value="Manutenção Corretiva">Manutenção Corretiva</option>
                  <option value="Seguro">Seguro</option>
                  <option value="Lavagem">Lavagem</option>
                  <option value="Estacionamento">Estacionamento</option>
                  <option value="Outros">Outros</option>
                </select>
              </div>

              <button 
                onClick={() => { resetExpenseForm(); setExpenseModalOpen(true); }}
                className="bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 text-xs font-medium px-4 py-2 rounded-xl transition-colors shadow-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus size={15}/> Lançar Nova Despesa
              </button>
            </div>

            {/* TABELA DE GASTOS */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-semibold">
                      <th className="p-3 pl-5">
                        <div className="flex flex-col gap-1.5">
                          <span>Data</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={expColFilters.data} 
                            onChange={e => setExpColFilters({...expColFilters, data: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Veículo</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={expColFilters.veiculo} 
                            onChange={e => setExpColFilters({...expColFilters, veiculo: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Tipo de Gasto</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={expColFilters.tipo} 
                            onChange={e => setExpColFilters({...expColFilters, tipo: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Motorista Relacionado</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={expColFilters.motorista} 
                            onChange={e => setExpColFilters({...expColFilters, motorista: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Descrição / Obs</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={expColFilters.descricao} 
                            onChange={e => setExpColFilters({...expColFilters, descricao: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Odômetro (KM)</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={expColFilters.odometro} 
                            onChange={e => setExpColFilters({...expColFilters, odometro: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Valor</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={expColFilters.valor} 
                            onChange={e => setExpColFilters({...expColFilters, valor: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3 text-right pr-5 align-top pt-3.5">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredDespesas.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">Nenhum gasto ou despesa registrado até o momento.</td>
                      </tr>
                    ) : (
                      filteredDespesas.map(exp => {
                        const veh = veiculos.find(v => v.id === exp.veiculo_id);
                        const dri = motoristas.find(m => m.id === exp.motorista_id);

                        return (
                          <tr
                            key={exp.id}
                            onDoubleClick={(e) => {
                              const target = e.target as HTMLElement;
                              if (target.closest('button, a, input, select, textarea, label')) return;
                              handleEditExpense(exp);
                            }}
                            title="Clique duas vezes para editar esta despesa"
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                          >
                            <td className="p-4 pl-5 text-xs text-slate-700 dark:text-slate-300 font-medium tabular-nums shrink-0">
                              {exp.data ? exp.data.split('-').reverse().join('/') : '-'}
                            </td>
                            <td className="p-4 text-xs">
                              {veh ? (
                                <div>
                                  <span className="text-slate-900 dark:text-white font-semibold block">{veh.modelo}</span>
                                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">{veh.placa}</span>
                                </div>
                              ) : (
                                <span className="text-rose-600 dark:text-rose-400 font-medium">Veículo desvinculado</span>
                              )}
                            </td>
                            <td className="p-4 text-xs">
                              <span className={`px-2.5 py-1 rounded-lg text-[11px] font-medium inline-block ${
                                exp.tipo === 'Combustível' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300' :
                                exp.tipo.startsWith('Manutenção') ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300' :
                                exp.tipo === 'Seguro' ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300' :
                                'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}>
                                {exp.tipo}
                              </span>
                            </td>
                            <td className="p-4 text-xs text-slate-600 dark:text-slate-300">
                              {dri ? dri.nome : 'Nenhum'}
                            </td>
                            <td className="p-4 text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate" title={exp.descricao}>
                              {exp.descricao || '-'}
                            </td>
                            <td className="p-4 text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                              {exp.odometro ? `${exp.odometro.toLocaleString('pt-BR')} KM` : '-'}
                            </td>
                            <td className="p-4 text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                              R$ {exp.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="p-4 text-right pr-5">
                              <div className="flex gap-1.5 justify-end">
                                <button 
                                  onClick={() => handleEditExpense(exp)}
                                  className="px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer font-medium"
                                >
                                  Editar
                                </button>
                                <button 
                                  onClick={() => handleDeleteExpense(exp.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                                  title="Excluir despesa"
                                >
                                  <Trash2 size={14}/>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* === ABA 5: CONTROLE DE MULTAS === */}
        {activeTab === 5 && (
          <div className="space-y-4 animate-fadeIn">
            <div className="flex justify-between items-center flex-wrap gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2">
                <select 
                  value={filterStatusMulta}
                  onChange={e => setFilterStatusMulta(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors cursor-pointer"
                >
                  <option value="todos">Status da multa: Todas</option>
                  <option value="Pendente">Pendentes / Processamento</option>
                  <option value="Paga">Pagas</option>
                  <option value="Em Recurso">Em Recursos / Defesa</option>
                  <option value="Vencida">Vencidas</option>
                </select>
              </div>

              <button 
                onClick={() => { resetFineForm(); setFineModalOpen(true); }}
                className="bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 text-xs font-medium px-4 py-2 rounded-xl transition-colors shadow-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus size={15}/> Registrar Nova Multa
              </button>
            </div>

            {/* TABELA DE MULTAS */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-semibold">
                      <th className="p-3 pl-5">
                        <div className="flex flex-col gap-1.5">
                          <span>Auto Infração / Data</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={fineColFilters.auto} 
                            onChange={e => setFineColFilters({...fineColFilters, auto: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Veículo</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={fineColFilters.veiculo} 
                            onChange={e => setFineColFilters({...fineColFilters, veiculo: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Infração</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={fineColFilters.infracao} 
                            onChange={e => setFineColFilters({...fineColFilters, infracao: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Motorista Notificado</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={fineColFilters.motorista} 
                            onChange={e => setFineColFilters({...fineColFilters, motorista: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Pontuação CNH</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={fineColFilters.pontuacao} 
                            onChange={e => setFineColFilters({...fineColFilters, pontuacao: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Status</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={fineColFilters.status} 
                            onChange={e => setFineColFilters({...fineColFilters, status: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3">
                        <div className="flex flex-col gap-1.5">
                          <span>Valor</span>
                          <input 
                            type="text" 
                            placeholder="Filtrar..." 
                            value={fineColFilters.valor} 
                            onChange={e => setFineColFilters({...fineColFilters, valor: e.target.value})}
                            className="px-2 py-1 text-[11px] font-normal border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-full"
                          />
                        </div>
                      </th>
                      <th className="p-3 text-right pr-5 align-top pt-3.5">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredMultas.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">Nenhuma multa registrada.</td>
                      </tr>
                    ) : (
                      filteredMultas.map(fin => {
                        const veh = veiculos.find(v => v.id === fin.veiculo_id);
                        const dri = motoristas.find(m => m.id === fin.motorista_id);

                        return (
                          <tr
                            key={fin.id}
                            onDoubleClick={(e) => {
                              const target = e.target as HTMLElement;
                              if (target.closest('button, a, input, select, textarea, label')) return;
                              handleEditFine(fin);
                            }}
                            title="Clique duas vezes para editar esta multa"
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                          >
                            <td className="p-4 pl-5 text-xs text-slate-700 dark:text-slate-300">
                              <span className="font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded-md text-[11px] border border-slate-200 dark:border-slate-700 font-medium block w-fit mb-1 tabular-nums">{fin.auto_infracao || '-'}</span>
                              <span className="tabular-nums text-slate-500 dark:text-slate-400">{fin.data_multa ? fin.data_multa.split('-').reverse().join('/') : '-'}</span>
                            </td>
                            <td className="p-4 text-xs">
                              {veh ? (
                                <div>
                                  <span className="text-slate-900 dark:text-white font-semibold block">{veh.modelo}</span>
                                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">{veh.placa}</span>
                                </div>
                              ) : (
                                <span className="text-rose-600 dark:text-rose-400 font-medium">Não identificado</span>
                              )}
                            </td>
                            <td className="p-4 text-xs text-slate-800 dark:text-slate-200 font-medium max-w-xs truncate" title={fin.infracao}>
                              {fin.infracao}
                            </td>
                            <td className="p-4 text-xs text-slate-600 dark:text-slate-300">
                              {dri ? dri.nome : <span className="text-slate-400">Não identificado</span>}
                            </td>
                            <td className="p-4 text-xs text-center md:text-left">
                              <span className={`px-2 py-0.5 font-medium text-[11px] rounded-md tabular-nums ${Number(fin.pontos) >= 7 ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                                {fin.pontos || 0} pto{Number(fin.pontos) !== 1 ? 's' : ''}
                              </span>
                            </td>
                            <td className="p-4 text-xs">
                              <span className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border inline-block ${
                                fin.status === 'Paga' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-900/50' :
                                fin.status === 'Pendente' ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-900/50' :
                                fin.status === 'Em Recurso' ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-900/50' :
                                'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-900/50'
                              }`}>
                                {fin.status || 'Pendente'}
                              </span>
                            </td>
                            <td className="p-4 text-xs font-semibold text-rose-600 dark:text-rose-400 tabular-nums whitespace-nowrap">
                              R$ {fin.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="p-4 text-right pr-5">
                              <div className="flex gap-1.5 justify-end">
                                <button 
                                  onClick={() => handleEditFine(fin)}
                                  className="px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer font-medium"
                                >
                                  Editar
                                </button>
                                <button 
                                  onClick={() => handleDeleteFine(fin.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                                  title="Excluir multa"
                                >
                                  <Trash2 size={14}/>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* ==================================================================== */}
      {/* MODAL EDIT CLOUD: VEÍCULOS */}
      {/* ==================================================================== */}
      {vehicleModalOpen && createPortal(
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-[999] animate-fadeIn text-slate-900 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-7 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Truck size={20}/>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {editingVehicle ? 'Editar Veículo' : 'Cadastrar Novo Veículo da Frota'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Preencha com exatidão as informações do Renavam, licenciamento e placas.</p>
                </div>
              </div>
              <button 
                onClick={() => setVehicleModalOpen(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18}/>
              </button>
            </div>

            <form onSubmit={handleSaveVehicle} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Marca / Fabricante *</label>
                  <input 
                    type="text" required value={vMarca} onChange={e => setVMarca(e.target.value)}
                    placeholder="Ex: Chevrolet, Volkswagen, Fiat"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Modelo do Veículo *</label>
                  <input 
                    type="text" required value={vModelo} onChange={e => setVModelo(e.target.value)}
                    placeholder="Ex: Spin, Kombi, Ônibus Executivo"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Placa * (Letras e Números)</label>
                  <input 
                    type="text" required value={vPlaca} onChange={e => setVPlaca(e.target.value)}
                    placeholder="PRB4F12"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-semibold uppercase font-mono tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Ano Fabr.</label>
                  <input 
                    type="number" value={vAno} onChange={e => setVAno(Number(e.target.value))}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Cor Predominante</label>
                  <input 
                    type="text" value={vCor} onChange={e => setVCor(e.target.value)}
                    placeholder="Branca, Prata"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Tipo de Utilitário</label>
                  <select 
                    value={vTipo} onChange={e => setVTipo(e.target.value as any)}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                  >
                    <option value="Carro">Carro (Passeio)</option>
                    <option value="Van">Van / Micro-ônibus</option>
                    <option value="Ônibus">Ônibus Grande</option>
                    <option value="Moto">Motos</option>
                    <option value="Utilitário">Utilitário (Picape/L/Furgão)</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Nº RENAVAM</label>
                  <input 
                    type="text" value={vRenavam} onChange={e => setVRenavam(e.target.value)}
                    placeholder="99999999999"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-mono font-medium tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Código Chassi</label>
                  <input 
                    type="text" value={vChassi} onChange={e => setVChassi(e.target.value)}
                    placeholder="9A8B..."
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-mono font-medium tabular-nums transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-amber-700 dark:text-amber-400 font-medium mb-1.5">Vencimento Licenciamento</label>
                  <input 
                    type="date" value={vDataLicenciamento} onChange={e => setVDataLicenciamento(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium text-amber-700 dark:text-amber-300 bg-amber-50/40 dark:bg-amber-950/20 tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-indigo-700 dark:text-indigo-400 font-medium mb-1.5">Vencimento IPVA</label>
                  <input 
                    type="date" value={vDataIpva} onChange={e => setVDataIpva(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50/40 dark:bg-indigo-950/20 tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Status Operacional</label>
                  <select 
                    value={vStatus} onChange={e => setVStatus(e.target.value as any)}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                  >
                    <option value="Disponível">Disponível</option>
                    <option value="Em Uso">Em Uso</option>
                    <option value="Em Manutenção">Em Manutenção</option>
                    <option value="Inativo">Inativo</option>
                  </select>
                </div>
              </div>

              {/* ANEXAR DOCUMENTO DO VEÍCULO */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                <label className="block text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5">
                  <FileText size={14} className="text-blue-600 dark:text-blue-400" /> Anexar CRLV / Documento do Veículo (PDF / Imagem)
                </label>
                
                {vDocumentoAnexo ? (
                  <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-3 rounded-xl border border-blue-200 dark:border-blue-900/60 animate-fadeIn">
                    <div className="flex items-center gap-2.5 truncate flex-1 min-w-0">
                      <div className="p-2 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-lg shrink-0">
                        <FileCheck size={16} />
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate" title={vDocumentoNome}>
                          {vDocumentoNome || 'documento_veiculo.pdf'}
                        </p>
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Arquivo anexado com sucesso</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <button
                        type="button"
                        onClick={() => {
                          const link = document.createElement('a');
                          link.href = vDocumentoAnexo;
                          link.download = vDocumentoNome || 'documento_veiculo.pdf';
                          link.click();
                        }}
                        className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer text-[11px] font-medium"
                        title="Visualizar documento atual"
                      >
                        Baixar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVDocumentoAnexo('');
                          setVDocumentoNome('');
                        }}
                        className="p-1.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 rounded-lg border border-rose-200 dark:border-rose-900/60 transition-colors cursor-pointer flex items-center justify-center"
                        title="Remover anexo"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="relative border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 rounded-xl p-4 text-center cursor-pointer bg-white dark:bg-slate-900 group transition-colors">
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = () => {
                            setVDocumentoAnexo(reader.result as string);
                            setVDocumentoNome(file.name);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="p-2 flex flex-col items-center justify-center gap-1.5">
                      <div className="p-2 bg-slate-100 dark:bg-slate-800 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/50 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 rounded-xl transition-colors">
                        <Plus size={16} />
                      </div>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400">Escolher Documento ou Soltar aqui</span>
                      <span className="text-[11px] text-slate-400">PDF ou imagens de até 5MB</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button 
                  type="button" onClick={() => setVehicleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium transition-colors text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus size={14}/> {editingVehicle ? 'Atualizar Cadastro' : 'Salvar Veículo'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ==================================================================== */}
      {/* MODAL EDIT CLOUD: MOTORISTAS */}
      {/* ==================================================================== */}
      {driverModalOpen && createPortal(
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-[999] animate-fadeIn text-slate-900 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-7 w-full max-w-xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Users size={20}/>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {editingDriver ? 'Editar Motorista' : 'Cadastrar Novo Motorista Habilitado'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Insira a identificação do portador da CNH e verifique os prazos.</p>
                </div>
              </div>
              <button 
                onClick={() => setDriverModalOpen(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18}/>
              </button>
            </div>

            <form onSubmit={handleSaveDriver} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Vincular Membro da Igreja (Opcional)</label>
                <select 
                  value={dMembroId} onChange={e => {
                    const id = e.target.value;
                    setDMembroId(id);
                    const found = db.membros?.find((m: any) => m.id === id);
                    if (found) {
                      setDNome(found.nome);
                      setDTelefone(found.telefone || '');
                      setDEmail(found.email || '');
                    }
                  }}
                  className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                >
                  <option value="">-- Autopreencher escolhendo do cadastro de membros --</option>
                  {(db.membros || []).map((m: any) => (
                    <option key={m.id} value={m.id}>{m.nome}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Nome do Motorista *</label>
                <input 
                  type="text" required value={dNome} onChange={e => setDNome(e.target.value)}
                  placeholder="Nome por extenso"
                  className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Nº Registro CNH *</label>
                  <input 
                    type="text" required value={dCnhNumero} onChange={e => setDCnhNumero(e.target.value)}
                    placeholder="Somente números da CNH"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-mono font-medium tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Categoria CNH</label>
                  <input 
                    type="text" value={dCnhCategoria} onChange={e => setDCnhCategoria(e.target.value.toUpperCase())}
                    placeholder="B, D, AD"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-semibold uppercase text-center transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-rose-600 dark:text-rose-400 font-medium mb-1.5">Vencimento da CNH</label>
                  <input 
                    type="date" value={dCnhVencimento} onChange={e => setDCnhVencimento(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium text-rose-600 dark:text-rose-300 bg-rose-50/40 dark:bg-rose-950/20 tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Status do Habilitado</label>
                  <select 
                    value={dStatus} onChange={e => setDStatus(e.target.value as any)}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                  >
                    <option value="Ativo">Ativo no Cadastro</option>
                    <option value="Suspenso">Suspenso pelo Órgão</option>
                    <option value="Inativo">Inativo</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Telefone</label>
                  <input 
                    type="text" value={dTelefone} onChange={e => setDTelefone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Email Correspondência</label>
                  <input 
                    type="email" value={dEmail} onChange={e => setDEmail(e.target.value)}
                    placeholder="email@servidor.com"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                  />
                </div>
              </div>

              {/* ANEXAR DOCUMENTO DE HABILITAÇÃO / CNH */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                <label className="block text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5">
                  <FileText size={14} className="text-indigo-600 dark:text-indigo-400" /> Anexar Documento de Habilitação / CNH (PDF / Imagem)
                </label>
                
                {dDocumentoAnexo ? (
                  <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-3 rounded-xl border border-indigo-200 dark:border-indigo-900/60 animate-fadeIn">
                    <div className="flex items-center gap-2.5 truncate flex-1 min-w-0">
                      <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg shrink-0">
                        <FileCheck size={16} />
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate" title={dDocumentoNome}>
                          {dDocumentoNome || 'documento_cnh.pdf'}
                        </p>
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Arquivo anexado com sucesso</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <button
                        type="button"
                        onClick={() => {
                          const link = document.createElement('a');
                          link.href = dDocumentoAnexo;
                          link.download = dDocumentoNome || 'documento_cnh.pdf';
                          link.click();
                        }}
                        className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer text-[11px] font-medium"
                        title="Visualizar documento atual"
                      >
                        Baixar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDDocumentoAnexo('');
                          setDDocumentoNome('');
                        }}
                        className="p-1.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 rounded-lg border border-rose-200 dark:border-rose-900/60 transition-colors cursor-pointer flex items-center justify-center"
                        title="Remover anexo"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="relative border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 rounded-xl p-4 text-center cursor-pointer bg-white dark:bg-slate-900 group transition-colors">
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = () => {
                            setDDocumentoAnexo(reader.result as string);
                            setDDocumentoNome(file.name);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="p-2 flex flex-col items-center justify-center gap-1.5">
                      <div className="p-2 bg-slate-100 dark:bg-slate-800 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-950/50 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 rounded-xl transition-colors">
                        <Plus size={16} />
                      </div>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">Escolher Documento ou Soltar aqui</span>
                      <span className="text-[11px] text-slate-400">PDF ou imagens de até 5MB</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button 
                  type="button" onClick={() => setDriverModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium transition-colors text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors text-xs cursor-pointer shadow-xs"
                >
                  {editingDriver ? 'Atualizar' : 'Salvar Motorista'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ==================================================================== */}
      {/* MODAL EDIT CLOUD: GASTOS & DESPESAS */}
      {/* ==================================================================== */}
      {expenseModalOpen && createPortal(
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-[999] animate-fadeIn text-slate-900 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-7 w-full max-w-xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <DollarSign size={20}/>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {editingExpense ? 'Editar Despesa' : 'Lançar Gasto com Veículo'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Organize todos os consumos de combustíveis e ordens de manutenções.</p>
                </div>
              </div>
              <button 
                onClick={() => setExpenseModalOpen(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18}/>
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Veículo *</label>
                  <select 
                    value={eVeiculoId} required onChange={e => setEVeiculoId(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                  >
                    <option value="">-- Selecione o Veículo --</option>
                    {veiculos.map(v => (
                      <option key={v.id} value={v.id}>{v.modelo} ({v.placa})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Tipo de Gasto *</label>
                  <select 
                    value={eTipo} required onChange={e => setETipo(e.target.value as any)}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                  >
                    <option value="Combustível">Combustível (Abastecimento)</option>
                    <option value="Manutenção Preventiva">Manutenção Preventiva</option>
                    <option value="Manutenção Corretiva">Manutenção Corretiva (Conserto)</option>
                    <option value="Seguro">Seguro Mensal/Anual</option>
                    <option value="Lavagem">Lavagem / Limpeza</option>
                    <option value="Estacionamento">Estacionamento / Pedágio</option>
                    <option value="Outros">Outros</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Valor da Despesa (R$) *</label>
                  <input 
                    type="number" step="0.01" required value={eValor} onChange={e => setEValor(e.target.value)}
                    placeholder="0.00"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-semibold text-emerald-600 dark:text-emerald-400 text-sm tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Odômetro Atual (KM)</label>
                  <input 
                    type="number" value={eOdometro} onChange={e => setEOdometro(e.target.value)}
                    placeholder="Ex: 54200"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium font-mono tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Data do Lançamento *</label>
                  <input 
                    type="date" required value={eData} onChange={e => setEData(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium tabular-nums transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Motorista Habilitado no Momento</label>
                <select 
                  value={eMotoristaId} onChange={e => setEMoristaId(e.target.value)}
                  className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                >
                  <option value="">-- Selecione o Motorista se houver --</option>
                  {motoristas.map(m => (
                    <option key={m.id} value={m.id}>{m.nome}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Descrição / Local / Observações</label>
                <textarea 
                  rows={2} value={eDescricao} onChange={e => setEDescricao(e.target.value)}
                  placeholder="Ex: Nota fiscal Nº 4125 - Posto Shell Ipiranga. Abastecimento completo."
                  className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl p-3 outline-none leading-relaxed font-medium text-xs transition-colors"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button 
                  type="button" onClick={() => setExpenseModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium transition-colors text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors text-xs cursor-pointer shadow-xs"
                >
                  Salvar Despesa
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ==================================================================== */}
      {/* MODAL EDIT CLOUD: MULTAS */}
      {/* ==================================================================== */}
      {fineModalOpen && createPortal(
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-[999] animate-fadeIn text-slate-900 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-7 w-full max-w-xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={20}/>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {editingFine ? 'Editar Lançamento de Multa' : 'Registrar Notificação de Multa'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Insira os dados da autuação para posterior controle de pagamentos ou recursos.</p>
                </div>
              </div>
              <button 
                onClick={() => setFineModalOpen(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18}/>
              </button>
            </div>

            <form onSubmit={handleSaveFine} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Veículo *</label>
                  <select 
                    value={fVeiculoId} required onChange={e => setFVeiculoId(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                  >
                    <option value="">-- Selecione o Veículo --</option>
                    {veiculos.map(v => (
                      <option key={v.id} value={v.id}>{v.modelo} ({v.placa})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Motorista Responsável</label>
                  <select 
                    value={fMotoristaId} onChange={e => setFMoristaId(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                  >
                    <option value="">-- Selecione o Condutor --</option>
                    {motoristas.map(m => (
                      <option key={m.id} value={m.id}>{m.nome}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Cód. Auto Infração / Guia</label>
                  <input 
                    type="text" value={fAutoInfracao} onChange={e => setFAutoInfracao(e.target.value)}
                    placeholder="Ex: ACT-001242"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-mono font-medium tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Data da Infração *</label>
                  <input 
                    type="date" required value={fDataMulta} onChange={e => setFDataMulta(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-rose-600 dark:text-rose-400 font-medium mb-1.5">Vencimento da Guia</label>
                  <input 
                    type="date" value={fDataVencimento} onChange={e => setFDataVencimento(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium text-rose-600 dark:text-rose-300 tabular-nums transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Artigo / Descrição da Infração *</label>
                <input 
                  type="text" required value={fInfracao} onChange={e => setFInfracao(e.target.value)}
                  placeholder="Ex: Art. 218 - Transitar em velocidade superior à máxima permitida em até 20%"
                  className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium text-xs transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Pontos CNH</label>
                  <input 
                    type="number" value={fPontos} onChange={e => setFPontos(e.target.value)}
                    placeholder="3, 4, 5, 7"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Valor da Infração (R$) *</label>
                  <input 
                    type="number" step="0.01" required value={fValor} onChange={e => setFValor(e.target.value)}
                    placeholder="0.00"
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-semibold text-rose-600 dark:text-rose-400 tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1.5">Status do Pagamento</label>
                  <select 
                    value={fStatus} onChange={e => setFStatus(e.target.value as any)}
                    className="w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 outline-none font-medium transition-colors"
                  >
                    <option value="Pendente">Pendente de Pagamento</option>
                    <option value="Paga">Quitada (Paga)</option>
                    <option value="Em Recurso">Em Recurso</option>
                    <option value="Vencida">Vencida</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button 
                  type="button" onClick={() => setFineModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium transition-colors text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors text-xs cursor-pointer shadow-xs"
                >
                  Salvar Registro
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ==================================================================== */}
      {/* MODAL: HISTÓRICO DE MANUTENÇÃO DO VEÍCULO */}
      {/* ==================================================================== */}
      {maintenanceModalOpen && selectedVehicleForMaintenance && createPortal(
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-[999] animate-fadeIn text-slate-900 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-7 w-full max-w-4xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Sliders size={20}/>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Histórico de Manutenções</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    Veículo: <strong className="text-slate-800 dark:text-slate-200">{selectedVehicleForMaintenance.modelo}</strong> · Placa: <strong className="text-slate-800 dark:text-slate-200 font-mono">{selectedVehicleForMaintenance.placa}</strong> · {selectedVehicleForMaintenance.marca} ({selectedVehicleForMaintenance.ano})
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setMaintenanceModalOpen(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18}/>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* COLUNA ESQUERDA: REGISTRAR */}
              <div className="lg:col-span-12 xl:col-span-5 bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-700/70 space-y-4">
                <h4 className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">Registrar Nova Manutenção</h4>
                <form onSubmit={handleSaveMaintenance} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1">Data do Serviço *</label>
                    <input 
                      type="date" required value={mDate} onChange={e => setMDate(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-xl px-3 py-2 outline-none font-medium tabular-nums transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1">Tipo de Manutenção *</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setMType('Manutenção Preventiva')}
                        className={`py-2 rounded-xl border text-center font-medium transition-colors cursor-pointer ${
                          mType === 'Manutenção Preventiva' 
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' 
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        Preventiva
                      </button>
                      <button
                        type="button"
                        onClick={() => setMType('Manutenção Corretiva')}
                        className={`py-2 rounded-xl border text-center font-medium transition-colors cursor-pointer ${
                          mType === 'Manutenção Corretiva' 
                            ? 'bg-amber-600 text-white border-amber-600 shadow-xs' 
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        Corretiva
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1">Custo / Valor (R$) *</label>
                      <input 
                        type="number" step="0.01" required placeholder="0,00" value={mValue} onChange={e => setMValue(e.target.value)}
                        className="w-full border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 rounded-xl px-3 py-2 outline-none font-medium tabular-nums transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1">Odômetro (KM)</label>
                      <input 
                        type="number" placeholder="Ex: 85000" value={mOdometer} onChange={e => setMOdometer(e.target.value)}
                        className="w-full border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 rounded-xl px-3 py-2 outline-none font-medium font-mono tabular-nums transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1">Descrição do Serviço realizado *</label>
                    <textarea 
                      required rows={3} placeholder="Ex: Troca de pastilhas de freio traseiras, óleo do motor e filtros." value={mDescription} onChange={e => setMDescription(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 rounded-xl px-3 py-2 outline-none font-medium transition-colors"
                    />
                  </div>

                  <button 
                    type="submit"
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-xs transition-colors shadow-xs cursor-pointer mt-1"
                  >
                    Registrar Manutenção
                  </button>
                </form>
              </div>

              {/* COLUNA DIREITA: HISTÓRICO / LINHA DO TEMPO */}
              <div className="lg:col-span-12 xl:col-span-7 space-y-4">
                <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-400">Histórico de Lançamentos Registrados</h4>
                
                <div className="max-h-[460px] overflow-y-auto pr-1 space-y-3 custom-scrollbar">
                  {despesas.filter(d => d.veiculo_id === selectedVehicleForMaintenance.id && (d.tipo === 'Manutenção Preventiva' || d.tipo === 'Manutenção Corretiva')).length === 0 ? (
                    <div className="text-center py-12 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-4">
                      <p className="text-xs font-medium">Nenhum registro de manutenção encontrado para este veículo.</p>
                      <p className="text-[11px] mt-1 opacity-80">Preencha o formulário ao lado para realizar o primeiro lançamento.</p>
                    </div>
                  ) : (
                    [...despesas.filter(d => d.veiculo_id === selectedVehicleForMaintenance.id && (d.tipo === 'Manutenção Preventiva' || d.tipo === 'Manutenção Corretiva'))]
                      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
                      .map(log => (
                        <div key={log.id} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors space-y-2.5 relative group">
                          <div className="flex justify-between items-start gap-2">
                            <div className="space-y-1 flex-1">
                              <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                                log.tipo === 'Manutenção Preventiva'
                                  ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-900/50'
                                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-900/50'
                              }`}>
                                {log.tipo}
                              </span>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                                <Calendar size={12} /> {log.data ? log.data.split('-').reverse().join('/') : '-'}
                                {log.odometro ? (
                                  <>
                                    <span>·</span>
                                    <span>Odômetro: {log.odometro.toLocaleString('pt-BR')} KM</span>
                                  </>
                                ) : null}
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5">
                              <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                                R$ {log.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </span>
                              <button
                                onClick={() => handleDeleteExpense(log.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors opacity-100 md:opacity-0 group-hover:opacity-100 cursor-pointer shrink-0"
                                title="Excluir este lançamento"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
                            {log.descricao || 'Sem descrição cadastrada.'}
                          </p>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
              <button 
                type="button" onClick={() => setMaintenanceModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium transition-colors text-xs cursor-pointer"
              >
                Fechar Painel
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ==================================================================== */}
      {/* MODAL: FILTRAR E GERAR RELATÓRIO DE MANUTENÇÕES */}
      {/* ==================================================================== */}
      {maintenanceReportModalOpen && createPortal(
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-[999] animate-fadeIn text-slate-900 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-7 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                  <PrinterIcon size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Relatório de Manutenções</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Configure os filtros para consolidar o histórico por veículo no padrão de impressão do sistema.
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setMaintenanceReportModalOpen(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18}/>
              </button>
            </div>

            <div className="space-y-4">
              {/* FILTRO 1: PERÍODO */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Período Selecionado</label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">Data Inicial</span>
                    <input 
                      type="date"
                      value={mReportStartDate}
                      onChange={e => setMReportStartDate(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-700 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white rounded-xl px-3 py-2 outline-none font-medium text-xs tabular-nums transition-colors"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">Data Final</span>
                    <input 
                      type="date"
                      value={mReportEndDate}
                      onChange={e => setMReportEndDate(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-700 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white rounded-xl px-3 py-2 outline-none font-medium text-xs tabular-nums transition-colors"
                    />
                  </div>
                </div>
              </div>

              {/* FILTRO 2: TIPO DE SERVIÇO */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Tipo de Serviço de Manutenção</label>
                <select
                  value={mReportServiceType}
                  onChange={e => setMReportServiceType(e.target.value)}
                  className="w-full border border-slate-200 dark:border-slate-700 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 bg-slate-50 dark:bg-slate-800/80 rounded-xl px-3 py-2.5 outline-none font-medium text-xs text-slate-800 dark:text-slate-100 transition-colors"
                >
                  <option value="todos">Todos os Serviços (Preventiva e Corretiva)</option>
                  <option value="Manutenção Preventiva">Apenas Manutenção Preventiva</option>
                  <option value="Manutenção Corretiva">Apenas Manutenção Corretiva</option>
                </select>
              </div>

              {/* FILTRO 3: CUSTO TOTAL ACUMULADO */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Custo Total Mínimo Filtrado (R$)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs text-slate-400 font-medium">R$</span>
                  <input 
                    type="number"
                    step="0.01"
                    placeholder="Ex: 500,00 (vazio ou 0 para todos)"
                    value={mReportMinCost}
                    onChange={e => setMReportMinCost(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 rounded-xl pl-9 pr-3 py-2 outline-none font-semibold text-xs tabular-nums transition-colors"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Ignora veículos cujo total acumulado de manutenções no período seja inferior a este valor.</p>
              </div>
            </div>

            <div className="flex gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button 
                type="button" 
                onClick={() => setMaintenanceReportModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors text-xs cursor-pointer text-slate-600 dark:text-slate-300 text-center"
              >
                Cancelar
              </button>
              <button 
                type="button" 
                onClick={handlePrintMaintenanceReport}
                className="flex-1 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-medium text-xs transition-colors shadow-xs cursor-pointer text-center"
              >
                Gerar Relatório
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
};

export default ModuleFrotas;
