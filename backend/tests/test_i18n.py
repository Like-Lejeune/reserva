"""Tout ce que le serveur écrit existe en anglais : erreurs, offres, PDF, messages, aide à la rédaction."""

import ast
import re
import string
from pathlib import Path

import pytest

from app import i18n, vocab
from app.ai import ACTION_RULES, RulesProvider
from app.i18n import EN, set_lang
from app.plans import COMPARISON, PLANS

from test_api import client, signup  # noqa: F401

APP = Path(i18n.__file__).parent
EN_HEADERS = {"Accept-Language": "en"}


@pytest.fixture(autouse=True)
def french_after():
    yield
    set_lang("fr")


def _text_arg(call: ast.Call, position: int) -> str | None:
    if len(call.args) > position and isinstance(call.args[position], ast.Constant) and isinstance(call.args[position].value, str):
        return call.args[position].value
    return None


def test_every_text_has_its_translation():
    used = {*vocab.LOTS.values(), *vocab.SEVERITIES.values(), *vocab.STATUSES.values(), *(r[2] for r in ACTION_RULES)}
    for plan in PLANS.values():
        used |= {plan["label"], plan["tagline"], *plan["features"]}
    for label, row in COMPARISON:
        used |= {label, *(v for v in row.values() if isinstance(v, str) and not v.isdigit())}
    for path in APP.glob("*.py"):
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if not isinstance(node, ast.Call):
                continue
            name = getattr(node.func, "id", getattr(node.func, "attr", ""))
            if name == "t":
                used.add(_text_arg(node, 0))
            elif name == "HTTPException":
                assert not (len(node.args) > 1 and isinstance(node.args[1], ast.JoinedStr)), \
                    f"{path.name}:{node.lineno} : message composé, à écrire avec t(\"… {{x}}\", x=x)"
                used.add(_text_arg(node, 1))
            elif name == "AIUnavailable":
                used.add(_text_arg(node, 0))
            elif name == "ValueError" and path.name == "schemas.py":
                used.add(_text_arg(node, 0))
    html = (APP / "templates/rapport.html").read_text(encoding="utf-8")
    used |= {a or b for a, b in re.findall(r"""\bt\((?:"([^"]+)"|'([^']+)')""", html)}
    missing = sorted(x for x in used if x and x not in EN)
    assert not missing, missing


def test_translations_keep_their_placeholders():
    fields = lambda s: {f for _, f, _, _ in string.Formatter().parse(s) if f}  # noqa: E731
    assert not [k for k, v in EN.items() if fields(k) != fields(v)]


def test_errors_follow_the_language(client):  # noqa: F811
    body = {"login": "690000000", "password": "mauvais"}
    assert client.post("/api/auth/login", json=body).json()["detail"] == "Identifiant ou mot de passe incorrect"
    assert client.post("/api/auth/login", json=body, headers=EN_HEADERS).json()["detail"] == "Wrong phone number, email or password"
    short = {"name": "Ann", "login": "690000001", "password": "abc"}
    assert client.post("/api/auth/register", json=short, headers=EN_HEADERS).json()["detail"][0]["msg"] == "At least 6 characters"
    bad = {"name": "Ann", "login": "12", "password": "secret1"}
    assert client.post("/api/auth/register", json=bad, headers=EN_HEADERS).json()["detail"][0]["msg"] == "Enter a phone number or an email address"


def test_plans_and_limits_in_english(client):  # noqa: F811
    assert [p["label"] for p in client.get("/api/plans", headers=EN_HEADERS).json()] == ["Free", "Pro", "Team", "Business"]
    h, _ = signup(client)
    for i in range(3):
        assert client.post("/api/projects", json={"name": f"Site {i}"}, headers=h).status_code in (200, 201)
    blocked = client.post("/api/projects", json={"name": "Site 4"}, headers={**h, **EN_HEADERS})
    assert blocked.status_code == 402
    assert blocked.json()["detail"] == ("Free plan limit reached: 3 reports. Delete an old report or change plan. "
                                        "Move to the Pro plan to continue.")


def test_shared_link_carries_the_language(client):  # noqa: F811
    h, _ = signup(client)
    pid = client.post("/api/projects", json={"name": "Villa Odza"}, headers=h).json()["id"]
    assert client.post(f"/api/projects/{pid}/share", headers={**h, **EN_HEADERS}).json()["url"].count("?l=en&t=") == 1
    url = client.post(f"/api/projects/{pid}/share", headers=h).json()["url"]
    assert "?l=fr&t=" in url


def test_report_page_in_english(monkeypatch, client):  # noqa: F811
    from app import report
    seen = []

    class FakeHTML:
        def __init__(self, string, base_url):
            seen.append(string)

        def write_pdf(self):
            return b"%PDF"

    monkeypatch.setattr(report, "_html_class", lambda: FakeHTML)
    h, _ = signup(client)
    pid = client.post("/api/projects", json={"name": "Villa Odza", "client": "M. Abena"}, headers=h).json()["id"]
    assert client.get(f"/api/projects/{pid}/report.pdf", headers={**h, **EN_HEADERS}).status_code == 200
    assert "Punch-list report" in seen[0] and "Client:" in seen[0] and 'lang="en"' in seen[0]
    assert "Rapport" not in seen[0] and "ouvrage" not in seen[0]
    client.get(f"/api/projects/{pid}/report.pdf", headers=h)
    assert "Rapport de finition" in seen[1]


def test_english_note_is_split_and_sorted():
    set_lang("en")
    note = ("In the kitchen, a leak under the sink. Also a cracked tile by the door, "
            "and the socket next to the fridge doesn't work. Bare wire in bedroom 2.")
    drafts, _ = RulesProvider().analyze(note)
    got = [(d.location, d.lot, d.severity) for d in drafts]
    assert got == [("Kitchen", "plomberie", "majeure"), ("Kitchen", "carrelage", "majeure"),
                   ("Kitchen", "electricite", "majeure"), ("Bedroom 2", "electricite", "bloquante")]
    assert drafts[0].description == "Leak under the sink"
    assert drafts[1].action == "Remove and replace the tile, then regrout"


@pytest.mark.parametrize(("note", "lot"), [
    ("The bedroom door won't close", "menuiserie_bois"), ("Paint is peeling on the wall", "peinture"),
    ("Water stains on the ceiling", "etancheite"), ("Trouble with the tap", "plomberie"),
    ("Broken window pane", "menuiserie_alu"), ("Loose handrail on the stairs", "ferronnerie"),
])
def test_english_trades(note, lot):
    set_lang("en")
    assert RulesProvider().analyze(note)[0][0].lot == lot


def test_summary_in_english():
    set_lang("en")
    facts = {"total": 4, "done": 1, "open": 3, "project": "Villa Odza", "late": 1,
             "urgent_open": [{"number": 2, "description": "Bare wire", "location": "Bedroom 2"}],
             "by_lot_open": [("Plumbing", 2), ("Electrical", 1)]}
    text, _ = RulesProvider().synthesize(facts)
    assert "4 defects recorded" in text and "postpone the handover" in text and "défaut" not in text
