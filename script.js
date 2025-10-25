// =========================
// Global Variables
// =========================
let products = [];
let cart = JSON.parse(localStorage.getItem("cart")) || [];
let categories = [];
let currentProductId = null; // Added to track product ID for modal actions

// =========================
// DOM Elements
// =========================
const homeSection = document.getElementById("home");
const cartSection = document.getElementById("cart");
const checkoutSection = document.getElementById("checkout");
const productsContainer = document.getElementById("products");
const cartItemsContainer = document.getElementById("cart-items");
const checkoutItemsContainer = document.getElementById("checkout-items");
const cartCount = document.getElementById("cart-count");
const cartTotal = document.getElementById("cart-total");
const checkoutTotal = document.getElementById("checkout-total");
const loadingSpinner = document.getElementById("loading-spinner");
const checkoutForm = document.getElementById("checkout-form");
// Assuming you have these selectors from the HTML
const searchInput = document.querySelector('.simple-search .search-input');
const categorySelect = document.querySelector('.category-select');


// =========================
// Initialize
// =========================
document.addEventListener("DOMContentLoaded", () => {
  fetchProducts();
  updateCartDisplay();
  showPage("home");
  
  // Attach event listeners for filtering/searching
  if (searchInput && categorySelect) {
      searchInput.addEventListener('input', filterAndSearchProducts);
      categorySelect.addEventListener('change', filterAndSearchProducts);
  }
});

// =========================
// Fetch Products from API
// =========================
async function fetchProducts() {
  loadingSpinner.style.display = "block";
  productsContainer.innerHTML = "";

  try {
    const response = await fetch("https://fakestoreapi.com/products");
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    products = await response.json();

    // Extract categories
    categories = [...new Set(products.map((p) => p.category))];
    populateCategoryFilter(categories); // Populate the filter dropdown
    displayProducts(products);
  } catch (error) {
    console.error("Error fetching products:", error);
    productsContainer.innerHTML = `
      <div class="error-message text-center mt-4">
        <p>😕 Oops! Something went wrong while loading the products.</p>
        <button class="btn btn-primary mt-3" onclick="fetchProducts()">Try Again</button>
      </div>
    `;
  } finally {
    setTimeout(() => {
      loadingSpinner.style.display = "none";
    }, 500);
  }
}

// Helper to populate the category filter
function populateCategoryFilter(categories) {
    if (!categorySelect) return;
    categorySelect.innerHTML = '<option value="">All Categories</option>';
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        // Capitalize first letter for display
        option.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
        categorySelect.appendChild(option);
    });
}

// Function for searching and filtering
function filterAndSearchProducts() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const selectedCategory = categorySelect.value;
    
    const filtered = products.filter(product => {
        const matchesSearch = product.title.toLowerCase().includes(searchTerm) || 
                              product.description.toLowerCase().includes(searchTerm);
        
        const matchesCategory = selectedCategory === "" || product.category === selectedCategory;
        
        return matchesSearch && matchesCategory;
    });
    
    displayProducts(filtered);
    
    if (filtered.length === 0) {
        productsContainer.innerHTML = `
            <div class="text-center w-100 mt-5">
                <p class="lead">No products found matching your criteria.</p>
            </div>
        `;
    }
}


// =========================
// Display Products - FIX APPLIED HERE
// =========================
function displayProducts(prods) {
  productsContainer.innerHTML = "";

  prods.forEach((product) => {
    // FIX: Removed Bootstrap col and card classes to use custom CSS grid/card styles
    const productCard = document.createElement("div");
    productCard.className = "product-card";

    productCard.innerHTML = `
      <div class="card-image-container">
        <img src="${product.image}" class="card-img-top" alt="${product.title}">
      </div>
      <div class="card-body">
          <span class="card-category">${product.category}</span>
          <h5 class="card-title" title="${product.title}">${product.title}</h5>
          <p class="card-text">$${product.price.toFixed(2)}</p>
          <div class="card-actions">
            <button class="btn btn-primary" onclick="addToCart(${product.id})">
                <i class="fas fa-shopping-cart me-1"></i> Add
            </button>
            <button class="btn btn-outline-primary" onclick="viewDetails(${product.id})">
                Details
            </button>
          </div>
      </div>
    `;
    productsContainer.appendChild(productCard);
  });
}

// =========================
// Add to Cart
// =========================
function addToCart(id) {
  const existing = cart.find((item) => item.id === id);
  if (existing) {
    existing.quantity++;
  } else {
    cart.push({ id, quantity: 1 });
  }
  saveCart();
  updateCartDisplay();
  
  // Close modal if item added from details view
  const modalElement = document.getElementById("productModal");
  const modal = bootstrap.Modal.getInstance(modalElement);
  if (modal) {
      modal.hide();
  }
}

