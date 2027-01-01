import 'dart:async';
import 'dart:io';

import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:speech_to_text/speech_to_text.dart';
import 'package:wakelock_plus/wakelock_plus.dart';

import '../i18n.dart';
import '../models.dart';
import '../store.dart';
import '../visit.dart';
import '../widgets.dart';

enum _Step { ready, live, thinking, review, saving }

/// Visite parlée. On démarre, on marche, on dit ce qui ne va pas ; les photos sont facultatives.
/// À la fin, l'IA sépare les remarques, y rattache les photos prises au même moment, et relit tout à voix haute.
/// Deux entrées : « Visite » (caméra ouverte) et « Voix » (voix seule, photos ajoutées ensuite si on veut).
class VisitScreen extends StatefulWidget {
  const VisitScreen({super.key, required this.projectId, required this.withCamera});

  final String projectId;
  final bool withCamera;

  @override
  State<VisitScreen> createState() => _VisitScreenState();
}

class _VisitScreenState extends State<VisitScreen> with WidgetsBindingObserver {
  final _speech = SpeechToText();
  final _tts = FlutterTts();
  final _typed = TextEditingController();
  late VisitDraft _visit = VisitDraft(widget.projectId, DateTime.now().millisecondsSinceEpoch);
  _Step _step = _Step.ready;
  bool _found = false; // une visite inachevée attend sur ce téléphone
  bool _canDictate = true;
  bool _wanted = false; // le technicien veut être écouté
  bool _starting = false;
  bool _resumeMic = false; // interrompu par un appel ou l'appareil photo : on reprend au retour
  bool _speaking = false;
  int _reading = 0; // change à chaque lecture : arrête la précédente
  String _partial = '';
  double _partialStart = 0;
  String _message = '';
  Timer? _timer;
  CameraController? _camera;

  List<Remark> get _remarks => _visit.remarks ?? [];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    VisitDraft.load(widget.projectId).then((saved) {
      if (saved != null && mounted) {
        setState(() {
          _visit = saved;
          _found = true;
        });
      }
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _wanted = false;
    _timer?.cancel();
    unawaited(_speech.cancel());
    unawaited(_tts.stop());
    unawaited(_camera?.dispose());
    unawaited(WakelockPlus.disable());
    _typed.dispose();
    super.dispose();
  }

  /// Un appel ou une autre application : on rend la caméra et le micro, on les reprend au retour.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (_step != _Step.live) return;
    if (state == AppLifecycleState.paused) {
      final camera = _camera;
      setState(() => _camera = null);
      unawaited(camera?.dispose());
      _resumeMic = _wanted;
      unawaited(_pauseMic());
    } else if (state == AppLifecycleState.resumed) {
      if (_resumeMic) unawaited(_startMic());
      _resumeMic = false;
      if (widget.withCamera && _camera == null) unawaited(_openCamera());
    }
  }

  // ---------- caméra et micro ----------

  Future<void> _openCamera() async {
    try {
      final all = await availableCameras();
      final back = all.firstWhere((c) => c.lensDirection == CameraLensDirection.back, orElse: () => all.first);
      final controller = CameraController(back, ResolutionPreset.veryHigh, enableAudio: false);
      await controller.initialize();
      if (!mounted || _step != _Step.live) return controller.dispose();
      setState(() => _camera = controller);
    } catch (_) {
      // Caméra refusée ou absente : le bouton photo ouvre l'appareil photo du téléphone.
    }
  }

  Future<void> _startMic() async {
    final ok = await _speech.initialize();
    // L'écoute est partagée par toute l'application : on branche cet écran à chaque fois.
    _speech.statusListener = null;
    _speech.errorListener = (e) {
      // Silence ou mot non compris : l'écoute reprend toute seule. Le reste est signalé.
      if (!mounted || !_wanted) return;
      if (e.errorMsg.contains('network') || e.errorMsg.contains('permission')) {
        setState(() {
          _wanted = false;
          _message = e.errorMsg.contains('network')
              ? tr('La dictée a besoin du réseau sur ce téléphone. Écrivez vos remarques en attendant.')
              : tr("Le micro n'est pas autorisé. Autorisez-le dans les réglages du téléphone, ou écrivez vos remarques.");
        });
      }
    };
    if (!mounted) return;
    setState(() {
      _canDictate = ok;
      _wanted = ok;
      _message = ok ? '' : tr("La dictée n'est pas disponible sur ce téléphone. Écrivez vos remarques.");
    });
    if (ok) await _listenOnce();
  }

