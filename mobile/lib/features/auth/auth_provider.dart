import 'package:flutter/foundation.dart';
import '../../core/network/api_client.dart';
import '../../core/network/token_storage.dart';
import '../../models/models.dart';

class AuthProvider extends ChangeNotifier {
  final ApiClient apiClient;
  final TokenStorage tokenStorage;

  AppUser? _user;
  bool _loading = true;

  AuthProvider({required this.apiClient, required this.tokenStorage});

  AppUser? get user => _user;
  bool get isAuthenticated => _user != null;
  bool get loading => _loading;

  Future<void> bootstrap() async {
    _loading = true;
    notifyListeners();
    try {
      final access = await tokenStorage.getAccess();
      if (access == null || access.isEmpty) {
        _user = null;
        return;
      }
      final res = await apiClient.dio.get('/auth/me/');
      final me = AppUser.fromJson(res.data as Map<String, dynamic>);
      if (me.role != 'CUSTOMER') {
        await tokenStorage.clear();
        _user = null;
      } else {
        _user = me;
      }
    } catch (_) {
      await tokenStorage.clear();
      _user = null;
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  void handleSessionExpired() {
    _user = null;
    notifyListeners();
  }

  Future<void> login(String email, String password) async {
    final res = await apiClient.dio.post(
      '/auth/login/',
      data: {'email': email.trim(), 'password': password},
    );
    final data = res.data as Map<String, dynamic>;
    final user = AppUser.fromJson(data['user'] as Map<String, dynamic>);
    if (user.role != 'CUSTOMER') {
      throw Exception('Please sign in with a customer account to browse and reserve items.');
    }
    await tokenStorage.save(
      access: data['access'] as String,
      refresh: data['refresh'] as String,
    );
    _user = user;
    notifyListeners();
  }

  Future<void> register({
    required String fullName,
    required String email,
    String? phone,
    required String password,
  }) async {
    final res = await apiClient.dio.post(
      '/auth/register/',
      data: {
        'full_name': fullName.trim(),
        'email': email.trim(),
        'phone': (phone != null && phone.trim().isNotEmpty) ? phone.trim() : null,
        'password': password,
        'role': 'CUSTOMER',
      },
    );
    final data = res.data as Map<String, dynamic>;
    await tokenStorage.save(
      access: data['access'] as String,
      refresh: data['refresh'] as String,
    );
    _user = AppUser.fromJson(data['user'] as Map<String, dynamic>);
    notifyListeners();
  }

  Future<void> logout() async {
    final refresh = await tokenStorage.getRefresh();
    if (refresh != null && refresh.isNotEmpty) {
      try {
        await apiClient.dio.post('/auth/logout/', data: {'refresh': refresh});
      } catch (_) {}
    }
    await tokenStorage.clear();
    _user = null;
    notifyListeners();
  }
}
