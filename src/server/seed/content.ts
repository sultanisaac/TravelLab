import type { Article, DoaItem, FaqItem, PromoCode, Review } from "@/types/schemas";

const NOW_ISO = "2026-12-01T00:00:00.000Z";

export const SEED_PROMOS: PromoCode[] = [
  {
    code: "UMROH2027",
    description: {
      id: "Potongan Rp 1.000.000 untuk seluruh paket Umroh 2027",
      en: "Rp 1,000,000 off all 2027 Umrah packages",
    },
    type: "fixed_idr",
    value: 1000000,
    categories: ["umrah"],
    minPax: 1,
    minDaysBeforeDeparture: 0,
    isReferral: false,
    commissionPercent: 0,
    usedCount: 14,
    active: true,
    expiresAt: "2027-12-31T23:59:59.000Z",
    createdAt: NOW_ISO,
  },
  {
    code: "KELUARGA5",
    description: {
      id: "Diskon 5% untuk pendaftaran rombongan keluarga minimal 4 jamaah",
      en: "5% discount for family bookings with 4 or more travelers",
    },
    type: "percent",
    value: 5,
    categories: [],
    minPax: 4,
    minDaysBeforeDeparture: 0,
    isReferral: false,
    commissionPercent: 0,
    usedCount: 8,
    active: true,
    expiresAt: "2027-12-31T23:59:59.000Z",
    createdAt: NOW_ISO,
  },
  {
    code: "EARLYBIRD",
    description: {
      id: "Potongan Rp 2.000.000 untuk keberangkatan minimal 6 bulan ke depan",
      en: "Rp 2,000,000 off departures at least 6 months ahead",
    },
    type: "fixed_idr",
    value: 2000000,
    categories: [],
    minPax: 1,
    minDaysBeforeDeparture: 180,
    isReferral: false,
    commissionPercent: 0,
    usedCount: 6,
    active: true,
    expiresAt: "2027-12-31T23:59:59.000Z",
    createdAt: NOW_ISO,
  },
];

