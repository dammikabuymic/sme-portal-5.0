import { Product, Category, Coupon } from '../../types';
import type { IndustryProfile } from '../../data/industry-profiles/types';
import { getIndustryContentDefaults } from '../../data/industry-profiles/industryContentDefaults';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  ID_PREFIX,
  extractDomainCode,
  generateDeterministicSystemId,
  normalizeCustomId
} from '../idGenerator';

export function generateIndustryCategories(profile: IndustryProfile): Category[] {
  const indCode = extractDomainCode(profile.id, 'IND', 4);
  const fallbackImg = getIndustryContentDefaults(profile.id).heroBannerImage || '/images/placeholder-product.svg';
  if (Array.isArray(profile.sampleCategories) && profile.sampleCategories.length > 0) {
    return profile.sampleCategories.map((c: any, idx) => ({
      id: generateDeterministicSystemId(ID_PREFIX.CATEGORY, `${profile.id}:cat:${idx + 1}`, `${indCode}${String(idx + 1).padStart(2, '0')}`),
      customId: normalizeCustomId(c.id || `CAT-${profile.id}-${idx + 1}`),
      originalId: c.id,
      name: c.name,
      description: c.description,
      image: c.image || fallbackImg,
      icon: c.icon || undefined,
      visualType: c.visualType || c.visual_type || 'icon',
      isSampleSeed: true,
      seedIndustryId: profile.id,
      seedIdentifier: `seed-${profile.id}-cat-${idx + 1}`,
      tenantId: CANONICAL_DEFAULT_TENANT_ID,
      isCustomized: false
    } as any));
  }
  return [
    {
      id: generateDeterministicSystemId(ID_PREFIX.CATEGORY, `${profile.id}:cat:1`, `${indCode}01`),
      customId: normalizeCustomId(`CAT-${profile.id}-1`),
      name: { en: 'Signature Collection', si: 'ප්‍රධාන නිෂ්පාදන', ta: 'முக்கிய பொருட்கள்' },
      description: { en: 'Our signature collection', si: 'ප්‍රධාන නිෂ්පාදන එකතුව', ta: 'முக்கிய தொகுப்பு' },
      image: fallbackImg,
      visualType: 'icon',
      isSampleSeed: true,
      seedIndustryId: profile.id,
      seedIdentifier: `seed-${profile.id}-cat-1`,
      tenantId: CANONICAL_DEFAULT_TENANT_ID,
      isCustomized: false
    } as any
  ];
}

export function generateIndustryProducts(profile: IndustryProfile, categories: Category[]): Product[] {
  const indCode = extractDomainCode(profile.id, 'IND', 4);
  const fallbackImg = getIndustryContentDefaults(profile.id).heroBannerImage || '/images/placeholder-product.svg';
  if (Array.isArray(profile.sampleProducts) && profile.sampleProducts.length > 0) {
    return profile.sampleProducts.map((p: any, idx: number) => {
      const fallbackIdx = categories.length > 0 ? (idx % categories.length) : 0;
      let catId = categories[fallbackIdx]?.id || generateDeterministicSystemId(ID_PREFIX.CATEGORY, `${profile.id}:cat:1`, `${indCode}01`);
      if (typeof p.categoryIdx === 'number' && categories[p.categoryIdx]) {
        catId = categories[p.categoryIdx].id;
      } else if (p.categoryId) {
        const found = categories.find(
          (c) => c.id === p.categoryId || (c as any).originalId === p.categoryId || (c as any).seedIdentifier === p.categoryId
        );
        if (found) catId = found.id;
      }
      const sku = p.sku || `SKU-${profile.id.toUpperCase().slice(0, 4)}-00${idx + 1}`;
      const prodSeg = `${indCode}${String(idx + 1).padStart(2, '0')}`;
      const generatedVariants = Array.isArray(p.variants) && p.variants.length > 0
        ? p.variants.map((v: any, vi: number) => ({
            id: generateDeterministicSystemId(ID_PREFIX.VARIANT, `${profile.id}:prod:${idx + 1}:var:${vi + 1}`, `${indCode}${idx + 1}V${vi + 1}`),
            sku: v.sku,
            name: v.name,
            price: v.price,
            originalPrice: Math.round(v.price * 1.15),
            stock: v.stock,
            status: 'active' as const,
            ...(v.specifications ? { specifications: v.specifications } : {}),
            ...(v.attributes ? { attributes: v.attributes } : {})
          }))
        : [];

      return {
        id: generateDeterministicSystemId(ID_PREFIX.PRODUCT, `${profile.id}:prod:${idx + 1}`, prodSeg),
        customId: normalizeCustomId(p.customId || sku),
        seedIdentifier: `seed-${profile.id}-prod-${idx + 1}`,
        name: p.name,
        description: p.description,
        price: p.price,
        discountPrice: p.discountPrice,
        stock: p.stock ?? 35,
        categoryId: catId,
        images: Array.isArray(p.images) && p.images.length > 0 ? p.images : (p.image ? [p.image] : [fallbackImg]),
        isFeatured: true,
        rating: 5,
        attributes: p.attributes,
        badges: p.badges || 'Featured',
        weight: p.weight || 1,
        isVariableProduct: generatedVariants.length > 0,
        variants: generatedVariants,
        sku,
        isSampleSeed: true,
        seedIndustryId: profile.id,
        tenantId: CANONICAL_DEFAULT_TENANT_ID,
        isCustomized: false
      };
    });
  }
  return [];
}

