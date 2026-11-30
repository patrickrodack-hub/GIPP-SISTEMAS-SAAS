export type BodaCategoria = 'primeiros_anos' | 'consolidacao' | 'maturidade' | 'jubileu';

export interface BodaInfo {
  anos: number;
  nome: string;
  simbolo: string;
  categoria: BodaCategoria;
  significadoBasico: string;
  ministracaoBiblica: string;
  versiculoReferencia: string;
  versiculoTexto: string;
  aplicacaoPratica: string;
  oracaoSugerida: string;
}

export const BODAS_CATALOGO: BodaInfo[] = [
  {
    anos: 0,
    nome: 'Recém-Casados (Início da Aliança)',
    simbolo: 'Aliança Inaugural',
    categoria: 'primeiros_anos',
    significadoBasico:
      'Representa o primeiro ano da vida conjugal: tempo de descobertas, adaptação mútua, construção da rotina do lar e estabelecimento do altar familiar sob a bênção de Deus.',
    ministracaoBiblica:
      'Nas Escrituras, o casamento é instituído diretamente pelo Criador como uma aliança sagrada, monogâmica e indissolúvel entre um homem e uma mulher (Gn 2:24). No primeiro ano, o casal é chamado a deixar a dependência emocional e decisória da casa paterna para unir-se em uma só carne, formando uma nova unidade espiritual.\n\nSegundo a Declaração de Fé (Cap. 24), o lar cristão nasce quando Cristo é convidado para ser o centro das decisões. Assim como Jesus honrou as bodas de Caná com o Seu primeiro milagre (Jo 2:1-11), Ele deseja transformar o cotidiano dos recém-casados em vinho novo de alegria, graça e comunhão.',
    versiculoReferencia: 'Gênesis 2:24',
    versiculoTexto:
      'Portanto, deixará o varão o seu pai e a sua mãe e apegar-se-á à sua mulher, e serão ambos uma carne.',
    aplicacaoPratica:
      'Estabeleçam desde já o hábito do Culto Doméstico semanal, o diálogo transparente sobre finanças e a oração de mãos dadas antes de dormir.',
    oracaoSugerida:
      'Senhor Deus, abençoa este lar recém-formado. Firma os seus alicerces na Tua Palavra, guarda o amor do casal de toda contenda e faze da casa deles um testemunho vivo da Tua presença. Em nome de Jesus, amém.',
  },
  {
    anos: 1,
    nome: 'Bodas de Papel',
    simbolo: 'Papel',
    categoria: 'primeiros_anos',
    significadoBasico:
      'O papel simboliza a delicadeza do primeiro ano de casamento e uma folha em branco onde o casal começa a escrever a sua própria história, com cuidado, respeito e expectativa de um futuro abençoado.',
    ministracaoBiblica:
      'Assim como o papel precisa ser manuseado com zelo para não rasgar, o primeiro ano de casamento exige mansidão, perdão rápido e disposição para aprender juntos. A Palavra de Deus nos lembra que a sabedoria edifica a casa e que o cuidado mútuo protege a nova aliança contra desgastes desnecessários.\n\nCada página da história conjugal deve ser escrita com o Espírito Santo guiando as palavras e atitudes. Quando o casal permite que Cristo seja o Autor dessa história, aquilo que começa frágil como papel se fortalece dia após dia na rocha eterna.',
    versiculoReferencia: 'Eclesiastes 4:9-10',
    versiculoTexto:
      'Melhor é serem dois do que um, porque têm melhor paga do seu trabalho. Porque, se um cair, o outro levanta o seu companheiro.',
    aplicacaoPratica:
      'Escrevam uma carta de gratidão um ao outro relembrando os aprendizados do primeiro ano e renovando seus votos diante de Deus.',
    oracaoSugerida:
      'Pai amado, louvamos-Te por este primeiro ano de união. Escreve com o Teu dedo de graça cada capítulo da vida deste casal, concedendo sabedoria, ternura e proteção constante. Em nome de Jesus, amém.',
  },
  {
    anos: 2,
    nome: 'Bodas de Algodão',
    simbolo: 'Algodão',
    categoria: 'primeiros_anos',
    significadoBasico:
      'O algodão representa a maciez, o conforto e o entrelaçamento de fios finos que, quando tecidos juntos, formam um tecido resistente e acolhedor — retrato da convivência que se torna mais suave e unida.',
    ministracaoBiblica:
      'Aos dois anos de união, o casal já percebe que a beleza do lar não está na ausência de diferenças, mas na capacidade de entrelaçar temperamentos distintos em Cristo. O apóstolo Paulo exorta a nos revestirmos de ternura, bondade, humildade, mansidão e longanimidade, tendo o amor como o vínculo da perfeição (Cl 3:12-14).\n\nAssim como os fios do algodão se fortalecem quando unidos, o marido e a esposa encontram descanso e segurança quando cultivam palavras brandas e um coração pronto para servir um ao outro no temor do Senhor.',
    versiculoReferencia: 'Colossenses 3:14',
    versiculoTexto:
      'E, sobre tudo isto, revesti-vos de caridade, que é o vínculo da perfeição.',
    aplicacaoPratica:
      'Pratiquem a escuta atenta e palavras de afirmação diárias, cuidando para que o lar seja sempre o lugar mais acolhedor do mundo para ambos.',
    oracaoSugerida:
      'Senhor Jesus, reveste este casal de mansidão, misericórdia e amor constante. Que o lar deles seja um refúgio de paz, conforto e edificação mútua em todos os dias. Amém.',
  },
  {
    anos: 3,
    nome: 'Bodas de Trigo',
    simbolo: 'Trigo',
    categoria: 'primeiros_anos',
    significadoBasico:
      'O trigo simboliza fartura, fertilidade, alimento e prosperidade. Aos três anos, o casamento demonstra que as sementes plantadas com fé e dedicação começam a gerar frutos saudáveis e sustento emocional e espiritual.',
    ministracaoBiblica:
      'Na Bíblia, o trigo é símbolo de provisão divina e colheita fiel. Jesus ensinou que o grão de trigo, quando se entrega, produz muito fruto (Jo 12:24). No casamento cristão, a morte do egoísmo e a entrega sacrificial pelo bem do cônjuge geram uma colheita abundante de paz, alegria e estabilidade.\n\nO número três também evoca o cordão de três dobras (Ec 4:12): marido, esposa e Deus. Quando o Senhor é a terceira dobra, a aliança não se rompe facilmente e o pão espiritual nunca falta sobre a mesa da família.',
    versiculoReferencia: 'Eclesiastes 4:12',
    versiculoTexto:
      'E, se alguém prevalecer contra um, os dois lhe resistirão; e o cordão de três dobras não se quebra tão depressa.',
    aplicacaoPratica:
      'Agradeçam juntos pela provisão de Deus nestes três anos e definam um propósito de generosidade ou serviço em conjunto na igreja.',
    oracaoSugerida:
      'Deus provedor, derrama sobre este casal a Tua bênção de frutificação espiritual, emocional e material. Mantém firme o cordão de três dobras sobre este casamento. Em nome de Jesus, amém.',
  },
  {
    anos: 4,
    nome: 'Bodas de Flores e Frutas',
    simbolo: 'Flores e Frutas',
    categoria: 'primeiros_anos',
    significadoBasico:
      'Flores e frutas evocam beleza, perfume, alegria e colheita madura. Aos quatro anos, o relacionamento celebra o florescimento da cumplicidade e os primeiros frutos consistentes da vida construída em comum.',
    ministracaoBiblica:
      'O Salmo 128 compara o lar que teme ao Senhor a uma videira frutífera e a rebentos de oliveira ao redor da mesa. As flores falam do romantismo e do carinho que nunca devem murchar; as frutas apontam para o fruto do Espírito — amor, alegria, paz, longanimidade, benignidade, bondade, fé, mansidão e temperança (Gl 5:22).\n\nUm casamento saudável precisa de cultivo contínuo: regar com oração, podar hábitos que ferem e expor o coração à luz da Palavra para que o perfume de Cristo seja percebido por todos que visitam o lar.',
    versiculoReferencia: 'Salmos 128:1-3',
    versiculoTexto:
      'Bem-aventurado aquele que teme ao Senhor e anda nos seus caminhos. Pois comerás do trabalho das tuas mãos; feliz serás, e te irá bem.',
    aplicacaoPratica:
      'Reservem um tempo especial a sós para celebrar o romantismo cristão e conversar sobre os frutos espirituais que desejam cultivar no próximo ciclo.',
    oracaoSugerida:
      'Senhor, faze florescer continuamente o amor, a alegria e a ternura neste lar. Que os frutos do Teu Espírito sejam abundantes na vida deste casal para a glória do Teu nome. Amém.',
  },
  {
    anos: 5,
    nome: 'Bodas de Madeira',
    simbolo: 'Madeira',
    categoria: 'primeiros_anos',
    significadoBasico:
      'A madeira representa raízes profundas, resistência e estrutura sólida. Completar cinco anos de casamento marca o fim da fase inicial de adaptação e o fortalecimento das vigas que sustentam a família.',
    ministracaoBiblica:
      'Nas Escrituras, a árvore plantada junto a ribeiros de águas dá o seu fruto na estação própria e suas folhas não caem (Sl 1:3). A madeira de cedro e acácia era usada na construção do Tabernáculo e do Templo pela sua durabilidade e nobreza.\n\nAos cinco anos, o casal é convidado a aprofundar suas raízes em Cristo. Tempestades podem soprar, mas a casa edificada sobre a rocha da obediência à Palavra permanece inabalável (Mt 7:24-25).',
    versiculoReferencia: 'Salmos 1:3',
    versiculoTexto:
      'Pois será como a árvore plantada junto a ribeiros de águas, a qual dá o seu fruto na estação própria, e cujas folhas não caem, e tudo quanto fizer prosperará.',
    aplicacaoPratica:
      'Avaliem juntos quais hábitos fortalecem a estrutura do lar e renovem o compromisso de manter as raízes familiares firmadas na comunhão da igreja.',
    oracaoSugerida:
      'Pai celestial, aprofunda as raízes deste casamento na Tua Palavra. Concede estrutura firme, proteção contra as tempestades da vida e crescimento constante em Cristo. Amém.',
  },
  {
    anos: 6,
    nome: 'Bodas de Perfume',
    simbolo: 'Perfume',
    categoria: 'primeiros_anos',
    significadoBasico:
      'O perfume simboliza a delicadeza, o encanto e o bom testemunho que a união exala. Aos seis anos, o casal aprende que os pequenos gestos diários preservam o aroma agradável do amor no lar.',
    ministracaoBiblica:
      'Em Cantares de Salomão, o amor conjugal puro é comparado aos mais finos aromas e unguentos preciosos. Da mesma forma, o apóstolo Paulo declara que somos "o bom perfume de Cristo" (2 Co 2:15). Um casamento firmado na graça exala paz, hospitalidade e testemunho cristão.\n\nAssim como o perfume precisa ser guardado em frasco bem cuidado para não perder sua essência, a intimidade e o respeito entre marido e esposa precisam ser protegidos da rotina, das palavras ásperas e das distrações do mundo.',
    versiculoReferencia: '2 Coríntios 2:15',
    versiculoTexto:
      'Porque para Deus somos o bom perfume de Cristo, nos que se salvam e nos que se perdem.',
    aplicacaoPratica:
      'Surpreendam um ao outro com gestos intencionais de carinho e mantenham a mesa da família como um ambiente de gratidão e alegria.',
    oracaoSugerida:
      'Senhor, que o amor deste casal conserve sempre o perfume da Tua graça e do primeiro amor. Livra o lar da frieza e renova o encanto da aliança a cada manhã. Amém.',
  },
  {
    anos: 7,
    nome: 'Bodas de Lã',
    simbolo: 'Lã',
    categoria: 'primeiros_anos',
    significadoBasico:
      'A lã representa o aquecimento, a proteção nos dias frios e a maleabilidade. Aos sete anos, a união demonstra capacidade de proteger o coração um do outro e aquecer o lar mesmo diante das estações difíceis.',
    ministracaoBiblica:
      'Na simbologia bíblica, o número sete aponta para plenitude e perfeição de ciclo. Em Provérbios 31, a mulher virtuosa prepara a lã com disposição para abrigar a sua casa do frio, ilustrando cuidado diligente, trabalho honrado e zelo pela família.\n\nNo casamento cristão, o calor da oração e do afeto impede que o esfriamento emocional tome conta da casa. Quando marido e esposa cobrem as falhas um do outro com amor e intercessão (1 Pe 4:8), o lar permanece aquecido pela presença do Espírito Santo.',
    versiculoReferencia: '1 Pedro 4:8',
    versiculoTexto:
      'Mas, sobretudo, tende ardente caridade uns para com os outros, porque a caridade cobrirá a multidão de pecados.',
    aplicacaoPratica:
      'Identifiquem áreas em que o cônjuge precisa de mais apoio emocional neste tempo e sejam abrigo seguro um para o outro.',
    oracaoSugerida:
      'Deus de misericórdia, aquece continuamente o coração deste casal com o fogo do Teu Espírito. Que o amor fiel deles cubra toda fragilidade e proteja toda a família. Amém.',
  },
  {
    anos: 8,
    nome: 'Bodas de Papoula',
    simbolo: 'Papoula (ou Barro)',
    categoria: 'primeiros_anos',
    significadoBasico:
      'A papoula simboliza a vitalidade, a renovação e a cor vibrante da vida a dois; também associada ao barro moldável nas mãos do oleiro, lembra que o casamento está em constante aperfeiçoamento.',
    ministracaoBiblica:
      'O profeta Jeremias contemplou a casa do oleiro e ouviu o Senhor declarar que Ele tem poder para moldar o vaso conforme a Sua boa vontade (Jr 18:4-6). Aos oito anos — número que na Bíblia simboliza novos começos —, Deus convida o casal a permanecer moldável em Suas mãos.\n\nQuando marido e esposa abrem mão da teimosia e permitem que o Senhor molde seus caracteres, o casamento floresce com vigor renovado, refletindo a glória do Criador.',
    versiculoReferencia: 'Jeremias 18:6',
    versiculoTexto:
      'Eis que, como o barro na mão do oleiro, assim sois vós na minha mão, diz o Senhor.',
    aplicacaoPratica:
      'Orem juntos entregando ao Senhor planos para os próximos anos, pedindo um coração ensinável e aberto às melhorias que Deus deseja realizar no lar.',
    oracaoSugerida:
      'Senhor Oleiro, continua moldando este casal segundo o Teu propósito eterno. Renova as cores da alegria e inicia novos tempos de bênção nesta casa. Em nome de Jesus, amém.',
  },
  {
    anos: 9,
    nome: 'Bodas de Cerâmica',
    simbolo: 'Cerâmica',
    categoria: 'primeiros_anos',
    significadoBasico:
      'A cerâmica é o barro que passou pelo fogo e ganhou forma, beleza e utilidade duradoura. Aos nove anos, a união revela maturidade forjada pelas provas superadas juntos.',
    ministracaoBiblica:
      'A cerâmica só adquire resistência após passar pelo forno. Da mesma forma, ao longo de nove anos, o casal enfrenta desafios, decisões e provas que, nas mãos de Deus, produzem perseverança e caráter aprovado (Rm 5:3-5).\n\nO apóstolo Paulo lembra que trazemos o tesouro do Evangelho em vasos de barro, para que a excelência do poder seja de Deus (2 Co 4:7). Um lar moldado pelo Senhor torna-se vaso de honra, útil para abençoar outras famílias na igreja.',
    versiculoReferencia: 'Romanos 5:3-4',
    versiculoTexto:
      'Sabendo que a tribulação produz a paciência, e a paciência, a experiência, e a experiência, a esperança.',
    aplicacaoPratica:
      'Relembrem duas grandes vitórias que Deus concedeu ao casal nestes nove anos e testemunhem gratidão em família.',
    oracaoSugerida:
      'Pai querido, obrigado por transformar cada prova destes nove anos em maturidade e firmeza. Usa este lar como vaso de honra para abençoar muitas outras famílias. Amém.',
  },
  {
    anos: 10,
    nome: 'Bodas de Estanho',
    simbolo: 'Estanho (ou Zinco)',
    categoria: 'consolidacao',
    significadoBasico:
      'Completar uma década de casamento é um marco memorável. O estanho é um metal maleável, brilhante e resistente à corrosão, simbolizando a flexibilidade sábia e a durabilidade de dez anos de aliança.',
    ministracaoBiblica:
      'Chegar aos dez anos de casamento é motivo de solene ação de graças — um verdadeiro "Ebenézer", declarando: "Até aqui nos ajudou o Senhor" (1 Sm 7:12). O estanho não enferruja facilmente porque resiste às ações do tempo; assim também o casamento cristão resiste ao desgaste quando é preservado pelo temor de Deus e pelo perdão diário.\n\nEm Efésios 5:25-33, Paulo compara a aliança conjugal ao amor sacrificial de Cristo pela Sua Igreja. Uma década de fidelidade aponta para o mundo que a graça de Deus sustenta a família tradicional segundo o Seu propósito original.',
    versiculoReferencia: '1 Samuel 7:12',
    versiculoTexto:
      'E chamou o seu nome Ebenézer, e disse: Até aqui nos ajudou o Senhor.',
    aplicacaoPratica:
      'Celebrem esta primeira década com um culto de gratidão no lar, renovando o compromisso de caminhar na mesma direção espiritual pelos próximos dez anos.',
    oracaoSugerida:
      'Senhor nosso Deus, levantamos um altar de gratidão pelos dez anos de fidelidade deste casal. Preserva o brilho desta aliança, livra-os de todo desgaste e derrama nova unção sobre esta casa. Amém.',
  },
  {
    anos: 11,
    nome: 'Bodas de Aço',
    simbolo: 'Aço',
    categoria: 'consolidacao',
    significadoBasico:
      'O aço simboliza força extraordinária, proteção e resistência às pressões. Aos onze anos, a união conjugal demonstra uma liga firme capaz de enfrentar grandes batalhas sem se romper.',
    ministracaoBiblica:
      'O aço nasce da combinação purificada de elementos submetidos a altas temperaturas. Na caminhada cristã, a unidade do casal se fortalece quando ambos vestem toda a armadura de Deus (Ef 6:10-18) e lutam de joelhos pelo seu lar.\n\nAs Escrituras ensinam que "como o ferro com o ferro se aguça, assim o homem afia o rosto do seu amigo" (Pv 27:17). Marido e esposa que se edificam mutuamente tornam-se uma fortaleza espiritual para seus filhos e gerações.',
    versiculoReferencia: 'Efésios 6:10',
    versiculoTexto:
      'No demais, irmãos meus, fortalecei-vos no Senhor e na força do seu poder.',
    aplicacaoPratica:
      'Separem um momento de intercessão específica pela proteção espiritual dos filhos, trabalho e ministério da família.',
    oracaoSugerida:
      'Deus forte e poderoso, reveste este casamento com a força do Teu poder. Que nenhuma investida contrária prevaleça contra este lar edificado em Cristo. Amém.',
  },
  {
    anos: 12,
    nome: 'Bodas de Seda',
    simbolo: 'Seda (ou Ônix)',
    categoria: 'consolidacao',
    significadoBasico:
      'A seda combina suavidade refinada com surpreendente resistência. Aos doze anos, o casal descobre que firmeza e delicadeza andam juntas em um casamento maduro.',
    ministracaoBiblica:
      'Na Palavra de Deus, o número doze representa governo espiritual, organização e completude da família da fé. A seda lembra que, mesmo após mais de uma década juntos, o trato gentil, o respeito mútuo e a doçura nas palavras continuam sendo indispensáveis (Pv 15:1).\n\nO lar cristão maduro não perde a ternura com o passar dos anos; ao contrário, o amor amadurecido em Cristo aprende a ser firme nos valores bíblicos e suave no trato diário.',
    versiculoReferencia: 'Provérbios 15:1',
    versiculoTexto:
      'A resposta branda desvia o furor, mas a palavra dura suscita a ira.',
    aplicacaoPratica:
      'Cultivem conversas tranquilas sem pressa e celebrem as qualidades que mais admiram um no outro após doze anos.',
    oracaoSugerida:
      'Senhor, concede a este casal a suavidade da paz e a firmeza da fidelidade. Que o falar e o agir dentro deste lar reflitam sempre a mansidão de Jesus. Amém.',
  },
  {
    anos: 13,
    nome: 'Bodas de Linho',
    simbolo: 'Linho (ou Renda)',
    categoria: 'consolidacao',
    significadoBasico:
      'O linho é um tecido nobre, puro e durável que fica ainda mais macio com o uso. Aos treze anos, retrata um amor sincero, transparente e cada vez mais confortável na convivência.',
    ministracaoBiblica:
      'Na Bíblia, o linho fino simboliza santidade, pureza e atos de justiça (Ap 19:8). A aliança conjugal deve ser honrada por todos e preservada em santidade e fidelidade absoluta (Hb 13:4).\n\nO casal que caminha na transparência diante de Deus e um diante do outro desfruta de paz interior e autoridade espiritual para ensinar os filhos pelo exemplo diário.',
    versiculoReferencia: 'Hebreus 13:4',
    versiculoTexto:
      'Venerado seja entre todos o matrimônio e o leito sem mácula.',
    aplicacaoPratica:
      'Reafirmem o compromisso de transparência total, fidelidade de pensamento e santidade na vida familiar.',
    oracaoSugerida:
      'Deus Santo, guarda este casamento em pureza, lealdade e transparência. Que o testemunho deste lar inspire outros casais a honrarem o matrimônio segundo a Tua Palavra. Amém.',
  },
  {
    anos: 14,
    nome: 'Bodas de Marfim',
    simbolo: 'Marfim',
    categoria: 'consolidacao',
    significadoBasico:
      'O marfim simboliza nobreza, raridade e valor preservado ao longo do tempo. Aos catorze anos, a relação revela uma história única e preciosa construída com constância.',
    ministracaoBiblica:
      'A Escritura ensina que um lar edificado na sabedoria divina possui valor inestimável, superior às riquezas passageiras (Pv 24:3-4). Ao longo de catorze anos, o casal acumula memórias, livramentos e experiências com Deus que nenhum bem material pode comprar.\n\nValorizar o cônjuge como dádiva preciosa do Senhor renova diariamente a gratidão e protege o coração contra o descuido.',
    versiculoReferencia: 'Provérbios 24:3-4',
    versiculoTexto:
      'Com a sabedoria se edifica a casa, e com a inteligência ela se firma; e pelo conhecimento se encherão as câmaras de todas as substâncias preciosas e deleitáveis.',
    aplicacaoPratica:
      'Reúnam fotos ou lembranças destes catorze anos e agradeçam a Deus por cada etapa vencida em família.',
    oracaoSugerida:
      'Senhor, enche as câmaras deste lar com a Tua sabedoria, paz e alegria. Abençoa cada projeto desta família e multiplica os frutos da sua fidelidade. Amém.',
  },
  {
    anos: 15,
    nome: 'Bodas de Cristal',
    simbolo: 'Cristal',
    categoria: 'consolidacao',
    significadoBasico:
      'O cristal representa clareza, transparência, pureza e brilho. Completar quinze anos de casamento celebra uma aliança limpa, onde o casal se conhece profundamente e reflete luz.',
    ministracaoBiblica:
      'O cristal não esconde sombras: deixa a luz atravessar e resplandecer em múltiplas cores. Da mesma forma, Jesus declarou que os Seus discípulos são a luz do mundo (Mt 5:14-16). Um casamento de quinze anos que permanece firme em Cristo torna-se farol para a igreja e para a comunidade.\n\nAo mesmo tempo, o cristal lembra que mesmo uma aliança longa e brilhante merece cuidado contínuo para não se trincar por negligência. A oração constante mantém a transparência e o brilho da comunhão.',
    versiculoReferencia: 'Mateus 5:16',
    versiculoTexto:
      'Assim resplandeça a vossa luz diante dos homens, para que vejam as vossas boas obras e glorifiquem o vosso Pai, que está nos céus.',
    aplicacaoPratica:
      'Considerem compartilhar o testemunho dos seus 15 anos em um encontro de casais ou mentorar um casal recém-casado na igreja.',
    oracaoSugerida:
      'Pai das luzes, louvamos-Te pelos quinze anos de aliança deste casal. Mantém o casamento deles cristalino na sinceridade, brilhante no testemunho e guardado sob as Tuas asas. Amém.',
  },
  {
    anos: 16,
    nome: 'Bodas de Turmalina',
    simbolo: 'Turmalina (ou Safira)',
    categoria: 'consolidacao',
    significadoBasico:
      'A turmalina é uma pedra preciosa conhecida por sua diversidade de cores e brilho intenso, simbolizando a riqueza de experiências vividas em dezesseis anos de caminhada conjunta.',
    ministracaoBiblica:
      'Ao longo de dezesseis anos, o casamento atravessa estações variadas — tempos de alegria, crescimento, ajustes e provações — e Deus faz com que todas as coisas cooperem para o bem daqueles que O amam (Rm 8:28).\n\nA beleza do matrimônio cristão está na fidelidade em todas as estações, reconhecendo que a graça do Senhor é multiforme e suficiente para cada fase da família.',
    versiculoReferencia: 'Romanos 8:28',
    versiculoTexto:
      'E sabemos que todas as coisas contribuem juntamente para o bem daqueles que amam a Deus.',
    aplicacaoPratica:
      'Façam um momento de ação de graças destacando como Deus transformou momentos desafiadores em crescimento para o casal.',
    oracaoSugerida:
      'Senhor, obrigado porque a Tua boa mão tem conduzido este casal em cada estação. Continua lapidando esta família para refletir a Tua glória. Amém.',
  },
  {
    anos: 17,
    nome: 'Bodas de Rosa',
    simbolo: 'Rosa',
    categoria: 'consolidacao',
    significadoBasico:
      'A rosa simboliza o amor apaixonado, a beleza e o cuidado com os espinhos da vida. Aos dezessete anos, lembra que o carinho e a admiração precisam continuar vivos e cultivados.',
    ministracaoBiblica:
      'Em Cantares de Salomão, o amor conjugal é exaltado com poesia e beleza santa, revelando que Deus se alegra na afeição sincera entre marido e esposa. Mesmo que a jornada apresente espinhos, o amor que vem de Deus sabe proteger, perdoar e fazer a beleza prevalecer.\n\nO apóstolo Paulo instrui os maridos a amarem suas esposas com dedicação constante e as esposas a respeitarem seus maridos, mantendo o lar florido pela graça (Ef 5:33).',
    versiculoReferencia: 'Efésios 5:33',
    versiculoTexto:
      'Assim também vós, cada um em particular ame a sua própria mulher como a si mesmo, e a mulher reverencie o marido.',
    aplicacaoPratica:
      'Resgatem um programa especial que gostavam de fazer no início do casamento e expressem carinho de forma concreta hoje.',
    oracaoSugerida:
      'Senhor Jesus, renova a afeição, o respeito e o encanto neste lar. Que o amor deste casal continue florescendo em santidade e alegria. Amém.',
  },
  {
    anos: 18,
    nome: 'Bodas de Turquesa',
    simbolo: 'Turquesa',
    categoria: 'consolidacao',
    significadoBasico:
      'A turquesa evoca serenidade, equilíbrio e maturidade plena — a "maioridade" do casamento aos dezoito anos, marcada por sabedoria e paz conquistadas juntos.',
    ministracaoBiblica:
      'Completar dezoito anos de união significa alcançar uma maturidade abençoada no relacionamento. A Palavra de Deus promete paz perfeita àqueles cujo propósito está firme no Senhor (Is 26:3).\n\nNessa fase, muitos casais já colhem o resultado da educação cristã dos filhos e assumem papel ainda mais influente no serviço ao Reino de Deus, servindo de referência estável para toda a congregação.',
    versiculoReferencia: 'Isaías 26:3',
    versiculoTexto:
      'Tu conservarás em paz aquele cuja mente está firme em ti; porque ele confia em ti.',
    aplicacaoPratica:
      'Agradeçam pela maturidade alcançada e dediquem tempo para planejar novos sonhos familiares sob a direção de Deus.',
    oracaoSugerida:
      'Deus de paz, derrama serenidade, saúde e sabedoria sobre este casal nestes dezoito anos de aliança. Que a confiança no Teu nome guie cada passo do lar. Amém.',
  },
  {
    anos: 19,
    nome: 'Bodas de Cretone',
    simbolo: 'Cretone (ou Água-Marinha)',
    categoria: 'consolidacao',
    significadoBasico:
      'O cretone é um tecido forte, encorpado e aconchegante; a água-marinha remete à profundidade e clareza das águas. Aos dezenove anos, celebra a solidez confortável da parceria de longa data.',
    ministracaoBiblica:
      'O profeta Isaías ensina que os que esperam no Senhor renovam as suas forças e caminham sem se fatigar (Is 40:31). Chegar às vésperas de duas décadas de casamento exige perseverança diária e renovo constante no Espírito Santo.\n\nA parceria conjugal construída com oração e lealdade torna-se um testemunho poderoso de que o compromisso cristão supera o cansaço do tempo.',
    versiculoReferencia: 'Isaías 40:31',
    versiculoTexto:
      'Mas os que esperam no Senhor renovarão as suas forças, subirão com asas como águias; correrão e não se cansarão; caminharão e não se fatigarão.',
    aplicacaoPratica:
      'Tirem um tempo de descanso juntos, renovando o ânimo físico e espiritual para entrarem na nova década de união com vigor.',
    oracaoSugerida:
      'Senhor, renova as forças deste casal como as da águia. Concede ânimo, saúde e alegria transbordante ao prepararem-se para completar duas décadas de aliança. Amém.',
  },
  {
    anos: 20,
    nome: 'Bodas de Porcelana',
    simbolo: 'Porcelana',
    categoria: 'maturidade',
    significadoBasico:
      'A porcelana é delicada na aparência, mas submetida a altíssimas temperaturas para se tornar refinada, resistente e valiosa. Vinte anos de casamento celebram elegância, resistência e cuidado precioso.',
    ministracaoBiblica:
      'Duas décadas de matrimônio refletem um trabalho cuidadoso de Deus na vida do casal. Como a porcelana fina que passa pelo fogo purificador para adquirir brilho e nobreza, o casamento cristão amadurece quando passa pelas provas mantendo a fé, o perdão e a fidelidade.\n\nEm Josué 24:15, encontramos a declaração firme de uma casa consolidada: "Eu e a minha casa serviremos ao Senhor". Vinte anos de aliança confirmam a bênção de escolher servir a Deus todos os dias.',
    versiculoReferencia: 'Josué 24:15',
    versiculoTexto:
      'Porém, se vos parece mal aos vossos olhos servir ao Senhor, escolhei hoje a quem sirvais; porém eu e a minha casa serviremos ao Senhor.',
    aplicacaoPratica:
      'Promovam uma celebração em família compartilhando com filhos e amigos as maiores lições que aprenderam em 20 anos de caminhada com Cristo.',
    oracaoSugerida:
      'Pai eterno, rendemos graças pelos vinte anos de união deste casal. Conserva a beleza, a delicadeza e a resistência desta aliança para que esta casa continue servindo ao Senhor com alegria. Amém.',
  },
  {
    anos: 21,
    nome: 'Bodas de Zircão',
    simbolo: 'Zircão',
    categoria: 'maturidade',
    significadoBasico:
      'O zircão é uma das gemas mais antigas e luminosas da terra, admirada por seu alto brilho e dispersão de luz. Aos vinte e um anos, celebra a maturidade plena de uma aliança que atravessa décadas sem perder o fulgor.',
    ministracaoBiblica:
      'Na Palavra de Deus, o justo brilha como a luz da manhã quando caminha na fidelidade e na obediência (Pv 4:18). Ao entrar na terceira década de matrimônio, o casal já superou a fase da inexperiência e passa a refletir a luz de Cristo com brilho mais constante e maduro.\n\nO zircão conserva sua beleza natural mesmo após eras de pressão geológica; da mesma forma, o lar firmado na Rocha eterna mantém sua integridade, testemunhando à família e à igreja que o temor do Senhor preserva a aliança.',
    versiculoReferencia: 'Salmos 37:5-6',
    versiculoTexto:
      'Entrega o teu caminho ao Senhor; confia nele, e ele tudo fará. E ele fará sobressair a tua justiça como a luz e o teu juízo como o meio-dia.',
    aplicacaoPratica:
      'Entreguem juntos ao Senhor os novos projetos desta nova década de casamento e reservem um jantar especial para celebrar os 21 anos de caminhada.',
    oracaoSugerida:
      'Senhor, faz resplandecer a Tua luz sobre estes vinte e um anos de união. Firma os passos deste casal em retidão, saúde e alegria contínua na Tua presença. Amém.',
  },
  {
    anos: 22,
    nome: 'Bodas de Louça',
    simbolo: 'Louça',
    categoria: 'maturidade',
    significadoBasico:
      'A louça simboliza o acolhimento ao redor da mesa, a hospitalidade e o cuidado cotidiano do lar. Aos vinte e dois anos, celebra a harmonia de uma família que cultiva comunhão e gratidão no dia a dia.',
    ministracaoBiblica:
      'Nas Escrituras, a mesa é lugar de aliança, paz e partilha — desde a comunhão familiar no Salmo 128 até a hospitalidade praticada pela Igreja primitiva (At 2:46). A louça usada na casa lembra que a beleza do casamento não está apenas nos grandes eventos, mas no serviço humilde e amoroso de cada refeição compartilhada.\n\nAssim como uma peça de louça exige mãos cuidadosas para permanecer intacta, o respeito mútuo e a gentileza diária guardam o coração do cônjuge e transformam o lar em um santuário de hospitalidade cristã.',
    versiculoReferencia: 'Atos 2:46',
    versiculoTexto:
      'E, perseverando unânimes todos os dias no templo e partindo o pão em casa, comiam juntos com alegria e singeleza de coração.',
    aplicacaoPratica:
      'Preparem uma mesa especial em família com ação de graças, convidando filhos ou amigos queridos para celebrar a hospitalidade cristã do lar.',
    oracaoSugerida:
      'Pai bondoso, abençoa a mesa e o lar deste casal nestes vinte e dois anos de união. Que nunca falte o pão diário, a paz e a alegria singela nesta casa. Em nome de Jesus, amém.',
  },
  {
    anos: 23,
    nome: 'Bodas de Palha',
    simbolo: 'Palha',
    categoria: 'maturidade',
    significadoBasico:
      'A palha representa simplicidade, leveza e a força do entrelaçamento: fios simples, quando trançados juntos, tornam-se firmes, úteis e acolhedores — retrato de um amor despretensioso e solidário.',
    ministracaoBiblica:
      'Deus frequentemente escolhe a simplicidade para manifestar a Sua glória — o próprio Salvador nasceu em uma manjedoura humilde, lembrando-nos de que a verdadeira grandeza de um lar não está na ostentação, mas na presença de Cristo.\n\nAos vinte e três anos de casamento, o casal aprende o segredo do contentamento ensinado por Paulo (Fp 4:11-13): saber viver com gratidão em toda e qualquer circunstância, unidos pela força que vem do Senhor.',
    versiculoReferencia: 'Filipenses 4:12-13',
    versiculoTexto:
      'Sei estar abatido e sei também ter abundância; em toda a maneira e em todas as coisas, estou instruído, tanto a ter fartura como a ter fome. Posso todas as coisas naquele que me fortalece.',
    aplicacaoPratica:
      'Pratiquem a gratidão pelas bênçãos simples do cotidiano, agradecendo juntos por pequenas provisões e gestos de cuidado que muitas vezes passam despercebidos.',
    oracaoSugerida:
      'Senhor Jesus, ensina este casal a viver sempre com coração grato e contente. Fortalece o vínculo deles na simplicidade do Evangelho e derrama paz sobre o lar. Amém.',
  },
  {
    anos: 24,
    nome: 'Bodas de Opala',
    simbolo: 'Opala',
    categoria: 'maturidade',
    significadoBasico:
      'A opala é famosa pelo seu jogo único de cores que muda conforme a luz, simbolizando fidelidade, esperança e a riqueza irrepetível das memórias acumuladas às vésperas das Bodas de Prata.',
    ministracaoBiblica:
      'Chegar aos vinte e quatro anos de matrimônio é contemplar a multiforme graça de Deus atuando sobre a família (1 Pe 4:10). Cada fase vivida — da juventude à maturidade — trouxe cores diferentes à história do casal, revelando que o Senhor é fiel em todos os tempos.\n\nÀs portas de um quarto de século de aliança, o coração do casal é convidado a renovar a esperança no Deus que completa a boa obra que começou (Fp 1:6).',
    versiculoReferencia: 'Filipenses 1:6',
    versiculoTexto:
      'Tendo por certo isto mesmo: que aquele que em vós começou a boa obra a aperfeiçoará até ao Dia de Jesus Cristo.',
    aplicacaoPratica:
      'Comecem a planejar com carinho a celebração das Bodas de Prata no próximo ano, relembrando os livramentos e promessas cumpridas nestes 24 anos.',
    oracaoSugerida:
      'Deus fiel, aperfeiçoa cada vez mais a boa obra iniciada neste casamento há vinte e quatro anos. Concede alegria, saúde e expectativas santas rumo às Bodas de Prata. Amém.',
  },
  {
    anos: 25,
    nome: 'Bodas de Prata',
    simbolo: 'Prata',
    categoria: 'maturidade',
    significadoBasico:
      'Um quarto de século de união! A prata é um metal nobre, purificado no fogo, reluzente e de altíssimo valor. As Bodas de Prata celebram 25 anos de fidelidade, história construída e testemunho sólido.',
    ministracaoBiblica:
      'Na Palavra de Deus, a prata refinada simboliza pureza, redenção e palavras verdadeiras e provadas (Sl 12:6; Pv 25:11). Alcançar 25 anos de casamento é uma vitória extraordinária para a glória de Deus, evidenciando que o amor verdadeiro "tudo sofre, tudo crê, tudo espera, tudo suporta" (1 Co 13:7).\n\nSegundo a fé cristã pentecostal (Cap. 24 da Declaração de Fé), um casamento que alcança o jubileu de prata é coluna viva na igreja local, comprovando às novas gerações que a aliança instituída por Deus é bendita, possível e vitoriosa.',
    versiculoReferencia: '1 Coríntios 13:7-8',
    versiculoTexto:
      'Tudo sofre, tudo crê, tudo espera, tudo suporta. A caridade nunca falha.',
    aplicacaoPratica:
      'Realizem um Culto de Ação de Graças pelas Bodas de Prata na igreja ou no lar, abençoando os filhos e compartilhando conselhos com casais mais jovens.',
    oracaoSugerida:
      'Senhor Deus Todo-Poderoso, glorificamos o Teu nome pelos 25 anos de aliança deste casal. Continua purificando e abençoando este lar com saúde, paz e dupla honra rumo às Bodas de Ouro. Em nome de Jesus, amém.',
  },
  {
    anos: 26,
    nome: 'Bodas de Alexandrita',
    simbolo: 'Alexandrita',
    categoria: 'maturidade',
    significadoBasico:
      'A alexandrita é uma pedra rara capaz de mudar de tonalidade entre a luz do dia e a luz da noite, simbolizando a capacidade de adaptação sábia e constância do amor em todas as estações da vida.',
    ministracaoBiblica:
      'Depois de celebrar um quarto de século juntos, o casal descobre novas estações — mudanças na rotina, crescimento dos filhos, novos desafios profissionais e ministeriais. Como a alexandrita revela beleza tanto sob o sol quanto à noite, o amor cristão brilha tanto nos dias de bonança quanto nas noites de prova (Sl 139:12).\n\nQuando marido e esposa confiam no Senhor em cada transição da vida, descobrem que a graça divina renova o companheirismo e torna cada fase ainda mais significativa.',
    versiculoReferencia: 'Eclesiastes 3:1',
    versiculoTexto:
      'Tudo tem o seu tempo determinado, e há tempo para todo o propósito debaixo do céu.',
    aplicacaoPratica:
      'Conversem com calma sobre as mudanças atuais da família e alinhem juntos como apoiar um ao outro nesta nova estação após os 25 anos.',
    oracaoSugerida:
      'Senhor dos tempos e estações, acompanha este casal nos vinte e seis anos de casamento. Dá-lhes discernimento, unidade e alegria em cada nova fase da vida. Amém.',
  },
  {
    anos: 27,
    nome: 'Bodas de Crisoprázio',
    simbolo: 'Crisoprázio',
    categoria: 'maturidade',
    significadoBasico:
      'O crisoprázio é uma gema de verde suave e translúcido que simboliza equilíbrio, serenidade e renovação interior — virtudes amadurecidas ao longo de vinte e sete anos de aliança.',
    ministracaoBiblica:
      'Na visão da Nova Jerusalém, o crisoprázio figura entre as doze pedras preciosas que adornam os fundamentos da cidade santa (Ap 21:20). Isso nos lembra que o Senhor valoriza fundamentos firmes, transparentes e duradouros.\n\nAos vinte e sete anos de casamento, a serenidade que nasce da comunhão com o Espírito Santo substitui a pressa e a impulsividade, trazendo paz estável e sabedoria para aconselhar filhos e irmãos na fé.',
    versiculoReferencia: 'Apocalipse 21:20',
    versiculoTexto:
      'O quinto, sardônica; o sexto, sárdio; o sétimo, crisólito; o oitavo, berilo; o nono, topázio; o décimo, crisópraso; o undécimo, jacinto; o duodécimo, ametista.',
    aplicacaoPratica:
      'Reservem um tempo devocional a dois para ler um Salmo de gratidão e interceder pela paz dos lares da congregação.',
    oracaoSugerida:
      'Pai eterno, assenta este casamento sobre fundamentos preciosos e inabaláveis. Derrama serenidade, equilíbrio e renovação espiritual sobre estes 27 anos de aliança. Amém.',
  },
  {
    anos: 28,
    nome: 'Bodas de Hematita',
    simbolo: 'Hematita',
    categoria: 'maturidade',
    significadoBasico:
      'A hematita é um mineral rico em ferro, denso e de brilho metálico firme, simbolizando estabilidade, proteção e resistência sólida construída em vinte e oito anos de parceria.',
    ministracaoBiblica:
      'A estabilidade de um lar de vinte e oito anos não acontece por acaso: é fruto de decisões diárias de perdão, lealdade e perseverança na oração. O salmista declara que "os que confiam no Senhor serão como o monte Sião, que não se abala, mas permanece para sempre" (Sl 125:1).\n\nAssim como a hematita oferece firmeza e brilho sóbrio, o casal cristão maduro torna-se coluna de apoio para toda a família, transmitindo segurança emocional e fé firme.',
    versiculoReferencia: 'Salmos 125:1',
    versiculoTexto:
      'Os que confiam no Senhor serão como o monte Sião, que não se abala, mas permanece para sempre.',
    aplicacaoPratica:
      'Reconheçam e agradeçam verbalmente pelas áreas em que o cônjuge tem sido fortaleza e apoio constante para toda a família.',
    oracaoSugerida:
      'Senhor, Rocha eterna, mantém este lar firme como o monte Sião. Guarda este casal em saúde, proteção e unidade nestes vinte e oito anos de casamento. Amém.',
  },
  {
    anos: 29,
    nome: 'Bodas de Erva',
    simbolo: 'Erva',
    categoria: 'maturidade',
    significadoBasico:
      'A erva simboliza o frescor da vida, o aroma suave, o cuidado medicinal e a vitalidade que se renova continuamente. Aos vinte e nove anos, celebra um amor que cura, consola e traz vida ao lar.',
    ministracaoBiblica:
      'As Escrituras falam de palavras suaves que são "saúde para os ossos" (Pv 16:24) e da bondade do Senhor que conduz o Seu rebanho a pastos verdejantes e águas tranquilas (Sl 23:2). Aos vinte e nove anos de união, o lar cristão revela o valor do cuidado mútuo que restaura forças e acalma o espírito.\n\nÀs vésperas das Bodas de Pérola, Deus convida o casal a continuar semeando palavras de vida, ternura e encorajamento diário.',
    versiculoReferencia: 'Salmos 23:2-3',
    versiculoTexto:
      'Deitar-me faz em verdes pastos, guia-me mansamente a águas tranquilas. Refrigera a minha alma; guia-me pelas veredas da justiça por amor do seu nome.',
    aplicacaoPratica:
      'Façam um passeio tranquilo ao ar livre ou um café especial a dois, desfrutando do refrigério e preparando o coração para o marco dos 30 anos.',
    oracaoSugerida:
      'Bom Pastor, refrigera a alma deste casal e guia-os por pastos verdejantes de paz e saúde. Abençoa estes vinte e nove anos de aliança e prepara grandes alegrias para o trigésimo ano. Amém.',
  },
  {
    anos: 30,
    nome: 'Bodas de Pérola',
    simbolo: 'Pérola',
    categoria: 'maturidade',
    significadoBasico:
      'A pérola nasce lentamente dentro da ostra ao envolver um grão de areia com camadas preciosas de nácar. Aos trinta anos, simboliza a sabedoria de transformar dificuldades em joias de amor e paz.',
    ministracaoBiblica:
      'Jesus comparou o Reino dos Céus a uma pérola de grande valor (Mt 13:45-46), e as portas da Nova Jerusalém são descritas como doze pérolas (Ap 21:21). Em trinta anos de casamento, cada desafio vencido com oração e perdão foi revestido pela graça de Deus até se tornar uma pérola de maturidade.\n\nO casal de Bodas de Pérola carrega a serenidade de quem aprendeu que Deus é fiel em cada década e que o verdadeiro tesouro da vida está na família guardada no Senhor.',
    versiculoReferencia: 'Provérbios 31:10-12',
    versiculoTexto:
      'Mulher virtuosa, quem a achará? O seu valor muito excede o de rubis. O coração do seu marido está nela confiado, e a ela nenhuma fazenda faltará.',
    aplicacaoPratica:
      'Registrem em um caderno ou vídeo de família os testemunhos de milagres e livramentos destes 30 anos como herança espiritual para filhos e netos.',
    oracaoSugerida:
      'Senhor, obrigado por transformar cada lágrima e cada luta destes trinta anos em pérolas de graça. Honra este casal com longevidade, alegria e bênçãos sobre toda a sua descendência. Amém.',
  },
  {
    anos: 31,
    nome: 'Bodas de Nácar',
    simbolo: 'Nácar (Madrepérola)',
    categoria: 'maturidade',
    significadoBasico:
      'O nácar — ou madrepérola — é a camada reluzente que reveste e gera a pérola. Aos trinta e um anos, simboliza a continuidade do brilho, da proteção e da ternura que envolve a família após três décadas.',
    ministracaoBiblica:
      'Logo após o marco das Bodas de Pérola, o nácar lembra que o cuidado que formou a joia não cessa: ele continua revestindo o relacionamento com brilho suave e proteção constante. O apóstolo Paulo encoraja os crentes a nunca se cansarem de fazer o bem (Gl 6:9).\n\nNo casamento cristão de trinta e um anos, o amor maduro segue construindo camadas diárias de misericórdia, paciência e alegria na presença de Deus.',
    versiculoReferencia: 'Gálatas 6:9',
    versiculoTexto:
      'E não nos cansemos de fazer o bem, porque a seu tempo ceifaremos, se não houvermos desfalecido.',
    aplicacaoPratica:
      'Mantenham o hábito de pequenos gestos diários de cuidado e carinho, celebrando que o amor continua se renovando após os 30 anos.',
    oracaoSugerida:
      'Senhor, reveste este casamento com o brilho suave da Tua graça nestes trinta e um anos. Que este casal jamais se canse de semear amor e colha paz abundante. Amém.',
  },
  {
    anos: 32,
    nome: 'Bodas de Pinho',
    simbolo: 'Pinho',
    categoria: 'maturidade',
    significadoBasico:
      'O pinho é uma árvore perene, aromática e resistente ao inverno, mantendo seu verde o ano inteiro. Aos trinta e dois anos, representa vitalidade contínua, esperança firme e abrigo acolhedor.',
    ministracaoBiblica:
      'Na Bíblia, o pinheiro (ou cipreste/pinho) simboliza a transformação que o Senhor opera no deserto quando derrama a Sua bênção (Is 41:19). Ele não perde sua cor no frio, pois suas raízes alcançam o sustento necessário em toda estação.\n\nUm casal que completa trinta e dois anos de união em Cristo demonstra que a aliança conjugal pode permanecer verdejante, acolhedora e frutífera mesmo diante dos invernos da vida.',
    versiculoReferencia: 'Isaías 55:13',
    versiculoTexto:
      'Em lugar do espinheiro, crescerá a faia, e em lugar da sarça, crescerá a murta; e será isso para o Senhor por nome, por sinal eterno, que nunca se apagará.',
    aplicacaoPratica:
      'Compartilhem com familiares ou amigos uma lição prática sobre como manter a esperança e o bom humor vivos dentro do casamento.',
    oracaoSugerida:
      'Deus fiel, conserva este lar sempre verdejante, resistente e perfumado pela Tua presença nestes trinta e dois anos de união. Em nome de Jesus, amém.',
  },
  {
    anos: 33,
    nome: 'Bodas de Crizo',
    simbolo: 'Crizo (Crisólito)',
    categoria: 'maturidade',
    significadoBasico:
      'O crizo (ou crisólito) é uma pedra preciosa de brilho dourado-esverdeado associada à nobreza e à luz. Aos trinta e três anos, celebra uma aliança preciosa e luminosa amadurecida sob a bênção de Cristo.',
    ministracaoBiblica:
      'O número trinta e três evoca a plenitude do ministério terreno de nosso Senhor Jesus Cristo, que amou a Igreja e Se entregou por ela (Ef 5:25). O crisólito, citado entre as pedras dos fundamentos da Nova Jerusalém (Ap 21:20), remete à beleza duradoura daquilo que é firmado no Salvador.\n\nAos trinta e três anos de casamento, o casal celebra não apenas o tempo decorrido, mas a obra redentora de Cristo que santifica o lar e transforma a convivência em adoração.',
    versiculoReferencia: 'Efésios 5:25',
    versiculoTexto:
      'Vós, maridos, amai vossa mulher, como também Cristo amou a igreja e a si mesmo se entregou por ela.',
    aplicacaoPratica:
      'Façam uma oração de consagração agradecendo a Jesus por ser o centro do matrimônio ao longo destes 33 anos.',
    oracaoSugerida:
      'Senhor Jesus, Tu és o fundamento precioso deste lar. Abençoa estes trinta e três anos de aliança com a Tua paz, saúde e alegria que excede todo entendimento. Amém.',
  },
  {
    anos: 34,
    nome: 'Bodas de Oliveira',
    simbolo: 'Oliveira',
    categoria: 'maturidade',
    significadoBasico:
      'A oliveira é árvore milenar de raízes profundas, símbolo bíblico de paz, unção, longevidade e frutificação contínua. Aos trinta e quatro anos, retrata um lar ungido, pacífico e abençoador.',
    ministracaoBiblica:
      'Em toda a Escritura, a oliveira representa o povo abençoado por Deus e a família que teme ao Senhor: o Salmo 128 compara os filhos a "plantas de oliveira à roda da tua mesa", e o Salmo 52:8 declara: "Eu sou como a oliveira verde na casa de Deus".\n\nO azeite extraído da azeitona alimentava as lâmpadas do santuário e simboliza a unção do Espírito Santo. Aos trinta e quatro anos de união, este casal exala paz e carrega o azeite da experiência para iluminar novas gerações.',
    versiculoReferencia: 'Salmos 52:8',
    versiculoTexto:
      'Mas eu sou como a oliveira verde na casa de Deus; confio na misericórdia de Deus para sempre, eternamente.',
    aplicacaoPratica:
      'Orem juntos pedindo renovo da unção do Espírito Santo sobre o lar, os filhos e os projetos futuros da família.',
    oracaoSugerida:
      'Pai celestial, derrama o azeite fresco do Teu Espírito sobre este casal nestes 34 anos de casamento. Que esta família permaneça como oliveira verdejante na Tua casa. Amém.',
  },
  {
    anos: 35,
    nome: 'Bodas de Coral',
    simbolo: 'Coral',
    categoria: 'maturidade',
    significadoBasico:
      'O coral cresce lentamente nos oceanos formando recifes fortes que abrigam vida. Aos trinta e cinco anos, representa uma união profunda, ramificada e protetora para toda a família.',
    ministracaoBiblica:
      'Assim como um recife de coral resiste às correntes marítimas e oferece refúgio a muitas vidas, um casamento de 35 anos é abrigo de sabedoria para filhos, noras, genros e netos. As Escrituras declaram que "a coroa dos velhos são os filhos dos filhos; e a glória dos filhos são seus pais" (Pv 17:6).\n\nDeus honra a perseverança de um casal que construiu seu lar sobre a rocha de Cristo ao longo de três décadas e meia, multiplicando a Sua fidelidade de geração em geração (Sl 103:17).',
    versiculoReferencia: 'Salmos 103:17',
    versiculoTexto:
      'Mas a misericórdia do Senhor é de eternidade a eternidade sobre aqueles que o temem, e a sua justiça sobre os filhos dos filhos.',
    aplicacaoPratica:
      'Reúnam filhos e netos para uma mesa de gratidão e orem declarando bênçãos proféticas sobre as próximas gerações da família.',
    oracaoSugerida:
      'Deus eterno, estende a Tua misericórdia sobre este casal e sobre os filhos dos seus filhos. Conserva o vigor, a saúde e a alegria de servir ao Teu Reino nestes 35 anos de aliança. Amém.',
  },
  {
    anos: 36,
    nome: 'Bodas de Cedro',
    simbolo: 'Cedro',
    categoria: 'maturidade',
    significadoBasico:
      'O cedro é uma madeira nobre, incorruptível e aromática, usada em construções reais. Aos trinta e seis anos, simboliza dignidade, firmeza moral e um legado familiar que resiste ao tempo.',
    ministracaoBiblica:
      'Na Palavra de Deus, o cedro do Líbano é imagem de majestade, vigor e retidão: "O justo florescerá como a palmeira; crescerá como o cedro no Líbano" (Sl 92:12). Salomão revestiu o interior do Templo com madeira de cedro justamente por sua nobreza e resistência contra a deterioração.\n\nAos trinta e seis anos de casamento, o casal colhe o respeito de uma trajetória íntegra, cujo testemunho honra a Deus dentro e fora da igreja.',
    versiculoReferencia: 'Salmos 92:12-13',
    versiculoTexto:
      'O justo florescerá como a palmeira; crescerá como o cedro no Líbano. Os que estão plantados na casa do Senhor florescerão nos átrios do nosso Deus.',
    aplicacaoPratica:
      'Relembrem os princípios bíblicos que sempre guiaram o lar e compartilhem-nos em uma conversa afetuosa com filhos ou netos.',
    oracaoSugerida:
      'Senhor Deus, firma este lar como o cedro do Líbano: forte, nobre e aromático na Tua presença. Abençoa estes 36 anos de fidelidade com paz e longevidade. Amém.',
  },
  {
    anos: 37,
    nome: 'Bodas de Aventurina',
    simbolo: 'Aventurina',
    categoria: 'maturidade',
    significadoBasico:
      'A aventurina é um quartzo luminoso com inclusões cintilantes que remetem à esperança, serenidade e alegria de caminhar juntos. Aos trinta e sete anos, celebra a leveza de quem confia plenamente no amanhã com Deus.',
    ministracaoBiblica:
      'Mesmo após trinta e sete anos de história, a vida a dois continua sendo uma bela jornada de fé quando o casal mantém os olhos fixos nas promessas do Senhor. O profeta Jeremias recorda que os pensamentos de Deus para os Seus filhos são pensamentos de paz, para dar o fim esperado (Jr 29:11).\n\nA alegria do Senhor continua sendo a força do lar (Ne 8:10), renovando o entusiasmo para servir, viajar, receber a família e celebrar cada novo dia.',
    versiculoReferencia: 'Neemias 8:10',
    versiculoTexto:
      'Não vos entristeçais, porque a alegria do Senhor é a vossa força.',
    aplicacaoPratica:
      'Planejem uma pequena atividade nova ou passeio diferente juntos para celebrar a alegria e o vigor destes 37 anos.',
    oracaoSugerida:
      'Pai amado, renova a alegria do Teu Espírito no coração deste casal. Que estes trinta e sete anos sejam coroados com saúde, paz e entusiasmo para viver os Teus planos. Amém.',
  },
  {
    anos: 38,
    nome: 'Bodas de Carvalho',
    simbolo: 'Carvalho',
    categoria: 'maturidade',
    significadoBasico:
      'O carvalho é uma das árvores mais fortes, longevas e majestosas da natureza, oferecendo sombra generosa por gerações. Aos trinta e oito anos, simboliza força inabalável, honra e proteção familiar.',
    ministracaoBiblica:
      'O profeta Isaías chama os redimidos do Senhor de "árvores de justiça, plantação do Senhor, para que ele seja glorificado" (Is 61:3). Um casamento de trinta e oito anos assemelha-se a um carvalho frondoso: suas raízes são profundas, seu tronco resiste aos ventos e sua sombra abriga filhos, netos e amigos.\n\nEssa solidez é obra da graça divina respondendo à perseverança de um casal que nunca desistiu de orar e amar.',
    versiculoReferencia: 'Isaías 61:3',
    versiculoTexto:
      'A fim de que se chamem árvores de justiça, plantação do Senhor, para que ele seja glorificado.',
    aplicacaoPratica:
      'Agradeçam a Deus pelas gerações abençoadas sob a sombra deste lar e dediquem uma oração especial por cada membro da família.',
    oracaoSugerida:
      'Senhor Todo-Poderoso, faz deste casamento um carvalho de justiça para a Tua glória. Sustenta este casal com vigor, honra e proteção em todos os dias. Amém.',
  },
  {
    anos: 39,
    nome: 'Bodas de Mármore',
    simbolo: 'Mármore',
    categoria: 'maturidade',
    significadoBasico:
      'O mármore é uma pedra nobre, esculpida com precisão para obras monumentais e duradouras. Aos trinta e nove anos, celebra uma obra-prima de paciência, respeito e fidelidade às vésperas das Bodas de Esmeralda.',
    ministracaoBiblica:
      'Na preparação do Templo de Jerusalém, Davi reuniu pedras de mármore em abundância para a casa do Senhor (1 Cr 29:2), símbolo de excelência e permanência. Quase quatro décadas de casamento mostram o cinzel paciente de Deus aperfeiçoando o caráter do marido e da esposa.\n\nO que começou como um sonho jovem tornou-se um monumento vivo de graça, firmeza e beleza cristã.',
    versiculoReferencia: 'Salmos 144:12',
    versiculoTexto:
      'Para que nossos filhos sejam como plantas bem desenvolvidas na sua mocidade; para que as nossas filhas sejam como pedras de esquina lavradas à moda de palácio.',
    aplicacaoPratica:
      'Comecem a organizar com alegria o culto ou celebração dos 40 anos de casamento, reunindo fotos e memórias marcantes destas quase quatro décadas.',
    oracaoSugerida:
      'Deus Criador, obrigado por esculpir com graça e fidelidade estes trinta e nove anos de aliança. Concede saúde plena e júbilo ao entrarem no quadragésimo ano de casamento. Amém.',
  },
  {
    anos: 40,
    nome: 'Bodas de Esmeralda',
    simbolo: 'Esmeralda',
    categoria: 'maturidade',
    significadoBasico:
      'A esmeralda é uma pedra preciosa verde intensa, símbolo de esperança renovada, vitalidade e realeza. Quarenta anos de casamento celebram um amor profundo, duradouro e sempre vivo.',
    ministracaoBiblica:
      'Nas Escrituras, quarenta anos representam um ciclo completo de prova, fidelidade e entrada na terra prometida. A esmeralda aparece ao redor do Trono de Deus no Apocalipse como arco-íris de aliança eterna (Ap 4:3).\n\nChegar aos quarenta anos de casamento sob a bênção do Senhor é testemunhar ao mundo que o amor fundamentado na Palavra não envelhece nem perde o viço — pelo contrário, "na velhice ainda darão frutos; serão viçosos e florescentes" (Sl 92:14).',
    versiculoReferencia: 'Salmos 92:14',
    versiculoTexto:
      'Na velhice ainda darão frutos; serão viçosos e florescentes, para anunciarem que o Senhor é reto.',
    aplicacaoPratica:
      'Celebrem esta marca histórica renovando seus votos diante da família e da igreja, anunciando que o Senhor foi fiel durante todos estes 40 anos.',
    oracaoSugerida:
      'Senhor, que a Tua aliança de graça brilhe como esmeralda sobre este lar. Concede vigor renovado, saúde plena e frutos abundantes neste novo ciclo de vida a dois. Amém.',
  },
  {
    anos: 41,
    nome: 'Bodas de Seda Pura',
    simbolo: 'Seda Pura',
    categoria: 'maturidade',
    significadoBasico:
      'A seda pura representa nobreza, suavidade incomparável e requinte autêntico. Aos quarenta e um anos, celebra um amor refinado que dispensa excessos e valoriza a ternura genuína da convivência.',
    ministracaoBiblica:
      'Depois de ultrapassar o grande marco dos quarenta anos, o casamento entra em uma etapa de doçura e cumplicidade singulares. Como a seda pura não possui mistura artificial, o amor amadurecido em quatro décadas torna-se sincero, paciente e profundamente leal (Rm 12:9-10).\n\nA gentileza nos detalhes — um olhar atento, uma oração conjunta, uma palavra de cuidado — torna o cotidiano um reflexo da graça de Cristo.',
    versiculoReferencia: 'Romanos 12:9-10',
    versiculoTexto:
      'O amor seja não fingido. Aborrecei o mal e apegai-vos ao bem. Amai-vos cordialmente uns aos outros com amor fraternal, preferindo-vos em honra uns aos outros.',
    aplicacaoPratica:
      'Expressem hoje, em palavras claras ou em um pequeno bilhete, o quanto admiram a fidelidade e o carinho um do outro após 41 anos.',
    oracaoSugerida:
      'Senhor Jesus, conserva a pureza, a doçura e a sinceridade do amor neste lar. Abençoa estes quarenta e um anos com saúde, descanso e profunda comunhão. Amém.',
  },
  {
    anos: 42,
    nome: 'Bodas de Prata Dourada',
    simbolo: 'Prata Dourada',
    categoria: 'maturidade',
    significadoBasico:
      'A prata dourada une a pureza reluzente da prata ao brilho nobre do ouro, simbolizando a caminhada preciosa que já superou as Bodas de Prata e avança com honra rumo às Bodas de Ouro.',
    ministracaoBiblica:
      'Em Provérbios 25:11, a Escritura compara a palavra sábia a "maçãs de ouro em salvas de prata". A união desses dois metais nobres ilustra perfeitamente quarenta e dois anos de matrimônio: sabedoria refinada, respeito profundo e graça acumulada.\n\nCada década acrescentada sob o temor do Senhor aumenta o valor do testemunho familiar e fortalece a esperança na fidelidade de Deus.',
    versiculoReferencia: 'Provérbios 25:11',
    versiculoTexto:
      'Como maçãs de ouro em salvas de prata, assim é a palavra dita a seu tempo.',
    aplicacaoPratica:
      'Compartilhem uma palavra de sabedoria e bênção com um casal mais jovem da família ou da igreja, transmitindo a herança destes 42 anos.',
    oracaoSugerida:
      'Pai querido, honra este casal nestes quarenta e dois anos de aliança. Cerca-os de graça, palavras de vida e vigor renovado na caminhada rumo às Bodas de Ouro. Amém.',
  },
  {
    anos: 43,
    nome: 'Bodas de Azeviche',
    simbolo: 'Azeviche',
    categoria: 'maturidade',
    significadoBasico:
      'O azeviche é uma gema orgânica de brilho profundo e polimento raro, formada ao longo de eras pela compressão de madeiras nobres. Aos quarenta e três anos, simboliza profundidade, constância e valor único.',
    ministracaoBiblica:
      'Assim como a madeira antiga se transforma em joia reluzente sob a ação paciente do tempo, quarenta e três anos de casamento transformam a história cotidiana do casal em um tesouro inestimável diante de Deus.\n\nO apóstolo Paulo ensina que a perseverança na fé e no amor produz um peso eterno de glória (2 Co 4:17). Este casal dá testemunho vivo de que permanecer fiel vale a pena.',
    versiculoReferencia: '1 Coríntios 15:58',
    versiculoTexto:
      'Portanto, meus amados irmãos, sede firmes e constantes, sempre abundantes na obra do Senhor, sabendo que o vosso trabalho não é vão no Senhor.',
    aplicacaoPratica:
      'Relembrem com gratidão os anos de serviço conjunto na família e na obra do Senhor, reconhecendo que nenhum esforço de amor foi em vão.',
    oracaoSugerida:
      'Senhor, recompensa a constância e a fidelidade destes quarenta e três anos de união. Derrama saúde, paz e abundante alegria sobre este lar. Amém.',
  },
  {
    anos: 44,
    nome: 'Bodas de Carbonato',
    simbolo: 'Carbonato',
    categoria: 'maturidade',
    significadoBasico:
      'O carbonato é a base mineral de cristais, pérolas e rochas sólidas, simbolizando essência estrutural, coesão e fundamento firme construídos ao longo de quarenta e quatro anos de matrimônio.',
    ministracaoBiblica:
      'As estruturas mais duradouras da criação possuem uma base química sólida e coesa. No plano espiritual, o fundamento inabalável de toda família cristã é Jesus Cristo (1 Co 3:11). Quarenta e quatro anos de aliança revelam que a casa edificada sobre a Rocha suporta chuvas, rios e ventos sem jamais cair (Mt 7:25).\n\nEssa firmeza continua sendo exemplo seguro para filhos, netos e toda a comunidade de fé.',
    versiculoReferencia: 'Mateus 7:25',
    versiculoTexto:
      'E desceu a chuva, e correram rios, e assopraram ventos, e combateram aquela casa, e não caiu, porque estava edificada sobre a rocha.',
    aplicacaoPratica:
      'Orem juntos agradecendo a Deus por ter sustentado o fundamento do lar durante todas as tempestades e vitórias destes 44 anos.',
    oracaoSugerida:
      'Senhor Jesus, Rocha da nossa salvação, louvamos-Te por sustentar este casamento por quarenta e quatro anos. Guarda este lar em paz, firmeza e bênção contínua. Amém.',
  },
  {
    anos: 45,
    nome: 'Bodas de Safira',
    simbolo: 'Safira (ou Rubi)',
    categoria: 'maturidade',
    significadoBasico:
      'A safira, de azul profundo e raríssima dureza, simboliza fidelidade celestial, sabedoria e nobreza. Quarenta e cinco anos de união testemunham um amor inabalável e leal.',
    ministracaoBiblica:
      'Na Bíblia, a safira está ligada à visão da glória e fidelidade de Deus (Êx 24:10; Is 54:11). Quando o Senhor promete restaurar e firmar o Seu povo, Ele diz que assentará os seus alicerces sobre safiras.\n\nQuarenta e cinco anos de matrimônio cristão refletem um alicerce assentado na lealdade, no temor a Deus e na companhia constante do Espírito Santo. É um legado de honra que edifica toda a igreja.',
    versiculoReferencia: 'Isaías 54:11',
    versiculoTexto:
      'Eis que eu assentarei as tuas pedras com todo o ornamento e te fundarei sobre safiras.',
    aplicacaoPratica:
      'Dediquem este aniversário para abençoar casais da igreja com uma palavra de encorajamento baseada na sua trajetória de 45 anos.',
    oracaoSugerida:
      'Pai santo, honra este casal pelos 45 anos de lealdade e serviço. Guarda a sua saúde, multiplica a sua paz e guia-os com júbilo até o Jubileu de Ouro. Em nome de Jesus, amém.',
  },
  {
    anos: 46,
    nome: 'Bodas de Alabastro',
    simbolo: 'Alabastro',
    categoria: 'maturidade',
    significadoBasico:
      'O alabastro é uma pedra translúcida, nobre e delicadamente perfumada na tradição bíblica, usada para guardar unguentos preciosos. Aos quarenta e seis anos, simboliza devoção pura, entrega e amor que perfuma toda a casa.',
    ministracaoBiblica:
      'Nos Evangelhos, o vaso de alabastro ficou eternizado pelo gesto de adoração extravagante a Jesus, quando o perfume encheu toda a casa (Mc 14:3; Jo 12:3). Quarenta e seis anos de casamento cristão são como um vaso de alabastro derramado diante do Senhor em gratidão e serviço.\n\nO amor que serve sem reservas perfuma gerações inteiras e deixa uma marca inesquecível de devoção a Cristo.',
    versiculoReferencia: 'Marcos 14:3',
    versiculoTexto:
      'Veio uma mulher que trazia um vaso de alabastro, com unguento de nardo puro, de muito preço, e, quebrando o vaso, lho derramou sobre a cabeça.',
    aplicacaoPratica:
      'Façam um momento de louvor e adoração em casa, consagrando a Deus os 46 anos de entrega mútua e gratidão.',
    oracaoSugerida:
      'Senhor Jesus, recebe estes quarenta e seis anos de casamento como perfume suave de adoração. Enche este lar com a Tua presença, paz e consolo. Amém.',
  },
  {
    anos: 47,
    nome: 'Bodas de Jaspe',
    simbolo: 'Jaspe',
    categoria: 'maturidade',
    significadoBasico:
      'O jaspe é uma pedra preciosa de brilho cristalino e grande resistência, símbolo de glória, proteção e firmeza celestial. Aos quarenta e sete anos, celebra uma aliança nobre e resplandecente.',
    ministracaoBiblica:
      'No livro do Apocalipse, o jaspe aparece tanto na descrição da glória do Trono de Deus (Ap 4:3) quanto na muralha e no primeiro fundamento da Nova Jerusalém (Ap 21:18-19). É imagem bíblica de segurança eterna e esplendor divino.\n\nChegar aos quarenta e sete anos de união em Cristo é desfrutar de um lar cercado pelos muros da salvação e da fidelidade do Senhor.',
    versiculoReferencia: 'Apocalipse 21:18-19',
    versiculoTexto:
      'E a construção do seu muro era de jaspe, e a cidade de ouro puro, semelhante a vidro puro. E os fundamentos do muro da cidade estavam adornados de toda pedra preciosa.',
    aplicacaoPratica:
      'Agradeçam juntos pela proteção de Deus que cercou a família ao longo destas quase cinco décadas e orem pelas próximas gerações.',
    oracaoSugerida:
      'Deus de glória, continua sendo muralha de proteção e luz sobre este lar nestes 47 anos de casamento. Derrama saúde, alegria e honra sobre este casal. Amém.',
  },
  {
    anos: 48,
    nome: 'Bodas de Granito',
    simbolo: 'Granito',
    categoria: 'maturidade',
    significadoBasico:
      'O granito é uma rocha extremamente dura, sólida e praticamente indestrutível. Aos quarenta e oito anos, simboliza uma aliança inabalável, resistente a qualquer prova do tempo.',
    ministracaoBiblica:
      'As Escrituras exaltam o Senhor como a Rocha inabalável que sustenta os Seus servos de geração em geração (Sl 18:2). Quarenta e oito anos de casamento provam que uma aliança firmada na Palavra não se desgasta com as pressões do mundo — antes, consolida-se como granito.\n\nA fidelidade deste casal encoraja toda a igreja a crer na permanência e na bênção do matrimônio cristão.',
    versiculoReferencia: 'Salmos 18:2',
    versiculoTexto:
      'O Senhor é o meu rochedo, e o meu lugar forte, e o meu libertador; o meu Deus, a minha fortaleza, em quem confio.',
    aplicacaoPratica:
      'Celebrem este aniversário reunindo pessoas queridas para agradecer a Deus pela fortaleza construída nestes 48 anos.',
    oracaoSugerida:
      'Senhor, nosso Rochedo e Fortaleza, louvamos-Te pelos quarenta e oito anos de firmeza deste casal. Sustenta-os com vigor e paz até o Jubileu de Ouro e além. Amém.',
  },
  {
    anos: 49,
    nome: 'Bodas de Heliotrópio',
    simbolo: 'Heliotrópio',
    categoria: 'maturidade',
    significadoBasico:
      'O heliotrópio (cujo nome significa "voltado para o sol") simboliza coragem, vitalidade e perseverança sempre direcionada à luz. Aos quarenta e nove anos, marca a contagem solene para o Jubileu de Ouro.',
    ministracaoBiblica:
      'Na antiga Israel, o quadragésimo nono ano completava sete semanas de anos (7 × 7), preparando o toque solene da trombeta do Ano do Jubileu (Lv 25:8-10). Assim como o heliotrópio se volta para a luz do sol, este casal manteve o coração voltado para Cristo, o Sol da Justiça (Ml 4:2), durante quase meio século.\n\nÉ tempo de gratidão transbordante e alegre expectativa pelas Bodas de Ouro que se aproximam.',
    versiculoReferencia: 'Malaquias 4:2',
    versiculoTexto:
      'Mas para vós que temeis o meu nome nascerá o sol da justiça e salvação trará debaixo das suas asas.',
    aplicacaoPratica:
      'Iniciem os preparativos espirituais e familiares para o Culto de Ação de Graças das Bodas de Ouro no próximo ano.',
    oracaoSugerida:
      'Senhor, Sol da Justiça, resplandece sobre estes quarenta e nove anos de aliança. Concede saúde, vigor e júbilo indescritível ao prepararem-se para o Jubileu de Ouro. Em nome de Jesus, amém.',
  },
  {
    anos: 50,
    nome: 'Bodas de Ouro',
    simbolo: 'Ouro',
    categoria: 'jubileu',
    significadoBasico:
      'Meio século de aliança! O ouro é o metal mais nobre e incorruptível, purificado no fogo e símbolo de realeza e eternidade. As Bodas de Ouro celebram 50 anos de amor fiel, cumplicidade e legado.',
    ministracaoBiblica:
      'Na Lei do Senhor, o quinquagésimo ano era o Ano do Jubileu — tempo de trombetas, festa solene, descanso e celebração da bondade de Deus (Lv 25:10). Alcançar 50 anos de casamento cristão é um verdadeiro Jubileu de Ouro que glorifica o Criador da família.\n\nComo o ouro provado no fogo (1 Pe 1:7), este casamento atravessou décadas, mudanças de gerações, alegrias e lutas sem perder o seu valor nem a sua essência. As Bodas de Ouro são um sermão vivo de que "as muitas águas não poderiam apagar este amor, nem os rios afogá-lo" (Ct 8:7).',
    versiculoReferencia: 'Cantares 8:7',
    versiculoTexto:
      'As muitas águas não poderiam apagar este amor, nem os rios afogá-lo.',
    aplicacaoPratica:
      'Realizem um Culto Solene de Jubileu de Ouro com toda a família e a igreja, celebrando a fidelidade de Deus em meio século de história.',
    oracaoSugerida:
      'Senhor dos Exércitos, louvamos-Te com todo o nosso coração pelo Jubileu de Ouro deste amado casal. Coroa-os de graça, saúde, paz e alegria cercados pelo amor de toda a sua descendência. Em nome de Jesus, amém.',
  },
  {
    anos: 55,
    nome: 'Bodas de Ametista',
    simbolo: 'Ametista',
    categoria: 'jubileu',
    significadoBasico:
      'A ametista, gema preciosa de tonalidade púrpura, simboliza serenidade espiritual, dignidade e proteção divina. Cinquenta e cinco anos de casamento refletem paz profunda e realeza em Cristo.',
    ministracaoBiblica:
      'A ametista compõe os fundamentos da cidade celestial (Ap 21:20) e estava presente no peitoral do sumo sacerdote em Israel. Aos 55 anos de matrimônio, o casal carrega a dignidade sacerdotal de quem intercedeu pela família durante toda uma vida.\n\nA promessa do Senhor permanece viva: "Até à velhice eu serei o mesmo e ainda até às cãs eu vos carregarei" (Is 46:4). Deus continua sustentando cada passo com ternura.',
    versiculoReferencia: 'Isaías 46:4',
    versiculoTexto:
      'E até à velhice eu serei o mesmo e ainda até às cãs eu vos carregarei; eu o fiz, e eu vos levarei, e eu vos trarei, e vos guardarei.',
    aplicacaoPratica:
      'Promovam um encontro íntimo de gratidão com a família para celebrar a paz e o cuidado do Senhor nestes 55 anos.',
    oracaoSugerida:
      'Deus fiel, cumpre a Tua promessa sobre este casal, carregando-os com ternura, saúde e proteção em cada novo dia. Em nome de Jesus, amém.',
  },
  {
    anos: 60,
    nome: 'Bodas de Diamante',
    simbolo: 'Diamante',
    categoria: 'jubileu',
    significadoBasico:
      'O diamante é a pedra mais resistente, pura e luminosa da natureza. Sessenta anos de união celebram uma aliança indestrutível, lapidada pelo tempo e radiante de amor e honra.',
    ministracaoBiblica:
      'Sessenta anos de matrimônio são um milagre de constância e graça divina. Como o diamante que resiste a toda pressão e reflete a luz com esplendor incomparável, um casamento de seis décadas proclama a fidelidade imutável de Deus.\n\nO Salmo 126:3 expressa o cântico deste jubileu: "Grandes coisas fez o Senhor por nós, e por isso estamos alegres." Este lar é tesouro inestimável para a igreja e monumento vivo da bênção de Deus sobre a família.',
    versiculoReferencia: 'Salmos 126:3',
    versiculoTexto:
      'Grandes coisas fez o Senhor por nós, e por isso estamos alegres.',
    aplicacaoPratica:
      'Homenageiem o casal com uma placa ou relatório oficial de Jubileu de Diamante diante da igreja, honrando seu legado de fidelidade.',
    oracaoSugerida:
      'Pai Eterno, rendemos glórias a Ti pelos 60 anos de aliança deste casal precioso. Que o brilho da Tua presença ilumine continuamente os seus dias e abençoe todas as gerações que nasceram deste lar. Amém.',
  },
  {
    anos: 65,
    nome: 'Bodas de Platina',
    simbolo: 'Platina',
    categoria: 'jubileu',
    significadoBasico:
      'A platina é ainda mais rara e resistente que o ouro, mantendo seu brilho sem jamais oxidar. Sessenta e cinco anos de casamento celebram uma raridade preciosa de companheirismo e devoção.',
    ministracaoBiblica:
      'Alcançar 65 anos juntos é desfrutar da promessa bíblica de longevidade e honra: "Com longura de dias fartá-lo-ei e lhe mostrarei a minha salvação" (Sl 91:16).\n\nA raridade dessa aliança inspira toda a igreja a perseverar no amor que não busca seus próprios interesses, mas glorifica a Cristo até o fim.',
    versiculoReferencia: 'Salmos 91:16',
    versiculoTexto:
      'Fartá-lo-ei com longura de dias e lhe mostrarei a minha salvação.',
    aplicacaoPratica:
      'Orem em família em agradecimento pela longevidade e pelo exemplo raro de companheirismo cristão.',
    oracaoSugerida:
      'Senhor, obrigado por coroar este casal com 65 anos de aliança. Cerca-os de cuidado, carinho familiar e paz celestial. Amém.',
  },
  {
    anos: 70,
    nome: 'Bodas de Vinho',
    simbolo: 'Vinho',
    categoria: 'jubileu',
    significadoBasico:
      'O vinho nobre melhora com o passar das décadas, tornando-se mais encorpado e precioso. Setenta anos de união celebram um amor amadurecido que guarda o melhor para o final.',
    ministracaoBiblica:
      'Nas bodas de Caná da Galileia, Jesus operou o milagre que fez o mestre-sala declarar: "Guardaste até agora o bom vinho" (Jo 2:10). Setenta anos de casamento testemunham que com Cristo o amor não se esgota — ele se aprofunda e se torna ainda mais doce com os anos.\n\nA Escritura chama os cabelos brancos de "coroa de honra" quando achados no caminho da justiça (Pv 16:31). Este casal é coroa de honra para toda a família e para a Igreja de Cristo.',
    versiculoReferencia: 'Provérbios 16:31',
    versiculoTexto:
      'Coroa de honra são as cãs, achando-se elas no caminho da justiça.',
    aplicacaoPratica:
      'Registrem uma bênção oficial da igreja e reúnam gerações da família para honrar este casal extraordinário.',
    oracaoSugerida:
      'Senhor Jesus, Tu que guardas o melhor vinho até o fim, continua derramando alegria, consolo e paz sobre estes 70 anos de união abençoada. Amém.',
  },
  {
    anos: 75,
    nome: 'Bodas de Brilhante',
    simbolo: 'Brilhante',
    categoria: 'jubileu',
    significadoBasico:
      'O brilhante é o diamante em sua lapidação mais perfeita, irradiando luz em todas as direções. Setenta e cinco anos de casamento celebram um testemunho histórico e radiante de amor por toda a vida.',
    ministracaoBiblica:
      'Setenta e cinco anos de aliança matrimonial representam o esplendor de uma vida inteira caminhando sob a bênção do Altíssimo. Assim como a vereda dos justos é como a luz da aurora, que vai brilhando mais e mais até ser dia perfeito (Pv 4:18), este casal irradia o brilho da fidelidade de Deus.\n\nQue cada geração que contempla este testemunho glorifique ao Pai celestial, reconhecendo que a família é o projeto perfeito do Criador.',
    versiculoReferencia: 'Provérbios 4:18',
    versiculoTexto:
      'Mas a vereda dos justos é como a luz da aurora, que vai brilhando mais e mais até ser dia perfeito.',
    aplicacaoPratica:
      'Realizem uma homenagem solene com toda a igreja e familiares celebrando a luz deste legado de 75 anos.',
    oracaoSugerida:
      'Pai de glória, louvamos o Teu santo nome por estes 75 anos de aliança. Resplandece a Tua face sobre este casal e sobre toda a sua descendência para sempre. Amém.',
  },
];

