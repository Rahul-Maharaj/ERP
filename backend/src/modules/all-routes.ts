// ============================================================
// SUPPLIERS ROUTES
// ============================================================
import { Router, Response } from 'express';
import { prisma } from '../../config/prisma';
import { authenticate, AuthRequest, can } from '../../middleware/auth';
import { success, created, error, parsePagination, paginationResult, paginate, getNextCode } from '../../utils/helpers';
import { auditLog } from '../../middleware/audit';

export const suppliersRouter = Router();
suppliersRouter.use(authenticate);

suppliersRouter.get('/', can('customers:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { search, isActive } = req.query as any;
    const where: any = { deletedAt: null };
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { supplierCode: { contains: search, mode: 'insensitive' } },
      ];
    }
    const [data, total] = await Promise.all([
      prisma.supplier.findMany({ where, ...paginate(page, limit), orderBy: { createdAt: 'desc' } }),
      prisma.supplier.count({ where }),
    ]);
    return success(res, paginationResult(data, total, page, limit));
  } catch { return error(res, 'Failed to fetch suppliers', 500); }
});

suppliersRouter.get('/:id', can('customers:read'), async (req: AuthRequest, res: Response) => {
  try {
    const supplier = await prisma.supplier.findUnique({
      where: { id: req.params.id, deletedAt: null },
      include: {
        purchases: { orderBy: { createdAt: 'desc' }, take: 10 },
        payments: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    if (!supplier) return error(res, 'Supplier not found', 404);
    return success(res, supplier);
  } catch { return error(res, 'Failed to fetch supplier', 500); }
});

suppliersRouter.post('/', can('customers:write'), auditLog('suppliers', 'CREATE'), async (req: AuthRequest, res: Response) => {
  try {
    const supplierCode = await getNextCode(prisma.supplier, 'supplierCode', 'SUP');
    const supplier = await prisma.supplier.create({ data: { ...req.body, supplierCode } });
    return created(res, supplier);
  } catch { return error(res, 'Failed to create supplier', 500); }
});

suppliersRouter.put('/:id', can('customers:write'), auditLog('suppliers', 'UPDATE'), async (req: AuthRequest, res: Response) => {
  try {
    const { supplierCode, outstandingAmt, totalPurchases, createdAt, ...data } = req.body;
    const supplier = await prisma.supplier.update({ where: { id: req.params.id }, data });
    return success(res, supplier);
  } catch { return error(res, 'Failed to update supplier', 500); }
});

suppliersRouter.delete('/:id', can('customers:write'), auditLog('suppliers', 'DELETE'), async (req: AuthRequest, res: Response) => {
  try {
    await prisma.supplier.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    return success(res, null, 'Supplier deleted');
  } catch { return error(res, 'Failed to delete supplier', 500); }
});

// ============================================================
// PRODUCTS ROUTES
// ============================================================
export const productsRouter = Router();
productsRouter.use(authenticate);

productsRouter.get('/', can('products:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { search, bagType, isActive, lowStock } = req.query as any;
    const where: any = { deletedAt: null };
    if (bagType) where.bagType = bagType;
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (lowStock === 'true') where.currentStock = { lte: prisma.product.fields.minStock };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { productCode: { contains: search, mode: 'insensitive' } },
        { hsnCode: { contains: search } },
      ];
    }
    const [data, total] = await Promise.all([
      prisma.product.findMany({
        where, ...paginate(page, limit), orderBy: { createdAt: 'desc' },
        include: { supplier: { select: { name: true } } },
      }),
      prisma.product.count({ where }),
    ]);
    return success(res, paginationResult(data, total, page, limit));
  } catch { return error(res, 'Failed to fetch products', 500); }
});

productsRouter.get('/low-stock', can('inventory:read'), async (req: AuthRequest, res: Response) => {
  try {
    const products = await prisma.product.findMany({
      where: { deletedAt: null, isActive: true },
      select: { id: true, productCode: true, name: true, currentStock: true, minStock: true, unit: true },
    });
    const lowStock = products.filter(p => p.currentStock <= p.minStock);
    return success(res, lowStock);
  } catch { return error(res, 'Failed', 500); }
});

productsRouter.get('/:id', can('products:read'), async (req: AuthRequest, res: Response) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id, deletedAt: null },
      include: {
        supplier: { select: { name: true } },
        stockMovements: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
    if (!product) return error(res, 'Product not found', 404);
    return success(res, product);
  } catch { return error(res, 'Failed to fetch product', 500); }
});

productsRouter.post('/', can('products:read'), auditLog('products', 'CREATE'), async (req: AuthRequest, res: Response) => {
  try {
    const productCode = await getNextCode(prisma.product, 'productCode', 'PROD');
    const product = await prisma.product.create({ data: { ...req.body, productCode } });
    return created(res, product);
  } catch { return error(res, 'Failed to create product', 500); }
});

