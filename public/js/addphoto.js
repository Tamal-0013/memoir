// ========== STATE ==========
let uploadedPhotos = [];

// ========== RENDER PHOTO LIBRARY ==========
function renderPhotoLibrary() {
  const library = document.getElementById('photo-library');
  const count = document.getElementById('photo-count');
  const status = document.getElementById('photo-status');
  
  if (!library) return;
  
  const photos = window.state?.project?.photos || [];
  
  if (photos.length === 0) {
    library.innerHTML = '<div class="col-span-2 text-center text-secondary py-8 text-sm">No photos uploaded yet</div>';
  } else {
    library.innerHTML = photos.map(p => `
      <div class="relative aspect-square border border-outline-variant group overflow-hidden bg-surface-container-high">
        <img src="${p.path || p.preview || p}" class="w-full h-full object-cover" alt="photo"/>
        <button onclick="window.removePhoto('${p.id || p}')" class="absolute top-1 right-1 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700">
          ×
        </button>
      </div>
    `).join('');
  }
  
  if (count) count.textContent = photos.length;
  if (status) status.textContent = `${photos.length} photos`;
}

// ========== UPLOAD PHOTOS ==========
async function uploadPhotos(event) {
  const files = event.target.files;
  if (!files.length) return;
  
  const formData = new FormData();
  for (let i = 0; i < files.length; i++) {
    formData.append('photos', files[i]);
  }
  
  const progressContainer = document.getElementById('upload-progress-container');
  const progressBar = document.getElementById('upload-progress-bar');
  const progressText = document.getElementById('upload-progress-text');
  
  if (progressContainer) progressContainer.style.display = 'block';
  
  try {
    const response = await fetch(`${window.API_BASE || ''}/api/project/photos`, {
      method: 'POST',
      body: formData
    });
    
    const data = await response.json();
    if (data.success) {
      // Update state
      data.photos.forEach(photo => {
        if (!window.state.project.photos) window.state.project.photos = [];
        window.state.project.photos.push({
          id: photo.id || Date.now() + Math.random(),
          path: photo.path,
          preview: photo.path ? `${window.location.origin}${photo.path}` : URL.createObjectURL(files[0])
        });
      });
      
      showToast(`✓ ${data.photos.length} photos uploaded`);
      renderPhotoLibrary();
      updateAlbumSpread();
    }
  } catch (error) {
    showToast('❌ Upload failed: ' + error.message);
  } finally {
    if (progressContainer) {
      progressContainer.style.display = 'none';
      if (progressBar) progressBar.style.width = '0%';
    }
    event.target.value = '';
  }
}

// ========== REMOVE PHOTO ==========
async function removePhoto(id) {
  try {
    await window.apiRequest(`/api/project/photo/${id}`, { method: 'DELETE' });
    window.state.project.photos = window.state.project.photos.filter(p => p.id !== id);
    showToast('🗑️ Photo removed');
    renderPhotoLibrary();
    updateAlbumSpread();
  } catch (error) {
    showToast('❌ Failed to remove photo');
  }
}

// ========== CLEAR ALL PHOTOS ==========
async function clearAllPhotos() {
  if (!confirm('Remove all photos?')) return;
  
  try {
    await window.apiRequest('/api/project/photos', { method: 'DELETE' });
    window.state.project.photos = [];
    showToast('🗑️ All photos cleared');
    renderPhotoLibrary();
    updateAlbumSpread();
  } catch (error) {
    showToast('❌ Failed to clear photos');
  }
}

