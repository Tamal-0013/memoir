// ========== APPLICATION STATE ==========
const state = {
  currentPage: 'home',
  project: {
    selectedProduct: null,
    cover: {
      title: 'The Archives',
      icon: 'local_florist',
      material: 'Natural Linen',
      orientation: 0,
      uploadedImage: null
    },
    photos: [],
    layout: '1 Photo'
  }
};

// ========== API HELPERS ==========
const API_BASE = window.location.origin;

async function apiRequest(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Request failed');
    return data;
  } catch (error) {
    showToast('❌ ' + error.message);
    throw error;
  }
}

// ========== TOAST NOTIFICATION ==========
function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(100px)';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Make showToast globally available
window.showToast = showToast;

// ========== NAVIGATION ==========
function navigate(page) {
  // Check if we're on the page
  const currentPath = window.location.pathname;
  const targetPath = page === 'home' ? '/' : `/${page}`;
  
  if (currentPath !== targetPath && page !== 'home') {
    window.location.href = targetPath;
    return;
  } else if (currentPath !== '/' && page === 'home') {
    window.location.href = '/';
    return;
  }
  
  // Update nav links
  document.querySelectorAll('[data-page]').forEach(el => {
    el.className = `nav-link ${el.dataset.page === page ? 'active-nav' : 'inactive-nav'}`;
  });
  
  state.currentPage = page;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Make navigate globally available
window.navigate = navigate;

// ========== LOAD PROJECT STATE ==========
async function loadProjectState() {
  try {
    const data = await apiRequest('/api/project');
    state.project = data;
    return data;
  } catch (error) {
    console.error('Failed to load project state:', error);
    return state.project;
  }
}

// ========== INITIALIZE ==========
document.addEventListener('DOMContentLoaded', async () => {
  await loadProjectState();
  
  // Update nav based on current page
  const currentPath = window.location.pathname;
  const pageMap = {
    '/': 'home',
    '/product': 'product',
    '/cover': 'cover',
    '/add-photo': 'addphoto'
  };
  const currentPage = pageMap[currentPath] || 'home';
  state.currentPage = currentPage;
  
  document.querySelectorAll('[data-page]').forEach(el => {
    el.className = `nav-link ${el.dataset.page === currentPage ? 'active-nav' : 'inactive-nav'}`;
  });
});

// Export for other scripts
window.state = state;
window.apiRequest = apiRequest;
window.loadProjectState = loadProjectState;