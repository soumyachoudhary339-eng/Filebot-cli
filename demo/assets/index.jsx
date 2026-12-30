import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';

// CSS Module import (if using CSS modules)
// But for simplicity, we'll use global CSS as configured

// Product data with more realistic images and details
const products = [
  {
    id: 1,
    title: 'Premium Headphones',
    description: 'High-quality wireless headphones with noise cancellation and superior sound quality.',
    price: 299.99,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
    rating: 4.8,
    category: 'Electronics',
  },
  {
    id: 2,
    title: 'Smart Watch',
    description: 'Advanced smartwatch with health tracking, notifications, and GPS functionality.',
    price: 199.99,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
    rating: 4.5,
    category: 'Wearables',
  },
  {
    id: 3,
    title: 'Leather Backpack',
    description: 'Durable and stylish leather backpack perfect for work and travel.',
    price: 149.99,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop',
    rating: 4.7,
    category: 'Accessories',
  },
  {
    id: 4,
    title: 'Minimalist Watch',
    description: 'Elegant minimalist watch with clean design and reliable timekeeping.',
    price: 89.99,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
    rating: 4.6,
    category: 'Accessories',
  },
  {
    id: 5,
    title: 'Wireless Mouse',
    description: 'Ergonomic wireless mouse with customizable buttons and smooth tracking.',
    price: 49.99,
    image: 'https://images.unsplash.com/photo-1615096389397-ed78c282e89b?w=400&h=400&fit=crop',
    rating: 4.4,
    category: 'Electronics',
  },
  {
    id: 6,
    title: 'Phone Stand',
    description: 'Adjustable phone stand holder for desk and bedside use.',
    price: 29.99,
    image: 'https://images.unsplash.com/photo-1586201711427-24e609a8a3f7?w=400&h=400&fit=crop',
    rating: 4.9,
    category: 'Accessories',
  },
  {
    id: 7,
    title: 'Noise Cancelling Earbuds',
    description: 'Compact true wireless earbuds with active noise cancellation.',
    price: 159.99,
    image: 'https://images.unsplash.com/photo-1590658006407-6bf8c85d4f4a?w=400&h=400&fit=crop',
    rating: 4.7,
    category: 'Electronics',
  },
  {
    id: 8,
    title: 'Yoga Mat',
    description: 'Premium yoga mat with non-slip surface and carrying strap.',
    price: 39.99,
    image: 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b0?w=400&h=400&fit=crop',
    rating: 4.8,
    category: 'Fitness',
  }
];

// Utility functions
const formatPrice = (price) => `$${price.toFixed(2)}`;

// Cart Component - Enhanced with quantity management
const Cart = ({ cart, removeFromCart, clearCart, updateQuantity }) => {
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity || item.price), 0);
  
  return (
    <div className="cart-sidebar open">
      <div className="cart-header">
        <h3 className="cart-title">
          <i className="fas fa-shopping-cart"></i> Shopping Cart
        </h3>
    
      </div>
      
      {cart.length === 0 ? (
        <div className="empty-cart">
          <i className="fas fa-shopping-bag"></i>
          <p>Your cart is empty</p>
          <p>Add items to get started!</p>
        </div>
      ) : (
        <>
          <div className="cart-items">
            {cart.map((item) => (
              <div key={item.id} className="cart-item">
                <div className="cart-item-info">
                  <div className="cart-item-title">{item.title}</div>
                  <div className="cart-item-price">{formatPrice(item.price)}</div>
                </div>
                <div className="cart-item-quantity">
                  <button 
                    onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                    className="quantity-btn"
                  >
                    <i className="fas fa-minus"></i>
                  </button>
                  <span>{item.quantity || 1}</span>
                  <button 
                    onClick={() => updateQuantity(item.id, (item.quantity || 1) + 1)}
                    className="quantity-btn"
                  >
                    <i className="fas fa-plus"></i>
                  </button>
                </div>
                <button 
                  onClick={() => removeFromCart(item.id)}
                  className="cart-item-remove"
                >
                  <i className="fas fa-trash-alt"></i> Remove
                </button>
              </div>
            ))}
          </div>
          <div className="cart-summary">
            <div className="cart-subtotal">
              <span>Subtotal:</span>
              <span>{formatPrice(total)}</span>
            </div>
            <div className="cart-tax">
              <span>Tax (10%):</span>
              <span>{formatPrice(total * 0.1)}</span>
            </div>
            <div className="cart-total">
              <span>Total:</span>
              <span>{formatPrice(total * 1.1)}</span>
            </div>
          </div>
          <button onClick={clearCart} className="btn btn-danger btn-block">
            <i className="fas fa-trash"></i> Clear Cart
          </button>
          <button className="btn btn-primary btn-block cart-checkout">
            <i className="fas fa-credit-card"></i> Checkout - {formatPrice(total * 1.1)}
          </button>
        </>
      )}
    </div>
  );
};

