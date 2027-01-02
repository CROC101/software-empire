import { pic, face, jump } from './selling.mjs'

// Local copy for this demo. Triplets are Thai, English, and Indonesian.
export const topics = {
  'freelance-tips': 'เริ่มงานฟรีแลนซ์|Freelancing|Panduan freelance',
  'design': 'กราฟิกและดีไซน์|Graphic design|Desain grafis',
  'marketing': 'การตลาด|Marketing|Pemasaran',
  'development': 'การพัฒนาเว็บไซต์|Web development|Pengembangan web',
  'writing-translation': 'งานเขียนและแปล|Writing & translation|Penulisan & terjemahan',
  'photo-video': 'ภาพถ่ายและวิดีโอ|Photo & video|Foto & video',
  'ai': 'AI สำหรับธุรกิจ|AI for business|AI untuk bisnis',
  'business': 'พัฒนาธุรกิจ|Business growth|Pengembangan bisnis',
  'learning': 'การเรียนรู้|Learning|Belajar',
  'repair-maintenance': 'ซ่อมและบำรุงรักษา|Repair & maintenance|Perbaikan',
  'interior-renovation': 'ตกแต่งภายใน|Interiors|Interior',
  'lifestyle': 'ไลฟ์สไตล์|Lifestyle|Gaya hidup',
  'travel': 'ท่องเที่ยว|Travel|Perjalanan',
  'careers': 'เส้นทางอาชีพ|Careers|Karier',
  'hiring-guide': 'คู่มือจ้างงาน|Hiring guides|Panduan merekrut',
  'future-of-work': 'อนาคตของงาน|Future of work|Masa depan kerja',
  'news': 'ข่าวสาร|Updates|Kabar terbaru'
}

