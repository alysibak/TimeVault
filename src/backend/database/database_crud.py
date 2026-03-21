#This file is focused on providing the crud operations (primarily read) that this project will require
import psycopg2
from dotenv import load_dotenv
from pathlib import Path
import os

load_dotenv(Path(__file__).parent.parent.parent / ".env")

# Various look up tables used when converting values from frontend to backend and vice versa

OFFENCE_LOOKUP = {
    "4": "4 - Offences in relation to the enemy punishable with death",
    "5": "5 - Offences in relation to the enemy not punishable with death",
    "6": "6 - Offences punishable more severely on active service than at other times",
    "7": "7 - Mutiny and sedition",
    "8": "8 - Striking or threatening superior officer",
    "9": "9 - Disobedience to superior officer",
    "10": "10 - Insubordination",
    "11": "11 - Neglect to obey garrison or other orders",
    "12": "12 - Desertion",
    "13": "13 - Fraudulent enlistment",
    "14": "14 - Assistance of or connivance at desertion",
    "15": "15 - Absence from duty without leave",
    "16": "16 - Scandalous conduct of officer",
    "17": "17 - Fraud by persons in charge of money or goods",
    "18": "18 - Disgraceful conduct of soldier",
    "19": "19 - Drunkenness",
    "20": "20 - Permitting escape of person in custody",
    "21": "21 - Irregular arrest or confinement",
    "22": "22 - Escape from confinement",
    "23": "23 - Corrupt dealings in respect of supplies to forces",
    "24": "24 - Deficiency in and injury to equipment",
    "25": "25 - Falsifying official documents and false declarations",
    "26": "26 - Neglect to report and signing in blank",
    "27": "27 - False accusation or false statement by soldier",
    "28": "28 - Offences in relation to courts martial",
    "29": "29 - False evidence",
    "30": "30 - Offences in relation to billeting",
    "31": "31 - Offences in relation to the impressment of carriages and their attendants",
    "32": "32 - Enlistment of soldier or sailor discharged with ignominy or disgrace",
    "33": "33 - False answers or declarations on enlistment",
    "34": "34 - General offences in relation to enlistment",
    "35": "35 - Traitorous words",
    "36": "36 - Injurious disclosures",
    "37": "37 - Ill-treating soldier",
    "38": "38 - Duelling and attempting to commit suicide",
    "39": "39 - Refusal to deliver to civil power officers and soldiers accused of civil offences",
    "40": "40 - Conduct to prejudice of military discipline",
    "41": "41 - Offences punishable by ordinary law of England (or the Canadian civil court)",
    "155": "155 - Penalty on trafficking in commissions",
}

COURT_MARTIAL_COLS = {'Rank', 'Unit_Type', 'Enlistment_Year'}
ENLISTMENT_COLS = {'Year_of_Birth', 'Place_of_Birth', 'Occupation', 'Marital_Status'}

KNOWN_BIRTHPLACES = {
    'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick',
    'Nova Scotia', 'Ontario', 'Prince Edward Island', 'Quebec',
    'Saskatchewan', 'England', 'United States'
}

BIRTHPLACE_FRONTEND_TO_DB = {'USA': 'United States',}

BIRTHPLACE_DB_TO_FRONTEND = {'United States': 'USA',}

MARITAL_STATUS_FRONTEND_TO_DB = {
    'Married': 'Yes',
    'Single': ['No', 'Single'],
}

MARITAL_STATUS_DB_TO_FRONTEND = {
    'Yes': 'Married',
    'No': 'Single',
    'Single': 'Single',
}

# This function establishes connection to the database
def get_db_connection():
    return psycopg2.connect(
        host=os.getenv("DB_HOST"),
        database=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        port=os.getenv("DB_PORT", 5432)
    )

# Convert offence display names to codes for DB querying.
def parse_offence_codes(offence_names: list[str]) -> list[str]:
    return [name.split("-")[0].strip() for name in offence_names]

# Convert offence codes to display names for the frontend.
def codes_to_names(codes: list[str]) -> list[str]:
    return [OFFENCE_LOOKUP.get(code.strip(), code) for code in codes]

# Split a multi-code offence string into individual codes
def parse_multi_offence(offence_str: str) -> list[str]:
    return [code.strip() for code in offence_str.split(",")]

