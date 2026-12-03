import { IndustryProfile } from "../../types";

export const professional_servicesProfile: IndustryProfile = {
  "id": "professional_services",
  "group": "PROFESSIONAL & LOCAL SERVICES",
  "groupName": {
    "en": "Professional & Local Services",
    "si": "වෘත්තීය සහ දේශීය සේවා",
    "ta": "தொழில்முறை & உள்ளூர் சேவைகள்"
  },
  "name": {
    "en": "Professional Services",
    "si": "වෘත්තීය සහ උපදේශන සේවා (Professional Services)",
    "ta": "தொழில்முறை ஆலோசனைகள்"
  },
  "description": {
    "en": "Company incorporation, corporate tax audit, RAMIS tax return filing, trademark registration and legal consulting.",
    "si": "සමාගම් ලියාපදිංචිය, බදු ගොනු කිරීම්, වෙළඳ ලකුණු සහ නීති උපදේශන සේවා.",
    "ta": "நிறுவன பதிவு, வரி தாக்கல், வர்த்தக முத்திரை மற்றும் சட்ட ஆலோசனைகள்."
  },
  "iconName": "Briefcase",
  "defaultUnit": "packages",
  "workflowType": "quote",
  "pricingModel": "Fixed Package Fee & Milestones Retainer",
  "inventoryModel": "Senior Consultant Advisory Slot Calendar",
  "shippingOrBookingWorkflow": "Client Portal Document Vault & Official ROC Submission",
  "attributes": [
    {
      "key": "package",
      "label": {
        "en": "Service Package Scope",
        "si": "සේවා පැකේජය",
        "ta": "சேவை தொகுப்பு"
      },
      "type": "select",
      "options": [
        "Private Limited Company Setup (Standard)",
        "Fast-Track Setup with Corporate Tax Number",
        "Annual Statutory Audit & RAMIS Return",
        "Trademark Registration (Single Class)",
        "Full IP Protection (3 Classes)"
      ]
    },
    {
      "key": "duration",
      "label": {
        "en": "Turnaround Timeline",
        "si": "ගතවන කාලය",
        "ta": "கால அளவு"
      },
      "type": "text",
      "placeholder": "e.g. 3-5 Working Days for ROC Approval"
    },
    {
      "key": "deliverables",
      "label": {
        "en": "Deliverables Included",
        "si": "ලබාදෙන ලියකියවිලි",
        "ta": "வழங்கப்படும் ஆவணங்கள்"
      },
      "type": "text",
      "placeholder": "e.g. Form 1, Form 18, Form 19, Articles of Association, Seal"
    },
    {
      "key": "quotation",
      "label": {
        "en": "Invoicing & Engagement Mode",
        "si": "මිල ගණන් ලබාදීම",
        "ta": "விலைப்புள்ளி"
      },
      "type": "select",
      "options": [
        "Fixed Fee Instant Engagement",
        "Custom Corporate Advisory Quote"
      ]
    }
  ],
  "heroBadge": {
    "en": "Chartered Corporate Secretarial & Legal Tax Advisors",
    "si": "වරලත් ලේකම්වරුන් සහ නීතිඥයින්ගේ සහතික ලත් ව්‍යාපාරික සේවා",
    "ta": "பட்டய கணக்காளர்கள் மற்றும் சட்ட ஆலோசகர்களின் நம்பகமான சேவை"
  },
  "heroSlogan": {
    "en": "Company Incorporation, Annual Corporate Tax Audits & Trademark Registration",
    "si": "සමාගම් ලියාපදිංචිය, වාර්ෂික බදු විගණන සහ වෙළඳ ලකුණු ආරක්ෂණය",
    "ta": "நிறுவன பதிவு, வருடாந்திர வரி தணிக்கை மற்றும் வர்த்தக முத்திரை"
  },
  "heroSubtext": {
    "en": "Seamless compliance with the Registrar of Companies (ROC) and Inland Revenue Department (IRD) handled by licensed professionals.",
    "si": "නීත්‍යානුකූලව සහ නිවැරදිව ඔබේ ව්‍යාපාරික අවශ්‍යතා ඉටුකර දෙනු ලැබේ.",
    "ta": "அரசாங்க விதிமுறைகளுக்கு உட்பட்டு உங்கள் நிறுவன பணிகளை செய்து தருகிறோம்."
  },
  "sampleCategories": [
    {
      "id": "cat-company-formation",
      "name": {
        "en": "Company Incorporation & ROC Filing",
        "si": "සමාගම් ලියාපදිංචිය",
        "ta": "நிறுவன பதிவு"
      },
      "description": {
        "en": "End-to-end Private Limited company incorporation under Companies Act No. 7 of 2007.",
        "si": "නව සමාගම් නිල වශයෙන් ලියාපදිංචි කිරීමේ සේවා.",
        "ta": "இலங்கையில் புதிய தனியார் நிறுவனங்களை பதிவு செய்தல்."
      },
      "image": "https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-tax-auditing",
      "name": {
        "en": "Corporate Tax Audit & RAMIS Filing",
        "si": "බදු ගොනු කිරීම සහ විගණන",
        "ta": "வரி தணிக்கை"
      },
      "description": {
        "en": "Financial statements auditing, IRD compliance and RAMIS tax return submissions.",
        "si": "දේශීය ආදායම් දෙපාර්තමේන්තුවේ බදු ගොනු සකස් කිරීම.",
        "ta": "வருமான வரி துறைக்கான முறையான கணக்கு தணிக்கை."
      },
      "image": "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-trademark-ip",
      "name": {
        "en": "Trademarks & IP Protection",
        "si": "වෙළඳ ලකුණු ලියාපදිංචිය",
        "ta": "வர்த்தக முத்திரை பதிவு"
      },
      "description": {
        "en": "Brand protection and National Intellectual Property Office (NIPO) registration.",
        "si": "සන්නාම නාමය සහ ලාංඡනය සුරක්ෂිත කිරීමේ සේවාව.",
        "ta": "உங்கள் வர்த்தக பிராண்டை சட்டரீதியாக பாதுகாத்தல்."
      },
      "image": "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Private Limited Company Incorporation Complete Package",
        "si": "සමාගම් ලියාපදිංචි කිරීමේ සම්පූර්ණ පැකේජය",
        "ta": "தனியார் நிறுவன பதிவு முழுமையான தொகுப்பு"
      },
      "description": {
        "en": "Complete legal process: Name approval, Form 1, Form 18, Form 19, Articles of Association, digital certified copies, and rubber stamp.",
        "si": "සමාගමක් ආරම්භ කිරීමට අවශ්‍ය සියලුම ලියකියවිලි සහිත සම්පූර්ණ සේවාව.",
        "ta": "பெயர் அனுமதி முதல் சான்றிதழ்கள் வரை அனைத்தும் அடங்கிய பதிவு சேவை."
      },
      "price": 45000,
      "discountPrice": 38000,
      "stock": 50,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80",
      "attributes": "Deliverables: ROC Incorporation Cert, Articles, Forms 1/18/19 | Turnaround: 3-5 Working Days | Gov Fees: Included",
      "badges": "All-Inclusive",
      "weight": 0.5,
      "variants": [
        {
          "sku": "PRO-INC-STD",
          "name": "Standard Setup (5 Days)",
          "price": 38000,
          "stock": 30
        },
        {
          "sku": "PRO-INC-FST",
          "name": "Fast-Track 3-Day with Tax Number (TIN)",
          "price": 52000,
          "stock": 20
        }
      ]
    },
    {
      "name": {
        "en": "Annual Corporate Tax Audit & RAMIS Return Filing",
        "si": "වාර්ෂික බදු විගණනය සහ RAMIS ගොනු කිරීම",
        "ta": "வருடாந்திர வரி தணிக்கை மற்றும் தாக்கல்"
      },
      "description": {
        "en": "Preparation of audited balance sheet and income statement by Chartered Accountants with online RAMIS submission.",
        "si": "වරලත් ගණකාධිකාරීවරුන් විසින් විගණනය කළ වාර්ෂික බදු වාර්තා සකස් කිරීම.",
        "ta": "பட்டய கணக்காளர்களால் தயாரிக்கப்படும் தணிக்கை அறிக்கை."
      },
      "price": 55000,
      "discountPrice": 45000,
      "stock": 30,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80",
      "attributes": "Scope: Financial Statements Audit & Tax Return | Entity: Private Limited SME | Portal: IRD RAMIS E-Filing",
      "badges": "Chartered Verified",
      "weight": 0.2,
      "variants": [
        {
          "sku": "PRO-TAX-SME",
          "name": "Micro/Small Enterprise (< LKR 25M)",
          "price": 45000,
          "stock": 20
        },
        {
          "sku": "PRO-TAX-MED",
          "name": "Medium SME (> LKR 25M)",
          "price": 85000,
          "stock": 10
        }
      ]
    },
    {
      "name": {
        "en": "Comprehensive Trademark Search & National Registration",
        "si": "වෙළඳ ලකුණු නීතිමය ලියාපදිංචිය",
        "ta": "வர்த்தக முத்திரை தேடல் மற்றும் பதிவு"
      },
      "description": {
        "en": "NIPO trademark class search, drafting of description, application filing, and representation until gazette publication.",
        "si": "ඔබේ ව්‍යාපාරික නාමය සහ ලාංඡනය ජාතික වශයෙන් ආරක්ෂා කරගැනීම.",
        "ta": "உங்கள் நிறுவன லோகோ மற்றும் பெயரை பாதுகாக்கும் சட்ட சேவை."
      },
      "price": 28000,
      "discountPrice": 24000,
      "stock": 40,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80",
      "attributes": "Protection: 10-Year National Registration | Scope: Single Nice Classification | Agency: NIPO Sri Lanka",
      "badges": "Brand Protected",
      "weight": 0.1,
      "variants": [
        {
          "sku": "PRO-TM-1CLS",
          "name": "Single Nice Class Filing",
          "price": 24000,
          "stock": 25
        },
        {
          "sku": "PRO-TM-3CLS",
          "name": "Multi-Class (3 Classes Protection)",
          "price": 54000,
          "stock": 15
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "STARTUP5000",
      "discountType": "fixed",
      "discountValue": 5000,
      "minOrderValue": 35000,
      "description": "LKR 5,000 off new company incorporation packages"
    }
  ]
};
