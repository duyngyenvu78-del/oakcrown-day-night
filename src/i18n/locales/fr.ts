import type { Messages } from '../types';

const fr: Messages = {
  ui: {
    appTitle: 'Oakcrown : Jour et Nuit', brand: 'Oakcrown', subtitle: 'Jour et Nuit', tagline: 'Bâtissez au soleil, veillez sur le feu la nuit.',
    pillDayNight: 'Bâtir le jour · Défendre la nuit', pillOffline: 'Hors ligne', pill3d: '3D 60 ips',
    enterKingdom: 'Entrer au royaume', continueChapter: 'Continuer · Ch.{n}', skipHint: 'Touchez pour passer', privacyLink: 'Données et vie privée', privacyTitle: 'Données et vie privée',
    privacy1: 'Sans compte, sans publicité, sans suivi.', privacy2: 'Pour choisir la langue, le jeu lit seulement un code pays anonyme. Aucune IP conservée, aucun accès GPS demandé.', privacy3: 'La progression et les réglages restent sur votre appareil.', privacyFull: 'Lire la notice complète',
    close: 'Fermer', back: 'Retour', sound: 'Son', haptics: 'Vibrations', reducedMotion: 'Réduire les animations', on: 'Oui', off: 'Non',
    language: 'Langue', languageAuto: 'Automatique selon la région', languageAutoHint: 'Aucune autorisation de localisation', localeSwitched: 'Passage en {lang} pour votre nouvelle région', undo: 'Annuler',
    guide: 'Guide', settings: 'Réglages', crowns: 'Couronnes', seeds: 'Graines solaires', chapter: 'Chapitre {n}', chapterShort: 'Ch.{n}', level: 'Niveau {n}',
    enterLevel: 'Jouer le niveau {n}', codex: 'Chronique', heroes: 'Héros', day: 'Jour', dusk: 'Crépuscule', night: 'Nuit', dawn: 'Aube', timeOfDay: 'Moment',
    dragHint: 'Glissez pour tourner autour du Chêne', locked: 'Verrouillé', codexShards: 'Éclats de la Pierre solaire', codexPrologue: 'Prologue', codexBosses: 'Six grands ennemis', boss: 'Boss',
    heroJoins: 'Arrive au chapitre {n}', heroChoose: 'Choisir ce chef', heroChosen: 'Commande', weapon: 'Arme', rage: 'Rage', synergyTitle: 'Synergie des quatre tribus',
    statHp: 'PV', statAttack: 'Attaque', statSpeed: 'Vitesse',
    cavesCount: 'Fronts de grottes : {n}', nights: 'Nuits : {n}', plot: 'Parcelle {n}', innerRing: 'Cercle intérieur', outerRing: 'Cercle extérieur', tapPlot: 'Touchez une parcelle pour étudier les bâtiments', buildCost: 'Coût',
    statIncome: 'Récolte / jour', statDamage: 'Dégâts', statBlock: 'Blocage', statAura: 'Aura', statHold: 'Entrave (s)',
    coreBuilding: 'Bâtiment de base', specialBuilding: 'Bâtiment spécial', lv1: 'Niveau 1', lv2: 'Niveau 2', lv3: 'Niveau 3 · Évolution', branchA: 'Voie A', branchB: 'Voie B',
    guide1Title: 'Bâtir le jour', guide1: 'Dépensez vos Couronnes sur les 8 parcelles autour du Chêne.', guide2Title: 'Défendre la nuit', guide2: 'Les loups de cendre sortent des grottes. Torches et héros tiennent la ligne.', guide3Title: 'Évolution à deux voies', guide3: 'Au niveau 3, chaque bâtiment choisit une voie.', guide4Title: 'Reconnaître le terrain', guide4: 'Glissez le curseur jour–nuit pour étudier l’approche des loups.',
    restoring3d: 'Restauration de la scène 3D…', webglMissing: 'Cet appareil ne peut pas lancer la 3D (WebGL).',
  },
  chapters: {
    oak_spring: ['Citadelle du Vieux Chêne', 'Lucioles', 'Croc-de-Fer', 'Un chef de meute à la mâchoire forgée dans l’ancienne porte.', 'Porte moussue', 'Sentier des baies', 'Ruisseau du vieux chêne', 'Colline des pierres', 'La nuit de Croc-de-Fer'],
    sakura_valley: ['Vallée des Cerisiers', 'Pluie de pétales', 'Danse-Nuit', 'Une ombre dansante cachée dans la tempête de fleurs.', 'Gué des pétales', 'Pont rose', 'Jardin du lièvre endormi', 'Chutes aile-fine', 'La dernière danse'],
    autumn_blaze: ['Bois d’automne ardent', 'Feuilles rouges', 'Singe-Fumée', 'Un singe de feu dont la fumée aveugle les tours.', 'Pente écarlate', 'Vieux cellier à miel', 'Bosquet fumant', 'Pont des braises', 'Le feu du roi singe'],
    observatory_ridge: ['Observatoire brisé', 'Brume des crêtes', 'Cerf de givre', 'Ses bois de cristal gèlent toutes les torches.', 'Marches des étoiles', 'Anneau de laiton brisé', 'Tour aux lentilles voilées', 'Crête des veilleurs', 'Des bois sous les étoiles'],
    frost_peak: ['Pic de givre blanc', 'Neige épaisse', 'Bec-Noir', 'Le seigneur corbeau qui traîne un hiver sans fin.', 'Col mordant', 'Lac de glace', 'Creux aux plumes blanches', 'Falaise gelée', 'Ailes noires sur la neige'],
    eclipse_finale: ['La plus longue nuit', 'Éclipse', 'Dévore-Nuit', 'Le mangeur de soleil, source de la malédiction de cendre.', 'Première ombre', 'Quatre portes ouvertes', 'Jardin sans soleil', 'Serment des quatre tribus', 'Avaler le soleil'],
  },
  heroes: {
    xich_vi: ['Queue-de-Braise', 'Roi Renard', 'Jeune roi couronné de feuilles de chêne la nuit où la Pierre se brisa.', 'Lame feuille-soleil', 'Taille solaire', 'Un arc de jour qui repousse les loups.', 'Bannière du Chêne', 'Plante une bannière qui renforce les alliés.'],
    tram_son: ['Mont-Paisible', 'Ours gardien', 'Gardien taciturne du col, qui n’a jamais reculé.', 'Masse de racine', 'Séisme', 'Frappe le sol et étourdit les ennemis.', 'Cuir de pierre', 'Encaisse bien mieux et attire les ennemis.'],
    mien_lac: ['Trèfle', 'Hase piégeuse', 'Maîtresse de la corderie, elle connaît chaque sentier.', 'Arbalète de liane', 'Pluie de collets', 'Sème des cages sur une large zone.', 'Soin du trèfle', 'Soigne l’équipe et les bâtiments proches.'],
    ngan_da: ['Nuit-d’Argent', 'Chouette archiviste', 'Gardienne de l’Observatoire qui lit les présages.', 'Arc lunaire', 'Volée de lune', 'Des flèches d’argent transpercent la file.', 'Yeux de nuit', 'Révèle les ennemis cachés et les ralentit.'],
  },
  tribes: { fox: 'Tribu Renard', rabbit: 'Tribu Lièvre', bear: 'Tribu Ours', owl: 'Tribu Chouette', ash_wolf: 'Loups de cendre' },
  synergies: {
    shield_blade: ['Bouclier et lame', 'L’ours encaisse, le renard riposte plus vite.'],
    scout_snare: ['Œil en haut, piège en bas', 'La chouette marque, les collets tiennent plus longtemps.'],
    honey_wall: ['Mur de miel', 'Les palissades près des pièges se réparent.'],
    oak_alliance: ['Alliance de la Chênaie', 'Les quatre tribus réunies : la Pierre s’embrase.'],
  },
  buildings: {
    berry_garden: ['Jardin de baies', 'Rapporte des Couronnes à chaque aube.', 'Serre de verre', 'La récolte la plus riche.', 'Carré d’herbes', 'Récolte moindre, mais soigne les défenseurs.'],
    lumber_mill: ['Poste de bois', 'Fournit bois et salaires.', 'Scierie rapide', 'Gros rendement et réparations vives.', 'Réserve de résine', 'Les torches brûlent plus fort la nuit.'],
    thorn_fence: ['Haie d’épines', 'Arrête les loups sur le sentier.', 'Rempart moussu', 'Un mur de pierre très solide.', 'Ronce venimeuse', 'Empoisonne qui la touche.'],
    owl_tower: ['Tour des chouettes', 'Les chouettes tirent d’en haut.', 'Vigie à flambeau', 'Longue portée, révèle les cachés.', 'Tour des bourrasques', 'Tirs en rafales.'],
    bear_barracks: ['Camp des boucliers', 'Envoie des ours tenir le passage.', 'Bastion cuirassé', 'Des gardes lourds et endurants.', 'Bande du marteau', 'Plus de gardes, coups balayants.'],
    rune_shrine: ['Sanctuaire des runes', 'Une aura ancienne renforce les bâtiments.', 'Cloche de l’aube', 'Son tintement étourdit les loups.', 'Sceau d’alliance', 'Amplifie les synergies.'],
    rabbit_trap: ['Cage à lièvre', 'Enferme brièvement le meneur.', 'Filet de liane', 'Entrave plusieurs ennemis.', 'Fosse à miel', 'Ralentit toute la meute.'],
  },
  shards: {
    dawn: ['Éclat de l’aube', 'Caché dans les racines, encore tiède comme le premier rayon.'],
    noon: ['Éclat de midi', 'Les cerisiers fleurissent autour de lui toute l’année.'],
    dusk: ['Éclat du crépuscule', 'Dans le vieux cellier, il rougit le bois d’automne.'],
    daybreak: ['Éclat du point du jour', 'Gelé sur le pic, il attend les braves.'],
    wolf_moon: ['Éclat de lune-loup', 'Une vieille promesse entre la forêt et les loups.'],
  },
  slides: {
    sunstone: ['Le cœur du Bois de Jade', 'La Pierre solaire, au-dessus de la porte, ramenait chaque aube.'],
    shatter: ['La nuit de la brisure', 'Une ombre avala le soleil. La pierre éclata aux quatre vents.'],
    ash: ['Le réveil des loups', 'La fumée recouvrit les meutes. Le jeune roi doit rebâtir avant la nuit.'],
  },
};

export default fr;