productsRouter.put('/:id', can('products:read'), auditLog('products', 'UPDATE'), async (req: AuthRequest, res: Response) => {
  try {
    const { productCode, currentStock, createdAt, ...data } = req.body;
    const product = await prisma.product.update({ where: { id: req.params.id }, data });
    return success(res, product);
  } catch { return error(res, 'Failed to update product', 500); }
});

productsRouter.delete('/:id', can('products:read'), auditLog('products', 'DELETE'), async (req: AuthRequest, res: Response) => {
  try {
    await prisma.product.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    return success(res, null, 'Product deleted');
  } catch { return error(res, 'Failed to delete product', 500); }
});

// ============================================================
// ORDERS ROUTES
// ============================================================
export const ordersRouter = Router();
ordersRouter.use(authenticate);

ordersRouter.get('/', can('orders:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { search, status, customerId, startDate, endDate } = req.query as any;
    const where: any = { deletedAt: null };
    if (status) where.status = status;
    if (customerId) where.customerId = customerId;
    if (startDate || endDate) {
      where.orderDate = {};
      if (startDate) where.orderDate.gte = new Date(startDate);
      if (endDate) where.orderDate.lte = new Date(endDate);
    }
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { customer: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }
    const [data, total] = await Promise.all([
      prisma.order.findMany({
        where, ...paginate(page, limit), orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { name: true, phone: true } },
          _count: { select: { items: true } },
        },
      }),
      prisma.order.count({ where }),
    ]);
    return success(res, paginationResult(data, total, page, limit));
  } catch { return error(res, 'Failed to fetch orders', 500); }
});

ordersRouter.get('/:id', can('orders:read'), async (req: AuthRequest, res: Response) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id, deletedAt: null },
      include: {
        customer: true,
        items: { include: { product: { select: { name: true, unit: true, hsnCode: true } } } },
        invoice: { select: { invoiceNumber: true, status: true } },
        transport: true,
        creator: { select: { name: true } },
      },
    });
    if (!order) return error(res, 'Order not found', 404);
    return success(res, order);
  } catch { return error(res, 'Failed to fetch order', 500); }
});

ordersRouter.post('/', can('orders:write'), auditLog('orders', 'CREATE'), async (req: AuthRequest, res: Response) => {
  try {
    const { customerId, items, discountAmount = 0, transportCharge = 0, ...rest } = req.body;
    if (!customerId || !items?.length) return error(res, 'Customer and items required', 400);

    let subtotal = 0, taxAmount = 0;
    const calcItems = items.map((item: any) => {
      const amount = item.quantity * item.rate;
      const tax = (amount * (item.taxRate || 18)) / 100;
      subtotal += amount;
      taxAmount += tax;
      return { ...item, taxAmount: tax, total: amount + tax - (item.discount || 0) };
    });
    const total = subtotal + taxAmount - Number(discountAmount) + Number(transportCharge);
    const orderNumber = await getNextCode(prisma.order, 'orderNumber', 'ORD');

    const order = await prisma.order.create({
      data: {
        orderNumber, customerId,
        subtotal, taxAmount, discountAmount, transportCharge, totalAmount: total,
        ...rest,
        createdBy: req.user!.userId,
        items: { create: calcItems.map((i: any) => ({ productId: i.productId, quantity: i.quantity, rate: i.rate, taxRate: i.taxRate || 18, taxAmount: i.taxAmount, discount: i.discount || 0, total: i.total, unit: i.unit || 'PCS' })) },
      },
      include: { items: true, customer: { select: { name: true } } },
    });
    return created(res, order);
  } catch (e) { console.error(e); return error(res, 'Failed to create order', 500); }
});

ordersRouter.patch('/:id/status', can('orders:write'), auditLog('orders', 'STATUS_CHANGE'), async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;
    const valid = ['DRAFT', 'CONFIRMED', 'PRODUCTION', 'READY', 'DISPATCHED', 'DELIVERED', 'CLOSED', 'CANCELLED'];
    if (!valid.includes(status)) return error(res, 'Invalid status', 400);
    const order = await prisma.order.update({ where: { id: req.params.id }, data: { status } });
    return success(res, order);
  } catch { return error(res, 'Failed to update order status', 500); }
});

ordersRouter.put('/:id', can('orders:write'), auditLog('orders', 'UPDATE'), async (req: AuthRequest, res: Response) => {
  try {
    const { orderNumber, createdAt, createdBy, ...data } = req.body;
    const order = await prisma.order.update({ where: { id: req.params.id }, data });
    return success(res, order);
  } catch { return error(res, 'Failed to update order', 500); }
});

ordersRouter.delete('/:id', can('orders:write'), auditLog('orders', 'DELETE'), async (req: AuthRequest, res: Response) => {
  try {
    const order = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!order) return error(res, 'Order not found', 404);
    if (['DELIVERED', 'CLOSED'].includes(order.status)) return error(res, 'Cannot delete completed order', 400);
    await prisma.order.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    return success(res, null, 'Order deleted');
  } catch { return error(res, 'Failed to delete order', 500); }
});