# General use function for the single comapre page that takes care of Rank, Units, and Occupation
def single_compare_list(values: list[str], col: str, offence_names: list[str]):
    conn = get_db_connection()
    cursor = conn.cursor()

    offence_codes = parse_offence_codes(offence_names)
    offence_codes_set = set(offence_codes)

    val_placeholders = ', '.join(['%s'] * len(values))
    offence_placeholders = ', '.join(['%s'] * len(offence_codes))

    needs_join = col in ENLISTMENT_COLS
    col_ref = f"e.{col}" if needs_join else f"c.{col}"

    if needs_join:
        query = f"""
            SELECT COUNT(DISTINCT COALESCE(CAST(c.Regiment_number AS TEXT), c.FName || c.LName)), {col_ref}, c.Offence
            FROM ww1_enlistment e
            JOIN ww1_court_martial c ON e.LName = c.LName
            AND (
                (c.Rank IN ('Lieutenant', 'Captain', 'Major', 'Colonel', 'General')
                    AND e.FName = c.FName)
                OR e.Regiment_number = c.Regiment_number
            )
            WHERE {col_ref} IN ({val_placeholders})
            AND EXISTS (
                SELECT 1 FROM unnest(string_to_array(c.Offence, ', ')) AS code
                WHERE code IN ({offence_placeholders})
            )
            GROUP BY {col_ref}, c.Offence
        """
    else:
        query = f"""
            SELECT COUNT(*), c.{col}, c.Offence
            FROM ww1_court_martial c
            WHERE c.{col} IN ({val_placeholders})
            AND EXISTS (
                SELECT 1 FROM unnest(string_to_array(c.Offence, ', ')) AS code
                WHERE code IN ({offence_placeholders})
            )
            GROUP BY c.{col}, c.Offence
        """

    parameters = values + offence_codes
    cursor.execute(query, parameters)
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    return [{col.lower(): row[1], "offence": ", ".join(OFFENCE_LOOKUP.get(code, code) for code in parse_multi_offence(row[2]) if code in offence_codes_set), "count": row[0]} for row in rows]


# Specialized function for the single compare that takes care of birthplace, since special considerations must be made for this category
def single_compare_place_of_birth(values: list[str], offence_names: list[str]):
    conn = get_db_connection()
    cursor = conn.cursor()

    offence_codes = parse_offence_codes(offence_names)
    offence_codes_set = set(offence_codes)
    offence_placeholders = ', '.join(['%s'] * len(offence_codes))

    # Translate frontend values to DB values
    include_other = 'Other' in values
    translated = [BIRTHPLACE_FRONTEND_TO_DB.get(v, v) for v in values if v != 'Other']

    results = []

    # Query for specific birthplaces
    if translated:
        val_placeholders = ', '.join(['%s'] * len(translated))
        query = f"""
            SELECT COUNT(DISTINCT COALESCE(CAST(c.Regiment_number AS TEXT), c.FName || c.LName)), e.Place_of_Birth, c.Offence
            FROM ww1_enlistment e
            JOIN ww1_court_martial c ON e.LName = c.LName
            AND (
                (c.Rank IN ('Lieutenant', 'Captain', 'Major', 'Colonel', 'General')
                    AND e.FName = c.FName)
                OR e.Regiment_number = c.Regiment_number
            )
            WHERE e.Place_of_Birth IN ({val_placeholders})
            AND EXISTS (
                SELECT 1 FROM unnest(string_to_array(c.Offence, ', ')) AS code
                WHERE code IN ({offence_placeholders})
            )
            GROUP BY e.Place_of_Birth, c.Offence
        """
        cursor.execute(query, translated + offence_codes)
        for row in cursor.fetchall():
            frontend_name = BIRTHPLACE_DB_TO_FRONTEND.get(row[1], row[1])
            results.append({
                "place_of_birth": frontend_name,
                "offence": ", ".join(
                    OFFENCE_LOOKUP.get(code, code)
                    for code in parse_multi_offence(row[2])
                    if code in offence_codes_set
                ),
                "count": row[0]
            })

    # Query for "Other" - aggregate everything not in the known list
    if include_other:
        known_placeholders = ', '.join(['%s'] * len(KNOWN_BIRTHPLACES))
        other_query = f"""
            SELECT COUNT(DISTINCT COALESCE(CAST(c.Regiment_number AS TEXT), c.FName || c.LName)), c.Offence
            FROM ww1_enlistment e
            JOIN ww1_court_martial c ON e.LName = c.LName
            AND (
                (c.Rank IN ('Lieutenant', 'Captain', 'Major', 'Colonel', 'General')
                    AND e.FName = c.FName)
                OR e.Regiment_number = c.Regiment_number
            )
            WHERE (e.Place_of_Birth NOT IN ({known_placeholders})
                OR e.Place_of_Birth IS NULL)
            AND EXISTS (
                SELECT 1 FROM unnest(string_to_array(c.Offence, ', ')) AS code
                WHERE code IN ({offence_placeholders})
            )
            GROUP BY c.Offence
        """
        cursor.execute(other_query, list(KNOWN_BIRTHPLACES) + offence_codes)
        for row in cursor.fetchall():
            results.append({
                "place_of_birth": "Other",
                "offence": ", ".join(
                    OFFENCE_LOOKUP.get(code, code)
                    for code in parse_multi_offence(row[1])
                    if code in offence_codes_set
                ),
                "count": row[0]
            })

    cursor.close()
    conn.close()
    return results

