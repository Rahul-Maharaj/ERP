import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import { config } from './config';
import { errorHandler, notFound } from './middleware/error';
import { prisma } from './config/prisma';
import { logger } from './utils/logger';

// Routes
import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/users/users.routes';
import customerRoutes from './modules/customers/customers.routes';
import supplierRoutes from './modules/suppliers/suppliers.routes';
import productRoutes from './modules/products/products.routes';
import orderRoutes from './modules/orders/orders.routes';
import quotationRoutes from './modules/quotations/quotations.routes';
import invoiceRoutes from './modules/invoices/invoices.routes';
import purchaseRoutes from './modules/accounting/purchases.routes';
import paymentRoutes from './modules/accounting/payments.routes';
import expenseRoutes from './modules/accounting/expenses.routes';
import accountingRoutes from './modules/accounting/accounting.routes';
import inventoryRoutes from './modules/inventory/inventory.routes';
import transportRoutes from './modules/transport/transport.routes';
import reportRoutes from './modules/reports/reports.routes';
import analyticsRoutes from './modules/analytics/analytics.routes';
import auditRoutes from './modules/audit/audit.routes';
import documentRoutes from './modules/documents/documents.routes';
import settingsRoutes from './modules/settings/settings.routes';

const app = express();

// ─── Security Middleware ───────────────────────────────────
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "blob:"],
    },
  },
}));

// ─── CORS ──────────────────────────────────────────────────
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// ─── Rate Limiting ─────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many login attempts, please try again later.' },
});

app.use(limiter);

// ─── Body Parsing ──────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(compression());

// ─── Logging ──────────────────────────────────────────────
if (config.nodeEnv !== 'test') {
  app.use(morgan('combined', {
    stream: { write: (msg) => logger.info(msg.trim()) }
  }));
}

// ─── Static Files ─────────────────────────────────────────
app.use('/uploads', express.static(config.uploadPath));

// ─── Health Check ─────────────────────────────────────────
app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      db: 'connected'
    });
  } catch {
    res.status(503).json({ status: 'error', db: 'disconnected' });
  }
});

// ─── API Routes ───────────────────────────────────────────
const api = '/api/v1';

app.use(`${api}/auth`, authLimiter, authRoutes);
app.use(`${api}/users`, userRoutes);
app.use(`${api}/customers`, customerRoutes);
app.use(`${api}/suppliers`, supplierRoutes);
app.use(`${api}/products`, productRoutes);
app.use(`${api}/orders`, orderRoutes);
app.use(`${api}/quotations`, quotationRoutes);
app.use(`${api}/invoices`, invoiceRoutes);
app.use(`${api}/purchases`, purchaseRoutes);
app.use(`${api}/payments`, paymentRoutes);
app.use(`${api}/expenses`, expenseRoutes);
app.use(`${api}/accounting`, accountingRoutes);
app.use(`${api}/inventory`, inventoryRoutes);
app.use(`${api}/transport`, transportRoutes);
app.use(`${api}/reports`, reportRoutes);
app.use(`${api}/analytics`, analyticsRoutes);
app.use(`${api}/audit`, auditRoutes);
app.use(`${api}/documents`, documentRoutes);
app.use(`${api}/settings`, settingsRoutes);

// ─── Error Handlers ───────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────
async function bootstrap() {
  try {
    await prisma.$connect();
    logger.info('✅ Database connected');

    app.listen(config.port, () => {
      logger.info(`🚀 ERP Server running on port ${config.port} [${config.nodeEnv}]`);
    });
  } catch (err) {
    logger.error('❌ Server startup failed:', err);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

bootstrap();

export default app;