// ============================================================
// QUOTATIONS ROUTES
// ============================================================
export const quotationsRouter = Router();
quotationsRouter.use(authenticate);

quotationsRouter.get('/', can('quotations:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { search, status, customerId } = req.query as any;
    const where: any = { deletedAt: null };
    if (status) where.status = status;
    if (customerId) where.customerId = customerId;
    if (search) where.OR = [
      { quotationNumber: { contains: search, mode: 'insensitive' } },
      { customer: { name: { contains: search, mode: 'insensitive' } } },
    ];
    const [data, total] = await Promise.all([
      prisma.quotation.findMany({ where, ...paginate(page, limit), orderBy: { createdAt: 'desc' }, include: { customer: { select: { name: true } } } }),
      prisma.quotation.count({ where }),
    ]);
    return success(res, paginationResult(data, total, page, limit));
  } catch { return error(res, 'Failed to fetch quotations', 500); }
});

quotationsRouter.get('/:id', can('quotations:read'), async (req: AuthRequest, res: Response) => {
  try {
    const q = await prisma.quotation.findUnique({
      where: { id: req.params.id, deletedAt: null },
      include: { customer: true, items: { include: { product: true } }, versions: { orderBy: { version: 'desc' } }, creator: { select: { name: true } } },
    });
    if (!q) return error(res, 'Quotation not found', 404);
    return success(res, q);
  } catch { return error(res, 'Failed to fetch quotation', 500); }
});

quotationsRouter.post('/', can('quotations:write'), auditLog('quotations', 'CREATE'), async (req: AuthRequest, res: Response) => {
  try {
    const { customerId, items, discountAmount = 0, transportCharge = 0, ...rest } = req.body;
    if (!customerId || !items?.length) return error(res, 'Customer and items required', 400);
    let subtotal = 0, taxAmount = 0;
    const calcItems = items.map((i: any) => {
      const amt = i.quantity * i.rate;
      const tax = (amt * (i.taxRate || 18)) / 100;
      subtotal += amt; taxAmount += tax;
      return { ...i, taxAmount: tax, total: amt + tax - (i.discount || 0) };
    });
    const total = subtotal + taxAmount - Number(discountAmount) + Number(transportCharge);
    const quotationNumber = await getNextCode(prisma.quotation, 'quotationNumber', 'QUO');
    const q = await prisma.quotation.create({
      data: {
        quotationNumber, customerId, subtotal, taxAmount, discountAmount, transportCharge, totalAmount: total, ...rest,
        createdBy: req.user!.userId,
        items: { create: calcItems.map((i: any) => ({ productId: i.productId, quantity: i.quantity, rate: i.rate, taxRate: i.taxRate || 18, taxAmount: i.taxAmount, discount: i.discount || 0, total: i.total, unit: i.unit || 'PCS' })) },
      },
      include: { items: true, customer: { select: { name: true } } },
    });
    return created(res, q);
  } catch { return error(res, 'Failed to create quotation', 500); }
});

quotationsRouter.patch('/:id/status', can('quotations:write'), async (req: AuthRequest, res: Response) => {
  try {
    const q = await prisma.quotation.update({ where: { id: req.params.id }, data: { status: req.body.status } });
    return success(res, q);
  } catch { return error(res, 'Failed to update quotation', 500); }
});

quotationsRouter.post('/:id/convert-to-order', can('orders:write'), async (req: AuthRequest, res: Response) => {
  try {
    const q = await prisma.quotation.findUnique({
      where: { id: req.params.id, deletedAt: null },
      include: { items: true },
    });
    if (!q) return error(res, 'Quotation not found', 404);
    const orderNumber = await getNextCode(prisma.order, 'orderNumber', 'ORD');
    const order = await prisma.$transaction(async (tx) => {
      const o = await tx.order.create({
        data: {
          orderNumber, customerId: q.customerId,
          subtotal: q.subtotal, taxAmount: q.taxAmount,
          discountAmount: q.discountAmount, transportCharge: q.transportCharge,
          totalAmount: q.totalAmount,
          createdBy: req.user!.userId,
          items: {
            create: q.items.map(i => ({
              productId: i.productId, quantity: i.quantity, rate: i.rate,
              taxRate: i.taxRate, taxAmount: i.taxAmount, discount: i.discount, total: i.total,
            })),
          },
        },
      });
      await tx.quotation.update({ where: { id: q.id }, data: { status: 'CONVERTED' } });
      return o;
    });
    return created(res, order, 'Order created from quotation');
  } catch { return error(res, 'Failed to convert quotation', 500); }
});

// ============================================================
// PURCHASES ROUTES
// ============================================================
export const purchasesRouter = Router();
purchasesRouter.use(authenticate);

