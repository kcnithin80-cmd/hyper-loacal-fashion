import 'dart:async';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:provider/provider.dart';
import '../../core/config/app_config.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import '../../models/models.dart';
import '../../shared/dress_silhouette.dart';
import '../../shared/state_widgets.dart';
import '../auth/auth_provider.dart';
import '../product/product_detail_screen.dart';

class DiscoveryScreen extends StatefulWidget {
  const DiscoveryScreen({super.key});

  @override
  State<DiscoveryScreen> createState() => _DiscoveryScreenState();
}

class _DiscoveryScreenState extends State<DiscoveryScreen> {
  final _searchCtrl = TextEditingController();
  Timer? _debounce;

  List<CategoryModel> _categories = [];
  List<ProductSummary> _products = [];
  String _selectedCat = '';
  double _lat = AppConfig.defaultLat;
  double _lng = AppConfig.defaultLng;
  String _locLabel = 'Town center';
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadInitial();
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadInitial() async {
    await Future.wait([_fetchCategories(), _fetchProducts()]);
  }

  Future<void> _fetchCategories() async {
    try {
      final api = context.read<AuthProvider>().apiClient.dio;
      final res = await api.get('/categories/');
      if (!mounted) return;
      setState(() {
        _categories = (res.data as List<dynamic>)
            .map((e) => CategoryModel.fromJson(e as Map<String, dynamic>))
            .toList();
      });
    } catch (_) {
      // Categories remain optional if request fails
    }
  }

  Future<void> _fetchProducts() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final api = context.read<AuthProvider>().apiClient.dio;
      final params = <String, dynamic>{
        'lat': _lat,
        'lng': _lng,
        'radius_km': AppConfig.defaultRadiusKm,
        'ordering': 'distance',
      };
      final q = _searchCtrl.text.trim();
      if (q.isNotEmpty) params['q'] = q;
      if (_selectedCat.isNotEmpty) params['category'] = _selectedCat;

