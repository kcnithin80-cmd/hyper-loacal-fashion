import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import '../../models/models.dart';
import '../../shared/state_widgets.dart';
import '../auth/auth_provider.dart';
import '../auth/auth_screen.dart';
import '../cart/cart_provider.dart';
import '../complaints/complaints_screen.dart';
import 'order_detail_screen.dart';

class OrdersScreen extends StatefulWidget {
  const OrdersScreen({super.key});

  @override
  State<OrdersScreen> createState() => _OrdersScreenState();
}

class _OrdersScreenState extends State<OrdersScreen> {
  List<OrderModel> _orders = [];
  bool _loading = false;
  String? _error;
  bool _fetchedForAuth = false;

  Future<void> _fetchOrders() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final api = context.read<AuthProvider>().apiClient.dio;
      final res = await api.get('/orders/');
      final data = res.data as Map<String, dynamic>;
      if (!mounted) return;
      setState(() {
        _orders = ((data['results'] as List<dynamic>?) ?? [])
            .map((e) => OrderModel.fromJson(e as Map<String, dynamic>))
            .toList();
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = Formatters.extractError(e));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    if (!auth.isAuthenticated) {
      _fetchedForAuth = false;
      return SafeArea(
        child: EmptyStateView(
          icon: Icons.receipt_long_outlined,
          title: 'Sign in to track orders',
          message: 'See reservation status and 6-digit pickup codes.',
          action: ElevatedButton(
            onPressed: () async {
              final ok = await Navigator.of(context).push<bool>(
                MaterialPageRoute(builder: (_) => const AuthScreen()),
              );
              if (ok == true) _fetchOrders();
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.gold,
              foregroundColor: AppColors.charcoal,
              shape: const StadiumBorder(),
            ),
            child: const Text('Sign in'),
          ),
        ),
      );
    }

    if (!_fetchedForAuth) {
      _fetchedForAuth = true;
      WidgetsBinding.instance.addPostFrameCallback((_) => _fetchOrders());
    }

    return SafeArea(
      child: RefreshIndicator(
        color: AppColors.goldDark,
        onRefresh: _fetchOrders,
        child: _loading
            ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
            : _error != null
                ? ErrorRetryView(message: _error!, onRetry: _fetchOrders)
                : ListView(
                    padding: const EdgeInsets.all(20),
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('Your orders', style: AppTheme.display(size: 36)),
                          PopupMenuButton<String>(
                            icon: const Icon(Icons.account_circle_outlined),
                            onSelected: (val) async {
                              if (val == 'support') {
                                Navigator.of(context).push(
                                  MaterialPageRoute(builder: (_) => const ComplaintsScreen()),
                                );
                              } else if (val == 'logout') {
                                await context.read<AuthProvider>().logout();
                                if (context.mounted) {
                                  context.read<CartProvider>().clearLocal();
                                }
                              }
                            },
                            itemBuilder: (_) => const [
                              PopupMenuItem(value: 'support', child: Text('Support & complaints')),
                              PopupMenuItem(value: 'logout', child: Text('Sign out')),
                            ],
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      if (_orders.isEmpty)
                        const EmptyStateView(
                          icon: Icons.receipt_long_outlined,
                          title: 'No pickup orders yet',
                          message: 'Reserve an item from Explore to pick it up in store.',
                        )
                      else
                        ..._orders.map(
                          (order) => Padding(
                            padding: const EdgeInsets.only(bottom: 14),
                            child: InkWell(
                              borderRadius: BorderRadius.circular(18),
                              onTap: () => Navigator.of(context).push(
                                MaterialPageRoute(
                                  builder: (_) => OrderDetailScreen(orderId: order.id),
                                ),
                              ),
                              child: Card(
                                child: Padding(
                                  padding: const EdgeInsets.all(18),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                        children: [
                                          Text(
                                            '#${order.orderNumber} · ${order.shopName}',
                                            style: const TextStyle(fontWeight: FontWeight.w600),
                                          ),
                                          StatusChip(
                                            status: order.status,
                                            label: order.statusDisplay,
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 6),
                                      Text(
                                        order.items
                                            .map((it) => '${it.productName} · ${it.size} ×${it.quantity}')
                                            .join(', '),
                                        style: const TextStyle(fontSize: 13),
                                      ),
                                      const SizedBox(height: 8),
                                      Row(
                                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                        children: [
                                          Text(
                                            Formatters.dateTime(order.createdAt),
                                            style: const TextStyle(
                                              fontSize: 12,
                                              color: AppColors.textMuted,
                                            ),
                                          ),
                                          Text(
                                            Formatters.inr(order.totalAmount),
                                            style: const TextStyle(
                                              color: AppColors.goldDark,
                                              fontWeight: FontWeight.w600,
                                            ),
                                          ),
                                        ],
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
    );
  }
}
