"""
Decision Tree Model for predicting court martial from soldier enlistment profiles.

Loads all enlistment data from ww1_enlistment (57,319 soldiers) and the pre-joined
court-martialled soldiers from joined_courtmartialled_soldiers (898 soldiers).
Labels each enlistment record as court-martialled (1) or not (0), then trains a
DecisionTreeClassifier and returns the tree structure, metrics, and findings.

The model is trained with class_weight='balanced' to handle the imbalanced dataset,
ensuring it learns to identify features of court-martialled soldiers rather than defaulting to the majority.
To do this we use the .fit method of the scikit-learn DecisionTreeClassifier with parameters
like max_depth and min_samples_leaf to prevent overfitting, given the small dataset size.
"""

import os
import numpy as np
import pandas as pd
from sklearn.tree import DecisionTreeClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import precision_score, recall_score, accuracy_score


# Column name mapping from DB (lowercase) to pipeline standard
_DB_COL_MAP = {
    "fname": "FName", "minit": "Minit", "lname": "LName",
    "regiment_number": "Regiment_number", "rank": "Rank",
    "enlistment_year": "Enlistment_Year", "year_of_birth": "Year_of_Birth",
    "place_of_birth": "Place_of_Birth", "occupation": "Occupation",
    "marital_status": "Marital_Status",
}


# ---------------------------------------------------------------------------------------------------------------------------------
# 1. Data loading - reads from PostgreSQL (joined_courtmartialled_soldiers table)
# ---------------------------------------------------------------------------------------------------------------------------------

def _get_db_connection():
    """Get a PostgreSQL connection using .env credentials."""
    import psycopg2
    from dotenv import dotenv_values

    env_path = os.path.join(os.path.dirname(__file__), "..", "..", "..", "..", ".env")
    env = dotenv_values(env_path)

    return psycopg2.connect(
        host=env.get("DB_HOST", "localhost"),
        port=int(env.get("DB_PORT", 5432)),
        user=env.get("DB_USER", "postgres"),
        password=env.get("DB_PASSWORD", ""),
        dbname=env.get("DB_NAME", "ww1_db"),
    )


def _normalise_df(df):
    """Rename lowercase DB columns to pipeline standard and coerce numeric types."""
    df = df.rename(columns=_DB_COL_MAP)
    df["Regiment_number"] = pd.to_numeric(df["Regiment_number"], errors="coerce")
    df["Enlistment_Year"] = pd.to_numeric(df["Enlistment_Year"], errors="coerce")
    df["Year_of_Birth"] = pd.to_numeric(df["Year_of_Birth"], errors="coerce")
    return df


def load_data():
    """
    Load all enlistment soldiers and the pre-joined court-martialled soldiers
    from the database.  Returns (enlistment_df, court_martialled_df).
    """
    conn = _get_db_connection()

    enlistment_df = _normalise_df(pd.read_sql("SELECT * FROM ww1_enlistment", conn))
    court_martialled_df = _normalise_df(pd.read_sql("SELECT * FROM joined_courtmartialled_soldiers", conn))

    conn.close()
    print(f"Loaded from PostgreSQL: {len(enlistment_df)} enlistment, {len(court_martialled_df)} court-martialled")
    return enlistment_df, court_martialled_df


# ---------------------------------------------------------------------------
# 2. Prepare the dataset: label soldiers using the joined table, encode features
# ---------------------------------------------------------------------------

# Map frontend display names to internal column names
_FEATURE_NAME_MAP = {
    "Rank": "Rank",
    "Birthplace": "Place_of_Birth",
    "Occupation": "Occupation",
    "Marital Status": "Marital_Status",
    "Enlistment Year": "Enlistment_Year",
    "Birth Year": "Year_of_Birth",
}

ALL_FEATURE_COLS = ["Rank", "Place_of_Birth", "Occupation", "Marital_Status",
                    "Enlistment_Year", "Year_of_Birth"]