purchasesRouter.get('/', can('purchases:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { search, status, supplierId } = req.query as any;
    const where: any = { deletedAt: null };
    if (status) where.status = status;
    if (supplierId) where.supplierId = supplierId;
    if (search) where.OR = [{ purchaseNumber: { contains: search, mode: 'insensitive' } }];
    const [data, total] = await Promise.all([
      prisma.purchase.findMany({ where, ...paginate(page, limit), orderBy: { createdAt: 'desc' }, include: { supplier: { select: { name: true } } } }),
      prisma.purchase.count({ where }),
    ]);
    return success(res, paginationResult(data, total, page, limit));
  } catch { return error(res, 'Failed to fetch purchases', 500); }
});

purchasesRouter.get('/:id', can('purchases:read'), async (req: AuthRequest, res: Response) => {
  try {
    const p = await prisma.purchase.findUnique({
      where: { id: req.params.id, deletedAt: null },
      include: { supplier: true, items: { include: { product: true } }, payments: true },
    });
    if (!p) return error(res, 'Purchase not found', 404);
    return success(res, p);
  } catch { return error(res, 'Failed', 500); }
});

purchasesRouter.post('/', can('purchases:write'), auditLog('purchases', 'CREATE'), async (req: AuthRequest, res: Response) => {
  try {
    const { supplierId, items, discountAmount = 0, ...rest } = req.body;
    let subtotal = 0, taxAmount = 0;
    const calcItems = items.map((i: any) => {
      const amt = i.quantity * i.rate;
      const tax = (amt * (i.taxRate || 18)) / 100;
      subtotal += amt; taxAmount += tax;
      return { ...i, taxAmount: tax, total: amt + tax - (i.discount || 0) };
    });
    const total = subtotal + taxAmount - Number(discountAmount);
    const purchaseNumber = await getNextCode(prisma.purchase, 'purchaseNumber', 'PUR');
    const purchase = await prisma.$transaction(async (tx) => {
      const p = await tx.purchase.create({
        data: {
          purchaseNumber, supplierId, subtotal, taxAmount, discountAmount, totalAmount: total, balanceAmount: total, ...rest,
          createdBy: req.user!.userId,
          items: { create: calcItems.map((i: any) => ({ productId: i.productId, quantity: i.quantity, rate: i.rate, taxRate: i.taxRate || 18, taxAmount: i.taxAmount, discount: i.discount || 0, total: i.total })) },
        },
      });
      for (const item of calcItems) {
        await tx.product.update({ where: { id: item.productId }, data: { currentStock: { increment: item.quantity } } });
        const product = await tx.product.findUnique({ where: { id: item.productId }, select: { currentStock: true } });
        await tx.stockMovement.create({
          data: { productId: item.productId, type: 'STOCK_IN', quantity: item.quantity, rate: item.rate, reference: purchaseNumber, referenceId: p.id, module: 'purchases', description: `Purchase ${purchaseNumber}`, balanceBefore: (product?.currentStock || 0) - item.quantity, balanceAfter: product?.currentStock || 0, createdBy: req.user!.userId },
        });
      }
      await tx.supplier.update({ where: { id: supplierId }, data: { outstandingAmt: { increment: total }, totalPurchases: { increment: total } } });
      return p;
    });
    return created(res, purchase);
  } catch (e) { console.error(e); return error(res, 'Failed to create purchase', 500); }
});

// ============================================================
// PAYMENTS ROUTES
// ============================================================
export const paymentsRouter = Router();
paymentsRouter.use(authenticate);

paymentsRouter.get('/', can('payments:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { paymentType, customerId, supplierId, startDate, endDate } = req.query as any;
    const where: any = {};
    if (paymentType) where.paymentType = paymentType;
    if (customerId) where.customerId = customerId;
    if (supplierId) where.supplierId = supplierId;
    if (startDate || endDate) {
      where.paymentDate = {};
      if (startDate) where.paymentDate.gte = new Date(startDate);
      if (endDate) where.paymentDate.lte = new Date(endDate);
    }
    const [data, total] = await Promise.all([
      prisma.payment.findMany({ where, ...paginate(page, limit), orderBy: { paymentDate: 'desc' }, include: { customer: { select: { name: true } }, supplier: { select: { name: true } } } }),
      prisma.payment.count({ where }),
    ]);
    return success(res, paginationResult(data, total, page, limit));
  } catch { return error(res, 'Failed to fetch payments', 500); }
});

// ============================================================
// EXPENSES ROUTES
// ============================================================
export const expensesRouter = Router();
expensesRouter.use(authenticate);

expensesRouter.get('/', can('expenses:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { category, startDate, endDate } = req.query as any;
    const where: any = { deletedAt: null };
    if (category) where.category = category;
    if (startDate || endDate) {
      where.expenseDate = {};
      if (startDate) where.expenseDate.gte = new Date(startDate);
      if (endDate) where.expenseDate.lte = new Date(endDate);
    }
    const [data, total] = await Promise.all([
      prisma.expense.findMany({ where, ...paginate(page, limit), orderBy: { expenseDate: 'desc' } }),
      prisma.expense.count({ where }),
    ]);
    return success(res, paginationResult(data, total, page, limit));
  } catch { return error(res, 'Failed', 500); }
});

