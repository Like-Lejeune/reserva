import 'package:flutter/material.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import '../api.dart';
import '../i18n.dart';
import '../models.dart';
import '../store.dart';
import '../widgets.dart';
import 'account.dart';
import 'add_defect.dart';
import 'artisans.dart';
import 'defect.dart';
import 'synthesis.dart';
import 'visit.dart';

class _ReportData {
  _ReportData(this.project, this.defects, this.photos);
  final Project? project;
  final List<Defect> defects;
  final Map<String, Photo?> photos;
}

/// Un rapport : la liste des défauts, un gros bouton pour en ajouter, et le PDF à partager.
class ReportScreen extends StatefulWidget {
  const ReportScreen({super.key, required this.projectId});

  final String projectId;

  @override
  State<ReportScreen> createState() => _ReportScreenState();
}

class _ReportScreenState extends State<ReportScreen> {
  bool _busy = false;

  Future<_ReportData> _load() async {
    final project = await store.getProject(widget.projectId);
    final defects = await store.listDefects(widget.projectId);
    final photos = <String, Photo?>{};
    for (final d in defects) {
      final all = await store.listPhotos(d.id);
      final before = all.where((p) => p.kind == 'photo_avant');
      photos[d.id] = before.isNotEmpty ? before.first : (all.isNotEmpty ? all.first : null);
    }
    return _ReportData(project, defects, photos);
  }

