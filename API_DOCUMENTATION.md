# FinSight Pro API Documentation

Complete API reference for the FinSight Pro backend.

## Base URL

```
http://localhost:5000/api
```

## Authentication

Most endpoints require authentication using JWT tokens. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

---

## Authentication Endpoints

### Register User

**POST** `/auth/register`

Register a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "status": "success",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

### Login User

**POST** `/auth/login`

Login with email and password.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:** Same as register

### Google OAuth

**GET** `/auth/google`

Redirects to Google OAuth consent screen.

**GET** `/auth/google/callback`

Google OAuth callback URL.

### Get Current User

**GET** `/auth/me`

Get currently authenticated user.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "status": "success",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "businessInfo": { ... }
  }
}
```

### Update Business Info

**PUT** `/auth/business-info`

Update business information.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "businessName": "ABC Enterprises",
  "businessType": "Retail",
  "industry": "E-commerce",
  "gstNumber": "29ABCDE1234F1Z5",
  "address": "123 Main St, City",
  "phone": "9876543210"
}
```

---

## Document Endpoints

### Upload Document

**POST** `/documents/upload`

Upload a financial document for processing.

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: multipart/form-data`

**Form Data:**
- `document`: File (CSV, XLSX, XLSM, or PDF)
- `documentType`: String (optional) - One of: `bank_statement`, `sales_data`, `expense_data`, `invoice`, `receipt`, `financial_statement`, `other`

**Response:**
```json
{
  "status": "success",
  "message": "Document uploaded successfully. Processing started.",
  "document": {
    "id": "507f1f77bcf86cd799439011",
    "fileName": "financial_data.xlsx",
    "fileType": "xlsx",
    "processingStatus": "pending"
  }
}
```

### Get All Documents

**GET** `/documents`

Get all uploaded documents.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "status": "success",
  "count": 5,
  "documents": [
    {
      "id": "507f1f77bcf86cd799439011",
      "originalName": "financial_data.xlsx",
      "fileType": "xlsx",
      "processingStatus": "completed",
      "createdAt": "2024-02-04T10:30:00Z"
    }
  ]
}
```

### Get Document by ID

**GET** `/documents/:id`

Get specific document details.

**Headers:** `Authorization: Bearer <token>`

### Delete Document

**DELETE** `/documents/:id`

Delete a document and associated data.

**Headers:** `Authorization: Bearer <token>`

---

## Financial Data Endpoints

### Get All Financial Data

**GET** `/financial`

Get all processed financial data.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "status": "success",
  "count": 3,
  "data": [
    {
      "id": "507f1f77bcf86cd799439011",
      "period": {
        "startDate": "2024-01-01",
        "endDate": "2024-01-31"
      },
      "revenue": {
        "total": 500000
      },
      "expenses": {
        "total": 350000
      }
    }
  ]
}
```

### Get Latest Financial Data

**GET** `/financial/latest`

Get most recent financial data.

**Headers:** `Authorization: Bearer <token>`

### Get Financial Data by ID

**GET** `/financial/:id`

Get specific financial data record.

**Headers:** `Authorization: Bearer <token>`

---

## Analysis Endpoints

### Generate Analysis

**POST** `/analysis/generate/:financialDataId`

Generate comprehensive financial analysis.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "status": "success",
  "message": "Analysis generated successfully",
  "analysis": {
    "id": "507f1f77bcf86cd799439011",
    "scores": {
      "healthScore": {
        "overall": 75,
        "components": {
          "profitability": 80,
          "liquidity": 70,
          "efficiency": 75,
          "solvency": 75
        }
      },
      "riskScore": {
        "overall": 35
      },
      "creditworthiness": {
        "score": 72,
        "rating": "A"
      }
    },
    "insights": [
      {
        "category": "profitability",
        "severity": "positive",
        "title": "Strong Profit Margin",
        "description": "Your net profit margin of 15.2% is excellent."
      }
    ],
    "recommendations": [
      {
        "category": "revenue_growth",
        "priority": "medium",
        "title": "Invest in Growth Opportunities",
        "description": "Your strong financial position allows for strategic investments.",
        "actionItems": ["Expand to new markets", "Invest in marketing"]
      }
    ],
    "forecasts": {
      "revenue": [
        {
          "period": "2024-03",
          "predicted": 520000,
          "confidence": 85
        }
      ]
    }
  }
}
```

### Get All Analyses

**GET** `/analysis`

Get all analyses for the user.

**Headers:** `Authorization: Bearer <token>`

### Get Latest Analysis

**GET** `/analysis/latest`

Get most recent analysis.

**Headers:** `Authorization: Bearer <token>`

### Get Analysis by ID

**GET** `/analysis/:id`

Get specific analysis.

**Headers:** `Authorization: Bearer <token>`

---

## Dashboard Endpoints

### Get Dashboard Data

**GET** `/dashboard`

Get aggregated dashboard data.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "status": "success",
  "data": {
    "overview": {
      "totalDocuments": 10,
      "processing": 1,
      "completed": 8,
      "failed": 1
    },
    "financialSummary": {
      "revenue": 500000,
      "expenses": 350000,
      "netProfit": 150000,
      "netMargin": 30,
      "cashFlow": 120000
    },
    "scores": {
      "healthScore": 75,
      "riskScore": 35,
      "creditRating": "A"
    },
    "charts": {
      "revenueVsExpenses": { ... },
      "expenseBreakdown": [ ... ],
      "cashFlowTrend": [ ... ]
    },
    "recentInsights": [ ... ],
    "topRecommendations": [ ... ]
  }
}
```

### Get Statistics

**GET** `/dashboard/stats`

Get detailed statistics.

**Headers:** `Authorization: Bearer <token>`

---

## Report Endpoints

### Generate Report

**POST** `/reports/generate/:analysisId`

Generate investor-ready report from analysis.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "reportType": "investor",
  "language": "en"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Report generated successfully",
  "report": {
    "id": "507f1f77bcf86cd799439011",
    "title": "Financial Health Assessment Report - ABC Enterprises",
    "executiveSummary": "ABC Enterprises demonstrates...",
    "sections": [ ... ],
    "keyHighlights": [ ... ],
    "generatedAt": "2024-02-04T10:30:00Z"
  }
}
```

### Get All Reports

**GET** `/reports`

Get all generated reports.

**Headers:** `Authorization: Bearer <token>`

### Get Latest Report

**GET** `/reports/latest`

Get most recent report.

**Headers:** `Authorization: Bearer <token>`

### Get Report by ID

**GET** `/reports/:id`

Get specific report.

**Headers:** `Authorization: Bearer <token>`

---

## Error Responses

All endpoints may return error responses in this format:

```json
{
  "status": "error",
  "message": "Error description"
}
```

### Common HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (missing/invalid token)
- `404` - Not Found
- `500` - Internal Server Error

---

## Rate Limiting

API requests are limited to 100 requests per 15 minutes per IP address.

## File Upload Limits

- Maximum file size: 10MB
- Supported formats: CSV, XLSX, XLSM, PDF