// Each piece starts with a concrete question, a worked example, and a field exercise.
export const features = [
  ['first-offer',2,'freelance-tips news marketing',
    'งานแรกของคุณเริ่มจากข้อเสนอเดียว|Your first freelance offer|Mulai dengan satu penawaran',
    'คนที่เพิ่งเปิดร้านเสื้อผ้าจะรู้ได้อย่างไรว่าคุณช่วยเขาได้ ลองเขียนชื่อบริการให้คนอ่านนึกภาพวันส่งงานออก|How will a new shop owner know what you can do? Write your offer around the moment they open the delivery.|Bagaimana pemilik toko baru memahami jasamu? Gambarkan apa yang akan dibuka klien saat pesanan selesai.',
    'ช่างภาพอาจเสนอภาพสินค้า 8 รูป บนพื้นขาวและในแสงธรรมชาติ ส่งเป็น JPG ภายใน 5 วันนับจากได้รับสินค้า พร้อมปรับสีหนึ่งครั้ง|A photographer offers eight product shots on white and in daylight. Delivery is a set of JPEGs five days after the samples arrive, with one colour pass included.|Seorang fotografer menawarkan delapan foto produk dengan latar putih dan cahaya alami. File JPEG dikirim lima hari setelah sampel tiba, termasuk satu revisi warna.',
    'ลงภาพตัวอย่างทั้งสองแบบ แล้วเขียนรายการของที่ต้องได้รับก่อนเริ่มงาน|Show a sample of both setups. List exactly what you need before starting the clock.|Tampilkan contoh kedua gaya. Catat apa saja yang perlu diterima sebelum waktu pengerjaan dimulai.'],
  ['show-how-you-think',1,'design marketing freelance-tips',
    'จัดพอร์ตให้ลูกค้าเห็นวิธีคิด|Let clients see how you think|Tunjukkan proses di balik portofolio',
    'ภาพสวยทำให้คนหยุดดู แต่ลูกค้าต้องรู้ด้วยว่าคุณตัดสินใจเรื่องไหนบ้าง เล่าโจทย์สั้น ๆ ไว้ใต้ภาพแรก|A striking cover earns a second look. The caption should explain a decision you made under a real constraint.|Sampul menarik membuat orang berhenti. Jelaskan satu keputusan yang kamu ambil saat menghadapi keterbatasan proyek.',
    'ในงานออกแบบขวดน้ำผลไม้ ลองวางแบบร่างข้างภาพสินค้าจริง แล้วเล่าว่าฉลากแคบทำให้ต้องย้ายชื่อรสชาติขึ้นด้านบนอย่างไร|Pair a juice bottle sketch with a shelf photo. Explain why the narrow label pushed the flavour name up above the illustration.|Sandingkan sketsa botol jus dengan foto di rak. Jelaskan kenapa label yang sempit membuat nama rasa ditempatkan di atas ilustrasi.',
    'เลือกงานหนึ่งชิ้น เติมโจทย์ บทบาทของคุณ และสิ่งที่เปลี่ยนหลังลองต้นแบบ|Pick one piece. Add the brief, your role and what changed after the first prototype.|Pilih satu karya. Tambahkan tujuan, peranmu, dan perubahan setelah prototipe pertama.'],
  ['freelance-consulting',6,'business development hiring-guide',
    'ออกแบบชั่วโมงให้คำปรึกษา|Design a useful consulting hour|Rancang sesi konsultasi satu jam',
    'ก่อนนัดคุยให้ถามว่าหลังจบชั่วโมงนี้ลูกค้าอยากตัดสินใจเรื่องอะไร คำตอบจะช่วยกำหนดเอกสารที่ต้องขอ|Ask which decision your client needs to make after the call. That answer determines which materials to request.|Tanyakan keputusan apa yang perlu dibuat klien seusai panggilan. Jawabannya menentukan bahan yang harus disiapkan.',
    'ร้านค้าออนไลน์อยากลดขั้นตอนสั่งซื้อ ส่งภาพหน้าจอมาให้ดูก่อนคุย ใช้ 15 นาทีแรกเดินตามลูกค้า 30 นาทีลองทางเลือก และ 15 นาทีสรุป|For a checkout review, collect screenshots first. Spend 15 minutes following the shopper, 30 testing alternatives and 15 agreeing on a change.|Untuk meninjau checkout, minta tangkapan layar dulu. Gunakan 15 menit mengikuti alur pembeli, 30 menit mencoba alternatif, dan 15 menit mengambil keputusan.',
    'ส่งบันทึกหนึ่งหน้าที่มีข้อสรุป ผู้รับผิดชอบ และวิธีวัดผล|Send a one-page note with the decision, its owner and one way to measure the outcome.|Kirim catatan satu halaman berisi keputusan, penanggung jawab, dan cara mengukur hasil.'],
  ['how-to-find-freelance-work',8,'photo-video travel marketing',
    'หาโปรเจกต์ใหม่จากงานที่เคยทำ|Find the next brief in your last project|Cari proyek baru dari karya lama',
    'เปิดพอร์ตแล้วมองหาภาพที่ตอบความต้องการได้หลายแบบ ภาพเดียวอาจเล่าเรื่องให้ลูกค้าต่างกลุ่มกันได้|Look for one piece that solves more than one problem. A single shoot can tell a different story to two audiences.|Cari satu karya yang menjawab beberapa kebutuhan. Satu pemotretan dapat bercerita kepada dua jenis klien.',
    'ช่างภาพงานแต่งอาจเลือกภาพบรรยากาศโรงแรมที่ได้รับอนุญาตมาเล่าเรื่องสถานที่ ส่งตัวอย่างแสงเช้าและแสงเย็นให้ทีมสถานที่ดู|A wedding photographer with permission to share venue shots can show a hotel team how the same terrace looks at sunrise and dusk.|Dengan izin pemilik, fotografer pernikahan bisa memperlihatkan kepada tim hotel suasana teras yang sama saat pagi dan senja.',
    'แยกอัลบั้มตามคนดู แล้วเขียนคำแนะนำตัวสำหรับแต่ละกลุ่มให้จบในสองบรรทัด|Edit one album per audience. Write two lines explaining why each selection matters to that reader.|Buat satu album untuk tiap audiens dan tulis dua baris tentang alasan karya itu relevan.'],
  ['freelancing-skills',7,'ai learning future-of-work',
    'ฝึกทักษะ AI ด้วยชุดงานเล็ก ๆ|Practise AI skills on a small dataset|Latih keterampilan AI lewat data kecil',
    'เริ่มจากงานที่ตรวจคำตอบเองได้ เช่น จัดกลุ่มคำถามของลูกค้าเป็นเรื่องราคา เวลา และการจัดส่ง|Start with a task you can check yourself, such as grouping enquiries into price, timing and shipping.|Mulai dengan tugas yang bisa kamu periksa sendiri, seperti memilah pertanyaan harga, waktu, dan pengiriman.',
    'แต่งข้อความตัวอย่าง 20 ข้อ ใส่ข้อที่ถามสองเรื่องพร้อมกันด้วย จัดหมวดไว้ล่วงหน้าแล้วเทียบกับผลของเครื่องมือทีละข้อ|Write 20 fictional messages. Include a few that ask two things at once. Label them yourself before comparing the tool’s output line by line.|Tulis 20 pesan fiktif, termasuk beberapa yang menanyakan dua hal sekaligus. Beri label sendiri lalu bandingkan hasil alat baris demi baris.',
    'จดข้อผิดพลาด ตั้งกฎส่งต่อคำถามกำกวมให้คนตรวจ แล้วลองซ้ำกับข้อความชุดใหม่|Record mistakes, route ambiguous cases to a person, then repeat with new examples.|Catat kesalahan, serahkan kasus ambigu kepada manusia, lalu ulangi dengan contoh baru.'],
  ['freelance-resume',0,'careers writing-translation',
    'เรซูเม่สำหรับคนที่ทำงานเป็นโปรเจกต์|A résumé built around projects|CV untuk pekerja berbasis proyek',
    'เมื่องานหลายชิ้นเกิดพร้อมกัน การจัดตามประเภทผลงานช่วยให้คนอ่านเทียบประสบการณ์กับโจทย์ที่เปิดรับได้เร็ว|When contracts overlap, grouping projects by output lets readers connect experience to an open role quickly.|Saat proyek berjalan bersamaan, kelompokkan karya berdasarkan hasil agar pembaca mudah menilai kecocokanmu.',
    'นักแต่งเพลงแบ่งงานเป็นภาพยนตร์ สื่อโฆษณา และเสียงประกอบเกม ใต้ชื่องานให้ระบุปี ความยาว และส่วนที่รับผิดชอบ|A composer groups credits into film, commercials and games. Each line includes the year, duration and the part they scored.|Komposer mengelompokkan karya film, iklan, dan gim. Setiap baris memuat tahun, durasi, dan bagian musik yang dibuat.',
    'เพิ่มลิงก์ไปยังช่วงที่อยากให้ฟัง แล้วลองเปิดจากอุปกรณ์อีกเครื่อง|Link to the exact passage you want heard and test it on a second device.|Tautkan langsung ke bagian yang ingin didengar dan coba dari perangkat lain.'],
  ['side-hustles',4,'lifestyle design learning',
    'ทดลองงานเสริมในสองเย็น|A two-evening side project|Proyek sampingan dalam dua malam',
    'ถ้าคุณมีเวลาว่างแค่สองเย็น ให้เลือกงานที่ส่งมอบได้โดยไม่ต้องรอคำตอบระหว่างทางหลายรอบ|With two evenings free, choose a deliverable you can finish without waiting for several rounds of feedback.|Jika hanya punya dua malam, pilih hasil kerja yang bisa selesai tanpa menunggu banyak putaran masukan.',
    'เย็นแรก วาดสติกเกอร์จากตัวละครที่ออกแบบเองสามท่า เย็นถัดมา ส่งออกไฟล์พื้นใสและลองวางบนฉากมืดกับฉากสว่าง|On night one, draw three poses of an original character. On night two, export transparent stickers and test them on light and dark backgrounds.|Malam pertama, gambar tiga pose karakter buatanmu. Malam kedua, ekspor stiker transparan dan uji di latar terang serta gelap.',
    'จับเวลาทุกขั้น รวมเวลาแก้ไขและจัดไฟล์ ก่อนกำหนดจำนวนชิ้นต่อสัปดาห์|Time the edits and packaging as well as creation before offering a weekly quantity.|Hitung juga waktu revisi dan penataan file sebelum menawarkan jumlah karya per minggu.'],
  ['freelancer-interview-questions',3,'hiring-guide interior-renovation',
    'ถามอย่างไรเมื่อเลือกนักออกแบบภายใน|Interviewing an interior designer|Mewawancarai desainer interior',
    'ลองเริ่มบทสนทนาด้วยจุดที่ใช้ชีวิตลำบากที่สุดในห้อง แล้วขอดูตัวอย่างที่เคยแก้ปัญหาคล้ายกัน|Describe the most awkward part of using your room. Ask to see a project that solved a comparable problem.|Ceritakan bagian ruangan yang paling sulit digunakan. Minta contoh proyek yang menyelesaikan masalah serupa.',
    'ถ้าโต๊ะกินข้าวขวางทางเข้าครัว ลองถามว่าจะวัดพื้นที่ตรงไหน ต้องเห็นภาพมุมใด และจะส่งผังให้เลือกกี่แบบ|If a dining table blocks the kitchen, ask what needs measuring, which angles to photograph and how many layouts you will receive.|Jika meja makan menghalangi dapur, tanyakan apa yang perlu diukur, sudut yang perlu difoto, dan jumlah opsi tata ruang.',
    'ใช้โจทย์เดียวกันกับทุกคน จดวิธีคิด สิ่งที่รวมในราคา และจำนวนรอบแก้ไข|Use the same brief for everyone. Note their reasoning, inclusions and revision policy.|Gunakan brief yang sama untuk semua. Catat alasan, cakupan harga, dan kebijakan revisi.'],
  ['gig-economy-jobs',5,'future-of-work photo-video',
    'เลือกงานสั้นให้เข้ากับปฏิทิน|Fit short gigs into your calendar|Atur proyek singkat dalam kalender',
    'เวลาของงานวิดีโอไม่ได้จบตอนตัดต่อเสร็จ ลองแยกเวลารับไฟล์ รอความเห็น และส่งงานออกจากกัน|An edit takes more than cutting time. Separate file transfer, feedback and delivery windows when planning a job.|Penyuntingan memerlukan waktu di luar proses memotong video. Pisahkan waktu transfer, masukan, dan pengiriman.',
    'คลิปสั้นที่ใช้เวลาตัดสองชั่วโมงอาจกินเวลาสามวัน ถ้าทีมต้องดูเวอร์ชันแรกข้ามคืนและขอไฟล์แนวนอนเพิ่มในวันถัดมา|A two-hour cut can span three days if the team reviews overnight and asks for a landscape version the next day.|Edit dua jam dapat memakan tiga hari jika tim meninjau semalaman dan meminta versi mendatar pada hari berikutnya.',
    'ใส่วันรับความเห็นและขนาดวิดีโอที่ต้องส่งไว้ในข้อเสนอ|Put the feedback deadline and export formats in the proposal.|Tuliskan tenggat masukan dan format ekspor dalam penawaran.'],

  ['side-hustles-for-stay-at-home-moms',1,'lifestyle writing-translation',
    'งานเสริมช่วงลูกหลับ|A side project around childcare|Kerja sampingan di sela mengasuh anak',
    'แบ่งงานให้หยุดได้ทุกครึ่งชั่วโมง ใช้รายการตรวจสั้น ๆ เพื่อรู้ว่าจะกลับมาเริ่มตรงไหน|Split the work at natural stopping points. A short checklist makes it easier to pick up again after a break.|Bagi pekerjaan menjadi bagian pendek. Daftar periksa membantumu kembali bekerja setelah jeda.',
    'งานเขียนคำอธิบายสินค้าห้าชิ้นอาจแบ่งเป็นรวบรวมข้อมูล ร่างทีละชิ้น และตรวจความถูกต้องพร้อมกันรอบสุดท้าย|For five product descriptions, collect facts together, draft each description separately and reserve a final block for checking.|Untuk lima deskripsi produk, kumpulkan fakta sekaligus, tulis tiap deskripsi terpisah, lalu sisihkan waktu memeriksa semuanya.',
    'ตกลงช่วงเวลาที่สะดวกตอบข้อความก่อนเริ่มงาน|Agree on a realistic window for answering messages.|Sepakati jam membalas pesan sebelum memulai.'],
  ['best-freelance-websites',6,'business development',
    'เลือกพื้นที่ลงผลงานของคุณ|Choose a home for your portfolio|Pilih tempat untuk portofoliomu',
    'ลองใช้แพลตฟอร์มในมุมลูกค้าก่อนสมัคร ค้นหางานแบบที่คุณรับ ดูว่าจะเจอตัวอย่างได้ง่ายแค่ไหน|Try searching for the work you sell as a client would. Count the steps to a useful sample.|Coba cari pekerjaan yang kamu tawarkan dari sudut klien. Hitung langkah menuju contoh yang sesuai.',
    'ถ้ารับทำเว็บไซต์ ให้ลองหาเว็บร้านอาหารบนมือถือ ตรวจว่ามีภาพจริง ลิงก์ตัวอย่าง ขอบเขต และช่องทางสอบถามครบหรือยัง|For restaurant websites, browse on a phone. Check for live examples, project scope and a clear way to ask questions.|Untuk situs restoran, cari lewat ponsel. Periksa contoh aktif, lingkup proyek, dan cara bertanya.',
    'เปรียบเทียบสองช่องทางด้วยผลงานชิ้นเดียวกัน จดคำถามที่ได้รับในหนึ่งสัปดาห์|Use the same project on two platforms and log the questions you receive over one week.|Pasang karya yang sama di dua platform dan catat pertanyaan selama satu minggu.'],
  ['best-freelance-jobs',3,'careers repair-maintenance interior-renovation',
    'ทักษะใกล้ตัวกลายเป็นงานแบบไหนได้บ้าง|Turn everyday skills into services|Ubah keterampilan harian menjadi jasa',
    'เริ่มจากสิ่งที่เพื่อนชอบมาขอให้ช่วย แล้วดูว่ามีส่วนไหนทำซ้ำอย่างเป็นระบบได้บ้าง|Start with something people already ask you to help with. Find the part that follows a repeatable process.|Mulai dari bantuan yang sering diminta teman. Cari langkah yang dapat diulangi secara konsisten.',
    'คนที่ชอบจัดบ้านอาจทำตารางดูแลห้องเช่า แยกงานประจำ รายการแจ้งช่าง และบันทึกภาพก่อนส่งมอบ|Someone who enjoys organising homes could build a rental upkeep calendar with recurring chores, repair requests and handover photos.|Jika suka menata rumah, buat kalender perawatan sewa berisi jadwal rutin, permintaan perbaikan, dan foto serah terima.',
    'ทำตัวอย่างให้หนึ่งห้อง ลองให้คนอื่นใช้โดยไม่ต้องอธิบายเพิ่ม|Make a sample for one room and see whether someone can use it without help.|Buat contoh satu ruangan lalu minta seseorang mencobanya tanpa arahan.'],
  ['how-to-become-a-freelancer',2,'freelance-tips careers',
    'ซ้อมรับงานก่อนเจอลูกค้าคนแรก|Rehearse your first commission|Latihan sebelum proyek pertama',
    'ตั้งโจทย์สมมติที่มีวันส่งจริง ใช้โอกาสนี้ทดลองทุกขั้นตอนตั้งแต่รับบรีฟจนส่งไฟล์|Invent a brief with a real deadline. Walk it through every stage from discovery to delivery.|Buat brief latihan dengan tenggat nyata. Jalani semua tahap dari pengenalan hingga penyerahan.',
    'ถ่ายภาพแฟชั่นหนึ่งชุด ให้เพื่อนเลือกภาพจากแผ่นรวม ส่งภาพปรับสีตามจำนวนที่คุยไว้ แล้วขอความเห็นเรื่องขั้นตอน|Shoot one outfit. Ask a friend to choose from a contact sheet, deliver the agreed edits and collect feedback on the process.|Foto satu busana. Minta teman memilih dari lembar pratinjau, kirim hasil edit, lalu tanyakan pendapatnya tentang alur kerja.',
    'ระบุว่างานนี้เป็นโปรเจกต์ฝึกฝนเมื่อนำไปลงพอร์ต|Label the project as a practice brief in your portfolio.|Tandai sebagai proyek latihan dalam portofolio.'],
  ['what-is-a-freelancer',0,'freelance-tips careers',
    'หนึ่งวันของฟรีแลนซ์|A day in freelance life|Sehari sebagai pekerja lepas',
    'คนทำงานอิสระดูแลทั้งการผลิตงานและการคุยกับลูกค้า สองส่วนนี้ต้องมีที่ว่างในปฏิทิน|Freelancers handle craft and coordination. Both deserve space on the calendar.|Pekerja lepas menangani produksi dan koordinasi. Keduanya perlu ruang di kalender.',
    'ตอนเช้านักออกแบบเสียงเช็กความยาวคลิปและรับบรีฟ ตอนบ่ายลงเสียง ตอนเย็นเตรียมไฟล์แยกสำหรับทีมตัดต่อ|A sound designer confirms the cut length in the morning, builds effects after lunch and exports separate tracks for the editor before closing.|Desainer suara memastikan durasi pagi hari, membuat efek setelah makan siang, lalu mengekspor trek terpisah untuk editor.',
    'กันเวลาสำหรับตอบคำถามหลังส่งไฟล์ไว้ด้วย|Leave a slot for questions after delivery.|Sisakan waktu untuk pertanyaan setelah penyerahan.'],
  ['what-is-freelancing',4,'freelance-tips design',
    'ฟรีแลนซ์ทำงานร่วมกับลูกค้าอย่างไร|How a freelance project works|Cara kerja proyek freelance',
    'การจ้างเป็นโปรเจกต์เริ่มจากการตกลงว่างานเสร็จเมื่อไร และลูกค้าจะตรวจรับจากอะไร|A project starts by agreeing when the work is finished and what the client will review.|Proyek dimulai dengan kesepakatan kapan pekerjaan selesai dan apa yang akan diperiksa klien.',
    'งานปั้นมาสคอตอาจมีจุดอนุมัติสามครั้ง ตั้งแต่ภาพร่าง โมเดลสีเทา จนถึงภาพเรนเดอร์สีจริง|A mascot might have three sign-offs, starting with a sketch, then a grey model, then a colour render.|Maskot bisa melalui tiga persetujuan, mulai dari sketsa, model abu-abu, lalu render berwarna.',
    'เขียนว่าใครเป็นคนอนุมัติแต่ละช่วง และใช้เวลากี่วัน|Name the reviewer and expected turnaround for each stage.|Tentukan pemeriksa dan waktu tanggapan untuk tiap tahap.'],
  ['what-is-freelancing-work',5,'photo-video hiring-guide',
    'แยกงานชิ้นเดียวกับงานประจำเดือน|One commission or a monthly series?|Satu proyek atau seri bulanan?',
    'งานที่มีรูปแบบซ้ำกันช่วยให้วางแผนเป็นชุดได้ แต่ควรทดลองหนึ่งชิ้นก่อนเพื่อดูว่าต้องใช้เวลาจริงเท่าไร|Repeatable work can be planned in batches. A pilot reveals the actual effort before you commit to a series.|Pekerjaan berulang bisa dibuat dalam kelompok. Uji satu karya dulu untuk mengetahui waktu yang dibutuhkan.',
    'ตัดคลิปแนะนำร้านหนึ่งตอนก่อน ระหว่างทำให้เก็บแม่แบบซับไตเติล ตัวหนังสือเปิด และวิธีตั้งชื่อไฟล์ไว้|Edit one shop tour. Save the caption template, opening title and file naming rules while you work.|Edit satu tur toko. Simpan templat takarir, judul pembuka, dan aturan nama file.',
    'ใช้เวลาจริงจากตอนแรกวางแผนจำนวนตอนต่อเดือน|Use the pilot’s actual hours to plan a monthly volume.|Gunakan durasi pengerjaan pertama untuk merancang jumlah bulanan.'],
  ['freelance-contractor',7,'business hiring-guide ai',
    'เขียนขอบเขตงานที่ทั้งทีมเข้าใจ|A project scope the whole team can read|Lingkup proyek untuk seluruh tim',
    'แยกข้อมูลที่ลูกค้าต้องเตรียม งานที่ต้องทำ และผลลัพธ์ที่จะใช้ตรวจรับออกจากกัน|Separate the client’s inputs, the work to be done and what the team will inspect at handover.|Pisahkan bahan dari klien, pekerjaan yang harus dilakukan, dan hasil yang diperiksa saat serah terima.',
    'ระบบรายงานยอดจองอาจเริ่มจากไฟล์ตัวอย่างหนึ่งไฟล์ จัดกลุ่มตามพื้นที่ แล้วส่งตารางสรุปพร้อมรายการที่หาข้อมูลไม่เจอ|A booking report starts with one sample file. Group rows by region and deliver a summary plus a list of incomplete entries.|Laporan pemesanan dimulai dari satu berkas contoh. Kelompokkan berdasarkan wilayah lalu kirim ringkasan beserta daftar data belum lengkap.',
    'แนบข้อมูลสมมติสามแถวและตัวอย่างผลลัพธ์ที่ถูกต้องให้ทีมลองตรวจ|Attach three fictional records and the expected output for a quick team check.|Lampirkan tiga catatan fiktif dan hasil yang diharapkan untuk pemeriksaan bersama.']
]

