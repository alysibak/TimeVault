# TimeVault Technologies

A web application for exploring aggregate courts martial and service record patterns from the Canadian Expeditionary Force (CEF) during World War I (1914–1918). Built with a React frontend, Flask backend, and PostgreSQL database, with machine learning models for advanced analysis.

## Team

**Team name:** TimeVault Technologies

**Members:** Noel Johnston, Adam Mohamed, Tiffany-Miruna Mares, Huraimah Fatima, Surena Moosavi, Konrad Polkowski, Aly Sibak, Marcus Amaral

## Tech Stack

### Frontend

- React 18 with TypeScript
- Vite (dev server + bundler)
- Tailwind CSS with custom theme tokens (light/dark mode)
- Recharts for data visualization
- React Router for client-side routing
- Radix UI primitives (Toast, Tooltip)
- Lucide React for icons
- html2canvas + jsPDF for exporting reports

### Backend

- Python with Flask (REST API on port 5001)
- PostgreSQL (database)
- PyJWT for authentication tokens
- psycopg2 for PostgreSQL connectivity
- Werkzeug for password hashing
- python-dotenv for environment variable management
- Flask-CORS for cross-origin support

### Machine Learning

- scikit-learn
- NumPy and Pandas for data processing
- Matplotlib and Seaborn for visualization

Three ML models are included:
- **Decision Tree** — classifies soldiers by court martial likelihood based on selected features
- **Logistic Regression** — predicts court martial probability with feature importance
- **Naive Bayes** — pattern analysis across courts martial offences

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- npm
- Python 3.8+
- PostgreSQL

## Getting Started

### 1. Set up the database

Install the Python dependencies and run the setup script, which creates the database, loads the schema, and imports the WW1 enlistment and courts martial data.

```bash
pip install -r requirements.txt
python setup_db.py
```

On Linux/Mac, use `python3` instead of `python`.

The script will also create a `.env` file from `.env.example` if one doesn't already exist. You can edit `.env` to set your PostgreSQL credentials and JWT secret:

```
DB_HOST=localhost
DB_NAME=ww1_db
DB_USER=postgres
DB_PASSWORD=
DB_PORT=5432
JWT_SECRET=your-secret-here
```

### 2. Start the backend

```bash
python src/backend/route.py
```

The Flask API will start on **http://localhost:5001**.

### 3. Start the frontend

In a second terminal:

```bash
npm install
npm run dev
```

The Vite dev server will start on **http://localhost:8080**. API requests to `/api` are automatically proxied to the Flask backend.

## Project Structure

```
TimeVault/
├── src/
│   ├── frontend/
│   │   ├── assets/            # Images (logo, etc.)
│   │   ├── components/
│   │   │   ├── ui/            # Base UI components (toast, tooltip)
│   │   │   └── wireframe/     # Reusable wireframe primitives (WireBox, WireButton, etc.)
│   │   ├── data/              # Static lookup data (ranks, units, offences, occupations, provinces)
│   │   ├── hooks/             # Custom hooks (useAuth, useTheme, use-toast)
│   │   ├── lib/               # Utility functions and export store
│   │   ├── pages/             # Route-level page components (21 pages)
│   │   ├── App.tsx            # Root component with routing
│   │   ├── main.tsx           # Entry point
│   │   └── index.css          # Global styles and Tailwind config
│   │
│   └── backend/
│       ├── route.py           # Flask app with all API endpoints
│       ├── database/
│       │   ├── database_schema.sql
│       │   ├── helper.py                      # DB connection helper
│       │   ├── compare_page_database.py       # Queries for comparison features
│       │   ├── offence_trends_page_database.py # Queries for offence trends
│       │   ├── gen_joined_sql.py              # Generates joined data SQL
│       │   ├── generate_real_data.py          # Processes raw CSV data
│       │   └── *.sql / *.csv                  # Schema, data, and source files
│       ├── signin/
│       │   └── signin.py      # Auth blueprint (register, login, admin login, token verify)
│       └── machine-learning/
│           ├── decision-tree/
│           ├── logistic-regression/
│           └── naive-bayes/
│
├── public/                    # Static assets served by Vite
├── docs/                      # Meeting logs and notes
├── labs/                      # Lab submissions
├── tests/                     # Database and backend tests
├── setup_db.py                # Cross-platform database setup script
├── index.html                 # Vite HTML entry point
├── vite.config.ts             # Vite configuration (proxy, aliases)
├── tailwind.config.ts         # Tailwind theme configuration
├── requirements.txt           # Python dependencies
└── package.json               # Node.js dependencies and scripts
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new viewer account |
| POST | `/api/auth/login` | Viewer login (returns JWT) |
| POST | `/api/auth/admin/login` | Admin login (returns JWT) |
| POST | `/api/auth/verify` | Verify an existing token |
| POST | `/api/trends` | Get offence trends data with filters |
| POST | `/api/compare` | Run single or double category comparisons |
| POST | `/api/run-decision-tree` | Run decision tree analysis with selected features |
| POST | `/api/run-logistic-regression` | Run logistic regression with selected features |

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Production build |
| `npm run build:dev` | Development build |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview production build |