def _resolve_features(selected_features=None):
    """Convert frontend feature names to internal column names."""
    if selected_features is None:
        return ALL_FEATURE_COLS[:]
    return [_FEATURE_NAME_MAP[f] for f in selected_features if f in _FEATURE_NAME_MAP]


def prepare_dataset(enlistment_df, court_martialled_df, feature_cols=None):
    """
    Label each enlistment soldier as court-martialled (1) or not (0) by checking
    membership in the joined_courtmartialled_soldiers table.

    feature_cols: list of internal column names to use. Defaults to all 6.
    """
    if feature_cols is None:
        feature_cols = ALL_FEATURE_COLS[:]

    enlistment_df = enlistment_df.copy()

    # Build a set of (lname, fname, regiment_number) tuples from the joined table
    cm_keys = set()
    for _, row in court_martialled_df.iterrows():
        key = (
            str(row["LName"]).strip().lower() if pd.notna(row["LName"]) else "",
            str(row["FName"]).strip().lower() if pd.notna(row["FName"]) else "",
            row["Regiment_number"],
        )
        cm_keys.add(key)

    def _is_court_martialled(row):
        key = (
            str(row["LName"]).strip().lower() if pd.notna(row["LName"]) else "",
            str(row["FName"]).strip().lower() if pd.notna(row["FName"]) else "",
            row["Regiment_number"],
        )
        return 1 if key in cm_keys else 0

    enlistment_df["court_martialled"] = enlistment_df.apply(_is_court_martialled, axis=1)

    # Select only the feature columns + label
    df = enlistment_df[feature_cols + ["court_martialled"]].copy()

    # Fill missing categorical values with "Unknown" instead of dropping rows
    categorical_cols = [c for c in ["Rank", "Place_of_Birth", "Occupation", "Marital_Status"] if c in feature_cols]
    for col in categorical_cols:
        df[col] = df[col].fillna("Unknown")

    # Fill missing numerical values with the median
    for col in ["Enlistment_Year", "Year_of_Birth"]:
        if col in feature_cols:
            df[col] = df[col].fillna(df[col].median())
            df[col] = df[col].astype(int)

    # Drop any remaining rows that still have NaN (shouldn't happen, but safety net)
    df = df.dropna(subset=feature_cols).reset_index(drop=True)

    return df, feature_cols


def encode_features(df, feature_cols):
    """
    Label-encode categorical columns present in feature_cols.
    Returns the encoded DataFrame, feature matrix X, labels y, and the encoders (for decoding later).
    """
    categorical_cols = [c for c in ["Rank", "Place_of_Birth", "Occupation", "Marital_Status"] if c in feature_cols]
    encoders = {}

    for col in categorical_cols:
        le = LabelEncoder()
        df[col] = le.fit_transform(df[col])
        encoders[col] = le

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
            # Root node - show the question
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


def _build_tree_structure(model, encoders, feature_cols, X, y):
    """Return the decision tree as a nested dict for graphical rendering.

    Uses decision_path to compute actual (unweighted) sample counts and
    court martial rates, since class_weight='balanced' distorts tree.value.
    """
    tree = model.tree_
    node_indicator = model.decision_path(X)  # sparse CSR: [sample, node]

    def _recurse(node):
        mask = node_indicator[:, node].toarray().ravel().astype(bool)
        actual_total = int(mask.sum())
        actual_cm = int(y[mask].sum())
        rate = round((actual_cm / actual_total * 100) if actual_total > 0 else 0, 1)
        is_leaf = tree.children_left[node] == -1

        result = {"rate": rate, "samples": actual_total}

        if not is_leaf:
            result["question"] = _get_feature_label(
                tree.feature[node], tree.threshold[node], encoders, feature_cols
            )
            result["yes"] = _recurse(tree.children_left[node])
            result["no"] = _recurse(tree.children_right[node])

        return result

    return _recurse(0)


