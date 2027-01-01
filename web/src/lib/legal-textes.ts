import type { Lang } from "./i18n";
import { BRAND, LEGAL } from "./site";

const blank = (value: string, what: string) => value || `[${what} à compléter]`;

type Section = [title: string, paragraphs: string[]];

/** Conditions d'utilisation. Modèle de départ : à faire relire par un juriste avant la mise en ligne. */
const TERMS_FR: Section[] = [
  ["Objet", [
    `${BRAND} est un service en ligne qui aide à établir des rapports de finition de chantier : relevé des défauts avec photos, mise en page d'un rapport PDF, suivi des corrections. Il est édité par ${blank(LEGAL.company, "raison sociale")}, ${blank(LEGAL.address, "adresse")}.`,
    "Créer un compte vaut acceptation des présentes conditions.",
  ]],
  ["Compte", [
    "Le compte est créé avec un nom, un numéro de téléphone ou une adresse e-mail, et un mot de passe. Vous êtes responsable de la confidentialité de votre mot de passe et de l'usage fait de votre compte.",
    "Dans un espace d'équipe, le responsable de l'espace ajoute et retire les membres et choisit leur rôle.",
  ]],
  ["Offres et paiement", [
    "L'offre gratuite est limitée en nombre de rapports et en espace de stockage. Les offres payantes, leurs prix et leurs limites sont ceux affichés sur le site au moment du paiement.",
    "Le paiement se fait par Mobile Money, pour un mois ou un an. Il n'y a pas de prélèvement automatique : à l'échéance, sans nouveau paiement, le compte repasse à l'offre gratuite. Aucune donnée n'est supprimée à cette occasion ; seules les limites de l'offre gratuite s'appliquent aux nouveaux ajouts.",
    "L'assistance par intelligence artificielle est facturée à l'usage sur un crédit prépayé, dont le détail de consommation est consultable dans le compte.",
    "[Politique de remboursement à définir.]",
  ]],
  ["Vos contenus", [
    "Les rapports, photos et notes que vous enregistrez vous appartiennent. Vous nous autorisez seulement à les stocker et à les traiter pour vous fournir le service.",
    "Vous garantissez avoir le droit d'enregistrer ces contenus, notamment les photos prises chez vos clients et les coordonnées des artisans.",
    "Le lien de partage d'un rapport permet à toute personne qui le détient de consulter ce rapport pendant 30 jours. Ne le transmettez qu'aux personnes concernées.",
  ]],
  ["Votre responsabilité professionnelle", [
    `${BRAND} est un outil d'aide. Le classement proposé automatiquement (corps de métier, lieu, gravité, travail à faire) peut être erroné : il vous appartient de le vérifier avant d'envoyer un rapport.`,
    "Vous restez seul responsable du contenu des rapports que vous émettez, de leur exactitude et de leurs conséquences contractuelles.",
  ]],
  ["Usage interdit", [
    "Il est interdit d'utiliser le service pour enregistrer des contenus illicites, de tenter d'accéder aux données d'autres utilisateurs, ou de perturber son fonctionnement. Un compte peut être suspendu en cas de manquement.",
  ]],
  ["Disponibilité", [
    "Nous faisons notre possible pour que le service soit disponible, sans pouvoir le garantir en permanence. L'application permet de continuer à travailler sans connexion ; les données sont envoyées au retour du réseau.",
  ]],
  ["Fin du service et modifications", [
    "Vous pouvez cesser d'utiliser le service à tout moment et demander la suppression de votre compte. Ces conditions peuvent évoluer ; les utilisateurs sont informés des changements importants.",
    "Droit applicable et tribunaux compétents : [à compléter].",
  ]],
];

/** Politique de confidentialité. Décrit ce que l'application fait réellement des données. */
const PRIVACY_FR: Section[] = [
  ["Qui est responsable de vos données", [
    `${blank(LEGAL.company, "Raison sociale")}, ${blank(LEGAL.address, "adresse")}. Contact : ${blank(LEGAL.email, "adresse e-mail de contact")}.`,
  ]],
  ["Les données que nous enregistrons", [
    "Votre compte : nom, numéro de téléphone ou adresse e-mail, mot de passe (enregistré sous forme chiffrée irréversible, jamais en clair).",
    "Vos rapports : noms de chantiers et de clients, descriptions des défauts, lieux, photos, statuts de correction, ainsi que les noms et numéros des artisans que vous ajoutez.",
    "Vos paiements : montant, date, opérateur et numéro Mobile Money utilisé. Nous ne recevons ni ne conservons aucun code secret de paiement.",
    "Votre consommation : espace de stockage utilisé, nombre de rapports, appels à l'assistance par intelligence artificielle et leur coût.",
    "Votre logo et vos coordonnées professionnelles, si vous les renseignez.",
  ]],
  ["À quoi elles servent", [
    "À fournir le service : enregistrer vos rapports, produire les PDF, synchroniser vos appareils, gérer votre abonnement et votre crédit, vous prévenir d'une échéance, et protéger votre compte contre les accès frauduleux.",
    "Nous ne vendons pas vos données et ne les utilisons pas à des fins publicitaires.",
  ]],
  ["Qui d'autre y a accès", [
    "Le prestataire de paiement Mobile Money reçoit le numéro et le montant, pour exécuter le paiement.",
    "Lorsque l'assistance par intelligence artificielle est activée, le texte de vos notes est transmis à un fournisseur de modèles pour être classé. Vos photos ne lui sont pas transmises.",
    "La dictée vocale utilise la reconnaissance vocale de votre téléphone ou de votre navigateur, fournie par son éditeur.",
    "L'hébergeur du service stocke les données pour notre compte.",
    "Toute personne à qui vous transmettez le lien de partage d'un rapport peut consulter ce rapport pendant 30 jours.",
  ]],
  ["Où elles sont conservées et combien de temps", [
    "Sur votre appareil, pour vous permettre de travailler sans connexion, et sur nos serveurs. [Pays d'hébergement à compléter.]",
    "Vos données sont conservées tant que votre compte existe. Supprimer un rapport ou un défaut supprime aussi ses photos. Des sauvegardes sont conservées [durée à compléter].",
  ]],
  ["Vos droits", [
    `Vous pouvez consulter et corriger vos informations dans l'application, et demander l'accès à vos données, leur rectification ou la suppression de votre compte en écrivant à ${blank(LEGAL.email, "adresse e-mail de contact")}.`,
    "Ces droits s'exercent dans le cadre de la législation applicable en matière de protection des données personnelles.",
  ]],
];

