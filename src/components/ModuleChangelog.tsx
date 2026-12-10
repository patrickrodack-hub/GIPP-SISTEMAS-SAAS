import React, { useState, useMemo } from 'react';
import { History, Search, X } from 'lucide-react';

interface ChangelogBullet {
    title: string;
    description: React.ReactNode;
    searchText: string;
}

interface ChangelogEntry {
    version: string;
    title: string;
    date: string;
    isCurrent?: boolean;
    accent?: 'indigo' | 'emerald' | 'amber' | 'violet' | 'rose' | 'slate';
    items: ChangelogBullet[];
    footerNote?: React.ReactNode;
    footerSearchText?: string;
}

const inlineCode =
    'font-mono text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.5 rounded';

const CHANGELOG_ENTRIES: ChangelogEntry[] = [
    {
        version: 'v15.0.0',
        title: 'GIPP Ultimate Platinum v20 • Módulo GIPP IA (Agente Analítico & Dashboards), Transparência de Tokens/Custos por Resposta, Chave API Dedicada & Badge Smartwatch/PWA',
        date: 'Dezembro 2026 (Atual)',
        isCurrent: true,
        accent: 'indigo',
        items: [
            {
                title: 'Novo Módulo GIPP IA — Assistente Operacional e Analítico em Linguagem Natural:',
                description: (
                    <>
                        Lançamento do módulo <code className={inlineCode}>GIPP IA</code> integrado aos 11 domínios reais do sistema (Financeiro, Membros, Congregações, Visitantes, Secretaria/Produtividade, EBD/Cursos, Patrimônio/Frotas, Loja Virtual, DP/RH, Missões/Kids e Usuários/Auditoria), com manutenção contínua de contexto entre perguntas complementares e insights proativos automáticos.
                    </>
                ),
                searchText:
                    'GIPP IA Assistente Analítico Linguagem Natural Chat Inteligente Contexto Insights Proativos v15.0.0',
            },
            {
                title: 'Geração Dinâmica de Dashboards, Relatórios Tabulares e Exportação PDF/Excel:',
                description:
                    'Criação sob demanda de KPIs executivos, gráficos interativos (barras, linhas, área e pizza com alternância rápida) e tabelas analíticas pesquisáveis com exportação instantânea em PDF e Excel (.xlsx).',
                searchText:
                    'Dashboards Dinâmicos Gráficos Barras Linhas Pizza KPIs Relatórios Tabulares Exportação PDF Excel xlsx',
            },
            {
                title: 'Consumo de Tokens e Valor Estimado (R$ e US$) ao Final de Cada Resposta:',
                description: (
                    <>
                        Captura de metadados reais (<code className={inlineCode}>usageMetadata</code>) exibindo ao final de cada resposta os tokens de entrada, saída, total, modelo utilizado e valor estimado em Reais (R$) e Dólares (US$), além do acumulado da conversa no rodapé do chat, no painel de auditoria e nas exportações PDF/Excel.
                    </>
                ),
                searchText:
                    'Tokens Custo Valor Resposta Reais Dólares usageMetadata Auditoria Consumo IA',
            },
            {
                title: 'Controle de Permissões Estrito, Histórico Privado & Chave API Dedicada:',
                description: (
                    <>
                        Respeito rigoroso às permissões de cada perfil autenticado (nunca retornando dados de módulos restritos), persistência privativa das conversas no Firestore, trilha de auditoria exportável e suporte à chave isolada <code className={inlineCode}>GIPP_IA_GEMINI_API_KEY</code> exclusiva para o chat sem interferir nos demais módulos.
                    </>
                ),
                searchText:
                    'Permissões Privacidade Firestore Auditoria GIPP_IA_GEMINI_API_KEY Chave Dedicada Chat',
            },
            {
                title: 'Correção do Ícone Esquerdo de Notificações (Smartwatch & PWA) e Roteamento Vercel:',
                description: (
                    <>
                        Nova badge monocromática <code className={inlineCode}>/pwa-badge-v2.png</code> entregue pelo servidor e Service Workers (<code className={inlineCode}>sw.js</code> cache v5 e <code className={inlineCode}>firebase-messaging-sw.js</code>), com rewrite oficial no <code className={inlineCode}>vercel.json</code> para exibição nítida em smartwatches, Android e desktop.
                    </>
                ),
                searchText:
                    'Smartwatch PWA Notificações Push Badge pwa-badge-v2.png Service Worker Vercel',
            },
            {
                title: 'Atualização Global da Versão & Documentação Integrada:',
                description:
                    'Elevação completa do ecossistema para GIPP v15.0.0 Ultimate Platinum v20 na tela de boot/splash, tela de login, layouts, sobre o sistema, registro de software, sentinela, manual do usuário, e-books em PDF e catálogo comercial.',
                searchText:
                    'v15.0.0 Ultimate Platinum v20 Splash Login Manual E-books Documentação',
            },
        ],
    },
    {
        version: 'v14.0.0',
        title: 'GIPP Ultimate Platinum v19 • Repertório & Cifras Integrais sem Cortes, Revista EBD Estruturada com Metadados e Central de Avisos de Atualização',
        date: 'Outubro 2026 (Anterior)',
        accent: 'slate',
        items: [
            {
                title: 'Repertório Musical e Cifras 100% Integrais (Sem Cortes):',
                description:
                    'Reestruturação e expansão profunda de todo o catálogo de canções cristãs e Harpa Cristã. Eliminação definitiva de qualquer truncamento precoce — agora todas as canções possuem introduções, todos os versos (1, 2, 3), refrões, pontes e finalizações completas.',
                searchText:
                    'Repertório Musical Cifras Integrais Harpa Cristã introduções versos refrões pontes finalizações',
            },
            {
                title: 'Auto-Upgrade Retroativo de Músicas:',
                description:
                    'Rotina automática que detecta canções salvas anteriormente em formato reduzido e as restaura para a versão integral, preservando transposições e tons musicais.',
                searchText: 'Auto-Upgrade Retroativo Músicas transposições tons musicais',
            },
            {
                title: 'Revista EBD com Metadados Completos & Exegese Sólida:',
                description:
                    'Adição de campos para Título da Revista, Trimestre, Turma, Subtítulo, Editora, Número e Título da Lição, Data da Lição e Capa Oficial (com importação do computador e busca online), gerando conteúdo didático, histórico e exegético profundo.',
                searchText:
                    'Revista EBD Metadados Exegese Título Trimestre Turma Editora Lição Capa Oficial',
            },
            {
                title: 'Janela Automática de Notificação de Atualizações:',
                description:
                    'Sistema inteligente que exibe aos usuários logados um resumo interativo com todas as novidades e melhorias aplicadas no sistema. Uma vez visualizado e fechado, não incomoda mais até que uma nova atualização seja lançada.',
                searchText: 'Janela Automática Notificação Atualizações novidades melhorias',
            },
            {
                title: 'Atualização Geral de Pacotes, Planos & Permissões:',
                description:
                    'Elevação oficial do ecossistema para GIPP v14.0.0 Ultimate Platinum v19, com manuais do usuário, e-books interativos e documentação atualizados integralmente.',
                searchText: 'Pacotes Planos Permissões Ultimate Platinum v19 manuais e-books',
            },
        ],
    },
    {
        version: 'v13.0.0',
        title: 'Auditoria SaaS de Hardware e Aparelhos Conectados em Tempo Real, Telemetria Autêntica de Rede, E-books Teológicos Dogmáticos e Consolidação Ministerial',
        date: 'Outubro 2026 (Anterior)',
        accent: 'slate',
        items: [
            {
                title: 'Auditoria de Aparelhos SaaS 100% Real (Zero Simulações):',
                description: (
                    <>
                        Eliminação total de dados de teste e simulações. Implementação de camada de telemetria baseada em persistência Firestore (<code className={inlineCode}>dispositivos_conectados</code>) com sincronização em tempo real (<code className={inlineCode}>onSnapshot</code>), heartbeat persistente a cada 60 segundos, e detecção matemática de hardware (Windows, macOS, Linux, Android, iOS, ChromeOS).
                    </>
                ),
                searchText:
                    'Auditoria Aparelhos SaaS dispositivos_conectados onSnapshot heartbeat Windows macOS Linux Android iOS ChromeOS',
            },
            {
                title: 'Resolução de IP Público & Geolocalização Física:',
                description: (
                    <>
                        Criação de endpoint backend nativo <code className={inlineCode}>/api/client-info</code> para identificação precisa do endereço IP público do cliente, provedor de internet e localização geográfica verídica, eliminando mascaramento ou faixas fictícias.
                    </>
                ),
                searchText: 'Resolução IP Público Geolocalização /api/client-info provedor',
            },
            {
                title: 'Identificação Automática de Sessão do Operador:',
                description: (
                    <>
                        Reconhecimento do dispositivo local ativo com indicador de sessão (<span className="font-semibold text-emerald-700 dark:text-emerald-400">Este Aparelho · Online Agora</span>), fornecendo clareza imediata sobre quais terminais pertencem ao próprio operador ou a outros usuários da congregação.
                    </>
                ),
                searchText: 'Identificação Automática Sessão Operador Este Aparelho Online Agora',
            },
            {
                title: 'Auditoria Multicanal de Notificações Criptografadas:',
                description:
                    'Painel de verificação de canais de transmissão push ativos: Web Push Nativo W3C (VAPID / Service Worker), Google Cloud Messaging / FCM e sessões autenticadas do Portal do Membro via PWA, com teste de transmissão e revogação remota de credenciais.',
                searchText: 'Auditoria Multicanal Notificações Web Push VAPID Service Worker FCM PWA',
            },
            {
                title: 'Pareamento Rápido via PWA e QR Code:',
                description:
                    'Modal responsivo para pareamento e conexão imediata de novos smartphones e tablets através de escaneamento de QR Code ou envio de link seguro com suporte total a Progressive Web App (PWA).',
                searchText: 'Pareamento Rápido PWA QR Code smartphones tablets',
            },
            {
                title: 'Universidade Teológica, E-books & Apostilas Dogmáticas (CGADB / CPAD):',
                description:
                    'Integração estrutural com os 24 capítulos da Declaração de Fé das Assembleias de Deus, geração de apostilas com fundamentação bíblica, histórica e aplicação prática, e-books interativos para níveis Básico, Médio e Avançado, quiz avaliativo e certificação.',
                searchText:
                    'Universidade Teológica E-books Apostilas Dogmáticas CGADB CPAD Declaração de Fé',
            },
            {
                title: 'Consolidação do Ministério de Louvor & Repertório Musical:',
                description:
                    'Transposição tonal dinâmica (+/- semitons), capotraste inteligente, auto-scroll contínuo com ajuste de velocidade, metrônomo Web Audio API e modo palco escuro (Dark Stage Mode).',
                searchText:
                    'Ministério Louvor Repertório Transposição capotraste auto-scroll metrônomo Dark Stage Mode',
            },
            {
                title: 'Atualização Geral de Pacotes, Planos & Permissões:',
                description:
                    'Homologação do Módulo de Auditoria de Aparelhos SaaS, E-books de Teologia, Loja Virtual e Louvor em todos os pacotes SaaS (Básico, Standard e Avançado), atualização da matriz de permissões de operadores e elevação global do ecossistema para GIPP v13.0.0 Ultimate Platinum v18.',
                searchText: 'Pacotes Planos Permissões Auditoria Aparelhos Loja Virtual Louvor v18',
            },
        ],
    },
    {
        version: 'v12.0.0',
        title: 'Ministério de Louvor, Repertório Musical, Cifras Dinâmicas, Capotraste Inteligente, Auto-Scroll e Leitor de Culto ao Vivo',
        date: 'Setembro 2026 (Anterior)',
        accent: 'slate',
        items: [
            {
                title: 'Auto-Scroll Contínuo com Controle de Velocidade em Tempo Real:',
                description:
                    'Implementação de rolagem automática fluida na folha de cifra com seletor de velocidades calibradas (0.5x, 1.0x, 1.5x, 2.0x e 3.0x), acionamento rápido por atalho de teclado (Barra de Espaço) e parada inteligente no final da música.',
                searchText: 'Auto-Scroll Contínuo velocidade cifra Barra de Espaço',
            },
            {
                title: 'Realce da Linha Ativa & Cursor Vertical de Foco:',
                description:
                    'Sincronização em tempo real da linha que está sendo executada pelo músico (posicionada a 30% do topo da janela) com barra vertical âmbar de foco e realce de linha, além de navegação instantânea para qualquer linha por toque/clique ou botões no dock.',
                searchText: 'Realce Linha Ativa Cursor Vertical Foco músico dock',
            },
            {
                title: 'Dock Flutuante de Controle (`CifraScrollDock`):',
                description:
                    'Barra de controle flutuante e ergonômica acessível tanto no modo janela quanto em tela cheia com status de reprodução, seletor de velocidade, contador de linha ativa e controles de navegação.',
                searchText: 'Dock Flutuante CifraScrollDock tela cheia navegação',
            },
            {
                title: 'Transposição Harmônica Inteligente & Dissonâncias:',
                description:
                    'Motor harmônico com transposição instantânea por semitons (+/-), recalculando automaticamente sustenidos, bemóis, graus de acordes e baixos invertidos (ex.: C/E, G/B, F#/A#).',
                searchText: 'Transposição Harmônica semitons sustenidos bemóis acordes',
            },
            {
                title: 'Capotraste com Cálculo de Dedilhado/Formas:',
                description:
                    'Seletor de afinação de 1ª a 7ª casa com cálculo automático de transposição inversa para violão/guitarra, exibindo as digitações reais para os músicos tocarem com facilidade.',
                searchText: 'Capotraste dedilhado violão guitarra digitações',
            },
            {
                title: 'Leitor de Culto ao Vivo (`WorshipLiveReader`) & Modo Palco:',
                description:
                    'Interface escura de alto contraste (Stage Mode) e opção em 2 colunas para tablets e palcos escuros, permitindo transição contínua entre todas as músicas da setlist do culto com atalhos de setas (esquerda/direita).',
                searchText: 'Leitor Culto ao Vivo WorshipLiveReader Stage Mode setlist',
            },
            {
                title: 'Metrônomo Sonoro e Visual Integrado:',
                description:
                    'Gerador de áudio via Web Audio API com primeiro tempo acentuado, seletor de compassos (2/4, 3/4, 4/4, 6/8), tap tempo e pulso visual síncrono.',
                searchText: 'Metrônomo Web Audio API compassos tap tempo',
            },
            {
                title: 'Atualização Geral de Pacotes, Planos & Permissões:',
                description:
                    'Homologação do Módulo de Repertório e Louvor nos planos SaaS (Standard e Avançado), atualização da matriz de permissões de operadores e elevação global do ecossistema para GIPP v12.0.0 Ultimate Platinum v17.',
                searchText: 'Pacotes Planos Permissões Repertório Louvor v17',
            },
        ],
    },
    {
        version: 'v11.0.0',
        title: 'Loja Virtual Eclesiástica, Emissão de Documentos Fiscais / DAV, Pedidos de Compra com QR Code & Janelas Interativas',
        date: 'Setembro 2026 (Anterior)',
        accent: 'slate',
        items: [
            {
                title: 'Emissão de Documentos Fiscais / DAV & Pedidos de Compra:',
                description:
                    'Motor completo de geração de Documentos Fiscais / DAV (Documento Auxiliar de Venda) e Pedidos de Compra Oficiais para a Loja Virtual da congregação. Inclui chave de acesso digital de 44 dígitos formatada, código de autenticação, discriminação de alíquotas de tributos, formas de pagamento, dados completos do comprador/igreja e QR Code para validação pública instantânea.',
                searchText: 'Documentos Fiscais DAV Pedidos Compra Loja Virtual QR Code 44 dígitos',
            },
            {
                title: 'Validação de Pagamento & Liberação Segura no Portal do Membro:',
                description:
                    'Barreira de conformidade fiscal e eclesiástica onde a Nota Fiscal / Recibo Oficial (DAV) somente fica liberada para visualização, download em PDF e impressão no Portal do Membro após a efetiva confirmação e baixa do pagamento pelo operador no painel administrativo da Loja Virtual.',
                searchText: 'Validação Pagamento Nota Fiscal Recibo Oficial DAV Portal Membro PDF',
            },
            {
                title: 'Envio Multicanal (WhatsApp, E-mail & Portal):',
                description:
                    'Notificação instantânea com mensagem formatada para WhatsApp e e-mail com dados da compra, chave de autenticação, endereço da igreja e link direto para o membro consultar o Pedido de Compra e o Documento Fiscal no portal.',
                searchText: 'Envio Multicanal WhatsApp E-mail Portal Pedido Compra',
            },
            {
                title: 'Padronização em Janelas Interativas (`InteractiveWindow`):',
                description:
                    '100% dos formulários e fluxos da Loja Virtual no Portal do Membro (Sacola de Compras, Checkout de Fechamento de Pedido, Comprovante de Pedido Realizado e Modais de Confirmação) migrados para o padrão de janelas portais flutuantes/responsivas, eliminando limitações de overflow ou corte de visualização em qualquer resolução.',
                searchText: 'Janelas Interativas InteractiveWindow Sacola Checkout Comprovante',
            },
            {
                title: 'Retaguarda Comercial & Controle de Estoque:',
                description:
                    'Painel administrativo com cadastro de produtos, controle de estoque mínimo, movimentações de entrada/saída, esteira de separação de pedidos com filtros por status e estorno automático de estoque em caso de cancelamento.',
                searchText: 'Retaguarda Comercial Controle Estoque produtos pedidos cancelamento',
            },
            {
                title: 'Atualização Geral de Pacotes, Planos & Permissões:',
                description: (
                    <>
                        Homologação da Loja Virtual e retaguarda em todos os planos SaaS (Básico, Standard e Avançado) e inclusão da permissão <code className={inlineCode}>access_loja_virtual</code> na matriz de perfis de operadores e usuários do sistema.
                    </>
                ),
                searchText: 'Loja Virtual access_loja_virtual permissões planos SaaS',
            },
        ],
    },
    {
        version: 'v10.0.0',
        title: 'Divisão Oficial Google Integração, Ícones Oficiais do Google Workspace, Selo com Pulso Ativo & Gestão de Formulários',
        date: 'Agosto 2026 (Anterior)',
        accent: 'slate',
        items: [
            {
                title: 'Divisão Exclusiva "Google Integração":',
                description:
                    'Criação de uma seção dedicada e proeminente no menu lateral administrativo, painel desktop e Portal do Membro com a logo oficial do Google (G multicolor) e badge "Autorizado", agrupando de forma harmoniosa e clara os 8 serviços integrados da suíte Google Workspace.',
                searchText: 'Google Integração Google Workspace Autorizado 8 serviços',
            },
            {
                title: 'Ícones Oficiais do Google Workspace:',
                description:
                    'Implementação de componentes de ícones vetoriais multi-cor de alta fidelidade para Google Meet, Google Sheets, Google Docs, Google Tasks, Google Calendar, Gmail Eclesiástico, Google Forms e Google Classroom em todo o sistema.',
                searchText:
                    'Ícones Google Meet Sheets Docs Tasks Calendar Gmail Forms Classroom',
            },
            {
                title: 'Selo de Autorização Interativo com Pulso & Tooltip:',
                description: (
                    <>
                        Evolução do selo <code className={inlineCode}>.google-authorized-badge</code> com iluminação suave, efeito hover glow, animação radial de pulso verde ativa e tooltip informativo sobre autenticação certificada via Google OAuth 2.0 e criptografia de ponta a ponta.
                    </>
                ),
                searchText: 'google-authorized-badge Google OAuth 2.0 criptografia',
            },
            {
                title: 'Exclusão e Gestão no Google Forms Eclesiástico:',
                description:
                    'Integração com a API do Google Drive para exclusão definitiva de formulários diretamente pelo painel administrativo, com modal de confirmação e sincronização em tempo real da listagem.',
                searchText: 'Google Forms Google Drive API exclusão formulários',
            },
            {
                title: 'Atualização Geral de Pacotes, Planos & Versão:',
                description:
                    'Homologação dos novos módulos de integração em todos os pacotes SaaS (Básico, Standard e Avançado), atualização da matriz de permissões no Módulo Desenvolvedor e elevação do ecossistema para GIPP v10.0.0 Ultimate Platinum v15.',
                searchText: 'Pacotes Planos Módulo Desenvolvedor Ultimate Platinum v15',
            },
        ],
    },
    {
        version: 'v9.5.0',
        title: 'Ícones Oficiais do GIPP Office, Modelos Eclesiásticos & Atualização Geral',
        date: 'Julho 2026',
        accent: 'slate',
        items: [
            {
                title: 'Ícones Oficiais GIPP DOCs & Planilhas:',
                description:
                    'Renovação completa da identidade visual dos aplicativos de escritório com ícones customizados inspirados no Google Docs (documento azul dobrado com linhas de texto) e Google Sheets (grade verde de planilha), aplicados nos menus, barras superiores e lançadores do sistema.',
                searchText: 'Ícones GIPP DOCs Planilhas Google Docs Sheets',
            },
            {
                title: 'Modelos de Documentos no GIPP DOCs:',
                description:
                    'Adicionado seletor com modelos eclesiásticos prontos para carregamento instantâneo (Carta de Recomendação, Ofício Pastoral Oficial, Ata de Reunião de Diretoria, Certificado de Batismo/Apresentação e Regimento Interno de Departamento).',
                searchText:
                    'Modelos Documentos GIPP DOCs Carta Recomendação Ofício Pastoral Ata Certificado Regimento',
            },
            {
                title: 'Modelos de Planilhas no GIPP Planilhas:',
                description:
                    'Integração de modelos de planilhas eclesiásticas pré-formatadas com estilos e fórmulas (Chamada e Frequência da EBD, Inventário de Patrimônio, Relatório de Fluxo de Caixa, Controle de Dízimos/Ofertas e Escala de Cultos).',
                searchText:
                    'Modelos Planilhas GIPP Planilhas EBD Patrimônio Fluxo Caixa Dízimos Escala',
            },
            {
                title: 'Atualização Geral de Versão e Documentação:',
                description:
                    'Elevação da versão do ecossistema para GIPP v9.5.0 Ultimate Platinum v14 em todos os menus, tela de boot inicial, tela de login, manuais do usuário, dossiê de licença de software e e-books.',
                searchText: 'Ultimate Platinum v14 documentação boot login manuais',
            },
        ],
    },
    {
        version: 'v9.0.0',
        title: 'Novo Tema macOS Tahoe, Drag and Drop & Opacidade de Imagem',
        date: 'Julho 2026',
        accent: 'indigo',
        items: [
            {
                title: 'Novo Papel de Parede macOS Tahoe:',
                description:
                    'Atualizamos a imagem padrão do tema macOS 26 Tahoe para um visual abstrato de raios mais condizente com a identidade do sistema.',
                searchText: 'Papel de Parede macOS 26 Tahoe',
            },
            {
                title: 'GIPP DOCs:',
                description:
                    'Novo editor de texto avançado no módulo GIPP Escritório, com estilo Google Docs e Word, suporte a formatação rica, salvamento local de arquivos .gdoc e leitura de documentos no computador.',
                searchText: 'GIPP DOCs editor texto .gdoc Escritório',
            },
            {
                title: 'GIPP Planilhas:',
                description:
                    'Novo editor de planilhas de alta performance no módulo GIPP Escritório, compatível com as fórmulas e experiência do Google Sheets e Microsoft Excel. Suporta múltiplas abas, barra de fórmulas e salvamento no formato .gplan.',
                searchText: 'GIPP Planilhas Excel Sheets .gplan fórmulas',
            },
            {
                title: 'Slider de Opacidade:',
                description:
                    'Adicionamos um controle deslizante no módulo de configuração visual que permite aos usuários ajustarem a opacidade da película de escurecimento sobre a imagem de fundo.',
                searchText: 'Slider Opacidade configuração visual fundo',
            },
            {
                title: 'Upload com Drag & Drop:',
                description:
                    'Aprimoramos o seletor de upload de papéis de parede para suportar o recurso de arrastar e soltar (drag and drop) com dicas visuais e compressão automática nativa (redução inteligente abaixo de 800KB).',
                searchText: 'Upload Drag Drop papel parede compressão 800KB',
            },
            {
                title: 'Redefinição de Fundo:',
                description:
                    'Novo botão exclusivo para remover papéis de parede customizados, restaurando a imagem de fundo oficial nativa e atrelada ao tema selecionado instantaneamente.',
                searchText: 'Redefinição Fundo remover papel parede',
            },
            {
                title: 'Atualização Consolidada de Versões:',
                description:
                    'Nova identidade sistêmica de versão 9.0.0 aplicada sincronamente nos cadernos oficiais, manuais do usuário, dossiês de auditoria, registros de software, painéis globais e módulos de versão.',
                searchText: 'Consolidada Versões 9.0.0 cadernos manuais auditoria',
            },
        ],
    },
    {
        version: 'v8.9.0',
        title: 'Módulo Interativo Gamificado & Score System',
        date: 'Julho 2026',
        accent: 'amber',
        items: [
            {
                title: 'Módulo Interativo:',
                description:
                    'Implementação completa de novos minigames no Portal do Membro ("Tetris" e "Show do Cristão"). Inclui painel direcional flutuante arrastável (drag and drop) nativo do React, suportando dispositivos móveis e desktop.',
                searchText: 'Módulo Interativo minigames Tetris Show do Cristão drag drop',
            },
            {
                title: 'Gamificação Teológica:',
                description:
                    'Show do Cristão estruturado nos 24 capítulos da Declaração de Fé (CPAD/CGADB) para avaliação do conhecimento com exibição de placares instantâneos.',
                searchText: 'Gamificação Teológica Show do Cristão CPAD CGADB 24 capítulos',
            },
            {
                title: 'Placares & LocalStorage:',
                description:
                    'Pontuações centralizadas na pergunta atual ("Nível Atual vs Recorde") e tabelas fixadas (Pontuação Atual, Nível e Melhor Pontuação - "Pts") salvas localmente sem sobrecarga no servidor.',
                searchText: 'Placares LocalStorage Recorde Pontuação',
            },
            {
                title: 'Integração de Planos & Permissões:',
                description: (
                    <>
                        Lançamento do novo pacote de permissão <code className={inlineCode}>access_interativo</code> em todos os planos (Básico, Standard e Avançado) e grupos de acesso de membros.
                    </>
                ),
                searchText: 'access_interativo planos permissões',
            },
            {
                title: 'E-Book & Manual do Usuário:',
                description:
                    'Matriz do e-book comercial e governamental do GIPP atualizada para cobrir detalhadamente as orientações de gamificação.',
                searchText: 'E-Book Manual Usuário gamificação',
            },
        ],
    },
    {
        version: 'v8.8.0',
        title: 'Revistas Interativas IA, Gestão Avançada de Usuários & Experiência Imersiva',
        date: 'Julho 2026',
        accent: 'emerald',
        items: [
            {
                title: 'Módulo de Revistas Interativas IA:',
                description:
                    'Lançamento do novo leitor de revistas teológicas e acadêmicas (EBD) integrado ao fluxo da Secretaria Eclesiástica, com folheamento 3D realista, transição de escala fluida e controles integrados.',
                searchText: 'Revistas Interativas IA EBD folheamento 3D Secretaria',
            },
            {
                title: 'Experiência de Leitura Imersiva (Fullscreen):',
                description:
                    'Suporte completo à leitura em tela cheia com overlay com z-index máximo, ajuste responsivo a resoluções desktop e mobile, e gestos de toque (swipe) para virar as páginas horizontalmente.',
                searchText: 'Leitura Imersiva Fullscreen swipe páginas',
            },
            {
                title: 'Matriz de Permissões Refinada:',
                description: (
                    <>
                        Inclusão nativa de <code className={inlineCode}>access_revistas_interativas</code> na matriz de perfis (Pastores, Secretários, Administradores, Superintendentes e Auxiliares) e distribuição nos pacotes de planos (Standard e Avançado).
                    </>
                ),
                searchText: 'access_revistas_interativas permissões perfis',
            },
            {
                title: 'Indicador de Performance:',
                description:
                    'Indicador de carregamento (spinner) integrado ao leitor de revistas, garantindo feedback imediato de renderização de PDFs.',
                searchText: 'Indicador Performance spinner PDFs',
            },
        ],
    },
    {
        version: 'v8.7.0',
        title: 'Governança Eclesiástica Estendida, Controle de Restrições Unificadas & Matriz de Recursos Avançados',
        date: 'Julho 2026 (Anterior)',
        accent: 'indigo',
        items: [
            {
                title: 'Matriz de Permissões de Planos Refinada:',
                description:
                    'Alinhamento estrito dos 42 módulos da GIPP nos pacotes Básico, Standard e Avançado, incluindo os novos módulos de Universidade Teológica e EAD de Capacitação de forma nativa no painel de liberação de planos e faturamento.',
                searchText: 'Matriz Permissões Planos 42 módulos Universidade Teológica EAD',
            },
            {
                title: 'Governança de Usuários Modulados (32 Módulos):',
                description:
                    'Novo barramento de restrição de segurança no nível modulado, permitindo que a liderança restrinja ou libere individualmente o acesso à Universidade Teológica GIPP, EAD Cursos, Ministério da Família e todos os outros módulos de apoio.',
                searchText: 'Governança Usuários Modulados 32 módulos Ministério Família',
            },
            {
                title: 'Manual do Usuário Expandido:',
                description:
                    'Atualização completa da Central de Ajuda com o detalhamento operacional, guias de acesso rápido e boas práticas para todos os novos recursos integrados da Universidade Teológica e EAD.',
                searchText: 'Manual Usuário Expandido Central Ajuda',
            },
            {
                title: 'Estabilização da Inicialização (Boot Long Polling):',
                description:
                    'Atualização do driver de rede do Firebase Firestore para habilitar o modo experimental de Long Polling e persistência em segundo plano, garantindo acesso estável ao sistema e eliminando falhas de conexão de rede em ambientes sob iFrame.',
                searchText: 'Estabilização Boot Long Polling Firebase Firestore iFrame',
            },
        ],
    },
    {
        version: 'v8.6.0',
        title: 'Finanças de Alta Paridade, Reconciliação Bancária & Exportador Universitário PDF',
        date: 'Junho 2026 (Anterior)',
        accent: 'indigo',
        items: [
            {
                title: 'Paridade Adaptativa DDA vs Razão:',
                description:
                    'Algoritmo de cálculo de score dinâmico que cruza valores, datas e devedores reais para estabelecer índice percentual de acurácia em conciliações contábeis.',
                searchText: 'Paridade Adaptativa DDA Razão conciliações contábeis',
            },
            {
                title: 'Auto-Conciliação Multi-Lote:',
                description:
                    'Execução inteligente de transações em massa para todas as guias e faturas com conformidade e fidelidade igual ou superior a 90%.',
                searchText: 'Auto-Conciliação Multi-Lote transações faturas',
            },
            {
                title: 'Alerta de Liquidez Eclesiástica & DDA:',
                description:
                    'Painel de cobertura líquida do DDA vs Entradas Reais, integrado a gráficos de fluxo semanais no portal do tesoureiro.',
                searchText: 'Liquidez Eclesiástica DDA portal tesoureiro',
            },
            {
                title: 'Compilador Teológico & Download PDF Autônomo:',
                description:
                    'Exportação de apostilas para arquivos PDF de alta resolução com capas acadêmicas unificadas da CGADB, referências bíblicas estruturadas e gabaritos comentados baseados em jsPDF.',
                searchText: 'Compilador Teológico PDF CGADB jsPDF apostilas',
            },
        ],
    },
    {
        version: 'v8.5.0',
        title: 'Universidade Teológica Assembleiana & Compilador IA com Rigor Canônico',
        date: 'Junho 2026 (Anterior)',
        accent: 'emerald',
        items: [
            {
                title: 'Universidade Teológica Integrada:',
                description:
                    'Lançamento do novo ecossistema eclesiástico-educacional focado na formação dogmática das Assembleias de Deus no Brasil, estruturado com Grade Curricular em três níveis (Básico, Médio e Avançado) e rastreamento de progresso por módulo.',
                searchText: 'Universidade Teológica Assembleias de Deus Básico Médio Avançado',
            },
            {
                title: 'Compilador Teológico por IA:',
                description:
                    'Motor inteligente alimentado com as doutrinas canônicas que respeitam integralmente os 24 capítulos da Declaração de Fé da CGADB, com proteção estrita contra conceitos evolucionistas. Gera apostilas completas incluindo referências exegéticas, introdução, aplicação e quizzes automatizados, com mecanismo de autorreparo de sintaxe JSON contra quebras e aspas indesejadas.',
                searchText: 'Compilador Teológico IA Declaração de Fé CGADB apostilas JSON',
            },
            {
                title: 'Caderno & Cadastramento de Anotações:',
                description:
                    'Novo bloco interativo para elaboração de resumos e anotações teológicas com salvamento persistente robusto por lição via localStorage e módulo centralizado de exportação imediata para arquivos físicos .TXT para amparo no púlpito.',
                searchText: 'Caderno Anotações teológicas localStorage TXT púlpito',
            },
        ],
    },
    {
        version: 'v8.4.0',
        title: 'Otimização SaaS: Relação de Pacotes & Governança de Usuários',
        date: 'Junho 2026 (Anterior)',
        accent: 'indigo',
        items: [
            {
                title: 'Atualização de Malha de Pacotes:',
                description:
                    'Nova redistribuição dos planos (Básico, Standard, Avançado), incluindo novos escopos como Amparo Legal, Auditoria, Salinha Kids, Lixeira e Registro de Software nativamente categorizados.',
                searchText: 'Malha Pacotes Amparo Legal Auditoria Salinha Kids Lixeira Registro Software',
            },
            {
                title: 'Restrições e Presets de Usuários:',
                description:
                    'Ampliação das predefinições de regras (Pastores, Secretários, Administradores), unificando permissões de EBD, Salinha Kids, Backups e Recursos de Proteção.',
                searchText: 'Restrições Presets Usuários Pastores Secretários Administradores',
            },
            {
                title: 'Estabilização do Login Multidispositivo:',
                description:
                    'Correção no redirecionamento responsivo para priorização coesa do APP e PWA do dispositivo cliente em vez de renderizações exclusivas da web.',
                searchText: 'Login Multidispositivo APP PWA redirecionamento',
            },
        ],
    },
    {
        version: 'v8.3.0',
        title: 'Divisão Eclesiástica Jurídica: Amparo Constitucional & Registro do Software',
        date: 'Junho 2026',
        accent: 'violet',
        items: [
            {
                title: 'Módulo Amparo Constitucional Dedicado:',
                description:
                    'Biblioteca estendida de direito eclesiástico com índice de proteção apostólica, banco de acórdãos, jurisprudências completas e artigos jurídicos prontos para orientação e amparo à liberdade de doutrina.',
                searchText: 'Amparo Constitucional direito eclesiástico jurisprudências',
            },
            {
                title: 'Módulo Registro do Software Separado:',
                description:
                    'Divisão principal dedicada especificamente às bases normativas de tecnologia (Lei nº 9.609/98) e conformidade LGPD.',
                searchText: 'Registro Software Lei 9.609/98 LGPD',
            },
            {
                title: 'Certidão de Ativo e Titularidade INPI:',
                description:
                    'Geração autônoma de certificados eletrônicos oficiais de regularidade tecnológica, prontos para salvamento em PDF e impressão.',
                searchText: 'Certidão Ativo Titularidade INPI PDF impressão',
            },
            {
                title: 'Blindagem Digital & LGPD:',
                description:
                    'Diretrizes estritas de criptografia ativa para dízimos, auditoria de acessos e trilhas de auditoria para o ministério.',
                searchText: 'Blindagem Digital LGPD criptografia dízimos auditoria',
            },
        ],
    },
    {
        version: 'v8.2.0',
        title: 'Planilha de Apontamento Individual Rápido & Espelho de Ponto',
        date: 'Junho 2026',
        accent: 'indigo',
        items: [
            {
                title: 'Planilha de Apontamento Rápido:',
                description:
                    'Lançamento direto e em lote de todas as batidas e registros de entrada, saída e intervalos em um formato dinâmico de Grid de Planilha, facilitando fechamentos mensais de forma ágil.',
                searchText: 'Planilha Apontamento Rápido batidas ponto',
            },
            {
                title: 'Autopreenchimento Inteligente:',
                description:
                    'Autopreenchimento de toda a jornada semanal com apenas um clique por meio do motor de escalas padrão vinculadas a cada colaborador.',
                searchText: 'Autopreenchimento jornada semanal escalas colaborador',
            },
            {
                title: 'Controle de Abonos & Faltas:',
                description:
                    'Gestão facilitada para assinalar e justificar de forma assertiva as folgas semanais (DSR), atestados médicos, e faltas com dedução automatizada no banco de horas.',
                searchText: 'Abonos Faltas DSR atestados banco de horas',
            },
            {
                title: 'Sincronização e Consolidação de Jornadas:',
                description:
                    'Consolidação criptografada das batidas rápidas diretamente na base geral de folhas para transmissão precisa nos leiautes do eSocial.',
                searchText: 'Consolidação Jornadas folha eSocial',
            },
        ],
    },
    {
        version: 'v8.1.0',
        title: 'Entrega Final: eSocial SST S-2220 & S-2240',
        date: 'Junho 2026',
        accent: 'emerald',
        items: [
            {
                title: 'eSocial Fase 4 Integrado (SST):',
                description:
                    'Transmissão certificada de exames ocupacionais (ASO S-2220), Comunicação de Acidente de Trabalho (CAT S-2210) e cadastros de riscos (LTCAT S-2240) homologada e ativa.',
                searchText: 'eSocial Fase 4 SST ASO S-2220 CAT S-2210 LTCAT S-2240',
            },
            {
                title: 'Plano de Contas Eclesiástico:',
                description:
                    'Novo plano estrutural contábil sob as diretrizes do Terceiro Setor e eSocial, consolidando contabilidades de caixas, prebendas, dízimos, despesas administrativas e comissões.',
                searchText: 'Plano Contas Eclesiástico Terceiro Setor prebendas',
            },
            {
                title: 'Controle de Ponto Ocupacional Completo:',
                description:
                    'Módulo prático de jornada integrado com o eSocial, possibilitando lançamentos avulsos de folha e espelhos de ponto automáticos com apuração de horas de pastores e prepostos.',
                searchText: 'Controle Ponto Ocupacional espelhos de ponto pastores',
            },
            {
                title: 'Ativação da Licença de Produção Máxima:',
                description:
                    'O software GIPP agora atua sem qualquer limitação em toda a malha tributária e contábil brasileira para entidades eclesiásticas.',
                searchText: 'Licença Produção Máxima tributária contábil',
            },
        ],
    },
    {
        version: 'v8.0.0',
        title: 'Versão Completa do Sistema (SaaS Platinum Enterprise)',
        date: 'Junho 2026',
        accent: 'indigo',
        items: [
            {
                title: 'Sincronização Unificada de Módulos:',
                description:
                    'Integração plena e em tempo real entre a Secretaria Integrada, Departamento de Pessoal/Contabilidade, Gestão Financeira blindada, Escola Bíblica Dominical (EBD), Salinha Kids e o Portal do Membro.',
                searchText: 'Sincronização Unificada Secretaria DP Contabilidade Financeiro EBD Salinha Kids Portal',
            },
            {
                title: 'Lixeira & Recuperação de Dados:',
                description:
                    'Sistema completo de segurança contra perdas com lixeira inteligente integrada, permitindo restaurar colaboradores, membros, dízimos e cadastros excluídos com um clique.',
                searchText: 'Lixeira Recuperação Dados restaurar',
            },
            {
                title: 'Otimização de Cache e Rendimento:',
                description:
                    'Limpeza ativa de Service Workers e cache do navegador ao inicializar o GIPP, reduzindo drasticas falhas de carregamento e provendo atualizações imediatas do servidor.',
                searchText: 'Cache Rendimento Service Workers navegador',
            },
            {
                title: 'Identidade Corporativa e Rodapés Dinâmicos:',
                description:
                    'Painel de Configurações Globais unificado com controle estrito de acessos, presets de rodapé nos temas Light, Dark e Glassmorphism, e controle de mídias otimizado.',
                searchText: 'Identidade Corporativa Rodapés Dinâmicos Configurações Globais',
            },
        ],
    },
    {
        version: 'v7.1.0',
        title: 'Bíblia de Estudos Offline NVI (Edição do Pregador) & Prefetch Inteligente EBD',
        date: 'Junho 2026',
        accent: 'amber',
        items: [
            {
                title: 'Bíblia de Estudos Offline:',
                description:
                    'Suporte nativo completo para estudos bíblicos offline. Permite baixar livros inteiros de forma assíncrona, sincronizando e cacheando os esboços, comentários e versículos diretamente no banco IndexedDB para leitura segura sem internet, incluindo progresso de download e marcadores visuais.',
                searchText: 'Bíblia Estudos Offline NVI IndexedDB versículos',
            },
            {
                title: 'Pré-carregamento (Prefetch) Inteligente:',
                description:
                    'Pré-carregamento automático de mídias e capas das lições da EBD em segundo plano ao acessar o portal, zerando o tempo de renderização e garantindo transições instantâneas entre revistas.',
                searchText: 'Prefetch capas lições EBD revistas',
            },
            {
                title: 'Otimização de Carregamento Assíncrono:',
                description:
                    'Implementação de delay inteligente para inicializar rotinas em segundo plano, priorizando o render crítico da interface principal para melhor experiência do usuário (FCP).',
                searchText: 'Carregamento Assíncrono FCP performance',
            },
        ],
    },
    {
        version: 'v7.0.0',
        title: 'Motor de Configurações Globais, Rodapés Dinâmicos Unificados & Redimensionamento de Modais',
        date: 'Junho 2026',
        accent: 'indigo',
        items: [
            {
                title: 'Configurações Globais Unificadas:',
                description:
                    'Novo painel central para controle de identidade institucional (E-mail com verificação sintática, WhatsApp formatado, link do site oficial, redes sociais e chave Pix) replicado automaticamente para toda a plataforma e fluxos dos fiéis.',
                searchText: 'Configurações Globais identidade WhatsApp Pix redes sociais',
            },
            {
                title: 'Rodapés Inteligentes Customizáveis:',
                description:
                    'Rodapé padrão de visualização responsivo, incluindo gerenciador de visibilidade de módulos (redes sociais, chave Pix, aviso de isenção legal e endereço) com 3 presets visuais de variantes (Glass, Light e Dark).',
                searchText: 'Rodapés Customizáveis variantes Glass Light Dark',
            },
            {
                title: 'Redimensionamento e Unidade de Telas:',
                description:
                    'Nova calibração das dimensões de exibição e edição dos módulos de Boletins Informativos Semanais e lições interativas EBD, adotando as mesmas dimensões ideais do formulário principal de Agenda de Eventos (max-w-2xl e limite 90vh) para coesão estética e ergonomia.',
                searchText: 'Redimensionamento Boletins EBD Agenda Eventos modais',
            },
        ],
    },
    {
        version: 'v6.9.0',
        title: 'Agendamento Automático de Push Reminders para Eventos & Modo Leitura do Boletim em Glassmorphism',
        date: 'Junho 2026',
        accent: 'slate',
        items: [
            {
                title: 'Lembretes Push Automatizados:',
                description:
                    'Disparo automático e inteligente de notificações push para membros confirmados/inscritos em eventos da agenda 24 horas antes do início da atividade.',
                searchText: 'Lembretes Push Eventos 24 horas',
            },
            {
                title: 'Modo Leitura Glassmorphism:',
                description:
                    'Nova experiência de leitura fluida no Boletim Digital, permitindo expandir detalhes, informativos e cultos através de um modal com efeito vidro fosco de alta fidelidade sem sair do feed.',
                searchText: 'Modo Leitura Boletim Digital modal',
            },
            {
                title: 'Verificação Periódica Robusta:',
                description:
                    'Monitoramento de segundo plano contínuo e programável no servidor Express que audita agendamentos a cada 30 minutos e despacha as mensagens de forma resiliente.',
                searchText: 'Express 30 minutos agendamentos',
            },
        ],
    },
    {
        version: 'v6.8.0',
        title: 'Chaves VAPID Customizadas, Sincronização Nativa de Notificações & Estabilização Geral do Push',
        date: 'Junho 2026',
        accent: 'slate',
        items: [
            {
                title: 'Chaves VAPID Customizadas:',
                description:
                    'Integração flexível com chaves de criptografia sob medida nas configurações do servidor.',
                searchText: 'Chaves VAPID criptografia servidor',
            },
            {
                title: 'Sincronização Nativa de Dispositivos:',
                description:
                    'Mapeamento transparente de inscrições de push integradas com a persistência em tempo real para recebimento imediato de escalas e avisos.',
                searchText: 'Sincronização Dispositivos push escalas avisos',
            },
            {
                title: 'Compatibilidade Ampliada:',
                description:
                    'Comunicação otimizada direto com os celulares de obreiros e membros sem a dependência exclusiva do FCM.',
                searchText: 'Compatibilidade celulares obreiros FCM',
            },
        ],
    },
    {
        version: 'v6.7.0',
        title: 'Painel de Relatório Kids, Notificações Ativas, Gráficos de Ocupação & Manual E-Book Expandido',
        date: 'Julho 2026',
        accent: 'emerald',
        items: [
            {
                title: 'Painel de Relatório Salinha Kids:',
                description:
                    'Novo portal consolidado estatístico de ocorrências para coordenadores com agrupamentos Diários/Semanais e exportação instantânea em PDF timbrado para amparo contábil ou fiscal.',
                searchText: 'Relatório Salinha Kids PDF timbrado',
            },
            {
                title: 'Notificações Push / Alertas Ativos:',
                description:
                    'Engrenagem síncrona integrada à navegação que sinaliza incidentes urgentes imediatamente aos pais via sino e som e alarmes de síntese de voz.',
                searchText: 'Notificações Alertas Ativos síntese de voz',
            },
            {
                title: 'Mapeamento de Ocupação Semanal:',
                description:
                    'Gráfico de barras bidimensional acumulado baseado em Recharts que exibe a oscilação de classes por faixas etárias de menores nas reuniões em painéis master.',
                searchText: 'Ocupação Semanal Recharts gráfico barras',
            },
            {
                title: 'E-Book unificado de Governança Estendida:',
                description:
                    'Manual completo atualizado offline do usuário cobrindo Salinha Kids, EBD, Cursos de Capacitação EAD com quiz, Missões em Kanban e Liturgias Pastorais, pronto para visualização responsiva e exportações em e-books PDF com capas.',
                searchText: 'E-Book Governança Salinha Kids EBD EAD Missões Kanban Liturgias',
            },
        ],
    },
    {
        version: 'v6.6.0',
        title: 'Escola Bíblica Dominical (EBD) Interativa, Dashboard de Desempenho & Inteligência Teológica',
        date: 'Junho 2026',
        accent: 'rose',
        items: [
            {
                title: 'Controle de Chamada Interativo (Presença):',
                description:
                    'Novo console interativo para preenchimento de frequência de aulas, integrando o controle de Bíblia, revista e oferta, além do comportamento autocompensador de engajamento do aluno.',
                searchText: 'Chamada Interativo Presença EBD Bíblia revista oferta',
            },
            {
                title: 'Gráfico Analítico de Frequência:',
                description:
                    'Gráfico de área moderno baseado em Recharts, demonstrando a oscilação de presença de alunos ao longo das últimas lições dominicais na barra de métricas.',
                searchText: 'Gráfico Analítico Frequência Recharts',
            },
            {
                title: 'Campanha de Integração de Membros:',
                description:
                    'Algoritmo de cruzamento inteligente que aponta em tempo real alunos e oficiais da igreja que estão ativos, mas sem matrícula ou chamada registradas na EBD, oferecendo atalho de matrícula fácil.',
                searchText: 'Campanha Integração Membros matrícula EBD',
            },
            {
                title: 'Fichas e Status Dominical de Aproveitamento:',
                description:
                    'Cartões didáticos individuais informando taxa de presença, assiduidade de Bíblias, materiais e ofertas, classificando-os sob distinções honorárias como "Aluno Ouro", "Aluno Prata" e "Aluno Bronze".',
                searchText: 'Aluno Ouro Prata Bronze aproveitamento',
            },
            {
                title: 'Inteligência Teológica & Gerador de Dinâmicas:',
                description:
                    'Módulo cognitivo impulsionado por IA (Gemini) para elaborar dinâmicas de 10 minutos, perguntas do professor e quebra-gelos para as lições em estudo, salvando o roteiro em PDF estilizado ou formatado para envio direto via WhatsApp.',
                searchText: 'Inteligência Teológica Gerador Dinâmicas Gemini PDF WhatsApp',
            },
            {
                title: 'Filtros Avançados e Caixa Financeiro de Missões:',
                description:
                    'Painel de consulta cronológica para o livro caixa de missões, com badges consolidados de entradas, saídas, repasses e saldos residuais por período selecionado.',
                searchText: 'Caixa Financeiro Missões entradas saídas repasses',
            },
        ],
    },
    {
        version: 'v6.5.0',
        title: 'Manual de Bordo Integrado, Matriz de Recursos SaaS & Segurança de Acessos Orbital',
        date: 'Junho 2026',
        accent: 'slate',
        items: [
            {
                title: 'Manual Interativo GIPP:',
                description:
                    'Desenvolvimento e acoplamento do Manual do Usuário oficial, composto por 26 tópicos dedicados que explicam as capacidades, regras e fluxos de cada módulo operacional do software de forma fluida.',
                searchText: 'Manual Interativo GIPP 26 tópicos',
            },
            {
                title: 'Segurança & Usuários com Design Orbital:',
                description:
                    'Redesenho integral da ficha cadastral de "Usuários & Níveis". Implementação de layout Glassmorphism com elementos em órbita holográfica, brasão de segurança em rotação, campos de atalho rápido e isolamento absoluto de z-index via Portrais do React (createPortal) no escopo do body.',
                searchText: 'Segurança Usuários Níveis Design Orbital createPortal',
            },
            {
                title: 'Matriz de Ativação de Módulos (SaaS):',
                description:
                    'Nova tabela panorâmica e ativa no módulo do desenvolvedor, demonstrando visualmente a liberação, status e dotação de recursos por classificação contratual (Planos Básico, Standard e Avançado) em tempo real.',
                searchText: 'Matriz Ativação Módulos SaaS desenvolvedor',
            },
            {
                title: 'Vitrine de Ecossistema de Software:',
                description:
                    'Expansão técnica substancial do módulo "Sobre", promovendo o detalhamento dinâmico de 10 motores e subsistemas tecnológicos que dão solidez, alta redundância e velocidade ao GIPP Gold Edition.',
                searchText: 'Vitrine Ecossistema Sobre 10 motores Gold Edition',
            },
        ],
    },
    {
        version: 'v6.4.0',
        title: 'Arquitetura Modular de Cursos, Certificados de Alta Resolução & Formulários Unificados',
        date: 'Junho 2026',
        accent: 'slate',
        items: [
            {
                title: 'Modularização de Dados de Cursos:',
                description: (
                    <>
                        Transferência e descentralização da pesada estrutura do banco de dados de cursos, ementas de perguntas de quiz e mídias de <code className={inlineCode}>src/App.tsx</code> para o módulo <code className={inlineCode}>/src/components/ModuleCoursesData.tsx</code>. Otimização que reduz o tamanho do pacote principal, tornando o sistema infinitas vezes mais suave, rápido e leve.
                    </>
                ),
                searchText: 'Modularização Cursos ModuleCoursesData quiz',
            },
            {
                title: 'Certificados HD e Resolução de Camadas:',
                description:
                    'Implementação de portal de renderização (React Portals) para os certificados oficiais de conclusão e visualizadores de PDF, operando com empilhamento z-index seguro a nível de body, contornando sobreposições na impressão e garantindo downloads imaculados em alta resolução.',
                searchText: 'Certificados HD React Portals PDF impressão',
            },
            {
                title: 'Unificação de Envio e Mensagens de Incentivo:',
                description:
                    'Padronização do formulário de correspondência e mensagens de felicitação aos estudantes no módulo de EAD, unificando a experiência visual com a mesma linguagem premium dos demais cadastros do sistema.',
                searchText: 'Mensagens Incentivo estudantes EAD',
            },
        ],
        footerNote: (
            <div className="mt-4 p-3.5 bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/60 rounded-xl text-xs text-indigo-800 dark:text-indigo-200 leading-relaxed">
                <strong className="font-bold">Solicitante Oficial:</strong> O desenvolvimento e as atualizações do módulo de Acompanhamento de Cursos e Capacitações EAD foram idealizados e solicitados pelo{' '}
                <span className="underline decoration-indigo-400 dark:decoration-indigo-500 decoration-2 font-bold text-indigo-900 dark:text-indigo-100">
                    Pb. Deivison Pessoa
                </span>.
            </div>
        ),
        footerSearchText: 'Solicitante Oficial Pb. Deivison Pessoa Cursos Capacitações EAD',
    },
    {
        version: 'v6.3.0',
        title: 'Rename da Mentoria Acadêmica, Novo Curso Apologético CPAD & Gremiação',
        date: 'Junho 2026',
        accent: 'slate',
        items: [
            {
                title: 'Módulo EAD Cursos de Capacitação:',
                description:
                    'Alteração formal do nome do antigo módulo de "Acompanhar Alunos" para "EAD Cursos de Capacitação", alinhando o sistema de mentoria com propostas pedagógicas modernas e interativas.',
                searchText: 'EAD Cursos Capacitação Acompanhar Alunos',
            },
            {
                title: 'Lições Bíblicas em Defesa da Fé:',
                description:
                    'Inserção do novo curso curricular baseado na clássica obra de apologética do comentarista Esequias Soares (Editora CPAD). O curso possui 10 módulos doutrinários completos cobrindo defesa teísta, inerrância bíblica, doutrina da Trindade e refutação de seitas contemporâneas com quizes de 5 perguntas.',
                searchText: 'Lições Bíblicas Defesa da Fé Esequias Soares CPAD apologética',
            },
            {
                title: 'Integração com Gremiação:',
                description:
                    'Implementação do suporte a dotação de mérito e gremiações estritas de conclusão de curso para os graduados em "Defesa da Fé", sincronizando as credenciais com o banco de dados.',
                searchText: 'Gremiação mérito Defesa da Fé credenciais',
            },
        ],
    },
    {
        version: 'v6.2.0',
        title: 'Isolamento Estrito de Impressão (Print Isolation) & Correção de PDF',
        date: 'Junho 2026',
        accent: 'slate',
        items: [
            {
                title: 'Impressão Limpa e Isolada:',
                description:
                    'Reestruturação da regra CSS @media print para garantir que apenas o conteúdo do documento (Relatórios, Carnês, Liturgias) seja exibido. Todo o restante da interface (Menús, Botões, Modais) é removido do spooler de renderização garantindo folhas em branco apenas com as informações centrais injetadas.',
                searchText: 'Impressão Isolada @media print Relatórios Carnês Liturgias spooler',
            },
        ],
    },
    {
        version: 'v6.1.0',
        title: 'Planeamento Litúrgico Completo, Séries de Sermões & Sistema de Bloqueio de Duplicados (Anti-Duplicidade)',
        date: 'Maio 2026',
        accent: 'slate',
        items: [
            {
                title: 'Mapeamento Litúrgico & Séries de Sermões:',
                description:
                    'Novo módulo interativo no Portal do Pastor para planeamento completo de cultos. Permite gerenciar temas de mensagens, designar dirigentes da liturgia, pregadores, leituras bíblicas oficiais, gerenciar playlists detalhadas de cânticos (hinos de louvor) e adicionar esboços ou resumos homiléticos das pregações compartilhadas, com suporte técnico a impressão física direta.',
                searchText: 'Mapeamento Litúrgico Séries Sermões Portal Pastor cultos homiléticos',
            },
            {
                title: 'Prevenção e Bloqueio de Registros Duplicados:',
                description:
                    'Auditoria ativa no momento de novos cadastros e edições. Agora, o sistema previne de forma automática dupla inserção de membros (com mesmo Nome ou CPF), logins redundantes de usuários na plataforma, múltiplos fornecedores com o mesmo CNPJ, classes duplicadas na EBD ou centros de custos idênticos, emitindo alertas imediatos.',
                searchText: 'Anti-Duplicidade Registros Duplicados CPF CNPJ',
            },
            {
                title: 'Estabilização do Banco em Tempo Real:',
                description:
                    'Sincronização automatizada da coleção de liturgias pastorais (pastor_liturgias) no Firestore para persistência de dados fidedigna com os membros.',
                searchText: 'pastor_liturgias Firestore',
            },
        ],
    },
    {
        version: 'v6.0.0',
        title: 'Spooler de Multi-Páginas, Injetor On-The-Fly, Resoluções de Conflitos & Refatoração Geral',
        date: 'Maio 2026',
        accent: 'slate',
        items: [
            {
                title: 'Injetor de Estilos de Impressão On-The-Fly (`DynamicPrintStyles`):',
                description:
                    'Criação de um gerador dinâmico de folhas de estilo injetadas em tempo de execução. Lê o estado de rotação (Retrato/Paisagem), as margens personalizadas e o tipo de viewport para anular conflitos no motor do navegador nativo.',
                searchText: 'DynamicPrintStyles Retrato Paisagem margens impressão',
            },
            {
                title: 'Resolução da Margem Dupla de Impressão Física:',
                description:
                    'Correção definitiva do bug onde as margens nativas do spooler de impressão somavam-se ao preenchimento interno do documento (.doc-padding). Criamos regras de reset no cabeçalho do spooler que limpam os paddings internos de forma fluida durante a impressão real.',
                searchText: 'Margem Dupla .doc-padding spooler',
            },
            {
                title: 'Aprimoramento de Renderização de Multi-Páginas (PDF):',
                description:
                    'Reengenharia no cálculo de avanço e quebra de página de imagens no exportador PDF para evitar listras ou cortes de textos no rodapé, aumentando a estabilidade do utilitário de relatórios consolidados de alta densidade.',
                searchText: 'Multi-Páginas PDF quebra página relatórios',
            },
            {
                title: 'Correção de Bloqueio Cross-Origin por Sandbox:',
                description:
                    'Remoção de incompatibilidades críticas de renderizadores de iframe em navegadores móveis, centralizando as chamadas diretamente no motor do spooler do sistema operacional através de acionamento nativo window.print().',
                searchText: 'Cross-Origin Sandbox window.print',
            },
            {
                title: 'Varredura e Auditoria do Código:',
                description:
                    'Análise profunda de integridade geral do sistema, remoção de redundâncias de estilos, linting bem-sucedido e estabilização de estado local sem vazamento de memória.',
                searchText: 'Varredura Auditoria Código linting',
            },
        ],
    },
    {
        version: 'v5.9.0',
        title: 'Escala de Impressão Dinâmica, Margens ABNT & Impressão Física Blindada',
        date: 'Maio 2026',
        accent: 'slate',
        items: [
            {
                title: 'Ajustar à Largura (Auto-Fit Inteligente):',
                description:
                    'Algoritmo adaptativo avançado integrado na tela de impressão. Ele lê e avalia elementos que transbordam horizontalmente (tabelas e grids longos) e reduz as dimensões do documento na proporção exata necessária para encaixá-lo nas margens físicas da página A4 sem cortes de texto ou de bordas.',
                searchText: 'Auto-Fit Largura A4 impressão',
            },
            {
                title: 'Seletor de Margens Reguláveis:',
                description: (
                    <>
                        Suporte completo no spooler para pré-escolha da margem física ideal do documento (<span className="italic">Margem ABNT 20mm/15mm, Moderada 15mm/10mm ou Estreita 10mm/5mm</span>).
                    </>
                ),
                searchText: 'Margens ABNT Moderada Estreita',
            },
            {
                title: 'Orientação de Canal Dinâmica:',
                description:
                    'Flexibilidade total de rotacionamento rápido entre Retrato (Portrait) e Paisagem (Landscape) diretamente nos controles internos do preview oficial.',
                searchText: 'Orientação Retrato Paisagem preview',
            },
            {
                title: 'Resolução do Bloqueio Cross-Origin:',
                description: (
                    <>
                        Correção definitiva dos problemas de segurança e frame sandboxing do navegador na impressão física ao substituir silenciosos BlobURL iframes por acionadores nativos e diretos do motor sistêmico de impressão via <code className={inlineCode}>window.print()</code>.
                    </>
                ),
                searchText: 'Cross-Origin BlobURL window.print',
            },
        ],
    },
    {
        version: 'v5.8.0',
        title: 'Correção de Importação de Imagem & Estabilização de PDF Premium',
        date: 'Maio 2026',
        accent: 'slate',
        items: [
            {
                title: 'Sincronização e Importação de Avatares:',
                description:
                    'Correção do fluxo de processamento de avatares com auto-recorte pré-banco para aceitar imagens em Base64 e imagens com restrições de domínios externos de maneira transparente.',
                searchText: 'Avatares Base64 auto-recorte',
            },
            {
                title: 'Renderizador de PDF Livre de Falhas:',
                description:
                    'Reforço no mecanismo de geração e exportação de relatórios corporativos para contornar crash de segurança gerados por canvas contaminados ("tainted canvases") vindos de mídias remotas sem cabeçalho CORS.',
                searchText: 'Renderizador PDF tainted canvases CORS',
            },
        ],
    },
    {
        version: 'v5.7.0',
        title: 'PWA com Segurança SaaS, Margem de Impressão de 20mm & Travamento A4',
        date: 'Maio 2026',
        accent: 'slate',
        items: [
            {
                title: 'PWA Multiplataforma SaaS Persistente:',
                description:
                    'Otimização do fluxo de instalação do PWA. O sistema agora detecta e armazena permanentemente em localStorage o endereço exato do subdomínio SaaS atualmente usado, injetando dinamicamente essa rota como start_url no manifesto do aplicativo em celulares Android, iOS, tablets ou computadores Windows e macOS, evitando perdas de redirecionamento ou necessidade de nova digitação pelo usuário.',
                searchText: 'PWA Multiplataforma SaaS start_url manifesto Android iOS Windows macOS',
            },
            {
                title: 'Serviço de Emissão e Impressão Reforçado (Largura A4 de 794px):',
                description:
                    'Implementação de travamento rígido e invariável das dimensões de visualização e captura em padrão absoluto de 794px (Formato Retrato A4) e 1123px (Formato Paisagem A4/Certificados) para garantir layout fiel WYSIWYG, evitando scrolls e refinando o alinhamento pós-exportação.',
                searchText: 'Largura A4 794px 1123px WYSIWYG Certificados',
            },
            {
                title: 'Margem de Segurança Estendida de 20mm:',
                description:
                    'Definição e proteção de margem segura de 20mm no preenchimento físico dos documentos oficiais através do seletor .doc-padding blindado no escopo final de renderização, eliminando problemas de quebra de parágrafo ou corte de tabelas em impressoras padrão.',
                searchText: 'Margem Segurança 20mm .doc-padding',
            },
        ],
    },
    {
        version: 'v5.6.0',
        title: 'Assistente Mary Customizável, Moderação de Suporte & Auto-Backup',
        date: 'Maio 2026',
        accent: 'slate',
        items: [
            {
                title: 'Avatar Mary Personalizável (Importação Local):',
                description:
                    'Otimização da Assistente Virtual padrão "Mary". Removemos a opção genérica e dispersa de avatar anterior "Outro", integrando em seu lugar um botão direto e simplificado sobre o card de Mary para importação local. Permite carregar qualquer imagem do computador do usuário, realizando auto-recorte e pré-processamento Canvas automático antes de persistir no banco.',
                searchText: 'Avatar Mary Personalizável importação Canvas',
            },
            {
                title: 'Gerenciamento no Painel de Suporte:',
                description:
                    'Inclusão de botões de controle térmico e purga de tickets de atendimento no portal do desenvolvedor. Operadores master podem agora excluir conversas específicas individualmente diretamente no box ativo de chat selecionado, além de acionar a limpeza global ("Apagar Todas as Mensagens") caso o banco precise ser purgado de atendimentos passados.',
                searchText: 'Painel Suporte tickets purga chat',
            },
            {
                title: 'Motor de Auto-Backup Silencioso:',
                description:
                    'Inicialização de uma rotina automatizada que roda nos bastidores do sistema, empacotando os dados estruturados canônicos sem imagens redundantes e salvando snapshots estruturais de segurança direto no Firestore a cada intervalo programado, protegendo o sistema contra interrupções.',
                searchText: 'Auto-Backup Silencioso snapshots Firestore',
            },
        ],
    },
    {
        version: 'v5.5.0',
        title: 'Super Resolução & Cache Local no IndexedDB',
        date: 'Maio 2026',
        accent: 'emerald',
        items: [
            {
                title: 'Cache de Média Persistente via IndexedDB:',
                description:
                    'Criação de subsistema de armazenamento local offline usando o banco IndexedDB do navegador. Imagens pesadas como avatares de membros, fotos de pastores, do assistente de IA, logos e cartazes de eventos são guardadas fisicamente na máquina do usuário, eliminando o tráfego repetitivo e minimizando a franquia de dados móveis sob conexões 3G/4G restritas.',
                searchText: 'Cache Média IndexedDB offline imagens',
            },
            {
                title: 'Pré-processamento Científico de Uploads:',
                description:
                    'Redução drástica das dimensões de imagens direto no cliente por meio de renderizadores Canvas HTML5 híbridos antes do upload no Firestore. Limita resoluções excessivas para 400x400 e otimiza a compressão JPEG para uma proporção ideal de 75%, mitigando o consumo de largura de banda.',
                searchText: 'Uploads Canvas HTML5 400x400 JPEG 75%',
            },
            {
                title: 'Componente Inteligente <CachedImage>:',
                description:
                    'Substituição de tags img nativas por um elemento sob medida com ciclo de vida otimizado. Ele intercepta as URLs do banco e renderiza imagens a partir do banco de dados IndexedDB local em nanossegundos, gerando uma experiência de navegação instantânea.',
                searchText: 'CachedImage IndexedDB',
            },
        ],
    },
    {
        version: 'v5.3.0',
        title: 'Assistência Virtual Global & Ficha Institucional Canônica',
        date: 'Maio 2026',
        accent: 'indigo',
        items: [
            {
                title: 'Centralização do Painel Master de IA (SaaS Global):',
                description:
                    'Integração e transferência completa dos controles da Assistente Virtual Sofia/Gabriel/Graça para uma aba unificada no Painel Master Administrativo. Suporta upload de avatares com compressão local (<500KB), customização refinada de System Prompt para teologia/suporte, além de regras dinâmicas de FAQ baseadas em correspondência de palavras-chave com respostas automatizadas instantâneas.',
                searchText: 'Painel Master IA Sofia Gabriel Graça System Prompt FAQ',
            },
            {
                title: 'Reengenharia da Ficha da Igreja (Canônica):',
                description:
                    'Expansão completa do relatório oficial de cadastro institucional (rel_igreja) para documentar todos os dados canônicos da denominação (registro eclesiástico consocial, convenções de pastores federal e estadual, pioneiros e ano de introdução no Brasil), resumo formatado de estatuto social e regimento, cargos e CPFs de toda a diretoria executiva, além de dados bancários completos e chaves PIX de recebimentos da sede.',
                searchText: 'Ficha Igreja Canônica rel_igreja estatuto diretoria PIX',
            },
        ],
    },
    {
        version: 'v5.2.0',
        title: 'Otimização de Performance & Customização Master',
        date: 'Maio 2026',
        accent: 'slate',
        items: [
            {
                title: 'Otimização de Performance (Paginação Firestore):',
                description:
                    'Refatoração dos ouvintes do banco de dados do Firestore para Membros e Histórico Financeiro, com limites (limit()) de dados para reduzir a carga inicial, além de possuir filtros temporais inteligentes e botões rápidos para carregar mais registros sob demanda.',
                searchText: 'Performance Paginação Firestore limit Membros Financeiro',
            },
            {
                title: 'Customização IA via Portal SaaS:',
                description:
                    'Possibilidade de alterar e persistir o nome e a foto de perfil (Avatar) do Assistente Virtual diretamente no Painel Master SaaS de forma unificada e em tempo real.',
                searchText: 'Customização IA Avatar Portal SaaS',
            },
            {
                title: 'Estabilização do Motor de IA:',
                description:
                    'Correção completa do erro de HTTP 404 e timeouts nas rotas de geração teológica e financeira, garantindo que o módulo Pastoral IA responda instantaneamente.',
                searchText: 'Motor IA HTTP 404 Pastoral IA',
            },
        ],
    },
    {
        version: 'v5.1.0',
        title: 'Suporte Master & Portal IA Flutuante',
        date: 'Maio 2026',
        accent: 'violet',
        items: [
            {
                title: 'Assistente Virtual (Chat Flutuante):',
                description:
                    'Refatoração do widget flutuante persistente no sistema onde os membros e líderes podem tirar dúvidas operacionais ou usufruir da inteligência artificial adaptada à Base de Dados da igreja (FAQ dinâmico).',
                searchText: 'Assistente Virtual Chat Flutuante FAQ',
            },
            {
                title: 'Painel de Operador de Suporte:',
                description:
                    'Lançamento do módulo "Op. de Suporte" focado em centralizar as interações, permitir bloqueio de IA em chamados abusivos e delegar a resposta manual para a equipe Pastoral/Atendimento da Sede, suportando anexos de log gerados pelo bot.',
                searchText: 'Operador Suporte chamados atendimento',
            },
            {
                title: 'Correção de UX:',
                description:
                    'Resolução de bugs relatados onde botões superiores entravam em conflito com as sobreposições flutuantes ou eventos pointer-events css.',
                searchText: 'Correção UX pointer-events sobreposições',
            },
        ],
    },
    {
        version: 'v5.0.0',
        title: 'Cofre Pastoral Protegido & Validação Financeira',
        date: 'Maio 2026',
        accent: 'indigo',
        items: [
            {
                title: 'Abas de Segurança no Cofre Pastoral:',
                description:
                    'Desdobramento do conteúdo restrito do cofre em abas separadas para Esboços de Sermão, Atas de Gabinete e Financeiro.',
                searchText: 'Cofre Pastoral Esboços Sermão Atas Gabinete Financeiro',
            },
            {
                title: 'Controle de Acesso Financeiro:',
                description:
                    'Acesso às informações financeiras restrito exclusivamente ao Pastor Presidente (seletivo), exibindo tela informativa de bloqueio para outros perfis e protegendo os dados sensíveis da igreja.',
                searchText: 'Controle Acesso Financeiro Pastor Presidente',
            },
            {
                title: 'Validação Tempestiva de Calendário:',
                description:
                    'Implementada verificação inteligente no formulário de despesas para impedir a seleção de datas de vencimento ou pagamento anteriores ao dia de hoje, emitindo alertas do tipo toast para guiar o usuário.',
                searchText: 'Validação Calendário despesas vencimento',
            },
        ],
    },
    {
        version: 'v4.9.5',
        title: 'Modo Escuro Profissional (Design Tokens)',
        date: 'Maio 2026',
        accent: 'emerald',
        items: [
            {
                title: 'Dark Mode Nativo:',
                description: (
                    <>
                        Implementação de uma arquitetura profissional de CSS utilizando <em>Design Tokens</em> (Variáveis). O sistema agora transita perfeitamente entre os modos Claro e Escuro, ajustando fundos, textos e bordas de forma nativa e elegante em todos os módulos, assim como os grandes painéis SaaS do mercado.
                    </>
                ),
                searchText: 'Dark Mode Nativo Design Tokens Claro Escuro',
            },
            {
                title: 'Correção Visual:',
                description:
                    'Foram eliminados os problemas de contraste em tabelas e formulários quando o modo escuro era ativado, garantindo legibilidade total e conforto visual para o uso noturno.',
                searchText: 'Contraste tabelas formulários modo escuro',
            },
        ],
    },
    {
        version: 'v4.9.0',
        title: 'Portal Premium, RSVP & Gestão de Escalas',
        date: 'Maio 2026',
        accent: 'amber',
        items: [
            {
                title: 'Confirmação de Presença (RSVP):',
                description:
                    'Os membros agora podem sinalizar "Estarei Presente" ou "Não Estarei" nas escalas e eventos diretamente pelo Portal do Membro.',
                searchText: 'RSVP Confirmação Presença escalas eventos Portal Membro',
            },
            {
                title: 'Alertas de Baixa na Escala:',
                description:
                    'A liderança e secretaria recebem notificações vermelhas em tempo real (no sino de avisos) sempre que um membro declina uma escala, facilitando a substituição rápida.',
                searchText: 'Alertas Baixa Escala sino avisos',
            },
            {
                title: 'Relatório Oficial de Escala (PDF):',
                description:
                    'Novo botão de impressão nas tarefas/escalas que gera um documento de alta qualidade com o status de confirmação da equipa, pronto para partilhar no WhatsApp.',
                searchText: 'Relatório Oficial Escala PDF WhatsApp',
            },
            {
                title: 'Novo Design do Portal do Membro:',
                description:
                    'Interface totalmente reformulada com visual "Premium Dark" (estilo Fintech), cabeçalhos imersivos dinâmicos e painéis "Glassmorphism".',
                searchText: 'Design Portal Membro Premium Dark',
            },
            {
                title: 'Módulo de Missões Avançado:',
                description:
                    'Integração de quadros Kanban interativos para gerir tarefas missionárias e novo sistema de disparo de WhatsApp em massa com a IA e suporte a contatos externos.',
                searchText: 'Missões Kanban WhatsApp em massa IA',
            },
            {
                title: 'Aprimoramento da EBD:',
                description:
                    'Possibilidade de efetuar upload manual da capa das revistas (evitando bloqueios de servidores externos) e abertura do painel de estudos interativo para membros não matriculados.',
                searchText: 'EBD upload capa revistas estudos interativo',
            },
        ],
    },
    {
        version: 'v4.8.1',
        title: 'Gestão Matriz/Filial & Segurança de Acessos',
        date: 'Abril 2026',
        accent: 'indigo',
        items: [
            {
                title: 'Arquitetura Matriz e Filiais:',
                description:
                    'Transição do sistema para suportar nativamente múltiplas congregações (Sede e Filiais) de forma centralizada e organizada dentro do mesmo painel.',
                searchText: 'Matriz Filiais congregações Sede',
            },
            {
                title: 'Segurança Restrita (Tenant-Branch):',
                description:
                    'Implementada a funcionalidade para restringir utilizadores administrativos a uma única filial no cadastro de acessos. O sistema blindará a visão de dados sensíveis de outras congregações.',
                searchText: 'Tenant-Branch segurança restrita filial',
            },
            {
                title: 'Ocultação e Gravação Inteligente:',
                description:
                    'Ao iniciar sessão com um utilizador restrito, os campos de escolha de filiais desaparecem, e todos os registos novos (Membros, Finanças, Células, etc.) são automaticamente gravados e retidos na base da sua congregação.',
                searchText: 'Gravação Inteligente congregação Membros Finanças Células',
            },
            {
                title: 'Filtros Globais e Consolidados:',
                description:
                    'Dashboards, listagens (Tabelas) e Relatórios em PDF (DRE, Fluxo de Caixa, Missões, Rol de Membros) contam agora com seletores dinâmicos, permitindo que a Liderança Geral filtre os resultados por filial ou tenha a visão financeira global unificada.',
                searchText: 'Filtros Globais DRE Fluxo Caixa Missões Rol Membros',
            },
        ],
    },
    {
        version: 'v4.8.0',
        title: 'UX Premium, Painel Master Dev & Efeitos Sonoros',
        date: 'Abril 2026',
        accent: 'emerald',
        items: [
            {
                title: 'Organização de Menu Inteligente:',
                description: 'O menu lateral foi reestruturado com grupos visuais elegantes.',
                searchText: 'Menu Inteligente grupos visuais',
            },
            {
                title: 'Experiência Sensorial (UI Click):',
                description: 'Adicionado um feedback sonoro sutil ao interagir com as opções do menu.',
                searchText: 'Experiência Sensorial UI Click som',
            },
            {
                title: 'Painel Master do Desenvolvedor:',
                description: 'Área restrita e exclusiva criada para a parametrização global do SaaS.',
                searchText: 'Painel Master Desenvolvedor SaaS',
            },
        ],
    },
    {
        version: 'v4.3.0',
        title: 'PWA Nativo, Notificações & UX',
        date: 'Fevereiro 2026',
        accent: 'indigo',
        items: [
            {
                title: 'App Instalável (PWA):',
                description:
                    'Botões nativos na interface para instalar o sistema como aplicação independente no PC e Telemóvel, operando sem as abas do navegador.',
                searchText: 'App Instalável PWA PC Telemóvel',
            },
            {
                title: 'Central de Notificações:',
                description:
                    'Alertas inteligentes e automáticos no topo do ecrã sobre despesas a vencer, aniversariantes do dia e tarefas iminentes.',
                searchText: 'Central Notificações despesas aniversariantes tarefas',
            },
            {
                title: 'Ecrã Inteiro (Fullscreen):',
                description:
                    'Novo botão flutuante para expandir o sistema, ideal para apresentações e maior foco na gestão.',
                searchText: 'Ecrã Inteiro Fullscreen',
            },
        ],
    },
    {
        version: 'v4.2.0',
        title: 'Portal do Membro & CRM de Visitantes',
        date: 'Fevereiro 2026',
        accent: 'emerald',
        items: [
            {
                title: 'Autoatendimento Mobile:',
                description:
                    'Acesso rápido a Dízimos, Aulas EBD e Escalas através do smartphone do membro com login via data de nascimento.',
                searchText: 'Autoatendimento Mobile Dízimos EBD Escalas',
            },
            {
                title: 'Credencial Digital Interativa:',
                description:
                    'Cartão oficial do membro com foto, cargos, datas e QR Code gerado em tempo real.',
                searchText: 'Credencial Digital QR Code',
            },
            {
                title: 'Funil de Visitantes (CRM):',
                description:
                    'Acompanhamento em Kanban (Arrastar e Soltar) desde a 1ª visita até à integração total, com atalho para WhatsApp.',
                searchText: 'Funil Visitantes CRM Kanban WhatsApp',
            },
        ],
    },
    {
        version: 'v4.1.0',
        title: 'Inteligência Artificial & Estúdio',
        date: 'Janeiro 2026',
        accent: 'indigo',
        items: [
            {
                title: 'Assistente Pastoral IA:',
                description:
                    'Geração de esboços de sermão, planos de aula EBD e mensagens melhoradas integrado com Inteligência Artificial (Google Gemini).',
                searchText: 'Assistente Pastoral IA sermão EBD Gemini',
            },
            {
                title: 'Estúdio Criativo:',
                description:
                    'Criação de artes para redes sociais diretamente no sistema com templates customizáveis e exportação em PNG.',
                searchText: 'Estúdio Criativo artes redes sociais PNG',
            },
            {
                title: 'Consultoria IA Financeira:',
                description:
                    'Análise automática da saúde financeira do mês na aba principal da Tesouraria.',
                searchText: 'Consultoria IA Financeira Tesouraria',
            },
        ],
    },
    {
        version: 'v4.0.0',
        title: 'Secretaria, Relatórios & Segurança',
        date: 'Dezembro 2025',
        accent: 'violet',
        items: [
            {
                title: 'Central de Relatórios (PDF):',
                description:
                    '12 relatórios oficiais (Ata de Reunião, Balanço para Contador, Listagens, Convites) formatados para impressão em alta resolução.',
                searchText: 'Central Relatórios PDF Ata Balanço Listagens Convites',
            },
            {
                title: 'Auditoria de Logs & Lixeira:',
                description:
                    'Registo de atividades de quem modificou os dados e módulo de lixeira para recuperar dados apagados acidentalmente.',
                searchText: 'Auditoria Logs Lixeira',
            },
            {
                title: 'Motor de Certificados:',
                description:
                    'Geração de certificados elegantes (Batismo, Casamento, Apresentação e Consagração).',
                searchText: 'Motor Certificados Batismo Casamento Apresentação Consagração',
            },
            {
                title: 'Ferramenta de Backup:',
                description:
                    'Exportação e importação manual da base de dados (JSON) para segurança local em 1 clique.',
                searchText: 'Backup JSON exportação importação',
            },
        ],
    },
];

