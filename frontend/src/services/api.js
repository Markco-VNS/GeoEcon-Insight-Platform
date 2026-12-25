// Use the same origin in production; Vite proxies /api to the local FastAPI server in development.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

async function request(path) {
  const response = await fetch(`${API_BASE_URL}${path}`);
  if (!response.ok) throw new Error(`API ${path}: ${response.status}`);
  return response.json();
}

export async function fetchHealth() {
  return request('/api/health');
}

export async function askChat(payload) {
  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Chatbot gagal dihubungi.');
  return data.answer;
}

export async function fetchDashboard() {
  return request('/api/dashboard');
}

export async function analyzeDataset(year, expenditureFile, shareFile, previousExpenditureFile) {
  const body = new FormData();
  body.append('year', year);
  body.append('expenditure_file', expenditureFile);
  body.append('share_file', shareFile);
  if (previousExpenditureFile) body.append('previous_expenditure_file', previousExpenditureFile);
  const response = await fetch(`${API_BASE_URL}/api/datasets/analyze`, { method: 'POST', body });
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    throw new Error(detail?.detail || `Gagal menganalisis dataset (${response.status})`);
  }
  return response.json();
}

export async function fetchSummary() {
  return request('/api/summary');
}

export async function fetchProvinces(params = {}) {
  const paramsString = new URLSearchParams(params).toString();
  return request(`/api/provinces${paramsString ? `?${paramsString}` : ''}`);
}

export async function fetchProvinceDetail(provinsiId) {
  return request(`/api/provinces/${encodeURIComponent(provinsiId)}`);
}

export async function fetchQuadrants() {
  return request('/api/quadrants');
}

export async function fetchGeoJSON() {
  return request('/api/geojson');
}

export async function simulatePolicy(payload) {
  const response = await fetch(`${API_BASE_URL}/api/simulate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error(`API /api/simulate: ${response.status}`);
  return response.json();
}
