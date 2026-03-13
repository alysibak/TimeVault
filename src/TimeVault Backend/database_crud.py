#This file is focused on providing the crud operations (primarily read) that this project will require
import psycopg2
from werkzeug.security import generate_password_hash, check_password_hash

# This function establishes connection to the database
def get_db_connection():
    # TO DO: implement function

# This Function takes in:
# Start Year, End Year, Units, Ranks, Offence Types
# Outputs a count of selected offence types
def offence_trends():
    # TO DO: implement function

# This function takes in:
# ONE of the following categories for EACH group: Unit, Rank, Enlistment Year, Year of Birth, Place of Birth, Occupation, Marital Status
# As well as offence categories for each group
# Outputs a count of selected offences for each group
def single_category_comparison():
    # TO DO: implement function

# This function takes in:
# TWO of the following categories for BOTH groups: Unit, Rank, Enlistment Year, Year of Birth, Place of Birth, Occupation, Marital Status
# As well as offence categories for each group
# Outputs a count of selected offences for each group
def double_category_comparison():
    # TO DO: implement function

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
