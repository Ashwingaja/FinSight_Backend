const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { validateDocumentType, handleValidationErrors } = require('../middleware/validator');
const Document = require('../models/Document');
const FinancialData = require('../models/FinancialData');
const extractor = require('../services/etl/extractor');
const normalizer = require('../services/etl/normalizer');
const mapper = require('../services/etl/mapper');
const featureExtractor = require('../services/etl/featureExtractor');
const logger = require('../utils/logger');

// Helper function to detect if CSV is financial statement format
function detectFinancialStatementFormat(columns) {
  const lowerColumns = columns.map(c => c.toLowerCase());

  // Financial statement indicators
  const hasRevenue = lowerColumns.some(c => c.includes('revenue') || c.includes('sales'));
  const hasCOGS = lowerColumns.some(c => c.includes('cogs') || c.includes('cost_of'));
  const hasOperatingExpenses = lowerColumns.some(c => c.includes('operating_expense') || c.includes('opex'));
  const hasEmployeeCosts = lowerColumns.some(c => c.includes('employee') || c.includes('salary'));

  // If it has multiple financial statement columns, it's aggregated data
  const statementColumnCount = [hasRevenue, hasCOGS, hasOperatingExpenses, hasEmployeeCosts].filter(Boolean).length;

  return statementColumnCount >= 2;
}

// @route   POST /api/documents/upload
// @desc    Upload financial document
// @access  Private
router.post(
  '/upload',
  protect,
  upload.single('document'),
  validateDocumentType,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          status: 'error',
          message: 'No file uploaded',
        });
      }

      const { documentType } = req.body;

      // Create document record
      const document = await Document.create({
        userId: req.user._id,
        fileName: req.file.filename,
        originalName: req.file.originalname,
        fileType: path.extname(req.file.originalname).substring(1).toLowerCase(),
        filePath: req.file.path,
        fileSize: req.file.size,
        documentType: documentType || 'other',
        processingStatus: 'pending',
      });

      logger.info(`Document uploaded: ${req.file.originalname} by user ${req.user.email}`);

      // Process document and wait for result to show in dialog
      const processingResult = await processDocument(document._id);

      res.status(201).json({
        status: 'success',
        message: 'Document uploaded and processed successfully.',
        document: {
          id: document._id,
          fileName: document.originalName,
          fileType: document.fileType,
          processingStatus: 'completed',
        },
        extractedData: processingResult?.success ? processingResult : null,
      });
    } catch (error) {
      // Clean up uploaded file on error
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      next(error);
    }
  }
);

