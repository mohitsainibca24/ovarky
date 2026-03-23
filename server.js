const express = require('express');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'mohit';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '2424mohit';

// Middleware
app.use(cors());
app.use(express.json()); // To parse JSON bodies
app.use(express.urlencoded({ extended: true }));

// Serve the static frontend files (Home Page)
app.use(express.static(__dirname));

// State for Mock Database
let orders = [];
let totalCustomers = 0;

const randomProductImages = [
    '/p_images/lithium-battery-1.svg',
    '/p_images/lithium-battery-2.svg',
    '/p_images/lithium-battery-3.svg',
    '/p_images/lithium-battery-4.svg',
    '/p_images/lithium-battery-5.svg',
    '/p_images/lithium-battery-6.svg',
    '/p_images/lithium-battery-7.svg',
    '/p_images/lithium-battery-8.svg',
    '/p_images/lithium-battery-9.svg',
    '/p_images/lithium-battery-10.svg'
];

const shortDescriptionTemplates = [
    'Fast charging and long backup for everyday power cuts.',
    'Stable performance with low maintenance and durable build.',
    'Trusted energy solution for home and shop backup needs.',
    'Efficient power storage with reliable safety and output.',
    'Designed for steady backup and longer battery life.'
];

function getRandomProductImage() {
    const index = Math.floor(Math.random() * randomProductImages.length);
    return randomProductImages[index];
}

function getRandomShortDescription() {
    const index = Math.floor(Math.random() * shortDescriptionTemplates.length);
    return shortDescriptionTemplates[index];
}

function isInverterBatteryCategory(category) {
    return typeof category === 'string' && category.toLowerCase().includes('inverter battery');
}

function isExternalPlaceholder(img) {
    return typeof img === 'string' && img.includes('via.placeholder.com');
}

function normalizeProductImage(img, imgName) {
    if (typeof imgName === 'string' && imgName.trim()) {
        const cleaned = imgName.trim().replace(/^\/+/, '');
        if (cleaned.startsWith('p_images/')) {
            return `/${cleaned}`;
        }
        return `/p_images/${cleaned}`;
    }

    if (typeof img === 'string' && img.trim()) {
        return img.trim();
    }

    return '';
}

let products = [
    { id: 1, name: 'Ovarky Pro 150Ah', category: 'Inverter Battery', price: 12499, stock: 45, img: 'https://via.placeholder.com/300x200/0A192F/00FF66?text=Pro+150Ah' },
    { id: 2, name: 'Ovarky Eco Solar 200Ah', category: 'Solar Battery', price: 16999, stock: 20, img: 'https://via.placeholder.com/300x200/0A192F/00FF66?text=Eco+Solar+200Ah' },
    { id: 3, name: 'Ovarky Lite 100Ah', category: 'Lithium-Ion', price: 28500, stock: 8, img: 'https://via.placeholder.com/300x200/0A192F/00FF66?text=Lite+100Ah' },
    { id: 4, name: 'Ovarky Max 220Ah', category: 'Tubular Battery', price: 18500, stock: 15, img: 'https://via.placeholder.com/300x200/0A192F/00FF66?text=Max+220Ah' },
    { id: 5, name: 'Ovarky Solar Plus 150Ah', category: 'Solar Battery', price: 14200, stock: 30, img: 'https://via.placeholder.com/300x200/0A192F/00FF66?text=Solar+Plus+150Ah' },
    { id: 6, name: 'Ovarky PowerHome 80Ah', category: 'Inverter Battery', price: 8900, stock: 50, img: 'https://via.placeholder.com/300x200/0A192F/00FF66?text=PowerHome+80Ah' },
    { id: 7, name: 'Ovarky Ultra Li-ion 150Ah', category: 'Lithium-Ion', price: 34000, stock: 5, img: 'https://via.placeholder.com/300x200/0A192F/00FF66?text=Ultra+Li-ion+150Ah' },
    { id: 8, name: 'Ovarky Essential 120Ah', category: 'Inverter Battery', price: 10500, stock: 25, img: 'https://via.placeholder.com/300x200/0A192F/00FF66?text=Essential+120Ah' },
    { id: 9, name: 'Ovarky HeavyDuty 250Ah', category: 'Tubular Battery', price: 21000, stock: 12, img: 'https://via.placeholder.com/300x200/0A192F/00FF66?text=HeavyDuty+250Ah' },
    { id: 10, name: 'Ovarky Smart Inverter 900VA', category: 'Inverter Machine', price: 6500, stock: 40, img: 'https://via.placeholder.com/300x200/0A192F/00FF66?text=Smart+Inverter+900VA' }
];

// Ensure products show local image assets instead of external placeholders.
const shuffledProductImages = [...randomProductImages].sort(() => Math.random() - 0.5);
products = products.map((product) => {
    if (!product.img || isExternalPlaceholder(product.img) || isInverterBatteryCategory(product.category)) {
        const fallbackImage = shuffledProductImages[(product.id - 1) % shuffledProductImages.length];
        return { ...product, img: fallbackImage, description: product.description || getRandomShortDescription() };
    }
    return { ...product, description: product.description || getRandomShortDescription() };
});