export const SEED_FAQS: FaqItem[] = [
  {
    id: "faq-1",
    category: "general",
    order: 1,
    question: {
      id: "Apakah TravelLab memiliki izin resmi Kementerian Agama RI?",
      en: "Is TravelLab officially licensed by the Indonesian Ministry of Religious Affairs?",
    },
    answer: {
      id: "Ya, PT TravelLab Wisata Nusantara memiliki izin resmi PPIU nomor U.241/2023 dan PIHK nomor HK.089/2024 yang dapat diverifikasi langsung melalui aplikasi SISKOPATUH Kemenag.",
      en: "Yes, PT TravelLab Wisata Nusantara holds official PPIU license U.241/2023 and PIHK license HK.089/2024, verifiable directly on Kemenag SISKOPATUH.",
    },
  },
  {
    id: "faq-2",
    category: "booking",
    order: 2,
    question: {
      id: "Bagaimana cara memesan kursi dan mengunci harga paket?",
      en: "How do I reserve seats and lock in the package price?",
    },
    answer: {
      id: "Pilih paket dan tanggal keberangkatan yang tersedia, tentukan tipe kamar (Quad, Triple, atau Double), lalu bayar Uang Muka (DP). Setelah DP terverifikasi, kursi dan harga paket langsung terkunci untuk Anda.",
      en: "Select a package and departure date, choose your room type (Quad, Triple, or Double), and pay the down payment (DP). Once verified, your seats and package price are immediately locked.",
    },
  },
  {
    id: "faq-3",
    category: "payment",
    order: 3,
    question: {
      id: "Apakah pembayaran bisa dicicil sampai sebelum keberangkatan?",
      en: "Can I pay in monthly installments before departure?",
    },
    answer: {
      id: "Bisa. Setelah membayar DP, sisa tagihan otomatis terbagi dalam jadwal cicilan bulanan hingga batas pelunasan H-45 sebelum keberangkatan tanpa bunga. Anda juga bisa membayar sebagian atau melunasi lebih awal kapan saja melalui Portal Jamaah.",
      en: "Yes. After paying the DP, the remaining balance is split into interest-free monthly installments up to 45 days before departure. You can also pay extra or settle early anytime in the Jamaah Portal.",
    },
  },
  {
    id: "faq-4",
    category: "payment",
    order: 4,
    question: {
      id: "Bagaimana perhitungan kurs untuk paket berharga USD?",
      en: "How is the exchange rate calculated for USD-priced packages?",
    },
    answer: {
      id: "Tagihan Xendit selalu dibayarkan dalam Rupiah (IDR). Untuk paket berbasis USD seperti Haji Khusus atau Umroh Plus Aqsa, sistem menggunakan kurs harian TravelLab pada saat tagihan dibuat dan mengunci kurs tersebut di kuitansi pembayaran Anda.",
      en: "Xendit invoices are settled in Indonesian Rupiah (IDR). For USD-based packages such as Special Hajj or Umrah Plus Al-Aqsa, the invoice uses TravelLab's active exchange rate at invoice creation and locks that rate on your receipt.",
    },
  },
  {
    id: "faq-5",
    category: "payment",
    order: 5,
    question: {
      id: "Metode pembayaran apa saja yang tersedia?",
      en: "Which payment methods are supported?",
    },
    answer: {
      id: "Kami mendukung QRIS, Virtual Account (BCA, BNI, BRI, Mandiri, Permata, BSI), e-wallet (OVO, DANA, ShopeePay, LinkAja), kartu kredit/debit melalui Xendit, serta transfer manual ke rekening resmi perusahaan.",
      en: "We support QRIS, Virtual Accounts (BCA, BNI, BRI, Mandiri, Permata, BSI), e-wallets (OVO, DANA, ShopeePay, LinkAja), cards via Xendit, and manual bank transfers to our official company accounts.",
    },
  },
  {
    id: "faq-6",
    category: "documents",
    order: 6,
    question: {
      id: "Dokumen apa saja yang wajib diunggah untuk pengurusan Visa Umroh?",
      en: "Which documents are required for Umrah visa processing?",
    },
    answer: {
      id: "Dokumen utama meliputi scan halaman biodata Paspor (masa berlaku minimal 8 bulan setelah tanggal berangkat), pas foto 4x6 latar putih (fokus wajah 80%), KTP, dan Kartu Keluarga. Semua dapat diunggah langsung lewat Portal Jamaah.",
      en: "Core documents include a bio-page Passport scan (valid at least 8 months after departure), 4x6 white-background photo (80% face zoom), National ID (KTP), and Family Card (KK). Everything can be uploaded directly in the Jamaah Portal.",
    },
  },
  {
    id: "faq-7",
    category: "documents",
    order: 7,
    question: {
      id: "Bagaimana keamanan data paspor dan NIK saya?",
      en: "How are my passport and national ID (NIK) data protected?",
    },
    answer: {
      id: "Seluruh data sensitif (NIK, nomor paspor, catatan medis) dienkripsi menggunakan standar AES-256-GCM. File dokumen disimpan secara privat dan hanya dapat diakses oleh Anda serta petugas dokumen berwenang sesuai UU PDP No. 27 Tahun 2022.",
      en: "All sensitive fields (NIK, passport number, medical notes) are encrypted with AES-256-GCM. Uploaded files are stored privately and served only to authorized roles in compliance with Indonesia's UU PDP Law No. 27/2022.",
    },
  },
  {
    id: "faq-8",
    category: "booking",
    order: 8,
    question: {
      id: "Bisakah saya mendaftarkan satu keluarga dalam satu akun?",
      en: "Can I book an entire family under one account?",
    },
    answer: {
      id: "Tentu. Satu pemesan dapat mendaftarkan pasangan, orang tua, anak, maupun rombongan majelis taklim dalam satu pesanan. Pembayaran, unggah dokumen, hingga status visa seluruh anggota keluarga dipantau dari satu dasbor Portal Jamaah.",
      en: "Yes. A single booker can register spouses, parents, children, or community groups under one booking, managing payments, documents, and visa tracking from one Jamaah Portal dashboard.",
    },
  },
  {
    id: "faq-9",
    category: "trip",
    order: 9,
    question: {
      id: "Apakah tersedia pendampingan untuk jamaah lansia atau pengguna kursi roda?",
      en: "Is assistance available for elderly pilgrims or wheelchair users?",
    },
    answer: {
      id: "Ya. Anda dapat menandai kebutuhan kursi roda atau catatan medis saat mengisi data jamaah. Tim kami akan menyiapkan bantuan kursi roda bandara, kamar dekat lift, serta pendampingan khusus saat tawaf dan sa'i.",
      en: "Yes. Simply flag wheelchair needs or medical notes during traveler registration. Our team arranges airport wheelchair assistance, accessible rooms, and dedicated support during Tawaf and Sa'i.",
    },
  },
  {
    id: "faq-10",
    category: "booking",
    order: 10,
    question: {
      id: "Bagaimana jika tanggal keberangkatan yang saya pilih sudah penuh?",
      en: "What if my preferred departure date is already full?",
    },
    answer: {
      id: "Anda dapat mendaftar ke Daftar Tunggu (Waitlist) pada tanggal tersebut. Jika ada kursi yang kembali tersedia, sistem akan langsung mengirimkan pemberitahuan prioritas kepada Anda.",
      en: "You can join the Waitlist for that departure. Whenever seats reopen, our system automatically sends you priority notification.",
    },
  },
  {
    id: "faq-11",
    category: "trip",
    order: 11,
    question: {
      id: "Kapan jadwal Manasik dan pembagian perlengkapan Umroh dilakukan?",
      en: "When are Manasik sessions and Umrah kits distributed?",
    },
    answer: {
      id: "Manasik dilaksanakan 2 hingga 3 minggu sebelum keberangkatan (tersedia pilihan tatap muka maupun daring). Perlengkapan koper, ihram/mukena, dan buku doa dapat diambil saat Manasik atau dikirim ke alamat rumah Anda.",
      en: "Manasik sessions take place 2 to 3 weeks prior to departure (in-person and online options). Travel kits including suitcase, ihram/mukena, and prayer book can be collected at Manasik or delivered to your home.",
    },
  },
  {
    id: "faq-12",
    category: "general",
    order: 12,
    question: {
      id: "Apa itu Program Tabungan Umroh TravelLab?",
      en: "What is the TravelLab Umrah Savings Plan?",
    },
    answer: {
      id: "Tabungan Umroh memudahkan Anda menabung secara rutin setiap bulan sebelum menentukan tanggal keberangkatan. Saldo tabungan tercatat transparan di portal dan dapat langsung dikonversi menjadi DP ketika Anda siap memilih jadwal.",
      en: "The Umrah Savings Plan lets you set aside monthly funds before choosing a departure date. Your balance is tracked transparently in the portal and converts directly into a down payment when you are ready to book.",
    },
  },
];

