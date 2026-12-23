import '../core/utils/formatters.dart';

class AppUser {
  final int id;
  final String email;
  final String fullName;
  final String? phone;
  final String role;

  const AppUser({
    required this.id,
    required this.email,
    required this.fullName,
    this.phone,
    required this.role,
  });

  factory AppUser.fromJson(Map<String, dynamic> json) => AppUser(
        id: Formatters.toInt(json['id']),
        email: (json['email'] ?? '').toString(),
        fullName: (json['full_name'] ?? '').toString(),
        phone: json['phone']?.toString(),
        role: (json['role'] ?? 'CUSTOMER').toString(),
      );
}

class CategoryModel {
  final int id;
  final String name;
  final String slug;

  const CategoryModel({required this.id, required this.name, required this.slug});

  factory CategoryModel.fromJson(Map<String, dynamic> json) => CategoryModel(
        id: Formatters.toInt(json['id']),
        name: (json['name'] ?? '').toString(),
        slug: (json['slug'] ?? '').toString(),
      );
}

class ShopModel {
  final int id;
  final String name;
  final String description;
  final String address;
  final String landmark;
  final String phone;
  final double? distanceKm;
  final Map<String, dynamic> openingHours;

  const ShopModel({
    required this.id,
    required this.name,
    required this.description,
    required this.address,
    required this.landmark,
    required this.phone,
    this.distanceKm,
    this.openingHours = const {},
  });

  factory ShopModel.fromJson(Map<String, dynamic> json) => ShopModel(
        id: Formatters.toInt(json['id']),
        name: (json['name'] ?? '').toString(),
        description: (json['description'] ?? '').toString(),
        address: (json['address'] ?? '').toString(),
        landmark: (json['landmark'] ?? '').toString(),
        phone: (json['phone'] ?? '').toString(),
        distanceKm: json['distance_km'] != null ? Formatters.toDouble(json['distance_km']) : null,
        openingHours: (json['opening_hours'] as Map<String, dynamic>?) ?? const {},
      );
}

class ProductVariantModel {
  final int id;
  final String size;
  final String colour;
  final String colourHex;
  final double effectivePrice;
  final int stockQty;

  const ProductVariantModel({
    required this.id,
    required this.size,
    required this.colour,
    required this.colourHex,
    required this.effectivePrice,
    required this.stockQty,
  });

  factory ProductVariantModel.fromJson(Map<String, dynamic> json) => ProductVariantModel(
        id: Formatters.toInt(json['id']),
        size: (json['size'] ?? '').toString(),
        colour: (json['colour'] ?? '').toString(),
        colourHex: (json['colour_hex'] ?? '').toString(),
        effectivePrice: Formatters.toDouble(json['effective_price']),
        stockQty: Formatters.toInt(json['stock_qty']),
      );
}

class ProductImageModel {
  final int id;
  final String imageUrl;
  final String altText;

  const ProductImageModel({required this.id, required this.imageUrl, required this.altText});

  factory ProductImageModel.fromJson(Map<String, dynamic> json) => ProductImageModel(
        id: Formatters.toInt(json['id']),
        imageUrl: (json['image'] ?? '').toString(),
        altText: (json['alt_text'] ?? '').toString(),
      );
}

class ProductSummary {
  final int id;
  final String name;
  final double basePrice;
  final String cardBgHex;
  final int shopId;
  final String shopName;
  final double? distanceKm;
  final String? primaryImage;
  final bool inStock;

  const ProductSummary({
    required this.id,
    required this.name,
    required this.basePrice,
    required this.cardBgHex,
    required this.shopId,
    required this.shopName,
    this.distanceKm,
    this.primaryImage,
    this.inStock = true,
  });

