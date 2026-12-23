from rest_framework import generics

from apps.core.permissions import IsCustomer

from .models import Complaint
from .serializers import ComplaintSerializer


class ComplaintListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsCustomer]
    serializer_class = ComplaintSerializer

    def get_queryset(self):
        return (
            Complaint.objects.filter(reporter=self.request.user)
            .select_related("shop", "order")
            .order_by("-created_at")
        )

    def perform_create(self, serializer):
        serializer.save(reporter=self.request.user)


class ComplaintDetailView(generics.RetrieveAPIView):
    permission_classes = [IsCustomer]
    serializer_class = ComplaintSerializer

    def get_queryset(self):
        return Complaint.objects.filter(reporter=self.request.user).select_related("shop", "order")
