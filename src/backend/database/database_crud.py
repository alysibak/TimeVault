#This file is focused on providing the crud operations (primarily read) that this project will require
import psycopg2
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv
from pathlib import Path
import os

load_dotenv(Path(__file__).parent.parent.parent / ".env")

# This function establishes connection to the database
def get_db_connection():
    return psycopg2.connect(
        host=os.getenv("DB_HOST"),
        database=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        port=os.getenv("DB_PORT", 5432)
    )

# This Function can take in:
# Enlistment year, unit, rank, offence, occupation, birth year, birth place, and marital status
# Values passed in can be empty/none (except for offence)
# Outputs a count of selected offence types
def general_offence_read(int enlistment_year, string unit, string rank, string offence, string occupation, int birth_year, string birth_place, string marital_status):

    if not offence:
        raise ValueError("offence is required")

    conn = get_db_connection()
    cursor = conn.cursor()

    parameters = []

    # If occupation, birth year, birth place, or marital status are required, then we need to perform a join on the tables
    if (occupation or birth_year or birth_place or marital_status):
        offence_query = """SELECT COUNT(CMartial.offence)
                            FROM ww1_court_martial AS CMartial, ww1_enlistment AS Enlist
                            WHERE CMartial.offence = %s"""
        #These ranks don't have regimental numbers, so just join on last name
        no_reg_ranks = ["Lieutenant", "Captain", "Major", "Colonel", "General"]
        if (rank in no_reg_ranks):
            offence_query += " AND CMartial.LName = Enlist.LName"
        else: # Otherwise join on regimental number and last name
            offence_query += " AND CMartial.Regiment_number = Enlist.Regiment_number AND CMartial.LName = Enlist.LName"
    else:
        offence_query = """SELECT COUNT(CMartial.offence)
            FROM ww1_court_martial AS CMartial
            WHERE CMartial.offence = %s"""

    parameters.append(offence)
    
    if enlistment_year:
        offence_query += " AND CMartial.Enlistment_Year = %s"
        parameters.append(enlistment_year)

    if unit:
         offence_query += " AND CMartial.unit = %s"
         parameters.append(unit)
    
    if rank:
        offence_query += " AND CMartial.rank = %s"
        parameters.append(rank)

    if occupation:
        offence_query += " AND Enlist.occupation = %s"
        parameters.append(occupation)
    
    if birth_year:
        offence_query += " AND Enlist.year_of_birth = %s"
        parameters.append(birth_year)
    
    if birth_place:
        offence_query += " AND Enlist.place_of_birth = %s"
        parameters.append(birth_place)
    
    if marital_status:
        offence_query += " AND Enlist.marital_Status = %s"
        parameters.append(marital_status)
    
    cursor.execute(offence_query, parameters)
    offence_count = cursor.fetchone()[0]

    cursor.close()
    conn.close()
    return offence_count

# This function takes in:
# Username, password
# Hashs the password and adds user account to database if successful
def register_user():
    # TO DO: implement function

# This function takes in:
# Username, password
# Check if users account is in the database, and checks if hashed password matches. Logs the user in on success
def login_user():
    # TO DO: implement function
