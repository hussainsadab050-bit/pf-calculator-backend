const express = require('express');
const cors = require('cors');
const Razorpay = require('razorpay');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Razorpay
let razorpay;
try {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_RNIIIX3MnT3qXp',
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'ECMrqPY0BCycVNjAoXdWPwqE'
  });
  console.log('✅ Razorpay initialized successfully');
} catch (error) {
  console.error('❌ Razorpay initialization failed:', error);
}

// Test endpoint
app.get('/test', (req, res) => {
  res.json({ 
    message: 'Backend is working!',
    razorpay: razorpay ? 'Initialized' : 'Failed',
    timestamp: new Date().toISOString()
  });
});

// Create Razorpay Order
app.post('/create-order', async (req, res) => {
  try {
    console.log('📦 Creating order with data:', req.body);
    
    const { amount, currency = 'INR' } = req.body;

    if (!amount) {
      return res.status(400).json({
        success: false,
        error: 'Amount is required'
      });
    }

    if (!razorpay) {
      return res.status(500).json({
        success: false,
        error: 'Payment service not available'
      });
    }

    const options = {
      amount: amount * 100,
      currency: currency,
      receipt: `receipt_${Date.now()}`,
      payment_capture: 1
    };

    console.log('🔄 Creating Razorpay order with options:', options);
    
    const order = await razorpay.orders.create(options);
    
    console.log('✅ Order created successfully:', order.id);
    
    res.json({
      success: true,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency
    });
    
  } catch (error) {
    console.error('❌ Error creating order:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create order',
      details: error.message || 'Unknown error',
      stack: process.env.NODE_ENV === 'production' ? undefined : error.stack
    });
  }
});

// Verify Payment
app.post('/verify-payment', async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({
        success: false,
        error: 'Missing payment details'
      });
    }

    // Verify signature
    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'ECMrqPY0BCycVNjAoXdWPwqE')
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest('hex');

    if (expectedSignature === razorpay_signature) {
      res.json({
        success: true,
        payment_id: razorpay_payment_id,
        order_id: razorpay_order_id,
        message: 'Payment verified successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Invalid payment signature'
      });
    }
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({
      success: false,
      error: 'Payment verification failed'
    });
  }
});

// Store Feedback
app.post('/feedback', (req, res) => {
  try {
    const { name, email, rating, suggestion } = req.body;
    
    console.log('📝 Feedback received:', { name, email, rating, suggestion });
    
    res.json({
      success: true,
      message: 'Feedback submitted successfully'
    });
  } catch (error) {
    console.error('Error storing feedback:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit feedback'
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'PF Calculator Backend',
    environment: process.env.NODE_ENV || 'development',
    razorpay: razorpay ? 'Connected' : 'Not connected'
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
});