let pages = {
    about: {
        title: "About Us",
        content: "<h2>Welcome to Ovarky</h2><p>We are a leading brand in inverter batteries, delivering reliable power solutions to homes and businesses globally.</p>"
    },
    blog: {
        title: "Our Blog",
        content: "<h2>Power Tips & Energy Insights</h2><p>Explore practical guides on battery maintenance, backup planning, and smart power usage for homes and businesses.</p><h3>Latest Topics</h3><p>1. How to increase inverter battery life.<br>2. Choosing the right backup capacity.<br>3. Solar + inverter setup basics for Indian homes.</p>"
    },
    faq: {
        title: "Frequently Asked Questions",
        content: "<h3>How long is the warranty?</h3><p>Ovarky batteries come with a standard 5-year warranty.</p><h3>Do you offer installation?</h3><p>Yes, our certified technicians provide hassle-free installation services.</p>"
    },
    contact: {
        title: "Contact Us",
        content: "<p><strong>Email:</strong> support@ovarky.com</p><p><strong>Phone:</strong> +91 98765 43210</p><p><strong>Address:</strong> Ovarky Energy Solutions, Power Hub, Phase 1, India.</p>"
    }
};

// Admin Login Route
app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    
    // Check credentials
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        res.json({ success: true, message: 'Login successful' });
    } else {
        res.status(401).json({ success: false, message: 'Invalid username or password' });
    }
});

// Live API Route for Admin Dashboard Stats
app.get('/api/admin/stats', (req, res) => {
    const lowStockAlerts = products.filter(p => p.stock < 10).length;
    let totalSales = orders.reduce((sum, order) => sum + order.total, 0);
    
    res.json({
        totalSales: '₹' + totalSales.toLocaleString('en-IN'),
        activeOrders: orders.length,
        totalCustomers: totalCustomers,
        lowStockAlerts: lowStockAlerts
    });
});

// Live API Route for Orders Info
app.get('/api/admin/orders', (req, res) => {
    res.json(orders);
});

// Admin API Update Order Status
app.put('/api/admin/orders/:id/status', (req, res) => {
    const orderId = req.params.id;
    const { status } = req.body;

    const allowedStatuses = ['Processing', 'Shipped', 'Delivered'];
    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const order = orders.find(o => o.id === orderId);
    if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found' });
    }

    order.status = status;
    res.json({ success: true, order });
});

// Admin API Delete Order
app.delete('/api/admin/orders/:id', (req, res) => {
    const orderId = req.params.id;
    const index = orders.findIndex(o => o.id === orderId);

    if (index === -1) {
        return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const deletedOrder = orders.splice(index, 1)[0];
    res.json({ success: true, order: deletedOrder });
});

// Live API Route for Products
app.get('/api/products', (req, res) => {
    res.json(products);
});

// Admin API Add Product Route
app.post('/api/products', (req, res) => {
    const { name, price, stock, category, img, imgName, description } = req.body;

    if (!name || !category || price === undefined || stock === undefined) {
        return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const nextId = products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;
    const resolvedImage = normalizeProductImage(img, imgName) || getRandomProductImage();
    const resolvedDescription = typeof description === 'string' && description.trim()
        ? description.trim()
        : getRandomShortDescription();

    const newProduct = {
        id: nextId,
        name,
        category,
        price: Number(price),
        stock: Number(stock),
        img: resolvedImage,
        description: resolvedDescription
    };

    products.push(newProduct);
    res.status(201).json({ success: true, product: newProduct });
});

// Admin API Edit Product Route
app.put('/api/products/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const { name, price, stock, category, description, img, imgName } = req.body;
    
    let product = products.find(p => p.id === id);
    if (product) {
        if (name !== undefined) product.name = name;
        if (price !== undefined) product.price = Number(price);
        if (stock !== undefined) product.stock = Number(stock);
        if (category !== undefined) product.category = category;
        if (description !== undefined) {
            product.description = typeof description === 'string' && description.trim()
                ? description.trim()
                : getRandomShortDescription();
        }
        if (img !== undefined || imgName !== undefined) {
            const resolvedImage = normalizeProductImage(img, imgName);
            if (resolvedImage) product.img = resolvedImage;
        }
        res.json({ success: true, product });
    } else {
        res.status(404).json({ success: false, message: 'Product not found' });
    }
});

// Admin API Pages Routes
app.get('/api/pages', (req, res) => {
    res.json(pages);
});

app.get('/api/pages/:id', (req, res) => {
    const pageId = req.params.id;
    if (pages[pageId]) {
        res.json({ success: true, page: pages[pageId] });
    } else {
        res.status(404).json({ success: false, message: 'Page not found' });
    }
});

app.put('/api/pages/:id', (req, res) => {
    const pageId = req.params.id;
    const { title, content } = req.body;
    if (pages[pageId]) {
        if (title !== undefined) pages[pageId].title = title;
        if (content !== undefined) pages[pageId].content = content;
        res.json({ success: true, page: pages[pageId] });
    } else {
        res.status(404).json({ success: false, message: 'Page not found' });
    }
});

// Process Checkout & Update Inventory Route
app.post('/api/checkout', (req, res) => {
    const { items, total, customerName, phone, address, paymentMethod } = req.body;
    
    // Deduct stock for each item ordered
    items.forEach(orderedItem => {
        let product = products.find(p => p.name === orderedItem.name);
        if (product && product.stock > 0) {
            product.stock -= 1;
        }
    });

    // Generate Order ID
    const orderId = 'ORD' + Math.floor(Math.random() * 1000000);
    
    // Save to orders array
    orders.push({
        id: orderId,
        date: new Date().toISOString(),
        items: items,
        total: total,
        status: 'Processing',
        customerName: customerName || 'N/A',
        phone: phone || 'N/A',
        address: address || 'N/A',
        paymentMethod: paymentMethod || 'N/A'
    });

    // Assume each checkout is a new customer for mock
    totalCustomers += 1;

    res.json({ success: true, orderId });
});

// Serve the Admin Panel
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin', 'index.html'));
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running at: http://localhost:${PORT}`);
    console.log(`Admin Panel is located at: http://localhost:${PORT}/admin`);
});
