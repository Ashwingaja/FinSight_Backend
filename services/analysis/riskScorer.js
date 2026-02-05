const logger = require('../../utils/logger');

class RiskScorer {
  // Calculate cash flow risk (0-100, higher = more risk)
  calculateCashFlowRisk(cashFlow, expenses) {
    let risk = 0;

    const monthlyExpenses = expenses.total / 12;
    const cashRunway = monthlyExpenses > 0 ? cashFlow.closingBalance / monthlyExpenses : 12;

    // Cash runway risk
    if (cashRunway < 1) risk += 40;
    else if (cashRunway < 3) risk += 30;
    else if (cashRunway < 6) risk += 15;

    // Negative cash flow risk
    if (cashFlow.netCashFlow < 0) {
      risk += 30;
    }

    // Cash flow volatility (simplified)
    if (cashFlow.operating < 0) risk += 30;

    return Math.min(100, risk);
  }

  // Calculate debt risk (0-100)
  calculateDebtRisk(loans, revenue, profitability) {
    let risk = 0;

    if (!loans || loans.total === 0) return 0;

    // Debt to revenue ratio
    const debtToRevenue = revenue.total > 0 ? loans.total / revenue.total : 1;

    if (debtToRevenue > 1) risk += 40;
    else if (debtToRevenue > 0.5) risk += 25;
    else if (debtToRevenue > 0.3) risk += 10;

    // Debt service coverage (simplified)
    const annualProfit = profitability.netProfit;
    const estimatedDebtService = loans.total * 0.15; // Assume 15% annual cost

    if (annualProfit < estimatedDebtService) risk += 40;
    else if (annualProfit < estimatedDebtService * 1.5) risk += 20;

    // High interest burden
    if (loans.details && loans.details.length > 0) {
      const avgInterest =
        loans.details.reduce((sum, loan) => sum + (loan.interestRate || 0), 0) /
        loans.details.length;
      if (avgInterest > 15) risk += 20;
    }

    return Math.min(100, risk);
  }

  // Calculate operational risk (0-100)
  calculateOperationalRisk(revenue, expenses, profitability) {
    let risk = 0;

    // Low profitability risk
    if (profitability.netMargin < 0) risk += 40;
    else if (profitability.netMargin < 5) risk += 25;
    else if (profitability.netMargin < 10) risk += 10;

    // Revenue concentration (simplified - would need detailed breakdown)
    if (revenue.streams && revenue.streams.length > 0) {
      const topStream = Math.max(...revenue.streams.map((s) => s.percentage));
      if (topStream > 70) risk += 30;
      else if (topStream > 50) risk += 15;
    }

    // High expense ratio
    const expenseRatio = revenue.total > 0 ? (expenses.total / revenue.total) * 100 : 100;
    if (expenseRatio > 95) risk += 30;
    else if (expenseRatio > 85) risk += 15;

    return Math.min(100, risk);
  }

  // Calculate market risk (0-100)
  calculateMarketRisk(businessType) {
    // Simplified market risk based on business type
    const riskLevels = {
      Manufacturing: 40,
      Retail: 50,
      Agriculture: 60,
      Services: 30,
      Logistics: 45,
      'E-commerce': 55,
      Other: 50,
    };

    return riskLevels[businessType] || 50;
  }

  // Calculate overall risk score
  calculateRiskScore(financialData, businessType = 'Other') {
    try {
      const { revenue, expenses, profitability, cashFlow, loans } = financialData;

      // Calculate component risks
      const cashFlowRisk = this.calculateCashFlowRisk(cashFlow, expenses);
      const debtRisk = this.calculateDebtRisk(loans, revenue, profitability);
      const operationalRisk = this.calculateOperationalRisk(revenue, expenses, profitability);
      const marketRisk = this.calculateMarketRisk(businessType);

      // Weighted average
      const weights = {
        cashFlowRisk: 0.35,
        debtRisk: 0.25,
        operationalRisk: 0.30,
        marketRisk: 0.10,
      };

      const overall =
        cashFlowRisk * weights.cashFlowRisk +
        debtRisk * weights.debtRisk +
        operationalRisk * weights.operationalRisk +
        marketRisk * weights.marketRisk;

      logger.info(`Risk score calculated: ${overall.toFixed(2)}`);

      return {
        overall: Math.round(overall),
        factors: {
          cashFlowRisk: Math.round(cashFlowRisk),
          debtRisk: Math.round(debtRisk),
          operationalRisk: Math.round(operationalRisk),
          marketRisk: Math.round(marketRisk),
        },
      };
    } catch (error) {
      logger.error(`Risk score calculation failed: ${error.message}`);
      throw error;
    }
  }

  // Calculate creditworthiness
  calculateCreditworthiness(healthScore, riskScore) {
    // Combine health and risk scores
    const score = (healthScore * 0.6 + (100 - riskScore) * 0.4);

    // Determine rating
    let rating;
    if (score >= 90) rating = 'AAA';
    else if (score >= 80) rating = 'AA';
    else if (score >= 70) rating = 'A';
    else if (score >= 60) rating = 'BBB';
    else if (score >= 50) rating = 'BB';
    else if (score >= 40) rating = 'B';
    else if (score >= 30) rating = 'C';
    else rating = 'D';

    return {
      score: Math.round(score),
      rating,
    };
  }
}

module.exports = new RiskScorer();
