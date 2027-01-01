"""Vérifie que l'application mobile est entièrement bilingue. Lancé avant chaque compilation de l'APK.

- chaque texte passé à tr(), trn() ou labels() a sa traduction dans lib/i18n_en.dart ;
- les valeurs entre accolades sont les mêmes dans les deux langues ;
- aucun texte affiché n'est écrit sans passer par tr().

    python3 tool/verifier_langues.py          (depuis le dossier mobile/)
"""

import re
import sys
from pathlib import Path

LIB = Path(__file__).resolve().parent.parent / "lib"
ESCAPES = {"n": "\n"}


def read_string(s: str, i: int) -> tuple[int, str]:
    """s[i] est un guillemet. Rend la position après la chaîne et son texte (les ${…} deviennent \\0)."""
    quote, j, out = s[i], i + 1, ""
    while s[j] != quote:
        if s[j] == "\\":
            out += ESCAPES.get(s[j + 1], s[j + 1])
            j += 2
        elif s.startswith("${", j):
            depth, j = 1, j + 2
            while depth:
                if s[j] in "'\"":
                    j = read_string(s, j)[0]
                    continue
                depth += (s[j] == "{") - (s[j] == "}")
                j += 1
            out += "\0"
        else:
            out += s[j]
            j += 1
    return j + 1, out


def strings(s: str):
    """Chaînes du fichier, hors commentaires ; les chaînes qui se suivent sont réunies."""
    i = 0
    while i < len(s):
        if s.startswith("//", i):
            i = s.index("\n", i)
        elif s[i] == "r" and s[i + 1] in "'\"" and not s[i - 1].isalnum():
            i = s.index(s[i + 1], i + 2) + 1
        elif s[i] in "'\"":
            start = i
            i, text = read_string(s, i)
            while m := re.match(r"\s*(?=['\"])", s[i:]):
                i, more = read_string(s, i + m.end())
                text += more
            yield start, i, text
        else:
            i += 1


def calls(s: str):
    """Étendue de chaque appel à tr(), trn(), labels()."""
    found = list(strings(s))
    for m in re.finditer(r"\b(trn?|labels)\(", s):
        if any(a <= m.start() < b and "\0" not in t for a, b, t in found):
            continue
        k, depth = m.end() - 1, 0
        while True:
            if s[k] in "'\"":
                k = read_string(s, k)[0]
                continue
            depth += (s[k] == "(") - (s[k] == ")")
            k += 1
            if depth == 0:
                break
        yield m.group(1), m.end(), k


def main() -> int:
    english = (LIB / "i18n_en.dart").read_text(encoding="utf-8")
    texts = [t for _, _, t in strings(english[english.index("{"):])]
    dictionary = dict(zip(texts[::2], texts[1::2]))
    used: dict[str, str] = {}
    problems = []
    for path in sorted(LIB.rglob("*.dart")):
        if path.name in ("i18n.dart", "i18n_en.dart"):
            continue
        s = path.read_text(encoding="utf-8")
        spans = list(calls(s))
        for name, a, b in spans:
            body = s[a:b]
            if name == "labels":
                found = [m for m in re.finditer(r":\s*(?=['\"])", body)]
                keys = [read_string(body, m.end())[1] for m in found]
            else:
                head = body[: body.index("{'")] if "{'" in body else body
                keys = [t for _, _, t in strings(head) if t in dictionary or not re.fullmatch(r"[a-z_]*|\W*", t)]
            for key in keys:
                used[key] = path.name
        shown = r"(?:\bText\(|labelText:|hintText:|helperText:|tooltip:|Chip2\()\s*(?:const\s+)?$"
        for a, b, text in strings(s):
            if re.search(shown, s[max(0, a - 40):a]) and re.search(r"[^\W\d_]{3,}", re.sub(r"\$\w+|\0", "", text)) and text != "Reserva":
                problems.append(f"{path.name} : texte sans tr() « {text} »")
    holes = lambda t: sorted(set(re.findall(r"\{\w+\}", t)))  # noqa: E731
    for key, where in used.items():
        if key not in dictionary:
            problems.append(f"{where} : sans traduction anglaise « {key} »")
        elif holes(key) != holes(dictionary[key]):
            problems.append(f"{where} : valeurs différentes « {key} »")
    problems += [f"i18n_en.dart : traduction inutilisée « {k} »" for k in dictionary if k not in used]
    if problems:
        print("\n".join(problems))
        return 1
    print(f"Langues : {len(used)} textes, tous en français et en anglais.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
