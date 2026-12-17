async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function fetchAuthSession() {
  return apiJson('/api/auth', { method: 'GET' });
}

export function bootstrapFirstAdmin(payload) {
  return apiJson('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'bootstrap', ...payload }),
  });
}

export function loginAdmin({ adminId, password }) {
  return apiJson('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'login', adminId, password }),
  });
}

export function logoutAdmin() {
  return apiJson('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'logout' }),
  });
}

export function changeAdminPassword({ currentPassword, newPassword }) {
  return apiJson('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'change-password', currentPassword, newPassword }),
  });
}

export function listAdmins() {
  return apiJson('/api/admins', { method: 'GET' });
}

export function createAdmin(payload) {
  return apiJson('/api/admins', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAdminPermissions(id, payload) {
  return apiJson('/api/admins', {
    method: 'PATCH',
    body: JSON.stringify({ id, ...payload }),
  });
}

export function deleteAdmin(id) {
  return apiJson(`/api/admins?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function createMember(scope, payload) {
  return apiJson('/api/members', {
    method: 'POST',
    body: JSON.stringify({ scope, ...payload }),
  });
}

export function updateMember(scope, id, payload) {
  return apiJson('/api/members', {
    method: 'PUT',
    body: JSON.stringify({ scope, id, ...payload }),
  });
}

export function deleteMember(scope, id) {
  return apiJson(
    `/api/members?scope=${encodeURIComponent(scope)}&id=${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
}

export function listChangeRequests() {
  return apiJson('/api/requests', { method: 'GET' });
}

export function reviewChangeRequest({ id, action, adminNote = '', targetMemberId = '' }) {
  return apiJson('/api/requests', {
    method: 'PATCH',
    body: JSON.stringify({ id, action, adminNote, targetMemberId }),
  });
}

export function deleteChangeRequest(id) {
  return apiJson(`/api/requests?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
}
