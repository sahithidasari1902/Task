from rest_framework.permissions import BasePermission
from .models import ProjectMember

class IsProjectAdmin(BasePermission):
    def has_object_permission(self, request, view, obj):
        # obj is a Project
        return ProjectMember.objects.filter(
            project=obj, user=request.user, role='admin'
        ).exists()

class IsProjectMember(BasePermission):
    def has_object_permission(self, request, view, obj):
        return ProjectMember.objects.filter(
            project=obj, user=request.user
        ).exists()
