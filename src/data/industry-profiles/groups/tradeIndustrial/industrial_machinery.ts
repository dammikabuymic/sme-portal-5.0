import { IndustryProfile } from "../../types";

export const industrial_machineryProfile: IndustryProfile = {
  id: "industrial_machinery",
  group: "TRADE & INDUSTRIAL",
  groupName: {
    en: "Trade & Industrial",
    si: "වෙළඳ සහ කාර්මික",
    ta: "வர்த்தகம் & தொழில்துறை"
  },
  name: {
    en: "Industrial Machinery & Equipment Manufacturing",
    si: "කාර්මික යන්ත්‍රෝපකරණ සහ උපකරණ නිෂ්පාදනය",
    ta: "தொழில்துறை இயந்திரங்கள் மற்றும் உபகரண உற்பத்தி"
  },
  description: {
    en: "General-purpose & special-purpose industrial machinery, fabricated metal products & precision dies, and standalone engineering & CAD design consultancy.",
    si: "සාමාන්‍ය හා විශේෂිත කාර්මික යන්ත්‍රෝපකරණ, ලෝහ නිමැවුම් හා නිරවද්‍ය අච්චු, සහ ඉංජිනේරු හා CAD සැලසුම් උපදේශන සේවා.",
    ta: "பொது மற்றும் சிறப்பு பயன்பாட்டுத் தொழில்துறை இயந்திரங்கள், உலோக கட்டமைப்புகள் & துல்லிய அச்சுகள், மற்றும் பொறியியல் & CAD வடிவமைப்பு ஆலோசனை."
  },
  iconName: "Factory",
  defaultUnit: "units",
  workflowType: "quote",
  pricingModel: "Technical Specification RFQ, Custom Fabrication & Unit Matrix",
  inventoryModel: "Serial-Tracked Machinery Stock, Fabrication Job Orders & Bill of Materials",
  shippingOrBookingWorkflow: "Heavy Freight Crane / Low-Bed Logistics & On-Site Commissioning",
  attributes: [
    {
      key: "machinery_sector",
      label: {
        en: "Machinery & Engineering Sector",
        si: "යන්ත්‍රෝපකරණ සහ ඉංජිනේරු අංශය",
        ta: "இயந்திரங்கள் & பொறியியல் பிரிவு"
      },
      type: "select",
      options: [
        "General-Purpose Machinery",
        "Special-Purpose Machinery",
        "Fabricated Metal Products",
        "Engineering & Technical Design"
      ]
    },
    {
      key: "power_capacity",
      label: {
        en: "Power / Load Capacity",
        si: "බලය / ක්‍රියාකාරී ධාරිතාව",
        ta: "திறன் / சுமை அளவு"
      },
      type: "text",
      placeholder: "e.g. 7.5 kW (10 HP) / 2,000 kg SWL / 250 kg/hr"
    },
    {
      key: "drive_voltage",
      label: {
        en: "Power Supply / Drive System",
        si: "විදුලි සැපයුම / ධාවන පද්ධතිය",
        ta: "மின்சாரம் / இயக்க முறைமை"
      },
      type: "select",
      options: [
        "3-Phase 400V / 50Hz Industrial",
        "Single-Phase 230V",
        "Hydraulic / Pneumatic Drive",
        "Manual / Engineering Deliverable"
      ]
    },
    {
      key: "material_grade",
      label: {
        en: "Structural Material / Alloy",
        si: "ලෝහ සහ ද්‍රව්‍ය ප්‍රමිතිය",
        ta: "உலோகம் / பொருள் தரம்"
      },
      type: "select",
      options: [
        "SS304 / SS316 Food-Grade Stainless",
        "Structural Mild Steel (Q345B)",
        "Hardened Tool Steel (D2 / H13)",
        "Cast Iron & Forged Alloy"
      ]
    },
    {
      key: "compliance_cert",
      label: {
        en: "Engineering & Safety Standard",
        si: "ඉංජිනේරු සහ ආරක්ෂණ ප්‍රමිතිය",
        ta: "பொறியியல் & பாதுகாப்பு தரம்"
      },
      type: "select",
      options: [
        "ISO 9001:2015 / CE Certified",
        "Food-Grade GMP / HACCP",
        "ASME / BS Structural Code",
        "ISO 128 / ASME Y14.5 CAD Standard"
      ]
    },
    {
      key: "lead_time",
      label: {
        en: "Fabrication / Delivery Lead Time",
        si: "නිෂ්පාදන සහ බෙදාහැරීමේ කාලය",
        ta: "உற்பத்தி & விநியோக கால அளவு"
      },
      type: "text",
      placeholder: "e.g. Ready Stock / 14–21 Working Days Custom Build"
    }
  ],
  heroBadge: {
    en: "ISO Certified Industrial Machinery, Metal Fabrication & CAD Engineering",
    si: "ISO සහතිකලත් කාර්මික යන්ත්‍රෝපකරණ, ලෝහ නිමැවුම් සහ CAD ඉංජිනේරු විසඳුම්",
    ta: "ISO சான்றளிக்கப்பட்ட தொழில்துறை இயந்திரங்கள், உலோக தயாரிப்பு & CAD பொறியியல்"
  },
  heroSlogan: {
    en: "Precision Hoists, Agro-Food Processing Lines, CNC Tooling & Turnkey CAD Engineering",
    si: "කාර්මික දොඹකර, කෘෂි-ආහාර සැකසුම් යන්ත්‍ර, CNC අච්චු සහ ඉංජිනේරු සැලසුම්",
    ta: "தொழில்துறை தூக்கிகள், உணவு பதப்படுத்தும் இயந்திரங்கள், CNC அச்சுகள் & CAD வடிவமைப்பு"
  },
  heroSubtext: {
    en: "Engineered for Sri Lankan factories, logistics hubs, agro-processors, and industrial plants with ISO-grade metallurgy, factory commissioning, and dedicated engineering design.",
    si: "ශ්‍රී ලාංකේය කර්මාන්තශාලා, ගබඩා සහ කෘෂි සැකසුම් ආයතන සඳහා ISO ප්‍රමිතියෙන් යුත් යන්ත්‍රෝපකරණ, නිරවද්‍ය ලෝහ කොටස් සහ ඉංජිනේරු උපදේශන සේවා.",
    ta: "இலங்கை தொழிற்சாலைகள், கிடங்குகள் மற்றும் விவசாய பதப்படுத்தும் நிறுவனங்களுக்கான ISO தரத்திலான இயந்திரங்கள் மற்றும் பொறியியல் தீர்வுகள்."
  },
  sampleCategories: [
    {
      id: "cat-general-machinery",
      name: {
        en: "General-Purpose Machinery",
        si: "සාමාන්‍ය කාර්මික යන්ත්‍රෝපකරණ",
        ta: "பொது பயன்பாட்டு இயந்திரங்கள்"
      },
      description: {
        en: "Lifting & handling equipment (logistics), industrial pumps, air compressors, and general production tools.",
        si: "භාණ්ඩ එසවීමේ සහ ප්‍රවාහන උපකරණ, කාර්මික පොම්ප, වායු සම්පීඩක සහ සාමාන්‍ය නිෂ්පාදන මෙවලම්.",
        ta: "பளு தூக்கும் & கையாளும் கருவிகள், தொழில்துறை பம்புகள், காற்று அமுக்கிகள் மற்றும் பொது உற்பத்தி கருவிகள்."
      },
      image: "https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "cat-special-machinery",
      name: {
        en: "Special-Purpose Machinery",
        si: "විශේෂිත කාර්මික යන්ත්‍රෝපකරණ",
        ta: "சிறப்பு பயன்பாட்டு இயந்திரங்கள்"
      },
      description: {
        en: "Agricultural machinery, food & beverage processing machines, and heavy construction equipment.",
        si: "කෘෂිකාර්මික යන්ත්‍රෝපකරණ, ආහාර හා පාන සැකසුම් යන්ත්‍ර සහ ඉදිකිරීම් උපකරණ.",
        ta: "விவசாய இயந்திரங்கள், உணவு & பான பதப்படுத்தும் இயந்திரங்கள் மற்றும் கட்டுமான உபகரணங்கள்."
      },
      image: "https://images.unsplash.com/photo-1565043666747-69f6646db940?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "cat-fabricated-metal",
      name: {
        en: "Fabricated Metal Products",
        si: "ලෝහ නිමැවුම් සහ නිරවද්‍ය කොටස්",
        ta: "உலோக கட்டமைப்பு & துல்லிய தயாரிப்புகள்"
      },
      description: {
        en: "Structural metal fabrication, custom tooling, stamping dies, and CNC precision machining.",
        si: "ව්‍යුහාත්මක ලෝහ නිමැවුම්, අභිරුචි කාර්මික මෙවලම්, අච්චු සහ CNC නිරවද්‍ය යන්ත්‍ර කොටස්.",
        ta: "கட்டமைப்பு உலோக வேலைப்பாடு, தனிப்பயன் கருவிகள், அச்சுகள் மற்றும் CNC துல்லிய இயந்திர பாகங்கள்."
      },
      image: "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "cat-engineering-design",
      name: {
        en: "Engineering & Technical Design",
        si: "ඉංජිනේරු සහ තාක්ෂණික සැලසුම්",
        ta: "பொறியியல் மற்றும் தொழில்நுட்ப வடிவமைப்பு"
      },
      description: {
        en: "Industrial design, 3D CAD modeling, and standalone engineering consultancy billed separately from manufacturing.",
        si: "කාර්මික සැලසුම්කරණය, CAD ත්‍රිමාණ ආකෘති නිර්මාණය සහ නිෂ්පාදනයෙන් වෙන්ව බිල්පත් කරන ඉංජිනේරු උපදේශන.",
        ta: "தொழில்துறை வடிவமைப்பு, 3D CAD மாதிரியாக்கம் மற்றும் உற்பத்தியிலிருந்து தனித்து வழங்கப்படும் பொறியியல் ஆலோசனை."
      },
      image: "https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=800&q=80"
    }
  ],
  sampleProducts: [
    {
      name: {
        en: "2-Ton Industrial Electric Chain Hoist & Motorized Trolley",
        si: "ටොන් 2 කාර්මික විදුලි දම්වැල් දොඹකරය සහ ට්‍රොලිය",
        ta: "2-டன் தொழில்துறை மின்சார சங்கிலி தூக்கி & டிராலி"
      },
      description: {
        en: "Heavy-duty dual-speed lifting hoist with forged G80 alloy chain, electromagnetic fail-safe brake, and motorized I-beam trolley for logistics and factory bays.",
        si: "ගබඩා සහ කර්මාන්තශාලා භාණ්ඩ එසවීම සඳහා අධි බලැති මෝටරයක්, ආරක්ෂිත තිරිංග පද්ධතියක් සහිත ටොන් 2 විදුලි දොඹකරය.",
        ta: "கிடங்கு மற்றும் தொழிற்சாலைகளில் கனரக பொருட்களை பாதுகாப்பாக தூக்க உதவும் வெப்ப பாதுகாப்பு கொண்ட 2-டன் மின்சார தூக்கி."
      },
      price: 285000,
      discountPrice: 268000,
      stock: 12,
      categoryIdx: 0,
      image: "https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=800&q=80",
      attributes: "Sector: General-Purpose Machinery | Capacity: 2,000 kg SWL | Lift Height: 6m / 12m | Supply: 3-Phase 400V / 50Hz | Cert: ISO 9001:2015 / CE",
      badges: "Industrial Lifting",
      weight: 68,
      variants: [
        {
          sku: "IND-HST-2T6M",
          name: "2-Ton SWL / 6m Lift Height",
          price: 268000,
          stock: 7,
          specifications: {
            "Equipment Sector": "General-Purpose Machinery",
            "Safe Working Load": "2,000 kg (2 Ton)",
            "Lift Height": "6 Meters G80 Alloy Chain",
            "Power Supply": "3-Phase 400V / 50Hz"
          }
        },
        {
          sku: "IND-HST-3T12M",
          name: "3-Ton SWL / 12m Lift Height",
          price: 365000,
          stock: 5,
          specifications: {
            "Equipment Sector": "General-Purpose Machinery",
            "Safe Working Load": "3,000 kg (3 Ton)",
            "Lift Height": "12 Meters G80 Alloy Chain",
            "Power Supply": "3-Phase 400V / 50Hz"
          }
        }
      ]
    },
    {
      name: {
        en: "SS304 Commercial Rotary Spice & Grain Pulverizer Mill",
        si: "SS304 කාර්මික කුළුබඩු සහ ධාන්‍ය ඇඹරුම් යන්ත්‍රය",
        ta: "SS304 வணிக ரீதியான மசாலா & தானிய அரைக்கும் இயந்திரம்"
      },
      description: {
        en: "Food-grade stainless steel micro-pulverizer engineered for continuous high-output grinding of Ceylon spices, rice flour, herbs, and agro-commodities.",
        si: "කහ, මිරිස්, කුරුඳු සහ ධාන්‍ය වර්ග අඛණ්ඩව ඇඹරීම සඳහා ආහාර ප්‍රමිතියෙන් යුත් SS304 වානේ කාර්මික ඇඹරුම් යන්ත්‍රය.",
        ta: "மஞ்சள், மிளகாய், இலவங்கப்பட்டை மற்றும் தானியங்களை தொடர்ந்து அரைக்க வடிவமைக்கப்பட்ட உணவுத் தர SS304 அரைக்கும் இயந்திரம்."
      },
      price: 445000,
      discountPrice: 420000,
      stock: 8,
      categoryIdx: 1,
      image: "https://images.unsplash.com/photo-1565043666747-69f6646db940?auto=format&fit=crop&w=800&q=80",
      attributes: "Sector: Special-Purpose Machinery | Output: 180–350 kg/hr | Motor: 7.5 HP / 15 HP 3-Phase | Material: SS304 Food-Grade | Cert: GMP / HACCP",
      badges: "Food-Grade Processing",
      weight: 145,
      variants: [
        {
          sku: "IND-MIL-75HP",
          name: "7.5 HP Standard SS304 Mill (180 kg/hr)",
          price: 420000,
          stock: 5,
          specifications: {
            "Equipment Sector": "Special-Purpose Machinery",
            "Motor Rating": "5.5 kW (7.5 HP) Copper Winding",
            "Throughput": "180 kg/hr",
            "Contact Alloy": "SS304 Food-Grade Stainless"
          }
        },
        {
          sku: "IND-MIL-15HP",
          name: "15 HP Cyclone Dust-Free Mill (350 kg/hr)",
          price: 685000,
          stock: 3,
          specifications: {
            "Equipment Sector": "Special-Purpose Machinery",
            "Motor Rating": "11 kW (15 HP) Heavy Industrial",
            "Throughput": "350 kg/hr with Cyclone Collector",
            "Contact Alloy": "SS316L Food-Grade Stainless"
          }
        }
      ]
    },
    {
      name: {
        en: "Custom CNC Precision Die Set & Structural Steel Truss Kit",
        si: "අභිරුචි CNC නිරවද්‍ය අච්චු සහ ව්‍යුහාත්මක වානේ රාමු කට්ටලය",
        ta: "தனிப்பயன் CNC துல்லிய அச்சு & எஃகு கட்டமைப்பு தொகுப்பு"
      },
      description: {
        en: "5-axis CNC machined D2 hardened tool steel stamping dies and hot-dip galvanized structural Q345B steel trusses fabricated to strict engineering tolerances.",
        si: "තාක්ෂණික සැලසුම් වලට අනුව CNC යන්ත්‍ර මඟින් නිමවන D2 වානේ අච්චු සහ කර්මාන්තශාලා ව්‍යුහාත්මක වානේ කොටස්.",
        ta: "பொறியியல் வரைபடங்களுக்கு ஏற்ப 5-axis CNC மூலம் தயாரிக்கப்படும் D2 எஃகு அச்சுகள் மற்றும் கால்வனைஸ் கட்டமைப்பு எஃகு பாகங்கள்."
      },
      price: 195000,
      discountPrice: 182000,
      stock: 15,
      categoryIdx: 2,
      image: "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=800&q=80",
      attributes: "Sector: Fabricated Metal Products | Tolerance: ±0.02mm CNC | Material: D2 Tool Steel / Q345B | Standard: ASME / BS Structural",
      badges: "CNC Precision",
      weight: 85,
      variants: [
        {
          sku: "IND-FAB-DIE1",
          name: "Custom D2 Steel Progressive Stamping Die",
          price: 182000,
          stock: 8,
          specifications: {
            "Equipment Sector": "Precision Tooling & Dies",
            "Material": "Hardened D2 Tool Steel (60 HRC)",
            "Machining Tolerance": "±0.02 mm"
          }
        },
        {
          sku: "IND-FAB-TRS6",
          name: "6m Structural Steel Factory Truss Module",
          price: 295000,
          stock: 7,
          specifications: {
            "Equipment Sector": "Structural Metal Products",
            "Material": "High-Tensile Q345B Galvanized Steel",
            "Span Length": "6,000 mm Modular Bay"
          }
        }
      ]
    },
    {
      name: {
        en: "Industrial Plant 3D CAD Modeling & Mechanical Consultancy",
        si: "කාර්මික යන්ත්‍රාගාර 3D CAD සැලසුම් සහ ඉංජිනේරු උපදේශන සේවාව",
        ta: "தொழிற்சாலை 3D CAD வடிவமைப்பு & பொறியியல் ஆலோசனை"
      },
      description: {
        en: "Standalone engineering and technical design package billed separately from manufacturing: SolidWorks 3D assemblies, FEA stress reports, P&ID layouts, and BOM.",
        si: "නිෂ්පාදනයෙන් වෙන්ව බිල්පත් කරනු ලබන 3D CAD ආකෘති, ආතති විශ්ලේෂණ (FEA) සහ සම්පූර්ණ ඉංජිනේරු ඇස්තමේන්තු සේවාව.",
        ta: "உற்பத்தியிலிருந்து தனித்து வழங்கப்படும் SolidWorks 3D CAD மாதிரிகள், FEA அழுத்த ஆய்வு மற்றும் உற்பத்தி BOM பொறியியல் சேவை."
      },
      price: 125000,
      discountPrice: 115000,
      stock: 50,
      categoryIdx: 3,
      image: "https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=800&q=80",
      attributes: "Sector: Engineering & Technical Design | Deliverables: STEP / DWG + FEA + BOM | Standard: ISO 128 / ASME Y14.5 | Billing: Standalone Design Fee",
      badges: "CAD Engineering",
      weight: 0.5,
      variants: [
        {
          sku: "IND-CAD-ASM1",
          name: "Single Machine 3D CAD Assembly & Shop Drawings",
          price: 115000,
          stock: 30,
          specifications: {
            "Equipment Sector": "Engineering & Technical Design",
            "Deliverables": "STEP, IGES, DWG Blueprints & BOM",
            "Turnaround": "7 Working Days"
          }
        },
        {
          sku: "IND-CAD-PLN1",
          name: "Full Production Line Layout, P&ID & FEA Simulation",
          price: 265000,
          stock: 20,
          specifications: {
            "Equipment Sector": "Engineering & Technical Design",
            "Deliverables": "3D Plant Walkthrough, FEA Stress & P&ID",
            "Turnaround": "14 Working Days"
          }
        }
      ]
    }
  ],
  sampleCoupons: [
    {
      code: "INDMFG5",
      discountType: "percentage",
      discountValue: 5,
      minOrderValue: 50000,
      description: "5% industrial trade privilege on machinery, CNC fabrication & CAD engineering"
    }
  ]
};
