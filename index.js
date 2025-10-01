const express = require('express');
const cors = require('cors');
const Razorpay = require('razorpay');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Initialize Razorpay with your keys
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_RNIIIX3MnT3qXp',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'ECMrqPY0BCycVNjAoXdWPwqE'
});

// Routes
app.get('/', (req, res) => {
  res.json({ 
    message: 'PF Calculator Backend is running!',
    status: 'active',
    timestamp: new Date().toISOString()
  });
});

// Create Razorpay Order
app.post('/create-order', async (req, res) => {
  try {
    const { amount, currency = 'INR' } = req.body;

    if (!amount) {
      return res.status(400).json({
        success: false,
        error: 'Amount is required'
      });
    }

    const options = {
      amount: amount * 100, // Razorpay expects amount in paise
      currency: currency,
      receipt: `receipt_${Date.now()}`,
      payment_capture: 1
    };

    const order = await razorpay.orders.create(options);
    
    console.log('Order created:', order.id);
    
    res.json({
      success: true,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create order',
      details: error.message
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

    // In a production app, you should verify the signature properly
    // For demo purposes, we'll assume payment is successful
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
      error: 'Payment verification failed',
      details: error.message
    });
  }
});

// Store Feedback
app.post('/feedback', (req, res) => {
  try {
    const { name, email, rating, suggestion } = req.body;
    
    if (!name || !rating) {
      return res.status(400).json({
        success: false,
        error: 'Name and rating are required'
      });
    }
    
    // In a real application, you would store this in a database
    // For now, we'll just log it and return success
    console.log('Feedback received:', {
      name,
      email: email || 'Not provided',
      rating,
      suggestion: suggestion || 'No suggestion',
      timestamp: new Date().toISOString()
    });
    
    res.json({
      success: true,
      message: 'Feedback submitted successfully'
    });
  } catch (error) {
    console.error('Error storing feedback:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit feedback',
      details: error.message
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'PF Calculator Backend',
    version: '1.0.0'
  });
});

// Get Razorpay key (for frontend)
app.get('/get-razorpay-key', (req, res) => {
  res.json({
    key: process.env.RAZORPAY_KEY_ID || 'rzp_test_RNIIIX3MnT3qXp'
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
});
