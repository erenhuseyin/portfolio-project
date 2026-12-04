export type Lang = "tr" | "en";

export const LANGS: Lang[] = ["en", "tr"];

export const dict = {
  tr: {
    topbar: {
      language: "Dil",
      toDark: "Koyu temaya geç",
      toLight: "Açık temaya geç",
    },
    hero: {
      name: "Hüseyin Eren",
      title: "Software Developer",
      intro:
        "Ödeme sistemleri ve fintech alanında 4 yıla yakın deneyimim var. Java ve Spring Boot ile mikroservisler, React, Next.js ve React Native ile arayüzler geliştiriyorum. Şimdi tasarımı ve yapay zekâyı da işimin bir parçası yapıyorum.",
      photoAlt: "Hüseyin Eren'in portresi",
      cv: "CV indir",
    },
    experience: {
      heading: "Deneyimler",
      present: "Şimdi",
    },
    projects: {
      heading: "Projeler",
      visit: "Siteyi aç",
      visualSoon: "Görsel yakında",
    },
    crm: {
      title: "CRM pipeline",
      stages: ["Aday", "Temas", "Teklif", "Kazanç"],
      won: "kazanılan",
      hint: "Bir karta tıklayıp ilerlet",
    },
    notFound: {
      title: "Sayfa bulunamadı",
      body: "Aradığın sayfa yok ya da taşınmış olabilir.",
      home: "Ana sayfaya dön",
    },
    vpos: {
      demo: "etkileşimli demo",
      modePos: "Sanal POS",
      modeTransfer: "Para transferi",
      processing: "İşleniyor…",
      sender: "Gönderen",
      receiver: "Alıcı",
      send: "Gönder",
      sent: "Transfer tamamlandı",
      insufficient: "Yetersiz bakiye",
      reset: "Bakiyeleri sıfırla",
    },
    contact: {
      heading: "İletişim",
      lead: "Bir proje, iş fırsatı ya da sadece bir soru mu var?",
      body: "Formu doldurman yeterli; mesajın doğrudan e-posta kutuma düşer, en kısa sürede dönüş yaparım.",
      newMessage: "Yeni mesaj",
      to: "Kime",
      name: "Ad",
      from: "E-posta",
      message: "Mesaj",
      namePh: "Adın Soyadın",
      emailPh: "sana@ornek.com",
      messagePh: "Merhaba Hüseyin,",
      privacy: "E-postan yalnızca sana dönüş yapmak için kullanılır.",
      send: "Gönder",
      sending: "Gönderiliyor…",
      sentTitle: "Mesajın ulaştı",
      sentBody: "Teşekkürler! En kısa sürede e-postayla dönüş yapacağım.",
      another: "Yeni mesaj yaz",
      errors: {
        invalid: "Lütfen adını, geçerli bir e-posta ve en az 10 karakterlik bir mesaj gir.",
        rate: "Kısa sürede çok fazla mesaj gönderildi. Biraz sonra tekrar dene.",
        server: "Mesaj şu an gönderilemedi. Lütfen biraz sonra tekrar dene.",
      },
    },
    skills: {
      heading: "Teknik Kazanımlar",
    },
  },
  en: {
    topbar: {
      language: "Language",
      toDark: "Switch to dark theme",
      toLight: "Switch to light theme",
    },
    hero: {
      name: "Hüseyin Eren",
      title: "Software Developer",
      intro:
        "I have nearly four years of experience in payment systems and fintech. I build microservices with Java and Spring Boot and interfaces with React, Next.js and React Native, and I'm now making design and AI part of my work.",
      photoAlt: "Portrait of Hüseyin Eren",
      cv: "Download CV",
    },
    experience: {
      heading: "Experience",
      present: "Present",
    },
    projects: {
      heading: "Projects",
      visit: "Open site",
      visualSoon: "Visual coming soon",
    },
    crm: {
      title: "CRM pipeline",
      stages: ["Lead", "Contact", "Offer", "Won"],
      won: "won",
      hint: "Click a card to move it forward",
    },
    notFound: {
      title: "Page not found",
      body: "The page you're looking for doesn't exist or may have moved.",
      home: "Back to home",
    },
    vpos: {
      demo: "interactive demo",
      modePos: "Virtual POS",
      modeTransfer: "Money transfer",
      processing: "Processing…",
      sender: "Sender",
      receiver: "Receiver",
      send: "Send",
      sent: "Transfer complete",
      insufficient: "Insufficient balance",
      reset: "Reset balances",
    },
    contact: {
      heading: "Contact",
      lead: "Have a project, a role or just a question?",
      body: "Fill in the form and your message lands straight in my inbox. I'll get back to you as soon as I can.",
      newMessage: "New message",
      to: "To",
      name: "Name",
      from: "Email",
      message: "Message",
      namePh: "Your name",
      emailPh: "you@example.com",
      messagePh: "Hi Hüseyin,",
      privacy: "Your email is only used to reply to you.",
      send: "Send",
      sending: "Sending…",
      sentTitle: "Message sent",
      sentBody: "Thanks! I'll get back to you by email soon.",
      another: "Write another",
      errors: {
        invalid: "Please enter your name, a valid email and a message of at least 10 characters.",
        rate: "Too many messages in a short time. Please try again later.",
        server: "The message couldn't be sent right now. Please try again later.",
      },
    },
    skills: {
      heading: "Technical Skills",
    },
  },
} satisfies Record<Lang, unknown>;

export type Dict = (typeof dict)["tr"];