// Mapa auxiliar para nomes tradicionais em anos intermediários (21-24, 26-29, etc.)
const INTERMEDIATE_BODA_NAMES: Record<number, { nome: string; simbolo: string }> = {
  21: { nome: 'Bodas de Zircão', simbolo: 'Zircão' },
  22: { nome: 'Bodas de Louça', simbolo: 'Louça' },
  23: { nome: 'Bodas de Palha', simbolo: 'Palha' },
  24: { nome: 'Bodas de Opala', simbolo: 'Opala' },
  26: { nome: 'Bodas de Alexandrita', simbolo: 'Alexandrita' },
  27: { nome: 'Bodas de Crisoprázio', simbolo: 'Crisoprázio' },
  28: { nome: 'Bodas de Hematita', simbolo: 'Hematita' },
  29: { nome: 'Bodas de Erva', simbolo: 'Erva' },
  31: { nome: 'Bodas de Nácar', simbolo: 'Nácar' },
  32: { nome: 'Bodas de Pinho', simbolo: 'Pinho' },
  33: { nome: 'Bodas de Crizo', simbolo: 'Crizo' },
  34: { nome: 'Bodas de Oliveira', simbolo: 'Oliveira' },
  36: { nome: 'Bodas de Cedro', simbolo: 'Cedro' },
  37: { nome: 'Bodas de Aventurina', simbolo: 'Aventurina' },
  38: { nome: 'Bodas de Carvalho', simbolo: 'Carvalho' },
  39: { nome: 'Bodas de Mármore', simbolo: 'Mármore' },
  41: { nome: 'Bodas de Seda Pura', simbolo: 'Seda Pura' },
  42: { nome: 'Bodas de Prata Dourada', simbolo: 'Prata Dourada' },
  43: { nome: 'Bodas de Azeviche', simbolo: 'Azeviche' },
  44: { nome: 'Bodas de Carbonato', simbolo: 'Carbonato' },
  46: { nome: 'Bodas de Alabastro', simbolo: 'Alabastro' },
  47: { nome: 'Bodas de Jaspe', simbolo: 'Jaspe' },
  48: { nome: 'Bodas de Granito', simbolo: 'Granito' },
  49: { nome: 'Bodas de Heliotrópio', simbolo: 'Heliotrópio' },
};

