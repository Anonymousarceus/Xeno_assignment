"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('?? Starting database seeding...');
    // Create a sample tenant
    const tenant = await prisma.tenant.create({
        data: {
            shopifyDomain: 'demo-store.myshopify.com',
            shopName: 'Demo Store',
            email: 'admin@demo-store.com',
            country: 'United States',
            currency: 'USD',
            timezone: 'America/New_York',
            planName: 'basic',
            isActive: true,
            webhooksSetup: false,
        },
    });
    console.log('? Created demo tenant:', tenant.id);
    // Create admin user
    const passwordHash = await bcryptjs_1.default.hash('admin123', 12);
    const adminUser = await prisma.user.create({
        data: {
            email: 'admin@xeno.com',
            passwordHash,
            firstName: 'Admin',
            lastName: 'User',
            role: 'ADMIN',
            tenantId: tenant.id,
            isActive: true,
        },
    });
    console.log('? Created admin user:', adminUser.email);
    // Create sample customers
    const customers = [
        {
            shopifyCustomerId: '1001',
            email: 'john.doe@example.com',
            firstName: 'John',
            lastName: 'Doe',
            phone: '+1-555-0001',
            totalSpent: 1250.0,
            ordersCount: 5,
            averageOrderValue: 250.0,
            acceptsMarketing: true,
            city: 'New York',
            province: 'NY',
            country: 'United States',
            zipCode: '10001',
            tags: 'vip,repeat-customer',
            tenantId: tenant.id,
        },
        {
            shopifyCustomerId: '1002',
            email: 'jane.smith@example.com',
            firstName: 'Jane',
            lastName: 'Smith',
            phone: '+1-555-0002',
            totalSpent: 890.0,
            ordersCount: 3,
            averageOrderValue: 296.67,
            acceptsMarketing: false,
            city: 'Los Angeles',
            province: 'CA',
            country: 'United States',
            zipCode: '90210',
            tags: 'new-customer',
            tenantId: tenant.id,
        },
        {
            shopifyCustomerId: '1003',
            email: 'bob.wilson@example.com',
            firstName: 'Bob',
            lastName: 'Wilson',
            phone: '+1-555-0003',
            totalSpent: 450.0,
            ordersCount: 2,
            averageOrderValue: 225.0,
            acceptsMarketing: true,
            city: 'Chicago',
            province: 'IL',
            country: 'United States',
            zipCode: '60601',
            tags: 'returning-customer',
            tenantId: tenant.id,
        },
    ];
    const createdCustomers = [];
    for (const customerData of customers) {
        const customer = await prisma.customer.create({
            data: customerData,
        });
        createdCustomers.push(customer);
    }
    console.log('? Created customers:', createdCustomers.length);
    // Create sample products
    const products = [
        {
            shopifyProductId: '2001',
            title: 'Premium T-Shirt',
            vendor: 'Acme Clothing',
            productType: 'Apparel',
            handle: 'premium-t-shirt',
            price: 29.99,
            compareAtPrice: 39.99,
            inventoryQuantity: 150,
            sku: 'TSHIRT-PREM-001',
            tags: 'clothing,t-shirt,premium',
            tenantId: tenant.id,
        },
        {
            shopifyProductId: '2002',
            title: 'Wireless Headphones',
            vendor: 'Tech Pro',
            productType: 'Electronics',
            handle: 'wireless-headphones',
            price: 199.99,
            compareAtPrice: 249.99,
            inventoryQuantity: 75,
            sku: 'HEADPHONE-WIRELESS-001',
            tags: 'electronics,audio,wireless',
            tenantId: tenant.id,
        },
        {
            shopifyProductId: '2003',
            title: 'Coffee Mug Set',
            vendor: 'Kitchen Essentials',
            productType: 'Home & Garden',
            handle: 'coffee-mug-set',
            price: 24.99,
            inventoryQuantity: 200,
            sku: 'MUG-SET-001',
            tags: 'kitchen,coffee,mug,set',
            tenantId: tenant.id,
        },
    ];
    const createdProducts = [];
    for (const productData of products) {
        const product = await prisma.product.create({
            data: productData,
        });
        createdProducts.push(product);
    }
    console.log('? Created products:', createdProducts.length);
    // Create sample orders
    const now = new Date();
    const orders = [
        {
            shopifyOrderId: '3001',
            orderNumber: '#1001',
            email: 'john.doe@example.com',
            totalPrice: 259.97,
            subtotalPrice: 259.97,
            totalTax: 20.8,
            currency: 'USD',
            financialStatus: 'PAID',
            fulfillmentStatus: 'FULFILLED',
            gateway: 'stripe',
            customerId: createdCustomers[0].id,
            tenantId: tenant.id,
            processedAt: new Date(now.getTime() - 86400000 * 7), // 7 days ago
        },
        {
            shopifyOrderId: '3002',
            orderNumber: '#1002',
            email: 'jane.smith@example.com',
            totalPrice: 199.99,
            subtotalPrice: 199.99,
            totalTax: 16.0,
            currency: 'USD',
            financialStatus: 'PAID',
            fulfillmentStatus: 'PARTIAL',
            gateway: 'paypal',
            customerId: createdCustomers[1].id,
            tenantId: tenant.id,
            processedAt: new Date(now.getTime() - 86400000 * 3), // 3 days ago
        },
        {
            shopifyOrderId: '3003',
            orderNumber: '#1003',
            email: 'bob.wilson@example.com',
            totalPrice: 24.99,
            subtotalPrice: 24.99,
            totalTax: 2.0,
            currency: 'USD',
            financialStatus: 'PAID',
            fulfillmentStatus: 'UNFULFILLED',
            gateway: 'stripe',
            customerId: createdCustomers[2].id,
            tenantId: tenant.id,
            processedAt: new Date(now.getTime() - 86400000 * 1), // 1 day ago
        },
    ];
    const createdOrders = [];
    for (const orderData of orders) {
        const order = await prisma.order.create({
            data: orderData,
        });
        createdOrders.push(order);
    }
    console.log('? Created orders:', createdOrders.length);
    // Create order items
    const orderItems = [
        // Order 1 items
        {
            shopifyLineItemId: '4001',
            title: 'Premium T-Shirt',
            quantity: 2,
            price: 29.99,
            sku: 'TSHIRT-PREM-001',
            vendor: 'Acme Clothing',
            orderId: createdOrders[0].id,
            productId: createdProducts[0].id,
        },
        {
            shopifyLineItemId: '4002',
            title: 'Wireless Headphones',
            quantity: 1,
            price: 199.99,
            sku: 'HEADPHONE-WIRELESS-001',
            vendor: 'Tech Pro',
            orderId: createdOrders[0].id,
            productId: createdProducts[1].id,
        },
        // Order 2 items
        {
            shopifyLineItemId: '4003',
            title: 'Wireless Headphones',
            quantity: 1,
            price: 199.99,
            sku: 'HEADPHONE-WIRELESS-001',
            vendor: 'Tech Pro',
            orderId: createdOrders[1].id,
            productId: createdProducts[1].id,
        },
        // Order 3 items
        {
            shopifyLineItemId: '4004',
            title: 'Coffee Mug Set',
            quantity: 1,
            price: 24.99,
            sku: 'MUG-SET-001',
            vendor: 'Kitchen Essentials',
            orderId: createdOrders[2].id,
            productId: createdProducts[2].id,
        },
    ];
    const createdOrderItems = [];
    for (const itemData of orderItems) {
        const item = await prisma.orderItem.create({
            data: itemData,
        });
        createdOrderItems.push(item);
    }
    console.log('? Created order items:', createdOrderItems.length);
    // Create sync logs
    const syncLogs = [
        {
            syncType: 'FULL_SYNC',
            status: 'COMPLETED',
            totalRecords: 8,
            recordsSynced: 8,
            recordsFailed: 0,
            tenantId: tenant.id,
            completedAt: new Date(now.getTime() - 86400000 * 7),
        },
        {
            syncType: 'CUSTOMERS',
            status: 'COMPLETED',
            totalRecords: 3,
            recordsSynced: 3,
            recordsFailed: 0,
            tenantId: tenant.id,
            completedAt: new Date(now.getTime() - 86400000 * 1),
        },
    ];
    for (const logData of syncLogs) {
        await prisma.syncLog.create({
            data: logData,
        });
    }
    console.log('? Created sync logs:', syncLogs.length);
    console.log('?? Database seeding completed successfully!');
    console.log('\nDemo credentials:');
    console.log('Email: admin@xeno.com');
    console.log('Password: admin123');
    console.log('Tenant: Demo Store (demo-store.myshopify.com)');
}
main()
    .catch((e) => {
    console.error('? Error during seeding:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map