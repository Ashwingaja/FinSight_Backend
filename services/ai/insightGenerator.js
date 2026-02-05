const gemini = require('./gemini');
const logger = require('../../utils/logger');
const { formatCurrency } = require('../../utils/validators');

class InsightGenerator {
  // Generate insights from financial data
  async generateInsights(financialData, scores) {
    try {
      const insights = [];

      // Rule-based insights
      insights.push(...this.generateRuleBasedInsights(financialData, scores));

      // AI-powered insights
      try {
        const aiInsights = await this.generateAIInsights(financialData, scores);
        insights.push(...aiInsights);
      } catch (error) {
        logger.warn(`AI insights generation failed: ${error.message}`);
        // Continue with rule-based insights only
      }

      logger.info(`Generated ${insights.length} insights`);
      return insights;
    } catch (error) {
      logger.error(`Insight generation failed: ${error.message}`);
      throw error;
    }
  }

  // Generate rule-based insights
  generateRuleBasedInsights(financialData, scores) {
    const insights = [];
    const { revenue, expenses, profitability, cashFlow, workingCapital } = financialData;

    // Profitability insights
    if (profitability.netMargin < 5) {
      insights.push({
        category: 'profitability',
        severity: profitability.netMargin < 0 ? 'critical' : 'warning',
        title: 'Low Profit Margin',
        description: `Your net profit margin is ${profitability.netMargin.toFixed(1)}%, which is below the healthy threshold of 10%.`,
        impact: 'This indicates potential issues with pricing, cost control, or operational efficiency.',
        generatedBy: 'rule_based',
      });
    }

    // Cash flow insights
    if (cashFlow.netCashFlow < 0) {
      insights.push({
        category: 'cash_flow',
        severity: 'critical',
        title: 'Negative Cash Flow',
        description: `Your business has a negative cash flow of ${formatCurrency(Math.abs(cashFlow.netCashFlow))}.`,
        impact: 'This could lead to liquidity issues and difficulty meeting short-term obligations.',
        generatedBy: 'rule_based',
      });
    }

    // Working capital insights
    if (workingCapital.gap < 0) {
      insights.push({
        category: 'working_capital',
        severity: 'warning',
        title: 'Working Capital Shortage',
        description: `You have a working capital gap of ${formatCurrency(Math.abs(workingCapital.gap))}.`,
        impact: 'This may affect your ability to cover day-to-day operations and unexpected expenses.',
        generatedBy: 'rule_based',
      });
    }

    // Expense insights
    if (expenses.total > revenue.total * 0.9) {
      insights.push({
        category: 'expenses',
        severity: 'warning',
        title: 'High Expense Ratio',
        description: `Your expenses are ${((expenses.total / revenue.total) * 100).toFixed(1)}% of revenue.`,
        impact: 'Consider reviewing and optimizing your expense structure to improve profitability.',
        generatedBy: 'rule_based',
      });
    }

    // Positive insights
    if (profitability.netMargin > 15) {
      insights.push({
        category: 'profitability',
        severity: 'positive',
        title: 'Strong Profit Margin',
        description: `Your net profit margin of ${profitability.netMargin.toFixed(1)}% is excellent.`,
        impact: 'This indicates efficient operations and good pricing strategy.',
        generatedBy: 'rule_based',
      });
    }

    if (cashFlow.netCashFlow > revenue.total * 0.1) {
      insights.push({
        category: 'cash_flow',
        severity: 'positive',
        title: 'Healthy Cash Flow',
        description: `Strong positive cash flow of ${formatCurrency(cashFlow.netCashFlow)}.`,
        impact: 'This provides financial flexibility for growth and investments.',
        generatedBy: 'rule_based',
      });
    }

    return insights;
  }

  // Generate AI-powered insights
  async generateAIInsights(financialData, scores) {
    const { revenue, expenses, profitability, cashFlow } = financialData;

    const prompt = `As a financial analyst, analyze the following business financial data and provide 2-3 key insights:

Revenue: ${formatCurrency(revenue.total)}
Expenses: ${formatCurrency(expenses.total)}
Net Profit: ${formatCurrency(profitability.netProfit)}
Net Margin: ${profitability.netMargin.toFixed(1)}%
Cash Flow: ${formatCurrency(cashFlow.netCashFlow)}
Health Score: ${scores.healthScore.overall}/100
Risk Score: ${scores.riskScore.overall}/100

Provide concise, actionable insights focusing on the most important findings. Format each insight as:
- Category: [category]
- Title: [brief title]
- Description: [one sentence description]
- Impact: [one sentence impact]`;

    try {
      const response = await gemini.generateText(prompt, 400);
      
      // Parse AI response into structured insights
      const aiInsights = this.parseAIResponse(response);
      return aiInsights;
    } catch (error) {
      logger.error(`AI insight generation failed: ${error.message}`);
      return [];
    }
  }

  // Parse AI response into structured format
  parseAIResponse(response) {
    const insights = [];
    
    // Simple parsing - in production, this would be more sophisticated
    const lines = response.split('\n').filter((line) => line.trim());
    
    let currentInsight = {};
    
    lines.forEach((line) => {
      if (line.includes('Category:')) {
        if (Object.keys(currentInsight).length > 0) {
          insights.push(currentInsight);
        }
        currentInsight = {
          category: line.split(':')[1]?.trim().toLowerCase() || 'other',
          severity: 'info',
          generatedBy: 'ai',
        };
      } else if (line.includes('Title:')) {
        currentInsight.title = line.split(':')[1]?.trim() || '';
      } else if (line.includes('Description:')) {
        currentInsight.description = line.split(':')[1]?.trim() || '';
      } else if (line.includes('Impact:')) {
        currentInsight.impact = line.split(':')[1]?.trim() || '';
      }
    });

    if (Object.keys(currentInsight).length > 0) {
      insights.push(currentInsight);
    }

    return insights.filter((i) => i.title && i.description);
  }
}

module.exports = new InsightGenerator();
