import 'package:dio/dio.dart';
import 'package:intl/intl.dart';

class Formatters {
  static final _inr = NumberFormat.currency(
    locale: 'en_IN',
    symbol: '₹',
    decimalDigits: 0,
  );

  static String inr(num value) => _inr.format(value);

  static String distance(double? km) {
    if (km == null) return '';
    return '${km.toStringAsFixed(1)} km';
  }

  static String dateTime(DateTime? dt) {
    if (dt == null) return '';
    return DateFormat('d MMM, h:mm a').format(dt.toLocal());
  }

  static double toDouble(dynamic raw) {
    if (raw == null) return 0.0;
    if (raw is num) return raw.toDouble();
    return double.tryParse(raw.toString()) ?? 0.0;
  }

  static int toInt(dynamic raw) {
    if (raw == null) return 0;
    if (raw is int) return raw;
    if (raw is num) return raw.toInt();
    return int.tryParse(raw.toString()) ?? 0;
  }

  static String extractError(Object err, {String fallback = 'Something went wrong. Please try again.'}) {
    if (err is DioException) {
      final data = err.response?.data;
      if (data is Map<String, dynamic>) {
        final errors = data['errors'];
        if (errors is Map<String, dynamic> && errors.isNotEmpty) {
          final key = errors.keys.first;
          final val = errors[key];
          if (val is List && val.isNotEmpty) return '$key: ${val.first}';
          if (val is String) return '$key: $val';
        }
        if (data['message'] is String) return data['message'] as String;
        if (data['detail'] is String) return data['detail'] as String;
      }
      if (err.type == DioExceptionType.connectionTimeout ||
          err.type == DioExceptionType.connectionError) {
        return 'Cannot reach the server. Check your connection and API URL.';
      }
      return fallback;
    }
    final text = err.toString();
    return text.startsWith('Exception: ') ? text.substring(11) : text;
  }
}
