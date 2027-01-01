/**
 * Textes du site vitrine, en français et en anglais.
 * La langue suit le navigateur du visiteur ; le bouton FR | EN la change et le choix est mémorisé.
 * Les prix viennent du serveur (backend/app/plans.py) ; seuls les libellés des offres sont traduits ici.
 * Tous les exemples (défauts, chiffres de la visite) sont signalés comme tels sur la page.
 */
export type Lang = "fr" | "en";

const KEY = "reserva.lang";

export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "fr" || saved === "en") return saved;
  } catch {
    /* stockage indisponible : on suit le navigateur */
  }
  return (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en";
}

export function rememberLang(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    /* sans importance */
  }
  document.documentElement.lang = lang;
}

export interface DemoDefect {
  title: string;
  lot: string;
  place: string;
  sev: string;
  major: boolean;
  due: string;
  action: string;
}

const fr = {
  title: "Reserva, rapports de finition assistés par l'IA",
  nav: { how: "Comment ça marche", business: "Entreprises", pricing: "Offres", signIn: "Se connecter", start: "Commencer" },
  news: { badge: "Nouveau", text: "L'IA lit vos photos et rédige la synthèse du rapport" },
  hero: {
    h1a: "Dictez la visite.",
    h1b: "Reserva rédige le rapport et l'envoie sur WhatsApp avant que vous quittiez le chantier.",
    cta: "Créer mon premier rapport",
    whatsapp: "Nous écrire sur WhatsApp",
    whatsappMessage: "Bonjour, j'aimerais en savoir plus sur Reserva.",
    note: "Gratuit pour commencer, sans carte bancaire.",
  },
  facts: ["Fonctionne sans réseau", "PDF par WhatsApp", "Payé par Mobile Money", "Français et anglais", "Conçu à Yaoundé"],
  how: {
    title: "De la visite au rapport, en quatre temps",
    lead: "Rien à installer, rien à apprendre. Si vous savez envoyer une photo sur WhatsApp, vous savez faire un rapport.",
    items: [
      ["Photographiez", "Ouvrez le rapport du chantier et prenez la photo du défaut. La photo reste sur le téléphone même sans réseau."],
      ["Dictez", "Dites ce qui ne va pas, plusieurs défauts d'un trait si vous voulez. Pas de formulaire."],
      ["L'IA rédige", "Chaque défaut est rédigé et classé : pièce, corps de métier, gravité, travail à faire, date limite."],
      ["Envoyez et suivez", "Le PDF part par WhatsApp. Chaque artisan reçoit sa liste, et vous suivez les corrections photo à l'appui."],
    ],
  },
  message: {
    title: "Chaque artisan reçoit sa liste, sans compte à créer",
    lead: "Le plombier reçoit ses défauts, l'électricien les siens. Un lien ouvre son PDF, avec les photos et les dates limites.",
    from: "Reserva",
    to: "Ets Nkolo Plomberie",
    body: "Bonjour, 3 défauts de plomberie sont à corriger sur le chantier Villa Odza avant le 28 décembre.",
    lines: ["1. Fuite sous l'évier, cuisine", "2. Robinet de douche qui goutte, salle d'eau", "3. Évacuation lente, lavabo"],
    link: "Ouvrir mon PDF",
    time: "14:32",
    example: "Exemple de message",
  },
  funnel: {
    title: "Une visite, et tout est écrit",
    lead: "Ce que devient une visite de finition d'environ 45 minutes avec Reserva.",
    steps: [
      [45, "minutes de visite"],
      [23, "défauts dictés"],
      [23, "défauts rédigés et classés"],
      [5, "artisans prévenus par WhatsApp"],
      [0, "page tapée le soir"],
    ] as [number, string][],
    note: "Exemple d'une visite. Vos chiffres dépendent du chantier.",
  },
  demo: {
    sent: "PDF envoyé au client",
    many: "3 défauts en 1 phrase",
    site: "Villa Odza, Yaoundé",
    report: "Rapport de finition",
    replay: "Rejouer la dictée",
    dictation: "Votre dictée",
    writing: "Reserva rédige les défauts…",
    fixed: "Corrigé",
    due: "avant le",
    todo: "À faire :",
    progress: "1 sur 3 corrigé",
    sentence:
      "Dans la cuisine, fuite sous l'évier. Aussi un carreau cassé près de la porte, et la prise à côté du frigo ne marche pas.",
    defects: [
      { title: "Fuite sous l'évier", lot: "Plomberie", place: "Cuisine", sev: "Majeur", major: true, due: "28 déc.", action: "rechercher l'origine, reprendre le raccord, contrôler l'étanchéité" },
      { title: "Carreau cassé près de la porte", lot: "Carrelage", place: "Cuisine", sev: "Mineur", major: false, due: "5 janv.", action: "remplacer le carreau, puis refaire les joints" },
      { title: "Prise à côté du frigo hors service", lot: "Électricité", place: "Cuisine", sev: "Majeur", major: true, due: "28 déc.", action: "contrôler l'alimentation, remplacer l'appareil" },
    ] as DemoDefect[],
  },
  trades: ["Plomberie", "Électricité", "Carrelage", "Peinture", "Menuiserie", "Étanchéité", "Maçonnerie", "Faux plafond"],
  ai: {
    title: "L'IA rédige. Vous validez.",
    lead: "Tout reste modifiable, et rien ne part sans vous. L'ingénieur relit la synthèse avant de partager le PDF.",
    items: [
      ["Chaque défaut, rédigé proprement", "« fuite sous l'évier aussi un carreau cassé » devient deux défauts clairs, numérotés et classés."],
      ["Le travail à faire et la date limite", "Deux jours pour un fil dénudé, une semaine pour une fuite. Vous changez la date d'un geste."],
      ["Une photo seule suffit", "Pas le temps d'écrire ? L'IA lit la photo et décrit le défaut."],
      ["La synthèse et la réception", "Bilan, points urgents, corps de métier concernés, et une proposition pour la réception. L'ingénieur relit avant d'envoyer."],
    ],
    sheet: {
      title: "Rapport de finition",
      meta: "Villa Odza, Yaoundé. Visite du 21/12/2026",
      summary: "Synthèse",
      p1: "4 défauts relevés, dont 1 urgent en électricité : une prise manquante laisse un fil dénudé dans la chambre 2. Corps de métier concernés : plomberie, carrelage, électricité.",
      p2: "Proposition : différer la réception jusqu'à la mise en sécurité de la chambre 2.",
      rows: [
        ["Fuite sous l'évier", "Corrigé", "ok"],
        ["Joint de douche fissuré", "avant le 5 janv.", ""],
        ["Évacuation lente, lavabo", "avant le 28 déc.", ""],
        ["Fil dénudé, chambre 2", "Urgent", "urgent"],
      ],
    },
  },
  business: {
    title: "Pour les cabinets et les entreprises",
    lead: "Une équipe, plusieurs chantiers, un seul espace. Prix fixe par espace, pas par utilisateur.",
    items: [
      ["Des rôles clairs", "Technicien, ingénieur, lecteur, responsable : chacun voit et fait ce qui le concerne."],
      ["L'ingénieur valide", "Une correction n'est levée qu'après validation, photo avant et après à l'appui."],
      ["Vos couleurs sur le PDF", "Votre logo, vos coordonnées et votre numéro d'agrément en tête de chaque rapport."],
      ["Liens de partage signés", "Le client ouvre son rapport par un lien, sans compte, et personne ne peut deviner celui d'un autre."],
      ["Rien ne se perd sur le terrain", "Tout est gardé sur le téléphone sans réseau, puis envoyé dès que la connexion revient."],
      ["Sauvegarde chaque nuit", "Les rapports et les photos sont sauvegardés automatiquement chaque nuit."],
    ],
    who: "Techniciens et ingénieurs indépendants, bureaux d'études, entreprises de construction, promoteurs, agences immobilières.",
  },
  pricing: {
    title: "Des offres simples, en FCFA",
    lead: "Commencez gratuitement, essayez Pro 14 jours sans payer. À l'année, 2 mois sont offerts.",
    recommended: "Recommandé",
    free: "Sans limite de durée",
    per: (year: string) => `par mois, ou ${year} par an`,
    ctaFree: "Commencer",
    ctaTrial: "Essayer 14 jours",
    ctaContact: "Nous contacter",
    contactMessage: "Bonjour, l'offre Entreprise de Reserva m'intéresse.",
    foot: "Paiement par Orange Money ou MTN MoMo. À l'échéance sans renouvellement, le compte repasse en Gratuit et rien n'est supprimé.",
  },
  trusted: "Ils nous font confiance",
  faq: {
    title: "Questions fréquentes",
    items: [
      ["Est-ce que ça marche sans réseau ?", "Oui. Vous continuez à prendre vos photos et vos notes sur le chantier. Tout est gardé sur le téléphone et envoyé dès que la connexion revient. Seuls le PDF et la synthèse demandent une connexion."],
      ["Et si l'IA se trompe ?", "Tout reste modifiable : la description, le corps de métier, la gravité, la date limite. L'ingénieur relit la synthèse avant de partager le PDF."],
      ["Comment l'IA est-elle facturée ?", "À l'usage, sur un crédit en FCFA, inclus chaque mois dans les offres payantes. Votre consommation est affichée dans votre compte. Sans crédit, l'application continue avec une aide plus simple, gratuite."],
      ["Mes clients doivent-ils installer quelque chose ?", "Non. Le client et les artisans ouvrent le rapport par un lien, sur leur téléphone, sans créer de compte."],
      ["Que se passe-t-il quand la limite gratuite est atteinte ?", "Rien n'est perdu. Vous pouvez supprimer un ancien rapport pour libérer de la place, ou passer à une offre payante."],
      ["Y a-t-il une application Android ?", "Oui, une version de test est disponible. Le site fonctionne aussi sur tous les téléphones et peut s'ajouter à l'écran d'accueil."],
    ],
  },
  closing: { a: "Votre prochaine visite peut être", b: "la dernière faite au carnet." },
  foot: {
    about: "Rapports de finition assistés par l'IA pour le bâtiment. Un produit PsikaLab, Yaoundé.",
    whatsapp: "Nous écrire sur WhatsApp",
    info: "Informations",
    terms: "Conditions d'utilisation",
    privacy: "Confidentialité",
  },
};

