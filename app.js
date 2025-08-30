require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const bodyParser = require('body-parser');

const { connectDB } = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const MonitorService = require('./services/MonitorService');
const CustomerService = require('./services/CustomerService');

const orderRoutes = require('./routes/orders');
const productRoutes = require('./routes/products');
const monitorRoutes = require('./routes/monitors');
const customerRoutes = require('./routes/customers');
const viewRoutes = require('./routes/views');
const curryRoutes = require('./routes/curry');
const addOnRoutes = require('./routes/addon');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

connectDB();

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use((req, res, next) => {
  req.io = io;
  next();
});

app.use('/', viewRoutes);
app.use('/orders', orderRoutes);
app.use('/api/products', productRoutes);
app.use('/api/monitors', monitorRoutes);
app.use('/customers', customerRoutes);
app.use('/api/curries', curryRoutes);
app.use('/api/addons', addOnRoutes);

app.use(errorHandler);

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
  try {
    await MonitorService.deactivateInactiveMonitors();
  } catch (error) {
    console.error('Error deactivating inactive monitors:', error);
  }
}, 60000);

setInterval(async () => {
  try {
    await CustomerService.resetDailyOrders();
  } catch (error) {
    console.error('Error resetting daily orders:', error);
  }
}, 24 * 60 * 60 * 1000);

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Restaurant ordering system running on port ${PORT}`);
  console.log(`Visit http://localhost:${PORT} to access the system`);
  console.log(`Order Management: http://localhost:${PORT}/orders/manage`);
  console.log(`Product Management: http://localhost:${PORT}/products`);
  console.log(`Monitor Management: http://localhost:${PORT}/monitors`);
});