# Specialized function for the single compare that takes care of marital status, since special considerations must be made for this category
def single_compare_marital_status(values: list[str], offence_names: list[str]):
    conn = get_db_connection()
    cursor = conn.cursor()

    offence_codes = parse_offence_codes(offence_names)
    offence_codes_set = set(offence_codes)
    offence_placeholders = ', '.join(['%s'] * len(offence_codes))

    # Translate frontend values to DB values, expanding 'No' to ['No', 'Single']
    translated = []
    for v in values:
        db_val = MARITAL_STATUS_FRONTEND_TO_DB.get(v, v)
        if isinstance(db_val, list):
            translated.extend(db_val)
        else:
            translated.append(db_val)

    val_placeholders = ', '.join(['%s'] * len(translated))

    query = f"""
        SELECT COUNT(DISTINCT COALESCE(CAST(c.Regiment_number AS TEXT), c.FName || c.LName)), e.Marital_Status, c.Offence
        FROM ww1_enlistment e
        JOIN ww1_court_martial c ON e.LName = c.LName
        AND (
            (c.Rank IN ('Lieutenant', 'Captain', 'Major', 'Colonel', 'General')
                AND e.FName = c.FName)
            OR e.Regiment_number = c.Regiment_number
        )
        WHERE e.Marital_Status IN ({val_placeholders})
        AND EXISTS (
            SELECT 1 FROM unnest(string_to_array(c.Offence, ', ')) AS code
            WHERE code IN ({offence_placeholders})
        )
        GROUP BY e.Marital_Status, c.Offence
    """

    cursor.execute(query, translated + offence_codes)
    rows = cursor.fetchall()
    cursor.close()
    conn.close()

    # Translate DB values back to frontend values and merge No + Single into No
    merged: dict = {}
    for row in rows:
        frontend_status = MARITAL_STATUS_DB_TO_FRONTEND.get(row[1], row[1])
        offence_str = ", ".join(
            OFFENCE_LOOKUP.get(code, code)
            for code in parse_multi_offence(row[2])
            if code in offence_codes_set
        )
        key = (frontend_status, offence_str)
        merged[key] = merged.get(key, 0) + row[0]

    return [
        {"marital_status": k[0], "offence": k[1], "count": v}
        for k, v in merged.items()
    ]

