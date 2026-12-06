import type { Lang } from "./i18n";

export type Localized = Record<Lang, string>;

/** Interactive demos shown next to an experience entry or one of its projects. */
export type Demo = "pos" | "transfer" | "crm";

/** A project inside a role: rendered as a step of a small sub-timeline, bullets always visible. */
export type ExperienceProject = {
  id: string;
  name: Localized;
  bullets: Localized[];
  demo?: Demo;
};

export type Experience = {
  id: string;
  /** "MM/YYYY" or "YYYY" */
  start: string;
  /** null = ongoing */
  end: string | null;
  role: Localized;
  org: Localized;
  /** One or two sentences. */
  description: Localized;
  /** For roles without sub-projects: bullets and demo sit on the entry itself. */
  bullets?: Localized[];
  demo?: Demo;
  projects?: ExperienceProject[];
  tech?: string[];
};

/** A skill name; use Localized only when it actually differs between languages. */
export type Skill = string | Localized;

export type SkillGroup = {
  id: "java" | "front" | "ai" | "tools";
  label: Localized;
  items: Skill[];
};

export const skillGroups: SkillGroup[] = [
  {
    id: "java",
    label: { tr: "Java · Backend", en: "Java · Backend" },
    items: [
      "Java 8 · 11 · 21",
      "Spring Boot",
      "Spring Data JPA",
      "Hibernate / HQL",
      { tr: "Mikroservisler", en: "Microservices" },
      "API Gateway",
      "Eureka Discovery",
      "Feign Client",
      "RabbitMQ",
      "Redis",
      "Elasticsearch",
      "WebSocket",
      "GraphQL",
      "Swagger",
      "Scheduler",
      { tr: "Batch işleme", en: "Batch processing" },
      "JSch",
      "JUnit5",
      "Mockito",
    ],
  },
  {
    id: "front",
    label: { tr: "Frontend", en: "Frontend" },
    items: [
      "React",
      "Next.js",
      "Astro",
      "Vite",
      "React Native",
      "TypeScript",
      "Node.js",
      "Express.js",
      "BFF",
      "Tailwind CSS",
      "Framer Motion",
      "Three.js",
      "Socket.IO",
      { tr: "UI/UX tasarımı", en: "UI/UX design" },
    ],
  },
  {
    id: "ai",
    label: { tr: "AI", en: "AI" },
    items: [
      "Agentic coding",
      "Agent orchestration",
      "LLM API integration",
      "Prompt engineering",
      "Context engineering",
      "Custom agent skills",
      "AI-assisted documentation",
    ],
  },
  {
    id: "tools",
    label: { tr: "Veri & Araçlar", en: "Data & Tools" },
    items: ["PostgreSQL", "MySQL", "H2", "MongoDB", "Supabase", "ELK / Kibana", "Solr", "Docker", "Jenkins", "Git", "GitLab", "Bitbucket", "Jira", "Nexus"],
  },
];

export const skillName = (skill: Skill, lang: Lang) => (typeof skill === "string" ? skill : skill[lang]);

/** Shown as a single line in the hero, not in the experience timeline. */
export const education = {
  degree: { tr: "Bilgisayar Mühendisliği (Lisans)", en: "B.Sc. Computer Engineering" },
  school: { tr: "Trakya Üniversitesi", en: "Trakya University" },
  period: "2018–2022",
};

/** Volunteer work, shown under the education line in the hero. */
export const volunteering = [
  {
    id: "camp",
    role: { tr: "Gönüllü Kamp Lideri", en: "Volunteer Camp Leader" },
    org: { tr: "Gençlik ve Spor Bakanlığı", en: "Ministry of Youth and Sports" },
    period: null as string | null,
  },
  {
    id: "teacher",
    role: { tr: "Gönüllü Yazılım Eğitmeni", en: "Volunteer Software Instructor" },
    org: null as Localized | null,
    period: "2023–2024" as string | null,
  },
];

