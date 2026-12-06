import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../api.dart';
import '../models.dart';
import '../store.dart';
import '../widgets.dart';
import 'account.dart';

/// Artisans d'un chantier. Chaque défaut va à l'artisan du même corps de métier ;
/// « Préparer l'envoi » rédige pour chacun le message WhatsApp avec ses défauts et le lien de son PDF.
class ArtisansScreen extends StatefulWidget {
  const ArtisansScreen({super.key, required this.projectId});

  final String projectId;

  @override
  State<ArtisansScreen> createState() => _ArtisansScreenState();
}

class _ArtisansScreenState extends State<ArtisansScreen> {
  final _name = TextEditingController();
  final _phone = TextEditingController();
  String _lot = 'plomberie';
  String _project = '';
  List<Map<String, dynamic>>? _companies;
  List<Map<String, dynamic>>? _outgoing;
  String _error = '';
  bool _upgrade = false;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _start();
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    super.dispose();
  }

  Future<void> _start() async {
    await store.sync(); // le rapport doit exister sur le serveur
    await _load();
  }

  Future<void> _load() async {
    try {
      final p = await Api.get('/projects/${widget.projectId}') as Map<String, dynamic>;
      if (!mounted) return;
      setState(() {
        _project = (p['name'] ?? '') as String;
        _companies = ((p['companies'] ?? []) as List).cast<Map<String, dynamic>>();
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.offline ? 'Les artisans se gèrent avec une connexion.' : e.message);
    }
  }

  Future<void> _run(Future<void> Function() action) async {
    setState(() {
      _busy = true;
      _error = '';
      _upgrade = false;
    });
    try {
      await action();
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _upgrade = e.status == 402;
          _error = e.offline ? 'Pas de connexion.' : e.message;
        });
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _add() async {
    if (_name.text.trim().isEmpty) {
      setState(() => _error = "Entrez le nom de l'artisan.");
      return;
    }
    await _run(() async {
      await Api.post('/projects/${widget.projectId}/companies', {
        'name': _name.text.trim(),
        'lot': _lot,
        'phone': _phone.text.trim(),
      });
      _name.clear();
      _phone.clear();
      _outgoing = null;
      await _load();
    });
  }

  Future<void> _remove(Map<String, dynamic> c) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Retirer ${c['name']} de ce chantier ?'),
        content: const Text('Ses défauts restent dans le rapport.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Annuler')),
          TextButton(onPressed: () => Navigator.pop(context, true), child: const Text('Retirer', style: TextStyle(color: warnRed))),
        ],
      ),
    );
    if (ok != true) return;
    await _run(() async {
      await Api.request('DELETE', '/companies/${c['id']}');
      _outgoing = null;
      await _load();
    });
  }

  Future<void> _prepare() => _run(() async {
        await store.sync(); // les défauts saisis à l'instant doivent partir avec
        final res = await Api.post('/projects/${widget.projectId}/dispatch', {'send': false}) as List;
        setState(() => _outgoing = res.cast<Map<String, dynamic>>());
      });

  Future<void> _sendWhatsapp(String link) async {
    if (!await launchUrl(Uri.parse(link), mode: LaunchMode.externalApplication) && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("WhatsApp n'a pas pu s'ouvrir.")));
    }
  }

  Widget _card(List<Widget> children) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final companies = _companies;
    const title = TextStyle(fontSize: 17, fontWeight: FontWeight.w800);
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Artisans', style: TextStyle(fontWeight: FontWeight.w800)),
            if (_project.isNotEmpty) Text(_project, style: const TextStyle(color: muted, fontSize: 13)),
          ],
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (companies == null && _error.isEmpty) const Center(child: CircularProgressIndicator()),
          if (companies != null && companies.isEmpty)
            const Padding(
              padding: EdgeInsets.only(bottom: 14),
              child: Text(
                'Ajoutez les artisans du chantier. Chacun recevra les défauts de son corps de métier.',
                style: TextStyle(color: muted),
              ),
            ),
          for (final c in companies ?? const <Map<String, dynamic>>[])
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Card(
                child: ListTile(
                  title: Text('${c['name']}', style: const TextStyle(fontWeight: FontWeight.w700)),
                  subtitle: Text(
                    '${lots[c['lot']] ?? c['lot']}, ${((c['phone'] ?? '') as String).isEmpty ? 'sans numéro' : c['phone']}',
                  ),
                  trailing: TextButton(
                    onPressed: _busy ? null : () => _remove(c),
                    child: const Text('Retirer', style: TextStyle(color: warnRed)),
                  ),
                ),
              ),
            ),
          if (companies != null && companies.isNotEmpty) ...[
            FilledButton(onPressed: _busy ? null : _prepare, child: const Text("Préparer l'envoi des défauts")),
            const SizedBox(height: 14),
          ],
          if (_error.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(bottom: 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(_error, style: const TextStyle(color: warnRed)),
                  if (_upgrade)
                    TextButton(
                      onPressed: () =>
                          Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const AccountScreen())),
                      child: const Text('Voir les offres'),
                    ),
                ],
              ),
            ),
          if (_outgoing != null)
            _card([
              const Text('Messages prêts', style: title),
              const SizedBox(height: 8),
              if (_outgoing!.isEmpty)
                const Text(
                  'Aucun défaut à corriger pour ces artisans. Vérifiez que le corps de métier de chaque défaut correspond.',
                  style: TextStyle(color: muted),
                ),
              for (final o in _outgoing!) ...[
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(child: Text('${o['company']}', style: const TextStyle(fontWeight: FontWeight.w700))),
                    Text('${o['reserve_count']} défaut${(o['reserve_count'] as int) > 1 ? 's' : ''}'),
                  ],
                ),
                ExpansionTile(
                  tilePadding: EdgeInsets.zero,
                  title: const Text('Voir le message', style: TextStyle(fontSize: 14)),
                  children: [SelectableText('${o['message']}', style: const TextStyle(fontSize: 13))],
                ),
                if (o['whatsapp_link'] != null)
                  FilledButton.icon(
                    onPressed: () => _sendWhatsapp(o['whatsapp_link'] as String),
                    icon: const Icon(Icons.send_outlined),
                    label: const Text('Envoyer par WhatsApp'),
                  )
                else
                  const Text("Ajoutez son numéro pour l'envoyer par WhatsApp.", style: TextStyle(color: muted, fontSize: 13)),
                const Divider(height: 24),
              ],
            ]),
          if (companies != null)
            _card([
              const Text('Ajouter un artisan', style: title),
              const SizedBox(height: 12),
              TextField(
                controller: _name,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(labelText: 'Nom', hintText: 'Ex. Ets Plomberie Nkolo'),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                value: _lot,
                isExpanded: true,
                decoration: const InputDecoration(labelText: 'Corps de métier'),
                items: [for (final e in lots.entries) DropdownMenuItem(value: e.key, child: Text(e.value))],
                onChanged: (v) => setState(() => _lot = v ?? _lot),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _phone,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(
                  labelText: 'Numéro WhatsApp',
                  hintText: '237 6XX XX XX XX',
                  helperText: "Avec l'indicatif du pays (237 pour le Cameroun).",
                ),
              ),
              const SizedBox(height: 14),
              OutlinedButton(onPressed: _busy ? null : _add, child: const Text('Ajouter')),
            ]),
        ],
      ),
    );
  }
}