export const SEED_REVIEWS: Review[] = [
  {
    id: "rev-1",
    packageSlug: "umroh-reguler-9-hari",
    authorName: "H. Budi Santoso & Keluarga",
    authorCity: "Jakarta Selatan",
    rating: 5,
    comment: {
      id: "Alhamdulillah, keberangkatan sangat tepat waktu dan hotel di Makkah benar-benar di pelataran Masjidil Haram. Portal jamaahnya sangat membantu keluarga kami memantau cicilan dan dokumen paspor.",
      en: "Alhamdulillah, departure ran right on schedule and our Makkah hotel was truly steps from Masjidil Haram. The Jamaah Portal made tracking installments and passport uploads effortless.",
    },
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    verifiedJamaah: true,
    approved: true,
    createdAt: "2026-10-12T08:00:00.000Z",
  },
  {
    id: "rev-2",
    packageSlug: "umroh-plus-turki-12-hari",
    authorName: "dr. Nadia Kusuma",
    authorCity: "Bandung",
    rating: 5,
    comment: {
      id: "Perpaduan wisata sejarah Islam Istanbul dan ibadah Umroh yang luar biasa. Muthawwif sangat sabar membimbing ibu saya yang berusia 70 tahun. Makanan halal di Turki pun lezat semua.",
      en: "An unforgettable blend of Istanbul Islamic heritage and Umrah. Our Muthawwif was wonderfully patient assisting my 70-year-old mother, and every halal meal in Turkey was delicious.",
    },
    verifiedJamaah: true,
    approved: true,
    createdAt: "2026-10-25T10:30:00.000Z",
  },
  {
    id: "rev-3",
    packageSlug: "haji-khusus-26-hari",
    authorName: "Ir. Hendra Wijaya",
    authorCity: "Surabaya",
    rating: 5,
    comment: {
      id: "Pengalaman Haji Khusus bersama TravelLab sangat terorganisir. Maktab VIP Arafah-Mina nyaman dan tim medis selalu sigap mendampingi jamaah.",
      en: "Our Special Hajj with TravelLab was remarkably well organized. The VIP Arafah-Mina camp was comfortable and the medical team was attentive throughout.",
    },
    verifiedJamaah: true,
    approved: true,
    createdAt: "2026-09-18T14:00:00.000Z",
  },
  {
    id: "rev-4",
    packageSlug: "tour-halal-jepang-7-hari",
    authorName: "Rizky & Ayu Pratama",
    authorCity: "Tangerang",
    rating: 5,
    comment: {
      id: "Liburan pertama ke Jepang bersama anak-anak jadi sangat tenang karena jadwal shalat dan restoran halal sudah diatur rapi. Shalat di Tokyo Camii jadi momen tak terlupakan.",
      en: "Our first family trip to Japan was completely stress-free with prayer times and certified halal restaurants thoughtfully planned. Praying at Tokyo Camii was unforgettable.",
    },
    verifiedJamaah: true,
    approved: true,
    createdAt: "2026-11-03T09:15:00.000Z",
  },
];