const getAccentClasses = (accent: ChangelogEntry['accent']) => {
    switch (accent) {
        case 'indigo':
            return 'text-indigo-700 dark:text-indigo-400';
        case 'emerald':
            return 'text-emerald-700 dark:text-emerald-400';
        case 'amber':
            return 'text-amber-700 dark:text-amber-400';
        case 'violet':
            return 'text-violet-700 dark:text-violet-400';
        case 'rose':
            return 'text-rose-700 dark:text-rose-400';
        default:
            return 'text-slate-700 dark:text-slate-300';
    }
};

const ModuleChangelog = () => {
    const [searchQuery, setSearchQuery] = useState('');

    const filteredEntries = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return CHANGELOG_ENTRIES;
        return CHANGELOG_ENTRIES.filter((entry) => {
            if (
                entry.version.toLowerCase().includes(q) ||
                entry.title.toLowerCase().includes(q) ||
                entry.date.toLowerCase().includes(q) ||
                (entry.footerSearchText && entry.footerSearchText.toLowerCase().includes(q))
            ) {
                return true;
            }
            return entry.items.some(
                (item) =>
                    item.title.toLowerCase().includes(q) ||
                    item.searchText.toLowerCase().includes(q)
            );
        });
    }, [searchQuery]);

    return (
        <div className="p-4 md:p-6 space-y-6 animate-entrance max-w-4xl mx-auto w-full h-full overflow-y-auto custom-scrollbar">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center shrink-0">
                        <History size={24} />
                    </div>
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                            Histórico de Atualizações
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {CHANGELOG_ENTRIES.length} versões publicadas · Versão atual {CHANGELOG_ENTRIES[0].version}
                        </p>
                    </div>
                </div>

                <div className="relative w-full md:w-72 shrink-0">
                    <Search
                        size={14}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filtrar versão ou recurso..."
                        className="w-full bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 pl-9 pr-8 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-colors"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-0.5"
                            title="Limpar filtro"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>

            {/* Release Cards */}
            {filteredEntries.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-10 text-center shadow-xs">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        Nenhuma atualização encontrada para "{searchQuery}"
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Tente buscar por termos como "GIPP IA", "Tokens", "EBD", "Pix", "v15.0.0" ou "LGPD".
                    </p>
                </div>
            ) : (
                <div className="space-y-4 pb-6">
                    {filteredEntries.map((entry) => (
                        <article
                            key={entry.version}
                            className={`bg-white dark:bg-slate-900 rounded-2xl p-5 md:p-6 border shadow-xs transition-colors ${
                                entry.isCurrent
                                    ? 'border-indigo-300 dark:border-indigo-700/80 ring-1 ring-indigo-500/15'
                                    : 'border-slate-200/80 dark:border-slate-800'
                            }`}
                        >
                            <div className="flex flex-wrap items-center gap-2 text-xs mb-1.5">
                                <span
                                    className={`font-mono font-bold tabular-nums ${getAccentClasses(
                                        entry.accent
                                    )}`}
                                >
                                    {entry.version}
                                </span>
                                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                                    ·
                                </span>
                                <span className="font-semibold text-slate-500 dark:text-slate-400">
                                    {entry.date}
                                </span>
                            </div>

                            <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-snug mb-4">
                                {entry.title}
                            </h3>

                            <ul className="list-disc pl-5 space-y-2.5 text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                                {entry.items.map((item, idx) => (
                                    <li key={idx}>
                                        <strong className="text-slate-900 dark:text-slate-100 font-semibold">
                                            {item.title}
                                        </strong>{' '}
                                        {item.description}
                                    </li>
                                ))}
                            </ul>

                            {entry.footerNote}
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ModuleChangelog;
