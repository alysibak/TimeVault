# TimeVault Technologies README

## Team information
- Team name: TimeVault Technologies 
- Team members: Noel Johnston, Adam Mohamed, Tiffany-Miruna Mares, Huraimah Fatima, Surena Moosavi, Konrad Polkowski, Aly Sibak, Marcus Amaral 

## Frontend Tech Stack

- **React 18** with TypeScript
- **Vite** for fast development and bundling
- **Tailwind CSS** with custom theme tokens
- **Recharts** for data visualization
- **React Router** for client-side routing
- **Radix UI** primitives (Toast, Tooltip)

## Backend Tech Stack

- **Python** primary language
- **PostgreSQL** database
- **Flask** web framework / REST API
- **JWT (PyJWT)** for authentication tokens
- **psycopg2** for connecting to PostgreSQL
- **Werkzeug** for password hashing
- **python-dotenv** for loading environment variables from .env

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later recommended)
- npm
- Python
- PostgreSQL

### Setting up database

`pip install -r requirements.txt`  
`python setup_db.py` (Windows) OR `python3 setup_db.py` (Linux/Mac)  

### Install & Run

To run, open two terminals.  
On the first terminal run:  
`python src/backend/route.py` (Windows)  
OR  
`python3 src/backend/route.py` (Linux/Mac)  
  
Then on the second terminal:  
```bash
npm install
npm run dev
```

The dev server will start at **http://localhost:8080**.

## Frontend Structure

```
src/
├── components/    # Reusable UI components and wireframe primitives
├── data/          # Static data (ranks, battalions, provinces, offences)
├── hooks/         # Custom hooks (auth, theme, toast)
├── lib/           # Utility functions
├── pages/         # Route-level page components
└── main.tsx       # Application entry point
```
