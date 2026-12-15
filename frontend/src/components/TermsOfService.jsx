import React, { useEffect } from 'react'
import { ArrowLeft, Scale, AlertTriangle, FileText } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../context/ThemeContext'
import ThemeToggle from './ThemeToggle'

const content = {
    en: {
        back: "Back to Home",
        title_1: "Terms of ",
        title_2: "Service",
        updated: "Effective Date: August 2026",
        box_title: "B2B Enterprise Agreement",
        box_desc: "By provisioning a Tenant instance on Hanka AI, your organization agrees to these terms. These terms govern API usage, SLA limits, and the responsibilities of Tenant Administrators in managing their authorized users.",
        h1: "1. Acceptance of Terms",
        p1: "By accessing or using the Hanka AI platform (\"Service\"), you agree to be bound by these Terms of Service. If you are entering into this agreement on behalf of a company or other legal entity, you represent that you have the authority to bind such entity to these terms.",
        h2: "2. Provision of Service",
        p2: "Hanka AI provides an enterprise-grade Retrieval-Augmented Generation (RAG) platform. We grant you a non-exclusive, non-transferable, revocable license to access and use the Service strictly in accordance with your subscription tier and these Terms.",
        h3: "3. Tenant Administrator Responsibilities",
        li3_1: "Tenant Administrators are solely responsible for approving, managing, and revoking access for their users within the Hanka AI platform.",
        li3_2: "You are responsible for all documents and data uploaded to your Tenant Knowledge Base. You must not upload data that violates intellectual property rights, contains malicious code, or breaches regulatory compliance (e.g., unauthorized PHI).",
        li3_3: "Tenant Administrators must safeguard their API keys. Hanka AI is not liable for unauthorized access resulting from compromised credentials.",
        box2: "Strictly prohibited: Reverse-engineering the platform, attempting to access cross-tenant data, or using the Service to generate malicious, illegal, or harmful content.",
        h4: "4. Availability, SLA, and Fallbacks",
        p4: "We strive to ensure 99.9% uptime for the Service. To guarantee enterprise reliability, Hanka AI implements automated LLM fallback mechanisms (e.g., routing traffic from Groq to OpenAI in case of upstream outages). We are not liable for outages caused by force majeure or total catastrophic upstream API failures.",
        h5: "5. Confidentiality & Data Security",
        p5: "Both parties agree to hold each other's proprietary information in strict confidence. Hanka AI employs AES-256 encryption at rest and TLS 1.3 in transit. We strictly utilize enterprise API tiers ensuring Zero Data Retention by our LLM sub-processors.",
        h6: "6. Intellectual Property",
        p6: "Hanka AI retains all rights to the platform software, logic, and UI. The Tenant retains 100% ownership and intellectual property rights over all documents, data, and knowledge bases uploaded to the platform.",
        h7: "7. Limitation of Liability",
        p7: "To the maximum extent permitted by law, Hanka AI shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising out of your use or inability to use the Service.",
        h8: "8. Termination & Data Deletion",
        p8: "Upon termination of the agreement, Hanka AI guarantees the permanent cryptographic deletion of all Tenant data, including relational records and vector embeddings, within 30 days."
    },
    id: {
        back: "Kembali ke Beranda",
        title_1: "Ketentuan ",
        title_2: "Layanan",
        updated: "Tanggal Berlaku: Agustus 2026",
        box_title: "Perjanjian Perusahaan B2B",
        box_desc: "Dengan menyediakan instans Tenant di Hanka AI, organisasi Anda menyetujui persyaratan ini. Persyaratan ini mengatur penggunaan API, batas SLA, dan tanggung jawab Administrator Tenant dalam mengelola pengguna sah mereka.",
        h1: "1. Penerimaan Syarat",
        p1: "Dengan mengakses atau menggunakan platform Hanka AI (\"Layanan\"), Anda setuju untuk terikat oleh Ketentuan Layanan ini. Jika Anda menyetujui perjanjian ini atas nama perusahaan atau badan hukum lainnya, Anda menyatakan bahwa Anda memiliki kewenangan untuk mengikat entitas tersebut pada persyaratan ini.",
        h2: "2. Penyediaan Layanan",
        p2: "Hanka AI menyediakan platform Retrieval-Augmented Generation (RAG) tingkat perusahaan. Kami memberi Anda lisensi non-eksklusif, tidak dapat dialihkan, dan dapat dibatalkan untuk mengakses dan menggunakan Layanan secara ketat sesuai dengan tingkat langganan Anda dan Ketentuan ini.",
        h3: "3. Tanggung Jawab Administrator Tenant",
        li3_1: "Administrator Tenant sepenuhnya bertanggung jawab untuk menyetujui, mengelola, dan mencabut akses untuk pengguna mereka di dalam platform Hanka AI.",
        li3_2: "Anda bertanggung jawab atas semua dokumen dan data yang diunggah ke Basis Pengetahuan Tenant Anda. Anda tidak boleh mengunggah data yang melanggar hak kekayaan intelektual, mengandung kode berbahaya, atau melanggar kepatuhan peraturan (misalnya, PHI yang tidak sah).",
        li3_3: "Administrator Tenant harus menjaga kunci API mereka. Hanka AI tidak bertanggung jawab atas akses tidak sah yang diakibatkan oleh kredensial yang disusupi.",
        box2: "Sangat dilarang: Melakukan rekayasa balik pada platform, mencoba mengakses data lintas tenant, atau menggunakan Layanan untuk menghasilkan konten yang berbahaya, ilegal, atau merusak.",
        h4: "4. Ketersediaan, SLA, dan Fallback",
        p4: "Kami berusaha memastikan waktu aktif (uptime) 99,9% untuk Layanan. Untuk menjamin keandalan perusahaan, Hanka AI menerapkan mekanisme LLM fallback otomatis (misalnya, merutekan lalu lintas dari Groq ke OpenAI jika terjadi pemadaman penyedia). Kami tidak bertanggung jawab atas pemadaman yang disebabkan oleh force majeure atau kegagalan total API pihak ketiga.",
        h5: "5. Kerahasiaan & Keamanan Data",
        p5: "Kedua belah pihak setuju untuk menjaga kerahasiaan informasi hak milik satu sama lain secara ketat. Hanka AI menggunakan enkripsi AES-256 (saat data diam) dan TLS 1.3 (saat transit). Kami secara ketat menggunakan tingkat API Enterprise yang menjamin Nol Retensi Data (Zero Data Retention) oleh sub-prosesor LLM kami.",
        h6: "6. Kekayaan Intelektual",
        p6: "Hanka AI memiliki semua hak atas perangkat lunak, logika, dan UI platform. Tenant memegang 100% kepemilikan dan hak kekayaan intelektual atas semua dokumen, data, dan basis pengetahuan yang diunggah ke platform.",
        h7: "7. Batasan Tanggung Jawab",
        p7: "Sejauh diizinkan oleh hukum, Hanka AI tidak bertanggung jawab atas kerusakan tidak langsung, insidental, khusus, konsekuensial, atau hukuman yang timbul dari penggunaan atau ketidakmampuan Anda untuk menggunakan Layanan.",
        h8: "8. Pengakhiran (Termination)",
        p8: "Setelah pemutusan perjanjian, Hanka AI menjamin penghapusan kriptografis permanen atas seluruh data Tenant, termasuk catatan relasional dan embedding vektor, dalam waktu 30 hari."
    }
}