// Process document asynchronously
async function processDocument(documentId) {
  try {
    const document = await Document.findById(documentId);
    if (!document) return;

    // Update status to processing
    document.processingStatus = 'processing';
    await document.save();

    // Step 1: Extract data
    const extractResult = await extractor.extract(document.filePath, document.fileType);
    if (!extractResult.success) {
      throw new Error(extractResult.error);
    }

    // Check if this is a financial statement (aggregated data) or transaction data
    const isFinancialStatement = detectFinancialStatementFormat(extractResult.columns);

    let financialData;

    if (isFinancialStatement) {
      logger.info('Detected financial statement format - using specialized parser');
      const financialStatementParser = require('../services/etl/financialStatementParser');
      const parseResult = financialStatementParser.parseFinancialStatements(extractResult.data);

      if (!parseResult.success) {
        throw new Error(parseResult.error);
      }

      const financialDataFormat = financialStatementParser.toFinancialDataFormat(parseResult);

      // Save financial data
      financialData = await FinancialData.create({
        userId: document.userId,
        documentId: document._id,
        ...financialDataFormat,
      });

      // Update document
      document.extractedData = {
        rowCount: extractResult.rowCount,
        columns: extractResult.columns,
        format: 'financial_statement',
      };
    } else {
      logger.info('Detected transaction format - using standard pipeline');
      // Step 2: Normalize data
      const normalizeResult = normalizer.normalize(extractResult.data);
      if (!normalizeResult.success) {
        throw new Error(normalizeResult.error);
      }

      // Step 3: Map to financial categories
      const mapResult = mapper.mapToFinancialCategories(
        normalizeResult.data,
        normalizeResult.schema
      );
      if (!mapResult.success) {
        throw new Error(mapResult.error);
      }

      // Auto-categorize transactions
      const categorizedData = mapper.autoCategorize(mapResult.data);

      // Step 4: Extract features
      const featureResult = featureExtractor.extract(categorizedData);
      if (!featureResult.success) {
        throw new Error(featureResult.error);
      }

      // Save financial data
      financialData = await FinancialData.create({
        userId: document.userId,
        documentId: document._id,
        ...featureResult.features,
      });

      // Update document with extracted data
      document.extractedData = {
        rowCount: extractResult.rowCount,
        columns: extractResult.columns,
        format: 'transactions',
      };
    }

    document.metadata = {
      ...document.metadata,
      processedAt: new Date(),
      rowCount: extractResult.rowCount,
      columnCount: extractResult.columns.length,
    };
    document.processingStatus = 'completed';
    await document.save();

    logger.info(`Document processed successfully: ${document._id}`);

    // ✅ AUTO-GENERATE ANALYSIS AFTER PROCESSING
    try {
      await generateAnalysisForFinancialData(financialData._id, document.userId);
      logger.info(`Auto-generated analysis for financial data: ${financialData._id}`);
    } catch (analysisError) {
      logger.error(`Auto-analysis generation failed: ${analysisError.message}`);
      // Don't fail the whole process if analysis fails
    }

    // Return the extracted financial data for preview
    return {
      success: true,
      financialData: {
        revenue: financialData.revenue,
        expenses: financialData.expenses,
        profitability: financialData.profitability,
        period: financialData.period,
      },
      extractedRows: extractResult.rowCount,
      columns: extractResult.columns,
    };

  } catch (error) {
    logger.error(`Document processing error: ${error.message}`);

    // Update document with error
    const document = await Document.findById(documentId);
    if (document) {
      document.processingStatus = 'failed';
      document.processingError = error.message;
      await document.save();
    }
  }
}

// Helper function to generate analysis
async function generateAnalysisForFinancialData(financialDataId, userId) {
  const Analysis = require('../models/Analysis');
  const User = require('../models/User');
  const healthScorer = require('../services/analysis/healthScorer');
  const riskScorer = require('../services/analysis/riskScorer');
  const forecaster = require('../services/analysis/forecaster');
  const insightGenerator = require('../services/ai/insightGenerator');
  const recommendationEngine = require('../services/ai/recommendationEngine');

  const financialData = await FinancialData.findById(financialDataId);
  if (!financialData) {
    throw new Error('Financial data not found');
  }

  const user = await User.findById(userId);

  // Calculate health score
  const healthScore = healthScorer.calculateHealthScore(financialData);

  // Calculate risk score
  const businessType = user?.businessInfo?.businessType || 'Other';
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

  // Industry benchmarking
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
    userId,
    financialDataId: financialData._id,
    scores,
    insights,
    recommendations,
    forecasts,
    benchmarking,
    aiSummary,
  });

  return analysis;
}

// @route   GET /api/documents
// @desc    Get all documents for user
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const documents = await Document.find({ userId: req.user._id })
      .select('-extractedData')
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: 'success',
      count: documents.length,
      documents,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/documents/:id
// @desc    Get document by ID
// @access  Private
router.get('/:id', protect, async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({
        status: 'error',
        message: 'Document not found',
      });
    }

    res.status(200).json({
      status: 'success',
      document,
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/documents/:id
// @desc    Delete document
// @access  Private
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({
        status: 'error',
        message: 'Document not found',
      });
    }

    // Delete file from filesystem
    if (fs.existsSync(document.filePath)) {
      fs.unlinkSync(document.filePath);
    }

    // Delete associated financial data
    await FinancialData.deleteMany({ documentId: document._id });

    // Delete document
    await document.deleteOne();

    logger.info(`Document deleted: ${document._id}`);

    res.status(200).json({
      status: 'success',
      message: 'Document deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
