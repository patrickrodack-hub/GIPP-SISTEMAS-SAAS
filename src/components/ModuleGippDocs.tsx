import React, { useState, useRef, useEffect, useContext, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UploadCloud } from 'lucide-react';
import SpreadsheetEditor from './ModuleGippPlanilhas';
import { GippDocsIcon, GippSheetsIcon } from './GippOfficeIcons';

import { 
    Bold, Italic, Underline, Strikethrough, AlignLeft, AlignCenter, AlignRight, AlignJustify,
    List, ListOrdered, Undo, Redo, Printer, FileDown, FileUp, Save, Image as ImageIcon,
    Type, PaintBucket, Minus, Plus, Link, Highlighter, Scissors, Copy, Clipboard,
    ChevronDown, FileText, Download, FolderOpen, FileCheck, Maximize, Minimize, Settings, PanelRightClose, FileBox, X
} from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';
import { 
    getStoredWindowState, 
    saveWindowState, 
    validateAndCenterPosition, 
    getNextZIndex, 
    WindowState 
} from '../utils/windowManager';
import { sanitizeHtml } from '../utils/sanitizeHtml';


export const validateFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    const whitelist = ['xlsx', 'xls', 'docx', 'doc', 'gdoc', 'gplan', 'txt', 'html', 'json', 'csv', 'rtf'];
    if (!whitelist.includes(ext || '')) {
        throw new Error(`O tipo de arquivo .${ext} não é suportado.`);
    }
    return ext;
};

interface TextEditorProps {
    initialFile?: File | null;
}