export function generateIndustryCoupons(profile: IndustryProfile): Coupon[] {
  const indCode = extractDomainCode(profile.id, 'IND', 4);
  if (Array.isArray(profile.sampleCoupons) && profile.sampleCoupons.length > 0) {
    return profile.sampleCoupons.map((cp, cidx) => ({
      id: generateDeterministicSystemId(ID_PREFIX.COUPON, `${profile.id}:coupon:${cidx + 1}`, `${indCode}${String(cidx + 1).padStart(2, '0')}`),
      customId: normalizeCustomId(cp.code),
      code: cp.code,
      discountType: cp.discountType,
      discountValue: cp.discountValue,
      minOrderValue: cp.minOrderValue || 1500,
      minimumOrderAmount: cp.minOrderValue || 1500,
      usageCount: 0,
      isActive: true,
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      description: cp.description
    }));
  }
  return [
    {
      id: generateDeterministicSystemId(ID_PREFIX.COUPON, `${profile.id}:coupon:1`, `${indCode}01`),
      customId: normalizeCustomId(`WELCOME10-${profile.id.slice(0, 6)}`),
      code: 'WELCOME10',
      discountType: 'percentage',
      discountValue: 10,
      minOrderValue: 1500,
      minimumOrderAmount: 1500,
      usageCount: 0,
      isActive: true,
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      description: '10% privilege discount on all orders'
    }
  ];
}

export function generateIndustryTestimonials(profile: IndustryProfile, products: Product[]) {
  const cleanName = profile.name?.en || 'Enterprise';
  const indCode = extractDomainCode(profile.id, 'IND', 4);
  const getProdName = (idx: number) => {
    const p = products[idx];
    if (!p) return cleanName;
    if (typeof p.name === 'string') return p.name;
    return p.name?.en || cleanName;
  };

  return [
    {
      id: generateDeterministicSystemId(ID_PREFIX.REVIEW, `${profile.id}:rev:1`, `${indCode}01`),
      name: 'Dr. Priyantha Jayasuriya',
      role: 'Verified Customer',
      location: 'Colombo 07',
      rating: 5,
      date: '2 days ago',
      product: getProdName(0),
      text: `The authentic quality of ${getProdName(0)} completely exceeded our expectations. Shipped in pristine sealed packaging within 24 hours.`,
      comment: `The authentic quality of ${getProdName(0)} completely exceeded our expectations. Shipped in pristine sealed packaging within 24 hours.`
    },
    {
      id: generateDeterministicSystemId(ID_PREFIX.REVIEW, `${profile.id}:rev:2`, `${indCode}02`),
      name: 'Dilini Samarasekara',
      role: 'Verified Customer',
      location: 'Kandy',
      rating: 5,
      date: '1 week ago',
      product: getProdName(1),
      text: `Exceptional standard, durable materials, and prompt customer care. Tracking updates sent via SMS & WhatsApp made the purchase effortless.`,
      comment: `Exceptional standard, durable materials, and prompt customer care. Tracking updates sent via SMS & WhatsApp made the purchase effortless.`
    },
    {
      id: generateDeterministicSystemId(ID_PREFIX.REVIEW, `${profile.id}:rev:3`, `${indCode}03`),
      name: 'Rohan Wickremasinghe',
      role: 'Enterprise Partner',
      location: 'Galle Fort',
      rating: 5,
      date: '3 weeks ago',
      product: getProdName(2),
      text: `We procure our ${cleanName.toLowerCase()} requirements exclusively through this platform. Strict verification, high repeatability, and prompt delivery.`,
      comment: `We procure our ${cleanName.toLowerCase()} requirements exclusively through this platform. Strict verification, high repeatability, and prompt delivery.`
    }
  ];
}

