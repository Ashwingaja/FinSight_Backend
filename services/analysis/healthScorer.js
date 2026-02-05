const logger = require('../../utils/logger');
const { calculatePercentage } = require('../../utils/validators');

class HealthScorer {
  // Calculate profitability score (0-100)
  calculateProfitabilityScore(profitability, revenue) {
    let score = 0;

    // Net margin contribution (40 points)
    if (profitability.netMargin >= 20) score += 40;
    else if (profitability.netMargin >= 15) score += 30;
    else if (profitability.netMargin >= 10) score += 20;
    else if (profitability.netMargin >= 5) score += 10;

    // Gross margin contribution (30 points)
    if (profitability.grossMargin >= 40) score += 30;
    else if (profitability.grossMargin >= 30) score += 20;
    else if (profitability.grossMargin >= 20) score += 10;

    // Profitability trend (30 points)
    if (profitability.netProfit > 0) score += 30;
    else if (profitability.netProfit > -revenue.total * 0.05) score += 15;

    return Math.min(100, score);
  }

  // Calculate liquidity score (0-100)
  calculateLiquidityScore(cashFlow, workingCapital, ratios) {
    let score = 0;

    // Current ratio contribution (40 points)
    if (ratios.currentRatio >= 2) score += 40;
    else if (ratios.currentRatio >= 1.5) score += 30;
    else if (ratios.currentRatio >= 1) score += 20;
    else if (ratios.currentRatio >= 0.5) score += 10;

    // Cash flow contribution (30 points)
    if (cashFlow.netCashFlow > 0) score += 30;
    else if (cashFlow.netCashFlow > -cashFlow.closingBalance * 0.1) score += 15;

    // Working capital contribution (30 points)
    if (workingCapital.gap >= 0) score += 30;
    else if (workingCapital.gap >= -workingCapital.required * 0.2) score += 15;

    return Math.min(100, score);
  }

  // Calculate efficiency score (0-100)
  calculateEfficiencyScore(revenue, expenses) {
    let score = 50; // Base score

    // Revenue growth (would need historical data)
    // For now, use revenue to expense ratio
    const revenueToExpenseRatio = expenses.total > 0 ? revenue.total / expenses.total : 0;

    if (revenueToExpenseRatio >= 1.5) score += 50;
    else if (revenueToExpenseRatio >= 1.2) score += 30;
    else if (revenueToExpenseRatio >= 1.0) score += 10;
    else score -= 20;

    return Math.max(0, Math.min(100, score));
  }

  // Calculate solvency score (0-100)
  calculateSolvencyScore(ratios, loans) {
    let score = 100;

    // Debt to equity ratio (would need balance sheet)
    // For now, use simplified approach
    if (loans && loans.total > 0) {
      score -= 20;
    }

    if (ratios.debtToEquity > 2) score -= 30;
    else if (ratios.debtToEquity > 1) score -= 15;

    return Math.max(0, score);
  }

  // Calculate overall health score
  calculateHealthScore(financialData) {
    try {
      const { revenue, expenses, profitability, cashFlow, ratios, workingCapital, loans } =
        financialData;

      // Calculate component scores
      const profitabilityScore = this.calculateProfitabilityScore(profitability, revenue);
      const liquidityScore = this.calculateLiquidityScore(cashFlow, workingCapital, ratios);
      const efficiencyScore = this.calculateEfficiencyScore(revenue, expenses);
      const solvencyScore = this.calculateSolvencyScore(ratios, loans);

      // Weighted average (can be adjusted based on business type)
      const weights = {
        profitability: 0.35,
        liquidity: 0.30,
        efficiency: 0.20,
        solvency: 0.15,
      };

      const overall =
        profitabilityScore * weights.profitability +
        liquidityScore * weights.liquidity +
        efficiencyScore * weights.efficiency +
        solvencyScore * weights.solvency;

      logger.info(`Health score calculated: ${overall.toFixed(2)}`);

      return {
        overall: Math.round(overall),
        components: {
          profitability: Math.round(profitabilityScore),
          liquidity: Math.round(liquidityScore),
          efficiency: Math.round(efficiencyScore),
          solvency: Math.round(solvencyScore),
        },
      };
    } catch (error) {
      logger.error(`Health score calculation failed: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new HealthScorer();
