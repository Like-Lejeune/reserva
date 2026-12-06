# Reserva — application mobile Flutter

Même application que la version web : rapports, défauts avec photo et dictée, travail hors connexion,
synchronisation, PDF à partager, compteurs de consommation.

## Obtenir l'APK sans rien installer

GitHub compile l'application à chaque modification du dossier `mobile/` (`.github/workflows/apk.yml`) :
il crée le projet Android, vérifie le code (`flutter analyze`), pose l'icône et produit l'APK.

- **Page « Releases » du dépôt → « APK de test »** : `reserva-x.y.z.apk` pour la plupart des téléphones,
  `reserva-x.y.z-ancien-telephone.apk` pour les anciens téléphones 32 bits. Téléchargeables depuis le téléphone.
- Ou **onglet « Actions » → « APK Android » → dernière compilation → `reserva-apk`** (compte GitHub requis).

Cet APK vise `https://reserva.psikalab.space` et est signé avec une clé de test : il s'installe sur vos
téléphones (autoriser « sources inconnues »), mais ne se publie pas sur le Play Store. Pour le Play Store,
il faudra une clé de signature à vous, ajoutée comme secret du dépôt (jamais dans le code : le dépôt est public).

Pour relancer une compilation à la main : onglet « Actions » → « APK Android » → « Run workflow ».

## Mise en route

Flutter 3.27 ou plus récent.

```bash
cd reserva/mobile
flutter create . --platforms android,ios --project-name reserva --org cm.reserva   # crée android/ et ios/
flutter pub get
flutter analyze
flutter run --dart-define=API_URL=https://votre-domaine.com
```

Sans `API_URL`, l'application vise `http://10.0.2.2:8000` (le serveur local vu depuis l'émulateur Android).

## Autorisations à ajouter après `flutter create`

### Android — `android/app/src/main/AndroidManifest.xml`, dans `<manifest>` :

```xml
<uses-permission android:name="android.permission.INTERNET"/>
<uses-permission android:name="android.permission.CAMERA"/>
<uses-permission android:name="android.permission.RECORD_AUDIO"/>
<queries>
  <intent><action android:name="android.speech.RecognitionService"/></intent>
  <intent><action android:name="android.intent.action.VIEW"/><data android:scheme="https"/></intent>
</queries>
```

Pour tester contre un serveur en `http://` (sans HTTPS), ajouter `android:usesCleartextTraffic="true"`
à la balise `<application>`. À retirer en production.

### iOS — `ios/Runner/Info.plist` :

```xml
<key>NSCameraUsageDescription</key>
<string>Pour photographier les défauts du chantier.</string>
<key>NSMicrophoneUsageDescription</key>
<string>Pour dicter la description d'un défaut.</string>
<key>NSSpeechRecognitionUsageDescription</key>
<string>Pour transformer votre dictée en texte.</string>
```

## Organisation du code

| Fichier | Rôle |
|---|---|
| `lib/main.dart` | Démarrage, thème, bascule connexion / rapports, envoi automatique |
| `lib/api.dart` | Appels au serveur, session gardée sur le téléphone |
| `lib/store.dart` | Base locale SQLite et synchronisation (hors connexion d'abord) |
| `lib/models.dart` | Rapport, défaut, photo, libellés |
| `lib/widgets.dart` | Bandeau d'état, photo, jauge, étiquettes |
| `lib/screens/login.dart` | Inscription et connexion |
| `lib/screens/reports.dart` | Mes rapports |
| `lib/screens/report.dart` | Un rapport : défauts, PDF, partage, suppression |
| `lib/screens/add_defect.dart` | Nouveau défaut : photo + note dictée ou tapée |
| `lib/screens/defect.dart` | Détail, correction avec photo « après », modification |
| `lib/screens/account.dart` | Mon compte : offre, compteurs de consommation |
| `lib/screens/subscription.dart` | Abonnement : offres, essai, paiement Mobile Money, recharge, historique |
| `lib/screens/synthesis.dart` | Synthèse du rapport : rédigée par l'IA, corrigée par l'ingénieur |
| `lib/screens/artisans.dart` | Artisans du chantier, message WhatsApp à chacun avec ses défauts |
| `lib/screens/workspace.dart` | Mon espace : logo et coordonnées des rapports, équipe |
| `lib/screens/forgot.dart` | Mot de passe oublié : code par SMS ou e-mail |
| `tool/preparer_android.py` | Complète le projet Android après `flutter create` (autorisations, nom) |
