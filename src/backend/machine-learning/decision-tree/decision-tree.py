"""
Decision tree model for predicting whether a WWI soldier was court-martialled.

We load all 57,319 enlistment records and the 898 court-martialled soldiers
from the database, label each soldier, then train a DecisionTreeClassifier.
class_weight='balanced' is used because court-martialled soldiers are a tiny
minority — without it the model would just predict "not guilty" for everyone.
"""

import os
import numpy as np
import pandas as pd
from sklearn.tree import DecisionTreeClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import precision_score, recall_score, accuracy_score


# The DB uses lowercase column names; rename them to match what the rest of the code expects
_DB_COL_MAP = {
    "fname": "FName", "minit": "Minit", "lname": "LName",
    "regiment_number": "Regiment_number", "rank": "Rank",
    "enlistment_year": "Enlistment_Year", "year_of_birth": "Year_of_Birth",
    "place_of_birth": "Place_of_Birth", "occupation": "Occupation",
    "marital_status": "Marital_Status",
}


# --- 1. Load data from the database ---

def _get_db_connection():
    """Open a PostgreSQL connection using credentials from .env."""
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
    """Rename DB columns to our standard names and convert numeric columns."""
    df = df.rename(columns=_DB_COL_MAP)
    df["Regiment_number"] = pd.to_numeric(df["Regiment_number"], errors="coerce")
    df["Enlistment_Year"] = pd.to_numeric(df["Enlistment_Year"], errors="coerce")
    df["Year_of_Birth"] = pd.to_numeric(df["Year_of_Birth"], errors="coerce")
    return df


def load_data():
    """Load enlistment and court-martial records from the database."""
    conn = _get_db_connection()

    enlistment_df = _normalise_df(pd.read_sql("SELECT * FROM ww1_enlistment", conn))
    court_martialled_df = _normalise_df(pd.read_sql("SELECT * FROM joined_courtmartialled_soldiers", conn))

    conn.close()
    print(f"Loaded from PostgreSQL: {len(enlistment_df)} enlistment, {len(court_martialled_df)} court-martialled")
    return enlistment_df, court_martialled_df


# --- 2. Build the labelled dataset ---

# Maps the names the frontend sends to the actual column names we use internally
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
    """Translate the feature names the frontend sends into internal column names."""
    if selected_features is None:
        return ALL_FEATURE_COLS[:]
    return [_FEATURE_NAME_MAP[f] for f in selected_features if f in _FEATURE_NAME_MAP]


def prepare_dataset(enlistment_df, court_martialled_df, feature_cols=None):
    """
    Label each soldier as court-martialled (1) or not (0) by checking against
    the joined court-martial table. feature_cols defaults to all six features.
    """
    if feature_cols is None:
        feature_cols = ALL_FEATURE_COLS[:]

    enlistment_df = enlistment_df.copy()

    # Build a lookup set of (lname, fname, regiment_number) from the court-martial table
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

    # Keep only the columns we actually need
    df = enlistment_df[feature_cols + ["court_martialled"]].copy()

    # Normalize marital status so "Yes" / "No" become readable labels
    if "Marital_Status" in feature_cols:
        df["Marital_Status"] = df["Marital_Status"].replace({"Yes": "Married", "No": "Not Married"})

    # Fill in missing categorical values rather than dropping those rows
    categorical_cols = [c for c in ["Rank", "Place_of_Birth", "Occupation", "Marital_Status"] if c in feature_cols]
    for col in categorical_cols:
        df[col] = df[col].fillna("Unknown")

    # Fill missing numeric values with the median
    for col in ["Enlistment_Year", "Year_of_Birth"]:
        if col in feature_cols:
            df[col] = df[col].fillna(df[col].median())
            df[col] = df[col].astype(int)

    # Drop any rows still missing values just in case
    df = df.dropna(subset=feature_cols).reset_index(drop=True)

    return df, feature_cols