function TextEditor({ initialFile }: TextEditorProps) {
    const editorRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [fileName, setFileName] = useState('Documento sem título');
    const [zoom, setZoom] = useState(100);
    const [isSaving, setIsSaving] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [showMargins, setShowMargins] = useState(false);
    const [margins, setMargins] = useState({ top: 20, bottom: 20, left: 24, right: 24 }); // em mm
    const [pageOrientation, setPageOrientation] = useState<'portrait' | 'landscape'>('portrait');
    const [searchQuery, setSearchQuery] = useState('');
    const [docStats, setDocStats] = useState({ words: 0, chars: 0, paragraphs: 0, readingTime: 0 });
    const [editorKey, setEditorKey] = useState(0);

    const [pageCount, setPageCount] = useState(1);
    const [activeMenu, setActiveMenu] = useState<'arquivo' | 'editar' | 'exibir' | 'inserir' | 'formatar' | 'modelos' | null>(null);

    // Microsoft Word Style Initial Splash Screen State
    const [showSplashScreen, setShowSplashScreen] = useState(true);
    const [splashProgress, setSplashProgress] = useState(0);
    const [splashMessageIndex, setSplashMessageIndex] = useState(0);

    const splashMessages = [
        "Iniciando o GIPP Docs Word Professional...",
        "Carregando modelos de cartas, ofícios e atas (CGADB / CPAD)...",
        "Preparando réguas, margens e formatação de texto...",
        "Documento pronto!"
    ];

    useEffect(() => {
        if (!showSplashScreen) return;
        const interval = setInterval(() => {
            setSplashProgress(prev => {
                if (prev >= 100) {
                    clearInterval(interval);
                    setTimeout(() => setShowSplashScreen(false), 300);
                    return 100;
                }
                return prev + 15;
            });
        }, 120);
        return () => clearInterval(interval);
    }, [showSplashScreen]);

    useEffect(() => {
        if (splashProgress > 85) setSplashMessageIndex(3);
        else if (splashProgress > 50) setSplashMessageIndex(2);
        else if (splashProgress > 25) setSplashMessageIndex(1);
        else setSplashMessageIndex(0);
    }, [splashProgress]);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if ((e.target as HTMLElement).closest('.gipp-docs-menu-container')) return;
            setActiveMenu(null);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const updateDocumentStats = useCallback(() => {
        if (!editorRef.current) return;
        const text = editorRef.current.innerText || '';
        const cleanText = text.trim();
        const chars = cleanText.length;
        const words = cleanText ? cleanText.split(/\s+/).filter(Boolean).length : 0;
        const paragraphs = text.split(/\n+/).filter(p => p.trim().length > 0).length || (cleanText ? 1 : 0);
        const readingTime = Math.ceil(words / 200); // 200 PPM

        const scrollH = editorRef.current.scrollHeight || editorRef.current.clientHeight || 1000;
        const singlePageHeight = pageOrientation === 'portrait' ? 1000 : 700;
        const pages = Math.max(1, Math.ceil(scrollH / singlePageHeight));
        setPageCount(prev => (prev === pages ? prev : pages));

        setDocStats(prev => {
            if (prev.words === words && prev.chars === chars && prev.paragraphs === paragraphs && prev.readingTime === readingTime) {
                return prev;
            }
            return { words, chars, paragraphs, readingTime };
        });
    }, [pageOrientation]);

    const DOCS_STORAGE_KEY = 'gippDocsWindowState';

    const [windowState, setWindowState] = useState<WindowState>(() => 
        getStoredWindowState(DOCS_STORAGE_KEY, '100%', '100%')
    );
    const [zIndex, setZIndex] = useState<number>(() => getNextZIndex());

    const windowPosition = { x: windowState.x, y: windowState.y };
    const windowSize = { width: windowState.width, height: windowState.height };

    const containerRef = useRef<HTMLDivElement>(null);

    const handleWindowFocus = useCallback(() => {
        setZIndex(getNextZIndex());
    }, []);

    // Ensure window position remains visible when browser resizes
    useEffect(() => {
        const handleResize = () => {
            setWindowState(prev => {
                const validated = validateAndCenterPosition(prev);
                if (validated.x !== prev.x || validated.y !== prev.y) {
                    saveWindowState(DOCS_STORAGE_KEY, validated);
                }
                return validated;
            });
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const updateWindowSizePreset = (width: string | number, height: string | number) => {
        setWindowState(prev => {
            const updated = { ...prev, width, height };
            saveWindowState(DOCS_STORAGE_KEY, updated);
            return updated;
        });
    };

    const handleDragMouseDown = (e: React.MouseEvent) => {
        handleWindowFocus();
        if (isFullscreen) return;
        
        // Prevent dragging if clicking on interactive elements
        if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input') || (e.target as HTMLElement).closest('.ql-toolbar')) {
            return;
        }

        e.preventDefault();
        const startX = e.clientX - windowState.x;
        const startY = e.clientY - windowState.y;

        const onMouseMove = (moveEvent: MouseEvent) => {
            setWindowState(prev => ({
                ...prev,
                x: moveEvent.clientX - startX,
                y: moveEvent.clientY - startY
            }));
        };

        const onMouseUp = () => {
            window.removeEventListener("mousemove", onMouseMove);
            window.removeEventListener("mouseup", onMouseUp);
            setWindowState(prev => {
                saveWindowState(DOCS_STORAGE_KEY, prev);
                return prev;
            });
        };

        window.addEventListener("mousemove", onMouseMove);
        window.addEventListener("mouseup", onMouseUp);
    };

    const handleCenterWindow = () => {
        setWindowState(prev => {
            const updated = { ...prev, x: 0, y: 0 };
            saveWindowState(DOCS_STORAGE_KEY, updated);
            return updated;
        });
    };

    const handleResizeMouseDown = (e: React.MouseEvent) => {
        handleWindowFocus();
        e.preventDefault();
        if (isFullscreen) return;
        const startX = e.clientX;
        const startY = e.clientY;
        const startWidth = containerRef.current ? containerRef.current.offsetWidth : 800;
        const startHeight = containerRef.current ? containerRef.current.offsetHeight : 600;

        const onMouseMove = (moveEvent: MouseEvent) => {
            const deltaX = moveEvent.clientX - startX;
            const deltaY = moveEvent.clientY - startY;
            const newWidth = Math.max(400, Math.min(window.innerWidth - 32, startWidth + deltaX));
            const newHeight = Math.max(300, Math.min(window.innerHeight - 60, startHeight + deltaY));
            setWindowState(prev => ({
                ...prev,
                width: newWidth,
                height: newHeight
            }));
        };

        const onMouseUp = () => {
            window.removeEventListener("mousemove", onMouseMove);
            window.removeEventListener("mouseup", onMouseUp);
            setWindowState(prev => {
                saveWindowState(DOCS_STORAGE_KEY, prev);
                return prev;
            });
        };

        window.addEventListener("mousemove", onMouseMove);
        window.addEventListener("mouseup", onMouseUp);
    };
    const [editorHtml, setEditorHtml] = useState<string>(
        `<h1>Bem-vindo ao GIPP DOCs</h1><p>Este é o seu editor de texto oficial do sistema GIPP. Funciona com as mesmas bases do <strong>Google Docs</strong> e <strong>Microsoft Word</strong>.</p><p><br/></p><ul><li>Edite textos livremente, insira imagens, listas e links.</li><li>Salve o documento no seu computador com a extensão nativa <code>.gdoc</code>.</li><li>Abra arquivos <code>.gdoc</code> ou <code>.html</code> diretamente do seu disco local para continuar editando.</li></ul><p><br/></p><p><em>Use a barra de ferramentas acima para estilizar este documento!</em>`
    );

    useEffect(() => {
        if (editorRef.current) {
            const safeHtml = sanitizeHtml(editorHtml);
            if (editorRef.current.innerHTML !== safeHtml) {
                editorRef.current.innerHTML = safeHtml;
            }
            updateDocumentStats();
        }
    }, [editorKey, editorHtml]);

    const handleEditorInput = () => {
        if (editorRef.current) {
            setEditorHtml(editorRef.current.innerHTML);
        }
        updateDocumentStats();
    };

    const { addToast, osTheme, setView, globalOpenFile, setGlobalOpenFile } = useContext(ChurchContext);

    const getFullscreenClasses = () => {
        if (!isFullscreen) return 'max-h-full min-h-[400px] rounded-2xl relative z-10';
        return 'fixed inset-0 z-[9999] rounded-none w-screen h-screen bg-[#f8f9fa]';
    };

    const formatDoc = (cmd: string, value: string | undefined = undefined) => {
        if (value) {
            document.execCommand(cmd, false, value);
        } else {
            document.execCommand(cmd);
        }
        if (editorRef.current) {
            setEditorHtml(editorRef.current.innerHTML);
            updateDocumentStats();
        }
        editorRef.current?.focus();
    };

    const handleSaveFile = () => {
        if (!editorRef.current) return;
        const content = editorRef.current.innerHTML;
        const blob = new Blob([content], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName}.gdoc`;
        a.click();
        URL.revokeObjectURL(url);
        addToast("Documento salvo no computador com sucesso!", "success");
    };

    const processFile = async (file: File) => {
        const ext = file.name.split('.').pop()?.toLowerCase();
        
        if (ext === 'doc') {
            addToast("O formato .doc antigo não é suportado. Por favor, salve como .docx e tente novamente.", "error");
            return;
        }

        if (ext === 'docx') {
            try {
                addToast("Abrindo documento do Word...", "info");
                const mammothMod: any = await import('mammoth');
                const mammoth = mammothMod?.default || mammothMod;
                const arrayBuffer = await file.arrayBuffer();
                const result = await mammoth.convertToHtml({ arrayBuffer });
                const html = sanitizeHtml(result.value || '<p></p>');
                setFileName(file.name.replace(/\.[^/.]+$/, ""));
                setEditorHtml(html);
                setEditorKey(k => k + 1);
                if (editorRef.current) {
                    editorRef.current.innerHTML = html;
                }
                addToast("Documento do Word aberto com sucesso!", "success");
            } catch (error: any) {
                console.error("Erro ao ler DOCX:", error);
                addToast(error.message || "Erro ao abrir arquivo do Word.", "error");
            }
        } else {
            const reader = new FileReader();
            reader.onload = (event) => {
                const html = sanitizeHtml((event.target?.result as string) || '');
                setFileName(file.name.replace(/\.[^/.]+$/, ""));
                setEditorHtml(html);
                setEditorKey(k => k + 1);
                if (editorRef.current) {
                    editorRef.current.innerHTML = html;
                }
                addToast("Documento aberto com sucesso!", "success");
            };
            reader.readAsText(file);
        }
    };

    const lastProcessedFileRef = useRef<File | null>(null);

    useEffect(() => {
        if (initialFile && initialFile !== lastProcessedFileRef.current) {
            lastProcessedFileRef.current = initialFile;
            processFile(initialFile);
        }
    }, [initialFile]);

    useEffect(() => {
        if (globalOpenFile && globalOpenFile.type === 'docs' && globalOpenFile.file !== lastProcessedFileRef.current) {
            const file = globalOpenFile.file;
            lastProcessedFileRef.current = file;
            setGlobalOpenFile(null);
            processFile(file);
        }
    }, [globalOpenFile, setGlobalOpenFile]);

    const handleOpenFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        const ext = file.name.split('.').pop()?.toLowerCase();
        
        if (['xlsx', 'xls', 'csv', 'gplan', 'json'].includes(ext || '')) {
            setGlobalOpenFile({ file, type: 'sheets' });
            
        } else {
            processFile(file);
        }
        
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const triggerFileOpen = () => {
        fileInputRef.current?.click();
    };

    const loadDocTemplate = (type: string) => {
        let html = '';
        if (type === 'carta_recomendacao') {
            setFileName('Carta_de_Recomendacao_Membro');
            html = `
                <div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
                    <div style="text-align: center; border-bottom: 2px solid #1e3a8a; padding-bottom: 15px; margin-bottom: 25px;">
                        <h2 style="color: #1e3a8a; margin: 0; font-size: 22px; text-transform: uppercase;">ASSEMBLEIA DE DEUS - MINISTÉRIO LOCAL</h2>
                        <p style="margin: 5px 0 0; font-size: 13px; color: #475569;">Secretaria Geral &bull; Carta de Recomendação Eclesiástica</p>
                    </div>
                    <p style="text-align: right; font-size: 13px; color: #64748b; margin-bottom: 30px;">
                        Data: ${new Date().toLocaleDateString('pt-BR')}
                    </p>
                    <p style="font-size: 15px;"><strong>À AMADA IGREJA EM:</strong> _____________________________________</p>
                    <p style="font-size: 15px;"><strong>AOS CUIDADOS DO PASTOR:</strong> _________________________________</p>
                    <br/>
                    <p style="font-size: 15px; text-align: justify; text-indent: 30px;">
                        Saudações no Senhor Jesus Cristo!
                    </p>
                    <p style="font-size: 15px; text-align: justify; text-indent: 30px;">
                        Pela presente, recomendamos a vocês o(a) nosso(a) amado(a) irmão(ã) <strong>[NOME DO MEMBRO]</strong>, portador(a) do Rol de Membro nº <strong>[000]</strong>, o(a) qual se encontra em plena comunhão com esta igreja, cumprindo pontualmente com seus deveres cristãos e morais.
                    </p>
                    <p style="font-size: 15px; text-align: justify; text-indent: 30px;">
                        Solicitamos que o(a) recebam no Senhor como convém aos santos e lhe prestem o auxílio de que necessitar no desempenho de suas atividades espirituais.
                    </p>
                    <br/><br/>
                    <div style="margin-top: 60px; text-align: center;">
                        <p style="margin: 0;">____________________________________________________</p>
                        <p style="margin: 5px 0 0; font-weight: bold; color: #1e3a8a;">PASTOR PRESIDENTE / SECRETÁRIO</p>
                        <p style="margin: 0; font-size: 12px; color: #64748b;">Assembleia de Deus &bull; Registro Geral</p>
                    </div>
                </div>
            `;
        } else if (type === 'oficio_pastoral') {
            setFileName('Oficio_Pastoral_Oficial');
            html = `
                <div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
                    <div style="text-align: center; border-bottom: 2px solid #065f46; padding-bottom: 15px; margin-bottom: 25px;">
                        <h2 style="color: #065f46; margin: 0; font-size: 20px; text-transform: uppercase;">IGREJA EVANGÉLICA ASSEMBLEIA DE DEUS</h2>
                        <p style="margin: 5px 0 0; font-size: 12px; color: #475569;">Gabinete da Presidência &bull; Ofício nº 001/${new Date().getFullYear()}</p>
                    </div>
                    <p style="text-align: right; font-size: 13px; color: #64748b;">Cidade/UF, ${new Date().toLocaleDateString('pt-BR')}</p>
                    <br/>
                    <p style="font-size: 14px;"><strong>Ao(À) Ilmo(a). Sr(a).:</strong> [Nome do Destinatário]</p>
                    <p style="font-size: 14px;"><strong>Cargo/Instituição:</strong> [Órgão / Empresa / Prefeitura]</p>
                    <p style="font-size: 14px;"><strong>Assunto:</strong> Solicitação de Espaço / Apoio Institucional</p>
                    <br/>
                    <p style="font-size: 14px; text-align: justify;">Prezado(a) Senhor(a),</p>
                    <p style="font-size: 14px; text-align: justify; text-indent: 30px;">
                        Vimos por meio deste, respeitosamente, cumprimentá-lo(a) e solicitar a Vossa Senhoria autorização/colaboração para a realização do evento evangelístico e social denominado <strong>"[NOME DO EVENTO]"</strong>, que ocorrerá no dia <strong>[DATA]</strong>, das <strong>[HORÁRIO]</strong>, no local <strong>[ENDEREÇO/LOCAL]</strong>.
                    </p>
                    <p style="font-size: 14px; text-align: justify; text-indent: 30px;">
                        Certos de contarmos com a vossa valiosa atenção e apoio a esta causa de relevante valor social e comunitário, renovamos nossos protestos de elevada estima e consideração.
                    </p>
                    <br/><br/>
                    <div style="margin-top: 50px; text-align: center;">
                        <p style="margin: 0;">____________________________________________________</p>
                        <p style="margin: 5px 0 0; font-weight: bold; color: #065f46;">PASTOR PRESIDENTE / DIRETORIA</p>
                    </div>
                </div>
            `;
        } else if (type === 'ata_reuniao') {
            setFileName('Ata_Reuniao_Diretoria');
            html = `
                <div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
                    <h2 style="text-align: center; color: #334155; text-transform: uppercase; margin-bottom: 20px;">ATA DE REUNIÃO DE DIRETORIA E CONSELHO</h2>
                    <p style="font-size: 14px; text-align: justify; text-indent: 30px;">
                        Aos <strong>${new Date().getDate()}</strong> dias do mês de <strong>${new Date().toLocaleString('pt-BR', { month: 'long' })}</strong> do ano de <strong>${new Date().getFullYear()}</strong>, às <strong>19h30min</strong>, na sede social da Igreja, reuniu-se a Diretoria Executiva sob a presidência do Pastor <strong>[NOME DO PASTOR]</strong>, para deliberar sobre a seguinte Ordem do Dia:
                    </p>
                    <ol style="font-size: 14px; margin-left: 20px;">
                        <li>Aprovação do Balancete Financeiro do Trimestre;</li>
                        <li>Planejamento do Congresso Anual de Missões;</li>
                        <li>Manutenção e Obras na Nave do Templo Principal.</li>
                    </ol>
                    <p style="font-size: 14px; text-align: justify; text-indent: 30px;">
                        Após as orações iniciais e leitura bíblica devocional, o Presidente abriu a sessão concedendo a palavra ao Tesoureiro, que apresentou o relatório de receitas e despesas. Submetido a voto, o balancete foi aprovado por unanimidade. Nada mais havendo a tratar, encerrou-se a reunião com a oração final.
                    </p>
                    <br/>
                    <div style="margin-top: 40px; display: flex; justify-content: space-around; text-align: center;">
                        <div>
                            <p style="margin:0;">_______________________________</p>
                            <p style="margin:5px 0 0; font-size:12px; font-weight:bold;">1º Secretário</p>
                        </div>
                        <div>
                            <p style="margin:0;">_______________________________</p>
                            <p style="margin:5px 0 0; font-size:12px; font-weight:bold;">Pastor Presidente</p>
                        </div>
                    </div>
                </div>
            `;
        } else if (type === 'certificado_batismo') {
            setFileName('Certificado_Apresentacao_Batismo');
            html = `
                <div style="font-family: Georgia, serif; padding: 30px; border: 8px double #1e3a8a; text-align: center; background-color: #fcfcfd;">
                    <h1 style="color: #1e3a8a; margin: 0; font-size: 28px; text-transform: uppercase; letter-spacing: 2px;">CERTIFICADO DE BATISMO NAS ÁGUAS</h1>
                    <p style="font-style: italic; color: #64748b; margin-top: 5px;">"Quem crer e for batizado será salvo" - Marcos 16:16</p>
                    <br/><br/>
                    <p style="font-size: 18px; line-height: 1.8;">
                        Certificamos para os devidos fins eclesiais que o(a) irmão(ã)
                    </p>
                    <h2 style="color: #065f46; font-size: 26px; border-bottom: 2px solid #065f46; display: inline-block; padding: 0 30px 5px; margin: 10px 0;">
                        [NOME DO BATIZANDO]
                    </h2>
                    <p style="font-size: 16px; line-height: 1.8;">
                        desceu às águas batismais em profissão pública de sua fé no Senhor Jesus Cristo, no dia <strong>${new Date().toLocaleDateString('pt-BR')}</strong>, tornando-se membro da Igreja Evangélica Assembleia de Deus.
                    </p>
                    <br/><br/>
                    <div style="margin-top: 40px; display: flex; justify-content: space-around;">
                        <div>
                            <p style="margin:0;">________________________________________</p>
                            <p style="margin:5px 0 0; font-weight:bold; color: #1e3a8a;">PASTOR MINISTRANTE</p>
                        </div>
                    </div>
                </div>
            `;
        } else if (type === 'regimento_interno') {
            setFileName('Regimento_Interno_Departamento');
            html = `
                <div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
                    <h2 style="text-align: center; color: #1e3a8a; text-transform: uppercase;">REGIMENTO INTERNO - DEPARTAMENTO DE MOCIDADE / EBD</h2>
                    <h4 style="text-align: center; color: #64748b; margin-top: -10px;">Diretrizes e Normas de Conduta Operacional</h4>
                    <br/>
                    <p style="font-size: 14px;"><strong>CAPÍTULO I - DOS OBJETIVOS</strong></p>
                    <p style="font-size: 13px; text-align: justify; text-indent: 20px;">
                        Art. 1º - O presente regimento visa disciplinar as atividades espirituais, musicais, pedagógicas e administrativas do departamento no âmbito desta congregação.
                    </p>
                    <p style="font-size: 14px;"><strong>CAPÍTULO II - DOS DEVERES DOS INTEGRANTES</strong></p>
                    <ul style="font-size: 13px;">
                        <li>Pontualidade nos ensaios e escala de cultos;</li>
                        <li>Zelo pelos instrumentos musicais, uniformes e material didático;</li>
                        <li>Testemunho cristão condizente com a Declaração de Fé da CGADB.</li>
                    </ul>
                </div>
            `;
        }

        if (html) {
            const safeTemplate = sanitizeHtml(html);
            setEditorHtml(safeTemplate);
            setEditorKey(k => k + 1);
            if (editorRef.current) {
                editorRef.current.innerHTML = safeTemplate;
            }
            addToast("Modelo eclesiástico carregado com sucesso!", "success");
        }
    };

    const exportToDocx = async () => {
        if (!editorRef.current) return;
        
        try {
            const docxModule = await import('docx');
            const DocxDocument = docxModule.Document || (docxModule as any).default?.Document;
            const DocxPacker = docxModule.Packer || (docxModule as any).default?.Packer;
            const DocxParagraph = docxModule.Paragraph || (docxModule as any).default?.Paragraph;
            const DocxTextRun = docxModule.TextRun || (docxModule as any).default?.TextRun;
            const DocxHeadingLevel = docxModule.HeadingLevel || (docxModule as any).default?.HeadingLevel;
            const DocxAlignmentType = docxModule.AlignmentType || (docxModule as any).default?.AlignmentType;

            if (!DocxDocument || !DocxPacker) {
                throw new Error("Biblioteca docx não pôde ser instanciada.");
            }
            
            const parseNode = (node: ChildNode): any => {
                if (node.nodeName === 'P' || node.nodeName === 'DIV' || node.nodeName === 'H1' || node.nodeName === 'H2' || node.nodeName === 'H3' || node.nodeName === 'H4' || node.nodeName === 'H5' || node.nodeName === 'H6' || node.nodeName === 'LI') {
                    const textRuns: any[] = [];
                    
                    const extractText = (currNode: ChildNode, isBold = false, isItalic = false, isUnderline = false) => {
                        if (currNode.nodeType === Node.TEXT_NODE) {
                            if (currNode.textContent && currNode.textContent.trim()) {
                                textRuns.push(new DocxTextRun({
                                    text: currNode.textContent,
                                    bold: isBold,
                                    italics: isItalic,
                                    underline: isUnderline ? {} : undefined,
                                }));
                            }
                        } else {
                            const nodeName = currNode.nodeName.toLowerCase();
                            const newBold = isBold || nodeName === 'b' || nodeName === 'strong';
                            const newItalic = isItalic || nodeName === 'i' || nodeName === 'em';
                            const newUnderline = isUnderline || nodeName === 'u';
                            
                            currNode.childNodes.forEach(child => extractText(child, newBold, newItalic, newUnderline));
                        }
                    };
                    
                    extractText(node);
                    
                    let heading = undefined;
                    if (node.nodeName === 'H1') heading = DocxHeadingLevel.HEADING_1;
                    if (node.nodeName === 'H2') heading = DocxHeadingLevel.HEADING_2;
                    if (node.nodeName === 'H3') heading = DocxHeadingLevel.HEADING_3;
                    if (node.nodeName === 'H4') heading = DocxHeadingLevel.HEADING_4;
                    if (node.nodeName === 'H5') heading = DocxHeadingLevel.HEADING_5;
                    if (node.nodeName === 'H6') heading = DocxHeadingLevel.HEADING_6;
                    
                    let alignment: any = DocxAlignmentType.LEFT;
                    const style = (node as HTMLElement).style;
                    if (style?.textAlign === 'center') alignment = DocxAlignmentType.CENTER;
                    if (style?.textAlign === 'right') alignment = DocxAlignmentType.RIGHT;
                    if (style?.textAlign === 'justify') alignment = DocxAlignmentType.JUSTIFIED;

                    if (textRuns.length > 0) {
                        return new DocxParagraph({
                            children: textRuns,
                            heading: heading,
                            alignment: alignment,
                        });
                    }
                }
                return null;
            };

            const paragraphs: any[] = [];
            editorRef.current.childNodes.forEach(child => {
                const p = parseNode(child);
                if (p) paragraphs.push(p);
            });

            const mmToTwips = (mm: number) => Math.round(mm * 56.7);

            const doc = new DocxDocument({
                sections: [{
                    properties: {
                        page: {
                            margin: {
                                top: mmToTwips(margins.top),
                                right: mmToTwips(margins.right),
                                bottom: mmToTwips(margins.bottom),
                                left: mmToTwips(margins.left),
                            },
                        },
                    },
                    children: paragraphs.length > 0 ? paragraphs : [new DocxParagraph("Documento vazio")],
                }]
            });

            const blob = await DocxPacker.toBlob(doc);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${fileName}.docx`;
            a.click();
            window.URL.revokeObjectURL(url);
            addToast("Documento exportado para DOCX com sucesso!", "success");
        } catch (error) {
            console.error("Erro ao exportar DOCX:", error);
            addToast("Erro ao exportar documento para DOCX.", "error");
        }
    };

    const insertVariable = (variable: string) => {
        if (!variable) return;
        formatDoc('insertText', variable);
    };

    const applyDocumentTemplate = (templateType: string) => {
        if (!editorRef.current) return;
        let html = '';
        if (templateType === 'declaracao') {
            setFileName('Declaração de Membresia');
            html = `
                <div style="text-align: center; font-family: Arial, sans-serif; padding: 10px;">
                    <h2 style="color: #1e3a8a; margin-bottom: 4px; font-size: 22px;">IGREJA EVANGÉLICA ASSEMBLEIA DE DEUS</h2>
                    <p style="font-size: 13px; color: #475569; margin-top: 0; font-weight: bold;">{NOME_IGREJA}</p>
                    <div style="height: 2px; background: linear-gradient(to right, #2563eb, #3b82f6); margin: 20px 0;"></div>
                    <h3 style="letter-spacing: 2px; text-transform: uppercase; color: #0f172a; margin-top: 25px; font-size: 18px;">DECLARAÇÃO DE MEMBRESIA E COMUNHÃO</h3>
                </div>
                <br/>
                <p style="font-size: 15px; line-height: 1.8; text-align: justify; text-indent: 40px;">
                    Declaramos para os devidos fins que o(a) irmão(ã) <strong>{NOME_MEMBRO}</strong>, inscrito(a) sob o CPF nº <strong>{CPF_MEMBRO}</strong>, reside nesta cidade e é membro em plena comunhão com esta igreja local, desempenhando o cargo de <strong>{CARGO_MEMBRO}</strong>, nada havendo que desabone sua conduta cristã, moral e ético-religiosa.
                </p>
                <p style="font-size: 15px; line-height: 1.8; text-align: justify; text-indent: 40px;">
                    Por ser verdade, firmamos a presente declaração sob a graça do Nosso Senhor Jesus Cristo.
                </p>
                <br/><br/>
                <p style="text-align: right; font-size: 14px;">Emitido em: <strong>{DATA_ATUAL}</strong></p>
                <br/><br/><br/>
                <div style="text-align: center;">
                    <p style="border-top: 1px solid #94a3b8; width: 280px; margin: 0 auto; padding-top: 8px; font-weight: bold; color: #1e293b;">{NOME_PASTOR}</p>
                    <p style="font-size: 13px; color: #64748b; margin-top: 2px;">Pastor Presidente</p>
                </div>
            `;
        } else if (templateType === 'recomendacao') {
            setFileName('Carta de Recomendação');
            html = `
                <div style="text-align: center; font-family: Arial, sans-serif;">
                    <h2 style="color: #065f46; margin-bottom: 2px; font-size: 22px;">CARTA DE RECOMENDAÇÃO PASTORAL</h2>
                    <p style="font-size: 13px; color: #047857; font-weight: bold;">{NOME_IGREJA}</p>
                    <div style="height: 2px; background: #10b981; margin: 15px 0;"></div>
                </div>
                <br/>
                <p style="text-align: justify; line-height: 1.8; font-size: 15px;">
                    À amada e respeitável Igreja de Nosso Senhor Jesus Cristo,
                </p>
                <p style="text-indent: 35px; text-align: justify; line-height: 1.8; font-size: 15px;">
                    Saudações no Senhor! Recomendamos-vos no Senhor nosso(a) amado(a) irmão(ã) <strong>{NOME_MEMBRO}</strong>, que se ausenta temporariamente deste aprisco pastoral. O(A) mesmo(a) é pessoa de conduta ilibada, fiel dízimista, e comungante da sã doutrina ministrada por esta igreja.
                </p>
                <br/><br/>
                <p style="text-align: right; font-size: 14px;">Data: <strong>{DATA_ATUAL}</strong></p>
                <br/><br/><br/>
                <div style="text-align: center;">
                    <p style="border-top: 1px solid #059669; width: 280px; margin: 0 auto; padding-top: 8px; font-weight: bold;">{NOME_PASTOR}</p>
                    <p style="font-size: 13px; color: #047857;">Pastor Presidente</p>
                </div>
            `;
        } else if (templateType === 'ata') {
            setFileName('Ata de Reunião');
            html = `
                <div style="font-family: Arial, sans-serif;">
                    <h2 style="text-align: center; color: #1e293b; font-size: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px;">ATA DA REUNIÃO DA DIRETORIA EXECUTIVA</h2>
                    <br/>
                    <p style="text-align: justify; line-height: 1.8; text-indent: 30px;">
                        Aos vinte dias do mês corrente, às dezenove horas, na sede da <strong>{NOME_IGREJA}</strong>, sob a presidência do Pastor <strong>{NOME_PASTOR}</strong>, reuniram-se os membros da diretoria executiva para deliberar sobre a seguinte ordem do dia:
                    </p>
                    <ol style="line-height: 1.8; font-size: 14px; margin-left: 20px;">
                        <li>Aprovação do balancete financeiro e relatórios da tesouraria;</li>
                        <li>Planejamento das festividades do próximo semestre e Escola Bíblica de Férias;</li>
                        <li>Manutenção predial das instalações e aquisição de equipamentos de som.</li>
                    </ol>
                    <p style="text-align: justify; line-height: 1.8; text-indent: 30px;">
                        Nada mais havendo a tratar, a reunião foi encerrada com oração e a presente ata foi lavrada para posterior assinatura dos presentes.
                    </p>
                    <br/><br/>
                    <p style="text-align: right;">{DATA_ATUAL}</p>
                </div>
            `;
        } else if (templateType === 'oficio') {
            setFileName('Ofício Pastoral');
            html = `
                <div style="font-family: Arial, sans-serif;">
                    <div style="text-align: center; border-bottom: 2px solid #3b82f6; padding-bottom: 10px;">
                        <h2 style="color: #1e3a8a; margin: 0; font-size: 20px;">{NOME_IGREJA}</h2>
                        <p style="font-size: 12px; color: #64748b; margin: 2px 0 0 0;">Gabinete da Presidência - Ofício Nº _____/2026</p>
                    </div>
                    <br/>
                    <p style="text-align: right; font-size: 14px;">Data: <strong>{DATA_ATUAL}</strong></p>
                    <br/>
                    <p style="font-weight: bold; font-size: 14px; color: #0f172a;">Aos Cuidados de: _____________________________________</p>
                    <p style="font-size: 14px; color: #475569;">Assunto: Solicitação / Convocação Oficial</p>
                    <br/>
                    <p style="text-align: justify; line-height: 1.8; text-indent: 30px;">
                        Vimos por meio deste apresentar nossas cordiais saudações no Senhor Jesus e solicitar vossa preciosa colaboração no tocante a ____________________________________________________________________.
                    </p>
                    <br/><br/><br/>
                    <div style="text-align: center;">
                        <p style="border-top: 1px solid #94a3b8; width: 280px; margin: 0 auto; padding-top: 8px; font-weight: bold;">{NOME_PASTOR}</p>
                        <p style="font-size: 13px; color: #64748b;">Pastor Presidente</p>
                    </div>
                </div>
            `;
        }
        if (html) {
            const safeDoc = sanitizeHtml(html);
            editorRef.current.innerHTML = safeDoc;
            setEditorHtml(safeDoc);
            addToast("Modelo de documento carregado com sucesso!", "success");
        }
    };

    const insertTable = (rows: number = 3, cols: number = 3) => {
        let tableHtml = '<table style="width: 100%; border-collapse: collapse; margin: 15px 0; font-size: 14px;">';
        for (let r = 0; r < rows; r++) {
            tableHtml += '<tr>';
            for (let c = 0; c < cols; c++) {
                if (r === 0) {
                    tableHtml += `<th style="border: 1px solid #cbd5e1; background: #2563eb; color: white; padding: 10px; text-align: left;">Cabeçalho ${c+1}</th>`;
                } else {
                    tableHtml += `<td style="border: 1px solid #cbd5e1; padding: 8px;">Item ${r},${c+1}</td>`;
                }
            }
            tableHtml += '</tr>';
        }
        tableHtml += '</table><p><br/></p>';
        formatDoc('insertHTML', tableHtml);
    };

    const insertCallout = () => {
        const calloutHtml = `
            <div style="border-left: 4px solid #2563eb; background-color: #eff6ff; padding: 12px 16px; border-radius: 0 8px 8px 0; margin: 15px 0; font-size: 14px; color: #1e40af;">
                <strong>💡 Nota Pastoral / Destaque:</strong> Insira aqui uma observação importante ou versículo bíblico relevante para o documento.
            </div>
            <p><br/></p>
        `;
        formatDoc('insertHTML', calloutHtml);
    };

    const insertOfficialHeader = () => {
        const headerHtml = `
            <div style="text-align: center; border-bottom: 3px double #1e3a8a; padding-bottom: 12px; margin-bottom: 20px; font-family: Arial, sans-serif;">
                <div style="font-size: 11px; font-weight: bold; color: #1e3a8a; letter-spacing: 1.5px; text-transform: uppercase;">Ministério do Belém / Convenção Geral CGADB</div>
                <h1 style="color: #1e3a8a; margin: 4px 0; font-size: 22px; font-weight: 800; letter-spacing: 0.5px;">IGREJA EVANGÉLICA ASSEMBLEIA DE DEUS</h1>
                <p style="font-size: 13px; font-weight: bold; color: #334155; margin: 2px 0;">{NOME_IGREJA}</p>
                <p style="font-size: 11px; color: #64748b; margin: 0;">CNPJ: 00.000.000/0001-00 • Sede Administrativa Central</p>
            </div>
            <p><br/></p>
        `;
        formatDoc('insertHTML', headerHtml);
    };

    const insertSignatureBlock = () => {
        const signatureHtml = `
            <br/><br/>
            <div style="display: flex; justify-content: space-around; text-align: center; margin-top: 30px; font-family: Arial, sans-serif;">
                <div style="width: 250px;">
                    <p style="border-top: 1.5px solid #334155; padding-top: 6px; font-weight: bold; font-size: 13px; color: #0f172a; margin-bottom: 2px;">{NOME_PASTOR}</p>
                    <p style="font-size: 11px; color: #64748b; margin: 0;">Pastor Presidente</p>
                    <p style="font-size: 10px; color: #94a3b8; margin-top: 2px;">CGADB / CONFRADESP</p>
                </div>
                <div style="width: 250px;">
                    <p style="border-top: 1.5px solid #334155; padding-top: 6px; font-weight: bold; font-size: 13px; color: #0f172a; margin-bottom: 2px;">1º Secretário Executivo</p>
                    <p style="font-size: 11px; color: #64748b; margin: 0;">Secretaria Geral de Membresia</p>
                </div>
            </div>
            <p><br/></p>
        `;
        formatDoc('insertHTML', signatureHtml);
    };

    const handlePrint = () => {
        if (!editorRef.current) return;
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
                <html>
                    <head>
                        <title>${fileName}</title>
                        <style>
                            @page {
                                margin: ${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm;
                            }
                            body { font-family: Arial, sans-serif; padding: 10px; }
                            table { border-collapse: collapse; width: 100%; }
                            table, th, td { border: 1px solid #94a3b8; }
                            th, td { padding: 8px; text-align: left; }
                            @media print {
                                button { display: none; }
                            }
                        </style>
                    </head>
                    <body>
                        ${editorRef.current.innerHTML}
                        <script>
                            window.onload = () => { window.print(); window.close(); }
                        </script>
                    </body>
                </html>
            `);
            printWindow.document.close();
        }
    };

    const handleZoomIn = () => setZoom(z => Math.min(200, z + 10));
    const handleZoomOut = () => setZoom(z => Math.max(50, z - 10));

    if (isMinimized) {
        return (
            <div className="fixed bottom-4 right-4 z-[200] bg-white/95 dark:bg-slate-900 backdrop-blur border border-slate-300 dark:border-slate-700 shadow-2xl rounded-2xl p-3 flex items-center gap-3 animate-bounce-short font-sans">
                <div className="w-9 h-9 bg-blue-600 text-white rounded-xl flex items-center justify-center font-bold shadow-md p-1">
                    <GippDocsIcon size={22} />
                </div>
                <div>
                    <div className="font-bold text-xs text-slate-800 dark:text-slate-100 truncate max-w-[200px]">{fileName}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Documento Minimizado</div>
                </div>
                <button 
                    onClick={() => setIsMinimized(false)} 
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                >
                    Restaurar
                </button>
                <button 
                    onClick={() => setView('dashboard')} 
                    className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-500 dark:text-slate-400 transition-colors"
                    title="Fechar"
                >
                    <X size={16} />
                </button>
            </div>
        );
    }

    return (
        <div 
            ref={containerRef}
            onMouseDown={handleWindowFocus}
            onClick={handleWindowFocus}
            style={
                !isFullscreen
                    ? {
                            width: typeof windowSize.width === 'number' ? `${windowSize.width}px` : windowSize.width,
                            height: typeof windowSize.height === 'number' ? `${windowSize.height}px` : windowSize.height,
                            maxHeight: '100%',
                            maxWidth: '100%',
                            transform: `translate(${windowPosition.x}px, ${windowPosition.y}px)`,
                            zIndex: zIndex,
                        }
                    : { zIndex: 9999 }
            }
            className={`flex flex-col bg-[#f8f9fa] dark:bg-slate-800/50 overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 animate-entrance font-sans mx-auto relative ${getFullscreenClasses()}`}
        >
            {/* Microsoft Word Style Initial Splash Screen Overlay */}
            <AnimatePresence>
                {showSplashScreen && (
                    <motion.div
                        initial={{ opacity: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        transition={{ duration: 0.4 }}
                        className="absolute inset-0 z-[10000] bg-gradient-to-br from-[#185abd] via-[#103f8a] to-[#0a2858] text-white flex flex-col items-center justify-between p-8 rounded-2xl shadow-2xl select-none"
                    >
                        <div className="w-full flex justify-between items-center text-xs opacity-75 font-mono">
                            <span>GIPP OFFICE 2026</span>
                            <span>WORD PROFISSIONAL</span>
                        </div>

                        <div className="flex flex-col items-center text-center my-auto max-w-md">
                            <motion.div 
                                initial={{ scale: 0.8, rotate: -5 }}
                                animate={{ scale: [0.9, 1.05, 1], rotate: [ -5, 2, 0 ] }}
                                transition={{ duration: 0.8, ease: "easeOut" }}
                                className="w-24 h-24 bg-white/10 backdrop-blur-md rounded-3xl border border-white/20 flex items-center justify-center p-4 mb-6 shadow-2xl relative group cursor-pointer"
                                onClick={() => setShowSplashScreen(false)}
                            >
                                <div className="absolute inset-0 rounded-3xl bg-blue-400/20 blur-xl"></div>
                                <GippDocsIcon size={56} className="relative z-10 text-white drop-shadow-md" />
                            </motion.div>

                            <h1 className="text-3xl font-extrabold tracking-tight mb-2 text-white font-sans drop-shadow">
                                GIPP Docs
                            </h1>
                            <p className="text-blue-100 text-sm font-medium mb-8">
                                Processador de Documentos Pastorais & Atas Oficiais
                            </p>

                            {/* Progress Bar */}
                            <div className="w-full bg-black/30 h-2 rounded-full overflow-hidden border border-white/10 mb-3 shadow-inner">
                                <motion.div 
                                    className="h-full bg-gradient-to-r from-blue-300 via-white dark:via-slate-900 to-blue-200 rounded-full"
                                    style={{ width: `${splashProgress}%` }}
                                    transition={{ duration: 0.15 }}
                                />
                            </div>

                            <div className="text-xs text-blue-200 font-medium h-5 flex items-center justify-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-blue-300"></span>
                                {splashMessages[splashMessageIndex]}
                            </div>
                        </div>

                        <button 
                            onClick={() => setShowSplashScreen(false)}
                            className="text-[11px] text-blue-200/80 hover:text-white underline underline-offset-4 transition-colors font-medium cursor-pointer"
                        >
                            Clique para iniciar imediatamente ➔
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Top Bar (Docs style) */}
            <div 
                className="flex items-center px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 select-none cursor-move"
                onMouseDown={handleDragMouseDown}
            >
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center mr-3 shrink-0 shadow-sm p-1.5">
                    <GippDocsIcon size={26} />
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex items-center">
                        <input 
                            type="text" 
                            value={fileName}
                            onChange={(e) => setFileName(e.target.value)}
                            className="font-medium text-slate-800 dark:text-slate-100 text-lg px-2 py-0.5 border border-transparent hover:border-slate-300 dark:hover:border-slate-600 rounded focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none w-auto max-w-[300px] truncate bg-transparent transition-all"
                        />
                        <div className="flex ml-4 space-x-1 text-slate-500 dark:text-slate-400">
                            <button className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors tooltip-trigger" title="Estrela"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg></button>
                            <button className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors tooltip-trigger" title="Mover para pasta"><FolderOpen size={18} /></button>
                            <button className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors tooltip-trigger" title="Status do documento"><FileCheck size={18} /></button>
                        </div>
                    </div>
                    {/* Menus Dropdown (Estilo Windows/Office) */}
                    <div className="flex space-x-1 mt-0.5 text-[13px] text-slate-700 dark:text-slate-200 gipp-docs-menu-container relative z-[100]">
                        {/* ARQUIVO */}
                        <div className="relative">
                            <button 
                                className={`px-2.5 py-1 rounded transition-colors ${activeMenu === 'arquivo' ? 'bg-slate-200 dark:bg-slate-700 font-semibold text-slate-900 dark:text-slate-100' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                onClick={() => setActiveMenu(activeMenu === 'arquivo' ? null : 'arquivo')}
                                onMouseEnter={() => activeMenu && setActiveMenu('arquivo')}
                            >
                                Arquivo
                            </button>
                            {activeMenu === 'arquivo' && (
                                <div className="absolute top-full left-0 mt-1 w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1.5 z-[200] text-xs font-sans text-slate-700 dark:text-slate-200 divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in zoom-in-95 duration-100">
                                    <div className="py-1">
                                        <button onClick={() => { setEditorHtml('<p><br/></p>'); setFileName('Novo Documento'); setEditorKey(k => k + 1); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><FileText size={15} className="text-blue-600 dark:text-blue-400" /> Novo Documento</span>
                                            <span className="text-[10px] text-slate-400 font-mono">Ctrl+N</span>
                                        </button>
                                        <button onClick={() => { triggerFileOpen(); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><FolderOpen size={15} className="text-amber-600 dark:text-amber-400" /> Abrir Arquivo...</span>
                                            <span className="text-[10px] text-slate-400 font-mono">Ctrl+O</span>
                                        </button>
                                    </div>
                                    <div className="py-1">
                                        <button onClick={() => { handleSaveFile(); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Save size={15} className="text-emerald-600 dark:text-emerald-400" /> Salvar (.GDOC)</span>
                                            <span className="text-[10px] text-slate-400 font-mono">Ctrl+S</span>
                                        </button>
                                        <button onClick={() => { exportToDocx(); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><FileBox size={15} className="text-indigo-600 dark:text-indigo-400" /> Exportar para Word (.DOCX)</span>
                                        </button>
                                    </div>
                                    <div className="py-1">
                                        <button onClick={() => { handlePrint(); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Printer size={15} className="text-slate-600 dark:text-slate-300" /> Imprimir Documento...</span>
                                            <span className="text-[10px] text-slate-400 font-mono">Ctrl+P</span>
                                        </button>
                                        <button onClick={() => { setIsFullscreen(!isFullscreen); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Maximize size={15} className="text-slate-600 dark:text-slate-300" /> Visualizar / Tela Cheia</span>
                                            <span className="text-[10px] text-slate-400 font-mono">F11</span>
                                        </button>
                                    </div>
                                    <div className="py-1">
                                        <button onClick={() => { setView('dashboard'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-700 dark:hover:text-rose-300 flex items-center justify-between transition-colors text-rose-600 dark:text-rose-400 font-medium">
                                            <span className="flex items-center gap-2.5"><X size={15} /> Fechar / Sair</span>
                                            <span className="text-[10px] text-rose-400 font-mono">Alt+F4</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* EDITAR */}
                        <div className="relative">
                            <button 
                                className={`px-2.5 py-1 rounded transition-colors ${activeMenu === 'editar' ? 'bg-slate-200 dark:bg-slate-700 font-semibold text-slate-900 dark:text-slate-100' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                onClick={() => setActiveMenu(activeMenu === 'editar' ? null : 'editar')}
                                onMouseEnter={() => activeMenu && setActiveMenu('editar')}
                            >
                                Editar
                            </button>
                            {activeMenu === 'editar' && (
                                <div className="absolute top-full left-0 mt-1 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1.5 z-[200] text-xs font-sans text-slate-700 dark:text-slate-200 divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in zoom-in-95 duration-100">
                                    <div className="py-1">
                                        <button onClick={() => { formatDoc('undo'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Undo size={15} /> Desfazer</span>
                                            <span className="text-[10px] text-slate-400 font-mono">Ctrl+Z</span>
                                        </button>
                                        <button onClick={() => { formatDoc('redo'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Redo size={15} /> Refazer</span>
                                            <span className="text-[10px] text-slate-400 font-mono">Ctrl+Y</span>
                                        </button>
                                    </div>
                                    <div className="py-1">
                                        <button onClick={() => { formatDoc('cut'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Scissors size={15} /> Recortar</span>
                                            <span className="text-[10px] text-slate-400 font-mono">Ctrl+X</span>
                                        </button>
                                        <button onClick={() => { formatDoc('copy'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Copy size={15} /> Copiar</span>
                                            <span className="text-[10px] text-slate-400 font-mono">Ctrl+C</span>
                                        </button>
                                        <button onClick={() => { formatDoc('selectAll'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Type size={15} /> Selecionar Tudo</span>
                                            <span className="text-[10px] text-slate-400 font-mono">Ctrl+A</span>
                                        </button>
                                    </div>
                                    <div className="py-1">
                                        <button onClick={() => { formatDoc('removeFormat'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Highlighter size={15} className="text-amber-600 dark:text-amber-400" /> Limpar Formatação</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* EXIBIR / VER */}
                        <div className="relative">
                            <button 
                                className={`px-2.5 py-1 rounded transition-colors ${activeMenu === 'exibir' ? 'bg-slate-200 dark:bg-slate-700 font-semibold text-slate-900 dark:text-slate-100' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                onClick={() => setActiveMenu(activeMenu === 'exibir' ? null : 'exibir')}
                                onMouseEnter={() => activeMenu && setActiveMenu('exibir')}
                            >
                                Exibir
                            </button>
                            {activeMenu === 'exibir' && (
                                <div className="absolute top-full left-0 mt-1 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1.5 z-[200] text-xs font-sans text-slate-700 dark:text-slate-200 divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in zoom-in-95 duration-100">
                                    <div className="py-1">
                                        <button onClick={() => { handleZoomIn(); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Plus size={15} /> Aumentar Zoom</span>
                                            <span className="text-[10px] text-slate-400 font-mono">+10%</span>
                                        </button>
                                        <button onClick={() => { handleZoomOut(); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Minus size={15} /> Diminuir Zoom</span>
                                            <span className="text-[10px] text-slate-400 font-mono">-10%</span>
                                        </button>
                                        <button onClick={() => { setZoom(100); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Maximize size={15} /> Zoom Normal (100%)</span>
                                        </button>
                                    </div>
                                    <div className="py-1">
                                        <button onClick={() => { setPageOrientation(o => o === 'portrait' ? 'landscape' : 'portrait'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><FileText size={15} /> Orientação: {pageOrientation === 'portrait' ? 'Retrato' : 'Paisagem'}</span>
                                        </button>
                                        <button onClick={() => { setShowMargins(!showMargins); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Settings size={15} /> Guia de Margens ({showMargins ? 'Ativa' : 'Oculta'})</span>
                                        </button>
                                    </div>
                                    <div className="py-1">
                                        <button onClick={() => { setIsFullscreen(!isFullscreen); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors">
                                            <span className="flex items-center gap-2.5"><Maximize size={15} /> {isFullscreen ? 'Sair da Tela Cheia' : 'Modo Tela Cheia'}</span>
                                            <span className="text-[10px] text-slate-400 font-mono">F11</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* INSERIR */}
                        <div className="relative">
                            <button 
                                className={`px-2.5 py-1 rounded transition-colors ${activeMenu === 'inserir' ? 'bg-slate-200 dark:bg-slate-700 font-semibold text-slate-900 dark:text-slate-100' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                onClick={() => setActiveMenu(activeMenu === 'inserir' ? null : 'inserir')}
                                onMouseEnter={() => activeMenu && setActiveMenu('inserir')}
                            >
                                Inserir
                            </button>
                            {activeMenu === 'inserir' && (
                                <div className="absolute top-full left-0 mt-1 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1.5 z-[200] text-xs font-sans text-slate-700 dark:text-slate-200 divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in zoom-in-95 duration-100">
                                    <div className="py-1">
                                        <button onClick={() => { insertOfficialHeader(); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-amber-50 dark:hover:bg-amber-950/60 hover:text-amber-800 flex items-center gap-2.5 transition-colors font-medium">
                                            <span>🏛️ Timbre Oficial da Igreja</span>
                                        </button>
                                        <button onClick={() => { insertSignatureBlock(); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-800 flex items-center gap-2.5 transition-colors font-medium">
                                            <span>✍️ Bloco de Assinatura Pastoral</span>
                                        </button>
                                        <button onClick={() => { insertTable(3, 3); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-800 flex items-center gap-2.5 transition-colors font-medium">
                                            <span>▦ Tabela (3x3)</span>
                                        </button>
                                        <button onClick={() => { insertCallout(); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-emerald-800 flex items-center gap-2.5 transition-colors font-medium">
                                            <span>💡 Caixa de Destaque / Nota</span>
                                        </button>
                                    </div>
                                    <div className="py-1">
                                        <button onClick={() => {
                                            const url = prompt('Insira a URL da imagem:');
                                            if (url) formatDoc('insertImage', url);
                                            setActiveMenu(null);
                                        }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors">
                                            <ImageIcon size={15} className="text-slate-600 dark:text-slate-300" /> Imagem da Web...
                                        </button>
                                        <button onClick={() => {
                                            const url = prompt('Insira a URL do link:');
                                            if (url) formatDoc('createLink', url);
                                            setActiveMenu(null);
                                        }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors">
                                            <Link size={15} className="text-slate-600 dark:text-slate-300" /> Link / Hiperlink...
                                        </button>
                                    </div>
                                    <div className="py-1">
                                        <div className="px-3.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Variáveis Dinâmicas</div>
                                        <button onClick={() => { insertVariable('{NOME_MEMBRO}'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between font-mono text-[11px] transition-colors">
                                            <span>{'{NOME_MEMBRO}'}</span>
                                        </button>
                                        <button onClick={() => { insertVariable('{NOME_IGREJA}'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between font-mono text-[11px] transition-colors">
                                            <span>{'{NOME_IGREJA}'}</span>
                                        </button>
                                        <button onClick={() => { insertVariable('{NOME_PASTOR}'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between font-mono text-[11px] transition-colors">
                                            <span>{'{NOME_PASTOR}'}</span>
                                        </button>
                                        <button onClick={() => { insertVariable('{DATA_ATUAL}'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between font-mono text-[11px] transition-colors">
                                            <span>{'{DATA_ATUAL}'}</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* FORMATAR */}
                        <div className="relative">
                            <button 
                                className={`px-2.5 py-1 rounded transition-colors ${activeMenu === 'formatar' ? 'bg-slate-200 dark:bg-slate-700 font-semibold text-slate-900 dark:text-slate-100' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                onClick={() => setActiveMenu(activeMenu === 'formatar' ? null : 'formatar')}
                                onMouseEnter={() => activeMenu && setActiveMenu('formatar')}
                            >
                                Formatar
                            </button>
                            {activeMenu === 'formatar' && (
                                <div className="absolute top-full left-0 mt-1 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1.5 z-[200] text-xs font-sans text-slate-700 dark:text-slate-200 divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in zoom-in-95 duration-100">
                                    <div className="py-1">
                                        <button onClick={() => { formatDoc('bold'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors font-bold">
                                            <span className="flex items-center gap-2.5"><Bold size={15} /> Negrito</span>
                                            <span className="text-[10px] text-slate-400 font-mono">Ctrl+B</span>
                                        </button>
                                        <button onClick={() => { formatDoc('italic'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors italic">
                                            <span className="flex items-center gap-2.5"><Italic size={15} /> Itálico</span>
                                            <span className="text-[10px] text-slate-400 font-mono">Ctrl+I</span>
                                        </button>
                                        <button onClick={() => { formatDoc('underline'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors underline">
                                            <span className="flex items-center gap-2.5"><Underline size={15} /> Sublinhado</span>
                                            <span className="text-[10px] text-slate-400 font-mono">Ctrl+U</span>
                                        </button>
                                        <button onClick={() => { formatDoc('strikeThrough'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center justify-between transition-colors line-through">
                                            <span className="flex items-center gap-2.5"><Strikethrough size={15} /> Tachado</span>
                                        </button>
                                    </div>
                                    <div className="py-1">
                                        <button onClick={() => { formatDoc('justifyLeft'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors">
                                            <AlignLeft size={15} /> Alinhar à Esquerda
                                        </button>
                                        <button onClick={() => { formatDoc('justifyCenter'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors">
                                            <AlignCenter size={15} /> Centralizar
                                        </button>
                                        <button onClick={() => { formatDoc('justifyRight'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors">
                                            <AlignRight size={15} /> Alinhar à Direita
                                        </button>
                                        <button onClick={() => { formatDoc('justifyFull'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors">
                                            <AlignJustify size={15} /> Justificar
                                        </button>
                                    </div>
                                    <div className="py-1">
                                        <button onClick={() => { formatDoc('insertUnorderedList'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors">
                                            <List size={15} /> Lista com Marcadores
                                        </button>
                                        <button onClick={() => { formatDoc('insertOrderedList'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors">
                                            <ListOrdered size={15} /> Lista Numerada
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* MODELOS */}
                        <div className="relative">
                            <button 
                                className={`px-2.5 py-1 rounded transition-colors ${activeMenu === 'modelos' ? 'bg-slate-200 dark:bg-slate-700 font-semibold text-slate-900 dark:text-slate-100' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                onClick={() => setActiveMenu(activeMenu === 'modelos' ? null : 'modelos')}
                                onMouseEnter={() => activeMenu && setActiveMenu('modelos')}
                            >
                                Modelos
                            </button>
                            {activeMenu === 'modelos' && (
                                <div className="absolute top-full left-0 mt-1 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1.5 z-[200] text-xs font-sans text-slate-700 dark:text-slate-200 divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in zoom-in-95 duration-100">
                                    <div className="py-1">
                                        <button onClick={() => { applyDocumentTemplate('declaracao'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors font-medium">
                                            <span>📋 Declaração de Membresia</span>
                                        </button>
                                        <button onClick={() => { loadDocTemplate('carta_recomendacao'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors font-medium">
                                            <span>✉️ Carta de Recomendação</span>
                                        </button>
                                        <button onClick={() => { loadDocTemplate('oficio_pastoral'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors font-medium">
                                            <span>📜 Ofício Pastoral Oficial</span>
                                        </button>
                                        <button onClick={() => { loadDocTemplate('ata_reuniao'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors font-medium">
                                            <span>📝 Ata de Reunião de Diretoria</span>
                                        </button>
                                        <button onClick={() => { loadDocTemplate('certificado_batismo'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors font-medium">
                                            <span>🕊️ Certificado de Batismo</span>
                                        </button>
                                        <button onClick={() => { loadDocTemplate('regimento_interno'); setActiveMenu(null); }} className="w-full text-left px-3.5 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-2.5 transition-colors font-medium">
                                            <span>📖 Regimento Interno</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                <div className="flex items-center space-x-2 shrink-0 ml-4">
                    <select 
                        onChange={(e) => {
                            if (e.target.value) {
                                loadDocTemplate(e.target.value);
                                e.target.value = '';
                            }
                        }}
                        className="h-8 border border-blue-400 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold rounded-full px-3 outline-none text-xs hover:bg-blue-100 dark:hover:bg-blue-950/60 transition-all cursor-pointer shadow-sm"
                    >
                        <option value="">📄 Modelos de Documentos...</option>
                        <option value="carta_recomendacao">✉️ Carta de Recomendação</option>
                        <option value="oficio_pastoral">📜 Ofício Pastoral Oficial</option>
                        <option value="ata_reuniao">📝 Ata de Reunião de Diretoria</option>
                        <option value="certificado_batismo">🕊️ Certificado de Batismo / Apresentação</option>
                        <option value="regimento_interno">📖 Regimento Interno de Departamento</option>
                    </select>
                    <button onClick={exportToDocx} className="flex items-center gap-2 bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 px-3.5 py-1.5 rounded-full font-medium text-xs transition-colors" title="Exportar para formato Word (.docx)">
                        <FileBox size={16} /> .DOCX
                    </button>
                    <button onClick={handleSaveFile} className="flex items-center gap-2 bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-200 px-3.5 py-1.5 rounded-full font-medium text-xs transition-colors">
                        <Save size={16} /> .GDOC
                    </button>
                    <button onClick={triggerFileOpen} className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 px-3.5 py-1.5 rounded-full font-medium text-xs transition-colors" title="Abrir Arquivo">
                        <FolderOpen size={16} />
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleOpenFile} accept=".gdoc,.html,.txt,.docx,.doc,.rtf,.gplan,.json,.xlsx,.xls,.csv" className="hidden" />

                    {/* Window Controls (Minimizar, Maximizar, Fechar) */}
                    <div className="flex items-center gap-1 pl-3 border-l border-slate-200 dark:border-slate-800 ml-2 shrink-0">
                        <button 
                            onClick={() => setIsMinimized(true)} 
                            className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition-all flex items-center justify-center" 
                            title="Minimizar Janela (GIPP Docs)"
                        >
                            <Minus size={18} className="stroke-[2.5]" />
                        </button>
                        <button 
                            onClick={() => setIsFullscreen(!isFullscreen)} 
                            className="p-2 hover:bg-blue-100 dark:hover:bg-blue-950/60 text-blue-800 dark:text-blue-300 rounded-lg transition-all flex items-center justify-center" 
                            title={isFullscreen ? "Restaurar Tamanho Normal" : "Maximizar Janela (Tela Cheia)"}
                        >
                            {isFullscreen ? <Minimize size={18} className="stroke-[2.5]" /> : <Maximize size={18} className="stroke-[2.5]" />}
                        </button>
                        <button 
                            onClick={() => setView('dashboard')} 
                            className="p-2 hover:bg-rose-600 hover:text-white text-rose-700 dark:text-rose-300 rounded-lg transition-all flex items-center justify-center" 
                            title="Fechar Editor (Voltar ao Painel)"
                        >
                            <X size={18} className="stroke-[2.5]" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Enhanced Colorful Toolbar */}
            <div className="flex items-center flex-wrap gap-1.5 px-3 py-2 bg-[#f1f5f9] border-b border-slate-200 dark:border-slate-800 shrink-0 text-slate-700 dark:text-slate-200 text-sm overflow-x-auto">
                <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-0.5 shadow-sm">
                    <button onClick={() => formatDoc('undo')} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-300 transition-colors" title="Desfazer (Ctrl+Z)"><Undo size={16} /></button>
                    <button onClick={() => formatDoc('redo')} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-300 transition-colors" title="Refazer (Ctrl+Y)"><Redo size={16} /></button>
                    <button onClick={handlePrint} className="p-1.5 hover:bg-amber-50 dark:hover:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded transition-colors font-semibold flex items-center gap-1" title="Imprimir Documento">
                        <Printer size={16} />
                    </button>
                </div>
                
                <div className="w-px h-5 bg-slate-300 mx-0.5"></div>
                
                {/* Templates Selector */}
                <select 
                    onChange={(e) => {
                        if (e.target.value) {
                            applyDocumentTemplate(e.target.value);
                            e.target.value = '';
                        }
                    }}
                    className="h-8 border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-bold rounded-lg px-2 outline-none text-xs hover:bg-emerald-100 dark:hover:bg-emerald-950/60 transition-all cursor-pointer shadow-sm"
                >
                    <option value="">📄 Modelos de Documento...</option>
                    <option value="declaracao">📋 Declaração de Membresia</option>
                    <option value="recomendacao">✉️ Carta de Recomendação</option>
                    <option value="ata">📑 Ata de Reunião</option>
                    <option value="oficio">🏛️ Ofício Pastoral</option>
                </select>

                <div className="w-px h-5 bg-slate-300 mx-0.5"></div>
                
                <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-1 h-8 shadow-sm">
                    <button onClick={handleZoomOut} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-300"><Minus size={14} /></button>
                    <span className="px-1.5 text-xs font-semibold w-11 text-center text-slate-700 dark:text-slate-200">{zoom}%</span>
                    <button onClick={handleZoomIn} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-300"><Plus size={14} /></button>
                </div>
                
                <div className="w-px h-5 bg-slate-300 mx-0.5"></div>
                
                <select 
                    onChange={(e) => formatDoc('formatBlock', e.target.value)}
                    className="h-8 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg px-2 outline-none text-xs font-medium w-28 truncate shadow-sm focus:border-blue-500"
                >
                    <option value="P">Texto Normal</option>
                    <option value="H1">Título 1</option>
                    <option value="H2">Título 2</option>
                    <option value="H3">Título 3</option>
                    <option value="H4">Título 4</option>
                </select>

                <select 
                    onChange={(e) => formatDoc('fontName', e.target.value)}
                    className="h-8 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg px-2 outline-none text-xs w-28 truncate shadow-sm focus:border-blue-500"
                >
                    <option value="Arial">Arial</option>
                    <option value="Times New Roman">Times New Roman</option>
                    <option value="Courier New">Courier New</option>
                    <option value="Georgia">Georgia</option>
                    <option value="Verdana">Verdana</option>
                </select>

                <div className="w-px h-5 bg-slate-300 mx-0.5"></div>

                <select 
                    onChange={(e) => {
                        insertVariable(e.target.value);
                        e.target.value = '';
                    }}
                    className="h-8 border border-indigo-300 dark:border-indigo-800/70 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 rounded-lg px-2 outline-none text-xs font-bold w-32 truncate shadow-sm cursor-pointer"
                >
                    <option value="">{'{'} Variáveis {'}'}</option>
                    <option value="{NOME_MEMBRO}">{'{'}NOME_MEMBRO{'}'}</option>
                    <option value="{NOME_IGREJA}">{'{'}NOME_IGREJA{'}'}</option>
                    <option value="{NOME_PASTOR}">{'{'}NOME_PASTOR{'}'}</option>
                    <option value="{DATA_ATUAL}">{'{'}DATA_ATUAL{'}'}</option>
                    <option value="{CPF_MEMBRO}">{'{'}CPF_MEMBRO{'}'}</option>
                    <option value="{CARGO_MEMBRO}">{'{'}CARGO_MEMBRO{'}'}</option>
                </select>

                <div className="w-px h-5 bg-slate-300 mx-0.5"></div>
                
                {/* Estilos de Texto */}
                <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-0.5 shadow-sm">
                    <button onClick={() => formatDoc('bold')} className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-600 dark:hover:text-blue-300 rounded transition-colors font-bold text-slate-700 dark:text-slate-200" title="Negrito"><Bold size={16} /></button>
                    <button onClick={() => formatDoc('italic')} className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-600 dark:hover:text-blue-300 rounded transition-colors italic text-slate-700 dark:text-slate-200" title="Itálico"><Italic size={16} /></button>
                    <button onClick={() => formatDoc('underline')} className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-600 dark:hover:text-blue-300 rounded transition-colors underline text-slate-700 dark:text-slate-200" title="Sublinhado"><Underline size={16} /></button>
                    <button onClick={() => formatDoc('strikeThrough')} className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-600 dark:hover:text-blue-300 rounded transition-colors text-slate-700 dark:text-slate-200" title="Tachado"><Strikethrough size={16} /></button>
                </div>
                
                <div className="w-px h-5 bg-slate-300 mx-0.5"></div>
                
                <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-1.5 h-8 gap-1 shadow-sm">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Cores</span>
                    <div className="flex items-center gap-1 relative" title="Cor do Texto">
                        <Type size={14} className="text-blue-600 dark:text-blue-400" />
                        <input type="color" className="w-4 h-4 p-0 border-none rounded cursor-pointer bg-transparent" onChange={(e) => formatDoc('foreColor', e.target.value)} />
                    </div>
                    <div className="flex items-center gap-1 relative" title="Marca-Texto / Destaque">
                        <Highlighter size={14} className="text-amber-500" />
                        <input type="color" className="w-4 h-4 p-0 border-none rounded cursor-pointer bg-transparent" onChange={(e) => formatDoc('hiliteColor', e.target.value)} />
                    </div>
                </div>

                <div className="w-px h-5 bg-slate-300 mx-0.5"></div>

                {/* Alinhamentos */}
                <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-0.5 shadow-sm">
                    <button onClick={() => formatDoc('justifyLeft')} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-300 transition-colors" title="Alinhar à Esquerda"><AlignLeft size={16} /></button>
                    <button onClick={() => formatDoc('justifyCenter')} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-300 transition-colors" title="Centralizar"><AlignCenter size={16} /></button>
                    <button onClick={() => formatDoc('justifyRight')} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-300 transition-colors" title="Alinhar à Direita"><AlignRight size={16} /></button>
                    <button onClick={() => formatDoc('justifyFull')} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-300 transition-colors" title="Justificar"><AlignJustify size={16} /></button>
                </div>

                <div className="w-px h-5 bg-slate-300 mx-0.5"></div>

                <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-0.5 shadow-sm">
                    <button onClick={() => formatDoc('insertUnorderedList')} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-300 transition-colors" title="Lista"><List size={16} /></button>
                    <button onClick={() => formatDoc('insertOrderedList')} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-300 transition-colors" title="Lista Numerada"><ListOrdered size={16} /></button>
                </div>

                <div className="w-px h-5 bg-slate-300 mx-0.5"></div>

                {/* Elementos Especiais */}
                <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-0.5 shadow-sm gap-0.5">
                    <button onClick={insertOfficialHeader} className="px-2 py-1 bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 hover:bg-amber-200 rounded text-xs font-bold transition-colors flex items-center gap-1" title="Inserir Timbre Oficial da Igreja">
                        <span className="text-[11px]">🏛️ Timbre</span>
                    </button>
                    <button onClick={insertSignatureBlock} className="px-2 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 rounded text-xs font-bold transition-colors flex items-center gap-1" title="Inserir Bloco de Assinaturas Pastoral">
                        <span className="text-[11px]">✍️ Assinatura</span>
                    </button>
                    <button onClick={() => insertTable(3, 3)} className="px-2 py-1 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/60 rounded text-xs font-bold transition-colors flex items-center gap-1" title="Inserir Tabela 3x3">
                        <span className="text-[11px]">▦ Tabela</span>
                    </button>
                    <button onClick={insertCallout} className="px-2 py-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 rounded text-xs font-bold transition-colors flex items-center gap-1" title="Inserir Caixa de Destaque">
                        <span className="text-[11px]">💡 Nota</span>
                    </button>
                    <button onClick={() => {
                        const url = prompt('Insira a URL da imagem:');
                        if (url) formatDoc('insertImage', url);
                    }} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded transition-colors" title="Inserir Imagem"><ImageIcon size={16} /></button>
                    <button onClick={() => {
                        const url = prompt('Insira a URL do link:');
                        if (url) formatDoc('createLink', url);
                    }} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded transition-colors" title="Inserir Link"><Link size={16} /></button>
                </div>

                <div className="w-px h-5 bg-slate-300 mx-0.5"></div>

                <button onClick={() => setPageOrientation(o => o === 'portrait' ? 'landscape' : 'portrait')} className="px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition-colors flex items-center gap-1" title="Alternar Orientação (Retrato / Paisagem)">
                    <span>{pageOrientation === 'portrait' ? '📄 Retrato' : '🖼️ Paisagem'}</span>
                </button>

                <button onClick={() => formatDoc('removeFormat')} className="px-2 py-1 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition-colors" title="Limpar formatação">Limpar Tx</button>
            </div>

            {/* Ruler area (Decorative to look like Word/Docs) */}
            <div className="h-6 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800 shrink-0 flex items-center justify-center overflow-hidden">
                <div className={`h-full bg-white dark:bg-slate-900 relative w-full ${pageOrientation === 'portrait' ? 'max-w-[850px]' : 'max-w-[1100px]'} shadow-[0_1px_3px_rgba(0,0,0,0.1)] transition-all duration-300`}>
                    {/* Ruler tick marks - simulated */}
                    <div className="absolute inset-0 flex" style={{ background: 'repeating-linear-gradient(90deg, transparent, transparent 49px, #cbd5e1 49px, #cbd5e1 50px)' }}>
                        <div className="w-16 h-full bg-slate-200 dark:bg-slate-700 shrink-0"></div>
                        <div className="flex-1"></div>
                        <div className="w-16 h-full bg-slate-200 dark:bg-slate-700 shrink-0"></div>
                    </div>
                </div>
            </div>

            {/* Workspace Editor */}
            <div className="flex-1 min-h-0 overflow-auto bg-[#f8f9fa] dark:bg-slate-800/50 flex justify-center py-8 relative custom-scrollbar">
                <div 
                    className={`bg-white text-slate-900 shadow-md border border-slate-200 outline-none w-full ${pageOrientation === 'portrait' ? 'max-w-[850px] min-h-[1100px]' : 'max-w-[1100px] min-h-[800px]'} mb-16 relative transition-all duration-300`}
                    style={{ 
                        transform: `scale(${zoom / 100})`, 
                        transformOrigin: 'top center', 
                        transition: 'transform 0.2s ease, max-width 0.3s ease, min-height 0.3s ease',
                        paddingTop: `${margins.top}mm`,
                        paddingBottom: `${margins.bottom}mm`,
                        paddingLeft: `${margins.left}mm`,
                        paddingRight: `${margins.right}mm`
                    }}
                >
                    <div 
                        ref={editorRef}
                        contentEditable
                        suppressContentEditableWarning
                        onInput={handleEditorInput}
                        onKeyUp={handleEditorInput}
                        className="outline-none min-h-[1000px] font-serif text-[11pt] leading-normal relative"
                        style={{ fontFamily: 'Arial, sans-serif' }}
                    />

                    {/* Dynamic Page Break Indicators */}
                    {Array.from({ length: pageCount }).map((_, index) => {
                        if (index === 0) return null;
                        const singlePageHeight = pageOrientation === 'portrait' ? 1000 : 700;
                        const pageTop = index * singlePageHeight;
                        return (
                            <div 
                                key={index}
                                className="absolute left-0 right-0 border-b-2 border-dashed border-blue-400 bg-blue-50/90 py-1 text-center font-sans text-[10px] font-bold text-blue-700 pointer-events-none select-none z-20 shadow-sm flex items-center justify-between px-6"
                                style={{ top: `${pageTop}px` }}
                            >
                                <span>✂️ Quebra de Página (Margem Superior: {margins.top}mm)</span>
                                <span className="bg-blue-600 text-white px-3 py-0.5 rounded-full text-[10px]">Página {index + 1} de {pageCount}</span>
                                <span>Margem Inferior: {margins.bottom}mm ✂️</span>
                            </div>
                        );
                    })}
                </div>

                {/* Margins Sidebar */}
                <div className={`absolute top-0 right-0 bottom-0 w-64 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-xl transition-transform duration-300 transform ${showMargins ? 'translate-x-0' : 'translate-x-full'} z-40`}>
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <h3 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2"><Settings size={18} /> Margens (mm)</h3>
                        <button onClick={() => setShowMargins(false)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500 dark:text-slate-400"><PanelRightClose size={18} /></button>
                    </div>
                    <div className="p-4 space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Superior (Top)</label>
                            <input type="number" value={margins.top} onChange={(e) => setMargins({...margins, top: Number(e.target.value)})} className="w-full border border-slate-300 dark:border-slate-700 rounded px-3 py-2 text-sm focus:border-blue-500 outline-none" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Inferior (Bottom)</label>
                            <input type="number" value={margins.bottom} onChange={(e) => setMargins({...margins, bottom: Number(e.target.value)})} className="w-full border border-slate-300 dark:border-slate-700 rounded px-3 py-2 text-sm focus:border-blue-500 outline-none" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Esquerda (Left)</label>
                            <input type="number" value={margins.left} onChange={(e) => setMargins({...margins, left: Number(e.target.value)})} className="w-full border border-slate-300 dark:border-slate-700 rounded px-3 py-2 text-sm focus:border-blue-500 outline-none" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Direita (Right)</label>
                            <input type="number" value={margins.right} onChange={(e) => setMargins({...margins, right: Number(e.target.value)})} className="w-full border border-slate-300 dark:border-slate-700 rounded px-3 py-2 text-sm focus:border-blue-500 outline-none" />
                        </div>

                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">Janela & Posição</label>
                            
                            <button 
                                onClick={handleCenterWindow}
                                className="w-full mb-2 py-1.5 px-2 rounded border border-slate-200 dark:border-slate-800 text-center text-[11px] font-medium transition-colors text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex justify-center items-center gap-1.5"
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"></path><path d="M12 12v9"></path><path d="m8 17 4 4 4-4"></path></svg>
                                Centralizar Janela
                            </button>

                            <div className="grid grid-cols-2 gap-1.5">
                                <button 
                                    onClick={() => updateWindowSizePreset('100%', '100%')} 
                                    className={`py-1 px-2 rounded border text-center text-[11px] font-medium transition-colors ${windowSize.width === '100%' ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300 font-bold' : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                                >
                                    100% Total
                                </button>
                                <button 
                                    onClick={() => updateWindowSizePreset('90%', '85%')} 
                                    className={`py-1 px-2 rounded border text-center text-[11px] font-medium transition-colors ${windowSize.width === '90%' ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300 font-bold' : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                                >
                                    90% Largo
                                </button>
                                <button 
                                    onClick={() => updateWindowSizePreset('80%', '75%')} 
                                    className={`py-1 px-2 rounded border text-center text-[11px] font-medium transition-colors ${windowSize.width === '80%' ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300 font-bold' : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                                >
                                    80% Médio
                                </button>
                                <button 
                                    onClick={() => updateWindowSizePreset('70%', '65%')} 
                                    className={`py-1 px-2 rounded border text-center text-[11px] font-medium transition-colors ${windowSize.width === '70%' ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300 font-bold' : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                                >
                                    70% Compacto
                                </button>
                            </div>
                        </div>

                        <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                            As margens afetam a visualização do editor, impressão e exportação para PDF/DOCX.
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Status Bar */}
            <div className="h-8 bg-slate-100 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-800 shrink-0 flex items-center px-4 justify-between text-xs text-slate-600 dark:text-slate-300 font-medium relative select-none">
                <div className="flex items-center gap-3">
                    <span className="font-bold text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-950/60 px-2 py-0.5 rounded text-[11px]">GIPP DOCs v1.0</span>
                    <span className="hidden sm:inline border-l border-slate-300 dark:border-slate-700 pl-3">
                        📄 <strong>Página 1 de {pageCount}</strong> &nbsp;|&nbsp; 📝 <strong>{docStats.words}</strong> palavras &nbsp;|&nbsp; <strong>{docStats.chars}</strong> caracteres &nbsp;|&nbsp; <strong>{docStats.paragraphs}</strong> parágrafos
                    </span>
                    <span className="hidden md:inline border-l border-slate-300 dark:border-slate-700 pl-3 text-slate-500 dark:text-slate-400">
                        ⏱️ ~{docStats.readingTime} min de leitura
                    </span>
                </div>
                <div className="flex items-center gap-4 mr-6">
                    <span className="truncate max-w-[150px] font-semibold text-slate-700 dark:text-slate-200">{fileName}</span>
                    <span className="text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded text-[10px] font-bold">Edição Ativa</span>
                </div>

                {!isFullscreen && (
                    <div 
                        onMouseDown={handleResizeMouseDown}
                        title="Clique e arraste para redimensionar a janela livremente"
                        className="absolute bottom-0 right-0 z-50 w-6 h-6 cursor-se-resize flex items-center justify-center text-slate-400 hover:text-blue-600 dark:hover:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/60 rounded-tl transition-colors group select-none border-t border-l border-slate-300 dark:border-slate-700 bg-slate-200/80 dark:bg-slate-700"
                    >
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg" className="opacity-70 group-hover:opacity-100">
                            <path d="M8 2L2 8M8 5L5 8M8 8L8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        </svg>
                    </div>
                )}
            </div>
        </div>
    );
}



export default function ModuleGippDocs() {
    const { addToast, globalOpenFile, setGlobalOpenFile, osTheme } = useContext(ChurchContext);
    const [currentView, setCurrentView] = useState<'dropzone' | 'text' | 'spreadsheet'>('text');
    const [loadedFile, setLoadedFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    useEffect(() => {
        if (globalOpenFile) {
            if (globalOpenFile.type === 'docs') {
                setLoadedFile(globalOpenFile.file);
                setCurrentView('text');
            } else if (globalOpenFile.type === 'sheets') {
                setLoadedFile(globalOpenFile.file);
                setCurrentView('spreadsheet');
            }
        }
    }, [globalOpenFile]);

    const handleFile = useCallback((file: File) => {
        try {
            const ext = validateFile(file);
            setLoadedFile(file);
            
            if (['xlsx', 'xls', 'csv', 'gplan', 'json'].includes(ext || '')) {
                setGlobalOpenFile({ file, type: 'sheets' });
                setCurrentView('spreadsheet');
            } else {
                setGlobalOpenFile({ file, type: 'docs' });
                setCurrentView('text');
            }
        } catch (error: any) {
            addToast(error.message, "error");
        }
    }, [addToast, setGlobalOpenFile]);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFile(e.dataTransfer.files[0]);
        }
    }, [handleFile]);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const getFullscreenClasses = () => {
        return 'h-full min-h-[600px] rounded-2xl relative z-10';
    };

    return (
        <AnimatePresence mode="wait">
            {currentView === 'dropzone' && (
                <motion.div 
                    key="dropzone"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.4 }}
                    className={`flex flex-col bg-[#f8f9fa] dark:bg-slate-800/50 overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 animate-entrance font-sans items-center justify-center p-8 ${getFullscreenClasses()}`}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                >
                    <div className={`w-full max-w-2xl border-4 border-dashed rounded-3xl p-16 flex flex-col items-center justify-center text-center transition-colors duration-300 ${isDragging ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40' : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'}`}>
                        <div className="flex gap-4 mb-6">
                            <GippDocsIcon size={64} className={isDragging ? '' : ''} />
                            <GippSheetsIcon size={64} className={isDragging ? 'delay-75' : ''} />
                        </div>
                        <h2 className="text-2xl font-bold text-slate-700 dark:text-slate-200 mb-2">Arraste e solte seus arquivos aqui</h2>
                        <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-md">
                            GIPP Docs suporta arquivos Word (.docx, .doc) e planilhas Excel (.xlsx, .xls). O editor correto será carregado automaticamente.
                        </p>
                        
                        <label className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-full font-bold shadow-lg shadow-blue-600/30 transition-all hover:scale-105 cursor-pointer flex items-center gap-2">
                            <UploadCloud size={20} />
                            Procurar Arquivo
                            <input 
                                type="file" 
                                className="hidden" 
                                accept=".docx,.doc,.xlsx,.xls,.csv,.gdoc,.gplan,.txt,.html,.json,.rtf"
                                onChange={(e) => {
                                    if (e.target.files && e.target.files.length > 0) {
                                        handleFile(e.target.files[0]);
                                    }
                                }}
                            />
                        </label>
                    </div>
                </motion.div>
            )}
            
            {currentView === 'text' && (
                <motion.div 
                    key="text"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6 }}
                    className="w-full h-full flex items-center justify-center relative"
                >
                    <TextEditor initialFile={loadedFile} />
                </motion.div>
            )}

            {currentView === 'spreadsheet' && (
                <motion.div 
                    key="spreadsheet"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6 }}
                    className="w-full h-full flex items-center justify-center relative"
                >
                    <SpreadsheetEditor initialFile={loadedFile} />
                </motion.div>
            )}
        </AnimatePresence>
    );
}
