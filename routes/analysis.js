const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const FinancialData = require('../models/FinancialData');
const Analysis = require('../models/Analysis');
const healthScorer = require('../services/analysis/healthScorer');
const riskScorer = require('../services/analysis/riskScorer');
const forecaster = require('../services/analysis/forecaster');
const insightGenerator = require('../services/ai/insightGenerator');
const recommendationEngine = require('../services/ai/recommendationEngine');
const logger = require('../utils/logger');

// @route   POST /api/analysis/generate/:financialDataId
// @desc    Generate analysis for financial data
// @access  Private
router.post('/generate/:financialDataId', protect, async (req, res, next) => {
  try {
    const financialData = await FinancialData.findOne({
      _id: req.params.financialDataId,
      userId: req.user._id,
    });

    if (!financialData) {
      return res.status(404).json({
        status: 'error',
        message: 'Financial data not found',
      });
    }

    // Calculate health score
    const healthScore = healthScorer.calculateHealthScore(financialData);

    // Calculate risk score
    const businessType = req.user.businessInfo?.businessType || 'Other';
    const riskScore = riskScorer.calculateRiskScore(financialData, businessType);

    // Calculate creditworthiness
    const creditworthiness = riskScorer.calculateCreditworthiness(
      healthScore.overall,
      riskScore.overall
    );

    const scores = {
      healthScore,
      riskScore,
      creditworthiness,
    };

    // Generate forecasts
    const forecasts = forecaster.generateForecasts(financialData, 6);

    // Generate insights
    const insights = await insightGenerator.generateInsights(financialData, scores);

    // Generate recommendations
    const recommendations = await recommendationEngine.generateRecommendations(
      financialData,
      scores,
      insights
    );

    // Industry benchmarking (simplified - would use real industry data)
    const benchmarking = {
      industry: businessType,
      metrics: [
        {
          metric: 'Net Profit Margin',
          userValue: financialData.profitability.netMargin,
          industryAverage: 12,
          percentile: financialData.profitability.netMargin > 12 ? 60 : 40,
          status: financialData.profitability.netMargin > 12 ? 'above' : 'below',
        },
        {
          metric: 'Current Ratio',
          userValue: financialData.ratios.currentRatio,
          industryAverage: 1.5,
          percentile: financialData.ratios.currentRatio > 1.5 ? 65 : 35,
          status: financialData.ratios.currentRatio > 1.5 ? 'above' : 'below',
        },
      ],
    };

    // Generate AI summary
    const aiSummary = `Financial health assessment completed with an overall score of ${healthScore.overall}/100 and risk rating of ${riskScore.overall}/100. Credit rating: ${creditworthiness.rating}.`;

    // Create analysis record
    const analysis = await Analysis.create({
      userId: req.user._id,
      financialDataId: financialData._id,
      scores,
      insights,
      recommendations,
      forecasts,
      benchmarking,
      aiSummary,
    });

    logger.info(`Analysis generated for financial data: ${financialData._id}`);

    res.status(201).json({
      status: 'success',
      message: 'Analysis generated successfully',
      analysis,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/analysis
// @desc    Get all analyses for user or by financialDataId
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const { financialDataId } = req.query;
    let query = { userId: req.user._id };

    // If financialDataId is provided, filter by it
    if (financialDataId) {
      query.financialDataId = financialDataId;
    }

    const analyses = await Analysis.find(query)
      .populate('financialDataId', 'period')
      .sort({ analysisDate: -1 });

    if (financialDataId && analyses.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Analysis not found for this financial data',
      });
    }

    res.status(200).json({
      status: 'success',
      count: analyses.length,
      analysis: analyses.length === 1 ? analyses[0] : analyses,
      analyses,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/analysis/latest
// @desc    Get latest analysis
// @access  Private
router.get('/latest', protect, async (req, res, next) => {
  try {
    const analysis = await Analysis.findOne({ userId: req.user._id })
      .populate('financialDataId')
      .sort({ analysisDate: -1 });

    if (!analysis) {
      return res.status(404).json({
        status: 'error',
        message: 'No analysis found',
      });
    }

    res.status(200).json({
      status: 'success',
      analysis,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/analysis/:id
// @desc    Get analysis by ID
// @access  Private
router.get('/:id', protect, async (req, res, next) => {
  try {
    const analysis = await Analysis.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).populate('financialDataId');

    if (!analysis) {
      return res.status(404).json({
        status: 'error',
        message: 'Analysis not found',
      });
    }

    res.status(200).json({
      status: 'success',
      analysis,
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/analysis/:id
// @desc    Delete analysis
// @access  Private
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const analysis = await Analysis.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!analysis) {
      return res.status(404).json({
        status: 'error',
        message: 'Analysis not found',
      });
    }

    await analysis.deleteOne();

    logger.info(`Analysis deleted: ${analysis._id}`);

    res.status(200).json({
      status: 'success',
      message: 'Analysis deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
