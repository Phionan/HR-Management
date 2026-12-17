const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const TOKEN_KEY = 'hr-token';

let onUnauthorized = () => {};

export const auth = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
  // Called when the server rejects the token, for example after it expires.
  onUnauthorized: (callback) => {
    onUnauthorized = callback;
  },
};

// For hosts that block PUT: send updates as POST with ?_method=PUT, which the API accepts.
const PUT_AS_POST = import.meta.env.VITE_PUT_AS_POST === 'true';

async function request(path, options = {}) {
  const token = auth.getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  if (PUT_AS_POST && options.method === 'PUT') {
    options = { ...options, method: 'POST' };
    path += (path.includes('?') ? '&' : '?') + '_method=PUT';
  }

  const response = await fetch(API_URL + path, { ...options, headers });

  const body = await response.json().catch(() => ({}));

  if (response.status === 401 && path !== '/login') {
    auth.clear();
    onUnauthorized();
  }

  if (!response.ok) {
    const error = new Error(body.message || 'Request failed');
    error.errors = body.errors || {};
    throw error;
  }

  return body;
}

export const api = {
  login: (username, password) =>
    request('/login', { method: 'POST', body: JSON.stringify({ username, password }) }),

  getEmployees: (type) => request('/employees' + (type ? `?type=${type}` : '')),
  getEmployee: (id) => request(`/employees/${id}`),
  createEmployee: (data) => request('/employees', { method: 'POST', body: JSON.stringify(data) }),
  updateEmployee: (id, data) => request(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  getContracts: (staffId) => request('/contracts' + (staffId ? `?staff_id=${staffId}` : '')),
  getContract: (id) => request(`/contracts/${id}`),
  createContract: (data) => request('/contracts', { method: 'POST', body: JSON.stringify(data) }),
  updateContract: (id, data) => request(`/contracts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  cancelContract: ({ id, staff_id, job_title, start_date, end_date }) =>
    request(`/contracts/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ staff_id, job_title, start_date, end_date, cancelled: true }),
    }),
};
