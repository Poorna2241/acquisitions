import express from 'express';
import logger from '#config/logger.js';
import helmet from 'helmet';
import morgan from 'morgan';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from '#routes/auth.routes.js';
import securityMiddleware from '#middleware/security.middleware.js';
import usersRoutes from '#routes/users.routes.js';
import categoryRoutes from '#routes/category.routes.js';
import brandRoutes from '#routes/brand.routes.js';
import productRoutes from '#routes/product.routes.js';
import cartRoutes from '#routes/cart.routes.js';
import orderRoutes from '#routes/order.routes.js';
import addressRoutes from '#routes/address.routes.js';
import reviewRoutes from '#routes/review.routes.js';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(
  morgan('combined', {
    stream: { write: message => logger.info(message.trim()) },
  })
);

app.use(securityMiddleware); // Apply security middleware globally

app.get('/', (req, res) => {
  logger.info('Hello acquisitions');
  res.status(200).send('Hello acquisitions');
});

app.get('/health', (req, res) => {
  logger.info('Health check');
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.get('/api', (req, res) => {
  logger.info('API check');
  res.status(200).json({
    message: 'Acquisitions API is running!',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api', reviewRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

export default app;
