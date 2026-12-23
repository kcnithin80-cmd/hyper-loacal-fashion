import 'package:flutter/foundation.dart';
import '../../core/network/api_client.dart';
import '../../models/models.dart';

class CartProvider extends ChangeNotifier {
  final ApiClient apiClient;
  CartData _cart = const CartData();
  bool _loading = false;

  CartProvider({required this.apiClient});

  CartData get cart => _cart;
  bool get loading => _loading;
  int get totalItems => _cart.totalItems;

  Future<void> refresh() async {
    _loading = true;
    notifyListeners();
    try {
      final res = await apiClient.dio.get('/cart/');
      _cart = CartData.fromJson(res.data as Map<String, dynamic>);
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  void clearLocal() {
    _cart = const CartData();
    notifyListeners();
  }

  Future<void> addItem(int variantId, {int quantity = 1}) async {
    final res = await apiClient.dio.post(
      '/cart/items/',
      data: {'variant_id': variantId, 'quantity': quantity},
    );
    _cart = CartData.fromJson(res.data as Map<String, dynamic>);
    notifyListeners();
  }

  Future<void> updateQty(int itemId, int quantity) async {
    final res = await apiClient.dio.patch(
      '/cart/items/$itemId/',
      data: {'quantity': quantity},
    );
    _cart = CartData.fromJson(res.data as Map<String, dynamic>);
    notifyListeners();
  }

  Future<void> removeItem(int itemId) async {
    final res = await apiClient.dio.delete('/cart/items/$itemId/');
    _cart = CartData.fromJson(res.data as Map<String, dynamic>);
    notifyListeners();
  }
}
