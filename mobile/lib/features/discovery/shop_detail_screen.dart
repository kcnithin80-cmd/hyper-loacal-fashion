import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/config/app_config.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import '../../models/models.dart';
import '../../shared/dress_silhouette.dart';
import '../../shared/state_widgets.dart';
import '../auth/auth_provider.dart';
import '../product/product_detail_screen.dart';

class ShopDetailScreen extends StatefulWidget {
  final int shopId;

  const ShopDetailScreen({super.key, required this.shopId});

  @override
  State<ShopDetailScreen> createState() => _ShopDetailScreenState();
}

class _ShopDetailScreenState extends State<ShopDetailScreen> {
  ShopModel? _shop;
  List<ProductSummary> _products = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final api = context.read<AuthProvider>().apiClient.dio;
      final results = await Future.wait([
        api.get('/shops/${widget.shopId}/', queryParameters: {
          'lat': AppConfig.defaultLat,
          'lng': AppConfig.defaultLng,
        }),
        api.get('/products/', queryParameters: {
          'shop': widget.shopId,
          'lat': AppConfig.defaultLat,
          'lng': AppConfig.defaultLng,
          'radius_km': 100,
        }),
      ]);
      if (!mounted) return;
      setState(() {
        _shop = ShopModel.fromJson(results[0].data as Map<String, dynamic>);
        _products = (((results[1].data as Map<String, dynamic>)['results'] as List<dynamic>?) ?? [])
            .map((e) => ProductSummary.fromJson(e as Map<String, dynamic>))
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
    return Scaffold(
      appBar: AppBar(title: Text(_shop?.name ?? 'Boutique')),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
          : (_error != null || _shop == null)
              ? ErrorRetryView(message: _error ?? 'Boutique not found.', onRetry: _load)
              : CustomScrollView(
                  slivers: [
                    SliverPadding(
                      padding: const EdgeInsets.all(20),
                      sliver: SliverToBoxAdapter(
                        child: Card(
                          child: Padding(
                            padding: const EdgeInsets.all(20),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(_shop!.name, style: AppTheme.display(size: 32)),
                                if (_shop!.description.isNotEmpty) ...[
                                  const SizedBox(height: 6),
                                  Text(
                                    _shop!.description,
                                    style: const TextStyle(color: AppColors.textMuted),
                                  ),
                                ],
                                const SizedBox(height: 12),
                                Text(
                                  '${_shop!.address}${_shop!.landmark.isNotEmpty ? ' · ${_shop!.landmark}' : ''}',
                                  style: const TextStyle(fontSize: 13, color: AppColors.textMuted),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  _shop!.phone,
                                  style: const TextStyle(fontSize: 13, color: AppColors.textMuted),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                    if (_products.isEmpty)
                      const SliverFillRemaining(
                        child: EmptyStateView(title: 'No items listed yet'),
                      )
                    else
                      SliverPadding(
                        padding: const EdgeInsets.fromLTRB(20, 0, 20, 28),
                        sliver: SliverGrid(
                          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            mainAxisSpacing: 18,
                            crossAxisSpacing: 14,
                            childAspectRatio: 0.72,
                          ),
                          delegate: SliverChildBuilderDelegate(
                            (context, i) {
                              final p = _products[i];
                              return InkWell(
                                borderRadius: BorderRadius.circular(20),
                                onTap: () => Navigator.of(context).push(
                                  MaterialPageRoute(
                                    builder: (_) => ProductDetailScreen(
                                      productId: p.id,
                                      lat: AppConfig.defaultLat,
                                      lng: AppConfig.defaultLng,
                                    ),
                                  ),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Expanded(
                                      child: Container(
                                        width: double.infinity,
                                        decoration: BoxDecoration(
                                          color: parseHexColor(p.cardBgHex),
                                          borderRadius: BorderRadius.circular(20),
                                        ),
                                        clipBehavior: Clip.antiAlias,
                                        alignment: Alignment.center,
                                        child: p.primaryImage != null
                                            ? Image.network(p.primaryImage!, fit: BoxFit.cover)
                                            : DressSilhouette(name: p.name, size: 95),
                                      ),
                                    ),
                                    const SizedBox(height: 8),
                                    Text(p.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                                    Text(
                                      Formatters.inr(p.basePrice),
                                      style: const TextStyle(
                                        color: AppColors.goldDark,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ],
                                ),
                              );
                            },
                            childCount: _products.length,
                          ),
                        ),
                      ),
                  ],
                ),
    );
  }
}
