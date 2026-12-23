import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/config/app_config.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import '../../models/models.dart';
import '../../shared/state_widgets.dart';
import '../auth/auth_provider.dart';
import 'shop_detail_screen.dart';

class ShopsScreen extends StatefulWidget {
  const ShopsScreen({super.key});

  @override
  State<ShopsScreen> createState() => _ShopsScreenState();
}

class _ShopsScreenState extends State<ShopsScreen> {
  List<ShopModel> _shops = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _fetchShops();
  }

  Future<void> _fetchShops() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final api = context.read<AuthProvider>().apiClient.dio;
      final res = await api.get(
        '/shops/',
        queryParameters: {
          'lat': AppConfig.defaultLat,
          'lng': AppConfig.defaultLng,
          'radius_km': AppConfig.defaultRadiusKm,
          'ordering': 'distance',
        },
      );
      final data = res.data as Map<String, dynamic>;
      if (!mounted) return;
      setState(() {
        _shops = ((data['results'] as List<dynamic>?) ?? [])
            .map((e) => ShopModel.fromJson(e as Map<String, dynamic>))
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
    return SafeArea(
      child: RefreshIndicator(
        color: AppColors.goldDark,
        onRefresh: _fetchShops,
        child: _loading
            ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
            : _error != null
                ? ErrorRetryView(message: _error!, onRetry: _fetchShops)
                : _shops.isEmpty
                    ? const EmptyStateView(title: 'No verified boutiques nearby')
                    : ListView.separated(
                        padding: const EdgeInsets.all(20),
                        itemCount: _shops.length + 1,
                        separatorBuilder: (_, __) => const SizedBox(height: 14),
                        itemBuilder: (context, idx) {
                          if (idx == 0) {
                            return Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Verified boutiques', style: AppTheme.display(size: 36)),
                                const SizedBox(height: 4),
                                const Text(
                                  'Approved local shops ready for same-day pickup.',
                                  style: TextStyle(color: AppColors.textMuted, fontSize: 13),
                                ),
                                const SizedBox(height: 6),
                              ],
                            );
                          }
                          final shop = _shops[idx - 1];
                          final dist = Formatters.distance(shop.distanceKm);
                          return InkWell(
                            borderRadius: BorderRadius.circular(18),
                            onTap: () {
                              Navigator.of(context).push(
                                MaterialPageRoute(
                                  builder: (_) => ShopDetailScreen(shopId: shop.id),
                                ),
                              );
                            },
                            child: Card(
                              child: Padding(
                                padding: const EdgeInsets.all(20),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Expanded(
                                          child: Text(shop.name, style: AppTheme.display(size: 26)),
                                        ),
                                        if (dist.isNotEmpty)
                                          Container(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 10,
                                              vertical: 4,
                                            ),
                                            decoration: BoxDecoration(
                                              color: const Color(0xFFF7F1E3),
                                              borderRadius: BorderRadius.circular(999),
                                            ),
                                            child: Text(
                                              dist,
                                              style: const TextStyle(
                                                color: AppColors.goldDark,
                                                fontSize: 12,
                                                fontWeight: FontWeight.w600,
                                              ),
                                            ),
                                          ),
                                      ],
                                    ),
                                    if (shop.description.isNotEmpty) ...[
                                      const SizedBox(height: 6),
                                      Text(
                                        shop.description,
                                        style: const TextStyle(color: AppColors.textMuted, fontSize: 13),
                                      ),
                                    ],
                                    const SizedBox(height: 10),
                                    Row(
                                      children: [
                                        const Icon(Icons.location_on_outlined,
                                            size: 15, color: AppColors.textMuted),
                                        const SizedBox(width: 4),
                                        Expanded(
                                          child: Text(
                                            shop.address,
                                            style: const TextStyle(
                                              color: AppColors.textMuted,
                                              fontSize: 12,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          );
                        },
                      ),
      ),
    );
  }
}
