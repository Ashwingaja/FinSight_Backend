const mongoose = require('mongoose');

const financialDataSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
    },
    period: {
      startDate: {
        type: Date,
        required: true,
      },
      endDate: {
        type: Date,
        required: true,
      },
    },
    revenue: {
      total: {
        type: Number,
        default: 0,
      },
      streams: [
        {
          category: String,
          amount: Number,
          percentage: Number,
        },
      ],
      monthlyData: [
        {
          month: String,
          amount: Number,
        },
      ],
    },
    expenses: {
      total: {
        type: Number,
        default: 0,
      },
      categories: [
        {
          category: String,
          amount: Number,
          percentage: Number,
        },
      ],
      monthlyData: [
        {
          month: String,
          amount: Number,
        },
      ],
    },
    profitability: {
      grossProfit: Number,
      netProfit: Number,
      grossMargin: Number,
      netMargin: Number,
      ebitda: Number,
    },
    cashFlow: {
      operating: Number,
      investing: Number,
      financing: Number,
      netCashFlow: Number,
      openingBalance: Number,
      closingBalance: Number,
    },
    accountsReceivable: {
      total: Number,
      aging: [
        {
          period: String,
          amount: Number,
        },
      ],
    },
    accountsPayable: {
      total: Number,
      aging: [
        {
          period: String,
          amount: Number,
        },
      ],
    },
    inventory: {
      value: Number,
      turnoverRatio: Number,
    },
    loans: {
      total: Number,
      details: [
        {
          lender: String,
          amount: Number,
          interestRate: Number,
          emi: Number,
          outstandingAmount: Number,
        },
      ],
    },
    ratios: {
      currentRatio: Number,
      quickRatio: Number,
      debtToEquity: Number,
      returnOnAssets: Number,
      returnOnEquity: Number,
      assetTurnover: Number,
      inventoryTurnover: Number,
      receivablesTurnover: Number,
    },
    workingCapital: {
      current: Number,
      required: Number,
      gap: Number,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
financialDataSchema.index({ userId: 1, 'period.startDate': -1 });
financialDataSchema.index({ documentId: 1 });

module.exports = mongoose.model('FinancialData', financialDataSchema);
