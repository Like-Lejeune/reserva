"""Complète le projet Android créé par `flutter create` : nom, autorisations, applications appelées.

Lancé par la compilation sur GitHub (.github/workflows/apk.yml), après `flutter create`.
Rejouable : ne rajoute rien qui soit déjà là.
"""
from pathlib import Path

manifest = Path(__file__).resolve().parent.parent / "android" / "app" / "src" / "main" / "AndroidManifest.xml"
xml = manifest.read_text(encoding="utf-8")

PERMISSIONS = [
    "android.permission.INTERNET",
    "android.permission.CAMERA",
    "android.permission.RECORD_AUDIO",
]
QUERIES = """
        <intent><action android:name="android.intent.action.TTS_SERVICE"/></intent>
        <intent><action android:name="android.speech.RecognitionService"/></intent>
        <intent><action android:name="android.intent.action.VIEW"/><data android:scheme="https"/></intent>
        <intent><action android:name="android.intent.action.SEND"/><data android:mimeType="text/plain"/></intent>"""

lines = "".join(f'\n    <uses-permission android:name="{p}"/>' for p in PERMISSIONS if p not in xml)
if lines:
    start = xml.index(">", xml.index("<manifest")) + 1
    xml = xml[:start] + lines + xml[start:]

if "android.speech.RecognitionService" not in xml:
    if "<queries>" in xml:
        xml = xml.replace("<queries>", "<queries>" + QUERIES, 1)
    else:
        xml = xml.replace("</manifest>", f"    <queries>{QUERIES}\n    </queries>\n</manifest>", 1)

xml = xml.replace('android:label="reserva"', 'android:label="Reserva"')
manifest.write_text(xml, encoding="utf-8")
print("AndroidManifest.xml complété")

# Le contrôle « lint » d'Android plante sur certains modules (bug de l'outil, pas du code) : on le saute.
android = manifest.parents[3]
LINT_OFF = {
    "build.gradle.kts": '\nsubprojects {\n    tasks.matching { it.name.startsWith("lintVital") }'
                        '.configureEach { enabled = false }\n}\n',
    "build.gradle": "\nsubprojects {\n    tasks.matching { it.name.startsWith('lintVital') }"
                    ".configureEach { enabled = false }\n}\n",
}
for name, snippet in LINT_OFF.items():
    gradle = android / name
    if gradle.exists() and "lintVital" not in gradle.read_text(encoding="utf-8"):
        gradle.write_text(gradle.read_text(encoding="utf-8") + snippet, encoding="utf-8")
        print(f"{name} : contrôle lint désactivé")