def _generate_findings(model, encoders, feature_cols, X, y):
    """Generate detailed, human-readable findings from the trained decision tree."""
    findings = []
    tree = model.tree_
    importances = model.feature_importances_
    top_idx = np.argsort(importances)[::-1]
    cm_rate = np.mean(y) * 100
    cm_count = int(np.sum(y))
    total = len(y)

    # --- 1. Overview of the dataset and baseline rate ---
    findings.append(
        f"The model was trained on {total:,} soldiers, of whom {cm_count:,} "
        f"({cm_rate:.1f}%) were court-martialled. This severe class imbalance "
        f"means the model must work hard to distinguish the small minority of "
        f"court-martialled soldiers from the vast majority who were not."
    )

    # --- 2. Ranked feature importances with explanation ---
    active = [(feature_cols[i].replace("_", " "), importances[i])
              for i in top_idx if importances[i] > 0.005]
    if active:
        parts = [f"{name} ({imp:.1%})" for name, imp in active]
        findings.append(
            f"Feature importance ranking: {', '.join(parts)}. "
            f"These percentages indicate how much each feature contributes to "
            f"the model's splitting decisions - higher means the feature is "
            f"more useful for separating court-martialled from non-court-martialled soldiers."
        )

    # --- 3. Describe the root split (most important decision) ---
    root_feat_idx = tree.feature[0]
    root_threshold = tree.threshold[0]
    root_col = feature_cols[root_feat_idx]
    root_display = root_col.replace("_", " ")

    left_node = tree.children_left[0]
    right_node = tree.children_right[0]
    node_indicator = model.decision_path(X)

    def _node_stats(node):
        mask = node_indicator[:, node].toarray().ravel().astype(bool)
        n = int(mask.sum())
        n_cm = int(y[mask].sum())
        rate = (n_cm / n * 100) if n > 0 else 0
        return n, n_cm, rate

    left_n, left_cm, left_rate = _node_stats(left_node)
    right_n, right_cm, right_rate = _node_stats(right_node)

    if root_col in encoders:
        le = encoders[root_col]
        code = int(np.floor(root_threshold))
        boundary = le.classes_[code] if code < len(le.classes_) else le.classes_[-1]
        # List actual categories on each side
        yes_cats = [c for c in le.classes_ if le.transform([c])[0] <= code]
        no_cats = [c for c in le.classes_ if le.transform([c])[0] > code]
        yes_sample = ", ".join(yes_cats[:4]) + ("…" if len(yes_cats) > 4 else "")
        no_sample = ", ".join(no_cats[:4]) + ("…" if len(no_cats) > 4 else "")
        higher_group = f"Yes branch ({yes_sample})" if left_rate >= right_rate else f"No branch ({no_sample})"
        higher_rate = max(left_rate, right_rate)
        lower_rate = min(left_rate, right_rate)
        findings.append(
            f"The most important split is on {root_display}. "
            f"Soldiers in the {higher_group} have a court martial rate of "
            f"{higher_rate:.1f}%, compared to {lower_rate:.1f}% on the other side - "
            f"a {higher_rate / lower_rate:.1f}x difference."
            if lower_rate > 0 else
            f"The most important split is on {root_display}. "
            f"One side has a {higher_rate:.1f}% rate while the other has {lower_rate:.1f}%."
        )
    else:
        split_val = int(root_threshold)
        higher = "≤" if left_rate >= right_rate else ">"
        higher_rate = max(left_rate, right_rate)
        lower_rate = min(left_rate, right_rate)
        findings.append(
            f"The most important split is on {root_display} at value {split_val}. "
            f"Soldiers with {root_display} {higher} {split_val} have a court martial "
            f"rate of {higher_rate:.1f}%, vs {lower_rate:.1f}% on the other side."
        )

    # --- 4. Per-feature category breakdowns for categorical features ---
    for col in feature_cols:
        if col not in encoders:
            continue
        le = encoders[col]
        col_idx = feature_cols.index(col)
        display = col.replace("_", " ")
        cat_rates = []
        for class_label in le.classes_:
            code = le.transform([class_label])[0]
            mask = X[:, col_idx] == code
            n = int(mask.sum())
            if n >= 20:
                rate = np.mean(y[mask]) * 100
                cat_rates.append((class_label, rate, n))
        if cat_rates:
            cat_rates.sort(key=lambda x: -x[1])
            highest = cat_rates[0]
            lowest = cat_rates[-1]
            if highest[1] > cm_rate * 1.3 or lowest[1] < cm_rate * 0.7:
                findings.append(
                    f"Breaking down by {display}: {highest[0]} had the highest "
                    f"court martial rate at {highest[1]:.1f}% "
                    f"({int(highest[1] / 100 * highest[2]):,} of {highest[2]:,}), "
                    f"while {lowest[0]} had the lowest at {lowest[1]:.1f}% "
                    f"({int(lowest[1] / 100 * lowest[2]):,} of {lowest[2]:,})."
                )

    # --- 5. Numerical feature split insight ---
    for col in feature_cols:
        if col in encoders:
            continue
        col_idx = feature_cols.index(col)
        display = col.replace("_", " ")
        median_val = int(np.median(X[:, col_idx]))
        mask_low = X[:, col_idx] <= median_val
        mask_high = X[:, col_idx] > median_val
        n_low, n_high = int(mask_low.sum()), int(mask_high.sum())
        if n_low >= 20 and n_high >= 20:
            rate_low = np.mean(y[mask_low]) * 100
            rate_high = np.mean(y[mask_high]) * 100
            if abs(rate_low - rate_high) > 0.3:
                higher_group = f"≤ {median_val}" if rate_low > rate_high else f"> {median_val}"
                lower_group = f"> {median_val}" if rate_low > rate_high else f"≤ {median_val}"
                higher_rate = max(rate_low, rate_high)
                lower_rate = min(rate_low, rate_high)
                findings.append(
                    f"For {display}: soldiers with values {higher_group} had a "
                    f"court martial rate of {higher_rate:.1f}%, compared to "
                    f"{lower_rate:.1f}% for those with values {lower_group}."
                )

    # --- 6. Metrics context ---
    findings.append(
        f"The model uses balanced class weighting to counteract the "
        f"{100 - cm_rate:.0f}% majority class. This boosts recall (the ability "
        f"to catch court-martialled soldiers) at the cost of precision, meaning "
        f"more non-court-martialled soldiers get incorrectly flagged. This is a "
        f"deliberate trade-off so the model does not simply predict 'not "
        f"court-martialled' for everyone."
    )

    return findings


