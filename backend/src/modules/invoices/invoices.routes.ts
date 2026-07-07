import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../../config/prisma';
import { authenticate, AuthRequest, can } from '../../middleware/auth';
import { success, created, error, parsePagination, paginationResult, paginate, getNextCode, numberToWords } from '../../utils/helpers';
import { auditLog } from '../../middleware/audit';
import { Decimal } from '@prisma/client/runtime/library';

const router = Router();
router.use(authenticate);

// ─── Calculate Invoice Totals ─────────────────────────────
function calcInvoiceTotals(items: any[], discountAmount: number, transportCharge: number, isInterState: boolean) {
  let subtotal = 0;
  const calcItems = items.map((item: any) => {
    const qty = Number(item.quantity);
    const rate = Number(item.rate);
    const tax = Number(item.taxRate || 18);
    const discount = Number(item.discount || 0);
    const amount = qty * rate - discount;
    const taxAmt = (amount * tax) / 100;
    const cgst = isInterState ? 0 : taxAmt / 2;
    const sgst = isInterState ? 0 : taxAmt / 2;
    const igst = isInterState ? taxAmt : 0;
    const total = amount + taxAmt;
    subtotal += amount;
    return { ...item, amount, cgst, sgst, igst, total };
  });

  const totalTaxAmt = calcItems.reduce((s, i) => s + i.cgst + i.sgst + i.igst, 0);
  const cgstTotal = isInterState ? 0 : totalTaxAmt / 2;
  const sgstTotal = isInterState ? 0 : totalTaxAmt / 2;
  const igstTotal = isInterState ? totalTaxAmt : 0;
  const gross = subtotal - Number(discountAmount) + Number(transportCharge) + totalTaxAmt;
  const roundOff = Math.round(gross) - gross;
  const totalAmount = Math.round(gross);

  return {
    items: calcItems,
    subtotal,
    cgstAmount: cgstTotal,
    sgstAmount: sgstTotal,
    igstAmount: igstTotal,
    totalTax: totalTaxAmt,
    discountAmount: Number(discountAmount),
    transportCharge: Number(transportCharge),
    roundOff,
    totalAmount,
  };
}

// ─── GET /invoices ────────────────────────────────────────
router.get('/', can('invoices:read'), async (req: AuthRequest, res: Response) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const { search, status, invoiceType, customerId, startDate, endDate, overdue } = req.query as any;

    const where: any = { deletedAt: null };
    if (status) where.status = status;
    if (invoiceType) where.invoiceType = invoiceType;
    if (customerId) where.customerId = customerId;
    if (overdue === 'true') {
      where.status = { in: ['SENT', 'PARTIALLY_PAID'] };
      where.dueDate = { lt: new Date() };
    }
    if (startDate || endDate) {
      where.invoiceDate = {};
      if (startDate) where.invoiceDate.gte = new Date(startDate);
      if (endDate) where.invoiceDate.lte = new Date(endDate);
    }
    if (search) {
      where.OR = [
        { invoiceNumber: { contains: search, mode: 'insensitive' } },
        { customer: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        ...paginate(page, limit),
        orderBy: { invoiceDate: 'desc' },
        include: {
          customer: { select: { name: true, companyName: true, phone: true } },
          _count: { select: { items: true } },
        },
      }),
      prisma.invoice.count({ where }),
    ]);

    return success(res, paginationResult(data, total, page, limit));
  } catch {
    return error(res, 'Failed to fetch invoices', 500);
  }
});

// ─── GET /invoices/:id ────────────────────────────────────
router.get('/:id', can('invoices:read'), async (req: AuthRequest, res: Response) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id, deletedAt: null },
      include: {
        customer: true,
        items: { include: { product: { select: { name: true, hsnCode: true, unit: true } } } },
        payments: { orderBy: { paymentDate: 'desc' } },
        transport: true,
        order: { select: { orderNumber: true } },
        creator: { select: { name: true } },
      },
    });

    if (!invoice) return error(res, 'Invoice not found', 404);

    const amountInWords = numberToWords(Number(invoice.totalAmount));
    return success(res, { ...invoice, amountInWords });
  } catch {
    return error(res, 'Failed to fetch invoice', 500);
  }
});