_RANK_ORDER = [
    "Private", "Corporal", "Sergeant", "Lieutenant", "Captain",
    "Major", "Colonel", "General", "Cadet", "Unknown",
]

_NOMINAL_COLS = ["Place_of_Birth", "Occupation", "Marital_Status"]


def encode_features(df, feature_cols):
    """
    Encode features for the model. Rank gets ordinal encoding, other
    categorical columns get one-hot encoded, and numeric columns pass through as-is.
    Returns X, y, and the final list of column names.
    """
    parts = []

    for col in feature_cols:
        if col == "Rank":
            rank_map = {r: i for i, r in enumerate(_RANK_ORDER)}
            df["Rank_ordinal"] = df["Rank"].map(rank_map).fillna(len(_RANK_ORDER))
            parts.append(df[["Rank_ordinal"]])
        elif col in _NOMINAL_COLS:
            one_hot = pd.get_dummies(df[col], prefix=col, dtype=int)
            parts.append(one_hot)
        else:
            parts.append(df[[col]])

    X_df = pd.concat(parts, axis=1)
    y = df["court_martialled"].values
    encoded_cols = list(X_df.columns)

    return X_df.values, y, encoded_cols


# --- 3. Train the model ---

def train_model(X_train, y_train):
    """Train the decision tree. Balanced class weights prevent it from ignoring the minority class."""
    model = DecisionTreeClassifier(
        max_depth=5,
        min_samples_leaf=200,
        class_weight="balanced",
        random_state=42,
    )
    model.fit(X_train, y_train)
    return model


# --- 4. Evaluate the model ---

def evaluate_model(model, X_test, y_test):
    """Score the model on the held-out test set and return precision, recall, and accuracy."""
    predictions = model.predict(X_test)
    precision = precision_score(y_test, predictions, zero_division=0)
    recall = recall_score(y_test, predictions, zero_division=0)
    accuracy = accuracy_score(y_test, predictions)
    return {
        "precision": round(precision * 100),
        "recall": round(recall * 100),
        "accuracy": round(accuracy * 100),
    }


# --- 5. Format the tree and findings for the frontend ---

_DISPLAY_NAMES = {
    "Place_of_Birth": "Place of Birth",
    "Marital_Status": "Marital Status",
    "Enlistment_Year": "Enlistment Year",
    "Year_of_Birth": "Birth Year",
    "Rank_ordinal": "Rank",
}


def _get_feature_label(feature_idx, threshold, feature_cols):
    """
    Turn a raw tree split into a readable question.
    e.g. Place_of_Birth_Brazil → 'Place of Birth = Brazil?'
         Rank_ordinal ≤ 4      → 'Rank ≤ Major?'
         Enlistment_Year ≤ 1916 → 'Enlistment Year ≤ 1916?'
    """
    col_name = feature_cols[feature_idx]

    for prefix in _NOMINAL_COLS:
        if col_name.startswith(prefix + "_"):
            category = col_name[len(prefix) + 1:]
            display = _DISPLAY_NAMES.get(prefix, prefix.replace("_", " "))
            return f"{display} = {category}?"

    if col_name == "Rank_ordinal":
        code = int(np.floor(threshold))
        if code < len(_RANK_ORDER):
            rank_name = _RANK_ORDER[code]
        else:
            rank_name = _RANK_ORDER[-1]
        return f"Rank ≤ {rank_name}?"

    display = _DISPLAY_NAMES.get(col_name, col_name.replace("_", " "))
    return f"{display} ≤ {int(threshold)}?"


