class AppConfig {
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:8001/api/v1',
  );

  static const String brandName = String.fromEnvironment(
    'BRAND_NAME',
    defaultValue: 'Your Brand',
  );

  static const double defaultLat = 12.9719;
  static const double defaultLng = 77.6412;
  static const double defaultRadiusKm = 15.0;
}
