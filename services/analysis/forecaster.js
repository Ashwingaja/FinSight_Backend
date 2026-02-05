const logger = require('../../utils/logger');

class Forecaster {
  // Simple moving average forecast
  forecastMovingAverage(data, periods = 3) {
    if (data.length < 2) return [];

    const forecasts = [];
    const values = data.map((d) => d.amount);

    // Calculate average growth rate
    let totalGrowth = 0;
    for (let i = 1; i < values.length; i++) {
      if (values[i - 1] !== 0) {
        totalGrowth += (values[i] - values[i - 1]) / values[i - 1];
      }
    }
    const avgGrowthRate = values.length > 1 ? totalGrowth / (values.length - 1) : 0;

    // Generate forecasts
    let lastValue = values[values.length - 1];
    const lastDate = new Date(data[data.length - 1].month);

    for (let i = 1; i <= periods; i++) {
      const forecastValue = lastValue * (1 + avgGrowthRate);
      
      // Calculate next month
      const forecastDate = new Date(lastDate);
      forecastDate.setMonth(forecastDate.getMonth() + i);
      const period = `${forecastDate.getFullYear()}-${String(forecastDate.getMonth() + 1).padStart(2, '0')}`;

      // Confidence decreases with distance
      const confidence = Math.max(50, 90 - i * 10);

      forecasts.push({
        period,
        predicted: Math.round(forecastValue),
        confidence,
      });

      lastValue = forecastValue;
    }

    return forecasts;
  }

  // Forecast revenue
  forecastRevenue(monthlyRevenue, periods = 6) {
    try {
      if (!monthlyRevenue || monthlyRevenue.length === 0) {
        return [];
      }

      const forecasts = this.forecastMovingAverage(monthlyRevenue, periods);
      logger.info(`Revenue forecast generated for ${periods} periods`);
      return forecasts;
    } catch (error) {
      logger.error(`Revenue forecasting failed: ${error.message}`);
      return [];
    }
  }

  // Forecast expenses
  forecastExpenses(monthlyExpenses, periods = 6) {
    try {
      if (!monthlyExpenses || monthlyExpenses.length === 0) {
        return [];
      }

      const forecasts = this.forecastMovingAverage(monthlyExpenses, periods);
      logger.info(`Expense forecast generated for ${periods} periods`);
      return forecasts;
    } catch (error) {
      logger.error(`Expense forecasting failed: ${error.message}`);
      return [];
    }
  }

  // Forecast cash flow
  forecastCashFlow(revenueForecast, expenseForecast) {
    try {
      const cashFlowForecast = [];

      const minLength = Math.min(revenueForecast.length, expenseForecast.length);

      for (let i = 0; i < minLength; i++) {
        cashFlowForecast.push({
          period: revenueForecast[i].period,
          predicted: revenueForecast[i].predicted - expenseForecast[i].predicted,
          confidence: Math.min(revenueForecast[i].confidence, expenseForecast[i].confidence),
        });
      }

      logger.info(`Cash flow forecast generated for ${minLength} periods`);
      return cashFlowForecast;
    } catch (error) {
      logger.error(`Cash flow forecasting failed: ${error.message}`);
      return [];
    }
  }

  // Generate all forecasts
  generateForecasts(financialData, periods = 6) {
    try {
      const revenueForecast = this.forecastRevenue(financialData.revenue.monthlyData, periods);
      const expenseForecast = this.forecastExpenses(financialData.expenses.monthlyData, periods);
      const cashFlowForecast = this.forecastCashFlow(revenueForecast, expenseForecast);

      return {
        revenue: revenueForecast,
        expenses: expenseForecast,
        cashFlow: cashFlowForecast,
      };
    } catch (error) {
      logger.error(`Forecast generation failed: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new Forecaster();