// =========================
// View Product Details (Modal)
// =========================
function viewDetails(id) {
  const product = products.find((p) => p.id === id);
  if (!product) return;
  
  currentProductId = product.id; 

  document.getElementById("modal-title").textContent = product.title;
  document.getElementById("modal-image").src = product.image;
  document.getElementById("modal-description").textContent = product.description;
  document.getElementById("modal-price").textContent = product.price.toFixed(2); // Formatted price
  document.getElementById("modal-category").textContent = product.category;

  new bootstrap.Modal(document.getElementById("productModal")).show();
}

// =========================
// Update Cart Display
// =========================
function updateCartDisplay() {
  cartCount.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartItemsContainer.innerHTML = "";
  checkoutItemsContainer.innerHTML = "";
  let total = 0;

  cart.forEach((item) => {
    const product = products.find((p) => p.id === item.id);
    if (!product) return;

    total += product.price * item.quantity;

    // Cart Items (with quantity controls) - Enhanced styling
    const itemDiv = document.createElement("div");
    itemDiv.className = "d-flex justify-content-between align-items-center p-2 mb-2 border rounded shadow-sm";
    itemDiv.innerHTML = `
      <div class="d-flex align-items-center">
        <img src="${product.image}" alt="${product.title}" style="width: 60px; height: 60px; object-fit: contain;">
        <div class="ms-3">
            <p class="mb-0 fw-bold">${product.title}</p>
            <p class="mb-0 text-muted small">$${product.price.toFixed(2)}</p>
        </div>
      </div>
      <div class="text-end">
        <span class="me-2 fw-bold text-primary">$${(product.price * item.quantity).toFixed(2)}</span>
        <div class="btn-group btn-group-sm mt-1" role="group">
            <button class="btn btn-secondary" onclick="changeQuantity(${item.id}, -1)">-</button>
            <span class="btn btn-light border" style="width: 30px; cursor: default;">${item.quantity}</span>
            <button class="btn btn-secondary" onclick="changeQuantity(${item.id}, 1)">+</button>
            <button class="btn btn-danger ms-2" onclick="removeFromCart(${item.id})">
                <i class="fas fa-trash-alt"></i>
            </button>
        </div>
      </div>
    `;
    cartItemsContainer.appendChild(itemDiv);

    // Checkout Items (display only)
    const checkoutItem = document.createElement("div");
    checkoutItem.className = "d-flex justify-content-between align-items-center p-2 mb-2 border-bottom";
    checkoutItem.innerHTML = `
        <div class="d-flex align-items-center">
            <img src="${product.image}" alt="${product.title}" style="width: 40px; height: 40px; object-fit: contain;">
            <span class="ms-2">${product.title}</span>
        </div>
        <span>$${product.price.toFixed(2)} x ${item.quantity} = $<span class="fw-bold">${(product.price * item.quantity).toFixed(2)}</span></span>
    `;
    checkoutItemsContainer.appendChild(checkoutItem);
  });
  
  if (cart.length === 0) {
      cartItemsContainer.innerHTML = '<p class="text-center text-muted mt-4">Your cart is empty. Start shopping!</p>';
      checkoutItemsContainer.innerHTML = '<p class="text-center text-muted mt-4">Your cart is empty. Nothing to checkout.</p>';
  }

  cartTotal.textContent = total.toFixed(2);
  checkoutTotal.textContent = total.toFixed(2);
}

// =========================
// Change Quantity
// =========================
function changeQuantity(id, delta) {
  const item = cart.find((i) => i.id === id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) removeFromCart(id);
  saveCart();
  updateCartDisplay();
}

// =========================
// Remove from Cart
// =========================
function removeFromCart(id) {
  cart = cart.filter((item) => item.id !== id);
  saveCart();
  updateCartDisplay();
}

// =========================
// Save Cart to localStorage
// =========================
function saveCart() {
  localStorage.setItem("cart", JSON.stringify(cart));
}

// =========================
// Show Page (Simulate Routing)
// =========================
function showPage(page) {
  [homeSection, cartSection, checkoutSection].forEach((sec) =>
    sec.classList.add("d-none")
  );
  document.getElementById(page).classList.remove("d-none");
}

// =========================
// Checkout Form Submit
// =========================
checkoutForm.addEventListener("submit", (e) => {
  e.preventDefault();
  alert("🎉 Order submitted successfully!");
  cart = [];
  saveCart();
  updateCartDisplay();
  showPage("home");
  checkoutForm.reset();
});