export function editorial(row,rows) {
  const {kind,lang,path}=row
  const root=lang==='en'?'':'/'+lang, blog=root+'/blog', slug=path.split('/').at(-1)
  const t=s=>s.split('|')[{th:0,en:1,id:2}[lang]]
  const title=s=>t(topics[s]), cat=s=>blog+'/categories/'+s
  const author=blog+'/author/feemue-editorial', all=blog+'/latest-posts'
  const wrap=s=>`<div class="ed wrap">${s}</div>`
  const crumb=()=>`<a href="${blog}" class="ed-back">← Feemue Blog</a>`
  const name=t('ทีมบรรณาธิการ|Feemue Editorial|Redaksi Feemue')
  const byline=`<a href="${author}" class="ed-by row">${face(2)}${name}</a>`
  const signup=t('สร้างโปรไฟล์|Build your profile|Buat profil')
  const latest=t('บทความล่าสุด|Latest stories|Artikel terbaru')
  const labels=Object.keys(topics).filter(k=>rows.some(r=>r.path===cat(k)))
  const list=features.filter(f=>rows.some(r=>r.path===blog+'/'+f[0]))
  const link=(url,label,style='solid')=>`<a class="pill ${style}" href="${url}">${label} ${jump}</a>`
  const grid=(items,filter=false)=>`<div class="ed-grid">${items.map(([key,i,c,h])=>`<a class="ed-item" href="${blog}/${key}" ${filter?`data-key="${h} ${c} ${c.split(' ').map(title).join(' ')}"`:''}>
    <div class="ed-image">${pic(i)}</div><small>${title(c.split(' ')[0])}</small>
    <h3>${t(h)} ${jump}</h3></a>`).join('')}</div>`
  const sections=t('โจทย์|The brief|Tantangan')+'~'+t('ตัวอย่างวิธีทำ|A worked example|Contoh penerapan')+'~'+t('ลองทำดู|Your turn|Coba sendiri')
  if(kind==='article'){
    const a=list.find(x=>x[0]===slug)
    const tags=a[2].split(' '),idx=list.indexOf(a)
    const more=[...list.slice(idx+1),...list.slice(0,idx)].sort((b,c)=>Number(tags.some(k=>c[2].split(' ').includes(k)))-Number(tags.some(k=>b[2].split(' ').includes(k))))
    return wrap(`${crumb()}<article class="ed-article">
      <div><a class="ed-tag" href="${cat(tags[0])}">${title(tags[0])}</a>
      <h1>${t(a[3])}</h1>${byline}<nav>${sections.split('~').map((s,i)=>`<a href="#part${i}">0${i+1}　${s}</a>`).join('')}</nav></div>
      <div>${pic(a[1])}${sections.split('~').map((s,i)=>`<section id="part${i}"><h2>${s}</h2><p>${t(a[i+4])}</p></section>`).join('')}
      <div class="ed-flex">${tags.map(k=>`<a href="${cat(k)}" class="pill soft">${title(k)}</a>`).join('')}</div></div>
      </article><h2 class="ed-related">${t('อ่านต่อ|Keep reading|Baca juga')}</h2>${grid(more.slice(0,3))}`)
  }
  if(['blog','latest','category','author'].includes(kind)){
    const subset=kind==='category'?list.filter(x=>x[2].split(' ').includes(slug)):list
    const a=subset[0]
    const heading=kind==='blog'?'Feemue Blog':kind==='category'?title(slug):kind==='author'?name:latest
    const intro=t('คู่มือการรับงานและจ้างงานผ่านตัวอย่างโปรเจกต์สั้น ๆ|Short field guides for people who commission and create work.|Panduan praktis untuk klien dan pekerja lepas.')
    const lead=['category','blog'].includes(kind)
    return wrap(`${kind==='blog'?'':crumb()}
    <header class="ed-head">${kind==='author'?face(2):''}<h1>${heading}</h1>
    ${kind==='blog'||kind==='author'?`<p>${intro}</p>`:''}</header>
    ${lead?`<div class="ed-lead"><a href="${blog}/${a[0]}" class="ed-image" aria-label="${t(a[3])}">${pic(a[1])}</a>
    <div><a class="ed-tag" href="${cat(a[2].split(' ')[0])}">${title(a[2].split(' ')[0])}</a>
    <h2><a href="${blog}/${a[0]}">${t(a[3])} ${jump}</a></h2><p>${t(a[4])}</p>${byline}</div></div>`:''}
    <nav class="ed-topics"><a class="pill ${kind==='category'?'soft':'solid'}" href="${all}">${latest}</a>${labels.map(k=>`<a class="pill ${slug===k?'solid':'soft'}" href="${cat(k)}">${title(k)}</a>`).join('')}</nav>
    <div class="ed-tools"><label for="query">${t('ค้นหาบทความ|Search articles|Cari artikel')}</label>
    <input id="query" type="search" placeholder="${t('ชื่อเรื่องหรือหมวดหมู่|Title or topic|Judul atau topik')}">
    <span aria-live="polite"><b id="found">${subset.length}</b> ${t('เรื่อง|stories|artikel')}</span></div>
    ${grid(subset,true)}
    <div class="ed-flex">${link(blog,'Feemue Blog','line')}${kind!=='author'?link(author,name,'line'):''}</div>`)
  }
  if(kind==='about'){
    const steps=[
      ['เลือกจากผลงาน|Start with the work|Mulai dari karya','อยากได้ภาพร้านในแสงเช้าหรือเสียงเปียโนสำหรับหนังสั้น เลือกดูผลงานตามบรรยากาศที่คุณอยากได้|A café at first light or a piano score for a short film? Browse work that matches your idea.|Foto kafe di pagi hari atau musik piano untuk film pendek? Temukan karya sesuai idemu.','/explore'],
      ['คุยเรื่องรายละเอียด|Agree on the details|Sepakati detail','เขียนสิ่งที่ต้องการลงในบรีฟ ระบุจำนวนชิ้น วันส่งงาน และตัวอย่างที่ชอบ|In your brief, include the quantity, deadline and references that caught your eye.|Sertakan jumlah, tenggat, dan referensi yang menarik perhatianmu dalam brief.',blog+'/freelancer-interview-questions'],
      ['ติดตามงาน|Follow progress|Pantau pekerjaan','ดูวันส่งและสถานะของงานแต่ละชิ้น ตั้งแต่เริ่มรับบรีฟถึงส่งมอบไฟล์|Keep the deadline and status of each project in view from brief to delivery.|Lihat tenggat dan status setiap proyek dari awal sampai penyerahan.','/studio/orders']
    ]
    return wrap(`<div class="ed-about"><div><small>${t('เกี่ยวกับ Feemue|About Feemue|Tentang Feemue')}</small>
    <h1>${t('จากไอเดียของคุณ สู่ฝีมือของคนที่ใช่|Find the people behind the work|Temukan orang di balik karya')}</h1>
    <p>${t('พื้นที่ที่คนทำงานอิสระได้เล่าเรื่องผ่านพอร์ต และคนจ้างได้เห็นฝีมือก่อนเริ่มโปรเจกต์|Freelancers share their process through portfolios. Clients see the craft before the project begins.|Freelancer berbagi proses melalui portofolio. Klien melihat keahlian sebelum memulai proyek.')}</p>
    <div class="ed-flex">${link('/explore',t('หาฟรีแลนซ์|Hire talent|Cari talenta'))}${link(root+'/selling',signup,'line')}</div></div>
    <div class="ed-collage">${[2,3,0].map(i=>pic(i)).join('')}</div></div>
    <div class="ed-grid">${steps.map(([n,p,url],i)=>`<a class="ed-step" href="${url}"><small>0${i+1}</small><h2>${t(n)} ${jump}</h2><p>${t(p)}</p></a>`).join('')}</div>`)
  }
  if(kind==='contact'){
    return wrap(`<div class="ed-doc"><div><small>Feemue</small>
      <h1>${t('ติดต่อเรา|Get in touch|Hubungi kami')}</h1>
      <p>${t('ร่างข้อความเพื่อคัดลอกไปใช้ในช่องทางติดต่อของคุณ ตัวอย่างนี้ทำงานในเบราว์เซอร์เท่านั้น|Draft a message to copy into your preferred support channel. This demo stays in your browser.|Susun pesan untuk disalin ke kanal dukunganmu. Demo ini berjalan di peramban saja.')}</p>
      <nav><a href="${root}/about">${t('เกี่ยวกับเรา|About us|Tentang kami')} ${jump}</a><a href="${blog}">Feemue Blog ${jump}</a><a href="${root}/legal-center/privacy-policy">${t('ความเป็นส่วนตัว|Privacy|Privasi')} ${jump}</a></nav></div>
      <form class="ed-compose" id="ed-compose">
      <label>${t('หัวข้อ|Topic|Topik')}<select>${['การจ้างงาน|Hiring|Perekrutan','การลงบริการ|Listing a service|Menawarkan jasa','พอร์ตโฟลิโอ|Portfolio|Portofolio','ข้อเสนอแนะ|Feedback|Masukan'].map(s=>`<option>${t(s)}</option>`).join('')}</select></label>
      <label>${t('รายละเอียด|Your message|Pesanmu')}<textarea rows="6" required maxlength="1200" placeholder="${t('โปรดเว้นข้อมูลส่วนตัว|Leave out personal details|Hindari informasi pribadi')}"></textarea></label>
      <button class="pill solid" type="submit">${t('ดูตัวอย่าง|Preview|Pratinjau')} ${jump}</button>
      <section hidden><output></output><button class="pill line" type="button" data-done="${t('คัดลอกแล้ว|Copied|Tersalin')}" data-select="${t('เลือกข้อความแล้ว|Text selected|Teks dipilih')}">${t('คัดลอกข้อความ|Copy message|Salin pesan')}</button></section>
      </form></div>`)
  }
  return legalPage(slug,root,t,wrap)
}

