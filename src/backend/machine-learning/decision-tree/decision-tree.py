"""
Decision Tree Model for predicting court martial from soldier enlistment profiles.

Reads data from sample_data.sql diretly (temporarily), trains a DecisionTreeClassifier, and returns
the tree structure. (Not metrics for now, I will add that later. metrics and summary is still hardcoded in the frontend).

The model is trained with class_weight='balanced' to handle the imbalanced dataset, 
ensuring it learns to identify features of court-martialled soldiers rather than defaulting to the majority. 
To do this we use the .fit method of the scikit-learn DecisionTreeClassifier with parameters 
like max_depth and min_samples_leaf to prevent overfitting, given the small dataset size.
"""

import os
import re
import numpy as np
import pandas as pd
from sklearn.tree import DecisionTreeClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import precision_score, recall_score, accuracy_score


# ---------------------------------------------------------------------------------------------------------------------------------
# 1. parsing the sql file directly to load data into pandas DataFrames (this is temporary because we dont have a real databse yet)
# ---------------------------------------------------------------------------------------------------------------------------------

def _parse_sql_values(sql_text, table_name):
    """Extract rows from INSERT INTO <table_name> ... VALUES (...), (...);"""
    # Find the INSERT block for this table
    pattern = (
        r"INSERT\s+INTO\s+" + re.escape(table_name)
        + r"\s*\([^)]+\)\s*VALUES\s*(.*?);\s*$"
    )
    match = re.search(pattern, sql_text, re.DOTALL | re.IGNORECASE | re.MULTILINE)
    if not match:
        raise ValueError(f"Could not find INSERT INTO {table_name} in SQL file")

    values_block = match.group(1)

    rows = []
    # We can't use a simple regex for (...) because values contain parentheses
    # (e.g. battalion names like '34th Battalion (Ontario)').
    # Instead, walk character-by-character to find each top-level tuple.
    i = 0
    while i < len(values_block):
        if values_block[i] == "(":
            # Found the start of a row tuple — find matching close parenthesis
            # respecting single-quoted strings.
            depth = 1
            j = i + 1
            in_quote = False
            while j < len(values_block) and depth > 0:
                ch = values_block[j]
                if in_quote:
                    if ch == "'" and j + 1 < len(values_block) and values_block[j + 1] == "'":
                        j += 1 # Skip escaped quote
                    elif ch == "'":
                        in_quote = False
                else:
                    if ch == "'":
                        in_quote = True
                    elif ch == "(":
                        depth += 1
                    elif ch == ")":
                        depth -= 1
                j += 1
            raw = values_block[i + 1 : j - 1]

            # Now split raw on commas NOT inside single quotes
            fields = []
            current = ""
            q = False
            for ch in raw:
                if q:
                    current += ch
                    if ch == "'":
                        q = False
                else:
                    if ch == "'":
                        q = True
                        current += ch
                    elif ch == ",":
                        fields.append(current.strip())
                        current = ""
                    else:
                        current += ch
            fields.append(current.strip())

            # Clean each field: remove surrounding quotes
            cleaned = []
            for f in fields:
                f = f.strip()
                if f.startswith("'") and f.endswith("'"):
                    f = f[1:-1].replace("''", "'")
                cleaned.append(f)
            rows.append(cleaned)

            i = j
        else:
            i += 1

    return rows


def load_data_from_sql():
    """Load enlistment and court martial data from sample_data.sql."""
    sql_path = os.path.join(
        os.path.dirname(__file__), "..", "..", "database", "sample_data.sql"
    )
    with open(sql_path, "r", encoding="utf-8") as f:
        sql_text = f.read()

    # Parse enlistment table
    # Columns: FName, Minit, LName, Regiment_number, Rank, Enlistment_Year,
    #          Year_of_Birth, Place_of_Birth, Occupation, Marital_Status
    enlistment_rows = _parse_sql_values(sql_text, "ww1_enlistment")
    enlistment_df = pd.DataFrame(enlistment_rows, columns=[
        "FName", "Minit", "LName", "Regiment_number", "Rank",
        "Enlistment_Year", "Year_of_Birth", "Place_of_Birth",
        "Occupation", "Marital_Status",
    ])

    # Parse court martial table
    # Columns: FName, Minit, LName, Regiment_number, Rank, Unit,
    #          Enlistment_Year, Offence
    court_martial_rows = _parse_sql_values(sql_text, "ww1_court_martial")
    court_martial_df = pd.DataFrame(court_martial_rows, columns=[
        "FName", "Minit", "LName", "Regiment_number", "Rank",
        "Unit", "Enlistment_Year", "Offence",
    ])

    # Convert numeric columns
    enlistment_df["Regiment_number"] = pd.to_numeric(enlistment_df["Regiment_number"])
    enlistment_df["Enlistment_Year"] = pd.to_numeric(enlistment_df["Enlistment_Year"])
    enlistment_df["Year_of_Birth"] = pd.to_numeric(enlistment_df["Year_of_Birth"])
    court_martial_df["Regiment_number"] = pd.to_numeric(court_martial_df["Regiment_number"])

    return enlistment_df, court_martial_df


