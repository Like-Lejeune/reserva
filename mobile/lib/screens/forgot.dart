import 'dart:async';

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../api.dart';
import '../i18n.dart';
import '../store.dart';
import '../widgets.dart';

/// Numéro WhatsApp de l'assistance (même que le site).
const _supportWhatsapp = '237695249549';

/// Mot de passe oublié : on demande un code (SMS ou e-mail), puis on choisit un nouveau mot de passe.
class ForgotScreen extends StatefulWidget {
  const ForgotScreen({super.key, this.login = ''});

  final String login;

  @override
  State<ForgotScreen> createState() => _ForgotScreenState();
}

class _ForgotScreenState extends State<ForgotScreen> {
  late final _login = TextEditingController(text: widget.login);
  final _code = TextEditingController();
  final _password = TextEditingController();
  bool _codeStep = false;
  String _delivery = '';
  int _minutes = 15;
  bool _busy = false;
  String _error = '';

  @override
  void dispose() {
    _login.dispose();
    _code.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _run(Future<void> Function() action) async {
    setState(() {
      _busy = true;
      _error = '';
    });
    try {
      await action();
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.offline ? tr('Pas de connexion. Réessayez avec du réseau.') : e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _ask() async {
    if (_login.text.trim().isEmpty) {
      setState(() => _error = tr("Entrez le téléphone ou l'e-mail du compte."));
      return;
    }
    await _run(() async {
      final res = await Api.post('/auth/forgot', {'login': _login.text.trim()}) as Map<String, dynamic>;
      setState(() {
        _delivery = (res['delivery'] ?? 'aucun') as String;
        _minutes = (res['minutes'] ?? 15) as int;
        _codeStep = true;
      });
    });
  }

  Future<void> _reset() async {
    if (_code.text.trim().isEmpty || _password.text.length < 6) {
      setState(() => _error = tr('Entrez le code et un mot de passe de 6 caractères minimum.'));
      return;
    }
    await _run(() async {
      final res = await Api.post(
        '/auth/reset',
        {'login': _login.text.trim(), 'code': _code.text.trim(), 'password': _password.text},
      );
      // Connecté : l'application revient d'elle-même à « Mes rapports ».
      await Api.setSession(Session.fromJson(res as Map<String, dynamic>));
      unawaited(store.sync());
    });
  }

  Future<void> _contact() async {
    final text = Uri.encodeComponent(
      tr("Bonjour, j'ai oublié mon mot de passe Reserva. Mon identifiant : {text}", {'text': _login.text.trim()}),
    );
    await launchUrl(Uri.parse('https://wa.me/$_supportWhatsapp?text=$text'), mode: LaunchMode.externalApplication);
  }

  String get _notice => switch (_delivery) {
        'sms' => tr("Si ce numéro a un compte, un code vient d'y être envoyé par SMS. Il est valable {minutes} minutes.", {'minutes': _minutes}),
        'email' => tr("Si cette adresse a un compte, un code vient d'y être envoyé. Il est valable {minutes} minutes.", {'minutes': _minutes}),
        _ => tr("L'envoi automatique du code n'est pas encore disponible. Contactez-nous : nous vous donnerons un code après vérification."),
      };

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(tr('Mot de passe oublié'), style: const TextStyle(fontWeight: FontWeight.w800))),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (!_codeStep) ...[
            TextField(
              controller: _login,
              keyboardType: TextInputType.emailAddress,
              autocorrect: false,
              decoration: InputDecoration(labelText: tr('Téléphone ou e-mail du compte')),
              onSubmitted: (_) => _ask(),
            ),
            if (_error.isNotEmpty) ...[const SizedBox(height: 12), Text(_error, style: const TextStyle(color: warnRed))],
            const SizedBox(height: 16),
            FilledButton(onPressed: _busy ? null : _ask, child: Text(_busy ? tr('Un instant…') : tr('Recevoir un code'))),
          ] else ...[
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: const Color(0xFFFFF4DC), borderRadius: BorderRadius.circular(12)),
              child: Text(_notice),
            ),
            if (_delivery != 'sms' && _delivery != 'email') ...[
              const SizedBox(height: 10),
              OutlinedButton.icon(
                onPressed: _contact,
                icon: const Icon(Icons.chat_outlined),
                label: Text(tr('Nous contacter sur WhatsApp')),
              ),
            ],
            const SizedBox(height: 16),
            TextField(
              controller: _code,
              keyboardType: TextInputType.number,
              maxLength: 8,
              decoration: InputDecoration(labelText: tr('Code à 6 chiffres'), counterText: ''),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _password,
              obscureText: true,
              decoration: InputDecoration(labelText: tr('Nouveau mot de passe'), helperText: tr('6 caractères minimum')),
              onSubmitted: (_) => _reset(),
            ),
            if (_error.isNotEmpty) ...[const SizedBox(height: 12), Text(_error, style: const TextStyle(color: warnRed))],
            const SizedBox(height: 16),
            FilledButton(onPressed: _busy ? null : _reset, child: Text(_busy ? tr('Un instant…') : tr('Changer mon mot de passe'))),
            TextButton(
              onPressed: () => setState(() {
                _codeStep = false;
                _error = '';
              }),
              child: Text(tr('Demander un nouveau code')),
            ),
          ],
        ],
      ),
    );
  }
}
