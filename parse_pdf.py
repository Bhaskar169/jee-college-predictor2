import pdfplumber
import json

def extract_first_page_table(pdf_path):
    with pdfplumber.open(pdf_path) as pdf:
        first_page = pdf.pages[0]
        tables = first_page.extract_tables()
        if tables:
            print(json.dumps(tables[0], indent=2))
        else:
            print("No tables found on first page.")

if __name__ == "__main__":
    extract_first_page_table("nit_cutoffs.pdf")
