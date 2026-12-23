import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppColors {
  static const Color ivory = Color(0xFFF8F4ED);
  static const Color charcoal = Color(0xFF161513);
  static const Color charcoalSoft = Color(0xFF262420);
  static const Color gold = Color(0xFFC5A25D);
  static const Color goldBright = Color(0xFFD4B472);
  static const Color goldDark = Color(0xFF8E6F32);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color surfaceMuted = Color(0xFFEFECE6);
  static const Color border = Color(0xFFE4DDD0);
  static const Color textMuted = Color(0xFF6E6A63);
  static const Color textLightMuted = Color(0xFFB8B2A6);
  static const Color danger = Color(0xFF9B3A3A);
  static const Color dangerBg = Color(0xFFF8EBEB);
  static const Color success = Color(0xFF2F5D46);
  static const Color successBg = Color(0xFFE9F2ED);
}

class AppTheme {
  static ThemeData light() {
    final baseText = GoogleFonts.interTextTheme();
    return ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: AppColors.ivory,
      colorScheme: const ColorScheme.light(
        primary: AppColors.charcoal,
        onPrimary: AppColors.ivory,
        secondary: AppColors.gold,
        onSecondary: AppColors.charcoal,
        surface: AppColors.surface,
        onSurface: AppColors.charcoal,
        error: AppColors.danger,
      ),
      textTheme: baseText.apply(
        bodyColor: AppColors.charcoal,
        displayColor: AppColors.charcoal,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.ivory,
        foregroundColor: AppColors.charcoal,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardTheme(
        color: AppColors.surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.surface,
        contentPadding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: AppColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: AppColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: AppColors.gold, width: 1.5),
        ),
      ),
      bottomNavigationBarTheme: const BottomNavigationBarThemeData(
        backgroundColor: AppColors.ivory,
        selectedItemColor: AppColors.charcoal,
        unselectedItemColor: AppColors.textMuted,
        type: BottomNavigationBarType.fixed,
        elevation: 8,
      ),
    );
  }

  static TextStyle display({
    double size = 34,
    Color color = AppColors.charcoal,
    FontWeight weight = FontWeight.w500,
    double height = 1.08,
  }) {
    return GoogleFonts.cormorantGaramond(
      fontSize: size,
      fontWeight: weight,
      color: color,
      height: height,
      letterSpacing: -0.3,
    );
  }
}