  /// Le téléphone coupe l'écoute à chaque silence ; la minuterie la relance.
  Future<void> _listenOnce() async {
    if (_starting || !_wanted || _speech.isListening) return;
    _starting = true;
    _commit();
    try {
      await _speech.listen(
        localeId: isEnglish ? 'en_US' : 'fr_FR',
        listenFor: const Duration(minutes: 5),
        pauseFor: const Duration(seconds: 4),
        listenOptions: SpeechListenOptions(partialResults: true, listenMode: ListenMode.dictation),
        onResult: (result) {
          if (!mounted || _step == _Step.review) return;
          if (_partial.isEmpty) _partialStart = _visit.now;
          setState(() => _partial = result.recognizedWords.trim());
          if (result.finalResult) _commit();
        },
      );
    } catch (_) {
      // occupé : la minuterie réessaiera
    } finally {
      _starting = false;
    }
  }

  /// La phrase en cours devient une phrase de la visite, aussitôt gardée sur le téléphone.
  void _commit() {
    if (_partial.isEmpty) return;
    _visit.segments.add(Spoken(_partial, _partialStart, _visit.now));
    _partial = '';
    unawaited(_visit.keep());
    if (mounted) setState(() {});
  }

  Future<void> _pauseMic() async {
    _wanted = false;
    await _speech.stop();
    // La dernière phrase arrive parfois juste après l'arrêt.
    for (var i = 0; i < 10 && _partial.isNotEmpty; i++) {
      await Future<void>.delayed(const Duration(milliseconds: 100));
    }
    _commit();
    if (mounted) setState(() {});
  }

  // ---------- déroulé ----------

  Future<void> _begin({required bool fresh}) async {
    if (fresh) {
      _visit = VisitDraft(widget.projectId, DateTime.now().millisecondsSinceEpoch);
    } else if (_visit.remarks != null) {
      setState(() => _step = _Step.review);
      return;
    }
    setState(() {
      _found = false;
      _step = _Step.live;
    });
    unawaited(WakelockPlus.enable()); // l'écran reste allumé pendant la visite
    _timer = Timer.periodic(const Duration(milliseconds: 500), (_) {
      if (!mounted) return;
      setState(() {});
      unawaited(_listenOnce());
    });
    await _startMic(); // l'autorisation du micro d'abord : Android n'en demande qu'une à la fois
    if (widget.withCamera && mounted) await _openCamera();
  }

  void _addTyped() {
    final text = _typed.text.trim();
    if (text.isEmpty) return;
    setState(() => _visit.segments.add(Spoken(text, _visit.now, _visit.now)));
    _typed.clear();
    unawaited(_visit.keep());
  }

  Future<Shot?> _shoot({bool native = false}) async {
    String? path;
    final camera = _camera;
    if (camera != null && !native) {
      if (camera.value.isTakingPicture) return null;
      try {
        unawaited(HapticFeedback.mediumImpact());
        path = (await camera.takePicture()).path;
      } catch (_) {
        return null;
      }
    } else {
      path = (await ImagePicker().pickImage(source: ImageSource.camera, maxWidth: 1600, maxHeight: 1600, imageQuality: 80))?.path;
    }
    if (path == null) return null;
    final shot = await _visit.addShot(path);
    if (mounted) setState(() {});
    return shot;
  }

  Future<void> _finish() async {
    setState(() => _step = _Step.thinking);
    _timer?.cancel();
    await _pauseMic();
    final camera = _camera;
    _camera = null;
    await camera?.dispose();
    unawaited(WakelockPlus.disable());
    final notice = await _visit.analyze();
    if (!mounted) return;
    setState(() {
      _message = notice;
      _step = _Step.review;
    });
    if (_remarks.isNotEmpty) unawaited(_aloud());
  }

  /// Voix du téléphone : gratuite, et sans réseau sur la plupart des appareils.
  Future<void> _aloud() async {
    final mine = ++_reading;
    setState(() => _speaking = true);
    try {
      await _tts.setLanguage(isEnglish ? 'en-US' : 'fr-FR');
      await _tts.awaitSpeakCompletion(true);
      for (final line in readAloudLines(_remarks)) {
        if (!mounted || mine != _reading) return;
        await _tts.speak(line);
      }
    } catch (_) {
      // pas de voix installée : le texte reste à l'écran
    }
    if (mounted && mine == _reading) setState(() => _speaking = false);
  }

