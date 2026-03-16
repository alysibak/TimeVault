import random

random.seed(42)

FIRST_NAMES = [
    'James','William','Robert','Arthur','George','Thomas','John','Edward','Frederick',
    'Henry','Albert','Charles','Walter','Ernest','Harold','Alfred','Frank','Percy',
    'Leonard','Samuel','Herbert','Cecil','Reginald','Norman','Stanley','Victor','Howard',
    'Raymond','Donald','Gordon','Patrick','Douglas','Kenneth','Alexander','Hugh','Andrew',
    'Archibald','Peter','Ian','Malcolm','Angus','Lachlan','Hector','Bruce','Colin',
    'Neil','Alistair','Clifford','Wilfred','Oliver','Russell','Chester','Bernard',
    'Horace','Lloyd','Murray','Cyril','Edgar','Garnet','Milton','Ralph','Orville',
    'Wallace','Emile','Louis','Marcel','Fernand','Lionel','Roland','Armand','Gerard',
    'Wilfrid','Adelard','Elmer','Harvey','Irving','Carson','Vernon','Mervin','Delbert',
    'Norval','Lorne','Basil','Sterling','Bertram','Clement','Dawson','Eldon','Floyd',
    'Grant','Ivan','Keith','Leslie','Maxwell','Neville','Owen','Preston','Quincy',
    'Rupert','Sheldon','Thornton','Ulric','Vaughan','Wendell','Xavier','Aldous','Barton',
    'Clayton','Duncan','Emmett','Fraser','Glenn','Harlan','Jasper','Kendrick','Layton',
    'Murdoch','Nolan','Oswald','Palmer','Roderick','Sanford','Terrence','Upton','Walden',
    'Yorick','Bryson','Arden','Zebulon','Abel','Benedict','Cedric','Desmond','Earnest',
    'Felix','Gideon','Hamish','Ivor','Jules','Kirkland','Lester','Morley','Newton',
    'Oberon','Percival','Quentin','Randolph','Seymour','Tobias','Uriah','Winston',
    'Ambrose','Barnaby','Cornelius','Dominic','Ebenezer','Finlay','Godfrey','Hubert',
    'Ignatius','Jarvis','Kelvin','Lambert','Montague','Nigel','Ormond','Prentice',
    'Rufus','Silas','Tremont','Ulysses','Vergil','Winslow','Abner','Baxter','Calvert',
    'Dexter','Ephraim','Fletcher','Gavin','Holden','Innes','Josiah','Keegan','Lemuel',
    'Merton','Norris','Ogden','Philander','Reuben','Sullivan','Trent','Urban','Vance',
    'Whitfield','Alvin','Blair','Crawford','Dalton','Eliot','Forrest','Griffith',
    'Hadley','Irwin','Judson','Kirby','Ludlow','Manfred','Nelson','Orrin','Pierce',
    'Ransom','Sinclair','Thatcher','Vernon','Wyatt','Angus','Boyd','Callum','Dougal',
    'Ewan','Fergus','Gregor','Hamish','Innes','Jamie'
]

MIDDLE_INITIALS = list('ABCDEFGHIJKLMNOPQRSTUVWXYZ')

