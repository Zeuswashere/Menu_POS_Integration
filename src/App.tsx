import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Minus, Check, X, AlertCircle, Loader2 } from 'lucide-react';
import { submitOrder, type OrderData } from './utils/api';

interface MenuItem {
  id: string;
  variant_id: string;
  name: string;
  nameArabic: string;
  price: number;
  category: string;
  categoryArabic: string;
  image: string;
  available: boolean;
  stock: number;
}

interface CartItem extends MenuItem {
  quantity: number;
}

type OrderStatus = 'submitting' | 'success' | null;

const App = () => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderStatus, setOrderStatus] = useState<OrderStatus>(null);
  const [tableNumber, setTableNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [customerNotes, setCustomerNotes] = useState('');

  // Load menu data (try from API first, then fallback to hardcoded)
  const loadMenuData = async (): Promise<{items: MenuItem[]}> => {
    try {
      // Try to load from Netlify function first
      const response = await fetch('/api/get-menu');
      if (response.ok) {
        const menuData = await response.json();
        console.log('Using menu from Loyverse API');
        return menuData;
      }
    } catch (error) {
      console.log('Menu API failed, using hardcoded menu:', (error as Error).message);
    }

    // Fallback to hardcoded menu with correct prices and appetizing icons
    return {
      items: [
        // Coffee and Beverages
        { id: '1', variant_id: 'var-001', name: 'V60', nameArabic: 'في 60', price: 5.33, category: 'قهوة ومشروبات', categoryArabic: 'قهوة ومشروبات', image: '☕', available: true, stock: 50 },
        { id: '2', variant_id: 'var-002', name: 'V60 Ethiopia', nameArabic: 'في 60 إثيوبيا', price: 9.50, category: 'قهوة ومشروبات', categoryArabic: 'قهوة ومشروبات', image: '☕', available: true, stock: 45 },
        { id: '3', variant_id: 'var-003', name: 'V60 El Salvador', nameArabic: 'في 60 السلفادور', price: 15.20, category: 'قهوة ومشروبات', categoryArabic: 'قهوة ومشروبات', image: '☕', available: true, stock: 40 },
        { id: '4', variant_id: 'var-004', name: 'V60 Uganda', nameArabic: 'في 60 أوغندا', price: 10.00, category: 'قهوة ومشروبات', categoryArabic: 'قهوة ومشروبات', image: '☕', available: true, stock: 35 },
        { id: '5', variant_id: 'var-005', name: 'Iced Spanish Latte', nameArabic: 'آيس سبانيش لاتيه', price: 10.00, category: 'قهوة ومشروبات', categoryArabic: 'قهوة ومشروبات', image: '🧊', available: true, stock: 30 },
        { id: '6', variant_id: 'var-006', name: 'Iced V60', nameArabic: 'آيس في 60', price: 10.00, category: 'قهوة ومشروبات', categoryArabic: 'قهوة ومشروبات', image: '🧊', available: true, stock: 25 },
        { id: '7', variant_id: 'var-007', name: 'Iced Caramel Latte / Frappuccino', nameArabic: 'آيس كراميل لاتيه / فرابتشينو', price: 10.50, category: 'قهوة ومشروبات', categoryArabic: 'قهوة ومشروبات', image: '🥤', available: true, stock: 20 },
        { id: '8', variant_id: 'var-008', name: 'Americano', nameArabic: 'أمريكانو', price: 15.00, category: 'قهوة ومشروبات', categoryArabic: 'قهوة ومشروبات', image: '☕', available: true, stock: 40 },
        { id: '9', variant_id: 'var-009', name: 'Iced Pistachio Latte', nameArabic: 'آيس فستاشيو لاتيه', price: 10.50, category: 'قهوة ومشروبات', categoryArabic: 'قهوة ومشروبات', image: '🥜', available: true, stock: 15 },
        { id: '10', variant_id: 'var-010', name: 'Cappuccino', nameArabic: 'كابتشينو', price: 15.00, category: 'قهوة ومشروبات', categoryArabic: 'قهوة ومشروبات', image: '☕', available: true, stock: 35 },

        // Pastries and Desserts - All with delicious, appetizing icons
        { id: '11', variant_id: 'var-011', name: 'Cookies Simsim Medium', nameArabic: 'كوكيز سمسم متوسط', price: 15.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🍪', available: true, stock: 50 },
        { id: '12', variant_id: 'var-012', name: 'Blue Wave', nameArabic: 'بلو ويف', price: 9.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🧁', available: true, stock: 20 },
        { id: '13', variant_id: 'var-013', name: 'Sweet Roll', nameArabic: 'رول حلو', price: 6.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🍥', available: true, stock: 30 },
        { id: '14', variant_id: 'var-014', name: 'Cinnabon', nameArabic: 'سينابون', price: 9.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🍩', available: true, stock: 25 },
        { id: '15', variant_id: 'var-015', name: 'Assorted Boat Pies', nameArabic: 'فطائر قوارب مشكلة', price: 6.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🥖', available: true, stock: 40 },
        { id: '16', variant_id: 'var-016', name: 'Mini Cheese Pies', nameArabic: 'فطاير جبن صغيرة', price: 6.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🫓', available: true, stock: 60 },
        { id: '17', variant_id: 'var-017', name: 'Cheese Pie', nameArabic: 'فطيرة جبن', price: 6.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🥧', available: true, stock: 35 },
        { id: '18', variant_id: 'var-018', name: 'Thyme Pie', nameArabic: 'فطيرة زعتر', price: 6.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🥖', available: true, stock: 45 },
        { id: '19', variant_id: 'var-019', name: 'Labneh Pie', nameArabic: 'فطيرة لبنة', price: 6.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🥧', available: true, stock: 30 },
        { id: '20', variant_id: 'var-020', name: 'School Fatar Cheese', nameArabic: 'فطيرة مدرسية جبن', price: 6.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🥯', available: true, stock: 50 },
        { id: '21', variant_id: 'var-021', name: 'Ramco Cake Box', nameArabic: 'علبة كيك رامكو', price: 9.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🎂', available: true, stock: 15 },
        { id: '22', variant_id: 'var-022', name: 'Brown Chocolate Cake', nameArabic: 'كيك شوكولاتة بني', price: 9.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🍫', available: true, stock: 20 },
        { id: '23', variant_id: 'var-023', name: 'Marble Cake', nameArabic: 'كيك ماربل', price: 9.00, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🥧', available: true, stock: 18 },
        { id: '24', variant_id: 'var-024', name: 'Pastry Cheese', nameArabic: 'فطيرة جبن', price: 1.75, category: 'فطائر وحلويات', categoryArabic: 'فطائر وحلويات', image: '🥧', available: true, stock: 50 },

        // Pizza
        { id: '25', variant_id: 'var-025', name: 'Vegetable Pizza', nameArabic: 'بيتزا خضار', price: 12.00, category: 'بيتزا', categoryArabic: 'بيتزا', image: '🍕', available: true, stock: 25 },
        { id: '26', variant_id: 'var-026', name: 'Pizza & Vegetables', nameArabic: 'بيتزا بالخضار', price: 9.00, category: 'بيتزا', categoryArabic: 'بيتزا', image: '🍕', available: true, stock: 28 },
        { id: '27', variant_id: 'var-027', name: 'Meat Pizza', nameArabic: 'بيتزا لحم', price: 3.00, category: 'بيتزا', categoryArabic: 'بيتزا', image: '🍖', available: true, stock: 22 },
        { id: '28', variant_id: 'var-028', name: 'Margarita', nameArabic: 'مارغريتا', price: 9.00, category: 'بيتزا', categoryArabic: 'بيتزا', image: '🍕', available: true, stock: 26 },

        // Breakfast Dishes
        { id: '29', variant_id: 'var-029', name: 'Egg', nameArabic: 'بيض', price: 6.00, category: 'أطباق إفطار', categoryArabic: 'أطباق إفطار', image: '🥚', available: true, stock: 60 },
        { id: '30', variant_id: 'var-030', name: 'Egg with Cheese', nameArabic: 'بيض بالجبن', price: 6.50, category: 'أطباق إفطار', categoryArabic: 'أطباق إفطار', image: '🥚', available: true, stock: 45 },

        // Cheeses
        { id: '31', variant_id: 'var-031', name: 'Cheese', nameArabic: 'جبن', price: 6.00, category: 'أجبان', categoryArabic: 'أجبان', image: '🧀', available: true, stock: 40 },
        { id: '32', variant_id: 'var-032', name: 'Extreme Cheese', nameArabic: 'جبن إكستريم', price: 9.00, category: 'أجبان', categoryArabic: 'أجبان', image: '🧀', available: true, stock: 30 },
        { id: '33', variant_id: 'var-033', name: 'Akkawi Cheese', nameArabic: 'جبن عكاوي', price: 15.00, category: 'أجبان', categoryArabic: 'أجبان', image: '🧀', available: true, stock: 35 },

        // Manakeesh - Using sandwich emoji for meat items
        { id: '34', variant_id: 'var-034', name: 'Labneh Manakeesh', nameArabic: 'مناقيش لبنة', price: 6.00, category: 'مناقيش', categoryArabic: 'مناقيش', image: '🥖', available: true, stock: 70 },
        { id: '35', variant_id: 'var-035', name: 'Labneh with Thyme Manakeesh', nameArabic: 'مناقيش لبنة بالزعتر', price: 6.00, category: 'مناقيش', categoryArabic: 'مناقيش', image: '🥖', available: true, stock: 65 },
        { id: '36', variant_id: 'var-036', name: 'Labneh with Honey Manakeesh', nameArabic: 'مناقيش لبنة بالعسل', price: 6.00, category: 'مناقيش', categoryArabic: 'مناقيش', image: '🍯', available: true, stock: 55 },
        { id: '37', variant_id: 'var-037', name: 'Meat with Cheese Manakeesh', nameArabic: 'مناقيش لحم وجبنة', price: 9.00, category: 'مناقيش', categoryArabic: 'مناقيش', image: '🥪', available: true, stock: 45 },
        { id: '38', variant_id: 'var-038', name: 'Meat with Dough', nameArabic: 'لحم بالعجين', price: 9.00, category: 'مناقيش', categoryArabic: 'مناقيش', image: '🥪', available: true, stock: 35 },
        { id: '39', variant_id: 'var-039', name: 'Meat with Cheese and Vegetables', nameArabic: 'لحم بالجبن والخضار', price: 9.00, category: 'مناقيش', categoryArabic: 'مناقيش', image: '🥪', available: true, stock: 30 },

        // Donuts
        { id: '40', variant_id: 'var-040', name: 'Donut & Donut White Chocolate', nameArabic: 'دونات بالشوكولاتة البيضاء', price: 9.00, category: 'دونات وحلويات', categoryArabic: 'دونات وحلويات', image: '🍩', available: true, stock: 80 },
        { id: '41', variant_id: 'var-041', name: 'Classic Donut', nameArabic: 'دونات كلاسيك', price: 6.00, category: 'دونات وحلويات', categoryArabic: 'دونات وحلويات', image: '🍩', available: true, stock: 90 },

        // Additional Beverages & Extras
        { id: '42', variant_id: 'var-042', name: 'Rose Island', nameArabic: 'روز آيلاند', price: 9.00, category: 'مشروبات إضافية', categoryArabic: 'مشروبات إضافية', image: '🍃', available: true, stock: 50 },
        { id: '43', variant_id: 'var-043', name: 'Zatar', nameArabic: 'زعتر', price: 6.00, category: 'إضافات', categoryArabic: 'إضافات', image: '🌿', available: true, stock: 100 },
        { id: '44', variant_id: 'var-044', name: 'Spinach', nameArabic: 'سبانخ', price: 6.00, category: 'إضافات', categoryArabic: 'إضافات', image: '🥬', available: true, stock: 80 }
      ]
    };
  };

  // Get table number from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const table = params.get('table') || '1';
    setTableNumber(table);
    loadMenu();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadMenu = async () => {
    setLoading(true);
    try {
      const data = await loadMenuData();
      setMenuItems(data.items);
    } catch (error) {
      console.error('Failed to load menu:', error);
      // Fallback to static data
      try {
        const fallbackData = await loadMenuData();
        setMenuItems(fallbackData.items);
      } catch (fallbackError) {
        console.error('Fallback menu loading failed:', fallbackError);
        setMenuItems([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (item: MenuItem) => {
    if (!item.available) return;

    const existingItem = cart.find(cartItem => cartItem.id === item.id);
    if (existingItem) {
      if (existingItem.quantity >= item.stock) return;
      setCart(cart.map(cartItem =>
        cartItem.id === item.id
          ? { ...cartItem, quantity: cartItem.quantity + 1 }
          : cartItem
      ));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
  };

  const removeFromCart = (itemId: string) => {
    const existingItem = cart.find(cartItem => cartItem.id === itemId);
    if (existingItem && existingItem.quantity === 1) {
      setCart(cart.filter(cartItem => cartItem.id !== itemId));
    } else if (existingItem) {
      setCart(cart.map(cartItem =>
        cartItem.id === itemId
          ? { ...cartItem, quantity: cartItem.quantity - 1 }
          : cartItem
      ));
    }
  };

  const calculateTotal = () => {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2);
  };

  const handlePlaceOrder = () => {
    if (cart.length === 0) return;
    setShowConfirmation(true);
  };

  const confirmOrder = async () => {
    setOrderStatus('submitting');

    try {
      // Prepare order data for Netlify function
      const orderData: OrderData = {
        table: tableNumber,
        items: cart.map(item => ({
          variant_id: item.variant_id,
          name: item.nameArabic,
          quantity: item.quantity,
          price: Math.round(item.price * 10), // Adjusted for Loyverse pricing
        })),
        total: Math.round(parseFloat(calculateTotal()) * 100),
        notes: customerNotes.trim(),
        timestamp: new Date().toISOString(),
      };

      console.log('📤 Sending order data to Netlify function:', orderData);

      // Send to Netlify function (no CORS issues!)
      const result = await submitOrder(orderData);

      console.log('✅ SUCCESS! Order processed by Netlify function:', result);

      // Show success message
      setOrderStatus('success');
      setCart([]);
      setCustomerNotes('');

      setTimeout(() => {
        setShowConfirmation(false);
        setOrderStatus(null);
      }, 3000);

    } catch (error) {
      console.error('❌ Order failed:', (error as Error).message);

      // Show error to user
      alert('Failed to send order. Please try again or ask staff for help.');

      setOrderStatus(null);
      setShowConfirmation(false);
    }
  };

  const cancelOrder = () => {
    setShowConfirmation(false);
    setOrderStatus(null);
  };

  const categories = Array.from(new Set(menuItems.map(item => item.category)));

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-pink-100 flex items-center justify-center" dir="rtl">
        <div className="text-center">
          <div className="relative inline-block">
            <div className="absolute inset-0 bg-pink-300 rounded-full animate-ping opacity-20"></div>
            <div className="relative bg-gradient-to-br from-pink-400 to-purple-500 p-4 rounded-full shadow-lg">
              <Loader2 className="w-12 h-12 animate-spin text-white" />
            </div>
          </div>
          <p className="text-purple-700 font-medium mt-4 text-lg">جاري تحميل القائمة...</p>
        </div>
      </div>
    );
  }

  const initiateOAuth = async () => {
    // Redirect to OAuth authorization endpoint
    window.location.href = '/.netlify/functions/oauth-authorize';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-pink-100 pb-32" dir="rtl">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm shadow-xl sticky top-0 z-40 border-b-4 border-pink-300">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="text-center flex-1">
              <div className="mb-4">
                <img
                  src="/logo.png"
                  alt="Pastry Lovers"
                  className="h-16 w-auto mx-auto drop-shadow-lg"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                    ((e.target as HTMLElement).nextElementSibling as HTMLElement).style.display = 'block';
                  }}
                />
                <h1 className="text-4xl font-bold bg-gradient-to-r from-pink-500 via-purple-500 to-pink-600 bg-clip-text text-transparent text-center hidden">
                  Pastry Lovers
                </h1>
              </div>
              <div className="bg-gradient-to-r from-purple-400 to-pink-400 h-1 w-32 mx-auto rounded-full"></div>
              <p className="text-sm text-purple-700 font-medium mt-2 bg-purple-50 inline-block px-3 py-1 rounded-full">
                طاولة {tableNumber} 🧸
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* OAuth Login Button */}
              <button
                onClick={initiateOAuth}
                className="bg-gradient-to-r from-blue-400 to-indigo-500 text-white px-4 py-2 rounded-xl font-semibold text-sm hover:from-blue-500 hover:to-indigo-600 transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
                title="Log in with Loyverse"
              >
                🔐 Connect to Loyverse
              </button>
              {/* Shopping Cart */}
              <div className="relative">
                <div className="bg-gradient-to-r from-pink-400 to-purple-500 p-3 rounded-xl shadow-lg hover:shadow-xl transition-shadow">
                  <ShoppingCart className="w-6 h-6 text-white" />
                </div>
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-gradient-to-r from-pink-500 to-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold shadow-lg animate-bounce">
                    {cart.reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Items */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        {categories.map(category => (
          <div key={category} className="mb-10">
            <div className="relative mb-6">
              <div className="absolute -top-6 left-1/2 transform -translate-x-1/2">
                <span className="text-2xl animate-bounce">✨</span>
              </div>
              <div className="bg-gradient-to-r from-pink-200 via-purple-200 to-pink-300 rounded-2xl p-4 shadow-lg border-2 border-pink-300">
                <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-700 to-pink-600 bg-clip-text text-transparent text-right mb-2">
                  {menuItems.find(item => item.category === category)?.categoryArabic || category}
                </h2>
                <div className="flex justify-center space-x-2 rtl:space-x-reverse">
                  <div className="w-8 h-1 bg-pink-400 rounded-full"></div>
                  <div className="w-12 h-1 bg-purple-500 rounded-full"></div>
                  <div className="w-8 h-1 bg-pink-400 rounded-full"></div>
                </div>
              </div>
            </div>
            <div className="grid gap-4">
              {menuItems.filter(item => item.category === category).map(item => (
                <div
                  key={item.id}
                  className={`bg-gradient-to-br from-white to-pink-50 rounded-xl shadow-lg p-5 transition-all border-2 border-transparent hover:border-pink-200 hover:shadow-xl transform hover:scale-105 ${
                    !item.available ? 'opacity-60 grayscale' : ''
                  }`}
                >
                  <div className="flex items-center justify-between flex-row-reverse">
                    <div className="flex items-center gap-4 flex-1 flex-row-reverse">
                      <div className="relative">
                        <div className="text-5xl bg-gradient-to-br from-pink-200 to-purple-200 p-3 rounded-2xl shadow-md">
                          {item.image}
                        </div>
                        {!item.available && (
                          <div className="absolute -top-2 -right-2 bg-gradient-to-r from-red-400 to-pink-500 text-white text-xs px-2 py-1 rounded-full font-bold">
                            ❌
                          </div>
                        )}
                      </div>
                      <div className="flex-1 text-right">
                        <h3 className="font-bold text-purple-800 text-lg mb-1 flex items-center gap-2 flex-row-reverse">
                          {item.available && <span className="text-pink-500">🌟</span>}
                          {item.nameArabic}
                        </h3>
                        <div className="bg-gradient-to-r from-yellow-200 to-yellow-100 inline-block px-3 py-1 rounded-full">
                          <p className="text-amber-800 font-bold text-sm">ريال {item.price.toFixed(2)}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {cart.find(cartItem => cartItem.id === item.id) ? (
                        <div className="flex items-center gap-2 bg-gradient-to-r from-pink-100 to-purple-100 rounded-xl px-3 py-2 shadow-md">
                          <button
                            onClick={() => addToCart(item)}
                            disabled={(cart.find(cartItem => cartItem.id === item.id)?.quantity || 0) >= item.stock}
                            className="w-9 h-9 rounded-full bg-gradient-to-r from-pink-400 to-purple-500 text-white flex items-center justify-center hover:from-pink-500 hover:to-purple-600 disabled:bg-gray-300 disabled:cursor-not-allowed shadow-lg transform hover:scale-110 transition-all"
                            title="إضافة المزيد"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <span className="font-bold text-purple-700 w-8 text-center text-lg">
                            {cart.find(cartItem => cartItem.id === item.id)?.quantity || 0}
                          </span>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="w-9 h-9 rounded-full bg-gradient-to-r from-pink-400 to-purple-500 text-white flex items-center justify-center hover:from-pink-500 hover:to-purple-600 shadow-lg transform hover:scale-110 transition-all"
                            title="إزالة واحد"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(item)}
                          disabled={!item.available}
                          className={`px-5 py-2 rounded-xl font-bold text-sm shadow-lg transform hover:scale-105 transition-all ${
                            item.available
                              ? 'bg-gradient-to-r from-pink-400 to-purple-500 text-white hover:from-pink-500 hover:to-purple-600'
                              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          }`}
                        >
                          🛒 إضافة
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Cart Summary - Fixed Bottom */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-purple-500 via-pink-500 to-purple-600 shadow-2xl border-t-4 border-pink-400 z-50">
          <div className="max-w-4xl mx-auto px-4 py-5">
            <div className="flex items-center justify-between mb-4 flex-row-reverse">
              <div>
                <p className="text-sm text-pink-100 font-medium">المجموع ({cart.reduce((sum, item) => sum + item.quantity, 0)} عنصر)</p>
                <p className="text-3xl font-bold text-white">ريال {calculateTotal()}</p>
              </div>
              <button
                onClick={handlePlaceOrder}
                className="px-8 py-4 bg-white text-purple-600 rounded-xl font-bold text-lg hover:bg-pink-100 transition-all shadow-lg transform hover:scale-105 flex items-center gap-2"
              >
                <span>💫</span>
                أرسل الطلب
              </button>
            </div>
            <div className="text-xs text-pink-100 flex items-center justify-center gap-2">
              <AlertCircle className="w-3 h-3" />
              سيتم مراجعة طلبك قبل التحضير ✨
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm" dir="rtl">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 border-4 border-pink-200">
            {orderStatus === 'submitting' ? (
              <div className="text-center py-12">
                <div className="relative inline-block mb-6">
                  <div className="absolute inset-0 bg-pink-300 rounded-full animate-ping opacity-20"></div>
                  <div className="relative bg-gradient-to-br from-pink-400 to-purple-500 p-5 rounded-full shadow-xl">
                    <Loader2 className="w-10 h-10 animate-spin text-white" />
                  </div>
                </div>
                <p className="text-xl font-semibold text-purple-800">جاري إرسال الطلب...</p>
                <p className="text-pink-600 mt-2">🌟 يُرجى الانتظار</p>
              </div>
            ) : orderStatus === 'success' ? (
              <div className="text-center py-12">
                <div className="relative inline-block mb-6">
                  <div className="absolute inset-0 bg-green-300 rounded-full animate-ping opacity-20"></div>
                  <div className="relative bg-gradient-to-br from-green-400 to-emerald-500 p-5 rounded-full shadow-xl">
                    <Check className="w-10 h-10 text-white" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-purple-800 mb-3">تم إرسال الطلب! 🎉</h3>
                <p className="text-purple-600 leading-relaxed">تم إرسال طلبك إلى موظفينا للمراجعة. سيتم التحضير قريباً.</p>
                <div className="mt-4 bg-gradient-to-r from-pink-100 to-purple-100 p-3 rounded-xl">
                  <p className="text-purple-700 font-semibold">⭐ شكراً لاختيارك Pastries Lovers</p>
                </div>
              </div>
            ) : (
              <>
                <div className="text-center mb-6">
                  <h3 className="text-3xl font-bold bg-gradient-to-r from-pink-500 via-purple-500 to-pink-600 bg-clip-text text-transparent mb-3">
                    تأكيد طلبك ✨
                  </h3>
                  <div className="bg-gradient-to-r from-pink-100 via-purple-100 to-pink-100 p-4 rounded-2xl">
                    <p className="text-purple-700 font-semibold">الطاولة {tableNumber} 🧸</p>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-pink-50 to-purple-50 rounded-2xl p-5 mb-6 border-2 border-pink-200">
                  <div className="space-y-3 mb-4">
                    {cart.map(item => (
                      <div key={item.id} className="flex justify-between items-center text-sm flex-row-reverse bg-white/50 p-3 rounded-xl">
                        <span className="text-purple-800 font-medium">{item.quantity}x {item.nameArabic}</span>
                        <span className="font-bold text-pink-600 bg-pink-100 px-3 py-1 rounded-full">
                          ريال {(item.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t-2 border-pink-200 pt-4 flex justify-between items-center flex-row-reverse">
                    <span className="font-bold text-purple-800 text-xl">المجموع الإجمالي</span>
                    <span className="font-bold text-pink-600 text-2xl bg-pink-100 px-4 py-2 rounded-2xl shadow-lg">
                      ريال {calculateTotal()}
                    </span>
                  </div>
                </div>

                <div className="mb-6">
                  <label className="block text-lg font-semibold text-purple-700 mb-3 text-right">
                    تعليقات خاصة ✨
                  </label>
                  <textarea
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="مثل: بدون هريسة، صلصة إضافية..."
                    className="w-full border-2 border-pink-200 rounded-xl p-4 text-base focus:ring-2 focus:ring-purple-400 focus:border-pink-300 bg-pink-50/30"
                    rows={3}
                  />
                </div>

                <div className="bg-gradient-to-r from-blue-50 via-purple-50 to-pink-50 border-2 border-blue-200 rounded-xl p-4 mb-6">
                  <div className="flex gap-3">
                    <AlertCircle className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
                    <p className="text-purple-800 text-right leading-relaxed">
                      💝 سيتم مراجعة طلبك قبل بدء التحضير. قد يتصل بك موظفونا إذا كان أي من الأصناف غير متوفر.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={confirmOrder}
                    className="flex-1 px-6 py-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-xl font-bold text-lg hover:from-pink-600 hover:to-purple-700 transition-all shadow-xl transform hover:scale-105 flex items-center justify-center gap-2"
                  >
                    <Check className="w-6 h-6" />
                    تأكيد الطلب ✨
                  </button>
                  <button
                    onClick={cancelOrder}
                    className="flex-1 px-6 py-4 bg-gray-200 text-gray-700 rounded-xl font-bold text-lg hover:bg-gray-300 transition-all shadow-lg transform hover:scale-105 flex items-center justify-center gap-2"
                  >
                    <X className="w-6 h-6" />
                    إلغاء
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