export const SEED_ARTICLES: Article[] = [
  {
    id: "art-1",
    slug: "persiapan-umroh-pertama-kali-lengkap",
    category: "umrah",
    title: {
      id: "Panduan Lengkap Persiapan Umroh Pertama Kali untuk Keluarga",
      en: "Complete First-Time Umrah Preparation Guide for Families",
    },
    excerpt: {
      id: "Checklist dokumen, latihan fisik ringan, hingga tips membawa orang tua lanjut usia agar ibadah tetap khusyuk dan nyaman.",
      en: "Document checklists, gentle fitness preparation, and practical tips for traveling with elderly parents.",
    },
    body: {
      id: "Menunaikan ibadah Umroh untuk pertama kali adalah momen penuh haru dan syukur. Mulailah persiapan minimal 3 bulan sebelum berangkat dengan memeriksa masa berlaku paspor (minimal 8 bulan setelah tanggal keberangkatan), mengikuti manasik secara saksama, dan rutin berjalan kaki 30 menit setiap hari.\n\nBagi jamaah yang membawa orang tua lanjut usia, pilihlah paket dengan penerbangan langsung dan hotel yang berjarak kurang dari 200 meter dari pelataran Masjidil Haram dan Masjid Nabawi. Pastikan pula seluruh kebutuhan obat rutin serta surat keterangan dokter disiapkan sejak awal.",
      en: "Performing Umrah for the first time is a deeply meaningful milestone. Begin preparing at least 3 months ahead by verifying passport validity (at least 8 months beyond departure), attending Manasik thoroughly, and building stamina with 30-minute daily walks.\n\nWhen traveling with senior parents, prioritize direct flights and hotels within 200 meters of Masjidil Haram and Masjid Nabawi, and prepare regular medications alongside a doctor's letter well in advance.",
    },
    coverImage: "/images/hero-makkah.svg",
    author: "Ustadz Hasan Basri",
    publishedAt: "2026-11-01T08:00:00.000Z",
    published: true,
  },
  {
    id: "art-2",
    slug: "perbedaan-haji-khusus-dan-haji-furoda",
    category: "hajj",
    title: {
      id: "Memahami Perbedaan Haji Khusus (PIHK) dan Haji Furoda",
      en: "Understanding the Difference Between Special Hajj (PIHK) and Hajj Furoda",
    },
    excerpt: {
      id: "Kenali jalur kuota resmi pemerintah, masa tunggu, visa Mujamalah, serta cara memastikan legalitas biro perjalanan.",
      en: "Learn about official government quotas, waiting periods, Mujamalah visas, and how to verify agency licensing.",
    },
    body: {
      id: "Calon jamaah sering bertanya mengenai perbedaan Haji Khusus dan Haji Furoda. Haji Khusus (Haji Plus) menggunakan kuota resmi Kementerian Agama RI yang terdaftar pada sistem SISKOPATUH dengan masa tunggu rata-rata 5 hingga 7 tahun.\n\nSementara itu, Haji Furoda menggunakan Visa Mujamalah undangan langsung dari Kerajaan Arab Saudi sehingga jamaah dapat berangkat di musim Haji tahun berjalan tanpa antre. Keduanya wajib diselenggarakan oleh PIHK resmi agar perlindungan jamaah dan kepastian akomodasi terjamin.",
      en: "Prospective pilgrims frequently ask how Special Hajj differs from Hajj Furoda. Special Hajj uses official Ministry of Religious Affairs quotas registered in SISKOPATUH with a 5 to 7 year wait.\n\nHajj Furoda utilizes the official Saudi Mujamalah Visa, enabling immediate departure in the current Hajj season without a waitlist. Both must be operated by licensed PIHK agencies to guarantee safety and confirmed services.",
    },
    coverImage: "/images/hero-madinah.svg",
    author: "Tim Edukasi TravelLab",
    publishedAt: "2026-11-10T08:00:00.000Z",
    published: true,
  },
  {
    id: "art-3",
    slug: "tips-wisata-halal-jepang-dan-korea",
    category: "halal-tour",
    title: {
      id: "Tips Wisata Halal Nyaman ke Jepang dan Korea Selatan",
      en: "Practical Tips for Comfortable Halal Travel in Japan and South Korea",
    },
    excerpt: {
      id: "Rekomendasi masjid ikonik, kuliner halal autentik, serta perlengkapan ibadah praktis selama menjelajahi Asia Timur.",
      en: "Iconic mosques, authentic certified halal cuisine, and compact prayer essentials while exploring East Asia.",
    },
    body: {
      id: "Jepang dan Korea Selatan kini semakin ramah bagi wisatawan Muslim. Di Tokyo, Masjid Camii di Yoyogi Uehara menjadi pusat ibadah bergaya Utsmaniyah yang memukau, sementara di Seoul terdapat Masjid Sentral Itaewon yang dikelilingi deretan restoran halal.\n\nSelalu bawa sajadah travel lipat dan botol wudhu portabel. Bersama Tour Halal TravelLab, seluruh jadwal kunjungan dan restoran bersertifikat halal telah dikurasi agar Anda fokus menikmati liburan bersama keluarga.",
      en: "Japan and South Korea have become wonderfully welcoming for Muslim travelers. In Tokyo, the Ottoman-inspired Tokyo Camii stands out as a serene sanctuary, while Seoul's Itaewon Central Mosque is surrounded by vibrant halal dining.\n\nPack a foldable travel prayer mat and portable wudhu bottle. On TravelLab Halal Tours, every itinerary stop and certified halal restaurant is curated so your family can simply enjoy the journey.",
    },
    coverImage: "/images/hero-japan.svg",
    author: "Rina Kartika",
    publishedAt: "2026-11-18T08:00:00.000Z",
    published: true,
  },
  {
    id: "art-4",
    slug: "prinsip-5-pasti-umroh-kemenag",
    category: "tips",
    title: {
      id: "Prinsip 5 Pasti Umroh Kemenag: Panduan Memilih Travel Amanah",
      en: "Kemenag's 5 Guarantees: How to Choose a Trustworthy Umrah Agency",
    },
    excerpt: {
      id: "Pasti travelnya berizin, pasti jadwalnya, pasti terbangnya, pasti hotelnya, dan pasti visanya sebelum membayar DP.",
      en: "Verify the license, schedule, flights, hotels, and visa before paying your down payment.",
    },
    body: {
      id: "Kementerian Agama RI mengimbau calon jamaah menerapkan prinsip 5 Pasti Umroh: Pasti Travelnya Berizin PPIU, Pasti Jadwal Keberangkatannya, Pasti Terbangnya dengan maskapai jelas, Pasti Hotelnya dengan jarak transparan, dan Pasti Visanya.\n\nDi TravelLab, kelima informasi tersebut ditampilkan secara terbuka di setiap halaman paket serta dapat dipantau real-time melalui Portal Jamaah sejak hari pertama pendaftaran.",
      en: "Indonesia's Ministry of Religious Affairs advises pilgrims to verify the 5 Umrah Guarantees: Licensed Agency, Confirmed Schedule, Confirmed Airline, Confirmed Hotels, and Confirmed Visa.\n\nAt TravelLab, all five elements are displayed transparently on every package page and tracked live inside your Jamaah Portal from day one.",
    },
    coverImage: "/images/hero-turkey.svg",
    author: "H. Abdullah Rahman",
    publishedAt: "2026-11-25T08:00:00.000Z",
    published: true,
  },
];