// ─── POST /invoices ───────────────────────────────────────
router.post('/', can('invoices:write'),
  auditLog('invoices', 'CREATE', 'Invoice'),
  async (req: AuthRequest, res: Response) => {
    try {
      const {
        customerId, invoiceType = 'TAX_INVOICE', orderId,
        items, discountAmount = 0, transportCharge = 0,
        isInterState = false, dueDate, paymentTerms,
        bankDetails, notes, termsConditions, placeOfSupply,
      } = req.body;

      if (!customerId) return error(res, 'Customer is required', 400);
      if (!items?.length) return error(res, 'At least one item required', 400);

      const customer = await prisma.customer.findUnique({ where: { id: customerId } });
      if (!customer) return error(res, 'Customer not found', 404);

      const totals = calcInvoiceTotals(items, discountAmount, transportCharge, isInterState);
      const invoiceNumber = await getNextCode(prisma.invoice, 'invoiceNumber', 'INV');

      const invoice = await prisma.$transaction(async (tx) => {
        const inv = await tx.invoice.create({
          data: {
            invoiceNumber,
            invoiceType,
            customerId,
            orderId: orderId || null,
            status: 'DRAFT',
            isInterState,
            placeOfSupply,
            subtotal: totals.subtotal,
            cgstAmount: totals.cgstAmount,
            sgstAmount: totals.sgstAmount,
            igstAmount: totals.igstAmount,
            totalTax: totals.totalTax,
            discountAmount: totals.discountAmount,
            transportCharge: totals.transportCharge,
            roundOff: totals.roundOff,
            totalAmount: totals.totalAmount,
            balanceAmount: totals.totalAmount,
            dueDate: dueDate ? new Date(dueDate) : null,
            paymentTerms,
            bankDetails,
            notes,
            termsConditions,
            createdBy: req.user!.userId,
            items: {
              create: totals.items.map((item: any) => ({
                productId: item.productId,
                description: item.description,
                quantity: item.quantity,
                unit: item.unit || 'PCS',
                rate: item.rate,
                hsnCode: item.hsnCode,
                taxRate: item.taxRate || 18,
                cgst: item.cgst,
                sgst: item.sgst,
                igst: item.igst,
                discount: item.discount || 0,
                amount: item.amount,
                total: item.total,
              })),
            },
          },
          include: { items: true, customer: { select: { name: true } } },
        });

        // Update customer outstanding
        await tx.customer.update({
          where: { id: customerId },
          data: {
            outstandingBal: { increment: totals.totalAmount },
            totalPurchases: { increment: totals.totalAmount },
          },
        });

        // Ledger entry
        await tx.ledgerEntry.create({
          data: {
            customerId,
            date: new Date(),
            type: 'INVOICE',
            module: 'invoices',
            description: `Invoice ${invoiceNumber} created`,
            debit: totals.totalAmount,
            credit: 0,
            balance: Number(customer.outstandingBal) + totals.totalAmount,
            referenceId: inv.id,
            reference: invoiceNumber,
          },
        });

        return inv;
      });

      return created(res, invoice, 'Invoice created successfully');
    } catch (err) {
      console.error(err);
      return error(res, 'Failed to create invoice', 500);
    }
  }
);

