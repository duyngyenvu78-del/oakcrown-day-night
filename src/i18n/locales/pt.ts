import type { Messages } from '../types';

const pt: Messages = {
  ui: {
    appTitle: 'Oakcrown: Dia e Noite', brand: 'Oakcrown', subtitle: 'Dia e Noite', tagline: 'Construa sob o sol, guarde o fogo à noite.',
    pillDayNight: 'De dia constrói · De noite defende', pillOffline: 'Offline', pill3d: '3D a 60 fps',
    enterKingdom: 'Entrar no reino', continueChapter: 'Continuar · Cap. {n}', skipHint: 'Toque para pular', privacyLink: 'Dados e privacidade', privacyTitle: 'Dados e privacidade',
    privacy1: 'Sem conta, sem anúncios, sem rastreamento.', privacy2: 'Para escolher o idioma, o jogo lê apenas um código de país anônimo. Não guarda IP nem pede permissão de GPS.', privacy3: 'Progresso e ajustes ficam no seu aparelho.', privacyFull: 'Ler o aviso completo',
    close: 'Fechar', back: 'Voltar', sound: 'Som', haptics: 'Vibração', reducedMotion: 'Reduzir movimento', on: 'Sim', off: 'Não',
    language: 'Idioma', languageAuto: 'Automático pela região', languageAutoHint: 'Sem permissão de localização', localeSwitched: 'Mudamos para {lang} pela nova região', undo: 'Desfazer',
    guide: 'Guia', settings: 'Ajustes', crowns: 'Coroas', seeds: 'Sementes solares', chapter: 'Capítulo {n}', chapterShort: 'Cap. {n}', level: 'Fase {n}',
    enterLevel: 'Jogar fase {n}', codex: 'Crônica', heroes: 'Heróis', day: 'Dia', dusk: 'Entardecer', night: 'Noite', dawn: 'Aurora', timeOfDay: 'Horário',
    dragHint: 'Arraste para rodear o Grande Carvalho', locked: 'Bloqueado', codexShards: 'Fragmentos da Pedra Solar', codexPrologue: 'Prólogo', codexBosses: 'Seis grandes inimigos', boss: 'Chefe',
    heroJoins: 'Chega no capítulo {n}', heroChoose: 'Escolher líder', heroChosen: 'No comando', weapon: 'Arma', rage: 'Fúria', synergyTitle: 'Sinergia das quatro tribos',
    statHp: 'Vida', statAttack: 'Ataque', statSpeed: 'Rapidez',
    cavesCount: 'Frentes de cavernas: {n}', nights: 'Noites: {n}', plot: 'Lote {n}', innerRing: 'Anel interno', outerRing: 'Anel externo', tapPlot: 'Toque em um lote para ver construções', buildCost: 'Custo',
    statIncome: 'Colheita / dia', statDamage: 'Dano', statBlock: 'Bloqueio', statAura: 'Aura', statHold: 'Prisão (s)',
    coreBuilding: 'Construção básica', specialBuilding: 'Construção especial', lv1: 'Nível 1', lv2: 'Nível 2', lv3: 'Nível 3 · Evolução', branchA: 'Rota A', branchB: 'Rota B',
    guide1Title: 'Construa de dia', guide1: 'Gaste Coroas nos 8 lotes ao redor do Grande Carvalho.', guide2Title: 'Defenda à noite', guide2: 'Lobos de cinza saem das cavernas. Tochas e herói seguram a linha.', guide3Title: 'Evolução em duas rotas', guide3: 'No nível 3 cada construção escolhe uma rota.', guide4Title: 'Explore antes', guide4: 'Arraste dia–noite para estudar o caminho dos lobos.',
    restoring3d: 'Restaurando a cena 3D…', webglMissing: 'Este aparelho não consegue iniciar gráficos 3D (WebGL).',
  },
  chapters: {
    oak_spring: ['Cidadela do Velho Carvalho', 'Vaga-lumes', 'Presa de Ferro', 'Um líder de alcateia com mandíbulas do antigo portão.', 'Portão musgoso', 'Trilha das amoras', 'Riacho do carvalho', 'Colina de pedra', 'Noite da Presa'],
    sakura_valley: ['Vale das Cerejeiras', 'Chuva de pétalas', 'Dançarino Noturno', 'Uma sombra dançante escondida na tempestade de flores.', 'Vau das pétalas', 'Ponte rosada', 'Jardim da lebre', 'Cascata asa fina', 'A última dança'],
    autumn_blaze: ['Mata de outono em brasa', 'Folhas rubras', 'Macaco de Fumaça', 'Um macaco de fogo cuja fumaça cega as torres.', 'Encosta rubra', 'Velho depósito de mel', 'Bosque de fumaça', 'Ponte das brasas', 'Fogo do rei macaco'],
    observatory_ridge: ['Observatório partido', 'Névoa da serra', 'Cervo de Geada', 'Seus chifres de cristal congelam toda tocha.', 'Degraus estelares', 'Aro de latão quebrado', 'Torre das lentes turvas', 'Serra das corujas', 'Chifres sob as estrelas'],
    frost_peak: ['Pico da geada branca', 'Neve densa', 'Bico Negro', 'O senhor corvo que arrasta um inverno sem fim.', 'Passo cortante', 'Lago de gelo', 'Toca das penas brancas', 'Penhasco gelado', 'Asas negras na neve'],
    eclipse_finale: ['A noite mais longa', 'Eclipse', 'Devora-Noite', 'O devorador do sol, fonte da maldição de cinza.', 'Primeira sombra', 'Quatro portões abertos', 'Jardim sem sol', 'Juramento das tribos', 'Engolir o sol'],
  },
  heroes: {
    xich_vi: ['Cauda de Brasa', 'Rei Raposa', 'Jovem rei coroado com folhas de carvalho na noite em que a Pedra quebrou.', 'Lâmina folha-sol', 'Corte solar', 'Um arco de luz que arremessa os lobos.', 'Estandarte do Carvalho', 'Finca um estandarte que fortalece aliados.'],
    tram_son: ['Monte Sereno', 'Urso guardião', 'Guardião calado do passo que nunca recuou.', 'Maça de raiz', 'Abalo', 'Golpeia o chão e atordoa inimigos.', 'Couro de pedra', 'Sofre muito menos dano e atrai inimigos.'],
    mien_lac: ['Trevo', 'Lebre armadilheira', 'Mestra das cordas que conhece cada trilha.', 'Besta de cipó', 'Chuva de laços', 'Espalha gaiolas numa área ampla.', 'Cura do trevo', 'Cura o grupo e construções próximas.'],
    ngan_da: ['Noite Prateada', 'Coruja arquivista', 'Guardiã do Observatório que lê presságios.', 'Arco do luar', 'Saraivada lunar', 'Flechas de prata atravessam a fileira.', 'Olhos da noite', 'Revela inimigos ocultos e os atrasa.'],
  },
  tribes: { fox: 'Tribo Raposa', rabbit: 'Tribo Lebre', bear: 'Tribo Urso', owl: 'Tribo Coruja', ash_wolf: 'Lobos de cinza' },
  synergies: {
    shield_blade: ['Escudo e lâmina', 'O urso segura e a raposa revida mais rápido.'],
    scout_snare: ['Olhos no alto, laços no chão', 'A coruja marca e as armadilhas duram mais.'],
    honey_wall: ['Muralha de mel', 'Cercas perto de armadilhas se consertam aos poucos.'],
    oak_alliance: ['Aliança do Carvalhal', 'As quatro tribos juntas: a Pedra Solar resplandece.'],
  },
  buildings: {
    berry_garden: ['Horta de amoras', 'Rende Coroas a cada aurora.', 'Estufa de vidro', 'A colheita mais farta.', 'Canteiro de ervas', 'Colhe menos, mas cura os defensores.'],
    lumber_mill: ['Posto de madeira', 'Fornece madeira e salários.', 'Serraria veloz', 'Alta produção e reparo rápido.', 'Depósito de resina', 'As tochas ardem mais à noite.'],
    thorn_fence: ['Cerca de espinhos', 'Barra os lobos na trilha.', 'Muralha de musgo', 'Um muro de pedra muito resistente.', 'Sarça venenosa', 'Envenena quem tocar.'],
    owl_tower: ['Torre das corujas', 'Corujas atiram do alto.', 'Posto de vigia com tocha', 'Longo alcance, revela ocultos.', 'Torre da ventania', 'Dispara em rajadas.'],
    bear_barracks: ['Acampamento urso', 'Envia ursos para guardar a trilha.', 'Bastião blindado', 'Guardas couraçados e duráveis.', 'Bando do martelo', 'Mais guardas e golpes em arco.'],
    rune_shrine: ['Santuário rúnico', 'Uma aura antiga fortalece ao redor.', 'Sino da aurora', 'Seu toque atordoa os lobos.', 'Selo da aliança', 'Amplia as sinergias.'],
    rabbit_trap: ['Gaiola de lebre', 'Prende o primeiro por instantes.', 'Rede de cipó', 'Amarra vários inimigos.', 'Fosso de mel', 'Retarda toda a alcateia.'],
  },
  shards: {
    dawn: ['Fragmento da aurora', 'Oculto nas raízes, morno como a primeira luz.'],
    noon: ['Fragmento do meio-dia', 'As cerejeiras florescem ao redor o ano todo.'],
    dusk: ['Fragmento do entardecer', 'No depósito de mel, avermelha a mata de outono.'],
    daybreak: ['Fragmento da alvorada', 'Congelado no pico, espera os corajosos.'],
    wolf_moon: ['Fragmento da lua do lobo', 'Uma antiga promessa entre a floresta e o lobo.'],
  },
  slides: {
    sunstone: ['O coração da Mata de Jade', 'A Pedra Solar sobre o portão sempre trazia o amanhecer.'],
    shatter: ['A noite em que quebrou', 'Uma sombra engoliu o sol. A pedra partiu-se aos quatro ventos.'],
    ash: ['Os lobos despertam', 'A fumaça cobriu as alcateias. O jovem Rei Raposa precisa reconstruir antes do escuro.'],
  },
};

export default pt;
