"""Français et anglais. Le français est la langue du code : chaque texte français sert de clé.

- `t("Texte {x}", x=...)` rend le texte dans la langue de la requête ; sans traduction, le français.
- La langue vient de l'en-tête Accept-Language envoyé par l'application, ou du paramètre `l` de l'adresse
  (liens de partage : le PDF s'ouvre dans la langue de celui qui l'a envoyé, pas celle du navigateur).
- Les erreurs (HTTPException) sont traduites en sortie, dans app/main.py : rien à faire là où on les lève,
  sauf si le message contient une valeur ; on écrit alors `t("… {n} …", n=n)`.

Un test vérifie que chaque texte a sa traduction (tests/test_i18n.py).
"""

from contextvars import ContextVar
from urllib.parse import parse_qs

LANGS = ("fr", "en")
_lang: ContextVar[str] = ContextVar("lang", default="fr")


def lang() -> str:
    return _lang.get()


def set_lang(value: str) -> None:
    _lang.set(value if value in LANGS else "fr")


def t(text: str, **values: object) -> str:
    out = EN.get(text, text) if lang() == "en" else text
    return out.format(**values) if values else out


class LangMiddleware:
    """Pose la langue de la requête. ASGI pur : la valeur suit les routes synchrones et asynchrones."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http":
            wanted = parse_qs(scope.get("query_string", b"").decode("latin-1")).get("l", [""])[0]
            if wanted not in LANGS:
                header = dict(scope["headers"]).get(b"accept-language", b"").decode("latin-1").lower()
                wanted = header[:2]
            set_lang(wanted)
        await self.app(scope, receive, send)


EN: dict[str, str] = {
    # ---------- vocabulaire ----------
    "Gros œuvre": "Structural work",
    "Maçonnerie / enduits": "Masonry / plastering",
    "Étanchéité / toiture": "Waterproofing / roofing",
    "Menuiserie bois": "Wood joinery",
    "Menuiserie alu / vitrerie": "Aluminium joinery / glazing",
    "Ferronnerie / métallerie": "Metalwork",
    "Plomberie / sanitaire": "Plumbing / sanitary",
    "Électricité": "Electrical",
    "Carrelage / revêtements": "Tiling / floor finishes",
    "Peinture": "Painting",
    "Faux plafond / staff": "False ceiling / plaster mouldings",
    "Climatisation / ventilation": "Air conditioning / ventilation",
    "VRD / aménagements extérieurs": "External works",
    "Nettoyage": "Cleaning",
    "Autre": "Other",
    "Mineure": "Minor",
    "Majeure": "Major",
    "Bloquante": "Critical",
    "Ouverte": "Open",
    "Levée déclarée": "Fixed, to check",
    "Levée": "Fixed",
    "Levée refusée": "Fix rejected",
    "Opérations préalables à la réception": "Pre-handover inspection",
    "Réception": "Handover",
    "Levée de réserves": "Check of the fixes",

    # ---------- offres ----------
    "Gratuit": "Free",
    "Pro": "Pro",
    "Équipe": "Team",
    "Entreprise": "Business",
    "Pour essayer sur un vrai chantier": "To try it on a real site",
    "Pour le technicien ou l'ingénieur indépendant": "For the independent technician or engineer",
    "Pour le cabinet ou le bureau d'études": "For the engineering firm or design office",
    "Pour l'entreprise de construction ou le promoteur": "For the construction company or developer",
    "3 rapports": "3 reports",
    "100 Mo de photos, environ 400": "100 MB of photos, about 400",
    "PDF partagé par WhatsApp": "PDF shared on WhatsApp",
    "Fonctionne sans connexion": "Works offline",
    "500 FCFA de crédit IA offerts": "500 FCFA of AI credit included",
    "Rapports illimités": "Unlimited reports",
    "5 Go de photos": "5 GB of photos",
    "Votre logo et vos coordonnées sur le PDF": "Your logo and details on the PDF",
    "Envoi des défauts à chaque artisan": "Defects sent to each contractor",
    "500 FCFA de crédit IA chaque mois": "500 FCFA of AI credit every month",
    "Tout ce qu'il y a dans Pro": "Everything in Pro",
    "Jusqu'à 5 membres": "Up to 5 members",
    "25 Go de photos partagés": "25 GB of shared photos",
    "L'ingénieur valide chaque correction": "The engineer signs off each fix",
    "2 000 FCFA de crédit IA chaque mois": "2,000 FCFA of AI credit every month",
    "Tout ce qu'il y a dans Équipe": "Everything in Team",
    "Jusqu'à 20 membres": "Up to 20 members",
    "100 Go de photos partagés": "100 GB of shared photos",
    "Prise en main de votre équipe": "Onboarding for your team",
    "5 000 FCFA de crédit IA chaque mois": "5,000 FCFA of AI credit every month",
    "Rapports": "Reports",
    "Photos stockées": "Stored photos",
    "Utilisateurs": "Users",
    "Application web et mobile, sans connexion": "Web and mobile app, offline",
    "Dictée vocale et classement automatique": "Voice dictation and automatic sorting",
    "Rapport PDF partagé par WhatsApp": "PDF report shared on WhatsApp",
    "Rôles et validation par l'ingénieur": "Roles and engineer sign-off",
    "Crédit IA inclus": "AI credit included",
    "Assistance": "Support",
    "Illimités": "Unlimited",
    "100 Mo": "100 MB",
    "5 Go": "5 GB",
    "25 Go": "25 GB",
    "100 Go": "100 GB",
    "500 FCFA à l'inscription": "500 FCFA on sign-up",
    "500 FCFA par mois": "500 FCFA a month",
    "2 000 FCFA par mois": "2,000 FCFA a month",
    "5 000 FCFA par mois": "5,000 FCFA a month",
    "Questions fréquentes": "FAQ",
    "WhatsApp": "WhatsApp",
    "WhatsApp prioritaire": "Priority WhatsApp",
    "Interlocuteur dédié": "Dedicated contact",
    "Limite de l'offre {plan} atteinte : {what}.": "{plan} plan limit reached: {what}.",
    "Passez à l'offre {plan} pour continuer.": "Move to the {plan} plan to continue.",
    "Contactez-nous pour augmenter la limite.": "Contact us to raise the limit.",
    "{n} rapports. Supprimez un ancien rapport ou changez d'offre": "{n} reports. Delete an old report or change plan",
    "{n} Mo de photos": "{n} MB of photos",
    "{n} membre(s)": "{n} member(s)",
    "L'envoi des défauts à chaque artisan": "Sending defects to each contractor",
    "{what} fait partie des offres payantes. Passez à l'offre Pro pour l'utiliser.":
        "{what} is part of the paid plans. Move to the Pro plan to use it.",

    # ---------- compte et accès ----------
    "Session ou lien invalide ou expiré": "Invalid or expired session or link",
    "Connexion requise": "Sign-in required",
    "Compte introuvable ou désactivé": "Account not found or disabled",
    "Ce compte est suspendu. Contactez-nous pour le réactiver.": "This account is suspended. Contact us to reactivate it.",
    "Action réservée au rôle « {role} » ou supérieur": "This action requires the “{role}” role or higher",
    "lecteur": "viewer",
    "technicien": "technician",
    "ingenieur": "engineer",
    "admin": "manager",
    "Un compte existe déjà avec cet identifiant": "An account already exists with this phone number or email",
    "Trop de tentatives sur ce compte. Réessayez dans 15 minutes ou utilisez « Mot de passe oublié ».":
        "Too many attempts on this account. Try again in 15 minutes or use “Forgot password”.",
    "Trop de tentatives. Réessayez dans {wait} minute(s).": "Too many attempts. Try again in {wait} minute(s).",
    "Identifiant ou mot de passe incorrect": "Wrong phone number, email or password",
    "Entrez votre numéro de téléphone ou votre adresse e-mail": "Enter your phone number or email address",
    "Code incorrect ou expiré. Demandez-en un nouveau.": "Wrong or expired code. Ask for a new one.",
    "Adresse e-mail invalide": "Invalid email address",
    "Entrez un numéro de téléphone ou une adresse e-mail": "Enter a phone number or an email address",
    "Certaines informations sont incomplètes ou invalides": "Some information is missing or invalid",
    "{n} caractères minimum": "At least {n} characters",
    "Image illisible": "The image can't be read",
    "Aucun logo": "No logo",
    "Membre introuvable": "Member not found",
    "Vous ne pouvez pas désactiver votre propre compte": "You can't disable your own account",
    "Recharge non autorisée": "Top-up not allowed",
    "Compte introuvable": "Account not found",
    "Cabinet introuvable": "Workspace not found",
    "Reserva : votre code est {code}. Il est valable {minutes} minutes. Ne le communiquez à personne.":
        "Reserva: your code is {code}. It is valid for {minutes} minutes. Don't share it with anyone.",
    "Votre code Reserva": "Your Reserva code",

    # ---------- chantiers et défauts ----------
    "Chantier introuvable": "Report not found",
    "Réserve introuvable": "Defect not found",
    "Lot inconnu : {lot}": "Unknown trade: {lot}",
    "Transition interdite : {old} -> {new}": "Status change not allowed: {old} -> {new}",
    "Seul un ingénieur peut valider ou refuser une levée": "Only an engineer can approve or reject a fix",
    "Une réserve ne change pas de chantier": "A defect can't move to another report",
    "Une photo « après » est obligatoire pour lever une réserve": "An “after” photo is required to close a defect",
    "Type de média inconnu : {kind}": "Unknown media type: {kind}",
    "L'identifiant du média doit être un UUID": "The media identifier must be a UUID",
    "Fichier trop lourd (25 Mo max)": "File too large (25 MB max)",
    "Média introuvable": "Media not found",
    "Entreprise introuvable": "Contractor not found",
    "envoyé": "sent",
    "simulé": "simulated",
    "Pas de numéro de téléphone": "No phone number",
    "Route inconnue": "Unknown route",

    # ---------- assistance IA ----------
    "Crédit IA épuisé : proposition par les règles du métier (gratuite).": "AI credit used up: suggestion made with the free built-in rules.",
    "Crédit IA épuisé : rechargez pour utiliser la dictée, ou saisissez le texte.": "AI credit used up: top up to use dictation, or type the text.",
    "Crédit IA épuisé : décrivez le défaut en quelques mots.": "AI credit used up: describe the defect in a few words.",
    "Ce défaut n'a pas encore de photo sur le serveur": "This defect has no photo on the server yet",
    "La transcription vocale demande l'IA en ligne.": "Voice transcription needs the online AI.",
    "La lecture des photos demande l'IA en ligne avec un modèle de vision.": "Reading photos needs the online AI with a vision model.",
    "Aucun modèle de vision configuré (RESERVA_AI_VISION_MODEL).": "No vision model configured (RESERVA_AI_VISION_MODEL).",
    "Note de l'ingénieur :": "Engineer's note:",
    "Transcription indisponible : {error}": "Transcription unavailable: {error}",
    "Lecture de la photo indisponible : {error}": "Photo reading unavailable: {error}",
    "Reprendre l'ouvrage ({lot}) sur la zone concernée": "Redo the work ({lot}) on the affected area",
    "Isoler les conducteurs sans délai, puis reprendre le raccordement dans une boîte de dérivation":
        "Insulate the conductors immediately, then redo the connection inside a junction box",
    "Fixer ou compléter le garde-corps conformément aux règles de sécurité": "Fix or complete the guardrail in line with safety rules",
    "Rechercher l'origine de la fuite, reprendre le raccord ou le joint, puis contrôler l'étanchéité":
        "Find the source of the leak, redo the fitting or seal, then check it is watertight",
    "Rechercher et traiter l'origine de l'infiltration, puis reprendre les finitions":
        "Find and treat the source of the water ingress, then redo the finishes",
    "Déposer et remplacer le carreau, puis refaire les joints": "Remove and replace the tile, then regrout",
    "Ouvrir et traiter la fissure, reboucher, puis reprendre l'enduit et la peinture":
        "Open and treat the crack, fill it, then redo the render and paint",
    "Remplacer le vitrage": "Replace the glazing",
    "Régler les paumelles, la quincaillerie et la serrure jusqu'à une fermeture correcte":
        "Adjust the hinges, hardware and lock until it closes properly",
    "Poser ou remplacer la quincaillerie": "Fit or replace the hardware",
    "Contrôler l'alimentation et remplacer l'appareil défectueux": "Check the supply and replace the faulty unit",
    "Poser l'appareillage manquant ou défectueux et vérifier le circuit": "Fit the missing or faulty accessory and check the circuit",
    "Déboucher l'évacuation et contrôler sa pente": "Unblock the drain and check its slope",
    "Régler ou remplacer le mécanisme de chasse d'eau": "Adjust or replace the flush mechanism",
    "Régler, refixer ou remplacer la robinetterie": "Adjust, refix or replace the taps",
    "Poncer les coulures et reprendre la peinture sur l'ensemble du pan concerné": "Sand down the runs and repaint the whole panel",
    "Gratter, préparer le support, puis reprendre la peinture": "Scrape, prepare the surface, then repaint",
    "Gratter, préparer le support, puis reprendre la finition": "Scrape, prepare the surface, then redo the finish",
    "Nettoyer, ou reprendre la finition si la tache persiste": "Clean, or redo the finish if the stain remains",
    "Refaire les joints sur la zone concernée": "Redo the joints on the affected area",
    "Poser ou refixer les plinthes": "Fit or refix the skirting",
    "Reprendre le faux plafond sur la zone": "Redo the false ceiling in this area",
    "Brosser, traiter contre la corrosion et repeindre": "Brush down, treat against corrosion and repaint",
    "Évacuer les gravats et nettoyer la zone": "Remove the rubble and clean the area",
    "Fournir et poser l'élément manquant": "Supply and fit the missing item",
    "Réparer ou remplacer l'élément endommagé": "Repair or replace the damaged item",
    "Reprendre la pose pour obtenir un ouvrage d'aplomb et aligné": "Refit it so that it is plumb and aligned",
    "Refixer solidement l'élément": "Refix the item firmly",

    # ---------- rapport PDF ----------
    "Rapport de finition": "Punch-list report",
    "Réserves à lever — {company}": "Defects to fix — {company}",
    "La génération du PDF n'est pas disponible sur ce poste : les bibliothèques GTK manquent. "
    "Sous Windows, relancez lancer-local.cmd -InstallerPdf.":
        "PDF generation isn't available on this computer: the GTK libraries are missing. "
        "On Windows, run lancer-local.cmd -InstallerPdf again.",
    "N° d'inscription :": "Registration no.:",
    "Tél.": "Tel.",
    "Chantier :": "Site:",
    "Maître d'ouvrage :": "Client:",
    "Édité le {date} — {n} réserve(s)": "Issued on {date} — {n} defect(s)",
    "Synthèse": "Summary",
    "{n} réserve(s)": "{n} defect(s)",
    "N°": "No.",
    "À faire :": "To do:",
    "À lever avant le": "Fix by",
    "Avant": "Before",
    "Après": "After",
    "Rapport réalisé avec Reserva.": "Report made with Reserva.",
    "Le maître d'œuvre / l'ingénieur": "Project manager / engineer",
    "L'entreprise": "Contractor",
    "Le maître d'ouvrage": "Client",

    # ---------- message aux artisans ----------
    "*{project}* — réserves à lever": "*{project}* — defects to fix",
    "Entreprise : {company} ({lot})": "Contractor: {company} ({lot})",
    "{n} réserve(s) ouverte(s) :": "{n} open defect(s):",
    "… et {n} autre(s), voir le rapport.": "… and {n} more, see the report.",
    "Rapport PDF avec photos : {url}": "PDF report with photos: {url}",
    "{project}: {n} reserve(s) a lever. Detail: {url}": "{project}: {n} defect(s) to fix. Details: {url}",

    # ---------- paiements ----------
    "1 mois": "1 month",
    "1 an": "1 year",
    "Ce code promo n'est pas valable": "This promo code is not valid",
    "Choisissez une offre payante": "Choose a paid plan",
    "Période inconnue : mois ou an": "Unknown period: month or year",
    "Recharge de crédit IA": "AI credit top-up",
    "Offre {plan}, {period}": "{plan} plan, {period}",
    "La demande de paiement n'a pas abouti. Réessayez.": "The payment request didn't go through. Try again.",
    "Paiement non validé à temps.": "Payment not confirmed in time.",
    "Paiement simulé (aucun débit réel)": "Simulated payment (nothing charged)",
    "Paiement simulé (aucun débit)": "Simulated payment (nothing charged)",
    "Paiement en ligne non configuré": "Online payment not configured",
    "Le paiement en ligne n'est pas encore disponible. Contactez-nous pour activer votre offre.":
        "Online payment isn't available yet. Contact us to activate your plan.",
    "Paiement refusé : {reason}": "Payment refused: {reason}",
    "Indiquez le numéro Mobile Money et l'opérateur": "Enter the Mobile Money number and the operator",
    "Liste des opérateurs indisponible : {reason}": "Operator list unavailable: {reason}",
    "Paiement introuvable": "Payment not found",
    "Corps illisible": "Unreadable body",
    "Numéro de téléphone manquant.": "Phone number missing.",
    "Numéro de téléphone inexploitable : {phone}": "Phone number can't be used: {phone}",
    "Ce paiement est déjà réglé": "This payment is already settled",
    "Ce code existe déjà": "This code already exists",
    "Offre inconnue : {plan}": "Unknown plan: {plan}",
    "Code introuvable": "Code not found",
    "Tranché à la main par {who}": "Settled by hand by {who}",
    "L'essai gratuit a déjà été utilisé": "The free trial has already been used",
    "Recharge minimale : {minimum} FCFA": "Minimum top-up: {minimum} FCFA",
    " : ": ": ",
    "À vérifier : montant annoncé {amount} FCFA au lieu de {expected}": "To check: amount reported {amount} FCFA instead of {expected}",
}
