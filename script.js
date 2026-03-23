document.addEventListener('DOMContentLoaded', () => {
    // Mobile Menu Toggle
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');

    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
        });
    }

    // Auth State 
    let isLoggedIn = false;
    let currentUser = null;

    // Toast Notification System
    function showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        const icon = type === 'success' ? '<i class="fa-solid fa-circle-check" style="color: var(--electric-green);"></i>' : '<i class="fa-solid fa-circle-exclamation" style="color: #ef4444;"></i>';
        toast.innerHTML = `${icon} <span>${message}</span>`;
        
        container.appendChild(toast);
        
        // Auto remove
        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // Modals Configuration
    const loginModal = document.getElementById('loginModal');
    const signupModal = document.getElementById('signupModal');
    const cartModal = document.getElementById('cartModal');
    const profileModal = document.getElementById('profileModal');
    const checkoutDetailsModal = document.getElementById('checkoutDetailsModal');
    const ordersModal = document.getElementById('ordersModal');
    
    let userOrders = [];

    // Login & Signup functionality
    document.querySelector('.btn-login').addEventListener('click', (e) => {
        e.preventDefault();
        if (isLoggedIn) {
            document.getElementById('profileName').textContent = currentUser.name;
            document.getElementById('profileEmail').textContent = currentUser.email;
            profileModal.classList.add('active');
        } else {
            loginModal.classList.add('active');
        }
    });

    document.getElementById('closeProfile').addEventListener('click', () => {
        profileModal.classList.remove('active');
    });

    document.getElementById('logoutBtn').addEventListener('click', () => {
        isLoggedIn = false;
        currentUser = null;
        profileModal.classList.remove('active');
        document.querySelector('.btn-login').innerHTML = 'Login';
        showToast('Logged out successfully.', 'success');
        document.getElementById('loginForm').reset();
        document.getElementById('signupForm').reset();
    });

    document.getElementById('closeLogin').addEventListener('click', () => {
        loginModal.classList.remove('active');
    });

    document.getElementById('openSignup').addEventListener('click', (e) => {
        e.preventDefault();
        loginModal.classList.remove('active');
        signupModal.classList.add('active');
    });

    document.getElementById('closeSignup').addEventListener('click', () => {
        signupModal.classList.remove('active');
    });

    document.getElementById('openLoginFromSignup').addEventListener('click', (e) => {
        e.preventDefault();
        signupModal.classList.remove('active');
        loginModal.classList.add('active');
    });

    document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button');
        const email = document.getElementById('email').value;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Logging in...';
        
        // Mock API Call
        setTimeout(() => {
            loginModal.classList.remove('active');
            btn.innerHTML = 'Login';
            
            isLoggedIn = true;
            currentUser = { name: email.split('@')[0], email: email };
            
            document.querySelector('.btn-login').innerHTML = '<i class="fa-solid fa-user"></i> Account';
            showToast('Login successful!');
        }, 1500);
    });

    document.getElementById('signupForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button');
        const name = document.getElementById('signupName').value;
        const email = document.getElementById('signupEmail').value;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating Account...';
        
        // Mock API Call
        setTimeout(() => {
            signupModal.classList.remove('active');
            btn.innerHTML = 'Sign Up';
            
            isLoggedIn = true;
            currentUser = { name: name, email: email };

            document.querySelector('.btn-login').innerHTML = '<i class="fa-solid fa-user"></i> Account';
            showToast('Account created successfully!');
        }, 1500);
    });

    // Cart & Checkout Functionality
    const addToCartButtons = document.querySelectorAll('.add-to-cart');
    const cartCountElement = document.querySelector('.cart-count');
    const cartItemsContainer = document.getElementById('cartItemsContainer');
    const cartTotalElement = document.getElementById('cartTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');
    
    let cart = [];

    // Open Cart Modal
    document.querySelector('a[href="#cart"]').addEventListener('click', (e) => {
        e.preventDefault();
        cartModal.classList.add('active');
        renderCart();
    });

    document.getElementById('closeCart').addEventListener('click', () => {
        cartModal.classList.remove('active');
    });

    // Close Modals on outside click
    window.addEventListener('click', (e) => {
        if (e.target === loginModal) loginModal.classList.remove('active');
        if (e.target === signupModal) signupModal.classList.remove('active');
        if (e.target === cartModal) cartModal.classList.remove('active');
        if (e.target === profileModal) profileModal.classList.remove('active');
        if (e.target === checkoutDetailsModal) checkoutDetailsModal.classList.remove('active');
        if (e.target === ordersModal) ordersModal.classList.remove('active');
    });

    function updateCartCount() {
        cartCountElement.textContent = cart.length;
    }

    function renderCart() {
        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p class="empty-cart-msg">Your cart is currently empty.</p>';
            cartTotalElement.textContent = '₹0';
            checkoutBtn.disabled = true;
            return;
        }

        checkoutBtn.disabled = false;
        cartItemsContainer.innerHTML = '';
        let total = 0;

        cart.forEach((item, index) => {
            total += item.price;
            
            const div = document.createElement('div');
            div.className = 'cart-item';
            div.innerHTML = `
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <p>${item.category}</p>
                    <button class="remove-btn" onclick="removeFromCart(${index})">Remove</button>
                </div>
                <div class="cart-item-price">₹${item.price.toLocaleString('en-IN')}</div>
            `;
            cartItemsContainer.appendChild(div);
        });

        cartTotalElement.textContent = `₹${total.toLocaleString('en-IN')}`;
    }

    // Expose removeFromCart globally
    window.removeFromCart = (index) => {
        cart.splice(index, 1);
        updateCartCount();
        renderCart();
    };

    checkoutBtn.addEventListener('click', () => {
        if (!isLoggedIn) {
            cartModal.classList.remove('active');
            loginModal.classList.add('active');
            showToast('Please login to checkout', 'error');
            return;
        }

        // Open checkout details modal instead of processing directly
        cartModal.classList.remove('active');
        
        // Pre-fill fields if user info exists
        if (currentUser) {
            document.getElementById('orderName').value = currentUser.name || '';
        }
        
        checkoutDetailsModal.classList.add('active');
    });

    document.getElementById('closeCheckoutDetails').addEventListener('click', () => {
        checkoutDetailsModal.classList.remove('active');
    });

    document.getElementById('checkoutForm').addEventListener('submit', (e) => {
        e.preventDefault();
        
        const btn = e.target.querySelector('button');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing Order...';
        
        const address = document.getElementById('orderAddress').value;
        const phone = document.getElementById('orderPhone').value;
        const method = document.getElementById('paymentMethod').value;
        
        const orderTotal = cart.reduce((sum, item) => sum + item.price, 0);
        
        // Live server process
        fetch('/api/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                items: cart,
                total: orderTotal,
                customerName: document.getElementById('orderName').value,
                phone: phone,
                address: address,
                paymentMethod: method
            })
        })
        .then(res => res.json())
        .then(data => {
            const newOrder = {
                id: data.orderId,
                date: new Date().toLocaleDateString(),
                items: [...cart],
                total: orderTotal,
                address: address,
                status: 'Processing',
                payment: method
            };
            
            userOrders.push(newOrder); // Save order to profile history

            btn.innerHTML = originalText;
            checkoutDetailsModal.classList.remove('active');
            document.getElementById('checkoutForm').reset();
            
            cart = [];
            updateCartCount();
            renderCart();
            showToast('Order placed successfully! Check your Profile for updates.', 'success');
        })
        .catch(err => {
            console.error(err);
            btn.innerHTML = originalText;
            showToast('Failed to process order.', 'error');
        });
    });

    // Orders Modal functionality
    document.getElementById('viewOrdersBtn').addEventListener('click', () => {
        profileModal.classList.remove('active');
        ordersModal.classList.add('active');
        renderOrders();
    });

    document.getElementById('closeOrders').addEventListener('click', () => {
        ordersModal.classList.remove('active');
    });

    function renderOrders() {
        const container = document.getElementById('ordersItemsContainer');
        
        if (userOrders.length === 0) {
            container.innerHTML = '<p class="empty-cart-msg">You have no past orders.</p>';
            return;
        }

        container.innerHTML = '';
        
        // sort newest first
        [...userOrders].reverse().forEach(order => {
            const itemHTML = order.items.map(item => `<li>1x ${item.name} (${item.category})</li>`).join('');
            
            const div = document.createElement('div');
            div.className = 'order-history-item';
            div.innerHTML = `
                <h4>Order #${order.id} <span class="order-status">${order.status}</span></h4>
                <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 5px;">Date: ${order.date} | Payment: ${order.payment}</div>
                <ul>${itemHTML}</ul>
                <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 5px;">Delivering to: ${order.address}</div>
                <p>Total: ₹${order.total.toLocaleString('en-IN')}</p>
            `;
            container.appendChild(div);
        });
    }

    // Load Live Products from Server
    function loadProducts() {
        const productGrid = document.getElementById('productGrid');
        if (!productGrid) return;

        fetch('/api/products')
            .then(res => res.json())
            .then(data => {
                productGrid.innerHTML = '';
                data.forEach(product => {
                    const outOfStock = product.stock <= 0;
                    const stockText = outOfStock ? 'Out of Stock' : (product.stock < 10 ? 'Low Stock' : 'In Stock');
                    const badgeClass = outOfStock ? 'style="background: #ef4444;"' : '';
                    productGrid.innerHTML += `
                        <div class="product-card">
                            <div class="product-badge" ${badgeClass}>${stockText}</div>
                            <div class="product-img">
                                <img src="${product.img}" alt="${product.name}">
                            </div>
                            <div class="product-info">
                                <span class="category">${product.category}</span>
                                <h3>${product.name}</h3>
                                <p class="product-description">${product.description || 'Reliable backup power for everyday use.'}</p>
                                <p class="price">₹${product.price.toLocaleString('en-IN')}</p>
                                <div class="product-actions" data-id="${product.id}" data-name="${product.name}" data-category="${product.category}" data-price="${product.price}">
                                    <button class="btn btn-primary add-to-cart-dynamic" ${outOfStock ? 'disabled style="background:#ccc;color:#666;"' : ''}>${outOfStock ? 'Sold Out' : 'Add to Cart'}</button>
                                    <button class="btn btn-icon"><i class="fa-regular fa-heart"></i></button>
                                </div>
                            </div>
                        </div>
                    `;
                });

                // Attach Events to new Dynamic Buttons
                document.querySelectorAll('.add-to-cart-dynamic').forEach(button => {
                    button.addEventListener('click', (e) => {
                        e.preventDefault();
                        const parent = e.target.closest('.product-actions');
                        const productData = {
                            id: parent.dataset.id,
                            name: parent.dataset.name,
                            category: parent.dataset.category,
                            price: parseInt(parent.dataset.price, 10)
                        };

                        cart.push(productData);
                        updateCartCount();

                        const originalText = e.target.textContent;
                        e.target.textContent = "Added!";
                        e.target.style.backgroundColor = "var(--white)";
                        e.target.style.color = "var(--dark-blue)";
                        e.target.style.border = "1px solid var(--electric-green)";

                        setTimeout(() => {
                            e.target.textContent = originalText;
                            e.target.style.backgroundColor = "var(--electric-green)";
                            e.target.style.color = "var(--dark-blue)";
                            e.target.style.border = "none";
                        }, 1000);
                    });
                });
            })
            .catch(err => console.error('Error loading products:', err));
    }

    // Call on load
    loadProducts();

    // Smooth Scrolling for Anchor Links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth'
                });
                
                // Close mobile menu if open
                if (navLinks.classList.contains('active')) {
                    navLinks.classList.remove('active');
                }
            }
        });
    });
});