type Texts = typeof fr;

const en: Texts = {
  title: "Reserva, AI-assisted punch-list reports",
  nav: { how: "How it works", business: "Teams", pricing: "Pricing", signIn: "Sign in", start: "Get started" },
  news: { badge: "New", text: "The AI reads your photos and writes the report summary" },
  hero: {
    h1a: "Speak the walkthrough.",
    h1b: "Reserva writes the report and sends it on WhatsApp before you leave the site.",
    cta: "Create my first report",
    whatsapp: "Message us on WhatsApp",
    whatsappMessage: "Hello, I'd like to know more about Reserva.",
    note: "Free to start, no bank card needed.",
  },
  facts: ["Works without signal", "PDF on WhatsApp", "Paid with Mobile Money", "French and English", "Made in Yaoundé"],
  how: {
    title: "From walkthrough to report, in four steps",
    lead: "Nothing to install, nothing to learn. If you can send a photo on WhatsApp, you can make a report.",
    items: [
      ["Photograph", "Open the site's report and take a photo of the defect. The photo stays on the phone even without signal."],
      ["Speak", "Say what's wrong, several defects in one go if you like. No form."],
      ["The AI writes", "Each defect is written up and sorted: room, trade, severity, fix and deadline."],
      ["Send and track", "The PDF goes out on WhatsApp. Each contractor gets their list, and you track fixes with photo evidence."],
    ],
  },
  message: {
    title: "Each contractor gets their list, no account needed",
    lead: "The plumber gets their defects, the electrician theirs. A link opens their PDF, with photos and deadlines.",
    from: "Reserva",
    to: "Nkolo Plumbing",
    body: "Hello, 3 plumbing defects need fixing on the Villa Odza site before 28 December.",
    lines: ["1. Leak under the sink, kitchen", "2. Dripping shower tap, shower room", "3. Slow drain, washbasin"],
    link: "Open my PDF",
    time: "14:32",
    example: "Example message",
  },
  funnel: {
    title: "One walkthrough, and it's all written",
    lead: "What a finishing walkthrough of about 45 minutes turns into with Reserva.",
    steps: [
      [45, "minutes on site"],
      [23, "defects spoken"],
      [23, "defects written up and sorted"],
      [5, "contractors notified on WhatsApp"],
      [0, "pages typed in the evening"],
    ],
    note: "Example of a walkthrough. Your numbers depend on the site.",
  },
  demo: {
    sent: "PDF sent to the client",
    many: "3 defects from 1 sentence",
    site: "Villa Odza, Yaoundé",
    report: "Punch-list report",
    replay: "Replay the dictation",
    dictation: "Your dictation",
    writing: "Reserva is writing up the defects…",
    fixed: "Fixed",
    due: "due",
    todo: "To do:",
    progress: "1 of 3 fixed",
    sentence: "In the kitchen, a leak under the sink. Also a cracked tile by the door, and the socket next to the fridge doesn't work.",
    defects: [
      { title: "Leak under the sink", lot: "Plumbing", place: "Kitchen", sev: "Major", major: true, due: "28 Dec", action: "find the source, redo the fitting, check it's watertight" },
      { title: "Cracked tile by the door", lot: "Tiling", place: "Kitchen", sev: "Minor", major: false, due: "5 Jan", action: "replace the tile, then regrout" },
      { title: "Socket by the fridge not working", lot: "Electrical", place: "Kitchen", sev: "Major", major: true, due: "28 Dec", action: "check the supply, replace the socket" },
    ],
  },
  trades: ["Plumbing", "Electrical", "Tiling", "Painting", "Joinery", "Waterproofing", "Masonry", "Ceilings"],
  ai: {
    title: "The AI writes. You approve.",
    lead: "Everything stays editable, and nothing goes out without you. The engineer reviews the summary before sharing the PDF.",
    items: [
      ["Every defect, cleanly written", "“leak under the sink also a cracked tile” becomes two clear defects, numbered and sorted."],
      ["The fix and the deadline", "Two days for a bare wire, a week for a leak. You change the date in one tap."],
      ["A photo alone is enough", "No time to write? The AI reads the photo and describes the defect."],
      ["The summary and the handover", "Overview, urgent items, trades involved, and a recommendation for the handover. The engineer reviews it before sending."],
    ],
    sheet: {
      title: "Punch-list report",
      meta: "Villa Odza, Yaoundé. Visit of 21/12/2026",
      summary: "Summary",
      p1: "4 defects recorded, 1 of them urgent in electrical: a missing socket leaves a bare wire in bedroom 2. Trades involved: plumbing, tiling, electrical.",
      p2: "Recommendation: postpone the handover until bedroom 2 is made safe.",
      rows: [
        ["Leak under the sink", "Fixed", "ok"],
        ["Cracked shower seal", "due 5 Jan", ""],
        ["Slow drain, washbasin", "due 28 Dec", ""],
        ["Bare wire, bedroom 2", "Urgent", "urgent"],
      ],
    },
  },
  business: {
    title: "For firms and construction companies",
    lead: "One team, several sites, one workspace. One price per workspace, not per user.",
    items: [
      ["Clear roles", "Technician, engineer, viewer, manager: everyone sees and does what concerns them."],
      ["The engineer signs off", "A fix is only closed after sign-off, with before-and-after photos."],
      ["Your brand on the PDF", "Your logo, contact details and registration number on every report."],
      ["Signed share links", "The client opens their report from a link, no account, and nobody can guess someone else's."],
      ["Nothing lost in the field", "Everything is kept on the phone without signal, then sent when the connection returns."],
      ["Nightly backups", "Reports and photos are backed up automatically every night."],
    ],
    who: "Independent technicians and engineers, design offices, construction companies, developers, real estate agencies.",
  },
  pricing: {
    title: "Simple plans, in FCFA",
    lead: "Start free, try Pro for 14 days without paying. Pay yearly and get 2 months free.",
    recommended: "Recommended",
    free: "No time limit",
    per: (year: string) => `a month, or ${year} a year`,
    ctaFree: "Get started",
    ctaTrial: "Try 14 days free",
    ctaContact: "Contact us",
    contactMessage: "Hello, I'm interested in Reserva's Business plan.",
    foot: "Pay with Orange Money or MTN MoMo. If you don't renew, the account goes back to Free and nothing is deleted.",
  },
  trusted: "They trust us",
  faq: {
    title: "Frequently asked questions",
    items: [
      ["Does it work without signal?", "Yes. You keep taking photos and notes on site. Everything is kept on the phone and uploaded as soon as the connection returns. Only the PDF and the summary need a connection."],
      ["What if the AI gets it wrong?", "Everything stays editable: the description, the trade, the severity, the deadline. The engineer reviews the summary before sharing the PDF."],
      ["How is the AI billed?", "By usage, from a credit in FCFA, included every month in paid plans. Your usage is shown in your account. With no credit left, the app carries on with simpler, free assistance."],
      ["Do my clients need to install anything?", "No. Clients and contractors open the report from a link on their phone, without creating an account."],
      ["What happens when I reach the free limit?", "Nothing is lost. You can delete an old report to free up space, or move to a paid plan."],
      ["Is there an Android app?", "Yes, a test version is available. The website also works on every phone and can be added to the home screen."],
    ],
  },
  closing: { a: "Your next walkthrough can be", b: "the last one done in a notebook." },
  foot: {
    about: "AI-assisted punch-list reports for buildings. A PsikaLab product, Yaoundé.",
    whatsapp: "Message us on WhatsApp",
    info: "Information",
    terms: "Terms of use",
    privacy: "Privacy",
  },
};

export const TEXTS: Record<Lang, Texts> = { fr, en };

/** Les offres en anglais. En français, les libellés viennent tels quels du serveur. */
export const PLAN_EN: Record<string, { label: string; tagline: string; features: string[] }> = {
  gratuit: { label: "Free", tagline: "To try it on a real site", features: ["3 reports", "100 MB of photos, about 400", "PDF shared on WhatsApp", "Works offline", "500 FCFA of AI credit included"] },
  pro: { label: "Pro", tagline: "For the independent technician or engineer", features: ["Unlimited reports", "5 GB of photos", "Your logo and details on the PDF", "Defects sent to each contractor", "500 FCFA of AI credit every month"] },
  equipe: { label: "Team", tagline: "For the engineering firm or design office", features: ["Everything in Pro", "Up to 5 members", "25 GB of shared photos", "The engineer signs off each fix", "2 000 FCFA of AI credit every month"] },
  entreprise: { label: "Business", tagline: "For the construction company or developer", features: ["Everything in Team", "Up to 20 members", "100 GB of shared photos", "Onboarding for your team", "5 000 FCFA of AI credit every month"] },
};
