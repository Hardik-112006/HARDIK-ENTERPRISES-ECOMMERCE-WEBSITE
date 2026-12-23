export interface SeoGuide {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  categoryLabel: string;
  readTime: string;
  intro: string;
  sections: Array<{ heading: string; body: string }>;
  relatedLinks: Array<{ label: string; to: string }>;
}

export const SEO_GUIDES: SeoGuide[] = [
  {
    slug: 'how-to-choose-medical-apron',
    title: 'How to Choose the Right Medical Apron for Clinical Practice',
    metaTitle: 'How to Choose a Medical Apron | Doctor & Lab Apron Guide | Hardik Enterprises',
    metaDescription:
      'Learn how to choose the right medical apron, doctor coat, or lab apron based on fabric, sleeve length, sizing (28-44), and clinical department.',
    categoryLabel: 'Aprons Guide',
    readTime: '4 min read',
    intro:
      'Selecting the right medical apron or doctor coat affects daily comfort, hygiene, and professional appearance across long hospital shifts and laboratory sessions.',
    sections: [
      {
        heading: '1. Match Fabric to Your Clinical Environment',
        body: 'Pure cotton aprons offer high breathability in warm outpatient clinics, while T/C (Terycot) blends provide wrinkle resistance and faster drying for high-frequency hospital laundering.',
      },
      {
        heading: '2. Choose the Appropriate Sleeve Length and Fit',
        body: 'Full-sleeve medical aprons provide broader forearm coverage in laboratories and diagnostic wards, whereas half-sleeve aprons allow freer wrist movement during rounds and procedures.',
      },
      {
        heading: '3. Verify Size Range and Colour Coding',
        body: 'Standard clinical aprons are available in chest sizes 28 through 44 and in White, Blue, Green, and Maroon to match hospital department dress codes.',
      },
    ],
    relatedLinks: [
      { label: 'Browse All Medical Aprons', to: '/categories/aprons' },
      { label: 'Cotton Full-Sleeve Apron (HE-APR-001)', to: '/products/he-apr-001' },
      { label: 'T/C Terrycot Apron (HE-APR-002)', to: '/products/he-apr-002' },
    ],
  },
  {
    slug: 'cotton-vs-tc-aprons',
    title: 'Cotton vs T/C Aprons: Which Is Better for Hospitals and Clinics?',
    metaTitle: 'Cotton vs T/C (Terrycot) Medical Aprons | Hardik Enterprises',
    metaDescription:
      'Compare 100% Cotton vs T/C (Terrycot) medical aprons on breathability, shrinkage, wrinkle resistance, and cost for doctors, students, and hospitals.',
    categoryLabel: 'Fabric Comparison',
    readTime: '4 min read',
    intro:
      'Hospitals and medical colleges frequently compare 100% Cotton aprons against T/C (Terrycot) aprons when standardising staff and student uniforms.',
    sections: [
      {
        heading: 'Breathability and Comfort (Cotton)',
        body: 'Cotton medical aprons absorb moisture naturally and remain cool during non-air-conditioned rounds, making them popular for individual clinicians and medical students.',
      },
      {
        heading: 'Durability and Easy Care (T/C Terrycot)',
        body: 'T/C blends resist creasing, hold their crisp silhouette after repeated industrial washes, and offer lower unit cost for bulk institutional procurement.',
      },
    ],
    relatedLinks: [
      { label: 'Cotton Apron — ₹350 (HE-APR-001)', to: '/products/he-apr-001' },
      { label: 'T/C Terrycot Apron — ₹320 (HE-APR-002)', to: '/products/he-apr-002' },
      { label: 'Request Bulk Apron Quote', to: '/bulk-orders' },
    ],
  },
  {
    slug: 'full-sleeve-vs-half-sleeve-aprons',
    title: 'Full Sleeve vs Half Sleeve Medical Aprons',
    metaTitle: 'Full Sleeve vs Half Sleeve Aprons | Hospital Buying Guide | Hardik Enterprises',
    metaDescription:
      'Understand when to choose full sleeve vs half sleeve doctor and lab aprons for wards, pathology labs, and surgical prep areas.',
    categoryLabel: 'Aprons Guide',
    readTime: '3 min read',
    intro:
      'Sleeve style is one of the most practical choices when ordering doctor coats and laboratory aprons.',
    sections: [
      {
        heading: 'When Full Sleeve Aprons Are Preferred',
        body: 'Pathology labs, microbiology departments, and pharmacy counters often prefer full-sleeve aprons for added splash protection.',
      },
      {
        heading: 'When Half Sleeve Aprons Are Preferred',
        body: 'Ward rounds, dental clinics, and high-contact outpatient care favour half-sleeve aprons to keep cuffs clear during frequent handwashing.',
      },
    ],
    relatedLinks: [
      { label: 'Explore Aprons Category', to: '/categories/aprons' },
      { label: 'Browse Full Catalogue', to: '/shop' },
    ],
  },
  {
    slug: 'types-of-hospital-uniforms',
    title: 'Different Types of Hospital Uniforms and Clinical Dress Codes',
    metaTitle: 'Types of Hospital Uniforms & OT Scrub Suits | Hardik Enterprises',
    metaDescription:
      'Overview of OT scrub suits, nurse uniforms, doctor aprons, and patient wear used across hospitals, clinics, and nursing homes.',
    categoryLabel: 'Hospital Uniforms',
    readTime: '5 min read',
    intro:
      'Clear department-wise uniforms improve infection-control discipline, patient trust, and staff identification inside healthcare facilities.',
    sections: [
      {
        heading: 'OT Scrub Suits and Surgical Wear',
        body: 'Lightweight, breathable scrub sets designed for operating theatres, ICUs, and emergency departments.',
      },
      {
        heading: 'Doctor Aprons and Nursing Uniforms',
        body: 'Structured lab coats and nursing uniforms tailored with functional pockets and colour-coded options.',
      },
    ],
    relatedLinks: [
      { label: 'Scrubs & Uniforms Category', to: '/categories/scrubs-uniforms' },
      { label: 'Aprons Category', to: '/categories/aprons' },
    ],
  },
  {
    slug: 'how-to-choose-hospital-bedsheets',
    title: 'How to Choose Hospital Bedsheets & Clinical Linen',
    metaTitle: 'How to Choose Hospital Bedsheets & Medical Linen | Hardik Enterprises',
    metaDescription:
      'Guide to selecting hospital bedsheets, draw sheets, and pillow covers based on dimensions, colour coding, and institutional wash durability.',
    categoryLabel: 'Hospital Linen',
    readTime: '4 min read',
    intro:
      'Hospital bedsheets and ward linen undergo frequent high-temperature laundering, requiring reliable weave strength and consistent sizing.',
    sections: [
      {
        heading: 'Dimensions and Bed Fit',
        body: 'Verify mattress length and tuck-in allowance across general wards, ICU beds, and recovery stretchers before placing bulk linen orders.',
      },
      {
        heading: 'Colour Coding by Ward',
        body: 'Using distinct bedsheet colours across general wards, OT, and isolation rooms simplifies hospital laundry sorting.',
      },
    ],
    relatedLinks: [
      { label: 'Bedding & Linen Category', to: '/categories/bedding-linen' },
      { label: 'Request Bulk Linen Quote', to: '/bulk-orders' },
    ],
  },
  {
    slug: 'medical-textile-products-healthcare-facilities',
    title: 'Essential Medical Textile Products for Healthcare Facilities',
    metaTitle: 'Medical Textile Products for Hospitals & Clinics | Hardik Enterprises',
    metaDescription:
      'Checklist of essential medical textiles for clinics and nursing homes: doctor aprons, OT scrubs, hospital bedsheets, and surgical accessories.',
    categoryLabel: 'Procurement',
    readTime: '4 min read',
    intro:
      'Setting up a new clinic, nursing home, or diagnostic centre requires coordinating apparel and linen across clinical, surgical, and inpatient areas.',
    sections: [
      {
        heading: 'Core Medical Textile Checklist',
        body: 'Plan initial stock across four core groups: Doctor & Lab Aprons, Scrubs & Uniforms, Hospital Bedding & Linen, and OT Caps & Accessories.',
      },
      {
        heading: 'Streamlining Institutional Quotations',
        body: 'Use our guest cart or Bulk Orders form to compile SKUs, sizes, and quantities for a unified GST quotation.',
      },
    ],
    relatedLinks: [
      { label: 'Browse All 24 Products', to: '/shop' },
      { label: 'Accessories Category', to: '/categories/accessories' },
      { label: 'Contact Sales Team', to: '/contact' },
    ],
  },
];
