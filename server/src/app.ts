import express, { Request, Response, NextFunction, RequestHandler, ErrorRequestHandler } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import mainRouter from './routes/index';
import fs from 'fs';
import fieldValidationRoutes from './routes/fieldValidation.routes';

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// Debug: Log environment variable loading
console.log('Environment loading debug:');
console.log('- Current working directory:', process.cwd());
console.log('- __dirname:', __dirname);
console.log('- .env path:', path.join(__dirname, '..', '.env'));
console.log('- JWT_SECRET loaded:', process.env.JWT_SECRET ? 'YES' : 'NO');
console.log('- JWT_SECRET value:', process.env.JWT_SECRET || 'MISSING');

const app = express();
const PORT = process.env.PORT || 5000; // Use port 5000 to match Vite proxy

app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: false // Changed to match client configuration
}));

// Add a public health check endpoint that doesn't require authentication
app.get('/api/public-health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// API routes should be processed before static file serving
// We'll move the static and catch-all routes after the API routes
app.use(express.json({ limit: '1mb' })); // Limit JSON body size
app.use(express.urlencoded({ extended: true, limit: '1mb' })); // Limit URL-encoded body size

// Add request timeout handling
app.use((req, res, next) => {
  // Set a timeout for all requests (30 seconds)
  req.setTimeout(30000, () => {
    res.status(408).json({ error: 'Request timeout' });
  });
  next();
});

// Add request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  
  // Log when the request completes
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
  });
  
  next();
});

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Define route handler types
const listUploadFiles: RequestHandler = async (req, res, next) => {
  try {
    const uploadsDir = path.join(__dirname, '../uploads');
    
    if (!fs.existsSync(uploadsDir)) {
      res.status(404).json({
        message: 'Uploads directory does not exist',
        path: uploadsDir
      });
      return;
    }
    
    const files = fs.readdirSync(uploadsDir).map(file => {
      const filePath = path.join(uploadsDir, file);
      const stats = fs.statSync(filePath);
      return {
        name: file,
        size: stats.size,
        url: `/uploads/${file}`,
        fullUrl: `http://localhost:5000/uploads/${file}`
      };
    });
    
    res.json({
      message: 'Files found in uploads directory',
      count: files.length,
      uploadsDir,
      files
    });
  } catch (error) {
    next(error);
  }
};

const testFieldValidation: RequestHandler = async (req, res, next) => {
  try {
    res.json({ status: 'Field validation routes are mounted correctly' });
  } catch (error) {
    next(error);
  }
};

// Mount the main router
app.use('/api', mainRouter);
// Mount field validation routes
app.use('/api/settings/field-validation', fieldValidationRoutes);

// Check if public directory exists before setting up static file serving
const publicDir = path.join(__dirname, 'public');
if (fs.existsSync(publicDir)) {
  // Define static file serving and SPA catch-all route
  app.use(express.static(publicDir));
  app.get('*', (req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });
} else {
  console.log(`Public directory not found at: ${publicDir}`);
}

// Add test endpoint to verify field validation routes are mounted
app.get('/api/settings/test', testFieldValidation);

// Add a test endpoint to list upload files
app.get('/upload-test', listUploadFiles);

// Interface for custom error type
interface CustomError extends Error {
  type?: string;
  status?: number;
}

// Error handler middleware
const errorHandler: ErrorRequestHandler = (err: CustomError, req, res, next) => {
  console.error('Global error handler caught:', err);
  
  if (err.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request entity too large' });
    return;
  }
  
  if (err.name === 'TimeoutError') {
    res.status(408).json({ error: 'Request timeout' });
    return;
  }
  
  const statusCode = err.status || 500;
  const message = process.env.NODE_ENV === 'production' ? 
    'An unexpected error occurred' : 
    err.message || 'Internal server error';

  res.status(statusCode).json({ error: 'Internal server error', message });
};

// Error handler must be last
app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});