export const getBodaInfoByYears = (anosRaw: number): BodaInfo => {
  const anos = Math.max(0, Math.floor(Number(anosRaw) || 0));
  const exact = BODAS_CATALOGO.find((b) => b.anos === anos);
  if (exact) return exact;

  const inter = INTERMEDIATE_BODA_NAMES[anos];
  const categoria: BodaCategoria =
    anos < 10 ? 'primeiros_anos' : anos < 25 ? 'consolidacao' : anos < 50 ? 'maturidade' : 'jubileu';

  const nome = inter ? inter.nome : `Bodas de ${anos} Anos de Aliança`;
  const simbolo = inter ? inter.simbolo : `${anos} Anos de Aliança`;

  return {
    anos,
    nome,
    simbolo,
    categoria,
    significadoBasico: `${nome} celebra ${anos} anos de caminhada matrimonial: uma união fortalecida pela convivência diária, pela lealdade mútua e pelo cuidado constante que o casal construiu ao longo dos anos.`,
    ministracaoBiblica: `Completar ${anos} anos de casamento é um testemunho vivo da fidelidade de Deus sobre a família. As Escrituras ensinam que a casa edificada pelo Senhor permanece firme e próspera (Sl 127:1), pois não se apoia apenas nas forças humanas, mas na aliança consagrada diante de Cristo.\n\nAlinhado à doutrina bíblica da família (Cap. 24 da Declaração de Fé), cada ano acrescentado ao matrimônio fortalece o amor sacrificial, o respeito mútuo e o legado espiritual deixado aos filhos e à Igreja.`,
    versiculoReferencia: 'Salmos 127:1',
    versiculoTexto:
      'Se o Senhor não edificar a casa, em vão trabalham os que a edificam; se o Senhor não guardar a cidade, em vão vigia a sentinela.',
    aplicacaoPratica: `Reservem um momento de oração e ação de graças pelos ${anos} anos de união, celebrando as vitórias já alcançadas e renovando a entrega do lar ao Senhor.`,
    oracaoSugerida: `Senhor Deus, louvamos-Te pelos ${anos} anos de aliança deste querido casal. Continua edificando este lar, guardando a saúde, a paz e o amor mútuo para a glória do Teu nome. Em nome de Jesus, amém.`,
  };
};

