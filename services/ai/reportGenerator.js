const gemini = require('./gemini');
const logger = require('../../utils/logger');
const { formatCurrency } = require('../../utils/validators');

class ReportGenerator {
  // Generate investor-ready report
  async generateReport(analysis, financialData, user) {
    try {
      const { revenue, expenses, profitability, cashFlow, ratios } = financialData;
      const { scores, insights, recommendations, forecasts } = analysis;

      // Generate executive summary using AI
      const executiveSummary = await this.generateExecutiveSummary(
        financialData,
        scores,
        user
      );

      // Build report sections
      const sections = [
        this.buildBusinessOverviewSection(user),
        this.buildFinancialHighlightsSection(financialData, scores),
        this.buildRevenueAnalysisSection(revenue),
        this.buildExpenseAnalysisSection(expenses),
        this.buildProfitabilitySection(profitability),
        this.buildCashFlowSection(cashFlow),
        this.buildRiskAssessmentSection(scores.riskScore, insights),
        this.buildForecastSection(forecasts),
        this.buildRecommendationsSection(recommendations),
      ];

      // Generate key highlights
      const keyHighlights = this.generateKeyHighlights(financialData, scores);

      // Generate financial statements
      const financialStatements = this.generateFinancialStatements(financialData);

      // Generate AI narrative
      const aiNarrative = await this.generateAINarrative(financialData, scores, insights);

      logger.info('Report generated successfully');

      return {
        title: `Financial Health Assessment Report - ${user.businessInfo?.businessName || user.name}`,
        executiveSummary,
        sections,
        keyHighlights,
        financialStatements,
        aiNarrative,
      };
    } catch (error) {
      logger.error(`Report generation failed: ${error.message}`);
      throw error;
    }
  }

  // Generate executive summary using AI
  async generateExecutiveSummary(financialData, scores, user) {
    const { revenue, profitability } = financialData;
    const businessName = user.businessInfo?.businessName || user.name;

    const prompt = `Write a professional executive summary (3-4 sentences) for a financial health assessment report for ${businessName}:

Revenue: ${formatCurrency(revenue.total)}
Net Profit: ${formatCurrency(profitability.netProfit)}
Profit Margin: ${profitability.netMargin.toFixed(1)}%
Health Score: ${scores.healthScore.overall}/100
Risk Score: ${scores.riskScore.overall}/100
Credit Rating: ${scores.creditworthiness.rating}

Focus on overall financial position, key strengths, and main areas of concern.`;

    try {
      const summary = await gemini.generateText(prompt, 200);
      return summary.trim();
    } catch (error) {
      // Fallback to template
      return `${businessName} demonstrates a financial health score of ${scores.healthScore.overall}/100 with a credit rating of ${scores.creditworthiness.rating}. The business generated revenue of ${formatCurrency(revenue.total)} with a net profit margin of ${profitability.netMargin.toFixed(1)}%. This report provides a comprehensive analysis of the financial position and recommendations for improvement.`;
    }
  }

  // Build report sections
  buildBusinessOverviewSection(user) {
    return {
      title: 'Business Overview',
      order: 1,
      content: `
**Business Name:** ${user.businessInfo?.businessName || user.name}
**Industry:** ${user.businessInfo?.businessType || 'N/A'}
**GST Number:** ${user.businessInfo?.gstNumber || 'N/A'}
**Report Date:** ${new Date().toLocaleDateString()}
      `.trim(),
    };
  }

  buildFinancialHighlightsSection(financialData, scores) {
    const { revenue, expenses, profitability, cashFlow } = financialData;

    return {
      title: 'Financial Highlights',
      order: 2,
      content: `
**Total Revenue:** ${formatCurrency(revenue.total)}
**Total Expenses:** ${formatCurrency(expenses.total)}
**Net Profit:** ${formatCurrency(profitability.netProfit)}
**Net Profit Margin:** ${profitability.netMargin.toFixed(1)}%
**Cash Flow:** ${formatCurrency(cashFlow.netCashFlow)}
**Financial Health Score:** ${scores.healthScore.overall}/100
**Risk Score:** ${scores.riskScore.overall}/100
**Credit Rating:** ${scores.creditworthiness.rating}
      `.trim(),
    };
  }

  buildRevenueAnalysisSection(revenue) {
    const topStreams = revenue.streams.slice(0, 5);

    return {
      title: 'Revenue Analysis',
      order: 3,
      content: `
**Total Revenue:** ${formatCurrency(revenue.total)}

**Revenue Streams:**
${topStreams.map((s) => `- ${s.category}: ${formatCurrency(s.amount)} (${s.percentage}%)`).join('\n')}

The revenue analysis shows the diversification of income sources and identifies key revenue drivers.
      `.trim(),
    };
  }

  buildExpenseAnalysisSection(expenses) {
    const topCategories = expenses.categories.slice(0, 5);

    return {
      title: 'Expense Analysis',
      order: 4,
      content: `
**Total Expenses:** ${formatCurrency(expenses.total)}

**Major Expense Categories:**
${topCategories.map((e) => `- ${e.category}: ${formatCurrency(e.amount)} (${e.percentage}%)`).join('\n')}

Focus on optimizing the top expense categories for improved profitability.
      `.trim(),
    };
  }

