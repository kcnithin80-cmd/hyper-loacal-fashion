from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.views import exception_handler


class ConflictError(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "The request conflicts with the current state of the resource."
    default_code = "conflict"


def custom_exception_handler(exc, context):
    """Consistent JSON error envelope across all API responses."""
    response = exception_handler(exc, context)
    if response is not None:
        detail = response.data
        if isinstance(detail, dict) and "detail" in detail and len(detail) == 1:
            message = str(detail["detail"])
            errors = None
        elif isinstance(detail, list):
            message = str(detail[0]) if detail else "Request failed."
            errors = detail
        else:
            message = "Validation failed." if response.status_code == 400 else "Request failed."
            errors = detail

        payload = {
            "success": False,
            "message": message,
        }
        if errors is not None:
            payload["errors"] = errors
        response.data = payload
    return response
