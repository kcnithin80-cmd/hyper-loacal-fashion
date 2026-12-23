import re

from django.conf import settings
from django.core.exceptions import ValidationError

PHONE_RE = re.compile(r"^\+?[0-9]{10,15}$")
HEX_COLOR_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")


def validate_phone(value: str) -> str:
    cleaned = value.replace(" ", "").replace("-", "")
    if not PHONE_RE.match(cleaned):
        raise ValidationError("Enter a valid phone number (10 to 15 digits, optional leading +).")
    return cleaned


def validate_hex_color(value: str) -> str:
    if value and not HEX_COLOR_RE.match(value):
        raise ValidationError("Enter a valid 6-digit hex colour such as #C5A25D.")
    return value.upper() if value else value


def validate_image_file(file_obj):
    max_bytes = settings.MAX_IMAGE_UPLOAD_MB * 1024 * 1024
    if file_obj.size > max_bytes:
        raise ValidationError(f"Image must be {settings.MAX_IMAGE_UPLOAD_MB} MB or smaller.")

    ext = file_obj.name.rsplit(".", 1)[-1].lower() if "." in file_obj.name else ""
    if ext not in settings.ALLOWED_IMAGE_EXTENSIONS:
        allowed = ", ".join(settings.ALLOWED_IMAGE_EXTENSIONS)
        raise ValidationError(f"Unsupported image type. Allowed: {allowed}.")
    return file_obj
