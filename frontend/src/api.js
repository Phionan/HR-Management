const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

async function request(path, options = {}) {
  const response = await fetch(API_URL + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(body.message || 'Request failed');
    error.errors = body.errors || {};
    throw error;
  }

  return body;
}

export const api = {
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