expensesRouter.post('/', can('expenses:write'), auditLog('expenses', 'CREATE'), async (req: AuthRequest, res: Response) => {
  try {
    const expenseCode = await getNextCode(prisma.expense, 'expenseCode', 'EXP');
    const expense = await prisma.expense.create({ data: { ...req.body, expenseCode, createdBy: req.user!.userId } });
    return created(res, expense);
  } catch { return error(res, 'Failed to create expense', 500); }
});

expensesRouter.get('/categories', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const categories = await prisma.expense.groupBy({
      by: ['category'],
      _sum: { amount: true },
      _count: true,
      orderBy: { _sum: { amount: 'desc' } },
    });
    return success(res, categories);
  } catch { return error(res, 'Failed', 500); }
});

// ============================================================
// ACCOUNTING ROUTES
// ============================================================
export const accountingRouter = Router();
accountingRouter.use(authenticate);

accountingRouter.get('/dashboard', can('accounting:read'), async (req: AuthRequest, res: Response) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalReceivable, totalPayable, monthSales, monthExpenses, recentPayments] = await Promise.all([
      prisma.customer.aggregate({ _sum: { outstandingBal: true } }),
      prisma.supplier.aggregate({ _sum: { outstandingAmt: true } }),
      prisma.invoice.aggregate({
        where: { invoiceDate: { gte: monthStart }, status: { not: 'CANCELLED' } },
        _sum: { totalAmount: true },
      }),
      prisma.expense.aggregate({
        where: { expenseDate: { gte: monthStart }, deletedAt: null },
        _sum: { amount: true },
      }),
      prisma.payment.findMany({ orderBy: { paymentDate: 'desc' }, take: 10, include: { customer: { select: { name: true } }, supplier: { select: { name: true } } } }),
    ]);

    return success(res, {
      totalReceivable: totalReceivable._sum.outstandingBal || 0,
      totalPayable: totalPayable._sum.outstandingAmt || 0,
      monthSales: monthSales._sum.totalAmount || 0,
      monthExpenses: monthExpenses._sum.amount || 0,
      recentPayments,
    });
  } catch { return error(res, 'Failed', 500); }
});

accountingRouter.get('/profit-loss', can('accounting:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate } = req.query as any;
    const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), 3, 1);
    const end = endDate ? new Date(endDate) : new Date();

    const [sales, purchases, expenses] = await Promise.all([
      prisma.invoice.aggregate({ where: { invoiceDate: { gte: start, lte: end }, status: { not: 'CANCELLED' } }, _sum: { totalAmount: true, totalTax: true } }),
      prisma.purchase.aggregate({ where: { purchaseDate: { gte: start, lte: end }, status: { not: 'CANCELLED' } }, _sum: { totalAmount: true } }),
      prisma.expense.aggregate({ where: { expenseDate: { gte: start, lte: end }, deletedAt: null }, _sum: { amount: true } }),
    ]);

    const revenue = Number(sales._sum.totalAmount || 0);
    const cogs = Number(purchases._sum.totalAmount || 0);
    const grossProfit = revenue - cogs;
    const totalExpenses = Number(expenses._sum.amount || 0);
    const netProfit = grossProfit - totalExpenses;

    return success(res, { revenue, cogs, grossProfit, totalExpenses, netProfit, period: { start, end } });
  } catch { return error(res, 'Failed to compute P&L', 500); }
});

accountingRouter.get('/outstanding', can('accounting:read'), async (req: AuthRequest, res: Response) => {
  try {
    const [receivable, payable] = await Promise.all([
      prisma.invoice.findMany({
        where: { status: { in: ['SENT', 'PARTIALLY_PAID', 'OVERDUE'] }, deletedAt: null },
        include: { customer: { select: { name: true, phone: true } } },
        orderBy: { dueDate: 'asc' },
      }),
      prisma.purchase.findMany({
        where: { status: { in: ['CONFIRMED', 'RECEIVED', 'PARTIALLY_PAID'] }, deletedAt: null },
        include: { supplier: { select: { name: true, phone: true } } },
        orderBy: { dueDate: 'asc' },
      }),
    ]);
    return success(res, { receivable, payable });
  } catch { return error(res, 'Failed', 500); }
});

// ============================================================
// INVENTORY ROUTES
// ============================================================
export const inventoryRouter = Router();
inventoryRouter.use(authenticate);

inventoryRouter.get('/movements', can('inventory:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { productId, type, startDate, endDate } = req.query as any;
    const where: any = {};
    if (productId) where.productId = productId;
    if (type) where.type = type;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }
    const [data, total] = await Promise.all([
      prisma.stockMovement.findMany({ where, ...paginate(page, limit), orderBy: { createdAt: 'desc' }, include: { product: { select: { name: true, unit: true } }, creator: { select: { name: true } } } }),
      prisma.stockMovement.count({ where }),
    ]);
    return success(res, paginationResult(data, total, page, limit));
  } catch { return error(res, 'Failed', 500); }
});

