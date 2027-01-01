"""Mode visite : une visite parlée devient des défauts datés."""

import json

import httpx
import pytest

from app.ai import OpenAICompatProvider, Usage, rules_visit
from app.config import Settings
from app.i18n import set_lang
from app.schemas import Spoken

from test_api import client, signup  # noqa: F401


@pytest.fixture(autouse=True)
def french():
    set_lang("fr")
    yield
    set_lang("fr")


def say(*texts):
    return [Spoken(text=x, start=10 * i, end=10 * i + 4) for i, x in enumerate(texts)]


FR = say("bon on commence la visite", "on est dans la cuisine", "il y a une fuite sous l'évier",
         "et un carreau cassé près de la porte", "il faut le remplacer vite", "chambre 2", "la prise ne fonctionne pas")


def test_rules_keep_room_time_and_order():
    drafts, ignored = rules_visit(FR)
    assert [(d.location, d.lot, d.start) for d in drafts] == [
        ("Cuisine", "plomberie", 20), ("Cuisine", "carrelage", 30), ("Chambre 2", "electricite", 60)]
    assert drafts[1].end == 44  # la phrase suivante complète la remarque
    assert ignored == ["bon on commence la visite"]


def test_rules_in_english():
    set_lang("en")
    drafts, _ = rules_visit(say("we are in the kitchen", "there is a leak under the sink", "bedroom 2", "the door won't close"))
    assert [(d.location, d.lot) for d in drafts] == [("Kitchen", "plomberie"), ("Bedroom 2", "menuiserie_bois")]


def test_endpoint(client):  # noqa: F811
    h, _ = signup(client)
    r = client.post("/api/ai/visit", headers=h, json={"segments": [s.model_dump() for s in FR]})
    assert r.status_code == 200 and len(r.json()["drafts"]) == 3 and r.json()["charged_fcfa"] == 0
    assert client.post("/api/ai/visit", headers=h, json={"segments": []}).status_code == 422
    assert client.post("/api/ai/visit", json={"segments": []}).status_code == 401


def test_online_provider(monkeypatch):
    p = OpenAICompatProvider(Settings(ai_base_url="https://exemple.test/v1", ai_api_key="x", secret_key="s" * 40))
    answer = {"reserves": [{"location": "Cuisine", "lot": "plomberie", "description": "Fuite sous l'évier", "action": "Refaire le joint",
                            "severity": "majeure", "from": 3, "to": 3}, {"description": "Carreau cassé", "from": 99}]}
    monkeypatch.setattr(p, "_chat", lambda *a, **k: (json.dumps(answer), Usage(provider="openai", input_tokens=9, output_tokens=9)))
    drafts, ignored, usage = p.analyze_visit(FR)
    assert (drafts[0].start, drafts[0].transcript) == (20, "il y a une fuite sous l'évier") and usage.billable
    assert drafts[1].start == 60  # numéro impossible : ramené dans la visite
    assert "et un carreau cassé près de la porte" in ignored  # montré au technicien, jamais perdu

    def down(*a, **k):
        raise httpx.ConnectError("coupé")

    monkeypatch.setattr(p, "_chat", down)
    drafts, _, usage = p.analyze_visit(FR)
    assert len(drafts) == 3 and not usage.billable