/** Newest first. Wording comes from the CV (~/Desktop/resume), condensed for the page. */
export const experiences: Experience[] = [
  {
    id: "finastech",
    start: "01/2023",
    end: null,
    role: { tr: "Software Developer", en: "Software Developer" },
    org: { tr: "Finastech Technology", en: "Finastech Technology" },
    description: {
      tr: "Ödeme sistemleri ve fintech alanında Java ve Spring Boot ile mikroservisler; React, Next.js, Node.js (BFF) ve React Native ile arayüzler geliştiriyorum.",
      en: "I build microservices with Java and Spring Boot, and interfaces with React, Next.js, a Node.js BFF and React Native, for payment systems and fintech.",
    },
    projects: [
      {
        id: "vpos",
        demo: "pos",
        name: { tr: "Sanal POS · Merchant Panel & Backoffice", en: "Virtual POS · Merchant Panel & Backoffice" },
        bullets: [
          {
            tr: "Ödeme akışları: direct payment link, ortak ödeme sayfası, API ile ödeme, kart okuma, 3D/Non-3D yönlendirme, taksit ve stok kontrolü",
            en: "Payment flows: direct payment links, a common payment page, API payments, card reading, 3D/Non-3D routing, installments and stock checks",
          },
          {
            tr: "POS ve provider tanımlama, komisyon, MCC ve yasaklı merchant yönetimi",
            en: "POS and provider setup, commissions, MCC and banned-merchant management",
          },
          {
            tr: "Oturum güvenliği, rol/yetki ve şifre yönetimi, işlem onayı ve kanal yönetimi",
            en: "Session security, roles, permissions and passwords, transaction approval and channel management",
          },
          {
            tr: "BKM üzerinden İKS ve fesih sorgulama entegrasyonları; SMS/OTP/e-posta bildirimleri ve raporlama servisleri",
            en: "BKM merchant registry (İKS) and termination lookups; SMS/OTP/email notifications and reporting services",
          },
          {
            tr: "Üye işyeri başvuru ekranları ve backoffice başvuru havuzu: belge kontrolü, onay-red süreçleri",
            en: "Merchant application screens and the backoffice application pool: document checks and approve/reject flows",
          },
          {
            tr: "Satış işlemleri sorgulama ekranı ve bu ekrandan başlatılan iptal ve iade akışları",
            en: "A sales transaction search screen, with cancel and refund flows started from it",
          },
          {
            tr: "Başarılı, başarısız, iptal ve iade işlemleri özetleyen dashboard; hakediş/alacaklarım ekranları ve POS link oluşturma/güncelleme",
            en: "A dashboard summarizing successful, failed, cancelled and refunded transactions; settlement/receivables screens and POS link creation and editing",
          },
        ],
      },
      {
        id: "transfer",
        demo: "transfer",
        name: { tr: "Dijital Para Transferi · 35+ mikroservis", en: "Digital Money Transfer · 35+ microservices" },
        bullets: [
          {
            tr: "Bireysel, tüzel, walk-in müşteri ve temsilci kullanıcı yönetimi; müşteri arama ve güncelleme",
            en: "Individual, corporate and walk-in customer and agent management, with customer search and update",
          },
          {
            tr: "Ön ödemeli kart mutabakatı ve EFT sorgulama/raporlama; EFT raporlarında hacme göre batch işleme veya native SQL",
            en: "Prepaid card reconciliation and EFT search/reporting; EFT reports run as batch jobs or native SQL depending on volume",
          },
          {
            tr: "IBAN'a (yurt içi/yurt dışı) ve cüzdana transfer akışları; cüzdan mobil uygulaması (React Native)",
            en: "Transfers to IBAN (domestic and international) and to wallets, plus the wallet mobile app (React Native)",
          },
          {
            tr: "Açık Bankacılık ve Ödeme İste (Request to Pay): QR okuma ve ayrıştırma; HHS verilerini API üzerinden çeken scheduler",
            en: "Open Banking and Request to Pay: built QR code reading and parsing, and wrote a scheduler that pulls account service provider (HHS) data through the API",
          },
        ],
      },
      {
        id: "other",
        name: { tr: "Diğer projeler · fintech dışı", en: "Other projects · non-fintech" },
        bullets: [
          {
            tr: "Hadigo (yolcu paylaşımlı ulaşım uygulaması): yaklaşık 3-4 ay backend geliştirme",
            en: "Hadigo (a ride-sharing app): about 3–4 months of backend work",
          },
          {
            tr: "Karbon kredisi alım-satım platformu (Haziran 2026'dan beri): Next.js, Spring Boot, Supabase ve Docker; Claude Code ile yapay zekâ destekli geliştirme",
            en: "Carbon credit trading platform (since June 2026): Next.js, Spring Boot, Supabase and Docker, built AI-assisted with Claude Code",
          },
        ],
      },
    ],
    tech: ["Java", "Spring Boot", "Microservices", "RabbitMQ", "Redis", "PostgreSQL", "Node.js BFF", "React", "Next.js", "React Native", "Docker", "Jenkins"],
  },
  {
    id: "sugar",
    start: "09/2022",
    end: "12/2022",
    role: { tr: "Java Developer", en: "Java Developer" },
    org: { tr: "Sugar Technology", en: "Sugar Technology" },
    description: {
      tr: "Spring Boot ve PostgreSQL ile sıfırdan, mikroservis mimarisinde bir CRM uygulaması geliştirdim.",
      en: "Built a CRM application from scratch on a microservice architecture with Spring Boot and PostgreSQL.",
    },
    bullets: [
      { tr: "API Gateway üzerinden yönlendirme, Eureka Discovery ile servis keşfi", en: "Routing through an API Gateway, service discovery with Eureka" },
      { tr: "Feign Client ile servisler arası iletişim", en: "Inter-service communication with Feign Client" },
      { tr: "Çağrı merkezi: gelen aramada arayanın bağış, yardım ve talep geçmişi servislerden toplanıp WebSocket ile temsilci ekranına düşüyor", en: "Call center: on an incoming call, the caller's donation, aid and ticket history is gathered from the services and pushed to the agent's screen over WebSocket" },
      { tr: "Kurumun web sitelerinin içerikleri (makale, kategori, duyuru, iş ilanı) panel üzerinden yönetiliyor", en: "The organization's websites (articles, categories, announcements, job postings) are managed from the panel" },
      { tr: "Kod yönetimi GitLab üzerinden", en: "Code managed on GitLab" },
    ],
    demo: "crm",
    tech: ["Java", "Spring Boot", "PostgreSQL", "Microservices", "API Gateway", "Eureka Discovery", "Feign Client", "GitLab"],
  },
  {
    id: "exedra",
    start: "07/2022",
    end: "08/2022",
    role: { tr: "Stajyer", en: "Intern" },
    org: { tr: "Exedra HRTech StajOkulu", en: "Exedra HRTech StajOkulu" },
    description: {
      tr: "Yazılım, tasarım, siber güvenlik ve veri bilimi alanlarındaki profesyonellerin eğitimlerine katıldım; Java ve React ile basit projeler geliştirdim.",
      en: "Took part in training by professionals in software, design, cybersecurity and data science, and built small projects with Java and React.",
    },
    tech: ["Java", "React"],
  },
];