  buildProfitabilitySection(profitability) {
    return {
      title: 'Profitability Analysis',
      order: 5,
      content: `
**Gross Profit:** ${formatCurrency(profitability.grossProfit)}
**Gross Margin:** ${profitability.grossMargin.toFixed(1)}%
**Net Profit:** ${formatCurrency(profitability.netProfit)}
**Net Margin:** ${profitability.netMargin.toFixed(1)}%

${profitability.netMargin > 10 ? 'The business demonstrates healthy profitability.' : 'Profitability improvement opportunities exist.'}
      `.trim(),
    };
  }

  buildCashFlowSection(cashFlow) {
    return {
      title: 'Cash Flow Analysis',
      order: 6,
      content: `
**Opening Balance:** ${formatCurrency(cashFlow.openingBalance)}
**Net Cash Flow:** ${formatCurrency(cashFlow.netCashFlow)}
**Closing Balance:** ${formatCurrency(cashFlow.closingBalance)}

${cashFlow.netCashFlow > 0 ? 'Positive cash flow indicates healthy liquidity.' : 'Negative cash flow requires immediate attention.'}
      `.trim(),
    };
  }

  buildRiskAssessmentSection(riskScore, insights) {
    const criticalInsights = insights.filter((i) => i.severity === 'critical').slice(0, 3);

    return {
      title: 'Risk Assessment',
      order: 7,
      content: `
**Overall Risk Score:** ${riskScore.overall}/100
**Cash Flow Risk:** ${riskScore.factors.cashFlowRisk}/100
**Debt Risk:** ${riskScore.factors.debtRisk}/100
**Operational Risk:** ${riskScore.factors.operationalRisk}/100

${criticalInsights.length > 0 ? '**Critical Risk Factors:**\n' + criticalInsights.map((i) => `- ${i.title}`).join('\n') : 'No critical risk factors identified.'}
      `.trim(),
    };
  }

  buildForecastSection(forecasts) {
    const nextPeriods = forecasts.revenue.slice(0, 3);

    return {
      title: 'Financial Forecast',
      order: 8,
      content: `
**Revenue Forecast (Next 3 Months):**
${nextPeriods.map((f) => `- ${f.period}: ${formatCurrency(f.predicted)} (${f.confidence}% confidence)`).join('\n')}

Forecasts are based on historical trends and current financial performance.
      `.trim(),
    };
  }

  buildRecommendationsSection(recommendations) {
    const topRecs = recommendations.slice(0, 5);

    return {
      title: 'Recommendations',
      order: 9,
      content: `
${topRecs.map((r, i) => `
**${i + 1}. ${r.title}** (Priority: ${r.priority.toUpperCase()})
${r.description}

*Expected Impact:* ${r.expectedImpact}

*Action Items:*
${r.actionItems.map((a) => `- ${a}`).join('\n')}
`).join('\n')}
      `.trim(),
    };
  }

  // Generate key highlights
  generateKeyHighlights(financialData, scores) {
    const highlights = [];

    highlights.push(`Financial Health Score: ${scores.healthScore.overall}/100`);
    highlights.push(`Credit Rating: ${scores.creditworthiness.rating}`);
    highlights.push(
      `Net Profit Margin: ${financialData.profitability.netMargin.toFixed(1)}%`
    );
    highlights.push(
      `Cash Flow: ${financialData.cashFlow.netCashFlow > 0 ? 'Positive' : 'Negative'}`
    );
    highlights.push(`Risk Level: ${scores.riskScore.overall < 40 ? 'Low' : scores.riskScore.overall < 70 ? 'Medium' : 'High'}`);

    return highlights;
  }

  // Generate financial statements
  generateFinancialStatements(financialData) {
    const { revenue, expenses, profitability, cashFlow } = financialData;

    return {
      incomeStatement: {
        revenue: revenue.total,
        expenses: expenses.total,
        grossProfit: profitability.grossProfit,
        netProfit: profitability.netProfit,
      },
      balanceSheet: {
        cash: cashFlow.closingBalance,
        // Would include more items with complete data
      },
      cashFlowStatement: {
        operating: cashFlow.operating,
        investing: cashFlow.investing,
        financing: cashFlow.financing,
        netCashFlow: cashFlow.netCashFlow,
      },
    };
  }

  // Generate AI narrative
  async generateAINarrative(financialData, scores, insights) {
    const prompt = `Write a brief professional narrative (2-3 paragraphs) summarizing the financial health of this business for investors:

Health Score: ${scores.healthScore.overall}/100
Risk Score: ${scores.riskScore.overall}/100
Revenue: ${formatCurrency(financialData.revenue.total)}
Net Profit: ${formatCurrency(financialData.profitability.netProfit)}

Key Insights:
${insights.slice(0, 3).map((i) => `- ${i.title}`).join('\n')}`;

    try {
      const narrative = await gemini.generateText(prompt, 300);
      return narrative.trim();
    } catch (error) {
      return 'This business demonstrates varying financial performance across key metrics. Detailed analysis and recommendations are provided in the following sections.';
    }
  }
}

module.exports = new ReportGenerator();
