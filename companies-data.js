/* TripBridge company directory — researched candidates + fictional demo mode.
 * Research-listed companies are public-research candidates, not verified partners.
 * Never invent NIB/EORI, certificates, contacts or partnership willingness.
 */
(function (global) {
  const RESEARCH_COMPANIES = [
  {
    "id": 101,
    "name": "MANN+HUMMEL GmbH",
    "city": "Ludwigsburg",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "filtration"
    ],
    "products": [
      "oil_filters",
      "air_filters"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "German filtration group identified in research as a manufacturer of automotive filter systems including oil and air filters.",
    "initials": "MH",
    "website": "https://www.mannhummel.com",
    "languages": [
      "German",
      "English"
    ],
    "markets": [
      "Ludwigsburg"
    ],
    "capabilities": [
      "manufacturing",
      "filtration",
      "export"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.mannhummel.com",
        "status": "research_reported"
      }
    ],
    "lat": 48.897,
    "lng": 9.192,
    "address": "Ludwigsburg, Germany",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Distribution partners in destination markets",
    "valueProp": "German filtration group identified in research as a manufacturer of automotive filter systems including oil and air filters.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 102,
    "name": "MAHLE GmbH",
    "city": "Stuttgart",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "filtration"
    ],
    "products": [
      "oil_filters",
      "air_filters"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "German automotive supplier identified in research for filtration products among a broader powertrain/thermal portfolio.",
    "initials": "MA",
    "website": "https://www.mahle.com",
    "languages": [
      "German",
      "English"
    ],
    "markets": [
      "Stuttgart"
    ],
    "capabilities": [
      "manufacturing",
      "filtration"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.mahle.com",
        "status": "research_reported"
      }
    ],
    "lat": 48.7758,
    "lng": 9.1829,
    "address": "Stuttgart, Germany",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "International distribution and aftermarket partners",
    "valueProp": "German automotive supplier identified in research for filtration products among a broader powertrain/thermal portfolio.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 103,
    "name": "Hengst SE",
    "city": "Münster",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "filtration"
    ],
    "products": [
      "oil_filters",
      "air_filters"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "German filtration specialist identified in research for oil and air filtration products.",
    "initials": "HE",
    "website": "https://www.hengst.com",
    "languages": [
      "German",
      "English"
    ],
    "markets": [
      "Münster"
    ],
    "capabilities": [
      "manufacturing",
      "filtration"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.hengst.com",
        "status": "research_reported"
      }
    ],
    "lat": 51.9607,
    "lng": 7.6261,
    "address": "Münster, Germany",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Distributors and importers",
    "valueProp": "German filtration specialist identified in research for oil and air filtration products.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 104,
    "name": "PT Selamat Sempurna Tbk",
    "city": "Jakarta",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "filtration"
    ],
    "products": [
      "oil_filters",
      "air_filters"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "Indonesian filtration manufacturer (research-listed) associated with filter brands including Sakura Filter.",
    "initials": "SS",
    "website": "https://www.smsm.co.id",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "markets": [
      "Jakarta",
      "Tangerang"
    ],
    "capabilities": [
      "manufacturing",
      "filtration",
      "export"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.smsm.co.id",
        "status": "research_reported"
      }
    ],
    "lat": -6.2,
    "lng": 106.8,
    "address": "Jakarta, Indonesia",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Export partners and foreign principals",
    "valueProp": "Indonesian filtration manufacturer (research-listed) associated with filter brands including Sakura Filter.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 105,
    "name": "PT Duta Nichirindo Pratama",
    "city": "Tangerang",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "filtration"
    ],
    "products": [
      "oil_filters",
      "air_filters"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "Indonesian filter manufacturer identified in research for automotive filtration products.",
    "initials": "DN",
    "website": "https://www.dnpindonesia.com",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "markets": [
      "Tangerang"
    ],
    "capabilities": [
      "manufacturing",
      "filtration"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.dnpindonesia.com",
        "status": "research_reported"
      }
    ],
    "lat": -6.178,
    "lng": 106.63,
    "address": "Tangerang, Indonesia",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Export and distribution partners",
    "valueProp": "Indonesian filter manufacturer identified in research for automotive filtration products.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 106,
    "name": "PT DENSO Indonesia",
    "city": "Jakarta",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "filtration"
    ],
    "products": [
      "oil_filters",
      "air_filters"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "Indonesian DENSO entity identified in research with filtration among broader automotive component activities (Jakarta/Cikarang area).",
    "initials": "DI",
    "website": "https://www.denso.com",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "markets": [
      "Jakarta",
      "Cikarang"
    ],
    "capabilities": [
      "manufacturing",
      "filtration"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.denso.com",
        "status": "research_reported"
      }
    ],
    "lat": -6.3,
    "lng": 107.15,
    "address": "Jakarta, Indonesia",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Supply-chain partners",
    "valueProp": "Indonesian DENSO entity identified in research with filtration among broader automotive component activities (Jakarta/Cikarang area).",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 107,
    "name": "TMD Friction Holdings GmbH",
    "city": "Leverkusen",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "braking"
    ],
    "products": [
      "brake_pads"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "German friction specialist identified in research for brake pads / friction materials (brands such as Textar referenced in research context).",
    "initials": "TM",
    "website": "https://www.tmdfriction.com",
    "languages": [
      "German",
      "English"
    ],
    "markets": [
      "Leverkusen"
    ],
    "capabilities": [
      "manufacturing",
      "braking"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.tmdfriction.com",
        "status": "research_reported"
      }
    ],
    "lat": 51.03,
    "lng": 6.98,
    "address": "Leverkusen, Germany",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Distributors and OE/aftermarket partners",
    "valueProp": "German friction specialist identified in research for brake pads / friction materials (brands such as Textar referenced in research context).",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 108,
    "name": "Otto Zimmermann GmbH",
    "city": "Sinsheim",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "braking"
    ],
    "products": [
      "brake_discs",
      "brake_pads"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "German braking-components manufacturer identified in research for brake discs and related products.",
    "initials": "OZ",
    "website": "https://www.ottozimmermann.de",
    "languages": [
      "German",
      "English"
    ],
    "markets": [
      "Sinsheim"
    ],
    "capabilities": [
      "manufacturing",
      "braking"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.ottozimmermann.de",
        "status": "research_reported"
      }
    ],
    "lat": 49.25,
    "lng": 8.88,
    "address": "Sinsheim, Germany",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "International distributors",
    "valueProp": "German braking-components manufacturer identified in research for brake discs and related products.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 109,
    "name": "PE Automotive GmbH & Co. KG",
    "city": "Wuppertal",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "braking"
    ],
    "products": [
      "brake_pads",
      "brake_discs"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "German automotive parts manufacturer identified in research with braking-related product activity.",
    "initials": "PE",
    "website": "https://www.pe.de",
    "languages": [
      "German",
      "English"
    ],
    "markets": [
      "Wuppertal"
    ],
    "capabilities": [
      "manufacturing",
      "braking"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.pe.de",
        "status": "research_reported"
      }
    ],
    "lat": 51.256,
    "lng": 7.15,
    "address": "Wuppertal, Germany",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Distribution partners",
    "valueProp": "German automotive parts manufacturer identified in research with braking-related product activity.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 110,
    "name": "PT Akebono Brake Astra Indonesia",
    "city": "Jakarta",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "braking"
    ],
    "products": [
      "brake_pads"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "Indonesian brake manufacturer identified in research (Akebono / Astra group context) for brake pads and friction products.",
    "initials": "AK",
    "website": "https://www.akebonoastra.co.id",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "markets": [
      "Jakarta"
    ],
    "capabilities": [
      "manufacturing",
      "braking"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.akebonoastra.co.id",
        "status": "research_reported"
      }
    ],
    "lat": -6.2,
    "lng": 106.85,
    "address": "Jakarta, Indonesia",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Export and commercial partners",
    "valueProp": "Indonesian brake manufacturer identified in research (Akebono / Astra group context) for brake pads and friction products.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 111,
    "name": "PT Chemco Harapan Nusantara",
    "city": "Cikarang",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "braking"
    ],
    "products": [
      "brake_pads",
      "brake_discs"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "Indonesian braking-components manufacturer identified in research (Cikarang/Karawang area).",
    "initials": "CH",
    "website": "https://www.chemco.co.id",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "markets": [
      "Cikarang",
      "Karawang"
    ],
    "capabilities": [
      "manufacturing",
      "braking"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.chemco.co.id",
        "status": "research_reported"
      }
    ],
    "lat": -6.32,
    "lng": 107.15,
    "address": "Cikarang, Indonesia",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Partners for braking components",
    "valueProp": "Indonesian braking-components manufacturer identified in research (Cikarang/Karawang area).",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 112,
    "name": "PT Indoprima Gemilang",
    "city": "Surabaya",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "braking"
    ],
    "products": [
      "brake_pads",
      "brake_discs"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "Indonesian manufacturer identified in research for braking components.",
    "initials": "IG",
    "website": "https://www.indoprimagemilang.com",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "markets": [
      "Surabaya"
    ],
    "capabilities": [
      "manufacturing",
      "braking"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.indoprimagemilang.com",
        "status": "research_reported"
      }
    ],
    "lat": -7.25,
    "lng": 112.75,
    "address": "Surabaya, Indonesia",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Domestic and export partners",
    "valueProp": "Indonesian manufacturer identified in research for braking components.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 113,
    "name": "thyssenkrupp Bilstein GmbH",
    "city": "Ennepetal",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "suspension"
    ],
    "products": [
      "shock_absorbers"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "German suspension manufacturer (BILSTEIN) identified in research for shock absorbers. Distinct legal entity from Ferdinand Bilstein GmbH + Co. KG.",
    "initials": "TB",
    "website": "https://www.bilstein.com",
    "languages": [
      "German",
      "English"
    ],
    "markets": [
      "Ennepetal"
    ],
    "capabilities": [
      "manufacturing",
      "suspension"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Do not confuse with Ferdinand Bilstein GmbH + Co. KG (Bilstein Group / febi distributor)."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.bilstein.com",
        "status": "research_reported"
      }
    ],
    "lat": 51.3,
    "lng": 7.34,
    "address": "Ennepetal, Germany",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Distribution partners",
    "valueProp": "German suspension manufacturer (BILSTEIN) identified in research for shock absorbers. Distinct legal entity from Ferdinand Bilstein GmbH + Co. KG.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 114,
    "name": "ZF Friedrichshafen AG (SACHS)",
    "city": "Friedrichshafen",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "suspension"
    ],
    "products": [
      "shock_absorbers"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "German automotive supplier identified in research for SACHS suspension / shock-absorber products among a broader portfolio.",
    "initials": "ZF",
    "website": "https://www.zf.com",
    "languages": [
      "German",
      "English"
    ],
    "markets": [
      "Friedrichshafen"
    ],
    "capabilities": [
      "manufacturing",
      "suspension"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.zf.com",
        "status": "research_reported"
      }
    ],
    "lat": 47.65,
    "lng": 9.48,
    "address": "Friedrichshafen, Germany",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Aftermarket and OE partners",
    "valueProp": "German automotive supplier identified in research for SACHS suspension / shock-absorber products among a broader portfolio.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 115,
    "name": "KW automotive GmbH",
    "city": "Fichtenberg",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "suspension"
    ],
    "products": [
      "shock_absorbers"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "German suspension specialist identified in research for performance and aftermarket shock absorbers / coilovers.",
    "initials": "KW",
    "website": "https://www.kwautomotive.de",
    "languages": [
      "German",
      "English"
    ],
    "markets": [
      "Fichtenberg"
    ],
    "capabilities": [
      "manufacturing",
      "suspension"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.kwautomotive.de",
        "status": "research_reported"
      }
    ],
    "lat": 49.05,
    "lng": 9.65,
    "address": "Fichtenberg, Germany",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Distributors",
    "valueProp": "German suspension specialist identified in research for performance and aftermarket shock absorbers / coilovers.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 116,
    "name": "PT Kayaba Indonesia",
    "city": "Bekasi",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "suspension"
    ],
    "products": [
      "shock_absorbers"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "Indonesian KYB-related manufacturer identified in research for shock absorbers (KYB/Astra context).",
    "initials": "KY",
    "website": "https://www.kybastra.com",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "markets": [
      "Bekasi"
    ],
    "capabilities": [
      "manufacturing",
      "suspension"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.kybastra.com",
        "status": "research_reported"
      }
    ],
    "lat": -6.24,
    "lng": 107,
    "address": "Bekasi, Indonesia",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Commercial partners",
    "valueProp": "Indonesian KYB-related manufacturer identified in research for shock absorbers (KYB/Astra context).",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 117,
    "name": "PT Showa Indonesia Manufacturing",
    "city": "Cikarang",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "suspension"
    ],
    "products": [
      "shock_absorbers"
    ],
    "productCoverageNote": "Exact shock-absorber SKU coverage should be confirmed with the company.",
    "capabilityStatus": {},
    "desc": "Research-listed Indonesian Showa group manufacturing entity in Cikarang associated with suspension components. Confirm exact shock-absorber product scope before assuming coverage.",
    "initials": "SH",
    "website": "",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "markets": [
      "Cikarang"
    ],
    "capabilities": [
      "manufacturing",
      "suspension"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": null,
        "status": "research_reported"
      }
    ],
    "lat": -6.3,
    "lng": 107.15,
    "address": "Cikarang, Indonesia",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Supply-chain partners",
    "valueProp": "Research-listed Indonesian Showa group manufacturing entity in Cikarang associated with suspension components. Confirm exact shock-absorber product scope before assuming coverage.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 118,
    "name": "PT Dharma Polimetal Tbk",
    "city": "Cikarang",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "suspension"
    ],
    "products": [
      "shock_absorbers"
    ],
    "productCoverageNote": "Suspension and chassis components (HS 8708.80); not a finished shock-absorber assembler",
    "capabilityStatus": {},
    "desc": "Indonesian manufacturer identified in research for suspension/chassis components. Product coverage for complete shock absorbers is not confirmed — treat as category-level suspension/chassis activity only.",
    "initials": "DP",
    "website": "https://www.dharmap.com",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "markets": [
      "Cikarang"
    ],
    "capabilities": [
      "manufacturing",
      "suspension"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Do not label as exact shock-absorber manufacturer without further confirmation."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.dharmap.com",
        "status": "research_reported"
      }
    ],
    "lat": -6.3,
    "lng": 107.15,
    "address": "Cikarang, Indonesia",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Partners for suspension/chassis components",
    "valueProp": "Indonesian manufacturer identified in research for suspension/chassis components. Product coverage for complete shock absorbers is not confirmed — treat as category-level suspension/chassis activity only.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 119,
    "name": "Ferdinand Bilstein GmbH + Co. KG",
    "city": "Ennepetal",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Distribution partner",
    "businessTypes": [
      "distributor",
      "wholesaler"
    ],
    "productCategories": [
      "filtration",
      "braking",
      "suspension"
    ],
    "products": [
      "oil_filters",
      "air_filters",
      "brake_pads",
      "brake_discs",
      "shock_absorbers"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "German aftermarket parts distributor/importer (Bilstein Group / febi etc.) identified in research. Distinct from thyssenkrupp Bilstein GmbH.",
    "initials": "FB",
    "website": "https://www.bilsteingroup.com",
    "logoDomain": "febi.com",
    "languages": [
      "German",
      "English"
    ],
    "markets": [
      "Ennepetal"
    ],
    "capabilities": [
      "distribution",
      "warehouse",
      "import"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Distinct legal entity from thyssenkrupp Bilstein GmbH."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.bilsteingroup.com",
        "status": "research_reported"
      }
    ],
    "lat": 51.3,
    "lng": 7.34,
    "address": "Ennepetal, Germany",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Manufacturers seeking EU aftermarket distribution",
    "valueProp": "German aftermarket parts distributor/importer (Bilstein Group / febi etc.) identified in research. Distinct from thyssenkrupp Bilstein GmbH.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 120,
    "name": "WM SE",
    "city": "Osnabrück",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Distribution partner",
    "businessTypes": [
      "distributor",
      "wholesaler"
    ],
    "productCategories": [
      "filtration",
      "braking",
      "suspension"
    ],
    "products": [
      "oil_filters",
      "air_filters",
      "brake_pads",
      "brake_discs",
      "shock_absorbers"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "German automotive parts distributor/wholesaler identified in research for multi-category aftermarket coverage including filters, braking and suspension lines (confirm exact SKU coverage).",
    "initials": "WM",
    "website": "https://www.wm.de",
    "languages": [
      "German",
      "English"
    ],
    "markets": [
      "Osnabrück"
    ],
    "capabilities": [
      "distribution",
      "warehouse",
      "import"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.wm.de",
        "status": "research_reported"
      }
    ],
    "lat": 52.28,
    "lng": 8.05,
    "address": "Osnabrück, Germany",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Manufacturers for DACH distribution",
    "valueProp": "German automotive parts distributor/wholesaler identified in research for multi-category aftermarket coverage including filters, braking and suspension lines (confirm exact SKU coverage).",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 121,
    "name": "STAHLGRUBER GmbH",
    "city": "Poing",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Distribution partner",
    "businessTypes": [
      "distributor",
      "wholesaler"
    ],
    "productCategories": [
      "filtration",
      "braking",
      "suspension"
    ],
    "products": [
      "oil_filters",
      "air_filters",
      "brake_pads",
      "brake_discs",
      "shock_absorbers"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "German automotive parts distributor identified in research for aftermarket parts distribution across multiple product families.",
    "initials": "SG",
    "website": "https://www.stahlgruber.de",
    "languages": [
      "German",
      "English"
    ],
    "markets": [
      "Poing"
    ],
    "capabilities": [
      "distribution",
      "warehouse",
      "import"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.stahlgruber.de",
        "status": "research_reported"
      }
    ],
    "lat": 48.17,
    "lng": 11.82,
    "address": "Poing, Germany",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Manufacturers seeking German distribution",
    "valueProp": "German automotive parts distributor identified in research for aftermarket parts distribution across multiple product families.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 122,
    "name": "PT Astra Otoparts Tbk",
    "city": "Jakarta",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Distribution partner",
    "businessTypes": [
      "distributor",
      "wholesaler"
    ],
    "productCategories": [
      "filtration",
      "braking",
      "suspension"
    ],
    "products": [
      "oil_filters",
      "air_filters",
      "brake_pads",
      "brake_discs",
      "shock_absorbers"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "Indonesian automotive components group / distribution network identified in research. Exact product-line coverage should be confirmed per category.",
    "initials": "AO",
    "website": "https://www.astra-otoparts.com",
    "logoDomain": "astra-otoparts.com",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "markets": [
      "Jakarta"
    ],
    "capabilities": [
      "distribution",
      "warehouse",
      "import"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.astra-otoparts.com",
        "status": "research_reported"
      }
    ],
    "lat": -6.2,
    "lng": 106.85,
    "address": "Jakarta, Indonesia",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Foreign principals for Indonesian distribution",
    "valueProp": "Indonesian automotive components group / distribution network identified in research. Exact product-line coverage should be confirmed per category.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 123,
    "name": "PT Prapat Tunggal Cipta",
    "city": "Jakarta",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Distribution partner",
    "businessTypes": [
      "distributor"
    ],
    "productCategories": [
      "filtration",
      "braking",
      "suspension"
    ],
    "products": [
      "oil_filters",
      "air_filters",
      "brake_pads",
      "brake_discs"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "Indonesian automotive parts distributor/importer identified in research.",
    "initials": "PT",
    "website": "https://www.ptptc.com",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "markets": [
      "Jakarta"
    ],
    "capabilities": [
      "distribution",
      "import"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.ptptc.com",
        "status": "research_reported"
      }
    ],
    "lat": -6.2,
    "lng": 106.85,
    "address": "Jakarta, Indonesia",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Foreign manufacturers",
    "valueProp": "Indonesian automotive parts distributor/importer identified in research.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  },
  {
    "id": 124,
    "name": "PT Dirgaputra Ekapratama",
    "city": "Jakarta",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Distribution partner",
    "businessTypes": [
      "distributor",
      "wholesaler"
    ],
    "productCategories": [
      "braking",
      "filtration",
      "suspension"
    ],
    "products": [
      "brake_pads",
      "brake_discs",
      "oil_filters",
      "air_filters"
    ],
    "productCoverageNote": "",
    "capabilityStatus": {},
    "desc": "Indonesian automotive parts distributor identified in research, relevant for braking and related aftermarket lines subject to confirmed coverage.",
    "initials": "DE",
    "website": "https://www.dirgaputra.co.id",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "markets": [
      "Jakarta"
    ],
    "capabilities": [
      "distribution",
      "warehouse",
      "import"
    ],
    "fictional": false,
    "directory": "research",
    "evidence": {
      "companyIdentified": true,
      "productActivitySupported": true,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Identified in TripBridge public research. Product activity is research-supported where listed; registration, certificates and authorisations are not independently verified in this POC."
    },
    "sources": [
      {
        "name": "Company website / public research listing",
        "url": "https://www.dirgaputra.co.id",
        "status": "research_reported"
      }
    ],
    "lat": -6.2,
    "lng": 106.82,
    "address": "Jakarta, Indonesia",
    "founded": null,
    "employees": null,
    "readiness": null,
    "lookingFor": "Foreign braking and filtration principals",
    "valueProp": "Indonesian automotive parts distributor identified in research, relevant for braking and related aftermarket lines subject to confirmed coverage.",
    "cepaFocus": "",
    "certs": [],
    "contactPerson": null,
    "warehouse": null,
    "afterSales": null
  }
];
  const DEMO_COMPANIES = [
  {
    "id": 1,
    "name": "PT Jakarta Auto Distribution (FICTIONAL)",
    "city": "Jakarta",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Distribution partner",
    "businessTypes": [
      "distributor"
    ],
    "productCategories": [
      "braking"
    ],
    "products": [
      "brake_pads",
      "brake_discs"
    ],
    "capabilityStatus": {
      "import": "unverified",
      "warehouse": "unverified",
      "after-sales": "unverified"
    },
    "desc": "Fictional Jakarta distributor focused on brake parts, pads and friction components with claimed import capability — Scenario A demo partner.",
    "initials": "JA",
    "founded": 2010,
    "employees": "60–90",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "exportYears": 8,
    "readiness": 74,
    "cepaFocus": "Importer-of-record, API-U and brake-parts standards",
    "lookingFor": "German brake-parts principals seeking Indonesia distribution",
    "valueProp": "Brake aftermarket sales plus warehouse stock and workshop training (demo claims).",
    "problem": "Foreign brake manufacturers need a partner who can import, stock and support technical parts.",
    "audience": "Workshops, fleets, Tier-2 buyers",
    "markets": [
      "Greater Jakarta",
      "West Java"
    ],
    "channels": [
      "Trade shows",
      "AHK referrals",
      "Fleet RFQs"
    ],
    "certs": [
      "ISO 9001 (claimed)",
      "Parts traceability templates"
    ],
    "capacity": "Central warehouse · demo brake-parts stock",
    "response": "2–4 business days",
    "activity": [
      40,
      44,
      48,
      52,
      55,
      58,
      62,
      65,
      68,
      70,
      73,
      77
    ],
    "activityLabel": "Distributor interest index",
    "activityDelta": "+14%",
    "capabilities": [
      "import",
      "warehouse",
      "after-sales",
      "training",
      "braking"
    ],
    "fictional": true,
    "address": "FICTIONAL demo — Kawasan Industri Pulogadung area, East Jakarta",
    "lat": -6.1944,
    "lng": 106.9229,
    "contactPerson": "A. Pratama (demo)",
    "warehouse": "Approx. 2,400 m² bonded-capable warehouse (demo claim)",
    "afterSales": "6 field technicians · warranty desk (demo)",
    "directory": "demo",
    "evidence": {
      "companyIdentified": false,
      "productActivitySupported": false,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Fictional demo profile for POC scenarios only — not a real company."
    },
    "sources": [
      {
        "name": "TripBridge fictional demo directory",
        "url": null,
        "status": "illustrative"
      }
    ]
  },
  {
    "id": 2,
    "name": "Bekasi Mobility Parts Hub (FICTIONAL)",
    "city": "Bekasi",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Distribution partner",
    "businessTypes": [
      "distributor",
      "wholesaler"
    ],
    "productCategories": [
      "braking"
    ],
    "products": [
      "brake_pads"
    ],
    "capabilityStatus": {
      "warehouse": "unverified",
      "distribution": "unverified"
    },
    "desc": "Fictional West Java automotive parts wholesaler focused on braking and sealing components.",
    "initials": "BM",
    "founded": 2013,
    "employees": "40–65",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "exportYears": 6,
    "readiness": 71,
    "cepaFocus": "BTKI classification & import licences for brake/seal parts",
    "lookingFor": "European braking and sealing component brands",
    "valueProp": "Regional wholesale plus light assembly/kitting for aftermarket kits (demo).",
    "problem": "Need reliable EU quality parts with local logistics.",
    "audience": "Authorised workshops and regional dealers",
    "markets": [
      "Bekasi",
      "Karawang",
      "Jakarta"
    ],
    "channels": [
      "Dealer network",
      "Factory visits"
    ],
    "certs": [
      "ISO 9001 (claimed)"
    ],
    "capacity": "Regional DC · kitting line (demo)",
    "response": "2–5 business days",
    "activity": [
      35,
      38,
      42,
      46,
      50,
      53,
      56,
      60,
      63,
      66,
      69,
      72
    ],
    "activityLabel": "Channel fit score",
    "activityDelta": "+12%",
    "capabilities": [
      "warehouse",
      "kitting",
      "distribution",
      "braking"
    ],
    "fictional": true,
    "address": "FICTIONAL demo — MM2100 industrial corridor, Bekasi",
    "lat": -6.275,
    "lng": 107.085,
    "contactPerson": "R. Wijaya (demo)",
    "warehouse": "1,100 m² (demo claim)",
    "afterSales": "Partner workshop network (demo)",
    "directory": "demo",
    "evidence": {
      "companyIdentified": false,
      "productActivitySupported": false,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Fictional demo profile for POC scenarios only — not a real company."
    },
    "sources": [
      {
        "name": "TripBridge fictional demo directory",
        "url": null,
        "status": "illustrative"
      }
    ]
  },
  {
    "id": 3,
    "name": "PT Bandung Precision Components (FICTIONAL)",
    "city": "Bandung",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "metal_stamp"
    ],
    "products": [],
    "capabilityStatus": {
      "manufacturing": "unverified",
      "export": "unverified"
    },
    "desc": "Fictional Bandung Tier-2 manufacturer of precision stamped brackets and metal mounts — Scenario B demo company profile.",
    "initials": "BP",
    "founded": 2009,
    "employees": "120–180",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "exportYears": 10,
    "readiness": 80,
    "cepaFocus": "OEM quality docs & material certificates for EU buyers",
    "lookingFor": "German automotive buyers and Tier-1 sourcing partners",
    "valueProp": "Precision stamped brackets with PPAP-style documentation discipline (demo narrative).",
    "problem": "Need EU buyers who can qualify Indonesian metal-component suppliers.",
    "audience": "German Tier-1 / OEM purchasing",
    "markets": [
      "Bandung",
      "West Java"
    ],
    "channels": [
      "OEM RFQs",
      "AHK",
      "Export missions"
    ],
    "certs": [
      "IATF-related claims (unverified demo)",
      "ISO 9001 (claimed)"
    ],
    "capacity": "Stamping + CNC cells (demo)",
    "response": "3–5 business days",
    "activity": [
      50,
      52,
      55,
      58,
      60,
      63,
      66,
      68,
      71,
      74,
      76,
      80
    ],
    "activityLabel": "OEM enquiry index",
    "activityDelta": "+10%",
    "capabilities": [
      "manufacturing",
      "quality-docs",
      "metal_stamp"
    ],
    "fictional": true,
    "address": "FICTIONAL demo — Bandung industrial park area",
    "lat": -6.9175,
    "lng": 107.6191,
    "contactPerson": "S. Hartono (demo)",
    "warehouse": "Inbound raw + finished goods (demo)",
    "afterSales": "Engineering change support (demo)",
    "directory": "demo",
    "evidence": {
      "companyIdentified": false,
      "productActivitySupported": false,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Fictional demo profile for POC scenarios only — not a real company."
    },
    "sources": [
      {
        "name": "TripBridge fictional demo directory",
        "url": null,
        "status": "illustrative"
      }
    ]
  },
  {
    "id": 4,
    "name": "Surabaya Auto Logistics (FICTIONAL)",
    "city": "Surabaya",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Distribution partner",
    "businessTypes": [
      "distributor"
    ],
    "productCategories": [
      "braking",
      "filtration"
    ],
    "products": [],
    "capabilityStatus": {
      "warehouse": "unverified",
      "logistics": "unverified"
    },
    "desc": "Fictional East Java automotive parts logistics and distribution partner.",
    "initials": "SA",
    "founded": 2011,
    "employees": "55–80",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "exportYears": 7,
    "readiness": 69,
    "cepaFocus": "Inter-island logistics & import clearance partners",
    "lookingFor": "German principals needing East Java coverage",
    "valueProp": "Port-adjacent warehousing and dealer replenishment (demo).",
    "problem": "Coverage beyond Greater Jakarta is thin for many EU brands.",
    "audience": "East Java dealers and fleets",
    "markets": [
      "Surabaya",
      "East Java"
    ],
    "channels": [
      "Dealer network",
      "Port logistics"
    ],
    "certs": [
      "ISO 9001 (claimed)"
    ],
    "capacity": "Port-adjacent DC (demo)",
    "response": "Same week",
    "activity": [
      30,
      34,
      38,
      40,
      44,
      48,
      51,
      55,
      58,
      61,
      64,
      68
    ],
    "activityLabel": "Coverage score",
    "activityDelta": "+11%",
    "capabilities": [
      "warehouse",
      "logistics",
      "distribution"
    ],
    "fictional": true,
    "address": "FICTIONAL demo — Rungkut industrial area, Surabaya",
    "lat": -7.325,
    "lng": 112.768,
    "contactPerson": "D. Setiawan (demo)",
    "warehouse": "1,800 m² (demo claim)",
    "afterSales": "Remote support + local contractors (demo)",
    "directory": "demo",
    "evidence": {
      "companyIdentified": false,
      "productActivitySupported": false,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Fictional demo profile for POC scenarios only — not a real company."
    },
    "sources": [
      {
        "name": "TripBridge fictional demo directory",
        "url": null,
        "status": "illustrative"
      }
    ]
  },
  {
    "id": 5,
    "name": "Berlin BrakeTech GmbH (FICTIONAL)",
    "city": "Berlin",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Technology supplier",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "braking"
    ],
    "products": [
      "brake_pads",
      "brake_discs"
    ],
    "capabilityStatus": {
      "manufacturing": "unverified",
      "export": "unverified"
    },
    "desc": "Fictional Berlin manufacturer of brake pads and friction components seeking an Indonesian distributor — Scenario A demo company.",
    "initials": "BB",
    "founded": 1998,
    "employees": "90–130",
    "languages": [
      "German",
      "English"
    ],
    "exportYears": 20,
    "readiness": 88,
    "cepaFocus": "HS classification, origin evidence & importer duties for brake parts",
    "lookingFor": "Indonesian distributors with import, warehouse and after-sales capacity for braking components",
    "valueProp": "Brake pads / friction kits with OEM and aftermarket programmes (demo).",
    "problem": "Need a qualified Indonesian distributor before committing to travel and exclusivity talks.",
    "audience": "OEM Tier suppliers and aftermarket chains",
    "markets": [
      "EU",
      "Turkey",
      "Exploring Indonesia"
    ],
    "channels": [
      "Automechanika",
      "Distributor search",
      "EKONID"
    ],
    "certs": [
      "IATF-related claims (demo)",
      "ISO 9001",
      "UN R90 applicability TBD"
    ],
    "capacity": "Series production · friction lab (demo)",
    "response": "1–2 business days",
    "activity": [
      60,
      62,
      65,
      68,
      70,
      72,
      74,
      76,
      78,
      80,
      82,
      85
    ],
    "activityLabel": "Export pipeline score",
    "activityDelta": "+9%",
    "capabilities": [
      "manufacturing",
      "training",
      "spare-parts",
      "braking"
    ],
    "fictional": true,
    "address": "FICTIONAL demo — Berlin industrial district",
    "lat": 52.52,
    "lng": 13.405,
    "contactPerson": "Export desk (demo)",
    "warehouse": "EU DC (demo)",
    "afterSales": "Remote engineering support (demo)",
    "directory": "demo",
    "evidence": {
      "companyIdentified": false,
      "productActivitySupported": false,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Fictional demo profile for POC scenarios only — not a real company."
    },
    "sources": [
      {
        "name": "TripBridge fictional demo directory",
        "url": null,
        "status": "illustrative"
      }
    ]
  },
  {
    "id": 6,
    "name": "Rhine Automotive Buyer GmbH (FICTIONAL)",
    "city": "Stuttgart",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Buyer",
    "businessTypes": [
      "distributor"
    ],
    "productCategories": [
      "metal_stamp"
    ],
    "products": [],
    "capabilityStatus": {
      "import": "unverified"
    },
    "desc": "Fictional German Tier-1 purchasing office sourcing stamped metal brackets and mounts from qualified ASEAN suppliers — Scenario B demo partner.",
    "initials": "RB",
    "founded": 2004,
    "employees": "70–110",
    "languages": [
      "German",
      "English"
    ],
    "exportYears": 15,
    "readiness": 84,
    "cepaFocus": "Supplier qualification, EORI/importer roles & quality docs",
    "lookingFor": "Indonesian precision metal-component manufacturers for sampling and series supply",
    "valueProp": "Structured supplier qualification with sample / prototype gates (demo).",
    "problem": "Need reliable Indonesian metal suppliers who can meet EU documentation expectations.",
    "audience": "Approved-supplier list for chassis / mounting parts",
    "markets": [
      "DACH",
      "Central Europe"
    ],
    "channels": [
      "Supplier days",
      "AHK Indonesia",
      "RFQs"
    ],
    "certs": [
      "ISO 9001 required of suppliers",
      "IATF preferred (demo)"
    ],
    "capacity": "Incoming inspection · prototype lab (demo)",
    "response": "2–3 business days",
    "activity": [
      48,
      50,
      53,
      55,
      58,
      61,
      64,
      67,
      70,
      73,
      75,
      79
    ],
    "activityLabel": "Sourcing fit index",
    "activityDelta": "+13%",
    "capabilities": [
      "procurement",
      "quality-docs",
      "buyer"
    ],
    "fictional": true,
    "address": "FICTIONAL demo — Stuttgart purchasing campus",
    "lat": 48.7758,
    "lng": 9.1829,
    "contactPerson": "Purchasing lead (demo)",
    "warehouse": "Incoming goods (demo)",
    "afterSales": "Supplier quality engineering (demo)",
    "directory": "demo",
    "evidence": {
      "companyIdentified": false,
      "productActivitySupported": false,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Fictional demo profile for POC scenarios only — not a real company."
    },
    "sources": [
      {
        "name": "TripBridge fictional demo directory",
        "url": null,
        "status": "illustrative"
      }
    ]
  },
  {
    "id": 7,
    "name": "Jakarta OEM Interface Trading (FICTIONAL)",
    "city": "Jakarta",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Commercial agent",
    "businessTypes": [
      "distributor"
    ],
    "productCategories": [
      "braking"
    ],
    "products": [],
    "capabilityStatus": {},
    "desc": "Fictional commercial agent introducing European automotive suppliers to Indonesian OEM purchasing teams.",
    "initials": "JO",
    "founded": 2015,
    "employees": "12–20",
    "languages": [
      "Bahasa Indonesia",
      "English",
      "German"
    ],
    "exportYears": 4,
    "readiness": 66,
    "cepaFocus": "Who acts as importer of record",
    "lookingFor": "German principals needing OEM introductions without full distribution yet",
    "valueProp": "Purchasing introductions and meeting facilitation (demo).",
    "problem": "Early-stage market entry often needs introductions before appointing a full distributor.",
    "audience": "OEM purchasing and Tier-1 Sourcing",
    "markets": [
      "Greater Jakarta"
    ],
    "channels": [
      "Network introductions",
      "AHK events"
    ],
    "certs": [
      "Agency templates (demo)"
    ],
    "capacity": "Project-based representation (demo)",
    "response": "1–3 business days",
    "activity": [
      28,
      31,
      35,
      40,
      38,
      44,
      47,
      50,
      53,
      56,
      59,
      63
    ],
    "activityLabel": "Intro pipeline",
    "activityDelta": "+8%",
    "capabilities": [
      "agency",
      "oem-intros"
    ],
    "fictional": true,
    "address": "FICTIONAL demo — SCBD area meeting rooms, Jakarta",
    "lat": -6.227,
    "lng": 106.809,
    "contactPerson": "L. Gunawan (demo)",
    "warehouse": "N/A — agent model",
    "afterSales": "Coordinates principals engineers (demo)",
    "directory": "demo",
    "evidence": {
      "companyIdentified": false,
      "productActivitySupported": false,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Fictional demo profile for POC scenarios only — not a real company."
    },
    "sources": [
      {
        "name": "TripBridge fictional demo directory",
        "url": null,
        "status": "illustrative"
      }
    ]
  },
  {
    "id": 8,
    "name": "West Java Auto Service Network (FICTIONAL)",
    "city": "Bekasi",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Service partner",
    "businessTypes": [
      "distributor"
    ],
    "productCategories": [
      "braking"
    ],
    "products": [],
    "capabilityStatus": {
      "after-sales": "unverified"
    },
    "desc": "Fictional after-sales and training network for automotive components across West Java.",
    "initials": "WS",
    "founded": 2012,
    "employees": "35–50",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "exportYears": 5,
    "readiness": 72,
    "cepaFocus": "Service SLAs & spare-parts logistics",
    "lookingFor": "German brands needing technical service coverage beside a distributor",
    "valueProp": "Field service, training and warranty triage (demo).",
    "problem": "Sales-only distributors struggle without technicians.",
    "audience": "Distributors and workshops",
    "markets": [
      "Bekasi",
      "Karawang",
      "Jakarta"
    ],
    "channels": [
      "Service contracts",
      "Distributor partnerships"
    ],
    "certs": [
      "Training records (demo)"
    ],
    "capacity": "Mobile tech teams (demo)",
    "response": "Same week",
    "activity": [
      33,
      36,
      40,
      43,
      47,
      50,
      54,
      57,
      60,
      64,
      67,
      70
    ],
    "activityLabel": "Service coverage",
    "activityDelta": "+15%",
    "capabilities": [
      "after-sales",
      "training",
      "warranty"
    ],
    "fictional": true,
    "address": "FICTIONAL demo — Bekasi service depot",
    "lat": -6.238,
    "lng": 106.99,
    "contactPerson": "Service lead (demo)",
    "warehouse": "Spare van stock (demo)",
    "afterSales": "Core capability (demo)",
    "directory": "demo",
    "evidence": {
      "companyIdentified": false,
      "productActivitySupported": false,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Fictional demo profile for POC scenarios only — not a real company."
    },
    "sources": [
      {
        "name": "TripBridge fictional demo directory",
        "url": null,
        "status": "illustrative"
      }
    ]
  },
  {
    "id": 9,
    "name": "Hamburg Parts Distribution GmbH (FICTIONAL)",
    "city": "Hamburg",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Distribution partner",
    "businessTypes": [
      "distributor"
    ],
    "productCategories": [
      "filtration",
      "braking"
    ],
    "products": [
      "oil_filters",
      "brake_pads"
    ],
    "capabilityStatus": {
      "import": "unverified",
      "warehouse": "unverified",
      "distribution": "unverified"
    },
    "desc": "Fictional German aftermarket distributor for filtration and braking components — demo partner for Indonesian manufacturers seeking EU distribution.",
    "initials": "HP",
    "founded": 2001,
    "employees": "45–70",
    "languages": [
      "German",
      "English"
    ],
    "exportYears": 12,
    "readiness": 78,
    "cepaFocus": "EORI, EU importer roles & aftermarket channel docs",
    "lookingFor": "Indonesian filtration and braking manufacturers ready for EU aftermarket trials",
    "valueProp": "DACH aftermarket wholesale with workshop kits (demo).",
    "problem": "ASEAN manufacturers need a EU stockist before hiring a full sales force.",
    "audience": "Independent workshops and regional wholesalers",
    "markets": [
      "Hamburg",
      "Northern Germany",
      "DACH"
    ],
    "channels": [
      "Automechanika",
      "Wholesaler networks"
    ],
    "certs": [
      "ISO 9001 (claimed)"
    ],
    "capacity": "Northern DE DC (demo)",
    "response": "2–4 business days",
    "activity": [
      42,
      45,
      48,
      52,
      55,
      58,
      61,
      64,
      67,
      70,
      73,
      76
    ],
    "activityLabel": "Channel interest",
    "activityDelta": "+10%",
    "capabilities": [
      "distribution",
      "warehouse",
      "filtration",
      "braking"
    ],
    "fictional": true,
    "address": "FICTIONAL demo — Hamburg logistics park",
    "lat": 53.5511,
    "lng": 9.9937,
    "contactPerson": "Import desk (demo)",
    "warehouse": "1,500 m² (demo claim)",
    "afterSales": "Returns desk + tech hotline (demo)",
    "directory": "demo",
    "evidence": {
      "companyIdentified": false,
      "productActivitySupported": false,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Fictional demo profile for POC scenarios only — not a real company."
    },
    "sources": [
      {
        "name": "TripBridge fictional demo directory",
        "url": null,
        "status": "illustrative"
      }
    ]
  },
  {
    "id": 10,
    "name": "Munich FilterWorks GmbH (FICTIONAL)",
    "city": "Munich",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "filtration"
    ],
    "products": [
      "oil_filters",
      "air_filters"
    ],
    "capabilityStatus": {
      "manufacturing": "unverified",
      "export": "unverified"
    },
    "desc": "Fictional Bavarian manufacturer of oil and cabin filters — demo manufacturer profile for Indonesian importers seeking German principals.",
    "initials": "MF",
    "founded": 1995,
    "employees": "110–160",
    "languages": [
      "German",
      "English"
    ],
    "exportYears": 18,
    "readiness": 86,
    "cepaFocus": "Origin evidence & EU export docs for filter media",
    "lookingFor": "Indonesian distributors/importers for filtration lines",
    "valueProp": "Oil / air filter programmes with OE and IAM packaging (demo).",
    "problem": "Need qualified ASEAN importers before exclusivity talks.",
    "audience": "ASEAN aftermarket importers",
    "markets": [
      "EU",
      "ASEAN exploration"
    ],
    "channels": [
      "Trade fairs",
      "Distributor RFQs"
    ],
    "certs": [
      "ISO 9001",
      "IATF-related claims (demo)"
    ],
    "capacity": "Filter media lines (demo)",
    "response": "1–3 business days",
    "activity": [
      55,
      58,
      60,
      63,
      66,
      69,
      72,
      74,
      77,
      80,
      82,
      85
    ],
    "activityLabel": "Export readiness",
    "activityDelta": "+8%",
    "capabilities": [
      "manufacturing",
      "filtration",
      "export"
    ],
    "fictional": true,
    "address": "FICTIONAL demo — Munich industrial south",
    "lat": 48.1351,
    "lng": 11.582,
    "contactPerson": "Export manager (demo)",
    "warehouse": "EU finished-goods (demo)",
    "afterSales": "Remote tech packs (demo)",
    "directory": "demo",
    "evidence": {
      "companyIdentified": false,
      "productActivitySupported": false,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Fictional demo profile for POC scenarios only — not a real company."
    },
    "sources": [
      {
        "name": "TripBridge fictional demo directory",
        "url": null,
        "status": "illustrative"
      }
    ]
  },
  {
    "id": 11,
    "name": "Karawang Suspension Components (FICTIONAL)",
    "city": "Karawang",
    "country": "Indonesia",
    "sector": "Automotive",
    "type": "Manufacturing partner",
    "businessTypes": [
      "manufacturer"
    ],
    "productCategories": [
      "suspension"
    ],
    "products": [
      "shock_absorbers",
      "control_arms"
    ],
    "capabilityStatus": {
      "manufacturing": "unverified",
      "export": "unverified"
    },
    "desc": "Fictional West Java manufacturer of shock absorbers and suspension links for aftermarket and Tier-2 programmes.",
    "initials": "KS",
    "founded": 2008,
    "employees": "80–120",
    "languages": [
      "Bahasa Indonesia",
      "English"
    ],
    "exportYears": 9,
    "readiness": 76,
    "cepaFocus": "Export docs and suspension performance evidence for EU buyers",
    "lookingFor": "German wholesalers and distributors sourcing ASEAN suspension parts",
    "valueProp": "Shock absorbers and control arms with application catalogues (demo).",
    "problem": "European wholesalers need documented suspension suppliers before bulk trials.",
    "audience": "EU aftermarket wholesalers",
    "markets": [
      "Karawang",
      "West Java",
      "ASEAN"
    ],
    "channels": [
      "Export missions",
      "AHK",
      "Distributor RFQs"
    ],
    "certs": [
      "ISO 9001 (claimed)"
    ],
    "capacity": "Damper line · QC bench (demo)",
    "response": "2–4 business days",
    "activity": [
      36,
      40,
      44,
      48,
      52,
      55,
      58,
      62,
      65,
      68,
      72,
      75
    ],
    "activityLabel": "Supplier readiness",
    "activityDelta": "+12%",
    "capabilities": [
      "manufacturing",
      "suspension",
      "export"
    ],
    "fictional": true,
    "address": "FICTIONAL demo — Karawang industrial estate",
    "lat": -6.308,
    "lng": 107.305,
    "contactPerson": "Export desk (demo)",
    "warehouse": "Finished-goods bay (demo)",
    "afterSales": "Technical catalogue support (demo)",
    "directory": "demo",
    "evidence": {
      "companyIdentified": false,
      "productActivitySupported": false,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Fictional demo profile for POC scenarios only — not a real company."
    },
    "sources": [
      {
        "name": "TripBridge fictional demo directory",
        "url": null,
        "status": "illustrative"
      }
    ]
  },
  {
    "id": 12,
    "name": "Stuttgart Oil Filter Trade GmbH (FICTIONAL)",
    "city": "Stuttgart",
    "country": "Germany",
    "sector": "Automotive",
    "type": "Distribution partner",
    "businessTypes": [
      "distributor"
    ],
    "productCategories": [
      "filtration"
    ],
    "products": [
      "oil_filters",
      "fuel_filters"
    ],
    "capabilityStatus": {
      "import": "unverified",
      "warehouse": "unverified",
      "distribution": "unverified"
    },
    "desc": "Fictional Stuttgart distributor specializing in oil and fuel filters for IAM workshops across Baden-Württemberg.",
    "initials": "SO",
    "founded": 2003,
    "employees": "35–55",
    "languages": [
      "German",
      "English"
    ],
    "exportYears": 11,
    "readiness": 80,
    "cepaFocus": "EORI and filter-line quality documentation",
    "lookingFor": "Indonesian filter manufacturers ready for DACH distribution trials",
    "valueProp": "Oil filter programmes with regional workshop coverage (demo).",
    "problem": "ASEAN filter makers need a focused DACH stockist.",
    "audience": "Independent workshops",
    "markets": [
      "Stuttgart",
      "Baden-Württemberg",
      "DACH"
    ],
    "channels": [
      "Workshop networks",
      "Trade fairs"
    ],
    "certs": [
      "ISO 9001 (claimed)"
    ],
    "capacity": "Regional filter DC (demo)",
    "response": "2–3 business days",
    "activity": [
      45,
      48,
      52,
      55,
      58,
      61,
      64,
      67,
      70,
      73,
      76,
      79
    ],
    "activityLabel": "Channel fit",
    "activityDelta": "+11%",
    "capabilities": [
      "distribution",
      "warehouse",
      "filtration"
    ],
    "fictional": true,
    "address": "FICTIONAL demo — Stuttgart logistics park",
    "lat": 48.778,
    "lng": 9.18,
    "contactPerson": "Purchasing (demo)",
    "warehouse": "900 m² (demo claim)",
    "afterSales": "Returns desk (demo)",
    "directory": "demo",
    "evidence": {
      "companyIdentified": false,
      "productActivitySupported": false,
      "businessRegistrationChecked": false,
      "certificatesChecked": false,
      "importExportAuthChecked": false,
      "notes": "Fictional demo profile for POC scenarios only — not a real company."
    },
    "sources": [
      {
        "name": "TripBridge fictional demo directory",
        "url": null,
        "status": "illustrative"
      }
    ]
  }
];

  function normalizeId(id) {
    if (id == null || id === '') return null;
    const n = Number(id);
    return Number.isFinite(n) && String(n) === String(id).trim() ? n : id;
  }

  /** Website host → better icon host when the public site has no usable favicon. */
  const LOGO_DOMAIN_ALIASES = {
    'astraotoparts.com': 'astra-otoparts.com',
    'bilsteurope.com': 'febi.com',
    'parts.bilsteurope.com': 'febi.com',
    'kybastra.com': 'kyb.com',
    'akebonoastra.co.id': 'akebono-brake.com'
  };

  /** Bundled brand marks (avoids Clearbit / Google purple-globe failures). */
  const LOCAL_LOGO_DOMAINS = {
    'astra-otoparts.com': 'assets/company-logos/astra-otoparts.com.png',
    'febi.com': 'assets/company-logos/febi.com.png',
    'zf.com': 'assets/company-logos/zf.com.png',
    'mannhummel.com': 'assets/company-logos/mannhummel.com.png',
    'wm.de': 'assets/company-logos/wm.de.png',
    'bilstein.com': 'assets/company-logos/bilstein.com.png',
    'smsm.co.id': 'assets/company-logos/smsm.co.id.png',
    'hengst.com': 'assets/company-logos/hengst.com.png',
    'stahlgruber.de': 'assets/company-logos/stahlgruber.de.png',
    'tmdfriction.com': 'assets/company-logos/tmdfriction.com.png'
  };

  function companyDomain(company) {
    const override = company && (company.logoDomain || company.logo_domain);
    if (override) return String(override).replace(/^www\./i, '').trim();
    const raw = (company && (company.website || (company.sources && company.sources[0] && company.sources[0].url))) || '';
    if (!raw) return '';
    try {
      const host = new URL(raw).hostname.replace(/^www\./i, '');
      return LOGO_DOMAIN_ALIASES[host] || host;
    } catch (e) {
      return '';
    }
  }

  function escapeAttr(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function logoCandidates(domain, company) {
    const list = [];
    const custom = company && (company.logo || company.logoUrl || company.logo_url);
    if (custom) list.push(String(custom));
    const aliased = LOGO_DOMAIN_ALIASES[domain] || domain;
    if (LOCAL_LOGO_DOMAINS[aliased]) list.push(LOCAL_LOGO_DOMAINS[aliased]);
    if (LOCAL_LOGO_DOMAINS[domain]) list.push(LOCAL_LOGO_DOMAINS[domain]);
    if (aliased) {
      list.push(`https://icons.duckduckgo.com/ip3/${encodeURIComponent(aliased)}.ico`);
      list.push(`https://icon.horse/icon/${encodeURIComponent(aliased)}`);
    }
    // de-dupe while preserving order
    const seen = new Set();
    return list.filter(u => {
      if (!u || seen.has(u)) return false;
      seen.add(u);
      return true;
    });
  }

  /** Logo tile HTML: real domain logo when possible, initials fallback. */
  function companyLogoHtml(company, opts) {
    const o = opts || {};
    const cls = o.className || 'company-logo';
    const initials = String((company && company.initials) || '—').slice(0, 3);
    const domain = companyDomain(company);
    const fictional = !!(company && (company.fictional || company.directory === 'demo'));
    if (fictional) {
      return `<div class="${cls}" aria-hidden="true">${escapeAttr(initials)}</div>`;
    }
    const sources = logoCandidates(domain, company);
    if (!sources.length) {
      return `<div class="${cls}" aria-hidden="true">${escapeAttr(initials)}</div>`;
    }
    const chain = escapeAttr(sources.join('|'));
    const darkLogo = /astra-otoparts\.com/i.test(domain) || /astra-otoparts\.com/i.test(sources[0] || '');
    const wideLogo = darkLogo;
    const extra = `${darkLogo ? ' logo-on-dark' : ''}${wideLogo ? ' logo-wide' : ''}`;
    return `<div class="${cls} has-img${extra}" aria-hidden="true" data-initials="${escapeAttr(initials)}">
      <img src="${escapeAttr(sources[0])}" alt="" loading="lazy" decoding="async" data-logo-chain="${chain}" data-step="0" data-initials="${escapeAttr(initials)}" onerror="window.__tbLogoFallback&&window.__tbLogoFallback(this)">
    </div>`;
  }

  global.__tbLogoFallback = function (img) {
    if (!img) return;
    const chain = String(img.dataset.logoChain || '').split('|').filter(Boolean);
    let step = Number(img.dataset.step || 0) + 1;
    while (step < chain.length) {
      const next = chain[step];
      img.dataset.step = String(step);
      if (next && next !== img.getAttribute('src')) {
        img.src = next;
        return;
      }
      step += 1;
    }
    const initials = img.dataset.initials || '—';
    const wrap = img.parentElement;
    if (wrap) {
      wrap.classList.remove('has-img');
      wrap.textContent = initials;
    }
  };

  function findCompany(id, pool) {
    const nid = normalizeId(id);
    const list = pool || getActiveCompanies();
    return list.find(c => c.id === nid || c.id === id || String(c.id) === String(id)) || null;
  }

  function getActiveCompanies(mode) {
    const m = mode || (global.state && global.state.partnerDirectoryMode) || 'research';
    if (m === 'demo') return DEMO_COMPANIES.slice();
    if (m === 'all') return RESEARCH_COMPANIES.concat(DEMO_COMPANIES);
    return RESEARCH_COMPANIES.slice();
  }

  function setDirectoryMode(mode) {
    if (!global.state) global.state = {};
    global.state.partnerDirectoryMode = mode === 'demo' ? 'demo' : 'research';
    global.companies = getActiveCompanies(global.state.partnerDirectoryMode);
    return global.companies;
  }

  global.TBCompanies = {
    RESEARCH_COMPANIES,
    DEMO_COMPANIES,
    getActiveCompanies,
    setDirectoryMode,
    findCompany,
    normalizeId,
    companyDomain,
    companyLogoHtml,
    DEFAULT_MODE: 'research'
  };
  global.companyLogoHtml = companyLogoHtml;
  global.companyDomain = companyDomain;

  // Default Partner Discovery pool = researched directory
  global.companies = getActiveCompanies('research');
})(typeof window !== 'undefined' ? window : globalThis);
