"""Notes en anglais pour les règles du métier.

Les règles (app/ai.py) raisonnent sur des mots-clés français. Plutôt que de les écrire deux fois, on
traduit les mots utiles de la note anglaise vers ces mots-clés : « the door won't close » devient
« porte ne ferme pas ». Seuls les mots reconnus sont gardés, ce qui évite les faux amis
(« trouble » n'est pas un « trou »). Le texte affiché à l'utilisateur, lui, reste le sien.
"""

import re

# expression anglaise (regex, sans accents, minuscules) -> mots-clés français
_WORDS: list[tuple[str, str]] = [
    # sécurité
    (r"(?:bare|exposed|live) (?:wire|wires|wiring|cable|cables)", "fil denude cable"),
    (r"short[- ]circuit\w*", "court-circuit"), (r"guard ?-?rails?|handrails?|balustrades?|railings?", "garde-corps"),
    (r"danger\w*|unsafe|hazard\w*", "danger"), (r"flood\w*", "inondation"), (r"collaps\w*", "effondre"), (r"risk\w*", "risque"),
    # défauts
    (r"(?:does|do|did|will|can|is)(?:n'?t| not|not)? ?(?:not )?(?:close|shut|closing)(?: properly)?|won'?t (?:close|shut)|can'?t (?:close|shut)|closes badly", "ne ferme pas"),
    (r"(?:does|do|is|are)(?:n'?t| not) (?:work|working|functioning|turn(?:ing)? on|light(?:ing)? up)|not working|out of order|faulty|no power|won'?t (?:work|turn on)|dead", "ne fonctionne pas"),
    (r"(?:does|do)(?:n'?t| not) open|won'?t open|jammed|stuck|sticking|sticks|rubs|rubbing|scrapes", "coince"),
    (r"not (?:fitted|installed|fixed|laid)", "non pose"), (r"not (?:finished|completed)|unfinished|incomplete", "inacheve"),
    (r"leak\w*", "fuite"), (r"drip\w*", "goutte fuite"), (r"crack\w*", "fissure"), (r"chip|chips|chipped", "eclat"),
    (r"broken|smashed|shattered", "casse"), (r"missing|absent|lacking", "manquant"), (r"damaged?|dented", "endommage"),
    (r"scratch\w*", "raye"), (r"paint runs?|runs in the paint|drips? marks?", "coulure peinture"),
    (r"water ingress|seepage|infiltrat\w*|water (?:stains?|marks?|traces?)", "infiltration"),
    (r"stain\w*|marks?|spots on|smudge\w*", "tache"), (r"peel\w*|flak\w*", "ecaille peinture"), (r"blister\w*|bubbl\w*", "cloque peinture"),
    (r"detached|coming off|come off|unstuck|lifting", "decolle"), (r"blocked|clogged|slow drain|drains? slowly|standing water", "bouche evacuation"),
    (r"damp\w*|humid\w*|mould\w*|mold\w*", "humidite"),
    (r"hollow", "sonne creux"), (r"sagg?\w*", "affaisse"), (r"rust\w*|corro\w*", "rouille"), (r"holes?", "trou"),
    (r"crooked|slanted|not (?:level|straight|plumb|aligned)|misaligned|uneven", "de travers"), (r"loose|wobbl\w*|unstable", "instable"),
    (r"dirty", "sale"), (r"rubble|debris", "gravats"), (r"dust\w*", "poussiere"), (r"rubbish|waste", "dechets"), (r"clean(?:ing|ed)?", "nettoyage"),
    (r"(?:to be|needs?|must be|should be) (?:redone|redoing|repaired|fixed|fixing|repainted|replaced|replacing)|defect\w*|poorly|badly", "a reprendre"),
    # plomberie
    (r"taps?|faucets?|mixers?", "robinet"), (r"pipes?|piping", "tuyau"), (r"traps?", "siphon"), (r"toilets?|wc", "wc"), (r"wash ?basins?|basins?", "lavabo"),
    (r"sinks?", "evier"), (r"showers?", "douche"), (r"flush\w*", "chasse"), (r"drains?|drainage", "evacuation"), (r"plumbing", "plomberie"), (r"water heaters?", "chauffe-eau"),
    # électricité
    (r"sockets?|outlets?", "prise"), (r"switch(?:es)?", "interrupteur"), (r"breakers?", "disjoncteur"), (r"wires?|wiring|cables?", "cable"),
    (r"bulbs?", "ampoule"), (r"lights?|lamps?|light fittings?", "luminaire"), (r"(?:distribution|electrical) (?:board|panel)|fuse box", "tableau electri"), (r"electric\w*", "electri"), (r"spotlights?", "spot"),
    # finitions
    (r"tiles?|tiling", "carreau carrelage"), (r"grout\w*|joints?|sealant|seals?|silicone", "joint"), (r"skirting\w*|baseboards?", "plinthe"), (r"screed", "chape"),
    (r"paint\w*", "peinture"), (r"doors?", "porte"), (r"cupboards?|closets?|wardrobes?", "placard"), (r"locks?", "serrure"), (r"handles?|knobs?", "poignee"), (r"hinges?", "charniere"), (r"wood\w*", "bois"),
    (r"windows?", "fenetre"), (r"glass|glazing|panes?", "vitre vitrage"), (r"sliding", "coulissant"), (r"mosquito (?:net|screen)s?", "moustiquaire"), (r"alumini?um", "alu"),
    (r"gates?", "portail"), (r"grilles?|burglar bars?|burglar proofs?", "grille"), (r"weld\w*", "soudure"),
    (r"waterproof\w*", "etancheite"), (r"roof\w*", "toiture"), (r"gutters?", "gouttiere"),
    (r"plaster\w*|render\w*", "enduit"), (r"walls?", "mur"), (r"blocks?|blockwork", "parpaing"), (r"sills?", "appui"), (r"thresholds?", "seuil"),
    (r"columns?|pillars?", "poteau"), (r"beams?", "poutre"), (r"slabs?", "dalle"), (r"concrete", "beton"), (r"rebars?|reinforcement", "ferraillage"), (r"lintels?", "linteau"),
    (r"ceilings?", "plafond"), (r"cornices?|mouldings?", "corniche"),
    (r"air ?-?con\w*|ac units?|a/c", "clim"), (r"ventilation|extractors?|exhaust fans?", "ventilation"),
    (r"paving|pavers?", "pave"), (r"fences?|fencing", "cloture"), (r"septic tanks?", "fosse"), (r"parking|car park", "parking"),
]
_COMPILED = [(re.compile(rf"\b(?:{p})\b"), fr) for p, fr in _WORDS]