def _build_tree_lines(model, feature_cols):
    """Walk the tree and produce a text representation with box-drawing characters."""
    tree = model.tree_
    lines = []

    def _rate_str(node):
        n_not_cm = tree.value[node][0][0]
        n_cm = tree.value[node][0][1]
        total = n_not_cm + n_cm
        rate = (n_cm / total * 100) if total > 0 else 0
        return f"{rate:.1f}%"

    def _recurse(node, prefix, is_last, branch_label):
        is_leaf = tree.children_left[node] == -1

        if branch_label is None:
            question = _get_feature_label(
                tree.feature[node], tree.threshold[node], feature_cols
            )
            lines.append(question)
            child_prefix = ""
        else:
            connector = "└── " if is_last else "├── "
            lines.append(f"{prefix}{connector}{branch_label}: Court martial rate = {_rate_str(node)}")
            child_prefix = prefix + ("    " if is_last else "│   ")

        if not is_leaf:
            if branch_label is not None:
                question = _get_feature_label(
                    tree.feature[node], tree.threshold[node], feature_cols
                )
                lines.append(f"{child_prefix}├── {question}")
                inner_prefix = child_prefix + "│   "
                _recurse(tree.children_left[node], inner_prefix, False, "Yes")
                _recurse(tree.children_right[node], inner_prefix, True, "No")
            else:
                _recurse(tree.children_left[node], child_prefix, False, "Yes")
                _recurse(tree.children_right[node], child_prefix, True, "No")

    _recurse(0, "", False, None)
    return lines


def _build_tree_structure(model, feature_cols, X, y):
    """
    Return the tree as a nested dict for graphical rendering.
    We use decision_path for real sample counts because class_weight='balanced'
    skews the raw tree.value counts. Leaf labels compare each group's rate
    to the overall baseline (e.g. '1.5× more likely than average').
    """
    tree = model.tree_
    node_indicator = model.decision_path(X)
    baseline = np.mean(y) * 100  # overall court martial %

    def _leaf_label(rate):
        if baseline == 0:
            return "No baseline"
        if rate == 0:
            return "No court martials in this group"
        ratio = rate / baseline
        if ratio >= 1.3:
            return f"{ratio:.1f}× more likely than average"
        if ratio <= 0.7:
            inverse = 1 / ratio
            return f"{inverse:.1f}× less likely than average"
        return "Similar to average"

    def _recurse(node):
        mask = node_indicator[:, node].toarray().ravel().astype(bool)
        actual_total = int(mask.sum())
        actual_cm = int(y[mask].sum())
        rate = round((actual_cm / actual_total * 100) if actual_total > 0 else 0, 1)
        is_leaf = tree.children_left[node] == -1

        result = {"rate": rate, "samples": actual_total}

        if is_leaf:
            result["label"] = _leaf_label(rate)
            result["ratio"] = round(rate / baseline, 2) if baseline > 0 else 0
        else:
            col_name = feature_cols[tree.feature[node]]
            is_one_hot = any(col_name.startswith(p + "_") for p in _NOMINAL_COLS)

            result["question"] = _get_feature_label(
                tree.feature[node], tree.threshold[node], feature_cols
            )

            if is_one_hot:
                result["yes"] = _recurse(tree.children_right[node])
                result["no"] = _recurse(tree.children_left[node])
            else:
                result["yes"] = _recurse(tree.children_left[node])
                result["no"] = _recurse(tree.children_right[node])

        return result

    return _recurse(0), round(baseline, 2)


