/// Mode visite : ce qui est dit et photographié sur le chantier, puis rangé en remarques.
/// Même logique que web/src/lib/visit.ts.
library;

import 'dart:convert';
import 'dart:io';

import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:uuid/uuid.dart';

import 'api.dart';
import 'i18n.dart';
import 'models.dart';

const _uuid = Uuid();

/// Une phrase dite, avec son moment en secondes depuis le début de la visite.
class Spoken {
  Spoken(this.text, this.start, this.end);
  final String text;
  final double start;
  final double end;

  factory Spoken.fromJson(Map<String, dynamic> j) =>
      Spoken(j['text'] as String, (j['start'] as num).toDouble(), (j['end'] as num).toDouble());
  Map<String, Object?> toJson() => {'text': text, 'start': start, 'end': end};
}

class Shot {
  Shot(this.id, this.path, this.at);
  final String id;
  final String path;
  final double at;

  factory Shot.fromJson(Map<String, dynamic> j) => Shot(j['id'] as String, j['path'] as String, (j['at'] as num).toDouble());
  Map<String, Object?> toJson() => {'id': id, 'path': path, 'at': at};
}

class Remark {
  Remark({
    String? key,
    this.location = '',
    this.lot = 'autre',
    this.description = '',
    this.action = '',
    this.severity = 'mineure',
    this.dueInDays = 15,
    this.transcript = '',
    this.start = 0,
    this.end = 0,
    this.needsAi = false,
    List<String>? photos,
  })  : key = key ?? _uuid.v4(),
        photos = photos ?? [];

  final String key;
  String location;
  String lot;
  String description;
  String action;
  String severity;
  int dueInDays;
  String transcript;
  double start;
  double end;

  /// Sans réseau : la phrase est gardée telle quelle, l'IA la classera à l'envoi.
  bool needsAi;
  List<String> photos;

  factory Remark.fromJson(Map<String, dynamic> j) => Remark(
        key: j['key'] as String?,
        location: (j['location'] ?? '') as String,
        lot: (j['lot'] ?? 'autre') as String,
        description: (j['description'] ?? '') as String,
        action: (j['action'] ?? '') as String,
        severity: (j['severity'] ?? 'mineure') as String,
        dueInDays: ((j['due_in_days'] ?? 15) as num).toInt(),
        transcript: (j['transcript'] ?? '') as String,
        start: ((j['start'] ?? 0) as num).toDouble(),
        end: ((j['end'] ?? 0) as num).toDouble(),
        needsAi: j['needs_ai'] == true,
        photos: ((j['photos'] ?? <dynamic>[]) as List).cast<String>().toList(),
      );

  Map<String, Object?> toJson() => {
        'key': key,
        'location': location,
        'lot': lot,
        'description': description,
        'action': action,
        'severity': severity,
        'due_in_days': dueInDays,
        'transcript': transcript,
        'start': start,
        'end': end,
        'needs_ai': needsAi,
        'photos': photos,
      };
}

/// La visite en cours, gardée au fur et à mesure : un appel ou une batterie vide ne fait rien perdre.
class VisitDraft {
  VisitDraft(this.projectId, this.startedAt);

  final String projectId;
  final int startedAt; // millisecondes
  final List<Spoken> segments = [];
  final List<Shot> shots = [];

  /// Présent une fois la visite analysée : on reprend alors à la relecture.
  List<Remark>? remarks;
  List<String> ignored = [];

  double get now => (DateTime.now().millisecondsSinceEpoch - startedAt) / 1000;

  static Future<Directory> _dir(String projectId) async {
    final owner = Api.session.value?.orgId ?? 'anonyme';
    final base = await getApplicationDocumentsDirectory();
    return Directory(p.join(base.path, 'visites_$owner', projectId));
  }

  static Future<VisitDraft?> load(String projectId) async {
    final file = File(p.join((await _dir(projectId)).path, 'visite.json'));
    if (!file.existsSync()) return null;
    try {
      final j = jsonDecode(await file.readAsString()) as Map<String, dynamic>;
      final v = VisitDraft(projectId, j['started_at'] as int);
      v.segments.addAll((j['segments'] as List).map((e) => Spoken.fromJson(e as Map<String, dynamic>)));
      v.shots.addAll((j['shots'] as List).map((e) => Shot.fromJson(e as Map<String, dynamic>)));
      v.remarks = (j['remarks'] as List?)?.map((e) => Remark.fromJson(e as Map<String, dynamic>)).toList();
      v.ignored = ((j['ignored'] ?? <dynamic>[]) as List).cast<String>().toList();
      return v;
    } catch (_) {
      return null; // fichier abîmé : on repart de zéro
    }
  }

  Future<void> _writing = Future<void>.value();

