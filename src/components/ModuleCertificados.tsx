import React, { useState, useContext, useMemo, useEffect } from 'react';
import { 
  Award, Droplets, Baby, Heart, Book, Megaphone, GraduationCap, 
  Printer, Edit, Search, CheckCircle, Copy, ExternalLink, ShieldCheck, 
  Calendar, User, Plus, Filter, RefreshCw, QrCode, FileText, Stamp,
  Clock, Hash, Sparkles, AlertCircle, Gift, LayoutTemplate
} from 'lucide-react';
import { collection, doc, addDoc, setDoc } from 'firebase/firestore';

import {
  ChurchContext, Button, FormInput, FormSelect,
  getTodayDate, formatDateLocal, copyToClipboard
} from '../App';
import { SeloOficialGipp } from './print/SeloOficialGipp';
import { BODAS_CATALOGO, getBodaInfoByYears } from '../data/bodasData';
import {
  CertificateLayoutSelectorBar,
  CertificateLayoutsGallery,
} from './CertificateLayoutPicker';
import {
  CertificateLayoutId,
  canManageCertificateLayouts,
  getChurchCertificateConfig,
  getCertificateLayoutMeta,
  resolveCertificateLayoutId,
  saveChurchCertificateConfig,
} from '../utils/certificateLayouts';

