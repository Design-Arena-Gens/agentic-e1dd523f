const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Create checkout session
router.post('/create-checkout', auth, async (req, res) => {
  try {
    const { plan } = req.body; // 'monthly' or 'yearly'

    const prices = {
      monthly: { amount: 999, interval: 'month' }, // $9.99/month
      yearly: { amount: 9999, interval: 'year' }    // $99.99/year
    };

    if (!prices[plan]) {
      return res.status(400).json({ error: 'Invalid plan' });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: `VidStream Premium - ${plan.charAt(0).toUpperCase() + plan.slice(1)}`,
            description: 'Access to all premium content'
          },
          unit_amount: prices[plan].amount,
          recurring: {
            interval: prices[plan].interval
          }
        },
        quantity: 1
      }],
      mode: 'subscription',
      success_url: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/premium/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/premium`,
      client_reference_id: req.userId.toString(),
      metadata: {
        userId: req.userId.toString(),
        plan
      }
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Verify payment
router.post('/verify-payment', auth, async (req, res) => {
  try {
    const { sessionId } = req.body;

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status === 'paid') {
      const user = await User.findById(req.userId);
      user.isPremium = true;

      const plan = session.metadata.plan;
      const endDate = new Date();

      if (plan === 'monthly') {
        endDate.setMonth(endDate.getMonth() + 1);
      } else {
        endDate.setFullYear(endDate.getFullYear() + 1);
      }

      user.premiumExpiry = endDate;
      await user.save();

      const subscription = new Subscription({
        user: req.userId,
        stripeCustomerId: session.customer,
        stripeSubscriptionId: session.subscription,
        plan,
        endDate,
        amount: session.amount_total / 100
      });

      await subscription.save();

      res.json({
        success: true,
        user: {
          id: user._id,
          isPremium: user.isPremium,
          premiumExpiry: user.premiumExpiry
        }
      });
    } else {
      res.status(400).json({ error: 'Payment not completed' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get subscription status
router.get('/subscription', auth, async (req, res) => {
  try {
    const subscription = await Subscription.findOne({
      user: req.userId,
      status: 'active'
    }).sort({ createdAt: -1 });

    res.json({ subscription });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cancel subscription
router.post('/cancel-subscription', auth, async (req, res) => {
  try {
    const subscription = await Subscription.findOne({
      user: req.userId,
      status: 'active'
    });

    if (!subscription) {
      return res.status(404).json({ error: 'No active subscription found' });
    }

    await stripe.subscriptions.cancel(subscription.stripeSubscriptionId);

    subscription.status = 'cancelled';
    await subscription.save();

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
