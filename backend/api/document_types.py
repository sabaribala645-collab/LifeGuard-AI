"""English names identify categories in storage. Custom categories remain valid."""
CATEGORIES = {
    "Vehicle insurance": ("motor insurance", "vehicle insurance", "two wheeler insurance", "two-wheeler insurance", "காப்பீடு - வாகனம்"),
    "Health insurance": ("health insurance", "medical insurance", "மருத்துவக் காப்பீடு"),
    "Life insurance": ("life insurance", "ஆயுள் காப்பீடு"),
    "Insurance": ("insurance", "காப்பீடு"),
    "Driving licence": ("driving licence", "driving license", "ஓட்டுநர் உரிமம்"),
    "Visa": ("visa validity", "travel visa", "entry visa", "visa", "விசா"),
    "Passport": ("passport", "கடவுச்சீட்டு"),
    "Vehicle registration": ("registration certificate", "certificate of registration", "vehicle registration"),
    "PUC certificate": ("pollution under control", "puc certificate"),
    "Warranty": ("warranty", "உத்தரவாதம்"),
    "Rental agreement": ("rental agreement", "rental lease", "lease agreement"),
    "Professional certification": ("professional certification", "professional certificate"),
    "Business licence": ("business licence", "business license", "trade licence", "trade license"),
    "Software licence": ("software licence", "software license"),
    "Contract": ("contract", "ஒப்பந்தம்"),
    "Invoice": ("invoice", "விலைப்பட்டியல்"),
}

PORTALS = {
    "Driving licence": ("Sarathi driving licence services", "https://sarathi.parivahan.gov.in/sarathiservice/stateSelection.do"),
    "Vehicle registration": ("Parivahan vehicle services", "https://parivahan.gov.in/"),
    "PUC certificate": ("Parivahan pollution certificate services", "https://puc.parivahan.gov.in/puc/"),
}


def canonical_category(value):
    key = value.strip().casefold()
    for name, alternatives in CATEGORIES.items():
        if key == name.casefold() or key in alternatives:
            return name
    return {"registration": "Vehicle registration", "pollution certificate": "PUC certificate", "puc": "PUC certificate", "rc": "Vehicle registration"}.get(key, value.strip())


def official_portal(value):
    reference = PORTALS.get(canonical_category(value))
    if reference:
        return {"label": reference[0], "url": reference[1], "checked_on": "2026-12-07"}
    return None