      final res = await api.get('/products/', queryParameters: params);
      final data = res.data as Map<String, dynamic>;
      if (!mounted) return;
      setState(() {
        _products = ((data['results'] as List<dynamic>?) ?? [])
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

  Future<void> _useGpsLocation() async {
    try {
      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) {
        perm = await Geolocator.requestPermission();
      }
      if (perm == LocationPermission.denied || perm == LocationPermission.deniedForever) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Location denied — showing town center.')),
        );
        return;
      }
      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(accuracy: LocationAccuracy.medium),
      );
      if (!mounted) return;
      setState(() {
        _lat = pos.latitude;
        _lng = pos.longitude;
        _locLabel = 'Near you';
      });
      _fetchProducts();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not read GPS — showing town center.')),
      );
    }
  }

  void _onSearchChanged(String _) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 300), _fetchProducts);
  }

  @override
  Widget build(BuildContext context) {
    final pillCategories = _categories.isNotEmpty
        ? _categories
        : const [
            CategoryModel(id: 0, name: 'Women', slug: 'women'),
            CategoryModel(id: 0, name: 'Men', slug: 'men'),
            CategoryModel(id: 0, name: 'Kids', slug: 'kids'),
          ];

    return SafeArea(
      child: RefreshIndicator(
        color: AppColors.goldDark,
        onRefresh: _fetchProducts,
        child: CustomScrollView(
          slivers: [
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
              sliver: SliverToBoxAdapter(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          AppConfig.brandName.toUpperCase(),
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w500,
                            letterSpacing: 2.2,
                            color: AppColors.goldDark,
                          ),
                        ),
                        InkWell(
                          onTap: _useGpsLocation,
                          borderRadius: BorderRadius.circular(999),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(
                              color: AppColors.surfaceMuted,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.location_on_outlined, size: 14, color: AppColors.goldDark),
                                const SizedBox(width: 4),
                                Text(
                                  _locLabel,
                                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w500),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      'Style from your\nneighbourhood',
                      style: AppTheme.display(size: 40, height: 1.04),
                    ),
                    const SizedBox(height: 20),
                    TextField(
                      controller: _searchCtrl,
                      onChanged: _onSearchChanged,
                      decoration: InputDecoration(
                        hintText: 'Search dresses, shops...',
                        hintStyle: const TextStyle(color: Color(0xFF8C867C)),
                        prefixIcon: const Icon(Icons.search, color: AppColors.textMuted),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(999),
                          borderSide: const BorderSide(color: AppColors.border),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(999),
                          borderSide: const BorderSide(color: AppColors.border),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(999),
                          borderSide: const BorderSide(color: AppColors.gold, width: 1.4),
                        ),
                      ),
                    ),
                    const SizedBox(height: 18),
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: pillCategories.map((cat) {
                          final active = _selectedCat == cat.slug;
                          return Padding(
                            padding: const EdgeInsets.only(right: 10),
                            child: ChoiceChip(
                              label: Text(cat.name),
                              selected: active,
                              showCheckmark: false,
                              onSelected: (selected) {
                                setState(() {
                                  _selectedCat = selected ? cat.slug : '';
                                });
                                _fetchProducts();
                              },
                              selectedColor: AppColors.charcoal,
                              backgroundColor: AppColors.surfaceMuted,
                              labelStyle: TextStyle(
                                color: active ? AppColors.ivory : AppColors.charcoal,
                                fontWeight: FontWeight.w600,
                                fontSize: 13,
                              ),
                              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
                              shape: const StadiumBorder(side: BorderSide.none),
                            ),
                          );
                        }).toList(),
                      ),
                    ),
                    const SizedBox(height: 20),
                  ],
                ),
              ),
            ),
            if (_loading)
              const SliverFillRemaining(
                child: Center(
                  child: CircularProgressIndicator(color: AppColors.gold),
                ),
              )
            else if (_error != null)
              SliverFillRemaining(
                child: ErrorRetryView(message: _error!, onRetry: _fetchProducts),
              )
            else if (_products.isEmpty)
              const SliverFillRemaining(
                child: EmptyStateView(
                  title: 'No pieces nearby',
                  message: 'Try clearing your search or switching categories.',
                ),
              )
            else
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 28),
                sliver: SliverGrid(
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    mainAxisSpacing: 20,
                    crossAxisSpacing: 14,
                    childAspectRatio: 0.66,
                  ),
                  delegate: SliverChildBuilderDelegate(
                    (context, idx) {
                      final p = _products[idx];
                      final dist = Formatters.distance(p.distanceKm);
                      return InkWell(
                        borderRadius: BorderRadius.circular(20),
                        onTap: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => ProductDetailScreen(
                                productId: p.id,
                                lat: _lat,
                                lng: _lng,
                              ),
                            ),
                          );
                        },
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: Container(
                                width: double.infinity,
                                decoration: BoxDecoration(
                                  color: parseHexColor(p.cardBgHex),
                                  borderRadius: BorderRadius.circular(22),
                                ),
                                clipBehavior: Clip.antiAlias,
                                alignment: Alignment.center,
                                child: p.primaryImage != null
                                    ? Image.network(
                                        p.primaryImage!,
                                        width: double.infinity,
                                        height: double.infinity,
                                        fit: BoxFit.cover,
                                        errorBuilder: (_, __, ___) =>
                                            DressSilhouette(name: p.name, size: 100),
                                      )
                                    : DressSilhouette(name: p.name, size: 100),
                              ),
                            ),
                            const SizedBox(height: 10),
                            Text(
                              p.name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                                fontSize: 14,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              dist.isNotEmpty ? '${p.shopName} · $dist' : p.shopName,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12,
                                color: AppColors.textMuted,
                              ),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              Formatters.inr(p.basePrice),
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w600,
                                color: AppColors.goldDark,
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
      ),
    );
  }
}
