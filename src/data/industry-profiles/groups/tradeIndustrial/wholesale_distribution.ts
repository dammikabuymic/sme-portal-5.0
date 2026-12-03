import { IndustryProfile } from "../../types";

export const wholesale_distributionProfile: IndustryProfile = {
  "id": "wholesale_distribution",
  "group": "TRADE & INDUSTRIAL",
  "groupName": {
    "en": "Trade & Industrial",
    "si": "වෙළඳ සහ කාර්මික",
    "ta": "வர்த்தகம் & தொழில்துறை"
  },
  "name": {
    "en": "Wholesale & Distribution",
    "si": "තොග වෙළඳාම සහ බෙදාහැරීම (Wholesale & Distribution)",
    "ta": "மொத்த விற்பனை மற்றும் விநியோகம்"
  },
  "description": {
    "en": "B2B master cartons, bulk spice bales, 5-ply shipping boxes, industrial stretch film and commercial supplies.",
    "si": "තොග ඇසුරුම්, කාටන් පෙට්ටි, ඇසුරුම් ප්ලාස්ටික් සහ වාණිජ සැපයුම්.",
    "ta": "மொத்த பெட்டிகள், பார்சல் பாக்ஸ்கள் மற்றும் வணிக பொருட்கள்."
  },
  "iconName": "Wrench",
  "defaultUnit": "cartons",
  "workflowType": "b2b_wholesale",
  "pricingModel": "Volume Tier Pricing (MOQ 10 / 50 / 100 Cartons) & RFQ Quotation",
  "inventoryModel": "Palletized Warehouse Location & Container Dispatch",
  "shippingOrBookingWorkflow": "Pallet Truck Lorry Logistics",
  "attributes": [
    {
      "key": "moq",
      "label": {
        "en": "Minimum Order Quantity",
        "si": "අවම තොග ප්‍රමාණය",
        "ta": "குறைந்தபட்ச அளவு"
      },
      "type": "text",
      "placeholder": "e.g. MOQ 10 Master Cartons"
    },
    {
      "key": "bulk_pricing",
      "label": {
        "en": "Bulk Discount Tier Matrix",
        "si": "තොග වට්ටම් මිල ක්‍රමය",
        "ta": "மொத்த விலை விபரம்"
      },
      "type": "text",
      "placeholder": "e.g. 10-49 Cartons: LKR 14,500 | 50+ Cartons: LKR 12,800"
    },
    {
      "key": "customer_pricing",
      "label": {
        "en": "Customer Tier",
        "si": "ගනුදෙනුකාර ශ්‍රේණිය",
        "ta": "வாடிக்கையாளர் வகை"
      },
      "type": "select",
      "options": [
        "Registered Wholesaler",
        "Export Partner",
        "Supermarket Distributor"
      ]
    },
    {
      "key": "quotation",
      "label": {
        "en": "Quotation Mode",
        "si": "මිල ගණන් ලබාදීම",
        "ta": "விலைப்புள்ளி முறை"
      },
      "type": "select",
      "options": [
        "Instant Checkout for Verified Wholesalers",
        "Request Official Pro-Forma Invoice (RFQ)"
      ]
    }
  ],
  "heroBadge": {
    "en": "B2B Trade Supply Chain & Volume Discount Matrix",
    "si": "තොග සැපයුම්කරුවන් සහ අපනයනකරුවන් සඳහා වන වාණිජ සේවාව",
    "ta": "மொத்த விநியோகஸ்தர்களுக்கான சிறப்பு விலை மற்றும் சேவை"
  },
  "heroSlogan": {
    "en": "Export Master Bales, Corrugated Packaging Bundles & Commercial Trade Goods",
    "si": "තොග පෙට්ටි, ඇසුරුම් ද්‍රව්‍ය සහ අපනයන භාණ්ඩ",
    "ta": "மொத்த பார்சல் பெட்டிகள் மற்றும் பேக்கிங் பொருட்கள்"
  },
  "heroSubtext": {
    "en": "Direct factory pricing with tax invoicing, palletized dispatch, and flexible net-30 terms for verified commercial accounts.",
    "si": "සෘජු කර්මාන්තශාලා තොග මිල ගණන් සහ ප්‍රවාහන පහසුකම්.",
    "ta": "தொழிற்சாலை விலையில் மொத்த கொள்முதல் மற்றும் விநியோகம்."
  },
  "sampleCategories": [
    {
      "id": "cat-bulk-agricultural",
      "name": {
        "en": "Bulk Agricultural & Spice Bales",
        "si": "කෘෂිකාර්මික තොග බේල්",
        "ta": "மொத்த மசாலா மூட்டைகள்"
      },
      "description": {
        "en": "25kg export-graded master bales of cinnamon and black pepper.",
        "si": "අපනයනය සඳහා සකසන ලද කිලෝ 25 කුළුබඩු තොග.",
        "ta": "ஏற்றுமதிக்கான 25 கிலோ மசாலா மூட்டைகள்."
      },
      "image": "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-packaging-cartons",
      "name": {
        "en": "Corrugated Shipping Cartons",
        "si": "කාටන් පෙට්ටි තොග",
        "ta": "பார்சல் அட்டைப்பெட்டிகள்"
      },
      "description": {
        "en": "Heavy-duty 5-ply corrugated export cartons in bundles of 50 and 100.",
        "si": "අපනයන ඇසුරුම් සඳහා ඝනකම කාටන් පෙට්ටි.",
        "ta": "வலுவான பார்சல் செய்ய உதவும் அட்டைப்பெட்டிகள்."
      },
      "image": "https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-stretch-film",
      "name": {
        "en": "Stretch Films & Bulk Hygiene",
        "si": "ඇසුරුම් ප්ලාස්ටික් සහ සනීපාරක්ෂක",
        "ta": "பேக்கிங் பிலிம் மற்றும் பொருட்கள்"
      },
      "description": {
        "en": "Pallet shrink wrap rolls and 20L commercial multi-surface sanitizers.",
        "si": "පැලට් ඇසුරුම් කරන ප්ලාස්ටික් රෝල් සහ විෂබීජ නාශක.",
        "ta": "தொழில்துறை பேக்கிங் ரோல்கள் மற்றும் கிருமிநாசினிகள்."
      },
      "image": "https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Export Grade Ceylon Cinnamon Quills (25kg Master Bale)",
        "si": "කුරුඳු අපනයන තොග බේල් (කිලෝ 25)",
        "ta": "ஏற்றுமதி கறுவா மூட்டை (25kg)"
      },
      "description": {
        "en": "HACCP & GMP certified export-ready master bale sealed in gunny wrap with inner food-grade moisture barrier.",
        "si": "අපනයන තත්ත්වයේ කුරුඳු කිලෝ 25 තොග බේලය.",
        "ta": "ஏற்றுமதி தரம் வாய்ந்த 25 கிலோ கறுவா மூட்டை."
      },
      "price": 105000,
      "discountPrice": 98000,
      "stock": 20,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80",
      "attributes": "Grade: C5 Special / Alba Mix | Weight: 25kg Net | MOQ: 1 Bale | Packing: Hessian Bale with Poly Liner",
      "badges": "B2B Export",
      "weight": 25.5,
      "variants": [
        {
          "sku": "WS-CIN-10KG",
          "name": "10kg Commercial Carton",
          "price": 42000,
          "stock": 10,
          "specifications": {
            "Packaging": "10kg Food-Grade Inner Carton",
            "Grade": "C5 Special / Alba Mix",
            "MOQ": "1 Carton",
            "Moisture Content": "< 12%",
            "Certification": "HACCP & GMP Certified"
          }
        },
        {
          "sku": "WS-CIN-25KG",
          "name": "25kg Export Master Bale",
          "price": 98000,
          "stock": 10,
          "specifications": {
            "Packaging": "25kg Hessian Export Bale with Poly Liner",
            "Grade": "Export Grade Alba",
            "MOQ": "1 Master Bale",
            "Moisture Content": "< 11.5%",
            "Certification": "ISO 22000 & Export Board Inspected"
          }
        }
      ]
    },
    {
      "name": {
        "en": "Heavy-Duty 5-Ply Corrugated Shipping Cartons (Bundle of 100)",
        "si": "කාටන් පෙට්ටි 100 මිටිය (5-Ply)",
        "ta": "5 அடுக்கு அட்டைப்பெட்டிகள் (100 மூட்டை)"
      },
      "description": {
        "en": "High crush-resistance 200lb test cardboard boxes suited for international courier transit.",
        "si": "ජාත්‍යන්තර ප්‍රවාහනයට ඔරොත්තු දෙන ඝනකම පෙට්ටි 100ක මිටියක්.",
        "ta": "சர்வதேச பார்சல்களுக்கு ஏற்ற வலுவான 100 அட்டைப்பெட்டிகள்."
      },
      "price": 15500,
      "discountPrice": 14500,
      "stock": 50,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80",
      "attributes": "Ply: 5-Ply Heavy Board | Dimensions: 12 x 12 x 12 inches | Bundle: 100 Flat Pack Cartons",
      "badges": "High Stacking",
      "weight": 18,
      "variants": [
        {
          "sku": "WS-BOX-MED",
          "name": "Bundle of 50 Cartons",
          "price": 7800,
          "stock": 25,
          "specifications": {
            "Dimensions": "10 x 10 x 10 inches (Inner)",
            "Board Grade": "5-Ply Double Wall (200lb Test)",
            "Bundle Pack": "50 Flat Folded Cartons",
            "Max Stacking Load": "35 kg"
          }
        },
        {
          "sku": "WS-BOX-LRG",
          "name": "Bundle of 100 Cartons",
          "price": 14500,
          "stock": 25,
          "specifications": {
            "Dimensions": "12 x 12 x 12 inches (Inner)",
            "Board Grade": "5-Ply Double Wall (275lb Heavy Test)",
            "Bundle Pack": "100 Flat Folded Cartons",
            "Max Stacking Load": "50 kg"
          }
        }
      ]
    },
    {
      "name": {
        "en": "Industrial Clear Stretch Wrap Cling Film (Box of 4 Rolls)",
        "si": "ස්ට්‍රෙච් රැප් රෝල් 4 පෙට්ටිය",
        "ta": "ஸ்ட்ரெச் ராப் பிலிம் (4 ரோல்கள்)"
      },
      "description": {
        "en": "500mm width, 23 micron thickness high-cling pallet wrap for securing warehouse loads.",
        "si": "පැලට් බඩු ආරක්ෂිතව බැඳ තැබීමට යොදාගන්නා ප්ලාස්ටික් රෝල් 4ක්.",
        "ta": "பொருட்களை பத்திரமாக கட்ட உதவும் 4 ஸ்ட்ரெச் ரோல்கள்."
      },
      "price": 9800,
      "discountPrice": 9200,
      "stock": 35,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=800&q=80",
      "attributes": "Width: 500mm | Thickness: 23 Micron | Roll Length: 300m | Pack: 4 Rolls Box",
      "badges": "Pallet Secure",
      "weight": 10.5,
      "variants": [
        {
          "sku": "WS-FLM-23M",
          "name": "4 Rolls (23 Micron Standard)",
          "price": 9200,
          "stock": 20
        },
        {
          "sku": "WS-FLM-30M",
          "name": "4 Rolls (30 Micron Heavy Duty)",
          "price": 11800,
          "stock": 15
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "B2BBULK",
      "discountType": "fixed",
      "discountValue": 5000,
      "minOrderValue": 50000,
      "description": "LKR 5,000 off commercial bulk wholesale orders"
    }
  ]
};
