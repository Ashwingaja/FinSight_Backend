const logger = require('../../utils/logger');

class DataMapper {
  constructor() {
    // Common column name patterns for financial categories
    this.patterns = {
      date: [
        'date',
        'transaction_date',
        'txn_date',
        'posting_date',
        'value_date',
        'invoice_date',
      ],
      description: [
        'description',
        'narration',
        'particulars',
        'details',
        'remarks',
        'transaction_details',
      ],
      debit: ['debit', 'withdrawal', 'dr', 'expense', 'payment'],
      credit: ['credit', 'deposit', 'cr', 'income', 'receipt', 'revenue'],
      amount: ['amount', 'value', 'total'],
      balance: ['balance', 'closing_balance', 'available_balance'],
      category: ['category', 'type', 'expense_type', 'income_type'],
      reference: ['reference', 'ref_no', 'transaction_id', 'txn_id', 'invoice_no'],
    };
  }

  // Find matching column for a category
  findColumn(columns, category) {
    const patterns = this.patterns[category] || [];

    for (const pattern of patterns) {
      const match = columns.find((col) =>
        col.toLowerCase().includes(pattern.toLowerCase())
      );
      if (match) return match;
    }

    return null;
  }

  // Map normalized data to financial categories
  mapToFinancialCategories(normalizedData, schema) {
    try {
      const columns = Object.keys(schema);

      // Identify key columns
      const mapping = {
        date: this.findColumn(columns, 'date'),
        description: this.findColumn(columns, 'description'),
        debit: this.findColumn(columns, 'debit'),
        credit: this.findColumn(columns, 'credit'),
        amount: this.findColumn(columns, 'amount'),
        balance: this.findColumn(columns, 'balance'),
        category: this.findColumn(columns, 'category'),
        reference: this.findColumn(columns, 'reference'),
      };

      // Map each row to standard format
      const mappedData = normalizedData.map((row) => {
        const mapped = {
          date: row[mapping.date] || null,
          description: row[mapping.description] || '',
          reference: row[mapping.reference] || '',
          category: row[mapping.category] || 'Uncategorized',
        };

        // Handle amount (could be in debit/credit or single amount column)
        if (mapping.debit && mapping.credit) {
          mapped.debit = row[mapping.debit] || 0;
          mapped.credit = row[mapping.credit] || 0;
          mapped.amount = mapped.credit - mapped.debit;
          mapped.type = mapped.debit > 0 ? 'expense' : 'income';
        } else if (mapping.amount) {
          mapped.amount = row[mapping.amount] || 0;

          // Try to determine type from category/type column first
          if (mapping.category && row[mapping.category]) {
            const categoryValue = row[mapping.category].toString().toLowerCase();
            if (categoryValue.includes('income') || categoryValue.includes('credit') ||
              categoryValue.includes('revenue') || categoryValue.includes('receipt')) {
              mapped.type = 'income';
            } else if (categoryValue.includes('expense') || categoryValue.includes('debit') ||
              categoryValue.includes('payment') || categoryValue.includes('withdrawal')) {
              mapped.type = 'expense';
            } else {
              // Use description-based detection
              mapped.type = this.detectTransactionType(row[mapping.description] || '');
            }
          } else {
            // Fallback to description-based detection
            mapped.type = this.detectTransactionType(row[mapping.description] || '');
          }

          // Set debit/credit based on type
          if (mapped.type === 'expense') {
            mapped.debit = Math.abs(mapped.amount);
            mapped.credit = 0;
          } else {
            mapped.debit = 0;
            mapped.credit = Math.abs(mapped.amount);
          }
        }

        mapped.balance = row[mapping.balance] || null;

        return mapped;
      });

      logger.info(`Data mapping completed: ${mappedData.length} rows`);

      return {
        success: true,
        data: mappedData,
        mapping,
      };
    } catch (error) {
      logger.error(`Data mapping failed: ${error.message}`);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Detect transaction type from description
  detectTransactionType(description) {
    const lowerDesc = description.toLowerCase();

    // Income keywords
    const incomeKeywords = [
      'sales', 'revenue', 'income', 'receipt', 'deposit', 'credit',
      'payment received', 'collection', 'invoice', 'billing', 'consulting',
      'service fee', 'commission', 'interest earned', 'dividend', 'refund received'
    ];

    // Expense keywords
    const expenseKeywords = [
      'expense', 'payment', 'debit', 'withdrawal', 'purchase', 'buy',
      'rent', 'salary', 'wages', 'utility', 'bill', 'tax', 'fee',
      'subscription', 'insurance', 'loan', 'emi', 'supplies', 'fuel',
      'maintenance', 'repair', 'advertising', 'marketing'
    ];

    // Check income keywords first
    for (const keyword of incomeKeywords) {
      if (lowerDesc.includes(keyword)) {
        return 'income';
      }
    }

    // Check expense keywords
    for (const keyword of expenseKeywords) {
      if (lowerDesc.includes(keyword)) {
        return 'expense';
      }
    }

    // Default to expense if unclear
    return 'expense';
  }

  // Categorize transactions based on description
  categorizeTransaction(description) {
    const categories = {
      salary: ['salary', 'wages', 'payroll'],
      rent: ['rent', 'lease'],
      utilities: ['electricity', 'water', 'gas', 'internet', 'phone'],
      supplies: ['supplies', 'stationery', 'materials'],
      inventory: ['inventory', 'stock', 'purchase', 'goods'],
      marketing: ['marketing', 'advertising', 'promotion'],
      travel: ['travel', 'fuel', 'transport', 'vehicle'],
      professional: ['professional', 'consultant', 'legal', 'accounting'],
      insurance: ['insurance', 'premium'],
      loan: ['loan', 'emi', 'interest'],
      tax: ['tax', 'gst', 'tds'],
      sales: ['sales', 'revenue', 'invoice'],
      other_income: ['interest', 'dividend', 'refund'],
    };

    const lowerDesc = description.toLowerCase();

    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some((keyword) => lowerDesc.includes(keyword))) {
        return category;
      }
    }

    return 'other';
  }

  // Auto-categorize all transactions
  autoCategorize(mappedData) {
    return mappedData.map((row) => {
      if (row.category === 'Uncategorized' || !row.category) {
        row.category = this.categorizeTransaction(row.description);
      }
      return row;
    });
  }

  // Aggregate data by category
  aggregateByCategory(mappedData) {
    const aggregated = {
      income: {},
      expenses: {},
    };

    mappedData.forEach((row) => {
      const category = row.category;
      const amount = Math.abs(row.amount);

      if (row.type === 'income') {
        aggregated.income[category] = (aggregated.income[category] || 0) + amount;
      } else {
        aggregated.expenses[category] = (aggregated.expenses[category] || 0) + amount;
      }
    });

    return aggregated;
  }

  // Calculate date range
  getDateRange(mappedData) {
    const dates = mappedData
      .map((row) => row.date)
      .filter((date) => date instanceof Date);

    if (dates.length === 0) {
      return { start: null, end: null };
    }

    return {
      start: new Date(Math.min(...dates)),
      end: new Date(Math.max(...dates)),
    };
  }
}

module.exports = new DataMapper();
