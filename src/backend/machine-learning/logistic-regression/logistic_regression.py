import json
import os, sys
import shutil
import random
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import precision_score, recall_score, accuracy_score, roc_auc_score

RANDOM_STATE = 42
TEST_SIZE = 0.2

REFERENCE_CATEGORIES = {
    "Rank": "Cadet",
    "Place_of_Birth": "Other",
    "Occupation": "Transportation & Rail",
    "Marital_Status": "Widowed"
}

CATEGORICAL_FEATURES = list(REFERENCE_CATEGORIES.keys())
NUMERICAL_FEATURES = ["Enlistment_Year", "Year_of_Birth"]


def load_from_database():
    """Try loading data directly from the Postgres database."""
    try:
        import psycopg2
        conn = psycopg2.connect(
            host=os.getenv("DB_HOST", "localhost"),
            port=os.getenv("DB_PORT", "5432"),
            dbname=os.getenv("DB_NAME", "timevault"),
            user=os.getenv("DB_USER", "postgres"),
            password=os.getenv("DB_PASS", "")
        )
        enlistment = pd.read_sql("SELECT * FROM ww1_enlistment", conn)
        court_martial = pd.read_sql("SELECT Regiment_number FROM ww1_court_martial", conn)
        conn.close()
        return enlistment, court_martial
    except Exception:
        return None, None

def load_from_generator():
    """Regenerate the same sample data in memory using the shared seed."""
    gen_path = os.path.join(os.path.dirname(__file__), '..', '..', 'database')
    sys.path.insert(0, os.path.abspath(gen_path))
    import generate_sample_data as gen

    enlistment_rows = gen.enlistment_records
    court_martial_rows = gen.court_martial_records

    enlistment = pd.DataFrame(enlistment_rows, columns=[
        'FName', 'Minit', 'LName', 'Regiment_number', 'Rank',
        'Enlistment_Year', 'Year_of_Birth', 'Place_of_Birth',
        'Occupation', 'Marital_Status'
    ])
    court_martial = pd.DataFrame(court_martial_rows, columns=[
        'FName', 'Minit', 'LName', 'Regiment_number', 'Rank',
        'Unit', 'Enlistment_Year', 'Offence'
    ])
    return enlistment, court_martial[['Regiment_number']]


def build_labelled_dataset(enlistment, court_martial):
    """Add binary court_martialled label based on Regiment_number overlap."""
    cm_reg_nums = set(court_martial['Regiment_number'].unique())
    enlistment['court_martialled'] = enlistment['Regiment_number'].apply(
        lambda r: 1 if r in cm_reg_nums else 0
    )
    return enlistment

def encode_features(df):
    """One-hot encode categoricals (dropping reference) and scale numericals."""
    one_hot = pd.get_dummies(df[CATEGORICAL_FEATURES], dtype=int)

    # drop reference category columns
    ref_cols = [f"{feat}_{val}" for feat, val in REFERENCE_CATEGORIES.items()]
    ref_cols = [c for c in ref_cols if c in one_hot.columns]
    one_hot = one_hot.drop(columns=ref_cols)

    numerical = df[NUMERICAL_FEATURES].copy()
    scaler = StandardScaler()
    numerical[NUMERICAL_FEATURES] = scaler.fit_transform(numerical)

    X = pd.concat([one_hot, numerical], axis=1)
    return X, scaler

def format_feature_name(col_name):
    """Turn 'Rank_Private' into 'Rank: Private', keep numericals clean."""
    for cat in CATEGORICAL_FEATURES:
        prefix = f"{cat}_"
        if col_name.startswith(prefix):
            value = col_name[len(prefix):]
            label = cat.replace("_", " ")
            if label == "Place of Birth":
                label = "Birthplace"
            elif label == "Marital Status":
                label = "Marital Status"
            return f"{label}: {value}"

    if col_name == "Enlistment_Year": return "Enlistment Year"
    if col_name == "Year_of_Birth": return "Birth Year"
    return col_name


def run():
    print("Loading data...")
    enlistment, court_martial = load_from_database()
    if enlistment is None:
        print("Database unavailable, regenerating sample data in memory.")
        enlistment, court_martial = load_from_generator()

    df = build_labelled_dataset(enlistment, court_martial)
    positive = df['court_martialled'].sum()
    total = len(df)
    print(f"Dataset: {total} soldiers, {positive} court-martialled ({positive/total*100:.1f}%)")

    X, scaler = encode_features(df)
    y = df['court_martialled']
    feature_names = list(X.columns)
    print(f"Feature columns: {len(feature_names)}")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y,
        test_size=TEST_SIZE, stratify=y, random_state=RANDOM_STATE
    )
    print(f"Train: {len(X_train)}, Test: {len(X_test)}")

    model = LogisticRegression(class_weight='balanced', max_iter=1000, random_state=RANDOM_STATE)
    model.fit(X_train, y_train)
    print("Model trained.")

    # evaluate on test set
    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1]

    precision = round(precision_score(y_test, y_pred), 4)
    recall  = round(recall_score(y_test, y_pred), 4)
    acc     = round(accuracy_score(y_test, y_pred), 4)
    auc     = round(roc_auc_score(y_test, y_prob), 4)

    print(f"Precision: {precision}")
    print(f"Recall:    {recall}")
    print(f"Accuracy:  {acc}")
    print(f"AUC:       {auc}")

    # extract and sort coefficients by magnitude
    raw_coefficients = list(zip(feature_names, model.coef_[0]))
    raw_coefficients.sort(key=lambda x: abs(x[1]), reverse=True)

    coefficients = [
        { "feature": format_feature_name(name), "value": round(float(val), 4) }
        for name, val in raw_coefficients
    ]

    results = {
        "coefficients": coefficients,
        "metrics": {
            "precision": precision,
            "recall": recall,
            "accuracy": acc,
            "auc": auc
        },
        "model_details": {
            "encoding": "one-hot",
            "feature_columns": len(feature_names),
            "class_weight": "balanced",
            "max_iter": 1000,
            "reference_categories": {
                k.lower().replace("_"," "): v for k,v in REFERENCE_CATEGORIES.items()
            },
            "train_size": len(X_train),
            "test_size": len(X_test),
            "total_soldiers": total,
            "court_martialled_count": int(positive),
            "court_martial_rate": round(positive / total, 4)
        }
    }

    out_path = os.path.join(os.path.dirname(__file__), 'results.json')
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(results, f, indent=2)
    print(f"\nResults saved to {out_path}")

    # copy to frontend so the UI can import it directly
    frontend_data_dir = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'frontend', 'src', 'data')
    os.makedirs(frontend_data_dir, exist_ok=True)
    frontend_copy = os.path.join(frontend_data_dir, 'logistic_regression_results.json')
    shutil.copy(out_path, frontend_copy)
    print(f"Copied to {frontend_copy}")

if __name__ == "__main__":
    run()
