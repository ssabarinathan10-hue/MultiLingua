(function () {
  const isLocal =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  // Replace with your hosted backend URL before deploying to Netlify
  const PRODUCTION_API_BASE_URL = 'https://YOUR-BACKEND-DOMAIN.com';

  window.API_BASE_URL = isLocal ? '' : PRODUCTION_API_BASE_URL;

  window.apiUrl = function (path) {
    return `${window.API_BASE_URL}${path}`;
  };

  window.apiFetch = function (path, options = {}) {
    return fetch(window.apiUrl(path), {
      credentials: 'include',
      ...options
    });
  };
})();
