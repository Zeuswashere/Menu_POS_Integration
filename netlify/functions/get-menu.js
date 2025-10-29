// Netlify serverless function to fetch menu inventory from Loyverse
// This dynamically generates the menu data from Loyverse API

const LoyverseMenuFetcher = {
  // Loyverse API Configuration
  API_CONFIG: {
    BASE_URL: 'https://api.loyverse.com/v1.0',
    ACCESS_TOKEN: '197b2806872b40c6ac0ffcb67b91bb66',
    STORE_ID: 'ea4a23fd-5a99-4a30-a3bb-1c079e53fde3'
  },

  // Make API request to Loyverse
  async makeAPIRequest(endpoint, options = {}) {
    const url = `${this.API_CONFIG.BASE_URL}${endpoint}`;

    const requestOptions = {
      method: options.method || 'GET',
      headers: {
        'Authorization': `Bearer ${this.API_CONFIG.ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        ...options.headers
      }
    };

    // Add query params if provided
    if (options.params) {
      const queryString = Object.keys(options.params)
        .map(key => `${key}=${encodeURIComponent(options.params[key])}`)
        .join('&');
      url += `?${queryString}`;
    }

    const response = await fetch(url, requestOptions);

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} - ${await response.text()}`);
    }

    return response.json();
  },

  // Fetch all items from Loyverse
  async fetchAllItems() {
    console.log('🛍️ Fetching items from Loyverse...');
    const response = await this.makeAPIRequest('/items');

    if (!response.items) {
      throw new Error('No items found in API response');
    }

    console.log(`📦 Found ${response.items.length} items`);

    // Fetch categories
    let categories = {};
    try {
      console.log('📂 Fetching categories...');
      const categoriesResponse = await this.makeAPIRequest('/categories');
      if (categoriesResponse.categories) {
        categoriesResponse.categories.forEach(cat => {
          categories[cat.id] = cat.category_name;
        });
        console.log(`📂 Found ${categoriesResponse.categories.length} categories`);
      }
    } catch (catError) {
      console.log('⚠️ Could not fetch categories:', catError.message);
    }

    return {
      items: response.items,
      categories: categories
    };
  },

  // Main function to get menu data
  async getMenuData() {
    try {
      // Fetch all items and categories
      const { items, categories } = await this.fetchAllItems();

      // Process items into menu format
      console.log('🔄 Processing menu data...');

      const menuItems = [];
      const categoryNames = {};

      // Process each item
      for (const item of items) {
        if (!item.variants || item.variants.length === 0) continue;

        const variant = item.variants[0];

        // Get price from stores array or default_price
        let price = variant.default_price || variant.price || 0;
        if (variant.stores && variant.stores.length > 0) {
          // Find the price for our store
          const storePricing = variant.stores.find(s => s.store_id === this.API_CONFIG.STORE_ID);
          if (storePricing && storePricing.price !== undefined) {
            price = storePricing.price;
          }
        }

        if (price <= 0) continue; // Skip items without price

        // Get category name
        let categoryName = 'Other';
        if (item.category_id && categories[item.category_id]) {
          categoryName = categories[item.category_id];
        }

        const menuItem = {
          id: item.id,
          variant_id: variant.variant_id,
          name: item.item_name || 'Unknown Item',
          nameArabic: item.item_name || 'Unknown Item',
          price: price,
          category: categoryName,
          categoryArabic: this.translateCategory(categoryName),
          image: item.image_url || '🍽️',
          available: true, // Default to available unless inventory shows otherwise
          stock: 999 // Default stock since inventory API returns empty
        };

        menuItems.push(menuItem);

        // Track categories
        if (!categoryNames[categoryName]) {
          categoryNames[categoryName] = this.translateCategory(categoryName);
        }
      }

      const menuData = {
        last_updated: new Date().toISOString(),
        store_id: this.API_CONFIG.STORE_ID,
        categories: categoryNames,
        items: menuItems
      };

      console.log(`✅ Processed ${menuData.items.length} menu items across ${Object.keys(menuData.categories).length} categories`);
      return menuData;

    } catch (error) {
      console.error('❌ Failed to fetch menu data:', error.message);
      throw error;
    }
  },

  // Translate category names to Arabic
  translateCategory(englishName) {
    const translations = {
      'Coffee and Beverages': 'قهوة ومشروبات',
      'Bagels and Pastries': 'فطائر وحلويات',
      'Pizza': 'بيتزا',
      'Breakfast Dishes': 'أطباق إفطار',
      'Cheeses': 'أجبان',
      'Maanakeesh': 'مناقيش',
      'Donuts and Desserts': 'دونات وحلويات',
      'Additional Drinks': 'مشروبات إضافية',
      'Add-ons': 'إضافات'
    };
    return translations[englishName] || englishName;
  },

  // Fallback menu data with NO valid variant_ids (prevents ordering when Loyverse fails)
  getFallbackMenu() {
    console.log('⚠️ Using fallback menu data (items NOT orderable until Loyverse connection works)');

    return {
      items: [
        // These items are display-only when Loyverse is down
        { id: 'fallback-1', variant_id: null, name: 'V60', nameArabic: 'في 60', price: 5.33, category: 'قهوة ومشروبات', categoryArabic: 'قهوة ومشروبات', image: '☕', available: false, stock: 0 },
        { id: 'fallback-2', variant_id: null, name: 'V60 Ethiopia', nameArabic: 'في 60 إثيوبيا', price: 9.50, category: 'قهوة ومشروبات', categoryArabic: 'قهوة ومشروبات', image: '☕', available: false, stock: 0 },
        { id: 'fallback-3', variant_id: null, name: 'Cookies Simsim Medium', nameArabic: 'كوكيز سمسم متوسط', price: 15.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🍪', available: false, stock: 0 },
        { id: 'fallback-4', variant_id: null, name: 'Blue Wave', nameArabic: 'بلو ويف', price: 9.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🧁', available: false, stock: 0 }
      ],
      categories: {
        'قهوة ومشروبات': 'قهوة ومشروبات',
        'فطائر وحلويات': 'فطائر وحلويات'
      }
    };
  }
};

// Main handler for Netlify function
exports.handler = async (event, context) => {
  // Allow GET requests
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed. Use GET.' }),
    };
  }

  try {
    console.log('🍽️ Menu request received');

    // Try to fetch from Loyverse first
    let menuData;
    try {
      menuData = await LoyverseMenuFetcher.getMenuData();
      console.log('✅ Successfully fetched menu from Loyverse');
    } catch (loyalError) {
      console.error('❌ Loyverse API failed, using fallback:', loyalError.message);

      // Use fallback menu data
      menuData = LoyverseMenuFetcher.getFallbackMenu();
    }

    // Return the menu data
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=300', // Cache for 5 minutes
      },
      body: JSON.stringify(menuData),
    };

  } catch (error) {
    console.error('❌ Function error:', error.message);

    // Ultimate fallback
    const fallbackData = LoyverseMenuFetcher.getFallbackMenu();

    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=60',
      },
      body: JSON.stringify({
        ...fallbackData,
        error: `Failed to fetch menu: ${error.message}`,
        fallback: true
      }),
    };
  }
};
