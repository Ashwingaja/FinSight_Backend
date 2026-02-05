const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fileName: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      enum: ['csv', 'xlsx', 'xlsm', 'pdf'],
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    documentType: {
      type: String,
      enum: [
        'bank_statement',
        'sales_data',
        'expense_data',
        'invoice',
        'receipt',
        'financial_statement',
        'other',
      ],
      default: 'other',
    },
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    processingError: {
      type: String,
    },
    extractedData: {
      type: mongoose.Schema.Types.Mixed,
    },
    metadata: {
      uploadedAt: {
        type: Date,
        default: Date.now,
      },
      processedAt: {
        type: Date,
      },
      rowCount: Number,
      columnCount: Number,
      dateRange: {
        start: Date,
        end: Date,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
documentSchema.index({ userId: 1, createdAt: -1 });
documentSchema.index({ processingStatus: 1 });

module.exports = mongoose.model('Document', documentSchema);
