import { authApi, userApi } from './api.js';

const ROLE_CLASS = {
  Administrador: 'admin',
  Jugador: 'jugador',
};

const EMPTY_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
       stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19"></path>
    <circle cx="10" cy="8" r="3.5"></circle>
    <path d="M20 19v-1.5a3.5 3.5 0 0 0-2.6-3.4"></path>
    <path d="M15.5 4.6a3.5 3.5 0 0 1 0 6.8"></path>
  </svg>
`;

const els = {
  form: document.getElementById('user-form'),
  formCard: document.getElementById('form-card'),
  formTitle: document.getElementById('form-title'),
  formSubtitle: document.getElementById('form-subtitle'),
  username: document.getElementById('username'),
  rol: document.getElementById('rol'),
  password: document.getElementById('password'),
  passwordHint: document.getElementById('password-hint'),
  formError: document.getElementById('form-error'),
  submitBtn: document.getElementById('submit-btn'),
  submitLabel: document.querySelector('#submit-btn .btn-label'),
  cancelBtn: document.getElementById('cancel-btn'),
  body: document.getElementById('users-body'),
  count: document.getElementById('user-count'),
  search: document.getElementById('search'),
  refreshBtn: document.getElementById('refresh-btn'),
  apiStatus: document.getElementById('api-status'),
  apiStatusText: document.getElementById('api-status-text'),
  currentUser: document.getElementById('current-user'),
  currentRole: document.getElementById('current-role'),
  logoutBtn: document.getElementById('logout-btn'),
  toastStack: document.getElementById('toast-stack'),
  deleteDialog: document.getElementById('delete-dialog'),
  deleteName: document.getElementById('delete-name'),
  confirmDeleteBtn: document.getElementById('confirm-delete-btn'),
  cancelDeleteBtn: document.getElementById('cancel-delete-btn'),
};

const state = {
  users: [],
  editingId: null,
  search: '',
  pendingDeleteId: null,
  currentUser: null,
};

/* ------------------------------------------------------------------ */
/* Utilidades de UI                                                    */
/* ------------------------------------------------------------------ */

function normalize(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function getInitials(username) {
  const words = username.trim().split(/\s+/);
  const initials = words.slice(0, 2).map((word) => word[0] ?? '');
  return initials.join('').toUpperCase();
}

function setApiStatus(status) {
  els.apiStatus.dataset.state = status;

  const labels = {
    online: 'API conectada',
    offline: 'API desconectada',
    checking: 'Conectando con la API…',
  };

  els.apiStatusText.textContent = labels[status] ?? labels.checking;
}

function renderCurrentUser(user) {
  state.currentUser = user;
  els.currentUser.textContent = user.username;
  els.currentRole.textContent = user.rol;
}

function setFormError(message) {
  els.formError.textContent = message;
  els.formError.hidden = !message;
}

function clearFormError() {
  setFormError('');
}

function showToast(message, type = 'success') {
  const icons = { success: '✓', error: '!', info: 'i' };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const icon = document.createElement('span');
  icon.className = 'toast-icon';
  icon.textContent = icons[type] ?? icons.info;

  const text = document.createElement('span');
  text.className = 'toast-text';
  text.textContent = message;

  toast.append(icon, text);
  els.toastStack.append(toast);

  window.setTimeout(() => {
    toast.classList.add('is-leaving');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }, 3800);
}

/* ------------------------------------------------------------------ */
/* Tabla                                                               */
/* ------------------------------------------------------------------ */

function setTableState(message, variant = 'loading') {
  const row = document.createElement('tr');
  row.className = 'state-row';

  const cell = document.createElement('td');
  cell.colSpan = 4;
  cell.className =
    variant === 'error' ? 'state-message state-error' : 'state-message';
  cell.textContent = message;

  row.append(cell);
  els.body.replaceChildren(row);
}

function renderEmptyState(isSearching) {
  const row = document.createElement('tr');
  row.className = 'state-row';

  const cell = document.createElement('td');
  cell.colSpan = 4;

  const wrapper = document.createElement('div');
  wrapper.className = 'empty-state';

  const icon = document.createElement('div');
  icon.className = 'empty-icon';
  icon.innerHTML = EMPTY_ICON;

  const title = document.createElement('h3');
  title.textContent = isSearching
    ? 'Sin coincidencias'
    : 'Todavía no hay usuarios';

  const description = document.createElement('p');
  description.textContent = isSearching
    ? 'Prueba con otro username o rol.'
    : 'Registra el primero con el formulario.';

  wrapper.append(icon, title, description);
  cell.append(wrapper);
  row.append(cell);
  els.body.replaceChildren(row);
}

function buildActionButton(action, id, label, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `btn btn-small ${className}`;
  button.dataset.action = action;
  button.dataset.id = String(id);
  button.textContent = label;
  button.setAttribute('aria-label', `${label} usuario #${id}`);
  return button;
}

