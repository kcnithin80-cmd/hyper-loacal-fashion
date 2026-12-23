import 'dart:async';
import 'package:dio/dio.dart';
import '../config/app_config.dart';
import 'token_storage.dart';

class ApiClient {
  final TokenStorage tokenStorage;
  final void Function()? onSessionExpired;
  late final Dio dio;
  final Dio _refreshDio = Dio(BaseOptions(baseUrl: AppConfig.apiBaseUrl));
  Completer<String?>? _refreshCompleter;

  ApiClient({required this.tokenStorage, this.onSessionExpired}) {
    dio = Dio(
      BaseOptions(
        baseUrl: AppConfig.apiBaseUrl,
        connectTimeout: const Duration(seconds: 12),
        receiveTimeout: const Duration(seconds: 12),
        headers: {'Content-Type': 'application/json'},
      ),
    );

    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final access = await tokenStorage.getAccess();
          if (access != null && access.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $access';
          }
          handler.next(options);
        },
        onError: (err, handler) async {
          final req = err.requestOptions;
          final isAuthEndpoint = req.path.contains('/auth/login/') ||
              req.path.contains('/auth/register/') ||
              req.path.contains('/auth/token/refresh/');

          if (err.response?.statusCode == 401 && !isAuthEndpoint && req.extra['retried'] != true) {
            req.extra['retried'] = true;
            final newAccess = await _refreshToken();
            if (newAccess != null) {
              req.headers['Authorization'] = 'Bearer $newAccess';
              try {
                final retryResponse = await dio.fetch(req);
                handler.resolve(retryResponse);
                return;
              } catch (retryErr) {
                handler.next(retryErr is DioException ? retryErr : err);
                return;
              }
            }
          }
          handler.next(err);
        },
      ),
    );
  }

  Future<String?> _refreshToken() async {
    if (_refreshCompleter != null) return _refreshCompleter!.future;
    _refreshCompleter = Completer<String?>();
    try {
      final refresh = await tokenStorage.getRefresh();
      if (refresh == null || refresh.isEmpty) {
        await tokenStorage.clear();
        onSessionExpired?.call();
        _refreshCompleter!.complete(null);
        return null;
      }
      final res = await _refreshDio.post('/auth/token/refresh/', data: {'refresh': refresh});
      final newAccess = res.data['access'] as String;
      final newRefresh = (res.data['refresh'] as String?) ?? refresh;
      await tokenStorage.save(access: newAccess, refresh: newRefresh);
      _refreshCompleter!.complete(newAccess);
      return newAccess;
    } catch (_) {
      await tokenStorage.clear();
      onSessionExpired?.call();
      _refreshCompleter!.complete(null);
      return null;
    } finally {
      _refreshCompleter = null;
    }
  }
}
