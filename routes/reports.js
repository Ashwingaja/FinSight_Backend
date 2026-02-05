const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Analysis = require('../models/Analysis');
const FinancialData = require('../models/FinancialData');
const Report = require('../models/Report');
const reportGenerator = require('../services/ai/reportGenerator');
const logger = require('../utils/logger');

// @route   POST /api/reports/generate/:analysisId
// @desc    Generate report from analysis
// @access  Private
router.post('/generate/:analysisId', protect, async (req, res, next) => {
  try {
    const { reportType, language } = req.body;

    const analysis = await Analysis.findOne({
      _id: req.params.analysisId,
      userId: req.user._id,
    }).populate('financialDataId');

    if (!analysis) {
      return res.status(404).json({
        status: 'error',
        message: 'Analysis not found',
      });
    }

    // Generate report
    const reportData = await reportGenerator.generateReport(
      analysis,
      analysis.financialDataId,
      req.user
    );

    // Create report record
    const report = await Report.create({
      userId: req.user._id,
      analysisId: analysis._id,
      reportType: reportType || 'investor',
      language: language || req.user.preferences?.language || 'en',
      ...reportData,
    });

    logger.info(`Report generated: ${report._id}`);

    res.status(201).json({
      status: 'success',
      message: 'Report generated successfully',
      report,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/reports
// @desc    Get all reports for user
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const reports = await Report.find({ userId: req.user._id })
      .populate('analysisId', 'scores analysisDate')
      .sort({ generatedAt: -1 });

    res.status(200).json({
      status: 'success',
      count: reports.length,
      reports,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/reports/latest
// @desc    Get latest report
// @access  Private
router.get('/latest', protect, async (req, res, next) => {
  try {
    const report = await Report.findOne({ userId: req.user._id })
      .populate('analysisId')
      .sort({ generatedAt: -1 });

    if (!report) {
      return res.status(404).json({
        status: 'error',
        message: 'No report found',
      });
    }

    res.status(200).json({
      status: 'success',
      report,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/reports/:id
// @desc    Get report by ID
// @access  Private
router.get('/:id', protect, async (req, res, next) => {
  try {
    const report = await Report.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).populate('analysisId');

    if (!report) {
      return res.status(404).json({
        status: 'error',
        message: 'Report not found',
      });
    }

    res.status(200).json({
      status: 'success',
      report,
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/reports/:id
// @desc    Delete report
// @access  Private
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const report = await Report.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!report) {
      return res.status(404).json({
        status: 'error',
        message: 'Report not found',
      });
    }

    await report.deleteOne();

    logger.info(`Report deleted: ${report._id}`);

    res.status(200).json({
      status: 'success',
      message: 'Report deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
