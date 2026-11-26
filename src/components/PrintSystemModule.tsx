import React, { useState, useEffect, useContext, useMemo, useRef } from 'react';
import {
  Users, Building2, FileText, Settings, Plus, Trash2, Printer, X, BookOpen, CheckCircle,
  MapPin, GraduationCap, Download, ClipboardList, Gift, Save, Code, Info, Stamp, Clock,
  User, Type, Ban, Award, Target, Cloud, PenTool, Sparkles, Palette, Loader2, Music, Scale,
  FileSignature, CheckCircle2, Image, Baby, QrCode, UserCircle, Minus, Sliders
} from 'lucide-react';
import { ChurchContext } from '../context/ChurchContext';
import { Button, formatDateLocal, getTodayDate } from '../utils/sharedHelpers';
import { generatePixPayload } from '../utils/appFormatters';
import { CachedImage } from './CachedImage';
import {
  transposeCifraText,
  transposeChord,
  isChordLine,
  CHROMATIC_SCALE_SHARP,
  getSemitoneDifference,
  getCapoChordShapeKey
} from '../utils/musicChords';

// --- DYNAMIC PAGE BOUNDARY INDICATORS FOR PREVIEW ---
export const PageBoundaryIndicators = ({ marginType, targetHeight, contentRef }: { marginType: string; targetHeight: number; contentRef: React.RefObject<HTMLDivElement | null> }) => {
    const [totalHeight, setTotalHeight] = useState(0);

    useEffect(() => {
        const updateHeight = () => {
            if (contentRef.current) {
                const h = contentRef.current.scrollHeight;
                setTotalHeight(prev => (prev === h ? prev : h));
            }
        };

        const timer = setTimeout(updateHeight, 600);
        
        window.addEventListener('resize', updateHeight);
        
        let observer: MutationObserver | null = null;
        if (typeof MutationObserver !== 'undefined' && contentRef.current) {
            observer = new MutationObserver((mutations) => {
                const isOverlayOnly = mutations.every(m => {
                    const el = m.target as HTMLElement;
                    return el && (el.classList?.contains('page-boundary-overlay') || el.closest?.('.page-boundary-overlay'));
                });
                if (!isOverlayOnly) {
                    updateHeight();
                }
            });
            observer.observe(contentRef.current, { childList: true, subtree: true, attributes: true });
        }

        return () => {
            clearTimeout(timer);
            window.removeEventListener('resize', updateHeight);
            if (observer) observer.disconnect();
        };
    }, [contentRef, targetHeight, marginType]);

    const isLandscape = targetHeight === 794;
    const currentWidth = isLandscape ? 1123 : 794;
    
    const getPrintMarginsPx = (type: string) => {
        if (type && type.startsWith('custom:')) {
            const parts = type.replace('custom:', '').split(',').map(Number);
            return {
                top: Math.round((parts[0] !== undefined ? parts[0] : 10) * 3.78),
                bottom: Math.round((parts[1] !== undefined ? parts[1] : 10) * 3.78),
                left: Math.round((parts[2] !== undefined ? parts[2] : 10) * 3.78),
                right: Math.round((parts[3] !== undefined ? parts[3] : 10) * 3.78)
            };
        }
        if (type === 'zero') return { top: 0, bottom: 0, left: 0, right: 0 };
        if (type === 'minima') return { top: 19, bottom: 19, left: 19, right: 19 }; // 5mm
        if (type === 'compacta') return { top: 38, bottom: 38, left: 38, right: 38 }; // 10mm
        if (type === 'moderada') return { top: 76, bottom: 76, left: 76, right: 76 };
        if (type === 'estreita') return { top: 57, bottom: 57, left: 57, right: 57 };
        return { top: 113, bottom: 76, left: 113, right: 76 }; // abnt / padrão
    };

    const margins = getPrintMarginsPx(marginType);
    const scaleX = (currentWidth - margins.left - margins.right) / currentWidth;
    const printableHeight = targetHeight - margins.top - margins.bottom;
    const maxSliceHeight = Math.floor(printableHeight / (scaleX || 1)) || targetHeight;

    if (totalHeight <= maxSliceHeight) return null;

    const pageCount = Math.ceil(totalHeight / maxSliceHeight);
    const pages = Array.from({ length: pageCount - 1 });

    return (
        <div className="absolute inset-0 pointer-events-none no-print overflow-hidden select-none z-[1000] page-boundary-overlay">
            {pages.map((_, index) => {
                const topPos = (index + 1) * maxSliceHeight;
                return (
                    <div 
                        key={index} 
                        style={{ top: `${topPos}px` }} 
                        className="absolute left-0 right-0 border-t-2 border-dashed border-rose-500 opacity-60 flex justify-end items-center"
                    >
                        <span className="bg-rose-600 text-white font-black font-mono text-[9px] uppercase tracking-[0.2em] py-1 px-3 rounded-l-md shadow-[0_4px_10px_rgba(225,29,72,0.4)] transform -translate-y-1/2">
                            Quebra Física de Página {index + 1} (A4 {marginType.toUpperCase()})
                        </span>
                    </div>
                );
            })}
        </div>
    );
};

// --- PREVIEW SYSTEM & DOCUMENT ---
export const DocumentPreviewModal = ({ 
    isOpen, 
    onClose, 
    mode, 
    data,
    palette,
    setPalette,
    marginType,
    setMarginType,
    orientation,
    setOrientation,
    contentScale,
    setContentScale
}) => {
    const { addToast, setPrintData } = useContext(ChurchContext);
    const contentRef = useRef<HTMLDivElement>(null);
    const [renderProgress, setRenderProgress] = useState<string | null>(null);
    const [zoom, setZoom] = useState(100);
    const [isAutoFit, setIsAutoFit] = useState<boolean>(false);
    const [pdfQuality, setPdfQuality] = useState<'normal' | 'alta' | 'ultra'>('ultra');

    const [showWatermark, setShowWatermark] = useState<boolean>(false);
    const [includeSignatures, setIncludeSignatures] = useState<boolean>(false);
    const [signatureName1, setSignatureName1] = useState<string>("");
    const [signatureTitle1, setSignatureTitle1] = useState<string>("");
    const [signatureName2, setSignatureName2] = useState<string>("");
    const [signatureTitle2, setSignatureTitle2] = useState<string>("");

    // Custom margins state
    const [showCustomMarginModal, setShowCustomMarginModal] = useState<boolean>(false);
    const [customMarginUniform, setCustomMarginUniform] = useState<number>(() => {
        if (marginType && marginType.startsWith('custom:')) {
            const parts = marginType.replace('custom:', '').split(',').map(Number);
            return parts[0] || 10;
        }
        return 10;
    });
    const [customTop, setCustomTop] = useState<number>(10);
    const [customBottom, setCustomBottom] = useState<number>(10);
    const [customLeft, setCustomLeft] = useState<number>(10);
    const [customRight, setCustomRight] = useState<number>(10);

    // Cifra & Music Real-time Controls
    const isCifraMode = mode === 'rel_cifra_musica';
    const currentSong = data?.song || data?.item || data;
    const songTomOriginal = currentSong?.tom || 'G';
    const semitones = typeof data?.semitones === 'number' ? data.semitones : 0;
    const fontSize = typeof data?.fontSize === 'number' ? data.fontSize : 13;
    const currentTom = semitones !== 0 ? transposeChord(songTomOriginal, semitones) : songTomOriginal;

    const handleUpdateSemitones = (deltaOrTarget: number | string) => {
        let newSemi = semitones;
        if (typeof deltaOrTarget === 'number') {
            newSemi = semitones + deltaOrTarget;
        } else {
            newSemi = getSemitoneDifference(songTomOriginal, deltaOrTarget);
        }
        if (setPrintData) {
            setPrintData((prev: any) => ({
                ...prev,
                semitones: newSemi
            }));
        }
    };

    const handleResetSemitones = () => {
        if (setPrintData) {
            setPrintData((prev: any) => ({
                ...prev,
                semitones: 0
            }));
        }
    };

    const handleUpdateFontSize = (newSize: number) => {
        const clamped = Math.max(9, Math.min(26, newSize));
        if (setPrintData) {
            setPrintData((prev: any) => ({
                ...prev,
                fontSize: clamped
            }));
        }
    };

    // States for pre-defined digital signatures tab & manager
    const [previewTab, setPreviewTab] = useState<'layout' | 'signatures_manager' | 'cifra_controls'>(() => {
        return mode === 'rel_cifra_musica' ? 'cifra_controls' : 'layout';
    });
    const [savedSignatures, setSavedSignatures] = useState<Array<{id: string, name: string, title: string}>>(() => {
        try {
            const local = localStorage.getItem("gipp_predefined_signatures");
            if (local) return JSON.parse(local);
        } catch (e) {}
        return [
            { id: '1', name: "Pr. Antonio Silva", title: "Pastor Presidente" },
            { id: '2', name: "Tes. Marcos Oliveira", title: "Coordenador Financeiro" },
            { id: '3', name: "Sec. Sandra Lima", title: "Secretária Geral" }
        ];
    });
    const [newSigName, setNewSigName] = useState("");
    const [newSigTitle, setNewSigTitle] = useState("");

    useEffect(() => {
        if (isOpen && data) {
            setShowWatermark(false);
            setIncludeSignatures(false);
            setSignatureName1(data.igreja?.pastor || "");
            setSignatureTitle1("Pastor Presidente");
            setSignatureName2(data.igreja?.tesoureiro1 || "");
            setSignatureTitle2("Coordenador Financeiro");
            if (mode === 'rel_cifra_musica') {
                setPreviewTab('cifra_controls');
            }
        }
    }, [isOpen, data, mode]);

    if (!isOpen) return null;

    const handleAutoFitWidth = () => {
        if (!contentRef.current) return;
        
        setIsAutoFit(true);
        addToast("Analisando dimensões para otimização automática...", "info");
        
        // Temporariamente reseta para 100 para medir a largura ideal sem escalas pré-existentes
        setContentScale(100);
        
        setTimeout(() => {
            if (!contentRef.current) return;
            
            let maxScrollWidth = targetWidth;
            
            // Busca tabelas ou blocos dentro do container que possam ter estourado o limite horizontal
            const elements = contentRef.current.querySelectorAll('table, .print-block, .w-full, div');
            elements.forEach((el: any) => {
                if (el.scrollWidth > maxScrollWidth) {
                    maxScrollWidth = el.scrollWidth;
                }
            });
            
            if (maxScrollWidth > targetWidth) {
                // Buffer de segurança para evitar quebras ou cortes de linha na impressão física
                const calculatedRatio = (targetWidth - 12) / maxScrollWidth;
                const roundedScale = Math.max(50, Math.min(100, Math.floor(calculatedRatio * 100)));
                setContentScale(roundedScale);
                addToast(`Largura ajustada com sucesso! Escala de conteúdo definida em ${roundedScale}%.`, "success");
            } else {
                setContentScale(100);
                addToast("O conteúdo já está perfeitamente ajustado à largura padrão da página A4.", "success");
            }
        }, 150);
    };

    const isLandscape = orientation === 'landscape';
    const targetWidth = isLandscape ? 1123 : 794;
    const targetHeight = isLandscape ? 794 : 1123;

    // Função centralizada para renderizar a área usando o jsPDF em modo imagem estrita com quebras para A4
    const generateProfessionalPDF = async () => {
        setRenderProgress("Inicializando motor gráfico de PDF...");
        await new Promise(r => setTimeout(r, 200));

        let targetEl = contentRef.current;
        if (!targetEl) {
            targetEl = document.querySelector('.print-area') as HTMLDivElement;
        }

        if (!targetEl) {
            addToast("Erro: área de impressão não localizada no sistema.", "error");
            setRenderProgress(null);
            return null;
        }

        const originalStyle = targetEl.getAttribute('style') || '';
        const originalClassName = targetEl.className || '';

        try {
            setRenderProgress("Otimizando layout e estilização para A4...");
            // Configurar estilos limpos para A4 exatos para garantir renderização perfeita
            targetEl.className = "bg-white flex flex-col";
            targetEl.setAttribute('style', `
                display: block !important;
                width: ${targetWidth}px !important;
                min-width: ${targetWidth}px !important;
                max-width: ${targetWidth}px !important;
                margin: 0 !important;
                padding: 0 !important;
                background: white !important;
                transform: none !important;
                box-sizing: border-box !important;
                overflow: visible !important;
            `);

            // Delay para o browser recalcular reflow de fontes e imagens
            await new Promise(r => setTimeout(r, 450));

            // Configuração de qualidade e amostragem de alta definição
            const qualityConfig = {
                normal: { pixelRatio: 2.0, jpegQuality: 0.98, usePng: false },
                alta: { pixelRatio: 2.5, jpegQuality: 0.99, usePng: false },
                ultra: { pixelRatio: 3.2, jpegQuality: 1.0, usePng: true }
            }[pdfQuality] || { pixelRatio: 3.0, jpegQuality: 1.0, usePng: true };

            setRenderProgress(`Vetorizando documento em Ultra Resolução (${qualityConfig.pixelRatio}x DPI)...`);
            const [{ toPng }, { default: jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')]);
            const dataUrl = await toPng(targetEl, {
                quality: 1.0,
                pixelRatio: qualityConfig.pixelRatio,
                backgroundColor: '#ffffff',
                cacheBust: true,
                filter: (node: any) => {
                    if (node && node.classList && (node.classList.contains('no-print') || node.classList.contains('page-boundary-overlay'))) {
                        return false;
                    }
                    return true;
                },
                style: {
                    transform: 'none',
                    margin: '0',
                    padding: '0',
                },
                width: targetWidth,
                height: targetEl.scrollHeight
            });

            setRenderProgress("Analisando dimensões físicas e vetor de corte...");
            const img = new window.Image();
            img.src = dataUrl;
            await new Promise((res, rej) => {
                img.onload = res;
                img.onerror = rej;
            });

            setRenderProgress("Slicing inteligente de páginas em andamento...");
            const pdf = new jsPDF({
                orientation: isLandscape ? 'landscape' : 'portrait',
                unit: 'mm',
                format: 'a4',
                compress: true
            });

            const pdfWidth = typeof pdf.internal.pageSize.getWidth === 'function' ? pdf.internal.pageSize.getWidth() : 210;
            const pdfHeight = typeof pdf.internal.pageSize.getHeight === 'function' ? pdf.internal.pageSize.getHeight() : 297;
            
            // 1. Obter margens em pixels com base no marginType selecionado
            const getPrintMarginsPx = (type: string) => {
                if (type && type.startsWith('custom:')) {
                    const parts = type.replace('custom:', '').split(',').map(Number);
                    return {
                        top: Math.round((parts[0] !== undefined ? parts[0] : 10) * 3.78),
                        bottom: Math.round((parts[1] !== undefined ? parts[1] : 10) * 3.78),
                        left: Math.round((parts[2] !== undefined ? parts[2] : 10) * 3.78),
                        right: Math.round((parts[3] !== undefined ? parts[3] : 10) * 3.78)
                    };
                }
                if (type === 'zero') return { top: 0, bottom: 0, left: 0, right: 0 };
                if (type === 'minima') return { top: 19, bottom: 19, left: 19, right: 19 }; // 5mm
                if (type === 'compacta') return { top: 38, bottom: 38, left: 38, right: 38 }; // 10mm
                if (type === 'moderada') return { top: 76, bottom: 76, left: 76, right: 76 };
                if (type === 'estreita') return { top: 57, bottom: 57, left: 57, right: 57 };
                // padrão / abnt (Superior/Esquerda: 3cm [113px], Inferior/Direita: 2cm [76px])
                return { top: 113, bottom: 76, left: 113, right: 76 };
            };

            const margins = getPrintMarginsPx(marginType);
            
            // Fator de escala horizontal para caber nas margens esquerda e direita
            const scaleX = Math.max(0.01, (targetWidth - margins.left - margins.right) / targetWidth);
            
            // Altura útil de impressão no papel em pixels
            const printableHeight = targetHeight - margins.top - margins.bottom;
            
            // Altura máxima proporcional da imagem de entrada a ser cortada por página
            const maxSliceHeight = Math.max(10, Math.floor(printableHeight / scaleX));

            // 2. Coletar os limites verticais de todos os elementos indivisíveis dentro do documento
            const containerRect = targetEl.getBoundingClientRect();
            const ranges = Array.from(targetEl.querySelectorAll('tr, .avoid-break, h1, h2, h3, h4, h5, h6, img, .print-block'))
                .map((node: any) => {
                    const rect = node.getBoundingClientRect();
                    return {
                        top: rect.top - containerRect.top,
                        bottom: rect.bottom - containerRect.top,
                        height: rect.height
                    };
                })
                .filter(r => r.height > 0 && r.top >= 0)
                .sort((a, b) => a.top - b.top);

            const pr = qualityConfig.pixelRatio;
            let srcY = 0;
            let pageIndex = 0;
            const totalCssHeight = targetEl.scrollHeight || (img.height / pr);
            const approxTotalPages = Math.max(1, Math.ceil(totalCssHeight / maxSliceHeight));

            while (srcY + 5 < totalCssHeight) {
                if (pageIndex > 0) {
                    pdf.addPage();
                }

                setRenderProgress(`Compilando página ${pageIndex + 1} de ${approxTotalPages} em Alta Definição...`);
                let currentSliceHeight = Math.min(totalCssHeight - srcY, maxSliceHeight);

                // Evitar cortar linhas ou títulos no meio se houver espaço remanescente razoável na página
                if (srcY + currentSliceHeight < totalCssHeight) {
                    const idealCutY = srcY + currentSliceHeight;
                    let adjustedCutY = idealCutY;

                    for (const range of ranges) {
                        if (range.top > srcY && range.top < idealCutY && range.bottom > idealCutY) {
                            if (range.top - srcY > 200) {
                                adjustedCutY = range.top;
                                break;
                            }
                        }
                    }
                    currentSliceHeight = Math.max(1, adjustedCutY - srcY);
                }

                // Criar canvas de corte intermediário para desenhar o pedaço da página com DPI nativo de alta definição
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = Math.round(targetWidth * pr);
                tempCanvas.height = Math.round(targetHeight * pr);

                const tempCtx = tempCanvas.getContext('2d', { alpha: false });
                if (tempCtx) {
                    tempCtx.imageSmoothingEnabled = true;
                    tempCtx.imageSmoothingQuality = 'high';
                    tempCtx.fillStyle = '#ffffff';
                    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
                    
                    // Desenha a fatia de alta resolução mapeando coordenadas com o pixelRatio
                    tempCtx.drawImage(
                        img,
                        0, Math.round(srcY * pr), Math.round(targetWidth * pr), Math.round(currentSliceHeight * pr), 
                        Math.round(margins.left * pr), Math.round(margins.top * pr), 
                        Math.round(Math.max(1, targetWidth - margins.left - margins.right) * pr), 
                        Math.round(Math.max(1, currentSliceHeight * scaleX) * pr)
                    );
                }

                const isLossless = qualityConfig.usePng;
                const pageDataUrl = isLossless 
                    ? tempCanvas.toDataURL('image/png') 
                    : tempCanvas.toDataURL('image/jpeg', qualityConfig.jpegQuality);
                if (pdfWidth > 0 && pdfHeight > 0) {
                    const format = isLossless ? 'PNG' : 'JPEG';
                    const compressionMode = (pdfQuality === 'ultra' || pdfQuality === 'alta') ? 'SLOW' : 'FAST';
                    pdf.addImage(pageDataUrl, format, 0, 0, pdfWidth, pdfHeight, `page_${pageIndex}`, compressionMode);
                }

                pageIndex++;
                srcY += currentSliceHeight;
                await new Promise(r => setTimeout(r, 10)); // aliviar thread
            }

            // Restaura imediatamente os estilos originais
            targetEl.className = originalClassName;
            targetEl.setAttribute('style', originalStyle);
            setRenderProgress(null);
            return pdf;

        } catch (error) {
            console.error("Erro crítico ao gerar PDF:", error);
            targetEl.className = originalClassName;
            targetEl.setAttribute('style', originalStyle);
            setRenderProgress(null);
            addToast("Erro sistêmico ao carregar renderizador físico de PDF.", "error");
            return null;
        }
    };

    const handleDownloadDocument = async () => {
        const pdf = await generateProfessionalPDF();
        if (pdf) {
            pdf.save(`Documento_${mode}_${new Date().getTime()}.pdf`);
            addToast("PDF de alta resolução baixado com sucesso!", "success");
        }
    };

    const handleNativePrint = () => {
        addToast("Abrindo diálogo de impressão física do sistema...", "success");
        setTimeout(() => {
            window.print();
        }, 150);
    };

    return (
        <div className="fixed inset-0 bg-slate-900/85 z-[12000] flex items-center justify-center p-4 backdrop-blur-md animate-entrance print:hidden">
            {/* Modal Box */}
            <div className="bg-slate-800 w-full max-w-7xl h-[95vh] rounded-[2rem] flex flex-col shadow-2xl overflow-hidden border border-slate-700 relative">
                
                {/* Header do Visualizador */}
                <div className="bg-slate-900 p-4 border-b border-slate-800 flex justify-between items-center px-8 z-20 shadow-lg flex-wrap gap-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-indigo-600/20 rounded-xl text-indigo-400">
                            <FileText size={20} />
                        </div>
                        <div>
                            <h3 className="font-extrabold text-sm md:text-base text-white flex items-center gap-2">
                                Visualizador Oficial de Documentos GIPP <span className="text-[10px] bg-slate-800 font-bold px-2 py-0.5 rounded-full text-indigo-300 border border-slate-700/50">PDF HQ</span>
                            </h3>
                            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">A4 Standard • Processamento em Modo Imagem</p>
                        </div>
                    </div>

                    {/* Controles do visualizador */}
                    <div className="flex items-center gap-2 md:gap-4 flex-wrap">
                        {/* Seletor de Estilo / Paleta CSS */}
                        <div className="flex items-center bg-slate-800 border border-slate-700/50 rounded-xl p-1 gap-1">
                            <span className="text-[10px] text-slate-400 font-bold uppercase px-2 flex items-center gap-1.5 select-none md:inline hidden">
                                <Palette size={13} className="text-indigo-400" /> Estilo:
                            </span>
                            <button 
                                onClick={() => setPalette('cinza')}
                                className={`px-2.5 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${palette === 'cinza' ? 'bg-slate-700 text-white shadow-sm border border-slate-600/50' : 'text-slate-400 hover:text-white'}`}
                                title="Paleta Cinza Antracite (Padrão)"
                            >
                                Cinza
                            </button>
                            <button 
                                onClick={() => setPalette('azul')}
                                className={`px-2.5 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${palette === 'azul' ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                                title="Paleta Azul Celestial"
                            >
                                Azul
                            </button>
                            <button 
                                onClick={() => setPalette('verde')}
                                className={`px-2.5 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${palette === 'verde' ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                                title="Paleta Verde Realeza"
                            >
                                Verde
                            </button>
                        </div>

                        {/* Seletor de Margem / Ajustar Página */}
                        <div className="flex items-center bg-slate-800 border border-slate-700/50 rounded-xl p-1 gap-1">
                            <span className="text-[10px] text-slate-400 font-bold uppercase px-2 flex items-center gap-1.5 select-none md:inline hidden" title="Ajustar margens da página">
                                Margem:
                            </span>
                            <button 
                                onClick={() => setMarginType('abnt')}
                                className={`px-2 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${marginType === 'abnt' ? 'bg-slate-700 text-white shadow-sm border border-slate-600/50' : 'text-slate-400 hover:text-white'}`}
                                title="Margem Padrão (Superior: 3cm / Esquerda: 3cm / Inferior: 2cm / Direita: 2cm)"
                            >
                                Padrão
                            </button>
                            <button 
                                onClick={() => setMarginType('moderada')}
                                className={`px-2 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${marginType === 'moderada' ? 'bg-slate-700 text-white shadow-sm border border-slate-600/50' : 'text-slate-400 hover:text-white'}`}
                                title="Margem Média (2.0 cm em todas)"
                            >
                                Média
                            </button>
                            <button 
                                onClick={() => setMarginType('estreita')}
                                className={`px-2 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${marginType === 'estreita' ? 'bg-slate-700 text-white shadow-sm border border-slate-600/50' : 'text-slate-400 hover:text-white'}`}
                                title="Margem Estreita (1.5 cm em todas)"
                            >
                                Estreita
                            </button>
                            <button 
                                onClick={() => setMarginType('compacta')}
                                className={`px-2 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${marginType === 'compacta' ? 'bg-slate-700 text-white shadow-sm border border-slate-600/50' : 'text-slate-400 hover:text-white'}`}
                                title="Margem Compacta (1.0 cm em todas)"
                            >
                                Compacta
                            </button>
                            <button 
                                onClick={() => setMarginType('minima')}
                                className={`px-2 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${marginType === 'minima' ? 'bg-indigo-600/40 text-indigo-300 border border-indigo-500/40 shadow-sm font-black' : 'text-slate-400 hover:text-white'}`}
                                title="Margem Mínima (0.5 cm em todas - Economiza espaço)"
                            >
                                Mínima
                            </button>
                            <button 
                                onClick={() => setShowCustomMarginModal(true)}
                                className={`px-2.5 py-1 text-[11px] font-black uppercase transition-all rounded-lg flex items-center gap-1 ${marginType.startsWith('custom:') ? 'bg-purple-600/40 text-purple-250 border border-purple-500/40 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                                title="Configurar margem personalizada em milímetros"
                            >
                                <Sliders size={12} className={marginType.startsWith('custom:') ? 'text-purple-300' : 'text-slate-400'} />
                                <span>{marginType.startsWith('custom:') ? 'Personalizada*' : 'Custom'}</span>
                            </button>
                        </div>

                        {/* Seletor de Orientação da Página */}
                        <div className="flex items-center bg-slate-800 border border-slate-700/50 rounded-xl p-1 gap-1">
                            <span className="text-[10px] text-slate-400 font-bold uppercase px-2 flex items-center gap-1.5 select-none md:inline hidden" title="Mudar orientação da página">
                                Orientação:
                            </span>
                            <button 
                                onClick={() => setOrientation('portrait')}
                                className={`px-2.5 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${orientation === 'portrait' ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                                title="Formato Retrato (Vertical)"
                            >
                                Retrato
                            </button>
                            <button 
                                onClick={() => setOrientation('landscape')}
                                className={`px-2.5 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${orientation === 'landscape' ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                                title="Formato Paisagem (Horizontal)"
                            >
                                Paisagem
                            </button>
                        </div>

                        {/* Ajustar à largura da página */}
                        <div className="flex items-center bg-slate-800 border border-slate-700/50 rounded-xl p-1 gap-1">
                            <span className="text-[10px] text-slate-400 font-bold uppercase px-2 flex items-center gap-1.5 select-none md:inline hidden" title="Ajustar conteúdo para caber na largura da página (escala de impressão)">
                                Ajustar Largura:
                            </span>
                            <button 
                                onClick={() => { setContentScale(100); setIsAutoFit(false); }}
                                className={`px-2 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${contentScale === 100 && !isAutoFit ? 'bg-slate-700 text-white shadow-sm border border-slate-600/50' : 'text-slate-400 hover:text-white'}`}
                                title="Sem Escalar (100%)"
                            >
                                100%
                            </button>
                            <button 
                                onClick={() => { setContentScale(90); setIsAutoFit(false); }}
                                className={`px-2 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${contentScale === 90 && !isAutoFit ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                                title="Escala do conteúdo em 90%"
                            >
                                90%
                            </button>
                            <button 
                                onClick={() => { setContentScale(80); setIsAutoFit(false); }}
                                className={`px-2 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${contentScale === 80 && !isAutoFit ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                                title="Escala do conteúdo em 80%"
                            >
                                80%
                            </button>
                            <button 
                                onClick={() => handleAutoFitWidth()}
                                className={`px-2.5 py-1 text-[11px] font-black uppercase transition-all rounded-lg flex items-center gap-1 ${isAutoFit ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                                title="Calcular escala automaticamente para caber tabelas sem cortá-las no papel"
                            >
                                <Sparkles size={11} className={isAutoFit ? 'text-emerald-300 animate-pulse' : 'text-slate-400'} /> 
                                {isAutoFit && contentScale < 100 ? `Auto (${contentScale}%)` : 'Auto'}
                            </button>
                        </div>

                        {/* Zoom Controls */}
                        <div className="flex items-center bg-slate-800 border border-slate-700/50 rounded-xl p-1 gap-1">
                            <button 
                                onClick={() => setZoom(prev => Math.max(50, prev - 10))}
                                className="p-1 px-2.5 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg text-xs font-bold transition-all"
                                title="Diminuir Zoom"
                            >
                                <Minus size={14} />
                            </button>
                            <span className="text-xs font-bold font-mono text-slate-300 w-12 text-center select-none">{zoom}%</span>
                            <button 
                                onClick={() => setZoom(prev => Math.min(150, prev + 10))}
                                className="p-1 px-2.5 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg text-xs font-bold transition-all"
                                  title="Aumentar Zoom"
                            >
                                <Plus size={14} />
                            </button>
                            <button 
                                onClick={() => setZoom(100)}
                                className="p-1 px-2 text-slate-500 hover:text-indigo-400 font-black rounded-lg text-[10px] uppercase transition-all"
                                title="Resetar Zoom"
                            >
                                100%
                            </button>
                        </div>

                        {/* Seletor de Qualidade do PDF */}
                        <div className="flex items-center bg-slate-800 border border-slate-700/50 rounded-xl p-1 gap-1">
                            <span className="text-[10px] text-slate-400 font-bold uppercase px-2 flex items-center gap-1 select-none md:inline hidden" title="Definição e nitidez da renderização do PDF">
                                Nitidez:
                            </span>
                            <button 
                                onClick={() => setPdfQuality('ultra')}
                                className={`px-2.5 py-1 text-[11px] font-black uppercase transition-all rounded-lg flex items-center gap-1 ${pdfQuality === 'ultra' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                                title="Qualidade Máxima Ultra HD (3x DPI / Nitidez Vetorial Máxima)"
                            >
                                <Sparkles size={11} className={pdfQuality === 'ultra' ? 'text-amber-400' : 'text-slate-400'} />
                                Ultra HD
                            </button>
                            <button 
                                onClick={() => setPdfQuality('alta')}
                                className={`px-2 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${pdfQuality === 'alta' ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                                title="Alta Qualidade (2.2x DPI)"
                            >
                                Alta
                            </button>
                            <button 
                                onClick={() => setPdfQuality('normal')}
                                className={`px-2 py-1 text-[11px] font-black uppercase transition-all rounded-lg ${pdfQuality === 'normal' ? 'bg-slate-700 text-white shadow-sm border border-slate-600/50' : 'text-slate-400 hover:text-white'}`}
                                title="Padrão (Mais rápido)"
                            >
                                Padrão
                            </button>
                        </div>

                        <Button variant="ghost" onClick={onClose} className="border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700/50 hover:border-transparent py-2 px-4 transition-all text-xs">
                            Fechar
                        </Button>
                        <Button variant="primary" onClick={handleDownloadDocument} className="shadow-lg shadow-indigo-600/10 flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4.5 rounded-xl text-xs font-bold">
                            <Download size={16}/> Baixar PDF 
                        </Button>
                        <Button variant="success" onClick={handleNativePrint} className="shadow-lg shadow-emerald-600/10 flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-4.5 rounded-xl text-xs font-bold">
                            <Printer size={16}/> Imprimir
                        </Button>
                    </div>
                </div>

                {/* NOVO: Ajustes Avançados de Layout e Institucionalidade */}
                <div className="bg-slate-850 border-b border-slate-800 flex flex-col z-10 select-none">
                    {/* Tab Navigation Controls */}
                    <div className="flex border-b border-slate-800/85 bg-slate-900/60 overflow-x-auto scrollbar-none shrink-0">
                        {isCifraMode && (
                            <button
                                type="button"
                                onClick={() => setPreviewTab('cifra_controls')}
                                className={`px-6 py-3.5 text-xs font-extrabold uppercase tracking-widest border-b-2 flex items-center gap-2 transition-all shrink-0 ${previewTab === 'cifra_controls' ? 'border-amber-500 text-amber-300 bg-slate-800/60 shadow-xs' : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'}`}
                            >
                                <Music size={14} className={previewTab === 'cifra_controls' ? 'text-amber-400' : 'text-slate-400'} /> 
                                Ajuste da Cifra (Tom & Fonte)
                                <span className="bg-amber-500/20 text-amber-300 border border-amber-500/35 text-[9px] font-black px-2 py-0.5 rounded-full ml-1">
                                    Ao Vivo
                                </span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setPreviewTab('layout')}
                            className={`px-6 py-3.5 text-xs font-extrabold uppercase tracking-widest border-b-2 flex items-center gap-2 transition-all shrink-0 ${previewTab === 'layout' ? 'border-indigo-500 text-white bg-slate-800/50' : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'}`}
                        >
                            <Settings size={14} className={previewTab === 'layout' ? 'text-indigo-400' : 'text-slate-400'} /> 
                            Customização do Layout e Água
                        </button>
                        <button
                            type="button"
                            onClick={() => setPreviewTab('signatures_manager')}
                            className={`px-6 py-3.5 text-xs font-extrabold uppercase tracking-widest border-b-2 flex items-center gap-2 transition-all shrink-0 ${previewTab === 'signatures_manager' ? 'border-emerald-500 text-white bg-slate-800/50' : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'}`}
                        >
                            <PenTool size={14} className={previewTab === 'signatures_manager' ? 'text-emerald-400' : 'text-slate-400'} /> 
                            Assinaturas Pré-definidas Salvas
                            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 text-[10px] font-bold px-1.5 py-0.5 rounded-full ml-1 font-mono">
                                {savedSignatures.length}
                            </span>
                        </button>
                    </div>

                    {/* Tab 1: Layout Controls */}
                    {previewTab === 'layout' && (
                        <div className="px-8 py-3 flex flex-wrap items-center justify-between gap-4 animate-fadeIn">
                            <div className="flex items-center gap-6 flex-wrap">
                                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest flex items-center gap-1.5">
                                    <Settings size={12} className="text-indigo-400" /> Customização Institucional:
                                </span>

                                {/* Toggle de Marca d'água */}
                                <label className="flex items-center gap-2 text-xs font-bold text-slate-350 cursor-pointer hover:text-white transition-colors">
                                    <input 
                                        type="checkbox" 
                                        checked={showWatermark} 
                                        onChange={e => setShowWatermark(e.target.checked)}
                                        className="accent-indigo-500 rounded border-slate-700 bg-slate-900 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                                    />
                                    <span className="flex items-center gap-1"><Award size={13} className="text-slate-400" /> Marca d'água de Fundo</span>
                                </label>
                                
                                <div className="w-px h-4 bg-slate-800"></div>

                                {/* Toggle de Assinaturas */}
                                <label className="flex items-center gap-2 text-xs font-bold text-slate-350 cursor-pointer hover:text-white transition-colors">
                                    <input 
                                        type="checkbox" 
                                        checked={includeSignatures} 
                                        onChange={e => setIncludeSignatures(e.target.checked)}
                                        className="accent-indigo-500 rounded border-slate-700 bg-slate-900 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                                    />
                                    <span className="flex items-center gap-1"><PenTool size={13} className="text-slate-400" /> Incluir Assinaturas Oficiais</span>
                                </label>
                            </div>

                            {/* Inputs das assinaturas (Exibidos apenas se "includeSignatures" for verdadeiro) */}
                            {includeSignatures && (
                                <div className="flex items-center gap-3 animate-fadeIn flex-wrap">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="text-[9px] font-bold text-indigo-400 uppercase">Assinatura 1:</span>
                                        <input 
                                            type="text" 
                                            value={signatureName1} 
                                            onChange={e => setSignatureName1(e.target.value)} 
                                            placeholder="Nome da liderança"
                                            className="bg-slate-900 text-slate-150 text-[11px] font-bold border border-slate-700 rounded-lg px-2 py-1 w-32 outline-none focus:ring-1 focus:ring-indigo-500 placeholder-slate-600" 
                                            title="Nome da Assinatura 1"
                                        />
                                        <input 
                                            type="text" 
                                            value={signatureTitle1} 
                                            onChange={e => setSignatureTitle1(e.target.value)} 
                                            placeholder="Cargo / Ministério"
                                            className="bg-slate-900 text-slate-400 text-[11px] font-semibold border border-slate-700 rounded-lg px-2 py-1 w-28 outline-none focus:ring-1 focus:ring-indigo-500 placeholder-slate-600" 
                                            title="Cargo da Assinatura 1"
                                        />
                                    </div>
                                    <span className="text-slate-700 font-bold hidden sm:inline">•</span>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="text-[9px] font-bold text-indigo-400 uppercase">Assinatura 2:</span>
                                        <input 
                                            type="text" 
                                            value={signatureName2} 
                                            onChange={e => setSignatureName2(e.target.value)} 
                                            placeholder="Nome da liderança"
                                            className="bg-slate-900 text-slate-150 text-[11px] font-bold border border-slate-700 rounded-lg px-2 py-1 w-32 outline-none focus:ring-1 focus:ring-indigo-500 placeholder-slate-600" 
                                            title="Nome da Assinatura 2"
                                        />
                                        <input 
                                            type="text" 
                                            value={signatureTitle2} 
                                            onChange={e => setSignatureTitle2(e.target.value)} 
                                            placeholder="Cargo / Ministério"
                                            className="bg-slate-900 text-slate-400 text-[11px] font-semibold border border-slate-700 rounded-lg px-2 py-1 w-28 outline-none focus:ring-1 focus:ring-indigo-500 placeholder-slate-600" 
                                            title="Cargo da Assinatura 2"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Tab 2: Signatures Manager */}
                    {previewTab === 'signatures_manager' && (
                        <div className="px-8 py-4 bg-slate-850 animate-fadeIn grid grid-cols-1 lg:grid-cols-12 gap-6 items-start border-t border-slate-800">
                            {/* Cadastrar Nova Liderança / Assinatura */}
                            <form onSubmit={(e) => { e.preventDefault(); }} className="lg:col-span-4 bg-slate-900 p-4 border border-slate-800 rounded-2xl space-y-3 shadow-inner">
                                <h4 className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest flex items-center gap-1.5">
                                    <Plus size={12} /> Cadastrar Nova Assinatura
                                </h4>
                                <p className="text-[11px] text-slate-400 font-medium">Salve novas lideranças pré-definidas para que fiquem salvas no navegador para futuras impressões do sistema.</p>
                                
                                <div className="space-y-2.5 pt-1">
                                    <div>
                                        <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nome Completo do Membro / Liderança</label>
                                        <input 
                                            type="text"
                                            value={newSigName}
                                            onChange={e => setNewSigName(e.target.value)}
                                            placeholder="Ex: Pr. Geraldo de Alencar"
                                            className="w-full bg-slate-800 text-slate-100 text-xs border border-slate-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder-slate-600 font-bold"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Cargo / Ministério / Função</label>
                                        <input 
                                            type="text"
                                            value={newSigTitle}
                                            onChange={e => setNewSigTitle(e.target.value)}
                                            placeholder="Ex: 2º Vice-Presidente ou Tesoureiro Oficial"
                                            className="w-full bg-slate-800 text-slate-100 text-xs border border-slate-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder-slate-600 font-bold"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!newSigName.trim() || !newSigTitle.trim()) {
                                                addToast("Por favor, preencha o nome e o cargo/ministério.", "error");
                                                return;
                                            }
                                            const newSig = {
                                                id: `sig_${Date.now()}`,
                                                name: newSigName.trim(),
                                                title: newSigTitle.trim()
                                            };
                                            const updated = [...savedSignatures, newSig];
                                            setSavedSignatures(updated);
                                            localStorage.setItem("gipp_predefined_signatures", JSON.stringify(updated));
                                            setNewSigName("");
                                            setNewSigTitle("");
                                            addToast("Assinatura salva com sucesso!", "success");
                                        }}
                                        className="w-full mt-2 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 hover:scale-[1.02] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 border-0 cursor-pointer"
                                    >
                                        <Save size={13} /> Gravar Assinatura na Lista
                                    </button>
                                </div>
                            </form>

                            {/* Listagem de Assinaturas pré-definidas */}
                            <div className="lg:col-span-8 space-y-3">
                                <div className="flex justify-between items-center px-1 flex-wrap gap-2">
                                    <h4 className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest flex items-center gap-1.5">
                                        <ClipboardList size={13} className="text-emerald-400" /> Assinaturas Pré-definidas Salvas
                                    </h4>
                                    <div className="flex gap-4 text-[10px] font-bold text-slate-400 uppercase">
                                        <span>Slot 1: <strong className="text-indigo-400">{signatureName1 || 'Nenhum'}</strong></span>
                                        <span>•</span>
                                        <span>Slot 2: <strong className="text-emerald-400">{signatureName2 || 'Nenhum'}</strong></span>
                                    </div>
                                </div>
                                
                                {savedSignatures.length === 0 ? (
                                    <div className="p-8 text-center bg-slate-900 border border-dashed border-slate-800 rounded-2xl">
                                        <PenTool className="text-slate-600 mx-auto mb-2 animate-pulse" size={24} />
                                        <p className="text-xs text-slate-400 font-bold uppercase">Nenhuma assinatura pré-definida salva.</p>
                                        <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">Cadastre uma assinatura no formulário ao lado para começar.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[190px] overflow-y-auto custom-scrollbar pr-1">
                                        {savedSignatures.map(sig => (
                                            <div key={sig.id} className="bg-slate-900/60 border border-slate-800 hover:border-slate-700 rounded-xl p-3 flex flex-col justify-between gap-3 shadow-md transition-colors">
                                                <div>
                                                    <p className="text-xs font-black text-slate-100 uppercase tracking-tight truncate">{sig.name}</p>
                                                    <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider truncate mb-1">{sig.title}</p>
                                                </div>
                                                <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 gap-2 mt-auto">
                                                    <div className="flex gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSignatureName1(sig.name);
                                                                setSignatureTitle1(sig.title);
                                                                setIncludeSignatures(true);
                                                                addToast(`"${sig.name}" definido no Slot 1!`, "success");
                                                            }}
                                                            className="text-[9px] font-black uppercase text-indigo-400 border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 px-2.5 py-1 rounded transition-colors cursor-pointer"
                                                            title="Aplicar no primeiro espaço de assinatura"
                                                        >
                                                            Slot 1
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSignatureName2(sig.name);
                                                                setSignatureTitle2(sig.title);
                                                                setIncludeSignatures(true);
                                                                addToast(`"${sig.name}" definido no Slot 2!`, "success");
                                                            }}
                                                            className="text-[9px] font-black uppercase text-emerald-400 border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 px-2.5 py-1 rounded transition-colors cursor-pointer"
                                                            title="Aplicar no segundo espaço de assinatura"
                                                        >
                                                            Slot 2
                                                        </button>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const updated = savedSignatures.filter(s => s.id !== sig.id);
                                                            setSavedSignatures(updated);
                                                            localStorage.setItem("gipp_predefined_signatures", JSON.stringify(updated));
                                                            addToast("Assinatura predefinida excluída.", "info");
                                                        }}
                                                        className="text-rose-500 hover:text-rose-450 hover:bg-rose-500/15 p-1 rounded transition-colors ml-auto border-0 bg-transparent cursor-pointer"
                                                        title="Excluir da lista"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Tab 3: Cifra & Louvor Real-time Controls */}
                    {previewTab === 'cifra_controls' && isCifraMode && (
                        <div className="px-8 py-3.5 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 animate-fadeIn">
                            <div className="flex items-center gap-4 flex-wrap">
                                {/* Bloco de Transposição de Tom */}
                                <div className="flex items-center gap-1.5 bg-slate-900 border border-indigo-500/30 rounded-xl p-1.5 shadow-sm">
                                    <span className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-wider px-2 flex items-center gap-1.5">
                                        <Music size={12} /> Tom da Cifra:
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateSemitones(-1)}
                                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white font-black text-xs rounded-lg border border-slate-700 transition-all shadow-xs cursor-pointer"
                                        title="Descer 1 Semitom (-1/2 tom)"
                                    >
                                        -1 Semitom
                                    </button>
                                    <div className="px-3 py-1 bg-indigo-950 border border-indigo-500/50 rounded-lg flex items-center gap-1.5">
                                        <span className="text-xs font-black text-indigo-200 font-mono tracking-wider">{currentTom}</span>
                                        {semitones !== 0 && (
                                            <span className="text-[9px] font-bold text-amber-400 font-mono">
                                                ({semitones > 0 ? `+${semitones}` : semitones}st)
                                            </span>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateSemitones(1)}
                                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white font-black text-xs rounded-lg border border-slate-700 transition-all shadow-xs cursor-pointer"
                                        title="Subir 1 Semitom (+1/2 tom)"
                                    >
                                        +1 Semitom
                                    </button>
                                    {/* Seletor Cromático Direto */}
                                    <select
                                        value={currentTom}
                                        onChange={(e) => handleUpdateSemitones(e.target.value)}
                                        className="bg-slate-800 text-white text-xs font-bold border border-slate-700 rounded-lg px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                                        title="Mudar para Tom Específico"
                                    >
                                        {CHROMATIC_SCALE_SHARP.map((t) => (
                                            <option key={t} value={t} className="bg-slate-900 text-white">
                                                {t} {t === songTomOriginal ? '(Original)' : ''}
                                            </option>
                                        ))}
                                    </select>
                                    {semitones !== 0 && (
                                        <button
                                            type="button"
                                            onClick={() => handleResetSemitones()}
                                            className="px-2 py-1 text-[10px] font-bold text-slate-400 hover:text-white underline hover:no-underline transition-all cursor-pointer"
                                            title="Restaurar Tom Original"
                                        >
                                            Reset ({songTomOriginal})
                                        </button>
                                    )}
                                </div>

                                {/* Bloco de Tamanho de Fonte */}
                                <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700/50 rounded-xl p-1.5 shadow-sm">
                                    <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider px-2 flex items-center gap-1.5">
                                        <Type size={12} className="text-amber-400" /> Tamanho da Fonte:
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateFontSize(fontSize - 1)}
                                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white font-bold text-xs rounded-lg border border-slate-700 transition-all cursor-pointer"
                                        title="Diminuir Fonte (A-)"
                                    >
                                        A-
                                    </button>
                                    <span className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono font-bold text-amber-300">
                                        {fontSize}px
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateFontSize(fontSize + 1)}
                                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white font-bold text-xs rounded-lg border border-slate-700 transition-all cursor-pointer"
                                        title="Aumentar Fonte (A+)"
                                    >
                                        A+
                                    </button>
                                    {/* Chips de tamanhos rápidos */}
                                    <div className="hidden sm:flex items-center gap-1 border-l border-slate-800 pl-2">
                                        {[10, 11, 12, 13, 14, 16].map((sz) => (
                                            <button
                                                key={sz}
                                                type="button"
                                                onClick={() => handleUpdateFontSize(sz)}
                                                className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded cursor-pointer ${fontSize === sz ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40' : 'text-slate-400 hover:text-white bg-slate-800/60'}`}
                                            >
                                                {sz}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Bloco de Otimização de Espaço / Margem para Cifra */}
                                <div className="flex items-center gap-1.5 bg-slate-900 border border-emerald-500/30 rounded-xl p-1.5 shadow-sm">
                                    <span className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-wider px-2 flex items-center gap-1.5">
                                        <Sparkles size={12} /> Otimizar Espaço:
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMarginType('minima');
                                            addToast("Margem Mínima (0.5cm) aplicada para máximo aproveitamento!", "success");
                                        }}
                                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${marginType === 'minima' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-800 text-emerald-300 hover:bg-slate-700 border border-emerald-500/30'}`}
                                        title="Aplicar Margem Mínima de 0.5cm para caber mais estrofes por página"
                                    >
                                        Margem Mínima (0.5cm)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMarginType('compacta');
                                            addToast("Margem Compacta (1.0cm) aplicada!", "info");
                                        }}
                                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${marginType === 'compacta' ? 'bg-slate-700 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'}`}
                                        title="Aplicar Margem Compacta de 1.0cm"
                                    >
                                        Compacta (1.0cm)
                                    </button>
                                </div>
                            </div>

                            <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1.5">
                                <Info size={13} className="text-amber-400 shrink-0" />
                                <span>Os ajustes de tom, fonte e margem são sincronizados instantaneamente no PDF.</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Área Interna de Preview com Centralização */}
                <div className="flex-1 overflow-auto bg-slate-900/50 custom-scrollbar p-6 flex justify-center items-start">
                    <div 
                        style={{ 
                            transform: `scale(${zoom / 100})`, 
                            transformOrigin: 'top center',
                            transition: 'transform 0.15s ease-out'
                        }}
                        className="mb-8"
                    >
                        <div 
                            ref={contentRef} 
                            style={{ 
                                width: `${targetWidth}px`, 
                                minHeight: `${targetHeight}px`,
                                boxSizing: 'border-box',
                                position: 'relative'
                            }}
                            className="bg-white shadow-2xl border border-slate-700/30 flex flex-col rounded-sm origin-top animate-fadeIn"
                        >
                            <PrintSystem 
                                mode={mode} 
                                data={data} 
                                palette={palette} 
                                marginType={marginType} 
                                contentScale={contentScale} 
                                orientation={orientation}
                                includeSignatures={includeSignatures}
                                customSignatureName1={signatureName1}
                                customSignatureTitle1={signatureTitle1}
                                customSignatureName2={signatureName2}
                                customSignatureTitle2={signatureTitle2}
                                showWatermark={showWatermark}
                            />
                            <PageBoundaryIndicators marginType={marginType} targetHeight={targetHeight} contentRef={contentRef} />
                        </div>
                    </div>
                </div>

                {/* Progress Overlay */}
                {renderProgress && (
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 z-[13000] animate-fadeIn">
                        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl max-w-sm w-full text-center space-y-4 shadow-2xl">
                            <Loader2 className="animate-spin text-indigo-500 mx-auto" size={36} />
                            <div className="space-y-1">
                                <h4 className="font-bold text-white text-sm">Processando Documento</h4>
                                <p className="text-xs text-slate-400 font-medium">{renderProgress}</p>
                            </div>
                            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                <div className="bg-indigo-500 h-full rounded-full animate-pulse" style={{ width: '80%' }}></div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Dialog de Margens Personalizadas */}
                {showCustomMarginModal && (
                    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-[14000] animate-fadeIn">
                        <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full p-6 shadow-2xl text-white space-y-5">
                            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                                <div className="flex items-center gap-2.5">
                                    <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl">
                                        <Sliders size={18} />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-black text-white">Margens Personalizadas</h3>
                                        <p className="text-xs text-slate-400 font-medium">Configure as dimensões exatas de margem da página em milímetros</p>
                                    </div>
                                </div>
                                <button 
                                    type="button" 
                                    onClick={() => setShowCustomMarginModal(false)}
                                    className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            {/* Presets Rápidos */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Modelos Rápidos:</label>
                                <div className="grid grid-cols-3 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMarginType('zero');
                                            setCustomTop(0); setCustomBottom(0); setCustomLeft(0); setCustomRight(0);
                                            setCustomMarginUniform(0);
                                            addToast("Margem Zero (0mm) configurada!", "info");
                                        }}
                                        className={`p-2 rounded-xl text-xs font-bold text-center border transition-all cursor-pointer ${marginType === 'zero' ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'}`}
                                    >
                                        Sem Margem (0mm)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMarginType('minima');
                                            setCustomTop(5); setCustomBottom(5); setCustomLeft(5); setCustomRight(5);
                                            setCustomMarginUniform(5);
                                            addToast("Margem Mínima (5mm) configurada!", "info");
                                        }}
                                        className={`p-2 rounded-xl text-xs font-bold text-center border transition-all cursor-pointer ${marginType === 'minima' ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'}`}
                                    >
                                        Mínima (5mm)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMarginType('compacta');
                                            setCustomTop(10); setCustomBottom(10); setCustomLeft(10); setCustomRight(10);
                                            setCustomMarginUniform(10);
                                            addToast("Margem Compacta (10mm) configurada!", "info");
                                        }}
                                        className={`p-2 rounded-xl text-xs font-bold text-center border transition-all cursor-pointer ${marginType === 'compacta' ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'}`}
                                    >
                                        Compacta (10mm)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMarginType('estreita');
                                            setCustomTop(15); setCustomBottom(15); setCustomLeft(15); setCustomRight(15);
                                            setCustomMarginUniform(15);
                                            addToast("Margem Estreita (15mm) configurada!", "info");
                                        }}
                                        className={`p-2 rounded-xl text-xs font-bold text-center border transition-all cursor-pointer ${marginType === 'estreita' ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'}`}
                                    >
                                        Estreita (15mm)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMarginType('moderada');
                                            setCustomTop(20); setCustomBottom(20); setCustomLeft(20); setCustomRight(20);
                                            setCustomMarginUniform(20);
                                            addToast("Margem Média (20mm) configurada!", "info");
                                        }}
                                        className={`p-2 rounded-xl text-xs font-bold text-center border transition-all cursor-pointer ${marginType === 'moderada' ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'}`}
                                    >
                                        Média (20mm)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMarginType('abnt');
                                            setCustomTop(30); setCustomBottom(20); setCustomLeft(30); setCustomRight(20);
                                            addToast("Margem Padrão ABNT configurada!", "info");
                                        }}
                                        className={`p-2 rounded-xl text-xs font-bold text-center border transition-all cursor-pointer ${marginType === 'abnt' ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'}`}
                                    >
                                        Padrão (30/20mm)
                                    </button>
                                </div>
                            </div>

                            {/* Margem Uniforme Slider */}
                            <div className="space-y-2 bg-slate-800/60 p-4 rounded-2xl border border-slate-800">
                                <div className="flex justify-between items-center text-xs font-bold">
                                    <span className="text-slate-300">Margem Uniforme (Todos os Lados):</span>
                                    <span className="text-indigo-400 font-mono font-black">{customMarginUniform} mm</span>
                                </div>
                                <input 
                                    type="range"
                                    min="0"
                                    max="40"
                                    value={customMarginUniform}
                                    onChange={(e) => {
                                        const val = Number(e.target.value);
                                        setCustomMarginUniform(val);
                                        setCustomTop(val);
                                        setCustomBottom(val);
                                        setCustomLeft(val);
                                        setCustomRight(val);
                                        setMarginType(`custom:${val},${val},${val},${val}`);
                                    }}
                                    className="w-full accent-indigo-500 cursor-pointer"
                                />
                                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                                    <span>0mm (Sem margem)</span>
                                    <span>10mm</span>
                                    <span>20mm</span>
                                    <span>40mm</span>
                                </div>
                            </div>

                            {/* Ajuste Individual por Lado */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Ajuste Específico por Lado (mm):</label>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-400 block mb-1">Superior (Topo):</label>
                                        <input 
                                            type="number"
                                            min="0"
                                            max="60"
                                            value={customTop}
                                            onChange={(e) => {
                                                const val = Math.max(0, Number(e.target.value) || 0);
                                                setCustomTop(val);
                                                setMarginType(`custom:${val},${customBottom},${customLeft},${customRight}`);
                                            }}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:border-indigo-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-400 block mb-1">Inferior (Base):</label>
                                        <input 
                                            type="number"
                                            min="0"
                                            max="60"
                                            value={customBottom}
                                            onChange={(e) => {
                                                const val = Math.max(0, Number(e.target.value) || 0);
                                                setCustomBottom(val);
                                                setMarginType(`custom:${customTop},${val},${customLeft},${customRight}`);
                                            }}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:border-indigo-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-400 block mb-1">Esquerda:</label>
                                        <input 
                                            type="number"
                                            min="0"
                                            max="60"
                                            value={customLeft}
                                            onChange={(e) => {
                                                const val = Math.max(0, Number(e.target.value) || 0);
                                                setCustomLeft(val);
                                                setMarginType(`custom:${customTop},${customBottom},${val},${customRight}`);
                                            }}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:border-indigo-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-400 block mb-1">Direita:</label>
                                        <input 
                                            type="number"
                                            min="0"
                                            max="60"
                                            value={customRight}
                                            onChange={(e) => {
                                                const val = Math.max(0, Number(e.target.value) || 0);
                                                setCustomRight(val);
                                                setMarginType(`custom:${customTop},${customBottom},${customLeft},${val}`);
                                            }}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:border-indigo-500 outline-none"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowCustomMarginModal(false)}
                                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer"
                                >
                                    Concluir e Aplicar
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export const PrintSystem = ({ 
    mode, 
    data, 
    palette = 'cinza', 
    marginType = 'abnt', 
    contentScale = 100, 
    orientation = 'landscape',
    includeSignatures = false,
    customSignatureName1 = '',
    customSignatureTitle1 = '',
    customSignatureName2 = '',
    customSignatureTitle2 = '',
    showWatermark = false
}) => {
    const { appId = 'gipp_default' } = useContext(ChurchContext) || {};
    if (!mode || !data) return null;

    // Configuração de margens dinâmicas de acordo com o seletor de layout
    const getMarginStyle = (mType: string) => {
        if (mType && mType.startsWith('custom:')) {
            const parts = mType.replace('custom:', '').split(',').map(Number);
            return {
                paddingTop: `${parts[0] !== undefined ? parts[0] : 10}mm`,
                paddingBottom: `${parts[1] !== undefined ? parts[1] : 10}mm`,
                paddingLeft: `${parts[2] !== undefined ? parts[2] : 10}mm`,
                paddingRight: `${parts[3] !== undefined ? parts[3] : 10}mm`
            };
        }
        if (mType === 'zero') return { paddingTop: '0mm', paddingLeft: '0mm', paddingBottom: '0mm', paddingRight: '0mm' };
        if (mType === 'minima') return { paddingTop: '5mm', paddingLeft: '5mm', paddingBottom: '5mm', paddingRight: '5mm' };
        if (mType === 'compacta') return { paddingTop: '10mm', paddingLeft: '10mm', paddingBottom: '10mm', paddingRight: '10mm' };
        if (mType === 'estreita') return { paddingTop: '15mm', paddingLeft: '15mm', paddingBottom: '15mm', paddingRight: '15mm' };
        if (mType === 'moderada') return { paddingTop: '20mm', paddingLeft: '20mm', paddingBottom: '20mm', paddingRight: '20mm' };
        return { paddingTop: '30mm', paddingLeft: '30mm', paddingBottom: '20mm', paddingRight: '20mm' }; // abnt / padrão
    };
    const selectedMargin = getMarginStyle(marginType);

    // Paleta de cores para customização de Layout do Cabeçalho e Títulos de Relatórios
    const colorMap = {
        cinza: {
            borderHeader: 'border-slate-900',
            borderLogo: 'border-slate-900',
            borderAccent: 'border-slate-900',
            textTitle: 'text-slate-950',
            textSubtitle: 'text-slate-800',
            borderTableHead: 'border-slate-400',
            bgTableHead: 'bg-slate-100'
        },
        azul: {
            borderHeader: 'border-indigo-600',
            borderLogo: 'border-indigo-600',
            borderAccent: 'border-indigo-600',
            textTitle: 'text-indigo-950',
            textSubtitle: 'text-indigo-800',
            borderTableHead: 'border-indigo-300',
            bgTableHead: 'bg-indigo-50/65'
        },
        verde: {
            borderHeader: 'border-emerald-600',
            borderLogo: 'border-emerald-600',
            borderAccent: 'border-emerald-600',
            textTitle: 'text-emerald-950',
            textSubtitle: 'text-emerald-800',
            borderTableHead: 'border-emerald-300',
            bgTableHead: 'bg-emerald-50/65'
        }
    };

    const colors = colorMap[palette as 'cinza' | 'azul' | 'verde'] || colorMap.cinza;

    const OfficialHeader = () => (
        <div className={`flex items-center gap-6 border-b-4 ${colors.borderHeader} pb-4 mb-6 avoid-break relative z-10`}>
            {data.igreja?.logo ? (
                <img src={data.igreja.logo} className="h-20 w-20 object-contain" alt="Logo"/>
            ) : (
                <div className={`h-20 w-20 border-2 ${colors.borderLogo} flex items-center justify-center p-2 text-center text-[10px] font-bold`}>Sem Logo</div>
            )}
            <div className="flex-1 text-center">
                <h1 className={`font-serif text-2xl font-black uppercase ${colors.textTitle} leading-tight mb-1`}>{data.igreja?.nome || "Ministério"}</h1>
                <p className="text-[11px] text-slate-600 font-medium">
                    {data.igreja?.endereco} - {data.igreja?.cidade}/{data.igreja?.uf} • CNPJ: {data.igreja?.cnpj}
                </p>
                {data.igreja?.pastor && <p className="text-[11px] text-slate-800 font-bold mt-1 uppercase">Pastor Presidente: {data.igreja?.pastor}</p>}
            </div>
            <div className="w-24 flex flex-col items-end justify-center text-right">
                 <p className="text-[9px] font-bold text-slate-500 uppercase">Emissão</p>
                 <p className="text-sm font-black text-slate-900">{new Date().toLocaleDateString('pt-BR')}</p>
                 <p className="text-[8px] text-slate-400 mt-2 text-right">GIPP System</p>
            </div>
        </div>
    );

    // ESTRUTURA GLOBAL DE PÁGINA REFORMULADA (Evita a tabela gigante que corrompia as quebras de página)
    const PageContainer = ({ title = undefined, subtitle = undefined, customHeader = undefined, children = undefined, ...props }: { title?: any; subtitle?: any; customHeader?: any; children?: any; [key: string]: any }) => {
        const header = customHeader || (
            <div className="mb-6 avoid-break">
                <OfficialHeader />
                {title && (
                    <div className={`mb-4 border-l-4 ${colors.borderAccent} pl-4 py-1`}>
                        <h2 className={`text-2xl font-black uppercase tracking-tight ${colors.textTitle}`}>{title}</h2>
                        {subtitle && <p className="text-sm text-slate-600 font-bold uppercase">{subtitle}</p>}
                    </div>
                )}
            </div>
        );

        const scaleStyle = contentScale !== 100 ? {
            transform: `scale(${contentScale / 100})`,
            transformOrigin: 'top left',
            width: `${10000 / contentScale}%`,
        } : {};

        // Seção de Assinaturas dinâmicas
        const SignatureSection = () => {
            if (!includeSignatures) return null;
            return (
                <div className="mt-12 avoid-break pt-8 flex justify-around gap-6 text-center w-full relative z-10 border-t border-slate-200">
                    <div className="flex flex-col items-center max-w-[250px] flex-1">
                        <div className="w-48 border-b-2 border-slate-400 mb-2 h-6"></div>
                        <p className="text-xs font-black uppercase text-slate-800 tracking-tight leading-tight">{customSignatureName1 || data.igreja?.pastor || "Pastor Presidente"}</p>
                        <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">{customSignatureTitle1 || "Assinatura do Pastor"}</p>
                    </div>
                    <div className="flex flex-col items-center max-w-[250px] flex-1">
                        <div className="w-48 border-b-2 border-slate-400 mb-2 h-6"></div>
                        <p className="text-xs font-black uppercase text-slate-800 tracking-tight leading-tight">{customSignatureName2 || data.igreja?.tesoureiro1 || "Tesouaria Coordenadora"}</p>
                        <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">{customSignatureTitle2 || "Assinatura Responsável"}</p>
                    </div>
                </div>
            );
        };

        return (
            <div className="w-full bg-white mx-auto print-block relative text-slate-900" style={{ width: '100%', boxSizing: 'border-box', ...selectedMargin }}>
                {showWatermark && (
                    <div className="absolute inset-0 flex items-center justify-center opacity-[0.035] pointer-events-none select-none z-0" style={{ transform: 'rotate(-25deg)' }}>
                        {data.igreja?.logo ? (
                            <img src={data.igreja.logo} className="w-[380px] h-[380px] object-contain" alt="Watermark Logo" />
                        ) : (
                            <span className="font-serif font-black text-6xl tracking-widest text-slate-950 uppercase">{data.igreja?.nome || "GIPP SYSTEM"}</span>
                        )}
                    </div>
                )}
                <table className="w-full border-collapse relative z-10">
                    <thead className="table-header-group">
                        <tr>
                            <td className="pb-4">
                                <div style={scaleStyle}>
                                    {header}
                                </div>
                            </td>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td className="align-top">
                                <div className="w-full flex flex-col gap-2 relative z-10" style={scaleStyle}>
                                     {children}
                                     <SignatureSection />
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        );
    };

    const Table = ({ headers, children }) => (
        <div className="w-full mb-8">
            <table className="w-full text-sm border-collapse border border-slate-300">
                <thead className={`${colors.bgTableHead} border-b-2 ${colors.borderTableHead}`}>
                    <tr>
                        {headers.map((h, i) => (
                            <th key={i} className={`p-3 uppercase text-[10px] font-black text-slate-700 tracking-wider border-r border-slate-300 last:border-r-0 ${h.align === 'right' ? 'text-right' : h.align === 'center' ? 'text-center' : 'text-left'}`}>
                                {h.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                    {children}
                </tbody>
            </table>
        </div>
    );

    // --- RECIBO PROFISSIONAL ---
    if (mode === 'recibo') {
        const item = data.item;
        const isEntrada = item.tipo === 'entrada';
        const isSaida = item.tipo === 'saida';
        const isCarne = item.parcelas !== undefined;

        let titulo = "RECIBO";
        let valorStr = "0,00";
        let texto = "";
        let assinador = "";
        let dataRecibo = "";

        if (isEntrada) {
            valorStr = parseFloat(item.valor).toFixed(2);
            texto = `Recebemos de ${item.membro_nome || 'CONTRIBUINTE NÃO IDENTIFICADO'}, a importância supra de R$ ${valorStr} referente a ${item.descricao || item.categoria}.`;
            assinador = data.igreja?.tesoureiro1 || data.igreja?.pastor || "Tesouraria";
            dataRecibo = item.data_competencia || item.data_pagamento || getTodayDate();
        } else if (isSaida) {
            titulo = "RECIBO DE PAGAMENTO";
            valorStr = parseFloat(item.valor).toFixed(2);
            let fornecedorNome = item.fornecedor_id ? (data.fornecedores?.find(f=>f.id === item.fornecedor_id)?.nome || item.fornecedor_id) : 'FORNECEDOR';
            texto = `Pagamos a ${fornecedorNome}, a importância supra de R$ ${valorStr} referente a ${item.descricao}.`;
            assinador = fornecedorNome; // O recebedor assina
            dataRecibo = item.data_vencimento || item.data_pagamento || getTodayDate();
        } else if (isCarne) {
            let totalPago = (item.parcelas||[]).filter(p=>p.status==='pago').reduce((a,curr)=>a+(parseFloat(curr.valor)||0), 0);
            valorStr = totalPago.toFixed(2);
            let membroNome = data.membros?.find(m=>m.id === item.membro_id)?.nome || 'CONTRIBUINTE';
            texto = `Recebemos de ${membroNome}, a importância supra de R$ ${valorStr} referente ao pagamento parcial/total do carnê: ${item.titulo}.`;
            assinador = data.igreja?.tesoureiro1 || data.igreja?.pastor || "Tesouraria";
            dataRecibo = getTodayDate();
        }

        return (
            <div className="w-full h-full flex items-center justify-center bg-white relative overflow-hidden" style={selectedMargin}>
                <div className="w-[210mm] h-[148mm] bg-white p-8 flex flex-col border-2 border-slate-200 shrink-0">
                    <div className="border-4 border-double border-slate-800 p-8 h-full flex flex-col relative">
                        <div className="flex justify-between items-start border-b-2 border-slate-800 pb-4 mb-8">
                            <div className="flex gap-4 items-center">
                                 {data.igreja?.logo && <img src={data.igreja.logo} className="w-16 h-16 object-contain"/>}
                                 <div>
                                     <h2 className="font-serif text-2xl font-black uppercase tracking-widest text-slate-900">{data.igreja?.nome}</h2>
                                     <p className="text-xs text-slate-600 font-bold">CNPJ: {data.igreja?.cnpj}</p>
                                 </div>
                            </div>
                            <div className="text-right">
                                <h1 className="text-3xl font-black uppercase text-slate-300 tracking-widest">{titulo}</h1>
                                <div className="mt-2 bg-slate-100 border-2 border-slate-800 px-4 py-2 inline-block">
                                    <span className="text-xl font-black text-slate-800">R$ {valorStr}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 flex flex-col justify-center mb-8">
                            <p className="text-lg text-slate-800 leading-loose text-justify font-medium indent-12">
                                {texto}
                            </p>
                            <p className="text-lg text-slate-800 leading-loose mt-4">
                                Para maior clareza, firmamos o presente recibo.
                            </p>
                        </div>

                        <div className="mt-auto flex flex-col items-center pb-4">
                            <p className="text-sm font-bold text-slate-600 mb-12">{data.igreja?.cidade || 'Cidade'}, {new Date(dataRecibo).toLocaleDateString('pt-BR', {day:'numeric', month:'long', year:'numeric'})}</p>
                            <div className="w-96 border-b-2 border-slate-800 mb-2"></div>
                            <p className="text-sm font-black uppercase text-slate-800">{assinador}</p>
                            <p className="text-xs text-slate-500 uppercase">{isSaida ? 'Assinatura do Recebedor' : 'Emissor'}</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // --- NOVOS CERTIFICADOS OFICIAIS (A4 PAISAGEM - ALTO PADRÃO) ---
    if (mode.startsWith('cert_')) {
        const hojeExtenso = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
        
        // Margens padrão exigidas que se adaptam conforme o painel se alterado, mantendo o padrão ABNT (Superior: 30mm, Esquerda: 30mm, Inferior: 20mm, Direita: 20mm)
        const certificateMargin = {
            ...selectedMargin,
            boxSizing: 'border-box' as const
        };

        const isLandscape = orientation === 'landscape';
        const cardWidth = isLandscape ? 1123 : 794;
        const cardHeight = isLandscape ? 794 : 1123;
        const scale = contentScale / 100;

        const scaledContainerStyle = contentScale !== 100 ? {
            width: `${cardWidth * scale}px`,
            height: `${cardHeight * scale}px`,
            overflow: 'hidden' as const,
            position: 'relative' as const
        } : {
            width: `${cardWidth}px`,
            height: `${cardHeight}px`,
            position: 'relative' as const
        };

        const cardStyle = {
            width: `${cardWidth}px`,
            height: `${cardHeight}px`,
            ...certificateMargin,
            transform: contentScale !== 100 ? `scale(${scale})` : 'none',
            transformOrigin: 'top left',
            position: 'absolute' as const,
            top: 0,
            left: 0,
        };

        const CertificatePage = ({ className = '', style = {}, children }) => (
            <div style={scaledContainerStyle}>
                <div 
                    className={`relative overflow-hidden ${className}`} 
                    style={{
                        ...cardStyle,
                        ...style
                    }}
                >
                    {children}
                </div>
            </div>
        );

        const Seal = ({ color }) => (
            <div className={`absolute bottom-8 left-8 w-28 h-28 rounded-full border-8 border-double flex items-center justify-center shadow-lg opacity-90`} style={{ borderColor: color }}>
                <div className={`w-20 h-20 rounded-full flex flex-col items-center justify-center text-center`} style={{ backgroundColor: color }}>
                    <Stamp size={28} className="text-white mb-0.5"/>
                    <span className="text-[5px] font-black text-white uppercase tracking-[0.2em] leading-tight">Selo<br/>Oficial</span>
                </div>
            </div>
        );

        const certDataExtenso = data.extra?.data_extenso || (data.extra?.data_evento ? new Date(data.extra.data_evento + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) : hojeExtenso);

        const Assinaturas = ({ showQR = true }: { showQR?: boolean }) => {
            const hash = data.extra?.docHash || (data.membro?.id ? `GIPP-${String(data.membro.id).substring(0,6).toUpperCase()}-${new Date().getFullYear()}` : `GIPP-DOC-${Math.random().toString(36).substring(2,8).toUpperCase()}`);
            const validUrl = `https://gipp.app/validar?doc=${hash}&org=${encodeURIComponent(data.igreja?.nome || 'GIPP')}`;

            return (
                <div className="mt-auto w-full flex justify-between items-end px-8 pt-4 gap-6 relative z-20">
                    <div className="text-center flex-1">
                        <div className="border-b border-black mb-1 mx-auto w-full"></div>
                        <p className="text-xs font-bold uppercase text-slate-900">{data.extra?.pastor || data.igreja?.pastor || "Pastor Presidente"}</p>
                        <p className="text-[9px] text-slate-600 font-serif uppercase tracking-widest">Pastor Presidente</p>
                    </div>

                    {showQR && (
                        <div className="flex flex-col items-center bg-white/95 p-1 rounded-lg border border-slate-300 shadow-2xs shrink-0">
                            <img 
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent(validUrl)}&color=0f172a&bgcolor=ffffff`}
                                alt="QR Code Autenticidade"
                                className="w-8 h-8 object-contain"
                            />
                            <span className="text-[5px] font-mono font-black text-slate-700 mt-0.5 tracking-tighter">CÓD. {hash}</span>
                            <span className="text-[5px] font-black text-emerald-700 uppercase tracking-widest leading-none">AUTENTICIDADE</span>
                        </div>
                    )}

                    <div className="text-center flex-1">
                        <div className="border-b border-black mb-1 mx-auto w-full"></div>
                        <p className="text-xs font-bold uppercase text-slate-900">{data.extra?.secretario || data.igreja?.secretario1 || "Secretário(a) Geral"}</p>
                        <p className="text-[9px] text-slate-600 font-serif uppercase tracking-widest">Secretaria Eclesiástica</p>
                    </div>
                </div>
            );
        };

        const Watermark = () => (
            data.igreja?.logo ? (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 opacity-5">
                    <img src={data.igreja.logo} className="w-[100mm] h-[100mm] object-contain grayscale"/>
                </div>
            ) : null
        );

        if (mode === 'cert_batismo') {
            const titularNome = data.membro?.nome || data.extra?.titular || 'NOME DO MEMBRO';
            return (
                <CertificatePage className="bg-white">
                    <div className="w-full h-full border-[12px] border-double border-blue-900 p-2 relative flex flex-col justify-between">
                        <div className="w-full h-full border-[4px] border-blue-800/30 p-8 flex flex-col items-center justify-between text-center relative z-10 bg-slate-50/50">
                            <Watermark />
                            <div className="flex flex-col items-center">
                                <h1 className="font-classic text-2xl font-bold uppercase text-blue-950 tracking-[0.3em] mb-1">{data.igreja?.nome}</h1>
                                <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-blue-700">Certificação Oficial Eclesiástica</p>
                            </div>
                            
                            <h2 className="font-script text-[4.5rem] text-blue-900 leading-none drop-shadow-sm my-2">Certificado de Batismo</h2>
                            
                            <p className="font-serif text-lg leading-relaxed text-slate-800 max-w-3xl text-justify indent-12 my-2 z-10">
                                Certificamos para os devidos fins espirituais e eclesiásticos que <strong className="uppercase text-blue-950">{titularNome}</strong>, tendo confessado publicamente a sua fé em Jesus Cristo como seu único e suficiente Salvador, desceu às águas batismais nesta congregação em cumprimento à grande comissão (Mateus 28:19).
                            </p>
                            
                            {data.extra?.livro && (
                                <p className="text-[11px] font-mono text-slate-500 uppercase tracking-widest my-0.5 z-10">
                                    Livro de Batismos: {data.extra.livro}{data.extra.folha ? ` • Fls. ${data.extra.folha}` : ''}{data.extra.termo ? ` • Termo Nº ${data.extra.termo}` : ''}
                                </p>
                            )}

                            <p className="text-slate-700 font-classic text-sm uppercase tracking-widest my-2 z-10">
                                {data.igreja?.cidade || 'Cidade'}, {certDataExtenso}.
                            </p>
                            <Seal color="#1e3a8a" />
                            <Assinaturas />
                        </div>
                    </div>
                </CertificatePage>
            );
        }

        if (mode === 'cert_consagracao') {
            const titularNome = data.membro?.nome || data.extra?.titular || 'NOME DO MEMBRO';
            return (
                <CertificatePage className="bg-[#faf8f5]">
                    <div className="w-full h-full border-[16px] border-solid border-rose-900 outline outline-4 outline-offset-4 outline-rose-800 p-6 flex flex-col justify-between text-center relative z-10 bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')]">
                        <Watermark />
                        <div className="w-full flex flex-col items-center justify-center">
                            <div className="flex items-center justify-center gap-4 border-b border-rose-900/20 pb-2 w-full max-w-2xl">
                                {data.igreja?.logo && <img src={data.igreja.logo} className="w-12 h-12 object-contain"/>}
                                <div>
                                    <h1 className="font-classic text-xl font-black uppercase text-rose-950 tracking-[0.2em] mb-0.5">{data.igreja?.nome}</h1>
                                    <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-rose-800">Gabinete Pastoral e Ministério</p>
                                </div>
                            </div>
                        </div>
                        
                        <h2 className="font-classic text-3xl text-rose-900 font-black tracking-widest uppercase my-2 z-10">Credencial de Consagração</h2>
                        
                        <p className="font-serif text-lg leading-relaxed text-slate-900 max-w-3xl text-justify indent-12 my-2 z-10">
                            O Ministério desta Igreja, sob a direção do Espírito Santo, atesta e confere o presente documento declarando que <strong className="uppercase">{titularNome}</strong> foi examinado(a), aprovado(a) e, nesta data solene, mediante a imposição de mãos, separado(a) para o Santo Ministério no ofício de <strong className="uppercase text-rose-800 border-b-2 border-rose-800">{data.extra?.cargo || 'OBREIRO(A)'}</strong>.
                        </p>
                        
                        <p className="text-rose-900 font-classic text-xs font-bold uppercase tracking-widest my-1 z-10">
                            {data.igreja?.cidade || 'Cidade'}, {certDataExtenso}.
                        </p>
                        <Seal color="#881337" />
                        <Assinaturas />
                    </div>
                </CertificatePage>
            );
        }

        if (mode === 'cert_crianca') {
            const criancaNome = data.extra?.nome_crianca || data.membro?.nome || data.extra?.titular || 'NOME DA CRIANÇA';
            return (
                <CertificatePage className="bg-white">
                    <div className="w-full h-full border-[6px] border-solid border-amber-400 rounded-[3rem] p-3 flex flex-col justify-between">
                        <div className="w-full h-full border-[2px] border-dashed border-amber-600/50 rounded-[2.5rem] p-6 flex flex-col items-center justify-between text-center relative z-10 bg-amber-50/10">
                            <Watermark />
                            <div className="flex flex-col items-center">
                                <Baby size={32} className="text-amber-500 mb-1 opacity-80"/>
                                <h1 className="font-serif text-xl font-bold uppercase text-amber-900 tracking-widest mb-1">{data.igreja?.nome}</h1>
                                <p className="text-[9px] font-bold uppercase tracking-[0.4em] text-slate-400">Consagração Infantil</p>
                            </div>
                            
                            <h2 className="font-script text-[4rem] text-amber-700 leading-none my-1">Apresentação ao Senhor</h2>
                            
                            <p className="font-serif text-lg leading-relaxed text-slate-700 max-w-3xl text-center z-10">
                                Certificamos com júbilo que a criança <strong className="uppercase text-amber-900">{criancaNome}</strong>{data.extra?.data_nasc && <span>, nascida em {formatDateLocal(data.extra.data_nasc)}</span>}, filha de <strong className="uppercase text-slate-900">{data.extra?.nome_pai || 'NOME DO PAI'}</strong> e <strong className="uppercase text-slate-900">{data.extra?.nome_mae || 'NOME DA MÃE'}</strong>, foi trazida ao templo sagrado e apresentada a Deus conforme o rito bíblico, rogando aos céus a sua proteção e graça divina.
                            </p>
                            
                            <p className="text-slate-500 font-serif text-sm italic my-1 z-10">
                                "Deixai vir a mim os pequeninos, porque dos tais é o Reino dos Céus." (Mc 10:14)
                            </p>
                            
                            <div className="w-full max-w-lg mx-auto border-t border-slate-800 pt-1 relative z-20">
                                <p className="text-sm font-bold uppercase text-slate-900">{data.extra?.pastor || data.igreja?.pastor || "Pastor Presidente"}</p>
                                <p className="text-[10px] text-slate-500 uppercase tracking-widest">{data.igreja?.cidade || 'Cidade'}, {certDataExtenso}.</p>
                            </div>
                        </div>
                    </div>
                </CertificatePage>
            );
        }

        if (mode === 'cert_casamento') {
            return (
                <CertificatePage className="bg-white">
                    <div className="w-full h-full border-[12px] border-double border-slate-200 flex relative z-10">
                        <div className="w-[30px] h-full bg-gradient-to-b from-slate-300 via-slate-400 to-slate-300 shrink-0 border-r-4 border-slate-400"></div>
                        <div className="flex-1 h-full p-6 flex flex-col items-center justify-between text-center relative z-10 bg-[url('https://www.transparenttextures.com/patterns/floral-paper.png')]">
                            <Watermark />
                            <h1 className="font-classic text-lg font-bold uppercase text-slate-500 tracking-[0.4em]">{data.igreja?.nome}</h1>
                            <h2 className="font-script text-[4rem] text-slate-800 leading-none my-1 border-b border-slate-200 w-full pb-1">Enlace Matrimonial</h2>
                            
                            <p className="font-serif text-lg leading-relaxed text-slate-700 max-w-3xl text-justify indent-12 my-1 z-10">
                                É com honra e bênção eclesiástica que certificamos que <strong className="uppercase text-slate-900 font-black">{data.extra?.nome_noivo || 'NOME DO NOIVO'}</strong> e <strong className="uppercase text-slate-900 font-black">{data.extra?.nome_noiva || 'NOME DA NOIVA'}</strong>, compareceram perante o altar sagrado e uniram-se pelos indissolúveis laços do santo matrimônio. Que o amor de Cristo seja o cordão de três dobras que sustenta este lar.
                            </p>
                            
                            <p className="text-slate-500 font-serif text-sm italic my-1 z-10">
                                "Assim não são mais dois, mas uma só carne. Portanto, o que Deus ajuntou não o separe o homem." (Mt 19:6)
                            </p>
                            
                            <p className="text-slate-800 font-classic text-xs uppercase tracking-widest my-1 z-10">
                                {data.igreja?.cidade || 'Cidade'}, {certDataExtenso}.
                            </p>
                            <Seal color="#475569" />
                            <Assinaturas />
                        </div>
                    </div>
                </CertificatePage>
            );
        }

        if (mode === 'cert_curso') {
            const alunoNome = data.membro?.nome || data.extra?.titular || 'NOME DO ALUNO';
            return (
                <CertificatePage className="bg-slate-50">
                    <div className="w-full h-full border-[10px] border-indigo-900 p-1 relative shadow-inner flex flex-col justify-between">
                        <div className="w-full h-full border-[2px] border-indigo-800 p-8 flex flex-col items-center justify-between text-center relative z-10 bg-white">
                            <Watermark />
                            <div className="absolute top-6 left-6 w-16 h-16 border-2 border-indigo-900 rounded-full flex items-center justify-center opacity-70">
                                <BookOpen size={28} className="text-indigo-900"/>
                            </div>
                            
                            <div className="flex flex-col items-center">
                                <h1 className="font-classic text-2xl font-black uppercase text-indigo-900 tracking-[0.2em] mb-1">{data.igreja?.nome}</h1>
                                <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-slate-500">Departamento de Ensino Teológico</p>
                            </div>
                            
                            <h2 className="font-classic text-3xl text-indigo-800 font-black tracking-widest uppercase border-y-4 border-indigo-100 py-1.5 w-full my-2">Diploma de Conclusão</h2>
                            
                            <p className="font-serif text-lg leading-relaxed text-slate-800 max-w-3xl text-justify indent-12 my-2 z-10">
                                Conferimos o presente certificado a <strong className="uppercase text-indigo-900 font-black">{alunoNome}</strong>, em virtude de ter cumprido todos os requisitos curriculares e concluído com pleno aproveitamento o <strong className="uppercase">{data.extra?.curso || data.extra?.nome_curso || 'CURSO DE TEOLOGIA'}</strong>{data.extra?.carga_horaria ? ` com carga horária de ${data.extra.carga_horaria}` : ''}, estando apto(a) a aplicar os conhecimentos adquiridos na obra do Mestre.
                            </p>
                            
                            <p className="text-indigo-900 font-classic text-xs font-bold uppercase tracking-widest my-1 z-10">
                                Registrado em: {data.igreja?.cidade || 'Cidade'}, {certDataExtenso}.
                            </p>
                            <Assinaturas />
                        </div>
                    </div>
                </CertificatePage>
            );
        }

        if (mode === 'cert_evento') {
            const participanteNome = data.membro?.nome || data.extra?.titular || 'NOME DO PARTICIPANTE';
            return (
                <CertificatePage className="bg-white">
                    <div className="w-full h-full border-[12px] border-double border-slate-100 flex relative z-10">
                        <div className="w-[15px] h-full bg-emerald-850 shrink-0"></div>
                        <div className="w-[5px] h-full bg-emerald-600 shrink-0"></div>
                        <div className="flex-1 h-full p-8 flex flex-col items-center justify-between text-center relative z-10">
                            <Watermark />
                            <div className="flex flex-col items-center">
                                <h1 className="font-classic text-2xl font-bold uppercase text-emerald-900 tracking-[0.3em] mb-1">{data.igreja?.nome}</h1>
                                <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-slate-400">Secretaria de Eventos</p>
                            </div>
                            
                            <h2 className="font-script text-[4rem] text-emerald-700 leading-none my-1">Certificado de Participação</h2>
                            
                            <p className="font-serif text-lg leading-relaxed text-slate-700 max-w-3xl text-justify indent-12 my-2 z-10">
                                Certificamos que <strong className="uppercase text-emerald-900">{participanteNome}</strong>, participou ativamente do evento <strong className="uppercase border-b border-emerald-500">{data.extra?.evento || 'CONGRESSO OFICIAL'}</strong>{data.extra?.tema ? ` com o tema "${data.extra.tema}"` : ''}{data.extra?.carga_horaria ? ` (Carga Horária: ${data.extra.carga_horaria})` : ''}, realizado nas dependências desta instituição, demonstrando dedicação, comunhão e interesse no crescimento espiritual do Corpo de Cristo.
                            </p>
                            
                            <p className="text-emerald-900 font-classic text-xs uppercase tracking-widest my-1 z-10">
                                {data.igreja?.cidade || 'Cidade'}, {certDataExtenso}.
                            </p>
                            <Seal color="#047857" />
                            <Assinaturas />
                        </div>
                    </div>
                </CertificatePage>
            );
        }

        if (mode === 'cert_ebd') {
            const alunoNome = data.membro?.nome || data.extra?.titular || 'NOME DO ALUNO';
            return (
                <CertificatePage className="bg-white">
                    <div className="w-full h-full border-[8px] border-purple-900 p-1 relative flex flex-col justify-between">
                        <div className="w-full h-full border-[2px] border-dashed border-purple-800 p-8 flex flex-col items-center justify-between text-center relative z-10 bg-purple-50/20">
                            <Watermark />
                            <div className="flex flex-col items-center">
                                <GraduationCap size={32} className="text-purple-800 mb-1"/>
                                <h1 className="font-classic text-2xl font-black uppercase text-purple-900 tracking-[0.2em] mb-1">{data.igreja?.nome}</h1>
                                <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-slate-500">Escola Bíblica Dominical</p>
                            </div>
                            
                            <h2 className="font-script text-[4rem] text-purple-800 leading-none my-1">Honra ao Mérito</h2>
                            
                            <p className="font-serif text-lg leading-relaxed text-slate-850 max-w-3xl text-justify indent-12 my-2 z-10">
                                O Departamento de Ensino confere o presente certificado a <strong className="uppercase text-purple-900">{alunoNome}</strong>, por ter concluído com zelo e dedicação o ciclo de estudos da EBD{data.extra?.trimestre ? ` (${data.extra.trimestre})` : ''}, integrando a <strong className="uppercase">{data.extra?.turma || 'TURMA DE ENSINO'}</strong> sob a instrução dedicada de seus professores.
                            </p>
                            
                            <p className="text-slate-500 font-serif text-sm italic my-1 z-10">
                                "Crescei na graça e no conhecimento de nosso Senhor e Salvador, Jesus Cristo." (2 Pe 3:18)
                            </p>
                            
                            <p className="text-purple-900 font-classic text-xs uppercase tracking-widest my-1 z-10">
                                {data.igreja?.cidade || 'Cidade'}, {certDataExtenso}.
                            </p>
                            
                            <div className="w-full flex justify-between px-10 pt-2 gap-16 relative z-20">
                                <div className="text-center flex-1">
                                    <div className="border-b border-black mb-1 mx-auto w-full"></div>
                                    <p className="text-xs font-bold uppercase text-slate-900">{data.extra?.pastor || data.igreja?.pastor || "Pastor Presidente"}</p>
                                </div>
                                <div className="text-center flex-1">
                                    <div className="border-b border-black mb-1 mx-auto w-full"></div>
                                    <p className="text-xs font-bold uppercase text-slate-900">{data.extra?.professor || "Superintendência EBD"}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </CertificatePage>
            );
        }
    }

    // --- CARNÊ IMPRESSÃO ORIGINAL ---
    if (mode === 'carne_print') {
        return (
            <div className="w-full bg-white" style={selectedMargin}>
                <div className="text-center mb-8 border-b-2 border-dotted border-slate-300 pb-4">
                    <h2 className="text-2xl font-bold uppercase">{data.igreja?.nome}</h2>
                    <h3 className="text-lg text-slate-600">{data.carne.titulo}</h3>
                    <p className="text-sm mt-2">Membro: <strong>{data.membro?.nome}</strong></p>
                </div>
                <div className="grid grid-cols-1 gap-6">
                    {data.carne.parcelas.map((p, i) => (
                        <div key={i} className="flex border-2 border-slate-800 h-[80mm] avoid-break">
                            <div className="w-1/3 border-r-2 border-dotted border-slate-800 p-4 flex flex-col justify-between bg-slate-50">
                                <div>
                                    <p className="text-[10px] font-bold uppercase text-slate-500">Vencimento</p>
                                    <p className="text-sm font-bold mb-2">{formatDateLocal(p.vencimento)}</p>
                                    <p className="text-[10px] font-bold uppercase text-slate-500">Valor</p>
                                    <p className="text-sm font-bold mb-2">R$ {parseFloat(p.valor).toFixed(2)}</p>
                                    <p className="text-[10px] font-bold uppercase text-slate-500">Parcela</p>
                                    <p className="text-sm font-bold">{p.numero}/{data.carne.parcelas.length}</p>
                                </div>
                                <div className="text-center text-[10px] text-slate-400">CONTROLE DA IGREJA</div>
                            </div>
                            <div className="w-2/3 p-4 flex flex-col justify-between">
                                <div className="flex justify-between items-start">
                                    <div className="flex gap-2">
                                        {data.igreja?.logo && <img src={data.igreja.logo} className="h-10 w-10 object-contain"/>}
                                        <div><h4 className="font-bold uppercase text-sm">{data.igreja?.nome}</h4><p className="text-[10px] text-slate-500">Campanha: {data.carne.titulo}</p></div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] font-bold uppercase text-slate-500">Vencimento</p>
                                        <p className="text-lg font-bold">{formatDateLocal(p.vencimento)}</p>
                                    </div>
                                </div>
                                <div className="border-t border-b border-slate-200 py-2 my-2">
                                    <div className="flex justify-between"><span className="text-xs font-bold uppercase text-slate-500">Pagador</span><span className="text-xs font-bold">{data.membro?.nome}</span></div>
                                    <div className="flex justify-between mt-1"><span className="text-xs font-bold uppercase text-slate-500">Valor do Documento</span><span className="text-lg font-bold">R$ {parseFloat(p.valor).toFixed(2)}</span></div>
                                </div>
                                <div className="text-center"><p className="text-[10px] text-slate-400 mb-6">Autenticação Mecânica / Assinatura do Tesoureiro</p><div className="border-b border-black w-3/4 mx-auto"></div></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // --- CARTEIRINHA ORIGINAL ---
    if (mode === 'carteirinha') {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center gap-8 bg-slate-50 print:bg-white" style={selectedMargin}>
                {/* FRENTE */}
                <div className="w-[85.6mm] h-[53.98mm] bg-slate-900 relative overflow-hidden flex shadow-2xl border border-slate-800 shrink-0 print:shadow-none print:border-none rounded-xl print:rounded-none">
                    {/* Background Art Premium */}
                    <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-600 rounded-full blur-3xl opacity-30 -mr-10 -mt-10 pointer-events-none"></div>
                    <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none"></div>
                    <div className="absolute inset-0 border-[3px] border-amber-500/20 m-1 rounded-lg pointer-events-none"></div>

                    {/* Left Sidebar - Photo & QR */}
                    <div className="w-[28%] h-full bg-slate-900/80 backdrop-blur-md border-r border-white/10 flex flex-col items-center justify-center p-2 relative z-10 shadow-lg">
                        <div className="w-[20mm] h-[26mm] bg-slate-200 rounded-md overflow-hidden border-2 border-amber-500 shadow-lg mb-2 relative">
                            {data.membro.foto ? <CachedImage src={data.membro.foto} cacheKey={`membro_${data.membro.id}_foto`} className="w-full h-full object-cover"/> : <div className="w-full h-full flex items-center justify-center bg-slate-100"><User size={24} className="text-slate-400"/></div>}
                        </div>
                        <div className="w-full text-center bg-white p-0.5 rounded-sm">
                            <img src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(data.membro.id)}&color=0f172a&bgcolor=ffffff`} alt="QR Code" className="w-[12mm] h-[12mm] mx-auto object-contain"/>
                        </div>
                    </div>

                    {/* Right Content */}
                    <div className="flex-1 h-full flex flex-col justify-between p-3 pl-4 relative z-10">
                        {/* Header Institucional */}
                        <div className="flex items-start gap-2.5 pb-2">
                            {data.igreja.logo ? <img src={data.igreja.logo} className="h-[10mm] w-[10mm] object-contain bg-white rounded p-0.5 shadow-sm" /> : <div className="h-[10mm] w-[10mm] bg-white rounded flex items-center justify-center text-[6px] font-black text-slate-800">LOGO</div>}
                            <div className="flex-1 mt-0.5">
                                <h3 className="font-black text-white text-[11px] uppercase leading-[1.1] tracking-wider drop-shadow-md">{data.igreja.nome}</h3>
                                <p className="text-[7px] text-amber-500 font-bold tracking-[0.2em] uppercase mt-0.5">Credencial Oficial</p>
                            </div>
                        </div>

                        {/* Member Info */}
                        <div className="flex-1 flex flex-col justify-end pb-1">
                            <p className="text-[6px] text-slate-400 uppercase font-bold tracking-widest mb-0.5">Nome do Titular</p>
                            <p className="text-[14px] font-black text-white uppercase leading-none truncate w-full mb-3 drop-shadow-md">{data.membro.nome}</p>

                            <div className="flex justify-between items-end">
                                <div>
                                    <p className="text-[6px] text-slate-400 uppercase font-bold tracking-widest mb-0.5">Função Eclesiástica</p>
                                    <div className="bg-amber-500 text-slate-900 px-2 py-0.5 rounded shadow-sm inline-block">
                                        <p className="text-[10px] font-black uppercase tracking-wider">{data.membro.cargo || 'Membro'}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-[6px] text-slate-400 uppercase font-bold tracking-widest mb-0.5">Nº Registro</p>
                                    <p className="text-[10px] font-bold text-white font-mono bg-white/10 px-2 py-0.5 rounded border border-white/20">{data.membro.numero_registro || '000000'}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* VERSO */}
                <div className="w-[85.6mm] h-[53.98mm] bg-white relative overflow-hidden flex flex-col shadow-2xl border border-slate-200 shrink-0 print:shadow-none print:border-none p-3.5 rounded-xl print:rounded-none">
                    <div className="absolute top-0 left-0 w-full h-1.5 bg-amber-500"></div>

                    <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-2 content-start mt-2">
                        <div>
                            <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest">Documento (CPF)</p>
                            <p className="text-[8px] font-bold text-slate-800">{data.membro.cpf || '---'}</p>
                        </div>
                        <div>
                            <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest">Data Nasc.</p>
                            <p className="text-[8px] font-bold text-slate-800">{formatDateLocal(data.membro.data_nascimento)}</p>
                        </div>
                        <div className="col-span-2">
                            <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest">Filiação</p>
                            <p className="text-[7px] font-bold text-slate-800 truncate uppercase">{data.membro.nome_pai || '---'} <br/> {data.membro.nome_mae || '---'}</p>
                        </div>
                        <div>
                            <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest">Data Batismo</p>
                            <p className="text-[8px] font-bold text-slate-800">{formatDateLocal(data.membro.data_batismo)}</p>
                        </div>
                        <div>
                            <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest">Data Admissão</p>
                            <p className="text-[8px] font-bold text-slate-800">{formatDateLocal(data.membro.data_admissao)}</p>
                        </div>
                        <div className="col-span-2 mt-1 bg-slate-50 p-1.5 rounded border border-slate-100">
                            <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest mb-0.5 flex items-center gap-1"><MapPin size={8}/> Congregação / Sede</p>
                            <p className="text-[7px] font-bold text-slate-800 truncate">{data.igreja.nome} - {data.igreja.endereco}, {data.igreja.cidade}/{data.igreja.uf}</p>
                        </div>
                    </div>
                    
                    <div className="flex justify-between items-end mt-2 pt-2 border-t border-slate-200">
                        <div className="w-[45%] text-center">
                            <div className="border-b border-slate-800 mb-0.5 w-full"></div>
                            <p className="text-[5px] text-slate-500 uppercase font-bold tracking-widest">Assinatura do Titular</p>
                        </div>
                        <div className="w-[45%] text-center">
                            <div className="border-b border-slate-800 mb-0.5 w-full"></div>
                            <p className="text-[6px] font-bold text-slate-800 uppercase truncate">{data.igreja.pastor || 'Pastor Presidente'}</p>
                            <p className="text-[5px] text-slate-500 uppercase tracking-widest">Presidente / Direção</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // --- CREDENCIAIS LOTE ORIGINAL ---
    if (mode === 'credenciais_lote') {
        return (
            <div className="w-full flex flex-wrap gap-8 justify-center print:p-0" style={selectedMargin}>
                {data.membros.map((membro, index) => (
                    <div key={index} className="flex flex-col gap-4 avoid-break mb-8">
                        {/* FRENTE */}
                        <div className="w-[85.6mm] h-[53.98mm] bg-slate-900 relative overflow-hidden flex shadow-lg border border-slate-800 shrink-0 print:shadow-none print:border-none">
                            <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-600 rounded-full blur-[80px] opacity-30 -mr-20 -mt-20 pointer-events-none"></div>
                            <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none"></div>
                            <div className="absolute inset-0 border-[4px] border-amber-500/20 m-2 rounded-2xl pointer-events-none"></div>
                            <div className="absolute top-0 left-0 w-full h-2 bg-amber-500"></div>

                            <div className="p-4 relative z-10 flex flex-col h-full w-full">
                                <div className="flex flex-col items-center text-center pb-3 border-b border-white/10 mb-3">
                                    <h3 className="font-black text-white text-xs uppercase tracking-widest drop-shadow-md leading-tight">{data.igreja?.nome || 'Ministério'}</h3>
                                    <p className="text-[8px] text-amber-500 font-black tracking-[0.3em] uppercase mt-1">Credencial Oficial</p>
                                </div>
                                <div className="flex gap-4 mb-3 items-center">
                                    <div className="w-16 h-20 bg-slate-800 rounded-lg overflow-hidden border border-amber-500 shadow-md shrink-0">
                                        {membro.foto ? <CachedImage src={membro.foto} cacheKey={`membro_${membro.id}_foto`} className="w-full h-full object-cover"/> : <div className="w-full h-full flex items-center justify-center text-slate-500"><User size={24}/></div>}
                                    </div>
                                    <div className="flex-1 bg-white p-1 rounded-lg shadow-sm border border-slate-200 self-center max-w-[60px]">
                                        <img src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(membro.id)}&color=0f172a&bgcolor=ffffff`} alt="QR Code" className="w-full aspect-square object-contain"/>
                                    </div>
                                </div>
                                <div className="flex-1 flex flex-col justify-end">
                                    <p className="text-[8px] text-slate-400 uppercase font-bold tracking-widest mb-0.5">Titular</p>
                                    <p className="text-sm font-black text-white uppercase leading-tight mb-2 drop-shadow-md truncate">{membro.nome}</p>
                                    <div className="flex justify-between">
                                        <div>
                                            <p className="text-[8px] text-slate-400 uppercase font-bold tracking-widest mb-1">Função</p>
                                            <p className="text-[10px] font-black text-slate-900 bg-amber-500 px-2 py-0.5 rounded shadow-sm uppercase tracking-wider inline-block">{membro.cargo || 'Membro'}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[8px] text-slate-400 uppercase font-bold tracking-widest mb-1">Registro</p>
                                            <p className="text-[10px] font-bold text-white font-mono bg-white/10 px-2 py-0.5 rounded border border-white/20 inline-block">{membro.numero_registro || '000000'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        {/* VERSO */}
                        <div className="w-[85.6mm] h-[53.98mm] bg-white relative overflow-hidden flex flex-col shadow-lg border border-slate-200 shrink-0 print:shadow-none print:border-none p-3">
                            <div className="absolute top-0 left-0 w-full h-1.5 bg-amber-500"></div>
                            <div className="flex-1 grid grid-cols-2 gap-x-2 gap-y-1 content-start mt-1">
                                <div><p className="text-[6px] font-black text-slate-400 uppercase">CPF</p><p className="text-[8px] font-bold text-slate-800">{membro.cpf || '---'}</p></div>
                                <div><p className="text-[6px] font-black text-slate-400 uppercase">Data Nasc.</p><p className="text-[8px] font-bold text-slate-800">{formatDateLocal(membro.data_nascimento)}</p></div>
                                <div className="col-span-2"><p className="text-[6px] font-black text-slate-400 uppercase">Filiação</p><p className="text-[7px] font-bold text-slate-800 truncate uppercase">{membro.nome_pai || '---'} / {membro.nome_mae || '---'}</p></div>
                                <div><p className="text-[6px] font-black text-slate-400 uppercase">Batismo</p><p className="text-[8px] font-bold text-slate-800">{formatDateLocal(membro.data_batismo)}</p></div>
                                <div><p className="text-[6px] font-black text-slate-400 uppercase">Admissão</p><p className="text-[8px] font-bold text-slate-800">{formatDateLocal(membro.data_admissao)}</p></div>
                                <div className="col-span-2 mt-1"><p className="text-[6px] font-black text-slate-400 uppercase">Igreja</p><p className="text-[7px] font-bold text-slate-800 truncate">{data.igreja.nome} - {data.igreja.cidade}/{data.igreja.uf}</p></div>
                            </div>
                            <div className="flex justify-between items-end mt-1 pt-1 border-t border-slate-200">
                                <div className="w-[45%] text-center"><div className="border-b border-slate-800 mb-0.5 w-full"></div><p className="text-[5px] text-slate-500 uppercase font-bold">Titular</p></div>
                                <div className="w-[45%] text-center"><div className="border-b border-slate-800 mb-0.5 w-full"></div><p className="text-[6px] font-bold text-slate-800 uppercase truncate">{data.igreja.pastor || 'Presidente'}</p><p className="text-[5px] text-slate-500 uppercase">Pastor</p></div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    // --- CARTEIRINHA CUSTOMIZADA (ESTÚDIO) ---
    if (mode === 'carteirinha_custom') {
        const layout = data.igreja?.carteirinha_custom || {};
        const bg = layout.bg || '#ffffff';
        const bgImage = layout.bgImage || (bg.startsWith('http') || bg.startsWith('data:') ? bg : null);
        const fields = layout.fields || [];

        return (
            <div className="w-full flex flex-wrap gap-8 justify-center print:p-0" style={selectedMargin}>
                {data.membros.map((membro, index) => (
                    <div key={index} className="w-[85.6mm] h-[53.98mm] relative overflow-hidden flex shadow-lg border border-slate-300 shrink-0 print:shadow-none print:border-none avoid-break mb-8 bg-cover bg-center" style={{ backgroundColor: bg.startsWith('#') ? bg : 'transparent', backgroundImage: bgImage ? `url(${bgImage})` : 'none', backgroundSize: 'cover', backgroundPosition: 'center' }}>
                        {fields.map(f => {
                            if (!f.visible) return null;
                            let content = '';
                            if (f.id === 'nome') content = membro.nome;
                            if (f.id === 'cargo') {
                                const cargoBase = membro.cargo || 'Membro';
                                content = (membro.funcao_administrativa && membro.funcao_administrativa !== 'NENHUMA') 
                                    ? `${cargoBase} (${membro.funcao_administrativa})` 
                                    : cargoBase;
                            }
                            if (f.id === 'cpf') content = membro.cpf;
                            if (f.id === 'registro') content = membro.registro || membro.numero_registro || membro.id || 'N/A';
                            if (f.id === 'igreja') content = data.igreja.nome;

                            if (f.type === 'text') {
                                return (
                                    <div key={f.id} className="absolute whitespace-nowrap" style={{ left: `${f.x}%`, top: `${f.y}%`, color: f.color, fontSize: `${f.size}px`, fontWeight: f.bold ? 'bold' : 'normal', transform: 'translate(-50%, -50%)', textShadow: f.shadow ? '1px 1px 2px rgba(0,0,0,0.8)' : 'none' }}>
                                        {content || f.label}
                                    </div>
                                );
                            } else if (f.type === 'image' && f.id === 'foto') {
                                return (
                                    <div key={f.id} className="absolute bg-slate-200 border-2 border-white shadow-sm overflow-hidden" style={{ left: `${f.x}%`, top: `${f.y}%`, width: `${f.w}mm`, height: `${f.h}mm`, transform: 'translate(-50%, -50%)' }}>
                                        {membro.foto ? <CachedImage src={membro.foto} cacheKey={`membro_${membro.id}_foto`} className="w-full h-full object-cover"/> : <div className="w-full h-full flex items-center justify-center"><User size={24} className="text-slate-400"/></div>}
                                    </div>
                                );
                            } else if (f.type === 'qr' && f.id === 'qr') {
                                return (
                                    <div key={f.id} className="absolute bg-white p-1 rounded shadow-sm" style={{ left: `${f.x}%`, top: `${f.y}%`, width: `${f.w}mm`, height: `${f.w}mm`, transform: 'translate(-50%, -50%)' }}>
                                        <img src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(membro.id)}&color=000000&bgcolor=ffffff`} className="w-full h-full object-contain"/>
                                    </div>
                                );
                            }
                            return null;
                        })}
                    </div>
                ))}
            </div>
        );
    }

    // --- RELATORIO DE CELULA (NOVO) ---
    if (mode === 'celula_relatorio') {
        const rel = data.relatorio;
        const cel = data.celula;
        const liderNome = data.membros?.find(m => m.id === cel?.lider1_id)?.nome || 'Líder';

        return (
            <PageContainer title="Relatório de Célula" subtitle={`Célula: ${cel?.nome || 'Não identificada'}`}>
                <div className="mb-6 grid grid-cols-2 gap-4 bg-slate-50 p-4 border border-slate-200 rounded-xl avoid-break">
                    <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase">Data da Reunião</p>
                        <p className="font-bold text-sm text-slate-800">{formatDateLocal(rel?.data)}</p>
                    </div>
                    <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase">Líder da Célula</p>
                        <p className="font-bold text-sm text-slate-800">{liderNome}</p>
                    </div>
                </div>

                <div className="mb-8 avoid-break">
                    <h3 className="font-bold text-sm bg-slate-800 text-white p-2 uppercase tracking-widest mb-2">Lista de Presença e Participantes</h3>
                    <table className="w-full text-xs border-collapse border border-slate-300">
                        <thead className="bg-slate-100">
                            <tr>
                                <th className="border border-slate-300 p-2 text-left uppercase">Tipo</th>
                                <th className="border border-slate-300 p-2 text-left uppercase">Nome do Participante</th>
                                <th className="border border-slate-300 p-2 text-left uppercase">Função/Cargo</th>
                                <th className="border border-slate-300 p-2 text-center uppercase">Frequência</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(cel?.membros || []).map((m, i) => {
                                let nome = '';
                                let cargo = m.funcao || '';
                                if (m.tipo === 'visitante') {
                                    nome = data.visitantes?.find(v => v.id === m.integrante_id)?.nome || 'Visitante';
                                } else {
                                    nome = data.membros?.find(mem => mem.id === m.integrante_id)?.nome || 'Membro';
                                }
                                const isPresente = rel?.presencas ? rel.presencas[m.integrante_id] : true; // Por padrão assume presente se não houver marcação salva
                                return (
                                    <tr key={i} className="hover:bg-slate-50">
                                        <td className="border border-slate-300 p-2 uppercase font-bold text-slate-500">{m.tipo}</td>
                                        <td className="border border-slate-300 p-2 font-bold text-slate-800">{nome}</td>
                                        <td className="border border-slate-300 p-2">{cargo}</td>
                                        <td className="border border-slate-300 p-2 text-center">
                                            <span className={`text-[10px] font-black uppercase px-2 py-1 rounded ${isPresente ? 'text-emerald-700' : 'text-rose-700'}`}>
                                                {isPresente ? 'Presente' : 'Ausente'}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                            {(!cel?.membros || cel.membros.length === 0) && (
                                <tr><td colSpan="4" className="p-4 text-center italic text-slate-500">Nenhum participante registrado.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="mb-8">
                    <h3 className="font-bold text-sm bg-slate-800 text-white p-2 uppercase tracking-widest mb-2">Relatório Detalhado</h3>
                    <div className="p-4 border border-slate-300 min-h-[200px] text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                        {rel?.relatorio}
                    </div>
                </div>

                <div className="mt-16 pt-8 flex justify-between gap-10 px-10 avoid-break">
                    <div className="flex-1 text-center">
                        <div className="border-b border-black w-full mb-2"></div>
                        <p className="font-bold uppercase text-sm tracking-wider">{liderNome}</p>
                        <p className="text-xs font-serif text-slate-600">Líder da Célula</p>
                    </div>
                    <div className="flex-1 text-center">
                        <div className="border-b border-black w-full mb-2"></div>
                        <p className="font-bold uppercase text-sm tracking-wider">{data.igreja?.pastor || 'Pastor Presidente'}</p>
                        <p className="text-xs font-serif text-slate-600">Pastor Presidente</p>
                    </div>
                </div>
            </PageContainer>
        );
    }

    // --- NOVO: TEMPLATE DE ESCALA INDIVIDUAL DO MEMBRO ---
    if (mode === 'membro_escala_print') {
        const { membro, tarefas } = data;
        
        const minhasTarefas = (tarefas || []).filter(t => 
            (t.equipe || []).some(m => m.id === membro.id || m.nome === membro.nome)
        ).sort((a, b) => new Date(a.data || '9999-12-31').getTime() - new Date(b.data || '9999-12-31').getTime());

        const confirmadasCount = minhasTarefas.filter(t => {
            const mInfo = (t.equipe || []).find(m => m.id === membro.id || m.nome === membro.nome);
            return mInfo?.status_presenca === 'confirmado';
        }).length;

        const pendentesCount = minhasTarefas.filter(t => {
            const mInfo = (t.equipe || []).find(m => m.id === membro.id || m.nome === membro.nome);
            return !mInfo?.status_presenca || mInfo.status_presenca === 'pendente';
        }).length;

        const recusadasCount = minhasTarefas.filter(t => {
            const mInfo = (t.equipe || []).find(m => m.id === membro.id || m.nome === membro.nome);
            return mInfo?.status_presenca === 'recusado';
        }).length;

        return (
            <PageContainer title="Escala de Compromissos e Tarefas" subtitle={`${membro.nome} (${membro.cargo || 'Membro'})`}>
                <div className="border border-slate-200 p-8 rounded-[2rem] bg-slate-50/30 mb-8 avoid-break">
                    <div className="flex justify-between items-center mb-6 border-b-2 border-slate-200 pb-6 flex-wrap gap-4">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100"><UserCircle size={32}/></div>
                            <div>
                                <h3 className="text-xl font-black text-slate-800">{membro.nome}</h3>
                                <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">{membro.cargo} {membro.funcao_administrativa && membro.funcao_administrativa !== 'NENHUMA' ? `• ${membro.funcao_administrativa}` : ''}</p>
                                <p className="text-[11px] text-slate-400 mt-0.5">Membro ID: {membro.id?.slice(0, 8) || "N/A"}</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200 text-center scale-95">
                                <span className="block text-2xl font-black text-blue-600">{minhasTarefas.length}</span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Compromissos</span>
                            </div>
                            <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200 text-center scale-95 border-l-4 border-l-emerald-500">
                                <span className="block text-2xl font-black text-emerald-600">{confirmadasCount}</span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Confirmados</span>
                            </div>
                        </div>
                    </div>

                    <h3 className="font-bold text-sm bg-slate-800 text-white p-3 uppercase tracking-widest mb-2 flex items-center gap-2 rounded-t-lg">
                        <ClipboardList size={16}/> Agenda de Serviços Escalados
                    </h3>
                    <table className="w-full text-xs border-collapse border border-slate-300">
                        <thead className="bg-slate-100 border-b-2 border-slate-400">
                            <tr>
                                <th className="p-3 uppercase text-[9px] font-black text-slate-700 tracking-wider text-left border-r border-slate-300 w-1/4">Data / Hora</th>
                                <th className="p-3 uppercase text-[9px] font-black text-slate-700 tracking-wider text-left border-r border-slate-300">Compromisso / Categoria</th>
                                <th className="p-3 uppercase text-[9px] font-black text-slate-700 tracking-wider text-left border-r border-slate-300">Função Atribuída</th>
                                <th className="p-3 uppercase text-[9px] font-black text-slate-700 tracking-wider text-center">Status Confirmação</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                            {minhasTarefas.map((t, i) => {
                                const mInfo = (t.equipe || []).find(m => m.id === membro.id || m.nome === membro.nome);
                                const funAtribuida = mInfo?.funcao_escala || 'Membro';
                                const rsvp = mInfo?.status_presenca;

                                return (
                                    <tr key={i} className="hover:bg-slate-50 avoid-break">
                                        <td className="p-3 border-r border-slate-200 text-slate-800">
                                            <span className="font-bold block">{t.data ? formatDateLocal(t.data) : 'Sem data'}</span>
                                            {t.hora && <span className="text-[10px] text-slate-400 font-semibold block">{t.hora}h</span>}
                                        </td>
                                        <td className="p-3 border-r border-slate-200">
                                            <span className="font-bold text-slate-800 block text-xs">{t.descricao}</span>
                                            <span className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider">{t.categoria || 'Geral'}</span>
                                        </td>
                                        <td className="p-3 border-r border-slate-200 font-semibold text-slate-600 uppercase text-[11px]">{funAtribuida}</td>
                                        <td className="p-3 text-center">
                                            {rsvp === 'confirmado' && <span className="text-[9px] font-black uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md inline-flex items-center gap-1"><CheckCircle size={11}/> CONFIRMADO</span>}
                                            {rsvp === 'recusado' && <span className="text-[9px] font-black uppercase text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-md inline-flex items-center gap-1"><Ban size={11}/> RECUSADO</span>}
                                            {(!rsvp || rsvp === 'pendente') && <span className="text-[9px] font-black uppercase text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md inline-flex items-center gap-1"><Clock size={11}/> PENDENTE</span>}
                                        </td>
                                    </tr>
                                );
                            })}
                            {minhasTarefas.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="p-6 text-center italic text-slate-500 font-medium">Nenhum compromisso ou escala agendada para este membro.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    <div className="mt-12 pt-6 border-t border-slate-200 flex flex-col md:flex-row justify-between items-center text-[10px] text-slate-400 font-bold uppercase tracking-widest gap-2">
                        <span>Gerado via GIPP - Secretaria Oficial</span>
                        <span>Assinatura do Membro: ___________________________</span>
                    </div>
                </div>
            </PageContainer>
        );
    }

    // --- NOVO: RELATÓRIO DE TAREFA / ESCALA COM ACOMPANHAMENTO DE PRESENÇAS ---
    if (mode === 'rel_tarefa_escala') {
        const { equipe, descricao, categoria, data: taskDate, status } = data;
        const confirmados = (equipe || []).filter(m => m.status_presenca === 'confirmado');
        const recusados = (equipe || []).filter(m => m.status_presenca === 'recusado');
        const pendentes = (equipe || []).filter(m => !m.status_presenca || m.status_presenca === 'pendente');

        return (
            <PageContainer title="Relatório de Escala Oficial" subtitle={categoria || 'Tarefa Administrativa'}>
                <div className="border-4 border-slate-100 p-8 rounded-[2rem] bg-slate-50/30 mb-8 avoid-break">
                    <div className="flex justify-between items-start mb-6 border-b-2 border-slate-200 pb-6">
                        <div>
                            <span className="text-xs font-black text-indigo-600 uppercase tracking-widest bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full">{categoria || 'Geral'}</span>
                            <h2 className="text-3xl font-black text-slate-800 mt-3 leading-tight">{descricao}</h2>
                        </div>
                        <div className="text-right">
                            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Data Agendada</p>
                            <p className="text-xl font-black text-slate-800">{taskDate ? formatDateLocal(taskDate) : 'Sem data'}</p>
                            <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded mt-2 inline-block border ${status === 'Concluido' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>{status}</span>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-6 mb-8">
                        <div className="bg-white p-4 rounded-xl border-l-4 border-emerald-500 shadow-sm flex flex-col items-center">
                            <h4 className="text-3xl font-black text-emerald-600 mb-1">{confirmados.length}</h4>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1"><CheckCircle size={12}/> Confirmados</p>
                        </div>
                        <div className="bg-white p-4 rounded-xl border-l-4 border-amber-500 shadow-sm flex flex-col items-center">
                            <h4 className="text-3xl font-black text-amber-500 mb-1">{pendentes.length}</h4>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1"><Clock size={12}/> Pendentes</p>
                        </div>
                        <div className="bg-white p-4 rounded-xl border-l-4 border-rose-500 shadow-sm flex flex-col items-center relative overflow-hidden">
                            {recusados.length > 0 && <div className="absolute top-0 right-0 bg-rose-500 w-8 h-8 rounded-bl-full animate-pulse"></div>}
                            <h4 className="text-3xl font-black text-rose-600 mb-1">{recusados.length}</h4>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1"><Ban size={12}/> Ausentes (Baixas)</p>
                        </div>
                    </div>

                    <h3 className="font-bold text-sm bg-slate-800 text-white p-3 uppercase tracking-widest mb-2 flex items-center gap-2 rounded-t-lg">
                        <Users size={16}/> Membros Escalados
                    </h3>
                    <table className="w-full text-sm border-collapse border border-slate-300">
                        <thead className="bg-slate-100 border-b-2 border-slate-400">
                            <tr>
                                <th className="p-3 uppercase text-[10px] font-black text-slate-700 tracking-wider text-left border-r border-slate-300 w-1/2">Nome do Colaborador</th>
                                <th className="p-3 uppercase text-[10px] font-black text-slate-700 tracking-wider text-left border-r border-slate-300">Função Atribuída</th>
                                <th className="p-3 uppercase text-[10px] font-black text-slate-700 tracking-wider text-center">Status / RSVP</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                            {(equipe || []).map((m, i) => (
                                <tr key={i} className="hover:bg-slate-50">
                                    <td className={`p-4 border-r border-slate-200 font-bold uppercase text-xs ${m.status_presenca === 'recusado' ? 'text-rose-500 line-through opacity-70' : 'text-slate-800'}`}>{m.nome}</td>
                                    <td className="p-4 border-r border-slate-200 text-slate-600 font-medium text-xs">{m.funcao_escala}</td>
                                    <td className="p-4 text-center">
                                        {m.status_presenca === 'confirmado' && <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 w-fit mx-auto shadow-sm"><CheckCircle size={14}/> Confirmou</span>}
                                        {m.status_presenca === 'recusado' && <span className="text-[10px] font-black uppercase text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 w-fit mx-auto shadow-sm"><Ban size={14}/> Não Estará</span>}
                                        {(!m.status_presenca || m.status_presenca === 'pendente') && <span className="text-[10px] font-black uppercase text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 w-fit mx-auto shadow-sm"><Clock size={14}/> Aguardando</span>}
                                    </td>
                                </tr>
                            ))}
                            {(!equipe || equipe.length === 0) && (
                                <tr><td colSpan="3" className="p-6 text-center italic text-slate-500 font-medium">Nenhum membro escalado nesta tarefa ou evento.</td></tr>
                            )}
                        </tbody>
                    </table>
                    
                    <div className="mt-10 pt-4 border-t-2 border-dashed border-slate-300 flex justify-between items-center text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                        <span>Documento Oficial de Secretaria</span>
                        <span>Emitido em: {new Date().toLocaleDateString('pt-BR')}</span>
                    </div>
                </div>
            </PageContainer>
        );
    }

    // --- RELATORIO EVENTO ÚNICO ORIGINAL ---
    if (mode === 'rel_evento_unico') {
        return (
            <PageContainer hideHeader={true} customHeader={<OfficialHeader />}>
                <div className="border-4 border-slate-100 p-8 rounded-[2rem] bg-slate-50/30">
                    <div className="flex justify-between items-start mb-10">
                        <div>
                            <span className="text-xs font-black text-indigo-600 uppercase tracking-widest bg-indigo-50 px-3 py-1 rounded-full">{data.tipo}</span>
                            <h2 className="text-4xl font-black text-slate-800 mt-2">{data.titulo}</h2>
                        </div>
                        <div className="text-right">
                            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Data / Horário</p>
                            <p className="text-xl font-black text-slate-800">{formatDateLocal(data.data)} - {data.hora}h</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-8 mb-10">
                        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
                            <h4 className="text-xs font-black text-slate-400 uppercase mb-4 flex items-center gap-2"><MapPin size={14}/> Localização</h4>
                            <p className="text-lg font-bold text-slate-700">{data.local || 'Templo Sede'}</p>
                        </div>
                        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
                            <h4 className="text-xs font-black text-slate-400 uppercase mb-4 flex items-center gap-2"><Target size={14}/> Objetivo / Categoria</h4>
                            <p className="text-lg font-bold text-slate-700">{data.tipo}</p>
                        </div>
                    </div>
                    <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 min-h-[200px]">
                        <h4 className="text-xs font-black text-slate-400 uppercase mb-4 flex items-center gap-2"><Users size={14}/> Equipe Escalada</h4>
                        <div className="grid grid-cols-2 gap-4">
                            {(data.equipe || []).map((m, i) => (
                                <div key={i} className="flex items-center gap-3 p-3 border-b border-slate-100">
                                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500">{m.nome.charAt(0)}</div>
                                    <div><p className="text-sm font-bold">{m.nome}</p><p className="text-[10px] text-indigo-500 uppercase font-black">{m.funcao_escala}</p></div>
                                </div>
                            ))}
                            {(!data.equipe || data.equipe.length === 0) && <p className="text-sm text-slate-400 italic">Nenhum membro escalado nesta ficha.</p>}
                        </div>
                    </div>
                    <div className="mt-12 pt-12 border-t border-slate-200 text-center">
                        <p className="text-[10px] text-slate-300 font-bold uppercase tracking-[0.5em] mb-1">GIPP Gestão Eclesiástica Digital</p>
                        <p className="text-[10px] text-slate-300">Autenticado pelo Departamento de Secretaria</p>
                    </div>
                </div>
            </PageContainer>
        );
    }

    // 1 - FLUXO DE CAIXA
    if (mode === 'rel_fluxo') {
        const { financeiro, data_inicio, data_fim, congregacao_id } = data;
        let entradas = 0, saidas = 0;
        const rows = financeiro.filter(f => {
            const d = f.data_competencia || f.data_vencimento || f.data_pagamento;
            if (!d) return true;
            if (data_inicio && d < data_inicio) return false;
            if (data_fim && d > data_fim) return false;
            if (congregacao_id && congregacao_id !== 'todas') {
                if (congregacao_id === 'sede' && f.congregacao_id && f.congregacao_id !== 'sede') return false;
                if (congregacao_id !== 'sede' && f.congregacao_id !== congregacao_id) return false;
            }
            return true;
        }).map(f => {
            const val = parseFloat(f.valor) || 0;
            if (f.tipo === 'entrada') entradas += val;
            if (f.tipo === 'saida' && f.status === 'pago') saidas += val;
            return f;
        }).sort((a,b) => new Date(a.data_competencia || a.data_vencimento || 0).getTime() - new Date(b.data_competencia || b.data_vencimento || 0).getTime());
        const saldo = entradas - saidas;
        
        let titleSuffix = 'Controle Financeiro Geral';
        if (data_inicio || data_fim) titleSuffix += ` | Período: ${formatDateLocal(data_inicio) || 'Início'} a ${formatDateLocal(data_fim) || 'Atual'}`;

        const totalVolume = entradas + saidas;
        const entradaPct = totalVolume > 0 ? (entradas / totalVolume) * 100 : 0;
        const saidaPct = totalVolume > 0 ? (saidas / totalVolume) * 105 : 0; // slight scale for visual weight

        return (
            <PageContainer title="Relatório de Fluxo de Caixa" subtitle={titleSuffix}>
                {/* KPI Cards Bento Box style */}
                <div className="grid grid-cols-3 gap-5 mb-6 avoid-break">
                    <div className="p-4 border border-emerald-250 bg-emerald-50/40 rounded-2xl relative overflow-hidden flex flex-col justify-between shadow-sm">
                        <div className="absolute top-0 right-0 w-12 h-12 bg-emerald-500/5 rounded-bl-3xl flex items-center justify-center text-emerald-500 font-black text-xs">E</div>
                        <p className="text-[10px] font-black uppercase text-emerald-600 tracking-wider">Total Entradas</p>
                        <p className="text-xl font-black text-emerald-800 mt-2">R$ {entradas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div className="p-4 border border-rose-250 bg-rose-50/40 rounded-2xl relative overflow-hidden flex flex-col justify-between shadow-sm">
                        <div className="absolute top-0 right-0 w-12 h-12 bg-rose-500/5 rounded-bl-3xl flex items-center justify-center text-rose-500 font-black text-xs">S</div>
                        <p className="text-[10px] font-black uppercase text-rose-600 tracking-wider">Total Saídas (Pagas)</p>
                        <p className="text-xl font-black text-rose-800 mt-2">R$ {saidas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div className={`p-4 border rounded-2xl relative overflow-hidden flex flex-col justify-between shadow-sm ${saldo >= 0 ? 'border-indigo-250 bg-indigo-50/40' : 'border-amber-250 bg-amber-50/40'}`}>
                        <div className="absolute top-0 right-0 w-12 h-12 bg-indigo-500/5 rounded-bl-3xl flex items-center justify-center font-black text-xs">L</div>
                        <p className={`text-[10px] font-black uppercase tracking-wider ${saldo >= 0 ? 'text-indigo-600' : 'text-amber-700'}`}>Saldo Líquido</p>
                        <p className={`text-xl font-black mt-2 ${saldo >= 0 ? 'text-indigo-800' : 'text-amber-805'}`}>R$ {saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>
                </div>

                {/* Balanço Comparativo Proporcional CSS */}
                <div className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl avoid-break mb-6 shadow-sm">
                    <div className="flex justify-between items-center text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">
                        <span>Balanço Comparativo Proporcional</span>
                        <span className="text-slate-400 font-bold">Volume Total: R$ {totalVolume.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="w-full h-6 rounded-lg overflow-hidden bg-slate-200 flex border border-slate-300">
                        {entradaPct > 0 ? (
                            <div className="bg-emerald-500 h-full flex items-center justify-center text-[10px] font-extrabold text-white transition-all shadow-inner" style={{ width: `${(entradaPct / (entradaPct + saidaPct)) * 100}%` }}>
                                {entradaPct > 15 ? `Entradas: ${entradaPct.toFixed(1)}%` : `${entradaPct.toFixed(0)}%`}
                            </div>
                        ) : null}
                        {saidaPct > 0 ? (
                            <div className="bg-rose-500 h-full flex items-center justify-center text-[10px] font-extrabold text-white transition-all shadow-inner" style={{ width: `${(saidaPct / (entradaPct + saidaPct)) * 100}%` }}>
                                {saidaPct > 15 ? `Saídas: ${saidaPct.toFixed(1)}%` : `${saidaPct.toFixed(0)}%`}
                            </div>
                        ) : null}
                        {totalVolume === 0 ? <div className="w-full h-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-400">Sem transações registradas neste período</div> : null}
                    </div>
                </div>

                <Table headers={[{label:'Data'}, {label:'Tipo', align:'center'}, {label:'Categoria'}, {label:'Descrição'}, {label:'Valor', align:'right'}]}>
                    {rows.map((r, i) => (
                        <tr key={i} className={`avoid-break ${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}`}>
                            <td className="p-3 border-r border-slate-250 font-mono text-xs text-slate-600">{formatDateLocal(r.data_competencia || r.data_vencimento)}</td>
                            <td className="p-3 border-r border-slate-250 text-center">
                                <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${r.tipo === 'entrada' ? 'bg-emerald-105 text-emerald-800 border border-emerald-250' : 'bg-rose-105 text-rose-800 border border-rose-250'}`}>
                                    {r.tipo === 'entrada' ? 'Entrada' : 'Saída'}
                                </span>
                            </td>
                            <td className="p-3 border-r border-slate-250 text-xs font-bold text-slate-600 uppercase">{r.categoria || '-'}</td>
                            <td className="p-3 border-r border-slate-250 text-xs text-slate-700">{r.descricao}</td>
                            <td className={`p-3 text-right font-mono font-bold text-sm ${r.tipo === 'entrada' ? 'text-emerald-705' : 'text-slate-800'}`}>
                                {r.tipo === 'entrada' ? '+' : '-'} R$ {parseFloat(r.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </td>
                        </tr>
                    ))}
                    {rows.length === 0 && (
                        <tr>
                            <td colSpan={5} className="p-6 text-center italic text-slate-500 font-semibold">Nenhum registro para este período.</td>
                        </tr>
                    )}
                </Table>
            </PageContainer>
        );
    }

    if (mode === 'rel_auditoria_financeira') {
        const { financeiro } = data;
        const currentMonthName = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
        
        let totalEdicoes = 0;
        financeiro.forEach((f: any) => {
            if (f.historico && Array.isArray(f.historico)) {
                totalEdicoes += f.historico.length;
            }
        });

        return (
            <PageContainer 
                title="Relatório de Auditoria Financeira" 
                subtitle={`Histórico de Alterações de Lançamentos • Mês de ${currentMonthName}`}
            >
                {/* Resumo executivo da auditoria */}
                <div className="grid grid-cols-3 gap-5 mb-6 avoid-break">
                    <div className="p-4 border border-indigo-250 bg-indigo-50/40 rounded-2xl relative overflow-hidden flex flex-col justify-between shadow-sm">
                        <p className="text-[10px] font-black uppercase text-indigo-600 tracking-wider">Lançamentos no Mês</p>
                        <p className="text-xl font-black text-indigo-805 mt-2">{financeiro.length}</p>
                    </div>
                    <div className="p-4 border border-amber-250 bg-amber-50/40 rounded-2xl relative overflow-hidden flex flex-col justify-between shadow-sm">
                        <p className="text-[10px] font-black uppercase text-amber-700 tracking-wider">Lançamentos Alterados</p>
                        <p className="text-xl font-black text-amber-805 mt-2">
                            {financeiro.filter((f: any) => f.historico && Array.isArray(f.historico) && f.historico.length > 0).length}
                        </p>
                    </div>
                    <div className="p-4 border border-slate-250 bg-slate-50/40 rounded-2xl relative overflow-hidden flex flex-col justify-between shadow-sm">
                        <p className="text-[10px] font-black uppercase text-slate-600 tracking-wider font-extrabold">Total de Edições Registradas</p>
                        <p className="text-xl font-black text-slate-805 mt-2">{totalEdicoes}</p>
                    </div>
                </div>

                <div className="w-full space-y-6">
                    {financeiro.map((item: any, idx: number) => {
                        const dateStr = formatDateLocal(item.data_competencia || item.data_vencimento || item.data_pagamento || item.created_at);
                        const hasHistory = item.historico && Array.isArray(item.historico) && item.historico.length > 0;
                        
                        return (
                            <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm avoid-break">
                                {/* Cabeçalho do Lançamento */}
                                <div className="bg-slate-50 p-3.5 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                    <div className="flex flex-col">
                                        <div className="flex items-center gap-2">
                                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${item.tipo === 'entrada' ? 'bg-emerald-100 text-emerald-800 border border-emerald-250' : 'bg-rose-100 text-rose-800 border border-rose-250'}`}>
                                                {item.tipo === 'entrada' ? 'Entrada' : 'Saída'}
                                            </span>
                                            <h4 className="text-xs font-bold text-slate-800 truncate">{item.descricao}</h4>
                                        </div>
                                        <span className="text-[9px] text-slate-400 font-extrabold uppercase mt-1">
                                            Data: {dateStr} | Cat: {item.categoria || '-'} {item.forma_pagamento ? `| Pag: ${item.forma_pagamento}` : ''}
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className={`text-xs font-black ${item.tipo === 'entrada' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                            R$ {parseFloat(item.valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                        </span>
                                        <div className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">
                                            Status: <span className={item.status === 'pago' ? 'text-emerald-600 font-black' : 'text-rose-600 font-black'}>{item.status || 'pendente'}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Linha do Histórico */}
                                <div className="p-4 bg-white">
                                    {hasHistory ? (
                                        <div className="relative pl-4 border-l-2 border-indigo-200 space-y-3">
                                            {item.historico.map((log: any, logIdx: number) => (
                                                <div key={logIdx} className="text-xs">
                                                    <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono font-bold">
                                                        <span className="text-indigo-600 uppercase">Operador: {log.usuario_nome || 'Operador'}</span>
                                                        <span>{log.data ? new Date(log.data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</span>
                                                    </div>
                                                    <p className="text-xs text-slate-600 font-semibold mt-1 pl-1 whitespace-pre-line leading-relaxed">{log.descricao}</p>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-slate-400 italic text-xs pl-1">Sem alterações registradas (Lançamento original preservado).</p>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {financeiro.length === 0 && (
                        <div className="text-center py-12 border border-dashed border-slate-300 rounded-2xl bg-slate-50 text-slate-500 italic text-xs">
                            Nenhum lançamento financeiro registrado ou alterado no mês atual.
                        </div>
                    )}
                </div>
            </PageContainer>
        );
    }

    if (mode === 'rel_auditoria_sistema') {
        const { logs = [], startDate, endDate, userFilter } = data;
        const totalLogs = logs.length;
        const criacoes = logs.filter((l: any) => l.acao === 'CRIAÇÃO').length;
        const edicoes = logs.filter((l: any) => l.acao === 'EDIÇÃO').length;
        const exclusoes = logs.filter((l: any) => l.acao?.includes('EXCLUSÃO') || l.acao === 'DELETE' || l.acao === 'EXCLUSÃO_LÓGICA' || l.acao === 'EXCLUSÃO_PERMANENTE').length;

        return (
            <PageContainer 
                title="Relatório de Auditoria do Sistema" 
                subtitle={`Histórico de Atividades e Logs Gerais de Auditoria ${startDate || endDate ? `(Período: ${startDate ? new Date(startDate).toLocaleDateString('pt-BR') : ''} até ${endDate ? new Date(endDate).toLocaleDateString('pt-BR') : ''})` : ''}`}
            >
                {/* Resumo executivo da auditoria do sistema */}
                <div className="grid grid-cols-4 gap-4 mb-6 avoid-break">
                    <div className="p-3.5 border border-indigo-200 bg-indigo-50/20 rounded-xl flex flex-col justify-between">
                        <span className="text-[9px] font-black uppercase text-indigo-700 tracking-wider">Total Atividades</span>
                        <span className="text-lg font-black text-indigo-900 mt-1">{totalLogs}</span>
                    </div>
                    <div className="p-3.5 border border-emerald-200 bg-emerald-50/20 rounded-xl flex flex-col justify-between">
                        <span className="text-[9px] font-black uppercase text-emerald-700 tracking-wider">Criações</span>
                        <span className="text-lg font-black text-emerald-950 mt-1">{criacoes}</span>
                    </div>
                    <div className="p-3.5 border border-blue-200 bg-blue-50/20 rounded-xl flex flex-col justify-between">
                        <span className="text-[9px] font-black uppercase text-blue-700 tracking-wider">Edições</span>
                        <span className="text-lg font-black text-blue-950 mt-1">{edicoes}</span>
                    </div>
                    <div className="p-3.5 border border-rose-200 bg-rose-50/20 rounded-xl flex flex-col justify-between">
                        <span className="text-[9px] font-black uppercase text-rose-700 tracking-wider">Exclusões</span>
                        <span className="text-lg font-black text-rose-950 mt-1">{exclusoes}</span>
                    </div>
                </div>

                {userFilter && (
                    <div className="mb-4 bg-slate-50 border border-slate-205 rounded-xl p-3 text-xs text-slate-600">
                        Filtro de Operador Ativo: <span className="font-extrabold text-slate-800 uppercase">{userFilter}</span>
                    </div>
                )}

                <Table headers={[{label:'Data/Hora'}, {label:'Operador'}, {label:'Ação'}, {label:'Módulo/Tipo'}, {label:'Detalhes da Atividade'}]}>
                    {logs.map((log: any, idx: number) => {
                        const dateObj = new Date(log.data_hora || log.created_at || Date.now());
                        const dateStr = dateObj.toLocaleDateString('pt-BR') + ' ' + dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                        
                        return (
                            <tr key={idx} className={`avoid-break ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}`}>
                                <td className="p-3 border-r border-slate-200 text-xs font-mono text-slate-600 whitespace-nowrap">{dateStr}</td>
                                <td className="p-3 border-r border-slate-200 text-xs font-black text-slate-705 uppercase whitespace-nowrap truncate max-w-[120px]">{log.usuario_nome || 'Operador'}</td>
                                <td className="p-3 border-r border-slate-200 text-center">
                                    <span className="text-[8px] font-black px-1.5 py-0.5 rounded border shadow-sm uppercase tracking-wider bg-slate-100 text-slate-700">
                                        {(log.acao || 'Ação').replace('_', ' ')}
                                    </span>
                                </td>
                                <td className="p-3 border-r border-slate-200 text-xs text-indigo-700 font-extrabold uppercase whitespace-nowrap">{log.tipo_item || '-'}</td>
                                <td className="p-3 text-xs text-slate-600 leading-relaxed font-semibold">{log.detalhes}</td>
                            </tr>
                        );
                    })}
                </Table>

                {logs.length === 0 && (
                    <div className="text-center py-12 border border-dashed border-slate-300 rounded-2xl bg-slate-50 text-slate-500 italic text-xs">
                        Nenhuma atividade registrada ou encontrada para os filtros selecionados neste intervalo de datas.
                    </div>
                )}
            </PageContainer>
        );
    }

    // 2 - EBD
    if (mode === 'rel_ebd') {
        const { turmas, alunos, membros } = data;
        const totalAlunosGeral = alunos.length;

        return (
            <PageContainer title="Relatório de Atividades - EBD" subtitle="Matrículas, Cobertura Docente e Ocupação de Salas">
                {/* Header Metadados EBD */}
                <div className="grid grid-cols-3 gap-4 mb-6 avoid-break bg-slate-50 border border-slate-205 p-4 rounded-2xl">
                    <div className="text-center border-r border-slate-200">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Turmas Ativas</span>
                        <p className="text-xl font-black text-slate-800 mt-1">{turmas.length}</p>
                    </div>
                    <div className="text-center border-r border-slate-200">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Total Discentes (Alunos)</span>
                        <p className="text-xl font-black text-indigo-700 mt-1">{totalAlunosGeral}</p>
                    </div>
                    <div className="text-center">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Média Alunos / Turma</span>
                        <p className="text-xl font-black text-emerald-700 mt-1">
                            {turmas.length > 0 ? (totalAlunosGeral / turmas.length).toFixed(1) : 0}
                        </p>
                    </div>
                </div>

                {turmas.map(t => {
                    const profs = [t.prof1_id, t.prof2_id, t.prof3_id].map(id => membros.find(m=>m.id===id)?.nome).filter(Boolean);
                    const alunosTurma = alunos.filter(a => a.turma_id === t.id);
                    const ocupacaoPct = totalAlunosGeral > 0 ? (alunosTurma.length / totalAlunosGeral) * 100 : 0;

                    return (
                        <div key={t.id} className="mb-6 border border-slate-250 rounded-2xl overflow-hidden shadow-sm avoid-break bg-white">
                            <div className="bg-slate-50 border-b border-slate-200 p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
                                <div>
                                    <h3 className="text-base font-black uppercase text-slate-800 flex items-center gap-2">
                                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                                        {t.nome}
                                    </h3>
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1.5 flex items-center gap-4">
                                        <span>Sala: <strong className="text-slate-700 font-extrabold">{t.sala || 'Não definida'}</strong></span>
                                        <span>Docentes: <strong className="text-slate-700 font-bold">{profs.join(', ') || 'Sem professores vinculados'}</strong></span>
                                    </p>
                                </div>
                                <div className="text-right flex flex-col items-end w-full md:w-fit">
                                    <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 border border-indigo-150 px-2.5 py-1 rounded-full uppercase tracking-wider">
                                        {alunosTurma.length} Alunos Matriculados
                                    </span>
                                    {/* Mini visual indicator space */}
                                    <div className="w-32 bg-slate-200 h-1.5 rounded-full overflow-hidden mt-2 border border-slate-300" title={`${ocupacaoPct.toFixed(1)}% do total geral`}>
                                        <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${Math.max(4, ocupacaoPct)}%` }}></div>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="p-0">
                                <table className="w-full text-xs border-collapse">
                                    <thead>
                                        <tr className="bg-slate-100/50 border-b border-slate-205">
                                            <th className="p-2 w-10 text-center border-r border-slate-200 font-black uppercase text-[9px] text-slate-500">Nº</th>
                                            <th className="p-2 pl-4 text-left font-black uppercase text-[9px] text-slate-500">Nome Oficial do Aluno Matriculado</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-105">
                                        {alunosTurma.map((a, i) => (
                                            <tr key={a.id} className="hover:bg-slate-55/70 transition-all avoid-break">
                                                <td className="p-2 border-r border-slate-200 text-center font-bold text-slate-400 font-mono text-[10px]">{i+1}</td>
                                                <td className="p-2 pl-4 font-bold uppercase text-slate-700 text-xs">{a.nome}</td>
                                            </tr>
                                        ))}
                                        {alunosTurma.length === 0 && (
                                            <tr>
                                                <td colSpan={2} className="p-4 text-center italic text-slate-400 font-medium">Nenhum discente cadastrado nesta classe.</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    );
                })}
            </PageContainer>
        );
    }

    // 2.1 - EBD IMPRIMIR RESUMO / LIÇÃO
    if (mode === 'rel_ebd_imprimir') {
        const { licao, revista, licao_numero, conteudo_estudo, titulo_licao, data_licao, turma_nome } = data || {};
        const activeLicao = licao || data;
        const textoCompleto = conteudo_estudo || activeLicao?.conteudo_estudo || activeLicao?.text || '';
        const tituloFinal = titulo_licao || activeLicao?.titulo_licao || activeLicao?.title || `Lição ${licao_numero || activeLicao?.licao_numero || '1'}`;
        const revistaFinal = revista || activeLicao?.revista || 'Lições Bíblicas CPAD';
        const numeroFinal = licao_numero || activeLicao?.licao_numero || activeLicao?.licao || '1';

        return (
            <PageContainer title={`Escola Bíblica Dominical - Lição ${numeroFinal}`} subtitle={`${revistaFinal} • Subsídio para Estudo e Impressão`}>
                {/* Cabeçalho informativo do Estudo */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mb-6 avoid-break">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div>
                            <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-100/60 px-2.5 py-0.5 rounded-full border border-emerald-200">
                                Material de Apoio ao Aluno & Professor
                            </span>
                            <h2 className="text-xl font-black text-slate-900 mt-1.5">{tituloFinal}</h2>
                            <p className="text-xs font-semibold text-slate-600 mt-0.5">{revistaFinal}</p>
                        </div>
                        <div className="text-left sm:text-right">
                            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Lição Número</span>
                            <span className="text-2xl font-black text-slate-800 font-mono">#{numeroFinal}</span>
                            {data_licao && <p className="text-[10px] text-slate-500 font-mono mt-0.5">{formatDateLocal(data_licao)}</p>}
                        </div>
                    </div>
                </div>

                {/* Conteúdo Didático Formatado em Folha Limpa */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 space-y-6 text-slate-800">
                    {textoCompleto ? (
                        <div className="prose prose-slate max-w-none text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-serif">
                            {textoCompleto}
                        </div>
                    ) : (
                        <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
                            <p className="text-sm font-semibold text-slate-600">Nenhum texto de estudo gerado para esta lição ainda.</p>
                            <p className="text-xs text-slate-400 mt-1">Gere o conteúdo da revista com a IA no portal de EBD para visualizá-lo e imprimi-lo.</p>
                        </div>
                    )}
                </div>

                {/* Bloco de Anotações do Aluno para a Aula */}
                <div className="mt-6 p-4 rounded-2xl border border-slate-200 bg-slate-50/70 avoid-break">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-2">Anotações do Aluno / Dúvidas para a Classe:</h4>
                    <div className="h-20 border-b border-dashed border-slate-300"></div>
                </div>
            </PageContainer>
        );
    }

    // 3 - MISSÕES
    if (mode === 'rel_missoes') {
        const { missionarios, agencias, financeiro, data_inicio, data_fim, congregacao_id } = data;
        
        const finFiltrado = financeiro.filter(f => {
            const d = f.data_competencia || f.data_vencimento || f.data_pagamento;
            if (!d) return true;
            if (data_inicio && d < data_inicio) return false;
            if (data_fim && d > data_fim) return false;
            if (congregacao_id && congregacao_id !== 'todas') {
                if (congregacao_id === 'sede' && f.congregacao_id && f.congregacao_id !== 'sede') return false;
                if (congregacao_id !== 'sede' && f.congregacao_id !== congregacao_id) return false;
            }
            return true;
        });

        const entradasMissoes = finFiltrado.filter(f => f.tipo === 'entrada').reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);
        const saidasMissoes = finFiltrado.filter(f => f.tipo === 'saida' && f.status === 'pago').reduce((acc, curr) => acc + (parseFloat(curr.valor) || 0), 0);
        const saldoMissoes = entradasMissoes - saidasMissoes;

        return (
            <PageContainer title="Secretaria de Evangelismo & Missões" subtitle="Acompanhamento Missionário e Balancete do Fundo Missionário">
                {/* KPI Metrics */}
                <div className="grid grid-cols-4 gap-4 mb-6 avoid-break">
                    <div className="p-4 border border-indigo-150 bg-indigo-50/40 rounded-2xl text-center shadow-sm">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Campos Ativos</span>
                        <p className="text-xl font-black text-indigo-850 mt-1">{missionarios.length}</p>
                    </div>
                    <div className="p-4 border border-indigo-150 bg-indigo-50/40 rounded-2xl text-center shadow-sm">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Agências Parceiras</span>
                        <p className="text-xl font-black text-slate-800 mt-1">{agencias.length}</p>
                    </div>
                    <div className="p-4 border border-emerald-150 bg-emerald-50/40 rounded-2xl text-center shadow-sm">
                        <span className="text-[10px] font-black uppercase text-emerald-600 tracking-wider block">Entradas Fundo</span>
                        <p className="text-xl font-black text-emerald-800 mt-1">R$ {entradasMissoes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div className="p-4 border border-rose-150 bg-rose-50/40 rounded-2xl text-center shadow-sm">
                        <span className="text-[10px] font-black uppercase text-rose-600 tracking-wider block">Apoio Enviado</span>
                        <p className="text-xl font-black text-rose-800 mt-1">R$ {saidasMissoes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>
                </div>

                {/* Subtitle balance info */}
                <div className="bg-indigo-950 text-white rounded-2xl p-4.5 flex justify-between items-center mb-6 shadow-sm avoid-break">
                    <div>
                        <span className="text-[9px] font-bold text-indigo-300 uppercase tracking-widest block">Exercício Consolidado</span>
                        <h4 className="text-sm font-black uppercase tracking-wider mt-0.5">Saldo Operacional de Missões</h4>
                    </div>
                    <div className="text-right">
                        <span className="text-[10px] text-indigo-200">Saldo Atual do Fundo</span>
                        <p className="text-lg font-black font-mono">R$ {saldoMissoes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>
                </div>

                <div className="mb-6 avoid-break">
                    <h3 className="font-extrabold text-xs text-slate-850 uppercase tracking-wider mb-2 border-b-2 border-slate-200 pb-1 flex items-center gap-1.5">
                        <span className="w-1.5 h-4 bg-indigo-600 rounded-full inline-block"></span>
                        1. Missionários Apoiados em Atividade
                    </h3>
                    <Table headers={[{label:'Apoiado / Missionário'}, {label:'Campo de Atuação Geográfica'}, {label:'Agenciador / Convênio'}]}>
                        {missionarios.map((m, i) => (
                            <tr key={i} className="border-b text-xs hover:bg-slate-50/50">
                                <td className="p-3 font-semibold text-slate-800 uppercase">{m.nome}</td>
                                <td className="p-3 font-medium text-slate-600">{m.campo}</td>
                                <td className="p-3 text-slate-500 font-medium">{m.agencia}</td>
                            </tr>
                        ))}
                        {missionarios.length === 0 && (
                            <tr>
                                <td colSpan={3} className="p-4 text-center italic text-slate-400 font-medium font-semibold">Nenhum missionário cadastrado atualmente.</td>
                            </tr>
                        )}
                    </Table>
                </div>

                <div className="mb-6 avoid-break">
                    <h3 className="font-extrabold text-xs text-slate-850 uppercase tracking-wider mb-2 border-b-2 border-slate-200 pb-1 flex items-center gap-1.5">
                        <span className="w-1.5 h-4 bg-indigo-600 rounded-full inline-block"></span>
                        2. Agências Parceiras e Secretarias CCM
                    </h3>
                    <Table headers={[{label:'Agência Social ou Coordenadora'}, {label:'Responsável Operativo Administrativo'}]}>
                        {agencias.map((a, i) => (
                            <tr key={i} className="border-b text-xs hover:bg-slate-50/50">
                                <td className="p-3 font-semibold text-slate-800 uppercase">{a.nome}</td>
                                <td className="p-3 font-medium text-slate-600">{a.responsavel}</td>
                            </tr>
                        ))}
                        {agencias.length === 0 && (
                            <tr>
                                <td colSpan={2} className="p-4 text-center italic text-slate-400 font-medium font-semibold">Nenhuma agência missionária cadastrada.</td>
                            </tr>
                        )}
                    </Table>
                </div>

                <div className="avoid-break">
                    <h3 className="font-extrabold text-xs text-slate-850 uppercase tracking-wider mb-2 border-b-2 border-slate-200 pb-1 flex items-center gap-1.5">
                        <span className="w-1.5 h-4 bg-indigo-600 rounded-full inline-block"></span>
                        3. Extrato de Caixa da Secretaria de Missões
                    </h3>
                    <Table headers={[{label:'Data Competência'}, {label:'Histórico da Transação'}, {label:'Operação', align:'center'}, {label:'Valor Operado', align:'right'}]}>
                        {finFiltrado.map((f, i) => (
                            <tr key={i} className="border-b text-xs hover:bg-slate-50/50 avoid-break">
                                <td className="p-3 border-r border-slate-200 font-mono text-slate-600">{formatDateLocal(f.data_competencia)}</td>
                                <td className="p-3 border-r border-slate-200 text-slate-700 font-medium">{f.descricao}</td>
                                <td className="p-3 border-r border-slate-200 text-center">
                                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${f.tipo==='entrada'?'bg-emerald-100 text-emerald-800 border border-emerald-250':'bg-rose-100 text-rose-800 border border-rose-250'}`}>
                                        {f.tipo==='entrada'?'Entrada':'Saída'}
                                    </span>
                                </td>
                                <td className={`p-3 text-right font-mono font-bold text-sm ${f.tipo==='entrada'?'text-emerald-700':'text-slate-800'}`}>
                                    R$ {parseFloat(f.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </td>
                            </tr>
                        ))}
                        {finFiltrado.length === 0 && (
                            <tr>
                                <td colSpan={4} className="p-4 text-center italic text-slate-450 font-medium">Nenhuma movimentação para o caixa de missões.</td>
                            </tr>
                        )}
                    </Table>
                </div>
            </PageContainer>
        );
    }

    // 4 - CARNÊS
    if (mode === 'rel_carnes') {
        const { carnes, membros } = data;
        let totalGeral = 0, recebidoGeral = 0;

        return (
            <PageContainer title="Relatório de Contribuintes & Carnês" subtitle="Encontro de Contas, Campanhas e Dotações Coletivas">
                {carnes.map(c => {
                    const totalCampanha = parseFloat(c.valor_total) || 0;
                    const recebido = (c.parcelas||[]).filter(p=>p.status==='pago').reduce((a,curr)=>a+(parseFloat(curr.valor)||0), 0);
                    const pendente = totalCampanha - recebido;
                    totalGeral += totalCampanha; recebidoGeral += recebido;

                    // Proporção de quitação da campanha individual
                    const quitacaoPct = totalCampanha > 0 ? (recebido / totalCampanha) * 100 : 0;

                    return (
                        <div key={c.id} className="mb-6 border border-slate-250 rounded-2xl overflow-hidden shadow-sm avoid-break bg-white">
                            <div className="bg-slate-50 p-4 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                                <div>
                                    <h3 className="font-extrabold text-slate-850 uppercase text-xs flex items-center gap-2">
                                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                                        {c.titulo}
                                    </h3>
                                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1.5 flex items-center gap-1.5">
                                        Contribuinte: <span className="text-slate-800 font-extrabold">{membros.find(m=>m.id===c.membro_id)?.nome || 'Não identificado'}</span>
                                    </p>
                                </div>
                                <div className="text-right flex flex-col items-end gap-1 w-full md:w-fit">
                                    <div className="flex gap-4 text-[10px] font-black uppercase tracking-wider text-slate-650">
                                        <span>Total: <strong className="text-slate-900 font-extrabold">R$ {totalCampanha.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></span>
                                        <span className="text-emerald-700">Pago: <strong className="font-extrabold">R$ {recebido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></span>
                                        <span className="text-rose-700">Pendente: <strong className="font-extrabold">R$ {pendente.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></span>
                                    </div>
                                    {/* Progress campaign bar */}
                                    <div className="flex items-center gap-2 mt-1.5">
                                        <span className="text-[9px] font-black text-indigo-600 font-mono">{quitacaoPct.toFixed(0)}% Quitada</span>
                                        <div className="w-24 bg-slate-200 h-1.5 rounded-full overflow-hidden border border-slate-300" title={`${quitacaoPct.toFixed(1)}% integrado`}>
                                            <div className="bg-emerald-500 h-full rounded-full animate-pulse" style={{ width: `${quitacaoPct}%` }}></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-wrap p-3 gap-2 bg-slate-50/15">
                                {(c.parcelas||[]).map((p, i) => (
                                    <div key={i} className={`text-[9px] border px-2.5 py-1.5 rounded-lg flex items-center gap-2 font-bold shadow-sm transition-all ${p.status==='pago'?'border-emerald-200 bg-emerald-50/60 text-emerald-800':'border-slate-200 bg-white text-slate-500'}`}>
                                        <span className="uppercase text-slate-700">P{p.numero}</span> 
                                        <span className="font-mono font-medium">{formatDateLocal(p.vencimento)}</span>
                                        <span className={`w-1.5 h-1.5 rounded-full ${p.status === 'pago' ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                                        <span className="text-[8px] font-black uppercase">{p.status === 'pago' ? 'PAGO' : 'Pendente'}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}

                {/* Resumo Final box */}
                <div className="mt-8 border-t border-slate-300 pt-6 flex justify-end avoid-break">
                    <div className="bg-slate-50 border border-slate-250 rounded-2xl p-5 w-80 shadow-sm">
                         <h3 className="font-black text-xs uppercase mb-3 text-slate-700 tracking-wider text-center">Balancete Geral de Carnês</h3>
                         <div className="space-y-2 text-xs">
                             <div className="flex justify-between border-b border-slate-200 pb-1.5"><span className="font-bold text-slate-500">Total Previsto Esperado</span><span className="font-mono font-extrabold text-slate-800">R$ {totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
                             <div className="flex justify-between border-b border-slate-200 pb-1.5"><span className="font-bold text-slate-500">Total Efetivamente Recebido</span><span className="font-mono font-black text-emerald-700">R$ {recebidoGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
                             <div className="flex justify-between pt-1"><span className="font-bold text-slate-500">Total Restante em Aberto</span><span className="font-mono font-black text-rose-700">R$ {(totalGeral - recebidoGeral).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
                         </div>
                    </div>
                </div>
            </PageContainer>
        );
    }

    // 4.5 - RELATÓRIO DE INADIMPLENTES (TESOURARIA)
    if (mode === 'rel_inadimplentes') {
        const { pending, igreja } = data;
        let totalValorGeral = 0;
        let totalRegsGeral = 0;

        return (
            <PageContainer title="Relatório de Membros Inadimplentes" subtitle="Documento Auxiliar de Cobrança e Conciliação - Tesouraria">
                <div className="bg-amber-50 border-l-4 border-amber-500 p-4 mb-6 rounded-r-lg text-xs leading-relaxed text-amber-900 font-medium avoid-break">
                    Abaixo constam os membros com pendências financeiras registradas no sistema (Carnês vigentes com parcelas vencidas e/ou Lançamentos de entrada pendentes expirados). Este relatório destina-se ao uso exclusivo do corpo de tesoureiros para controle de recebimentos e dotações orçamentárias.
                </div>

                <Table headers={[{label:'Membro / Contato'}, {label:'Motivos / Detalhes das Pendências'}, {label:'Registros', align:'center'}, {label:'Valor Total Devido', align:'right'}]}>
                    {(pending || []).map((m, i) => {
                        totalValorGeral += m.valor_total || 0;
                        totalRegsGeral += m.qtd_atrasos || 0;
                        return (
                            <tr key={i} className="border-b avoid-break hover:bg-slate-50">
                                <td className="p-3 border-r border-slate-200">
                                    <p className="font-bold text-slate-800 text-xs">{m.nome}</p>
                                    {m.telefone && <p className="text-[10px] text-slate-500 font-mono mt-0.5">{m.telefone}</p>}
                                </td>
                                <td className="p-3 text-xs text-slate-600 border-r border-slate-200 whitespace-pre-wrap">{m.descricoes}</td>
                                <td className="p-3 text-center text-xs font-bold text-amber-700 border-r border-slate-200">{m.qtd_atrasos}</td>
                                <td className="p-3 text-right text-xs font-mono font-bold text-rose-600">R$ {m.valor_total.toFixed(2)}</td>
                            </tr>
                        );
                    })}
                </Table>

                <div className="mt-8 border-t-4 border-slate-900 pt-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 avoid-break">
                    <div className="text-slate-500 text-[10px] font-bold uppercase leading-relaxed">
                        <p>Total de Contribuintes em Atraso: {(pending || []).length}</p>
                        <p>Total de Registros Pendentes: {totalRegsGeral}</p>
                    </div>
                    <div className="text-right w-72 bg-slate-50 p-4 border border-slate-200 rounded-xl">
                         <h3 className="font-black text-xs uppercase mb-2 text-slate-700 tracking-wider">Acumulado em Atraso</h3>
                         <div className="flex justify-between border-b border-slate-200 py-1"><span className="text-xs font-bold text-slate-500">Valor Total Vencido</span><span className="font-mono font-bold text-rose-600 text-base">R$ {totalValorGeral.toFixed(2)}</span></div>
                    </div>
                </div>

                <div className="mt-16 text-center border-t border-slate-300 pt-8 flex justify-center gap-20 avoid-break">
                    <div className="w-64">
                        <div className="border-b border-slate-900 mb-2"></div>
                        <p className="text-[10px] font-bold uppercase text-slate-700">Responsável pela Tesouraria</p>
                        <p className="text-[9px] font-serif italic text-slate-400">Visto / Assinatura</p>
                    </div>
                </div>
            </PageContainer>
        );
    }

    // --- RELATÓRIO DE FROTAS ---
    if (mode === 'rel_frotas') {
        const { subType, veiculos = [], motoristas = [], despesas = [], multas = [], igreja } = data;
        
        let reportTitle = "Relatório Geral de Controle de Frotas";
        if (subType === 'despesas') reportTitle = "Relatório Analítico de Despesas de Frota";
        if (subType === 'multas') reportTitle = "Relatório de Infrações e Multas de Trânsito";
        if (subType === 'veiculos') reportTitle = "Relatório de Inventário e Status de Veículos";
        if (subType === 'manutencoes') reportTitle = "Relatório Consolidado de Manutenções por Veículo";

        return (
            <PageContainer title={reportTitle} subtitle="Sistema Integrado de Gestão Patrimonial e Frotas">
                {/* Resumo cards */}
                {subType === 'manutencoes' ? (
                    <div className="grid grid-cols-4 gap-4 mb-6 avoid-break bg-indigo-50/40 border border-indigo-200 p-4 rounded-2xl">
                        <div className="text-center border-r border-indigo-200">
                            <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider block">Período</span>
                            <p className="text-[11px] font-bold text-slate-800 mt-1.5">
                                {data.manutencoesFilters?.startDate ? `${data.manutencoesFilters.startDate.split('-').reverse().join('/')}` : 'Início'} 
                                <span className="text-slate-400 font-normal"> até </span>
                                {data.manutencoesFilters?.endDate ? `${data.manutencoesFilters.endDate.split('-').reverse().join('/')}` : 'Fim'}
                            </p>
                        </div>
                        <div className="text-center border-r border-indigo-200">
                            <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider block">Tipo de Serviço</span>
                            <p className="text-xs font-black text-indigo-700 mt-1.5 uppercase">
                                {data.manutencoesFilters?.tipoServico === 'todos' ? 'Todos' : data.manutencoesFilters?.tipoServico}
                            </p>
                        </div>
                        <div className="text-center border-r border-indigo-200">
                            <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider block">Estipulado Custo Acumulado Mín.</span>
                            <p className="text-xs font-black text-slate-700 mt-1.5">
                                {data.manutencoesFilters?.minCost ? `R$ ${Number(data.manutencoesFilters.minCost).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'Sem Mínimo'}
                            </p>
                        </div>
                        <div className="text-center">
                            <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider block">Investimento Total Geral</span>
                            <p className="text-lg font-black text-emerald-750 mt-1">
                                R$ {(data.manutencoesFilters?.totalCost || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-4 gap-4 mb-6 avoid-break bg-slate-50 border border-slate-200 p-4 rounded-2xl">
                        <div className="text-center border-r border-slate-200">
                            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Veículos</span>
                            <p className="text-xl font-black text-slate-800 mt-1">{veiculos.length}</p>
                        </div>
                        <div className="text-center border-r border-slate-200">
                            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Condutores Ativos</span>
                            <p className="text-xl font-black text-indigo-700 mt-1">{motoristas.filter((m: any) => m.status === 'Ativo').length}</p>
                        </div>
                        <div className="text-center border-r border-slate-200">
                            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Total em Despesas</span>
                            <p className="text-xl font-black text-emerald-700 mt-1">R$ {despesas.reduce((acc: number, d: any) => acc + (parseFloat(d.valor) || 0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                        </div>
                        <div className="text-center">
                            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Multas Pendentes</span>
                            <p className={`text-xl font-black mt-1 ${multas.filter((m: any) => m.status === 'Pendente').length > 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                                {multas.filter((m: any) => m.status === 'Pendente' || m.status === 'Vencida').length}
                            </p>
                        </div>
                    </div>
                )}

                {/* Relatórios Condicionais por Tipo */}
                {(!subType || subType === 'resumo' || subType === 'veiculos') && (
                    <div className="mb-6 avoid-break">
                        <h4 className="text-xs font-black uppercase text-indigo-950 border-b-2 border-indigo-200 pb-1.5 mb-3 flex items-center gap-2">
                             Inventário e Status da Frota
                        </h4>
                        <table className="w-full text-left text-[10px] font-semibold border-collapse">
                            <thead>
                                <tr className="border-b-2 border-slate-350 bg-slate-100 text-slate-700">
                                    <th className="p-2">Veículo / Modelo</th>
                                    <th className="p-2">Placa / Ano</th>
                                    <th className="p-2">Tipo</th>
                                    <th className="p-2">Cor</th>
                                    <th className="p-2">Vencs. IPVA / Licenc.</th>
                                    <th className="p-2 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {veiculos.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="p-4 text-center text-slate-400 italic">Nenhum veículo registrado.</td>
                                    </tr>
                                ) : veiculos.map((v: any) => (
                                    <tr key={v.id} className="border-b border-slate-200 hover:bg-slate-50/50">
                                        <td className="p-2 font-bold text-slate-800">{v.marca} {v.modelo}</td>
                                        <td className="p-2 font-mono font-bold text-slate-700">{v.placa} ({v.ano})</td>
                                        <td className="p-2 text-slate-600">{v.tipo}</td>
                                        <td className="p-2 text-slate-600">{v.cor}</td>
                                        <td className="p-2 text-slate-605">IPVA: {v.data_ipva ? formatDateLocal(v.data_ipva) : 'N/D'} • Lic.: {v.data_licenciamento ? formatDateLocal(v.data_licenciamento) : 'N/D'}</td>
                                        <td className="p-2 text-right">
                                            <span className={`px-2 py-0.5 rounded font-black uppercase text-[8px] ${
                                                v.status === 'Disponível' ? 'bg-emerald-100 text-emerald-800' :
                                                v.status === 'Em Uso' ? 'bg-blue-100 text-blue-800' :
                                                v.status === 'Em Manutenção' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-800'
                                            }`}>{v.status}</span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {(!subType || subType === 'resumo' || subType === 'despesas') && (
                    <div className="mb-6 avoid-break pt-4">
                        <h4 className="text-xs font-black uppercase text-emerald-950 border-b-2 border-emerald-200 pb-1.5 mb-3">
                             Histórico de Despesas / Gastos Realizados
                        </h4>
                        <table className="w-full text-left text-[10px] font-semibold border-collapse">
                            <thead>
                                <tr className="border-b-2 border-slate-350 bg-slate-100 text-slate-700">
                                    <th className="p-2">Data</th>
                                    <th className="p-2">Veículo</th>
                                    <th className="p-2">Tipo de Gasto</th>
                                    <th className="p-2">Condutor / Motorista</th>
                                    <th className="p-2">Descrição / Obs.</th>
                                    <th className="p-2 text-right">Valor</th>
                                </tr>
                            </thead>
                            <tbody>
                                {despesas.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="p-4 text-center text-slate-400 italic">Nenhuma despesa registrada.</td>
                                    </tr>
                                ) : despesas.map((d: any) => {
                                    const v = veiculos.find((ve: any) => ve.id === d.veiculo_id);
                                    const m = motoristas.find((mo: any) => mo.id === d.motorista_id);
                                    return (
                                        <tr key={d.id} className="border-b border-slate-200">
                                            <td className="p-2 text-slate-600">{formatDateLocal(d.data)}</td>
                                            <td className="p-2 font-bold text-slate-800">{v ? `${v.modelo} (${v.placa})` : 'Veículo Excluído'}</td>
                                            <td className="p-2">
                                                <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-100 font-extrabold uppercase text-[8px]">{d.tipo}</span>
                                            </td>
                                            <td className="p-2 text-slate-700">{m ? m.nome : 'N/D'}</td>
                                            <td className="p-2 text-slate-500 italic">{d.descricao || '-'}</td>
                                            <td className="p-2 text-right font-black text-slate-900">R$ {(parseFloat(d.valor) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                        </tr>
                                    );
                                })}
                                {despesas.length > 0 && (
                                    <tr className="bg-slate-50 border-t border-slate-300">
                                        <td colSpan={5} className="p-2 text-right font-black text-slate-700">Total Acumulado de Despesas:</td>
                                        <td className="p-2 text-right font-black text-emerald-700">R$ {despesas.reduce((acc: number, d: any) => acc + (parseFloat(d.valor) || 0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {(!subType || subType === 'resumo' || subType === 'multas') && (
                    <div className="mb-6 avoid-break pt-4">
                        <h4 className="text-xs font-black uppercase text-rose-950 border-b-2 border-rose-200 pb-1.5 mb-3">
                             Registro de Infrações e Multas
                        </h4>
                        <table className="w-full text-left text-[10px] font-semibold border-collapse">
                            <thead>
                                <tr className="border-b-2 border-slate-350 bg-slate-100 text-slate-700">
                                    <th className="p-2">Data Ocorr.</th>
                                    <th className="p-2">Veículo autuado</th>
                                    <th className="p-2">Responsável (Condutor)</th>
                                    <th className="p-2">Infração cometida</th>
                                    <th className="p-2">Autuação / CNH</th>
                                    <th className="p-2">Situação</th>
                                    <th className="p-2 text-right">Valor</th>
                                </tr>
                            </thead>
                            <tbody>
                                {multas.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="p-4 text-center text-slate-400 italic">Nenhuma multa registrada.</td>
                                    </tr>
                                ) : multas.map((m: any) => {
                                    const v = veiculos.find((ve: any) => ve.id === m.veiculo_id);
                                    const mo = motoristas.find((dri: any) => dri.id === m.motorista_id);
                                    return (
                                        <tr key={m.id} className="border-b border-slate-200">
                                            <td className="p-2 text-slate-600">{formatDateLocal(m.data_multa)}</td>
                                            <td className="p-2 font-bold text-slate-800">{v ? `${v.modelo} (${v.placa})` : 'Veículo Excluído'}</td>
                                            <td className="p-2 text-slate-800">{mo ? mo.nome : <span className="text-slate-400 italic">-</span>}</td>
                                            <td className="p-2 text-slate-700">{m.infracao}</td>
                                            <td className="p-2">Guia: <span className="font-mono font-bold text-slate-600">{m.auto_infracao || '-'}</span> <br/> {m.pontos ? `Pontos: ${m.pontos}` : ''}</td>
                                            <td className="p-2">
                                                <span className={`px-2 py-0.5 rounded font-black uppercase text-[8px] ${
                                                    m.status === 'Paga' ? 'bg-emerald-100 text-emerald-800' :
                                                    m.status === 'Pendente' ? 'bg-rose-100 text-rose-800 border border-rose-150' :
                                                    m.status === 'Em Recurso' ? 'bg-amber-100 text-amber-800 border border-amber-150' : 'bg-slate-100 text-slate-800'
                                                }`}>{m.status}</span>
                                            </td>
                                            <td className="p-2 text-right font-black text-rose-700">R$ {(parseFloat(m.valor) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                        </tr>
                                    );
                                })}
                                {multas.length > 0 && (
                                    <tr className="bg-slate-50 border-t border-slate-300">
                                        <td colSpan={6} className="p-2 text-right font-black text-slate-700">Soma das Penalidades Financeiras:</td>
                                        <td className="p-2 text-right font-black text-rose-700">R$ {multas.reduce((acc: number, m: any) => acc + (parseFloat(m.valor) || 0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {subType === 'manutencoes' && (
                    <div className="mb-6 avoid-break pt-4 animate-fadeIn">
                        <h4 className="text-xs font-black uppercase text-indigo-950 border-b-2 border-indigo-200 pb-1.5 mb-4">
                            Histórico Consolidado de Manutenções dos Veículos
                        </h4>
                        
                        {!data.veiculosManutencao || data.veiculosManutencao.length === 0 ? (
                            <div className="p-8 text-center text-slate-400 italic bg-slate-50 border border-slate-200 rounded-xl">
                                Nenhuma manutenção encontrada com os filtros aplicados neste período.
                            </div>
                        ) : (
                            data.veiculosManutencao.map((vm: any) => (
                                <div key={vm.id} className="mb-6 bg-slate-50/50 border border-slate-200 rounded-2xl p-4 avoid-break shadow-sm">
                                    <div className="flex justify-between items-center bg-indigo-50/30 p-2.5 rounded-xl border border-indigo-100/50 mb-3">
                                        <div className="space-y-0.5">
                                            <p className="text-xs font-black text-indigo-950 uppercase">{vm.marca} {vm.modelo} • <span className="font-mono font-bold text-slate-600">{vm.placa}</span></p>
                                            <p className="text-[9px] text-slate-400 font-bold">
                                                Ano: {vm.ano} • Cor: {vm.cor || '-'} • Status Atual: {vm.status}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[9px] font-bold text-slate-400 block uppercase tracking-wide">Acumulado Filtrado</span>
                                            <span className="text-xs font-black text-indigo-800">R$ {vm.totalAcumulado.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                        </div>
                                    </div>

                                    <table className="w-full text-left text-[10px] font-semibold border-collapse">
                                        <thead>
                                            <tr className="border-b-2 border-slate-300 bg-slate-100/60 text-slate-650">
                                                <th className="p-2 w-[11%]">Data</th>
                                                <th className="p-2 w-[22%]">Tipo de Serviço</th>
                                                <th className="p-2 w-[16%]">Quilometragem</th>
                                                <th className="p-2 w-[39%]">Descrição / Detalhes</th>
                                                <th className="p-2 text-right w-[12%] font-black text-slate-700">Custo</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {vm.logs.map((log: any) => (
                                                <tr key={log.id} className="border-b border-slate-200 hover:bg-slate-50/80">
                                                    <td className="p-2 text-slate-600 font-mono font-bold">{log.data ? log.data.split('-').reverse().join('/') : '-'}</td>
                                                    <td className="p-2 font-bold text-slate-800">
                                                        <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
                                                            log.tipo === 'Manutenção Preventiva' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' : 'bg-amber-50 text-amber-700 border border-amber-100'
                                                        }`}>
                                                            {log.tipo}
                                                        </span>
                                                    </td>
                                                    <td className="p-2 text-slate-600 font-mono">
                                                        {log.odometro ? `${log.odometro.toLocaleString('pt-BR')} KM` : '-'}
                                                    </td>
                                                    <td className="p-2 text-slate-500 italic whitespace-normal break-words">{log.descricao || '-'}</td>
                                                    <td className="p-2 text-right font-black text-slate-850">R$ {parseFloat(log.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </PageContainer>
        );
    }

    // 5 - CADASTRO DA IGREJA
    if (mode === 'rel_igreja') {
        const { igreja } = data;
        const Box = ({ label, value, span=1 }) => (<div className={`border border-slate-300 p-2 ${span > 1 ? `col-span-${span}` : ''}`}><p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">{label}</p><p className="font-bold text-xs text-slate-800 uppercase leading-snug whitespace-pre-wrap">{value || '\u00A0'}</p></div>);
        return (
            <PageContainer title="Ficha de Cadastro Institucional" subtitle="Dados Oficiais da Igreja">
                {/* DADOS BÁSICOS */}
                <h3 className="font-bold text-[11px] bg-slate-800 text-white p-2 uppercase tracking-widest mt-4">1. Dados Jurídicos e Localização</h3>
                <div className="grid grid-cols-4 border-l border-t border-slate-300">
                    <Box label="Nome Oficial da Igreja" value={igreja.nome} span={4} />
                    <Box label="CNPJ" value={igreja.cnpj} span={2}/>
                    <Box label="Data Fundação" value={formatDateLocal(igreja.data_fundacao)} />
                    <Box label="Data Emancipação" value={formatDateLocal(igreja.data_emancipacao)} />
                    <Box label="Endereço Completo" value={igreja.endereco} span={4}/>
                    <Box label="Cidade" value={igreja.cidade} span={3}/>
                    <Box label="UF" value={igreja.uf} />
                </div>

                {/* DADOS CANÔNICOS */}
                <div className="avoid-break pt-4">
                    <h3 className="font-bold text-[11px] bg-slate-800 text-white p-2 uppercase tracking-widest mt-2">2. Dados Canônicos da Denominação</h3>
                    <div className="grid grid-cols-4 border-l border-t border-slate-300">
                        <Box label="Organização Eclesiástica" value={igreja.canon_denom} span={2} />
                        <Box label="Registro Geral Consocial" value={igreja.canon_registro_geral} span={2} />
                        <Box label="Convenção Geral / Nacional" value={igreja.canon_convencao_nacional} span={2} />
                        <Box label="Convenção Estadual / Regional" value={igreja.canon_convencao_estadual} span={2} />
                        <Box label="Declaração de Fé Canônica" value={igreja.canon_declaracao_fe} span={4} />
                        <Box label="Pioneiros / Fundadores" value={igreja.canon_fundadores} span={3} />
                        <Box label="Ano Introdução no Brasil" value={igreja.canon_ano_introducao} />
                    </div>
                </div>

                {/* ESTATUTO SOCIAL */}
                {igreja.estatuto_resumo && (
                    <div className="avoid-break pt-4">
                        <h3 className="font-bold text-[11px] bg-slate-800 text-white p-2 uppercase tracking-widest mt-2">3. Estatuto Social & Regimento Interno (Resumo)</h3>
                        <div className="border border-slate-300 p-3 bg-slate-50 text-[10px] font-semibold text-slate-700 leading-relaxed uppercase whitespace-pre-wrap">
                            {igreja.estatuto_resumo}
                        </div>
                    </div>
                )}

                {/* DIRETORIA EXECUTIVA */}
                <div className="avoid-break pt-4">
                    <h3 className="font-bold text-[11px] bg-slate-800 text-white p-2 uppercase tracking-widest mt-2">4. Diretoria Executiva Oficial</h3>
                    <div className="grid grid-cols-6 border-l border-t border-slate-300">
                        {/* Linha Pastor Presidente */}
                        <Box label="Pastor Presidente / Cargo" value={igreja.pastor ? `${igreja.pastor} - (${igreja.pastor_cargo || 'PASTOR PRESIDENTE'})` : ''} span={4} />
                        <Box label="CPF do Pastor" value={igreja.pastor_cpf} span={2} />

                        {/* Linha 1º Vice Presidente */}
                        <Box label="1º Vice-Presidente / Cargo" value={igreja.vice_presidente1 ? `${igreja.vice_presidente1} - (${igreja.vice_presidente1_cargo || '1º VICE-PRESIDENTE'})` : ''} span={4} />
                        <Box label="CPF 1º Vice" value={igreja.vice_presidente1_cpf} span={2} />

                        {/* Linha 2º Vice Presidente */}
                        <Box label="2º Vice-Presidente / Cargo" value={igreja.vice_presidente2 ? `${igreja.vice_presidente2} - (${igreja.vice_presidente2_cargo || '2º VICE-PRESIDENTE'})` : ''} span={4} />
                        <Box label="CPF 2º Vice" value={igreja.vice_presidente2_cpf} span={2} />

                        {/* Linha 1º Secretário */}
                        <Box label="1º Secretário / Cargo" value={igreja.secretario1 ? `${igreja.secretario1} - (${igreja.secretario1_cargo || '1º SECRETÁRIO'})` : ''} span={4} />
                        <Box label="CPF 1º Secretário" value={igreja.secretario1_cpf} span={2} />

                        {/* Linha 2º Secretário */}
                        <Box label="2º Secretário / Cargo" value={igreja.secretario2 ? `${igreja.secretario2} - (${igreja.secretario2_cargo || '2º SECRETÁRIO'})` : ''} span={4} />
                        <Box label="CPF 2º Secretário" value={igreja.secretario2_cpf} span={2} />

                        {/* Linha 1º Tesoureiro */}
                        <Box label="1º Tesoureiro / Cargo" value={igreja.tesoureiro1 ? `${igreja.tesoureiro1} - (${igreja.tesoureiro1_cargo || '1º TESOUREIRO'})` : ''} span={4} />
                        <Box label="CPF 1º Tesoureiro" value={igreja.tesoureiro1_cpf} span={2} />

                        {/* Linha 2º Tesoureiro */}
                        <Box label="2º Tesoureiro / Cargo" value={igreja.tesoureiro2 ? `${igreja.tesoureiro2} - (${igreja.tesoureiro2_cargo || '2º TESOUREIRO'})` : ''} span={4} />
                        <Box label="CPF 2º Tesoureiro" value={igreja.tesoureiro2_cpf} span={2} />
                    </div>
                </div>

                {/* DADOS BANCÁRIOS & PIX */}
                {(igreja.banco || igreja.chave_pix) && (
                    <div className="avoid-break pt-4">
                        <h3 className="font-bold text-[11px] bg-slate-800 text-white p-2 uppercase tracking-widest mt-2">5. Dados Financeiros & Conta de Recebimento</h3>
                        <div className="grid grid-cols-4 border-l border-t border-slate-300">
                            <Box label="Banco de Liquidação" value={igreja.banco} span={2} />
                            <Box label="Agência" value={igreja.agencia} />
                            <Box label="Conta Bancária / Tipo" value={igreja.conta ? `${igreja.conta} (${igreja.tipo_conta || 'CORRENTE'})` : ''} />
                            <Box label="Chave PIX Registrada" value={igreja.chave_pix} span={4} />
                        </div>
                    </div>
                )}

                <div className="mt-8 text-center border-t-2 border-slate-300 pt-8 flex justify-center gap-20 avoid-break">
                    <div className="w-64"><div className="border-b border-slate-900 mb-2"></div><p className="text-xs font-bold uppercase">{igreja.pastor}</p><p className="text-[10px] font-serif italic text-slate-500">Pastor Presidente / Superintendente</p></div>
                </div>
            </PageContainer>
        );
    }

    // --- RELATÓRIOS DE CONTATOS DA SECRETARIA ---
    if (mode === 'ficha_secretaria_contato') {
        const c = data.contato || {};
        const Box = ({ label, value, span=1 }) => (<div className={`border border-slate-400 p-2 ${span > 1 ? `col-span-${span}` : ''}`}><p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">{label}</p><p className="font-bold text-xs text-slate-800 uppercase">{value || '\u00A0'}</p></div>);
        return (
            <PageContainer title="Ficha Cadastral de Contato" subtitle={`Uso Interno Administrativo - Tipo: ${c.tipo_contato === 'PJ' ? 'Instituição' : 'Pessoa Física'}`}>
                <div className="space-y-6">
                    <div>
                        <h3 className="font-bold text-[11px] bg-slate-800 text-white p-2 uppercase tracking-widest mb-2">1. Identificação Básica</h3>
                        <div className="grid grid-cols-6 border-l border-t border-slate-300">
                            <Box label="Nome / Razão Social" value={c.nome} span={4} />
                            <Box label="Tipo" value={c.tipo_contato === 'PJ' ? 'INSTITUIÇÃO' : 'PESSOA FÍSICA'} span={2} />
                            
                            {c.tipo_contato === 'PF' ? (
                                <>
                                    <Box label="Cargo Eclesiástico" value={c.cargo_eclesiastico} span={3} />
                                    <Box label="CPF" value={c.cpf} span={3} />
                                    <Box label="RG / Identificação" value={c.rg} span={3} />
                                    <Box label="Data de Nascimento" value={c.data_nascimento ? formatDateLocal(c.data_nascimento) : ''} span={3} />
                                </>
                            ) : (
                                <>
                                    <Box label="Tipo de Instituição" value={c.tipo_instituicao} span={2} />
                                    <Box label="Presidente / Líder" value={c.presidente} span={4} />
                                    <Box label="Responsáveis / Contatos Adicionais" value={c.responsaveis} span={4} />
                                    <Box label="CNPJ (Se houver)" value={c.cnpj} span={2} />
                                </>
                            )}
                        </div>
                    </div>

                    <div>
                        <h3 className="font-bold text-[11px] bg-slate-800 text-white p-2 uppercase tracking-widest mb-2">2. Endereço & Localização</h3>
                        <div className="grid grid-cols-6 border-l border-t border-slate-300">
                            <Box label="Endereço" value={c.endereco} span={4} />
                            <Box label="Cidade / UF" value={c.cidade ? `${c.cidade} - ${c.uf || ''}` : ''} span={2} />
                            <Box label="CEP" value={c.cep} span={2} />
                            <Box label="Complemento / Bairro" value={c.bairro} span={4} />
                        </div>
                    </div>

                    <div>
                        <h3 className="font-bold text-[11px] bg-slate-800 text-white p-2 uppercase tracking-widest mb-2">3. Contatos & Comunicação</h3>
                        <div className="grid grid-cols-6 border-l border-t border-slate-300">
                            <Box label="Telefone Celular" value={c.telefone} span={2} />
                            <Box label="Telefone Fixo / Outro" value={c.telefone_outro} span={2} />
                            <Box label="E-mail" value={c.email} span={2} />
                            <Box label="Observações de Cadastro" value={c.observacoes} span={6} />
                        </div>
                    </div>
                </div>

                <div className="mt-8 text-center border-t-2 border-slate-300 pt-8 flex justify-center gap-20 avoid-break">
                    <div className="w-64">
                        <div className="border-b border-slate-900 mb-2"></div>
                        <p className="text-xs font-bold uppercase">{c.tipo_contato === 'PJ' ? (c.presidente || 'PRESIDENTE / RESPONSÁVEL') : 'ASSINATURA DO DECLARANTE'}</p>
                        <p className="text-[10px] font-serif italic text-slate-500">Declarante / Responsável pelo Cadastro</p>
                    </div>
                    <div className="w-64">
                        <div className="border-b border-slate-900 mb-2"></div>
                        <p className="text-xs font-bold uppercase">SECRETARIA DA IGREJA</p>
                        <p className="text-[10px] font-serif italic text-slate-500">Visto / Assinatura do Secretário(a)</p>
                    </div>
                </div>
            </PageContainer>
        );
    }

    if (mode === 'rel_secretaria_contatos') {
        const { contatos, colunasSelecionadas } = data;
        
        const columnMap = {
            nome: 'Nome / Instituição',
            tipo_contato: 'Tipo',
            cargo_presidente: 'Cargo / Presidente',
            telefone: 'Telefone Celular',
            endereco: 'Endereço',
            cidade: 'Cidade/UF',
            email: 'E-mail',
            cpf_cnpj: 'CPF/CNPJ'
        };

        const headers = colunasSelecionadas.map(col => ({ label: columnMap[col] || col }));
        
        return (
            <PageContainer title="Relatório Personalizado de Contatos" subtitle={`Secretaria Digital • Total: ${contatos.length} Contatos Selecionados`}>
                <Table headers={headers}>
                    {contatos.map((c, i) => (
                        <tr key={c.id || i} className="border-b avoid-break hover:bg-slate-50 text-xs">
                            {colunasSelecionadas.map((col, idx) => {
                                let val = '';
                                if (col === 'nome') {
                                    val = c.nome;
                                } else if (col === 'tipo_contato') {
                                    val = c.tipo_contato === 'PJ' ? 'INSTITUIÇÃO' : 'PESSOA FÍSICA';
                                } else if (col === 'cargo_presidente') {
                                    val = c.tipo_contato === 'PJ' ? (c.presidente || 'SEM REGISTRO') : (c.cargo_eclesiastico || 'NÃO SE APLICA');
                                } else if (col === 'telefone') {
                                    val = c.telefone;
                                } else if (col === 'endereco') {
                                    val = c.endereco;
                                } else if (col === 'cidade') {
                                    val = c.cidade ? `${c.cidade} - ${c.uf || ''}` : '';
                                } else if (col === 'email') {
                                    val = c.email;
                                } else if (col === 'cpf_cnpj') {
                                    val = c.tipo_contato === 'PJ' ? c.cnpj : c.cpf;
                                }
                                return (
                                    <td key={idx} className="p-3 border-r border-slate-200 last:border-r-0">
                                        {val || '-'}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </Table>
            </PageContainer>
        );
    }

    // 6.1 - MEMBROS LISTA
    if (mode === 'rel_membros_lista') {
        const { membros } = data;
        const currentMonth = new Date().getMonth();
        return (
            <PageContainer title="Listagem Geral de Membros" subtitle={`Total: ${membros.length} Membros Cadastrados`}>
                <Table headers={[{label:'Nome'}, {label:'Cargo'}, {label:'Contato'}, {label:'Data Nasc.'}, {label:'Status', align:'center'}]}>
                    {membros.map((m, i) => {
                        const isBirthday = m.data_nascimento && (parseInt(m.data_nascimento.split('-')[1]) - 1 === currentMonth);
                        return (
                            <tr key={m.id} className="border-b avoid-break hover:bg-slate-50">
                                <td className="p-3 font-bold flex items-center gap-2 border-r border-slate-200">
                                    {isBirthday && <Gift size={14} className="text-pink-500"/>} {m.nome}
                                </td>
                                <td className="p-3 text-xs uppercase text-slate-600 border-r border-slate-200">{m.cargo}</td>
                                <td className="p-3 text-xs border-r border-slate-200">{m.telefone}</td>
                                <td className={`p-3 text-xs border-r border-slate-200 ${isBirthday ? 'font-bold text-pink-600' : ''}`}>{formatDateLocal(m.data_nascimento)}</td>
                                <td className="p-3 text-center text-[10px] font-black uppercase text-slate-500">{m.status || 'ATIVO'}</td>
                            </tr>
                        );
                    })}
                </Table>
                <div className="mt-4 p-3 bg-slate-50 border border-slate-200 text-xs text-slate-500 font-bold flex items-center gap-2 avoid-break">
                    <Gift size={14} className="text-pink-500"/> O ícone indica os aniversariantes do mês atual.
                </div>
            </PageContainer>
        );
    }

    // 6.2 - FICHA CADASTRAL (MEMBRO INDIVIDUAL)
    if (mode === 'rel_ficha_membro') {
        const m = data.membro || {};
        const Box = ({ label, value, span=1 }) => (<div className={`border border-slate-400 p-2 ${span > 1 ? `col-span-${span}` : ''}`}><p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">{label}</p><p className="font-bold text-sm text-slate-800 uppercase">{value || '\u00A0'}</p></div>);
        return (
            <PageContainer title="Ficha Cadastral de Membro" subtitle="Uso Interno Administrativo">
                <div className="flex justify-between items-center mb-6">
                     <div className="w-24 h-32 border-2 border-dashed border-slate-400 flex flex-col items-center justify-center p-2 text-center text-[10px] text-slate-400 font-bold bg-slate-50">
                         {m.foto ? <img src={m.foto} className="w-full h-full object-cover"/> : <span>FOTO 3x4</span>}
                     </div>
                </div>

                <div className="space-y-6">
                    <div>
                        <h3 className="font-bold text-sm bg-slate-800 text-white p-1 px-2 uppercase tracking-widest">1. Dados Pessoais</h3>
                        <div className="grid grid-cols-4 border-l border-t border-slate-400">
                            <Box label="Nome Completo" value={m.nome} span={3}/>
                            <Box label="CPF" value={m.cpf} span={1}/>
                            <Box label="Nome do Pai" value={m.nome_pai} span={2}/>
                            <Box label="Nome da Mãe" value={m.nome_mae} span={2}/>
                            <Box label="Data de Nascimento" value={formatDateLocal(m.data_nascimento)} />
                            <Box label="Naturalidade" value={m.naturalidade} span={2}/>
                            <Box label="Estado Civil" value={m.estado_civil} />
                            <Box label="Profissão / Ocupação" value={m.profissao} span={2}/>
                            <Box label="Telefone / WhatsApp" value={m.telefone} span={2}/>
                            <Box label="Endereço Residencial" value={m.endereco} span={4}/>
                            <Box label="Bairro" value={m.bairro} span={1}/>
                            <Box label="Cidade / UF" value={m.cidade ? `${m.cidade}/${m.uf||''}` : ''} span={2}/>
                            <Box label="CEP" value={m.cep} span={1}/>
                            <Box label="E-mail" value={m.email} span={4}/>
                        </div>
                    </div>

                    <div>
                        <h3 className="font-bold text-sm bg-slate-800 text-white p-1 px-2 uppercase tracking-widest">2. Dados Familiares</h3>
                        <div className="grid grid-cols-4 border-l border-t border-slate-400">
                             <Box label="Nome do Cônjuge" value={m.nome_conjuge} span={3}/>
                             <Box label="Tem Filhos?" value={m.tem_filhos?.toUpperCase()} />
                             <Box label="Quantos Filhos?" value={m.qtd_filhos} span={4}/>
                        </div>
                    </div>

                    <div>
                        <h3 className="font-bold text-sm bg-slate-800 text-white p-1 px-2 uppercase tracking-widest">3. Dados Eclesiásticos</h3>
                        <div className="grid grid-cols-4 border-l border-t border-slate-400">
                             <Box label="Cargo Eclesiástico" value={m.cargo} span={2}/>
                             <Box label="Função Administrativa" value={m.funcao_administrativa || 'NENHUMA'} span={2}/>
                             <Box label="Nº Registro/Cart." value={m.numero_registro} span={2}/>
                             <Box label="Status Atual" value={m.status} span={2}/>
                             <Box label="Data de Batismo" value={formatDateLocal(m.data_batismo)} span={2}/>
                             <Box label="Data de Admissão" value={formatDateLocal(m.data_admissao)} span={2}/>
                        </div>
                    </div>

                    <div>
                        <h3 className="font-bold text-sm bg-slate-800 text-white p-1 px-2 uppercase tracking-widest">4. Procedência & Funções Anteriores</h3>
                        <div className="grid grid-cols-4 border-l border-t border-slate-400">
                             <Box label="Procedência" value={
                                 m.procedencia === 'outra_congregacao' ? 'Veio de outra Congregação' :
                                 m.procedencia === 'outra_igreja' ? 'Veio de outra Igreja (Por Carta)' : 'Novo Convertido / Decisão'
                             } span={2}/>
                             <Box label="Função Eclesiástica Exercida" value={m.funcao_eclesiastica_exercida} span={2}/>
                             <Box label="Funções Administrativas" value={m.funcoes_administrativas_exercidas} span={2}/>
                             <Box label="Ministérios que participava" value={m.ministerios_anteriores} span={2}/>
                             {m.procedencia === 'outra_igreja' && (
                                 <>
                                     <Box label="Igreja de Origem" value={m.igreja_origem} span={2}/>
                                     <Box label="Pastor Presidente Origem" value={m.pastor_origem_presidente} span={2}/>
                                 </>
                             )}
                        </div>
                    </div>

                    <div>
                        <h3 className="font-bold text-sm bg-slate-800 text-white p-1 px-2 uppercase tracking-widest">5. Histórico de Crescimento Eclesiástico</h3>
                        <div className="border border-slate-400">
                            {Array.isArray(m.crescimento_eclesiastico) && m.crescimento_eclesiastico.length > 0 ? (
                                <table className="w-full text-xs text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-100 border-b border-slate-300">
                                            <th className="p-2 font-bold uppercase text-[9px] text-slate-600 border-r border-slate-300">Data</th>
                                            <th className="p-2 font-bold uppercase text-[9px] text-slate-600 border-r border-slate-300">Cerimônia / Tipo</th>
                                            <th className="p-2 font-bold uppercase text-[9px] text-slate-600 border-r border-slate-300">Responsável</th>
                                            <th className="p-2 font-bold uppercase text-[9px] text-slate-600 border-r border-slate-300">Nº Ata</th>
                                            <th className="p-2 font-bold uppercase text-[9px] text-slate-600">Cargo Alvo</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-350">
                                        {m.crescimento_eclesiastico.map((rec: any, idx: number) => (
                                            <tr key={idx} className="hover:bg-slate-50/50">
                                                <td className="p-2 font-semibold text-slate-700 border-r border-slate-300">{formatDateLocal(rec.data)}</td>
                                                <td className="p-2 font-bold text-indigo-700 uppercase border-r border-slate-300">{rec.tipo}</td>
                                                <td className="p-2 font-semibold text-slate-800 uppercase border-r border-slate-300">{rec.responsavel}</td>
                                                <td className="p-2 text-slate-500 font-mono text-[10px] border-r border-slate-300">{rec.ata}</td>
                                                <td className="p-2 font-bold text-emerald-700 uppercase">{rec.cargo_alvo || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div className="p-4 text-center italic text-slate-400 font-medium">Nenhum registro de crescimento eclesiástico arquivado.</div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="mt-12 text-center text-xs font-medium italic text-slate-600 avoid-break">
                    <p>Declaro serem verdadeiras as informações acima prestadas.</p>
                    <div className="border-b border-black w-3/4 mx-auto mt-12 mb-2"></div>
                    <p className="uppercase font-bold">Assinatura do Membro</p>
                </div>
            </PageContainer>
        );
    }

    // 7 - CARTA CONVITE
    if (mode === 'rel_carta_convite') {
        const { config } = data;
        return (
            <PageContainer>
                <h1 className="text-2xl font-black uppercase tracking-[0.2em] text-center mb-10 text-slate-900 border-b-2 border-slate-900 pb-2">Carta Convite Oficial</h1>
                
                <div className="px-8 font-serif text-lg text-justify text-slate-800 leading-loose space-y-6">
                    <p><strong>A Paz do Senhor Jesus Cristo!</strong></p>
                    <p className="indent-12">
                        É com grande alegria e satisfação no Espírito Santo que a <strong>{data.igreja.nome}</strong>, representada por seu Pastor Presidente <strong>{data.igreja.pastor}</strong>, vem, através desta, mui respeitosamente, convidar o(a) amado(a) Pastor(a) <strong>{config.pastor_convidado}</strong> e toda a igreja coirmã <strong>{config.igreja_convidada}</strong> para estarem adorando a Deus conosco.
                    </p>
                    <p className="indent-12">
                        O evento será realizado com a participação especial do(a) <strong>{config.conjunto}</strong> e terá como preletor/cantor o(a) <strong>{config.preletor}</strong>.
                    </p>
                    
                    <div className="bg-slate-50 border-l-4 border-slate-900 p-6 my-8 rounded">
                        <p className="mb-2"><strong>Data e Hora:</strong> {config.data_evento}</p>
                        <p><strong>Tema do Evento:</strong> <em>"{config.tema}"</em></p>
                    </div>

                    <p className="indent-12">
                        Certos de que Deus fará grandes maravilhas no nosso meio, contamos com vossa honrosa presença e participação. Que as ricas consolações do Espírito Santo repousem sobre todo este ministério.
                    </p>
                </div>

                <div className="mt-auto text-center pt-16 flex flex-col items-center avoid-break">
                    <p className="text-sm font-serif mb-12">{data.igreja.cidade}, {new Date().toLocaleDateString('pt-BR', {day:'numeric', month:'long', year:'numeric'})}</p>
                    <div className="border-b border-black w-80 mb-2"></div>
                    <p className="font-bold uppercase tracking-wider">{data.igreja.pastor}</p>
                    <p className="text-xs font-serif text-slate-500">Pastor Presidente - {data.igreja.nome}</p>
                </div>
            </PageContainer>
        );
    }

    // 7.1 - CARTA DE RECOMENDAÇÃO OU DESLIGAMENTO
    if (mode === 'rel_carta_desligamento_recomendacao') {
        const { config, membro } = data;
        const isRecomendacao = config.documento_tipo === 'recomendacao';
        const docTitle = isRecomendacao ? 'Carta de Recomendação Oficial' : 'Carta de Desligamento Ministerial';

        return (
            <PageContainer>
                <h1 className="text-2xl font-black uppercase tracking-[0.2em] text-center mb-10 text-slate-900 border-b-2 border-slate-900 pb-2">
                    {docTitle}
                </h1>
                
                <div className="px-8 font-serif text-lg text-justify text-slate-800 leading-loose space-y-6">
                    <p><strong>AOS SEUS DESTINATÁRIOS E OFICIAIS ECLESIÁSTICOS COIRMÃOS,</strong></p>
                    <p className="indent-12 whitespace-pre-wrap leading-relaxed">
                        {config.texto_carta}
                    </p>
                </div>

                <div className="mt-auto text-center pt-24 flex flex-col items-center avoid-break">
                    <p className="text-sm font-serif mb-14">
                        {data.igreja.cidade || 'CIDADE'}, {new Date().toLocaleDateString('pt-BR', {day:'numeric', month:'long', year:'numeric'})}
                    </p>
                    
                    <div className="flex justify-around w-full gap-12 px-10">
                        <div className="flex flex-col items-center flex-1">
                            <div className="border-b border-black w-full mb-2"></div>
                            <p className="font-bold text-sm uppercase tracking-wider">{data.igreja.pastor}</p>
                            <p className="text-xs font-serif text-slate-500">Pastor Presidente - {data.igreja.nome}</p>
                        </div>
                        <div className="flex flex-col items-center flex-1">
                            <div className="border-b border-black w-full mb-2"></div>
                            <p className="font-bold text-sm uppercase tracking-wider">{membro ? membro.nome : '[NOME DO MEMBRO / REQUERENTE]'}</p>
                            <p className="text-xs font-serif text-slate-500">Assinatura do Membro / Requerente</p>
                        </div>
                    </div>
                </div>
            </PageContainer>
        );
    }

    // 8 - MINISTÉRIOS (APRESENTAÇÃO)
    if (mode === 'rel_ministerios') {
        const { ministerios, membros } = data;
        return (
            <PageContainer title="Estrutura de Ministérios" subtitle="Lideranças e Componentes Departamentais">
                <div className="grid grid-cols-2 gap-6">
                    {ministerios.map(min => (
                        <div key={min.id} className="border-2 border-slate-800 rounded-xl overflow-hidden avoid-break">
                            <div className="bg-slate-800 text-white p-3 text-center">
                                <h3 className="font-black uppercase tracking-wider">{min.nome}</h3>
                            </div>
                            <div className="p-4 bg-slate-50 border-b border-slate-200">
                                <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest mb-1">Liderança Principal</p>
                                <p className="font-bold text-sm text-slate-800 uppercase">{membros.find(m=>m.id===min.lider1_id)?.nome || 'Não definido'}</p>
                            </div>
                            <div className="p-4">
                                <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest mb-2 border-b border-slate-200 pb-1">Equipe / Membros</p>
                                <ul className="space-y-1">
                                    {(min.membros||[]).map((mm, i) => (
                                        <li key={i} className="text-xs flex justify-between">
                                            <span className="font-bold text-slate-700">{membros.find(m=>m.id===mm.membro_id)?.nome}</span>
                                            <span className="text-slate-500 text-[10px] uppercase">{mm.funcao}</span>
                                        </li>
                                    ))}
                                    {(!min.membros || min.membros.length === 0) && <li className="text-xs italic text-slate-400">Sem membros vinculados.</li>}
                                </ul>
                            </div>
                        </div>
                    ))}
                </div>
            </PageContainer>
        );
    }

    // 9 - CORPO MINISTERIAL
    if (mode === 'rel_corpo_ministerial') {
        const { membros } = data;
        // Agrupar por cargo
        const order = ['Pastor', 'Evangelista', 'Missionário', 'Presbítero', 'Diácono', 'Auxiliar'];
        const grouped = {};
        order.forEach(c => grouped[c] = []);
        membros.forEach(m => { if(grouped[m.cargo]) grouped[m.cargo].push(m); });

        return (
            <PageContainer title="Relatório do Corpo Ministerial" subtitle="Obreiros Oficialmente Consagrados">
                        {order.map(cargo => {
                    if (grouped[cargo].length === 0) return null;
                    return (
                        <div key={cargo} className="mb-8 border border-slate-300 rounded-lg overflow-hidden avoid-break">
                            <h3 className="bg-slate-100 text-slate-900 p-3 font-black uppercase tracking-[0.2em] border-b border-slate-300">Cargo: {cargo}</h3>
                            <div className="p-0">
                                <table className="w-full text-xs border-collapse">
                                    <thead className="bg-slate-50 border-b border-slate-200">
                                        <tr><th className="p-3 text-left w-12 text-[10px] border-r border-slate-200">#</th><th className="p-3 text-left border-r border-slate-200">Nome do Obreiro</th><th className="p-3 text-left border-r border-slate-200">Telefone</th><th className="p-3 text-left">Consagração/Admissão</th></tr>
                                    </thead>
                                    <tbody className="bg-white">
                                        {grouped[cargo].map((m, i) => (
                                            <tr key={m.id} className="border-b border-slate-100 last:border-0 avoid-break">
                                                <td className="p-3 text-slate-400 font-bold border-r border-slate-200 text-center">{i+1}</td>
                                                <td className="p-3 font-bold text-slate-700 uppercase border-r border-slate-200">{m.nome}</td>
                                                <td className="p-3 border-r border-slate-200 font-medium">{m.telefone}</td>
                                                <td className="p-3 font-medium">{formatDateLocal(m.data_admissao) || formatDateLocal(m.data_batismo)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    );
                })}
            </PageContainer>
        );
    }

    // 10 - CONTADOR (Financeiro Detalhado p/ Contabilidade)
    if (mode === 'rel_contador') {
        const { financeiro, fornecedores, centro_custo, data_inicio, data_fim, congregacao_id } = data;
        
        let filtered = financeiro.filter(f => {
            const d = f.data_competencia || f.data_vencimento || f.data_pagamento;
            if (!d) return true;
            if (data_inicio && d < data_inicio) return false;
            if (data_fim && d > data_fim) return false;
            if (congregacao_id && congregacao_id !== 'todas') {
                if (congregacao_id === 'sede' && f.congregacao_id && f.congregacao_id !== 'sede') return false;
                if (congregacao_id !== 'sede' && f.congregacao_id !== congregacao_id) return false;
            }
            return true;
        });
        
        let titleSuffix = 'Período Completo';
        if (data_inicio || data_fim) {
             titleSuffix = `Período: ${formatDateLocal(data_inicio) || 'Início'} a ${formatDateLocal(data_fim) || 'Atual'}`;
        }
        
        // Só pegar pagos/recebidos reais (se for saída, status='pago')
        const realizadas = filtered.filter(f => f.tipo === 'entrada' || (f.tipo === 'saida' && f.status === 'pago'));
        realizadas.sort((a,b) => new Date(a.data_competencia || a.data_vencimento || 0).getTime() - new Date(b.data_competencia || b.data_vencimento || 0).getTime());

        let tIn = 0, tOut = 0;

        return (
            <PageContainer title="Relatório Contábil Consolidado" subtitle={titleSuffix}>
                <p className="text-xs font-bold bg-amber-100 text-amber-800 p-2 mb-4 border border-amber-300">
                    Atenção Auditoria/Contador: Este relatório lista apenas receitas efetivamente recebidas e despesas efetivamente pagas no período.
                </p>
                <table className="w-full text-[10px] border-collapse border border-slate-400">
                    <thead className="bg-slate-200">
                        <tr>
                            <th className="border border-slate-400 p-1 text-left uppercase">Data</th>
                            <th className="border border-slate-400 p-1 text-left uppercase">E/S</th>
                            <th className="border border-slate-400 p-1 text-left uppercase">Histórico / Descrição</th>
                            <th className="border border-slate-400 p-1 text-left uppercase">Forma Pagto</th>
                            <th className="border border-slate-400 p-1 text-left uppercase">CNPJ/Favorecido (C. Custo)</th>
                            <th className="border border-slate-400 p-1 text-right uppercase">Valor (R$)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {realizadas.map((r, i) => {
                            const val = parseFloat(r.valor) || 0;
                            if (r.tipo === 'entrada') tIn += val; else tOut += val;
                            const isEntrada = r.tipo === 'entrada';
                            let favorecido = '-';
                            if (!isEntrada && r.fornecedor_id) favorecido = fornecedores.find(x=>x.id===r.fornecedor_id)?.nome || r.fornecedor_id;
                            if (isEntrada && r.membro_nome) favorecido = `Membro: ${r.membro_nome}`;
                            let cc = '';
                            if (r.centro_custo_id) cc = ` (${centro_custo.find(x=>x.id===r.centro_custo_id)?.nome})`;

                            return (
                                <tr key={i} className="hover:bg-slate-50 avoid-break">
                                    <td className="border border-slate-300 p-1">{formatDateLocal(r.data_competencia || r.data_pagamento || r.data_vencimento)}</td>
                                    <td className="border border-slate-300 p-1 text-center font-bold">{isEntrada ? 'C' : 'D'}</td>
                                    <td className="border border-slate-300 p-1">{r.descricao}</td>
                                    <td className="border border-slate-300 p-1 uppercase">{r.forma_pagamento || 'CAIXA'}</td>
                                    <td className="border border-slate-300 p-1 truncate max-w-[150px]">{favorecido}{cc}</td>
                                    <td className="border border-slate-300 p-1 text-right font-mono font-bold">{val.toFixed(2)}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                <div className="mt-6 border-4 border-slate-800 p-4 w-72 ml-auto avoid-break">
                    <h4 className="font-black text-xs uppercase border-b-2 border-slate-800 pb-1 mb-2">Balanço do Período</h4>
                    <div className="flex justify-between text-xs mb-1 font-bold"><span className="text-slate-600">Total Receitas (C)</span><span className="font-mono">R$ {tIn.toFixed(2)}</span></div>
                    <div className="flex justify-between text-xs mb-1 font-bold"><span className="text-slate-600">Total Despesas (D)</span><span className="font-mono">R$ {tOut.toFixed(2)}</span></div>
                    <div className="flex justify-between text-sm mt-2 pt-2 border-t-2 border-slate-400 font-black"><span className="uppercase text-slate-900">Resultado Líquido</span><span className={`font-mono ${tIn-tOut>=0?'text-emerald-600':'text-rose-600'}`}>R$ {(tIn-tOut).toFixed(2)}</span></div>
                </div>
            </PageContainer>
        );
    }

    // 11 - ATA DE REUNIÃO
    if (mode === 'rel_ata_reuniao') {
        const { config } = data;
        const customHeaderAta = (
            <div className="text-center mb-8 pb-4 border-b-4 border-slate-900">
                <h1 className="font-serif text-3xl font-black uppercase text-slate-900">Ata de Reunião</h1>
                <h2 className="text-lg font-bold uppercase text-slate-800 tracking-widest">{data.igreja.nome}</h2>
                <p className="text-xs text-slate-600 font-medium">CNPJ: {data.igreja.cnpj} | {data.igreja.endereco} - {data.igreja.cidade}/{data.igreja.uf}</p>
            </div>
        );

        return (
            <PageContainer customHeader={customHeaderAta}>
                <div className="flex-1 font-serif text-lg text-justify text-slate-900 leading-loose">
                    <p className="indent-16 whitespace-pre-wrap">{config.texto_ata}</p>
                </div>

                <div className="mt-16 pt-8 pb-8 flex justify-between gap-10 px-10 avoid-break">
                    <div className="flex-1 text-center">
                        <div className="border-b border-black w-full mb-2"></div>
                        <p className="font-bold uppercase text-sm tracking-wider">{data.igreja.pastor}</p>
                        <p className="text-xs font-serif text-slate-600">Pastor Presidente / Moderador</p>
                    </div>
                    <div className="flex-1 text-center">
                        <div className="border-b border-black w-full mb-2"></div>
                        <p className="font-bold uppercase text-sm tracking-wider">{data.igreja.secretario1 || 'Secretário Oficial'}</p>
                        <p className="text-xs font-serif text-slate-600">1º Secretário(a)</p>
                    </div>
                </div>
            </PageContainer>
        );
    }

    // 12 - ANIVERSARIANTES
    if (mode === 'rel_aniversariantes') {
        const { membros, mes } = data;
        let filtrados = membros.filter(m => m.data_nascimento);
        
        if (mes) {
            filtrados = filtrados.filter(m => {
                const mStr = m.data_nascimento.split('-')[1];
                return parseInt(mStr) === parseInt(mes);
            });
        }

        filtrados.sort((a, b) => {
            const dayA = parseInt(a.data_nascimento.split('-')[2]);
            const dayB = parseInt(b.data_nascimento.split('-')[2]);
            return dayA - dayB;
        });

        const monthNames = ["", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        const subtitle = mes ? `Aniversariantes de ${monthNames[parseInt(mes)]}` : 'Todos os Aniversariantes do Ano';

        return (
            <PageContainer title="Relatório de Aniversariantes" subtitle={subtitle}>
                <Table headers={[{label:'Dia', align:'center'}, {label:'Nome'}, {label:'Cargo'}, {label:'Contato'}, {label:'Data Nasc.'}]}>
                    {filtrados.map((m, i) => (
                        <tr key={m.id} className="border-b hover:bg-slate-50 avoid-break border-slate-200">
                            <td className="p-2 font-black text-pink-600 text-center w-12 text-lg">{m.data_nascimento.split('-')[2]}</td>
                            <td className="p-2 font-bold text-slate-800">{m.nome}</td>
                            <td className="p-2 text-xs uppercase text-slate-600">{m.cargo}</td>
                            <td className="p-2 text-xs">{m.telefone}</td>
                            <td className="p-2 text-xs">{formatDateLocal(m.data_nascimento)}</td>
                        </tr>
                    ))}
                    {filtrados.length === 0 && <tr><td colSpan={5} className="p-4 text-center italic text-slate-500">Nenhum aniversariante encontrado neste período.</td></tr>}
                </Table>
            </PageContainer>
        );
    }

    // 13 - PLANEJAMENTO ANUAL
    if (mode === 'rel_planejamento_anual') {
        const orcamentos = data.orcamentos || [];
        const centro_custo = data.centro_custo || [];
        const financeiro = data.financeiro || [];
        const filtro_tipo = data.filtro_tipo || 'ano';
        const ano = data.ano || new Date().getFullYear();
        const mes = data.mes || '';
        const data_inicio = data.data_inicio || '';
        const data_fim = data.data_fim || '';

        let subtitle = "";
        let transactionFilter = (f: any) => true;

        if (filtro_tipo === 'ano') {
            subtitle = `Exercício Anual: ${ano}`;
            transactionFilter = (f: any) => {
                if (!f.data_competencia && !f.data_pagamento) return false;
                const d = f.data_competencia || f.data_pagamento;
                return d.startsWith(String(ano));
            };
        } else if (filtro_tipo === 'mes') {
            const monthNames = ["", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
            subtitle = `Referência Mensal: ${monthNames[parseInt(mes)]} de ${ano}`;
            transactionFilter = (f: any) => {
                if (!f.data_competencia && !f.data_pagamento) return false;
                const d = f.data_competencia || f.data_pagamento;
                const [y, mStr] = d.split('-');
                return y === String(ano) && parseInt(mStr) === parseInt(mes);
            };
        } else if (filtro_tipo === 'periodo') {
            subtitle = `Período Especial: ${data_inicio ? formatDateLocal(data_inicio) : 'Início'} até ${data_fim ? formatDateLocal(data_fim) : 'Fim'}`;
            transactionFilter = (f: any) => {
                const d = f.data_competencia || f.data_pagamento;
                if (!d) return false;
                if (data_inicio && d < data_inicio) return false;
                if (data_fim && d > data_fim) return false;
                return true;
            };
        }

        const processedCenters = centro_custo.map((cc: any) => {
            const budgetYearStr = String(ano);
            const budget = orcamentos.find((b: any) => b.ano === budgetYearStr && b.centro_custo_id === cc.id);
            
            const meta_receita = budget ? (parseFloat(budget.meta_receita) || 0) : 0;
            const teto_gastos = budget ? (parseFloat(budget.teto_gastos) || 0) : 0;

            const filteredTxs = financeiro.filter((f: any) => f.centro_custo_id === cc.id && transactionFilter(f));

            const entradasRealizadas = filteredTxs
                .filter((f: any) => f.tipo === 'entrada')
                .reduce((sum: number, f: any) => sum + (parseFloat(f.valor) || 0), 0);

            const saidasRealizadas = filteredTxs
                .filter((f: any) => f.tipo === 'saida' && f.status === 'pago')
                .reduce((sum: number, f: any) => sum + (parseFloat(f.valor) || 0), 0);

            return {
                ...cc,
                meta_receita,
                teto_gastos,
                entradasRealizadas,
                saidasRealizadas,
            };
        });

        const totalMeta = processedCenters.reduce((acc: number, cc: any) => acc + cc.meta_receita, 0);
        const totalTeto = processedCenters.reduce((acc: number, cc: any) => acc + cc.teto_gastos, 0);
        const totalEntradas = processedCenters.reduce((acc: number, cc: any) => acc + cc.entradasRealizadas, 0);
        const totalSaidas = processedCenters.reduce((acc: number, cc: any) => acc + cc.saidasRealizadas, 0);

        const saldoPrevisto = totalMeta - totalTeto;
        const saldoRealizado = totalEntradas - totalSaidas;

        return (
            <PageContainer title="Relatório de Planejamento Orçamentário" subtitle={subtitle}>
                <div className="grid grid-cols-3 gap-4 mb-6 avoid-break bg-slate-50 border border-slate-300 rounded-xl p-4">
                    <div>
                        <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Metas de Receitas (Anual)</p>
                        <p className="text-lg font-black text-emerald-700 mt-1">R$ {totalMeta.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                        <p className="text-[10px] text-slate-500 italic mt-0.5">Realizado no filtro: R$ {totalEntradas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Limites de Gastos (Anual)</p>
                        <p className="text-lg font-black text-rose-700 mt-1">R$ {totalTeto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                        <p className="text-[10px] text-slate-500 italic mt-0.5">Realizado no filtro: R$ {totalSaidas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Diferença de Balanço</p>
                        <p className={`text-lg font-black mt-1 ${saldoRealizado >= 0 ? 'text-indigo-700' : 'text-amber-700'}`}>
                            R$ {saldoRealizado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                        <p className="text-[10px] text-slate-500 italic mt-0.5">Previsto: R$ {saldoPrevisto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>
                </div>

                <h3 className="font-bold text-xs uppercase text-slate-700 mb-2 mt-4 tracking-wider">Detalhamento por Centro de Custos</h3>
                <Table headers={[
                    { label: 'Centro de Custo' },
                    { label: 'Meta Receita', align: 'right' },
                    { label: 'Receita Realizada', align: 'right' },
                    { label: 'Meta %', align: 'center' },
                    { label: 'Teto Gastos', align: 'right' },
                    { label: 'Despesa Realizada', align: 'right' },
                    { label: 'Uso %', align: 'center' }
                ]}>
                    {processedCenters.map((cc: any) => {
                        const metaPct = cc.meta_receita > 0 ? (cc.entradasRealizadas / cc.meta_receita) * 100 : 0;
                        const tetoPct = cc.teto_gastos > 0 ? (cc.saidasRealizadas / cc.teto_gastos) * 100 : 0;

                        return (
                            <tr key={cc.id} className="border-b hover:bg-slate-50 avoid-break text-[10px] border-slate-200">
                                <td className="p-2 font-bold text-slate-850">
                                    <div className="font-bold text-slate-800 text-xs">{cc.nome}</div>
                                    <div className="text-[9px] text-slate-400 font-medium">{cc.descricao || 'Sem descrição'}</div>
                                </td>
                                <td className="p-2 text-right text-slate-600 font-mono">
                                    R$ {cc.meta_receita.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </td>
                                <td className="p-2 text-right text-emerald-600 font-bold font-mono">
                                    R$ {cc.entradasRealizadas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </td>
                                <td className="p-2 text-center">
                                    <span className={`px-1.5 py-0.5 text-[8px] font-black rounded ${metaPct >= 100 ? 'bg-emerald-100 text-emerald-800' : metaPct > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'}`}>
                                        {metaPct.toFixed(1)}%
                                    </span>
                                </td>
                                <td className="p-2 text-right text-slate-600 font-mono">
                                    R$ {cc.teto_gastos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </td>
                                <td className="p-2 text-right text-rose-650 font-bold font-mono">
                                    R$ {cc.saidasRealizadas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </td>
                                <td className="p-2 text-center">
                                    <span className={`px-1.5 py-0.5 text-[8px] font-black rounded ${tetoPct > 100 ? 'bg-rose-100 text-rose-800' : tetoPct > 80 ? 'bg-amber-100 text-amber-800' : tetoPct > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                                        {tetoPct.toFixed(1)}%
                                    </span>
                                </td>
                            </tr>
                        );
                    })}
                    {processedCenters.length === 0 && (
                        <tr>
                            <td colSpan={7} className="p-4 text-center italic text-slate-500">Nenhum centro de custo cadastrado.</td>
                        </tr>
                    )}
                </Table>

                <div className="mt-6 border-t border-slate-300 pt-3 text-[10px] text-justify text-slate-500 leading-relaxed avoid-break">
                    <strong className="text-slate-700">Nota:</strong> Este relatório consolida as metas de receitas e os limites de teto de gastos configurados anualmente pela liderança da igreja frente a todas as transações de receitas e despesas registradas no livro-caixa dentro do filtro de abrangência selecionado. Margens superiores a 100% nas receitas são excelentes, enquanto usos acima de 100% do teto de gastos no setor financeiro exigem contingenciamento e revisão orçamentária imediata.
                </div>
            </PageContainer>
        );
    }

    // 14 - RELATÓRIO DINÂMICO CONSOLIDADO (CONSTRUTOR DE RELATÓRIOS)
    if (mode === 'rel_dinamico') {
        const { titulo, subtitulo, colunas, registros, totais, dataGeracao, usuarioNome, moduloNome } = data;
        return (
            <PageContainer title={titulo || "Relatório Consolidado Dinâmico"} subtitle={subtitulo || `Total: ${registros?.length || 0} Registros`}>
                <div className="mb-3 flex justify-between items-center text-[10px] text-slate-500 font-bold bg-slate-50 p-2 rounded border border-slate-200">
                    <span>Módulo Base: <strong className="uppercase text-indigo-700">{moduloNome || 'GIPP'}</strong></span>
                    <span>Emitido em: {dataGeracao || new Date().toLocaleString('pt-BR')} {usuarioNome ? `por ${usuarioNome}` : ''}</span>
                </div>
                <Table headers={(colunas || []).map((col: any) => ({ label: col.label, align: col.isNumeric ? 'right' : 'left' }))}>
                    {(registros || []).map((row: any, rowIndex: number) => (
                        <tr key={rowIndex} className="border-b avoid-break hover:bg-slate-50 border-slate-200">
                            {(colunas || []).map((col: any, colIndex: number) => {
                                const val = row[col.key];
                                const displayVal = col.isNumeric && typeof val === 'number'
                                    ? `R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                    : (val !== undefined && val !== null && val !== '' ? String(val) : '-');
                                return (
                                    <td key={colIndex} className={`p-2 text-xs border-r border-slate-200 ${col.isNumeric ? 'text-right font-mono font-bold text-slate-800' : ''}`}>
                                        {displayVal}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                    {(registros || []).length === 0 && (
                        <tr>
                            <td colSpan={(colunas || []).length || 1} className="p-4 text-center italic text-slate-500">
                                Nenhum registro encontrado com os filtros selecionados.
                            </td>
                        </tr>
                    )}
                </Table>

                {totais && Object.keys(totais).length > 0 && (
                    <div className="mt-4 p-3 bg-slate-100 border border-slate-300 rounded-lg avoid-break flex flex-wrap gap-4 items-center justify-between text-xs font-bold text-slate-800">
                        <span>RESUMO DOS VALORES SOMADOS:</span>
                        <div className="flex flex-wrap gap-3">
                            {Object.entries(totais).map(([key, value]: [string, any]) => (
                                <span key={key} className="bg-white px-3 py-1 rounded border border-slate-300 shadow-xs">
                                    {key}: <strong className="text-emerald-700 font-mono">R$ {Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </PageContainer>
        );
    }

    // --- CONTRA-CHEQUE CORPORATIVO DEPARTAMENTO PESSOAL ---
    if (mode === 'dp_contracheque') {
        const { slip, colaborador, igreja, mesReferenciaExtenso } = data;
        const totProventos = (slip.proventos || []).reduce((acc: number, item: any) => acc + item.valor, 0);
        const totDescontos = (slip.descontos || []).reduce((acc: number, item: any) => acc + item.valor, 0);
        const valorLiquido = slip.valor_liquido || 0;

        return (
            <div className="w-full bg-white print-block relative flex flex-col mx-auto p-6" style={{ minHeight: '148mm', boxSizing: 'border-box', ...selectedMargin }}>
                <div className="border-2 border-slate-800 p-4 rounded-lg space-y-4 bg-white text-slate-900">
                    
                    {/* Header */}
                    <div className="flex justify-between items-center border-b border-slate-400 pb-3">
                        <div>
                            <h2 className="text-sm font-black uppercase text-slate-800">{igreja?.nome || "IGREJA SEDE"}</h2>
                            <p className="text-[10px] text-slate-500 font-semibold">{igreja?.endereco || "Endereço não cadastrado"}</p>
                            <p className="text-[10px] text-slate-500 font-semibold">CNPJ: {igreja?.cnpj || "00.000.000/0001-00"}</p>
                        </div>
                        <div className="text-right border-l border-slate-300 pl-4">
                            <h1 className="text-xs font-black uppercase text-slate-705">Recibo de Pagamento</h1>
                            <p className="text-[10px] text-slate-500">Mês de Referência: <strong className="uppercase text-indigo-700">{mesReferenciaExtenso || slip.mes_referencia}</strong></p>
                            <p className="text-[9px] text-slate-400 font-bold uppercase mt-1">Status: {slip.status === 'pago' ? 'PAGO' : 'RASCUNHO'}</p>
                        </div>
                    </div>

                    {/* Employee Profile */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-[11px] bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                        <div className="md:col-span-2">
                          <span className="block text-[8px] text-slate-400 font-bold uppercase">Nome do Colaborador</span>
                          <strong className="text-slate-800">{colaborador?.nome}</strong>
                        </div>
                        <div>
                          <span className="block text-[8px] text-slate-400 font-bold uppercase">CPF / RG</span>
                          <span className="font-mono">{colaborador?.cpf || '-'} / {colaborador?.rg || '-'}</span>
                        </div>
                        <div>
                          <span className="block text-[8px] text-slate-400 font-bold uppercase">Função / Cargo</span>
                          <span>{colaborador?.cargo || '-'}</span>
                        </div>
                        <div>
                          <span className="block text-[8px] text-slate-400 font-bold uppercase">Tipo de Vínculo</span>
                          <span className="uppercase font-bold text-slate-600">{colaborador?.tipo === 'pastor' ? 'Prebenda Clerical' : colaborador?.tipo === 'funcionario' ? 'CLT' : colaborador?.tipo === 'prestador' ? 'Prestador' : 'Colaborador'}</span>
                        </div>
                        <div>
                          <span className="block text-[8px] text-slate-400 font-bold uppercase">Admissão</span>
                          <span>{colaborador?.admissao || '-'}</span>
                        </div>
                        <div className="md:col-span-3">
                          <span className="block text-[8px] text-slate-400 font-bold uppercase">Dados p/ Depósito Bancário / Transferência</span>
                          <span className="font-semibold text-slate-600">
                            {colaborador?.banco ? `Banco: ${colaborador.banco} Ag: ${colaborador.agencia || ''} C/C: ${colaborador.conta || ''}` : ''}
                            {colaborador?.pix ? ` | PIX: ${colaborador.pix}` : ''}
                            {!colaborador?.banco && !colaborador?.pix ? 'Dinheiro / Caixa Físico' : ''}
                          </span>
                        </div>
                    </div>

                    {/* Earnings and Deductions Table */}
                    <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                            <tr className="bg-slate-805 text-white font-bold uppercase text-[9px] tracking-wider">
                                <th className="p-2 border border-slate-700 w-12 text-center">Cód.</th>
                                <th className="p-2 border border-slate-700">Descrição dos Lançamentos</th>
                                <th className="p-2 border border-slate-700 text-center w-24">Referência</th>
                                <th className="p-2 border border-slate-700 text-right w-28">Proventos (+)</th>
                                <th className="p-2 border border-slate-700 text-right w-28">Descontos (-)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {/* Standard Salary base */}
                            {(slip.proventos || []).map((item: any, idx: number) => (
                                <tr key={`prov-${idx}`} className="border-b border-slate-200">
                                    <td className="p-2 border-r border-slate-200 text-center text-slate-400 font-mono">10{idx}</td>
                                    <td className="p-2 border-r border-slate-200 font-semibold">{item.descricao}</td>
                                    <td className="p-2 border-r border-slate-200 text-center">30 dias</td>
                                    <td className="p-2 border-r border-slate-200 text-right font-semibold text-slate-800">R$ {parseFloat(item.valor).toFixed(2)}</td>
                                    <td className="p-2 border-r border-slate-200 text-right text-slate-400">-</td>
                                </tr>
                            ))}

                            {(slip.descontos || []).map((item: any, idx: number) => (
                                <tr key={`desc-${idx}`} className="border-b border-slate-200">
                                    <td className="p-2 border-r border-slate-200 text-center text-slate-400 font-mono">20{idx}</td>
                                    <td className="p-2 border-r border-slate-200 font-semibold text-slate-650">{item.descricao}</td>
                                    <td className="p-2 border-r border-slate-200 text-center">{colaborador?.tipo === 'pastor' ? 'Clero' : 'CLT'}</td>
                                    <td className="p-2 border-r border-slate-200 text-right text-slate-400">-</td>
                                    <td className="p-2 border-r border-slate-200 text-right font-semibold text-rose-650">R$ {parseFloat(item.valor).toFixed(2)}</td>
                                </tr>
                            ))}

                            {/* Spacing rows to fill height */}
                            {Array.from({ length: Math.max(1, 6 - ((slip.proventos || []).length + (slip.descontos || []).length)) }).map((_, i) => (
                                <tr key={`empty-${i}`} className="border-b border-slate-100 h-6">
                                    <td className="p-2 border-r border-slate-200"></td>
                                    <td className="p-2 border-r border-slate-200"></td>
                                    <td className="p-2 border-r border-slate-200"></td>
                                    <td className="p-2 border-r border-slate-200"></td>
                                    <td className="p-2 border-r border-slate-200"></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {/* Summaries */}
                    <div className="grid grid-cols-3 gap-0 border border-slate-400 text-[11px]">
                        <div className="p-2 border-r border-slate-400 text-right">
                            <span className="block text-[8px] text-slate-400 font-bold uppercase text-left">Total de Proventos</span>
                            <strong className="text-slate-850 text-xs">R$ {totProventos.toFixed(2)}</strong>
                        </div>
                        <div className="p-2 border-r border-slate-400 text-right">
                            <span className="block text-[8px] text-slate-400 font-bold uppercase text-left">Total de Descontos</span>
                            <strong className="text-rose-600 text-xs">R$ {totDescontos.toFixed(2)}</strong>
                        </div>
                        <div className="p-2 text-right bg-slate-50">
                            <span className="block text-[8px] text-slate-500 font-black uppercase text-left">Valor Líquido</span>
                            <strong className="text-slate-900 text-sm">R$ {valorLiquido.toFixed(2)}</strong>
                        </div>
                    </div>

                    {/* Footer Declarations */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-dotted border-slate-400 text-[10px]">
                        <div className="space-y-4">
                            <p className="text-justify text-slate-500 leading-relaxed font-semibold">
                                Declaro ter recebido de <strong className="text-slate-800">{igreja?.nome || 'IGREJA DE DEUS'}</strong> a importância líquida discriminada neste recibo de pagamento administrativo, para a qual dou plena e irrevogável quitação.
                            </p>
                            <div className="border-b border-slate-400 w-full pt-4"></div>
                            <p className="text-center font-bold text-slate-600 uppercase tracking-widest text-[8px]">Assinatura do Colaborador / Cooperador</p>
                        </div>
                        <div className="text-right flex flex-col justify-end space-y-4 pr-4">
                            <div>
                                <p className="font-bold text-slate-700">Data de Pagamento: <span className="font-mono">{slip.data_pagamento ? new Date(slip.data_pagamento + 'T12:00:00').toLocaleDateString('pt-BR') : '-'}</span></p>
                                <p className="text-slate-400 italic text-[9px] mt-0.5">Gerado via Módulo Eclesiástico DP / Contábil</p>
                            </div>
                            <div className="border-b border-slate-400 w-11/12 ml-auto pt-4"></div>
                            <p className="text-center font-bold text-slate-600 uppercase tracking-widest text-[8px]">Assinatura do Responsável (Tesouraria)</p>
                        </div>
                    </div>

                </div>
            </div>
        );
    }

    // --- LOTE DE CONTRA-CHEQUES DEPARTAMENTO PESSOAL ---
    if (mode === 'dp_contracheque_lote') {
        const { slips, colaboradores, igreja, mesReferenciaExtenso } = data;

        return (
            <div className="w-full bg-white relative flex flex-col mx-auto space-y-8 print:space-y-0 text-slate-1000">
                {(slips || []).map((slip: any) => {
                    const colaborador = colaboradores.find((c: any) => c.id === slip.colaborador_id);
                    if (!colaborador) return null;

                    const totProventos = (slip.proventos || []).reduce((acc: number, item: any) => acc + item.valor, 0);
                    const totDescontos = (slip.descontos || []).reduce((acc: number, item: any) => acc + item.valor, 0);
                    const valorLiquido = slip.valor_liquido || 0;

                    return (
                        <div 
                            key={slip.id} 
                            className="bg-white p-6 relative flex flex-col mx-auto border-b border-dashed border-slate-300 pb-12 print:border-b-0 print:pb-0 break-after-page page-break-after-always" 
                            style={{ minHeight: '148mm', boxSizing: 'border-box', ...selectedMargin }}
                        >
                            <div className="border-2 border-slate-800 p-4 rounded-lg space-y-4 bg-white text-slate-900">
                                
                                {/* Header */}
                                <div className="flex justify-between items-center border-b border-slate-400 pb-3">
                                    <div>
                                        <h2 className="text-sm font-black uppercase text-slate-800">{igreja?.nome || "IGREJA SEDE"}</h2>
                                        <p className="text-[10px] text-slate-500 font-semibold">{igreja?.endereco || "Endereço não cadastrado"}</p>
                                        <p className="text-[10px] text-slate-500 font-semibold">CNPJ: {igreja?.cnpj || "00.000.000/0001-00"}</p>
                                    </div>
                                    <div className="text-right border-l border-slate-300 pl-4">
                                        <h1 className="text-xs font-black uppercase text-slate-705">Recibo de Pagamento</h1>
                                        <p className="text-[10px] text-slate-500">Mês de Referência: <strong className="uppercase text-indigo-700">{mesReferenciaExtenso || slip.mes_referencia}</strong></p>
                                        <p className="text-[9px] text-slate-400 font-bold uppercase mt-1">Status: {slip.status === 'pago' ? 'PAGO' : 'RASCUNHO'}</p>
                                    </div>
                                </div>

                                {/* Employee Profile */}
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-[11px] bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                                    <div className="md:col-span-2">
                                      <span className="block text-[8px] text-slate-400 font-bold uppercase">Nome do Colaborador</span>
                                      <strong className="text-slate-800">{colaborador?.nome}</strong>
                                    </div>
                                    <div>
                                      <span className="block text-[8px] text-slate-400 font-bold uppercase">CPF / RG</span>
                                      <span className="font-mono">{colaborador?.cpf || '-'} / {colaborador?.rg || '-'}</span>
                                    </div>
                                    <div>
                                      <span className="block text-[8px] text-slate-400 font-bold uppercase">Função / Cargo</span>
                                      <span>{colaborador?.cargo || '-'}</span>
                                    </div>
                                    <div>
                                      <span className="block text-[8px] text-slate-400 font-bold uppercase">Tipo de Vínculo</span>
                                      <span className="uppercase font-bold text-slate-600">{colaborador?.tipo === 'pastor' ? 'Prebenda Clerical' : colaborador?.tipo === 'funcionario' ? 'CLT' : colaborador?.tipo === 'prestador' ? 'Prestador' : 'Colaborador'}</span>
                                    </div>
                                    <div>
                                      <span className="block text-[8px] text-slate-400 font-bold uppercase">Admissão</span>
                                      <span>{colaborador?.admissao || '-'}</span>
                                    </div>
                                    <div className="md:col-span-3">
                                      <span className="block text-[8px] text-slate-400 font-bold uppercase">Dados p/ Depósito Bancário / Transferência</span>
                                      <span className="font-semibold text-slate-600">
                                        {colaborador?.banco ? `Banco: ${colaborador.banco} Ag: ${colaborador.agencia || ''} C/C: ${colaborador.conta || ''}` : ''}
                                        {colaborador?.pix ? ` | PIX: ${colaborador.pix}` : ''}
                                        {!colaborador?.banco && !colaborador?.pix ? 'Dinheiro / Caixa Físico' : ''}
                                      </span>
                                    </div>
                                </div>

                                {/* Earnings and Deductions Table */}
                                <table className="w-full text-left border-collapse text-[11px]">
                                    <thead>
                                        <tr className="bg-slate-805 text-white font-bold uppercase text-[9px] tracking-wider">
                                            <th className="p-2 border border-slate-700 w-12 text-center">Cód.</th>
                                            <th className="p-2 border border-slate-700">Descrição dos Lançamentos</th>
                                            <th className="p-2 border border-slate-700 text-center w-24">Referência</th>
                                            <th className="p-2 border border-slate-700 text-right w-28">Proventos (+)</th>
                                            <th className="p-2 border border-slate-700 text-right w-28">Descontos (-)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(slip.proventos || []).map((item: any, idx: number) => (
                                            <tr key={`prov-${idx}`} className="border-b border-slate-200">
                                                <td className="p-2 border-r border-slate-200 text-center text-slate-400 font-mono">10{idx}</td>
                                                <td className="p-2 border-r border-slate-200 font-semibold">{item.descricao}</td>
                                                <td className="p-2 border-r border-slate-200 text-center">30 dias</td>
                                                <td className="p-2 border-r border-slate-200 text-right font-semibold text-slate-800">R$ {parseFloat(item.valor).toFixed(2)}</td>
                                                <td className="p-2 border-r border-slate-200 text-right text-slate-400">-</td>
                                            </tr>
                                        ))}

                                        {(slip.descontos || []).map((item: any, idx: number) => (
                                            <tr key={`desc-${idx}`} className="border-b border-slate-200">
                                                <td className="p-2 border-r border-slate-200 text-center text-slate-400 font-mono">20{idx}</td>
                                                <td className="p-2 border-r border-slate-200 font-semibold text-slate-650">{item.descricao}</td>
                                                <td className="p-2 border-r border-slate-200 text-center">{colaborador?.tipo === 'pastor' ? 'Clero' : 'CLT'}</td>
                                                <td className="p-2 border-r border-slate-200 text-right text-slate-400">-</td>
                                                <td className="p-2 border-r border-slate-200 text-right font-semibold text-rose-650">R$ {parseFloat(item.valor).toFixed(2)}</td>
                                            </tr>
                                        ))}

                                        {Array.from({ length: Math.max(1, 6 - ((slip.proventos || []).length + (slip.descontos || []).length)) }).map((_, i) => (
                                            <tr key={`empty-${i}`} className="border-b border-slate-100 h-6">
                                                <td className="p-2 border-r border-slate-200"></td>
                                                <td className="p-2 border-r border-slate-200"></td>
                                                <td className="p-2 border-r border-slate-200"></td>
                                                <td className="p-2 border-r border-slate-200"></td>
                                                <td className="p-2 border-r border-slate-200"></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                {/* Summaries */}
                                <div className="grid grid-cols-3 gap-0 border border-slate-400 text-[11px]">
                                    <div className="p-2 border-r border-slate-400 text-right">
                                        <span className="block text-[8px] text-slate-400 font-bold uppercase text-left">Total de Proventos</span>
                                        <strong className="text-slate-850 text-xs">R$ {totProventos.toFixed(2)}</strong>
                                    </div>
                                    <div className="p-2 border-r border-slate-400 text-right">
                                        <span className="block text-[8px] text-slate-400 font-bold uppercase text-left">Total de Descontos</span>
                                        <strong className="text-rose-600 text-xs">R$ {totDescontos.toFixed(2)}</strong>
                                    </div>
                                    <div className="p-2 text-right bg-slate-50">
                                        <span className="block text-[8px] text-slate-500 font-black uppercase text-left">Valor Líquido</span>
                                        <strong className="text-slate-900 text-sm">R$ {valorLiquido.toFixed(2)}</strong>
                                    </div>
                                </div>

                                {/* Footer Declarations */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-dotted border-slate-400 text-[10px]">
                                    <div className="space-y-4">
                                        <p className="text-justify text-slate-500 leading-relaxed font-semibold">
                                            Declaro ter recebido de <strong className="text-slate-800">{igreja?.nome || 'IGREJA DE DEUS'}</strong> a importância líquida discriminada neste recibo de pagamento administrativo, para a qual dou plena e irrevogável quitação.
                                        </p>
                                        <div className="border-b border-slate-400 w-full pt-4"></div>
                                        <p className="text-center font-bold text-slate-600 uppercase tracking-widest text-[8px]">Assinatura do Colaborador / Cooperador</p>
                                    </div>
                                    <div className="text-right flex flex-col justify-end space-y-4 pr-4">
                                        <div>
                                            <p className="font-bold text-slate-700">Data de Pagamento: <span className="font-mono">{slip.data_pagamento ? new Date(slip.data_pagamento + 'T12:00:00').toLocaleDateString('pt-BR') : '-'}</span></p>
                                            <p className="text-slate-400 italic text-[9px] mt-0.5">Gerado via Módulo Eclesiástico DP / Automação de Lote</p>
                                        </div>
                                        <div className="border-b border-slate-400 w-11/12 ml-auto pt-4"></div>
                                        <p className="text-center font-bold text-slate-600 uppercase tracking-widest text-[8px]">Assinatura do Responsável (Tesouraria)</p>
                                    </div>
                                </div>

                            </div>
                        </div>
                    );
                })}
            </div>
        );
    }

    // --- RELATÓRIOS DO DEPARTAMENTO PESSOAL ---
    if (mode === 'dp_funcionarios_lista') {
        const { reportType, colaboradores, foiValores, selectedMonth, igreja, congregacoes, reportParams, folhas } = data;
        const parts = selectedMonth?.split('-');
        const dateObj = parts ? new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 15) : new Date();
        const labelMês = dateObj.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).toUpperCase();

        return (
            <div className="w-full bg-white print-block relative flex flex-col mx-auto p-12 font-sans" style={{ minHeight: '297mm', boxSizing: 'border-box', ...selectedMargin }}>
                
                {/* Header */}
                <div className="flex justify-between items-center border-b-2 border-slate-800 pb-4 mb-6">
                    <div>
                        <h1 className="text-lg font-black uppercase text-slate-900">{igreja?.nome || "Igreja Sede Geral"}</h1>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Contramedida de Controle de Departamento Pessoal / Contabilidade</p>
                        <p className="text-[10px] text-slate-400 font-semibold">Filtro Referência: <strong className="text-indigo-600">{labelMês}</strong></p>
                    </div>
                    <div className="text-right">
                        <span className="text-[10px] bg-slate-950 text-white font-black px-2.5 py-0.5 rounded uppercase tracking-wider block">Relatório Oficial</span>
                        <span className="text-[9px] text-slate-400 font-semibold block mt-1">Impresso em: {new Date().toLocaleDateString('pt-BR')}</span>
                    </div>
                </div>

                {/* Report Type 1: colaboradores_lista */}
                {reportType === 'colaboradores_lista' && (
                    <div className="space-y-4">
                        <h2 className="text-xs font-black text-slate-700 uppercase tracking-widest border-b border-slate-200 pb-2">Relação Geral de Funcionários e Auxiliares Ativos ({colaboradores.length})</h2>
                        
                        <table className="w-full text-left border-collapse text-[11px] border border-slate-300">
                            <thead>
                                <tr className="bg-slate-800 text-white uppercase text-[8px] font-bold">
                                    <th className="p-2 border border-slate-300">Colaborador</th>
                                    <th className="p-2 border border-slate-300">CPF</th>
                                    <th className="p-2 border border-slate-300">Vínculo</th>
                                    <th className="p-2 border border-slate-300">Cargo Administrativo</th>
                                    <th className="p-2 border border-slate-300">Admissão</th>
                                    <th className="p-2 border border-slate-300 text-right">Salário Base (R$)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {colaboradores.map((c: any) => (
                                    <tr key={c.id} className="border-b border-slate-200 hover:bg-slate-50">
                                        <td className="p-2 border-r border-slate-200 font-bold text-slate-800">{c.nome}</td>
                                        <td className="p-2 border-r border-slate-200 font-mono text-slate-650">{c.cpf || 'Não informado'}</td>
                                        <td className="p-2 border-r border-slate-200 uppercase font-semibold text-slate-500">
                                            {c.tipo === 'pastor' ? 'Prebenda' : c.tipo === 'funcionario' ? 'CLT' : c.tipo === 'prestador' ? 'Prestador' : 'Colaborador'}
                                        </td>
                                        <td className="p-2 border-r border-slate-200">{c.cargo || 'Membro do Time'}</td>
                                        <td className="p-2 border-r border-slate-200">{c.admissao ? new Date(c.admissao + 'T12:00:00').toLocaleDateString('pt-BR') : '-'}</td>
                                        <td className="p-2 text-right font-mono font-bold text-slate-700">R$ {parseFloat(c.salario_base || 0).toFixed(2)}</td>
                                    </tr>
                                ))}
                                <tr className="bg-slate-50 font-black text-slate-900 border-t border-slate-400">
                                    <td colSpan={5} className="p-2 text-right uppercase text-[9px] tracking-wider">Totalização Geral das Folhas Contratuais Ativas:</td>
                                    <td className="p-2 text-right font-mono text-xs">
                                        R$ {colaboradores.reduce((acc: number, cur: any) => acc + (parseFloat(cur.salario_base) || 0), 0).toFixed(2)}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Report Type 2: prebendas_clero */}
                {reportType === 'prebendas_clero' && (
                    <div className="space-y-4">
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Declaração de Sustento Religioso Pastoral (Regulamentação Federal)</h3>
                            <p className="text-[10px] text-slate-500 leading-relaxed mt-1">
                                As importâncias pagas aos ministros de confissão religiosa, membros de congregação, de ordem religiosa na forma de Prebenda, Côngrua ou Sustento eclesiástico são desprovidas de vínculo empregatício trabalhista sob a Lei Federal nº 8.212/91, desde que pagas para subsistência e atividades sacerdotais exclusivas. Este relatório consolida e certifica referidas prebendas.
                            </p>
                        </div>

                        <h2 className="text-xs font-black text-slate-700 uppercase tracking-widest border-b border-slate-200 pb-2 mt-4">Relação de Líderes Religiosos e Pastores (Subsistência Ministerial)</h2>
                        
                        <table className="w-full text-left border-collapse text-[11px] border border-slate-350">
                            <thead>
                                <tr className="bg-slate-900 text-white uppercase text-[8px] font-bold">
                                    <th className="p-2 border border-slate-350">Pastor / Líder Clérigo</th>
                                    <th className="p-2 border border-slate-350">CPF Ministro</th>
                                    <th className="p-2 border border-slate-350">Cargo de Ordenação e Congregação</th>
                                    <th className="p-2 border border-slate-350">Chave PIX / Depósito</th>
                                    <th className="p-2 border border-slate-350 text-right">Subsídio Prebenda (R$)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {colaboradores.filter((c: any) => c.tipo === 'pastor').map((c: any) => (
                                    <tr key={c.id} className="border-b border-slate-200 hover:bg-slate-50">
                                        <td className="p-2 border-r border-slate-200 font-black text-slate-800">{c.nome}</td>
                                        <td className="p-2 border-r border-slate-200 font-mono text-slate-600">{c.cpf || 'Não Informado'}</td>
                                        <td className="p-2 border-r border-slate-200">
                                            {c.cargo || 'Pastor Sacerdote'} - <span className="text-[10px] font-bold text-slate-400">{c.congregacao_id === 'sede' ? 'SEDE GENERAL' : 'CONGREGAÇÃO'}</span>
                                        </td>
                                        <td className="p-2 border-r border-slate-200 font-mono text-[10px] text-slate-500">{c.pix || 'Transferência no caixa'}</td>
                                        <td className="p-2 text-right font-mono font-black text-slate-800">R$ {parseFloat(c.salario_base || 0).toFixed(2)}</td>
                                    </tr>
                                ))}
                                <tr className="bg-slate-100 font-black text-slate-900 border-t border-slate-400">
                                    <td colSpan={4} className="p-2 text-right uppercase text-[8px] tracking-wider">Total de Subsídios Clericais e Prebendas Registradas:</td>
                                    <td className="p-2 text-right font-mono text-sm text-indigo-700">
                                        R$ {colaboradores.filter((c: any) => c.tipo === 'pastor').reduce((acc: number, cur: any) => acc + (parseFloat(cur.salario_base) || 0), 0).toFixed(2)}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Report Type 3: consolidado_congregacao */}
                {reportType === 'consolidado_congregacao' && (
                    <div className="space-y-4">
                        <h2 className="text-xs font-black text-slate-700 uppercase tracking-widest border-b border-slate-200 pb-2">Totalização Consolidada de Salários e Impostos Estimados por Filial</h2>
                        
                        <table className="w-full text-left border-collapse text-[11px] border border-slate-350">
                            <thead>
                                <tr className="bg-slate-800 text-white uppercase text-[8px] font-bold">
                                    <th className="p-2 border border-slate-350">Filial / Congregação</th>
                                    <th className="p-2 border border-slate-350 text-center w-36">Quantidade de Colaboradores</th>
                                    <th className="p-2 border border-slate-350 text-right w-44">Total Desembolsado Base (R$)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {['sede', ...congregacoes.map((cg: any) => cg.id)].map((cId: string) => {
                                    const congregacaoNome = cId === 'sede' ? 'SEDE GERAL' : (congregacoes.find((x: any) => x.id === cId)?.nome || '').toUpperCase();
                                    const listStaff = colaboradores.filter((c: any) => (c.congregacao_id || 'sede') === cId && c.status === 'ativo' && !c.deleted);
                                    if (listStaff.length === 0) return null;

                                    const sumBase = listStaff.reduce((acc: number, cur: any) => acc + (parseFloat(cur.salario_base) || 0), 0);

                                    return (
                                        <tr key={cId} className="border-b border-slate-200">
                                            <td className="p-2 border-r border-slate-200 font-bold text-slate-800">{congregacaoNome}</td>
                                            <td className="p-2 border-r border-slate-200 text-center font-mono font-bold text-slate-600">{listStaff.length} colaboradores ativos</td>
                                            <td className="p-2 text-right font-mono font-bold text-slate-700">R$ {sumBase.toFixed(2)}</td>
                                        </tr>
                                    );
                                })}
                                <tr className="bg-slate-100 font-black text-slate-900 border-t border-slate-400">
                                    <td colSpan={2} className="p-2 text-right uppercase text-[8px] tracking-wider">Desembolso Geral da Organização Religiosa Sede + Filiais:</td>
                                    <td className="p-2 text-right font-mono text-sm">
                                        R$ {colaboradores.filter((c: any) => c.status === 'ativo' && !c.deleted).reduce((acc: number, cur: any) => acc + (parseFloat(cur.salario_base) || 0), 0).toFixed(2)}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Report Type 4: folha_analitica */}
                {reportType === 'folha_analitica' && (
                    <div className="space-y-4">
                        <h2 className="text-xs font-black text-slate-700 uppercase tracking-widest border-b border-slate-250 pb-2 flex justify-between items-center">
                            <span>Demonstrativo Contábil • Folha Analítica Consolidada de Pessoal</span>
                            <span className="text-[9px] font-bold text-slate-400 normal-case">Versão 14.0.0 Ultimate Platinum v19</span>
                        </h2>
                        
                        {/* Parameters summary description */}
                        <div className="bg-slate-50 border border-slate-205 p-3 rounded text-[10px] text-slate-600 flex justify-between items-center gap-4">
                            <div>
                                <span className="font-bold text-slate-500 uppercase text-[9px]">Período de Fechamento do Lote:</span>{' '}
                                <span className="uppercase font-black text-indigo-800 tracking-wider">
                                    {reportParams?.tipo === 'mensal' && `Mês de Referência (${reportParams?.mes}/${reportParams?.ano})`}
                                    {reportParams?.tipo === 'trimestral' && `Trimestral (${reportParams?.trimestre}º Trimestre de ${reportParams?.ano})`}
                                    {reportParams?.tipo === 'anual' && `Balanço Anual Eclesiástico (${reportParams?.ano})`}
                                    {reportParams?.tipo === 'periodo' && `Lote Personalizado (Ref. ${reportParams?.inicio} Até ${reportParams?.fim})`}
                                </span>
                            </div>
                            <div className="text-right">
                                <span className="font-bold text-slate-500 text-[9px] uppercase">Guias Listadas:</span>{' '}
                                <span className="font-mono font-black text-slate-800 text-xs bg-slate-200 px-1.5 py-0.5 rounded">{folhas?.length || 0}</span>
                            </div>
                        </div>

                        {folhas && folhas.length > 0 ? (
                            <table className="w-full text-left border-collapse text-[10px] border border-slate-300">
                                <thead>
                                    <tr className="bg-slate-900 text-white uppercase text-[8px] font-black tracking-wider">
                                        <th className="p-2 border border-slate-300">Membro Colaborador / Vínculo</th>
                                        <th className="p-2 border border-slate-300 text-center w-16">Ref.</th>
                                        <th className="p-2 border border-slate-300 text-right">Salário Base (R$)</th>
                                        <th className="p-2 border border-slate-300 text-right">Vantagens/Prov (R$)</th>
                                        <th className="p-2 border border-slate-300 text-right">INSS (R$)</th>
                                        <th className="p-2 border border-slate-300 text-right">IRRF/IPRF (R$)</th>
                                        <th className="p-2 border border-slate-300 text-right">Outros Desc. (R$)</th>
                                        <th className="p-2 border border-slate-300 text-right bg-slate-850">Líquido Recebido (R$)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {folhas.map((slip: any) => {
                                        const base = parseFloat(slip.salario_base || 0) || 0;
                                        const totProventos = (slip.proventos || []).reduce((acc: number, p: any) => acc + (parseFloat(p.valor) || 0), 0);
                                        
                                        const inss = (slip.descontos || []).find((d: any) => d.descricao?.includes('INSS'));
                                        const inssVal = inss ? (parseFloat(inss.valor) || 0) : 0;
                                        
                                        const irrf = (slip.descontos || []).find((d: any) => d.descricao?.includes('IRRF') || d.descricao?.includes('IRPF'));
                                        const irrfVal = irrf ? (parseFloat(irrf.valor) || 0) : 0;
                                        
                                        const totDescontos = (slip.descontos || []).reduce((acc: number, d: any) => acc + (parseFloat(d.valor) || 0), 0);
                                        const outrosDescVal = Math.max(0, totDescontos - inssVal - irrfVal);
                                        const liquido = parseFloat(slip.valor_liquido || 0) || 0;

                                        return (
                                            <tr key={slip.id} className="border-b border-slate-200 hover:bg-slate-50 font-medium">
                                                <td className="p-2 border-r border-slate-200">
                                                    <div className="font-black text-slate-850 text-[10px]">{slip.colaborador_nome}</div>
                                                    <div className="text-[7.5px] text-indigo-600 uppercase font-black tracking-widest">{slip.colaborador_tipo === 'pastor' ? 'Prebenda Eclesiástica' : 'Regime CLT'} • {slip.colaborador_cargo || 'Vínculo'}</div>
                                                </td>
                                                <td className="p-2 border-r border-slate-200 text-center font-mono font-bold text-slate-600">{slip.mes_referencia}</td>
                                                <td className="p-2 border-r border-slate-200 text-right font-mono text-slate-700">R$ {base.toFixed(2)}</td>
                                                <td className="p-2 border-r border-slate-200 text-right font-mono text-emerald-800">R$ {totProventos.toFixed(2)}</td>
                                                <td className="p-2 border-r border-slate-200 text-right font-mono text-rose-800">R$ {inssVal.toFixed(2)}</td>
                                                <td className="p-2 border-r border-slate-200 text-right font-mono text-rose-800">R$ {irrfVal.toFixed(2)}</td>
                                                <td className="p-2 border-r border-slate-200 text-right font-mono text-rose-600">R$ {outrosDescVal.toFixed(2)}</td>
                                                <td className="p-2 text-right font-mono font-black text-slate-900 bg-slate-50/50">R$ {liquido.toFixed(2)}</td>
                                            </tr>
                                        );
                                    })}
                                    
                                    {/* Consolidated grand totals inside physical sheet */}
                                    <tr className="bg-slate-100 font-extrabold text-[10px] text-slate-900 border-t-2 border-slate-400">
                                        <td colSpan={2} className="p-2 px-3 text-right uppercase tracking-wider text-[8px] font-black">Totais Consolidados do Exercício:</td>
                                        <td className="p-2 text-right font-mono">
                                            R$ {folhas.reduce((acc: number, f: any) => acc + (parseFloat(f.salario_base || 0) || 0), 0).toFixed(2)}
                                        </td>
                                        <td className="p-2 text-right font-mono text-emerald-800">
                                            R$ {folhas.reduce((acc: number, f: any) => {
                                                const prov = (f.proventos || []).reduce((pAcc: number, p: any) => pAcc + (parseFloat(p.valor) || 0), 0);
                                                return acc + prov;
                                            }, 0).toFixed(2)}
                                        </td>
                                        <td className="p-2 text-right font-mono text-rose-800">
                                            R$ {folhas.reduce((acc: number, f: any) => {
                                                const inss = (f.descontos || []).find((d: any) => d.descricao?.includes('INSS'));
                                                return acc + (inss ? (parseFloat(inss.valor) || 0) : 0);
                                            }, 0).toFixed(2)}
                                        </td>
                                        <td className="p-2 text-right font-mono text-rose-800">
                                            R$ {folhas.reduce((acc: number, f: any) => {
                                                const irrf = (f.descontos || []).find((d: any) => d.descricao?.includes('IRRF') || d.descricao?.includes('IRPF'));
                                                return acc + (irrf ? (parseFloat(irrf.valor) || 0) : 0);
                                            }, 0).toFixed(2)}
                                        </td>
                                        <td className="p-2 text-right font-mono text-rose-700">
                                            R$ {folhas.reduce((acc: number, f: any) => {
                                                const totalD = (f.descontos || []).reduce((dAcc: number, d: any) => dAcc + (parseFloat(d.valor) || 0), 0);
                                                const inss = (f.descontos || []).find((d: any) => d.descricao?.includes('INSS'));
                                                const inssVal = inss ? (parseFloat(inss.valor) || 0) : 0;
                                                const irrf = (f.descontos || []).find((d: any) => d.descricao?.includes('IRRF') || d.descricao?.includes('IRPF'));
                                                const irrfVal = irrf ? (parseFloat(irrf.valor) || 0) : 0;
                                                return acc + Math.max(0, totalD - inssVal - irrfVal);
                                            }, 0).toFixed(2)}
                                        </td>
                                        <td className="p-2 text-right font-mono font-black text-xs text-indigo-900 bg-slate-200">
                                            R$ {folhas.reduce((acc: number, f: any) => acc + (parseFloat(f.valor_liquido || 0) || 0), 0).toFixed(2)}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        ) : (
                            <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl leading-relaxed">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nenhuma folha de pagamento localizada no lote.</p>
                                <p className="text-[9px] text-slate-400 mt-1">Gere contra-cheques para os colaboradores ativos e repita o procedimento de conferência.</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Footer Signature slots */}
                <div className="mt-16 pt-8 border-t border-slate-300 grid grid-cols-2 gap-12 text-[10px] avoid-break">
                    <div className="text-center">
                        <div className="border-b border-slate-400 w-3/4 mx-auto pt-6"></div>
                        <p className="font-bold text-slate-800 uppercase tracking-widest text-[8px] mt-2">Tesoureiro / Contador Geral</p>
                        <p className="text-slate-400">Conselho Administrativo Responsável</p>
                    </div>
                    <div className="text-center">
                        <div className="border-b border-slate-400 w-3/4 mx-auto pt-6"></div>
                        <p className="font-bold text-slate-800 uppercase tracking-widest text-[8px] mt-2">Pastor Presidente</p>
                        <p className="text-slate-400">Assinatura Clérigo Homologação</p>
                    </div>
                </div>

            </div>
        );
    }

    // --- TERMO DE ADESÃO AO SERVIÇO VOLUNTÁRIO (LEI Nº 9.608/1998) ---
    if (mode === 'dp_termo_voluntariado') {
        const { colaborador, igreja } = data;
        const hojeExtenso = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

        return (
            <div className="w-full bg-white print-block relative flex flex-col mx-auto p-12 font-serif text-slate-900 leading-relaxed text-sm" style={{ minHeight: '297mm', boxSizing: 'border-box', ...selectedMargin }}>
                <div className="text-center border-b-2 border-slate-900 pb-4 mb-6 font-sans">
                    <h1 className="text-lg font-black uppercase text-slate-900">{igreja?.nome || 'ORGANIZAÇÃO RELIGIOSA'}</h1>
                    <p className="text-xs text-slate-600 font-semibold">CNPJ: {igreja?.cnpj || '00.000.000/0001-00'} • {igreja?.endereco || 'Endereço Eclesiástico'}</p>
                    <div className="mt-3 inline-block bg-slate-100 border border-slate-350 px-4 py-1 rounded text-xs font-black uppercase tracking-wider">
                        Termo de Adesão ao Serviço Voluntário Eclesiástico
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 italic">(Fundamentado na Lei Federal nº 9.608, de 18 de fevereiro de 1998)</p>
                </div>

                <div className="space-y-4 text-justify text-xs font-sans leading-relaxed">
                    <p>
                        Pelo presente instrumento particular, de um lado <strong>{igreja?.nome || 'A ORGANIZAÇÃO RELIGIOSA'}</strong>, pessoa jurídica de direito privado sem fins lucrativos, inscrita no CNPJ sob o nº <strong>{igreja?.cnpj || '00.000.000/0001-00'}</strong>, doravante denominada <strong>ENTIDADE BENEFICIÁRIA</strong>, e de outro lado:
                    </p>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs font-sans space-y-1">
                        <p><strong>Nome do Voluntário:</strong> {colaborador?.nome || 'Membro / Voluntário'}</p>
                        <p><strong>CPF:</strong> {colaborador?.cpf || 'Não informado'} • <strong>RG:</strong> {colaborador?.rg || 'Não informado'}</p>
                        <p><strong>Departamento / Atividade:</strong> {colaborador?.cargo || 'Atividades Eclesiásticas e Comunitárias'}</p>
                        <p><strong>Congregação:</strong> {colaborador?.congregacao_id === 'sede' ? 'Sede Geral' : 'Congregação Filial'}</p>
                    </div>

                    <p>
                        Têm, entre si, justo e acordado o presente <strong>TERMO DE ADESÃO AO SERVIÇO VOLUNTÁRIO</strong>, mediante as seguintes cláusulas:
                    </p>

                    <p>
                        <strong>CLÁUSULA PRIMEIRA – DO OBJETO:</strong> O(A) VOLUNTÁRIO(A) prestará serviços voluntários e espontâneos de assistência religiosa, social, litúrgica ou comunitária no departamento designado, sem subordinação hierárquica típica de vínculo empregatício.
                    </p>

                    <p>
                        <strong>CLÁUSULA SEGUNDA – DA INEXISTÊNCIA DE VÍNCULO EMPREGATÍCIO (ART. 1º, § ÚNICO DA LEI 9.608/98):</strong> O serviço prestado de forma voluntária <em>NÃO GERA VÍNCULO EMPREGATÍCIO</em>, nem qualquer obrigação de natureza trabalhista, previdenciária ou afim com a ENTIDADE BENEFICIÁRIA, sendo vedada a cobrança de qualquer contraprestação pecuniária a título de salário ou remuneração.
                    </p>

                    <p>
                        <strong>CLÁUSULA TERCEIRA – DO RESSARCIMENTO DE DESPESAS (ART. 3º DA LEI 9.608/98):</strong> O(A) prestador(a) poderá ser ressarcido(a) exclusivamente pelas despesas expressa e previamente autorizadas que comprovadamente realizar no desempenho das atividades voluntárias, mediante apresentação de notas fiscais hábeis.
                    </p>

                    <p>
                        <strong>CLÁUSULA QUARTA – DO PRAZO E RESCISÃO:</strong> Este termo tem prazo indeterminado e poderá ser cancelado ou suspenso a qualquer momento por iniciativa de qualquer das partes, bastando comunicação prévia, sem necessidade de aviso prévio ou indenização rescisória.
                    </p>

                    <p>
                        E, por estarem assim justos e contratados, assinam o presente em 02 (duas) vias de igual teor e forma para os devidos fins de direito.
                    </p>
                </div>

                <div className="mt-16 pt-6 text-center text-xs font-sans">
                    <p className="mb-12 text-slate-600 font-semibold">{igreja?.cidade || 'Localidade'}, {hojeExtenso}.</p>
                    
                    <div className="grid grid-cols-2 gap-12 pt-4">
                        <div className="text-center">
                            <div className="border-b border-slate-500 w-3/4 mx-auto mb-2"></div>
                            <p className="font-bold uppercase text-[10px] text-slate-800">{colaborador?.nome || 'ASSINATURA DO VOLUNTÁRIO'}</p>
                            <p className="text-[9px] text-slate-500">Voluntário(a) Aderente</p>
                        </div>
                        <div className="text-center">
                            <div className="border-b border-slate-500 w-3/4 mx-auto mb-2"></div>
                            <p className="font-bold uppercase text-[10px] text-slate-800">{igreja?.nome || 'REPRESENTANTE DA IGREJA'}</p>
                            <p className="text-[9px] text-slate-500">Diretoria / Pastor Presidente</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // --- DEMONSTRATIVO DE RESCISÃO TRABALHISTA (TRCT SIMULADOR) ---
    if (mode === 'dp_rescisao_trct') {
        const { colaborador, simulacao, igreja } = data;
        const hojeExtenso = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

        return (
            <div className="w-full bg-white print-block relative flex flex-col mx-auto p-8 font-sans text-slate-900 text-xs" style={{ minHeight: '297mm', boxSizing: 'border-box', ...selectedMargin }}>
                <div className="border-2 border-slate-900 p-4 rounded-xl space-y-4">
                    <div className="flex justify-between items-center border-b-2 border-slate-900 pb-3">
                        <div>
                            <h1 className="text-sm font-black uppercase text-slate-900">{igreja?.nome || 'ORGANIZAÇÃO RELIGIOSA'}</h1>
                            <p className="text-[10px] text-slate-500 font-semibold">CNPJ: {igreja?.cnpj || '00.000.000/0001-00'}</p>
                        </div>
                        <div className="text-right">
                            <h2 className="text-xs font-black uppercase text-indigo-700">Simulador de Rescisão de Contrato (TRCT)</h2>
                            <p className="text-[10px] text-slate-400">Em conformidade com a CLT e Lei 12.506/2011</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-slate-50 p-3 rounded border border-slate-200 text-[11px]">
                        <div><span className="text-[9px] text-slate-400 font-bold block">Colaborador</span><strong>{colaborador?.nome}</strong></div>
                        <div><span className="text-[9px] text-slate-400 font-bold block">CPF</span><span>{colaborador?.cpf}</span></div>
                        <div><span className="text-[9px] text-slate-400 font-bold block">Cargo</span><span>{colaborador?.cargo}</span></div>
                        <div><span className="text-[9px] text-slate-400 font-bold block">Salário Base</span><strong>R$ {parseFloat(colaborador?.salario_base || 0).toFixed(2)}</strong></div>
                    </div>

                    <table className="w-full border-collapse border border-slate-300 text-[11px]">
                        <thead>
                            <tr className="bg-slate-800 text-white font-bold text-[9px] uppercase">
                                <th className="p-2 border border-slate-400 text-left">Rubrica Rescisória</th>
                                <th className="p-2 border border-slate-400 text-center w-28">Referência</th>
                                <th className="p-2 border border-slate-400 text-right w-32">Proventos (R$)</th>
                                <th className="p-2 border border-slate-400 text-right w-32">Descontos (R$)</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="border-b border-slate-200">
                                <td className="p-2 border-r font-semibold">Saldo de Salário (dias trabalhados)</td>
                                <td className="p-2 border-r text-center">Dias do mês</td>
                                <td className="p-2 border-r text-right font-mono">R$ {simulacao?.saldoSalario?.toFixed(2) || '0.00'}</td>
                                <td className="p-2 text-right font-mono text-slate-400">-</td>
                            </tr>
                            <tr className="border-b border-slate-200">
                                <td className="p-2 border-r font-semibold">13º Salário Proporcional</td>
                                <td className="p-2 border-r text-center">Meses no ano</td>
                                <td className="p-2 border-r text-right font-mono">R$ {simulacao?.decimoTerceiro?.toFixed(2) || '0.00'}</td>
                                <td className="p-2 text-right font-mono text-slate-400">-</td>
                            </tr>
                            <tr className="border-b border-slate-200">
                                <td className="p-2 border-r font-semibold">Férias Proporcionais</td>
                                <td className="p-2 border-r text-center">Período aquisitivo</td>
                                <td className="p-2 border-r text-right font-mono">R$ {simulacao?.feriasProp?.toFixed(2) || '0.00'}</td>
                                <td className="p-2 text-right font-mono text-slate-400">-</td>
                            </tr>
                            {simulacao?.feriasVenc > 0 && (
                                <tr className="border-b border-slate-200">
                                    <td className="p-2 border-r font-semibold">Férias Vencidas Integrais</td>
                                    <td className="p-2 border-r text-center">12 meses</td>
                                    <td className="p-2 border-r text-right font-mono">R$ {simulacao.feriasVenc.toFixed(2)}</td>
                                    <td className="p-2 text-right font-mono text-slate-400">-</td>
                                </tr>
                            )}
                            <tr className="border-b border-slate-200">
                                <td className="p-2 border-r font-semibold">1/3 Constitucional sobre Férias</td>
                                <td className="p-2 border-r text-center">Art. 7º, XVII CF</td>
                                <td className="p-2 border-r text-right font-mono">R$ {simulacao?.tercoConstitucional?.toFixed(2) || '0.00'}</td>
                                <td className="p-2 text-right font-mono text-slate-400">-</td>
                            </tr>
                            {simulacao?.valorAviso > 0 && (
                                <tr className="border-b border-slate-200">
                                    <td className="p-2 border-r font-semibold">Aviso Prévio Indenizado (Lei 12.506/11)</td>
                                    <td className="p-2 border-r text-center">{simulacao.diasAviso} dias</td>
                                    <td className="p-2 border-r text-right font-mono">R$ {simulacao.valorAviso.toFixed(2)}</td>
                                    <td className="p-2 text-right font-mono text-slate-400">-</td>
                                </tr>
                            )}
                            {simulacao?.multaFgts > 0 && (
                                <tr className="border-b border-slate-200 bg-amber-50/40">
                                    <td className="p-2 border-r font-semibold text-amber-900">Multa Rescisória FGTS (Depositada via GRRF)</td>
                                    <td className="p-2 border-r text-center font-bold text-amber-800">40% / 20%</td>
                                    <td className="p-2 border-r text-right font-mono font-bold text-amber-900">R$ {simulacao.multaFgts.toFixed(2)}</td>
                                    <td className="p-2 text-right font-mono text-slate-400">-</td>
                                </tr>
                            )}
                            {simulacao?.inssSaldo > 0 && (
                                <tr className="border-b border-slate-200">
                                    <td className="p-2 border-r font-semibold text-rose-700">INSS Retido sobre Saldo de Salário</td>
                                    <td className="p-2 border-r text-center text-rose-600">Tabela MTE</td>
                                    <td className="p-2 border-r text-right text-slate-400">-</td>
                                    <td className="p-2 text-right font-mono font-bold text-rose-700">R$ {simulacao.inssSaldo.toFixed(2)}</td>
                                </tr>
                            )}
                            {simulacao?.inss13o > 0 && (
                                <tr className="border-b border-slate-200">
                                    <td className="p-2 border-r font-semibold text-rose-700">INSS Retido sobre 13º Proporcional</td>
                                    <td className="p-2 border-r text-center text-rose-600">Tabela MTE</td>
                                    <td className="p-2 border-r text-right text-slate-400">-</td>
                                    <td className="p-2 text-right font-mono font-bold text-rose-700">R$ {simulacao.inss13o.toFixed(2)}</td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    <div className="grid grid-cols-3 border border-slate-400 text-xs">
                        <div className="p-2.5 border-r border-slate-400">
                            <span className="text-[9px] text-slate-500 font-bold block uppercase">Total de Proventos Brutos</span>
                            <strong className="text-slate-800 font-mono text-sm">R$ {simulacao?.totalProventos?.toFixed(2) || '0.00'}</strong>
                        </div>
                        <div className="p-2.5 border-r border-slate-400">
                            <span className="text-[9px] text-slate-500 font-bold block uppercase">Total de Descontos</span>
                            <strong className="text-rose-600 font-mono text-sm">R$ {simulacao?.totalDescontos?.toFixed(2) || '0.00'}</strong>
                        </div>
                        <div className="p-2.5 bg-slate-50">
                            <span className="text-[9px] text-slate-600 font-black block uppercase">Líquido Rescisório a Pagar</span>
                            <strong className="text-slate-950 font-mono text-base">R$ {simulacao?.valorLiquido?.toFixed(2) || '0.00'}</strong>
                        </div>
                    </div>

                    <div className="pt-8 border-t border-dotted border-slate-400 grid grid-cols-2 gap-8 text-center text-[10px]">
                        <div>
                            <div className="border-b border-slate-500 w-3/4 mx-auto mb-2 pt-6"></div>
                            <p className="font-bold uppercase text-slate-800">{colaborador?.nome || 'ASSINATURA DO EMPREGADO'}</p>
                            <p className="text-slate-400">Empregado(a)</p>
                        </div>
                        <div>
                            <div className="border-b border-slate-500 w-3/4 mx-auto mb-2 pt-6"></div>
                            <p className="font-bold uppercase text-slate-800">{igreja?.nome || 'REPRESENTANTE LEGAL'}</p>
                            <p className="text-slate-400">Empregador / Entidade</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // --- NOVA NOTA FISCAL DE SERVIÇO (SaaS) COM QRCODE PIX ---
    if (mode === 'nf_servico') {
        const { tenant, valor } = data;
        const dataEmissao = new Date().toLocaleDateString('pt-BR');
        const mesRef = new Date().toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
        
        // Dados oficiais para o PIX do GIPP
        const saasChavePix = data.igreja?.saas_chave_pix || '4d9868d2-88f7-4fed-ad87-6dfc3c4ae698';
        const saasDevNome = data.igreja?.prestador_servico?.nome || data.igreja?.saas_nome_desenvolvedor || 'PATRICK PESSOA';
        const saasCidade = data.igreja?.prestador_servico?.cidade_uf || 'Rio de Janeiro';
        const pixPayloadNf = generatePixPayload(saasChavePix, saasDevNome, saasCidade, parseFloat(valor || 0).toFixed(2));
        
        return (
            <div className="w-full bg-white print-block relative flex flex-col mx-auto shadow-xl" style={{ width: '100%', minHeight: '297mm', boxSizing: 'border-box', ...selectedMargin }}>
                <div className="flex-1 border-2 border-slate-200 flex flex-col p-8 bg-white relative rounded-xl shadow-sm">
                    {/* Header NF */}
                    <div className="flex justify-between items-center border-b-2 border-slate-800 pb-4 mb-6">
                        <div className="flex items-center gap-4">
                            {data.igreja?.icone_sistema ? (
                                <img src={data.igreja.icone_sistema} alt="Logo App" className="w-16 h-16 object-contain rounded-xl shadow-md border border-slate-200 p-1 bg-white" />
                            ) : (
                                <div className="w-16 h-16 bg-slate-900 text-white flex items-center justify-center rounded-xl shadow-md">
                                    <Code size={32}/>
                                </div>
                            )}
                            <div>
                                <h1 className="text-2xl font-black uppercase text-slate-900">Nota Fiscal de Serviço</h1>
                                <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase">Documento Auxiliar de Prestação de Serviços</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Número da Nota</p>
                            <p className="text-xl font-black text-rose-600 font-mono tracking-widest">NFS-{Date.now().toString().slice(-6)}</p>
                            <p className="text-[9px] text-slate-400 font-bold mt-1 uppercase">Emissão: {dataEmissao}</p>
                        </div>
                    </div>

                    {/* PRESTADOR */}
                    <div className="border border-slate-300 rounded-xl p-4 mb-4 bg-slate-50/50 shadow-sm">
                        <h3 className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-2 border-b border-slate-200 pb-1">Prestador do Serviço (Emissor)</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs font-black text-slate-800 uppercase">{data.igreja?.prestador_servico?.nome || 'GIPP TECNOLOGIA E SOLUÇÕES EM SOFTWARE'}</p>
                                <p className="text-[11px] font-bold text-slate-600 mt-1">CNPJ: {data.igreja?.prestador_servico?.cnpj || '00.000.000/0001-00'}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] font-bold text-slate-600">{data.igreja?.prestador_servico?.endereco || 'Rua da Inovação Tecnológica, 100 - Centro'}</p>
                                <p className="text-[10px] font-bold text-slate-600">{data.igreja?.prestador_servico?.cidade_uf || 'Rio de Janeiro / RJ'} - CEP: {data.igreja?.prestador_servico?.cep || '20000-000'}</p>
                                <p className="text-[10px] font-bold text-indigo-600 mt-0.5">{data.igreja?.prestador_servico?.email || 'financeiro@gippsystem.com'}</p>
                            </div>
                        </div>
                    </div>

                    {/* TOMADOR */}
                    <div className="border border-slate-300 rounded-xl p-4 mb-6 shadow-sm">
                        <h3 className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-2 border-b border-slate-200 pb-1">Tomador do Serviço (Cliente)</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs font-black text-slate-800 uppercase">{tenant?.nome || 'CLIENTE NÃO IDENTIFICADO'}</p>
                                <p className="text-[11px] font-bold text-slate-600 mt-1">CNPJ: {tenant?.cnpj || 'Não cadastrado'}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] font-bold text-slate-600">{tenant?.endereco || 'Endereço não cadastrado'}</p>
                                <p className="text-[10px] font-bold text-slate-600">{tenant?.cidade || 'Cidade não informada'} {tenant?.uf && `- ${tenant?.uf}`}</p>
                                <p className="text-[10px] font-bold text-slate-600 mt-0.5">Contato: {tenant?.telefone || '-'}</p>
                            </div>
                        </div>
                    </div>

                    {/* DESCRIÇÃO DOS SERVIÇOS */}
                    <div className="border border-slate-300 rounded-xl mb-6 overflow-hidden shadow-sm flex-1 flex flex-col">
                        <div className="bg-slate-800 text-white p-2">
                            <h3 className="text-[10px] font-black uppercase tracking-widest text-center">Discriminação dos Serviços e Produtos</h3>
                        </div>
                        <div className="p-6 bg-white flex-1">
                            <p className="text-sm text-slate-700 leading-loose font-medium">
                                Licenciamento de direito de uso de software corporativo em nuvem (SaaS) - Sistema <strong>GIPP Gestão Eclesiástica Inteligente</strong>.<br/><br/>
                                <span className="inline-block w-full border-b border-slate-100 mb-2"></span>
                                <strong className="text-slate-900">Plano Contratado:</strong> GIPP {tenant?.plano?.toUpperCase() || 'AVANÇADO'}<br/>
                                <strong className="text-slate-900">Competência / Referência:</strong> {mesRef.toUpperCase()}<br/>
                                <strong className="text-slate-900">Itens Inclusos:</strong> Hospedagem em nuvem (Cloud Storage), manutenção de base de dados, segurança de backups automatizados e suporte técnico do sistema.<br/>
                            </p>
                        </div>
                    </div>

                    {/* VALORES E QR CODE PIX */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        {/* QUADRO PIX DA NOTA */}
                        <div className="border-2 border-emerald-600 rounded-2xl p-4 bg-emerald-50/40 flex items-center gap-4 shadow-sm">
                            <div className="bg-white p-2 rounded-xl border border-emerald-200 shadow-md shrink-0">
                                <img 
                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(pixPayloadNf)}&color=047857&bgcolor=ffffff`} 
                                    alt="QR Code PIX Fatura" 
                                    className="w-24 h-24 object-contain"
                                />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5 mb-1">
                                    <QrCode size={14} className="text-emerald-700"/>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-800">Pagamento Instantâneo via PIX</span>
                                </div>
                                <p className="text-[10px] text-slate-600 font-medium leading-tight mb-1.5">Aponte a câmera do celular no app do seu banco para quitar a mensalidade:</p>
                                <div className="bg-white p-2 rounded-lg border border-emerald-200 text-[10px]">
                                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Chave PIX Oficial</p>
                                    <p className="font-mono font-black text-slate-800 break-all select-all">{saasChavePix}</p>
                                </div>
                                <p className="text-[9px] text-slate-500 font-bold uppercase mt-1">Favorecido: <span className="text-slate-800">{saasDevNome}</span></p>
                            </div>
                        </div>

                        {/* QUADRO DE VALOR DA NOTA */}
                        <div className="border-2 border-emerald-500 rounded-2xl overflow-hidden shadow-md flex flex-col justify-between">
                            <div className="bg-emerald-600 p-3 text-white">
                                <h3 className="text-[11px] font-black uppercase tracking-widest text-center">Valor Total Líquido a Pagar</h3>
                            </div>
                            <div className="p-4 text-center bg-white flex-1 flex flex-col justify-center items-center">
                                <p className="text-3xl font-black text-emerald-600 font-mono">R$ {parseFloat(valor || 0).toFixed(2)}</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Vencimento em até 5 dias após emissão</p>
                            </div>
                        </div>
                    </div>

                    {/* INFORMAÇÕES COMPLEMENTARES */}
                    <div className="mt-auto border-t-2 border-slate-800 pt-4 text-center">
                        <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1.5">Informações Complementares ao Cliente</p>
                        <p className="text-[10px] text-slate-600 leading-relaxed max-w-2xl mx-auto">Documento emitido eletronicamente pelo sistema GIPP Master. Este documento atua como recibo de prestação de serviços (licenciamento de software) não gerando crédito ou débito de impostos (ICMS/IPI). Agradecemos a parceria ministerial.</p>
                        <p className="text-[9px] text-slate-400 mt-3 uppercase font-mono bg-slate-50 p-1.5 rounded inline-block border border-slate-200">Chave de Autenticação: {appId}-{tenant?.id}-{Date.now()}</p>
                    </div>
                </div>
            </div>
        );
    }

    // --- NOVO CONTRATO DE PRESTAÇÃO DE SERVIÇOS E LICENCIAMENTO SAAS ---
    if (mode === 'contrato_saas') {
        const { tenant, valor, contrato } = data;
        const dataEmissao = contrato?.data_emissao || new Date().toLocaleDateString('pt-BR');
        const planoNome = (tenant?.plano || contrato?.plano || 'avancado').toUpperCase();
        const protocolo = contrato?.protocolo || `CTR-GIPP-${tenant?.id?.slice(0, 6)?.toUpperCase() || 'MASTER'}-${Date.now().toString().slice(-6)}`;
        const valorMensal = parseFloat(valor || contrato?.valor || 197).toFixed(2);
        
        const devNome = data.igreja?.prestador_servico?.nome || data.igreja?.saas_nome_desenvolvedor || 'GIPP TECNOLOGIA E SOLUÇÕES EM SOFTWARE';
        const devCnpj = data.igreja?.prestador_servico?.cnpj || '00.000.000/0001-00';
        const devEndereco = data.igreja?.prestador_servico?.endereco || 'Rua da Inovação Tecnológica, 100 - Centro';
        const devCidadeUf = data.igreja?.prestador_servico?.cidade_uf || 'Rio de Janeiro / RJ';
        const devEmail = data.igreja?.prestador_servico?.email || data.igreja?.saas_email || 'suporte@gippsystem.com';
        const devChavePix = data.igreja?.saas_chave_pix || '4d9868d2-88f7-4fed-ad87-6dfc3c4ae698';

        const repCliente = contrato?.representante_contratante || tenant?.pastor || 'Representante Legal Autorizado';
        const cpfCliente = contrato?.cpf_contratante || 'Não Informado';
        const cargoCliente = contrato?.cargo_contratante || 'Pastor Presidente / Tesoureiro';

        const hashSeguranca = contrato?.hash_assinatura || `SHA256-${protocolo}-${Date.now().toString(16).toUpperCase()}`;
        const assinaturaGrafica = contrato?.assinatura_grafica || contrato?.assinaturaGrafica;

        return (
            <div className="w-full bg-white print-block relative flex flex-col mx-auto shadow-xl font-sans" style={{ width: '100%', minHeight: '297mm', boxSizing: 'border-box', ...selectedMargin }}>
                <div className="flex-1 border-2 border-slate-900 flex flex-col p-8 bg-white relative rounded-xl shadow-sm text-slate-800 text-xs">
                    
                    {/* CABEÇALHO DO CONTRATO */}
                    <div className="flex justify-between items-center border-b-2 border-slate-900 pb-4 mb-6">
                        <div className="flex items-center gap-4">
                            {data.igreja?.icone_sistema ? (
                                <img src={data.igreja.icone_sistema} alt="Logo App" className="w-16 h-16 object-contain rounded-xl shadow-md border border-slate-200 p-1 bg-white" />
                            ) : (
                                <div className="w-16 h-16 bg-indigo-900 text-white flex items-center justify-center rounded-xl shadow-md font-black">
                                    <Scale size={32}/>
                                </div>
                            )}
                            <div>
                                <h1 className="text-xl font-black uppercase text-slate-900 tracking-tight">Contrato de Prestação de Serviços SaaS</h1>
                                <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase">Licenciamento de Software de Gestão Eclesiástica Inteligente</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <span className="bg-slate-900 text-white text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md block mb-1">Documento Oficial</span>
                            <p className="text-[11px] font-mono font-black text-indigo-700 tracking-wider">{protocolo}</p>
                            <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">Emissão: {dataEmissao}</p>
                        </div>
                    </div>

                    {/* IDENTIFICAÇÃO DAS PARTES */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        {/* CONTRATADA */}
                        <div className="border border-slate-300 rounded-xl p-3.5 bg-slate-50/60">
                            <div className="flex items-center gap-2 border-b border-slate-200 pb-1 mb-2">
                                <Building2 size={14} className="text-indigo-700"/>
                                <h3 className="text-[9px] font-black uppercase tracking-widest text-indigo-900">1. Contratada (Provedor do Sistema)</h3>
                            </div>
                            <p className="font-black text-slate-900 uppercase text-xs">{devNome}</p>
                            <p className="text-[10px] text-slate-600 font-semibold mt-0.5">CNPJ: {devCnpj}</p>
                            <p className="text-[10px] text-slate-600 mt-0.5">{devEndereco} - {devCidadeUf}</p>
                            <p className="text-[10px] text-indigo-600 font-semibold mt-0.5">E-mail / Suporte: {devEmail}</p>
                        </div>

                        {/* CONTRATANTE */}
                        <div className="border border-slate-300 rounded-xl p-3.5 bg-slate-50/60">
                            <div className="flex items-center gap-2 border-b border-slate-200 pb-1 mb-2">
                                <Users size={14} className="text-emerald-700"/>
                                <h3 className="text-[9px] font-black uppercase tracking-widest text-emerald-900">2. Contratante (Igreja Cliente)</h3>
                            </div>
                            <p className="font-black text-slate-900 uppercase text-xs">{tenant?.nome || 'IGREJA NÃO IDENTIFICADA'}</p>
                            <p className="text-[10px] text-slate-600 font-semibold mt-0.5">CNPJ: {tenant?.cnpj || 'Não Cadastrado'}</p>
                            <p className="text-[10px] text-slate-600 mt-0.5">Representante Legal: <strong>{repCliente}</strong> ({cargoCliente})</p>
                            <p className="text-[10px] text-slate-600 mt-0.5">CPF Signatário: {cpfCliente} | Tel: {tenant?.telefone || '-'}</p>
                        </div>
                    </div>

                    {/* CLÁUSULAS CONTRATUAIS */}
                    <div className="space-y-3 text-[11px] leading-relaxed text-slate-700 mb-6 flex-1">
                        <div className="bg-slate-900 text-white px-3 py-1.5 rounded-lg flex justify-between items-center">
                            <h2 className="font-black uppercase tracking-wider text-[10px]">Cláusulas e Termos do Acordo de Licenciamento (SaaS)</h2>
                            <span className="text-[9px] font-bold text-indigo-200 uppercase">Pacote: {planoNome}</span>
                        </div>

                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                            <p>
                                <strong>CLÁUSULA 1ª - DO OBJETO:</strong> O presente contrato tem por objeto a concessão de licença de uso do software corporativo em nuvem <strong>GIPP (Gestão Eclesiástica Inteligente)</strong> no plano <strong>{planoNome}</strong>, concedendo à CONTRATANTE acesso contínuo aos módulos de gestão financeira, secretarial, membros, portal eclesiástico e relatórios gerenciais.
                            </p>
                            <p>
                                <strong>CLÁUSULA 2ª - DO VALOR E CONDIÇÕES DE PAGAMENTO:</strong> A CONTRATANTE pagará à CONTRATADA o valor mensal fixo de <strong>R$ {valorMensal}</strong> (reajustável anualmente pelo IGPM/IPCA). Os pagamentos deverão ser efetuados via PIX (Chave Oficial: <code className="font-mono text-indigo-700 bg-indigo-50 px-1 rounded">{devChavePix}</code>) ou boleto bancário no vencimento estipulado.
                            </p>
                            <p>
                                <strong>CLÁUSULA 3ª - DAS OBRIGAÇÕES DE ATENDIMENTO E SUPORTE (SLA):</strong> A CONTRATADA compromete-se a manter disponibilidade de serviço igual ou superior a 99% (noventa e nove por cento), prestando atendimento e suporte técnico aos usuários autorizados em horário comercial através dos canais oficiais (WhatsApp, e-mail e chamados no painel).
                            </p>
                            <p>
                                <strong>CLÁUSULA 4ª - DA INADIMPLÊNCIA E SUSPENSÃO:</strong> O atraso no pagamento por período superior a 10 (dez) dias corridos acarretará na suspensão temporária dos acessos ao sistema até a devida quitação, sem prejuízo da preservação de todos os dados cadastrados da CONTRATANTE.
                            </p>
                            <p>
                                <strong>CLÁUSULA 5ª - PROTEÇÃO DE DADOS (LGPD) E CONFIDENCIALIDADE:</strong> A CONTRATADA compromete-se a adotar rígidos padrões de segurança cibernética e manter sigilo absoluto sobre os dados de membros, tesouraria e atas da CONTRATANTE, atuando em estrita observância à Lei Geral de Proteção de Dados Pessoais (LGPD - Lei nº 13.709/2018).
                            </p>
                            <p>
                                <strong>CLÁUSULA 6ª - VIGÊNCIA E RESCISÃO:</strong> Este contrato possui vigência mensal com renovação automática mediante adimplemento. Ambas as partes podem solicitar a rescisão sem ônus mediante comunicação prévia de 30 (trinta) dias.
                            </p>
                        </div>
                    </div>

                    {/* ASSINATURAS DIGITAIS E CHAVE DE VALIDAÇÃO */}
                    <div className="border-2 border-indigo-200 rounded-2xl p-4 bg-indigo-50/30 mb-4">
                        <h3 className="text-[10px] font-black uppercase tracking-widest text-indigo-900 mb-3 text-center flex items-center justify-center gap-1.5">
                            <FileSignature size={14} className="text-indigo-600"/> Termo de Homologação e Assinatura Eletrônica Digital
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* ASSINATURA CONTRATADA */}
                            <div className="bg-white p-3.5 rounded-xl border border-indigo-200 text-center shadow-sm flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-center gap-1 text-emerald-600 font-black text-[10px] mb-1">
                                        <CheckCircle2 size={13}/> ASSINADO DIGITALMENTE
                                    </div>
                                    <p className="font-black text-slate-800 text-[11px] uppercase">{devNome}</p>
                                    <p className="text-[9px] text-slate-500 font-semibold">Diretoria de Operações e Engenharia GIPP</p>
                                </div>
                                <div className="mt-3 pt-2 border-t border-slate-100">
                                    <p className="text-[8px] font-mono text-slate-400">Validação GCP-RSA | Data: {dataEmissao}</p>
                                </div>
                            </div>

                            {/* ASSINATURA CONTRATANTE */}
                            <div className="bg-white p-3.5 rounded-xl border border-indigo-200 text-center shadow-sm flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-center gap-1 text-emerald-600 font-black text-[10px] mb-1">
                                        <CheckCircle2 size={13}/> HOMOLOGADO PELA IGREJA
                                    </div>

                                    {/* ESPAÇO RESERVADO PARA ASSINATURA GRÁFICA */}
                                    {assinaturaGrafica ? (
                                        <div className="my-1.5 py-1 border-b border-dashed border-slate-300 flex justify-center items-center min-h-[48px]">
                                            <img 
                                                src={assinaturaGrafica} 
                                                alt="Assinatura Digital Gráfica" 
                                                className="h-12 max-w-[200px] object-contain"
                                            />
                                        </div>
                                    ) : (
                                        <div className="my-1.5 py-2 border-b border-dashed border-slate-300 flex items-center justify-center min-h-[40px]">
                                            <span className="text-[9px] text-slate-400 font-mono italic">Assinatura Eletrônica Homologada via GIPP</span>
                                        </div>
                                    )}

                                    <p className="font-black text-slate-800 text-[11px] uppercase">{repCliente}</p>
                                    <p className="text-[9px] text-slate-500 font-semibold">{cargoCliente} - {tenant?.nome}</p>
                                </div>
                                <div className="mt-2 pt-1.5 border-t border-slate-100">
                                    <p className="text-[8px] font-mono text-slate-400">CPF: {cpfCliente} | Registrado no GIPP System</p>
                                </div>
                            </div>
                        </div>

                        <div className="mt-3 bg-white p-2 rounded-xl border border-indigo-200 text-center">
                            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">Protocolo Unificado de Autenticidade Digital</p>
                            <p className="text-[9px] font-mono font-black text-indigo-700 break-all">{hashSeguranca}</p>
                        </div>
                    </div>

                    {/* RODAPÉ DO CONTRATO */}
                    <div className="mt-auto border-t border-slate-300 pt-3 flex justify-between items-center text-[9px] text-slate-500 font-medium">
                        <p>GIPP System SaaS - Plataforma Oficial de Gestão Eclesiástica Inteligente</p>
                        <p className="font-bold text-slate-700">Página 1 de 1 - Documento Válido e Registrado</p>
                    </div>

                </div>
            </div>
        );
    }

    // --- NOVA ATA DE ATENDIMENTO DE GABINETE / REUNIÃO PASTORAL ---
    if (mode === 'pastor_ata') {
        const item = data.item || {};
        const customHeaderAta = (
            <div className="text-center mb-8 pb-4 border-b-4 border-slate-900">
                <h1 className="font-serif text-3xl font-black uppercase text-slate-900 leading-tight">Ata de Gabinete / Reunião Pastoral</h1>
                <h2 className="text-lg font-bold uppercase text-slate-800 tracking-widest mt-1">{data.igreja?.nome || 'Ministério'}</h2>
                <p className="text-xs text-slate-600 font-medium mt-1">CNPJ: {data.igreja?.cnpj} | {data.igreja?.endereco} - {data.igreja?.cidade}/{data.igreja?.uf}</p>
            </div>
        );

        return (
            <PageContainer customHeader={customHeaderAta}>
                <div className="space-y-6">
                    {/* Metadados da Ata */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border border-slate-400 p-4 bg-slate-50/50 rounded-xl avoid-break">
                        <div>
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider">Assunto / Título</p>
                            <p className="text-xs font-black text-slate-800 uppercase mt-0.5">{item.titulo || 'Sem Título'}</p>
                        </div>
                        <div>
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider">Tipo de Atendimento</p>
                            <p className="text-xs font-bold text-slate-700 uppercase mt-0.5">{item.tipo || 'Gabinete'}</p>
                        </div>
                        <div>
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider">Data do Atendimento</p>
                            <p className="text-xs font-bold text-slate-800 mt-0.5">{item.data ? formatDateLocal(item.data) : 'Sem data'} {item.hora ? `às ${item.hora}` : ''}</p>
                        </div>
                        <div>
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider">Nível de Confidencialidade</p>
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded inline-block uppercase mt-1 border ${item.confidencialidade === 'altamente_confidencial' ? 'bg-rose-100 text-rose-700 border-rose-200' : item.confidencialidade === 'confidencial' ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-blue-100 text-blue-700 border-blue-200'}`}>
                                {item.confidencialidade === 'altamente_confidencial' ? 'Altamente Confidencial' : item.confidencialidade === 'confidencial' ? 'Confidencial' : 'Geral'}
                            </span>
                        </div>
                    </div>

                    {/* Presenças / Participantes */}
                    <div className="border border-slate-400 p-4 rounded-xl bg-white avoid-break shadow-sm">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Membros / Pessoas Assistidas / Participantes Presentes</p>
                        <p className="text-xs font-bold text-slate-800 leading-relaxed whitespace-pre-wrap">{item.pessoas || 'Não especificado.'}</p>
                    </div>

                    {/* Descrição Detalhada */}
                    <div className="border border-slate-400 p-6 rounded-xl bg-white min-h-[280px] shadow-sm">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Resumo da Conversa, Pauta e Ocorrências Eclesiásticas</p>
                        <div className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap font-serif text-justify">
                            {item.conteudo || 'Sem anotações detalhadas.'}
                        </div>
                    </div>

                    {/* Encaminhamentos / Decisões */}
                    {item.decisoes && (
                        <div className="border border-slate-400 p-4 rounded-xl bg-slate-50/50 avoid-break shadow-sm">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Encaminhamentos Eclesiásticos & Decisões Tomadas</p>
                            <p className="text-xs font-bold text-slate-700 leading-relaxed whitespace-pre-wrap">{item.decisoes}</p>
                        </div>
                    )}

                    {/* Assinaturas */}
                    <div className="mt-12 pt-8 pb-4 flex justify-between gap-10 px-6 avoid-break">
                        <div className="flex-1 text-center">
                            <div className="border-b border-black w-full mb-2"></div>
                            <p className="font-extrabold uppercase text-[11px] tracking-wider text-slate-900">{data.igreja?.pastor || 'Pastor Responsável'}</p>
                            <p className="text-[9px] uppercase text-slate-400 font-extrabold tracking-widest mt-0.5">Moderador / Pastor Responsável</p>
                        </div>
                        <div className="flex-1 text-center">
                            <div className="border-b border-black w-full mb-2"></div>
                            <p className="font-extrabold uppercase text-[11px] tracking-wider text-slate-900">Participantes / Assistidos</p>
                            <p className="text-[9px] uppercase text-slate-400 font-extrabold tracking-widest mt-0.5">Assinatura dos Presentes</p>
                        </div>
                    </div>
                </div>
            </PageContainer>
        );
    }

    // --- NOVO: IMPRESSÃO DE INDIVIDUOS DO LIVRO DE ATAS / ASSENTAMENTOS ---
    if (mode === 'livro_ata_registro') {
        const item = data.item || {};
        const igreja = data.igreja || {};
        const logo = igreja.logo || '';

        const customHeaderAta = (
            <div className="text-center mb-8 pb-4 border-b-4 border-slate-900">
                <p className="text-xs font-black tracking-[0.25em] uppercase text-amber-800">Igreja Evangélica Assembleia de Deus no Brasil</p>
                <h1 className="font-serif text-2xl font-black uppercase text-slate-900 leading-tight mt-1">{igreja.nome || 'Ministério Central'}</h1>
                <p className="text-xs text-slate-650 font-medium mt-1">Declaração de Fé de {igreja.nome || 'Igreja'} • CNPJ: {igreja.cnpj || 'Sem CNPJ'} | {igreja.endereco} - {igreja.cidade}/{igreja.uf}</p>
            </div>
        );

        return (
            <PageContainer customHeader={customHeaderAta}>
                <div className="space-y-6 text-slate-900 font-sans">
                    <div className="text-center pb-4 border-b border-slate-200">
                        <span className="text-[9px] font-black uppercase text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200/50">
                            TERMO OFICIAL REGISTRADO EM LIVRO DOURADO
                        </span>
                        <h2 className="text-lg font-black uppercase tracking-wide text-slate-950 mt-3">
                            {item.titulo || 'Assentamento Eclesiástico'}
                        </h2>
                        <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider mt-1">
                            LAVRADO SOB NÚMERO DE PÁGINA {item.pagina_numero || '1'} • EM {item.data_registro ? formatDateLocal(item.data_registro) : 'Sem Data'}
                        </p>
                    </div>

                    <div className="font-serif text-[15px] leading-relaxed text-justify whitespace-pre-wrap text-slate-800 space-y-6">
                        {item.tipo === 'ata_assembleia' && (
                            <div className="space-y-4">
                                <p className="indent-12 leading-loose text-justify">{item.conteudo_completo}</p>
                                <div className="pt-6 font-sans text-xs leading-relaxed text-slate-600 space-y-1 bg-slate-50 p-4 rounded-xl border border-slate-200 mt-4">
                                    <p><strong>Moderador / Celebrante:</strong> {item.moderador}</p>
                                    <p><strong>Secretário Responsável:</strong> {item.secretario}</p>
                                    <p><strong>Presentes Assinados:</strong> {item.membros_presentes_quant || 0} membros em comunhão oficiante.</p>
                                </div>
                            </div>
                        )}

                        {item.tipo === 'ceia_do_senhor' && (
                            <div className="space-y-4">
                                <p className="indent-12 leading-loose italic text-justify">{item.conteudo_completo || 'Sob reverência e comunhão eclesiástica, celebrou-se a Santa Ceia do Senhor.'}</p>
                                {item.membros_participantes && item.membros_participantes.length > 0 && (
                                    <div className="pt-4 font-sans space-y-2">
                                        <p className="text-[10px] font-black uppercase text-rose-700 tracking-wider">
                                            Rol de Membros Comungantes Autorizados ({igreja.nome || 'Igreja'}):
                                        </p>
                                        <div className="flex flex-wrap gap-2 p-3 bg-rose-50/20 rounded-xl border border-rose-100">
                                            {item.membros_participantes.map((mp: any, idx: number) => (
                                                <span key={mp.id || idx} className="text-[10px] font-bold uppercase bg-white border border-rose-150 text-slate-800 px-2.5 py-1 rounded-md">
                                                    [{mp.cargo || 'Membro'}] {mp.nome}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                <div className="pt-4 font-sans text-xs leading-relaxed text-slate-600 space-y-1 border-t border-dashed border-slate-200 mt-4">
                                    <p><strong>Ministrante / Celebrante:</strong> {item.celebrante}</p>
                                    <p><strong>Secretário de Ofício:</strong> {item.secretario}</p>
                                    <p><strong>Membros Presentes no Memorial:</strong> {item.membros_presentes_quant || 0} em comunhão de fé (Declaração de Fé de {igreja.nome || 'Igreja'} - Cap. 14).</p>
                                </div>
                            </div>
                        )}

                        {item.tipo === 'casamento' && (
                            <div className="space-y-4">
                                <p className="indent-12 leading-loose">
                                    No dia correspondente aos atos registrados, sob as bençãos divinas do Altíssimo e em conformidade estrita com o Capítulo 24 da Declaração de Fé de {igreja.nome || 'Igreja'} (sobre a Família), perante o digno Celebrante <strong>{item.celebrante || 'Pastor Celebrante'}</strong>, compareceram os contraentes habilitados sob matrimônio civil para o enlace eclesiástico solene de casamento nesta igreja.
                                </p>
                                <div className="grid grid-cols-2 gap-4 pt-4 font-sans text-xs bg-slate-50 rounded-xl p-4 border border-slate-200">
                                    <div>
                                        <p className="font-extrabold uppercase text-[10px] text-slate-500 tracking-wider">Noivo (Varão)</p>
                                        <p className="font-bold text-slate-900 mt-0.5">{item.noivo_nome || 'Não especificado'}</p>
                                        <p className="text-[10px] text-slate-500">Documento/CPF: {item.noivo_documento || 'Não especificado'}</p>
                                    </div>
                                    <div>
                                        <p className="font-extrabold uppercase text-[10px] text-slate-500 tracking-wider">Noiva (Varoa)</p>
                                        <p className="font-bold text-slate-900 mt-0.5">{item.noiva_nome || 'Não especificado'}</p>
                                        <p className="text-[10px] text-slate-500">Documento/CPF: {item.noiva_documento || 'Não especificado'}</p>
                                    </div>
                                </div>
                                <div className="pt-4 font-sans text-xs space-y-1 text-slate-600 leading-normal">
                                    <p><strong>Testemunhas / Padrinhos Oficiais:</strong> {item.testemunhas || 'Não especificado'}</p>
                                    <p className="border-t border-dashed border-slate-200 mt-2 pt-2">
                                        <strong>Cartório do Registro Civil:</strong> {item.cartorio_nome || 'Próprio Oficial'}
                                    </p>
                                    <p><strong>Certidão de Enlace Civil / Termo de Casamento:</strong> {item.casamento_civil_numero || 'Registrado Localmente'}</p>
                                </div>
                            </div>
                        )}

                        {item.tipo === 'batismo' && (
                            <div className="space-y-4 font-serif text-[15px] leading-loose">
                                <p className="indent-12 text-justify">
                                    Certificamos para fins de arquivos eclesiásticos que conforme a Sagrada Comissão de Jesus Cristo em Mateus 28:19 e o dogma confessional constante no Capítulo 11 e 12 da Declaração de Fé de {igreja.nome || 'Igreja'}, o candidato <strong>{item.candidato_nome}</strong>, nascido em {item.candidato_data_nascimento ? formatDateLocal(item.candidato_data_nascimento) : 'Não Informada'}, filho de {item.candidato_filiacao || 'Não Informado'}, desceu às águas pelo santo sacramento do batismo exclusivamente por imersão total na data de {item.data_batismo ? formatDateLocal(item.data_batismo) : 'Não Informada'}, sendo oficiante o Pastor <strong>{item.batizador || 'Pastor Oficiante'}</strong> na localidade de {item.local_batismo || 'Templo Central'}.
                                </p>
                            </div>
                        )}

                        {item.tipo === 'consagracao' && (
                            <div className="space-y-4">
                                <p className="indent-12 leading-loose text-justify">
                                    Para fins de ordenação, provisão e outorga eclesiástica, em cumprimento solene das sagradas escrituras e aos preceitos regimentais previstos na {igreja.nome || 'Igreja'} (Capítulo 20 - Dons Espirituais e Ministério), certifica-se a honrada ordenação e consagração do obreiro <strong>{item.obreiro_nome}</strong>, inscrito no CPF {item.obreiro_documento || 'Sem Documento'}, habilitado e separado para o santo ministério no cargo de <strong>{item.cargo?.toUpperCase() || 'Oficial'}</strong>.
                                </p>
                                <div className="pt-4 font-sans text-xs space-y-1 text-slate-600 leading-normal bg-slate-50 p-4 rounded-xl border border-slate-200 mt-4">
                                    <p><strong>Data de Solenidade de Consagração:</strong> {item.data_consagracao ? formatDateLocal(item.data_consagracao) : 'Não Informada'}</p>
                                    <p><strong>Conselho Ordenador Presbiteral:</strong> {item.conselho_ordenador || 'Mesa Diretora do Ministério'}</p>
                                    <p><strong>Convenção Regional / Regional GIPP:</strong> {item.convencao_regional || ('GIPP ' + (igreja.nome || 'Igreja'))}</p>
                                    <p><strong>Número de Registro Oficial:</strong> {item.registro_cgadb || 'Oficiando termo local'}</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Tamper proof barcode / validation block */}
                    <div className="pt-6 font-sans border-t border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-slate-500 text-[10px] uppercase tracking-wider leading-relaxed bg-slate-50/50 p-4 rounded-xl border border-slate-100 mt-6">
                        <div>
                            <p className="font-extrabold text-slate-700">Chave de Assentamento Digital (GIPP {igreja.nome || 'Igreja'})</p>
                            <p className="text-[10px] font-mono text-slate-800 break-all mt-0.5">{item.hash_validacao || 'Pendente de validação'}</p>
                        </div>
                        <div className="sm:text-right">
                            <p className="font-extrabold text-slate-700">Status Ministerial</p>
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full font-black uppercase tracking-wider block mt-1 w-max sm:ml-auto">
                                {item.status || 'Emitido'}
                            </span>
                        </div>
                    </div>

                    {/* Assinaturas */}
                    <div className="mt-16 pt-8 flex justify-between gap-10 px-6 avoid-break font-sans">
                        <div className="flex-1 text-center">
                            <div className="border-b border-black w-full mb-2"></div>
                            <p className="font-black uppercase text-[11px] tracking-wider text-slate-900">{igreja.pastor || 'Pastor Presidente'}</p>
                            <p className="text-[9px] uppercase text-slate-500 font-extrabold tracking-widest mt-0.5">Moderador / Pastor Presidente</p>
                        </div>
                        <div className="flex-1 text-center">
                            <div className="border-b border-black w-full mb-2"></div>
                            <p className="font-black uppercase text-[11px] tracking-wider text-slate-900">{igreja.secretario1 || 'Secretário Oficial'}</p>
                            <p className="text-[9px] uppercase text-slate-500 font-extrabold tracking-widest mt-0.5">1º Secretário de Atos</p>
                        </div>
                    </div>
                </div>
            </PageContainer>
        );
    }

    // --- NOVO: RELATÓRIOS DO MINISTÉRIO DA FAMÍLIA (IA) ---
    if (mode === 'rel_ia_aconselhamento') {
        const { aco, strategy, familia, lider, igreja } = data;
        return (
            <PageContainer title="Estratégia Pastoral de Aconselhamento IA" subtitle={`Família: ${familia?.nome || 'Família'} - Tema: ${aco?.tema || 'Tema'}`}>
                <div className="space-y-6 text-slate-800 text-sm font-sans">
                    <div className="bg-rose-50/20 border border-rose-100 p-4 rounded-xl space-y-1">
                        <p className="font-bold text-xs text-rose-700 uppercase tracking-wider">Metadados do Aconselhamento</p>
                        <p><strong>Mentor/Conselheiro:</strong> {lider?.nome || 'Pastor Local'}</p>
                        <p><strong>Família Assistida:</strong> {familia?.nome || 'Não informada'}</p>
                        <p><strong>Data da Orientação:</strong> {aco?.data ? new Date(aco.data).toLocaleDateString('pt-BR') : 'Data não informada'}</p>
                        <p><strong>Status Atual:</strong> {aco?.status === 'concluido' ? 'Concluído' : 'Em Andamento'}</p>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-base font-bold text-indigo-900 border-b border-indigo-100 pb-2">Estratégia Pastoral e Roteiro Exegético</h3>
                        <div className="whitespace-pre-line leading-relaxed text-slate-700 bg-slate-50 p-6 border border-slate-150 rounded-2xl">
                            {strategy}
                        </div>
                    </div>

                    <div className="pt-8 border-t border-slate-200 flex flex-col items-center">
                        <p className="text-xs text-slate-500 mb-8">{igreja?.cidade || 'Sede'}, {new Date().toLocaleDateString('pt-BR', {day:'numeric', month:'long', year:'numeric'})}</p>
                        <div className="border-b border-slate-300 w-64 mb-1"></div>
                        <p className="font-bold text-xs uppercase tracking-wide text-slate-700">{lider?.nome || 'Pastor Presidente / Conselheiro'}</p>
                        <p className="text-[10px] text-slate-400">Assinatura do Conselheiro Responsável</p>
                    </div>
                </div>
            </PageContainer>
        );
    }

    if (mode === 'rel_ia_culto_domestico') {
        const { devResult, devProfile, igreja } = data;
        return (
            <PageContainer title="Roteiro de Culto Doméstico com IA" subtitle={`Altar Familiar - Adaptado para: ${devProfile?.replace(/_/g, ' ') || 'Família'}`}>
                <div className="space-y-6 text-slate-800 text-sm font-sans">
                    <div className="border-b border-slate-200 pb-4 text-center">
                        <h2 className="text-xl font-black text-indigo-900 uppercase tracking-tight">{devResult?.titulo_devocional}</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-rose-50/15 border border-rose-100 rounded-xl space-y-1">
                            <span className="text-[10px] font-bold text-rose-600 uppercase tracking-wider block">Leitura Bíblica Recomendada:</span>
                            <p className="font-black text-slate-800 italic">{devResult?.leitura_biblica}</p>
                        </div>

                        <div className="p-4 bg-indigo-50/15 border border-indigo-100 rounded-xl space-y-1">
                            <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">Quebra-Gelo / Atividade Inicial:</span>
                            <p className="text-slate-700 font-medium leading-relaxed">{devResult?.quebra_gelo}</p>
                        </div>
                    </div>

                    <div className="space-y-2 bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Breve Mensagem e Aplicação Doutrinária:</span>
                        <p className="font-medium text-slate-700 whitespace-pre-line leading-relaxed">{devResult?.explicacao_teologica}</p>
                    </div>

                    <div className="p-4 bg-purple-50/15 border border-purple-100 rounded-xl">
                        <span className="text-[10px] font-bold text-purple-700 uppercase block mb-1">Pergunta para Diálogo em Família:</span>
                        <p className="font-medium text-slate-700">{devResult?.pergunta_dialogo}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-emerald-50/15 border border-emerald-100 rounded-xl">
                            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block mb-1">Motivos e Oração Sugerida:</span>
                            <p className="font-medium text-slate-700">{devResult?.oracao_proposta}</p>
                        </div>

                        <div className="p-4 bg-amber-50/15 border border-amber-100 rounded-xl">
                            <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block mb-1">Desafio Prático da Semana:</span>
                            <p className="font-medium text-slate-700">{devResult?.desafio_pratico}</p>
                        </div>
                    </div>

                    <div className="pt-8 border-t border-slate-200 text-center">
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">"Eu e a minha casa serviremos ao Senhor" — Josué 24:15</p>
                    </div>
                </div>
            </PageContainer>
        );
    }

    // 9 - APOSTILAS DE TEOLOGIA (REQUISITO PROFESSOR DE TEOLOGIA)
    if (mode === 'rel_apostila') {
        const { title, level, introduction, doctrinalFoundation, biblicalReferences, practicalApplication, quiz } = data;
        return (
            <PageContainer>
                <div className="space-y-8 p-4 font-serif text-slate-800 leading-relaxed text-justify">
                    {/* Header */}
                    <div className="border-b-4 border-indigo-900 pb-4 text-center space-y-1 avoid-break">
                        <span className="text-xs font-black uppercase tracking-widest text-indigo-700 font-sans">Faculdade de Formação Teológica GIPP</span>
                        <h1 className="text-2xl font-black uppercase text-slate-900 tracking-tight">{title || "Apostila de Estudo Teológico"}</h1>
                        <span className="inline-block bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-xs font-bold font-sans uppercase tracking-wider">Grau Curricular: {level || "Avançado"}</span>
                    </div>

                    {/* Introdução */}
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold text-indigo-950 font-sans border-b border-indigo-200 pb-1 flex items-center gap-2">
                            <span className="bg-indigo-900 text-white font-sans text-xs px-2.5 py-1 rounded-md">1</span> Introdução Histórica
                        </h2>
                        <div className="text-slate-700 space-y-4 text-sm leading-loose">
                            {typeof introduction === 'string' ? (
                                introduction.split('\n').map((para: string, i: number) => para.trim() && <p key={i} className="indent-8">{para.trim()}</p>)
                            ) : (
                                introduction
                            )}
                        </div>
                    </div>

                    {/* Fundamentação Doutrinária */}
                    <div className="space-y-4 avoid-break-inside">
                        <h2 className="text-xl font-bold text-indigo-950 font-sans border-b border-indigo-200 pb-1 flex items-center gap-2 mt-8">
                            <span className="bg-indigo-900 text-white font-sans text-xs px-2.5 py-1 rounded-md">2</span> Fundamentação Doutrinária (CGADB)
                        </h2>
                        <div className="text-slate-700 space-y-4 text-sm leading-loose">
                            {typeof doctrinalFoundation === 'string' ? (
                                doctrinalFoundation.split('\n').map((para: string, i: number) => para.trim() && <p key={i} className="indent-8">{para.trim()}</p>)
                            ) : (
                                doctrinalFoundation
                            )}
                        </div>
                    </div>

                    {/* Referências Bíblicas */}
                    {biblicalReferences && biblicalReferences.length > 0 && (
                        <div className="space-y-4 avoid-break-inside">
                            <h2 className="text-xl font-bold text-indigo-950 font-sans border-b border-indigo-200 pb-1 flex items-center gap-2 mt-8">
                                <span className="bg-indigo-900 text-white font-sans text-xs px-2.5 py-1 rounded-md">3</span> Fundamentos Exegéticos e Bíblicos
                            </h2>
                            <ul className="space-y-4">
                                {biblicalReferences.map((ref: string, i: number) => (
                                    <li key={i} className="bg-slate-50 border-l-4 border-indigo-800 p-4 rounded-r-xl text-sm italic text-slate-700 shadow-xs">
                                        {ref}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Aplicação Prática */}
                    <div className="space-y-4 avoid-break-inside">
                        <h2 className="text-xl font-bold text-indigo-950 font-sans border-b border-indigo-200 pb-1 flex items-center gap-2 mt-8">
                            <span className="bg-indigo-900 text-white font-sans text-xs px-2.5 py-1 rounded-md">4</span> Aplicação Pastoral Prática
                        </h2>
                        <div className="text-slate-700 space-y-4 text-sm leading-loose">
                            {typeof practicalApplication === 'string' ? (
                                practicalApplication.split('\n').map((para: string, i: number) => para.trim() && <p key={i} className="indent-8">{para.trim()}</p>)
                            ) : (
                                practicalApplication
                            )}
                        </div>
                    </div>

                    {/* Questionário de Fixação */}
                    {quiz && quiz.length > 0 && (
                        <div className="space-y-4 avoid-break-inside page-break-before">
                            <h2 className="text-xl font-bold text-indigo-950 font-sans border-b border-indigo-200 pb-1 flex items-center gap-2 mt-8">
                                <span className="bg-indigo-900 text-white font-sans text-xs px-2.5 py-1 rounded-md">5</span> Questionário de Fixação Teológica
                            </h2>
                            <div className="space-y-6 mt-4">
                                {quiz.map((q: any, i: number) => (
                                    <div key={i} className="border border-slate-200 p-5 rounded-2xl bg-white space-y-3">
                                        <p className="font-bold text-sm text-slate-900 font-sans">QUESTÃO {i + 1}: {q.question}</p>
                                        <div className="grid grid-cols-1 gap-2 pl-4">
                                            {q.options?.map((opt: string, optIdx: number) => (
                                                <div key={optIdx} className="text-xs font-sans text-slate-700 flex items-center gap-2">
                                                    <span className="w-5 h-5 flex items-center justify-center border border-slate-300 rounded-full text-[10px] font-black shrink-0">
                                                        {String.fromCharCode(65 + optIdx)}
                                                    </span>
                                                    <span>{opt}</span>
                                                </div>
                                            ))}
                                        </div>
                                        {q.explanation && (
                                            <div className="mt-2 text-xs bg-indigo-50/50 p-3 rounded-lg border border-indigo-100/50 font-sans text-indigo-950">
                                                <span className="font-bold">Gabarito Comentado:</span> {q.explanation}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Footer */}
                    <div className="pt-12 text-center text-xs font-sans font-bold text-slate-400 uppercase tracking-widest avoid-break">
                        <p>Faculdade Teológica Integrada GIPP — Doutrina Reformada Pentecostal</p>
                    </div>
                </div>
            </PageContainer>
        );
    }

    // 10 - CIFRA DE LOUVOR & MÚSICA (MOTOR OFICIAL DE IMPRESSÃO GIPP)
    if (mode === 'rel_cifra_musica') {
        const { song, igreja } = data;
        const s = song || data.item || data;
        const semitones = typeof data.semitones === 'number' ? data.semitones : 0;
        const fontSize = typeof data.fontSize === 'number' ? data.fontSize : 13;
        const capoFret = typeof data.capoFret === 'number' ? data.capoFret : 0;
        const chordShapeKey = data.chordShapeKey || s.forma_capo || '';
        const applyCapoToChords = data.applyCapoToChords !== false;
        const rawCifra = s.letra_cifra || s.cifra || '';

        // Transposição musical do tom e da letra cifrada
        const originalTom = s.tom || 'G';
        const currentTom = semitones !== 0 ? transposeChord(originalTom, semitones) : originalTom;
        const shapeTom = (capoFret > 0 && chordShapeKey) ? chordShapeKey : (capoFret > 0 ? getCapoChordShapeKey(currentTom, capoFret) : currentTom);
        const effectiveSemi = (capoFret > 0 && applyCapoToChords) ? (semitones - capoFret) : semitones;
        const targetKey = (capoFret > 0 && applyCapoToChords) ? shapeTom : currentTom;
        const processedCifra = s.letra_cifra 
            ? s.letra_cifra 
            : (effectiveSemi !== 0 ? transposeCifraText(rawCifra, effectiveSemi, targetKey) : rawCifra);

        // Separar a cifra em blocos (estrofes, refrões, etc) para evitar cortes no meio de frases em A4
        const rawBlocks = processedCifra.split(/\n\s*\n/).filter((b: string) => b.trim().length > 0);

        return (
            <PageContainer 
                title={s.titulo || "Cifra de Louvor"} 
                subtitle={`Artista / Ministério: ${s.artista || 'Consagrado'} • Repertório Oficial de Louvor`}
            >
                <div className="space-y-6 text-slate-800">
                    {/* Barra de Metadados da Música (Tom, Capotraste, BPM, Ritmo, Pasta, Ministério) */}
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl avoid-break shadow-2xs">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="flex items-center gap-1.5 bg-indigo-50 border border-indigo-200 text-indigo-950 px-3 py-1.5 rounded-lg">
                                <span className="text-[10px] font-bold uppercase text-indigo-600">Tom:</span>
                                <span className="text-xs font-black uppercase text-indigo-900">{currentTom}</span>
                                {semitones !== 0 && (
                                    <span className="text-[9px] font-bold text-indigo-500 ml-1">
                                        (Orig: {originalTom} {semitones > 0 ? `+${semitones}` : semitones}st)
                                    </span>
                                )}
                            </div>
                            {capoFret > 0 && (
                                <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-300 text-amber-950 px-3 py-1.5 rounded-lg">
                                    <span className="text-[10px] font-bold uppercase text-amber-700">Capo:</span>
                                    <span className="text-xs font-black text-amber-900">{capoFret}ª casa</span>
                                    <span className="text-[9px] font-bold text-amber-800 bg-amber-200/80 px-1.5 py-0.5 rounded">
                                        {applyCapoToChords ? `Formas: ${shapeTom}` : `Tom Real: ${currentTom}`}
                                    </span>
                                </div>
                            )}
                            {s.bpm && (
                                <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-950 px-3 py-1.5 rounded-lg">
                                    <span className="text-[10px] font-bold uppercase text-emerald-700">Andamento:</span>
                                    <span className="text-xs font-black text-emerald-900">{s.bpm} BPM</span>
                                </div>
                            )}
                            {s.ritmo && (
                                <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-950 px-3 py-1.5 rounded-lg">
                                    <span className="text-[10px] font-bold uppercase text-amber-700">Estilo:</span>
                                    <span className="text-xs font-black text-amber-900">{s.ritmo}</span>
                                </div>
                            )}
                            {s.pasta && (
                                <div className="flex items-center gap-1.5 bg-purple-50 border border-purple-200 text-purple-950 px-3 py-1.5 rounded-lg">
                                    <span className="text-[10px] font-bold uppercase text-purple-700">Pasta:</span>
                                    <span className="text-xs font-black text-purple-900">{s.pasta}</span>
                                </div>
                            )}
                        </div>
                        <div className="text-right">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 block">
                                Ministério de Louvor & Adoração
                            </span>
                            <span className="text-[9px] font-semibold text-slate-400">
                                Emissão em {new Date().toLocaleDateString('pt-BR')} • GIPP System
                            </span>
                        </div>
                    </div>

                    {/* Blocos de Letra & Acordes Cifrados com Tamanho de Fonte Customizável */}
                    {rawBlocks.length > 0 ? (
                        <div className="space-y-4">
                            {rawBlocks.map((block: string, bIdx: number) => {
                                const lines = block.split('\n');
                                return (
                                    <div key={bIdx} className="avoid-break bg-slate-50/40 border border-slate-200/90 rounded-xl p-4 transition-all">
                                        <div 
                                            className="font-mono whitespace-pre text-slate-900 tracking-wide select-text overflow-x-auto"
                                            style={{ 
                                                fontSize: `${fontSize}px`, 
                                                lineHeight: `${Math.max(16, Math.round(fontSize * 1.55))}px` 
                                            }}
                                        >
                                            {lines.map((line: string, lIdx: number) => {
                                                const trimmed = line.trim();
                                                // Identificação de tags de seção como [Intro], [Verso], [Refrão], [Coro], [Ponte], [Solo], [Final]
                                                const isHeaderTag = /^\[.*?\]/.test(trimmed);
                                                if (isHeaderTag) {
                                                    return (
                                                        <div key={lIdx} className="font-sans font-black text-xs text-indigo-900 bg-indigo-100/80 border border-indigo-200 px-3 py-1 rounded-md inline-block my-1.5 shadow-2xs">
                                                            {line}
                                                        </div>
                                                    );
                                                }
                                                const isChords = isChordLine(line);
                                                return (
                                                    <div 
                                                        key={lIdx} 
                                                        className={isChords ? "font-bold text-indigo-700 font-mono tracking-wider" : "text-slate-900 font-mono"}
                                                    >
                                                        {line || '\u00A0'}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="avoid-break bg-slate-50 border border-slate-200 rounded-xl p-8 text-center text-slate-500 font-medium italic text-sm">
                            Nenhuma letra ou cifra cadastrada para esta música.
                        </div>
                    )}

                    {/* Observações / Rodapé do documento de música */}
                    <div className="pt-4 border-t border-slate-200 text-slate-400 text-[10px] flex justify-between items-center avoid-break font-sans">
                        <span>Arquivo de Repertório Litúrgico • Partitura & Cifra Oficial para Ensaios e Cultos</span>
                        <span>{data.igreja?.nome || 'Igreja'} • Sistema de Gestão GIPP</span>
                    </div>
                </div>
            </PageContainer>
        );
    }

    return null;
};
