import React from 'react';
import { safeText } from '../../utils/appFormatters';
import { formatBRL, formatDateBR, formatDataExtensoBR, QrCodeImg } from './printConfig';
import { SeloOficialGipp } from './SeloOficialGipp';

interface CertTheme {
  accent: string;
  accentSoft: string;
  borderOuter: string;
  borderInner: string;
  gold: string;
  title: string;
  subtitle: string;
  verse: string;
  verseRef: string;
}

const CERT_THEMES: Record<string, CertTheme> = {
  cert_batismo: {
    accent: '#1e3a8a',
    accentSoft: '#eff6ff',
    borderOuter: '#1e3a8a',
    borderInner: '#b45309',
    gold: '#b45309',
    title: 'CERTIFICADO DE BATISMO NAS ÁGUAS',
    subtitle: 'Confissão Pública de Fé e Obediência ao Senhor Jesus Cristo',
    verse: '“Portanto ide, fazei discípulos de todas as nações, batizando-os em nome do Pai, e do Filho, e do Espírito Santo.”',
    verseRef: 'Mateus 28:19',
  },
  cert_consagracao: {
    accent: '#7f1d1d',
    accentSoft: '#fef2f2',
    borderOuter: '#7f1d1d',
    borderInner: '#b45309',
    gold: '#b45309',
    title: 'CERTIFICADO DE CONSAGRAÇÃO MINISTERIAL',
    subtitle: 'Ordenação e Separação para o Santo Ministério do Evangelho',
    verse: '“Procura apresentar-te a Deus aprovado, como obreiro que não tem de que se envergonhar, que maneja bem a palavra da verdade.”',
    verseRef: '2 Timóteo 2:15',
  },
  cert_crianca: {
    accent: '#92400e',
    accentSoft: '#fffbeb',
    borderOuter: '#b45309',
    borderInner: '#d97706',
    gold: '#b45309',
    title: 'CERTIFICADO DE APRESENTAÇÃO AO SENHOR',
    subtitle: 'Ato Solene de Consagração e Bênção Infantil',
    verse: '“Deixai vir os meninos a mim, e não os impeçais; porque dos tais é o reino de Deus.”',
    verseRef: 'Marcos 10:14',
  },
  cert_casamento: {
    accent: '#831843',
    accentSoft: '#fdf2f8',
    borderOuter: '#831843',
    borderInner: '#b45309',
    gold: '#b45309',
    title: 'CERTIFICADO DE CASAMENTO RELIGIOSO',
    subtitle: 'Aliança Matrimonial Abençoada Diante de Deus e da Igreja',
    verse: '“Assim não são mais dois, mas uma só carne. Portanto, o que Deus ajuntou não o separe o homem.”',
    verseRef: 'Mateus 19:6',
  },
  cert_aniversario_casamento: {
    accent: '#92400e',
    accentSoft: '#fffbeb',
    borderOuter: '#78350f',
    borderInner: '#d97706',
    gold: '#b45309',
    title: 'CERTIFICADO DE ANIVERSÁRIO DE CASAMENTO',
    subtitle: 'Homenagem de Bodas e Renovação de Aliança Cristã',
    verse: '“As muitas águas não poderiam apagar este amor, nem os rios afogá-lo.”',
    verseRef: 'Cantares 8:7',
  },
  cert_curso: {
    accent: '#312e81',
    accentSoft: '#eef2ff',
    borderOuter: '#312e81',
    borderInner: '#b45309',
    gold: '#b45309',
    title: 'CERTIFICADO DE CONCLUSÃO DE CURSO',
    subtitle: 'Formação Bíblica, Teológica e Capacitação Cristã',
    verse: '“Crescei na graça e conhecimento de nosso Senhor e Salvador, Jesus Cristo.”',
    verseRef: '2 Pedro 3:18',
  },
  cert_evento: {
    accent: '#065f46',
    accentSoft: '#ecfdf5',
    borderOuter: '#065f46',
    borderInner: '#b45309',
    gold: '#b45309',
    title: 'CERTIFICADO DE PARTICIPAÇÃO',
    subtitle: 'Congresso, Conferência e Edificação Ministerial',
    verse: '“Oh! quão bom e quão suave é que os irmãos vivam em união.”',
    verseRef: 'Salmos 133:1',
  },
  cert_ebd: {
    accent: '#581c87',
    accentSoft: '#faf5ff',
    borderOuter: '#581c87',
    borderInner: '#b45309',
    gold: '#b45309',
    title: 'CERTIFICADO DA ESCOLA BÍBLICA DOMINICAL',
    subtitle: 'Aproveitamento, Dedicação e Frequência no Ensino da Palavra',
    verse: '“Lâmpada para os meus pés é tua palavra, e luz para o meu caminho.”',
    verseRef: 'Salmos 119:105',
  },
};