LAST_NAMES = [
    'MacDonald','Thompson','Campbell','Wilson','Brown','Stewart','Reid','Murray',
    'Ross','Mitchell','Fraser','Morrison','Graham','Henderson','Patterson','Crawford',
    'Sinclair','Douglas','Grant','MacLean','Anderson','Mackenzie','Taylor','Clark',
    'Robertson','Hamilton','Kennedy','Scott','Martin','Young','Lawson','MacPherson',
    'Drummond','Mackay','Ferguson','Cunningham','Wallace','Sutherland','Forbes',
    'Cameron','MacLeod','Munro','Ramsay','Kerr','Baxter','Pratt','Beaulieu',
    'McIntyre','Davenport','Flett','Grenier','Tremblay','Gagnon','Bouchard','Cote',
    'Pelletier','Bergeron','Gauthier','Levesque','Poirier','Michaud','O\'Brien',
    'Sullivan','Murphy','Kelly','Walsh','Byrne','Duffy','Quinn','Doyle','Brennan',
    'MacNeil','MacKinnon','Chicken','Chicken','Chicken','MacDougall','McMillan',
    'McLeod','McGregor','McRae','McPhee','McTavish','McCormick','McCallum','McEwen',
    'McLaughlin','McArthur','McBride','McDonald','McKay','McKinnon','McLennan',
    'McQueen','McVicar','Blackwood','Carruthers','Cochrane','Donaldson','Edmonds',
    'Fitzpatrick','Galbraith','Harrington','Ingram','Johnstone','Kirkpatrick',
    'Livingstone','MacFarlane','Nicholson','Oliver','Paterson','Rutherford',
    'Saunders','Urquhart','Whitaker','Armstrong','Bell','Craig','Davidson',
    'Elliott','Fleming','Gibson','Hunter','Irwin','Jackson','Kilpatrick',
    'Lambert','Maxwell','Neilson','Ogilvie','Phillips','Richardson','Simpson',
    'Turner','Vaughan','Webster','Allan','Boyd','Chambers','Dixon','Evans',
    'Gordon','Harris','Johnston','Lawrie','Matheson','Norris','Pearson',
    'Russell','Sharpe','Thomson','Walker','Blair','Cowan','Duff','Fowler',
    'Gray','Hay','Jamieson','Knox','Lindsay','Millar','Noble','Owen',
    'Porter','Rae','Smith','Todd','Watt','Aitken','Barr','Chisholm',
    'Dewar','Fairbairn','Gilmour','Hood','Kemp','Lang','Moffat','Park',
    'Ritchie','Stirling','Tait','Wood','Warden','Black','Cooper','Dean',
    'Fisher','Green','Hall','King','Lee','Moore','Price','Reed','Stone',
    'Ward','White','Wright','Baker','Carter','Davis','Edwards','Fox',
    'Hart','James','Lewis','Mason','Newton','Page','Rogers','Shaw','West'
]

RANKS = [
    'Private','Private','Private','Private','Private','Private','Private','Private',
    'Private','Private','Private','Private','Private','Private',
    'Lance Corporal','Lance Corporal','Lance Corporal',
    'Corporal','Corporal','Corporal',
    'Sergeant','Sergeant',
    'Lieutenant','Captain'
]

PLACES_OF_BIRTH = [
    'Toronto, Ontario','Hamilton, Ontario','Ottawa, Ontario','London, Ontario',
    'Kingston, Ontario','Guelph, Ontario','Brantford, Ontario','Kitchener, Ontario',
    'Peterborough, Ontario','Stratford, Ontario','Cornwall, Ontario','Thunder Bay, Ontario',
    'North Bay, Ontario','Barrie, Ontario','Windsor, Ontario','Sudbury, Ontario',
    'Belleville, Ontario','Brockville, Ontario','Sarnia, Ontario','Sault Ste. Marie, Ontario',
    'Montreal, Quebec','Quebec City, Quebec','Trois-Rivieres, Quebec','Sherbrooke, Quebec',
    'Chicoutimi, Quebec','Rimouski, Quebec','Levis, Quebec','Drummondville, Quebec',
    'Joliette, Quebec','Gatineau, Quebec','Hull, Quebec',
    'Winnipeg, Manitoba','Brandon, Manitoba','Portage la Prairie, Manitoba',
    'Halifax, Nova Scotia','Sydney, Nova Scotia','Truro, Nova Scotia','Dartmouth, Nova Scotia',
    'New Glasgow, Nova Scotia','Yarmouth, Nova Scotia',
    'Vancouver, British Columbia','Victoria, British Columbia','Nanaimo, British Columbia',
    'New Westminster, British Columbia','Kamloops, British Columbia','Nelson, British Columbia',
    'Calgary, Alberta','Edmonton, Alberta','Lethbridge, Alberta','Red Deer, Alberta',
    'Medicine Hat, Alberta',
    'Regina, Saskatchewan','Saskatoon, Saskatchewan','Moose Jaw, Saskatchewan',
    'Swift Current, Saskatchewan','Prince Albert, Saskatchewan',
    'Saint John, New Brunswick','Fredericton, New Brunswick','Moncton, New Brunswick',
    'Campbellton, New Brunswick','Bathurst, New Brunswick',
    'Charlottetown, PEI','Summerside, PEI',
    'St. John\'s, Newfoundland',
    'London, England','Liverpool, England','Glasgow, Scotland','Edinburgh, Scotland',
    'Belfast, Ireland','Dublin, Ireland','Cardiff, Wales',
]

