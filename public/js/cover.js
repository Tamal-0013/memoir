// ========== ICON OPTIONS ==========
const ICONS = ['local_florist', 'favorite', 'photo_camera', 'auto_stories', 'eco', 'spa'];

// ========== MATERIAL OPTIONS ==========
const MATERIALS = [
  { name: 'Natural Linen', price: 'included' },
  { name: 'Matte Hardcover', price: '+$12' },
  { name: 'Italian Leather', price: '+$45' }
];

// ========== RENDER ICONS ==========
function renderIcons() {
  const grid = document.getElementById('icon-grid');
  if (!grid) return;
  
  const selectedIcon = window.state?.project?.cover?.icon || 'local_florist';
  
  grid.innerHTML = ICONS.map(icon => `
    <button class="border p-2 flex justify-center hover:bg-surface-container transition ${icon === selectedIcon ? 'border-primary bg-surface-container' : ''}" onclick="window.updateCoverIcon('${icon}')">
      <span class="material-symbols-outlined">${icon}</span>
    </button>
  `).join('');
}

// ========== RENDER MATERIALS ==========
function renderMaterials() {
  const container = document.getElementById('material-options');
  if (!container) return;
  
  const selectedMaterial = window.state?.project?.cover?.material || 'Natural Linen';
  
  container.innerHTML = MATERIALS.map(m => `
    <label class="block border p-4 cursor-pointer hover:bg-surface-container transition ${m.name === selectedMaterial ? 'border-primary bg-surface-container' : ''}">
      <input type="radio" name="material" value="${m.name}" ${m.name === selectedMaterial ? 'checked' : ''} onchange="window.updateCoverMaterial('${m.name}')" class="hidden"/>
      ${m.name} <span class="text-sm text-secondary">(${m.price})</span>
    </label>
  `).join('');
}

// ========== UPDATE COVER TITLE ==========
function updateCoverTitle(title) {
  if (!title) title = 'The Archives';
  
  window.state.project.cover.title = title;
  
  const previewTitle = document.getElementById('preview-title');
  const spineText = document.getElementById('spine-text');
  
  if (previewTitle) previewTitle.textContent = title;
  if (spineText) spineText.textContent = title;
}

// ========== UPDATE COVER ICON ==========
function updateCoverIcon(icon) {
  window.state.project.cover.icon = icon;
  
  const previewIcon = document.getElementById('preview-icon');
  if (previewIcon) previewIcon.textContent = icon;
  
  renderIcons();
  showToast('🎨 Icon updated');
}

// ========== UPDATE COVER ORIENTATION ==========
function updateCoverOrientation(degrees) {
  window.state.project.cover.orientation = degrees;
  
  const overlay = document.getElementById('effect-overlay');
  if (overlay) {
    overlay.style.transform = `rotate(${degrees}deg) scale(${degrees !== 0 ? '1.3' : '1'})`;
  }
  
  showToast(`↻ Orientation: ${degrees}°`);
}

// ========== UPDATE COVER MATERIAL ==========
function updateCoverMaterial(material) {
  window.state.project.cover.material = material;
  renderMaterials();
  showToast(`📘 Material: ${material}`);
}

// ========== UPLOAD PHOTO FOR COVER ==========
function uploadPhotoForCover(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (e) => {
    window.state.project.cover.uploadedImage = e.target.result;
    showToast('📸 Photo uploaded for cover');
    
    // Apply to preview
    const texture = document.getElementById('cover-texture');
    if (texture) {
      texture.style.backgroundImage = `url('${e.target.result}')`;
      texture.style.opacity = '0.6';
    }
  };
  reader.readAsDataURL(file);
}

// ========== SAVE AND NAVIGATE ==========
async function saveCoverAndNavigate() {
  try {
    await window.apiRequest('/api/project/cover', {
      method: 'POST',
      body: JSON.stringify({
        title: window.state.project.cover.title,
        icon: window.state.project.cover.icon,
        material: window.state.project.cover.material,
        orientation: window.state.project.cover.orientation,
        uploadedImage: window.state.project.cover.uploadedImage
      })
    });
    
    showToast('✓ Cover saved');
    window.location.href = '/add-photo';
  } catch (error) {
    showToast('❌ Failed to save cover');
  }
}

// ========== INITIALIZE ==========
document.addEventListener('DOMContentLoaded', () => {
  // Load state
  if (window.state?.project?.cover) {
    const cover = window.state.project.cover;
    if (cover.title) {
      document.getElementById('cover-title-input').value = cover.title;
      updateCoverTitle(cover.title);
    }
    if (cover.icon) updateCoverIcon(cover.icon);
    if (cover.orientation !== undefined) updateCoverOrientation(cover.orientation);
    if (cover.material) updateCoverMaterial(cover.material);
  }
  
  renderIcons();
  renderMaterials();
});

// Make functions globally available
window.updateCoverTitle = updateCoverTitle;
window.updateCoverIcon = updateCoverIcon;
window.updateCoverOrientation = updateCoverOrientation;
window.updateCoverMaterial = updateCoverMaterial;
window.uploadPhotoForCover = uploadPhotoForCover;
window.saveCoverAndNavigate = saveCoverAndNavigate;