// ─── STATE ────────────────────────────────────────────────────────────────────
const state = {
  token: localStorage.getItem('token') || null,
  user: null,
  projects: [],
  currentProject: null,
  currentProjectTasks: [],
  currentProjectMembers: [],
  currentTaskFilter: 'all',
  editingProjectId: null,
  editingTaskId: null,
  myTasks: [],
  myTaskFilter: 'all',
};

// ─── API ───────────────────────────────────────────────────────────────────────
const API = '/api';
async function api(path, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers['Authorization'] = `Bearer ${state.token}`;
  const res = await fetch(API + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null,
  });
  const data = res.status !== 204 ? await res.json().catch(() => ({})) : {};
  if (!res.ok) throw data;
  return data;
}

// ─── AUTH ──────────────────────────────────────────────────────────────────────
function showTab(tab) {
  document.getElementById('login-form').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('register-form').style.display = tab === 'register' ? 'block' : 'none';
  document.querySelectorAll('.auth-tabs .tab-btn').forEach((b, i) =>
    b.classList.toggle('active', (i === 0) === (tab === 'login')));
}

async function login() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const err = document.getElementById('login-error');
  err.textContent = '';
  try {
    const data = await api('/auth/login/', 'POST', { email, password });
    state.token = data.access;
    localStorage.setItem('token', data.access);
    await initApp();
  } catch (e) {
    err.textContent = e.detail || 'Invalid email or password.';
  }
}

async function register() {
  const username = document.getElementById('reg-username').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const err = document.getElementById('register-error');
  err.textContent = '';
  try {
    await api('/auth/register/', 'POST', { username, email, password });
    // Auto-login
    const data = await api('/auth/login/', 'POST', { email, password });
    state.token = data.access;
    localStorage.setItem('token', data.access);
    await initApp();
  } catch (e) {
    err.textContent = Object.values(e).flat().join(' ') || 'Registration failed.';
  }
}

function logout() {
  state.token = null;
  localStorage.removeItem('token');
  document.getElementById('app').style.display = 'none';
  document.getElementById('auth-screen').style.display = 'flex';
}

// ─── INIT ──────────────────────────────────────────────────────────────────────
async function initApp() {
  try {
    state.user = await api('/auth/me/');
    document.getElementById('nav-avatar').textContent =
      state.user.username.charAt(0).toUpperCase();
    document.getElementById('nav-username').textContent = state.user.username;
    document.getElementById('nav-email').textContent = state.user.email;
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('app').style.display = 'flex';
    showView('dashboard');
  } catch (e) {
    logout();
  }
}

// ─── VIEWS ─────────────────────────────────────────────────────────────────────
function showView(view) {
  ['dashboard', 'projects', 'project-detail', 'my-tasks'].forEach(v =>
    document.getElementById(`view-${v}`).style.display = 'none'
  );
  document.getElementById(`view-${view}`).style.display = 'block';
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

  const titles = { dashboard: 'Dashboard', projects: 'Projects', 'project-detail': state.currentProject?.name || 'Project', 'my-tasks': 'My Tasks' };
  document.getElementById('page-title').textContent = titles[view] || view;

  const navMap = { dashboard: 0, projects: 1, 'my-tasks': 2 };
  if (navMap[view] !== undefined) {
    document.querySelectorAll('.nav-item')[navMap[view]].classList.add('active');
  }

  document.getElementById('topbar-actions').innerHTML = '';

  if (view === 'dashboard') loadDashboard();
  else if (view === 'projects') loadProjects();
  else if (view === 'my-tasks') loadMyTasks();

  if (closeSidebar) closeSidebar();
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
}
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ─── DASHBOARD ─────────────────────────────────────────────────────────────────
async function loadDashboard() {
  try {
    const data = await api('/projects/dashboard/');
    const stats = document.getElementById('stats-grid');
    stats.innerHTML = `
      <div class="stat-card">
        <div class="stat-icon purple">📁</div>
        <div><div class="stat-value">${data.total_projects}</div><div class="stat-label">Total Projects</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon yellow">📋</div>
        <div><div class="stat-value">${data.my_tasks.total}</div><div class="stat-label">My Tasks</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green">✅</div>
        <div><div class="stat-value">${data.my_tasks.done}</div><div class="stat-label">Completed</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red">⚠️</div>
        <div><div class="stat-value">${data.overdue_tasks.length}</div><div class="stat-label">Overdue</div></div>
      </div>
    `;

    const overdueList = document.getElementById('overdue-list');
    if (data.overdue_tasks.length === 0) {
      overdueList.innerHTML = '<div class="empty-state"><span>🎉</span>No overdue tasks!</div>';
    } else {
      overdueList.innerHTML = data.overdue_tasks.map(t => renderMiniTask(t)).join('');
    }

    const recentList = document.getElementById('recent-list');
    if (data.recent_tasks.length === 0) {
      recentList.innerHTML = '<div class="empty-state"><span>📝</span>No tasks yet</div>';
    } else {
      recentList.innerHTML = data.recent_tasks.map(t => renderMiniTask(t)).join('');
    }
  } catch (e) { console.error(e); }
}

