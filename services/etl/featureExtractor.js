const logger = require('../../utils/logger');
const { calculatePercentage } = require('../../utils/validators');

class FeatureExtractor {
  // Extract revenue features
  extractRevenueFeatures(mappedData) {
    const incomeTransactions = mappedData.filter((row) => row.type === 'income');
    
    const total = incomeTransactions.reduce((sum, row) => sum + Math.abs(row.amount), 0);
    
    // Group by category
    const streams = {};
    incomeTransactions.forEach((row) => {
      const category = row.category;
      streams[category] = (streams[category] || 0) + Math.abs(row.amount);
    });

    // Convert to array with percentages
    const revenueStreams = Object.entries(streams).map(([category, amount]) => ({
      category,
      amount,
      percentage: calculatePercentage(amount, total),
    }));

    // Monthly revenue
    const monthlyData = this.aggregateByMonth(incomeTransactions);

    return {
      total,
      streams: revenueStreams,
      monthlyData,
    };
  }

  // Extract expense features
  extractExpenseFeatures(mappedData) {
    const expenseTransactions = mappedData.filter((row) => row.type === 'expense');
    
    const total = expenseTransactions.reduce((sum, row) => sum + Math.abs(row.amount), 0);
    
    // Group by category
    const categories = {};
    expenseTransactions.forEach((row) => {
      const category = row.category;
      categories[category] = (categories[category] || 0) + Math.abs(row.amount);
    });

    // Convert to array with percentages
    const expenseCategories = Object.entries(categories).map(([category, amount]) => ({
      category,
      amount,
      percentage: calculatePercentage(amount, total),
    }));

    // Monthly expenses
    const monthlyData = this.aggregateByMonth(expenseTransactions);

    return {
      total,
      categories: expenseCategories,
      monthlyData,
    };
  }

  // Aggregate transactions by month
  aggregateByMonth(transactions) {
    const monthly = {};

    transactions.forEach((row) => {
      if (!row.date) return;

      const date = new Date(row.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      monthly[monthKey] = (monthly[monthKey] || 0) + Math.abs(row.amount);
    });

    return Object.entries(monthly)
      .map(([month, amount]) => ({ month, amount }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }

  // Calculate profitability metrics
  calculateProfitability(revenue, expenses) {
    const grossProfit = revenue.total - expenses.total;
    const grossMargin = calculatePercentage(grossProfit, revenue.total);
    const netProfit = grossProfit; // Simplified - would include other adjustments
    const netMargin = calculatePercentage(netProfit, revenue.total);

    return {
      grossProfit,
      netProfit,
      grossMargin,
      netMargin,
      ebitda: netProfit, // Simplified
    };
  }

  // Calculate cash flow
  calculateCashFlow(mappedData) {
    const sortedData = [...mappedData].sort((a, b) => {
      if (!a.date || !b.date) return 0;
      return new Date(a.date) - new Date(b.date);
    });

    let openingBalance = 0;
    let netCashFlow = 0;

    // Calculate net cash flow
    sortedData.forEach((row) => {
      netCashFlow += row.amount;
    });

    // Get closing balance from last transaction
    const lastTransaction = sortedData[sortedData.length - 1];
    const closingBalance = lastTransaction?.balance || openingBalance + netCashFlow;

    return {
      operating: netCashFlow, // Simplified
      investing: 0,
      financing: 0,
      netCashFlow,
      openingBalance,
      closingBalance,
    };
  }

  // Calculate financial ratios
  calculateRatios(revenue, expenses, cashFlow) {
    // Simplified ratios - would need balance sheet data for accurate calculations
    const currentAssets = cashFlow.closingBalance;
    const currentLiabilities = expenses.total * 0.2; // Estimate

    return {
      currentRatio: currentLiabilities > 0 ? currentAssets / currentLiabilities : 0,
      quickRatio: currentLiabilities > 0 ? currentAssets / currentLiabilities : 0,
      debtToEquity: 0, // Would need balance sheet
      returnOnAssets: 0,
      returnOnEquity: 0,
      assetTurnover: 0,
      inventoryTurnover: 0,
      receivablesTurnover: 0,
    };
  }

  // Calculate working capital
  calculateWorkingCapital(cashFlow, expenses) {
    const current = cashFlow.closingBalance;
    const monthlyExpenses = expenses.total / 12; // Assuming annual data
    const required = monthlyExpenses * 3; // 3 months of expenses
    const gap = current - required;

    return {
      current,
      required,
      gap,
    };
  }

  // Main feature extraction method
  extract(mappedData) {
    try {
      const revenue = this.extractRevenueFeatures(mappedData);
      const expenses = this.extractExpenseFeatures(mappedData);
      const profitability = this.calculateProfitability(revenue, expenses);
      const cashFlow = this.calculateCashFlow(mappedData);
      const ratios = this.calculateRatios(revenue, expenses, cashFlow);
      const workingCapital = this.calculateWorkingCapital(cashFlow, expenses);

      // Get date range
      const dates = mappedData
        .map((row) => row.date)
        .filter((date) => date instanceof Date);

      const period = {
        startDate: dates.length > 0 ? new Date(Math.min(...dates)) : new Date(),
        endDate: dates.length > 0 ? new Date(Math.max(...dates)) : new Date(),
      };

      logger.info('Feature extraction completed');

      return {
        success: true,
        features: {
          period,
          revenue,
          expenses,
          profitability,
          cashFlow,
          ratios,
          workingCapital,
          accountsReceivable: { total: 0, aging: [] },
          accountsPayable: { total: 0, aging: [] },
          inventory: { value: 0, turnoverRatio: 0 },
          loans: { total: 0, details: [] },
        },
      };
    } catch (error) {
      logger.error(`Feature extraction failed: ${error.message}`);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = new FeatureExtractor();