# Specialized function for the single compare that takes care of categories with year ranges such as enlistment year and birth year
def single_compare_year(start: int, end: int, col: str, offence_names: list[str]):
    conn = get_db_connection()
    cursor = conn.cursor()

    offence_codes = parse_offence_codes(offence_names)
    offence_codes_set = set(offence_codes)

    offence_placeholders = ', '.join(['%s'] * len(offence_codes))

    needs_join = col in ENLISTMENT_COLS
    col_ref = f"e.{col}" if needs_join else f"c.{col}"

    if needs_join:
        query = f"""
            SELECT COUNT(DISTINCT COALESCE(CAST(c.Regiment_number AS TEXT), c.FName || c.LName)), {col_ref}, c.Offence
            FROM ww1_enlistment e
            JOIN ww1_court_martial c ON e.LName = c.LName
            AND (
                (c.Rank IN ('Lieutenant', 'Captain', 'Major', 'Colonel', 'General')
                    AND e.FName = c.FName)
                OR e.Regiment_number = c.Regiment_number
            )
            WHERE {col_ref} BETWEEN %s AND %s
            AND EXISTS (
                SELECT 1 FROM unnest(string_to_array(c.Offence, ', ')) AS code
                WHERE code IN ({offence_placeholders})
            )
            GROUP BY {col_ref}, c.Offence
        """
    else:
        query = f"""
            SELECT COUNT(*), c.{col}, c.Offence
            FROM ww1_court_martial c
            WHERE c.{col} BETWEEN %s AND %s
            AND EXISTS (
                SELECT 1 FROM unnest(string_to_array(c.Offence, ', ')) AS code
                WHERE code IN ({offence_placeholders})
            )
            GROUP BY c.{col}, c.Offence
        """

    parameters = [start, end] + offence_codes
    cursor.execute(query, parameters)
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    return [{col.lower(): row[1], "offence": ", ".join(OFFENCE_LOOKUP.get(code, code) for code in parse_multi_offence(row[2]) if code in offence_codes_set), "count": row[0]} for row in rows]

#
def double_compare(cat1_values: list[str], cat2_values: list[str], offence_names: list[str], cat1_col: str, cat2_col: str):
    conn = get_db_connection()
    cursor = conn.cursor()

    offence_codes = parse_offence_codes(offence_names)
    offence_codes_set = set(offence_codes)

    cat1_placeholders = ', '.join(['%s'] * len(cat1_values))
    cat2_placeholders = ', '.join(['%s'] * len(cat2_values))
    offence_placeholders = ', '.join(['%s'] * len(offence_codes))

    needs_join = cat1_col in ENLISTMENT_COLS or cat2_col in ENLISTMENT_COLS

    def col_ref(col):
        return f"e.{col}" if col in ENLISTMENT_COLS else f"c.{col}"

    cat1_ref = col_ref(cat1_col)
    cat2_ref = col_ref(cat2_col)

    if needs_join:
        query = f"""
            SELECT COUNT(DISTINCT COALESCE(CAST(c.Regiment_number AS TEXT), c.FName || c.LName)), {cat1_ref}, {cat2_ref}, c.Offence
            FROM ww1_enlistment e
            JOIN ww1_court_martial c ON e.LName = c.LName
            AND (
                (c.Rank IN ('Lieutenant', 'Captain', 'Major', 'Colonel', 'General')
                    AND e.FName = c.FName)
                OR e.Regiment_number = c.Regiment_number
            )
            WHERE {cat1_ref} IN ({cat1_placeholders})
            AND {cat2_ref} IN ({cat2_placeholders})
            AND EXISTS (
                SELECT 1 FROM unnest(string_to_array(c.Offence, ', ')) AS code
                WHERE code IN ({offence_placeholders})
            )
            GROUP BY {cat1_ref}, {cat2_ref}, c.Offence
        """
    else:
        query = f"""
            SELECT COUNT(*), c.{cat1_col}, c.{cat2_col}, c.Offence
            FROM ww1_court_martial c
            WHERE c.{cat1_col} IN ({cat1_placeholders})
            AND c.{cat2_col} IN ({cat2_placeholders})
            AND EXISTS (
                SELECT 1 FROM unnest(string_to_array(c.Offence, ', ')) AS code
                WHERE code IN ({offence_placeholders})
            )
            GROUP BY c.{cat1_col}, c.{cat2_col}, c.Offence
        """

    parameters = cat1_values + cat2_values + offence_codes
    cursor.execute(query, parameters)
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    return [{"cat1": row[1], "cat2": row[2], "offence": ", ".join(OFFENCE_LOOKUP.get(code, code) for code in parse_multi_offence(row[3]) if code in offence_codes_set), "count": row[0]} for row in rows]