inventoryRouter.post('/adjust', can('inventory:read'), auditLog('inventory', 'ADJUST'), async (req: AuthRequest, res: Response) => {
  try {
    const { productId, quantity, type, rate, description } = req.body;
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return error(res, 'Product not found', 404);

    const isIn = ['STOCK_IN', 'ADJUSTMENT_IN', 'RETURN_IN', 'OPENING_STOCK'].includes(type);
    const newStock = isIn ? product.currentStock + quantity : product.currentStock - quantity;
    if (newStock < 0) return error(res, 'Insufficient stock', 400);

    await prisma.$transaction([
      prisma.product.update({ where: { id: productId }, data: { currentStock: newStock } }),
      prisma.stockMovement.create({
        data: { productId, type, quantity, rate, description, balanceBefore: product.currentStock, balanceAfter: newStock, createdBy: req.user!.userId },
      }),
    ]);
    return success(res, null, 'Stock adjusted successfully');
  } catch { return error(res, 'Failed to adjust stock', 500); }
});

inventoryRouter.get('/valuation', can('inventory:read'), async (req: AuthRequest, res: Response) => {
  try {
    const products = await prisma.product.findMany({
      where: { deletedAt: null, isActive: true },
      select: { id: true, name: true, productCode: true, currentStock: true, purchaseRate: true, sellingRate: true, unit: true },
    });
    const valuation = products.map(p => ({
      ...p,
      purchaseValue: Number(p.purchaseRate || 0) * p.currentStock,
      sellingValue: Number(p.sellingRate) * p.currentStock,
    }));
    const totalPurchaseValue = valuation.reduce((s, p) => s + p.purchaseValue, 0);
    const totalSellingValue = valuation.reduce((s, p) => s + p.sellingValue, 0);
    return success(res, { products: valuation, totalPurchaseValue, totalSellingValue });
  } catch { return error(res, 'Failed', 500); }
});

// ============================================================
// TRANSPORT ROUTES
// ============================================================
export const transportRouter = Router();
transportRouter.use(authenticate);

transportRouter.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { status } = req.query as any;
    const where: any = {};
    if (status) where.status = status;
    const [data, total] = await Promise.all([
      prisma.transport.findMany({ where, ...paginate(page, limit), orderBy: { createdAt: 'desc' }, include: { order: { select: { orderNumber: true } }, invoice: { select: { invoiceNumber: true } } } }),
      prisma.transport.count({ where }),
    ]);
    return success(res, paginationResult(data, total, page, limit));
  } catch { return error(res, 'Failed', 500); }
});

transportRouter.post('/', authenticate, auditLog('transport', 'CREATE'), async (req: AuthRequest, res: Response) => {
  try {
    const transportNumber = await getNextCode(prisma.transport, 'transportNumber', 'TRP');
    const t = await prisma.transport.create({ data: { ...req.body, transportNumber, createdBy: req.user!.userId } });
    return created(res, t);
  } catch { return error(res, 'Failed to create transport', 500); }
});

transportRouter.patch('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const t = await prisma.transport.update({ where: { id: req.params.id }, data: req.body });
    return success(res, t);
  } catch { return error(res, 'Failed to update transport', 500); }
});

// ============================================================
// REPORTS ROUTES
// ============================================================
export const reportsRouter = Router();
reportsRouter.use(authenticate);

reportsRouter.get('/sales', can('reports:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate, groupBy = 'month' } = req.query as any;
    const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), 3, 1);
    const end = endDate ? new Date(endDate) : new Date();

    const invoices = await prisma.invoice.findMany({
      where: { invoiceDate: { gte: start, lte: end }, status: { not: 'CANCELLED' }, deletedAt: null },
      select: { invoiceDate: true, totalAmount: true, cgstAmount: true, sgstAmount: true, igstAmount: true, paidAmount: true, balanceAmount: true, customer: { select: { name: true } } },
      orderBy: { invoiceDate: 'asc' },
    });

    return success(res, {
      invoices,
      summary: {
        totalSales: invoices.reduce((s, i) => s + Number(i.totalAmount), 0),
        totalTax: invoices.reduce((s, i) => s + Number(i.cgstAmount) + Number(i.sgstAmount) + Number(i.igstAmount), 0),
        totalPaid: invoices.reduce((s, i) => s + Number(i.paidAmount), 0),
        totalBalance: invoices.reduce((s, i) => s + Number(i.balanceAmount), 0),
        count: invoices.length,
      },
    });
  } catch { return error(res, 'Failed to generate sales report', 500); }
});

