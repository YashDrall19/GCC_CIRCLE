"""Extract the employee sheet to stdout. Pipe directly into import-santa.cjs."""
import json, re, sys
import pdfplumber

employees = []
with pdfplumber.open(sys.argv[1]) as pdf:
    for page in pdf.pages:
        header, *rows = page.extract_table()
        if header != ["EMPLOYEE NAME", "COMMUNICATION ADD", "CONTACT"]:
            raise ValueError("Unexpected sheet columns")
        for name, address, contact in rows:
            phones = re.findall(r"\d{10}", re.sub(r"\s+", "", contact))
            if not name or not phones or sum(c.isdigit() for c in contact) != 10 * len(phones):
                raise ValueError(f"Review employee row {len(employees)+1}")
            employees.append(dict(name=" ".join(name.split()), address=" ".join(address.split()), phones=phones))
json.dump(employees, sys.stdout)