function renderMiniTask(t) {
  return `<div class="task-item priority-${t.priority} ${t.is_overdue ? 'overdue' : ''}" style="margin-bottom:0">
    <div class="task-content">
      <div class="task-title">${t.title}</div>
      <div class="task-meta">
        <span class="badge badge-${t.status}">${formatStatus(t.status)}</span>
        ${t.due_date ? `<span class="task-due">📅 ${t.due_date}</span>` : ''}
        ${t.is_overdue ? '<span class="badge badge-overdue">Overdue</span>' : ''}
      </div>
    </div>
  </div>`;
}

// ─── PROJECTS ──────────────────────────────────────────────────────────────────
async function loadProjects() {
  try {
    state.projects = await api('/projects/');
    const grid = document.getElementById('projects-grid');
    const actions = document.getElementById('topbar-actions');
    actions.innerHTML = `<button class="btn btn-primary" onclick="openProjectModal()">+ New Project</button>`;

    if (state.projects.length === 0) {
      grid.innerHTML = `
        <div class="new-project-card" onclick="openProjectModal()">
          <span>➕</span><strong>Create your first project</strong>
          <small>Get started by creating a project</small>
        </div>`;
      return;
    }

    grid.innerHTML = state.projects.map(p => {
      const pct = p.task_count > 0 ? Math.round((p.done_count / p.task_count) * 100) : 0;
      const myRole = p.members.find(m => m.user.id === state.user.id)?.role || 'member';
      return `
        <div class="project-card" onclick="openProject(${p.id})">
          <div class="project-card-header">
            <h3>${escHtml(p.name)}</h3>
            <span class="project-badge">${myRole}</span>
          </div>
          <p class="project-desc">${escHtml(p.description || 'No description')}</p>
          <div class="project-meta-row">
            <div class="progress-wrap">
              <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
              <div class="progress-text">${p.done_count}/${p.task_count} tasks done</div>
            </div>
            <span class="badge badge-${pct === 100 && p.task_count > 0 ? 'done' : 'todo'}">${pct}%</span>
          </div>
        </div>`;
    }).join('') + `
      <div class="new-project-card" onclick="openProjectModal()">
        <span>➕</span><strong>New Project</strong>
      </div>`;
  } catch (e) { console.error(e); }
}

function openProjectModal(editId = null) {
  state.editingProjectId = editId;
  document.getElementById('modal-project-title').textContent = editId ? 'Edit Project' : 'New Project';
  if (editId) {
    const p = state.projects.find(x => x.id === editId);
    document.getElementById('proj-name').value = p.name;
    document.getElementById('proj-desc').value = p.description;
  } else {
    document.getElementById('proj-name').value = '';
    document.getElementById('proj-desc').value = '';
  }
  document.getElementById('modal-project-error').textContent = '';
  openModal('modal-project');
}

