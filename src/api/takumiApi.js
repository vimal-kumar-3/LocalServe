/**
 * TAKUMI REST API CLIENT
 * ----------------------
 * Centralized HTTP + JWT client connected to the Spring Boot backend via `/api`.
 * Worker application form drafts remain in localStorage for multi-step UX.
 */

const TOKEN_KEY = 'takumi_auth_token';
const DRAFT_KEY = 'takumi_worker_application_draft_v2';

export const IS_PREVIEW_MODE = false;

// Empty in local development, so requests stay relative and go through the Vite proxy.
// In production, set VITE_API_BASE_URL to the backend origin, e.g. https://name.onrender.com
const API_BASE_URL = String(import.meta.env?.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/, '');

const apiUrl = (path) => `${API_BASE_URL}${path}`;

export const delay = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));

export class ApiError extends Error {
  constructor(status, error, message, details = null) {
    super(message || 'Request failed');
    this.name = 'ApiError';
    this.status = status;
    this.error = error;
    this.details = details;
  }
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore
  }
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth) {
    const token = getAuthToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(apiUrl(path), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { message: text };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      clearAuthToken();
    }
    throw new ApiError(
      response.status,
      payload?.error || `HTTP_${response.status}`,
      payload?.message || `Request failed (${response.status})`,
      payload?.details || null
    );
  }

  return payload;
}

export const authApi = {
  registerCustomer: (data) => request('/api/auth/register', { method: 'POST', body: data, auth: false }),
  login: (data) => request('/api/auth/login', { method: 'POST', body: data, auth: false }),
  me: () => request('/api/auth/me'),
  updateMe: (data) => request('/api/auth/me', { method: 'PUT', body: data }),
};

export const categoriesApi = {
  list: () => request('/api/categories', { auth: false }),
};

export const professionalsApi = {
  search: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/professionals/search${suffix}`, { auth: false });
  },
  register: (data) => request('/api/professionals/register', { method: 'POST', body: data, auth: false }),
  getMe: () => request('/api/professionals/me'),
  updateMe: (data) => request('/api/professionals/me', { method: 'PUT', body: data }),
  resubmit: (data) => request('/api/professionals/me/resubmit', { method: 'PUT', body: data }),
  listMyDocuments: () => request('/api/professionals/me/documents'),
  uploadDocument: async (documentType, file) => {
    const formData = new FormData();
    formData.append('documentType', documentType);
    formData.append('file', file);
    const token = getAuthToken();
    const res = await fetch(apiUrl('/api/professionals/me/documents'), {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) {
      const payload = await res.json().catch(() => null);
      throw new ApiError(res.status, payload?.error || `HTTP_${res.status}`, payload?.message || 'Upload failed');
    }
    return res.json();
  },
};

export const bookingsApi = {
  create: (data) => request('/api/bookings', { method: 'POST', body: data }),
  my: () => request('/api/bookings/my'),
  available: () => request('/api/bookings/available'),
  assigned: () => request('/api/bookings/assigned'),
  getById: (id) => request(`/api/bookings/${encodeURIComponent(id)}`),
  accept: (id) => request(`/api/bookings/${encodeURIComponent(id)}/accept`, { method: 'POST' }),
  submitQuote: (id, data) => request(`/api/bookings/${encodeURIComponent(id)}/quote`, { method: 'POST', body: data }),
  acceptQuote: (quoteId) => request(`/api/bookings/quotes/${encodeURIComponent(quoteId)}/accept`, { method: 'POST' }),
  verifyOtp: (id, otp) => request(`/api/bookings/${encodeURIComponent(id)}/verify-otp`, { method: 'POST', body: { otp } }),
  updateStatus: (id, status, note) =>
    request(`/api/bookings/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status, note } }),
  submitReview: (id, data) => request(`/api/bookings/${encodeURIComponent(id)}/review`, { method: 'POST', body: data }),
  pay: (id, data) => request(`/api/bookings/${encodeURIComponent(id)}/pay`, { method: 'POST', body: data }),
};

export const paymentsApi = {
  getUpiConfig: () => request('/api/payments/upi-config'),
  listForBooking: (bookingId) => request(`/api/bookings/${encodeURIComponent(bookingId)}/payments`),
  submitCash: (bookingId, amount) =>
    request(`/api/bookings/${encodeURIComponent(bookingId)}/payments/cash`, {
      method: 'POST',
      body: { amount },
    }),
  submitUpi: (bookingId, data) =>
    request(`/api/bookings/${encodeURIComponent(bookingId)}/payments/upi`, {
      method: 'POST',
      body: data,
    }),
  markCashCollected: (paymentId) =>
    request(`/api/payments/${encodeURIComponent(paymentId)}/cash-collected`, {
      method: 'POST',
    }),
};

export const adminApi = {
  listProfessionals: (verificationStatus) => {
    const qs = verificationStatus ? `?verificationStatus=${encodeURIComponent(verificationStatus)}` : '';
    return request(`/api/admin/professionals${qs}`);
  },
  getPrivateDocuments: (id) => request(`/api/admin/professionals/${encodeURIComponent(id)}/documents`),
  fetchDocumentBlob: async (documentId, download = false) => {
    const token = getAuthToken();
    const res = await fetch(
      apiUrl(`/api/admin/documents/${encodeURIComponent(documentId)}/content${download ? '?download=true' : ''}`),
      { headers: token ? { Authorization: `Bearer ${token}` } : {} }
    );
    if (!res.ok) {
      if (res.status === 401) clearAuthToken();
      throw new ApiError(res.status, `HTTP_${res.status}`, `Failed to load document (${res.status})`);
    }
    return res.blob();
  },
  verifyProfessional: (id, decision, note) =>
    request(`/api/admin/professionals/${encodeURIComponent(id)}/verification`, {
      method: 'PATCH',
      body: { decision, note },
    }),
  listBookings: () => request('/api/admin/bookings'),
  createCategory: (data) => request('/api/admin/categories', { method: 'POST', body: data }),
  updateCategory: (id, data) => request(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
  listAuditLogs: () => request('/api/admin/audit-logs'),
  listPayments: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.paymentMethod) qs.set('paymentMethod', params.paymentMethod);
    if (params.paymentStatus) qs.set('paymentStatus', params.paymentStatus);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/admin/payments${suffix}`);
  },
  verifyPayment: (paymentId, decision, rejectionReason) =>
    request(`/api/admin/payments/${encodeURIComponent(paymentId)}/verify`, {
      method: 'PATCH',
      body: { decision, rejectionReason },
    }),
  getPaymentSettings: () => request('/api/admin/payment-settings'),
  updatePaymentSettings: (data) => request('/api/admin/payment-settings', { method: 'PUT', body: data }),
  getSettlements: () => request('/api/admin/settlements'),
  createSettlement: (data) => request('/api/admin/settlements', { method: 'POST', body: data }),
  markSettlementPaid: (settlementId, data) =>
    request(`/api/admin/settlements/${encodeURIComponent(settlementId)}/mark-paid`, {
      method: 'PATCH',
      body: data,
    }),
};

export const notificationsApi = {
  list: () => request('/api/notifications'),
  markRead: (id) => request(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
  markAllRead: () => request('/api/notifications/read-all', { method: 'PATCH' }),
};

export function loadWorkerDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveWorkerDraft(draft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...draft, savedAt: new Date().toISOString() }));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearWorkerDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore
  }
}