  void _say(String message) => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));

  /// Lien du PDF, lisible sans compte pendant 30 jours.
  Future<String?> _pdfLink() async {
    setState(() => _busy = true);
    try {
      await store.sync(); // le PDF doit contenir ce qui vient d'être saisi
      final res = await Api.post('/projects/${widget.projectId}/share') as Map<String, dynamic>;
      final query = Uri.parse(res['url'] as String).query;
      return '$apiUrl/api/public/report.pdf?$query';
    } on ApiException catch (e) {
      _say(e.offline ? tr('Le PDF se prépare sur le serveur : il faut une connexion.') : e.message);
      return null;
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _openPdf() async {
    final url = await _pdfLink();
    if (url != null) await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
  }

  Future<void> _share(Project project, int remaining) async {
    final url = await _pdfLink();
    if (url == null) return;
    await Share.share(tr('Rapport de finition, {name} : {remaining} défaut(s) à corriger.\n{url}', {'name': project.name, 'remaining': remaining, 'url': url}));
  }

  Future<void> _delete(Project project, int count) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(tr('Supprimer ce rapport ?')),
        content: Text(tr('« {name} » sera supprimé avec ses {count} défaut(s) et ses photos.', {'name': project.name, 'count': count})),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: Text(tr('Annuler'))),
          TextButton(onPressed: () => Navigator.pop(context, true), child: Text(tr('Supprimer'), style: const TextStyle(color: warnRed))),
        ],
      ),
    );
    if (ok != true) return;
    await store.deleteProject(project.id);
    if (mounted) Navigator.of(context).pop();
  }

  void _open(Widget screen) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => screen));

  @override
  Widget build(BuildContext context) {
    return Live<_ReportData>(
      load: _load,
      builder: (context, data) {
        final project = data.project;
        if (project == null || project.deleted) {
          return Scaffold(appBar: AppBar(), body: Center(child: Text(tr('Rapport introuvable.'))));
        }
        final defects = data.defects;
        final done = defects.where((d) => d.done).length;
        return Scaffold(
          appBar: AppBar(
            title: Text(project.name, style: const TextStyle(fontWeight: FontWeight.w800)),
            actions: [
              PopupMenuButton<String>(
                onSelected: (v) {
                  if (v == 'artisans') {
                    _open(ArtisansScreen(projectId: project.id));
                  } else {
                    _delete(project, defects.length);
                  }
                },
                itemBuilder: (context) => [
                  PopupMenuItem(value: 'artisans', child: Text(tr('Artisans : envoyer à chacun ses défauts'))),
                  PopupMenuItem(value: 'delete', child: Text(tr('Supprimer ce rapport'))),
                ],
              ),
            ],
          ),
          floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
          floatingActionButton: _Dock(
            onVisit: () => _open(VisitScreen(projectId: project.id, withCamera: true)),
            onVoice: () => _open(VisitScreen(projectId: project.id, withCamera: false)),
            onDefect: () => _open(AddDefectScreen(projectId: project.id)),
          ),
          body: Column(
            children: [
              SyncBanner(onSeePlans: () => _open(const AccountScreen())),
              Expanded(
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
                  children: [
                    Text(
                      defects.isEmpty
                          ? tr('Aucun défaut noté')
                          : trn(done, '{n} sur {total} corrigé', '{n} sur {total} corrigés', {'total': defects.length}) +
                              (project.client.isNotEmpty ? ', ${project.client}' : ''),
                      style: const TextStyle(color: muted),
                    ),
                    if (defects.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(4),
                        child: LinearProgressIndicator(
                          value: done / defects.length,
                          minHeight: 8,
                          color: okGreen,
                          backgroundColor: const Color(0xFFE3E7EC),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(child: OutlinedButton(onPressed: _busy ? null : _openPdf, child: Text(tr('Voir le PDF')))),
                          const SizedBox(width: 10),
                          Expanded(
                            child: FilledButton(
                              onPressed: _busy ? null : () => _share(project, defects.length - done),
                              child: Text(tr('Partager')),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      OutlinedButton.icon(
                        onPressed: () => _open(ArtisansScreen(projectId: project.id)),
                        icon: const Icon(Icons.engineering_outlined),
                        label: Text(tr('Artisans : envoyer à chacun ses défauts')),
                      ),
                      const SizedBox(height: 14),
                      SynthesisCard(project: project),
                    ] else
                      Padding(
                        padding: const EdgeInsets.all(32),
                        child: Text(
                          tr("Visite : marchez, parlez et prenez des photos, l'IA rédige les défauts. Voix : parlez, puis ajoutez des photos si vous voulez. Ou notez un seul défaut."),
                          textAlign: TextAlign.center,
                          style: const TextStyle(color: muted),
                        ),
                      ),
                    const SizedBox(height: 14),
                    for (final d in defects)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: Opacity(
                          opacity: d.done ? 0.7 : 1,
                          child: Card(
                            clipBehavior: Clip.antiAlias,
                            child: InkWell(
                              onTap: () => _open(DefectScreen(defectId: d.id)),
                              child: Padding(
                                padding: const EdgeInsets.all(12),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    PhotoView(photo: data.photos[d.id], size: 64),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            d.description.isNotEmpty
                                                ? d.description
                                                : (d.transcript.isNotEmpty ? d.transcript : tr('Défaut sans description')),
                                            maxLines: 2,
                                            overflow: TextOverflow.ellipsis,
                                            style: const TextStyle(fontWeight: FontWeight.w700),
                                          ),
                                          const SizedBox(height: 2),
                                          Text(
                                            [
                                              if (d.number > 0) '${tr('N°')} ${d.number}',
                                              d.needsAi ? tr('Classement en attente') : (lots[d.lot] ?? d.lot),
                                              if (d.location.isNotEmpty) d.location,
                                            ].join(', '),
                                            style: const TextStyle(color: muted, fontSize: 13),
                                          ),
                                          const SizedBox(height: 6),
                                          Wrap(
                                            spacing: 6,
                                            runSpacing: 4,
                                            children: [
                                              Chip2.status(d.status),
                                              if (d.severity == 'majeure' && !d.done) Chip2(severities[d.severity]!, background: accent),
                                              if (d.severity == 'bloquante' && !d.done)
                                                Chip2(severities[d.severity]!, background: warnRed, color: Colors.white),
                                              if (d.late)
                                                Chip2(tr('En retard'), background: warnRed, color: Colors.white)
                                              else if (d.dueDate.isNotEmpty && !d.done)
                                                Chip2(tr('avant le {dueDate}', {'dueDate': shortDate(d.dueDate)})),
                                              if (d.needsPhotoAi) Chip2(tr('Photo à lire')),
                                              if (d.dirty) Chip2(tr('Non envoyé')),
                                            ],
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

/// Les trois façons d'ajouter au rapport : visite, voix, un seul défaut.
class _Dock extends StatelessWidget {
  const _Dock({required this.onVisit, required this.onVoice, required this.onDefect});

  final VoidCallback onVisit;
  final VoidCallback onVoice;
  final VoidCallback onDefect;

  Widget _button(IconData icon, String label, VoidCallback onTap, {bool main = false}) => Expanded(
        flex: main ? 14 : 10,
        child: Material(
          color: main ? brand : Colors.white,
          borderRadius: BorderRadius.circular(14),
          child: InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 9),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(icon, color: main ? Colors.white : brand),
                  Text(label, style: TextStyle(color: main ? Colors.white : brand, fontWeight: FontWeight.w700)),
                ],
              ),
            ),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Material(
          elevation: 6,
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          child: Padding(
            padding: const EdgeInsets.all(6),
            child: Row(
              children: [
                _button(Icons.directions_walk, tr('Visite'), onVisit, main: true),
                _button(Icons.mic_none, tr('Voix'), onVoice),
                _button(Icons.add, tr('Un défaut'), onDefect),
              ],
            ),
          ),
        ),
      );
}
