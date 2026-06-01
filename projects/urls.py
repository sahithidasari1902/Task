from django.urls import path
from .views import (
    ProjectListCreateView, ProjectDetailView, ProjectMemberView,
    TaskListCreateView, TaskDetailView, DashboardView
)

urlpatterns = [
    path('dashboard/', DashboardView.as_view()),
    path('', ProjectListCreateView.as_view()),
    path('<int:pk>/', ProjectDetailView.as_view()),
    path('<int:project_id>/members/', ProjectMemberView.as_view()),
    path('<int:project_id>/tasks/', TaskListCreateView.as_view()),
    path('<int:project_id>/tasks/<int:pk>/', TaskDetailView.as_view()),
]