OCCUPATIONS = [
    'Farmer','Farmer','Farmer','Farmer','Farmer',
    'Labourer','Labourer','Labourer','Labourer',
    'Clerk','Clerk','Clerk',
    'Carpenter','Carpenter',
    'Miner','Miner',
    'Fisherman','Fisherman',
    'Machinist','Machinist',
    'Student','Student',
    'Factory Worker','Factory Worker',
    'Blacksmith','Lumberjack','Teacher','Rancher','Steelworker',
    'Millworker','Policeman','Printer','Teamster','Painter',
    'Plumber','Electrician','Baker','Butcher','Bricklayer',
    'Tailor','Shoemaker','Barber','Cook','Druggist',
    'Bookkeeper','Salesman','Driver','Stonecutter','Moulder',
    'Engineer','Merchant','Sailor','Surveyor','Telegrapher',
]

MARITAL_STATUSES = [
    'Single','Single','Single','Single','Single','Single',
    'Married','Married','Married','Married',
    'Widowed',
]

UNITS = [
    '1st Battalion, CEF','2nd Battalion, CEF','3rd Battalion, CEF','4th Battalion, CEF',
    '5th Battalion, CEF','7th Battalion, CEF','8th Battalion, CEF','10th Battalion, CEF',
    '13th Battalion, CEF','14th Battalion, CEF','15th Battalion, CEF','16th Battalion, CEF',
    '17th Battalion, CEF','18th Battalion, CEF','19th Battalion, CEF','20th Battalion, CEF',
    '21st Battalion, CEF','22nd Battalion, CEF','24th Battalion, CEF','25th Battalion, CEF',
    '26th Battalion, CEF','27th Battalion, CEF','28th Battalion, CEF','29th Battalion, CEF',
    '31st Battalion, CEF','38th Battalion, CEF','42nd Battalion, CEF','43rd Battalion, CEF',
    '44th Battalion, CEF','46th Battalion, CEF','49th Battalion, CEF','50th Battalion, CEF',
    '52nd Battalion, CEF','54th Battalion, CEF','58th Battalion, CEF','60th Battalion, CEF',
    '72nd Battalion, CEF','75th Battalion, CEF','78th Battalion, CEF','85th Battalion, CEF',
    '87th Battalion, CEF','102nd Battalion, CEF','116th Battalion, CEF',
    'Princess Patricia\'s Canadian Light Infantry',
    'Royal Canadian Regiment',
    '1st Canadian Mounted Rifles',
    '2nd Canadian Mounted Rifles',
    '4th Canadian Mounted Rifles',
    '1st Newfoundland Regiment',
]

OFFENCES = [
    'Absence without leave','Absence without leave','Absence without leave',
    'Absence without leave','Absence without leave','Absence without leave',
    'Drunkenness','Drunkenness','Drunkenness','Drunkenness',
    'Disobedience','Disobedience','Disobedience',
    'Desertion','Desertion',
    'Insubordination','Insubordination',
    'Neglect of duty','Neglect of duty',
    'Conduct to the prejudice of good order',
    'Theft','Overstaying leave','Self-inflicted wound',
    'Using threatening language','Escaping confinement',
    'Losing equipment','Malingering',
]

ENLISTMENT_YEAR_WEIGHTS = {1914: 15, 1915: 30, 1916: 25, 1917: 20, 1918: 10}

