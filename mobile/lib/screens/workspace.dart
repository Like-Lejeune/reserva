import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../api.dart';
import '../i18n.dart';
import '../store.dart';
import '../widgets.dart';
import 'account.dart';

Map<String, String> get _roles => labels(const {
  'technicien': 'Technicien : relève les défauts',
  'ingenieur': 'Ingénieur : valide les corrections, envoie les rapports',
  'lecteur': 'Lecteur : consulte seulement',
  'admin': "Responsable : gère l'espace et l'abonnement",
});

Map<String, String> get _roleNames =>
    labels(const {'technicien': 'technicien', 'ingenieur': 'ingénieur', 'lecteur': 'lecteur', 'admin': 'responsable'});

/// Mon espace : ce qui apparaît en tête des rapports PDF (logo, coordonnées), et l'équipe.
class WorkspaceScreen extends StatefulWidget {
  const WorkspaceScreen({super.key});

  @override
  State<WorkspaceScreen> createState() => _WorkspaceScreenState();
}

class _WorkspaceScreenState extends State<WorkspaceScreen> {
  final _fields = {
    for (final k in ['name', 'phone', 'email', 'address', 'registration_no']) k: TextEditingController(),
  };
  final _memberName = TextEditingController();
  final _memberLogin = TextEditingController();
  final _memberPassword = TextEditingController();
  String _memberRole = 'technicien';

  Map<String, dynamic>? _org;
  List<Map<String, dynamic>> _members = [];
  Uint8List? _logo;
  String _error = '';
  String _saved = '';
  String _memberError = '';
  bool _memberLimit = false; // limite de l'offre atteinte : on propose les offres
  bool _busy = false;