  Future<void> _hush() async {
    _reading++;
    await _tts.stop();
    if (mounted) setState(() => _speaking = false);
  }

  void _change(void Function() edit) {
    setState(edit);
    unawaited(_visit.keep());
  }

  /// Déplace une photo vers une autre remarque ; « new » en crée une ; « none » l'enlève.
  void _move(String shotId, String to) => _change(() {
        for (final r in _remarks) {
          r.photos.remove(shotId);
        }
        if (to == 'new') {
          _remarks.add(Remark(photos: [shotId]));
        } else if (to != 'none') {
          _remarks.firstWhere((r) => r.key == to).photos.add(shotId);
        }
      });

  Future<void> _save() async {
    setState(() => _step = _Step.saving);
    await _hush();
    await store.saveVisit(_visit);
    if (mounted) Navigator.of(context).pop();
  }

  Future<void> _discard() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(tr('Effacer cette visite ?')),
        content: Text(tr('Les remarques et les photos non enregistrées seront perdues.')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: Text(tr('Annuler'))),
          TextButton(onPressed: () => Navigator.pop(context, true), child: Text(tr('Effacer'), style: const TextStyle(color: warnRed))),
        ],
      ),
    );
    if (ok != true) return;
    await _visit.drop();
    if (mounted) Navigator.of(context).pop();
  }

  // ---------- écran ----------

  String _clock(double s) => '${s ~/ 60}:${(s.floor() % 60).toString().padLeft(2, '0')}';

  Widget _card(List<Widget> children) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final reviewing = _step == _Step.review || _step == _Step.saving;
    final title = reviewing ? tr('Relire la visite') : (widget.withCamera ? tr('Visite') : tr('Voix'));
    return Scaffold(
      appBar: AppBar(
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w800)),
        actions: [
          if (_step == _Step.live)
            Padding(
              padding: const EdgeInsets.only(right: 16),
              child: Center(child: Text(_clock(_visit.now), style: const TextStyle(fontWeight: FontWeight.w700))),
            ),
        ],
      ),
      body: SafeArea(
        child: switch (_step) {
          _Step.ready => _ready(),
          _Step.live => _live(),
          _Step.thinking => Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [const CircularProgressIndicator(), const SizedBox(height: 16), Text(tr("L'IA analyse votre visite…"))],
              ),
            ),
          _ => _review(),
        },
      ),
    );
  }

  Widget _ready() {
    if (_found) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _card([
            Text(tr("Une visite n'est pas terminée"), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
            const SizedBox(height: 6),
            Text(
              tr('{phrases} phrase(s) et {photos} photo(s) sont gardées sur ce téléphone.',
                  {'phrases': _visit.segments.length, 'photos': _visit.shots.length}),
              style: const TextStyle(color: muted),
            ),
            const SizedBox(height: 12),
            FilledButton(onPressed: () => _begin(fresh: false), child: Text(tr('La reprendre'))),
            TextButton(onPressed: _discard, child: Text(tr("L'effacer"), style: const TextStyle(color: warnRed))),
          ]),
        ],
      );
    }
    final how = [
      widget.withCamera ? tr('Marchez et dites la pièce, puis ce qui ne va pas.') : tr('Dites la pièce, puis ce qui ne va pas.'),
      widget.withCamera
          ? tr('Prenez une photo quand vous voulez : elle sera jointe à la remarque du moment.')
          : tr('Parlez aussi longtemps que vous voulez, sans rien toucher.'),
      tr("À la fin, l'IA sépare vos remarques et vous les relit. Vous corrigez et ajoutez des photos si besoin."),
    ];
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _card([
          for (final (i, line) in how.indexed)
            Padding(padding: const EdgeInsets.symmetric(vertical: 5), child: Text('${i + 1}. $line', style: const TextStyle(height: 1.4))),
        ]),
        FilledButton.icon(
          onPressed: () => _begin(fresh: true),
          icon: const Icon(Icons.mic_none),
          label: Text(widget.withCamera ? tr('Démarrer la visite') : tr('Commencer à parler')),
        ),
      ],
    );
  }

  Widget _live() {
    final camera = _camera;
    final last = _visit.segments.length > 4 ? _visit.segments.sublist(_visit.segments.length - 4) : _visit.segments;
    final empty = _visit.segments.isEmpty && _visit.shots.isEmpty && _partial.isEmpty;
    return Column(
      children: [
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
            children: [
              Row(
                children: [
                  Icon(Icons.circle, size: 14, color: _wanted ? warnRed : muted),
                  const SizedBox(width: 8),
                  Text(_wanted ? tr('Je vous écoute') : tr('Micro en pause'), style: const TextStyle(fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 10),
              if (camera != null && camera.value.isInitialized) ...[
                ClipRRect(
                  borderRadius: BorderRadius.circular(16),
                  child: SizedBox(
                    height: MediaQuery.of(context).size.height * 0.4,
                    child: FittedBox(
                      fit: BoxFit.cover,
                      child: SizedBox(
                        width: 300,
                        height: 300 * camera.value.aspectRatio,
                        child: CameraPreview(camera),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 12),
              ],
              if (_message.isNotEmpty)
                Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(_message, style: const TextStyle(color: warnRed))),
              if (_visit.segments.isEmpty && _partial.isEmpty)
                Text(
                  tr("Dites la pièce, puis ce qui ne va pas. Par exemple : « Cuisine. Fuite sous l'évier. Carreau cassé près de la porte. »"),
                  style: const TextStyle(color: muted),
                ),
              for (final s in last)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Text('${_clock(s.start)}  ${s.text}', style: const TextStyle(height: 1.35)),
                ),
              if (_partial.isNotEmpty) Text('$_partial…', style: const TextStyle(color: muted)),
              const SizedBox(height: 10),
              TextField(
                controller: _typed,
                textCapitalization: TextCapitalization.sentences,
                onSubmitted: (_) => _addTyped(),
                decoration: InputDecoration(
                  hintText: tr('Ou écrivez une remarque'),
                  suffixIcon: IconButton(icon: const Icon(Icons.send_outlined), tooltip: tr('Ajouter'), onPressed: _addTyped),
                ),
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 6, 16, 14),
          child: Row(
            children: [
              Expanded(
                child: _canDictate
                    ? OutlinedButton(onPressed: _wanted ? _pauseMic : _startMic, child: Text(_wanted ? tr('Pause') : tr('Reprendre')))
                    : const SizedBox.shrink(),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                child: Badge(
                  isLabelVisible: _visit.shots.isNotEmpty,
                  label: Text('${_visit.shots.length}'),
                  child: IconButton.filled(
                    onPressed: _shoot,
                    tooltip: tr('Prendre une photo'),
                    iconSize: 34,
                    padding: const EdgeInsets.all(18),
                    style: IconButton.styleFrom(backgroundColor: brand, foregroundColor: Colors.white),
                    icon: const Icon(Icons.photo_camera_outlined),
                  ),
                ),
              ),
              Expanded(child: FilledButton(onPressed: empty ? null : _finish, child: Text(tr('Terminer')))),
            ],
          ),
        ),
      ],
    );
  }

  Widget _shotView(Remark r, String id) {
    final found = _visit.shots.where((s) => s.id == id);
    if (found.isEmpty) return const SizedBox.shrink();
    return PopupMenuButton<String>(
      tooltip: tr('Déplacer la photo'),
      onSelected: (to) => _move(id, to),
      itemBuilder: (context) => [
        for (final (k, x) in _remarks.indexed)
          if (x.key != r.key) PopupMenuItem(value: x.key, child: Text(tr('Vers la remarque {n}', {'n': k + 1}))),
        PopupMenuItem(value: 'new', child: Text(tr('Nouvelle remarque'))),
        PopupMenuItem(value: 'none', child: Text(tr('Enlever la photo'))),
      ],
      child: ClipRRect(
        borderRadius: BorderRadius.circular(10),
        child: Image.file(File(found.first.path), width: 116, height: 87, fit: BoxFit.cover, cacheWidth: 350),
      ),
    );
  }

  Widget _remarkCard(int i, Remark r) => KeyedSubtree(
        key: ValueKey(r.key),
        child: _card([
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(tr('Remarque {n}', {'n': i + 1}), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
              TextButton(
                onPressed: () => _change(() => _remarks.remove(r)),
                child: Text(tr('Retirer'), style: const TextStyle(color: warnRed)),
              ),
            ],
          ),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              for (final id in r.photos) _shotView(r, id),
              SizedBox(
                width: 116,
                height: 87,
                child: OutlinedButton(
                  onPressed: () async {
                    final shot = await _shoot(native: true);
                    if (shot != null && mounted) _change(() => r.photos.add(shot.id));
                  },
                  child: Text(tr('+ Photo')),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          TextFormField(
            initialValue: r.description,
            minLines: 1,
            maxLines: 4,
            textCapitalization: TextCapitalization.sentences,
            decoration: InputDecoration(
              labelText: tr('Description'),
              hintText: r.photos.isEmpty ? null : tr("Sans texte, l'IA lira la photo"),
            ),
            onChanged: (x) => _change(() => r.description = x),
          ),
          const SizedBox(height: 12),
          TextFormField(
            initialValue: r.location,
            decoration: InputDecoration(labelText: tr('Lieu'), hintText: tr('Ex. Cuisine')),
            onChanged: (x) => _change(() => r.location = x),
          ),
          const SizedBox(height: 12),
          if (r.needsAi)
            Text(tr('Classement en attente de connexion'), style: const TextStyle(color: muted, fontSize: 13))
          else ...[
            DropdownButtonFormField<String>(
              value: lots.containsKey(r.lot) ? r.lot : 'autre',
              isExpanded: true,
              decoration: InputDecoration(labelText: tr('Corps de métier')),
              items: [for (final e in lots.entries) DropdownMenuItem(value: e.key, child: Text(e.value))],
              onChanged: (x) => _change(() => r.lot = x ?? r.lot),
            ),
            const SizedBox(height: 12),
            SegmentedButton<String>(
              showSelectedIcon: false,
              segments: [for (final e in severities.entries) ButtonSegment(value: e.key, label: Text(e.value))],
              selected: {r.severity},
              onSelectionChanged: (s) => _change(() => r.severity = s.first),
            ),
            if (r.action.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Text('${tr('Travail à faire')} : ${r.action}', style: const TextStyle(color: muted, fontSize: 13)),
              ),
          ],
        ]),
      );

  Widget _review() {
    final busy = _step == _Step.saving;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(trn(_remarks.length, '{n} remarque', '{n} remarques'), style: const TextStyle(fontWeight: FontWeight.w700)),
            if (_remarks.isNotEmpty)
              TextButton.icon(
                onPressed: _speaking ? _hush : _aloud,
                icon: Icon(_speaking ? Icons.stop : Icons.volume_up_outlined),
                label: Text(_speaking ? tr('Arrêter la lecture') : tr('Écouter')),
              ),
          ],
        ),
        if (_message.isNotEmpty)
          Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(_message, style: const TextStyle(color: muted))),
        const SizedBox(height: 6),
        if (_remarks.isEmpty)
          Padding(
            padding: const EdgeInsets.all(24),
            child: Text(tr('Aucun défaut reconnu dans cette visite.'), textAlign: TextAlign.center, style: const TextStyle(color: muted)),
          ),
        for (final (i, r) in _remarks.indexed) _remarkCard(i, r),
        if (_visit.ignored.isNotEmpty)
          _card([
            Text(tr('Phrases non retenues'), style: const TextStyle(fontWeight: FontWeight.w800)),
            for (final text in _visit.ignored)
              Row(
                children: [
                  Expanded(child: Text(text, style: const TextStyle(color: muted))),
                  TextButton(
                    onPressed: () => _change(() {
                      _visit.ignored = [..._visit.ignored]..remove(text);
                      _remarks.add(Remark(description: text, transcript: text, needsAi: true));
                    }),
                    child: Text(tr('Ajouter')),
                  ),
                ],
              ),
          ]),
        FilledButton(
          onPressed: busy || _remarks.isEmpty ? null : _save,
          child: Text(trn(_remarks.length, 'Enregistrer {n} remarque', 'Enregistrer {n} remarques')),
        ),
        const SizedBox(height: 10),
        OutlinedButton(onPressed: busy ? null : () => _change(() => _remarks.add(Remark())), child: Text(tr('Ajouter une remarque'))),
        TextButton(onPressed: busy ? null : _discard, child: Text(tr('Effacer la visite'), style: const TextStyle(color: warnRed))),
      ],
    );
  }
}