function legalPage(key,base,t,wrap){
  const docs={
    'terms-of-service':['ข้อกำหนดการใช้บริการ|Terms of Service|Ketentuan Layanan',
      ['บัญชีทดลอง|Demo account|Akun demo','โปรไฟล์และรีวิวเป็นตัวอย่างสำหรับทดลองหน้าเว็บ|The profiles and reviews illustrate sample accounts.|Profil dan ulasan merupakan contoh untuk mencoba situs.'],
      ['การสั่งงาน|Orders|Pesanan','การสร้างใบเสนอราคาและคำสั่งซื้อในเดโมจำลองขั้นตอนการทำงาน ไม่มีการจ้างหรือโอนเงินจริง|Quotes and orders illustrate a workflow. No real booking or transfer takes place.|Penawaran dan pesanan hanya menyimulasikan alur kerja. Tidak ada transaksi nyata.'],
      ['ผลงาน|Portfolio|Portofolio','ใช้ผลงานตัวอย่างที่คุณมีสิทธิ์นำมาแสดงเมื่อลองสร้างโปรไฟล์|When filling your portfolio, choose samples you have permission to display.|Gunakan sampel yang boleh kamu tampilkan dalam portofolio.']],
    'privacy-policy':['นโยบายความเป็นส่วนตัว|Privacy Policy|Kebijakan Privasi',
      ['ข้อมูลที่กรอก|Form data|Data formulir','ลองใช้งานด้วยข้อมูลสมมติ หลีกเลี่ยงข้อมูลส่วนตัวและข้อมูลลูกค้า|Use fictional entries while exploring. Leave out personal and client information.|Gunakan data fiktif saat mencoba. Hindari informasi pribadi dan data klien.'],
      ['ข้อความ|Messages|Pesan','หน้าติดต่อใช้สำหรับร่างและคัดลอกข้อความ ข้อความจะไม่ถูกส่งไปยังฝ่ายบริการลูกค้า|The contact page prepares a draft for copying. It does not deliver messages to support.|Halaman kontak menyiapkan draf untuk disalin tanpa mengirimkannya ke tim dukungan.'],
      ['อุปกรณ์ที่ใช้ร่วมกัน|Shared devices|Perangkat bersama','ล้างข้อมูลเว็บไซต์หลังทดลองบนเครื่องสาธารณะหากไม่ต้องการเก็บข้อมูลตัวอย่าง|Clear this site’s stored data after using a public device to remove any demo entries.|Hapus data situs setelah menggunakan perangkat umum untuk membersihkan contoh tersimpan.']],
    'cookie-policy':['นโยบายคุกกี้|Cookie Policy|Kebijakan Cookie',
      ['การทำงานในเครื่อง|Local preview|Pratinjau lokal','คุณเปิดอ่านบทความตัวอย่างได้โดยไม่ต้องเข้าสู่ระบบ|You can read the demo articles without signing in.|Kamu dapat membaca artikel demo tanpa masuk.'],
      ['ข้อมูลเว็บไซต์|Site storage|Penyimpanan situs','เบราว์เซอร์อาจเก็บการตั้งค่าหรือรายการที่บันทึกไว้ในพื้นที่จัดเก็บของเว็บไซต์|Your browser may retain preferences or saved items in site storage.|Peramban dapat menyimpan preferensi atau favorit di penyimpanan situs.'],
      ['ล้างข้อมูล|Clear data|Hapus data','เลือกเว็บไซต์นี้ในการตั้งค่าความเป็นส่วนตัวของเบราว์เซอร์ เมื่อลบข้อมูลแล้วอาจต้องตั้งค่าใหม่|Select this site in your browser privacy settings. Removing data may reset your choices.|Pilih situs ini pada pengaturan privasi peramban. Menghapus data dapat mereset pilihanmu.']]
  }
  const [title,...details]=docs[key]
  return wrap(`<div class="ed-doc"><div><small>${t('ศูนย์นโยบาย|Legal center|Pusat kebijakan')}</small><h1>${t(title)}</h1>
    <nav>${Object.entries(docs).map(([id,[name]])=>`<a href="${base}/legal-center/${id}" ${id===key?'aria-current="page"':''}>${t(name)}</a>`).join('')}</nav></div>
    <div><p class="ed-note">${t('เอกสารตัวอย่างสำหรับเดโมเท่านั้น อ่านนโยบายฉบับจริงที่เว็บไซต์ผู้ให้บริการ|Template for local preview only. Refer to the service provider for its official policies.|Contoh untuk pratinjau lokal. Lihat kebijakan resmi di situs penyedia layanan.')}</p>
    ${details.map(([h,p],i)=>`<section><h2>0${i+1}　${t(h)}</h2><p>${t(p)}</p></section>`).join('')}
    <a class="ed-back" href="${base}/contact">${t('ติดต่อเรา|Contact|Hubungi kami')} ${jump}</a></div></div>`)
}
