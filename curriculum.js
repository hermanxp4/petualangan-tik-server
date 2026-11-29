(() => {
  const levelSets = [
    {
      level: 1,
      questions: [
        ['PERANGKAT INPUT', 'Keyboard digunakan untuk mengetik huruf dan angka.', 'Bagian dari komputer yang digunakan untuk mengetik adalah ...', ['Mouse', 'CPU', 'Keyboard', 'Layar'], 2],
        ['PENUNJUK LAYAR', 'Mouse digunakan untuk menggerakkan panah atau penunjuk di layar.', 'Bagian dari komputer yang digunakan untuk menggerakkan panah adalah ...', ['Mouse', 'CPU', 'Layar', 'Printer'], 0],
        ['MENCETAK', 'Printer mencetak tulisan atau gambar ke kertas.', 'Bagian dari komputer yang digunakan untuk mencetak adalah ...', ['Mouse', 'CPU', 'Layar', 'Printer'], 3],
        ['MEMPROSES PERINTAH', 'CPU memproses perintah komputer.', 'Bagian dari komputer yang digunakan untuk memproses perintah komputer adalah ...', ['Mouse', 'CPU', 'Layar', 'Printer'], 1],
        ['PERANGKAT LUNAK', 'Software adalah aplikasi atau perangkat lunak.', 'Aplikasi yang ada dalam komputer atau laptop disebut juga dengan ...', ['Software', 'Hardware', 'Brainware', 'CPU'], 0],
        ['PERANGKAT KOMPUTER', 'Alat ini digunakan untuk menggerakkan penunjuk dan memilih sesuatu.', 'Perhatikan gambar. Nama perangkat yang ditunjukkan adalah ...', ['Mouse', 'Keyboard', 'CPU', 'Printer'], 0, '/assets/question-06-mouse.png'],
        ['PERANGKAT KOMPUTER', 'Alat ini digunakan untuk mengetik.', 'Perhatikan gambar. Perangkat yang terlihat pada gambar adalah ...', ['Mouse', 'Keyboard', 'CPU', 'Printer'], 1, '/assets/question-07-keyboard.png'],
        ['PERANGKAT KOMPUTER', 'Perangkat ini memproses perintah komputer.', 'Perhatikan gambar. Alat yang ditunjukkan pada gambar bernama ...', ['Mouse', 'Keyboard', 'CPU', 'Printer'], 2, '/assets/question-08-cpu.png'],
        ['PERANGKAT KOMPUTER', 'Alat ini digunakan untuk mencetak.', 'Perhatikan gambar. Nama alat pada gambar tersebut adalah ...', ['Mouse', 'Keyboard', 'CPU', 'Printer'], 3, '/assets/question-09-printer.png'],
        ['PERANGKAT KOMPUTER', 'Komputer praktis ini mudah dibawa.', 'Perhatikan gambar. Perangkat pada gambar ini disebut ...', ['IPad', 'Tablet', 'Phablet', 'Laptop'], 3, '/assets/question-10-laptop.png']
      ]
    },
    {
      level: 2,
      questions: [
        ['TEKNOLOGI', 'Teknologi membantu mempermudah pekerjaan manusia.', 'Cara atau alat yang digunakan untuk mempermudah pekerjaan manusia disebut ...', ['Teknologi', 'Komunikasi', 'Informasi', 'TIK'], 0],
        ['INFORMASI', 'Informasi adalah kabar, berita, atau pengetahuan.', 'Kabar, berita, atau pengetahuan disebut ...', ['Teknologi', 'Komunikasi', 'Informasi', 'TIK'], 2],
        ['RADIO', 'Radio menyampaikan informasi berupa suara melalui stasiun pemancar.', 'Alat teknologi informasi yang digunakan untuk menyampaikan informasi berupa suara melalui stasiun pemancar dengan frekuensi yang ditetapkan adalah ...', ['Radio', 'Komputer', 'Televisi', 'Laptop'], 0],
        ['KOMPUTER', 'Komputer mengolah data menjadi informasi.', 'Alat teknologi informasi yang digunakan untuk mengolah data menjadi informasi adalah ...', ['Radio', 'Komputer', 'Televisi', 'Laptop'], 1],
        ['LAPTOP PRAKTIS', 'Laptop mudah dibawa ke mana-mana.', 'Alat teknologi informasi yang praktis dan mudah dibawa ke mana-mana adalah ...', ['Radio', 'Televisi', 'Komputer', 'Laptop'], 3],
        ['KOMUNIKASI', 'Komunikasi adalah kegiatan berbicara dan menyampaikan pesan.', 'Kegiatan berbicara yang dilakukan orang disebut ...', ['Teknologi', 'Informasi', 'Komunikasi', 'TIK'], 2],
        ['SOFTWARE', 'Software berarti perangkat lunak.', 'Perangkat lunak disebut juga dengan ...', ['Software', 'Hardware', 'Brainware', 'CPU'], 0],
        ['HARDWARE', 'Hardware berarti perangkat keras.', 'Perangkat keras disebut juga dengan ...', ['Software', 'Brainware', 'Hardware', 'CPU'], 2],
        ['BRAINWARE', 'Brainware adalah pengguna atau orang yang mengoperasikan komputer.', 'Pengguna komputer disebut juga dengan ...', ['Software', 'Hardware', 'Brainware', 'CPU'], 2],
        ['TOMBOL POWER', 'Tombol power digunakan untuk menyalakan komputer.', 'Tombol power pada CPU digunakan untuk ...', ['Menyalakan', 'Mencetak', 'Mengetik', 'Menghapus'], 0]
      ]
    },
    {
      level: 3,
      questions: [
        ['KOMUNIKASI LANGSUNG', 'Komunikasi langsung dilakukan tanpa alat perantara.', 'Berbicara langsung tanpa menggunakan alat disebut ...', ['Komunikasi', 'Komunikasi tidak langsung', 'Komunikasi langsung', 'Berbicara'], 2],
        ['HARDWARE', 'CPU adalah salah satu contoh perangkat keras.', 'Contoh dari hardware adalah ...', ['YouTube', 'Playstore', 'WhatsApp', 'CPU'], 3],
        ['SOFTWARE', 'YouTube adalah aplikasi atau perangkat lunak.', 'Contoh dari software adalah ...', ['YouTube', 'Mouse', 'Printer', 'CPU'], 0],
        ['BRAINWARE', 'Orang yang menggunakan komputer disebut brainware.', 'Orang yang menggunakan komputer disebut ...', ['Software', 'Hardware', 'Brainware', 'TIK'], 2],
        ['TELEVISI', 'Televisi menyampaikan informasi dalam bentuk gambar bergerak atau video.', 'Alat teknologi informasi yang digunakan untuk menyampaikan informasi dalam bentuk gambar bergerak atau video adalah ...', ['Radio', 'Televisi', 'Komputer', 'Laptop'], 1],
        ['MOUSE: TOMBOL KANAN', 'Tombol kanan mouse berada di sisi kanan bagian atas mouse.', 'Bagian mouse yang ditunjukkan pada nomor 2 adalah ...', ['Tombol kiri', 'Tombol kanan', 'Scroll', 'Badan mouse'], 2, '/assets/question-26-30-mouse-diagram.png'],
        ['MOUSE: TOMBOL KIRI', 'Tombol kiri mouse digunakan untuk memilih dan mengeklik.', 'Gambar mouse nomor 3 disebut tombol ...', ['Kiri', 'Scroll', 'Kanan', 'Badan mouse'], 0, '/assets/question-26-30-mouse-diagram.png'],
        ['MOUSE: TOMBOL KANAN', 'Tombol kanan mouse dapat menampilkan menu pilihan.', 'Gambar mouse nomor 4 disebut ...', ['Kiri', 'Scroll', 'Kanan', 'Badan mouse'], 2, '/assets/question-26-30-mouse-diagram.png'],
        ['MOUSE: BADAN', 'Badan mouse adalah bagian utama yang menjadi tempat tombol dan roda mouse.', 'Gambar mouse nomor 5 disebut ...', ['Tombol kiri', 'Tombol kanan', 'Scroll', 'Badan mouse'], 3, '/assets/question-26-30-mouse-diagram.png'],
        ['MOUSE: KABEL', 'Kabel menghubungkan mouse dengan komputer pada mouse berkabel.', 'Gambar mouse nomor 1 disebut ...', ['Tombol kiri', 'Tombol kanan', 'Scroll', 'Kabel'], 3, '/assets/question-26-30-mouse-diagram.png']
      ]
    }
  ];
  const questions = levelSets.flatMap(({level, questions: items}) => items.map(([topic, material, prompt, options, correct, image], index) => ({level, questionInLevel: index + 1, topic, material, prompt, options, correct, image: image || ''})));
  window.TIK_DEFAULTS = {
    levelCount: 3,
    difficulty: 'mudah',
    character: 'roblox',
    password: '1234',
    materials: ['Perangkat komputer', 'Teknologi dan informasi', 'Komunikasi', 'Software, hardware, dan brainware', 'Mouse dan bagian-bagiannya'],
    questionsPerLevel: 10,
    questionLevels: 3,
    questionSchemaVersion: 4,
    questions
  };
})();