async function saveProject() {
  const name = document.getElementById('proj-name').value.trim();
  const description = document.getElementById('proj-desc').value.trim();
  const err = document.getElementById('modal-project-error');
  err.textContent = '';
  if (!name) { err.textContent = 'Project name is required.'; return; }
  try {
    if (state.editingProjectId) {
      await api(`/projects/${state.editingProjectId}/`, 'PATCH', { name, description });
    } else {
      await api('/projects/', 'POST', { name, description });
    }
    closeModal();
    loadProjects();
  } catch (e) {
    err.textContent = Object.values(e).flat().join(' ') || 'Failed to save project.';
  }
}

async function openProject(id) {
  try {
    const p = state.projects.find(x => x.id === id) || await api(`/projects/${id}/`);
    state.currentProject = p;
    state.currentTaskFilter = 'all';

    document.getElementById('pd-title').textContent = p.name;
    document.getElementById('pd-desc').textContent = p.description || '';
    document.getElementById('page-title').textContent = p.name;

    const myRole = p.members.find(m => m.user.id === state.user.id)?.role;
    const isAdmin = myRole === 'admin';
    const adminActions = document.getElementById('pd-admin-actions');
    adminActions.innerHTML = isAdmin
      ? `<button class="btn btn-primary btn-sm" onclick="openTaskModal()">+ Add Task</button>
         <button class="btn btn-outline btn-sm" onclick="openProjectModal(${p.id})">Edit</button>
         <button class="btn btn-danger btn-sm" onclick="deleteProject(${p.id})">Delete</button>`
      : '';

    showProjectTab('tasks');
    await loadProjectTasks();
    showView('project-detail');
  } catch (e) { console.error(e); }
}

async function loadProjectTasks() {
  try {
    const filter = state.currentTaskFilter !== 'all' ? `?status=${state.currentTaskFilter}` : '';
    state.currentProjectTasks = await api(`/projects/${state.currentProject.id}/tasks/${filter}`);
    renderProjectTasks();
  } catch (e) { console.error(e); }
}

function renderProjectTasks() {
  const container = document.getElementById('tasks-container');
  if (state.currentProjectTasks.length === 0) {
    container.innerHTML = `<div class="empty-state"><span>📋</span><p>No tasks yet. Add your first task!</p></div>`;
    return;
  }
  container.innerHTML = state.currentProjectTasks.map(t => {
    const myRole = state.currentProject.members.find(m => m.user.id === state.user.id)?.role;
    return `
    <div class="task-item priority-${t.priority} ${t.is_overdue ? 'overdue' : ''}" onclick="viewTask(${t.id})">
      <div class="task-content">
        <div class="task-title">${escHtml(t.title)}</div>
        <div class="task-meta">
          <span class="badge badge-${t.status}">${formatStatus(t.status)}</span>
          <span class="badge badge-${t.priority}">${t.priority}</span>
          ${t.is_overdue ? '<span class="badge badge-overdue">Overdue</span>' : ''}
          ${t.assigned_to ? `<span class="task-assignee">👤 ${escHtml(t.assigned_to.username)}</span>` : ''}
          ${t.due_date ? `<span class="task-due">📅 ${t.due_date}</span>` : ''}
        </div>
      </div>
    </div>`;
  }).join('');
}

function filterTasks(status) {
  state.currentTaskFilter = status;
  document.querySelectorAll('#project-tasks-tab .filter-btn').forEach((b, i) => {
    const vals = ['all', 'todo', 'in_progress', 'done'];
    b.classList.toggle('active', vals[i] === status);
  });
  loadProjectTasks();
}