const CornerOrnament: React.FC<{ color: string; flipX?: boolean; flipY?: boolean }> = ({
  color,
  flipX,
  flipY,
}) => (
  <svg
    width="68"
    height="68"
    viewBox="0 0 68 68"
    fill="none"
    style={{
      transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`,
    }}
  >
    <path d="M4 64V16C4 9.37258 9.37258 4 16 4H64" stroke={color} strokeWidth="2.5" />
    <path d="M12 60V22C12 16.4772 16.4772 12 22 12H60" stroke={color} strokeWidth="1.2" opacity="0.7" />
    <circle cx="16" cy="16" r="3.5" fill={color} />
    <path d="M24 24L16 16" stroke={color} strokeWidth="1.2" opacity="0.6" />
  </svg>
);

export const PrintCertificateView: React.FC<{ mode: string; data: any }> = ({ mode, data }) => {
  const igreja = data?.igreja || {};
  const membro = data?.membro || {};
  const extra = data?.extra || {};

  // Special case: Academic Transcript (Histórico Escolar Oficial) sent via cert_curso with extra.notas
  if (mode === 'cert_curso' && extra?.notas && Array.isArray(extra.notas)) {
    return (
      <div className="bg-white text-slate-900 p-10 min-h-[760px] flex flex-col justify-between border-[3px] border-indigo-900 relative">
        <div className="border-b-2 border-indigo-900 pb-4 mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {igreja?.logo && (
              <img src={igreja.logo} alt="Logo" crossOrigin="anonymous" className="w-16 h-16 object-contain" />
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-indigo-700">
                Universidade Teológica • Sistema GIPP
              </p>
              <h1 className="text-2xl font-black uppercase text-slate-900">
                {safeText(extra.titulo || 'Histórico Escolar Oficial')}
              </h1>
              <p className="text-xs text-slate-600">{safeText(igreja.nome || 'Igreja Evangélica')}</p>
            </div>
          </div>
          <QrCodeImg value={`HISTORICO|${safeText(membro.nome)}|MEDIA:${safeText(extra.mediaGeral)}`} size={68} />
        </div>

        <div className="grid grid-cols-4 gap-3 mb-6 bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Aluno(a)</span>
            <strong className="text-sm text-slate-900">{safeText(membro.nome || 'Aluno')}</strong>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Cargo / Função</span>
            <strong className="text-slate-900">{safeText(membro.cargo || 'Estudante')}</strong>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Progresso / Média</span>
            <strong className="text-indigo-800">
              {safeText(extra.progresso || 0)}% • Média {safeText(extra.mediaGeral || '—')}
            </strong>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Batizado em Águas</span>
            <strong className="text-slate-900">{safeText(extra.batizado || 'Sim')}</strong>
          </div>
        </div>

        <table className="w-full border-collapse text-xs mb-6">
          <thead>
            <tr className="bg-indigo-900 text-white">
              <th className="p-2.5 text-left border border-indigo-800">Módulo / Disciplina</th>
              <th className="p-2.5 text-center border border-indigo-800">Nota</th>
              <th className="p-2.5 text-center border border-indigo-800">Situação</th>
            </tr>
          </thead>
          <tbody>
            {extra.notas.map((n: any, idx: number) => (
              <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                <td className="p-2.5 border border-slate-200 font-semibold">{safeText(n.modulo || n.titulo || n.nome || `Módulo ${idx + 1}`)}</td>
                <td className="p-2.5 border border-slate-200 text-center font-bold">{safeText(n.nota ?? n.score ?? '—')}</td>
                <td className="p-2.5 border border-slate-200 text-center font-semibold text-emerald-700">
                  {safeText(n.status || (Number(n.nota) >= 7 ? 'Aprovado' : 'Em Curso'))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex items-end justify-between gap-6 pt-6 mt-auto">
          <div className="flex-1 grid grid-cols-2 gap-10 pb-2">
            <div className="text-center border-t border-slate-800 pt-2">
              <p className="text-xs font-bold uppercase">{safeText(igreja.pastor_presidente || igreja.pastor || 'Pastor Presidente')}</p>
              <p className="text-[10px] text-slate-500 uppercase">Diretor Geral / Pastor Presidente</p>
            </div>
            <div className="text-center border-t border-slate-800 pt-2">
              <p className="text-xs font-bold uppercase">Secretaria Acadêmica GIPP</p>
              <p className="text-[10px] text-slate-500 uppercase">Emitido em {formatDataExtensoBR()}</p>
            </div>
          </div>
          <SeloOficialGipp
            igreja={igreja}
            tipoDocumento="Histórico Escolar"
            titular={safeText(membro.nome || 'Aluno')}
            responsavel={safeText(igreja.pastor_presidente || igreja.pastor || 'Secretaria Acadêmica')}
            cargoResponsavel="Secretaria Acadêmica"
            protocolo={`HIST-${safeText(membro.id || '001').slice(-6).toUpperCase()}`}
            size="compact"
          />
        </div>
      </div>
    );
  }

  const theme = CERT_THEMES[mode] || CERT_THEMES.cert_batismo;
  const nomeIgreja = safeText(igreja.nome || 'IGREJA EVANGÉLICA ASSEMBLEIA DE DEUS');
  const cidadeUf = [igreja.cidade, igreja.uf || igreja.estado].filter(Boolean).join(' - ') || 'Brasil';
  const titular = safeText(
    extra.titular ||
      (mode === 'cert_crianca' ? extra.nome_crianca : '') ||
      membro.nome ||
      'Titular Homenageado'
  );
  const pastor = safeText(
    extra.pastor || data?.pastorPresidente || igreja.pastor_presidente || igreja.pastor || 'Pastor Presidente'
  );
  const dataExtenso = safeText(extra.data_extenso || formatDataExtensoBR(extra.data_evento || data?.dataConsagracao));
  const docHash = safeText(extra.docHash || data?.docHash || `GIPP-${mode.replace('cert_', '').toUpperCase().slice(0, 3)}-${new Date().getFullYear()}`);
  const livro = safeText(extra.livro || '');
  const folha = safeText(extra.folha || '');
  const termo = safeText(extra.termo || '');

  const renderBodyText = () => {
    switch (mode) {
      case 'cert_batismo':
        return (
          <>
            <p className="text-[15px] text-slate-700 leading-relaxed">
              Certificamos para os devidos fins eclesiásticos que o(a) irmão(ã)
            </p>
            <h2
              className="text-[34px] font-black tracking-tight my-3 font-serif uppercase leading-tight"
              style={{ color: theme.accent }}
            >
              {titular}
            </h2>
            <p className="text-[15px] text-slate-700 leading-relaxed max-w-3xl mx-auto">
              desceu às águas batismais por imersão, em nome do Pai, do Filho e do Espírito Santo,
              em obediência ao mandamento do Senhor Jesus Cristo, passando a integrar o rol de membros em plena comunhão
              da <strong>{nomeIgreja}</strong>, no dia <strong>{dataExtenso}</strong>.
            </p>
          </>
        );

      case 'cert_consagracao': {
        const cargo = safeText(extra.cargo || membro.cargo || 'Obreiro(a)');
        const horas = extra.horasEstagio || data?.horasEstagio;
        const media = extra.mediaFinal || data?.mediaFinal;
        return (
          <>
            <p className="text-[15px] text-slate-700 leading-relaxed">
              A Diretoria e o Ministério da <strong>{nomeIgreja}</strong> certificam que o(a) servo(a) do Senhor
            </p>
            <h2
              className="text-[34px] font-black tracking-tight my-3 font-serif uppercase leading-tight"
              style={{ color: theme.accent }}
            >
              {titular}
            </h2>
            <p className="text-[15px] text-slate-700 leading-relaxed max-w-3xl mx-auto">
              foi solenemente consagrado(a) e separado(a) ao santo ministério no cargo eclesiástico de{' '}
              <strong className="uppercase" style={{ color: theme.accent }}>{cargo}</strong>, em culto solene realizado em{' '}
              <strong>{dataExtenso}</strong>, estando autorizado(a) a exercer suas funções ministeriais conforme as Sagradas Escrituras.
              {horas || media ? (
                <span className="block mt-2 text-xs text-slate-600 font-semibold">
                  {horas ? `Estágio Prático Aprovado: ${horas}h` : ''}
                  {horas && media ? ' • ' : ''}
                  {media ? `Média Final na Escola de Formação: ${media}` : ''}
                </span>
              ) : null}
            </p>
          </>
        );
      }

      case 'cert_crianca': {
        const crianca = safeText(extra.nome_crianca || titular);
        const pai = safeText(extra.nome_pai || '');
        const mae = safeText(extra.nome_mae || '');
        const nasc = extra.data_nasc ? formatDateBR(extra.data_nasc) : '';
        return (
          <>
            <p className="text-[15px] text-slate-700 leading-relaxed">
              Certificamos que a criança
            </p>
            <h2
              className="text-[34px] font-black tracking-tight my-2.5 font-serif uppercase leading-tight"
              style={{ color: theme.accent }}
            >
              {crianca}
            </h2>
            <p className="text-[14.5px] text-slate-700 leading-relaxed max-w-3xl mx-auto">
              {nasc ? <>nascida em <strong>{nasc}</strong>, </> : null}
              {pai || mae ? (
                <>
                  filho(a) de <strong>{pai || '—'}</strong> e <strong>{mae || '—'}</strong>,{' '}
                </>
              ) : null}
              foi solenemente apresentada ao Senhor Jesus Cristo diante da congregação da{' '}
              <strong>{nomeIgreja}</strong>, no dia <strong>{dataExtenso}</strong>, recebendo a oração de bênção e consagração pastoral.
            </p>
          </>
        );
      }

      case 'cert_casamento': {
        const noivo = safeText(extra.nome_noivo || titular);
        const noiva = safeText(extra.nome_noiva || 'Cônjuge');
        return (
          <>
            <p className="text-[15px] text-slate-700 leading-relaxed">
              Certificamos que perante Deus, o ministério e as testemunhas presentes na <strong>{nomeIgreja}</strong>, uniram-se em sagrado matrimônio
            </p>
            <h2
              className="text-[30px] font-black tracking-tight my-3 font-serif uppercase leading-tight"
              style={{ color: theme.accent }}
            >
              {noivo} <span className="text-amber-700 font-normal italic">&amp;</span> {noiva}
            </h2>
            <p className="text-[15px] text-slate-700 leading-relaxed max-w-3xl mx-auto">
              recebendo a bênção sacerdotal do casamento cristão no dia <strong>{dataExtenso}</strong>, comprometendo-se a viver em amor, fidelidade e temor ao Senhor todos os dias de suas vidas.
            </p>
          </>
        );
      }

      case 'cert_aniversario_casamento': {
        const esposo = safeText(extra.nome_noivo || '');
        const esposa = safeText(extra.nome_noiva || '');
        const hasBothSpouses = Boolean(esposo && esposa);
        const anosNum = Number(extra.anos_casamento);
        const hasAnos = extra.anos_casamento !== '' && extra.anos_casamento !== undefined && Number.isFinite(anosNum) && anosNum >= 0;
        const anosTexto = hasAnos ? `${anosNum} ${anosNum === 1 ? 'ano' : 'anos'}` : '';
        const bodasNome = safeText(extra.bodas_nome || '');
        const dataCasamentoFmt = extra.data_casamento ? formatDateBR(extra.data_casamento) : '';
        const mensagemExtra = safeText(extra.mensagem_homenagem || '');

        return (
          <>
            {(bodasNome || anosTexto) && (
              <p
                className="text-[12px] font-extrabold uppercase tracking-[0.22em] mb-1.5"
                style={{ color: theme.gold }}
              >
                {[anosTexto ? `${anosTexto} de Aliança` : '', bodasNome].filter(Boolean).join(' • ')}
              </p>
            )}
            <p className="text-[14.5px] text-slate-700 leading-relaxed">
              A <strong>{nomeIgreja}</strong> confere o presente certificado de honra e ação de graças ao querido casal
            </p>
            <h2
              className="text-[30px] font-black tracking-tight my-2.5 font-serif uppercase leading-tight"
              style={{ color: theme.accent }}
            >
              {hasBothSpouses ? (
                <>
                  {esposo} <span className="text-amber-700 font-normal italic">&amp;</span> {esposa}
                </>
              ) : (
                esposo || esposa || titular
              )}
            </h2>
            <p className="text-[14.5px] text-slate-700 leading-relaxed max-w-3xl mx-auto">
              pela celebração de{' '}
              {anosTexto ? (
                <>
                  <strong style={{ color: theme.accent }}>{anosTexto}</strong> de abençoada união matrimonial
                </>
              ) : (
                <>mais um ano de abençoada união matrimonial</>
              )}
              {bodasNome ? (
                <>
                  {' '}— <strong className="uppercase" style={{ color: theme.accent }}>{bodasNome}</strong>
                </>
              ) : null}
              {dataCasamentoFmt ? (
                <>
                  , aliança iniciada em <strong>{dataCasamentoFmt}</strong>
                </>
              ) : null}
              . Louvamos a Deus por sua fidelidade, testemunho cristão e edificação do lar, declarando novas bênçãos sobre a família neste dia{' '}
              <strong>{dataExtenso}</strong>.
              {mensagemExtra ? (
                <span className="block mt-1.5 text-[12.5px] italic text-slate-600">
                  {mensagemExtra}
                </span>
              ) : null}
            </p>
          </>
        );
      }

      case 'cert_curso': {
        const curso = safeText(extra.nome_curso || extra.curso || 'Curso de Capacitação Teológica');
        const carga = safeText(extra.carga_horaria || '');
        return (
          <>
            <p className="text-[15px] text-slate-700 leading-relaxed">
              Certificamos que
            </p>
            <h2
              className="text-[34px] font-black tracking-tight my-2.5 font-serif uppercase leading-tight"
              style={{ color: theme.accent }}
            >
              {titular}
            </h2>
            <p className="text-[15px] text-slate-700 leading-relaxed max-w-3xl mx-auto">
              concluiu com êxito e aproveitamento satisfatório o curso{' '}
              <strong className="uppercase" style={{ color: theme.accent }}>“{curso}”</strong>
              {carga ? <> com carga horária total de <strong>{carga} horas</strong></> : null}, promovido pela{' '}
              <strong>{nomeIgreja}</strong>, encerrado em <strong>{dataExtenso}</strong>.
            </p>
          </>
        );
      }

      case 'cert_evento': {
        const evento = safeText(extra.evento || 'Congresso Anual');
        const tema = safeText(extra.tema || '');
        return (
          <>
            <p className="text-[15px] text-slate-700 leading-relaxed">
              Conferimos o presente certificado de participação a
            </p>
            <h2
              className="text-[34px] font-black tracking-tight my-2.5 font-serif uppercase leading-tight"
              style={{ color: theme.accent }}
            >
              {titular}
            </h2>
            <p className="text-[15px] text-slate-700 leading-relaxed max-w-3xl mx-auto">
              por sua valorosa presença e participação no evento{' '}
              <strong className="uppercase" style={{ color: theme.accent }}>{evento}</strong>
              {tema ? <> sob o tema <em>“{tema}”</em></> : null}, realizado pela <strong>{nomeIgreja}</strong> em{' '}
              <strong>{dataExtenso}</strong>.
            </p>
          </>
        );
      }

      case 'cert_ebd': {
        const turma = safeText(extra.turma || extra.turma_nome || 'Classe Dominical');
        const trimestre = safeText(extra.trimestre || '');
        const professor = safeText(extra.professor || '');
        return (
          <>
            <p className="text-[15px] text-slate-700 leading-relaxed">
              A Superintendência da Escola Bíblica Dominical da <strong>{nomeIgreja}</strong> certifica que
            </p>
            <h2
              className="text-[34px] font-black tracking-tight my-2.5 font-serif uppercase leading-tight"
              style={{ color: theme.accent }}
            >
              {titular}
            </h2>
            <p className="text-[15px] text-slate-700 leading-relaxed max-w-3xl mx-auto">
              participou com dedicação, frequência e aproveitamento na classe{' '}
              <strong className="uppercase" style={{ color: theme.accent }}>{turma}</strong>
              {trimestre ? <> referente ao período <strong>{trimestre}</strong></> : null}
              {professor ? <>, sob orientação de <strong>{professor}</strong></> : null}, concluído em{' '}
              <strong>{dataExtenso}</strong>.
            </p>
          </>
        );
      }

      default:
        return (
          <h2 className="text-3xl font-black font-serif uppercase" style={{ color: theme.accent }}>
            {titular}
          </h2>
        );
    }
  };

  return (
    <div
      className="bg-white relative overflow-hidden select-none"
      style={{
        width: '1123px',
        height: '794px',
        padding: '26px',
        boxSizing: 'border-box',
      }}
    >
      {/* Outer Ornamental Frame */}
      <div
        className="w-full h-full relative flex flex-col justify-between p-3"
        style={{
          border: `6px double ${theme.borderOuter}`,
          background: `radial-gradient(circle at 50% 45%, #ffffff 60%, ${theme.accentSoft} 100%)`,
        }}
      >
        {/* Inner Gold Frame */}
        <div
          className="w-full h-full relative flex flex-col justify-between px-12 py-8"
          style={{
            border: `2px solid ${theme.borderInner}`,
          }}
        >
          {/* Corner Ornaments */}
          <div className="absolute top-2 left-2 pointer-events-none">
            <CornerOrnament color={theme.borderInner} />
          </div>
          <div className="absolute top-2 right-2 pointer-events-none">
            <CornerOrnament color={theme.borderInner} flipX />
          </div>
          <div className="absolute bottom-2 left-2 pointer-events-none">
            <CornerOrnament color={theme.borderInner} flipY />
          </div>
          <div className="absolute bottom-2 right-2 pointer-events-none">
            <CornerOrnament color={theme.borderInner} flipX flipY />
          </div>

          {/* Subtle Watermark */}
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.045]"
            aria-hidden="true"
          >
            {igreja?.logo ? (
              <img src={igreja.logo} alt="" crossOrigin="anonymous" className="w-[340px] h-[340px] object-contain" />
            ) : (
              <span className="text-[170px] font-black font-serif tracking-widest" style={{ color: theme.accent }}>
                GIPP
              </span>
            )}
          </div>

          {/* Header */}
          <div className="relative z-10 text-center">
            <div className="flex items-center justify-center gap-4 mb-2">
              {igreja?.logo && (
                <img
                  src={igreja.logo}
                  alt="Logo"
                  crossOrigin="anonymous"
                  className="w-16 h-16 object-contain rounded-full border-2 bg-white p-1"
                  style={{ borderColor: theme.borderInner }}
                />
              )}
              <div className={igreja?.logo ? 'text-left' : 'text-center'}>
                <p className="text-[15px] font-black uppercase tracking-[0.14em]" style={{ color: theme.accent }}>
                  {nomeIgreja}
                </p>
                <p className="text-[10.5px] font-semibold text-slate-500 tracking-wide">
                  {[igreja.cnpj ? `CNPJ: ${igreja.cnpj}` : '', igreja.endereco, cidadeUf].filter(Boolean).join(' • ')}
                </p>
              </div>
            </div>

            <div className="mt-3">
              <h1
                className="text-[28px] font-black tracking-[0.12em] font-serif uppercase leading-tight"
                style={{ color: theme.accent }}
              >
                {theme.title}
              </h1>
              <div className="flex items-center justify-center gap-3 mt-1.5">
                <span className="h-[1.5px] w-24" style={{ backgroundColor: theme.gold }} />
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-800">
                  {theme.subtitle}
                </span>
                <span className="h-[1.5px] w-24" style={{ backgroundColor: theme.gold }} />
              </div>
            </div>
          </div>

          {/* Center Main Content */}
          <div className="relative z-10 text-center my-auto px-6">
            {renderBodyText()}

            {/* Verse Box */}
            <div
              className="mt-5 mx-auto max-w-2xl px-6 py-2.5 rounded-lg border"
              style={{ backgroundColor: 'rgba(255,255,255,0.78)', borderColor: `${theme.borderInner}66` }}
            >
              <p className="text-[12.5px] italic font-serif text-slate-700">
                {mode === 'cert_aniversario_casamento' && extra.versiculo_boda
                  ? `“${safeText(extra.versiculo_boda).replace(/^[“"]|[”"]$/g, '')}”`
                  : theme.verse}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-widest mt-0.5" style={{ color: theme.gold }}>
                — {mode === 'cert_aniversario_casamento' && extra.versiculo_ref_boda ? safeText(extra.versiculo_ref_boda) : theme.verseRef} —
              </p>
            </div>
          </div>

          {/* Bottom Signatures + Selo Oficial GIPP */}
          <div className="relative z-10 flex items-end justify-between gap-6 pt-2">
            {/* Signatures */}
            <div className="flex-1 grid grid-cols-2 gap-10 pr-2 pb-1">
              <div className="text-center">
                <p className="text-[10px] text-slate-500 mb-7">
                  {cidadeUf}, {dataExtenso}
                </p>
                <div className="border-t-[1.5px] border-slate-800 pt-1.5">
                  <p className="text-[12px] font-extrabold uppercase text-slate-900">{pastor}</p>
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                    Pastor Presidente / Oficiante
                  </p>
                </div>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-transparent mb-7 select-none">.</p>
                <div className="border-t-[1.5px] border-slate-800 pt-1.5">
                  <p className="text-[12px] font-extrabold uppercase text-slate-900">
                    {mode === 'cert_ebd' && extra.professor
                      ? safeText(extra.professor)
                      : mode === 'cert_aniversario_casamento' && extra.coordenador_familia
                        ? safeText(extra.coordenador_familia)
                        : 'Secretaria Eclesiástica'}
                  </p>
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                    {mode === 'cert_ebd'
                      ? 'Professor / Superintendência EBD'
                      : mode === 'cert_aniversario_casamento'
                        ? 'Ministério da Família / Diretoria'
                        : 'Secretário(a) / Diretoria'}
                  </p>
                </div>
              </div>
            </div>

            {/* Selo Oficial GIPP (Padrão Cartorário com QR Code e Faixa Holográfica) */}
            <div className="shrink-0">
              <SeloOficialGipp
                igreja={igreja}
                tipoDocumento={theme.title.replace('CERTIFICADO DE ', 'Cert. ').replace('CERTIFICADO DA ', 'Cert. ')}
                codigoSelo={docHash}
                titular={titular}
                responsavel={pastor}
                cargoResponsavel="Pastor / Secretaria"
                dataEmissao={extra.data_evento || data?.dataConsagracao}
                livro={livro}
                folha={folha}
                termo={termo}
                size="compact"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// CARTEIRINHA OFICIAL (FRENTE E VERSO) & CREDENCIAIS EM LOTE
// ============================================================================
const SingleMemberCardPair: React.FC<{ membro: any; igreja: any }> = ({ membro, igreja }) => {
  const cor = igreja?.cor_tema || '#1e3a8a';
  const nomeIgreja = safeText(igreja?.nome || 'IGREJA EVANGÉLICA');
  const regNum = safeText(membro?.numero_registro || membro?.id?.slice(-6)?.toUpperCase() || '0001');
  const validade = new Date(new Date().setFullYear(new Date().getFullYear() + 2)).toLocaleDateString('pt-BR');

  return (
    <div className="flex items-center justify-center gap-4 avoid-break mb-5">
      {/* FRENTE — 86mm x 54mm (~325px x 204px) */}
      <div
        className="rounded-xl overflow-hidden shadow-sm border border-slate-300 relative flex flex-col justify-between bg-white"
        style={{ width: '340px', height: '214px' }}
      >
        <div className="px-3.5 py-2.5 flex items-center gap-2.5 text-white" style={{ backgroundColor: cor }}>
          {igreja?.logo ? (
            <img src={igreja.logo} alt="" crossOrigin="anonymous" className="w-9 h-9 object-contain bg-white rounded-md p-0.5 shrink-0" />
          ) : (
            <div className="w-9 h-9 rounded-md bg-white/20 flex items-center justify-center font-black text-xs shrink-0">
              GIPP
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[10.5px] font-black uppercase tracking-wide truncate leading-tight">{nomeIgreja}</p>
            <p className="text-[8px] font-bold uppercase tracking-widest opacity-85">Carteira de Identificação Eclesiástica</p>
          </div>
        </div>

        <div className="flex-1 px-3.5 py-2.5 flex items-center gap-3">
          <div className="w-[74px] h-[94px] rounded-lg border border-slate-300 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
            {membro?.foto ? (
              <img src={membro.foto} alt="" crossOrigin="anonymous" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[9px] font-bold text-slate-400 uppercase text-center px-1">Foto 3x4</span>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div>
              <span className="text-[7.5px] font-bold uppercase text-slate-400 block">Nome Completo</span>
              <p className="text-[12px] font-black text-slate-900 uppercase leading-tight truncate">
                {safeText(membro?.nome || 'Membro')}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <span className="text-[7.5px] font-bold uppercase text-slate-400 block">Cargo / Função</span>
                <p className="text-[10px] font-extrabold uppercase" style={{ color: cor }}>
                  {safeText(membro?.cargo || 'Membro')}
                </p>
              </div>
              <div>
                <span className="text-[7.5px] font-bold uppercase text-slate-400 block">Matrícula</span>
                <p className="text-[10px] font-mono font-bold text-slate-800">{regNum}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <span className="text-[7.5px] font-bold uppercase text-slate-400 block">CPF</span>
                <p className="text-[9.5px] font-semibold text-slate-700">{safeText(membro?.cpf || '—')}</p>
              </div>
              <div>
                <span className="text-[7.5px] font-bold uppercase text-slate-400 block">Batismo</span>
                <p className="text-[9.5px] font-semibold text-slate-700">{formatDateBR(membro?.data_batismo)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-3.5 py-1.5 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-[8px] font-bold text-slate-600 uppercase">
          <span>Validade: {validade}</span>
          <span>Status: {safeText(membro?.status || 'Ativo')}</span>
        </div>
      </div>

      {/* VERSO */}
      <div
        className="rounded-xl overflow-hidden shadow-sm border border-slate-300 relative flex flex-col justify-between bg-slate-50 p-3.5"
        style={{ width: '340px', height: '214px' }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="text-[8.5px] space-y-1 text-slate-700 flex-1">
            <p className="font-black uppercase text-[9.5px] pb-1 border-b border-slate-200" style={{ color: cor }}>
              Dados Complementares
            </p>
            <p><strong>Nascimento:</strong> {formatDateBR(membro?.data_nascimento)}</p>
            <p><strong>Admissão:</strong> {formatDateBR(membro?.data_admissao)}</p>
            <p className="truncate"><strong>Filiação:</strong> {safeText([membro?.pai, membro?.mae].filter(Boolean).join(' / ') || '—')}</p>
            <p className="truncate"><strong>Congregação:</strong> {safeText(membro?.congregacao || 'Sede')}</p>
          </div>
          <div className="p-1 bg-white border border-slate-200 rounded shrink-0">
            <QrCodeImg value={`GIPP-ID|${regNum}|${safeText(membro?.nome)}|${safeText(membro?.cargo)}`} size={58} />
          </div>
        </div>

        <div className="text-[8px] text-slate-500 text-center italic px-2">
          “Este cartão é de uso pessoal e intransferível, válido em todo território nacional como comprovação de membresia.”
        </div>

        <div className="pt-3 text-center">
          <div className="border-t border-slate-700 mx-10 pt-1">
            <p className="text-[9px] font-extrabold uppercase text-slate-900">
              {safeText(igreja?.pastor_presidente || igreja?.pastor || 'Pastor Presidente')}
            </p>
            <p className="text-[7.5px] font-semibold uppercase text-slate-500">Pastor Presidente • {nomeIgreja}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PrintCardView: React.FC<{ mode: string; data: any }> = ({ mode, data }) => {
  const igreja = data?.igreja || {};

  if (mode === 'carteirinha_custom') {
    const layout = igreja?.carteirinha_custom || {};
    const membros: any[] = Array.isArray(data?.membros) ? data.membros : data?.membro ? [data.membro] : [];
    const isVert = layout.orientation === 'vertical';
    const cardW = isVert ? 240 : 350;
    const cardH = isVert ? 360 : 220;

    const resolveFieldText = (f: any, m: any) => {
      switch (f.id) {
        case 'igreja':
          return safeText(igreja?.nome || f.label);
        case 'nome':
          return safeText(m?.nome || 'Membro');
        case 'cargo':
          return safeText(m?.cargo || 'Membro');
        case 'cpf':
          return m?.cpf ? `CPF: ${safeText(m.cpf)}` : 'CPF: —';
        case 'registro':
          return `REG: ${safeText(m?.numero_registro || m?.id?.slice(-6)?.toUpperCase() || '0001')}`;
        case 'batismo':
          return `Batismo: ${formatDateBR(m?.data_batismo)}`;
        default:
          return safeText(f.content || f.label || '');
      }
    };

    return (
      <div className="bg-white p-6">
        <div className="mb-4 pb-2 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <strong className="uppercase text-slate-900">Lote de Carteirinhas Personalizadas — Estúdio GIPP</strong>
          <span>Total: {membros.length} cartão(ões) • Recorte nas bordas externas</span>
        </div>
        <div className="flex flex-wrap gap-5 justify-center">
          {membros.map((m, idx) => (
            <div
              key={m.id || idx}
              className="relative rounded-xl overflow-hidden border border-dashed border-slate-400 avoid-break shadow-sm"
              style={{
                width: `${cardW}px`,
                height: `${cardH}px`,
                backgroundColor: layout.bgColor || '#1e3a8a',
                backgroundImage: layout.bgImage ? `url(${layout.bgImage})` : undefined,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              {(layout.fields || [])
                .filter((f: any) => f.visible !== false)
                .map((f: any) => {
                  const style: React.CSSProperties = {
                    position: 'absolute',
                    left: `${f.x ?? 50}%`,
                    top: `${f.y ?? 50}%`,
                    transform: `translate(-50%, -50%)${f.rotation ? ` rotate(${f.rotation}deg)` : ''}`,
                  };

                  if (f.type === 'image') {
                    return (
                      <div
                        key={f.id}
                        style={{
                          ...style,
                          width: `${((f.w || 18) / 100) * cardW}px`,
                          height: `${((f.h || 24) / 100) * cardH}px`,
                        }}
                        className="rounded-md overflow-hidden border border-white/60 bg-slate-200 flex items-center justify-center"
                      >
                        {m?.foto ? (
                          <img src={m.foto} alt="" crossOrigin="anonymous" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-[8px] font-bold text-slate-500">FOTO</span>
                        )}
                      </div>
                    );
                  }

                  if (f.type === 'qr') {
                    const qSize = Math.max(36, Math.round(((f.w || 14) / 100) * cardW));
                    return (
                      <div key={f.id} style={style} className="bg-white p-0.5 rounded">
                        <QrCodeImg value={`GIPP-CARD|${safeText(m?.id)}|${safeText(m?.nome)}`} size={qSize} />
                      </div>
                    );
                  }

                  if (f.type === 'sticker') {
                    return (
                      <span key={f.id} style={{ ...style, fontSize: `${f.size || 28}px`, color: f.color || '#ffd700' }}>
                        {f.content || '✦'}
                      </span>
                    );
                  }

                  return (
                    <div
                      key={f.id}
                      style={{
                        ...style,
                        color: f.color || '#ffffff',
                        fontSize: `${Math.max(8, Math.round((f.size || 12) * 0.78))}px`,
                        fontWeight: f.bold ? 800 : 500,
                        fontFamily: f.fontFamily || 'Plus Jakarta Sans, sans-serif',
                        textAlign: (f.alignment as any) || 'center',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {resolveFieldText(f, m)}
                    </div>
                  );
                })}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'credenciais_lote') {
    const membros: any[] = Array.isArray(data?.membros) ? data.membros : [];
    return (
      <div className="bg-white p-6">
        <div className="mb-4 pb-2 border-b border-slate-300 flex items-center justify-between text-xs text-slate-600">
          <strong className="uppercase text-slate-900">Emissão em Lote de Credenciais Eclesiásticas • GIPP</strong>
          <span>{membros.length} credencial(is) — Frente e Verso prontos para recorte</span>
        </div>
        {membros.map((m, idx) => (
          <SingleMemberCardPair key={m.id || idx} membro={m} igreja={igreja} />
        ))}
      </div>
    );
  }

  // Single carteirinha
  const membro = data?.membro || {};
  return (
    <div className="bg-white p-8">
      <div className="mb-6 pb-2 border-b border-slate-300 flex items-center justify-between text-xs text-slate-600">
        <strong className="uppercase text-slate-900">Carteirinha Oficial de Membro — Motor de Impressão GIPP</strong>
        <span>Recorte nas bordas e dobre ao centro para plastificação</span>
      </div>
      <SingleMemberCardPair membro={membro} igreja={igreja} />
    </div>
  );
};

// ============================================================================
// CARNÊ OFICIAL DE CONTRIBUIÇÃO / MISSÕES (CANHOTO + VIA DO CONTRIBUINTE)
// ============================================================================
export const PrintCarneView: React.FC<{ data: any }> = ({ data }) => {
  const igreja = data?.igreja || {};
  const carne = data?.carne || {};
  const membro = data?.membro || {};
  const parcelas: any[] = Array.isArray(carne.parcelas) ? carne.parcelas : [];
  const nomeContribuinte = safeText(membro?.nome || carne?.membro_nome || 'Contribuinte');
  const tituloCampanha = safeText(carne?.titulo || 'Campanha de Contribuição');
  const nomeIgreja = safeText(igreja?.nome || 'Igreja Evangélica');

  return (
    <div className="bg-white p-6 space-y-4">
      <div className="pb-2 border-b border-slate-300 flex items-center justify-between text-xs text-slate-600">
        <strong className="uppercase text-slate-900">
          Carnê de Contribuição — {tituloCampanha} ({nomeContribuinte})
        </strong>
        <span>{parcelas.length} parcela(s) • Motor de Impressão GIPP</span>
      </div>

      {parcelas.map((p, idx) => {
        const pago = p.status === 'Pago' || p.pago === true;
        return (
          <div
            key={p.numero || idx}
            className="grid grid-cols-12 border-2 border-slate-800 rounded-lg overflow-hidden avoid-break bg-white"
            style={{ minHeight: '205px' }}
          >
            {/* CANHOTO DA TESOURARIA (4 cols) */}
            <div className="col-span-4 p-3.5 border-r-2 border-dashed border-slate-500 flex flex-col justify-between bg-slate-50/70">
              <div>
                <p className="text-[9px] font-black uppercase tracking-wider text-slate-500">Canhoto • Via da Igreja</p>
                <p className="text-[11px] font-black uppercase text-slate-900 truncate mt-0.5">{nomeIgreja}</p>
                <p className="text-[10px] font-bold text-indigo-800 truncate mt-1">{tituloCampanha}</p>
              </div>

              <div className="space-y-1 text-[10px] my-2">
                <p className="truncate"><strong>Contribuinte:</strong> {nomeContribuinte}</p>
                <div className="flex justify-between">
                  <span><strong>Parcela:</strong> {p.numero || idx + 1}/{parcelas.length}</span>
                  <span><strong>Venc.:</strong> {formatDateBR(p.vencimento)}</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-slate-300">
                  <span className="font-bold uppercase text-[9px] text-slate-600">Valor:</span>
                  <strong className="text-sm font-black text-slate-900 tabular-nums">{formatBRL(p.valor)}</strong>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-300 flex items-center justify-between text-[9px] text-slate-600">
                <span>Data Pgto: {pago ? formatDateBR(p.data_pagamento) : '___/___/_____'}</span>
                <span className="font-bold uppercase">{pago ? 'PAGO' : 'ABERTO'}</span>
              </div>
            </div>

            {/* VIA DO CONTRIBUINTE (8 cols) */}
            <div className="col-span-8 p-4 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3 border-b border-slate-300 pb-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {igreja?.logo && (
                    <img src={igreja.logo} alt="" crossOrigin="anonymous" className="w-10 h-10 object-contain shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-black uppercase text-slate-900 truncate">{nomeIgreja}</p>
                    <p className="text-[9.5px] text-slate-500 truncate">
                      {safeText([igreja?.cnpj ? `CNPJ: ${igreja.cnpj}` : '', igreja?.cidade].filter(Boolean).join(' • '))}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 border border-slate-300 text-slate-800">
                    Parcela {p.numero || idx + 1} de {parcelas.length}
                  </span>
                  <p className="text-[9px] text-slate-500 mt-0.5">Via do Contribuinte</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 my-2.5 text-[10.5px]">
                <div className="col-span-2">
                  <span className="text-[8.5px] font-bold uppercase text-slate-500 block">Campanha / Propósito</span>
                  <p className="font-extrabold text-slate-900 uppercase">{tituloCampanha}</p>
                  <span className="text-[8.5px] font-bold uppercase text-slate-500 block mt-1.5">Contribuinte</span>
                  <p className="font-bold text-slate-800 uppercase">{nomeContribuinte}</p>
                </div>
                <div className="bg-slate-50 border border-slate-300 rounded-md p-2 text-right flex flex-col justify-center">
                  <span className="text-[8.5px] font-bold uppercase text-slate-500">Vencimento</span>
                  <p className="text-xs font-bold text-slate-900 tabular-nums">{formatDateBR(p.vencimento)}</p>
                  <span className="text-[8.5px] font-bold uppercase text-slate-500 mt-1">Valor da Parcela</span>
                  <p className="text-base font-black text-slate-900 tabular-nums">{formatBRL(p.valor)}</p>
                </div>
              </div>

              <div className="flex items-end justify-between gap-4 pt-2 border-t border-slate-200 text-[9.5px]">
                <div>
                  {igreja?.chave_pix && (
                    <p className="text-[9px] text-slate-600">
                      <strong>PIX Tesouraria:</strong> {safeText(igreja.chave_pix)}
                    </p>
                  )}
                  <p className="text-[9px] text-slate-500">
                    “Deus ama ao que dá com alegria.” (2 Co 9:7)
                  </p>
                </div>
                <div className="text-center min-w-[160px]">
                  <div className="border-t border-slate-700 pt-1">
                    <span className="text-[8.5px] font-bold uppercase text-slate-700">
                      {pago ? `Quitado em ${formatDateBR(p.data_pagamento)}` : 'Visto / Autenticação Tesouraria'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
