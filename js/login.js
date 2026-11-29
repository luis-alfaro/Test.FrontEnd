import { authApi } from './api.js';

const els = {
  form: document.getElementById('login-form'),
  username: document.getElementById('username'),
  password: document.getElementById('password'),
  error: document.getElementById('login-error'),
  submitBtn: document.getElementById('login-submit'),
  submitLabel: document.querySelector('#login-submit .btn-label'),
};

function setError(message) {
  els.error.textContent = message;
  els.error.hidden = !message;
}

function setSubmitting(isSubmitting) {
  els.submitBtn.disabled = isSubmitting;
  els.submitLabel.textContent = isSubmitting ? 'Entrando…' : 'Entrar';
}

async function handleSubmit(event) {
  event.preventDefault();
  setError('');

  const username = els.username.value.trim();
  const password = els.password.value;

  if (!username || !password) {
    setError('Introduce el username y la contraseña.');
    return;
  }

  setSubmitting(true);

  try {
    await authApi.login({ username, password });
    window.location.assign('/users');
  } catch (error) {
    setError(error.message);
    els.password.value = '';
    els.password.focus();
  } finally {
    setSubmitting(false);
  }
}

els.form.addEventListener('submit', handleSubmit);

// Si ya hay una sesión activa, no hace falta volver a iniciar sesión.
authApi
  .me()
  .then(() => window.location.replace('/users'))
  .catch(() => {});