# ---------------------------------------------------------------------------
# 2. Prepare the dataset: join tables, create label, encode features
# ---------------------------------------------------------------------------

def prepare_dataset(enlistment_df, court_martial_df):
    """
    Join the two tables on Regiment_number.
    Label: 1 if the soldier's regiment number appears in court martial table, else 0.
    Features: Rank, Place_of_Birth, Occupation, Marital_Status, Enlistment_Year, Year_of_Birth.
    """
    # Get unique regiment numbers that were court-martialled
    cm_regiment_numbers = set(court_martial_df["Regiment_number"].unique())

    # Create the label column
    enlistment_df["court_martialled"] = enlistment_df["Regiment_number"].apply(
        lambda x: 1 if x in cm_regiment_numbers else 0
    )

    # Select only the feature columns + label
    feature_cols = ["Rank", "Place_of_Birth", "Occupation", "Marital_Status",
                    "Enlistment_Year", "Year_of_Birth"]
    df = enlistment_df[feature_cols + ["court_martialled"]].copy()

    return df


def encode_features(df):
    """
    Label-encode categorical columns (Rank, Place_of_Birth, Occupation, Marital_Status).
    Returns the encoded DataFrame, feature matrix X, labels y, and the encoders (for decoding later).
    """
    categorical_cols = ["Rank", "Place_of_Birth", "Occupation", "Marital_Status"]
    encoders = {}

    for col in categorical_cols:
        le = LabelEncoder()
        df[col] = le.fit_transform(df[col])
        encoders[col] = le

    feature_cols = ["Rank", "Place_of_Birth", "Occupation", "Marital_Status",
                    "Enlistment_Year", "Year_of_Birth"]
    X = df[feature_cols].values
    y = df["court_martialled"].values

    return X, y, encoders, feature_cols


# --------------------------------------------------------------------------------------------
# 3. Training the Decision Tree Classifier with class balancing to handle imbalanced data
# --------------------------------------------------------------------------------------------

def train_model(X_train, y_train):
    """Train a DecisionTreeClassifier with balanced class weights."""
    model = DecisionTreeClassifier(
        max_depth=5,
        min_samples_leaf=50,
        class_weight="balanced",
        random_state=42,
    )
    model.fit(X_train, y_train)
    return model


# ---------------------------------------------------------------------------
# 4. Evaluating the model on precision, recall and accuracy
# ---------------------------------------------------------------------------

def evaluate_model(model, X_test, y_test):
    """Return precision, recall, and accuracy on the test set."""
    predictions = model.predict(X_test)
    precision = precision_score(y_test, predictions, zero_division=0)
    recall = recall_score(y_test, predictions, zero_division=0)
    accuracy = accuracy_score(y_test, predictions)
    return {
        "precision": round(precision * 100),
        "recall": round(recall * 100),
        "accuracy": round(accuracy * 100),
    }


# ---------------------------------------------------------------------------
# 5. formatting the tree and findingd for frontend display 
# ---------------------------------------------------------------------------

def _get_feature_label(feature_idx, threshold, encoders, feature_cols):
    """Convert a numeric split into a human-readable label like 'Rank <= Private?'."""
    col_name = feature_cols[feature_idx]

    if col_name in encoders:
        le = encoders[col_name]
        # For label-encoded features, the threshold is between integer codes.
        # Find the class name at the threshold boundary.
        code = int(np.floor(threshold))
        if code < len(le.classes_):
            class_name = le.classes_[code]
        else:
            class_name = le.classes_[-1]
        return f"{col_name.replace('_', ' ')} <= {class_name}?"
    else:
        # Numeric feature (Enlistment_Year, Year_of_Birth)
        return f"{col_name.replace('_', ' ')} <= {int(threshold)}?"


