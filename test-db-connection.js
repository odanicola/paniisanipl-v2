const { PrismaClient } = require('./prisma/generated/client');

const prisma = new PrismaClient();

(async () => {
  try {
    // Test basic connection
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    console.log('✓ Database connection successful');
    console.log('  Result:', result);

    // Count users (should be 0 initially)
    const userCount = await prisma.user.count();
    console.log('✓ User count:', userCount);

    // Count payment types
    const ptCount = await prisma.paymentType.count();
    console.log('✓ PaymentType count:', ptCount);

    // Count transactions
    const txCount = await prisma.transaction.count();
    console.log('✓ Transaction count:', txCount);

    console.log('\n✓ All database queries successful');
  } catch (error) {
    console.error('✗ Database connection failed:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
})();
