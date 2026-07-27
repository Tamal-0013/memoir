// ========== PRODUCT DATA ==========
const PRODUCTS = [
  { 
    name: 'Essential', 
    pages: 24, 
    price: 29.99, 
    icon: '📖',
    description: 'Perfect for everyday memories'
  },
  { 
    name: 'Storyteller', 
    pages: 36, 
    price: 44.99, 
    icon: '📚',
    description: 'Ideal for family chronicles',
    popular: true
  },
  { 
    name: 'Heirloom', 
    pages: 48, 
    price: 59.99, 
    icon: '📜',
    description: 'Premium archival quality'
  }
];

// ========== RENDER PRODUCTS ==========
function renderProducts() {
  const grid = document.getElementById('product-grid');
  if (!grid) return;
  
  const selected = window.state?.project?.selectedProduct;
  
  grid.innerHTML = PRODUCTS.map(p => `
    <div class="album-card bg-white border border-outline-variant p-6 text-center ${selected && selected.product === p.name ? 'selected' : ''}" onclick="window.selectProduct('${p.name}', ${p.pages}, ${p.price})">
      <div class="aspect-[4/5] bg-surface-container-high mb-4 overflow-hidden flex items-center justify-center text-7xl">
        ${p.icon}
      </div>
      <span class="text-xs uppercase tracking-widest text-outline">${p.pages} pages</span>
      <h3 class="font-headline-sm mt-1">${p.name}</h3>
      <p class="text-sm text-secondary mt-1">${p.description}</p>
      <p class="text-secondary mt-2 font-bold">$${p.price}</p>
      ${p.popular ? '<span class="inline-block bg-primary text-white text-xs px-3 py-1 mt-2">POPULAR</span>' : ''}
      <button class="btn-primary w-full mt-4 text-sm" onclick="event.stopPropagation(); window.selectProduct('${p.name}', ${p.pages}, ${p.price})">
        ${selected && selected.product === p.name ? '✓ Selected' : 'Select'}
      </button>
    </div>
  `).join('');
}

// ========== SELECT PRODUCT ==========
async function selectProduct(name, pages, price) {
  try {
    await window.apiRequest('/api/project/product', {
      method: 'POST',
      body: JSON.stringify({ product: name, pages, price })
    });
    
    window.state.project.selectedProduct = { product: name, pages, price };
    showToast(`✓ Selected ${name} (${pages} pages, $${price})`);
    
    // Update UI
    renderProducts();
    updateNextButton();
  } catch (error) {
    showToast('❌ Failed to select product');
  }
}

// ========== UPDATE NEXT BUTTON ==========
function updateNextButton() {
  const btn = document.getElementById('next-btn');
  if (!btn) return;
  
  if (window.state?.project?.selectedProduct) {
    btn.disabled = false;
    btn.textContent = 'Next: Customize Cover →';
  } else {
    btn.disabled = true;
    btn.textContent = 'Please select a product first';
  }
}

// ========== SAVE AND NAVIGATE ==========
async function saveProductAndNavigate() {
  if (!window.state?.project?.selectedProduct) {
    showToast('⚠️ Please select a product first');
    return;
  }
  window.location.href = '/cover';
}

// ========== INITIALIZE ==========
document.addEventListener('DOMContentLoaded', () => {
  renderProducts();
  updateNextButton();
  
  // Update status on home page if we're on product page
  const statusEl = document.getElementById('product-status');
  if (statusEl && window.state?.project?.selectedProduct) {
    statusEl.textContent = `Selected: ${window.state.project.selectedProduct.product}`;
  }
});

// Make functions globally available
window.selectProduct = selectProduct;
window.saveProductAndNavigate = saveProductAndNavigate;