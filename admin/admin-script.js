document.addEventListener('DOMContentLoaded', () => {
    
    const loginOverlay = document.getElementById('adminLoginOverlay');
    const adminLoginBtn = document.getElementById('adminLoginBtn');
    const adminToast = document.getElementById('adminToast');
    const orderDetailsModal = document.getElementById('orderDetailsModal');
    const orderDetailsContent = document.getElementById('orderDetailsContent');
    const closeOrderDetailsModal = document.getElementById('closeOrderDetailsModal');
    let latestOrders = [];
    let toastTimer = null;

    function showAdminToast(message, type = 'success') {
        if (!adminToast) return;

        adminToast.textContent = message;
        adminToast.classList.remove('success', 'error', 'show');
        adminToast.classList.add(type, 'show');

        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            adminToast.classList.remove('show');
        }, 2200);
    }
    
    // Check if session exists (user already logged in)
    if (sessionStorage.getItem('ovarkyAdminAuth') === 'true') {
        loginOverlay.style.display = 'none';
        loadDashboardData();
        // LIVE Update every 3 seconds for inventory showcase
        setInterval(loadDashboardData, 3000);
    }

    // Handle Login Button Click
    if (adminLoginBtn) {
        adminLoginBtn.addEventListener('click', () => {
            const user = document.getElementById('adminUsername').value;
            const pass = document.getElementById('adminPassword').value;
            const err = document.getElementById('adminLoginError');
            
            adminLoginBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying...';

            fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user, password: pass })
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    sessionStorage.setItem('ovarkyAdminAuth', 'true');
                    loginOverlay.style.display = 'none';
                    loadDashboardData();
                    // Start LIVE Refreshing
                    setInterval(loadDashboardData, 3000);
                } else {
                    err.style.display = 'block';
                    adminLoginBtn.innerHTML = 'Access Dashboard';
                }
            })
            .catch(error => {
                console.error('Login error:', error);
                err.textContent = "Server error occurred.";
                err.style.display = 'block';
                adminLoginBtn.innerHTML = 'Access Dashboard';
            });
        });
    }

    function loadDashboardData() {
        // 1. Fetch Dashboard Stats
        fetch('/api/admin/stats')
            .then(response => response.json())
            .then(data => {
                document.getElementById('stat-sales').textContent = data.totalSales;
                document.getElementById('stat-orders').textContent = data.activeOrders;
                document.getElementById('stat-customers').textContent = data.totalCustomers;
                document.getElementById('stat-alerts').textContent = data.lowStockAlerts;
            })
            .catch(err => {
                console.error("Error fetching stats:", err);
                document.getElementById('stat-sales').textContent = "Error";
            });

        // 2. Fetch Products Inventory
        fetch('/api/products')
            .then(response => response.json())
            .then(products => {
                const tableBody = document.getElementById('inventory-table-body');
                tableBody.innerHTML = ''; // Clear loading text
                
                const tableBodyProducts = document.getElementById('inventory-table-body-products');
                if (tableBodyProducts) tableBodyProducts.innerHTML = '';

                products.forEach(product => {
                    // Determine stock status CSS class
                    const stockClass = product.stock > 10 ? 'stock-good' : 'stock-low';
                    
                    const rowHTML = `
                        <td>#${product.id.toString().padStart(4, '0')}</td>
                        <td><strong>${product.name}</strong></td>
                        <td>${product.category}</td>
                        <td>₹${product.price.toLocaleString('en-IN')}</td>
                        <td><span class="stock-tag ${stockClass}">${product.stock} Units</span></td>
                        <td>
                            <button class="btn-icon-small edit-btn" title="Edit"><i class="fa-solid fa-pen" style="pointer-events:none;"></i></button>
                            <button class="btn-icon-small" title="Delete" style="color:red;"><i class="fa-solid fa-trash"></i></button>
                        </td>
                    `;

                    // Add to dashboard
                    const trMain = document.createElement('tr');
                    trMain.dataset.id = product.id;
                    trMain.dataset.name = product.name;
                    trMain.dataset.category = product.category;
                    trMain.dataset.price = product.price;
                    trMain.dataset.stock = product.stock;
                    trMain.dataset.description = product.description || '';
                    trMain.dataset.imageName = (product.img || '').split('/').pop() || '';
                    trMain.innerHTML = rowHTML;
                    tableBody.appendChild(trMain);

                    // Add to products tab if exists
                    if (tableBodyProducts) {
                        const trProd = document.createElement('tr');
                        trProd.dataset.id = product.id;
                        trProd.dataset.name = product.name;
                        trProd.dataset.category = product.category;
                        trProd.dataset.price = product.price;
                        trProd.dataset.stock = product.stock;
                        trProd.dataset.description = product.description || '';
                        trProd.dataset.imageName = (product.img || '').split('/').pop() || '';
                        trProd.innerHTML = rowHTML;
                        tableBodyProducts.appendChild(trProd);
                    }
                });
            })
            .catch(err => {
                console.error("Error fetching products:", err);
                document.getElementById('inventory-table-body').innerHTML = 
                    '<tr><td colspan="6" style="text-align: center; color: red;">Failed to load inventory.</td></tr>';
            });
            
        // Fetch live orders data
        fetch('/api/admin/orders')
            .then(res => res.json())
            .then(orders => {
                latestOrders = orders;
                const ordersBody = document.getElementById('orders-table-body');
                if (!ordersBody) return;

                const getNextOrderStatus = (currentStatus) => {
                    if (currentStatus === 'Processing') return 'Shipped';
                    if (currentStatus === 'Shipped') return 'Delivered';
                    return 'Delivered';
                };

                const getStatusBadgeStyle = (status) => {
                    if (status === 'Delivered') return 'background:#22c55e; color:#fff;';
                    if (status === 'Shipped') return 'background:#3b82f6; color:#fff;';
                    return 'background:#f59e0b; color:#fff;';
                };
                
                if (orders.length === 0) {
                    ordersBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #64748b;">No orders currently placed.</td></tr>';
                } else {
                    let ordersHtml = '';
                    orders.forEach(order => {
                        const date = new Date(order.date).toLocaleDateString('en-IN', {
                            year: 'numeric', month: 'short', day: 'numeric',
                            hour: '2-digit', minute: '2-digit'
                        });
                        const itemsList = order.items.map(i => `${i.name} (x${i.quantity || 1})`).join(', ');
                        const currentStatus = order.status || 'Processing';
                        const nextStatus = getNextOrderStatus(currentStatus);
                        const isDelivered = currentStatus === 'Delivered';

                        const actionOptions = [
                            '<option value="">Select Action</option>',
                            '<option value="view">View Details</option>'
                        ];

                        if (!isDelivered) {
                            actionOptions.push(`<option value="mark-${nextStatus.toLowerCase()}">Mark ${nextStatus}</option>`);
                        }
                        actionOptions.push('<option value="delete">Delete Order</option>');
                        
                        ordersHtml += `
                            <tr>
                                <td><strong>#${order.id}</strong></td>
                                <td>${date}</td>
                                <td>${itemsList}</td>
                                <td><strong>₹${order.total.toLocaleString('en-IN')}</strong></td>
                                <td><span class="stock-tag stock-good" style="${getStatusBadgeStyle(currentStatus)}">${currentStatus}</span></td>
                                <td>
                                    <select class="order-action-select" data-order-id="${order.id}" data-current-status="${currentStatus}" style="padding:6px 8px; border:1px solid var(--border-color); border-radius:6px; min-width:150px;">
                                        ${actionOptions.join('')}
                                    </select>
                                </td>
                            </tr>
                        `;
                    });
                    ordersBody.innerHTML = ordersHtml;
                }
            })
            .catch(console.error);
    }

    // --- Product Editing Logic ---
    const editModal = document.getElementById('editProductModal');
    const addProductBtnDashboard = document.getElementById('addProductBtnDashboard');
    const addProductBtnProducts = document.getElementById('addProductBtnProducts');
    const editProductModalTitle = document.getElementById('editProductModalTitle');
    const editProductSubmitBtn = document.getElementById('editProductSubmitBtn');

    function openProductModalForCreate() {
        document.getElementById('editProductId').value = '';
        document.getElementById('editProductName').value = '';
        document.getElementById('editProductCategory').value = '';
        document.getElementById('editProductPrice').value = '';
        document.getElementById('editProductStock').value = '';
        document.getElementById('editProductDescription').value = '';
        document.getElementById('editProductImageName').value = '';

        if (editProductModalTitle) editProductModalTitle.textContent = 'Add Product';
        if (editProductSubmitBtn) editProductSubmitBtn.textContent = 'Save Changes';

        editModal.style.display = 'flex';
    }

    if (addProductBtnDashboard) {
        addProductBtnDashboard.addEventListener('click', openProductModalForCreate);
    }

    if (addProductBtnProducts) {
        addProductBtnProducts.addEventListener('click', openProductModalForCreate);
    }
    
    // Attach event listeners to both tables
    const attachEditDelegation = (tbodyId) => {
        const tbody = document.getElementById(tbodyId);
        if (tbody) {
            tbody.addEventListener('click', (e) => {
                if (e.target.classList.contains('edit-btn')) {
                    const row = e.target.closest('tr');
                    
                    document.getElementById('editProductId').value = row.dataset.id;
                    document.getElementById('editProductName').value = row.dataset.name;
                    document.getElementById('editProductCategory').value = row.dataset.category;
                    document.getElementById('editProductPrice').value = row.dataset.price;
                    document.getElementById('editProductStock').value = row.dataset.stock;
                    document.getElementById('editProductDescription').value = row.dataset.description || '';
                    document.getElementById('editProductImageName').value = row.dataset.imageName || '';

                    if (editProductModalTitle) editProductModalTitle.textContent = 'Edit Product';
                    if (editProductSubmitBtn) editProductSubmitBtn.textContent = 'Save Changes';
                    
                    editModal.style.display = 'flex';
                }
            });
        }
    };

    attachEditDelegation('inventory-table-body');
    attachEditDelegation('inventory-table-body-products');

    const ordersBody = document.getElementById('orders-table-body');
    if (ordersBody) {
        ordersBody.addEventListener('change', (e) => {
            const actionSelect = e.target.closest('.order-action-select');
            if (!actionSelect) return;

            const orderId = actionSelect.dataset.orderId;
            const selectedAction = actionSelect.value;

            if (!selectedAction) return;

            if (selectedAction === 'view') {
                const order = latestOrders.find(o => o.id === orderId);
                if (!order || !orderDetailsModal || !orderDetailsContent) {
                    showAdminToast('Order details unavailable', 'error');
                    actionSelect.value = '';
                    return;
                }

                const itemList = (order.items || [])
                    .map(item => `<li>${item.name} (x${item.quantity || 1}) - ₹${Number(item.price || 0).toLocaleString('en-IN')}</li>`)
                    .join('');

                orderDetailsContent.innerHTML = `
                    <p><strong>Order ID:</strong> #${order.id}</p>
                    <p><strong>Status:</strong> ${order.status || 'Processing'}</p>
                    <p><strong>Date:</strong> ${new Date(order.date).toLocaleString('en-IN')}</p>
                    <hr style="margin:12px 0; border:0; border-top:1px solid var(--border-color);">
                    <p><strong>Customer:</strong> ${order.customerName || 'N/A'}</p>
                    <p><strong>Phone:</strong> ${order.phone || 'N/A'}</p>
                    <p><strong>Address:</strong> ${order.address || 'N/A'}</p>
                    <p><strong>Payment:</strong> ${order.paymentMethod || 'N/A'}</p>
                    <hr style="margin:12px 0; border:0; border-top:1px solid var(--border-color);">
                    <p><strong>Items:</strong></p>
                    <ul style="padding-left:18px; margin-top:4px;">${itemList || '<li>No items</li>'}</ul>
                    <p style="margin-top:10px;"><strong>Total:</strong> ₹${Number(order.total || 0).toLocaleString('en-IN')}</p>
                `;
                orderDetailsModal.style.display = 'flex';
                actionSelect.value = '';
                return;
            }

            if (selectedAction === 'delete') {
                const shouldDelete = confirm(`Delete order #${orderId}?`);
                if (!shouldDelete) {
                    actionSelect.value = '';
                    return;
                }

                fetch(`/api/admin/orders/${orderId}`, {
                    method: 'DELETE'
                })
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            showAdminToast(`Order #${orderId} deleted`, 'success');
                            loadDashboardData();
                        } else {
                            actionSelect.value = '';
                            showAdminToast(data.message || 'Failed to delete order', 'error');
                        }
                    })
                    .catch(err => {
                        console.error(err);
                        actionSelect.value = '';
                        showAdminToast('Failed to delete order', 'error');
                    });
                return;
            }

            if (selectedAction.startsWith('mark-')) {
                const nextStatus = selectedAction.replace('mark-', '');
                const statusLabel = nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1);

                fetch(`/api/admin/orders/${orderId}/status`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: statusLabel })
                })
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            showAdminToast(`Order #${orderId} marked as ${statusLabel}`, 'success');
                            loadDashboardData();
                        } else {
                            actionSelect.value = '';
                            showAdminToast(data.message || 'Failed to update order status', 'error');
                        }
                    })
                    .catch(err => {
                        console.error(err);
                        actionSelect.value = '';
                        showAdminToast('Failed to update order status', 'error');
                    });
            }
        });
    }

    if (closeOrderDetailsModal) {
        closeOrderDetailsModal.addEventListener('click', () => {
            if (orderDetailsModal) orderDetailsModal.style.display = 'none';
        });
    }

    const closeEditModal = document.getElementById('closeEditModal');
    if (closeEditModal) {
        closeEditModal.addEventListener('click', () => {
            editModal.style.display = 'none';
        });
    }

    window.addEventListener('click', (e) => {
        if (e.target === editModal) editModal.style.display = 'none';
        if (e.target === orderDetailsModal) orderDetailsModal.style.display = 'none';
    });

    const editProductFormAdmin = document.getElementById('editProductForm');
    if (editProductFormAdmin) {
        editProductFormAdmin.addEventListener('submit', (e) => {
            e.preventDefault();
            const btn = e.target.querySelector('button');
            const originalText = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

            const id = document.getElementById('editProductId').value;
            const payload = {
                name: document.getElementById('editProductName').value,
                category: document.getElementById('editProductCategory').value,
                price: document.getElementById('editProductPrice').value,
                stock: document.getElementById('editProductStock').value,
                description: document.getElementById('editProductDescription').value,
                imgName: document.getElementById('editProductImageName').value
            };

            const isCreate = !id;
            const url = isCreate ? '/api/products' : `/api/products/${id}`;
            const method = isCreate ? 'POST' : 'PUT';

            fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
            .then(res => res.json())
            .then(data => {
                btn.innerHTML = originalText;
                if (data.success) {
                    editModal.style.display = 'none';
                    loadDashboardData(); // instant refresh UI
                    showAdminToast(isCreate ? 'Product added successfully!' : 'Product updated successfully!', 'success');
                } else {
                    showAdminToast(data.message || 'Error saving product', 'error');
                }
            })
            .catch(err => {
                console.error(err);
                btn.innerHTML = originalText;
                showAdminToast('Failed to connect to server.', 'error');
            });
        });
    }

    // --- Pages Content Editing Logic ---
    const pageSelect = document.getElementById('pageSelect');
    const editPageTitle = document.getElementById('editPageTitle');
    const editPageContent = document.getElementById('editPageContent');
    const editPageForm = document.getElementById('editPageForm');

    function loadPageData(pageId) {
        fetch(`/api/pages/${pageId}`)
            .then(res => res.json())
            .then(data => {
                if(data.success) {
                    editPageTitle.value = data.page.title;
                    editPageContent.value = data.page.content;
                }
            })
            .catch(err => console.error("Error loading page data", err));
    }

    if(pageSelect) {
        pageSelect.addEventListener('change', (e) => {
            loadPageData(e.target.value);
        });
        // Initial load
        loadPageData(pageSelect.value);
    }

    if(editPageForm) {
        editPageForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const btn = document.getElementById('savePageBtn');
            const originalText = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
            
            const pageId = pageSelect.value;
            const payload = {
                title: editPageTitle.value,
                content: editPageContent.value
            };

            fetch(`/api/pages/${pageId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
            .then(res => res.json())
            .then(data => {
                btn.innerHTML = originalText;
                if(data.success) {
                    showAdminToast('Page saved successfully!', 'success');
                } else {
                    showAdminToast('Error saving page', 'error');
                }
            })
            .catch(err => {
                console.error(err);
                btn.innerHTML = originalText;
                showAdminToast('Failed to connect to server', 'error');
            });
        });
    }

    // --- Basic Navigation Logic ---
    const menuItems = document.querySelectorAll('.sidebar-menu .menu-item');
    const sections = {
        '#dashboard': document.getElementById('dashboardSection'),
        '#orders': document.getElementById('ordersSection'),
        '#products': document.getElementById('productsSection'),
        '#customers': document.getElementById('customersSection'),
        '#settings': document.getElementById('settingsSection'),
        '#pages': document.getElementById('pagesSection')
    };

    menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            const href = item.getAttribute('href');
            if (href.startsWith('#')) {
                // Update active state
                menuItems.forEach(i => i.classList.remove('active'));
                item.classList.add('active');
                
                // Hide all sections, show target
                Object.values(sections).forEach(sec => {
                    if (sec) sec.style.display = 'none';
                });
                
                if (sections[href]) {
                    sections[href].style.display = 'block';
                } else if (href === '#dashboard') {
                    // Fallback if dashboard section isn't explicitly mapped in object
                    document.getElementById('dashboardSection').style.display = 'block';
                }
            }
        });
    });

});