ROOMS_EN = ["living room", "sitting room", "lounge", "dining room", "kitchen", "master bedroom", "bedroom", "bathroom", "shower room",
            "toilet", "restroom", "corridor", "hallway", "hall", "balcony", "terrace", "staircase", "stairs", "garage", "laundry", "office",
            "shop", "store room", "store", "roof", "facade", "yard", "courtyard", "basement", "ground floor", "first floor", "second floor",
            "third floor", "entrance"]

FILLERS_EN = r"^(?:(?:uh|um|so|then|okay|ok|well|also|and|next|another thing|there is|there are|there's|i see|i can see|i note|i noted|" \
             r"i noticed|we have|we see|note|please note)\b[\s,:]*)+"
SPLIT_EN = re.compile(r"(?:[.;!?\n]+|,?\s+(?:and also|also|then|another thing|as well as|in addition|plus)\s+)", re.I)
AND_EN = re.compile(r",?\s+and\s+(?=(?:a|an|the|some|one|two|three)\s)", re.I)


def canon(n: str) -> str:
    """Mots-clés français reconnus dans une note anglaise déjà normalisée, dans l'ordre ; vide si aucun."""
    found: list[tuple[int, str]] = []
    taken: list[tuple[int, int]] = []
    for pattern, fr in _COMPILED:
        for m in pattern.finditer(n):
            if any(m.start() < e and s < m.end() for s, e in taken):
                continue
            taken.append(m.span())
            found.append((m.start(), fr))
    return " ".join(fr for _, fr in sorted(found))
