"""
Flask API server for the decision tree model.
Serves the trained tree structure and metrics to the React frontend.

Run with: python app.py
Then the frontend can call: GET http://localhost:5000/api/decision-tree
"""

import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

@app.route("/api/decision-tree", methods=["GET"])
def get_decision_tree():
    """Train the decision tree model and return results as JSON."""

    import importlib
    decision_tree = importlib.import_module("decision-tree")

    # Accept optional ?features= param (comma-separated feature names)
    features_param = request.args.get("features")
    selected_features = features_param.split(",") if features_param else None

    result = decision_tree.run_decision_tree(selected_features=selected_features)
    return jsonify(result)


@app.route("/api/health", methods=["GET"])
def health_check():
    """Simple health check endpoint."""
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    print("Starting Decision Tree API server on http://localhost:5001")
    print("Endpoints:")
    print("  GET /api/decision-tree  - train model and return results")
    print("  GET /api/health         - health check")
    app.run(host="0.0.0.0", port=5001, debug=True)
