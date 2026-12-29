import type { Messages } from '../types';

const id: Messages = {
  ui: {
    appTitle: 'Oakcrown: Siang & Malam', brand: 'Oakcrown', subtitle: 'Siang & Malam', tagline: 'Bangun di bawah mentari, jaga api sepanjang malam.',
    pillDayNight: 'Siang bangun · Malam jaga', pillOffline: 'Offline', pill3d: '3D 60fps',
    enterKingdom: 'Masuk Kerajaan', continueChapter: 'Lanjut · Bab {n}', skipHint: 'Ketuk untuk lewati', privacyLink: 'Data & Privasi', privacyTitle: 'Data & Privasi',
    privacy1: 'Tanpa akun, tanpa iklan, tanpa pelacakan.', privacy2: 'Untuk memilih bahasa, game hanya membaca kode negara anonim. IP tidak disimpan dan izin GPS tidak diminta.', privacy3: 'Progres dan pengaturan hanya ada di perangkatmu.', privacyFull: 'Baca selengkapnya',
    close: 'Tutup', back: 'Kembali', sound: 'Suara', haptics: 'Getaran', reducedMotion: 'Kurangi gerak', on: 'Aktif', off: 'Mati',
    language: 'Bahasa', languageAuto: 'Otomatis sesuai wilayah', languageAutoHint: 'Tidak perlu izin lokasi', localeSwitched: 'Diganti ke {lang} sesuai wilayah baru', undo: 'Urungkan',
    guide: 'Panduan', settings: 'Pengaturan', crowns: 'Mahkota', seeds: 'Benih Surya', chapter: 'Bab {n}', chapterShort: 'Bab {n}', level: 'Level {n}',
    enterLevel: 'Masuk Level {n}', codex: 'Babad', heroes: 'Pahlawan', day: 'Siang', dusk: 'Senja', night: 'Malam', dawn: 'Fajar', timeOfDay: 'Waktu',
    dragHint: 'Geser untuk mengitari Pohon Ek', locked: 'Terkunci', codexShards: 'Serpihan Batu Surya', codexPrologue: 'Prolog', codexBosses: 'Enam Musuh Besar', boss: 'Bos',
    heroJoins: 'Bergabung di Bab {n}', heroChoose: 'Pilih pemimpin', heroChosen: 'Memimpin', weapon: 'Senjata', rage: 'Amarah', synergyTitle: 'Sinergi Empat Suku',
    statHp: 'Nyawa', statAttack: 'Serang', statSpeed: 'Cepat',
    cavesCount: 'Serbuan dari {n} gua', nights: '{n} malam', plot: 'Petak {n}', innerRing: 'Lingkar dalam', outerRing: 'Lingkar luar', tapPlot: 'Ketuk petak untuk melihat bangunan', buildCost: 'Biaya',
    statIncome: 'Panen / hari', statDamage: 'Kerusakan', statBlock: 'Daya hadang', statAura: 'Aura', statHold: 'Tahan (detik)',
    coreBuilding: 'Bangunan dasar', specialBuilding: 'Bangunan khusus', lv1: 'Level 1', lv2: 'Level 2', lv3: 'Level 3 · Evolusi', branchA: 'Jalur A', branchB: 'Jalur B',
    guide1Title: 'Siang membangun', guide1: 'Pakai Mahkota untuk membangun di 8 petak sekitar Pohon Ek.', guide2Title: 'Malam bertahan', guide2: 'Serigala Abu keluar dari gua. Obor dan pahlawan menjadi benteng.', guide3Title: 'Evolusi bercabang', guide3: 'Di Level 3 tiap bangunan memilih satu dari dua jalur.', guide4Title: 'Intai dulu', guide4: 'Geser Siang–Malam untuk mempelajari jalur serigala.',
    restoring3d: 'Memulihkan adegan 3D…', webglMissing: 'Perangkat ini tidak bisa menjalankan grafis 3D (WebGL).',
  },
  chapters: {
    oak_spring: ['Benteng Ek Tua', 'Kunang-kunang', 'Taring Besi', 'Kepala kawanan berahang besi dari gerbang lama.', 'Gerbang Lumut', 'Jalan Beri Ranum', 'Sungai Ek Tua', 'Bukit Batu Tua', 'Malam Taring Besi'],
    sakura_valley: ['Lembah Sakura', 'Hujan kelopak', 'Penari Malam', 'Penari bayangan yang bersembunyi di badai bunga.', 'Dermaga Bunga', 'Jembatan Merah Muda', 'Taman Kelinci Lelap', 'Air Terjun Sayap Tipis', 'Tarian Terakhir'],
    autumn_blaze: ['Hutan Gugur Membara', 'Daun merah', 'Kera Asap', 'Kera api yang membutakan menara dengan asap.', 'Lereng Merah', 'Gudang Madu Lama', 'Rimba Asap', 'Jembatan Bara', 'Api Raja Kera'],
    observatory_ridge: ['Observatorium Patah Sayap', 'Kabut punggung', 'Rusa Beku', 'Tanduk kristalnya membekukan semua obor.', 'Tangga Bintang Jatuh', 'Cincin Kuningan Patah', 'Menara Lensa Buram', 'Bukit Jaga Hantu', 'Tanduk di Bawah Bintang'],
    frost_peak: ['Puncak Salju Putih', 'Salju lebat', 'Paruh Hitam', 'Raja gagak yang menyeret musim dingin tanpa akhir.', 'Celah Angin Gigit', 'Danau Es Sunyi', 'Ceruk Bulu Putih', 'Tebing Beku', 'Sayap Hitam di Salju'],
    eclipse_finale: ['Malam Terpanjang', 'Gerhana', 'Pelahap Malam', 'Pemakan matahari, sumber kutukan abu.', 'Bayang Pertama', 'Empat Gerbang Terbuka', 'Taman Tanpa Surya', 'Sumpah Empat Suku', 'Menelan Matahari'],
  },
  heroes: {
    xich_vi: ['Ekor Bara', 'Raja Rubah', 'Raja muda yang menerima mahkota daun ek pada malam Batu Surya pecah.', 'Pedang Daun Surya', 'Tebasan Surya', 'Busur cahaya yang melempar kawanan serigala.', 'Panji Ek', 'Menancapkan panji yang menguatkan sekutu.'],
    tram_son: ['Gunung Teduh', 'Beruang Penjaga', 'Penjaga celah yang pendiam, tak pernah mundur selangkah pun.', 'Gada Akar Ek', 'Gempa', 'Menghantam tanah dan membuat musuh pusing.', 'Kulit Batu', 'Sangat mengurangi kerusakan dan memancing musuh.'],
    mien_lac: ['Semanggi', 'Kelinci Perangkap', 'Pemilik bengkel tali yang hafal setiap jalan setapak.', 'Panah Sulur', 'Hujan Jerat', 'Menebar perangkap kurung di area luas.', 'Obat Semanggi', 'Memulihkan tim dan bangunan terdekat.'],
    ngan_da: ['Malam Perak', 'Burung Hantu Arsiparis', 'Penjaga Observatorium yang membaca pertanda bintang.', 'Busur Cahaya Bulan', 'Hujan Panah Bulan', 'Panah perak menembus satu barisan.', 'Mata Malam', 'Menyingkap musuh tersembunyi dan memperlambatnya.'],
  },
  tribes: { fox: 'Suku Rubah', rabbit: 'Suku Kelinci', bear: 'Suku Beruang', owl: 'Suku Burung Hantu', ash_wolf: 'Serigala Abu' },
  synergies: {
    shield_blade: ['Perisai dan Pedang', 'Beruang menahan, Rubah membalas lebih cepat.'],
    scout_snare: ['Mata di Atas, Jerat di Bawah', 'Burung Hantu menandai, jerat Kelinci bertahan lebih lama.'],
    honey_wall: ['Tembok Madu', 'Pagar dekat perangkap pulih perlahan.'],
    oak_alliance: ['Aliansi Hutan Ek', 'Empat suku lengkap: Batu Surya menyala, benteng menguat.'],
  },
  buildings: {
    berry_garden: ['Kebun Beri', 'Menghasilkan Mahkota tiap fajar.', 'Rumah Kaca', 'Panen paling melimpah.', 'Bedeng Herbal', 'Panen lebih kecil, tapi menyembuhkan penjaga.'],
    lumber_mill: ['Pos Kayu', 'Memasok kayu dan upah.', 'Penggergajian Cepat', 'Hasil tinggi dan perbaikan cepat.', 'Gudang Getah Pinus', 'Obor menyala lebih ganas di malam hari.'],
    thorn_fence: ['Pagar Duri', 'Menghadang serigala di jalan.', 'Tembok Batu Lumut', 'Tembok batu yang sangat kokoh.', 'Semak Duri Beracun', 'Yang menyentuhnya terkena racun.'],
    owl_tower: ['Menara Pemanah Hantu', 'Burung hantu memanah dari ketinggian.', 'Menara Suar Pengintai', 'Jangkauan jauh, menyingkap musuh.', 'Menara Angin Beruntun', 'Menembak sangat cepat.'],
    bear_barracks: ['Kamp Perisai Beruang', 'Mengirim penjaga beruang ke jalan.', 'Benteng Zirah Besi', 'Penjaga berzirah tebal yang awet.', 'Pasukan Palu Ek', 'Lebih banyak penjaga, serangan menyapu.'],
    rune_shrine: ['Kuil Aksara Kuno', 'Aura kuno menguatkan bangunan sekitar.', 'Lonceng Fajar', 'Dentangnya membuat serigala linglung.', 'Segel Aliansi', 'Memperkuat sinergi suku.'],
    rabbit_trap: ['Perangkap Kelinci', 'Mengurung musuh terdepan sejenak.', 'Jaring Sulur', 'Mengikat beberapa musuh sekaligus.', 'Lubang Madu', 'Madu lengket memperlambat kawanan.'],
  },
  shards: {
    dawn: ['Serpihan Fajar', 'Tersembunyi di akar Ek, masih hangat seperti sinar pertama.'],
    noon: ['Serpihan Tengah Hari', 'Sakura mengelilinginya sepanjang tahun.'],
    dusk: ['Serpihan Senja', 'Tergeletak di gudang madu, memerahkan hutan gugur.'],
    daybreak: ['Serpihan Subuh', 'Membeku di puncak salju, menanti sang pemberani.'],
    wolf_moon: ['Serpihan Bulan Serigala', 'Janji lama antara hutan dan serigala, sebelum abu datang.'],
  },
  slides: {
    sunstone: ['Jantung Rimba Zamrud', 'Batu Surya di gerbang Ek membuat fajar selalu kembali.'],
    shatter: ['Malam batu pecah', 'Bayangan menelan matahari. Batu pecah dan serpihannya terbang ke empat penjuru.'],
    ash: ['Serigala Abu bangun', 'Asap menyelimuti kawanan. Raja Rubah muda harus membangun sebelum gelap.'],
  },
};

export default id;