def _generate_findings(model, feature_cols, X, y, original_df, orig_feature_cols):
    """Pull interesting statistics from the trained tree and format them as readable sentences."""
    findings = []
    importances = model.feature_importances_
    cm_rate = np.mean(y) * 100
    cm_count = int(np.sum(y))
    total = len(y)

    findings.append(
        f"The model was trained on {total:,} soldiers, of whom {cm_count:,} "
        f"({cm_rate:.1f}%) were court-martialled. This severe class imbalance "
        f"means the model must work hard to distinguish the small minority of "
        f"court-martialled soldiers from the vast majority who were not."
    )

    group_importances = {}
    for i, col in enumerate(feature_cols):
        matched = False
        for prefix in _NOMINAL_COLS:
            if col.startswith(prefix + "_"):
                display = _DISPLAY_NAMES.get(prefix, prefix.replace("_", " "))
                group_importances[display] = group_importances.get(display, 0) + importances[i]
                matched = True
                break
        if not matched:
            display = _DISPLAY_NAMES.get(col, col.replace("_", " "))
            group_importances[display] = group_importances.get(display, 0) + importances[i]

    ranked = sorted(group_importances.items(), key=lambda x: -x[1])
    active = [(name, imp) for name, imp in ranked if imp > 0.005]
    if active:
        parts = [f"{name} ({imp:.1%})" for name, imp in active]
        findings.append(
            f"Feature importance ranking: {', '.join(parts)}. "
            f"These percentages indicate how much each feature contributes to "
            f"the model's splitting decisions — higher means the feature is "
            f"more useful for separating court-martialled from non-court-martialled soldiers."
        )

    cat_cols_in_original = [c for c in orig_feature_cols if c in _NOMINAL_COLS or c == "Rank"]
    for col in cat_cols_in_original:
        display = _DISPLAY_NAMES.get(col, col.replace("_", " "))
        cat_rates = []
        for val in original_df[col].unique():
            mask = original_df[col] == val
            n = int(mask.sum())
            if n >= 20:
                rate = np.mean(y[mask]) * 100
                cat_rates.append((val, rate, n))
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

    for col in orig_feature_cols:
        if col in _NOMINAL_COLS or col == "Rank":
            continue
        display = _DISPLAY_NAMES.get(col, col.replace("_", " "))
        vals = original_df[col].values
        median_val = int(np.median(vals))
        mask_low = vals <= median_val
        mask_high = vals > median_val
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

    findings.append(
        f"The model uses balanced class weighting to counteract the "
        f"{100 - cm_rate:.0f}% majority class. This boosts recall (the ability "
        f"to catch court-martialled soldiers) at the cost of precision, meaning "
        f"more non-court-martialled soldiers get incorrectly flagged. This is a "
        f"deliberate trade-off so the model does not simply predict 'not "
        f"court-martialled' for everyone."
    )

    return findings


# --- 6. Main entry point ---

def run_decision_tree(selected_features=None):
    """
    Runs the full pipeline: load → label → encode → split → train → evaluate → format.
    Pass a list of frontend feature names (e.g. ["Rank", "Birthplace"]) to limit features,
    or leave it as None to use all six. Returns a dict the frontend can consume directly.
    """
    feature_cols = _resolve_features(selected_features)

    enlistment_df, court_martialled_df = load_data()

    df, feature_cols = prepare_dataset(enlistment_df, court_martialled_df, feature_cols)

    original_df = df.copy()

    X, y, encoded_cols = encode_features(df, feature_cols)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = train_model(X_train, y_train)

    metrics = evaluate_model(model, X_test, y_test)

    tree_lines = _build_tree_lines(model, encoded_cols)

    tree_structure, baseline_rate = _build_tree_structure(model, encoded_cols, X, y)

    findings = _generate_findings(model, encoded_cols, X, y, original_df, feature_cols)

    return {
        "tree_lines": tree_lines,
        "tree_structure": tree_structure,
        "baseline_rate": baseline_rate,
        "findings": findings,
        "encoding_guide": None,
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


if __name__ == "__main__":
    import json
    import shutil
    import argparse

    parser = argparse.ArgumentParser(
        description="Run decision tree on WWI court martial data"
    )
    parser.add_argument("--features", type=str, default=None,
        help="Comma-separated feature list, e.g. 'Rank,Birthplace,Enlistment Year'")
    args = parser.parse_args()

    feat_list = None
    if args.features:
        feat_list = [f.strip() for f in args.features.split(",")]

    result = run_decision_tree(selected_features=feat_list)

    out_path = os.path.join(os.path.dirname(__file__), 'results.json')
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(result, f, indent=2)
    print(f"Results saved to {out_path}")

    fe_data = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'frontend', 'data')
    os.makedirs(fe_data, exist_ok=True)
    fe_copy = os.path.join(fe_data, 'decision_tree_results.json')
    shutil.copy(out_path, fe_copy)
    print(f"Copied to {fe_copy}")