export const ModuleCertificados = () => {
    const { db, user, setDbState, setPrintMode, setPrintData, setPreviewOpen, dbFirestore, appId, addToast, logAction } = useContext(ChurchContext); 
    const canEditLayouts = useMemo(() => canManageCertificateLayouts(user), [user]);
    const [selectedType, setSelectedType] = useState<string | null>('cert_batismo');
    const [viewTab, setViewTab] = useState<'emitir' | 'modelos' | 'historico'>('emitir');
    const [searchTerm, setSearchTerm] = useState('');
    const [incluirSeloOficial, setIncluirSeloOficial] = useState<boolean>(true);
    const certConfig = useMemo(() => getChurchCertificateConfig(db.igreja), [db.igreja]);
    const [selectedLayout, setSelectedLayout] = useState<CertificateLayoutId>(() =>
        resolveCertificateLayoutId(db.igreja, 'cert_batismo')
    );
    const [isSavingLayoutDefault, setIsSavingLayoutDefault] = useState(false);

    useEffect(() => {
        if (!canEditLayouts && viewTab === 'modelos') {
            setViewTab('emitir');
        }
    }, [canEditLayouts, viewTab]);

    useEffect(() => {
        if (selectedType) {
            setSelectedLayout(resolveCertificateLayoutId(db.igreja, selectedType));
        }
    }, [selectedType, db.igreja]);
    
    // Estado consolidado para os dados do certificado
    const [certData, setCertData] = useState({
        membro_id: '',
        nome_titular: '',
        data_evento: getTodayDate(),
        pastor_oficiante: db.igreja?.pastor || '',
        cargo: 'Obreiro(a)',
        nome_crianca: '', nome_pai: '', nome_mae: '', data_nasc: '',
        nome_noivo: '', nome_noiva: '',
        curso: 'Teologia Básica', carga_horaria: '',
        evento: 'Congresso Anual', tema_evento: '',
        turma_id: '', turma_nome: '', professor: '', trimestre: '4º Trimestre / ' + new Date().getFullYear(),
        livro: '', folha: '', termo: '',
        data_casamento: '',
        anos_casamento: '',
        bodas_nome: '',
        versiculo_boda: '',
        versiculo_ref_boda: '',
        mensagem_homenagem: '',
        coordenador_familia: 'Ministério da Família'
    });

    const certTypes = [
        { id: 'cert_batismo', label: 'Batismo nas Águas', icon: Droplets, color: 'blue', desc: 'Certificação de descida às águas por imersão.' }, 
        { id: 'cert_consagracao', label: 'Consagração Ministerial', icon: Award, color: 'rose', desc: 'Ordenação ao ministério pastoral, presbiteral ou diaconal.' }, 
        { id: 'cert_crianca', label: 'Apresent. de Criança', icon: Baby, color: 'amber', desc: 'Ato de consagração e dedicação infantil ao Senhor.' }, 
        { id: 'cert_casamento', label: 'Casamento Religioso', icon: Heart, color: 'pink', desc: 'Enlace matrimonial eclesiástico com bênção sacerdotal.' }, 
        { id: 'cert_aniversario_casamento', label: 'Aniversário de Casamento', icon: Gift, color: 'amber', desc: 'Homenagem de bodas e renovação de aliança conjugal.' },
        { id: 'cert_curso', label: 'Conclusão de Curso / Teologia', icon: Book, color: 'indigo', desc: 'Diplomas teológicos e seminários de capacitação.' },
        { id: 'cert_evento', label: 'Participação em Evento', icon: Megaphone, color: 'emerald', desc: 'Certificação de congressos, retiros e conferências.' },
        { id: 'cert_ebd', label: 'Escola Bíblica Dominical', icon: GraduationCap, color: 'purple', desc: 'Aprovação e frequência nas turmas da EBD.' }
    ];

    const generateDocHash = (type: string, name: string) => {
        const prefix = type.replace('cert_', '').toUpperCase().slice(0, 3);
        const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
        const year = new Date().getFullYear();
        return `GIPP-${prefix}-${randomHex}-${year}`;
    };

    const formatDataExtenso = (dateStr?: string) => {
        if (!dateStr) return new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
        try {
            const parts = dateStr.split('-');
            if (parts.length === 3) {
                const date = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
                return date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
            }
            return new Date(dateStr).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
        } catch {
            return new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
        }
    };

    // Manipulador unificado ao selecionar membro
    const handleMemberSelect = (selectedId: any) => {
        const cleanId = String(selectedId || '').trim();
        const found = (db.membros || []).find((m: any) => String(m.id).trim() === cleanId);
        
        setCertData(prev => ({
            ...prev,
            membro_id: cleanId,
            nome_titular: found?.nome || prev.nome_titular,
            cargo: found?.cargo || prev.cargo,
            nome_pai: found?.pai || prev.nome_pai,
            nome_mae: found?.mae || prev.nome_mae
        }));
    };

    // Opções de cursos combinando cadastros do sistema e opções clássicas
    const cursosDisponiveis = useMemo(() => {
        const defaults = [
            'Teologia Básica', 
            'Teologia Média', 
            'Bacharel em Teologia', 
            'Curso de Discipulado', 
            'Escola de Líderes', 
            'Capacitação Ministerial',
            'Formação de Diáconos e Cooperadores',
            'Pregação Bíblica & Homilética'
        ];
        const cadastrados = (db.cursos || []).map((c: any) => c.titulo || c.nome).filter(Boolean);
        return Array.from(new Set([...defaults, ...cadastrados]));
    }, [db.cursos]);

    // Casais cadastrados (Núcleos Familiares + Rol de Membros com data_casamento/cônjuge)
    const casaisCadastrados = useMemo(() => {
        const list: { id: string; label: string; esposo: string; esposa: string; dataCasamento: string }[] = [];
        const seen = new Set<string>();

        const splitCouple = (raw: string) => {
            const parts = raw.split(/\s*(?:&| e )\s*/i).map(s => s.trim()).filter(Boolean);
            return { esposo: parts[0] || raw.trim(), esposa: parts[1] || '' };
        };

        try {
            const rawFam = localStorage.getItem('mf_familias');
            if (rawFam) {
                const fams = JSON.parse(rawFam);
                if (Array.isArray(fams)) {
                    fams.forEach((f: any) => {
                        if (!f?.dataCasamento && !f?.nomeCasal) return;
                        const coupleName = (f.nomeCasal || f.nome || '').trim();
                        if (!coupleName) return;
                        const { esposo, esposa } = splitCouple(coupleName);
                        const key = `${esposo.toLowerCase()}|${esposa.toLowerCase()}`;
                        if (seen.has(key)) return;
                        seen.add(key);
                        list.push({
                            id: `fam_${f.id}`,
                            label: `${coupleName}${f.dataCasamento ? ` (${f.dataCasamento.split('-').reverse().join('/')})` : ''}`,
                            esposo,
                            esposa,
                            dataCasamento: f.dataCasamento || '',
                        });
                    });
                }
            }
        } catch {
            // Ignora falha de leitura local
        }

        (db.membros || []).forEach((m: any) => {
            if (!m?.data_casamento && !m?.conjuge) return;
            const esposo = String(m.nome || '').trim();
            const esposa = String(m.conjuge || m.conjuge_nome || '').trim();
            if (!esposo) return;
            const key = [esposo.toLowerCase(), esposa.toLowerCase()].sort().join('|');
            if (seen.has(key)) return;
            seen.add(key);
            const display = esposa ? `${esposo} & ${esposa}` : esposo;
            list.push({
                id: `mem_${m.id}`,
                label: `${display}${m.data_casamento ? ` (${String(m.data_casamento).split('T')[0].split('-').reverse().join('/')})` : ''}`,
                esposo,
                esposa,
                dataCasamento: m.data_casamento ? String(m.data_casamento).split('T')[0] : '',
            });
        });

        return list;
    }, [db.membros]);

    const applyWeddingYearsAndBoda = (anosVal: number) => {
        const cleanAnos = Math.max(0, Math.floor(anosVal));
        const info = getBodaInfoByYears(cleanAnos);
        setCertData(prev => ({
            ...prev,
            anos_casamento: String(cleanAnos),
            bodas_nome: info.nome,
            versiculo_boda: info.versiculoTexto,
            versiculo_ref_boda: info.versiculoReferencia,
        }));
    };

    const handleWeddingDateChange = (dateIso: string) => {
        if (!dateIso) {
            setCertData(prev => ({ ...prev, data_casamento: '' }));
            return;
        }
        const wedYear = parseInt(dateIso.split('-')[0], 10);
        const refYear = parseInt((certData.data_evento || getTodayDate()).split('-')[0], 10) || new Date().getFullYear();
        if (!Number.isNaN(wedYear) && wedYear >= 1900) {
            const anos = Math.max(0, refYear - wedYear);
            const info = getBodaInfoByYears(anos);
            setCertData(prev => ({
                ...prev,
                data_casamento: dateIso,
                anos_casamento: String(anos),
                bodas_nome: info.nome,
                versiculo_boda: info.versiculoTexto,
                versiculo_ref_boda: info.versiculoReferencia,
            }));
        } else {
            setCertData(prev => ({ ...prev, data_casamento: dateIso }));
        }
    };

    const handleSelectCoupleForAnniversary = (coupleId: string) => {
        if (!coupleId) return;
        const found = casaisCadastrados.find(c => c.id === coupleId);
        if (!found) return;
        const wedYear = found.dataCasamento ? parseInt(found.dataCasamento.split('-')[0], 10) : NaN;
        const refYear = parseInt((certData.data_evento || getTodayDate()).split('-')[0], 10) || new Date().getFullYear();
        const anos = !Number.isNaN(wedYear) && wedYear >= 1900 ? Math.max(0, refYear - wedYear) : null;
        const info = anos !== null ? getBodaInfoByYears(anos) : null;
        setCertData(prev => ({
            ...prev,
            nome_noivo: found.esposo,
            nome_noiva: found.esposa,
            data_casamento: found.dataCasamento || prev.data_casamento,
            anos_casamento: anos !== null ? String(anos) : prev.anos_casamento,
            bodas_nome: info ? info.nome : prev.bodas_nome,
            versiculo_boda: info ? info.versiculoTexto : prev.versiculo_boda,
            versiculo_ref_boda: info ? info.versiculoReferencia : prev.versiculo_ref_boda,
        }));
    };

    const handlePrint = async () => { 
        if (!selectedType) return;
        
        const cleanId = String(certData.membro_id || '').trim();
        let membroInfo = null;
        if (cleanId) {
            membroInfo = (db.membros || []).find((m: any) => String(m.id).trim() === cleanId);
        }

        // Nome titular com prioridade estrita (para casamento/aniversário de casamento, compõe o nome do casal)
        const coupleDisplayName =
            certData.nome_noivo?.trim() && certData.nome_noiva?.trim()
                ? `${certData.nome_noivo.trim()} & ${certData.nome_noiva.trim()}`
                : certData.nome_noivo?.trim() || certData.nome_noiva?.trim() || '';

        const titularNome =
            selectedType === 'cert_casamento' || selectedType === 'cert_aniversario_casamento'
                ? coupleDisplayName || certData.nome_titular?.trim() || 'Casal Homenageado'
                : certData.nome_titular?.trim() ||
                  membroInfo?.nome ||
                  certData.nome_crianca?.trim() ||
                  certData.nome_noivo?.trim() ||
                  'Titular Homenageado';

        let turmaInfo = null;
        let professoresNomes = certData.professor?.trim() || 'Superintendência EBD';
        if (certData.turma_id && db.ebd?.turmas) {
            turmaInfo = db.ebd.turmas.find((t: any) => String(t.id).trim() === String(certData.turma_id).trim());
            if (turmaInfo && !certData.professor?.trim()) {
                const docents = [turmaInfo.prof1_id, turmaInfo.prof2_id, turmaInfo.prof3_id]
                    .map((id: string) => (db.membros || []).find((m: any) => String(m.id).trim() === String(id).trim())?.nome)
                    .filter(Boolean);
                if (docents.length > 0) {
                    professoresNomes = docents.join(', ');
                }
            }
        }

        const docHash = generateDocHash(selectedType, titularNome);
        const dataExtenso = formatDataExtenso(certData.data_evento);

        const effectiveMembro = { 
            ...(membroInfo || {}), 
            id: cleanId || ('CERT-' + Math.random().toString(36).substring(2, 7).toUpperCase()),
            nome: titularNome 
        };

        const parsedAnos = certData.anos_casamento !== '' ? Math.max(0, parseInt(certData.anos_casamento, 10) || 0) : null;
        const resolvedBoda = parsedAnos !== null ? getBodaInfoByYears(parsedAnos) : null;

        // Preparar os dados exatos para injetar no modelo
        const finalData = { 
            igreja: {
                ...(db.igreja || {}),
                pastor: certData.pastor_oficiante?.trim() || db.igreja?.pastor || 'Pastor Presidente'
            }, 
            membro: effectiveMembro, 
            incluirSelo: incluirSeloOficial,
            layoutId: selectedLayout,
            moduleKey: selectedType,
            extra: {
                titular: titularNome,
                cargo: certData.cargo || 'Obreiro(a)',
                data_evento: certData.data_evento || getTodayDate(),
                data_extenso: dataExtenso,
                nome_crianca: certData.nome_crianca?.trim() || titularNome,
                nome_pai: certData.nome_pai?.trim() || '',
                nome_mae: certData.nome_mae?.trim() || '',
                data_nasc: certData.data_nasc || '',
                nome_noivo: certData.nome_noivo?.trim() || titularNome,
                nome_noiva: certData.nome_noiva?.trim() || '',
                data_casamento: certData.data_casamento || '',
                anos_casamento: parsedAnos !== null ? String(parsedAnos) : '',
                bodas_nome: certData.bodas_nome?.trim() || resolvedBoda?.nome || '',
                versiculo_boda: certData.versiculo_boda?.trim() || resolvedBoda?.versiculoTexto || '',
                versiculo_ref_boda: certData.versiculo_ref_boda?.trim() || resolvedBoda?.versiculoReferencia || '',
                mensagem_homenagem: certData.mensagem_homenagem?.trim() || '',
                coordenador_familia: certData.coordenador_familia?.trim() || 'Ministério da Família',
                curso: certData.curso || 'Teologia Básica',
                nome_curso: certData.curso || 'Teologia Básica',
                carga_horaria: certData.carga_horaria?.trim() || '',
                evento: certData.evento?.trim() || 'Congresso Anual',
                tema: certData.tema_evento?.trim() || '',
                turma: turmaInfo ? turmaInfo.nome : (certData.turma_nome?.trim() || 'Classe Dominical'),
                professor: professoresNomes,
                trimestre: certData.trimestre?.trim() || '',
                livro: certData.livro?.trim() || '',
                folha: certData.folha?.trim() || '',
                termo: certData.termo?.trim() || '',
                pastor: certData.pastor_oficiante?.trim() || db.igreja?.pastor || 'Pastor Presidente',
                docHash: docHash,
                layoutId: selectedLayout,
                moduleKey: selectedType
            } 
        }; 

        // Salvar registro de emissão no Firestore para consulta e autenticidade
        try {
            const rawCertDoc = {
                tipo: selectedType || 'cert_geral',
                layoutId: selectedLayout,
                docHash: docHash || '',
                titular: titularNome || 'Titular',
                membro_id: cleanId || '',
                data_emissao: certData.data_evento || new Date().toISOString(),
                detalhes: {
                    layoutId: selectedLayout,
                    cargo: certData.cargo || '',
                    nome_crianca: certData.nome_crianca || '',
                    nome_pai: certData.nome_pai || '',
                    nome_mae: certData.nome_mae || '',
                    data_nasc: certData.data_nasc || '',
                    nome_noivo: certData.nome_noivo || '',
                    nome_noiva: certData.nome_noiva || '',
                    data_casamento: certData.data_casamento || '',
                    anos_casamento: parsedAnos !== null ? String(parsedAnos) : '',
                    bodas_nome: certData.bodas_nome?.trim() || resolvedBoda?.nome || '',
                    versiculo_boda: certData.versiculo_boda?.trim() || resolvedBoda?.versiculoTexto || '',
                    versiculo_ref_boda: certData.versiculo_ref_boda?.trim() || resolvedBoda?.versiculoReferencia || '',
                    mensagem_homenagem: certData.mensagem_homenagem?.trim() || '',
                    coordenador_familia: certData.coordenador_familia?.trim() || 'Ministério da Família',
                    curso: certData.curso || '',
                    carga_horaria: certData.carga_horaria || '',
                    evento: certData.evento || '',
                    tema: certData.tema_evento || '',
                    turma_id: certData.turma_id || '',
                    turma_nome: (turmaInfo && turmaInfo.nome) ? String(turmaInfo.nome) : certData.turma_nome || '',
                    professor: professoresNomes,
                    livro: certData.livro || '',
                    folha: certData.folha || '',
                    termo: certData.termo || '',
                    pastor: certData.pastor_oficiante || db.igreja?.pastor || '',
                    data_extenso: dataExtenso
                }
            };
            // Clean any possible undefined values recursively
            const certDoc = JSON.parse(JSON.stringify(rawCertDoc, (_, v) => v === undefined ? '' : v));
            await addDoc(collection(dbFirestore, 'artifacts', appId, 'public', 'data', 'certificados_emitidos'), certDoc);
            logAction('CADASTRO', `Emitiu certificado "${selectedType}" (${selectedLayout}) Cód: ${docHash} para "${titularNome}"`, 'certificados', docHash);
        } catch (e) {
            console.error("Erro ao registrar histórico do certificado:", e);
        }

        setPrintData(finalData); 
        setPrintMode(selectedType); 
        setPreviewOpen(true); 
    };

    const handleSaveTypeDefaultLayout = async (layoutId: CertificateLayoutId) => {
        if (!selectedType) return;
        if (!canEditLayouts) {
            addToast('Você não tem permissão para alterar o layout padrão de certificados.', 'warning');
            return;
        }
        setIsSavingLayoutDefault(true);
        const nextConfig = {
            ...certConfig,
            moduleLayouts: {
                ...(certConfig.moduleLayouts || {}),
                [selectedType]: layoutId,
            },
        };
        const ok = await saveChurchCertificateConfig(nextConfig, { dbFirestore, appId, setDbState });
        setIsSavingLayoutDefault(false);
        const typeLabel = certTypes.find(c => c.id === selectedType)?.label || 'este certificado';
        const meta = getCertificateLayoutMeta(layoutId);
        if (ok) {
            addToast(`Layout "${meta.nome}" fixado como padrão para ${typeLabel}!`, 'success');
        } else {
            addToast(`Preferência salva localmente para ${typeLabel}.`, 'warning');
        }
    };

    const handlePreviewSampleLayout = (layoutId: CertificateLayoutId) => {
        const sampleMode = selectedType || 'cert_batismo';
        const sampleTitular =
            certData.nome_titular?.trim() ||
            db.membros?.[0]?.nome ||
            'João Batista de Oliveira';
        setPrintData({
            igreja: {
                ...(db.igreja || {}),
                pastor: certData.pastor_oficiante?.trim() || db.igreja?.pastor || 'Pastor Presidente',
            },
            membro: { id: 'PREVIEW', nome: sampleTitular },
            incluirSelo: incluirSeloOficial,
            layoutId,
            moduleKey: sampleMode,
            extra: {
                titular: sampleTitular,
                cargo: certData.cargo || 'Presbítero',
                data_evento: certData.data_evento || getTodayDate(),
                data_extenso: formatDataExtenso(certData.data_evento),
                nome_crianca: certData.nome_crianca?.trim() || 'Samuel Henrique Silva',
                nome_pai: certData.nome_pai?.trim() || 'Carlos Eduardo Silva',
                nome_mae: certData.nome_mae?.trim() || 'Ana Paula Silva',
                nome_noivo: certData.nome_noivo?.trim() || 'Lucas Ferreira',
                nome_noiva: certData.nome_noiva?.trim() || 'Mariana Costa',
                anos_casamento: certData.anos_casamento || '25',
                bodas_nome: certData.bodas_nome || 'Bodas de Prata',
                curso: certData.curso || 'Teologia Sistemática & Liderança Cristã',
                nome_curso: certData.curso || 'Teologia Sistemática & Liderança Cristã',
                carga_horaria: certData.carga_horaria || '120 horas',
                evento: certData.evento || 'Congresso Geral de Missões e Avivamento',
                turma: certData.turma_nome || 'Classe Adultos — EBD',
                professor: certData.professor || 'Pr. Superintendente EBD',
                trimestre: certData.trimestre || `4º Trimestre / ${new Date().getFullYear()}`,
                pastor: certData.pastor_oficiante?.trim() || db.igreja?.pastor || 'Pastor Presidente',
                docHash: `GIPP-PREV-${layoutId.slice(0, 4).toUpperCase()}-${new Date().getFullYear()}`,
                layoutId,
                moduleKey: sampleMode,
            },
        });
        setPrintMode(sampleMode);
        setPreviewOpen(true);
    };

    // Histórico de certificados emitidos
    const certificadosEmitidos = (db.certificados_emitidos || []).filter((c: any) => {
        if (!searchTerm) return true;
        const q = searchTerm.toLowerCase();
        return (c.titular || '').toLowerCase().includes(q) || 
               (c.docHash || '').toLowerCase().includes(q) ||
               (c.tipo || '').toLowerCase().includes(q);
    });

    const typeColorMap: Record<string, { iconBg: string; activeBg: string; activeBorder: string }> = {
        blue: {
            iconBg: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200/70 dark:border-blue-800/60',
            activeBg: 'bg-blue-600 text-white border-blue-600',
            activeBorder: 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-500/80 dark:border-blue-500/70',
        },
        rose: {
            iconBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-800/60',
            activeBg: 'bg-rose-600 text-white border-rose-600',
            activeBorder: 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-500/80 dark:border-rose-500/70',
        },
        amber: {
            iconBg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/60',
            activeBg: 'bg-amber-600 text-white border-amber-600',
            activeBorder: 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-500/80 dark:border-amber-500/70',
        },
        pink: {
            iconBg: 'bg-pink-50 dark:bg-pink-950/40 text-pink-600 dark:text-pink-400 border-pink-200/70 dark:border-pink-800/60',
            activeBg: 'bg-pink-600 text-white border-pink-600',
            activeBorder: 'bg-pink-50/70 dark:bg-pink-950/30 border-pink-500/80 dark:border-pink-500/70',
        },
        indigo: {
            iconBg: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/60',
            activeBg: 'bg-indigo-600 text-white border-indigo-600',
            activeBorder: 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-500/80 dark:border-indigo-500/70',
        },
        emerald: {
            iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/60',
            activeBg: 'bg-emerald-600 text-white border-emerald-600',
            activeBorder: 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500/80 dark:border-emerald-500/70',
        },
        purple: {
            iconBg: 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border-purple-200/70 dark:border-purple-800/60',
            activeBg: 'bg-purple-600 text-white border-purple-600',
            activeBorder: 'bg-purple-50/70 dark:bg-purple-950/30 border-purple-500/80 dark:border-purple-500/70',
        },
    };

    return (
        <div className="h-full flex flex-col space-y-5 animate-entrance">
            {/* Top Header */}
            <div className="flex flex-wrap gap-4 justify-between items-center bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200/70 dark:border-amber-900/60 flex items-center justify-center shrink-0">
                        <Award size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Emissão & Validação de Certificados</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Formatos A4 com selo oficial, QR Code e hash de autenticidade digital
                        </p>
                    </div>
                </div>

                {/* Segmented Tabs */}
                <div className="bg-slate-100/90 dark:bg-slate-800/80 p-1.5 rounded-2xl flex overflow-x-auto custom-scrollbar gap-1.5 border border-slate-200/80 dark:border-slate-700/80">
                    <button
                        onClick={() => setViewTab('emitir')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${viewTab === 'emitir' ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/80 dark:border-slate-700' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'}`}
                    >
                        <Sparkles size={14} /> Emitir Novo
                    </button>
                    {canEditLayouts && (
                        <button
                            onClick={() => setViewTab('modelos')}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${viewTab === 'modelos' ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/80 dark:border-slate-700' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'}`}
                        >
                            <LayoutTemplate size={14} /> Modelos & Layouts (8)
                        </button>
                    )}
                    <button
                        onClick={() => setViewTab('historico')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${viewTab === 'historico' ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/80 dark:border-slate-700' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'}`}
                    >
                        <FileText size={14} /> Histórico & Validação
                        {(db.certificados_emitidos || []).length > 0 && (
                            <span className="ml-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 tabular-nums">
                                {(db.certificados_emitidos || []).length}
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {viewTab === 'modelos' && canEditLayouts ? (
                <CertificateLayoutsGallery
                    config={certConfig}
                    churchName={db.igreja?.nome}
                    dbFirestore={dbFirestore}
                    appId={appId}
                    setDbState={setDbState}
                    onPreviewLayout={handlePreviewSampleLayout}
                    addToast={addToast}
                />
            ) : viewTab === 'emitir' ? (
                <div className="flex-1 flex flex-col lg:flex-row gap-5 overflow-hidden min-h-[500px]">
                    {/* Lado Esquerdo: Seleção do Modelo */}
                    <div className="w-full lg:w-1/3 flex flex-col gap-2.5 overflow-y-auto custom-scrollbar pr-1">
                        <h3 className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px] px-1 mb-0.5">
                            1. Escolha o Tipo de Certificado
                        </h3>
                        {certTypes.map(c => {
                            const isSelected = selectedType === c.id;
                            const palette = typeColorMap[c.color] || typeColorMap.indigo;
                            return (
                                <button
                                    key={c.id}
                                    onClick={() => setSelectedType(c.id)}
                                    className={`flex items-start gap-3.5 p-3.5 rounded-2xl border transition-all text-left group cursor-pointer ${isSelected ? `${palette.activeBorder} shadow-xs` : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/60'}`}
                                >
                                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${isSelected ? palette.activeBg : palette.iconBg}`}>
                                        <c.icon size={18} />
                                    </div>
                                    <div className="min-w-0">
                                        <span className={`block font-bold text-sm mb-0.5 truncate ${isSelected ? 'text-slate-900 dark:text-white' : 'text-slate-800 dark:text-slate-200'}`}>{c.label}</span>
                                        <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-snug">{c.desc}</span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Lado Direito: Formulário de Preenchimento */}
                    <div className="flex-1 bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 overflow-y-auto custom-scrollbar flex flex-col relative">
                        {!selectedType ? (
                            <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500 p-10 text-center">
                                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                                    <Stamp size={32} className="text-slate-400 dark:text-slate-500" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 mb-1.5">Nenhum modelo selecionado</h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">Escolha uma das opções no painel lateral para preencher os dados e gerar o documento com QR Code.</p>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col">
                                <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap justify-between items-center gap-3">
                                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base flex items-center gap-2">
                                        <Edit size={17} className="text-indigo-600 dark:text-indigo-400" />
                                        Preencher Dados: {certTypes.find(c => c.id === selectedType)?.label}
                                    </h3>
                                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-lg border border-emerald-200/80 dark:border-emerald-800/80 flex items-center gap-1.5">
                                        <CheckCircle size={13} /> Validação QR Automática Ativada
                                    </span>
                                </div>

                                <div className="p-6 flex-1 space-y-5">
                                    {/* Seletor dos 8 Layouts Visuais de Certificado (restrito ao Master ou usuários liberados) */}
                                    {canEditLayouts && (
                                        <CertificateLayoutSelectorBar
                                            value={selectedLayout}
                                            onChange={setSelectedLayout}
                                            moduleLabel={certTypes.find(c => c.id === selectedType)?.label}
                                            onSaveAsModuleDefault={handleSaveTypeDefaultLayout}
                                            isSavingDefault={isSavingLayoutDefault}
                                            churchName={db.igreja?.nome}
                                        />
                                    )}

                                    {/* Bloco Comum: Data do Evento e Pastor Celebrante */}
                                    <div className="p-4 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700/80 grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <FormInput 
                                            label="Data Oficial do Certificado / Ato" 
                                            type="date" 
                                            value={certData.data_evento} 
                                            onChange={(v: string) => setCertData({...certData, data_evento: v})} 
                                            helperText="Data que constará por extenso no rodapé do documento"
                                            required 
                                        />
                                        <FormInput 
                                            label="Pastor Presidente / Oficiante" 
                                            value={certData.pastor_oficiante} 
                                            onChange={(v: string) => setCertData({...certData, pastor_oficiante: v})} 
                                            placeholder={db.igreja?.pastor || "Nome do Pastor"}
                                            helperText="Nome que assina o documento à esquerda"
                                        />
                                    </div>

                                    {/* Batismo nas Águas */}
                                    {selectedType === 'cert_batismo' && (
                                        <div className="bg-blue-50/40 dark:bg-blue-950/20 p-5 rounded-xl border border-blue-200/80 dark:border-blue-900/70 space-y-4">
                                            <div className="flex items-center gap-2 text-blue-900 dark:text-blue-300 font-bold text-xs uppercase tracking-wider">
                                                <Droplets size={16} /> Identificação do Batizado
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormSelect 
                                                    label="Selecionar Membro Cadastrado" 
                                                    value={certData.membro_id} 
                                                    onChange={handleMemberSelect} 
                                                    options={[
                                                        { label: '-- Selecione ou digite manualmente ao lado --', value: '' },
                                                        ...(db.membros || []).map((m: any) => ({ label: `${m.nome} (ID: ${m.id?.slice(0, 6)})`, value: String(m.id) }))
                                                    ]} 
                                                    helperText="Preenche automaticamente o nome e histórico"
                                                />

                                                <FormInput 
                                                    label="Nome Completo a Constar no Certificado" 
                                                    value={certData.nome_titular} 
                                                    onChange={(v: string) => setCertData({...certData, nome_titular: v})} 
                                                    placeholder="Digite o nome completo do batizado"
                                                    helperText="Edite ou insira livremente se o batizado for visitante"
                                                    required 
                                                />
                                            </div>

                                            {/* Dados Eclesiásticos do Livro de Batismo */}
                                            <div className="pt-3 border-t border-blue-200/60 dark:border-blue-900/60">
                                                <p className="text-[11px] font-bold text-blue-800 dark:text-blue-400 mb-2.5 uppercase tracking-wider">
                                                    Registro no Livro de Batismos (Opcional)
                                                </p>
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                    <FormInput label="Livro Nº" value={certData.livro} onChange={(v: string) => setCertData({...certData, livro: v})} placeholder="Ex: 03" />
                                                    <FormInput label="Folha Nº" value={certData.folha} onChange={(v: string) => setCertData({...certData, folha: v})} placeholder="Ex: 45" />
                                                    <FormInput label="Termo / Assento" value={certData.termo} onChange={(v: string) => setCertData({...certData, termo: v})} placeholder="Ex: 112" />
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Consagração Ministerial */}
                                    {selectedType === 'cert_consagracao' && (
                                        <div className="bg-rose-50/40 dark:bg-rose-950/20 p-5 rounded-xl border border-rose-200/80 dark:border-rose-900/70 space-y-4">
                                            <div className="flex items-center gap-2 text-rose-900 dark:text-rose-300 font-bold text-xs uppercase tracking-wider">
                                                <Award size={16} /> Identificação do Obreiro(a) & Ministério
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormSelect 
                                                    label="Selecionar Obreiro(a) Cadastrado" 
                                                    value={certData.membro_id} 
                                                    onChange={handleMemberSelect} 
                                                    options={[
                                                        { label: '-- Selecione ou digite manualmente ao lado --', value: '' },
                                                        ...(db.membros || []).map((m: any) => ({ label: `${m.nome} (${m.cargo || 'Membro'})`, value: String(m.id) }))
                                                    ]} 
                                                />

                                                <FormInput 
                                                    label="Nome Completo no Certificado" 
                                                    value={certData.nome_titular} 
                                                    onChange={(v: string) => setCertData({...certData, nome_titular: v})} 
                                                    placeholder="Digite o nome completo do obreiro(a)"
                                                    required 
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormSelect 
                                                    label="Ofício / Cargo de Consagração" 
                                                    value={certData.cargo} 
                                                    onChange={(v: string) => setCertData({...certData, cargo: v})} 
                                                    options={[
                                                        'Auxiliar de Trabalho', 
                                                        'Diácono', 
                                                        'Diaconisa', 
                                                        'Presbítero', 
                                                        'Evangelista', 
                                                        'Missionário(a)', 
                                                        'Pastor(a)',
                                                        'Líder Ministerial'
                                                    ]} 
                                                    required
                                                />

                                                <FormInput 
                                                    label="Outro Cargo ou Personalizado (Opcional)" 
                                                    value={certData.cargo} 
                                                    onChange={(v: string) => setCertData({...certData, cargo: v})} 
                                                    placeholder="Ex: Pastor Auxiliar, Cooperador(a)"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Apresentação de Criança */}
                                    {selectedType === 'cert_crianca' && (
                                        <div className="bg-amber-50/40 dark:bg-amber-950/20 p-5 rounded-xl border border-amber-200/80 dark:border-amber-900/70 space-y-4">
                                            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300 font-bold text-xs uppercase tracking-wider">
                                                <Baby size={16} /> Dados da Criança e Filiação
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormInput 
                                                    label="Nome Completo da Criança" 
                                                    value={certData.nome_crianca} 
                                                    onChange={(v: string) => setCertData({...certData, nome_crianca: v, nome_titular: v})} 
                                                    placeholder="Ex: Samuel Davi de Oliveira"
                                                    required 
                                                />
                                                <FormInput 
                                                    label="Data de Nascimento" 
                                                    type="date" 
                                                    value={certData.data_nasc} 
                                                    onChange={(v: string) => setCertData({...certData, data_nasc: v})} 
                                                    helperText="Consta na certidão de nascimento"
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <FormInput 
                                                        label="Nome do Pai" 
                                                        value={certData.nome_pai} 
                                                        onChange={(v: string) => setCertData({...certData, nome_pai: v})} 
                                                        placeholder="Nome completo do pai"
                                                    />
                                                </div>
                                                <div>
                                                    <FormInput 
                                                        label="Nome da Mãe" 
                                                        value={certData.nome_mae} 
                                                        onChange={(v: string) => setCertData({...certData, nome_mae: v})} 
                                                        placeholder="Nome completo da mãe"
                                                        required 
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Casamento Religioso */}
                                    {selectedType === 'cert_casamento' && (
                                        <div className="bg-pink-50/40 dark:bg-pink-950/20 p-5 rounded-xl border border-pink-200/80 dark:border-pink-900/70 space-y-4">
                                            <div className="flex items-center gap-2 text-pink-900 dark:text-pink-300 font-bold text-xs uppercase tracking-wider">
                                                <Heart size={16} /> Identificação dos Noivos
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <FormInput 
                                                        label="Nome Completo do Noivo" 
                                                        value={certData.nome_noivo} 
                                                        onChange={(v: string) => setCertData({...certData, nome_noivo: v})} 
                                                        placeholder="Nome completo do noivo"
                                                        required 
                                                    />
                                                    <FormSelect 
                                                        label="Ou Selecionar Noivo dos Membros" 
                                                        value="" 
                                                        onChange={(v: string) => {
                                                            const m = (db.membros || []).find((mb: any) => String(mb.id) === String(v));
                                                            if (m) setCertData(prev => ({ ...prev, nome_noivo: m.nome }));
                                                        }} 
                                                        options={[
                                                            { label: '-- Selecionar Noivo --', value: '' },
                                                            ...(db.membros || []).map((m: any) => ({ label: m.nome, value: String(m.id) }))
                                                        ]} 
                                                    />
                                                </div>

                                                <div className="space-y-2">
                                                    <FormInput 
                                                        label="Nome Completo da Noiva" 
                                                        value={certData.nome_noiva} 
                                                        onChange={(v: string) => setCertData({...certData, nome_noiva: v})} 
                                                        placeholder="Nome completo da noiva"
                                                        required 
                                                    />
                                                    <FormSelect 
                                                        label="Ou Selecionar Noiva das Membras" 
                                                        value="" 
                                                        onChange={(v: string) => {
                                                            const m = (db.membros || []).find((mb: any) => String(mb.id) === String(v));
                                                            if (m) setCertData(prev => ({ ...prev, nome_noiva: m.nome }));
                                                        }} 
                                                        options={[
                                                            { label: '-- Selecionar Noiva --', value: '' },
                                                            ...(db.membros || []).map((m: any) => ({ label: m.nome, value: String(m.id) }))
                                                        ]} 
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Aniversário de Casamento (Bodas) */}
                                    {selectedType === 'cert_aniversario_casamento' && (
                                        <div className="bg-amber-50/40 dark:bg-amber-950/20 p-5 rounded-xl border border-amber-200/80 dark:border-amber-900/70 space-y-4">
                                            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300 font-bold text-xs uppercase tracking-wider">
                                                <Gift size={16} /> Dados do Casal &amp; Bodas Celebradas
                                            </div>

                                            {casaisCadastrados.length > 0 && (
                                                <FormSelect
                                                    label="Preencher Automaticamente com Casal Cadastrado (Opcional)"
                                                    value=""
                                                    onChange={handleSelectCoupleForAnniversary}
                                                    options={[
                                                        { label: '-- Selecione um casal da igreja ou preencha abaixo --', value: '' },
                                                        ...casaisCadastrados.map(c => ({ label: c.label, value: c.id }))
                                                    ]}
                                                    helperText="Preenche nomes, data do casamento, anos de união, bodas e versículo correspondente"
                                                />
                                            )}

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormInput
                                                    label="Nome Completo do Esposo"
                                                    value={certData.nome_noivo}
                                                    onChange={(v: string) => setCertData({ ...certData, nome_noivo: v })}
                                                    placeholder="Ex: Carlos Oliveira"
                                                    required
                                                />
                                                <FormInput
                                                    label="Nome Completo da Esposa"
                                                    value={certData.nome_noiva}
                                                    onChange={(v: string) => setCertData({ ...certData, nome_noiva: v })}
                                                    placeholder="Ex: Eliana Silva Oliveira"
                                                    required
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                <FormInput
                                                    label="Data do Casamento"
                                                    type="date"
                                                    value={certData.data_casamento}
                                                    onChange={handleWeddingDateChange}
                                                    helperText="Calcula automaticamente os anos e as bodas"
                                                />
                                                <FormInput
                                                    label="Anos de Casamento"
                                                    type="number"
                                                    value={certData.anos_casamento}
                                                    onChange={(v: string) => {
                                                        if (v === '') {
                                                            setCertData(prev => ({ ...prev, anos_casamento: '' }));
                                                            return;
                                                        }
                                                        const num = parseInt(v, 10);
                                                        if (!Number.isNaN(num) && num >= 0) {
                                                            applyWeddingYearsAndBoda(num);
                                                        }
                                                    }}
                                                    placeholder="Ex: 25"
                                                />
                                                <FormSelect
                                                    label="Selecionar Boda do Catálogo"
                                                    value={certData.anos_casamento}
                                                    onChange={(v: string) => {
                                                        if (v === '') return;
                                                        applyWeddingYearsAndBoda(parseInt(v, 10));
                                                    }}
                                                    options={[
                                                        { label: '-- Escolher boda --', value: '' },
                                                        ...BODAS_CATALOGO.map(b => ({
                                                            label: `${b.anos} ${b.anos === 1 ? 'ano' : 'anos'} — ${b.nome}`,
                                                            value: String(b.anos)
                                                        }))
                                                    ]}
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormInput
                                                    label="Título da Boda no Certificado"
                                                    value={certData.bodas_nome}
                                                    onChange={(v: string) => setCertData({ ...certData, bodas_nome: v })}
                                                    placeholder="Ex: Bodas de Prata"
                                                    helperText="Preenchido automaticamente ou editável livremente"
                                                />
                                                <FormInput
                                                    label="Coordenação / Assinatura à Direita"
                                                    value={certData.coordenador_familia}
                                                    onChange={(v: string) => setCertData({ ...certData, coordenador_familia: v })}
                                                    placeholder="Ex: Ministério da Família ou Pr. Marcos Souza"
                                                    helperText="Assina à direita no certificado"
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-amber-200/60 dark:border-amber-900/60">
                                                <div className="md:col-span-2">
                                                    <FormInput
                                                        label="Versículo Bíblico da Boda (Opcional)"
                                                        value={certData.versiculo_boda}
                                                        onChange={(v: string) => setCertData({ ...certData, versiculo_boda: v })}
                                                        placeholder="Preenchido automaticamente conforme a boda escolhida"
                                                    />
                                                </div>
                                                <FormInput
                                                    label="Referência Bíblica"
                                                    value={certData.versiculo_ref_boda}
                                                    onChange={(v: string) => setCertData({ ...certData, versiculo_ref_boda: v })}
                                                    placeholder="Ex: Cantares 8:7"
                                                />
                                            </div>

                                            <FormInput
                                                label="Dedicatória Pastoral Adicional (Opcional)"
                                                value={certData.mensagem_homenagem}
                                                onChange={(v: string) => setCertData({ ...certData, mensagem_homenagem: v })}
                                                placeholder="Ex: Que o Senhor continue abençoando este lar e toda a sua descendência!"
                                            />
                                        </div>
                                    )}

                                    {/* Conclusão de Curso / Teologia */}
                                    {selectedType === 'cert_curso' && (
                                        <div className="bg-indigo-50/40 dark:bg-indigo-950/20 p-5 rounded-xl border border-indigo-200/80 dark:border-indigo-900/70 space-y-4">
                                            <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-300 font-bold text-xs uppercase tracking-wider">
                                                <Book size={16} /> Identificação do Aluno & Curso
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormSelect 
                                                    label="Selecionar Aluno Cadastrado" 
                                                    value={certData.membro_id} 
                                                    onChange={handleMemberSelect} 
                                                    options={[
                                                        { label: '-- Selecione ou digite manualmente ao lado --', value: '' },
                                                        ...(db.membros || []).map((m: any) => ({ label: m.nome, value: String(m.id) }))
                                                    ]} 
                                                />

                                                <FormInput 
                                                    label="Nome Completo do Aluno no Diploma" 
                                                    value={certData.nome_titular} 
                                                    onChange={(v: string) => setCertData({...certData, nome_titular: v})} 
                                                    placeholder="Digite o nome completo do formando"
                                                    required 
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormSelect 
                                                    label="Nome do Curso Concluído" 
                                                    value={certData.curso} 
                                                    onChange={(v: string) => setCertData({...certData, curso: v})} 
                                                    options={cursosDisponiveis} 
                                                    required
                                                />

                                                <FormInput 
                                                    label="Carga Horária (Ex: 180 horas / 1 ano)" 
                                                    value={certData.carga_horaria} 
                                                    onChange={(v: string) => setCertData({...certData, carga_horaria: v})} 
                                                    placeholder="Ex: 120 horas"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Participação em Evento */}
                                    {selectedType === 'cert_evento' && (
                                        <div className="bg-emerald-50/40 dark:bg-emerald-950/20 p-5 rounded-xl border border-emerald-200/80 dark:border-emerald-900/70 space-y-4">
                                            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300 font-bold text-xs uppercase tracking-wider">
                                                <Megaphone size={16} /> Dados do Participante e Evento
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormSelect 
                                                    label="Selecionar Participante Cadastrado" 
                                                    value={certData.membro_id} 
                                                    onChange={handleMemberSelect} 
                                                    options={[
                                                        { label: '-- Selecione ou digite manualmente ao lado --', value: '' },
                                                        ...(db.membros || []).map((m: any) => ({ label: m.nome, value: String(m.id) }))
                                                    ]} 
                                                />

                                                <FormInput 
                                                    label="Nome do Participante no Certificado" 
                                                    value={certData.nome_titular} 
                                                    onChange={(v: string) => setCertData({...certData, nome_titular: v})} 
                                                    placeholder="Nome completo do participante"
                                                    required 
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                <div className="md:col-span-2">
                                                    <FormInput 
                                                        label="Nome do Evento / Congresso / Conferência" 
                                                        value={certData.evento} 
                                                        onChange={(v: string) => setCertData({...certData, evento: v})} 
                                                        placeholder="Ex: UMAD - Congresso Geral da Juventude 2026" 
                                                        required 
                                                    />
                                                </div>
                                                <div>
                                                    <FormInput 
                                                        label="Carga Horária / Horas" 
                                                        value={certData.carga_horaria} 
                                                        onChange={(v: string) => setCertData({...certData, carga_horaria: v})} 
                                                        placeholder="Ex: 20 Horas"
                                                    />
                                                </div>
                                            </div>

                                            <FormInput 
                                                label="Tema do Evento (Opcional)" 
                                                value={certData.tema_evento} 
                                                onChange={(v: string) => setCertData({...certData, tema_evento: v})} 
                                                placeholder="Ex: Santidade, Poder e Missões"
                                            />
                                        </div>
                                    )}

                                    {/* EBD */}
                                    {selectedType === 'cert_ebd' && (
                                        <div className="bg-purple-50/40 dark:bg-purple-950/20 p-5 rounded-xl border border-purple-200/80 dark:border-purple-900/70 space-y-4">
                                            <div className="flex items-center gap-2 text-purple-900 dark:text-purple-300 font-bold text-xs uppercase tracking-wider">
                                                <GraduationCap size={16} /> Escola Bíblica Dominical
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormSelect 
                                                    label="Selecionar Aluno da EBD" 
                                                    value={certData.membro_id} 
                                                    onChange={handleMemberSelect} 
                                                    options={[
                                                        { label: '-- Selecione ou digite manualmente ao lado --', value: '' },
                                                        ...(db.membros || []).map((m: any) => ({ label: m.nome, value: String(m.id) }))
                                                    ]} 
                                                />

                                                <FormInput 
                                                    label="Nome do Aluno no Certificado" 
                                                    value={certData.nome_titular} 
                                                    onChange={(v: string) => setCertData({...certData, nome_titular: v})} 
                                                    placeholder="Nome completo do aluno(a)"
                                                    required 
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormSelect 
                                                    label="Selecione a Turma da EBD" 
                                                    value={certData.turma_id} 
                                                    onChange={(v: string) => {
                                                        const clean = String(v || '').trim();
                                                        const t = (db.ebd?.turmas || []).find((tm: any) => String(tm.id).trim() === clean);
                                                        setCertData(prev => ({
                                                            ...prev,
                                                            turma_id: clean,
                                                            turma_nome: t?.nome || prev.turma_nome
                                                        }));
                                                    }} 
                                                    options={[
                                                        { label: '-- Selecione a turma cadastrada --', value: '' },
                                                        ...(db.ebd?.turmas || []).map((t: any) => ({ label: t.nome, value: String(t.id) }))
                                                    ]} 
                                                />

                                                <FormInput 
                                                    label="Nome da Turma / Classe" 
                                                    value={certData.turma_nome} 
                                                    onChange={(v: string) => setCertData({...certData, turma_nome: v})} 
                                                    placeholder="Ex: Classe Jovens, Classe Adultos"
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormInput 
                                                    label="Professor(es) / Superintendente" 
                                                    value={certData.professor} 
                                                    onChange={(v: string) => setCertData({...certData, professor: v})} 
                                                    placeholder="Ex: Pr. João Silva e Ev. Marcos"
                                                    helperText="Assina à direita no certificado da EBD"
                                                />

                                                <FormInput 
                                                    label="Trimestre / Ciclo de Estudos" 
                                                    value={certData.trimestre} 
                                                    onChange={(v: string) => setCertData({...certData, trimestre: v})} 
                                                    placeholder="Ex: 4º Trimestre / 2026"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Opção Com Selo / Sem Selo + Pré-visualização ao vivo do Selo Oficial GIPP */}
                                    <div className="bg-slate-50/90 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80 flex flex-col xl:flex-row items-center justify-between gap-4 text-xs">
                                        <div className="flex items-start gap-3 min-w-0 flex-1">
                                            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${incluirSeloOficial ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 border-sky-200/70 dark:border-sky-800/60' : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'}`}>
                                                <ShieldCheck size={20} />
                                            </div>
                                            <div className="space-y-2">
                                                <div>
                                                    <strong className="text-slate-900 dark:text-slate-100 block font-bold">
                                                        {incluirSeloOficial ? 'Gerar com Selo Oficial GIPP' : 'Gerar sem o Selo Oficial GIPP'}
                                                    </strong>
                                                    <span className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed block mt-0.5">
                                                        {incluirSeloOficial
                                                            ? 'O certificado será emitido com o Selo Oficial GIPP (faixa holográfica, QR Code rastreável e código único de autenticidade).'
                                                            : 'O certificado será emitido em layout limpo, apenas com as assinaturas oficiais e sem o bloco do selo cartorário.'}
                                                    </span>
                                                </div>
                                                <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setIncluirSeloOficial(true)}
                                                        className={`px-3 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                                                            incluirSeloOficial
                                                                ? 'bg-sky-600 text-white shadow-2xs'
                                                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                                        }`}
                                                    >
                                                        <ShieldCheck size={12} /> Com Selo Oficial
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setIncluirSeloOficial(false)}
                                                        className={`px-3 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                                                            !incluirSeloOficial
                                                                ? 'bg-slate-700 text-white shadow-2xs'
                                                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                                        }`}
                                                    >
                                                        Sem Selo
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                        {incluirSeloOficial && (
                                            <div className="shrink-0 overflow-x-auto max-w-full">
                                                <SeloOficialGipp
                                                    igreja={db.igreja}
                                                    tipoDocumento={certTypes.find(c => c.id === selectedType)?.label || 'Certificado Oficial'}
                                                    titular={
                                                        (selectedType === 'cert_casamento' || selectedType === 'cert_aniversario_casamento') &&
                                                        (certData.nome_noivo || certData.nome_noiva)
                                                            ? [certData.nome_noivo, certData.nome_noiva].filter(Boolean).join(' & ')
                                                            : certData.nome_titular || certData.nome_crianca || certData.nome_noivo || 'Titular do Certificado'
                                                    }
                                                    responsavel={certData.pastor_oficiante || db.igreja?.pastor_presidente || db.igreja?.pastor}
                                                    cargoResponsavel="Pastor / Secretaria"
                                                    dataEmissao={certData.data_evento}
                                                    livro={certData.livro}
                                                    folha={certData.folha}
                                                    termo={certData.termo}
                                                    size="compact"
                                                    forceVisible
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="px-6 py-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 shrink-0">
                                    <Button onClick={handlePrint} variant="primary" className="w-full py-3.5 text-xs font-bold uppercase tracking-wider shadow-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl cursor-pointer flex items-center justify-center gap-2">
                                        <Printer size={17} /> Gerar e Visualizar Certificado Oficial (PDF / Impressão)
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                /* Aba Histórico de Certificados Emitidos */
                <div className="flex-1 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col space-y-4 overflow-hidden">
                    <div className="flex flex-wrap justify-between items-center gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800">
                        <div className="relative w-full sm:w-80">
                            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Buscar por titular, código ou tipo..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50/80 dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                            />
                        </div>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                            Total registrados: <strong className="text-slate-800 dark:text-slate-200">{certificadosEmitidos.length}</strong>
                        </span>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2.5">
                        {certificadosEmitidos.map((cert: any) => {
                            const validUrl = `https://gipp.app/validar?doc=${cert.docHash}&org=${encodeURIComponent(db.igreja?.nome || 'GIPP')}`;
                            return (
                                <div key={cert.id || cert.docHash} className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                    <div className="space-y-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold text-[10px] uppercase rounded-md border border-indigo-200/80 dark:border-indigo-800/70">
                                                {certTypes.find(t => t.id === cert.tipo)?.label || cert.tipo?.replace('cert_', '').replace(/_/g, ' ').toUpperCase()}
                                            </span>
                                            <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                                                {cert.docHash}
                                            </span>
                                        </div>
                                        <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate">{cert.titular}</h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                            Data de Emissão: {formatDateLocal(cert.data_emissao)}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            onClick={() => {
                                                copyToClipboard(validUrl);
                                                addToast("Link de validação copiado com sucesso!", "success");
                                            }}
                                            className="px-3 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                                            title="Copiar Link de Validação"
                                        >
                                            <Copy size={13} /> Link
                                        </button>
                                        <button
                                            onClick={() => {
                                                const titularNome = cert.titular || 'Titular';
                                                const effectiveMembro = (db.membros || []).find((m: any) => String(m.id) === String(cert.membro_id)) || { nome: titularNome };
                                                const resolvedReprintLayout = resolveCertificateLayoutId(
                                                    db.igreja,
                                                    cert.tipo,
                                                    cert.layoutId || cert.detalhes?.layoutId || null,
                                                    cert.tipo
                                                );
                                                setPrintData({
                                                    igreja: {
                                                        ...(db.igreja || {}),
                                                        pastor: cert.detalhes?.pastor || db.igreja?.pastor || 'Pastor Presidente'
                                                    },
                                                    membro: effectiveMembro,
                                                    layoutId: resolvedReprintLayout,
                                                    moduleKey: cert.tipo,
                                                    extra: { 
                                                        ...cert.detalhes, 
                                                        titular: titularNome,
                                                        docHash: cert.docHash,
                                                        data_extenso: cert.detalhes?.data_extenso || formatDataExtenso(cert.data_emissao),
                                                        layoutId: resolvedReprintLayout,
                                                        moduleKey: cert.tipo
                                                    }
                                                });
                                                setPrintMode(cert.tipo);
                                                setPreviewOpen(true);
                                            }}
                                            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                                        >
                                            <Printer size={13} /> Reimprimir
                                        </button>
                                    </div>
                                </div>
                            );
                        })}

                        {certificadosEmitidos.length === 0 && (
                            <div className="text-center py-14 text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                                <QrCode size={36} className="mx-auto mb-2.5 opacity-40" />
                                <p className="text-xs font-semibold uppercase tracking-wider">Nenhum certificado emitido até o momento</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModuleCertificados;
