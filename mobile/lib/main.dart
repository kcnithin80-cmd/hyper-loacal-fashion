import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'core/network/api_client.dart';
import 'core/network/token_storage.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/auth_provider.dart';
import 'features/cart/cart_provider.dart';
import 'features/home/main_shell.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final tokenStorage = TokenStorage();
  late final AuthProvider authProvider;
  final apiClient = ApiClient(
    tokenStorage: tokenStorage,
    onSessionExpired: () => authProvider.handleSessionExpired(),
  );
  authProvider = AuthProvider(apiClient: apiClient, tokenStorage: tokenStorage);
  final cartProvider = CartProvider(apiClient: apiClient);

  authProvider.bootstrap().then((_) {
    if (authProvider.isAuthenticated) {
      cartProvider.refresh().catchError((_) {});
    }
  });

  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider.value(value: authProvider),
        ChangeNotifierProvider.value(value: cartProvider),
      ],
      child: const FashionMarketplaceApp(),
    ),
  );
}

class FashionMarketplaceApp extends StatelessWidget {
  const FashionMarketplaceApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Hyperlocal Fashion Marketplace',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      home: const MainShell(),
    );
  }
}