/* ------------------------------------------------------------------ Projects */

export type ProjectCategory = "ecommerce" | "3d" | "tracking" | "planner" | "portfolio" | "game";

/** Tab order on the page; each tab shows every project in its category side by side. */
export const projectCategories: { id: ProjectCategory; label: Localized }[] = [
  { id: "ecommerce", label: { tr: "E-ticaret", en: "E-commerce" } },
  { id: "3d", label: { tr: "3D Tasarım", en: "3D Design" } },
  { id: "tracking", label: { tr: "Takip Uygulaması", en: "Tracking App" } },
  { id: "planner", label: { tr: "Planlayıcı", en: "Planner" } },
  { id: "portfolio", label: { tr: "Portfolyo", en: "Portfolio" } },
  { id: "game", label: { tr: "Mobil Oyun", en: "Mobile Game" } },
];

export type Project = {
  id: string;
  name: Localized;
  category: ProjectCategory;
  /** Live site (source code is intentionally not linked). */
  url?: string;
  description: Localized;
  tech: string[];
};

/** Draft copy: descriptions and tech get filled in per project step. */
export const projects: Project[] = [
  {
    id: "erhan-silver",
    name: { tr: "Erhan Silver", en: "Erhan Silver" },
    category: "ecommerce",
    url: "https://erhansilver.com",
    description: {
      tr: "Gümüş takı ve saat satan, admin panelli ve online ödeme entegrasyonlu e-ticaret sitesi.",
      en: "An e-commerce site for a silver jewelry and watch store, with an admin panel and online payments.",
    },
    tech: ["React", "TypeScript", "Vite", "Tailwind CSS", "Supabase", "PayTR", "Netlify"],
  },
  {
    id: "butik-karaca",
    name: { tr: "Butik Karaca", en: "Butik Karaca" },
    category: "ecommerce",
    url: "https://butikkaraca.netlify.app",
    description: {
      tr: "Bir giyim butiği için admin panelli e-ticaret sitesi.",
      en: "An e-commerce site with an admin panel for a clothing boutique.",
    },
    tech: ["React", "TypeScript", "Vite", "Tailwind CSS", "Supabase", "Netlify"],
  },
  {
    id: "dolap-imalat",
    name: { tr: "Dolap İmalat", en: "Dolap İmalat" },
    category: "3d",
    url: "https://dolapimalat.com",
    description: {
      tr: "Mobilya atölyesi için 3D konfigüratör: gardırop, kitaplık, büfe ve mutfak; ölçü, renk, iç düzen ve aydınlatma seçilir, fiyat ve kesim listesi anında çıkar.",
      en: "A 3D configurator for a furniture workshop: wardrobes, bookcases, sideboards and kitchens. Pick size, finish, interior and lighting; price and cut list update live.",
    },
    tech: ["React", "TypeScript", "Vite", "Three.js", "React Three Fiber", "Tailwind CSS", "Supabase", "Netlify"],
  },
  {
    id: "sandalye-tasarla",
    name: { tr: "Sandalye Tasarla", en: "Sandalye Tasarla" },
    category: "3d",
    url: "https://sandalyetasarla.netlify.app",
    description: {
      tr: "Kişiye özel sandalye üretimi için 3D tasarım aracı: sırt, ayak, oturak, ahşap ve döşeme seçilir, ölçüler ayarlanır; adede göre kademeli fiyat anında hesaplanır, tasarım bağlantıyla paylaşılır.",
      en: "A 3D design tool for made-to-order chairs. Pick the back, legs, seat, wood and upholstery and set the dimensions. Tiered volume pricing updates live, and every design can be shared as a link.",
    },
    tech: ["React", "Vite", "Three.js", "React Three Fiber", "Zustand", "Netlify"],
  },
  {
    id: "camofis",
    name: { tr: "Camofis", en: "Camofis" },
    category: "3d",
    url: "https://camofis.netlify.app",
    description: {
      tr: "Cam sistemleri firması için kurumsal site ve 3D tasarlayıcı: giyotin cam, açılır tavanlı pergola ve kış bahçesi. Ölçü, profil, cam ve aydınlatma seçilir, camlar ve tavan modelin üstünde açılıp kapanır; tasarım özeti WhatsApp'a veya teklif formuna aktarılır.",
      en: "A company site and 3D designer for a glass-systems firm: guillotine glass, retractable-roof pergolas and winter gardens. Pick size, frame, glass and lighting, open the glass and roof right on the model, then send the design summary to WhatsApp or the quote form.",
    },
    tech: ["Astro", "TypeScript", "Three.js", "Tailwind CSS", "Netlify"],
  },
  {
    id: "student-tracking",
    name: { tr: "Öğretmen · Öğrenci · Veli Takip", en: "Teacher · Student · Parent Tracking" },
    category: "tracking",
    description: {
      tr: "Öğretmen, öğrenci ve veliyi buluşturan, tek kod tabanından çıkan web ve mobil takip uygulaması. Öğretmen yoklama ve gelişim kaydı girer, veli çocuğunu telefondan bildirimlerle takip eder; yöneticiler kurumlarını İstanbul ilçe haritası üzerinden izler. Çok kiracılı yapı, kurum hiyerarşisi ve rol bazlı erişim satır düzeyinde güvenlikle korunur.",
      en: "A web and mobile tracking app for teachers, students and parents, built from one codebase. Teachers log attendance and progress, parents follow their child on the phone with push notifications, and admins watch their units on an Istanbul district map. Multi-tenancy, the org hierarchy and role-based access are enforced with row-level security.",
    },
    tech: ["Expo", "React Native", "TypeScript", "Expo Router", "Supabase (self-hosted)", "PostgreSQL RLS", "Firebase (FCM)", "Push notifications", "GlitchTip", "Caddy", "Docker"],
  },
  {
    id: "agenda",
    name: { tr: "Agenda", en: "Agenda" },
    category: "planner",
    description: {
      tr: "Kendim için geliştirdiğim not, planlama ve görev uygulaması. Panolar ve klasörlerde zengin metinli notlar, birbirine bağlanabilen notlar ve sürüm geçmişi; görevler, takvim, haftalık plan panosu, şablonlar ve ⌘K komut paleti. Masaüstünde uygulama gibi, telefonda da aynı rahatlıkla çalışıyor; veriler cihazlar arasında anında eşitleniyor.",
      en: "The notes, planning and to-do app I built for myself. Rich-text notes in boards and folders, notes you can link to each other, and version history; to-dos, a calendar, a weekly plan board, templates and a ⌘K command palette. It feels like a native app on the desktop, works just as well on the phone, and syncs across devices instantly.",
    },
    tech: ["Next.js", "React", "TypeScript", "Supabase", "Tiptap", "Tailwind CSS"],
  },
  {
    id: "portfolio",
    name: { tr: "Portfolyo", en: "Portfolio" },
    category: "portfolio",
    url: "https://erenhuseyin.com",
    description: {
      tr: "Şu an baktığın site: Blueprint tasarım dili, TR/EN desteği ve etkileşimli demolar.",
      en: "The site you're looking at: a blueprint design language, TR/EN support and interactive demos.",
    },
    tech: ["Next.js", "TypeScript", "Tailwind CSS", "Framer Motion"],
  },
  {
    id: "mobile-game",
    name: { tr: "Kurultai", en: "Kurultai" },
    category: "game",
    description: {
      tr: "iOS ve Android için sıra tabanlı hex strateji oyunu: beylikler, kampanyalar, teknoloji ağacı, diplomasi ve çevrim içi oyun. Kural motoru saf TypeScript olduğu için uygulamada, testlerde, sunucuda ve burada, tarayıcıda aynı kodla çalışıyor. Yandaki harita oynanabilir.",
      en: "A turn-based hex strategy game for iOS and Android: beyliks, campaigns, a tech tree, diplomacy and online play. The rules engine is pure TypeScript, so the same code runs in the app, in tests, on the server and here in your browser. The map next to this is playable.",
    },
    tech: ["Expo", "React Native", "TypeScript", "Skia", "Reanimated", "Supabase", "Jest"],
  },
];
