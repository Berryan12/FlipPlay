// Centralized FlipPlay API configuration.
// Local Laravel: http://127.0.0.1:8000/api
// When deployed, replace the value with the public Railway backend URL + /api.
window.FLIPPLAY_CONFIG = {
  API_BASE_URL: `${window.location.origin}/api`
};