// ========== UPDATE ALBUM SPREAD ==========
function updateAlbumSpread() {
  const pages = document.getElementById('album-pages');
  if (!pages) return;
  
  const photos = window.state?.project?.photos || [];
  
  // Get all drop zones
  const dropZones = pages.querySelectorAll('.photo-placeholder');
  
  // Fill with photos if available
  dropZones.forEach((zone, index) => {
    if (index < photos.length) {
      const photo = photos[index];
      zone.innerHTML = `
        <img src="${photo.path || photo.preview || photo}" class="w-full h-full object-cover" alt="photo"/>
      `;
      zone.style.border = 'none';
      zone.style.background = 'transparent';
      zone.style.padding = '0';
    } else {
      zone.innerHTML = `
        <div class="text-center">
          <span class="material-symbols-outlined text-4xl opacity-30">add_circle</span>
          <p class="text-sm opacity-30">Drop photo here</p>
        </div>
      `;
      zone.style.border = '2px dashed #c4c7c7';
      zone.style.background = '#f9f3eb';
    }
  });
}

// ========== SUBMIT ORDER ==========
async function submitOrder() {
  if (!window.state?.project?.selectedProduct) {
    showToast('⚠️ Please select a product first');
    return;
  }
  
  if (!window.state?.project?.photos || window.state.project.photos.length === 0) {
    showToast('⚠️ Please upload at least one photo');
    return;
  }
  
  try {
    const result = await window.apiRequest('/api/project/order', { method: 'POST' });
    showToast(`🎉 Order placed! Order #${result.orderNumber || result.orderId?.substring(0, 8)}`);
    
    // Reset after order
    setTimeout(() => {
      window.location.href = '/';
    }, 2000);
  } catch (error) {
    showToast('❌ Failed to place order: ' + error.message);
  }
}

// ========== SETUP DRAG AND DROP ==========
function setupDragAndDrop() {
  const placeholders = document.querySelectorAll('.photo-placeholder');
  
  placeholders.forEach(el => {
    el.addEventListener('dragover', (e) => {
      e.preventDefault();
      el.classList.add('dragover');
    });
    
    el.addEventListener('dragleave', () => {
      el.classList.remove('dragover');
    });
    
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      el.classList.remove('dragover');
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        const event = { target: { files: files } };
        uploadPhotos(event);
      }
    });
  });
}

// ========== RENDER PAGE NAVIGATOR ==========
function renderPageNavigator() {
  const container = document.getElementById('page-navigator');
  if (!container) return;
  
  const pages = ['Cover', '1-2', '3-4', '5-6', '7-8', '9-10', '11-12', '13-14'];
  
  container.innerHTML = pages.map((label, i) => `
    <div class="flex flex-col items-center cursor-pointer page-picker ${i === 1 ? 'active' : ''}" onclick="document.querySelectorAll('.page-picker').forEach(p => p.classList.remove('active')); this.classList.add('active')">
      <div class="w-16 h-12 bg-white border border-outline-variant flex spine-shadow">
        <div class="w-1/2 border-r border-outline-variant"></div>
        <div class="w-1/2"></div>
      </div>
      <span class="text-xs mt-1 text-on-surface-variant">${label}</span>
    </div>
  `).join('');
}

// ========== INITIALIZE ==========
document.addEventListener('DOMContentLoaded', () => {
  // Load photos from state
  if (window.state?.project?.photos) {
    renderPhotoLibrary();
    setTimeout(updateAlbumSpread, 100);
  }
  
  renderPageNavigator();
  setupDragAndDrop();
  
  // Update status
  const status = document.getElementById('photo-status');
  if (status && window.state?.project?.photos) {
    status.textContent = `${window.state.project.photos.length} photos`;
  }
  
  // Check for product selection
  if (!window.state?.project?.selectedProduct) {
    const orderBtn = document.querySelector('.btn-primary:last-child');
    if (orderBtn) {
      orderBtn.textContent = 'Select Product First';
      orderBtn.disabled = true;
    }
  }
});

// Make functions globally available
window.uploadPhotos = uploadPhotos;
window.removePhoto = removePhoto;
window.clearAllPhotos = clearAllPhotos;
window.submitOrder = submitOrder;
window.renderPhotoLibrary = renderPhotoLibrary;
window.updateAlbumSpread = updateAlbumSpread;