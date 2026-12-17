/**
 * ==============================================================================
 * Fitaval Super Admin — Live Django REST API Client
 * ==============================================================================
 * Connects directly to the Django REST Framework backend at /api/v1/admin/...
 * All mock data stores and simulated mutations have been removed.
 * All operations execute real authenticated HTTP requests with Bearer JWT tokens.
 * ==============================================================================
 */

import { API_BASE } from '../../config/env';
import { httpClient } from '../../shared/api/httpClient';
import { sessionCache } from '../../shared/cache/sessionCache';

export { API_BASE };

// Helper to execute authenticated requests to backend
async function apiRequest(endpoint, options = {}) {
  return httpClient(endpoint, options);
}

export const adminClient = {
  // Central Super Admin Dashboard
  dashboard: {
    async get() {
      return sessionCache.fetchAndCache('admin:dashboard', () => apiRequest('/admin/dashboard/'));
    },
  },

  // 1. Gym Management
  gyms: {
    async list(params = {}) {
      const q = new URLSearchParams(params).toString();
      return sessionCache.fetchAndCache(`admin:gyms:${q}`, () =>
        apiRequest('/admin/gyms' + (q ? `?${q}` : ''))
      );
    },

    async get(id) {
      return sessionCache.fetchAndCache(`admin:gym:${id}`, () => apiRequest(`/admin/gyms/${id}`));
    },

    async update(id, patch) {
      const res = await apiRequest(`/admin/gyms/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      sessionCache.invalidate('admin:gyms:', { prefix: true });
      sessionCache.invalidate(`admin:gym:${id}`);
      sessionCache.invalidate('admin:dashboard');
      return res;
    },

    async verify(id, verified) {
      const res = await apiRequest(`/admin/gyms/${id}/verify/`, {
        method: 'POST',
        body: JSON.stringify({ verified }),
      });
      sessionCache.invalidate('admin:gyms:', { prefix: true });
      sessionCache.invalidate(`admin:gym:${id}`);
      return res;
    },

    async getPhotos(id) {
      return apiRequest(`/admin/gyms/${id}/photos`);
    },
  },

  // 2. Gym Onboarding & Approvals
  approvals: {
    async list(params = {}) {
      const q = new URLSearchParams(params).toString();
      return sessionCache.fetchAndCache(`admin:approvals:${q}`, () =>
        apiRequest('/admin/approvals' + (q ? `?${q}` : ''))
      );
    },

    async review(id, note) {
      const res = await apiRequest(`/admin/approvals/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ note, internal_note: note }),
      });
      sessionCache.invalidate('admin:approvals:', { prefix: true });
      return res;
    },

    async approve(id, data = {}) {
      const res = await apiRequest(`/admin/approvals/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
      sessionCache.invalidate('admin:approvals:', { prefix: true });
      sessionCache.invalidate('admin:gyms:', { prefix: true });
      sessionCache.invalidate('admin:dashboard');
      return res;
    },

    async reject(id, reason = '', note = '') {
      const res = await apiRequest(`/admin/approvals/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason, note, internal_note: note }),
      });
      sessionCache.invalidate('admin:approvals:', { prefix: true });
      sessionCache.invalidate('admin:dashboard');
      return res;
    },

    async saveDocuments(id, documents) {
      const res = await apiRequest(`/admin/approvals/${id}/documents/`, {
        method: 'POST',
        body: JSON.stringify({ documents }),
      });
      sessionCache.invalidate('admin:approvals:', { prefix: true });
      return res;
    },
  },

  upload: {
    async file(file) {
      if (!file) throw new Error('No file provided');
      const formData = new FormData();
      formData.append('file', file);
      return apiRequest('/admin/upload/', {
        method: 'POST',
        body: formData,
      });
    },
  },

  // 3. Cross-Gym Users (Members)
  users: {
    async list(params = {}) {
      const q = new URLSearchParams(params).toString();
      return sessionCache.fetchAndCache(`admin:users:${q}`, () =>
        apiRequest('/admin/users' + (q ? `?${q}` : ''))
      );
    },

    async get(id) {
      return apiRequest(`/admin/users/${id}`);
    },

    async rotateQr(id) {
      return apiRequest(`/admin/users/${id}/rotate-qr`, { method: 'POST' });
    },

    async export(params = {}) {
      return apiRequest('/admin/users/export', {
        method: 'POST',
        body: JSON.stringify(params),
      });
    },
  },

  // 4. Staff & Trainers per Gym
  staff: {
    async list(gymId) {
      return apiRequest(`/admin/gyms/${gymId}/staff`);
    },

    async create(gymId, data) {
      return apiRequest(`/admin/gyms/${gymId}/staff`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    async update(gymId, id, patch) {
      return apiRequest(`/admin/gyms/${gymId}/staff/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    },

    async setRole(staffId, roleId) {
      return apiRequest(`/admin/staff/${staffId}/role`, {
        method: 'POST',
        body: JSON.stringify({ role_id: roleId }),
      });
    },
  },

  trainers: {
    async list(gymId) {
      return apiRequest(`/admin/gyms/${gymId}/trainers`);
    },
  },

  // 5. Finance & Revenue
  finance: {
    async getOverview(params = {}) {
      const q = new URLSearchParams(params).toString();
      return apiRequest('/admin/finance/overview' + (q ? `?${q}` : ''));
    },

    async getSummary(period = 'month') {
      return apiRequest(`/admin/finance/summary?period=${period}`);
    },
  },

  // 6. Gym Wallet & Settlements
  wallet: {
    async get(gymId) {
      return apiRequest(`/admin/gyms/${gymId}/wallet`);
    },

    async getTransactions(gymId, params = {}) {
      const q = new URLSearchParams(params).toString();
      return apiRequest(`/admin/gyms/${gymId}/wallet/transactions` + (q ? `?${q}` : ''));
    },

    async settle(gymId, payload = {}) {
      return apiRequest(`/admin/gyms/${gymId}/wallet/settle`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
  },

  // 7. Platform Audit Log
  audit: {
    async list(params = {}) {
      const q = new URLSearchParams(params).toString();
      return sessionCache.fetchAndCache(`admin:audit:${q}`, () =>
        apiRequest('/admin/audit-logs' + (q ? `?${q}` : ''))
      );
    },

    async log(action, model, obj, before, after) {
      const entry = {
        action,
        model,
        obj,
        before,
        after,
      };
      return apiRequest('/admin/audit-logs', {
        method: 'POST',
        body: JSON.stringify(entry),
      });
    },
  },

  // 8. Roles & Permissions
  roles: {
    async list() {
      return apiRequest('/admin/roles');
    },
  },

  // 9. Reviews & Replies
  reviews: {
    async reply(reviewId, payload) {
      return apiRequest(`/admin/reviews/${reviewId}/reply`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async deleteReply(reviewId) {
      return apiRequest(`/admin/reviews/${reviewId}/reply`, {
        method: 'DELETE',
      });
    },
  },

  // 10. Notifications & Push Broadcasts
  notifications: {
    async remove(id) {
      return apiRequest(`/admin/notifications/${id}`, { method: 'DELETE' });
    },

    async getSettings() {
      return apiRequest('/admin/notifications/settings');
    },

    async saveSettings(payload) {
      return apiRequest('/admin/notifications/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },

    async list() {
      return apiRequest('/admin/notifications');
    },

    async broadcast(payload) {
      return apiRequest('/admin/notifications', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
  },

  // 11. App & CRM Feedback
  feedback: {
    async list() {
      return sessionCache.fetchAndCache('admin:feedback', () => apiRequest('/admin/feedback/'));
    },
  },

  // 11. Dynamic Commission Management
  commissions: {
    async list(params = {}) {
      const q = new URLSearchParams(params).toString();
      return sessionCache.fetchAndCache(`admin:commissions:${q}`, () =>
        apiRequest('/admin/commissions/' + (q ? `?${q}` : ''))
      );
    },
    async update(gymId, commission_percentage, reason = '') {
      const res = await apiRequest(`/admin/commissions/${gymId}/`, {
        method: 'PATCH',
        body: JSON.stringify({ commission_percentage, reason }),
      });
      sessionCache.invalidate('admin:commissions:', { prefix: true });
      sessionCache.invalidate('admin:gyms:', { prefix: true });
      sessionCache.invalidate(`admin:gym:${gymId}`);
      return res;
    },
  },

  // 12. Reverse Penny Drop Bank Verification Review & Unlocking
  bankAccounts: {
    async approve(gymId, note = '') {
      const res = await apiRequest(`/admin/bank-accounts/${gymId}/approve/`, {
        method: 'POST',
        body: JSON.stringify({ note }),
      });
      sessionCache.invalidate('admin:gyms:', { prefix: true });
      sessionCache.invalidate(`admin:gym:${gymId}`);
      return res;
    },
    async unlock(gymId, reason = '') {
      const res = await apiRequest(`/admin/bank-accounts/${gymId}/unlock/`, {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      });
      sessionCache.invalidate('admin:gyms:', { prefix: true });
      sessionCache.invalidate(`admin:gym:${gymId}`);
      return res;
    },
  },

  // 13. Withdrawal Monitoring & Manual Overrides
  withdrawals: {
    async list(params = {}) {
      const q = new URLSearchParams(params).toString();
      return sessionCache.fetchAndCache(`admin:withdrawals:${q}`, () =>
        apiRequest('/admin/withdrawals/' + (q ? `?${q}` : ''))
      );
    },
    async override(id, action, utr = '', reason = '') {
      const res = await apiRequest(`/admin/withdrawals/${id}/override/`, {
        method: 'POST',
        body: JSON.stringify({ action, bank_utr: utr, reason }),
      });
      sessionCache.invalidate('admin:withdrawals:', { prefix: true });
      sessionCache.invalidate('admin:dashboard');
      return res;
    },
  },
};

export default adminClient;
