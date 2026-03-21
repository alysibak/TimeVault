# This file will be for connecting the backend database operations to the frontend. 
from flask import Flask, request, jsonify
from flask_cors import CORS
from database_crud import single_compare_list, single_compare_place_of_birth, single_compare_year, single_compare_marital_status, double_compare, double_compare_single_year, double_compare_both_years
app = Flask(__name__)
CORS(app)

COL_MAP = {
    'Rank': 'Rank',
    'Unit Type': 'Unit_Type',
    'Place of Birth': 'Place_of_Birth',
    'Occupation': 'Occupation',
    'Marital Status': 'Marital_Status',
    'Enlistment Year': 'Enlistment_Year',
    'Year of Birth': 'Year_of_Birth',
}

@app.route('/api/compare', methods=['POST'])
def offence_compare():

    data = request.json
    mode = data['mode']
    cat1 = data['cat1']
    
    group_a = data['groupA']
    group_b = data['groupB']

    cat2 = data.get('cat2', '')

    if mode == 'double':
        if cat1 in ('Enlistment Year', 'Year of Birth') and cat2 in ('Enlistment Year', 'Year of Birth'):
            result_a = double_compare_both_years(group_a['start'], group_a['end'], group_a['start2'], group_a['end2'], group_a['offences'])
            result_b = double_compare_both_years(group_b['start'], group_b['end'], group_b['start2'], group_b['end2'], group_b['offences'])
        elif cat1 in ('Enlistment Year', 'Year of Birth'):
            result_a = double_compare_single_year(group_a['start'], group_a['end'], COL_MAP[cat1], group_a['cat2Values'], group_a['offences'], COL_MAP[cat2])
            result_b = double_compare_single_year(group_b['start'], group_b['end'], COL_MAP[cat1], group_b['cat2Values'], group_b['offences'], COL_MAP[cat2])
        elif cat2 in ('Enlistment Year', 'Year of Birth'):
            result_a = double_compare_single_year(group_a['start'], group_a['end'], COL_MAP[cat2], group_a['cat1Values'], group_a['offences'], COL_MAP[cat1])
            result_b = double_compare_single_year(group_b['start'], group_b['end'], COL_MAP[cat2], group_b['cat1Values'], group_b['offences'], COL_MAP[cat1])
        else:
            result_a = double_compare(group_a['cat1Values'], group_a['cat2Values'], group_a['offences'], COL_MAP[cat1], COL_MAP[cat2])
            result_b = double_compare(group_b['cat1Values'], group_b['cat2Values'], group_b['offences'], COL_MAP[cat1], COL_MAP[cat2])
    else:
        if cat1 in ('Enlistment Year', 'Year of Birth'):
            result_a = single_compare_year(group_a['start'], group_a['end'], COL_MAP[cat1], group_a['offences'])
            result_b = single_compare_year(group_b['start'], group_b['end'], COL_MAP[cat1], group_b['offences'])
        elif cat1 == 'Place of Birth':
            result_a = single_compare_place_of_birth(group_a['cat1Values'], group_a['offences'])
            result_b = single_compare_place_of_birth(group_b['cat1Values'], group_b['offences'])
        elif cat1 == 'Marital Status':
            result_a = single_compare_marital_status(group_a['cat1Values'], group_a['offences'])
            result_b = single_compare_marital_status(group_b['cat1Values'], group_b['offences'])
        elif cat1 in ('Rank', 'Unit Type', 'Occupation'):
            result_a = single_compare_list(group_a['cat1Values'], COL_MAP[cat1], group_a['offences'])
            result_b = single_compare_list(group_b['cat1Values'], COL_MAP[cat1], group_b['offences'])
        else:
            return jsonify({'error': f'Unknown category: {cat1}'}), 400

    return jsonify({'groupA': result_a, 'groupB': result_b})

if __name__ == '__main__':
    app.run(debug=True)