function buildRow(user) {
  const row = document.createElement('tr');
  row.className = 'user-row';

  const idCell = document.createElement('td');
  idCell.className = 'cell-id';
  idCell.textContent = `#${user.id}`;

  const usernameCell = document.createElement('td');
  usernameCell.className = 'cell-username';

  const avatar = document.createElement('span');
  avatar.className = 'avatar';
  avatar.textContent = getInitials(user.username);
  avatar.setAttribute('aria-hidden', 'true');

  const usernameText = document.createElement('span');
  usernameText.textContent = user.username;

  usernameCell.append(avatar, usernameText);

  const roleCell = document.createElement('td');
  const badge = document.createElement('span');
  badge.className = `badge badge-${ROLE_CLASS[user.rol] ?? 'jugador'}`;
  badge.textContent = user.rol;
  roleCell.append(badge);

  const actionsCell = document.createElement('td');
  actionsCell.className = 'cell-actions';

  const actions = document.createElement('div');
  actions.className = 'row-actions';
  actions.append(
    buildActionButton('edit', user.id, 'Editar', 'btn-edit'),
    buildActionButton('delete', user.id, 'Eliminar', 'btn-delete'),
  );
  actionsCell.append(actions);

  row.append(idCell, usernameCell, roleCell, actionsCell);
  return row;
}

function renderUsers() {
  const query = normalize(state.search.trim());

  const filtered = state.users.filter((user) => {
    if (!query) {
      return true;
    }

    return (
      normalize(user.username).includes(query) ||
      normalize(user.rol).includes(query) ||
      String(user.id) === query
    );
  });

  els.count.textContent = String(state.users.length);

  if (filtered.length === 0) {
    renderEmptyState(query.length > 0);
    return;
  }

  const fragment = document.createDocumentFragment();
  filtered.forEach((user) => fragment.append(buildRow(user)));
  els.body.replaceChildren(fragment);
}

/* ------------------------------------------------------------------ */
/* Formulario                                                          */
/* ------------------------------------------------------------------ */

function setSubmitting(isSubmitting) {
  els.submitBtn.disabled = isSubmitting;

  if (isSubmitting) {
    els.submitLabel.textContent = 'Guardando…';
    return;
  }

  els.submitLabel.textContent =
    state.editingId !== null ? 'Actualizar usuario' : 'Guardar usuario';
}

function resetForm({ keepFocus = false } = {}) {
  state.editingId = null;
  els.form.reset();
  els.rol.value = '';

  els.password.value = '';
  els.password.required = true;
  els.password.placeholder = 'Mínimo 6 caracteres';
  els.passwordHint.textContent = 'Mínimo 6 caracteres.';

  els.formTitle.textContent = 'Nuevo usuario';
  els.formSubtitle.textContent =
    'Completa los datos para registrar un usuario.';
  els.cancelBtn.hidden = true;
  els.submitLabel.textContent = 'Guardar usuario';
  els.formCard.classList.remove('is-editing');
  clearFormError();

  if (keepFocus) {
    els.username.focus();
  }
}

function startEdit(id) {
  const user = state.users.find((item) => item.id === id);

  if (!user) {
    return;
  }

  state.editingId = id;
  els.username.value = user.username;
  els.rol.value = user.rol;

  els.password.value = '';
  els.password.required = false;
  els.password.placeholder = 'Dejar en blanco para mantener la actual';
  els.passwordHint.textContent =
    'Déjala en blanco para conservar la contraseña actual.';

  els.formTitle.textContent = 'Editar usuario';
  els.formSubtitle.textContent = `Actualizando el usuario #${user.id}.`;
  els.cancelBtn.hidden = false;
  els.submitLabel.textContent = 'Actualizar usuario';
  els.formCard.classList.add('is-editing');
  clearFormError();
  els.formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  els.username.focus({ preventScroll: true });
}

