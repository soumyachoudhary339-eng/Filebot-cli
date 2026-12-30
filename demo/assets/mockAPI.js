// Mock API for simulating network requests
export const fetchProducts = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve([
        {
          id: 1,
          title: 'Premium Headphones',
          description: 'High-quality wireless headphones with noise cancellation and superior sound quality.',
          price: 299.99,
          image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
        },
        {
          id: 2,
          title: 'Smart Watch',
          description: 'Advanced smartwatch with health tracking, notifications, and GPS functionality.',
          price: 199.99,
          image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
        },
        {
          id: 3,
          title: 'Leather Backpack',
          description: 'Durable and stylish leather backpack perfect for work and travel.',
          price: 149.99,
          image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop',
        },
        {
          id: 4,
          title: 'Minimalist Watch',
          description: 'Elegant minimalist watch with clean design and reliable timekeeping.',
          price: 89.99,
          image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
        },
        {
          id: 5,
          title: 'Wireless Mouse',
          description: 'Ergonomic wireless mouse with customizable buttons and smooth tracking.',
          price: 49.99,
          image: 'https://images.unsplash.com/photo-1615096389397-ed78c282e89b?w=400&h=400&fit=crop',
        },
        {
          id: 6,
          title: 'Phone Stand',
          description: 'Adjustable phone stand holder for desk and bedside use.',
          price: 29.99,
          image: 'https://images.unsplash.com/photo-1586201711427-24e609a8a3f7?w=400&h=400&fit=crop',
        }
      ]);
    }, 1000); // Simulate network delay
  });
};