  factory ProductSummary.fromJson(Map<String, dynamic> json) => ProductSummary(
        id: Formatters.toInt(json['id']),
        name: (json['name'] ?? '').toString(),
        basePrice: Formatters.toDouble(json['base_price']),
        cardBgHex: (json['card_bg_hex'] ?? '#EFECE6').toString(),
        shopId: Formatters.toInt(json['shop_id']),
        shopName: (json['shop_name'] ?? '').toString(),
        distanceKm: json['distance_km'] != null ? Formatters.toDouble(json['distance_km']) : null,
        primaryImage: json['primary_image']?.toString(),
        inStock: json['in_stock'] != false,
      );
}

class ProductDetail {
  final int id;
  final String name;
  final String description;
  final double basePrice;
  final String cardBgHex;
  final ShopModel shop;
  final List<ProductImageModel> images;
  final List<ProductVariantModel> variants;

  const ProductDetail({
    required this.id,
    required this.name,
    required this.description,
    required this.basePrice,
    required this.cardBgHex,
    required this.shop,
    required this.images,
    required this.variants,
  });

  factory ProductDetail.fromJson(Map<String, dynamic> json) => ProductDetail(
        id: Formatters.toInt(json['id']),
        name: (json['name'] ?? '').toString(),
        description: (json['description'] ?? '').toString(),
        basePrice: Formatters.toDouble(json['base_price']),
        cardBgHex: (json['card_bg_hex'] ?? '#EAE3D8').toString(),
        shop: ShopModel.fromJson((json['shop'] as Map<String, dynamic>?) ?? const {}),
        images: ((json['images'] as List<dynamic>?) ?? [])
            .map((e) => ProductImageModel.fromJson(e as Map<String, dynamic>))
            .toList(),
        variants: ((json['variants'] as List<dynamic>?) ?? [])
            .map((e) => ProductVariantModel.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class CartItemModel {
  final int id;
  final int variantId;
  final int productId;
  final String productName;
  final String size;
  final String colour;
  final double unitPrice;
  final int quantity;
  final int availableStock;
  final double lineTotal;
  final String? primaryImage;

  const CartItemModel({
    required this.id,
    required this.variantId,
    required this.productId,
    required this.productName,
    required this.size,
    required this.colour,
    required this.unitPrice,
    required this.quantity,
    required this.availableStock,
    required this.lineTotal,
    this.primaryImage,
  });

  factory CartItemModel.fromJson(Map<String, dynamic> json) => CartItemModel(
        id: Formatters.toInt(json['id']),
        variantId: Formatters.toInt(json['variant_id']),
        productId: Formatters.toInt(json['product_id']),
        productName: (json['product_name'] ?? '').toString(),
        size: (json['size'] ?? '').toString(),
        colour: (json['colour'] ?? '').toString(),
        unitPrice: Formatters.toDouble(json['unit_price']),
        quantity: Formatters.toInt(json['quantity']),
        availableStock: Formatters.toInt(json['available_stock']),
        lineTotal: Formatters.toDouble(json['line_total']),
        primaryImage: json['primary_image']?.toString(),
      );
}

class CartGroup {
  final int shopId;
  final String shopName;
  final String shopAddress;
  final double subtotal;
  final List<CartItemModel> items;

  const CartGroup({
    required this.shopId,
    required this.shopName,
    required this.shopAddress,
    required this.subtotal,
    required this.items,
  });

  factory CartGroup.fromJson(Map<String, dynamic> json) => CartGroup(
        shopId: Formatters.toInt(json['shop_id']),
        shopName: (json['shop_name'] ?? '').toString(),
        shopAddress: (json['shop_address'] ?? '').toString(),
        subtotal: Formatters.toDouble(json['subtotal']),
        items: ((json['items'] as List<dynamic>?) ?? [])
            .map((e) => CartItemModel.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class CartData {
  final int totalItems;
  final double grandTotal;
  final List<CartGroup> groups;

  const CartData({
    this.totalItems = 0,
    this.grandTotal = 0.0,
    this.groups = const [],
  });

  factory CartData.fromJson(Map<String, dynamic> json) => CartData(
        totalItems: Formatters.toInt(json['total_items']),
        grandTotal: Formatters.toDouble(json['grand_total']),
        groups: ((json['groups'] as List<dynamic>?) ?? [])
            .map((e) => CartGroup.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class OrderItemModel {
  final String productName;
  final String size;
  final String colour;
  final int quantity;
  final double lineTotal;

  const OrderItemModel({
    required this.productName,
    required this.size,
    required this.colour,
    required this.quantity,
    required this.lineTotal,
  });

  factory OrderItemModel.fromJson(Map<String, dynamic> json) => OrderItemModel(
        productName: (json['product_name'] ?? '').toString(),
        size: (json['size'] ?? '').toString(),
        colour: (json['colour'] ?? '').toString(),
        quantity: Formatters.toInt(json['quantity']),
        lineTotal: Formatters.toDouble(json['line_total']),
      );
}

class OrderStatusLogModel {
  final String toStatus;
  final String note;
  final DateTime? createdAt;

  const OrderStatusLogModel({required this.toStatus, required this.note, this.createdAt});

  factory OrderStatusLogModel.fromJson(Map<String, dynamic> json) => OrderStatusLogModel(
        toStatus: (json['to_status'] ?? '').toString(),
        note: (json['note'] ?? '').toString(),
        createdAt: DateTime.tryParse((json['created_at'] ?? '').toString()),
      );
}

class OrderModel {
  final int id;
  final int orderNumber;
  final String status;
  final String statusDisplay;
  final double totalAmount;
  final String pickupCode;
  final String shopName;
  final String shopAddress;
  final String shopPhone;
  final String rejectionReason;
  final DateTime? createdAt;
  final List<OrderItemModel> items;
  final List<OrderStatusLogModel> statusLogs;

  const OrderModel({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.statusDisplay,
    required this.totalAmount,
    required this.pickupCode,
    required this.shopName,
    required this.shopAddress,
    required this.shopPhone,
    required this.rejectionReason,
    this.createdAt,
    required this.items,
    required this.statusLogs,
  });

  factory OrderModel.fromJson(Map<String, dynamic> json) => OrderModel(
        id: Formatters.toInt(json['id']),
        orderNumber: Formatters.toInt(json['order_number']),
        status: (json['status'] ?? '').toString(),
        statusDisplay: (json['status_display'] ?? '').toString(),
        totalAmount: Formatters.toDouble(json['total_amount']),
        pickupCode: (json['pickup_code'] ?? '').toString(),
        shopName: (json['shop_name'] ?? '').toString(),
        shopAddress: (json['shop_address'] ?? '').toString(),
        shopPhone: (json['shop_phone'] ?? '').toString(),
        rejectionReason: (json['rejection_reason'] ?? '').toString(),
        createdAt: DateTime.tryParse((json['created_at'] ?? '').toString()),
        items: ((json['items'] as List<dynamic>?) ?? [])
            .map((e) => OrderItemModel.fromJson(e as Map<String, dynamic>))
            .toList(),
        statusLogs: ((json['status_logs'] as List<dynamic>?) ?? [])
            .map((e) => OrderStatusLogModel.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class ComplaintModel {
  final int id;
  final String subject;
  final String description;
  final String status;
  final String statusDisplay;
  final int? orderNumber;
  final DateTime? createdAt;

  const ComplaintModel({
    required this.id,
    required this.subject,
    required this.description,
    required this.status,
    required this.statusDisplay,
    this.orderNumber,
    this.createdAt,
  });

  factory ComplaintModel.fromJson(Map<String, dynamic> json) => ComplaintModel(
        id: Formatters.toInt(json['id']),
        subject: (json['subject'] ?? '').toString(),
        description: (json['description'] ?? '').toString(),
        status: (json['status'] ?? '').toString(),
        statusDisplay: (json['status_display'] ?? '').toString(),
        orderNumber: json['order_number'] != null ? Formatters.toInt(json['order_number']) : null,
        createdAt: DateTime.tryParse((json['created_at'] ?? '').toString()),
      );
}
