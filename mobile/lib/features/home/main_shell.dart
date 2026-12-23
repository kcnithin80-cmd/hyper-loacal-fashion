import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../cart/cart_provider.dart';
import '../cart/cart_screen.dart';
import '../discovery/discovery_screen.dart';
import '../discovery/shops_screen.dart';
import '../orders/orders_screen.dart';

class MainShell extends StatefulWidget {
  const MainShell({super.key});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _index = 0;

  static const _screens = [
    DiscoveryScreen(),
    ShopsScreen(),
    CartScreen(),
    OrdersScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    final bagCount = context.watch<CartProvider>().totalItems;

    return Scaffold(
      body: IndexedStack(index: _index, children: _screens),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _index,
        onTap: (i) => setState(() => _index = i),
        items: [
          const BottomNavigationBarItem(
            icon: Icon(Icons.explore_outlined),
            activeIcon: Icon(Icons.explore),
            label: 'Explore',
          ),
          const BottomNavigationBarItem(
            icon: Icon(Icons.storefront_outlined),
            activeIcon: Icon(Icons.storefront),
            label: 'Shops',
          ),
          BottomNavigationBarItem(
            icon: Badge(
              isLabelVisible: bagCount > 0,
              backgroundColor: AppColors.gold,
              textColor: AppColors.charcoal,
              label: Text('$bagCount'),
              child: const Icon(Icons.shopping_bag_outlined),
            ),
            activeIcon: Badge(
              isLabelVisible: bagCount > 0,
              backgroundColor: AppColors.gold,
              textColor: AppColors.charcoal,
              label: Text('$bagCount'),
              child: const Icon(Icons.shopping_bag),
            ),
            label: 'Bag',
          ),
          const BottomNavigationBarItem(
            icon: Icon(Icons.receipt_long_outlined),
            activeIcon: Icon(Icons.receipt_long),
            label: 'Orders',
          ),
        ],
      ),
    );
  }
}
