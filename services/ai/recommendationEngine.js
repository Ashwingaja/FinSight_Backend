const gemini = require('./gemini');
const logger = require('../../utils/logger');
const { formatCurrency } = require('../../utils/validators');

class RecommendationEngine {
  // Generate recommendations based on analysis
  async generateRecommendations(financialData, scores, insights) {
    try {
      const recommendations = [];

      // Rule-based recommendations
      recommendations.push(...this.generateRuleBasedRecommendations(financialData, scores));

      // AI-powered recommendations
      try {
        const aiRecommendations = await this.generateAIRecommendations(
          financialData,
          scores,
          insights
        );
        recommendations.push(...aiRecommendations);
      } catch (error) {
        logger.warn(`AI recommendations generation failed: ${error.message}`);
      }

      // Sort by priority
      recommendations.sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });

      logger.info(`Generated ${recommendations.length} recommendations`);
      return recommendations;
    } catch (error) {
      logger.error(`Recommendation generation failed: ${error.message}`);
      throw error;
    }
  }

  // Generate rule-based recommendations
  generateRuleBasedRecommendations(financialData, scores) {
    const recommendations = [];
    const { revenue, expenses, profitability, cashFlow, workingCapital } = financialData;

    // Cash management recommendations
    if (cashFlow.netCashFlow < 0 || workingCapital.gap < 0) {
      recommendations.push({
        category: 'cash_management',
        priority: 'high',
        title: 'Improve Cash Flow Management',
        description:
          'Your business needs immediate attention to cash flow. Consider implementing stricter payment terms and accelerating collections.',
        expectedImpact: 'Could improve cash position by 15-20% within 3 months',
        actionItems: [
          'Implement 30-day payment terms for new customers',
          'Offer early payment discounts (2% for 10-day payment)',
          'Review and reduce inventory levels',
          'Negotiate extended payment terms with suppliers',
        ],
        financialProducts: [
          {
            productType: 'Working Capital Loan',
            provider: 'Banks/NBFCs',
            description: 'Short-term loan to bridge cash flow gaps',
            estimatedBenefit: 'Immediate liquidity support',
          },
        ],
      });
    }

    // Cost optimization recommendations
    const topExpenses = expenses.categories
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 3);

    if (topExpenses.length > 0) {
      recommendations.push({
        category: 'cost_optimization',
        priority: 'medium',
        title: 'Optimize Major Expense Categories',
        description: `Your top expense categories are: ${topExpenses.map((e) => e.category).join(', ')}. Focus on reducing these costs.`,
        expectedImpact: 'Potential savings of 10-15% in major expense categories',
        actionItems: [
          'Negotiate better rates with existing vendors',
          'Explore bulk purchasing discounts',
          'Consider alternative suppliers',
          'Implement expense tracking and approval workflows',
        ],
      });
    }

    // Revenue growth recommendations
    if (profitability.netMargin > 10 && cashFlow.netCashFlow > 0) {
      recommendations.push({
        category: 'revenue_growth',
        priority: 'medium',
        title: 'Invest in Growth Opportunities',
        description:
          'Your strong financial position allows for strategic investments in growth.',
        expectedImpact: 'Potential revenue increase of 20-30%',
        actionItems: [
          'Expand to new markets or customer segments',
          'Invest in marketing and sales',
          'Develop new products or services',
          'Consider strategic partnerships',
        ],
        financialProducts: [
          {
            productType: 'Business Expansion Loan',
            provider: 'Banks',
            description: 'Term loan for business expansion',
            estimatedBenefit: 'Fuel growth initiatives',
          },
        ],
      });
    }

    // Debt management recommendations
    if (financialData.loans && financialData.loans.total > 0) {
      recommendations.push({
        category: 'debt_management',
        priority: 'high',
        title: 'Optimize Debt Structure',
        description: 'Review your existing loans and consider refinancing options.',
        expectedImpact: 'Potential interest savings of 2-5%',
        actionItems: [
          'Compare interest rates across lenders',
          'Consider debt consolidation',
          'Negotiate better terms with existing lenders',
          'Prioritize high-interest debt repayment',
        ],
        financialProducts: [
          {
            productType: 'Debt Refinancing',
            provider: 'Banks/NBFCs',
            description: 'Refinance existing loans at lower rates',
            estimatedBenefit: 'Reduce interest burden',
          },
        ],
      });
    }

    // Working capital optimization
    if (workingCapital.current < workingCapital.required) {
      recommendations.push({
        category: 'working_capital',
        priority: 'high',
        title: 'Strengthen Working Capital Position',
        description: `You need additional ${formatCurrency(Math.abs(workingCapital.gap))} in working capital.`,
        expectedImpact: 'Improved operational stability',
        actionItems: [
          'Accelerate accounts receivable collection',
          'Optimize inventory levels',
          'Extend accounts payable terms',
          'Consider working capital financing',
        ],
        financialProducts: [
          {
            productType: 'Invoice Financing',
            provider: 'NBFCs/Fintech',
            description: 'Get immediate cash against pending invoices',
            estimatedBenefit: 'Unlock cash tied in receivables',
          },
          {
            productType: 'Overdraft Facility',
            provider: 'Banks',
            description: 'Flexible credit line for short-term needs',
            estimatedBenefit: 'Buffer for cash flow fluctuations',
          },
        ],
      });
    }

    return recommendations;
  }

  // Generate AI-powered recommendations
  async generateAIRecommendations(financialData, scores, insights) {
    const { revenue, expenses, profitability } = financialData;

    const criticalInsights = insights
      .filter((i) => i.severity === 'critical' || i.severity === 'warning')
      .slice(0, 3);

    const prompt = `As a business financial advisor, provide 2 specific, actionable recommendations based on this financial data:

Revenue: ${formatCurrency(revenue.total)}
Expenses: ${formatCurrency(expenses.total)}
Net Profit: ${formatCurrency(profitability.netProfit)}
Health Score: ${scores.healthScore.overall}/100
Risk Score: ${scores.riskScore.overall}/100

Key Issues:
${criticalInsights.map((i) => `- ${i.title}: ${i.description}`).join('\n')}

For each recommendation, provide:
- Category: [category]
- Priority: [high/medium/low]
- Title: [brief title]
- Description: [one sentence]
- Expected Impact: [one sentence]
- Action Items: [2-3 specific actions]`;

    try {
      const response = await gemini.generateText(prompt, 500);
      const aiRecommendations = this.parseAIRecommendations(response);
      return aiRecommendations;
    } catch (error) {
      logger.error(`AI recommendation generation failed: ${error.message}`);
      return [];
    }
  }

  // Parse AI recommendations
  parseAIRecommendations(response) {
    const recommendations = [];
    const lines = response.split('\n').filter((line) => line.trim());

    let currentRec = {};

    lines.forEach((line) => {
      if (line.includes('Category:')) {
        if (Object.keys(currentRec).length > 0) {
          recommendations.push(currentRec);
        }
        currentRec = {
          category: line.split(':')[1]?.trim().toLowerCase().replace(/\s+/g, '_') || 'other',
          actionItems: [],
        };
      } else if (line.includes('Priority:')) {
        const priority = line.split(':')[1]?.trim().toLowerCase() || 'medium';
        currentRec.priority = ['high', 'medium', 'low'].includes(priority) ? priority : 'medium';
      } else if (line.includes('Title:')) {
        currentRec.title = line.split(':')[1]?.trim() || '';
      } else if (line.includes('Description:')) {
        currentRec.description = line.split(':')[1]?.trim() || '';
      } else if (line.includes('Expected Impact:')) {
        currentRec.expectedImpact = line.split(':')[1]?.trim() || '';
      } else if (line.includes('Action Items:')) {
        // Next lines are action items
      } else if (line.trim().startsWith('-') && currentRec.actionItems) {
        currentRec.actionItems.push(line.trim().substring(1).trim());
      }
    });

    if (Object.keys(currentRec).length > 0) {
      recommendations.push(currentRec);
    }

    return recommendations.filter((r) => r.title && r.description);
  }
}

module.exports = new RecommendationEngine();
