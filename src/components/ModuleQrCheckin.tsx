import React, { useState, useContext, useMemo, useRef, useEffect } from 'react';
import { 
  QrCode, Camera, CheckCircle2, AlertCircle, RefreshCw, 
  Baby, GraduationCap, Users, Search, Download, Printer, 
  Sparkles, Check, X, Shield, ArrowRight
} from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';

export const ModuleQrCheckin: React.FC = () => {
  const { db, setDbState, addToast, user } = useContext(ChurchContext);
  const [activeMode, setActiveMode] = useState<'scan' | 'gerar_ebd' | 'gerar_kids'>('scan');
  const [targetContext, setTargetContext] = useState<'ebd' | 'kids'>('ebd');
  const [manualCodeInput, setManualCodeInput] = useState('');
  const [lastChecked, setLastChecked] = useState<any>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [searchMember, setSearchMember] = useState('');

  const membros = useMemo(() => db.membros || [], [db.membros]);
  const kids = useMemo(() => db.kids_criancas || [], [db.kids_criancas]);
  const turmasEbd = useMemo(() => db.ebd?.turmas || [], [db.ebd?.turmas]);

  // Processa o Check-in com som e confirmação
  const handleProcessCode = (codeStr: string) => {
    if (!codeStr.trim()) return;
    const cleanCode = codeStr.trim().toUpperCase();

    // Verifica se é EBD ou Kids
    if (targetContext === 'ebd') {
      const membro = membros.find((m: any) => 
        (m.id && m.id.toUpperCase() === cleanCode) || 
        (m.cpf && m.cpf.replace(/\D/g, '') === cleanCode.replace(/\D/g, '')) ||
        (m.matricula && m.matricula.toUpperCase() === cleanCode)
      );

      if (membro) {
        const today = new Date().toISOString().split('T')[0];
        const presencasAtuais = db.ebd?.presencas || [];
        
        // Registra presença
        const novaPresenca = {
          id: `ebd_pres_${Date.now()}`,
          membro_id: membro.id,
          membro_nome: membro.nome,
          data: today,
          presente: true,
          origem: 'QR Code Express',
          hora: new Date().toLocaleTimeString('pt-BR')
        };

        const updated = [...presencasAtuais.filter((p: any) => !(p.membro_id === membro.id && p.data === today)), novaPresenca];
        setDbState((prev: any) => ({
          ...prev,
          ebd: {
            ...(prev.ebd || {}),
            presencas: updated
          }
        }));

        setLastChecked({
          tipo: 'membro',
          nome: membro.nome,
          detalhe: membro.cargo || membro.funcao || 'Membro EBD',
          foto: membro.foto,
          hora: new Date().toLocaleTimeString('pt-BR')
        });

        addToast(`Presença confirmada: ${membro.nome}!`, 'success');
        setManualCodeInput('');
      } else {
        addToast('Membro / Aluno não localizado com este código!', 'error');
      }
    } else {
      // Salinha Kids
      const kid = kids.find((k: any) => 
        (k.id && k.id.toUpperCase() === cleanCode) ||
        (k.nome && k.nome.toUpperCase().includes(cleanCode))
      );

      if (kid) {
        const today = new Date().toISOString().split('T')[0];
        const presencasKids = db.kids_presencas || [];

        const novaPresencaKid = {
          id: `kids_pres_${Date.now()}`,
          crianca_id: kid.id,
          crianca_nome: kid.nome,
          data: today,
          status: 'presente',
          checkin_hora: new Date().toLocaleTimeString('pt-BR'),
          responsavel: kid.responsavel_nome || 'Responsável'
        };

        const updated = [...presencasKids.filter((p: any) => !(p.crianca_id === kid.id && p.data === today)), novaPresencaKid];
        setDbState((prev: any) => ({
          ...prev,
          kids_presencas: updated
        }));

        setLastChecked({
          tipo: 'crianca',
          nome: kid.nome,
          detalhe: `Responsável: ${kid.responsavel_nome || 'Pais'} (${kid.responsavel_telefone || 'Sem tel'})`,
          foto: kid.foto,
          hora: new Date().toLocaleTimeString('pt-BR')
        });

        addToast(`Check-in confirmado: ${kid.nome}!`, 'success');
        setManualCodeInput('');
      } else {
        addToast('Criança não localizada com este código!', 'error');
      }
    }
  };

  // Liga/Desliga Câmera
  const toggleCamera = async () => {
    if (isCameraActive) {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
      setIsCameraActive(false);
    } else {
      try {
        let stream: MediaStream | null = null;
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        } catch (firstErr) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
        }
        if (videoRef.current && stream) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        setIsCameraActive(true);
      } catch (e: any) {
        console.warn('Dispositivo de câmera não disponível:', e?.message || e);
        addToast('Câmera não encontrada ou indisponível neste dispositivo.', 'warning');
      }
    }
  };

  useEffect(() => {
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="p-1 sm:p-2 max-w-6xl mx-auto space-y-5 animate-entrance text-slate-900 dark:text-slate-100">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center shrink-0">
            <QrCode size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Terminal QR Code &amp; Chamada Express</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Bipagem rápida de presenças para Escola Bíblica Dominical e Salinha Kids.</p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="bg-slate-100/90 dark:bg-slate-800/80 p-1.5 rounded-2xl flex items-center gap-1.5 border border-slate-200/80 dark:border-slate-700/80 overflow-x-auto custom-scrollbar">
          <button
            onClick={() => setActiveMode('scan')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeMode === 'scan'
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
            }`}
          >
            Terminal Leitor
          </button>
          <button
            onClick={() => setActiveMode('gerar_ebd')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeMode === 'gerar_ebd'
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
            }`}
          >
            Cartões EBD
          </button>
          <button
            onClick={() => setActiveMode('gerar_kids')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeMode === 'gerar_kids'
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
            }`}
          >
            Crachás Kids
          </button>
        </div>
      </div>

      {activeMode === 'scan' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Scanner & Manual Input */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
              {/* Context Selector: EBD vs Kids */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={() => setTargetContext('ebd')}
                  className={`py-3 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    targetContext === 'ebd'
                      ? 'bg-indigo-50/70 dark:bg-indigo-500/15 border-indigo-500 dark:border-indigo-500/60 text-indigo-700 dark:text-indigo-300 shadow-xs'
                      : 'bg-slate-50/80 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <GraduationCap size={16} />
                  Chamada EBD (Geral)
                </button>
                <button
                  onClick={() => setTargetContext('kids')}
                  className={`py-3 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    targetContext === 'kids'
                      ? 'bg-rose-50/70 dark:bg-rose-500/15 border-rose-500 dark:border-rose-500/60 text-rose-700 dark:text-rose-300 shadow-xs'
                      : 'bg-slate-50/80 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Baby size={16} />
                  Check-in Salinha Kids
                </button>
              </div>

              {/* Camera Area */}
              <div className="relative aspect-video rounded-2xl bg-slate-950 flex flex-col items-center justify-center overflow-hidden border border-slate-800">
                <video ref={videoRef} className={`w-full h-full object-cover ${isCameraActive ? 'block' : 'hidden'}`} playsInline muted />
                {!isCameraActive && (
                  <div className="text-center p-6 text-slate-400 space-y-2.5">
                    <Camera size={36} className="mx-auto text-slate-500" />
                    <p className="text-xs font-semibold text-slate-300">Câmera em espera</p>
                    <p className="text-[11px] text-slate-500 max-w-xs">Aponte a câmera para o QR Code da carteirinha ou digite o código/CPF abaixo.</p>
                  </div>
                )}
                {/* Aiming frame overlay */}
                {isCameraActive && (
                  <div className="absolute inset-0 border-2 border-indigo-400/70 m-12 rounded-xl pointer-events-none" />
                )}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={toggleCamera}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    isCameraActive 
                      ? 'bg-rose-600 hover:bg-rose-700 text-white' 
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                  }`}
                >
                  <Camera size={15} />
                  {isCameraActive ? 'Desativar Câmera' : 'Ativar Câmera Scanner'}
                </button>
              </div>

              {/* Manual Barcode / Code input */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-2">
                  Digitação Manual de Código / CPF / ID:
                </label>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleProcessCode(manualCodeInput);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    placeholder="Bipe com leitor USB ou digite aqui..."
                    value={manualCodeInput}
                    onChange={(e) => setManualCodeInput(e.target.value)}
                    className="flex-1 px-4 py-2.5 text-xs font-mono rounded-xl bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <CheckCircle2 size={15} />
                    Confirmar
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Result Confirmation Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 h-full flex flex-col">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-500" />
                Última Presença Confirmada
              </h3>

              {lastChecked ? (
                <div className="p-5 rounded-xl bg-emerald-50/60 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/30 space-y-4 text-center flex-1 flex flex-col items-center justify-center">
                  <div className="w-20 h-20 mx-auto rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold text-2xl shadow-xs overflow-hidden">
                    {lastChecked.foto ? (
                      <img src={lastChecked.foto} alt={lastChecked.nome} className="w-full h-full object-cover" />
                    ) : (
                      lastChecked.nome.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">{lastChecked.nome}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{lastChecked.detalhe}</p>
                    <span className="inline-block mt-3 px-3 py-1 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30 font-semibold text-[11px] rounded-lg tabular-nums">
                      Presença Registrada às {lastChecked.hora}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="py-14 px-4 text-center text-slate-400 dark:text-slate-500 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 space-y-2 flex-1 flex flex-col items-center justify-center">
                  <QrCode size={36} className="mx-auto opacity-40" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Nenhuma chamada realizada nesta sessão</p>
                  <p className="text-[11px]">Aguardando leitura do leitor ou câmera...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Generator Modes for EBD / Kids */}
      {(activeMode === 'gerar_ebd' || activeMode === 'gerar_kids') && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {activeMode === 'gerar_ebd' ? 'Cartões Rápidos de Chamada - EBD' : 'Crachás de Identificação - Salinha Kids'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Impressão em lote com QR Code individual para chamada instantânea.</p>
            </div>
            <button
              onClick={() => window.print()}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-colors shrink-0"
            >
              <Printer size={15} />
              Imprimir Cartões
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pt-1">
            {(activeMode === 'gerar_ebd' ? membros : kids).slice(0, 12).map((item: any) => (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-center space-y-3 flex flex-col items-center justify-between"
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate w-full">{item.nome}</div>
                <div className="w-28 h-28 bg-white p-2 rounded-xl border border-slate-200 flex items-center justify-center">
                  {/* SVG Mock QR Code with actual ID encoded */}
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(item.id || item.cpf || item.nome)}`}
                    alt="QR Code"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">ID: {item.id ? item.id.substring(0, 8) : 'GIPP'}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ModuleQrCheckin;

