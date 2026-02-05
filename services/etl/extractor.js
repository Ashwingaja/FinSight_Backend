const XLSX = require('xlsx');
const csv = require('csv-parser');
const fs = require('fs');
const pdf = require('pdf-parse');
const logger = require('../../utils/logger');

class DataExtractor {
  // Extract data from CSV file
  async extractCSV(filePath) {
    return new Promise((resolve, reject) => {
      const results = [];
      
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', () => {
          logger.info(`CSV extraction completed: ${results.length} rows`);
          resolve(results);
        })
        .on('error', (error) => {
          logger.error(`CSV extraction error: ${error.message}`);
          reject(error);
        });
    });
  }

  // Extract data from XLSX/XLSM file
  async extractExcel(filePath) {
    try {
      const workbook = XLSX.readFile(filePath);
      const sheetName = workbook.SheetNames[0]; // Get first sheet
      const worksheet = workbook.Sheets[sheetName];
      
      // Convert to JSON
      const data = XLSX.utils.sheet_to_json(worksheet, {
        raw: false,
        defval: '',
      });

      logger.info(`Excel extraction completed: ${data.length} rows`);
      return data;
    } catch (error) {
      logger.error(`Excel extraction error: ${error.message}`);
      throw error;
    }
  }

  // Extract data from PDF file
  async extractPDF(filePath) {
    try {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdf(dataBuffer);
      
      // Extract text content
      const text = pdfData.text;
      
      // Parse text into structured data (basic implementation)
      const lines = text.split('\n').filter(line => line.trim());
      
      // Try to identify tables and extract data
      const extractedData = this.parsePDFText(lines);

      logger.info(`PDF extraction completed: ${extractedData.length} entries`);
      return extractedData;
    } catch (error) {
      logger.error(`PDF extraction error: ${error.message}`);
      throw error;
    }
  }

  // Parse PDF text into structured data
  parsePDFText(lines) {
    const data = [];
    let currentEntry = {};

    // Simple pattern matching for common financial document formats
    const patterns = {
      date: /(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/,
      amount: /(?:Rs\.?|INR|₹)\s*([\d,]+\.?\d*)/,
      description: /^[A-Za-z\s]+$/,
    };

    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // Skip empty lines
      if (!trimmedLine) continue;

      // Try to extract date
      const dateMatch = trimmedLine.match(patterns.date);
      if (dateMatch) {
        if (Object.keys(currentEntry).length > 0) {
          data.push({ ...currentEntry });
          currentEntry = {};
        }
        currentEntry.date = dateMatch[1];
      }

      // Try to extract amount
      const amountMatch = trimmedLine.match(patterns.amount);
      if (amountMatch) {
        currentEntry.amount = amountMatch[1].replace(/,/g, '');
      }

      // Extract description
      if (!dateMatch && !amountMatch && patterns.description.test(trimmedLine)) {
        currentEntry.description = trimmedLine;
      }
    }

    // Add last entry
    if (Object.keys(currentEntry).length > 0) {
      data.push(currentEntry);
    }

    return data;
  }

  // Main extraction method
  async extract(filePath, fileType) {
    try {
      let data;

      switch (fileType.toLowerCase()) {
        case 'csv':
          data = await this.extractCSV(filePath);
          break;
        case 'xlsx':
        case 'xlsm':
          data = await this.extractExcel(filePath);
          break;
        case 'pdf':
          data = await this.extractPDF(filePath);
          break;
        default:
          throw new Error(`Unsupported file type: ${fileType}`);
      }

      return {
        success: true,
        data,
        rowCount: data.length,
        columns: data.length > 0 ? Object.keys(data[0]) : [],
      };
    } catch (error) {
      logger.error(`Data extraction failed: ${error.message}`);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = new DataExtractor();