  bool get _isAdmin => (Api.session.value?.role ?? '') == 'admin';

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    for (final c in _fields.values) {
      c.dispose();
    }
    _memberName.dispose();
    _memberLogin.dispose();
    _memberPassword.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final me = await Api.get('/me') as Map<String, dynamic>;
      final members = ((await Api.get('/org/members')) as List).cast<Map<String, dynamic>>();
      final org = Map<String, dynamic>.from(me['org'] as Map);
      for (final e in _fields.entries) {
        e.value.text = (org[e.key] ?? '') as String;
      }
      Uint8List? logo;
      if (org['has_logo'] == true) {
        try {
          logo = Uint8List.fromList(await Api.download('/org/logo'));
        } on ApiException {
          logo = null;
        }
      }
      if (!mounted) return;
      setState(() {
        _org = org;
        _members = members;
        _logo = logo;
        _error = '';
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.offline ? tr('Mon espace se gère avec une connexion.') : e.message);
    }
  }

  Future<void> _save() async {
    setState(() {
      _busy = true;
      _error = '';
      _saved = '';
    });
    try {
      await Api.request('PATCH', '/org', body: {for (final e in _fields.entries) e.key: e.value.text.trim()});
      if (mounted) setState(() => _saved = tr('Enregistré.'));
      await store.sync();
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _pickLogo() async {
    final picked = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1200, maxHeight: 1200);
    if (picked == null) return;
    setState(() => _error = '');
    try {
      await Api.putFile('/org/logo', File(picked.path));
      await _load();
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.offline ? tr('Pas de connexion.') : e.message);
    }
  }

  Future<void> _addMember() async {
    if (_memberName.text.trim().isEmpty || _memberLogin.text.trim().isEmpty || _memberPassword.text.length < 6) {
      setState(() => _memberError = tr('Remplissez le nom, le téléphone ou e-mail, et un mot de passe de 6 caractères.'));
      return;
    }
    setState(() {
      _memberError = '';
      _memberLimit = false;
    });
    try {
      await Api.post('/org/members', {
        'name': _memberName.text.trim(),
        'login': _memberLogin.text.trim(),
        'password': _memberPassword.text,
        'role': _memberRole,
      });
      _memberName.clear();
      _memberLogin.clear();
      _memberPassword.clear();
      setState(() => _memberRole = 'technicien');
      await _load();
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _memberError = e.message;
          _memberLimit = e.status == 402;
        });
      }
    }
  }

  Future<void> _remove(Map<String, dynamic> m) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(tr("Retirer {name} de l'espace ?", {'name': m['name']})),
        content: Text(tr('Cette personne ne pourra plus se connecter.')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: Text(tr('Annuler'))),
          TextButton(onPressed: () => Navigator.pop(context, true), child: Text(tr('Retirer'), style: const TextStyle(color: warnRed))),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await Api.request('DELETE', '/org/members/${m['id']}');
      await _load();
    } on ApiException catch (e) {
      if (mounted) setState(() => _memberError = e.message);
    }
  }

  void _seePlans() => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const AccountScreen()));

  Widget _card(List<Widget> children) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
          ),
        ),
      );

  Widget _field(String key, String label, {TextInputType? type, String? hint}) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: TextField(
          controller: _fields[key],
          enabled: _isAdmin,
          keyboardType: type,
          decoration: InputDecoration(labelText: label, hintText: hint),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final org = _org;
    const title = TextStyle(fontSize: 17, fontWeight: FontWeight.w800);
    final myId = Api.session.value?.user['id'];
    return Scaffold(
      appBar: AppBar(title: Text(tr('Mon espace'), style: const TextStyle(fontWeight: FontWeight.w800))),
      body: org == null
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: _error.isEmpty
                    ? const CircularProgressIndicator()
                    : Text(_error, textAlign: TextAlign.center, style: const TextStyle(color: muted)),
              ),
            )
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  _card([
                    Text(tr('En-tête de mes rapports'), style: title),
                    const SizedBox(height: 10),
                    if (org['plan'] == 'gratuit') ...[
                      Text(
                        tr("Votre logo et vos coordonnées apparaissent sur le PDF à partir de l'offre Pro."),
                        style: const TextStyle(color: muted),
                      ),
                      TextButton(onPressed: _seePlans, child: Text(tr('Voir les offres'))),
                    ],
                    Row(
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: Container(
                            width: 72,
                            height: 72,
                            color: const Color(0xFFE9ECF0),
                            alignment: Alignment.center,
                            child: _logo == null
                                ? Text(tr('Logo'), style: const TextStyle(color: muted))
                                : Image.memory(_logo!, fit: BoxFit.contain),
                          ),
                        ),
                        const SizedBox(width: 12),
                        if (_isAdmin)
                          Expanded(
                            child: OutlinedButton(
                              onPressed: _pickLogo,
                              child: Text(_logo == null ? tr('Ajouter un logo') : tr('Changer le logo')),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    _field('name', tr('Nom affiché')),
                    _field('phone', tr('Téléphone'), type: TextInputType.phone),
                    _field('email', tr('E-mail'), type: TextInputType.emailAddress),
                    _field('address', tr('Adresse'), hint: tr('Quartier, ville')),
                    _field('registration_no', tr("Numéro d'inscription ou d'agrément (facultatif)")),
                    if (_error.isNotEmpty) Text(_error, style: const TextStyle(color: warnRed)),
                    if (_saved.isNotEmpty) Text(_saved, style: const TextStyle(color: okGreen)),
                    const SizedBox(height: 6),
                    if (_isAdmin)
                      FilledButton(onPressed: _busy ? null : _save, child: Text(tr('Enregistrer')))
                    else
                      Text(
                        tr("Seul le responsable de l'espace peut modifier ces informations."),
                        style: const TextStyle(color: muted, fontSize: 13),
                      ),
                  ]),
                  _card([
                    Text(tr('Mon équipe'), style: title),
                    const SizedBox(height: 6),
                    for (final m in _members.where((m) => m['active'] != false))
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        title: Text(m['id'] == myId ? '${m['name']} ${tr('(vous)')}' : '${m['name']}'),
                        subtitle: Text('${m['login']}, ${_roleNames[m['role']] ?? m['role']}'),
                        trailing: _isAdmin && m['id'] != myId
                            ? TextButton(
                                onPressed: () => _remove(m),
                                child: Text(tr('Retirer'), style: const TextStyle(color: warnRed)),
                              )
                            : null,
                      ),
                    if (_isAdmin) ...[
                      const Divider(height: 28),
                      Text(tr('Ajouter une personne'), style: const TextStyle(fontWeight: FontWeight.w700)),
                      const SizedBox(height: 10),
                      TextField(
                        controller: _memberName,
                        textCapitalization: TextCapitalization.words,
                        decoration: InputDecoration(labelText: tr('Nom')),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _memberLogin,
                        keyboardType: TextInputType.emailAddress,
                        autocorrect: false,
                        decoration: InputDecoration(labelText: tr('Téléphone ou e-mail')),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _memberPassword,
                        decoration: InputDecoration(
                          labelText: tr('Mot de passe provisoire'),
                          helperText: tr('À lui communiquer. Il pourra le changer avec « Mot de passe oublié ».'),
                          helperMaxLines: 2,
                        ),
                      ),
                      const SizedBox(height: 12),
                      DropdownButtonFormField<String>(
                        value: _memberRole,
                        isExpanded: true,
                        decoration: InputDecoration(labelText: tr('Rôle')),
                        items: [
                          for (final e in _roles.entries)
                            DropdownMenuItem(value: e.key, child: Text(e.value, overflow: TextOverflow.ellipsis)),
                        ],
                        onChanged: (v) => setState(() => _memberRole = v ?? _memberRole),
                      ),
                      if (_memberError.isNotEmpty) ...[
                        const SizedBox(height: 10),
                        Text(_memberError, style: const TextStyle(color: warnRed)),
                        if (_memberLimit) TextButton(onPressed: _seePlans, child: Text(tr('Voir les offres'))),
                      ],
                      const SizedBox(height: 12),
                      OutlinedButton(onPressed: _addMember, child: Text(tr('Ajouter'))),
                    ],
                  ]),
                ],
              ),
            ),
    );
  }
}
