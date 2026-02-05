const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const {
  validateBusinessInfo,
  handleValidationErrors,
} = require('../middleware/validator');
const logger = require('../utils/logger');

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json({
      status: 'success',
      user,
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/auth/business-info
// @desc    Update business information
// @access  Private
router.put(
  '/business-info',
  protect,
  validateBusinessInfo,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { businessName, businessType, industry, gstNumber, address, phone } = req.body;

      const user = await User.findById(req.user._id);

      user.businessInfo = {
        businessName,
        businessType,
        industry,
        gstNumber,
        address,
        phone,
      };

      await user.save();

      logger.info(`Business info updated for user: ${user.email}`);

      res.status(200).json({
        status: 'success',
        user,
      });
    } catch (error) {
      next(error);
    }
  }
);

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', protect, async (req, res, next) => {
  try {
    const { name, preferences } = req.body;

    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (preferences) user.preferences = { ...user.preferences, ...preferences };

    await user.save();

    logger.info(`Profile updated for user: ${user.email}`);

    res.status(200).json({
      status: 'success',
      user,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
