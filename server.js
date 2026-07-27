require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;

// FIX 1: Trust proxy (Render uses a proxy)
app.set('trust proxy', 1);

// Security Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// FIX 2: Rate limiting with proxy support
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  trustProxy: true, // Important for Render
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too many requests, please try again later.'
    });
  }
});
app.use('/api/', limiter);

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files with cache headers
app.use(express.static('public', {
  maxAge: '1d',
  setHeaders: (res, path) => {
    if (path.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache');
    }
  }
}));

// Ensure upload directory exists
const uploadDir = path.join(__dirname, 'public/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: parseInt(process.env.UPLOAD_LIMIT) || 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images are allowed.'));
    }
  }
});

// In-memory storage (replace with database in production)
let projects = [];
let currentProject = {
  id: null,
  selectedProduct: null,
  cover: {
    title: 'The Archives',
    icon: 'local_florist',
    material: 'Natural Linen',
    orientation: 0,
    uploadedImage: null
  },
  photos: [],
  layout: '1 Photo',
  createdAt: new Date().toISOString()
};

// ========== SERVE PAGES ==========
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views/index.html'));
});

app.get('/product', (req, res) => {
  res.sendFile(path.join(__dirname, 'views/product.html'));
});

app.get('/cover', (req, res) => {
  res.sendFile(path.join(__dirname, 'views/cover.html'));
});

app.get('/add-photo', (req, res) => {
  res.sendFile(path.join(__dirname, 'views/addphoto.html'));
});

// ========== API ROUTES ==========

// Get current project
app.get('/api/project', (req, res) => {
  res.json(currentProject);
});

// Select product
app.post('/api/project/product', (req, res) => {
  const { product, pages, price } = req.body;
  if (!product || !pages || !price) {
    return res.status(400).json({ error: 'Missing product details' });
  }
  currentProject.selectedProduct = { product, pages, price };
  res.json({ success: true, project: currentProject });
});

// Update cover
app.post('/api/project/cover', (req, res) => {
  const { title, icon, material, orientation, uploadedImage } = req.body;
  currentProject.cover = {
    title: title || currentProject.cover.title,
    icon: icon || currentProject.cover.icon,
    material: material || currentProject.cover.material,
    orientation: orientation !== undefined ? orientation : currentProject.cover.orientation,
    uploadedImage: uploadedImage || currentProject.cover.uploadedImage
  };
  res.json({ success: true, project: currentProject });
});

// Upload photos
app.post('/api/project/photos', upload.array('photos', parseInt(process.env.MAX_PHOTOS) || 50), (req, res) => {
  const uploadedFiles = req.files.map(file => ({
    id: uuidv4(),
    filename: file.filename,
    path: `/uploads/${file.filename}`,
    size: file.size,
    mimetype: file.mimetype,
    uploadedAt: new Date().toISOString()
  }));
  
  currentProject.photos.push(...uploadedFiles);
  res.json({
    success: true,
    photos: uploadedFiles,
    total: currentProject.photos.length
  });
});

// Delete photo
app.delete('/api/project/photo/:id', (req, res) => {
  const photoId = req.params.id;
  const photoIndex = currentProject.photos.findIndex(p => p.id === photoId);
  
  if (photoIndex === -1) {
    return res.status(404).json({ error: 'Photo not found' });
  }
  
  const photo = currentProject.photos[photoIndex];
  const filePath = path.join(__dirname, 'public', photo.path);
  
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.error('Error deleting file:', err);
    }
  }
  
  currentProject.photos.splice(photoIndex, 1);
  res.json({ success: true, photos: currentProject.photos });
});

// Clear all photos
app.delete('/api/project/photos', (req, res) => {
  currentProject.photos.forEach(photo => {
    const filePath = path.join(__dirname, 'public', photo.path);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (err) {
        console.error('Error deleting file:', err);
      }
    }
  });
  
  currentProject.photos = [];
  res.json({ success: true, photos: [] });
});

// Submit order
app.post('/api/project/order', (req, res) => {
  if (!currentProject.selectedProduct) {
    return res.status(400).json({ error: 'No product selected' });
  }
  if (currentProject.photos.length === 0) {
    return res.status(400).json({ error: 'No photos uploaded' });
  }
  
  const order = {
    id: uuidv4(),
    project: JSON.parse(JSON.stringify(currentProject)),
    orderDate: new Date().toISOString(),
    status: 'pending',
    orderNumber: `MEM-${Date.now().toString().slice(-6)}`
  };
  
  projects.push(order);
  
  // Reset project
  currentProject = {
    id: null,
    selectedProduct: currentProject.selectedProduct,
    cover: currentProject.cover,
    photos: [],
    layout: '1 Photo',
    createdAt: new Date().toISOString()
  };
  
  res.json({ success: true, orderId: order.id, orderNumber: order.orderNumber });
});

// Get all orders
app.get('/api/orders', (req, res) => {
  res.json(projects);
});

// Get single order
app.get('/api/orders/:id', (req, res) => {
  const order = projects.find(o => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  res.json(order);
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({ 
    error: err.message || 'Internal server error',
    code: err.code || 'SERVER_ERROR'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Memoir app running at http://localhost:${PORT}`);
  console.log(`📸 Max file size: ${process.env.UPLOAD_LIMIT || '10mb'}`);
  console.log(`📁 Upload directory: ${uploadDir}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});