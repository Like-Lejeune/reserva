/**
 * Textes du site vitrine, en français et en anglais.
 * La langue suit le navigateur du visiteur ; le bouton FR | EN la change et le choix est mémorisé.
 * Les prix viennent du serveur (backend/app/plans.py) ; seuls les libellés des offres sont traduits ici.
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
  title: "Reserva, rapports de finition",
  nav: { how: "Comment ça marche", who: "Pour qui", pricing: "Offres", signIn: "Se connecter", start: "Commencer" },
  hero: {
    h1: "Dictez la visite. Le rapport s'écrit.",
    lead: "Une photo, une phrase, même plusieurs défauts d'un trait. Reserva rédige chaque défaut, propose le travail à faire et la date limite, puis vous envoyez le PDF par WhatsApp avant de quitter le chantier.",
    cta: "Créer mon premier rapport",
    note: ["Gratuit, sans carte bancaire.", "Fonctionne sans réseau sur le chantier."],
    sent: "PDF envoyé au client",
    many: "3 défauts en 1 phrase",
  },
  demo: {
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
  promises: [
    ["Sans réseau, rien ne se perd", "Photos et notes restent sur le téléphone et partent quand la connexion revient."],
    ["Le PDF part par WhatsApp", "Le client et les artisans l'ouvrent sans créer de compte."],
    ["Payé par Mobile Money", "Orange Money ou MTN MoMo, en FCFA. Pas de carte bancaire."],
  ],
  steps: {
    title: "Trois gestes, et le rapport est fait",
    items: [
      ["Photographiez le défaut", "Ouvrez le rapport du chantier et prenez la photo. Pas de formulaire à remplir."],
      ["Dites ce qui ne va pas", "Dictez ou tapez, plusieurs défauts d'un coup si vous voulez. Chacun est rédigé et classé : corps de métier, lieu, gravité."],
      ["Envoyez le rapport", "Un PDF propre, avec la synthèse en tête, part par WhatsApp. Vous suivez ensuite ce qui a été corrigé."],
    ],
  },
  ai: {
    title: "L'IA rédige. Vous validez.",
    lead: "Reserva fait le travail d'écriture que personne n'a le temps de faire sur le chantier. Tout reste modifiable, et rien ne part sans vous.",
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
        ["Carreau cassé près de la porte", "avant le 5 janv.", ""],
        ["Prise à côté du frigo hors service", "avant le 28 déc.", ""],
        ["Fil dénudé, chambre 2", "Urgent", "urgent"],
      ],
    },
  },
  after: {
    title: "Après la visite, les corrections se suivent toutes seules",
    items: [
      ["Chaque artisan reçoit sa liste", "Le plombier reçoit ses défauts, l'électricien les siens, par WhatsApp, avec le lien de son PDF."],
      ["La preuve avant et après", "La photo de la correction se range à côté de celle du défaut. L'ingénieur valide, photo à l'appui."],
      ["Les retards se voient", "Un défaut qui dépasse sa date limite est marqué en retard dans le rapport."],
    ],
  },
  who: {
    title: "Pour tous ceux qui livrent un bâtiment",
    items: [
      ["Technicien ou ingénieur indépendant", "Vous faites la visite seul, et le client reçoit son rapport avant que vous ayez quitté le chantier."],
      ["Cabinet et bureau d'études", "Les techniciens relèvent sur plusieurs chantiers, l'ingénieur valide chaque correction."],
      ["Entreprise de construction", "Faites votre propre tour avant la réception, corrigez, et gardez la preuve avant et après."],
      ["Promoteur et maître d'ouvrage", "Suivez ce qui reste à corriger sur chaque logement avec un simple lien, sans rien installer."],
      ["Agence immobilière", "États des lieux d'entrée et de sortie, avec des photos datées que personne ne conteste."],
    ],
  },
  pricing: {
    title: "Des offres simples, en FCFA",
    lead: "Commencez gratuitement, essayez Pro 14 jours sans payer. Prix fixe par espace, pas par utilisateur. À l'année, 2 mois sont offerts.",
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
      ["Que se passe-t-il quand la limite gratuite est atteinte ?", "Rien n'est perdu. Vous pouvez supprimer un ancien rapport pour libérer de la place, ou passer à une offre payante."],
      ["Faut-il une formation ?", "Non. Si vous savez envoyer une photo sur WhatsApp, vous savez faire un rapport."],
    ],
  },
  closing: "Votre prochaine visite peut être la dernière faite au carnet.",
  foot: {
    about: "Rapports de finition assistés pour le bâtiment. Un produit PsikaLab, Yaoundé.",
    whatsapp: "Nous écrire sur WhatsApp",
    info: "Informations",
    terms: "Conditions d'utilisation",
    privacy: "Confidentialité",
  },
  switchTo: "English version",
};

type Texts = typeof fr;

const en: Texts = {
  title: "Reserva, punch-list reports",
  nav: { how: "How it works", who: "Who it's for", pricing: "Pricing", signIn: "Sign in", start: "Get started" },
  hero: {
    h1: "Speak the walkthrough. The report writes itself.",
    lead: "A photo, a sentence, even several defects in one go. Reserva writes up each defect, suggests the fix and a deadline, and you send the PDF on WhatsApp before you leave the site.",
    cta: "Create my first report",
    note: ["Free, no bank card needed.", "Works without signal on site."],
    sent: "PDF sent to the client",
    many: "3 defects from 1 sentence",
  },
  demo: {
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
  promises: [
    ["No signal, nothing lost", "Photos and notes stay on the phone and upload when the connection returns."],
    ["The PDF goes out on WhatsApp", "Clients and contractors open it without creating an account."],
    ["Paid with Mobile Money", "Orange Money or MTN MoMo, in FCFA. No bank card."],
  ],
  steps: {
    title: "Three steps, and the report is done",
    items: [
      ["Photograph the defect", "Open the site's report and take the photo. No form to fill in."],
      ["Say what's wrong", "Speak or type, several defects at once if you like. Each one is written up and sorted: trade, location, severity."],
      ["Send the report", "A clean PDF, summary on top, goes out on WhatsApp. Then you track what has been fixed."],
    ],
  },
  ai: {
    title: "The AI writes. You approve.",
    lead: "Reserva does the writing nobody has time for on site. Everything stays editable, and nothing goes out without you.",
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
        ["Cracked tile by the door", "due 5 Jan", ""],
        ["Socket by the fridge not working", "due 28 Dec", ""],
        ["Bare wire, bedroom 2", "Urgent", "urgent"],
      ],
    },
  },
  after: {
    title: "After the visit, fixes track themselves",
    items: [
      ["Each contractor gets their list", "The plumber gets their defects, the electrician theirs, on WhatsApp, with a link to their PDF."],
      ["Before-and-after proof", "The photo of the fix sits next to the photo of the defect. The engineer signs off with the evidence."],
      ["Delays stand out", "A defect past its deadline is flagged as late in the report."],
    ],
  },
  who: {
    title: "For everyone who hands over a building",
    items: [
      ["Independent technician or engineer", "You do the walkthrough alone, and the client has the report before you've left the site."],
      ["Engineering firm or design office", "Technicians record defects across several sites, the engineer signs off each fix."],
      ["Construction company", "Do your own walkthrough before handover, fix, and keep before-and-after proof."],
      ["Developer or project owner", "Follow what's left to fix in every unit with a simple link, nothing to install."],
      ["Real estate agency", "Move-in and move-out inspections, with dated photos nobody disputes."],
    ],
  },
  pricing: {
    title: "Simple plans, in FCFA",
    lead: "Start free, try Pro for 14 days without paying. One price per workspace, not per user. Pay yearly and get 2 months free.",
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
      ["What happens when I reach the free limit?", "Nothing is lost. You can delete an old report to free up space, or move to a paid plan."],
      ["Do I need training?", "No. If you can send a photo on WhatsApp, you can make a report."],
    ],
  },
  closing: "Your next walkthrough can be the last one done in a notebook.",
  foot: {
    about: "AI-assisted punch-list reports for buildings. A PsikaLab product, Yaoundé.",
    whatsapp: "Message us on WhatsApp",
    info: "Information",
    terms: "Terms of use",
    privacy: "Privacy",
  },
  switchTo: "Version française",
};

export const TEXTS: Record<Lang, Texts> = { fr, en };

/** Les offres en anglais. En français, les libellés viennent tels quels du serveur. */
export const PLAN_EN: Record<string, { label: string; tagline: string; features: string[] }> = {
  gratuit: { label: "Free", tagline: "To try it on a real site", features: ["3 reports", "100 MB of photos, about 400", "PDF shared on WhatsApp", "Works offline", "500 FCFA of AI credit included"] },
  pro: { label: "Pro", tagline: "For the independent technician or engineer", features: ["Unlimited reports", "5 GB of photos", "Your logo and details on the PDF", "Defects sent to each contractor", "500 FCFA of AI credit every month"] },
  equipe: { label: "Team", tagline: "For the engineering firm or design office", features: ["Everything in Pro", "Up to 5 members", "25 GB of shared photos", "The engineer signs off each fix", "2 000 FCFA of AI credit every month"] },
  entreprise: { label: "Business", tagline: "For the construction company or developer", features: ["Everything in Team", "Up to 20 members", "100 GB of shared photos", "Onboarding for your team", "5 000 FCFA of AI credit every month"] },
};
