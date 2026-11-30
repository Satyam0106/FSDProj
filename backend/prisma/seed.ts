import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Clean existing data in reverse order of foreign keys
  await prisma.notification.deleteMany();
  await prisma.ledgerEntry.deleteMany();
  await prisma.paymentAttempt.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  console.log('🧹 Cleaned existing database tables');

  // Password hashes
  const salt = await bcrypt.genSalt(10);
  const customerPassword = await bcrypt.hash('Password123!', salt);
  const merchantPassword = await bcrypt.hash('Password123!', salt);
  const adminPassword = await bcrypt.hash('Admin123!', salt);

  // 1. Seed Users
  const customer = await prisma.user.create({
    data: {
      name: 'Rahul Sharma',
      email: 'rahul.sharma@payflowtest.dev',
      password_hash: customerPassword,
      role: Role.CUSTOMER,
    },
  });

  const merchant = await prisma.user.create({
    data: {
      name: 'Threadly Lifestyle Ltd',
      email: 'merchant@threadly.dev',
      password_hash: merchantPassword,
      role: Role.MERCHANT,
    },
  });

  const admin = await prisma.user.create({
    data: {
      name: 'PayFlow System Admin',
      email: 'admin@payflow.dev',
      password_hash: adminPassword,
      role: Role.ADMIN,
    },
  });

  console.log('👤 Created users: Customer, Merchant, Admin');

  // 2. Seed 8 Realistic Products with small-unit integer paise (e.g. 189900 = ₹1,899.00)
  const productsData = [
    {
      name: 'Heavyweight Oversized Hoodie',
      description: '420 GSM French terry organic cotton with architectural hood drape and dropped shoulders.',
      price: 189900, // ₹1,899.00
      currency: 'INR',
      category: 'Hoodies',
      image_url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDpdmiE7HC0J5wYFvYRCMI-U-42BVpOV4TyDBUGzNzdVtHdvHldzJHp3MKD4YAjVHFeunnKq8464c6NQpEp_N0nL3AKZqvFa_qN7i4X_L4bkPpy1JVaH7euw7ZxTxQmF7jr-529QWQrz_2PVD3ITg1tAELyjZNjdNizOwJ6qDZifWMrc5eLDHcHnulL6P3UrAMa1z7cfknsvvG74sxEmRKHLfY-CQ3hf--uyMtTrFb0oHKTrQ9cWdJH',
      stock: 45,
    },
    {
      name: 'Signature Essential Tee',
      description: '280 GSM luxury combed jersey cotton with reinforced ribbed collar in jet black.',
      price: 60000, // ₹600.00
      currency: 'INR',
      category: 'T-Shirts',
      image_url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCdlVIjA76dSnkhq8EW1Fn4g1AcLKMZRgVwRrubWigykgf6eZH0q6CL3pdTKjEwRj13ShnGY8xNPPACL-ccY_jdlfay-P09USt4fAxC2iM3keuzvqc0x5nOsiVzui_vXv-K1w2Rm8hILi14uGP-zwT1JS1mXvQpBCwRo3dio4iUg2ca3QLvqndoaJYUGr9JCdY2SRBEJs3IRHJNV8kRAgU0V_cCqYUY9ySe630_eKTIN59h2DHvQeOK',
      stock: 80,
    },
    {
      name: 'Minimalist Boxy Cut T-Shirt',
      description: 'Vintage washed heavy black cotton t-shirt with dropped shoulders and raw hem.',
      price: 99900, // ₹999.00
      currency: 'INR',
      category: 'T-Shirts',
      image_url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCHqsraPrteUH96x30SGYmksoI0QLr08oeJKKzyfNIUMYEqMMOA7nadzUeo_aOh7G6lzvyt71XjdsLp4Sz9W9WGRebWtarfqPm4YYpgkvqWBCiDk9zH1yPNOrp-_1uXbTAISAKMqWPthX0NlAQ2sCX9kgu01dfAAiS8erHitxSFtOJNteGD0mpe5lpoSW7EPJD7afXT-8mdiXWNQx2Ac4ezVh5KZNL9dViZYHW9VTljWc4iIYvjpbtu',
      stock: 60,
    },
    {
      name: 'Architectural Technical Jacket',
      description: 'Weather-resistant technical nylon shell with magnetic closure pockets and sealed seams.',
      price: 449900, // ₹4,499.00
      currency: 'INR',
      category: 'Jackets',
      image_url: 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=800&q=80',
      stock: 25,
    },
    {
      name: 'Tailored Wide-Leg Denim Jeans',
      description: '14oz rigid Japanese selvedge denim in washed charcoal with relaxed silhouette.',
      price: 299900, // ₹2,999.00
      currency: 'INR',
      category: 'Jeans',
      image_url: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=80',
      stock: 35,
    },
    {
      name: 'Desert Canvas Low-Top Sneakers',
      description: 'Handcrafted vulcanized rubber sole with raw organic canvas upper and cushioned insole.',
      price: 329900, // ₹3,299.00
      currency: 'INR',
      category: 'Shoes',
      image_url: 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=800&q=80',
      stock: 30,
    },
    {
      name: 'Structured Trench Overcoat',
      description: 'Double-breasted heavyweight wool-blend coat with horn buttons and tonal belt.',
      price: 599900, // ₹5,999.00
      currency: 'INR',
      category: 'Jackets',
      image_url: 'https://images.unsplash.com/photo-1539533018447-63fcce667823?auto=format&fit=crop&w=800&q=80',
      stock: 18,
    },
    {
      name: 'Relaxed Vintage Washed Cargo Pants',
      description: 'Garment-dyed military cotton twill with articulated knees and modular cargo pockets.',
      price: 249900, // ₹2,499.00
      currency: 'INR',
      category: 'Jeans',
      image_url: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80',
      stock: 40,
    },
  ];

  for (const prod of productsData) {
    const { stock, ...productFields } = prod;
    const createdProduct = await prisma.product.create({
      data: productFields,
    });

    await prisma.inventory.create({
      data: {
        product_id: createdProduct.id,
        available_quantity: stock,
        reserved_quantity: 0,
        sold_quantity: 0,
      },
    });
  }

  console.log(`📦 Seeded ${productsData.length} products with synchronized inventory.`);

  // Create an initial sample notification for the customer
  await prisma.notification.create({
    data: {
      user_id: customer.id,
      type: 'ORDER_CONFIRMED',
      message: 'Welcome to Threadly x PayFlow! Your developer sandbox is active.',
      status: 'UNREAD',
    },
  });

  console.log('✅ Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
