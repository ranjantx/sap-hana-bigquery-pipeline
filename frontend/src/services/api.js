import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

// API endpoints
export const pipelineAPI = {
  // Health check
  health: () => api.get('/health'),
  
  // Pipeline operations
  runPipeline: (config) => api.post('/pipeline/run', config),
  runPipelineSync: (config) => api.post('/pipeline/run-sync', config),
  getPipelineStatus: () => api.get('/pipeline/status'),
  getTaskStatus: (taskId) => api.get(`/pipeline/task/${taskId}`),
  cancelTask: (taskId) => api.delete(`/pipeline/task/${taskId}`),
  getMetrics: () => api.get('/pipeline/metrics'),
  getAvailableTables: () => api.get('/pipeline/tables'),
};

export default api;