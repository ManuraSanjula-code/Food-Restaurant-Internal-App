// public/js/utilities.js
// Additional utility functions for the restaurant system

// Sound notifications for new orders
class SoundNotification {
    constructor() {
        this.audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DvuWsiFz2M0fDTfzEGHm7A7+OZURE=');
        this.enabled = true;
    }

    playNewOrder() {
        if (this.enabled) {
            this.audio.play().catch(e => console.log('Audio play failed:', e));
        }
    }

    toggle() {
        this.enabled = !this.enabled;
    }
}

// Initialize sound notification
const soundNotification = new SoundNotification();

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

// Format time ago
function timeAgo(date) {
    const now = new Date();
    const diffInSeconds = Math.floor((now - new Date(date)) / 1000);

    if (diffInSeconds < 60) {
        return `${diffInSeconds} seconds ago`;
    } else if (diffInSeconds < 3600) {
        const minutes = Math.floor(diffInSeconds / 60);
        return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    } else {
        const hours = Math.floor(diffInSeconds / 3600);
        return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    }
}

// Flash notification
function showFlashMessage(message, type = 'success') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    alertDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    alertDiv.innerHTML = `
    ${message}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;

    document.body.appendChild(alertDiv);

    // Auto remove after 5 seconds
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.remove();
        }
    }, 5000);
}

// Kitchen timer functionality
class KitchenTimer {
    constructor() {
        this.timers = new Map();
    }

    start(orderId, duration = 600) { // 10 minutes default
        if (this.timers.has(orderId)) {
            clearInterval(this.timers.get(orderId));
        }

        const startTime = Date.now();
        const endTime = startTime + (duration * 1000);

        const timer = setInterval(() => {
            const remaining = endTime - Date.now();

            if (remaining <= 0) {
                this.complete(orderId);
                return;
            }

            // Update UI with remaining time
            const element = document.querySelector(`[data-order-id="${orderId}"] .timer`);
            if (element) {
                const minutes = Math.floor(remaining / 60000);
                const seconds = Math.floor((remaining % 60000) / 1000);
                element.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

                // Warning at 2 minutes
                if (remaining <= 120000) {
                    element.classList.add('text-warning');
                }

                // Critical at 30 seconds
                if (remaining <= 30000) {
                    element.classList.remove('text-warning');
                    element.classList.add('text-danger', 'blink');
                }
            }
        }, 1000);

        this.timers.set(orderId, timer);
    }

    complete(orderId) {
        if (this.timers.has(orderId)) {
            clearInterval(this.timers.get(orderId));
            this.timers.delete(orderId);
        }

        // Flash notification
        showFlashMessage(`Order ${orderId} preparation time exceeded!`, 'warning');
        soundNotification.playNewOrder();
    }

    stop(orderId) {
        if (this.timers.has(orderId)) {
            clearInterval(this.timers.get(orderId));
            this.timers.delete(orderId);
        }
    }
}

// Initialize kitchen timer
const kitchenTimer = new KitchenTimer();

// Statistics tracking
class OrderStatistics {
    constructor() {
        this.stats = {
            totalOrders: 0,
            completedOrders: 0,
            averageTime: 0,
            revenue: 0
        };
    }

    async loadStats() {
        try {
            const response = await fetch('/api/statistics');
            this.stats = await response.json();
            this.updateStatsDisplay();
        } catch (error) {
            console.error('Error loading statistics:', error);
        }
    }

    updateStatsDisplay() {
        const elements = {
            totalOrders: document.getElementById('totalOrders'),
            completedOrders: document.getElementById('completedOrders'),
            averageTime: document.getElementById('averageTime'),
            revenue: document.getElementById('revenue')
        };

        Object.keys(elements).forEach(key => {
            if (elements[key]) {
                let value = this.stats[key];
                if (key === 'revenue') {
                    value = formatCurrency(value);
                } else if (key === 'averageTime') {
                    value = `${Math.round(value)} mins`;
                }
                elements[key].textContent = value;
            }
        });
    }
}

// Print functionality
function printReceipt(order) {
    const receiptContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Receipt - Order ${order.orderId}</title>
      <style>
        body { 
          font-family: 'Courier New', monospace; 
          font-size: 12px; 
          max-width: 300px; 
          margin: 0 auto; 
          padding: 10px;
        }
        .header { text-align: center; margin-bottom: 20px; }
        .order-info { margin-bottom: 15px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
        .items { margin-bottom: 15px; }
        .item { display: flex; justify-content: space-between; margin-bottom: 5px; }
        .total { border-top: 1px dashed #000; padding-top: 10px; text-align: right; font-weight: bold; }
        .footer { text-align: center; margin-top: 20px; font-size: 10px; }
        @media print {
          body { margin: 0; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h2>RESTAURANT NAME</h2>
        <p>123 Main Street<br>City, State 12345<br>Phone: (555) 123-4567</p>
      </div>
      
      <div class="order-info">
        <strong>Order #${order.orderId}</strong><br>
        Customer: ${order.customerName}<br>
        ${order.customerPhone ? `Phone: ${order.customerPhone}<br>` : ''}
        Date: ${new Date(order.orderTime).toLocaleString()}<br>
        ${order.priority === 'immediate' ? '<strong>PRIORITY ORDER</strong><br>' : ''}
        ${order.isFrequentCustomer ? '<strong>FREQUENT CUSTOMER</strong><br>' : ''}
      </div>
      
      <div class="items">
        ${order.items.map(item => `
          <div class="item">
            <span>${item.quantity}x ${item.name} (${item.category})</span>
            <span>${(item.price * item.quantity).toFixed(2)}</span>
          </div>
        `).join('')}
      </div>
      
      <div class="total">
        Total: ${order.totalAmount.toFixed(2)}
      </div>
      
      <div class="footer">
        <p>Thank you for your order!<br>
        Please keep this receipt for your records.</p>
        <p>Order placed at: ${new Date(order.orderTime).toLocaleString()}</p>
      </div>
      
      <script>
        window.onload = function() {
          window.print();
          setTimeout(function() { window.close(); }, 1000);
        };
      </script>
    </body>
    </html>
  `;

    const printWindow = window.open('', '_blank', 'width=400,height=600');
    printWindow.document.write(receiptContent);
    printWindow.document.close();
}