export default function TermsOfService() {
    const navigate = useNavigate()
    const { i18n } = useTranslation()
    const { c } = useTheme()
    const t = content[i18n.language.startsWith('id') ? 'id' : 'en']

    useEffect(() => {
        window.scrollTo(0, 0)
    }, [])

    return (
        <div style={{ backgroundColor: c.bgAdmin, color: c.textMain, fontFamily: 'Inter, sans-serif', minHeight: '100vh', padding: '0 1rem', transition: 'background-color 0.25s, color 0.25s' }}>
            
            {/* Minimal Header */}
            <header style={{ maxWidth: '1000px', margin: '0 auto', padding: '2rem 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <button 
                    onClick={() => navigate('/')} 
                    style={{ background: 'transparent', border: 'none', color: c.textMuted, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', padding: '0.5rem 1rem 0.5rem 0', transition: 'color 0.2s' }}
                >
                    <ArrowLeft size={16} /> {t.back}
                </button>
                <ThemeToggle />
            </header>

            <main style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 0 6rem 0' }}>
                <h1 style={{ fontSize: '3rem', fontWeight: 300, letterSpacing: '-1px', margin: '0 0 1rem 0', color: c.textMain }}>{t.title_1}<span style={{fontWeight: 700}}>{t.title_2}</span></h1>
                <p style={{ color: c.textMuted, fontSize: '1.1rem', marginBottom: '3rem' }}>{t.updated}</p>

                <div style={{ background: 'rgba(168, 85, 247, 0.08)', border: '1px solid rgba(168, 85, 247, 0.25)', padding: '1.5rem', borderRadius: '1rem', marginBottom: '3rem', display: 'flex', alignItems: 'flex-start', gap: '1.5rem' }}>
                    <Scale size={32} color="#a855f7" style={{ flexShrink: 0, marginTop: '0.25rem' }} />
                    <div>
                        <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.2rem', color: '#9333ea' }}>{t.box_title}</h3>
                        <p style={{ margin: 0, color: c.textBody, lineHeight: 1.6 }}>{t.box_desc}</p>
                    </div>
                </div>

                <div className="legal-content">
                    <h2>{t.h1}</h2>
                    <p>{t.p1}</p>

                    <h2>{t.h2}</h2>
                    <p>{t.p2}</p>

                    <h2>{t.h3}</h2>
                    <ul>
                        <li><strong>User Access:</strong> {t.li3_1}</li>
                        <li><strong>Content Legality:</strong> {t.li3_2}</li>
                        <li><strong>API Key Security:</strong> {t.li3_3}</li>
                    </ul>

                    <div style={{ background: 'rgba(239, 68, 68, 0.08)', padding: '1.5rem', borderRadius: '1rem', margin: '2rem 0', display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '4px solid #ef4444' }}>
                        <AlertTriangle size={24} color="#ef4444" />
                        <p style={{ margin: 0, color: c.textBody }}>{t.box2}</p>
                    </div>

                    <h2>{t.h4}</h2>
                    <p>{t.p4}</p>

                    <h2>{t.h5}</h2>
                    <p>{t.p5}</p>

                    <h2>{t.h6}</h2>
                    <p>{t.p6}</p>
                    
                    <h2>{t.h7}</h2>
                    <p>{t.p7}</p>

                    <h2>{t.h8}</h2>
                    <p>{t.p8}</p>
                </div>
            </main>

            <style>{`
                .legal-content h2 {
                    font-size: 1.5rem;
                    color: ${c.textMain};
                    margin: 2.5rem 0 1rem 0;
                    font-weight: 600;
                }
                .legal-content p {
                    color: ${c.textMuted};
                    line-height: 1.7;
                    margin-bottom: 1.25rem;
                    font-size: 1.05rem;
                }
                .legal-content ul {
                    color: ${c.textMuted};
                    line-height: 1.7;
                    margin-bottom: 1.25rem;
                    font-size: 1.05rem;
                    padding-left: 1.5rem;
                }
                .legal-content li {
                    margin-bottom: 0.5rem;
                }
                .legal-content strong {
                    color: ${c.textMain};
                }
            `}</style>
        </div>
    )
}
