import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('publiceye_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function getApiError(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}

export async function fetchAllReports() {
  const limit = 100;
  const reports = [];
  let page = 1;
  let total = Infinity;

  while (reports.length < total) {
    const { data } = await api.get('/reports', { params: { page, limit } });
    const pageReports = data.reports || [];
    reports.push(...pageReports);
    total = data.pagination?.total ?? reports.length;
    if (!pageReports.length) break;
    page += 1;
  }

  return reports;
}

export default api;