function showProjectTab(tab) {
  document.getElementById('project-tasks-tab').style.display = tab === 'tasks' ? 'block' : 'none';
  document.getElementById('project-members-tab').style.display = tab === 'members' ? 'block' : 'none';
  document.querySelectorAll('.tabs .tab-btn').forEach((b, i) =>
    b.classList.toggle('active', (i === 0) === (tab === 'tasks')));
  if (tab === 'members') loadMembers();
}

// ─── TASKS ─────────────────────────────────────────────────────────────────────
async function openTaskModal(editId = null) {
  state.editingTaskId = editId;
  document.getElementById('modal-task-title').textContent = editId ? 'Edit Task' : 'New Task';
  document.getElementById('modal-task-error').textContent = '';

  // Load members into assignee dropdown
  const members = state.currentProject.members;
  const sel = document.getElementById('task-assignee');
  sel.innerHTML = '<option value="">Unassigned</option>' +
    members.map(m => `<option value="${m.user.id}">${escHtml(m.user.username)}</option>`).join('');

  if (editId) {
    const t = state.currentProjectTasks.find(x => x.id === editId);
    document.getElementById('task-title').value = t.title;
    document.getElementById('task-desc').value = t.description;
    document.getElementById('task-priority').value = t.priority;
    document.getElementById('task-status').value = t.status;
    document.getElementById('task-due').value = t.due_date || '';
    document.getElementById('task-assignee').value = t.assigned_to?.id || '';
  } else {
    document.getElementById('task-title').value = '';
    document.getElementById('task-desc').value = '';
    document.getElementById('task-priority').value = 'medium';
    document.getElementById('task-status').value = 'todo';
    document.getElementById('task-due').value = '';
    document.getElementById('task-assignee').value = '';
  }
  openModal('modal-task');
}

async function saveTask() {
  const title = document.getElementById('task-title').value.trim();
  const err = document.getElementById('modal-task-error');
  err.textContent = '';
  if (!title) { err.textContent = 'Task title is required.'; return; }

  const assigneeId = document.getElementById('task-assignee').value;
  const body = {
    title,
    description: document.getElementById('task-desc').value.trim(),
    priority: document.getElementById('task-priority').value,
    status: document.getElementById('task-status').value,
    due_date: document.getElementById('task-due').value || null,
    assigned_to_id: assigneeId ? parseInt(assigneeId) : null,
  };

  try {
    if (state.editingTaskId) {
      await api(`/projects/${state.currentProject.id}/tasks/${state.editingTaskId}/`, 'PATCH', body);
    } else {
      await api(`/projects/${state.currentProject.id}/tasks/`, 'POST', body);
    }
    closeModal();
    await loadProjectTasks();
    // Refresh project data for progress bar
    state.currentProject = await api(`/projects/${state.currentProject.id}/`);
  } catch (e) {
    err.textContent = Object.values(e).flat().join(' ') || 'Failed to save task.';
  }
}

function viewTask(id) {
  const t = state.currentProjectTasks.find(x => x.id === id);
  if (!t) return;

  const myRole = state.currentProject.members.find(m => m.user.id === state.user.id)?.role;
  const isAdmin = myRole === 'admin';
  const isAssignee = t.assigned_to?.id === state.user.id;

  document.getElementById('tv-title').textContent = t.title;
  document.getElementById('tv-body').innerHTML = `
    <div class="task-view-row"><strong>Status</strong><span class="badge badge-${t.status}">${formatStatus(t.status)}</span></div>
    <div class="task-view-row"><strong>Priority</strong><span class="badge badge-${t.priority}">${t.priority}</span></div>
    <div class="task-view-row"><strong>Assigned To</strong><span>${t.assigned_to ? escHtml(t.assigned_to.username) : 'Unassigned'}</span></div>
    <div class="task-view-row"><strong>Due Date</strong><span>${t.due_date || 'No due date'}</span></div>
    <div class="task-view-row"><strong>Created By</strong><span>${escHtml(t.created_by.username)}</span></div>
    ${t.is_overdue ? '<div class="task-view-row"><span class="badge badge-overdue">⚠️ This task is overdue</span></div>' : ''}
    <div class="task-view-desc">${escHtml(t.description || 'No description provided.')}</div>
  `;

  const footer = document.getElementById('tv-footer');
  if (isAdmin) {
    footer.innerHTML = `
      <button class="btn btn-outline btn-sm" onclick="closeModal();openTaskModal(${t.id})">Edit</button>
      <button class="btn btn-danger btn-sm" onclick="deleteTask(${t.id})">Delete</button>
    `;
  } else if (isAssignee) {
    footer.innerHTML = `
      <select id="quick-status" class="btn btn-outline btn-sm" style="cursor:pointer">
        <option value="todo" ${t.status==='todo'?'selected':''}>To Do</option>
        <option value="in_progress" ${t.status==='in_progress'?'selected':''}>In Progress</option>
        <option value="done" ${t.status==='done'?'selected':''}>Done</option>
      </select>
      <button class="btn btn-primary btn-sm" onclick="updateMyTaskStatus(${t.id})">Update Status</button>
    `;
  } else {
    footer.innerHTML = '';
  }

  openModal('modal-task-view');
}

