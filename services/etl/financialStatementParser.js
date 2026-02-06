const logger = require('../../utils/logger');

/**
 * Parser for financial statement CSV files
 * Handles monthly aggregated data (Revenue, COGS, Expenses columns)
 * instead of transaction-level data
 */
class FinancialStatementParser {
    /**
     * Parse financial statement CSV data
     * Expected columns: Date, Revenue, COGS, Operating_Expenses, Employee_Costs, etc.
     */
    parseFinancialStatements(data) {
        try {
            if (!data || data.length === 0) {
                throw new Error('No data to parse');
            }

            // Get column names from first row
            const columns = Object.keys(data[0]);
            logger.info(`Detected columns: ${columns.join(', ')}`);

            // Identify column mappings
            const mapping = this.identifyColumns(columns);

            // Parse each row
            const parsedRows = data.map(row => this.parseRow(row, mapping));

            // Calculate aggregated totals
            const aggregated = this.aggregateData(parsedRows);

            logger.info(`Parsed ${parsedRows.length} months of financial data`);
            logger.info(`Total Revenue: ${aggregated.totalRevenue}`);
            logger.info(`Total Expenses: ${aggregated.totalExpenses}`);

            return {
                success: true,
                data: parsedRows,
                aggregated,
                mapping,
            };
        } catch (error) {
            logger.error(`Financial statement parsing failed: ${error.message}`);
            return {
                success: false,
                error: error.message,
            };
        }
    }

    /**
     * Identify which columns represent what
     */
    identifyColumns(columns) {
        const mapping = {
            date: null,
            revenue: [],
            expenses: [],
            assets: [],
            liabilities: [],
            other: [],
        };

        const lowerColumns = columns.map(c => c.toLowerCase());

        // Find date column
        mapping.date = columns.find((col, idx) =>
            lowerColumns[idx].includes('date') ||
            lowerColumns[idx].includes('month') ||
            lowerColumns[idx].includes('period')
        );

        // Categorize each column
        columns.forEach(col => {
            const lower = col.toLowerCase();

            // Revenue columns
            if (lower.includes('revenue') || lower.includes('sales') || lower.includes('income')) {
                mapping.revenue.push(col);
            }
            // Expense columns
            else if (lower.includes('expense') || lower.includes('cost') ||
                lower.includes('cogs') || lower.includes('operating') ||
                lower.includes('employee') || lower.includes('salary') ||
                lower.includes('wages') || lower.includes('interest')) {
                mapping.expenses.push(col);
            }
            // Asset columns
            else if (lower.includes('receivable') || lower.includes('inventory') ||
                lower.includes('asset')) {
                mapping.assets.push(col);
            }
            // Liability columns
            else if (lower.includes('payable') || lower.includes('loan') ||
                lower.includes('liability') || lower.includes('gst')) {
                mapping.liabilities.push(col);
            }
            // Skip date column
            else if (col !== mapping.date) {
                mapping.other.push(col);
            }
        });

        return mapping;
    }

    /**
     * Parse a single row
     */
    parseRow(row, mapping) {
        const parsed = {
            date: this.parseDate(row[mapping.date]),
            revenue: 0,
            expenses: 0,
            revenueBreakdown: {},
            expenseBreakdown: {},
            assets: {},
            liabilities: {},
        };

        // Sum up all revenue columns
        mapping.revenue.forEach(col => {
            const value = this.parseNumber(row[col]);
            parsed.revenue += value;
            parsed.revenueBreakdown[col] = value;
        });

        // Sum up all expense columns
        mapping.expenses.forEach(col => {
            const value = this.parseNumber(row[col]);
            parsed.expenses += value;
            parsed.expenseBreakdown[col] = value;
        });

        // Parse assets
        mapping.assets.forEach(col => {
            parsed.assets[col] = this.parseNumber(row[col]);
        });

        // Parse liabilities
        mapping.liabilities.forEach(col => {
            parsed.liabilities[col] = this.parseNumber(row[col]);
        });

        parsed.netProfit = parsed.revenue - parsed.expenses;
        parsed.netMargin = parsed.revenue > 0 ? (parsed.netProfit / parsed.revenue) * 100 : 0;

        return parsed;
    }