  /// Écritures l'une après l'autre, chacune dans un fichier temporaire puis renommé.
  Future<void> keep() => _writing = _writing.then((_) async {
        final dir = await _dir(projectId);
        await dir.create(recursive: true);
        final temp = File(p.join(dir.path, 'visite.tmp'));
        await temp.writeAsString(jsonEncode({
          'started_at': startedAt,
          'segments': segments.map((s) => s.toJson()).toList(),
          'shots': shots.map((s) => s.toJson()).toList(),
          'remarks': remarks?.map((r) => r.toJson()).toList(),
          'ignored': ignored,
        }));
        await temp.rename(p.join(dir.path, 'visite.json'));
      });

  Future<Shot> addShot(String sourcePath) async {
    final at = now;
    final dir = await _dir(projectId);
    await dir.create(recursive: true);
    final id = _uuid.v4();
    final target = p.join(dir.path, '$id.jpg');
    await File(sourcePath).copy(target);
    final shot = Shot(id, target, at);
    shots.add(shot);
    await keep();
    return shot;
  }

  Future<void> drop() async {
    await _writing;
    final dir = await _dir(projectId);
    if (dir.existsSync()) await dir.delete(recursive: true);
  }

  /// L'IA sépare et rédige les remarques. Sans réseau, chaque phrase devient une remarque, classée plus tard.
  /// Rend un message à afficher, souvent vide.
  Future<String> analyze() async {
    var notice = '';
    var found = <Remark>[];
    ignored = [];
    if (segments.isNotEmpty) {
      try {
        final res = await Api.post('/ai/visit', {'segments': segments.map((s) => s.toJson()).toList()}) as Map<String, dynamic>;
        found = (res['drafts'] as List).map((e) => Remark.fromJson(e as Map<String, dynamic>)).toList();
        ignored = (res['ignored'] as List).cast<String>().toList();
        notice = (res['notice'] ?? '') as String;
      } on ApiException {
        found = [
          for (final s in segments) Remark(description: s.text, transcript: s.text, start: s.start, end: s.end, needsAi: true),
        ];
        notice = tr("Analyse impossible pour le moment : vos phrases sont gardées telles quelles. L'IA les classera à l'envoi.");
      }
    }
    remarks = placeShots(found, shots);
    await keep();
    return notice;
  }
}

/// Chaque photo va à la remarque dite au même moment, sinon à la plus proche dans le temps :
/// on photographie souvent juste avant ou juste après avoir parlé. À égalité, la remarque déjà dite l'emporte.
List<Remark> placeShots(List<Remark> remarks, List<Shot> shots) {
  // Rien n'a été dit : une remarque par photo.
  if (remarks.isEmpty) return [for (final s in shots) Remark(start: s.at, end: s.at, photos: [s.id])];
  for (final shot in shots) {
    var best = remarks.first;
    var gap = double.infinity;
    for (final r in remarks) {
      final d = shot.at < r.start ? r.start - shot.at : (shot.at > r.end ? shot.at - r.end : 0.0);
      if (d < gap) {
        gap = d;
        best = r;
      }
    }
    best.photos.add(shot.id);
  }
  return remarks;
}

/// Ce que l'assistant dit à voix haute : ce qu'il a compris, et ce qui manque.
List<String> readAloudLines(List<Remark> remarks) {
  final lines = [
    remarks.isEmpty ? tr("Je n'ai noté aucune remarque.") : trn(remarks.length, "J'ai noté {n} remarque.", "J'ai noté {n} remarques."),
  ];
  for (final (i, r) in remarks.indexed) {
    final said = (r.description.isEmpty ? tr('Photo sans commentaire') : r.description).replaceAll(RegExp(r'[.\s]+$'), '');
    lines.add([
      tr('Remarque {n}.', {'n': i + 1}),
      if (r.location.isNotEmpty) '${r.location}.',
      '$said.',
      if (!r.needsAi && r.description.isNotEmpty && r.lot != 'autre') '${lots[r.lot]}.',
      if (!r.needsAi && r.description.isNotEmpty && r.severity != 'mineure') '${severities[r.severity]}.',
    ].join(' '));
  }
  String where(bool Function(Remark) test) => [
        for (final (i, r) in remarks.indexed)
          if (test(r)) '${i + 1}',
      ].join(', ');
  final noPlace = where((r) => r.location.isEmpty && !r.needsAi);
  final noPhoto = where((r) => r.photos.isEmpty);
  if (noPlace.isNotEmpty) lines.add(tr('Il manque le lieu pour : {list}.', {'list': noPlace}));
  if (noPhoto.isNotEmpty) lines.add(tr('Sans photo : {list}. Vous pouvez en ajouter.', {'list': noPhoto}));
  return lines;
}