async function handleSubmit(event) {
  event.preventDefault();
  clearFormError();

  const username = els.username.value.trim();
  const rol = els.rol.value;
  const password = els.password.value;
  const isEditing = state.editingId !== null;

  if (/\s/.test(username)) {
    setFormError('El username no puede contener espacios.');
    els.username.focus();
    return;
  }

  if (username.length < 2) {
    setFormError('El username debe tener al menos 2 caracteres.');
    els.username.focus();
    return;
  }

  if (!rol) {
    setFormError('Selecciona un rol para el usuario.');
    els.rol.focus();
    return;
  }

  if (!isEditing && password.length < 6) {
    setFormError('La contraseña debe tener al menos 6 caracteres.');
    els.password.focus();
    return;
  }

  if (isEditing && password.length > 0 && password.length < 6) {
    setFormError('La nueva contraseña debe tener al menos 6 caracteres.');
    els.password.focus();
    return;
  }

  const payload = { username, rol };

  if (password.length > 0) {
    payload.password = password;
  }

  setSubmitting(true);

  try {
    if (isEditing) {
      await userApi.update(state.editingId, payload);
      showToast('Usuario actualizado correctamente.');
    } else {
      await userApi.create(payload);
      showToast('Usuario creado correctamente.');
    }

    resetForm();
    await loadUsers({ silent: true });
  } catch (error) {
    setFormError(error.message);
    showToast(error.message, 'error');
  } finally {
    setSubmitting(false);
  }
}

/* ------------------------------------------------------------------ */
/* Eliminación                                                         */
/* ------------------------------------------------------------------ */

function openDeleteDialog(id) {
  const user = state.users.find((item) => item.id === id);

  if (!user) {
    return;
  }

  state.pendingDeleteId = id;
  els.deleteName.textContent = user.username;
  els.deleteDialog.showModal();
}

function closeDeleteDialog() {
  state.pendingDeleteId = null;

  if (els.deleteDialog.open) {
    els.deleteDialog.close();
  }
}

async function confirmDelete() {
  if (state.pendingDeleteId === null) {
    return;
  }

  const id = state.pendingDeleteId;
  const user = state.users.find((item) => item.id === id);

  els.confirmDeleteBtn.disabled = true;
  els.confirmDeleteBtn.textContent = 'Eliminando…';

  try {
    await userApi.remove(id);

    if (state.editingId === id) {
      resetForm();
    }

    closeDeleteDialog();
    showToast(`Usuario "${user?.username ?? id}" eliminado.`);
    await loadUsers({ silent: true });
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    els.confirmDeleteBtn.disabled = false;
    els.confirmDeleteBtn.textContent = 'Sí, eliminar';
  }
}

/* ------------------------------------------------------------------ */
/* Carga de datos                                                      */
/* ------------------------------------------------------------------ */

async function loadUsers({ silent = false } = {}) {
  if (!silent) {
    setTableState('Cargando usuarios…');
  }

  try {
    state.users = await userApi.list();
    renderUsers();
    setApiStatus('online');
    return true;
  } catch (error) {
    setApiStatus('offline');

    if (!silent) {
      setTableState(
        'No se pudieron cargar los usuarios. Verifica que el backend esté en ejecución.',
        'error',
      );
    }

    showToast(error.message, 'error');
    return false;
  }
}

async function handleRefresh() {
  els.refreshBtn.disabled = true;
  els.refreshBtn.classList.add('is-spinning');

  try {
    const loaded = await loadUsers();

    if (loaded) {
      showToast('Lista actualizada.', 'info');
    }
  } finally {
    els.refreshBtn.disabled = false;
    els.refreshBtn.classList.remove('is-spinning');
  }
}

/* ------------------------------------------------------------------ */
/* Eventos e inicialización                                            */
/* ------------------------------------------------------------------ */

function bindEvents() {
  els.form.addEventListener('submit', handleSubmit);

  els.cancelBtn.addEventListener('click', () => {
    resetForm({ keepFocus: true });
    showToast('Edición cancelada.', 'info');
  });

  els.body.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');

    if (!button) {
      return;
    }

    const id = Number(button.dataset.id);

    if (button.dataset.action === 'edit') {
      startEdit(id);
    }

    if (button.dataset.action === 'delete') {
      openDeleteDialog(id);
    }
  });

  els.search.addEventListener('input', (event) => {
    state.search = event.target.value;
    renderUsers();
  });

  els.refreshBtn.addEventListener('click', handleRefresh);
  els.logoutBtn.addEventListener('click', async () => {
    els.logoutBtn.disabled = true;

    try {
      await authApi.logout();
    } catch {
      // Se redirige al login de todas formas para evitar una sesión inconsistente.
    } finally {
      window.location.assign('/login');
    }
  });
  els.confirmDeleteBtn.addEventListener('click', confirmDelete);
  els.cancelDeleteBtn.addEventListener('click', closeDeleteDialog);

  els.deleteDialog.addEventListener('close', () => {
    state.pendingDeleteId = null;
  });

  els.deleteDialog.addEventListener('click', (event) => {
    if (event.target === els.deleteDialog) {
      closeDeleteDialog();
    }
  });
}

async function init() {
  try {
    const { data: user } = await authApi.me();
    renderCurrentUser(user);
    bindEvents();
    await loadUsers();
  } catch {
    window.location.replace('/login');
  }
}

init();
