# ⚡ TeamTask — Team Task Manager

A full-stack web app for managing projects and tasks with role-based access control (Admin/Member).

**Live Demo:** [your-app.railway.app](https://your-app.railway.app)  
**GitHub Repo:** [github.com/yourusername/teamtask](https://github.com/yourusername/teamtask)

---

## Features

### Authentication
- User signup & login with JWT tokens
- Secure password hashing via Django

### Role-Based Access Control
| Action | Admin | Member |
|--------|-------|--------|
| Create/edit/delete project | ✅ | ❌ |
| Add/remove members | ✅ | ❌ |
| Create/assign/delete tasks | ✅ | ❌ |
| Update own task status | ✅ | ✅ |
| View project tasks | ✅ | ✅ |

### Project Management
- Create projects with name & description
- Invite team members with Admin or Member roles
- View progress bar per project (tasks done/total)

### Task Management
- Create tasks with title, description, priority (Low/Medium/High), status, due date, and assignee
- Filter tasks by status (To Do / In Progress / Done)
- Overdue task detection and highlighting
- Members can update status of their own assigned tasks

### Dashboard
- Overview: total projects, total tasks, completed tasks, overdue count
- Overdue tasks list
- Recent activity feed

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.11, Django 4.2, Django REST Framework |
| Auth | JWT (djangorestframework-simplejwt) |
| Database | SQLite (dev) / PostgreSQL (production) |
| Frontend | Vanilla HTML, CSS, JavaScript (no frameworks) |
| Deployment | Railway + Gunicorn + WhiteNoise |

---

## Local Setup

```bash
# 1. Clone the repo
git clone https://github.com/yourusername/teamtask.git
cd teamtask

# 2. Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Run migrations
python manage.py migrate

# 5. Start server
python manage.py runserver
```

Open [http://localhost:8000](http://localhost:8000)

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register/` | Register new user |
| POST | `/api/auth/login/` | Login → returns JWT |
| GET | `/api/auth/me/` | Get current user |
| GET | `/api/auth/users/` | List all users |

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects/` | List my projects |
| POST | `/api/projects/` | Create project |
| GET | `/api/projects/{id}/` | Get project detail |
| PATCH | `/api/projects/{id}/` | Update project (admin only) |
| DELETE | `/api/projects/{id}/` | Delete project (owner only) |
| GET | `/api/projects/dashboard/` | Dashboard stats |

### Members
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects/{id}/members/` | List members |
| POST | `/api/projects/{id}/members/` | Add member (admin only) |
| DELETE | `/api/projects/{id}/members/` | Remove member (admin only) |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects/{id}/tasks/` | List tasks (filterable by ?status=) |
| POST | `/api/projects/{id}/tasks/` | Create task (admin only) |
| GET | `/api/projects/{id}/tasks/{tid}/` | Get task |
| PATCH | `/api/projects/{id}/tasks/{tid}/` | Update task |
| DELETE | `/api/projects/{id}/tasks/{tid}/` | Delete task (admin only) |

---

## Deploy to Railway

1. Push code to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
3. Add a **PostgreSQL** database service
4. Set environment variables:
   ```
   SECRET_KEY=your-secret-key
   DEBUG=False
   ALLOWED_HOSTS=your-app.railway.app
   DATABASE_URL=<auto-filled by Railway>
   ```
5. Railway auto-runs: `python manage.py migrate && gunicorn config.wsgi`

---

## Project Structure

```
teamtask/
├── config/          # Django settings & URL routing
├── accounts/        # Custom User model, auth views
├── projects/        # Project, Task, Member models & APIs
├── templates/       # Single-page HTML frontend
├── static/
│   ├── css/style.css
│   └── js/app.js
├── requirements.txt
├── Procfile         # For Railway/Heroku
└── railway.json     # Railway config
```

---

Built with Django REST Framework · Deployed on Railway
