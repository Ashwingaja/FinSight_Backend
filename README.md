# FinSight Pro Backend

A comprehensive Express.js backend for the FinSight Pro financial health assessment platform. This backend provides RESTful APIs for SME financial analysis, AI-powered insights, and investor-ready reporting.

## Features

- 🔐 **Authentication**: JWT + Google OAuth
- 📄 **Document Processing**: Upload and process CSV, XLSX, XLSM, PDF files
- 🔄 **ETL Pipeline**: Extract, normalize, map, and analyze financial data
- 📊 **Financial Analysis**: Health scores, risk assessment, creditworthiness
- 🤖 **AI Integration**: Hugging Face Phi-3-mini for insights and recommendations
- 📈 **Forecasting**: Revenue, expense, and cash flow predictions
- 📑 **Report Generation**: Investor-ready financial reports
- 🔒 **Security**: Encryption, rate limiting, helmet protection

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT, Passport.js (Google OAuth)
- **AI**: Hugging Face API (Phi-3-mini)
- **File Processing**: Multer, XLSX, CSV-Parser, PDF-Parse
- **Security**: Helmet, bcryptjs, express-rate-limit

## Installation

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or MongoDB Atlas)
- Hugging Face API key
- Google OAuth credentials (optional)

### Setup

1. **Clone and navigate to the project**:
   ```bash
   cd finsight-backend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your configuration:
   ```env
   PORT=5000
   MONGODB_URI=your-mongodb-connection-string
   JWT_SECRET=your-jwt-secret
   HUGGINGFACE_API_KEY=your-huggingface-api-key
   GOOGLE_CLIENT_ID=your-google-client-id
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   FRONTEND_URL=http://localhost:3000
   ENCRYPTION_KEY=your-32-character-encryption-key
   ```

4. **Start the server**:
   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```

The server will run on `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/google` - Google OAuth login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/business-info` - Update business info
- `PUT /api/auth/profile` - Update profile

### Documents
- `POST /api/documents/upload` - Upload financial document
- `GET /api/documents` - Get all documents
- `GET /api/documents/:id` - Get document by ID
- `DELETE /api/documents/:id` - Delete document

### Financial Data
- `GET /api/financial` - Get all financial data
- `GET /api/financial/latest` - Get latest financial data
- `GET /api/financial/:id` - Get financial data by ID
- `DELETE /api/financial/:id` - Delete financial data

### Analysis
- `POST /api/analysis/generate/:financialDataId` - Generate analysis
- `GET /api/analysis` - Get all analyses
- `GET /api/analysis/latest` - Get latest analysis
- `GET /api/analysis/:id` - Get analysis by ID
- `DELETE /api/analysis/:id` - Delete analysis

### Dashboard
- `GET /api/dashboard` - Get dashboard data
- `GET /api/dashboard/stats` - Get statistics

### Reports
- `POST /api/reports/generate/:analysisId` - Generate report
- `GET /api/reports` - Get all reports
- `GET /api/reports/latest` - Get latest report
- `GET /api/reports/:id` - Get report by ID
- `DELETE /api/reports/:id` - Delete report

## Project Structure

```
finsight-backend/
├── config/
│   ├── database.js          # MongoDB configuration
│   └── passport.js          # Google OAuth strategy
├── middleware/
│   ├── auth.js              # JWT authentication
│   ├── upload.js            # File upload handling
│   └── validator.js         # Request validation
├── models/
│   ├── User.js              # User schema
│   ├── Document.js          # Document schema
│   ├── FinancialData.js     # Financial data schema
│   ├── Analysis.js          # Analysis schema
│   └── Report.js            # Report schema
├── routes/
│   ├── auth.js              # Auth routes
│   ├── documents.js         # Document routes
│   ├── financial.js         # Financial data routes
│   ├── analysis.js          # Analysis routes
│   ├── dashboard.js         # Dashboard routes
│   └── reports.js           # Report routes
├── services/
│   ├── etl/
│   │   ├── extractor.js     # Data extraction
│   │   ├── normalizer.js    # Data normalization
│   │   ├── mapper.js        # Category mapping
│   │   └── featureExtractor.js # Feature extraction
│   ├── analysis/
│   │   ├── healthScorer.js  # Health score calculation
│   │   ├── riskScorer.js    # Risk assessment
│   │   └── forecaster.js    # Financial forecasting
│   └── ai/
│       ├── huggingface.js   # HF API client
│       ├── insightGenerator.js # AI insights
│       ├── recommendationEngine.js # Recommendations
│       └── reportGenerator.js # Report generation
├── utils/
│   ├── logger.js            # Winston logger
│   ├── errorHandler.js      # Error handling
│   ├── encryption.js        # Data encryption
│   └── validators.js        # Utility validators
├── .env.example             # Environment template
├── .gitignore
├── package.json
├── server.js                # Main entry point
└── README.md
```

## Usage Flow

1. **Register/Login**: User creates account or logs in
2. **Upload Documents**: Upload financial documents (CSV, XLSX, PDF)
3. **Auto-Processing**: ETL pipeline extracts and processes data
4. **Generate Analysis**: Create financial health assessment
5. **View Dashboard**: See insights, scores, and recommendations
6. **Generate Report**: Create investor-ready report

## Security Features

- JWT token authentication
- Password hashing with bcryptjs
- Data encryption for sensitive information
- Rate limiting on API endpoints
- Helmet.js for HTTP headers
- CORS configuration
- File upload validation

## Deployment

### MongoDB Atlas
1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Get connection string and add to `.env`

### Hugging Face Spaces (Recommended)
1. Create account at [Hugging Face](https://huggingface.co/)
2. Create new Space with Docker
3. Add Dockerfile:
   ```dockerfile
   FROM node:18
   WORKDIR /app
   COPY package*.json ./
   RUN npm install
   COPY . .
   EXPOSE 7860
   CMD ["npm", "start"]
   ```
4. Push code to Space repository

### Alternative: Render/Railway
1. Connect GitHub repository
2. Add environment variables
3. Deploy

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `PORT` | Server port | No (default: 5000) |
| `MONGODB_URI` | MongoDB connection string | Yes |
| `JWT_SECRET` | JWT signing secret | Yes |
| `JWT_EXPIRE` | JWT expiration time | No (default: 7d) |
| `HUGGINGFACE_API_KEY` | Hugging Face API key | Yes |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | No |
| `GOOGLE_CLIENT_SECRET` | Google OAuth secret | No |
| `FRONTEND_URL` | Frontend URL for CORS | No |
| `ENCRYPTION_KEY` | 32-char encryption key | Yes |

## API Response Format

### Success Response
```json
{
  "status": "success",
  "data": { ... }
}
```

### Error Response
```json
{
  "status": "error",
  "message": "Error description"
}
```

## Contributing

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Create Pull Request

## License

ISC

## Support

For issues and questions, please create an issue in the repository.
