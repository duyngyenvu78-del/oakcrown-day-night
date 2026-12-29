import type { Messages } from '../types';

const en: Messages = {
  ui: {
    appTitle: 'Oakcrown: Day & Night', brand: 'Oakcrown', subtitle: 'Day & Night', tagline: 'Build in sunlight, keep the fire through the night.',
    pillDayNight: 'Build by day · Guard by night', pillOffline: 'Offline', pill3d: '60fps 3D',
    enterKingdom: 'Enter the Kingdom', continueChapter: 'Continue · Ch.{n}', skipHint: 'Tap to skip', privacyLink: 'Data & Privacy', privacyTitle: 'Data & Privacy',
    privacy1: 'No account, no ads, no tracking.', privacy2: 'To pick a language the game only reads an anonymous country code. No IP is stored and no GPS permission is requested.', privacy3: 'Progress and settings stay on your device.', privacyFull: 'Read the full notice',
    close: 'Close', back: 'Back', sound: 'Sound', haptics: 'Haptics', reducedMotion: 'Reduced motion', on: 'On', off: 'Off',
    language: 'Language', languageAuto: 'Automatic by region', languageAutoHint: 'No location permission needed', localeSwitched: 'Switched to {lang} for your new region', undo: 'Undo',
    guide: 'Guide', settings: 'Settings', crowns: 'Crowns', seeds: 'Sunseeds', chapter: 'Chapter {n}', chapterShort: 'Ch.{n}', level: 'Stage {n}',
    enterLevel: 'Play Stage {n}', codex: 'Chronicle', heroes: 'Heroes', day: 'Day', dusk: 'Dusk', night: 'Night', dawn: 'Dawn', timeOfDay: 'Time of day',
    dragHint: 'Drag sideways to circle the Great Oak', locked: 'Locked', codexShards: 'Sunstone Shards', codexPrologue: 'Prologue', codexBosses: 'Six Great Foes', boss: 'Boss',
    heroJoins: 'Joins in Chapter {n}', heroChoose: 'Choose leader', heroChosen: 'Leading', weapon: 'Weapon', rage: 'Rage', synergyTitle: 'Four Tribes Synergy',
    statHp: 'HP', statAttack: 'Attack', statSpeed: 'Speed',
    cavesCount: 'Cave fronts: {n}', nights: 'Nights: {n}', plot: 'Plot {n}', innerRing: 'Inner ring', outerRing: 'Outer ring', tapPlot: 'Tap a plot to survey buildings', buildCost: 'Cost',
    statIncome: 'Harvest / day', statDamage: 'Damage', statBlock: 'Blocking', statAura: 'Aura', statHold: 'Hold (sec)',
    coreBuilding: 'Core building', specialBuilding: 'Special building', lv1: 'Level 1', lv2: 'Level 2', lv3: 'Level 3 · Evolution', branchA: 'Path A', branchB: 'Path B',
    guide1Title: 'Build by day', guide1: 'Spend Crowns on the 8 plots around the Great Oak.', guide2Title: 'Guard by night', guide2: 'Ash Wolves pour from the caves. Torches and your hero hold the line.', guide3Title: 'Branching evolution', guide3: 'At Level 3 every building takes one of two paths.', guide4Title: 'Scout first', guide4: 'Drag the Day–Night slider to study the wolves’ approach.',
    restoring3d: 'Restoring the 3D scene…', webglMissing: 'This device could not start 3D graphics (WebGL).',
  },
  chapters: {
    oak_spring: ['Old Oak Citadel', 'Fireflies', 'Ironfang', 'A pack leader wearing jaws forged from the old gate.', 'Mossy Gate', 'Ripe Berry Path', 'Elder Oak Brook', 'Old Stone Hill', 'Night of Ironfang'],
    sakura_valley: ['Sakura Valley', 'Petal fall', 'Night Dancer', 'A shadow dancer hiding in the blossom storm.', 'Petal Landing', 'Rose Bridge', 'Sleeping Hare Garden', 'Thin Wing Falls', 'The Last Dance'],
    autumn_blaze: ['Blazing Autumn Wood', 'Red leaves', 'Smoke Ape', 'A fire ape whose smoke blinds the watchtowers.', 'Crimson Slope', 'Old Honey Store', 'Smoke Grove', 'Ember Bridge', 'The Ape King’s Fire'],
    observatory_ridge: ['Broken Observatory', 'Ridge mist', 'Rime Stag', 'Crystal antlers that freeze every torch.', 'Fallen Star Steps', 'Broken Brass Ring', 'Clouded Lens Tower', 'Owl Watch Ridge', 'Antlers Under Stars'],
    frost_peak: ['White Frost Peak', 'Heavy snow', 'Blackbeak', 'The raven lord who drags an endless winter behind.', 'Biting Pass', 'Still Ice Lake', 'White Feather Hollow', 'Frozen Cliff', 'Black Wings on Snow'],
    eclipse_finale: ['The Longest Night', 'Eclipse', 'Nightdevourer', 'The sun eater, source of the ashen curse.', 'First Shadow', 'Four Gates Open', 'Sunless Garden', 'Oath of Four Tribes', 'Swallowing the Sun'],
  },
  heroes: {
    xich_vi: ['Emberbrush', 'Fox King', 'A young king crowned with oak leaves the night the Sunstone broke.', 'Sunleaf Blade', 'Sunlight Slash', 'An arc of daylight that throws wolves back.', 'Oak Banner', 'Plants a banner that strengthens nearby allies.'],
    tram_son: ['Stillmount', 'Bear Warden', 'A quiet guardian of the pass who has never stepped back.', 'Oakroot Maul', 'Quake', 'Slams the ground and stuns enemies around.', 'Stonehide', 'Takes far less damage and draws foes in.'],
    mien_lac: ['Clover', 'Hare Trapper', 'Keeper of the rope workshop who knows every trail.', 'Vine Crossbow', 'Snare Rain', 'Scatters cage traps over a wide area.', 'Four-Leaf Mend', 'Heals the team and nearby buildings.'],
    ngan_da: ['Silvernight', 'Owl Archivist', 'Keeper of the Observatory who reads omens in the stars.', 'Moonlight Bow', 'Moon Volley', 'Silver arrows that pierce a whole line.', 'Night Eyes', 'Reveals hidden foes and slows them.'],
  },
  tribes: { fox: 'Fox Tribe', rabbit: 'Hare Tribe', bear: 'Bear Tribe', owl: 'Owl Tribe', ash_wolf: 'Ash Wolves' },
  synergies: {
    shield_blade: ['Shield and Blade', 'Bears soak blows while Foxes strike back faster.'],
    scout_snare: ['Eyes Above, Snares Below', 'Owls mark targets and Hare traps hold longer.'],
    honey_wall: ['Honey Wall', 'Fences near traps slowly repair.'],
    oak_alliance: ['Oakwood Alliance', 'All four tribes: the Sunstone flares and the citadel grows stronger.'],
  },
  buildings: {
    berry_garden: ['Berry Garden', 'Yields Crowns every dawn.', 'Glasshouse', 'The richest harvest of all.', 'Herb Beds', 'Smaller harvest, but heals the defenders.'],
    lumber_mill: ['Lumber Post', 'Supplies timber and wages.', 'Swift Sawmill', 'High output and fast repairs.', 'Pine Resin Store', 'Feeds the torches so they burn fiercer at night.'],
    thorn_fence: ['Thorn Fence', 'Stops wolves on the trail.', 'Mossstone Wall', 'An extremely sturdy stone wall.', 'Venom Briar', 'Anything that touches it is poisoned.'],
    owl_tower: ['Owl Archer Tower', 'Owls shoot from above.', 'Scout Beacon', 'Long range, reveals hidden foes.', 'Gale Tower', 'Fires in rapid bursts.'],
    bear_barracks: ['Bear Shield Camp', 'Sends bear guards to hold the trail.', 'Ironclad Bastion', 'Heavily armoured guards that last.', 'Oak Hammer Band', 'More guards with sweeping blows.'],
    rune_shrine: ['Rune Shrine', 'An ancient aura empowers nearby buildings.', 'Dawn Bell', 'Its toll leaves wolves dazed.', 'Alliance Seal', 'Amplifies tribe synergies.'],
    rabbit_trap: ['Hare Cage Trap', 'Briefly cages the leading foe.', 'Vine Net', 'Binds several foes at once.', 'Honey Pit', 'Slows the whole pack in sticky honey.'],
  },
  shards: {
    dawn: ['Dawn Shard', 'Hidden in the Oak’s roots, still warm as first light.'],
    noon: ['Noon Shard', 'Blossoms ring it in the valley all year round.'],
    dusk: ['Dusk Shard', 'Lies in the old honey store, reddening the autumn wood.'],
    daybreak: ['Daybreak Shard', 'Frozen on the snow peak, waiting for the brave.'],
    wolf_moon: ['Wolf Moonlight Shard', 'An old promise between forest and wolf, from before the ash.'],
  },
  slides: {
    sunstone: ['Heart of the Jade Wood', 'The Sunstone above the Oak gate keeps dawn returning to the forest.'],
    shatter: ['The night it broke', 'A shadow swallowed the sun. The stone burst and its shards flew to the four winds.'],
    ash: ['The Ash Wolves wake', 'Smoke settled on the packs. The young Fox King must rebuild before dark.'],
  },
};

export default en;