// ─── PATCH /invoices/:id/status ───────────────────────────
router.patch('/:id/status', can('invoices:write'),
  auditLog('invoices', 'STATUS_CHANGE', 'Invoice'),
  async (req: AuthRequest, res: Response) => {
    try {
      const { status } = req.body;
      const validStatuses = ['DRAFT', 'SENT', 'CANCELLED'];
      if (!validStatuses.includes(status)) return error(res, 'Invalid status', 400);

      const invoice = await prisma.invoice.findUnique({
        where: { id: req.params.id, deletedAt: null },
      });
      if (!invoice) return error(res, 'Invoice not found', 404);

      if (invoice.status === 'PAID') return error(res, 'Cannot change status of paid invoice', 400);
      if (invoice.status === 'CANCELLED' && status !== 'DRAFT') {
        return error(res, 'Cannot reactivate cancelled invoice', 400);
      }

      const updated = await prisma.invoice.update({
        where: { id: req.params.id },
        data: { status },
      });

      if (status === 'CANCELLED') {
        await prisma.customer.update({
          where: { id: invoice.customerId },
          data: { outstandingBal: { decrement: Number(invoice.balanceAmount) } },
        });
      }

      return success(res, updated, 'Invoice status updated');
    } catch {
      return error(res, 'Failed to update status', 500);
    }
  }
);

// ─── POST /invoices/:id/payment ───────────────────────────
router.post('/:id/payment', can('invoices:write'),
  async (req: AuthRequest, res: Response) => {
    try {
      const invoice = await prisma.invoice.findUnique({
        where: { id: req.params.id, deletedAt: null },
        include: { customer: true },
      });
      if (!invoice) return error(res, 'Invoice not found', 404);
      if (invoice.status === 'PAID') return error(res, 'Invoice already paid', 400);
      if (invoice.status === 'CANCELLED') return error(res, 'Invoice is cancelled', 400);

      const { amount, paymentMode, reference, bankAccount, notes, paymentDate } = req.body;
      const payAmt = Number(amount);

      if (payAmt <= 0) return error(res, 'Amount must be positive', 400);
      if (payAmt > Number(invoice.balanceAmount)) {
        return error(res, 'Amount exceeds balance', 400);
      }

      const result = await prisma.$transaction(async (tx) => {
        const paymentNumber = await getNextCode(tx.payment as any, 'paymentNumber', 'PAY');

        const payment = await tx.payment.create({
          data: {
            paymentNumber,
            paymentType: 'RECEIVED',
            paymentMode,
            customerId: invoice.customerId,
            invoiceId: invoice.id,
            amount: payAmt,
            paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
            reference,
            bankAccount,
            notes,
            createdBy: req.user!.userId,
          },
        });

        const newPaid = Number(invoice.paidAmount) + payAmt;
        const newBalance = Number(invoice.totalAmount) - newPaid;
        const newStatus = newBalance <= 0 ? 'PAID' : 'PARTIALLY_PAID';

        await tx.invoice.update({
          where: { id: invoice.id },
          data: { paidAmount: newPaid, balanceAmount: newBalance, status: newStatus },
        });

        await tx.customer.update({
          where: { id: invoice.customerId },
          data: { outstandingBal: { decrement: payAmt } },
        });

        await tx.ledgerEntry.create({
          data: {
            customerId: invoice.customerId,
            date: new Date(),
            type: 'PAYMENT',
            module: 'payments',
            description: `Payment received for ${invoice.invoiceNumber}`,
            debit: 0,
            credit: payAmt,
            balance: Number(invoice.customer.outstandingBal) - payAmt,
            referenceId: payment.id,
            reference: paymentNumber,
          },
        });

        return payment;
      });

      return created(res, result, 'Payment recorded successfully');
    } catch (err) {
      console.error(err);
      return error(res, 'Failed to record payment', 500);
    }
  }
);

// ─── DELETE /invoices/:id ─────────────────────────────────
router.delete('/:id', can('invoices:write'),
  auditLog('invoices', 'DELETE', 'Invoice'),
  async (req: AuthRequest, res: Response) => {
    try {
      const invoice = await prisma.invoice.findUnique({
        where: { id: req.params.id, deletedAt: null },
      });
      if (!invoice) return error(res, 'Invoice not found', 404);
      if (invoice.status === 'PAID') return error(res, 'Cannot delete paid invoice', 400);

      await prisma.invoice.update({
        where: { id: req.params.id },
        data: { deletedAt: new Date() },
      });
      return success(res, null, 'Invoice deleted');
    } catch {
      return error(res, 'Failed to delete invoice', 500);
    }
  }
);

export default router;
