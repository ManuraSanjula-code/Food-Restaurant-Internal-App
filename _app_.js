/*
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const path = require('path');
const bodyParser = require('body-parser');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

mongoose.connect('mongodb://localhost:27017/restaurant_orders', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  price: { type: Number, required: true, min: 0 },
  category: {
    type: String,
    required: true,
    enum: ['main', 'drinks', 'desserts', 'sides', 'appetizers', 'combos']
  },
  available: { type: Boolean, default: true },
  imageUrl: { type: String, trim: true },
  preparationTime: { type: Number, default: 10 }, // minutes
  ingredients: [String],
  allergens: [String],
  calories: Number,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, trim: true },
  email: { type: String, trim: true },
  totalOrders: { type: Number, default: 0 },
  monthlyOrders: { type: Number, default: 0 },
  dailyOrders: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  complaints: [{
    complaint: String,
    date: { type: Date, default: Date.now },
    orderId: String,
    resolved: { type: Boolean, default: false }
  }],
  preferences: {
    favoriteItems: [String],
    dietaryRestrictions: [String],
    spiceLevel: { type: String, enum: ['mild', 'medium', 'hot', 'extra_hot'] }
  },
  lastOrderDate: Date,
  isFrequent: { type: Boolean, default: false },
  loyaltyPoints: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  customerName: { type: String, required: true, trim: true },
  customerPhone: { type: String, trim: true },
  customerEmail: { type: String, trim: true },
  items: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: String,
    category: String,
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    totalPrice: Number,
    customizations: [String],
    notes: String
  }],
  totalAmount: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  finalAmount: Number,
  status: {
    type: String,
    enum: ['pending', 'preparing', 'ready', 'completed', 'cancelled'],
    default: 'pending'
  },
  priority: {
    type: String,
    enum: ['normal', 'immediate', 'scheduled'],
    default: 'normal'
  },
  scheduledTime: Date,
  isFrequentCustomer: { type: Boolean, default: false },
  orderTime: { type: Date, default: Date.now },
  prepStartTime: Date,
  completedTime: Date,
  estimatedPrepTime: { type: Number, default: 15 }, // minutes
  actualPrepTime: Number,
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'digital', 'loyalty_points'],
    default: 'cash'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'refunded'],
    default: 'pending'
  },
  orderType: {
    type: String,
    enum: ['dine_in', 'takeaway', 'delivery'],
    default: 'takeaway'
  },
  tableNumber: Number,
  complaints: [{
    complaint: String,
    date: { type: Date, default: Date.now },
    resolved: { type: Boolean, default: false },
    resolution: String
  }],
  notes: [{
    note: String,
    addedBy: String,
    addedAt: { type: Date, default: Date.now }
  }],
  editHistory: [{
    editedBy: String,
    editTime: { type: Date, default: Date.now },
    changes: String,
    previousData: Object
  }],
  assignedTo: String,
  qualityRating: { type: Number, min: 1, max: 5 }
});

const monitorSchema = new mongoose.Schema({
  monitorId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  location: String,
  isActive: { type: Boolean, default: true },
  lastHeartbeat: { type: Date, default: Date.now },
  displaySettings: {
    theme: { type: String, default: 'default' },
    showCustomerNames: { type: Boolean, default: true },
    showItemDetails: { type: Boolean, default: false },
    refreshInterval: { type: Number, default: 10000 }
  },
  createdAt: { type: Date, default: Date.now }
});

const Product = mongoose.model('Product', productSchema);
const Customer = mongoose.model('Customer', customerSchema);
const Order = mongoose.model('Order', orderSchema);
const Monitor = mongoose.model('Monitor', monitorSchema);

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

function generateOrderId() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function calculateEstimatedTime(items) {
  const baseTime = 5; // Base preparation time
  const itemTime = items.reduce((total, item) => {
    return total + (item.preparationTime || 10) * item.quantity;
  }, 0);
  return Math.max(baseTime + itemTime, 10); // Minimum 10 minutes
}

async function checkFrequentCustomer(phone, name) {
  if (!phone) return false;

  const customer = await Customer.findOne({
    $or: [{ phone }, { name: name.trim() }]
  });

  if (!customer) return false;

  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));

  const monthlyOrders = await Order.countDocuments({
    customerPhone: phone,
    orderTime: { $gte: thirtyDaysAgo }
  });

  const dailyOrders = await Order.countDocuments({
    customerPhone: phone,
    orderTime: {
      $gte: new Date(today.getFullYear(), today.getMonth(), today.getDate())
    }
  });

  return monthlyOrders >= 15 || dailyOrders >= 3;
}

app.get('/', async (req, res) => {
  const activeMonitors = await Monitor.find({ isActive: true }).sort({ monitorId: 1 });
  res.render('index', {
    title: 'Restaurant Ordering System',
    monitors: activeMonitors
  });
});

app.get('/front-desk', async (req, res) => {
  const products = await Product.find({ available: true }).sort({ category: 1, name: 1 });
  res.render('front-desk', {
    title: 'Front Desk - Order Management',
    products: products
  });
});

app.get('/kitchen', (req, res) => {
  res.render('kitchen', { title: 'Kitchen Display System' });
});

app.get('/products', async (req, res) => {
  const products = await Product.find().sort({ category: 1, name: 1 });
  res.render('products', {
    title: 'Product Management',
    products: products
  });
});

app.get('/monitor/:id', async (req, res) => {
  const monitorId = req.params.id;

  await Monitor.findOneAndUpdate(
      { monitorId },
      {
        monitorId,
        name: `Customer Monitor ${monitorId}`,
        lastHeartbeat: new Date(),
        isActive: true
      },
      { upsert: true, new: true }
  );

  res.render('customer-monitor', {
    title: `Customer Monitor ${monitorId}`,
    monitorId: monitorId
  });
});

app.get('/monitors', async (req, res) => {
  const monitors = await Monitor.find().sort({ monitorId: 1 });
  res.render('monitors', {
    title: 'Monitor Management',
    monitors: monitors
  });
});


app.get('/api/products', async (req, res) => {
  try {
    const { category, available } = req.query;
    let filter = {};

    if (category) filter.category = category;
    if (available !== undefined) filter.available = available === 'true';

    const products = await Product.find(filter).sort({ category: 1, name: 1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const product = new Product(req.body);
    product.updatedAt = new Date();
    await product.save();

    io.emit('productUpdate', { type: 'created', product });
    res.json({ success: true, product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
        req.params.id,
        { ...req.body, updatedAt: new Date() },
        { new: true }
    );

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    io.emit('productUpdate', { type: 'updated', product });
    res.json({ success: true, product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    io.emit('productUpdate', { type: 'deleted', productId: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/orders', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const totalOrders = await Order.countDocuments({
      status: { $in: ['pending', 'preparing', 'ready'] }
    });

    // Get orders sorted by newest first (most recent orderTime)
    const orders = await Order.find({
      status: { $in: ['pending', 'preparing', 'ready'] }
    })
        .populate('items.productId', 'name category preparationTime')
        .sort({
          // Priority: immediate orders first, then by newest orderTime
          priority: -1,
          orderTime: -1  // Changed from 1 to -1 for newest first
        })
        .skip(skip)
        .limit(limit);

    const totalPages = Math.ceil(totalOrders / limit);

    res.json({
      orders,
      pagination: {
        currentPage: page,
        totalPages,
        totalOrders,
        limit,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/orders/latest', async (req, res) => {
  try {
    const since = req.query.since ? new Date(req.query.since) : new Date(Date.now() - 5 * 60 * 1000); // Last 5 minutes

    const latestOrders = await Order.find({
      status: { $in: ['pending', 'preparing', 'ready'] },
      orderTime: { $gte: since }
    })
        .populate('items.productId', 'name category preparationTime')
        .sort({ orderTime: -1 });

    res.json(latestOrders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/orders', async (req, res) => {
  try {
    const { customerName, customerPhone, customerEmail, items, priority, orderType, tableNumber, paymentMethod } = req.body;

    const orderId = generateOrderId();

    let totalAmount = 0;
    const orderItems = [];

    for (let item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(400).json({ error: `Product not found: ${item.productId}` });
      }

      const itemTotal = product.price * item.quantity;
      totalAmount += itemTotal;

      orderItems.push({
        productId: product._id,
        name: product.name,
        category: product.category,
        quantity: item.quantity,
        unitPrice: product.price,
        totalPrice: itemTotal,
        customizations: item.customizations || [],
        notes: item.notes || ''
      });
    }

    const tax = totalAmount * 0.1;
    const finalAmount = totalAmount + tax;

    const isFrequent = await checkFrequentCustomer(customerPhone, customerName);

    const estimatedPrepTime = calculateEstimatedTime(orderItems);

    const order = new Order({
      orderId,
      customerName: customerName.trim(),
      customerPhone: customerPhone?.trim(),
      customerEmail: customerEmail?.trim(),
      items: orderItems,
      totalAmount,
      tax,
      finalAmount,
      priority: priority || 'normal',
      orderType: orderType || 'takeaway',
      tableNumber,
      paymentMethod: paymentMethod || 'cash',
      isFrequentCustomer: isFrequent,
      estimatedPrepTime
    });

    await order.save();

    if (customerPhone) {
      await Customer.findOneAndUpdate(
          { phone: customerPhone.trim() },
          {
            $inc: {
              totalOrders: 1,
              monthlyOrders: 1,
              dailyOrders: 1,
              totalSpent: finalAmount
            },
            $set: {
              name: customerName.trim(),
              email: customerEmail?.trim(),
              lastOrderDate: new Date(),
              isFrequent
            }
          },
          { upsert: true, new: true }
      );
    }

    // Populate the order before emitting
    const populatedOrder = await Order.findOne({ orderId })
        .populate('items.productId', 'name category preparationTime');

    io.emit('newOrder', populatedOrder);
    io.emit('orderUpdate', { orderId, status: 'pending', order: populatedOrder, type: 'new' });

    res.json({
      success: true,
      orderId,
      order: populatedOrder,
      message: `Order ${orderId} created successfully`,
      estimatedTime: estimatedPrepTime
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/orders/:orderId/status', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, completedBy } = req.body;

    const updateData = { status };

    if (status === 'preparing' && !await Order.findOne({ orderId, prepStartTime: { $exists: true } })) {
      updateData.prepStartTime = new Date();
    }

    if (status === 'completed' || status === 'ready') {
      const order = await Order.findOne({ orderId });
      if (order && order.prepStartTime) {
        updateData.actualPrepTime = Math.round((new Date() - order.prepStartTime) / 1000 / 60);
      }
      updateData.completedTime = new Date();
    }

    const order = await Order.findOneAndUpdate(
        { orderId },
        updateData,
        { new: true }
    ).populate('items.productId', 'name category');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Emit real-time update
    io.emit('orderUpdate', { orderId, status, order });

    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/orders/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { items, customerName, customerPhone, editedBy, changes } = req.body;

    const currentOrder = await Order.findOne({ orderId });
    if (!currentOrder) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const updateData = {
      $push: {
        editHistory: {
          editedBy: editedBy || 'System',
          changes: changes || 'Order details updated',
          editTime: new Date(),
          previousData: {
            items: currentOrder.items,
            customerName: currentOrder.customerName,
            customerPhone: currentOrder.customerPhone,
            totalAmount: currentOrder.totalAmount
          }
        }
      }
    };

    if (items) {
      let totalAmount = 0;
      const orderItems = [];

      for (let item of items) {
        const product = await Product.findById(item.productId);
        if (!product) continue;

        const itemTotal = product.price * item.quantity;
        totalAmount += itemTotal;

        orderItems.push({
          productId: product._id,
          name: product.name,
          category: product.category,
          quantity: item.quantity,
          unitPrice: product.price,
          totalPrice: itemTotal,
          customizations: item.customizations || [],
          notes: item.notes || ''
        });
      }

      const tax = totalAmount * 0.1;
      const finalAmount = totalAmount + tax;

      updateData.items = orderItems;
      updateData.totalAmount = totalAmount;
      updateData.tax = tax;
      updateData.finalAmount = finalAmount;
    }

    if (customerName) updateData.customerName = customerName.trim();
    if (customerPhone) updateData.customerPhone = customerPhone.trim();

    const order = await Order.findOneAndUpdate(
        { orderId },
        updateData,
        { new: true }
    ).populate('items.productId', 'name category');

    io.emit('orderUpdate', { orderId, order, type: 'edited' });

    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/monitors', async (req, res) => {
  try {
    const monitors = await Monitor.find().sort({ monitorId: 1 });
    res.json(monitors);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/monitors', async (req, res) => {
  try {
    const { monitorId, name, location } = req.body;

    const monitor = new Monitor({
      monitorId,
      name: name || `Monitor ${monitorId}`,
      location,
      isActive: true,
      lastHeartbeat: new Date()
    });

    await monitor.save();
    io.emit('monitorUpdate', { type: 'created', monitor });

    res.json({ success: true, monitor });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/monitors/:id/heartbeat', async (req, res) => {
  try {
    const monitor = await Monitor.findOneAndUpdate(
        { monitorId: req.params.id },
        { lastHeartbeat: new Date(), isActive: true },
        { new: true }
    );

    res.json({ success: true, monitor });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/monitors/:id', async (req, res) => {
  try {
    const monitor = await Monitor.findOneAndDelete({ monitorId: req.params.id });

    if (!monitor) {
      return res.status(404).json({ error: 'Monitor not found' });
    }

    io.emit('monitorUpdate', { type: 'deleted', monitorId: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/orders/:orderId/complaint', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { complaint } = req.body;

    const order = await Order.findOneAndUpdate(
        { orderId },
        {
          $push: {
            complaints: {
              complaint,
              date: new Date(),
              resolved: false
            }
          }
        },
        { new: true }
    );

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.customerPhone) {
      await Customer.findOneAndUpdate(
          { phone: order.customerPhone },
          {
            $push: {
              complaints: {
                complaint,
                orderId,
                date: new Date(),
                resolved: false
              }
            }
          }
      );
    }

    io.emit('orderUpdate', { orderId, order, type: 'complaint' });

    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/customers/:phone', async (req, res) => {
  try {
    const customer = await Customer.findOne({ phone: req.params.phone });
    res.json(customer || {});
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/orders/:orderId/note', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { note, addedBy } = req.body;

    if (!note || !note.trim()) {
      return res.status(400).json({ error: 'Note content is required' });
    }

    const order = await Order.findOneAndUpdate(
        { orderId },
        {
          $push: {
            notes: {
              note: note.trim(),
              addedBy: addedBy || 'Staff',
              addedAt: new Date()
            }
          }
        },
        { new: true }
    ).populate('items.productId', 'name category');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Emit real-time update
    io.emit('orderUpdate', { orderId, order, type: 'note_added' });

    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  socket.on('joinMonitor', (monitorId) => {
    socket.join(`monitor-${monitorId}`);
    console.log(`Client joined monitor-${monitorId}`);
  });

  socket.on('joinKitchen', () => {
    socket.join('kitchen');
    console.log('Client joined kitchen');
  });

  socket.on('joinFrontDesk', () => {
    socket.join('front-desk');
    console.log('Client joined front-desk');
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

setInterval(async () => {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  await Monitor.updateMany(
      { lastHeartbeat: { $lt: fiveMinutesAgo } },
      { isActive: false }
  );
}, 60000);

setInterval(async () => {
  const today = new Date();
  const yesterday = new Date(today.getTime() - (24 * 60 * 60 * 1000));

  await Customer.updateMany(
      { lastOrderDate: { $lt: yesterday } },
      { $set: { dailyOrders: 0 } }
  );
}, 24 * 60 * 60 * 1000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Restaurant ordering system running on port ${PORT}`);
  console.log(`Visit http://localhost:${PORT} to access the system`);
  console.log(`Product Management: http://localhost:${PORT}/products`);
  console.log(`Monitor Management: http://localhost:${PORT}/monitors`);
});*/
