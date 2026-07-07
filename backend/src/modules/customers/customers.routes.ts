import { Router, Response } from 'express';
import { body, query as queryValidator, validationResult } from 'express-validator';
import { prisma } from '../../config/prisma';
import { authenticate, AuthRequest, can } from '../../middleware/auth';
import {
  success, created, error, parsePagination,
  paginationResult, paginate, getNextCode,
} from '../../utils/helpers';
import { auditLog } from '../../middleware/audit';

const router = Router();
router.use(authenticate);

function validate(req: any, res: any): boolean {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
    return false;
  }
  return true;
}

const customerValidators = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('phone').trim().notEmpty().withMessage('Phone is required'),
  body('email').optional().isEmail().normalizeEmail(),
  body('gstNumber').optional().trim(),
  body('creditLimit').optional().isFloat({ min: 0 }),
];

// ─── GET /customers ───────────────────────────────────────
router.get('/', can('customers:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { search, isActive, state, city } = req.query as any;

    const where: any = { deletedAt: null };
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (state) where.state = { contains: state, mode: 'insensitive' };
    if (city) where.city = { contains: city, mode: 'insensitive' };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { companyName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
        { customerCode: { contains: search, mode: 'insensitive' } },
        { gstNumber: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        ...paginate(page, limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, customerCode: true, name: true, companyName: true,
          phone: true, email: true, city: true, state: true,
          gstNumber: true, outstandingBal: true, creditLimit: true,
          totalPurchases: true, isActive: true, createdAt: true,
        },
      }),
      prisma.customer.count({ where }),
    ]);

    return success(res, paginationResult(data, total, page, limit));
  } catch {
    return error(res, 'Failed to fetch customers', 500);
  }
});

// ─── GET /customers/:id ───────────────────────────────────
router.get('/:id', can('customers:read'), async (req: AuthRequest, res: Response) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id, deletedAt: null },
      include: {
        orders: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: { id: true, orderNumber: true, status: true, totalAmount: true, orderDate: true },
        },
        invoices: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: { id: true, invoiceNumber: true, status: true, totalAmount: true, balanceAmount: true, invoiceDate: true },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: { id: true, paymentNumber: true, amount: true, paymentMode: true, paymentDate: true },
        },
      },
    });

    if (!customer) return error(res, 'Customer not found', 404);
    return success(res, customer);
  } catch {
    return error(res, 'Failed to fetch customer', 500);
  }
});

// ─── POST /customers ──────────────────────────────────────
router.post('/', can('customers:write'), customerValidators,
  auditLog('customers', 'CREATE', 'Customer'),
  async (req: AuthRequest, res: Response) => {
    if (!validate(req, res)) return;

    try {
      const customerCode = await getNextCode(prisma.customer, 'customerCode', 'CUST');
      const customer = await prisma.customer.create({
        data: { ...req.body, customerCode },
      });
      return created(res, customer, 'Customer created successfully');
    } catch {
      return error(res, 'Failed to create customer', 500);
    }
  }
);

// ─── PUT /customers/:id ───────────────────────────────────
router.put('/:id', can('customers:write'), customerValidators,
  auditLog('customers', 'UPDATE', 'Customer'),
  async (req: AuthRequest, res: Response) => {
    if (!validate(req, res)) return;

    try {
      const existing = await prisma.customer.findUnique({
        where: { id: req.params.id, deletedAt: null },
      });
      if (!existing) return error(res, 'Customer not found', 404);

      const { customerCode, outstandingBal, totalPurchases, createdAt, ...updateData } = req.body;
      const customer = await prisma.customer.update({
        where: { id: req.params.id },
        data: updateData,
      });
      return success(res, customer, 'Customer updated successfully');
    } catch {
      return error(res, 'Failed to update customer', 500);
    }
  }
);

// ─── DELETE /customers/:id ────────────────────────────────
router.delete('/:id', can('customers:write'),
  auditLog('customers', 'DELETE', 'Customer'),
  async (req: AuthRequest, res: Response) => {
    try {
      const customer = await prisma.customer.findUnique({
        where: { id: req.params.id, deletedAt: null },
      });
      if (!customer) return error(res, 'Customer not found', 404);

      await prisma.customer.update({
        where: { id: req.params.id },
        data: { deletedAt: new Date(), isActive: false },
      });
      return success(res, null, 'Customer deleted successfully');
    } catch {
      return error(res, 'Failed to delete customer', 500);
    }
  }
);

// ─── GET /customers/:id/ledger ────────────────────────────
router.get('/:id/ledger', can('customers:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { startDate, endDate } = req.query as any;

    const where: any = { customerId: req.params.id };
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    const [entries, total, customer] = await Promise.all([
      prisma.ledgerEntry.findMany({
        where,
        ...paginate(page, limit),
        orderBy: { date: 'asc' },
      }),
      prisma.ledgerEntry.count({ where }),
      prisma.customer.findUnique({
        where: { id: req.params.id },
        select: { name: true, outstandingBal: true },
      }),
    ]);

    return success(res, {
      ...paginationResult(entries, total, page, limit),
      customer,
    });
  } catch {
    return error(res, 'Failed to fetch ledger', 500);
  }
});

// ─── GET /customers/:id/analytics ────────────────────────
router.get('/:id/analytics', can('customers:read'), async (req: AuthRequest, res: Response) => {
  try {
    const customerId = req.params.id;

    const [totalOrders, totalInvoiceAmt, totalPaid, recentOrders] = await Promise.all([
      prisma.order.count({ where: { customerId, deletedAt: null } }),
      prisma.invoice.aggregate({
        where: { customerId, deletedAt: null },
        _sum: { totalAmount: true },
      }),
      prisma.payment.aggregate({
        where: { customerId, paymentType: 'RECEIVED' },
        _sum: { amount: true },
      }),
      prisma.order.findMany({
        where: { customerId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { orderNumber: true, status: true, totalAmount: true, orderDate: true },
      }),
    ]);

    return success(res, {
      totalOrders,
      totalBusiness: totalInvoiceAmt._sum.totalAmount || 0,
      totalPaid: totalPaid._sum.amount || 0,
      recentOrders,
    });
  } catch {
    return error(res, 'Failed to fetch customer analytics', 500);
  }
});

export default router;
