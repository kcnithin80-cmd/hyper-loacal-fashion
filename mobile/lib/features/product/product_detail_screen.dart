import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import '../../models/models.dart';
import '../../shared/dress_silhouette.dart';
import '../auth/auth_provider.dart';
import '../auth/auth_screen.dart';
import '../cart/cart_provider.dart';
import '../orders/order_detail_screen.dart';

/// Dark charcoal showcase screen matching the uploaded mobile product detail mockup.
class ProductDetailScreen extends StatefulWidget {
  final int productId;
  final double lat;
  final double lng;

  const ProductDetailScreen({
    super.key,
    required this.productId,
    required this.lat,
    required this.lng,
  });

  @override
  State<ProductDetailScreen> createState() => _ProductDetailScreenState();
}

class _ProductDetailScreenState extends State<ProductDetailScreen> {
  ProductDetail? _product;
  String _selectedSize = '';
  int? _selectedVariantId;
  bool _loading = true;
  bool _busy = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _fetchDetail();
  }

  Future<void> _fetchDetail() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final api = context.read<AuthProvider>().apiClient.dio;
      final res = await api.get(
        '/products/${widget.productId}/',
        queryParameters: {'lat': widget.lat, 'lng': widget.lng},
      );
      final detail = ProductDetail.fromJson(res.data as Map<String, dynamic>);
      final firstInStock = detail.variants.where((v) => v.stockQty > 0).isNotEmpty
          ? detail.variants.firstWhere((v) => v.stockQty > 0)
          : (detail.variants.isNotEmpty ? detail.variants.first : null);
      if (!mounted) return;
      setState(() {
        _product = detail;
        _selectedSize = firstInStock?.size ?? '';
        _selectedVariantId = firstInStock?.id;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = Formatters.extractError(e));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  ProductVariantModel? get _selectedVariant {
    final p = _product;
    if (p == null || _selectedVariantId == null) return null;
    for (final v in p.variants) {
      if (v.id == _selectedVariantId) return v;
    }
    return null;
  }

  List<String> get _sizes {
    final p = _product;
    if (p == null) return const [];
    final out = <String>[];
    for (final v in p.variants) {
      if (!out.contains(v.size)) out.add(v.size);
    }
    return out;
  }

  Future<bool> _ensureSignedIn() async {
    final auth = context.read<AuthProvider>();
    if (auth.isAuthenticated) return true;
    final ok = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => const AuthScreen()),
    );
    return ok == true;
  }

  Future<void> _reserveNow() async {
    final variant = _selectedVariant;
    if (variant == null || variant.stockQty <= 0) return;
    if (!await _ensureSignedIn()) return;
    if (!mounted) return;

    setState(() => _busy = true);
    try {
      final api = context.read<AuthProvider>().apiClient.dio;
      final res = await api.post(
        '/orders/reserve/',
        data: {'variant_id': variant.id, 'quantity': 1},
      );
      final order = OrderModel.fromJson(res.data as Map<String, dynamic>);
      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder: (_) => OrderDetailScreen(orderId: order.id, justReserved: true),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: AppColors.danger,
          content: Text(Formatters.extractError(e)),
        ),
      );
      _fetchDetail(); // Refresh stock in case last piece was just claimed
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _addToBag() async {
    final variant = _selectedVariant;
    if (variant == null || variant.stockQty <= 0) return;
    if (!await _ensureSignedIn()) return;
    if (!mounted) return;

    setState(() => _busy = true);
    try {
      await context.read<CartProvider>().addItem(variant.id, quantity: 1);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: AppColors.charcoalSoft,
          content: Text(
            'Added ${_product?.name ?? ''} (${variant.size} · ${variant.colour}) to bag.',
            style: const TextStyle(color: AppColors.ivory),
          ),
        ),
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
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.charcoal,
      appBar: AppBar(
        backgroundColor: AppColors.charcoal,
        foregroundColor: AppColors.ivory,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
          : (_error != null || _product == null)
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Text(
                      _error ?? 'Product unavailable.',
                      style: const TextStyle(color: AppColors.ivory),
                      textAlign: TextAlign.center,
                    ),
                  ),
                )
              : _buildBody(_product!),
    );
  }

  Widget _buildBody(ProductDetail p) {
    final variant = _selectedVariant;
    final outOfStock = variant == null || variant.stockQty <= 0;
    final price = variant?.effectivePrice ?? p.basePrice;
    final dist = Formatters.distance(p.shop.distanceKm);
    final variantsForSize = p.variants.where((v) => v.size == _selectedSize).toList();

    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 28),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AspectRatio(
              aspectRatio: 0.92,
              child: Container(
                width: double.infinity,
                decoration: BoxDecoration(
                  color: parseHexColor(p.cardBgHex, fallback: const Color(0xFFEAE3D8)),
                  borderRadius: BorderRadius.circular(28),
                ),
                clipBehavior: Clip.antiAlias,
                alignment: Alignment.center,
                child: p.images.isNotEmpty
                    ? Image.network(
                        p.images.first.imageUrl,
                        width: double.infinity,
                        height: double.infinity,
                        fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => DressSilhouette(
                          name: p.name,
                          hexColor: variant?.colourHex,
                          size: 200,
                        ),
                      )
                    : DressSilhouette(
                        name: p.name,
                        hexColor: variant?.colourHex,
                        size: 200,
                      ),
              ),
            ),
            const SizedBox(height: 24),
            Text(
              p.name,
              style: AppTheme.display(size: 38, color: AppColors.ivory),
            ),
            const SizedBox(height: 10),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                Text(
                  Formatters.inr(price),
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w600,
                    color: AppColors.goldBright,
                  ),
                ),
                Flexible(
                  child: Text(
                    dist.isNotEmpty ? '${p.shop.name} · $dist' : p.shop.name,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 14,
                      color: AppColors.textLightMuted,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            Wrap(
              spacing: 12,
              runSpacing: 12,
              children: _sizes.map((size) {
                final hasStock = p.variants.any((v) => v.size == size && v.stockQty > 0);
                final active = _selectedSize == size;
                return InkWell(
                  onTap: !hasStock
                      ? null
                      : () {
                          final matches = p.variants.where((v) => v.size == size).toList();
                          final pick = matches.where((v) => v.stockQty > 0).isNotEmpty
                              ? matches.firstWhere((v) => v.stockQty > 0)
                              : matches.first;
                          setState(() {
                            _selectedSize = size;
                            _selectedVariantId = pick.id;
                          });
                        },
                  borderRadius: BorderRadius.circular(999),
                  child: Container(
                    width: 52,
                    height: 52,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: active
                          ? AppColors.gold
                          : (hasStock ? AppColors.charcoalSoft : const Color(0xFF1F1E1B)),
                    ),
                    child: Text(
                      size,
                      style: TextStyle(
                        color: active
                            ? AppColors.charcoal
                            : (hasStock ? AppColors.ivory : const Color(0xFF5D5952)),
                        fontWeight: FontWeight.w600,
                        decoration: hasStock ? null : TextDecoration.lineThrough,
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
            if (variantsForSize.length > 1 ||
                (variantsForSize.isNotEmpty && variantsForSize.first.colour.isNotEmpty)) ...[
              const SizedBox(height: 16),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: variantsForSize.map((v) {
                  final selected = v.id == _selectedVariantId;
                  return InkWell(
                    onTap: v.stockQty <= 0 ? null : () => setState(() => _selectedVariantId = v.id),
                    borderRadius: BorderRadius.circular(999),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                      decoration: BoxDecoration(
                        color: AppColors.charcoalSoft,
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(
                          color: selected ? AppColors.gold : const Color(0xFF3E3A33),
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            width: 12,
                            height: 12,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: parseHexColor(v.colourHex, fallback: AppColors.textMuted),
                              border: Border.all(color: Colors.white30),
                            ),
                          ),
                          const SizedBox(width: 6),
                          Text(
                            v.stockQty <= 0 ? '${v.colour} (Out)' : v.colour,
                            style: TextStyle(
                              fontSize: 12,
                              color: selected ? AppColors.goldBright : AppColors.ivory,
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                }).toList(),
              ),
            ],
            const SizedBox(height: 18),
            Text(
              outOfStock
                  ? 'Currently out of stock'
                  : (variant.stockQty <= 3
                      ? 'Try in store or pick up today · Only ${variant.stockQty} left'
                      : 'Try in store or pick up today'),
              style: const TextStyle(color: AppColors.textLightMuted, fontSize: 14),
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              height: 54,
              child: ElevatedButton(
                onPressed: (_busy || outOfStock) ? null : _reserveNow,
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.gold,
                  foregroundColor: AppColors.charcoal,
                  disabledBackgroundColor: const Color(0xFF4A4336),
                  shape: const StadiumBorder(),
                  textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                ),
                child: Text(_busy ? 'Please wait...' : 'Reserve for pickup'),
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              height: 54,
              child: OutlinedButton(
                onPressed: (_busy || outOfStock) ? null : _addToBag,
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppColors.goldBright,
                  side: const BorderSide(color: AppColors.gold, width: 1.4),
                  shape: const StadiumBorder(),
                  textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                ),
                child: const Text('Add to bag'),
              ),
            ),
            if (p.description.isNotEmpty) ...[
              const SizedBox(height: 24),
              Text(
                p.description,
                style: const TextStyle(color: AppColors.textLightMuted, fontSize: 14, height: 1.55),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
