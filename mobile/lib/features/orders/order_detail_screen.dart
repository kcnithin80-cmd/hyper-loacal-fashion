import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import '../../models/models.dart';
import '../../shared/state_widgets.dart';
import '../auth/auth_provider.dart';
import '../complaints/complaints_screen.dart';

class OrderDetailScreen extends StatefulWidget {
  final int orderId;
  final bool justReserved;

  const OrderDetailScreen({
    super.key,
    required this.orderId,
    this.justReserved = false,
  });

  @override
  State<OrderDetailScreen> createState() => _OrderDetailScreenState();
}

class _OrderDetailScreenState extends State<OrderDetailScreen> {
  OrderModel? _order;
  bool _loading = true;
  bool _cancelling = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _fetchOrder();
  }

  Future<void> _fetchOrder() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final api = context.read<AuthProvider>().apiClient.dio;
      final res = await api.get('/orders/${widget.orderId}/');
      if (!mounted) return;
      setState(() => _order = OrderModel.fromJson(res.data as Map<String, dynamic>));
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = Formatters.extractError(e));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _cancelOrder() async {
    final order = _order;
    if (order == null) return;
    setState(() => _cancelling = true);
    try {
      final api = context.read<AuthProvider>().apiClient.dio;
      final res = await api.post('/orders/${order.id}/cancel/', data: {'note': 'Cancelled by customer.'});
      if (!mounted) return;
      setState(() => _order = OrderModel.fromJson(res.data as Map<String, dynamic>));
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Reservation cancelled.')),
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
      if (mounted) setState(() => _cancelling = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_order != null ? 'Order #${_order!.orderNumber}' : 'Order')),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
          : (_error != null || _order == null)
              ? ErrorRetryView(message: _error ?? 'Order not found.', onRetry: _fetchOrder)
              : _buildDetail(_order!),
    );
  }

  Widget _buildDetail(OrderModel order) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        if (widget.justReserved)
          Container(
            padding: const EdgeInsets.all(14),
            margin: const EdgeInsets.only(bottom: 16),
            decoration: BoxDecoration(
              color: AppColors.successBg,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Text(
              'Reserved! Show the pickup code at ${order.shopName} when ready.',
              style: const TextStyle(color: AppColors.success, fontSize: 13),
            ),
          ),
        if (order.status != 'REJECTED' && order.status != 'CANCELLED')
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 18),
            margin: const EdgeInsets.only(bottom: 16),
            decoration: BoxDecoration(
              color: AppColors.charcoal,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'PICKUP CODE',
                      style: TextStyle(
                        color: AppColors.textLightMuted,
                        fontSize: 11,
                        letterSpacing: 1.5,
                      ),
                    ),
                    SizedBox(height: 2),
                    Text(
                      'Show in store when paying',
                      style: TextStyle(color: AppColors.textLightMuted, fontSize: 12),
                    ),
                  ],
                ),
                Text(
                  order.pickupCode,
                  style: const TextStyle(
                    color: AppColors.goldBright,
                    fontSize: 26,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 4,
                  ),
                ),
              ],
            ),
          ),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(order.shopName, style: AppTheme.display(size: 26)),
                    StatusChip(status: order.status, label: order.statusDisplay),
                  ],
                ),
                const SizedBox(height: 6),
                Text(order.shopAddress, style: const TextStyle(color: AppColors.textMuted, fontSize: 13)),
                Text(order.shopPhone, style: const TextStyle(color: AppColors.textMuted, fontSize: 13)),
                if (order.rejectionReason.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.dangerBg,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      'Shop note: ${order.rejectionReason}',
                      style: const TextStyle(color: AppColors.danger, fontSize: 13),
                    ),
                  ),
                ],
                const Divider(height: 24, color: AppColors.border),
                ...order.items.map(
                  (it) => Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text('${it.productName} · ${it.size} · ${it.colour} ×${it.quantity}'),
                        ),
                        Text(Formatters.inr(it.lineTotal)),
                      ],
                    ),
                  ),
                ),
                const Divider(height: 24, color: AppColors.border),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Pay at pickup', style: TextStyle(fontWeight: FontWeight.w600)),
                    Text(
                      Formatters.inr(order.totalAmount),
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        color: AppColors.goldDark,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        if (order.statusLogs.isNotEmpty) ...[
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Timeline', style: AppTheme.display(size: 22)),
                  const SizedBox(height: 10),
                  ...order.statusLogs.map(
                    (log) => Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.only(left: 12),
                      decoration: const BoxDecoration(
                        border: Border(left: BorderSide(color: AppColors.gold, width: 2)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            log.note.isNotEmpty ? '${log.toStatus} — ${log.note}' : log.toStatus,
                            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500),
                          ),
                          Text(
                            Formatters.dateTime(log.createdAt),
                            style: const TextStyle(fontSize: 11, color: AppColors.textMuted),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
        const SizedBox(height: 18),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            OutlinedButton(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => ComplaintsScreen(initialOrderId: order.id),
                ),
              ),
              style: OutlinedButton.styleFrom(shape: const StadiumBorder()),
              child: const Text('Report issue'),
            ),
            if (order.status == 'NEW')
              TextButton(
                onPressed: _cancelling ? null : _cancelOrder,
                style: TextButton.styleFrom(foregroundColor: AppColors.danger),
                child: Text(_cancelling ? 'Cancelling...' : 'Cancel reservation'),
              ),
          ],
        ),
      ],
    );
  }
}
