import type { Messages } from '../types';

const es: Messages = {
  ui: {
    appTitle: 'Oakcrown: Día y Noche', brand: 'Oakcrown', subtitle: 'Día y Noche', tagline: 'Construye al sol, cuida el fuego de noche.',
    pillDayNight: 'Construye de día · Defiende de noche', pillOffline: 'Sin conexión', pill3d: '3D a 60 fps',
    enterKingdom: 'Entrar al reino', continueChapter: 'Continuar · Cap. {n}', skipHint: 'Toca para saltar', privacyLink: 'Datos y privacidad', privacyTitle: 'Datos y privacidad',
    privacy1: 'Sin cuenta, sin anuncios, sin rastreo.', privacy2: 'Para elegir idioma, el juego solo lee un código de país anónimo. No guarda la IP ni pide permiso de GPS.', privacy3: 'El progreso y los ajustes se quedan en tu dispositivo.', privacyFull: 'Leer el aviso completo',
    close: 'Cerrar', back: 'Volver', sound: 'Sonido', haptics: 'Vibración', reducedMotion: 'Reducir movimiento', on: 'Sí', off: 'No',
    language: 'Idioma', languageAuto: 'Automático según la región', languageAutoHint: 'Sin permiso de ubicación', localeSwitched: 'Cambiado a {lang} por tu nueva región', undo: 'Deshacer',
    guide: 'Guía', settings: 'Ajustes', crowns: 'Coronas', seeds: 'Semillas solares', chapter: 'Capítulo {n}', chapterShort: 'Cap. {n}', level: 'Fase {n}',
    enterLevel: 'Jugar fase {n}', codex: 'Crónica', heroes: 'Héroes', day: 'Día', dusk: 'Ocaso', night: 'Noche', dawn: 'Alba', timeOfDay: 'Momento',
    dragHint: 'Desliza para rodear el Gran Roble', locked: 'Bloqueado', codexShards: 'Fragmentos de la Piedra Solar', codexPrologue: 'Prólogo', codexBosses: 'Seis grandes enemigos', boss: 'Jefe',
    heroJoins: 'Se une en el capítulo {n}', heroChoose: 'Elegir líder', heroChosen: 'Al mando', weapon: 'Arma', rage: 'Furia', synergyTitle: 'Sinergia de las cuatro tribus',
    statHp: 'Vida', statAttack: 'Ataque', statSpeed: 'Velocidad',
    cavesCount: 'Frentes de cuevas: {n}', nights: 'Noches: {n}', plot: 'Parcela {n}', innerRing: 'Anillo interior', outerRing: 'Anillo exterior', tapPlot: 'Toca una parcela para ver edificios', buildCost: 'Coste',
    statIncome: 'Cosecha / día', statDamage: 'Daño', statBlock: 'Bloqueo', statAura: 'Aura', statHold: 'Retención (s)',
    coreBuilding: 'Edificio básico', specialBuilding: 'Edificio especial', lv1: 'Nivel 1', lv2: 'Nivel 2', lv3: 'Nivel 3 · Evolución', branchA: 'Senda A', branchB: 'Senda B',
    guide1Title: 'Construye de día', guide1: 'Gasta Coronas en las 8 parcelas que rodean el Gran Roble.', guide2Title: 'Defiende de noche', guide2: 'Los lobos de ceniza salen de las cuevas. Antorchas y héroe sostienen la línea.', guide3Title: 'Evolución en dos sendas', guide3: 'En el nivel 3 cada edificio elige una senda.', guide4Title: 'Explora antes', guide4: 'Desliza día–noche para estudiar por dónde llegan los lobos.',
    restoring3d: 'Restaurando la escena 3D…', webglMissing: 'Este dispositivo no puede iniciar gráficos 3D (WebGL).',
  },
  chapters: {
    oak_spring: ['Ciudadela del Viejo Roble', 'Luciérnagas', 'Colmillo de Hierro', 'Un líder de manada con fauces forjadas del viejo portón.', 'Puerta musgosa', 'Senda de bayas', 'Arroyo del roble', 'Colina de piedra', 'Noche del Colmillo'],
    sakura_valley: ['Valle de los Cerezos', 'Lluvia de pétalos', 'Danzante Nocturno', 'Una sombra bailarina oculta en la tormenta de flores.', 'Vado de pétalos', 'Puente rosa', 'Jardín de la liebre', 'Cascada ala fina', 'La última danza'],
    autumn_blaze: ['Bosque de otoño ardiente', 'Hojas rojas', 'Mono de Humo', 'Un simio de fuego cuyo humo ciega las torres.', 'Ladera carmesí', 'Viejo almacén de miel', 'Arboleda humeante', 'Puente de brasas', 'El fuego del rey mono'],
    observatory_ridge: ['Observatorio quebrado', 'Niebla de la cresta', 'Ciervo de Escarcha', 'Sus astas de cristal congelan toda antorcha.', 'Escalones de estrellas', 'Anillo de latón roto', 'Torre de lentes veladas', 'Cresta de los búhos', 'Astas bajo las estrellas'],
    frost_peak: ['Cumbre de escarcha', 'Nieve espesa', 'Pico Negro', 'El señor cuervo que arrastra un invierno sin fin.', 'Paso cortante', 'Lago helado', 'Hoya de plumas blancas', 'Risco congelado', 'Alas negras sobre nieve'],
    eclipse_finale: ['La noche más larga', 'Eclipse', 'Devoranoches', 'El devorador del sol, origen de la maldición de ceniza.', 'Primera sombra', 'Cuatro puertas abiertas', 'Jardín sin sol', 'Juramento de las tribus', 'Tragarse el sol'],
  },
  heroes: {
    xich_vi: ['Cola de Brasa', 'Rey Zorro', 'Joven rey coronado con hojas de roble la noche en que se rompió la Piedra.', 'Hoja de sol', 'Tajo solar', 'Un arco de luz que rechaza a los lobos.', 'Estandarte del Roble', 'Planta un estandarte que fortalece a los aliados.'],
    tram_son: ['Monte Sereno', 'Oso guardián', 'Callado guardián del paso que nunca ha retrocedido.', 'Maza de raíz', 'Temblor', 'Golpea el suelo y aturde a los enemigos.', 'Piel de piedra', 'Recibe mucho menos daño y atrae enemigos.'],
    mien_lac: ['Trébol', 'Liebre trampera', 'Maestra cordelera que conoce cada sendero.', 'Ballesta de liana', 'Lluvia de lazos', 'Esparce trampas jaula en un área amplia.', 'Cura de trébol', 'Sana al grupo y edificios cercanos.'],
    ngan_da: ['Noche Plateada', 'Búho archivista', 'Guardián del Observatorio que lee augurios.', 'Arco lunar', 'Andanada lunar', 'Flechas de plata que atraviesan la fila.', 'Ojos nocturnos', 'Revela enemigos ocultos y los frena.'],
  },
  tribes: { fox: 'Tribu Zorro', rabbit: 'Tribu Liebre', bear: 'Tribu Oso', owl: 'Tribu Búho', ash_wolf: 'Lobos de ceniza' },
  synergies: {
    shield_blade: ['Escudo y filo', 'El oso aguanta y el zorro contraataca antes.'],
    scout_snare: ['Ojos arriba, lazos abajo', 'El búho marca y las trampas duran más.'],
    honey_wall: ['Muro de miel', 'Las vallas junto a trampas se reparan poco a poco.'],
    oak_alliance: ['Alianza del Robledal', 'Las cuatro tribus juntas: la Piedra Solar resplandece.'],
  },
  buildings: {
    berry_garden: ['Huerto de bayas', 'Da Coronas cada amanecer.', 'Invernadero', 'La cosecha más abundante.', 'Arriates de hierbas', 'Menos cosecha, pero cura a los defensores.'],
    lumber_mill: ['Puesto maderero', 'Aporta madera y jornales.', 'Aserradero veloz', 'Gran producción y reparación rápida.', 'Depósito de resina', 'Las antorchas arden más de noche.'],
    thorn_fence: ['Valla de espinos', 'Frena a los lobos en la senda.', 'Muralla musgosa', 'Un muro de piedra muy resistente.', 'Zarza venenosa', 'Envenena a quien la toca.'],
    owl_tower: ['Torre de búhos', 'Los búhos disparan desde lo alto.', 'Atalaya de antorcha', 'Largo alcance, revela ocultos.', 'Torre del vendaval', 'Dispara en ráfagas.'],
    bear_barracks: ['Campamento oso', 'Envía osos a guardar la senda.', 'Bastión blindado', 'Guardias acorazados y duraderos.', 'Banda del martillo', 'Más guardias y golpes en arco.'],
    rune_shrine: ['Santuario rúnico', 'Un aura antigua potencia lo cercano.', 'Campana del alba', 'Su tañido aturde a los lobos.', 'Sello de alianza', 'Amplifica las sinergias.'],
    rabbit_trap: ['Trampa jaula', 'Encierra un momento al primero.', 'Red de lianas', 'Ata a varios enemigos.', 'Pozo de miel', 'Ralentiza a toda la manada.'],
  },
  shards: {
    dawn: ['Fragmento del alba', 'Oculto en las raíces, aún tibio como la primera luz.'],
    noon: ['Fragmento del mediodía', 'Los cerezos florecen a su alrededor todo el año.'],
    dusk: ['Fragmento del ocaso', 'En el almacén de miel, enrojece el bosque de otoño.'],
    daybreak: ['Fragmento de la aurora', 'Helado en la cumbre, espera a los valientes.'],
    wolf_moon: ['Fragmento de luna lobuna', 'Una vieja promesa entre el bosque y el lobo.'],
  },
  slides: {
    sunstone: ['El corazón del Bosque de Jade', 'La Piedra Solar sobre el portón traía siempre el amanecer.'],
    shatter: ['La noche en que se rompió', 'Una sombra devoró el sol. La piedra estalló a los cuatro vientos.'],
    ash: ['Despiertan los lobos', 'El humo cubrió las manadas. El joven Rey Zorro debe reconstruir antes de anochecer.'],
  },
};

export default es;
