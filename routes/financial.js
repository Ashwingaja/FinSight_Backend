const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const FinancialData = require('../models/FinancialData');
const logger = require('../utils/logger');

// @route   GET /api/financial
// @desc    Get all financial data for user
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const financialData = await FinancialData.find({ userId: req.user._id })
      .populate('documentId', 'originalName fileType createdAt')
      .sort({ 'period.endDate': -1 });

    res.status(200).json({
      status: 'success',
      count: financialData.length,
      data: financialData,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/financial/latest
// @desc    Get latest financial data
// @access  Private
router.get('/latest', protect, async (req, res, next) => {
  try {
    const financialData = await FinancialData.findOne({ userId: req.user._id })
      .populate('documentId', 'originalName fileType createdAt')
      .sort({ 'period.endDate': -1 });

    if (!financialData) {
      return res.status(404).json({
        status: 'error',
        message: 'No financial data found',
      });
    }

    res.status(200).json({
      status: 'success',
      data: financialData,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/financial/:id
// @desc    Get financial data by ID
// @access  Private
router.get('/:id', protect, async (req, res, next) => {
  try {
    const financialData = await FinancialData.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).populate('documentId', 'originalName fileType createdAt');

    if (!financialData) {
      return res.status(404).json({
        status: 'error',
        message: 'Financial data not found',
      });
    }

    res.status(200).json({
      status: 'success',
      data: financialData,
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/financial/:id
// @desc    Delete financial data
// @access  Private
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const financialData = await FinancialData.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!financialData) {
      return res.status(404).json({
        status: 'error',
        message: 'Financial data not found',
      });
    }

    await financialData.deleteOne();

    logger.info(`Financial data deleted: ${financialData._id}`);

    res.status(200).json({
      status: 'success',
      message: 'Financial data deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
