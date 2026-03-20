#!/bin/bash

# Get the directory where this script lives
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Creating database..."
sudo -u postgres psql -c "CREATE DATABASE ww1_db;"

sudo -u postgres psql -d ww1_db -c "DROP TABLE IF EXISTS ww1_enlistment;"
sudo -u postgres psql -d ww1_db -c "DROP TABLE IF EXISTS ww1_court_martial"

echo "Running schema..."
sudo -u postgres psql -d ww1_db < "$SCRIPT_DIR/src/backend/database/database_schema.sql"

echo "Populating the database with the information from the datasets"
python3 "$SCRIPT_DIR/src/backend/database/generate_real_data.py"
sudo -u postgres psql -d ww1_db < "$SCRIPT_DIR/src/backend/database/ww1_enlistment_data.sql"
sudo -u postgres psql -d ww1_db < "$SCRIPT_DIR/src/backend/database/ww1_courts_martial_data.sql"

echo "Copying .env file..."
cp "$SCRIPT_DIR/.env.example" "$SCRIPT_DIR/.env"

echo "Done! Next, if you don't have a postgresql password already, then please create a password by running: "sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'yourpassword';"""
echo "Then fill out your password in the .env file!"