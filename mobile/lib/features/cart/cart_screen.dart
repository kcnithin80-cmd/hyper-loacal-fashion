import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import '../../models/models.dart';
import '../../shared/dress_silhouette.dart';
import '../../shared/state_widgets.dart';
import '../auth/auth_provider.dart';
import '../auth/auth_screen.dart';
import '../orders/order_detail_screen.dart';
import 'cart_provider.dart';

class CartScreen extends StatefulWidget {
  const CartScreen({super.key});

  @override
  State<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends State<CartScreen> {
  final _noteCtrl = TextEditingController();
  bool _checkingOut = false;

  @override
  void dispose() {
    _noteCtrl.dispose();
    super.dispose();
  }

  Future<void> _checkout() async {
    setState(() => _checkingOut = true);
    try {
      final api = context.read<AuthProvider>().apiClient.dio;
      final res = await api.post(
        '/orders/checkout/',
        data: {'customer_note': _noteCtrl.text.trim()},
      );
      final data = res.data as Map<String, dynamic>;
      final ordersList = ((data['orders'] as List<dynamic>?) ?? [])
          .map((e) => OrderModel.fromJson(e as Map<String, dynamic>))
          .toList();

      if (!mounted) return;
      context.read<CartProvider>().clearLocal();
      _noteCtrl.clear();

      if (ordersList.length == 1) {
        Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => OrderDetailScreen(orderId: ordersList.first.id, justReserved: true),
          ),
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Placed ${ordersList.length} pickup orders across boutiques!')),
        );
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: AppColors.danger,
          content: Text(Formatters.extractError(e)),
        ),
      );
      context.read<CartProvider>().refresh().catchError((_) {});
    } finally {
      if (mounted) setState(() => _checkingOut = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final cartProvider = context.watch<CartProvider>();
    final cart = cartProvider.cart;

    if (!auth.isAuthenticated) {
      return SafeArea(
        child: EmptyStateView(
          icon: Icons.shopping_bag_outlined,
          title: 'Sign in to view your bag',
          message: 'Reserve pieces from local boutiques and pick them up today.',
          action: ElevatedButton(
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const AuthScreen()),
            ),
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

    return SafeArea(
      child: RefreshIndicator(
        color: AppColors.goldDark,
        onRefresh: () => cartProvider.refresh(),
        child: cart.groups.isEmpty
            ? ListView(
                children: const [
                  SizedBox(height: 120),
                  EmptyStateView(
                    icon: Icons.shopping_bag_outlined,
                    title: 'Your bag is empty',
                    message: 'Tap any piece on Explore to add it to your bag.',
                  ),
                ],
              )
            : ListView(
                padding: const EdgeInsets.all(20),
                children: [
                  Text('Your bag', style: AppTheme.display(size: 36)),
                  const SizedBox(height: 4),
                  const Text(
                    'Pay directly at each boutique when you pick up.',
                    style: TextStyle(color: AppColors.textMuted, fontSize: 13),
                  ),
                  const SizedBox(height: 18),
                  ...cart.groups.map(
                    (group) => Card(
                      margin: const EdgeInsets.only(bottom: 16),
                      child: Padding(
                        padding: const EdgeInsets.all(18),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(group.shopName, style: AppTheme.display(size: 24)),
                                Text(
                                  Formatters.inr(group.subtotal),
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w600,
                                    color: AppColors.goldDark,
                                  ),
                                ),
                              ],
                            ),
                            const Divider(height: 20, color: AppColors.border),
                            ...group.items.map(
                              (item) => Padding(
                                padding: const EdgeInsets.only(bottom: 14),
                                child: Row(
                                  children: [
                                    Container(
                                      width: 58,
                                      height: 64,
                                      decoration: BoxDecoration(
                                        color: AppColors.surfaceMuted,
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                      clipBehavior: Clip.antiAlias,
                                      alignment: Alignment.center,
                                      child: item.primaryImage != null
                                          ? Image.network(item.primaryImage!, fit: BoxFit.cover)
                                          : DressSilhouette(name: item.productName, size: 38),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            item.productName,
                                            style: const TextStyle(fontWeight: FontWeight.w600),
                                          ),
                                          Text(
                                            '${item.size} · ${item.colour}',
                                            style: const TextStyle(
                                              fontSize: 12,
                                              color: AppColors.textMuted,
                                            ),
                                          ),
                                          const SizedBox(height: 4),
                                          Text(
                                            Formatters.inr(item.lineTotal),
                                            style: const TextStyle(
                                              color: AppColors.goldDark,
                                              fontWeight: FontWeight.w600,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    IconButton(
                                      onPressed: item.quantity <= 1
                                          ? null
                                          : () => cartProvider.updateQty(item.id, item.quantity - 1),
                                      icon: const Icon(Icons.remove_circle_outline, size: 20),
                                    ),
                                    Text('${item.quantity}',
                                        style: const TextStyle(fontWeight: FontWeight.w600)),
                                    IconButton(
                                      onPressed: item.quantity >= item.availableStock
                                          ? null
                                          : () => cartProvider.updateQty(item.id, item.quantity + 1),
                                      icon: const Icon(Icons.add_circle_outline, size: 20),
                                    ),
                                    IconButton(
                                      onPressed: () => cartProvider.removeItem(item.id),
                                      icon: const Icon(Icons.delete_outline,
                                          size: 20, color: AppColors.danger),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(18),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          TextField(
                            controller: _noteCtrl,
                            decoration: const InputDecoration(
                              labelText: 'Note for the shop (optional)',
                              hintText: 'e.g. Picking up around 6 PM',
                            ),
                            maxLines: 2,
                          ),
                          const SizedBox(height: 16),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              const Text('Pay at pickup',
                                  style: TextStyle(fontWeight: FontWeight.w600)),
                              Text(
                                Formatters.inr(cart.grandTotal),
                                style: const TextStyle(
                                  fontSize: 18,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.goldDark,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          SizedBox(
                            height: 52,
                            child: ElevatedButton(
                              onPressed: _checkingOut ? null : _checkout,
                              style: ElevatedButton.styleFrom(
                                backgroundColor: AppColors.gold,
                                foregroundColor: AppColors.charcoal,
                                shape: const StadiumBorder(),
                                textStyle:
                                    const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
                              ),
                              child: Text(_checkingOut ? 'Reserving...' : 'Place pickup order'),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
      ),
    );
  }
}
