/// Français et anglais, dans toute l'application.
///
/// Le texte français écrit dans le code sert de clé : `tr('Mes rapports')` rend « My reports » en anglais
/// (dictionnaire : i18n_en.dart). Les valeurs se glissent entre accolades : `tr('Bonjour {name}', {'name': name})`.
/// Un texte sans traduction s'affiche en français ; `python3 tool/verifier_langues.py` le signale avant la compilation.
library;

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'i18n_en.dart';

const _key = 'reserva.lang';

/// Langue du moment : choix mémorisé, sinon langue du téléphone.
final ValueNotifier<String> appLang = ValueNotifier<String>('fr');

bool get isEnglish => appLang.value == 'en';

Future<void> loadLang() async {
  final saved = (await SharedPreferences.getInstance()).getString(_key);
  final phone = WidgetsBinding.instance.platformDispatcher.locale.languageCode;
  appLang.value = saved ?? (phone == 'fr' ? 'fr' : 'en');
}

Future<void> setLang(String lang) async {
  appLang.value = lang;
  await (await SharedPreferences.getInstance()).setString(_key, lang);
}

String tr(String text, [Map<String, Object?> values = const {}]) {
  var out = isEnglish ? (english[text] ?? text) : text;
  values.forEach((name, value) => out = out.replaceAll('{$name}', '$value'));
  return out;
}

/// Singulier ou pluriel. En français, zéro est au singulier ; en anglais, au pluriel.
String trn(int n, String one, String many, [Map<String, Object?> values = const {}]) =>
    tr(n == 1 || (n == 0 && !isEnglish) ? one : many, {'n': n, ...values});

/// Table de libellés (corps de métier, statuts…) dans la langue du moment.
Map<String, String> labels(Map<String, String> table) => {for (final e in table.entries) e.key: tr(e.value)};

/// Le bouton FR | EN.
class LangSwitch extends StatelessWidget {
  const LangSwitch({super.key, this.onChanged});

  final VoidCallback? onChanged;

  @override
  Widget build(BuildContext context) => ValueListenableBuilder<String>(
        valueListenable: appLang,
        builder: (context, lang, _) => SegmentedButton<String>(
          showSelectedIcon: false,
          segments: const [
            ButtonSegment(value: 'fr', label: Text('FR')),
            ButtonSegment(value: 'en', label: Text('EN')),
          ],
          selected: {lang},
          onSelectionChanged: (s) async {
            await setLang(s.first);
            onChanged?.call();
          },
        ),
      );
}
