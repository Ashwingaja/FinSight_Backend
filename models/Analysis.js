const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    financialDataId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FinancialData',
      required: true,
    },
    scores: {
      healthScore: {
        overall: {
          type: Number,
          min: 0,
          max: 100,
        },
        components: {
          profitability: Number,
          liquidity: Number,
          efficiency: Number,
          solvency: Number,
        },
      },
      riskScore: {
        overall: {
          type: Number,
          min: 0,
          max: 100,
        },
        factors: {
          cashFlowRisk: Number,
          debtRisk: Number,
          operationalRisk: Number,
          marketRisk: Number,
        },
      },
      creditworthiness: {
        score: {
          type: Number,
          min: 0,
          max: 100,
        },
        rating: {
          type: String,
          enum: ['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'C', 'D'],
        },
      },
    },
    insights: [
      {
        category: {
          type: String,
          enum: [
            'revenue',
            'expenses',
            'profitability',
            'cash_flow',
            'working_capital',
            'debt',
            'efficiency',
            'risk',
          ],
        },
        severity: {
          type: String,
          enum: ['critical', 'warning', 'info', 'positive'],
        },
        title: String,
        description: String,
        impact: String,
        generatedBy: {
          type: String,
          enum: ['ai', 'rule_based'],
        },
      },
    ],
    recommendations: [
      {
        category: {
          type: String,
          enum: [
            'cost_optimization',
            'revenue_growth',
            'cash_management',
            'debt_management',
            'working_capital',
            'financial_products',
          ],
        },
        priority: {
          type: String,
          enum: ['high', 'medium', 'low'],
        },
        title: String,
        description: String,
        expectedImpact: String,
        actionItems: [String],
        financialProducts: [
          {
            productType: String,
            provider: String,
            description: String,
            estimatedBenefit: String,
          },
        ],
      },
    ],
    forecasts: {
      revenue: [
        {
          period: String,
          predicted: Number,
          confidence: Number,
        },
      ],
      expenses: [
        {
          period: String,
          predicted: Number,
          confidence: Number,
        },
      ],
      cashFlow: [
        {
          period: String,
          predicted: Number,
          confidence: Number,
        },
      ],
    },
    benchmarking: {
      industry: String,
      metrics: [
        {
          metric: String,
          userValue: Number,
          industryAverage: Number,
          percentile: Number,
          status: {
            type: String,
            enum: ['above', 'average', 'below'],
          },
        },
      ],
    },
    aiSummary: {
      type: String,
    },
    analysisDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
analysisSchema.index({ userId: 1, analysisDate: -1 });
analysisSchema.index({ financialDataId: 1 });

module.exports = mongoose.model('Analysis', analysisSchema);
