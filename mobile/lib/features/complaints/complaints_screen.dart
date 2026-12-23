import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import '../../models/models.dart';
import '../../shared/state_widgets.dart';
import '../auth/auth_provider.dart';

class ComplaintsScreen extends StatefulWidget {
  final int? initialOrderId;

  const ComplaintsScreen({super.key, this.initialOrderId});

  @override
  State<ComplaintsScreen> createState() => _ComplaintsScreenState();
}

class _ComplaintsScreenState extends State<ComplaintsScreen> {
  final _subjectCtrl = TextEditingController();
  final _descCtrl = TextEditingController();
  List<ComplaintModel> _items = [];
  bool _loading = true;
  bool _submitting = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  @override
  void dispose() {
    _subjectCtrl.dispose();
    _descCtrl.dispose();
    super.dispose();
  }

  Future<void> _fetch() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final api = context.read<AuthProvider>().apiClient.dio;
      final res = await api.get('/complaints/');
      final data = res.data as Map<String, dynamic>;
      if (!mounted) return;
      setState(() {
        _items = ((data['results'] as List<dynamic>?) ?? [])
            .map((e) => ComplaintModel.fromJson(e as Map<String, dynamic>))
            .toList();
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = Formatters.extractError(e));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _submit() async {
    if (_subjectCtrl.text.trim().isEmpty || _descCtrl.text.trim().isEmpty) return;
    setState(() => _submitting = true);
    try {
      final api = context.read<AuthProvider>().apiClient.dio;
      final payload = <String, dynamic>{
        'subject': _subjectCtrl.text.trim(),
        'description': _descCtrl.text.trim(),
      };
      if (widget.initialOrderId != null) {
        payload['order'] = widget.initialOrderId;
      }
      final res = await api.post('/complaints/', data: payload);
      final created = ComplaintModel.fromJson(res.data as Map<String, dynamic>);
      if (!mounted) return;
      setState(() => _items = [created, ..._items]);
      _subjectCtrl.clear();
      _descCtrl.clear();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Complaint submitted for admin review.')),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: AppColors.danger,
          content: Text(Formatters.extractError(e)),
        ),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Support & complaints')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text('Raise a complaint', style: AppTheme.display(size: 24)),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _subjectCtrl,
                    decoration: const InputDecoration(labelText: 'Subject'),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _descCtrl,
                    maxLines: 3,
                    decoration: const InputDecoration(labelText: 'Details'),
                  ),
                  const SizedBox(height: 14),
                  ElevatedButton(
                    onPressed: _submitting ? null : _submit,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.gold,
                      foregroundColor: AppColors.charcoal,
                      shape: const StadiumBorder(),
                    ),
                    child: Text(_submitting ? 'Submitting...' : 'Submit report'),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 22),
          Text('Past reports', style: AppTheme.display(size: 24)),
          const SizedBox(height: 10),
          if (_loading)
            const Center(child: CircularProgressIndicator(color: AppColors.gold))
          else if (_error != null)
            ErrorRetryView(message: _error!, onRetry: _fetch)
          else if (_items.isEmpty)
            const EmptyStateView(title: 'No reports filed')
          else
            ..._items.map(
              (c) => Card(
                margin: const EdgeInsets.only(bottom: 12),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(c.subject, style: const TextStyle(fontWeight: FontWeight.w600)),
                          ),
                          StatusChip(status: c.status, label: c.statusDisplay),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(c.description, style: const TextStyle(fontSize: 13, color: AppColors.textMuted)),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
