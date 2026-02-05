const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Document = require('../models/Document');
const FinancialData = require('../models/FinancialData');
const Analysis = require('../models/Analysis');
const logger = require('../utils/logger');

// @route   GET /api/dashboard
// @desc    Get dashboard data
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    // Get counts
    const documentCount = await Document.countDocuments({ userId: req.user._id });
    const processingCount = await Document.countDocuments({
      userId: req.user._id,
      processingStatus: 'processing',
    });
    const completedCount = await Document.countDocuments({
      userId: req.user._id,
      processingStatus: 'completed',
    });
    const failedCount = await Document.countDocuments({
      userId: req.user._id,
      processingStatus: 'failed',
    });

    // Get latest financial data
    const latestFinancialData = await FinancialData.findOne({ userId: req.user._id })
      .sort({ 'period.endDate': -1 })
      .lean();

    // Get latest analysis
    const latestAnalysis = await Analysis.findOne({ userId: req.user._id })
      .sort({ analysisDate: -1 })
      .lean();

    // Get recent documents
    const recentDocuments = await Document.find({ userId: req.user._id })
      .select('originalName fileType processingStatus createdAt')
      .sort({ createdAt: -1 })
      .limit(5);

    // Build dashboard data
    const dashboardData = {
      overview: {
        totalDocuments: documentCount,
        processing: processingCount,
        completed: completedCount,
        failed: failedCount,
      },
      financialSummary: latestFinancialData
        ? {
            revenue: latestFinancialData.revenue.total,
            expenses: latestFinancialData.expenses.total,
            netProfit: latestFinancialData.profitability.netProfit,
            netMargin: latestFinancialData.profitability.netMargin,
            cashFlow: latestFinancialData.cashFlow.netCashFlow,
            period: latestFinancialData.period,
          }
        : null,
      scores: latestAnalysis
        ? {
            healthScore: latestAnalysis.scores.healthScore.overall,
            riskScore: latestAnalysis.scores.riskScore.overall,
            creditRating: latestAnalysis.scores.creditworthiness.rating,
          }
        : null,
      charts: {
        revenueVsExpenses: latestFinancialData
          ? {
              revenue: latestFinancialData.revenue.monthlyData,
              expenses: latestFinancialData.expenses.monthlyData,
            }
          : null,
        expenseBreakdown: latestFinancialData
          ? latestFinancialData.expenses.categories.slice(0, 5)
          : null,
        revenueStreams: latestFinancialData
          ? latestFinancialData.revenue.streams.slice(0, 5)
          : null,
        cashFlowTrend: latestAnalysis
          ? latestAnalysis.forecasts.cashFlow.slice(0, 6)
          : null,
      },
      recentInsights: latestAnalysis
        ? latestAnalysis.insights.slice(0, 5)
        : [],
      topRecommendations: latestAnalysis
        ? latestAnalysis.recommendations.slice(0, 3)
        : [],
      recentDocuments,
    };

    res.status(200).json({
      status: 'success',
      data: dashboardData,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/dashboard/stats
// @desc    Get dashboard statistics
// @access  Private
router.get('/stats', protect, async (req, res, next) => {
  try {
    const stats = {
      documents: {
        total: await Document.countDocuments({ userId: req.user._id }),
        byType: await Document.aggregate([
          { $match: { userId: req.user._id } },
          { $group: { _id: '$documentType', count: { $sum: 1 } } },
        ]),
        byStatus: await Document.aggregate([
          { $match: { userId: req.user._id } },
          { $group: { _id: '$processingStatus', count: { $sum: 1 } } },
        ]),
      },
      analyses: {
        total: await Analysis.countDocuments({ userId: req.user._id }),
        latest: await Analysis.findOne({ userId: req.user._id })
          .sort({ analysisDate: -1 })
          .select('scores analysisDate'),
      },
    };

    res.status(200).json({
      status: 'success',
      stats,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
