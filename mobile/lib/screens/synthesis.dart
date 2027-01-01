import 'package:flutter/material.dart';

import '../api.dart';
import '../i18n.dart';
import '../models.dart';
import '../store.dart';
import '../widgets.dart';

/// Synthèse du rapport : l'IA la rédige (bilan, urgences, corps de métier, proposition de réception),
/// l'ingénieur la relit et la corrige. Elle figure en tête du PDF.
class SynthesisCard extends StatefulWidget {
  const SynthesisCard({super.key, required this.project});

  final Project project;

  @override
  State<SynthesisCard> createState() => _SynthesisCardState();
}

class _SynthesisCardState extends State<SynthesisCard> {
  final _text = TextEditingController();
  bool _editing = false;
  bool _busy = false;
  String _message = '';

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  bool get _canWrite {
    final role = Api.session.value?.role ?? 'admin';
    return role == 'admin' || role == 'ingenieur';
  }

  Future<void> _run(Future<void> Function() action) async {
    setState(() {
      _busy = true;
      _message = '';
    });
    try {
      await action();
    } on ApiException catch (e) {
      if (mounted) setState(() => _message = e.offline ? tr('La synthèse se rédige avec une connexion.') : e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _write() => _run(() async {
        final notice = await store.writeSynthesis(widget.project.id);
        if (mounted) {
          setState(() {
            _editing = false;
            _message = notice;
          });
        }
      });

  Future<void> _save() => _run(() async {
        await store.saveSynthesis(widget.project.id, _text.text.trim());
        if (mounted) setState(() => _editing = false);
      });

  @override
  Widget build(BuildContext context) {
    final summary = widget.project.summary;
    final paragraphs = summary.split(RegExp(r'\n\s*\n')).map((p) => p.trim()).where((p) => p.isNotEmpty).toList();
    return Card(
      child: Container(
        decoration: const BoxDecoration(border: Border(left: BorderSide(color: brand, width: 4))),
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(tr('Synthèse du rapport'), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            if (_editing)
              TextField(controller: _text, minLines: 6, maxLines: 16, textCapitalization: TextCapitalization.sentences)
            else if (paragraphs.isEmpty)
              Text(
                _canWrite
                    ? tr("L'IA rédige le bilan du chantier : défauts corrigés, points urgents, corps de métier concernés et une proposition pour la réception. Vous la relisez avant de partager le PDF.")
                    : tr("La synthèse n'est pas encore rédigée. L'ingénieur s'en charge."),
                style: const TextStyle(color: muted),
              )
            else
              for (final p in paragraphs)
                Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(p, style: const TextStyle(height: 1.35))),
            if (_message.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text(_message, style: const TextStyle(color: warnRed)),
            ],
            if (_canWrite) ...[
              const SizedBox(height: 10),
              if (_editing)
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: _busy ? null : () => setState(() => _editing = false),
                        child: Text(tr('Annuler')),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(child: FilledButton(onPressed: _busy ? null : _save, child: Text(tr('Enregistrer')))),
                  ],
                )
              else if (paragraphs.isEmpty)
                FilledButton(
                  onPressed: _busy ? null : _write,
                  child: Text(_busy ? tr('Rédaction…') : tr('Rédiger la synthèse')),
                )
              else
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: _busy
                            ? null
                            : () => setState(() {
                                  _text.text = summary;
                                  _editing = true;
                                }),
                        child: Text(tr('Corriger')),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: OutlinedButton(
                        onPressed: _busy ? null : _write,
                        child: Text(_busy ? tr('Rédaction…') : tr('Réécrire')),
                      ),
                    ),
                  ],
                ),
              const SizedBox(height: 6),
              Text(
                tr('Relisez-la et corrigez-la si besoin : elle figurera en tête du PDF.'),
                style: const TextStyle(color: muted, fontSize: 13),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