def _build_tree_lines(model, encoders, feature_cols):
    """
    Walk the trained tree and produce the text lines the frontend expects.
    Uses box-drawing characters (├── └── │) for the tree structure.

    Format matches the existing frontend mock:
      Rank <= Private?
      ├── Yes: Court martial rate = 2.8%
      │   ├── Enlistment Year <= 1915?
      │   │   ├── Yes: Court martial rate = 4.1%
      ...
    """
    tree = model.tree_
    lines = []

    def _rate_str(node):
        n_not_cm = tree.value[node][0][0]
        n_cm = tree.value[node][0][1]
        total = n_not_cm + n_cm
        rate = (n_cm / total * 100) if total > 0 else 0
        return f"{rate:.1f}%"

    def _recurse(node, prefix, is_last, branch_label):
        """
        node: current tree node index
        prefix: indentation string for this level
        is_last: whether this is the last child (use └── vs ├──)
        branch_label: None for root, "Yes" or "No" for children
        """
        is_leaf = tree.children_left[node] == -1

        if branch_label is None:
            # Root node — show the question
            question = _get_feature_label(
                tree.feature[node], tree.threshold[node], encoders, feature_cols
            )
            lines.append(question)
            child_prefix = ""
        else:
            connector = "└── " if is_last else "├── "
            if is_leaf:
                lines.append(f"{prefix}{connector}{branch_label}: Court martial rate = {_rate_str(node)}")
            else:
                lines.append(f"{prefix}{connector}{branch_label}: Court martial rate = {_rate_str(node)}")
            child_prefix = prefix + ("    " if is_last else "│   ")

        if not is_leaf:
            # Show sub-question for this internal node (except root, already shown)
            if branch_label is not None:
                question = _get_feature_label(
                    tree.feature[node], tree.threshold[node], encoders, feature_cols
                )
                lines.append(f"{child_prefix}├── {question}")
                # Recurse into left (Yes) and right (No) under the question
                inner_prefix = child_prefix + "│   "
                _recurse(tree.children_left[node], inner_prefix, False, "Yes")
                _recurse(tree.children_right[node], inner_prefix, True, "No")
            else:
                # Root: just recurse into children directly
                _recurse(tree.children_left[node], child_prefix, False, "Yes")
                _recurse(tree.children_right[node], child_prefix, True, "No")

    _recurse(0, "", False, None)
    return lines


def _generate_findings(model, encoders, feature_cols, X, y):
    """Generate key findings based on the trained model and data."""
    findings = []

    # Feature importances
    importances = model.feature_importances_
    top_idx = np.argsort(importances)[::-1]

    top_feature = feature_cols[top_idx[0]].replace("_", " ")
    findings.append(
        f"{top_feature} is the strongest predictor of court martial, "
        f"with a feature importance of {importances[top_idx[0]]:.1%}."
    )

    if len(top_idx) > 1 and importances[top_idx[1]] > 0.01:
        second_feature = feature_cols[top_idx[1]].replace("_", " ")
        findings.append(
            f"{second_feature} is the second most important feature "
            f"({importances[top_idx[1]]:.1%} importance)."
        )

    # Overall court martial rate
    cm_rate = np.mean(y) * 100
    cm_count = int(np.sum(y))
    total = len(y)
    findings.append(
        f"Out of {total:,} soldiers, {cm_count:,} were court-martialled "
        f"({cm_rate:.1f}% overall rate)."
    )

    # Rank-specific insight if Rank is a feature
    if "Rank" in feature_cols:
        rank_idx = feature_cols.index("Rank")
        le = encoders["Rank"]
        for class_label in le.classes_:
            code = le.transform([class_label])[0]
            mask = X[:, rank_idx] == code
            if mask.sum() > 20:
                rate = np.mean(y[mask]) * 100
                if rate > cm_rate * 1.5:
                    findings.append(
                        f"{class_label}s had a court martial rate of {rate:.1f}%, "
                        f"significantly above the overall average of {cm_rate:.1f}%."
                    )

    # Note about class balancing
    findings.append(
        "Class weighting (balanced) was applied to prevent the model from "
        "defaulting to the majority class, ensuring it actively identifies "
        "distinguishing features of court-martialled soldiers."
    )

    return findings


# -------------------------------------------------------------------------------
# 6. Main function to run the full pipeline and return results for the frontend
# -------------------------------------------------------------------------------

def run_decision_tree():
    """
    Full pipeline: load data → prepare → encode → split → train → evaluate → extract tree.
    Returns a dictionary matching what the frontend expects.
    """
    # Load data from SQL file
    enlistment_df, court_martial_df = load_data_from_sql()

    # Prepare dataset (join + label)
    df = prepare_dataset(enlistment_df, court_martial_df)

    # Encode categorical features
    X, y, encoders, feature_cols = encode_features(df)

    # Split 80/20
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # Train
    model = train_model(X_train, y_train)

    # Evaluate
    metrics = evaluate_model(model, X_test, y_test)

    # Extract tree as text lines
    tree_lines = _build_tree_lines(model, encoders, feature_cols)

    # Generate findings
    findings = _generate_findings(model, encoders, feature_cols, X, y)

    return {
        "tree_lines": tree_lines,
        "findings": findings,
        "metrics": metrics,
        "model_info": {
            "train_size": len(X_train),
            "test_size": len(X_test),
            "max_depth": model.get_params()["max_depth"],
            "min_samples_leaf": model.get_params()["min_samples_leaf"],
            "class_weight": "balanced",
            "features": [c.replace("_", " ") for c in feature_cols],
        },
    }


# main guard to allow running this file directly for testing
if __name__ == "__main__":
    import json
    result = run_decision_tree()
    print(json.dumps(result, indent=2))