// Backup and restore functionality
class DataManager {
    async exportOrders() {
        try {
            const response = await fetch('/api/export/orders');
            const data = await response.json();

            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = `orders-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            showFlashMessage('Orders exported successfully!', 'success');
        } catch (error) {
            showFlashMessage('Error exporting orders: ' + error.message, 'danger');
        }
    }

    async importOrders(file) {
        const formData = new FormData();
        formData.append('ordersFile', file);

        try {
            const response = await fetch('/api/import/orders', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            if (result.success) {
                showFlashMessage(`Imported ${result.count} orders successfully!`, 'success');
            } else {
                showFlashMessage('Error importing orders: ' + result.error, 'danger');
            }
        } catch (error) {
            showFlashMessage('Error importing orders: ' + error.message, 'danger');
        }
    }
}

// Initialize data manager
const dataManager = new DataManager();

// Customer search functionality
class CustomerSearch {
    constructor() {
        this.customers = [];
    }

    async searchCustomers(query) {
        if (query.length < 2) return [];

        try {
            const response = await fetch(`/api/customers/search?q=${encodeURIComponent(query)}`);
            return await response.json();
        } catch (error) {
            console.error('Error searching customers:', error);
            return [];
        }
    }

    async setupAutoComplete(inputElement) {
        let timeoutId;

        inputElement.addEventListener('input', (e) => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(async () => {
                const query = e.target.value;
                if (query.length >= 2) {
                    const results = await this.searchCustomers(query);
                    this.showSuggestions(inputElement, results);
                } else {
                    this.hideSuggestions();
                }
            }, 300);
        });
    }

    showSuggestions(inputElement, customers) {
        this.hideSuggestions();

        if (customers.length === 0) return;

        const suggestions = document.createElement('div');
        suggestions.className = 'customer-suggestions position-absolute bg-white border shadow-sm w-100';
        suggestions.style.zIndex = '1000';

        customers.forEach(customer => {
            const item = document.createElement('div');
            item.className = 'p-2 cursor-pointer border-bottom';
            item.innerHTML = `
        <strong>${customer.name}</strong><br>
        <small class="text-muted">${customer.phone} - ${customer.totalOrders} orders</small>
      `;

            item.addEventListener('click', () => {
                inputElement.value = customer.name;
                const phoneField = document.getElementById('customerPhone');
                if (phoneField) phoneField.value = customer.phone;
                this.hideSuggestions();
            });

            suggestions.appendChild(item);
        });

        inputElement.parentNode.style.position = 'relative';
        inputElement.parentNode.appendChild(suggestions);
    }

    hideSuggestions() {
        const existing = document.querySelector('.customer-suggestions');
        if (existing) existing.remove();
    }
}

// Initialize customer search
const customerSearch = new CustomerSearch();

// Order validation
function validateOrder(orderData) {
    const errors = [];

    if (!orderData.customerName || orderData.customerName.trim().length < 2) {
        errors.push('Customer name must be at least 2 characters long');
    }

    if (orderData.customerPhone && !/^[\d\s\-\+\(\)]+$/.test(orderData.customerPhone)) {
        errors.push('Please enter a valid phone number');
    }

    if (!orderData.items || orderData.items.length === 0) {
        errors.push('Please add at least one item to the order');
    }

    orderData.items?.forEach((item, index) => {
        if (!item.name || item.name.trim().length < 2) {
            errors.push(`Item ${index + 1}: Name must be at least 2 characters long`);
        }

        if (!item.quantity || item.quantity < 1) {
            errors.push(`Item ${index + 1}: Quantity must be at least 1`);
        }

        if (!item.price || item.price <= 0) {
            errors.push(`Item ${index + 1}: Price must be greater than 0`);
        }
    });

    return errors;
}

// Performance monitoring
class PerformanceMonitor {
    constructor() {
        this.metrics = {
            averageOrderTime: 0,
            peakHours: {},
            busyDays: {},
            orderTrends: []
        };
    }

    trackOrderTime(orderId, startTime, endTime) {
        const duration = (endTime - startTime) / 1000 / 60; // minutes

        // Update average
        this.metrics.averageOrderTime =
            (this.metrics.averageOrderTime + duration) / 2;

        // Track peak hours
        const hour = new Date(startTime).getHours();
        this.metrics.peakHours[hour] = (this.metrics.peakHours[hour] || 0) + 1;

        // Track busy days
        const day = new Date(startTime).toDateString();
        this.metrics.busyDays[day] = (this.metrics.busyDays[day] || 0) + 1;
    }

    getPeakHour() {
        const hours = Object.entries(this.metrics.peakHours);
        return hours.reduce((max, curr) => curr[1] > max[1] ? curr : max, ['0', 0]);
    }

    getBusiestDay() {
        const days = Object.entries(this.metrics.busyDays);
        return days.reduce((max, curr) => curr[1] > max[1] ? curr : max, ['', 0]);
    }
}

// Initialize performance monitor
const performanceMonitor = new PerformanceMonitor();

// Keyboard shortcuts
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + N: New order
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            const newOrderBtn = document.getElementById('newOrderBtn');
            if (newOrderBtn) newOrderBtn.click();
        }

        // F1: Help
        if (e.key === 'F1') {
            e.preventDefault();
            showHelp();
        }

        // F5: Refresh orders (prevent default browser refresh)
        if (e.key === 'F5') {
            e.preventDefault();
            if (typeof loadActiveOrders === 'function') loadActiveOrders();
            if (typeof loadKitchenOrders === 'function') loadKitchenOrders();
            if (typeof loadMonitorOrders === 'function') loadMonitorOrders();
        }

        // Esc: Close modals
        if (e.key === 'Escape') {
            const openModals = document.querySelectorAll('.modal.show');
            openModals.forEach(modal => {
                const bootstrapModal = bootstrap.Modal.getInstance(modal);
                if (bootstrapModal) bootstrapModal.hide();
            });
        }
    });
}

// Help system
function showHelp() {
    const helpContent = `
    <div class="modal fade" id="helpModal" tabindex="-1">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">System Help</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <h6>Keyboard Shortcuts:</h6>
            <ul>
              <li><kbd>Ctrl/Cmd + N</kbd> - Create new order</li>
              <li><kbd>F1</kbd> - Show this help</li>
              <li><kbd>F5</kbd> - Refresh orders</li>
              <li><kbd>Esc</kbd> - Close modals</li>
            </ul>
            
            <h6>Order Status Colors:</h6>
            <ul>
              <li><span class="badge bg-danger">Red</span> - Pending/Preparing</li>
              <li><span class="badge bg-success">Green</span> - Ready for pickup</li>
              <li><span class="badge bg-dark">Black</span> - Cancelled</li>
              <li><span class="badge bg-warning text-dark">Yellow</span> - In progress</li>
            </ul>
            
            <h6>Special Indicators:</h6>
            <ul>
              <li><span class="badge bg-warning text-dark">IMMEDIATE</span> - Priority order</li>
              <li><span class="badge bg-info">FREQUENT</span> - Regular customer</li>
            </ul>
            
            <h6>Tips:</h6>
            <ul>
              <li>Enter customer phone numbers to track frequent customers</li>
              <li>Use the immediate priority for urgent orders</li>
              <li>Edit orders using the edit button before preparation starts</li>
              <li>Add complaints to track customer issues</li>
            </ul>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
          </div>
        </div>
      </div>
    </div>
  `;

    // Remove existing help modal
    const existing = document.getElementById('helpModal');
    if (existing) existing.remove();

    // Add new help modal
    document.body.insertAdjacentHTML('beforeend', helpContent);
    const helpModal = new bootstrap.Modal(document.getElementById('helpModal'));
    helpModal.show();
}

// Initialize all utilities
document.addEventListener('DOMContentLoaded', () => {
    setupKeyboardShortcuts();

    // Setup customer name autocomplete
    const customerNameInput = document.getElementById('customerName');
    if (customerNameInput) {
        customerSearch.setupAutoComplete(customerNameInput);
    }
});

// CSS for blinking animation and additional styles
const additionalCSS = `
<style>
@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0.3; }
}

.blink {
  animation: blink 1s linear infinite;
}

.cursor-pointer {
  cursor: pointer;
}

.customer-suggestions {
  max-height: 200px;
  overflow-y: auto;
}

.customer-suggestions div:hover {
  background-color: #f8f9fa;
}

.order-card {
  transition: all 0.3s ease;
}

.order-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.1);
}

.kitchen-order {
  border-left: 4px solid;
  margin-bottom: 1rem;
}

.kitchen-order.immediate {
  border-left-color: #dc3545;
  background-color: #fff5f5;
}

.kitchen-order.frequent {
  background-color: #fff8e1;
}

.monitor-order {
  font-size: 1.1em;
  font-weight: bold;
}

.status-indicator {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: inline-block;
  margin-right: 0.5rem;
}

.timer {
  font-family: 'Courier New', monospace;
  font-weight: bold;
}

kbd {
  background: #eee;
  border: 1px solid #ccc;
  border-radius: 3px;
  padding: 2px 4px;
  font-size: 0.8em;
}
</style>
`;

// Inject additional CSS
document.head.insertAdjacentHTML('beforeend', additionalCSS);