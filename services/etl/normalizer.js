const logger = require('../../utils/logger');
const { parseDate } = require('../../utils/validators');

class DataNormalizer {
  // Normalize column names
  normalizeColumnName(columnName) {
    return columnName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
  }

  // Normalize date values
  normalizeDate(dateValue) {
    if (!dateValue) return null;

    // If already a Date object
    if (dateValue instanceof Date) {
      return dateValue;
    }

    // Try to parse string date
    const parsedDate = parseDate(dateValue.toString());
    return parsedDate;
  }

  // Normalize amount values
  normalizeAmount(amountValue) {
    if (typeof amountValue === 'number') {
      return amountValue;
    }

    if (typeof amountValue === 'string') {
      // Remove currency symbols and commas
      const cleaned = amountValue
        .replace(/[₹$,\s]/g, '')
        .replace(/Rs\.?|INR/gi, '')
        .trim();

      const parsed = parseFloat(cleaned);
      return isNaN(parsed) ? 0 : parsed;
    }

    return 0;
  }

  // Normalize text values
  normalizeText(textValue) {
    if (!textValue) return '';
    return textValue.toString().trim();
  }

  // Detect column type based on content
  detectColumnType(values) {
    const sampleSize = Math.min(10, values.length);
    const samples = values.slice(0, sampleSize);

    let dateCount = 0;
    let numberCount = 0;

    for (const value of samples) {
      if (!value) continue;

      // Check if date
      if (parseDate(value.toString())) {
        dateCount++;
      }

      // Check if number
      const cleaned = value.toString().replace(/[₹$,\s]/g, '');
      if (!isNaN(parseFloat(cleaned))) {
        numberCount++;
      }
    }

    if (dateCount > sampleSize * 0.7) return 'date';
    if (numberCount > sampleSize * 0.7) return 'amount';
    return 'text';
  }

  // Normalize entire dataset
  normalize(rawData) {
    try {
      if (!rawData || rawData.length === 0) {
        return {
          success: true,
          data: [],
          schema: {},
        };
      }

      // Get column names from first row
      const columns = Object.keys(rawData[0]);
      
      // Create column mapping and detect types
      const columnMapping = {};
      const schema = {};

      columns.forEach((col) => {
        const normalizedName = this.normalizeColumnName(col);
        columnMapping[col] = normalizedName;

        // Get all values for this column
        const values = rawData.map((row) => row[col]).filter((v) => v);
        const type = this.detectColumnType(values);
        
        schema[normalizedName] = {
          originalName: col,
          type,
        };
      });

      // Normalize all rows
      const normalizedData = rawData.map((row) => {
        const normalizedRow = {};

        Object.keys(row).forEach((col) => {
          const normalizedCol = columnMapping[col];
          const type = schema[normalizedCol].type;
          const value = row[col];

          switch (type) {
            case 'date':
              normalizedRow[normalizedCol] = this.normalizeDate(value);
              break;
            case 'amount':
              normalizedRow[normalizedCol] = this.normalizeAmount(value);
              break;
            default:
              normalizedRow[normalizedCol] = this.normalizeText(value);
          }
        });

        return normalizedRow;
      });

      logger.info(`Data normalization completed: ${normalizedData.length} rows`);

      return {
        success: true,
        data: normalizedData,
        schema,
        columnMapping,
      };
    } catch (error) {
      logger.error(`Data normalization failed: ${error.message}`);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Remove duplicates
  removeDuplicates(data, keyFields = []) {
    if (!keyFields || keyFields.length === 0) {
      return data;
    }

    const seen = new Set();
    const unique = [];

    for (const row of data) {
      const key = keyFields.map((field) => row[field]).join('|');
      
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(row);
      }
    }

    logger.info(`Removed ${data.length - unique.length} duplicate rows`);
    return unique;
  }

  // Filter invalid rows
  filterInvalidRows(data, requiredFields = []) {
    const valid = data.filter((row) => {
      return requiredFields.every((field) => {
        const value = row[field];
        return value !== null && value !== undefined && value !== '';
      });
    });

    logger.info(`Filtered out ${data.length - valid.length} invalid rows`);
    return valid;
  }
}

module.exports = new DataNormalizer();
