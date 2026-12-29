import type { Messages } from '../types';

const de: Messages = {
  ui: {
    appTitle: 'Oakcrown: Tag & Nacht', brand: 'Oakcrown', subtitle: 'Tag & Nacht', tagline: 'Baue im Sonnenlicht, hüte das Feuer bei Nacht.',
    pillDayNight: 'Tags bauen · Nachts wachen', pillOffline: 'Offline', pill3d: '60fps 3D',
    enterKingdom: 'Ins Königreich', continueChapter: 'Weiter · Kap. {n}', skipHint: 'Tippen zum Überspringen', privacyLink: 'Daten & Datenschutz', privacyTitle: 'Daten & Datenschutz',
    privacy1: 'Kein Konto, keine Werbung, kein Tracking.', privacy2: 'Zur Sprachwahl liest das Spiel nur einen anonymen Ländercode. Keine IP wird gespeichert, keine GPS-Freigabe verlangt.', privacy3: 'Fortschritt und Einstellungen bleiben auf deinem Gerät.', privacyFull: 'Vollständigen Hinweis lesen',
    close: 'Schließen', back: 'Zurück', sound: 'Ton', haptics: 'Vibration', reducedMotion: 'Weniger Bewegung', on: 'An', off: 'Aus',
    language: 'Sprache', languageAuto: 'Automatisch nach Region', languageAutoHint: 'Keine Standortfreigabe nötig', localeSwitched: 'Für deine neue Region auf {lang} umgestellt', undo: 'Rückgängig',
    guide: 'Anleitung', settings: 'Einstellungen', crowns: 'Kronen', seeds: 'Sonnensamen', chapter: 'Kapitel {n}', chapterShort: 'Kap. {n}', level: 'Level {n}',
    enterLevel: 'Level {n} starten', codex: 'Chronik', heroes: 'Helden', day: 'Tag', dusk: 'Abendrot', night: 'Nacht', dawn: 'Morgengrauen', timeOfDay: 'Tageszeit',
    dragHint: 'Seitlich ziehen, um die Eiche zu umrunden', locked: 'Gesperrt', codexShards: 'Sonnenstein-Splitter', codexPrologue: 'Prolog', codexBosses: 'Sechs große Feinde', boss: 'Boss',
    heroJoins: 'Kommt in Kapitel {n}', heroChoose: 'Als Anführer wählen', heroChosen: 'Führt an', weapon: 'Waffe', rage: 'Wut', synergyTitle: 'Bund der vier Stämme',
    statHp: 'Leben', statAttack: 'Angriff', statSpeed: 'Tempo',
    cavesCount: 'Höhlenfronten: {n}', nights: 'Nächte: {n}', plot: 'Bauplatz {n}', innerRing: 'Innerer Ring', outerRing: 'Äußerer Ring', tapPlot: 'Tippe auf einen Bauplatz', buildCost: 'Kosten',
    statIncome: 'Ertrag / Tag', statDamage: 'Schaden', statBlock: 'Blockkraft', statAura: 'Aura', statHold: 'Festhalten (s)',
    coreBuilding: 'Grundgebäude', specialBuilding: 'Sondergebäude', lv1: 'Stufe 1', lv2: 'Stufe 2', lv3: 'Stufe 3 · Entwicklung', branchA: 'Pfad A', branchB: 'Pfad B',
    guide1Title: 'Tags bauen', guide1: 'Gib Kronen für die 8 Bauplätze rund um die Eiche aus.', guide2Title: 'Nachts verteidigen', guide2: 'Aschewölfe strömen aus den Höhlen. Fackeln und Held halten die Linie.', guide3Title: 'Zwei Entwicklungspfade', guide3: 'Auf Stufe 3 wählt jedes Gebäude einen Pfad.', guide4Title: 'Erst auskundschaften', guide4: 'Zieh den Tag–Nacht-Regler und studiere den Weg der Wölfe.',
    restoring3d: '3D-Szene wird wiederhergestellt…', webglMissing: 'Dieses Gerät kann keine 3D-Grafik (WebGL) starten.',
  },
  chapters: {
    oak_spring: ['Alte Eichenfeste', 'Glühwürmchen', 'Eisenzahn', 'Ein Rudelführer mit Kiefern aus dem alten Tor.', 'Moostor', 'Beerenpfad', 'Eichenbach', 'Steinhügel', 'Nacht des Eisenzahns'],
    sakura_valley: ['Kirschblütental', 'Blütenregen', 'Nachttänzer', 'Ein Schattentänzer im Blütensturm.', 'Blütenfurt', 'Rosenbrücke', 'Garten der Schlafhasen', 'Zartflügel-Fall', 'Der letzte Tanz'],
    autumn_blaze: ['Glühender Herbstwald', 'Rotes Laub', 'Rauchaffe', 'Ein Feueraffe, dessen Rauch die Türme blendet.', 'Purpurhang', 'Alter Honigspeicher', 'Rauchhain', 'Glutbrücke', 'Feuer des Affenkönigs'],
    observatory_ridge: ['Zerbrochene Sternwarte', 'Gratnebel', 'Reifhirsch', 'Sein Kristallgeweih lässt jede Fackel gefrieren.', 'Sternenstufen', 'Gebrochener Messingring', 'Turm der trüben Linsen', 'Eulenwacht-Grat', 'Geweih unter Sternen'],
    frost_peak: ['Weißer Frostgipfel', 'Dichter Schnee', 'Schwarzschnabel', 'Der Rabenfürst, der endlosen Winter bringt.', 'Beißender Pass', 'Stiller Eissee', 'Federmulde', 'Frostklippe', 'Schwarze Schwingen'],
    eclipse_finale: ['Die längste Nacht', 'Finsternis', 'Nachtverschlinger', 'Der Sonnenfresser, Quelle des Aschefluchs.', 'Erster Schatten', 'Vier Tore offen', 'Garten ohne Sonne', 'Schwur der Stämme', 'Die Sonne verschlingen'],
  },
  heroes: {
    xich_vi: ['Glutschweif', 'Fuchskönig', 'Junger König, gekrönt in der Nacht, als der Sonnenstein brach.', 'Sonnenblatt-Klinge', 'Sonnenhieb', 'Ein Lichtbogen, der Wölfe zurückwirft.', 'Eichenbanner', 'Stellt ein Banner auf, das Verbündete stärkt.'],
    tram_son: ['Stillberg', 'Bärenwächter', 'Wortkarger Passhüter, der nie zurückwich.', 'Wurzelhammer', 'Erdbeben', 'Schlägt den Boden und betäubt Feinde.', 'Steinhaut', 'Nimmt viel weniger Schaden und lockt Feinde.'],
    mien_lac: ['Kleeblatt', 'Fallenhäsin', 'Meisterin der Seilerei, kennt jeden Pfad.', 'Rankenarmbrust', 'Fallenregen', 'Verstreut Käfigfallen großflächig.', 'Kleeheilung', 'Heilt Team und nahe Gebäude.'],
    ngan_da: ['Silbernacht', 'Eulenarchivarin', 'Hüterin der Sternwarte, liest Zeichen am Himmel.', 'Mondlichtbogen', 'Mondsalve', 'Silberpfeile durchbohren ganze Reihen.', 'Nachtaugen', 'Deckt Verborgene auf und bremst sie.'],
  },
  tribes: { fox: 'Fuchsstamm', rabbit: 'Hasenstamm', bear: 'Bärenstamm', owl: 'Eulenstamm', ash_wolf: 'Aschewölfe' },
  synergies: {
    shield_blade: ['Schild und Klinge', 'Bären fangen ab, Füchse kontern schneller.'],
    scout_snare: ['Auge oben, Falle unten', 'Eulen markieren, Fallen halten länger.'],
    honey_wall: ['Honigwall', 'Zäune nahe Fallen reparieren sich langsam.'],
    oak_alliance: ['Eichenwald-Bund', 'Alle vier Stämme: Der Sonnenstein lodert auf.'],
  },
  buildings: {
    berry_garden: ['Beerengarten', 'Bringt jeden Morgen Kronen.', 'Glashaus', 'Die reichste Ernte.', 'Kräuterbeete', 'Weniger Ertrag, heilt aber die Verteidiger.'],
    lumber_mill: ['Holzposten', 'Liefert Holz und Lohn.', 'Flinkes Sägewerk', 'Hoher Ertrag, schnelle Reparatur.', 'Harzspeicher', 'Fackeln brennen nachts heller.'],
    thorn_fence: ['Dornenzaun', 'Hält Wölfe auf dem Pfad auf.', 'Moossteinwall', 'Eine äußerst stabile Mauer.', 'Giftdornhecke', 'Vergiftet alles, was sie berührt.'],
    owl_tower: ['Eulen-Bogenturm', 'Eulen schießen von oben.', 'Spähfeuerwarte', 'Große Reichweite, deckt Feinde auf.', 'Sturmturm', 'Feuert in schnellen Salven.'],
    bear_barracks: ['Bärenschildlager', 'Schickt Bärenwachen auf den Pfad.', 'Eisenbastion', 'Schwer gepanzerte, zähe Wachen.', 'Hammertrupp', 'Mehr Wachen mit Rundschlägen.'],
    rune_shrine: ['Runenschrein', 'Alte Aura stärkt nahe Gebäude.', 'Morgenglocke', 'Ihr Klang betäubt die Wölfe.', 'Bundessiegel', 'Verstärkt Stammessynergien.'],
    rabbit_trap: ['Hasen-Käfigfalle', 'Sperrt den vordersten Feind kurz ein.', 'Rankennetz', 'Fesselt mehrere Feinde.', 'Honiggrube', 'Bremst das ganze Rudel.'],
  },
  shards: {
    dawn: ['Morgensplitter', 'In den Wurzeln verborgen, warm wie erstes Licht.'],
    noon: ['Mittagssplitter', 'Um ihn blühen ganzjährig die Kirschen.'],
    dusk: ['Abendsplitter', 'Liegt im Honigspeicher und rötet den Herbstwald.'],
    daybreak: ['Frühlichtsplitter', 'Auf dem Gipfel eingefroren, wartet auf Mutige.'],
    wolf_moon: ['Wolfsmondsplitter', 'Ein altes Versprechen zwischen Wald und Wolf.'],
  },
  slides: {
    sunstone: ['Herz des Jadewalds', 'Der Sonnenstein über dem Eichentor brachte stets den Morgen.'],
    shatter: ['Die Nacht des Bruchs', 'Ein Schatten verschlang die Sonne. Der Stein zersprang in alle Winde.'],
    ash: ['Die Aschewölfe erwachen', 'Rauch legte sich auf die Rudel. Vor Einbruch der Nacht muss die Feste stehen.'],
  },
};

export default de;
