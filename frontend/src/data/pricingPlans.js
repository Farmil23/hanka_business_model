export const PRICING_PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    badge: { id: 'Uji Coba', en: 'Free Trial' },
    monthlyPrice: 0,
    yearlyPrice: 0,
    description: {
      id: 'Untuk tim kecil & mahasiswa yang ingin mencoba asisten AI berbasis dokumen SOP.',
      en: 'For small teams exploring AI assistance on internal SOP documents.'
    },
    quotas: {
      users: 3,
      documents: 5,
      queries: 100
    },
    features: {
      id: [
        'Maksimal 3 Pengguna Aktif',
        'Hingga 5 Dokumen Knowledge Base',
        '100 Query AI / Bulan',
        'Isolasi Data Multi-Tenant Dasar',
        'Semantic Caching Standar'
      ],
      en: [
        'Up to 3 Active Users',
        'Up to 5 Knowledge Base Documents',
        '100 AI Queries / Month',
        'Basic Multi-Tenant Data Isolation',
        'Standard Semantic Caching'
      ]
    },
    highlighted: false,
    accent: '#38bdf8'
  },
  {
    id: 'business',
    name: 'Business',
    badge: { id: 'Paling Populer', en: 'Most Popular' },
    monthlyPrice: 299000,
    yearlyPrice: 239000,
    description: {
      id: 'Ideal untuk UMKM, klinik, dan perusahaan berkembang dengan SOP operasional aktif.',
      en: 'Ideal for growing SMEs, clinics, and companies with active operational SOPs.'
    },
    quotas: {
      users: 25,
      documents: 100,
      queries: 3000
    },
    features: {
      id: [
        'Hingga 25 Pengguna Aktif',
        'Hingga 100 Dokumen (PDF, DOCX, PPTX)',
        '3.000 Query AI / Bulan',
        'Full Semantic Caching (Hemat Biaya ~60%)',
        'Dashboard Analitik & Audit Log',
        'Guardrail Privasi PII Otomatis'
      ],
      en: [
        'Up to 25 Active Users',
        'Up to 100 Documents (PDF, DOCX, PPTX)',
        '3,000 AI Queries / Month',
        'Full Semantic Caching (~60% Cost Saving)',
        'Analytics & Audit Log Dashboard',
        'Automatic PII Privacy Guardrails'
      ]
    },
    highlighted: true,
    accent: '#3b82f6'
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    badge: { id: 'Skala Penuh', en: 'Full Scale' },
    monthlyPrice: 999000,
    yearlyPrice: 799000,
    description: {
      id: 'Solusi lengkap untuk korporasi, kampus, dan instansi dengan integrasi API penuh.',
      en: 'Complete solution for corporations and institutions requiring full API integration.'
    },
    quotas: {
      users: -1, // Unlimited
      documents: -1,
      queries: 25000
    },
    features: {
      id: [
        'Pengguna Tanpa Batas (Unlimited)',
        'Dokumen Knowledge Base Tanpa Batas',
        '25.000+ Query AI / Bulan',
        'Akses REST API & Tenant API Key',
        'Koleksi Vektor Qdrant Terdedikasi',
        'Dukungan Prioritas & SLA 99.9%'
      ],
      en: [
        'Unlimited Active Users',
        'Unlimited Knowledge Base Documents',
        '25,000+ AI Queries / Month',
        'REST API & Dedicated Tenant API Key',
        'Dedicated Qdrant Vector Collection',
        'Priority Support & 99.9% SLA'
      ]
    },
    highlighted: false,
    accent: '#a855f7'
  }
];

export const PROMO_CODES = {
  UMKM20: { discountPercent: 20, label: 'Diskon UMKM 20%' },
  KAMPUS50: { discountPercent: 50, label: 'Diskon Mahasiswa/Kampus 50%' },
  HANKA10: { discountPercent: 10, label: 'Promo Launch 10%' }
};

export function formatIDR(amount) {
  if (amount === 0) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
}
