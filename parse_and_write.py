import pdfplumber
import json

def process_category(cat):
    cat = cat.replace(" (PwD)", "-PwD")
    if cat == "OPEN":
        return "General"
    if cat == "OPEN-PwD":
        return "General-PwD"
    return cat

STATE_MAP = {
    "National Institute of Technology Patna": "Bihar",
    "National Institute of Technology Hamirpur": "Himachal Pradesh",
    "National Institute of Technology Meghalaya": "Meghalaya",
    "National Institute of Technology Raipur": "Chhattisgarh",
    "National Institute of Technology Delhi": "Delhi",
    "Malaviya National Institute of Technology Jaipur": "Rajasthan",
    "National Institute of Technology Puducherry": "Puducherry",
    "National Institute of Technology Calicut": "Kerala",
    "Dr. B R Ambedkar National Institute of Technology, Jalandhar": "Punjab",
    "National Institute of Technology Durgapur": "West Bengal",
    "National Institute of Technology Sikkim": "Sikkim",
    "Maulana Azad National Institute of Technology Bhopal": "Madhya Pradesh",
    "National Institute of Technology Nagaland": "Nagaland",
    "National Institute of Technology Karnataka, Surathkal": "Karnataka",
    "Motilal Nehru National Institute of Technology Allahabad": "Uttar Pradesh",
    "National Institute of Technology Agartala": "Tripura",
    "National Institute of Technology Goa": "Goa"
}

def get_state(institute_name):
    for key, value in STATE_MAP.items():
        if key in institute_name:
            return value
    # If not found, guess from name
    for state in ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli", "Daman and Diu", "Lakshadweep", "Delhi", "Puducherry"]:
        if state in institute_name:
            return state
    return "Unknown"

data = []

with pdfplumber.open("nit_cutoffs_round6.pdf") as pdf:
    for page in pdf.pages:
        tables = page.extract_tables()
        for table in tables:
            for row in table:
                if not row or not row[0]:
                    continue
                
                clean_row = [str(c).replace('\n', ' ').strip() if c else "" for c in row]
                
                if clean_row[0] == "Institute" or clean_row[0].startswith("JoSAA"):
                    continue
                
                if len(clean_row) >= 7:
                    try:
                        openingRank = clean_row[5]
                        closingRank = clean_row[6]
                        
                        if not openingRank or not closingRank or openingRank == "Opening Rank":
                            continue
                            
                        if openingRank.isdigit():
                            openingRank = int(openingRank)
                        elif openingRank.endswith('P') and openingRank[:-1].isdigit():
                            pass
                            
                        if closingRank.isdigit():
                            closingRank = int(closingRank)
                            
                        category = process_category(clean_row[3])
                        institute = clean_row[0]
                        
                        data.append({
                            "institute": institute,
                            "program": clean_row[1],
                            "type": "NIT",
                            "quota": clean_row[2],
                            "state": get_state(institute),
                            "category": category,
                            "gender": clean_row[4],
                            "openingRank": openingRank,
                            "closingRank": closingRank
                        })
                    except Exception as e:
                        print(f"Error processing row: {clean_row}, Error: {e}")

with open("data.js", "w") as f:
    f.write("const JOSAA_DATA = ")
    json.dump(data, f, indent=4)
    f.write(";\n")
    
print(f"Successfully processed {len(data)} records.")