export const getBodasLabelFromCatalog = (anos: number): string => {
  return getBodaInfoByYears(anos).nome;
};

export interface BodaParabensParams {
  casal?: string;
  anos: number;
  boda?: BodaInfo;
  churchName?: string;
  formattedDate?: string;
  telefone?: string;
  email?: string;
}

export interface BodaParabensPayload {
  subject: string;
  messageText: string;
  whatsappUrl: string;
  mailtoUrl: string;
  cleanPhone: string;
  cleanEmail: string;
}

export const buildBodaParabensPayload = (params: BodaParabensParams): BodaParabensPayload => {
  const boda = params.boda || getBodaInfoByYears(params.anos);
  const church = (params.churchName || 'Ministério da Família').trim();
  const coupleGreeting = params.casal?.trim()
    ? `querido casal ${params.casal.trim()}`
    : 'querido casal';
  const anosLabel = `${boda.anos} ${boda.anos === 1 ? 'ano' : 'anos'}`;
  const dateLine = params.formattedDate ? ` (aliança celebrada em ${params.formattedDate})` : '';

  const subject = params.casal?.trim()
    ? `Feliz Aniversário de Casamento — ${boda.nome} (${params.casal.trim()})`
    : `Feliz Aniversário de Casamento — ${boda.nome} (${anosLabel})`;

  const messageText = [
    `Graça e paz, ${coupleGreeting}!`,
    '',
    `O Ministério da Família de ${church} parabeniza vocês pelos ${anosLabel} de casamento — *${boda.nome}*${dateLine}.`,
    '',
    `SIGNIFICADO DA BODA (${boda.simbolo}):`,
    boda.significadoBasico,
    '',
    `PALAVRA BÍBLICA (${boda.versiculoReferencia}):`,
    `"${boda.versiculoTexto}"`,
    '',
    'MINISTRAÇÃO PASTORAL:',
    boda.ministracaoBiblica,
    '',
    'ORAÇÃO DE BÊNÇÃO:',
    boda.oracaoSugerida,
    '',
    `Com carinho e orações,`,
    `Ministério da Família — ${church}`,
  ].join('\n');

  const cleanPhone = (params.telefone || '').replace(/\D/g, '');
  const fullPhone =
    cleanPhone.length > 0
      ? cleanPhone.startsWith('55') && cleanPhone.length >= 12
        ? cleanPhone
        : `55${cleanPhone}`
      : '';

  const whatsappUrl = fullPhone
    ? `https://wa.me/${fullPhone}?text=${encodeURIComponent(messageText)}`
    : `https://api.whatsapp.com/send?text=${encodeURIComponent(messageText)}`;

  const cleanEmail = (params.email || '').trim();
  const mailtoUrl = `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    messageText.replace(/\*/g, '')
  )}`;

  return {
    subject,
    messageText,
    whatsappUrl,
    mailtoUrl,
    cleanPhone,
    cleanEmail,
  };
};
