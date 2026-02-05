const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    analysisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Analysis',
      required: true,
    },
    reportType: {
      type: String,
      enum: ['investor', 'lender', 'internal', 'tax'],
      default: 'investor',
    },
    title: {
      type: String,
      required: true,
    },
    executiveSummary: {
      type: String,
    },
    sections: [
      {
        title: String,
        order: Number,
        content: String,
        charts: [
          {
            type: String,
            data: mongoose.Schema.Types.Mixed,
          },
        ],
      },
    ],
    keyHighlights: [String],
    financialStatements: {
      incomeStatement: mongoose.Schema.Types.Mixed,
      balanceSheet: mongoose.Schema.Types.Mixed,
      cashFlowStatement: mongoose.Schema.Types.Mixed,
    },
    aiNarrative: {
      type: String,
    },
    language: {
      type: String,
      enum: ['en', 'hi'],
      default: 'en',
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['draft', 'final'],
      default: 'final',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
reportSchema.index({ userId: 1, generatedAt: -1 });
reportSchema.index({ analysisId: 1 });

module.exports = mongoose.model('Report', reportSchema);