def weighted_year():
    years = []
    for y, w in ENLISTMENT_YEAR_WEIGHTS.items():
        years.extend([y] * w)
    return random.choice(years)

def sql_escape(s):
    return s.replace("'", "''")

def generate_enlistment_records(n):
    records = []
    used_regiment_numbers = set()
    for _ in range(n):
        fname = random.choice(FIRST_NAMES)
        minit = random.choice(MIDDLE_INITIALS)
        lname = random.choice(LAST_NAMES)
        while True:
            reg_num = random.randint(10000, 99999)
            if reg_num not in used_regiment_numbers:
                used_regiment_numbers.add(reg_num)
                break
        rank = random.choice(RANKS)
        year = weighted_year()
        birth_year = year - random.randint(18, 40)
        birthplace = random.choice(PLACES_OF_BIRTH)
        occupation = random.choice(OCCUPATIONS)
        marital = random.choice(MARITAL_STATUSES)
        records.append((fname, minit, lname, reg_num, rank, year, birth_year, birthplace, occupation, marital))
    return records

def generate_court_martial_records(enlistment_records, n):
    records = []
    pool = [r for r in enlistment_records]
    for _ in range(n):
        soldier = random.choice(pool)
        fname, minit, lname, reg_num, rank, enlist_year = soldier[:6]
        unit = random.choice(UNITS)
        offence = random.choice(OFFENCES)
        records.append((fname, minit, lname, reg_num, rank, unit, enlist_year, offence))
    return records

def format_enlistment_values(records):
    lines = []
    for r in records:
        fname, minit, lname, reg_num, rank, year, birth_year, birthplace, occupation, marital = r
        lines.append(
            f"    ('{sql_escape(fname)}', '{minit}', '{sql_escape(lname)}', "
            f"{reg_num}, '{sql_escape(rank)}', {year}, {birth_year}, "
            f"'{sql_escape(birthplace)}', '{sql_escape(occupation)}', '{sql_escape(marital)}')"
        )
    return ',\n'.join(lines)

def format_court_martial_values(records):
    lines = []
    for r in records:
        fname, minit, lname, reg_num, rank, unit, enlist_year, offence = r
        lines.append(
            f"    ('{sql_escape(fname)}', '{minit}', '{sql_escape(lname)}', "
            f"{reg_num}, '{sql_escape(rank)}', '{sql_escape(unit)}', "
            f"{enlist_year}, '{sql_escape(offence)}')"
        )
    return ',\n'.join(lines)

NUM_ENLISTMENT = 1200
NUM_COURT_MARTIAL = 800

enlistment_records = generate_enlistment_records(NUM_ENLISTMENT)
court_martial_records = generate_court_martial_records(enlistment_records, NUM_COURT_MARTIAL)

sql = f"""-- Sample data for TimeVault
-- Based on Canadian Expeditionary Force (CEF) WWI records (1914-1918)
-- Generated dataset: {NUM_ENLISTMENT} enlistment records, {NUM_COURT_MARTIAL} court martial records

-- =============================================================================
-- ww1_enlistment ({NUM_ENLISTMENT} records)
-- =============================================================================
INSERT INTO ww1_enlistment (FName, Minit, LName, Regiment_number, Rank, Enlistment_Year, Year_of_Birth, Place_of_Birth, Occupation, Marital_Status)
VALUES
{format_enlistment_values(enlistment_records)};

-- =============================================================================
-- ww1_court_martial ({NUM_COURT_MARTIAL} records)
-- =============================================================================
INSERT INTO ww1_court_martial (FName, Minit, LName, Regiment_number, Rank, Unit, Enlistment_Year, Offence)
VALUES
{format_court_martial_values(court_martial_records)};
"""

with open('sample_data.sql', 'w', encoding='utf-8') as f:
    f.write(sql)

print(f"Generated {NUM_ENLISTMENT} enlistment records and {NUM_COURT_MARTIAL} court martial records.")
print(f"Total: {NUM_ENLISTMENT + NUM_COURT_MARTIAL} records written to sample_data.sql")