// Product Card Component with Quick View
const ProductCard = ({ product, addToCart }) => {
  const [showQuickView, setShowQuickView] = useState(false);
  
  return (
    <div className="product-card">
      <div className="product-image-wrapper">
        <img src={product.image} alt={product.title} className="product-image" />
        <div className="product-overlay">
          <button onClick={() => setShowQuickView(true)} className="quick-view">
            <i className="fas fa-search"></i> Quick View
          </button>
        </div>
      </div>
      <div className="product-info">
        <div className="product-header">
          <h3 className="product-title">{product.title}</h3>
          <span className="product-category">{product.category}</span>
        </div>
        <div className="rating">
          {Array.from({ length: 5 }, (_, i) => (
            <i key={i} className={`fas fa-star ${i < Math.floor(product.rating) ? 'filled' : ''}`}></i>
          ))}
          <span className="rating-count">({product.rating})</span>
        </div>
        <p className="product-description">{product.description}</p>
        <div className="product-price">{formatPrice(product.price)}</div>
        <button onClick={() => addToCart(product)} className="btn btn-primary">
          <i className="fas fa-cart-plus"></i> Add to Cart
        </button>
      </div>
      {showQuickView && (
        <div className="quick-view-modal">
          <div className="quick-view-content">
            <button onClick={() => setShowQuickView(false)} className="modal-close">
              <i className="fas fa-times"></i>
            </button>
            <div className="modal-product-info">
              <img src={product.image} alt={product.title} className="modal-product-image" />
              <div className="modal-details">
                <h2>{product.title}</h2>
                <div className="modal-rating">
                  {Array.from({ length: 5 }, (_, i) => (
                    <i key={i} className={`fas fa-star ${i < Math.floor(product.rating) ? 'filled' : ''}`}></i>
                  ))}
                  <span>{product.rating} Rating</span>
                </div>
                <p className="modal-description">{product.description}</p>
                <div className="modal-price">{formatPrice(product.price)}</div>
                <div className="quantity-selector">
                  <label>Quantity:</label>
                  <div className="quantity-controls">
                    <button className="quantity-btn">1</button>
                    <span className="quantity-display">1</span>
                    <button className="quantity-btn">+</button>
                  </div>
                </div>
                <button onClick={() => addToCart(product)} className="btn btn-primary btn-block">
                  <i className="fas fa-cart-plus"></i> Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Header Component
const Header = ({ cart, setIsCartOpen, totalItems }) => {
  return (
    <header>
      <div className="header-container">
        <a href="/" className="logo">
          <i className="fas fa-store"></i> ProductStore
        </a>
        <nav>
          <ul>
            <li><a href="/">Home</a></li>
            <li><a href="/products">Products</a></li>
            <li><a href="/about">About</a></li>
            <li><a href="/contact">Contact</a></li>
          </ul>
        </nav>
        <button 
          onClick={setIsCartOpen}
          className="cart-toggle"
        >
          <i className="fas fa-shopping-cart cart-icon"></i>
          {totalItems > 0 && (
            <span className="cart-badge">{totalItems}</span>
          )}
        </button>
      </div>
    </header>
  );
};

// Main Product Component
const Product = () => {
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  const addToCart = (product) => {
    const existingItem = cart.find((item) => item.id === product.id);
    if (existingItem) {
      setCart(cart.map((item) => 
        item.id === product.id 
          ? { ...item, quantity: (item.quantity || 1) + 1 }
          : item
      ));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
    setIsCartOpen(true);
  };
  
  const removeFromCart = (id) => {
    setCart(cart.filter((item) => item.id !== id));
  };
  
  const updateQuantity = (id, quantity) => {
    if (quantity < 1) return;
    setCart(cart.map((item) => 
      item.id === id 
        ? { ...item, quantity }
        : item
    ));
  };
  
  const clearCart = () => {
    setCart([]);
  };
  
  const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
  
  return (
    <div className="main-container">
      <Header cart={cart} setIsCartOpen={() => setIsCartOpen(!isCartOpen)} totalItems={totalItems} />
      
      <main>
        <section className="hero">
          <h2>Welcome to ProductStore</h2>
          <p>Discover amazing products that enhance your life</p>
        </section>
        
        <section className="features">
          <div className="feature">
            <i className="fas fa-shipping-fast"></i>
            <h3>Fast Shipping</h3>
            <p>Quick delivery to your doorstep</p>
          </div>
          <div className="feature">
            <i className="fas fa-headphones"></i>
            <h3>24/7 Support</h3>
            <p>Always here to help</p>
          </div>
          <div className="feature">
            <i className="fas fa-shopping-cart"></i>
            <h3>Easy Returns</h3>
            <p>Hassle-free return policy</p>
          </div>
        </section>
        
        <section className="products">
          <h2>Featured Products</h2>
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} addToCart={addToCart} />
            ))}
          </div>
        </section>
      </main>
      
      <footer>
        <p>&copy; 2024 ProductStore. All rights reserved.</p>
        <p>
          <a href="/">Home</a> | <a href="/about">About</a> | <a href="/contact">Contact</a>
        </p>
      </footer>
      
      {isCartOpen && (
        <Cart 
          cart={cart} 
          removeFromCart={removeFromCart} 
          clearCart={clearCart} 
          updateQuantity={updateQuantity}
        />
      )}
    </div>
  );
};

// Loading Component
const Loading = () => (
  <div className="loading">
    <div className="spinner"></div>
  </div>
);

// App Component with Router
const App = () => {
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    // Simulate loading
    setTimeout(() => {
      setIsLoading(false);
    }, 1000);
  }, []);
  
  return isLoading ? <Loading /> : <Product />;
};

// Render the React app
ReactDOM.render(
  <React.StrictMode>
    <App />
    
    {/* Modal container for quick view */}
    <div id="modal-root"></div>
  </React.StrictMode>,
  document.getElementById('root')
);