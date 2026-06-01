from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from django.utils import timezone
from .models import Project, ProjectMember, Task
from .serializers import ProjectSerializer, ProjectMemberSerializer, TaskSerializer
from .permissions import IsProjectAdmin

class ProjectListCreateView(generics.ListCreateAPIView):
    serializer_class = ProjectSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Project.objects.filter(members__user=self.request.user).distinct()

class ProjectDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ProjectSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Project.objects.filter(members__user=self.request.user)

    def update(self, request, *args, **kwargs):
        project = self.get_object()
        if not ProjectMember.objects.filter(project=project, user=request.user, role='admin').exists():
            return Response({'detail': 'Only admins can edit projects.'}, status=403)
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        project = self.get_object()
        if project.owner != request.user:
            return Response({'detail': 'Only the owner can delete a project.'}, status=403)
        return super().destroy(request, *args, **kwargs)

class ProjectMemberView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, project_id):
        project = get_object_or_404(Project, id=project_id, members__user=request.user)
        members = ProjectMember.objects.filter(project=project)
        return Response(ProjectMemberSerializer(members, many=True).data)

    def post(self, request, project_id):
        project = get_object_or_404(Project, id=project_id)
        if not ProjectMember.objects.filter(project=project, user=request.user, role='admin').exists():
            return Response({'detail': 'Only admins can add members.'}, status=403)
        serializer = ProjectMemberSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(project=project)
            return Response(serializer.data, status=201)
        return Response(serializer.errors, status=400)

    def delete(self, request, project_id):
        project = get_object_or_404(Project, id=project_id)
        if not ProjectMember.objects.filter(project=project, user=request.user, role='admin').exists():
            return Response({'detail': 'Only admins can remove members.'}, status=403)
        user_id = request.data.get('user_id')
        ProjectMember.objects.filter(project=project, user_id=user_id).delete()
        return Response(status=204)

class TaskListCreateView(generics.ListCreateAPIView):
    serializer_class = TaskSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_project(self):
        return get_object_or_404(Project, id=self.kwargs['project_id'], members__user=self.request.user)

    def get_queryset(self):
        project = self.get_project()
        qs = Task.objects.filter(project=project)
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs.order_by('-created_at')

    def perform_create(self, serializer):
        project = self.get_project()
        if not ProjectMember.objects.filter(project=project, user=self.request.user, role='admin').exists():
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('Only admins can create tasks.')
        serializer.save(project=project, created_by=self.request.user)

class TaskDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TaskSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Task.objects.filter(project__members__user=self.request.user)

    def update(self, request, *args, **kwargs):
        task = self.get_object()
        is_admin = ProjectMember.objects.filter(
            project=task.project, user=request.user, role='admin').exists()
        is_assignee = task.assigned_to == request.user

        # Members can only update status of their own tasks
        if not is_admin:
            if not is_assignee:
                return Response({'detail': 'Permission denied.'}, status=403)
            allowed = {'status'}
            if set(request.data.keys()) - allowed:
                return Response({'detail': 'Members can only update task status.'}, status=403)
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        task = self.get_object()
        if not ProjectMember.objects.filter(project=task.project, user=request.user, role='admin').exists():
            return Response({'detail': 'Only admins can delete tasks.'}, status=403)
        return super().destroy(request, *args, **kwargs)

class DashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        today = timezone.now().date()

        projects = Project.objects.filter(members__user=user)
        my_tasks = Task.objects.filter(project__in=projects, assigned_to=user)

        overdue = Task.objects.filter(
            project__in=projects,
            due_date__lt=today,
            status__in=['todo', 'in_progress']
        )

        return Response({
            'total_projects': projects.count(),
            'my_tasks': {
                'total': my_tasks.count(),
                'todo': my_tasks.filter(status='todo').count(),
                'in_progress': my_tasks.filter(status='in_progress').count(),
                'done': my_tasks.filter(status='done').count(),
            },
            'overdue_tasks': TaskSerializer(overdue[:10], many=True, context={'request': request}).data,
            'recent_tasks': TaskSerializer(
                my_tasks.order_by('-updated_at')[:5], many=True, context={'request': request}
            ).data,
        })