async function updateMyTaskStatus(taskId) {
  const status = document.getElementById('quick-status').value;
  try {
    await api(`/projects/${state.currentProject.id}/tasks/${taskId}/`, 'PATCH', { status });
    closeModal();
    await loadProjectTasks();
  } catch (e) { alert('Failed to update status.'); }
}

async function deleteTask(id) {
  if (!confirm('Delete this task?')) return;
  try {
    await api(`/projects/${state.currentProject.id}/tasks/${id}/`, 'DELETE');
    closeModal();
    await loadProjectTasks();
    state.currentProject = await api(`/projects/${state.currentProject.id}/`);
  } catch (e) { alert('Failed to delete task.'); }
}

async function deleteProject(id) {
  if (!confirm('Delete this project and all its tasks?')) return;
  try {
    await api(`/projects/${id}/`, 'DELETE');
    showView('projects');
  } catch (e) { alert(e.detail || 'Failed to delete project.'); }
}

// ─── MEMBERS ───────────────────────────────────────────────────────────────────
async function loadMembers() {
  try {
    state.currentProjectMembers = state.currentProject.members;
    const list = document.getElementById('members-list');
    const myRole = state.currentProjectMembers.find(m => m.user.id === state.user.id)?.role;
    const isAdmin = myRole === 'admin';

    if (isAdmin) {
      const actions = document.getElementById('pd-admin-actions');
      if (!actions.querySelector('.add-member-btn')) {
        actions.innerHTML += `<button class="btn btn-outline btn-sm add-member-btn" onclick="openMemberModal()">+ Add Member</button>`;
      }
    }

    list.innerHTML = state.currentProjectMembers.map(m => `
      <div class="member-item">
        <div class="avatar">${m.user.username.charAt(0).toUpperCase()}</div>
        <div class="member-info">
          <div class="member-name">${escHtml(m.user.username)}</div>
          <div class="member-email">${escHtml(m.user.email)}</div>
        </div>
        <span class="role-badge role-${m.role}">${m.role}</span>
        ${isAdmin && m.user.id !== state.user.id
          ? `<button class="btn btn-danger btn-sm" onclick="removeMember(${m.user.id})">Remove</button>`
          : ''}
      </div>`).join('');
  } catch (e) { console.error(e); }
}

async function openMemberModal() {
  try {
    const allUsers = await api('/auth/users/');
    const memberIds = state.currentProject.members.map(m => m.user.id);
    const available = allUsers.filter(u => !memberIds.includes(u.id));

    const sel = document.getElementById('member-user');
    if (available.length === 0) {
      sel.innerHTML = '<option>No users available</option>';
    } else {
      sel.innerHTML = available.map(u => `<option value="${u.id}">${escHtml(u.username)} (${escHtml(u.email)})</option>`).join('');
    }
    document.getElementById('modal-member-error').textContent = '';
    openModal('modal-member');
  } catch (e) { console.error(e); }
}