export function generateIndustryGlossary(profile: IndustryProfile) {
  const cleanName = profile.name?.en || 'Enterprise';
  const indCode = extractDomainCode(profile.id, 'IND', 4);
  if (profile.id === 'industrial_machinery') {
    return [
      {
        id: generateDeterministicSystemId(ID_PREFIX.GLOSSARY, `${profile.id}:gloss:1`, `${indCode}01`),
        term: 'Industrial Machinery & Fabrication Compliance',
        category: 'Standards',
        definition: {
          en: 'Verified compliance across General-Purpose Machinery, Special-Purpose Machinery, Fabricated Metal Products & Dies, and standalone Engineering & CAD Design with ISO 9001, CE, and ASME benchmarks.',
          si: 'සාමාන්‍ය හා විශේෂිත කාර්මික යන්ත්‍රෝපකරණ, ලෝහ නිමැවුම් හා අච්චු, සහ ඉංජිනේරු CAD සැලසුම් සඳහා ISO 9001, CE සහ ASME ප්‍රමිති සහතික කිරීම.',
          ta: 'பொது மற்றும் சிறப்பு இயந்திரங்கள், உலோக கட்டமைப்புகள் & அச்சுகள், மற்றும் பொறியியல் CAD வடிவமைப்பு ஆகியவற்றிற்கான ISO 9001, CE மற்றும் ASME தர இணக்கம்.'
        }
      },
      {
        id: generateDeterministicSystemId(ID_PREFIX.GLOSSARY, `${profile.id}:gloss:2`, `${indCode}02`),
        term: 'Heavy Freight Rigging & On-Site Commissioning',
        category: 'Logistics',
        definition: {
          en: 'Scheduled flatbed/crane transport, industrial crating, 3-phase power hookup inspection, and load testing across Sri Lankan factories and plants.',
          si: 'ශ්‍රී ලංකාවේ කර්මාන්තශාලා වෙත දොඹකර හා බර ප්‍රවාහන රථ මඟින් ආරක්ෂිතව බෙදාහැරීම, තෙකලා විදුලි සම්බන්ධතා පරීක්ෂාව සහ ස්ථානීය ක්‍රියාත්මක කිරීම.',
          ta: 'இலங்கை தொழிற்சாலைகளுக்கு கிரேன் மற்றும் கனரக சரக்கு போக்குவரத்து, 3-கட்ட மின் இணைப்பு ஆய்வு மற்றும் தளத்தில் இயந்திர செயல்பாட்டு சோதனை.'
        }
      },
      {
        id: generateDeterministicSystemId(ID_PREFIX.GLOSSARY, `${profile.id}:gloss:3`, `${indCode}03`),
        term: 'OEM Warranty, Spare Parts & CAD Consultancy Billing',
        category: 'Customer Care',
        definition: {
          en: '12-month mechanical/electrical OEM warranty, stocked wearing parts, SLA maintenance response, and transparent separate billing for standalone CAD engineering.',
          si: 'මාස 12 ක කාර්මික OEM වගකීම, අමතර කොටස් සැපයුම සහ නිෂ්පාදනයෙන් වෙන්ව බිල්පත් කරන CAD ඉංජිනේරු උපදේශන සේවා සහතිකය.',
          ta: '12 மாத இயந்திர/மின் OEM உத்தரவாதம், உதிரி பாகங்கள் வழங்கல் மற்றும் உற்பத்தியிலிருந்து தனித்து பில் செய்யப்படும் CAD பொறியியல் ஆலோசனை உறுதி.'
        }
      }
    ];
  }
  return [
    {
      id: generateDeterministicSystemId(ID_PREFIX.GLOSSARY, `${profile.id}:gloss:1`, `${indCode}01`),
      term: `${cleanName} Quality Standard`,
      category: 'Standards',
      definition: {
        en: `Industry-grade specification guaranteeing authentic sourcing, rigorous testing, and compliance with certified ${cleanName} guidelines.`,
        si: `උසස් ප්‍රමිතීන් සහ සහතිකලත් ක්‍රමවේදයන්ට අනුකූල නිෂ්පාදන සහ සේවා පිරිවිතර.`,
        ta: `சான்றளிக்கப்பட்ட மற்றும் தர பரிசோதனை செய்யப்பட்ட தயாரிப்பு விவரக்குறிப்பு.`
      }
    },
    {
      id: generateDeterministicSystemId(ID_PREFIX.GLOSSARY, `${profile.id}:gloss:2`, `${indCode}02`),
      term: `Certified Dispatch & Handling`,
      category: 'Logistics',
      definition: {
        en: `Specialized transit protection and handling protocols formulated for ${cleanName} deliveries islandwide.`,
        si: `දිවයින පුරා බෙදාහැරීමේදී ආරක්ෂිතව සහ ප්‍රමිතියෙන් යුතුව සිදුකරන ප්‍රවාහන ක්‍රමවේදය.`,
        ta: `பாதுகாப்பான மற்றும் நம்பகமான போக்குவரத்து முறை.`
      }
    },
    {
      id: generateDeterministicSystemId(ID_PREFIX.GLOSSARY, `${profile.id}:gloss:3`, `${indCode}03`),
      term: `Customer Care & Integrity`,
      category: 'Customer Care',
      definition: {
        en: `Dedicated support, transparent warranty, and responsive assistance for all ${cleanName} client requirements.`,
        si: `පාරිභෝගික තෘප්තිය සහ වගකීම් සහතිකය සහිත විශිෂ්ට සේවාව.`,
        ta: `வாடிக்கையாளர் திருப்தி மற்றும் ஆதரவு.`
      }
    }
  ];
}