# -------------------------------------------------------------------------------
# 6. Main function to run the full pipeline and return results for the frontend
# -------------------------------------------------------------------------------

def run_decision_tree(selected_features=None):
    """
    Full pipeline: load data -> prepare -> encode -> split -> train -> evaluate -> extract tree.
    selected_features: optional list of frontend feature names (e.g. ["Rank", "Birthplace"]).
    Returns a dictionary matching what the frontend expects.
    """
    # Resolve frontend names to internal column names
    feature_cols = _resolve_features(selected_features)

    # Load data from the database (enlistment + pre-joined court-martialled)
    enlistment_df, court_martialled_df = load_data()

    # Prepare dataset (label using joined table)
    df, feature_cols = prepare_dataset(enlistment_df, court_martialled_df, feature_cols)

    # Encode categorical features
    X, y, encoders, feature_cols = encode_features(df, feature_cols)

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

    # Extract tree as nested structure for graphical rendering
    tree_structure = _build_tree_structure(model, encoders, feature_cols, X, y)

    # Generate findings
    findings = _generate_findings(model, encoders, feature_cols, X, y)

    # Build encoding guide so the frontend can explain split points
    encoding_guide = {}
    for col, le in encoders.items():
        display_name = col.replace("_", " ")
        encoding_guide[display_name] = {
            label: int(code)
            for label, code in zip(le.classes_, le.transform(le.classes_))
        }

    return {
        "tree_lines": tree_lines,
        "tree_structure": tree_structure,
        "findings": findings,
        "encoding_guide": encoding_guide,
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
