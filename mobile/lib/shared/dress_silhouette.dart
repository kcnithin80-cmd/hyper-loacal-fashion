import 'package:flutter/material.dart';

Color parseHexColor(String? hex, {Color fallback = const Color(0xFFEFECE6)}) {
  if (hex == null || hex.isEmpty) return fallback;
  final cleaned = hex.replaceAll('#', '');
  if (cleaned.length == 6) {
    final parsed = int.tryParse('FF$cleaned', radix: 16);
    if (parsed != null) return Color(parsed);
  }
  return fallback;
}

Color silhouetteColorForName(String name) {
  switch (name) {
    case 'Silk Wrap Dress':
      return const Color(0xFF5C1F2E);
    case 'Linen Anarkali':
      return const Color(0xFF284434);
    case 'Evening Gown':
      return const Color(0xFF1C1B1A);
    case 'Cotton Midi':
      return const Color(0xFF232A4A);
    case 'Tailored Linen Shirt':
      return const Color(0xFF6B5E4C);
    case 'Block-Print Kurta Set':
      return const Color(0xFFA66A2A);
    default:
      return const Color(0xFF2D2926);
  }
}

class DressSilhouette extends StatelessWidget {
  final String name;
  final String? hexColor;
  final double size;

  const DressSilhouette({
    super.key,
    required this.name,
    this.hexColor,
    this.size = 110,
  });

  @override
  Widget build(BuildContext context) {
    final color = (hexColor != null && hexColor!.isNotEmpty)
        ? parseHexColor(hexColor, fallback: silhouetteColorForName(name))
        : silhouetteColorForName(name);

    return CustomPaint(
      size: Size(size, size * 1.15),
      painter: _DressPainter(color),
    );
  }
}

class _DressPainter extends CustomPainter {
  final Color color;

  _DressPainter(this.color);

  @override
  void paint(Canvas canvas, Size size) {
    final sx = size.width / 120.0;
    final sy = size.height / 140.0;

    final path = Path()
      ..moveTo(35 * sx, 16 * sy)
      ..lineTo(48 * sx, 22 * sy)
      ..lineTo(60 * sx, 32 * sy)
      ..lineTo(72 * sx, 22 * sy)
      ..lineTo(85 * sx, 16 * sy)
      ..lineTo(96 * sx, 37 * sy)
      ..lineTo(82 * sx, 43 * sy)
      ..lineTo(76 * sx, 35 * sy)
      ..lineTo(71 * sx, 58 * sy)
      ..lineTo(94 * sx, 121 * sy)
      ..cubicTo(74 * sx, 131 * sy, 46 * sx, 131 * sy, 26 * sx, 121 * sy)
      ..lineTo(49 * sx, 58 * sy)
      ..lineTo(44 * sx, 35 * sy)
      ..lineTo(38 * sx, 43 * sy)
      ..lineTo(24 * sx, 37 * sy)
      ..close();

    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.fill
      ..isAntiAlias = true;

    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant _DressPainter oldDelegate) => oldDelegate.color != color;
}