/** Version anglaise : même contenu, paragraphe par paragraphe. En cas de modification, changer les deux. */
const TERMS_EN: Section[] = [
  ["Purpose", [
    `${BRAND} is an online service that helps prepare punch-list reports for building sites: recording defects with photos, producing a PDF report, tracking fixes. It is published by ${LEGAL.company || "[company name to complete]"}, ${LEGAL.address.replace("Cameroun", "Cameroon") || "[address to complete]"}.`,
    "By creating an account, you accept these terms.",
  ]],
  ["Account", [
    "An account is created with a name, a phone number or email address, and a password. You are responsible for keeping your password confidential and for how your account is used.",
    "In a team workspace, the workspace manager adds and removes members and chooses their role.",
  ]],
  ["Plans and payment", [
    "The free plan is limited in number of reports and storage space. Paid plans, their prices and their limits are those shown on the site at the time of payment.",
    "Payment is made by Mobile Money, for one month or one year. There is no automatic debit: when the period ends without a new payment, the account goes back to the free plan. No data is deleted when this happens; the limits of the free plan simply apply to new additions.",
    "AI assistance is billed by usage against a prepaid credit, and the details of that usage can be viewed in the account.",
    "[Refund policy to be defined.]",
  ]],
  ["Your content", [
    "The reports, photos and notes you save belong to you. You only authorise us to store and process them in order to provide the service.",
    "You confirm that you have the right to save this content, in particular photos taken at your clients' premises and contractors' contact details.",
    "A report's share link lets anyone who has it view that report for 30 days. Send it only to the people concerned.",
  ]],
  ["Your professional responsibility", [
    `${BRAND} is an aid. The sorting suggested automatically (trade, location, severity, work to do) may be wrong: it is up to you to check it before sending a report.`,
    "You alone remain responsible for the content of the reports you issue, their accuracy and their contractual consequences.",
  ]],
  ["Prohibited use", [
    "You may not use the service to store unlawful content, attempt to access other users' data, or disrupt its operation. An account may be suspended for a breach.",
  ]],
  ["Availability", [
    "We do our best to keep the service available, but cannot guarantee it at all times. The app lets you keep working without a connection; data is sent when the network returns.",
  ]],
  ["End of service and changes", [
    "You may stop using the service at any time and ask for your account to be deleted. These terms may change; users are informed of significant changes.",
    "Governing law and competent courts: [to complete].",
  ]],
];

const PRIVACY_EN: Section[] = [
  ["Who is responsible for your data", [
    `${LEGAL.company || "[Company name to complete]"}, ${LEGAL.address.replace("Cameroun", "Cameroon") || "[address to complete]"}. Contact: ${LEGAL.email || "[contact email to complete]"}.`,
  ]],
  ["The data we store", [
    "Your account: name, phone number or email address, password (stored in an irreversible encrypted form, never in plain text).",
    "Your reports: names of sites and clients, descriptions of defects, locations, photos, fix statuses, and the names and numbers of the contractors you add.",
    "Your payments: amount, date, operator and Mobile Money number used. We never receive or keep any secret payment code.",
    "Your usage: storage space used, number of reports, calls to AI assistance and their cost.",
    "Your logo and professional contact details, if you provide them.",
  ]],
  ["What it is used for", [
    "To provide the service: save your reports, produce the PDFs, synchronise your devices, manage your subscription and credit, warn you before a period ends, and protect your account against fraudulent access.",
    "We do not sell your data and do not use it for advertising.",
  ]],
  ["Who else has access to it", [
    "The Mobile Money payment provider receives the number and the amount, in order to carry out the payment.",
    "When AI assistance is active, the text of your notes is sent to a model provider to be sorted. Your photos are not sent to it.",
    "Voice dictation uses the speech recognition of your phone or browser, supplied by its publisher.",
    "The service's hosting provider stores the data on our behalf.",
    "Anyone to whom you send a report's share link can view that report for 30 days.",
  ]],
  ["Where it is kept and for how long", [
    "On your device, so that you can work without a connection, and on our servers. [Hosting country to complete.]",
    "Your data is kept for as long as your account exists. Deleting a report or a defect also deletes its photos. Backups are kept for [period to complete].",
  ]],
  ["Your rights", [
    `You can view and correct your information in the app, and ask for access to your data, its correction or the deletion of your account by writing to ${LEGAL.email || "[contact email to complete]"}.`,
    "These rights are exercised under the applicable personal data protection law.",
  ]],
];

export const TERMS: Record<Lang, Section[]> = { fr: TERMS_FR, en: TERMS_EN };
export const PRIVACY: Record<Lang, Section[]> = { fr: PRIVACY_FR, en: PRIVACY_EN };