#
def double_compare_single_year(start: int, end: int, year_col: str, cat2_values: list[str], offence_names: list[str], cat2_col: str):
    conn = get_db_connection()
    cursor = conn.cursor()

    offence_codes = parse_offence_codes(offence_names)
    offence_codes_set = set(offence_codes)

    cat2_placeholders = ', '.join(['%s'] * len(cat2_values))
    offence_placeholders = ', '.join(['%s'] * len(offence_codes))

    needs_join = year_col in ENLISTMENT_COLS or cat2_col in ENLISTMENT_COLS

    year_ref = f"e.{year_col}" if year_col in ENLISTMENT_COLS else f"c.{year_col}"
    cat2_ref = f"e.{cat2_col}" if cat2_col in ENLISTMENT_COLS else f"c.{cat2_col}"

    if needs_join:
        query = f"""
            SELECT COUNT(DISTINCT COALESCE(CAST(c.Regiment_number AS TEXT), c.FName || c.LName)), {year_ref}, {cat2_ref}, c.Offence
            FROM ww1_enlistment e
            JOIN ww1_court_martial c ON e.LName = c.LName
            AND (
                (c.Rank IN ('Lieutenant', 'Captain', 'Major', 'Colonel', 'General')
                    AND e.FName = c.FName)
                OR e.Regiment_number = c.Regiment_number
            )
            WHERE {year_ref} BETWEEN %s AND %s
            AND {cat2_ref} IN ({cat2_placeholders})
            AND EXISTS (
                SELECT 1 FROM unnest(string_to_array(c.Offence, ', ')) AS code
                WHERE code IN ({offence_placeholders})
            )
            GROUP BY {year_ref}, {cat2_ref}, c.Offence
        """
    else:
        query = f"""
            SELECT COUNT(*), c.{year_col}, c.{cat2_col}, c.Offence
            FROM ww1_court_martial c
            WHERE c.{year_col} BETWEEN %s AND %s
            AND c.{cat2_col} IN ({cat2_placeholders})
            AND EXISTS (
                SELECT 1 FROM unnest(string_to_array(c.Offence, ', ')) AS code
                WHERE code IN ({offence_placeholders})
            )
            GROUP BY c.{year_col}, c.{cat2_col}, c.Offence
        """

    parameters = [start, end] + cat2_values + offence_codes
    cursor.execute(query, parameters)
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    return [{"cat1": row[1], "cat2": row[2], "offence": ", ".join(OFFENCE_LOOKUP.get(code, code) for code in parse_multi_offence(row[3]) if code in offence_codes_set), "count": row[0]} for row in rows]

#
def double_compare_both_years(enlistment_start: int, enlistment_end: int, birth_start: int, birth_end: int, offence_names: list[str]):
    conn = get_db_connection()
    cursor = conn.cursor()

    offence_codes = parse_offence_codes(offence_names)
    offence_codes_set = set(offence_codes)

    offence_placeholders = ', '.join(['%s'] * len(offence_codes))

    query = f"""
        SELECT COUNT(DISTINCT COALESCE(CAST(c.Regiment_number AS TEXT), c.FName || c.LName)), c.Enlistment_Year, e.Year_of_Birth, c.Offence
        FROM ww1_enlistment e
        JOIN ww1_court_martial c ON e.LName = c.LName
        AND (
            (c.Rank IN ('Lieutenant', 'Captain', 'Major', 'Colonel', 'General')
                AND e.FName = c.FName)
            OR e.Regiment_number = c.Regiment_number
        )
        WHERE c.Enlistment_Year BETWEEN %s AND %s
        AND e.Year_of_Birth BETWEEN %s AND %s
        AND EXISTS (
            SELECT 1 FROM unnest(string_to_array(c.Offence, ', ')) AS code
            WHERE code IN ({offence_placeholders})
        )
        GROUP BY c.Enlistment_Year, e.Year_of_Birth, c.Offence
    """

    parameters = [enlistment_start, enlistment_end, birth_start, birth_end] + offence_codes
    cursor.execute(query, parameters)
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    return [{"cat1": row[1], "cat2": row[2], "offence": ", ".join(OFFENCE_LOOKUP.get(code, code) for code in parse_multi_offence(row[3]) if code in offence_codes_set), "count": row[0]} for row in rows]