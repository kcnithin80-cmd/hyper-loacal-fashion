from rest_framework.permissions import BasePermission


class IsCustomer(BasePermission):
    message = "Only customer accounts can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == "CUSTOMER")


class IsShopOwner(BasePermission):
    message = "Only shop owner accounts can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == "SHOP_OWNER")


class HasOwnedShop(BasePermission):
    message = "Please create your shop profile before accessing this resource."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.role == "SHOP_OWNER"
            and hasattr(user, "shop")
        )


class IsShopRecordOwner(BasePermission):
    """Object-level check ensuring a shop owner can only touch their own records."""

    message = "You do not have permission to access another shop's record."

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not (user and user.is_authenticated and user.role == "SHOP_OWNER"):
            return False
        if hasattr(obj, "owner_id"):
            return obj.owner_id == user.id
        if hasattr(obj, "shop_id"):
            return hasattr(user, "shop") and obj.shop_id == user.shop.id
        if hasattr(obj, "product") and hasattr(obj.product, "shop_id"):
            return hasattr(user, "shop") and obj.product.shop_id == user.shop.id
        return False


class IsCustomerOwner(BasePermission):
    """Object-level check ensuring a customer can only touch their own records."""

    message = "You do not have permission to access another user's record."

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not (user and user.is_authenticated):
            return False
        if hasattr(obj, "customer_id"):
            return obj.customer_id == user.id
        if hasattr(obj, "reporter_id"):
            return obj.reporter_id == user.id
        return False