reportsRouter.get('/gst', can('reports:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate } = req.query as any;
    const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), 3, 1);
    const end = endDate ? new Date(endDate) : new Date();

    const [salesInvoices, purchaseInvoices] = await Promise.all([
      prisma.invoice.findMany({
        where: { invoiceDate: { gte: start, lte: end }, status: { not: 'CANCELLED' }, deletedAt: null },
        include: { items: true, customer: { select: { name: true, gstNumber: true } } },
      }),
      prisma.purchase.findMany({
        where: { purchaseDate: { gte: start, lte: end }, status: { not: 'CANCELLED' }, deletedAt: null },
        include: { items: true, supplier: { select: { name: true, gstNumber: true } } },
      }),
    ]);

    const outputTax = salesInvoices.reduce((s, i) => ({ cgst: s.cgst + Number(i.cgstAmount), sgst: s.sgst + Number(i.sgstAmount), igst: s.igst + Number(i.igstAmount) }), { cgst: 0, sgst: 0, igst: 0 });
    const inputTax = purchaseInvoices.reduce((s, p) => ({ amount: s.amount + Number(p.taxAmount) }), { amount: 0 });

    return success(res, { outputTax, inputTax, netTaxLiability: outputTax.cgst + outputTax.sgst + outputTax.igst - inputTax.amount, period: { start, end }, salesInvoices, purchaseInvoices });
  } catch { return error(res, 'Failed to generate GST report', 500); }
});

reportsRouter.get('/outstanding', can('reports:read'), async (req: AuthRequest, res: Response) => {
  try {
    const customers = await prisma.customer.findMany({
      where: { outstandingBal: { gt: 0 }, deletedAt: null },
      include: {
        invoices: {
          where: { status: { in: ['SENT', 'PARTIALLY_PAID', 'OVERDUE'] }, deletedAt: null },
          select: { invoiceNumber: true, invoiceDate: true, dueDate: true, totalAmount: true, balanceAmount: true },
        },
      },
      orderBy: { outstandingBal: 'desc' },
    });
    return success(res, customers);
  } catch { return error(res, 'Failed', 500); }
});

// ============================================================
// ANALYTICS ROUTES
// ============================================================
export const analyticsRouter = Router();
analyticsRouter.use(authenticate);

analyticsRouter.get('/dashboard', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const now = new Date();
    const todayStart = new Date(now.setHours(0, 0, 0, 0));
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const [
      todaySales, monthSales, yearSales, totalCustomers, totalOrders,
      pendingOrders, overdueInvoices, lowStockProducts, recentOrders,
      monthExpenses, lastMonthSales, topCustomers,
    ] = await Promise.all([
      prisma.invoice.aggregate({ where: { invoiceDate: { gte: todayStart }, status: { not: 'CANCELLED' } }, _sum: { totalAmount: true } }),
      prisma.invoice.aggregate({ where: { invoiceDate: { gte: monthStart }, status: { not: 'CANCELLED' } }, _sum: { totalAmount: true } }),
      prisma.invoice.aggregate({ where: { invoiceDate: { gte: yearStart }, status: { not: 'CANCELLED' } }, _sum: { totalAmount: true } }),
      prisma.customer.count({ where: { deletedAt: null, isActive: true } }),
      prisma.order.count({ where: { deletedAt: null } }),
      prisma.order.count({ where: { status: { in: ['CONFIRMED', 'PRODUCTION', 'READY'] }, deletedAt: null } }),
      prisma.invoice.count({ where: { status: { in: ['SENT', 'PARTIALLY_PAID'] }, dueDate: { lt: new Date() }, deletedAt: null } }),
      prisma.product.count({ where: { deletedAt: null, isActive: true } }),
      prisma.order.findMany({ where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 5, include: { customer: { select: { name: true } } } }),
      prisma.expense.aggregate({ where: { expenseDate: { gte: monthStart }, deletedAt: null }, _sum: { amount: true } }),
      prisma.invoice.aggregate({ where: { invoiceDate: { gte: lastMonthStart, lte: lastMonthEnd }, status: { not: 'CANCELLED' } }, _sum: { totalAmount: true } }),
      prisma.customer.findMany({ where: { deletedAt: null }, orderBy: { totalPurchases: 'desc' }, take: 5, select: { id: true, name: true, companyName: true, totalPurchases: true, outstandingBal: true } }),
    ]);

    const monthSalesAmt = Number(monthSales._sum.totalAmount || 0);
    const lastMonthAmt = Number(lastMonthSales._sum.totalAmount || 0);
    const growth = lastMonthAmt > 0 ? ((monthSalesAmt - lastMonthAmt) / lastMonthAmt) * 100 : 0;

    return success(res, {
      todaySales: Number(todaySales._sum.totalAmount || 0),
      monthSales: monthSalesAmt,
      yearSales: Number(yearSales._sum.totalAmount || 0),
      totalCustomers,
      totalOrders,
      pendingOrders,
      overdueInvoices,
      lowStockProducts,
      monthExpenses: Number(monthExpenses._sum.amount || 0),
      salesGrowth: growth,
      recentOrders,
      topCustomers,
    });
  } catch (e) { console.error(e); return error(res, 'Failed to fetch analytics', 500); }
});