    /**
     * Aggregate all rows into totals
     */
    aggregateData(rows) {
        const aggregated = {
            totalRevenue: 0,
            totalExpenses: 0,
            totalNetProfit: 0,
            monthlyData: [],
            revenueByCategory: {},
            expensesByCategory: {},
            period: {
                startDate: null,
                endDate: null,
            },
        };

        rows.forEach(row => {
            aggregated.totalRevenue += row.revenue;
            aggregated.totalExpenses += row.expenses;
            aggregated.totalNetProfit += row.netProfit;

            // Track monthly data for charts
            aggregated.monthlyData.push({
                month: row.date,
                revenue: row.revenue,
                expenses: row.expenses,
                netProfit: row.netProfit,
            });

            // Aggregate revenue by category
            Object.entries(row.revenueBreakdown).forEach(([category, amount]) => {
                aggregated.revenueByCategory[category] =
                    (aggregated.revenueByCategory[category] || 0) + amount;
            });

            // Aggregate expenses by category
            Object.entries(row.expenseBreakdown).forEach(([category, amount]) => {
                aggregated.expensesByCategory[category] =
                    (aggregated.expensesByCategory[category] || 0) + amount;
            });
        });

        // Set period
        if (rows.length > 0) {
            aggregated.period.startDate = rows[0].date;
            aggregated.period.endDate = rows[rows.length - 1].date;
        }

        // Calculate averages
        aggregated.avgMonthlyRevenue = aggregated.totalRevenue / rows.length;
        aggregated.avgMonthlyExpenses = aggregated.totalExpenses / rows.length;
        aggregated.avgNetMargin = aggregated.totalRevenue > 0
            ? (aggregated.totalNetProfit / aggregated.totalRevenue) * 100
            : 0;

        return aggregated;
    }

    /**
     * Parse date string
     */
    parseDate(dateStr) {
        if (!dateStr) return null;

        // Handle YYYY-MM format
        if (/^\d{4}-\d{2}$/.test(dateStr)) {
            return new Date(dateStr + '-01');
        }

        return new Date(dateStr);
    }

    /**
     * Parse number from string
     */
    parseNumber(value) {
        if (typeof value === 'number') return value;
        if (!value) return 0;

        const cleaned = value.toString().replace(/[₹$,\s]/g, '');
        const parsed = parseFloat(cleaned);
        return isNaN(parsed) ? 0 : parsed;
    }

    /**
     * Convert parsed data to FinancialData model format
     */
    toFinancialDataFormat(parsedResult) {
        const { aggregated, data } = parsedResult;

        // Convert revenue categories to array format
        const revenueStreams = Object.entries(aggregated.revenueByCategory).map(([category, amount]) => ({
            category: this.formatCategoryName(category),
            amount,
            percentage: (amount / aggregated.totalRevenue) * 100,
        }));

        // Convert expense categories to array format
        const expenseCategories = Object.entries(aggregated.expensesByCategory).map(([category, amount]) => ({
            category: this.formatCategoryName(category),
            amount,
            percentage: (amount / aggregated.totalExpenses) * 100,
        }));

        // Get latest row for balance sheet items
        const latestRow = data[data.length - 1];
        const totalAssets = Object.values(latestRow.assets).reduce((sum, val) => sum + val, 0);
        const totalLiabilities = Object.values(latestRow.liabilities).reduce((sum, val) => sum + val, 0);

        return {
            period: aggregated.period,
            revenue: {
                total: aggregated.totalRevenue,
                streams: revenueStreams,
                monthlyData: aggregated.monthlyData.map(m => ({
                    month: m.month.toISOString().substring(0, 7),
                    amount: m.revenue,
                })),
            },
            expenses: {
                total: aggregated.totalExpenses,
                categories: expenseCategories,
                monthlyData: aggregated.monthlyData.map(m => ({
                    month: m.month.toISOString().substring(0, 7),
                    amount: m.expenses,
                })),
            },
            profitability: {
                grossProfit: aggregated.totalNetProfit,
                netProfit: aggregated.totalNetProfit,
                grossMargin: aggregated.avgNetMargin,
                netMargin: aggregated.avgNetMargin,
                ebitda: aggregated.totalNetProfit,
            },
            cashFlow: {
                operating: aggregated.totalNetProfit,
                investing: 0,
                financing: 0,
                netCashFlow: aggregated.totalNetProfit,
                openingBalance: 0,
                closingBalance: aggregated.totalNetProfit,
            },
            ratios: {
                currentRatio: totalLiabilities > 0 ? totalAssets / totalLiabilities : 0,
                quickRatio: totalLiabilities > 0 ? totalAssets / totalLiabilities : 0,
                debtToEquity: 0,
                returnOnAssets: 0,
                returnOnEquity: 0,
                assetTurnover: 0,
                inventoryTurnover: 0,
                receivablesTurnover: 0,
            },
            workingCapital: {
                current: totalAssets - totalLiabilities,
                required: aggregated.avgMonthlyExpenses * 3,
                gap: (totalAssets - totalLiabilities) - (aggregated.avgMonthlyExpenses * 3),
            },
            accountsReceivable: { total: latestRow.assets.Accounts_Receivable || 0, aging: [] },
            accountsPayable: { total: latestRow.liabilities.Accounts_Payable || 0, aging: [] },
            inventory: { value: latestRow.assets.Inventory || 0, turnoverRatio: 0 },
            loans: { total: latestRow.liabilities.Loan_Outstanding || 0, details: [] },
        };
    }

    /**
     * Format category name for display
     */
    formatCategoryName(name) {
        return name
            .replace(/_/g, ' ')
            .replace(/\b\w/g, l => l.toUpperCase());
    }
}

module.exports = new FinancialStatementParser();