async function addMember() {
  const userId = document.getElementById('member-user').value;
  const role = document.getElementById('member-role').value;
  const err = document.getElementById('modal-member-error');
  err.textContent = '';
  try {
    await api(`/projects/${state.currentProject.id}/members/`, 'POST', { user_id: parseInt(userId), role });
    state.currentProject = await api(`/projects/${state.currentProject.id}/`);
    closeModal();
    loadMembers();
  } catch (e) {
    err.textContent = Object.values(e).flat().join(' ') || 'Failed to add member.';
  }
}

async function removeMember(userId) {
  if (!confirm('Remove this member from the project?')) return;
  try {
    await api(`/projects/${state.currentProject.id}/members/`, 'DELETE', { user_id: userId });
    state.currentProject = await api(`/projects/${state.currentProject.id}/`);
    loadMembers();
  } catch (e) { alert('Failed to remove member.'); }
}

// ─── MY TASKS ──────────────────────────────────────────────────────────────────
async function loadMyTasks() {
  try {
    const projects = await api('/projects/');
    state.myTasks = [];
    for (const p of projects) {
      const tasks = await api(`/projects/${p.id}/tasks/`);
      const mine = tasks.filter(t => t.assigned_to?.id === state.user.id);
      mine.forEach(t => { t._projectName = p.name; t._projectId = p.id; });
      state.myTasks.push(...mine);
    }
    renderMyTasks();
  } catch (e) { console.error(e); }
}

function filterMyTasks(status) {
  state.myTaskFilter = status;
  document.querySelectorAll('#view-my-tasks .filter-btn').forEach((b, i) => {
    const vals = ['all', 'todo', 'in_progress', 'done'];
    b.classList.toggle('active', vals[i] === status);
  });
  renderMyTasks();
}

function renderMyTasks() {
  const list = document.getElementById('my-tasks-list');
  let tasks = state.myTasks;
  if (state.myTaskFilter !== 'all') tasks = tasks.filter(t => t.status === state.myTaskFilter);

  if (tasks.length === 0) {
    list.innerHTML = `<div class="empty-state"><span>🎉</span><p>No tasks here!</p></div>`;
    return;
  }
  list.innerHTML = tasks.map(t => `
    <div class="task-item priority-${t.priority} ${t.is_overdue ? 'overdue' : ''}">
      <div class="task-content">
        <div class="task-title">${escHtml(t.title)}</div>
        <div class="task-meta">
          <span class="badge badge-${t.status}">${formatStatus(t.status)}</span>
          <span class="badge badge-${t.priority}">${t.priority}</span>
          ${t.is_overdue ? '<span class="badge badge-overdue">Overdue</span>' : ''}
          <span class="task-due">📁 ${escHtml(t._projectName)}</span>
          ${t.due_date ? `<span class="task-due">📅 ${t.due_date}</span>` : ''}
        </div>
      </div>
    </div>`).join('');
}

// ─── MODALS ────────────────────────────────────────────────────────────────────
function openModal(id) {
  document.getElementById('modal-overlay').classList.add('show');
  document.getElementById(id).classList.add('show');
}
function closeModal() {
  document.getElementById('modal-overlay').classList.remove('show');
  document.querySelectorAll('.modal').forEach(m => m.classList.remove('show'));
}

// ─── UTILS ─────────────────────────────────────────────────────────────────────
function formatStatus(s) {
  return { todo: 'To Do', in_progress: 'In Progress', done: 'Done' }[s] || s;
}
function escHtml(str) {
  if (!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ─── BOOT ──────────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  if (state.token) initApp();
});

// Enter key support
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if (e.key === 'Enter' && document.getElementById('auth-screen').style.display !== 'none') {
    if (document.getElementById('login-form').style.display !== 'none') login();
  }
});