export const SEED_DOA: DoaItem[] = [
  {
    id: "doa-1",
    stepOrder: 1,
    ritual: "umrah",
    title: { id: "Niat Ihram Umroh di Miqat", en: "Ihram Intention for Umrah at Miqat" },
    description: {
      id: "Dibaca setelah mengenakan pakaian ihram di miqat (Bir Ali / Yalamlam / di pesawat sejajar miqat).",
      en: "Recited after wearing Ihram garments at the designated Miqat boundary.",
    },
    arabic: "لَبَّيْكَ اللَّهُمَّ عُمْرَةً",
    latin: "Labbaikallaahumma 'umratan.",
    translation: {
      id: "Aku penuhi panggilan-Mu ya Allah untuk menunaikan ibadah Umroh.",
      en: "Here I am, O Allah, answering Your call to perform Umrah.",
    },
  },
  {
    id: "doa-2",
    stepOrder: 2,
    ritual: "umrah",
    title: { id: "Bacaan Talbiyah", en: "Talbiyah Supplication" },
    description: {
      id: "Diperbanyak sepanjang perjalanan dari miqat menuju Masjidil Haram hingga memulai Tawaf.",
      en: "Recited continuously from the Miqat until beginning Tawaf around the Kaaba.",
    },
    arabic: "لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ",
    latin:
      "Labbaikallaahumma labbaik, labbaika laa syariika laka labbaik, innal hamda wan ni'mata laka wal mulk, laa syariika lak.",
    translation: {
      id: "Aku datang memenuhi panggilan-Mu ya Allah. Aku datang memenuhi panggilan-Mu, tiada sekutu bagi-Mu. Sesungguhnya segala puji, nikmat, dan kerajaan adalah milik-Mu, tiada sekutu bagi-Mu.",
      en: "Here I am, O Allah, here I am. Here I am, You have no partner, here I am. Verily all praise, grace, and sovereignty belong to You. You have no partner.",
    },
  },
  {
    id: "doa-3",
    stepOrder: 3,
    ritual: "umrah",
    title: {
      id: "Doa Antara Rukun Yamani dan Hajar Aswad (Tawaf)",
      en: "Supplication Between Rukn Yamani and Hajar Aswad (Tawaf)",
    },
    description: {
      id: "Sunnah dibaca di setiap putaran Tawaf ketika melintas antara Rukun Yamani hingga Hajar Aswad.",
      en: "Recommended to recite during every circuit of Tawaf between Rukn Yamani and the Black Stone.",
    },
    arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    latin:
      "Rabbanaa aatinaa fid-dunyaa hasanatan wa fil-aakhirati hasanatan wa qinaa 'adzaaban-naar.",
    translation: {
      id: "Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, serta lindungilah kami dari azab neraka.",
      en: "Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.",
    },
  },
  {
    id: "doa-4",
    stepOrder: 4,
    ritual: "umrah",
    title: { id: "Doa Memulai Sa'i di Bukit Shafa", en: "Starting Sa'i at Mount Safa" },
    description: {
      id: "Dibaca saat mendaki Bukit Shafa sebelum memulai perjalanan Sa'i menuju Marwah sebanyak 7 kali.",
      en: "Recited upon ascending Mount Safa before beginning the 7 laps of Sa'i toward Marwah.",
    },
    arabic: "إِنَّ الصَّفَا وَالْمَرْوَةَ مِنْ شَعَائِرِ اللَّهِ",
    latin: "Innash-shafaa wal-marwata min sya'aa-irillaah. Abda-u bimaa bada-allaahu bih.",
    translation: {
      id: "Sesungguhnya Shafa dan Marwah adalah sebagian dari syiar Allah. Aku memulai dengan apa yang Allah mulai.",
      en: "Indeed, Safa and Marwah are among the symbols of Allah. I begin with what Allah began with.",
    },
  },
  {
    id: "doa-5",
    stepOrder: 5,
    ritual: "umrah",
    title: { id: "Doa Tahallul (Bercukur)", en: "Tahallul (Hair Trimming) Prayer" },
    description: {
      id: "Menandai selesainya rangkaian ibadah Umroh setelah 7 putaran Sa'i berakhir di Marwah.",
      en: "Marks the completion of Umrah rites after finishing the 7th lap of Sa'i at Marwah.",
    },
    arabic: "اللَّهُمَّ اغْفِرْ لِلْمُحَلِّقِينَ وَالْمُقَصِّرِينَ",
    latin: "Allaahummaghfir lil-muhalliqiina wal-muqashshiriin.",
    translation: {
      id: "Ya Allah, ampunilah orang-orang yang mencukur habis dan memendekkan rambutnya.",
      en: "O Allah, forgive those who shave their heads and those who trim their hair.",
    },
  },
  {
    id: "doa-6",
    stepOrder: 6,
    ritual: "hajj",
    title: { id: "Doa Wukuf di Padang Arafah", en: "Supplication on the Day of Arafah" },
    description: {
      id: "Sebaik-baik doa yang diajarkan Rasulullah SAW pada hari Wukuf di Arafah.",
      en: "The best supplication taught by the Prophet (PBUH) on the Day of Arafah.",
    },
    arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ",
    latin:
      "Laa ilaaha illallaahu wahdahu laa syariika lah, lahul mulku wa lahul hamdu wa huwa 'alaa kulli syai-in qadiir.",
    translation: {
      id: "Tiada tuhan yang berhak disembah selain Allah semata, tiada sekutu bagi-Nya. Milik-Nya kerajaan dan segala puji, dan Dia Maha Kuasa atas segala sesuatu.",
      en: "None has the right to be worshipped except Allah alone, without partner. To Him belongs sovereignty and praise, and He is over all things omnipotent.",
    },
  },
];
