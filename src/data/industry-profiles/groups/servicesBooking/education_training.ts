import { IndustryProfile } from "../../types";

export const education_trainingProfile: IndustryProfile = {
  "id": "education_training",
  "group": "PROFESSIONAL & LOCAL SERVICES",
  "groupName": {
    "en": "Professional & Local Services",
    "si": "වෘත්තීය සහ දේශීය සේවා",
    "ta": "தொழில்முறை & உள்ளூர் சேவைகள்"
  },
  "name": {
    "en": "Education & Training",
    "si": "අධ්‍යාපනය සහ පුහුණුව (Education & Training)",
    "ta": "கல்வி மற்றும் பயிற்சி"
  },
  "description": {
    "en": "Full-stack software bootcamps, live IELTS preparation cohorts, corporate business masterclasses and vocational training.",
    "si": "මෘදුකාංග පාඨමාලා, IELTS විභාග සූදානම් පන්ති, ව්‍යාපාරික පුහුණු සහ සහතිකපත්.",
    "ta": "கணினி மென்பொருள் பயிற்சி, IELTS வகுப்புகள் மற்றும் சான்றிதழ் படிப்புகள்."
  },
  "iconName": "Briefcase",
  "defaultUnit": "seats",
  "workflowType": "subscription",
  "pricingModel": "Cohort Enrollment Fee & Flexible Installment Plans",
  "inventoryModel": "Cohort Batch Seat Capacity Tracking",
  "shippingOrBookingWorkflow": "Digital LMS Access & LMS Student Portal Onboarding",
  "attributes": [
    {
      "key": "course",
      "label": {
        "en": "Program Title / Curriculum",
        "si": "පාඨමාලා නාමය",
        "ta": "பாடநெறி தலைப்பு"
      },
      "type": "text",
      "placeholder": "e.g. Full-Stack Web Development Bootcamp"
    },
    {
      "key": "batch",
      "label": {
        "en": "Intake Cohort / Schedule",
        "si": "කණ්ඩායම (Batch)",
        "ta": "பயிற்சி தொகுதி"
      },
      "type": "select",
      "options": [
        "Weekend Cohort (Sat & Sun 9am - 1pm)",
        "Weekday Evening Batch (Tue & Thu 6pm - 9pm)",
        "Self-Paced Flexible Access"
      ]
    },
    {
      "key": "duration",
      "label": {
        "en": "Program Duration",
        "si": "කාලසීමාව",
        "ta": "கால அளவு"
      },
      "type": "select",
      "options": [
        "12 Weeks Intensive",
        "8 Weeks Accelerated",
        "4 Weeks Fast-Track Sprint",
        "6 Months Professional Diploma"
      ]
    },
    {
      "key": "enrollment",
      "label": {
        "en": "Seat Capacity & Enrollment Mode",
        "si": "ආසන ගණන",
        "ta": "இருக்கை அளவு"
      },
      "type": "select",
      "options": [
        "Live Interactive (Limited 25 Seats)",
        "Self-Study LMS Access Only",
        "Corporate Team Booking"
      ]
    }
  ],
  "heroBadge": {
    "en": "Industry-Accredited Curriculum & Live Mentorship Cohorts",
    "si": "ක්ෂේත්‍රයේ ප්‍රවීණයන් විසින් මෙහෙයවන ප්‍රායෝගික පුහුණු පාඨමාලා",
    "ta": "தொழில்முறை நிபுணர்களால் நடத்தப்படும் நேரடி வகுப்புகள்"
  },
  "heroSlogan": {
    "en": "Full-Stack Software Bootcamps, IELTS Band 8.0 Prep & Digital Growth Classes",
    "si": "මෘදුකාංග ඉංජිනේරු පාඨමාලා සහ IELTS සාමාර්ථය සඳහා විශේෂ පන්ති",
    "ta": "மென்பொருள் பயிற்சி மற்றும் IELTS வகுப்புகள்"
  },
  "heroSubtext": {
    "en": "Real-world project portfolios, 1-on-1 code reviews, and guaranteed interview preparation with hiring partner networks.",
    "si": "රැකියා අවස්ථා සහ ප්‍රායෝගික දැනුම ලබාදෙන ප්‍රමුඛතම අධ්‍යාපන සේවාව.",
    "ta": "வேலைவாய்ப்பிற்கு உதவும் சர்வதேச தரத்திலான பயிற்சிகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-software-bootcamps",
      "name": {
        "en": "Coding & Software Bootcamps",
        "si": "මෘදුකාංග පාඨමාලා",
        "ta": "மென்பொருள் பயிற்சிகள்"
      },
      "description": {
        "en": "React, TypeScript, Node.js and full-stack web engineering programs.",
        "si": "ප්‍රායෝගිකව මෘදුකාංග නිර්මාණය පුහුණු කරන පාඨමාලා.",
        "ta": "நவீன கணினி நிரலாக்க பயிற்சிகள்."
      },
      "image": "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-ielts-languages",
      "name": {
        "en": "Global Languages & IELTS Prep",
        "si": "IELTS සහ භාෂා පුහුණුව",
        "ta": "IELTS மற்றும் மொழிப் பயிற்சி"
      },
      "description": {
        "en": "British Council certified mentors coaching Academic and General training.",
        "si": "IELTS ඉහළ ලකුණු ලබාගැනීම සඳහා විශේෂ මගපෙන්වීම්.",
        "ta": "வெளிநாட்டு கல்விக்கான IELTS பயிற்சி வகுப்புகள்."
      },
      "image": "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-business-marketing",
      "name": {
        "en": "Digital Marketing & Business Masterclasses",
        "si": "ඩිජිටල් අලෙවිකරණ පාඨමාලා",
        "ta": "டிஜிட்டல் மார்க்கெட்டிங்"
      },
      "description": {
        "en": "Hands-on performance marketing, SEO and e-commerce analytics.",
        "si": "ඩිජිටල් ව්‍යාපාර දියුණු කරන උපායමාර්ගික පාඨමාලා.",
        "ta": "வர்த்தகத்தை வளர்க்க உதவும் மார்க்கெட்டிங் பயிற்சி."
      },
      "image": "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Full-Stack Web Development Bootcamp (12 Weeks Live)",
        "si": "ෆුල්-ස්ටැක් මෘදුකාංග පාඨමාලාව (සති 12)",
        "ta": "முழு மென்பொருள் பொறியாளர் பயிற்சி (12 வாரங்கள்)"
      },
      "description": {
        "en": "Build 4 full-stack cloud projects with React 19, TypeScript, PostgreSQL and Node.js. Includes career coaching and mock interviews.",
        "si": "වෙබ් අඩවි සහ මෘදුකාංග නිර්මාණය මුල සිට සරලව උගන්වන පාඨමාලාව.",
        "ta": "நடைமுறை திட்டங்களுடன் இணையதளங்கள் உருவாக்க உதவும் பயிற்சி."
      },
      "price": 75000,
      "discountPrice": 65000,
      "stock": 25,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80",
      "attributes": "Duration: 12 Weeks (72 Hours Live) | Stack: React, Node, TS, SQL | Capacity: 25 Seats Only | Certificate: Yes",
      "badges": "Career Accelerator",
      "weight": 0.1,
      "variants": [
        {
          "sku": "EDU-FSD-EVE",
          "name": "Weekday Evening Batch (Tue/Thu)",
          "price": 65000,
          "stock": 12
        },
        {
          "sku": "EDU-FSD-WND",
          "name": "Weekend Accelerated Cohort (Sat/Sun)",
          "price": 65000,
          "stock": 13
        }
      ]
    },
    {
      "name": {
        "en": "IELTS Academic Mastery & Band 8.0 Prep Cohort",
        "si": "IELTS Band 8.0 විශේෂ පුහුණු පන්තිය",
        "ta": "IELTS 8.0 தேர்ச்சி பயிற்சி வகுப்பு"
      },
      "description": {
        "en": "Intensive speaking mock interviews, essay correction, and listening test tactics by certified British Council instructors.",
        "si": "IELTS විභාගයෙන් ඉහළම ලකුණු ලබාගැනීමට අවශ්‍ය සියලු මගපෙන්වීම්.",
        "ta": "IELTS பரீட்சையில் அதிக புள்ளிகள் பெற உதவும் சிறப்பு பயிற்சி."
      },
      "price": 35000,
      "discountPrice": 32000,
      "stock": 30,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=80",
      "attributes": "Duration: 8 Weeks Live | Mock Tests: 12 Full Mock Tests with Feedback | Materials: Cambridge Official Included",
      "badges": "High Score Proven",
      "weight": 0.1,
      "variants": [
        {
          "sku": "EDU-IEL-SLF",
          "name": "Self-Paced 4-Week Access",
          "price": 18500,
          "stock": 15
        },
        {
          "sku": "EDU-IEL-LIV",
          "name": "Live Mentored 8-Week Cohort",
          "price": 32000,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "Practical AI & Growth Marketing Executive Certificate",
        "si": "ඩිජිටල් අලෙවිකරණ සහ AI ප්‍රායෝගික පාඨමාලාව",
        "ta": "AI & டிஜிட்டல் மார்க்கெட்டிங் சான்றிதழ்"
      },
      "description": {
        "en": "Master generative AI for copy, Meta advertising scaling, conversion rate optimization and attribution modeling.",
        "si": "ව්‍යාපාර සාර්ථක කරගැනීමට AI සහ ඩිජිටල් මාර්කටින් යොදාගන්නා අයුරු.",
        "ta": "வணிகத்தை வேகமாக வளர்க்க உதவும் மார்க்கெட்டிங் நுட்பங்கள்."
      },
      "price": 28000,
      "discountPrice": 24000,
      "stock": 35,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80",
      "attributes": "Duration: 6 Weeks Online | Projects: Live Ad Spend Campaign | Tools: Meta Ads, GA4, Gemini AI",
      "badges": "Executive Skill",
      "weight": 0.1,
      "variants": [
        {
          "sku": "EDU-MKT-IND",
          "name": "Individual Seat",
          "price": 24000,
          "stock": 25
        },
        {
          "sku": "EDU-MKT-CORP",
          "name": "Corporate Team 3-Seat Pack",
          "price": 60000,
          "stock": 10
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "LEARN5000",
      "discountType": "fixed",
      "discountValue": 5000,
      "minOrderValue": 30000,
      "description": "LKR 5,000 off professional bootcamps and certifications"
    }
  ]
};