analyticsRouter.get('/monthly-revenue', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const year = parseInt((req.query.year as string) || String(new Date().getFullYear()));
    const months = Array.from({ length: 12 }, (_, i) => i);
    const data = await Promise.all(months.map(async (month) => {
      const start = new Date(year, month, 1);
      const end = new Date(year, month + 1, 0, 23, 59, 59);
      const [sales, expenses] = await Promise.all([
        prisma.invoice.aggregate({ where: { invoiceDate: { gte: start, lte: end }, status: { not: 'CANCELLED' } }, _sum: { totalAmount: true } }),
        prisma.expense.aggregate({ where: { expenseDate: { gte: start, lte: end }, deletedAt: null }, _sum: { amount: true } }),
      ]);
      return {
        month: start.toLocaleString('default', { month: 'short' }),
        sales: Number(sales._sum.totalAmount || 0),
        expenses: Number(expenses._sum.amount || 0),
        profit: Number(sales._sum.totalAmount || 0) - Number(expenses._sum.amount || 0),
      };
    }));
    return success(res, data);
  } catch { return error(res, 'Failed', 500); }
});

// ============================================================
// USERS ROUTES
// ============================================================
export const usersRouter = Router();
usersRouter.use(authenticate);

usersRouter.get('/', can('*'), async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== 'OWNER') return error(res, 'Forbidden', 403);
    const users = await prisma.user.findMany({
      where: { deletedAt: null },
      select: { id: true, email: true, name: true, role: true, phone: true, isActive: true, lastLogin: true, loginCount: true, createdAt: true },
    });
    return success(res, users);
  } catch { return error(res, 'Failed', 500); }
});

usersRouter.patch('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== 'OWNER' && req.user?.userId !== req.params.id) return error(res, 'Forbidden', 403);
    const { password, role, email, ...data } = req.body;
    const user = await prisma.user.update({ where: { id: req.params.id }, data, select: { id: true, name: true, email: true, role: true, phone: true } });
    return success(res, user);
  } catch { return error(res, 'Failed to update user', 500); }
});

usersRouter.patch('/:id/toggle', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== 'OWNER') return error(res, 'Forbidden', 403);
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) return error(res, 'User not found', 404);
    const updated = await prisma.user.update({ where: { id: req.params.id }, data: { isActive: !user.isActive } });
    return success(res, { isActive: updated.isActive });
  } catch { return error(res, 'Failed', 500); }
});

// ============================================================
// AUDIT ROUTES
// ============================================================
export const auditRouter = Router();
auditRouter.use(authenticate);

auditRouter.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== 'OWNER') return error(res, 'Forbidden', 403);
    const { page, limit } = parsePagination(req.query);
    const { module, userId, action, startDate, endDate } = req.query as any;
    const where: any = {};
    if (module) where.module = module;
    if (userId) where.userId = userId;
    if (action) where.action = { contains: action, mode: 'insensitive' };
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }
    const [data, total] = await Promise.all([
      prisma.auditLog.findMany({ where, ...paginate(page, limit), orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true, email: true } } } }),
      prisma.auditLog.count({ where }),
    ]);
    return success(res, paginationResult(data, total, page, limit));
  } catch { return error(res, 'Failed', 500); }
});

// ============================================================
// DOCUMENTS ROUTES
// ============================================================
export const documentsRouter = Router();
documentsRouter.use(authenticate);

documentsRouter.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { category, customerId, supplierId, search } = req.query as any;
    const where: any = { deletedAt: null };
    if (category) where.category = category;
    if (customerId) where.customerId = customerId;
    if (supplierId) where.supplierId = supplierId;
    if (search) where.name = { contains: search, mode: 'insensitive' };
    const [data, total] = await Promise.all([
      prisma.document.findMany({ where, ...paginate(page, limit), orderBy: { createdAt: 'desc' }, include: { uploader: { select: { name: true } } } }),
      prisma.document.count({ where }),
    ]);
    return success(res, paginationResult(data, total, page, limit));
  } catch { return error(res, 'Failed', 500); }
});

// ============================================================
// SETTINGS ROUTES
// ============================================================
export const settingsRouter = Router();
settingsRouter.use(authenticate);

settingsRouter.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await prisma.companySetting.findMany({ orderBy: { category: 'asc' } });
    const grouped = settings.reduce((acc: any, s) => {
      if (!acc[s.category]) acc[s.category] = {};
      acc[s.category][s.key] = s.value;
      return acc;
    }, {});
    return success(res, grouped);
  } catch { return error(res, 'Failed', 500); }
});

settingsRouter.put('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== 'OWNER') return error(res, 'Forbidden', 403);
    const updates = req.body as Record<string, any>;
    await Promise.all(
      Object.entries(updates).map(([key, value]) =>
        prisma.companySetting.upsert({
          where: { key },
          create: { key, value: String(value) },
          update: { value: String(value) },
        })
      )
    );
    return success(res, null, 'Settings updated');
  } catch { return error(res, 'Failed to update settings', 500); }
});
