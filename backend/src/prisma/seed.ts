import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Owner user
  const hashed = await bcrypt.hash('Admin@123', 12);
  const owner = await prisma.user.upsert({
    where: { email: 'owner@erp.com' },
    update: {},
    create: {
      email: 'owner@erp.com',
      password: hashed,
      name: 'Business Owner',
      role: 'OWNER',
      isActive: true,
    },
  });

  // Additional users
  await prisma.user.upsert({
    where: { email: 'accountant@erp.com' },
    update: {},
    create: { email: 'accountant@erp.com', password: await bcrypt.hash('Staff@123', 12), name: 'Accountant', role: 'ACCOUNTANT' },
  });
  await prisma.user.upsert({
    where: { email: 'sales@erp.com' },
    update: {},
    create: { email: 'sales@erp.com', password: await bcrypt.hash('Staff@123', 12), name: 'Sales Manager', role: 'SALES_MANAGER' },
  });

  console.log('✅ Users created');

  // Company settings
  const settings = [
    { key: 'company_name', value: 'PP Bags India Pvt. Ltd.', category: 'company' },
    { key: 'company_address', value: '123 Industrial Area, Phase 1', category: 'company' },
    { key: 'company_city', value: 'Ludhiana', category: 'company' },
    { key: 'company_state', value: 'Punjab', category: 'company' },
    { key: 'company_pincode', value: '141001', category: 'company' },
    { key: 'company_phone', value: '+91-98765-43210', category: 'company' },
    { key: 'company_email', value: 'info@ppbagsindia.com', category: 'company' },
    { key: 'company_gst', value: '03ABCDE1234F1Z5', category: 'company' },
    { key: 'company_pan', value: 'ABCDE1234F', category: 'company' },
    { key: 'company_bank_name', value: 'State Bank of India', category: 'banking' },
    { key: 'company_bank_account', value: '1234567890', category: 'banking' },
    { key: 'company_bank_ifsc', value: 'SBIN0001234', category: 'banking' },
    { key: 'company_bank_branch', value: 'Industrial Area Branch', category: 'banking' },
    { key: 'invoice_prefix', value: 'INV', category: 'billing' },
    { key: 'quotation_prefix', value: 'QUO', category: 'billing' },
    { key: 'order_prefix', value: 'ORD', category: 'billing' },
    { key: 'default_tax_rate', value: '18', category: 'billing' },
    { key: 'default_payment_terms', value: '30 days net', category: 'billing' },
    { key: 'invoice_footer', value: 'Thank you for your business!', category: 'billing' },
    { key: 'invoice_terms', value: '1. Goods once sold will not be taken back.\n2. Interest @ 24% p.a. will be charged on delayed payments.\n3. Subject to local jurisdiction.', category: 'billing' },
    { key: 'currency', value: 'INR', category: 'general' },
    { key: 'currency_symbol', value: '₹', category: 'general' },
    { key: 'date_format', value: 'DD/MM/YYYY', category: 'general' },
    { key: 'financial_year_start', value: '04', category: 'general' },
  ];

  for (const s of settings) {
    await prisma.companySetting.upsert({ where: { key: s.key }, update: {}, create: s });
  }
  console.log('✅ Company settings created');

  // Chart of accounts
  const accounts = [
    { accountCode: 'A001', name: 'Cash in Hand', type: 'ASSET', subType: 'CURRENT' },
    { accountCode: 'A002', name: 'Bank Account - SBI', type: 'ASSET', subType: 'CURRENT' },
    { accountCode: 'A003', name: 'Accounts Receivable', type: 'ASSET', subType: 'CURRENT' },
    { accountCode: 'A004', name: 'Inventory - Raw Materials', type: 'ASSET', subType: 'CURRENT' },
    { accountCode: 'A005', name: 'Inventory - Finished Goods', type: 'ASSET', subType: 'CURRENT' },
    { accountCode: 'A006', name: 'Plant & Machinery', type: 'ASSET', subType: 'FIXED' },
    { accountCode: 'L001', name: 'Accounts Payable', type: 'LIABILITY', subType: 'CURRENT' },
    { accountCode: 'L002', name: 'GST Payable - CGST', type: 'LIABILITY', subType: 'CURRENT' },
    { accountCode: 'L003', name: 'GST Payable - SGST', type: 'LIABILITY', subType: 'CURRENT' },
    { accountCode: 'L004', name: 'GST Payable - IGST', type: 'LIABILITY', subType: 'CURRENT' },
    { accountCode: 'L005', name: 'Short-term Loans', type: 'LIABILITY', subType: 'CURRENT' },
    { accountCode: 'E001', name: 'Owner Equity', type: 'EQUITY' },
    { accountCode: 'R001', name: 'Sales Revenue', type: 'REVENUE' },
    { accountCode: 'R002', name: 'Other Income', type: 'REVENUE' },
    { accountCode: 'X001', name: 'Raw Material Purchase', type: 'EXPENSE' },
    { accountCode: 'X002', name: 'Salary & Wages', type: 'EXPENSE' },
    { accountCode: 'X003', name: 'Transport Charges', type: 'EXPENSE' },
    { accountCode: 'X004', name: 'Electricity & Utilities', type: 'EXPENSE' },
    { accountCode: 'X005', name: 'Rent & Office', type: 'EXPENSE' },
    { accountCode: 'X006', name: 'Repair & Maintenance', type: 'EXPENSE' },
    { accountCode: 'X007', name: 'Marketing & Sales', type: 'EXPENSE' },
    { accountCode: 'X008', name: 'Miscellaneous Expenses', type: 'EXPENSE' },
  ];

  for (const acc of accounts) {
    await prisma.account.upsert({
      where: { accountCode: acc.accountCode },
      update: {},
      create: { ...acc, isSystem: true } as any,
    });
  }
  console.log('✅ Chart of accounts created');

  // Sample products
  const products = [
    { productCode: 'PROD00001', name: 'PP Woven Rice Bag 50kg', bagType: 'RICE_BAG', size: '26x44 inches', gsm: 80, sellingRate: 18.50, purchaseRate: 14.00, taxRate: 12, hsnCode: '6305', currentStock: 5000, minStock: 500 },
    { productCode: 'PROD00002', name: 'PP Woven Fertilizer Bag 50kg', bagType: 'FERTILIZER_BAG', size: '24x40 inches', gsm: 90, sellingRate: 22.00, purchaseRate: 17.50, taxRate: 18, hsnCode: '6305', currentStock: 3000, minStock: 300 },
    { productCode: 'PROD00003', name: 'BOPP Laminated Feed Bag 30kg', bagType: 'FEED_BAG', size: '20x36 inches', gsm: 100, sellingRate: 28.50, purchaseRate: 23.00, taxRate: 18, hsnCode: '6305', currentStock: 2000, minStock: 200 },
    { productCode: 'PROD00004', name: 'HDPE Cement Bag 50kg', bagType: 'CEMENT_BAG', size: '22x42 inches', gsm: 85, sellingRate: 15.00, purchaseRate: 11.50, taxRate: 18, hsnCode: '6305', currentStock: 8000, minStock: 1000 },
    { productCode: 'PROD00005', name: 'PP Wall Putty Bag 40kg', bagType: 'WALL_PUTTY_BAG', size: '20x38 inches', gsm: 75, colorCount: 4, sellingRate: 32.00, purchaseRate: 26.00, taxRate: 18, hsnCode: '6305', currentStock: 1500, minStock: 200 },
  ];

  for (const p of products) {
    await prisma.product.upsert({ where: { productCode: p.productCode }, update: {}, create: p as any });
  }
  console.log('✅ Sample products created');

  // Sample customers
  const customers = [
    { customerCode: 'CUST00001', name: 'Ramesh Kumar', companyName: 'Ramesh Rice Mills', phone: '9876543210', city: 'Amritsar', state: 'Punjab', gstNumber: '03ABCDE1234F1Z5', creditLimit: 500000 },
    { customerCode: 'CUST00002', name: 'Suresh Agarwal', companyName: 'Agarwal Fertilizers', phone: '9765432109', city: 'Ludhiana', state: 'Punjab', gstNumber: '03FGHIJ5678K2Y6', creditLimit: 300000 },
    { customerCode: 'CUST00003', name: 'Mahesh Traders', companyName: 'Mahesh Trading Co.', phone: '9654321098', city: 'Chandigarh', state: 'Punjab', gstNumber: '04KLMNO9012L3X7', creditLimit: 750000 },
  ];

  for (const c of customers) {
    await prisma.customer.upsert({ where: { customerCode: c.customerCode }, update: {}, create: c as any });
  }
  console.log('✅ Sample customers created');

  console.log('\n🎉 Seed complete!\n');
  console.log('📧 Login credentials:');
  console.log('   Owner:       owner@erp.com / Admin@123');
  console.log('   Accountant:  accountant@erp.com / Staff@123');
  console.log('   Sales:       sales@erp.com / Staff@123\n');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
