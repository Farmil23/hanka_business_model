import React, { useEffect } from 'react'
import { ArrowLeft, Shield, Lock, Server } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../context/ThemeContext'
import ThemeToggle from './ThemeToggle'

const content = {
    en: {
        back: "Back to Home",
        title_1: "Privacy ",
        title_2: "Policy",
        updated: "Last Updated: August 2026",
        box_title: "Enterprise Data Commitment",
        box_desc: "Hanka AI provides a strictly isolated multi-tenant environment. We do not use your proprietary documents, prompts, or chat history to train any public or foundational AI models. Your data remains exclusively yours.",
        h1: "1. Introduction",
        p1: "Welcome to Hanka AI (\"we,\" \"our,\" or \"us\"). We are committed to protecting the privacy and security of the data entrusted to us by our enterprise clients (\"Tenants\") and their authorized users. This Privacy Policy explains how we collect, use, process, and protect your information when you use our Enterprise Agentic RAG SaaS platform.",
        h2: "2. Information We Collect",
        li2_1: "Name, email address, and authentication credentials for Tenant Administrators and Users.",
        li2_2: "Documents, PDFs, text files, and other proprietary materials uploaded by Tenant Administrators.",
        li2_3: "Chat queries, system responses, and session metadata generated during the use of our AI assistants.",
        li2_4: "IP addresses, browser types, and usage analytics for system monitoring and security.",
        h3: "3. How We Use Your Information",
        p3: "Hanka AI strictly uses collected data to provide, maintain, and improve the specific services requested by the Tenant. Specifically:",
        li3_1: "To generate context-aware AI responses based only on the specific Tenant's uploaded knowledge base.",
        li3_2: "To provide Tenant Administrators with auditing and monitoring capabilities regarding their users' activities.",
        li3_3: "To ensure system security, prevent fraud, and troubleshoot technical issues.",
        box2: "Data uploaded to Hanka AI is cryptographically isolated per tenant using Qdrant vector spaces and strictly partitioned SQL databases.",
        h4: "4. Data Residency & Sub-processors",
        p4: "We strictly select our infrastructure partners to ensure enterprise-grade security and localized data compliance:",
        li4_1: "Relational Database (Sumobase): All relational data (users, chat logs, tenant metadata) is securely stored in Sumobase data centers located in Jakarta, Indonesia. This ensures strict data residency compliance for local enterprises.",
        li4_2: "Vector Database (Qdrant): Document embeddings are stored on isolated AWS clusters managed by Qdrant with payload-level cryptographic isolation.",
        li4_3: "LLM Providers (Groq & OpenAI): We use enterprise API endpoints. Our agreements guarantee that your data is NOT used to train their foundational models and is dropped immediately after processing.",
        h5: "5. Security & Encryption",
        p5: "All data transmitted to and from Hanka AI is encrypted in transit using TLS 1.3. Data at rest, including databases and file storage, is encrypted using industry-standard AES-256 encryption. We regularly conduct internal security audits to maintain ISO-level compliance standards.",
        h6: "6. Data Retention and Deletion",
        p6: "We retain Tenant data only for as long as the Tenant maintains an active subscription or as required by law. Upon termination of a contract, or upon explicit request by a Tenant Administrator, all associated documents, vector embeddings, and chat logs are permanently destroyed from our active servers and backups within 30 days.",
        h7: "7. Contact Us",
        p7: "For questions regarding this Privacy Policy, sub-processors, or to exercise your enterprise data rights, please contact our Data Protection Officer at privacy@hanka.ai."
    },
    id: {
        back: "Kembali ke Beranda",
        title_1: "Kebijakan ",
        title_2: "Privasi",
        updated: "Terakhir Diperbarui: Agustus 2026",
        box_title: "Komitmen Data Perusahaan",
        box_desc: "Hanka AI menyediakan lingkungan multi-tenant yang terisolasi ketat. Kami tidak menggunakan dokumen hak milik, prompt, atau riwayat obrolan Anda untuk melatih model AI publik atau dasar apa pun. Data Anda tetap menjadi milik Anda sepenuhnya.",
        h1: "1. Pendahuluan",
        p1: "Selamat datang di Hanka AI (\"kami\"). Kami berkomitmen untuk melindungi privasi dan keamanan data yang dipercayakan kepada kami oleh klien perusahaan kami (\"Tenant\") dan pengguna sah mereka. Kebijakan Privasi ini menjelaskan bagaimana kami mengumpulkan, menggunakan, memproses, dan melindungi informasi Anda saat Anda menggunakan platform SaaS Enterprise Agentic RAG kami.",
        h2: "2. Informasi yang Kami Kumpulkan",
        li2_1: "Nama, alamat email, dan kredensial autentikasi untuk Administrator Tenant dan Pengguna.",
        li2_2: "Dokumen, PDF, file teks, dan materi hak milik lainnya yang diunggah oleh Administrator Tenant.",
        li2_3: "Kueri obrolan, respons sistem, dan metadata sesi yang dihasilkan selama penggunaan asisten AI kami.",
        li2_4: "Alamat IP, jenis browser, dan analitik penggunaan untuk pemantauan keamanan dan sistem.",
        h3: "3. Bagaimana Kami Menggunakan Informasi Anda",
        p3: "Hanka AI secara ketat menggunakan data yang dikumpulkan untuk menyediakan, memelihara, dan meningkatkan layanan spesifik yang diminta oleh Tenant. Secara khusus:",
        li3_1: "Untuk menghasilkan respons AI yang sadar konteks hanya berdasarkan basis pengetahuan yang diunggah oleh Tenant spesifik.",
        li3_2: "Untuk memberi Administrator Tenant kemampuan audit dan pemantauan terkait aktivitas pengguna mereka.",
        li3_3: "Untuk memastikan keamanan sistem, mencegah penipuan, dan memecahkan masalah teknis.",
        box2: "Data yang diunggah ke Hanka AI diisolasi secara kriptografis per tenant menggunakan ruang vektor Qdrant dan basis data SQL yang dipartisi secara ketat.",
        h4: "4. Lokasi Data & Sub-prosesor",
        p4: "Kami memilih mitra infrastruktur secara ketat untuk memastikan keamanan tingkat perusahaan dan kepatuhan data lokal:",
        li4_1: "Basis Data Relasional (Sumobase): Semua data relasional (pengguna, log obrolan, metadata tenant) disimpan dengan aman di pusat data Sumobase yang berlokasi di Jakarta, Indonesia. Ini memastikan kepatuhan residensi data (Data Residency) yang ketat untuk perusahaan lokal.",
        li4_2: "Basis Data Vektor (Qdrant): Embedding dokumen disimpan pada kluster AWS terisolasi yang dikelola oleh Qdrant dengan isolasi kriptografis tingkat payload.",
        li4_3: "Penyedia LLM (Groq & OpenAI): Kami menggunakan titik akhir API perusahaan. Perjanjian kami menjamin bahwa data Anda TIDAK digunakan untuk melatih model dasar mereka dan langsung dihapus setelah diproses.",
        h5: "5. Keamanan & Enkripsi",
        p5: "Semua data yang dikirim ke dan dari Hanka AI dienkripsi dalam perjalanan menggunakan TLS 1.3. Data yang diam (at rest), termasuk database dan penyimpanan file, dienkripsi menggunakan standar industri AES-256. Kami secara teratur melakukan audit keamanan internal untuk mempertahankan standar kepatuhan tingkat ISO.",
        h6: "6. Retensi dan Penghapusan Data",
        p6: "Kami menyimpan data Tenant hanya selama Tenant mempertahankan langganan aktif atau sebagaimana diwajibkan oleh hukum. Setelah penghentian kontrak, atau atas permintaan eksplisit oleh Administrator Tenant, semua dokumen, embedding vektor, dan log obrolan terkait akan dihancurkan secara permanen dari server aktif dan cadangan kami dalam waktu 30 hari.",
        h7: "7. Hubungi Kami",
        p7: "Untuk pertanyaan mengenai Kebijakan Privasi ini, sub-prosesor, atau untuk menggunakan hak privasi data perusahaan Anda, silakan hubungi Petugas Perlindungan Data kami di privacy@hanka.ai."
    }
}

export default function PrivacyPolicy() {
    const navigate = useNavigate()
    const { i18n } = useTranslation()
    const { c } = useTheme()
    const t = content[i18n.language.startsWith('id') ? 'id' : 'en']

    useEffect(() => {
        window.scrollTo(0, 0)
    }, [])

    return (
        <div style={{ backgroundColor: c.bgAdmin, color: c.textMain, fontFamily: 'Inter, sans-serif', minHeight: '100vh', padding: '0 1rem', transition: 'background-color 0.25s, color 0.25s' }}>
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
                <h1 style={{ fontSize: '3rem', fontWeight: 300, letterSpacing: '-1px', margin: '0 0 1rem 0', color: c.textMain }}>{t.title_1} <span style={{fontWeight: 700}}>{t.title_2}</span></h1>
                <p style={{ color: c.textMuted, fontSize: '1.1rem', marginBottom: '3rem' }}>{t.updated}</p>

                <div style={{ background: c.accentSoftBg, border: '1px solid rgba(59, 130, 246, 0.25)', padding: '1.5rem', borderRadius: '1rem', marginBottom: '3rem', display: 'flex', alignItems: 'flex-start', gap: '1.5rem' }}>
                    <Shield size={32} color="#3b82f6" style={{ flexShrink: 0, marginTop: '0.25rem' }} />
                    <div>
                        <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.2rem', color: c.accentText }}>{t.box_title}</h3>
                        <p style={{ margin: 0, color: c.textBody, lineHeight: 1.6 }}>{t.box_desc}</p>
                    </div>
                </div>

                <div className="legal-content">
                    <h2>{t.h1}</h2>
                    <p>{t.p1}</p>

                    <h2>{t.h2}</h2>
                    <ul>
                        <li><strong>Account Information:</strong> {t.li2_1}</li>
                        <li><strong>Enterprise Knowledge Base (RAG Data):</strong> {t.li2_2}</li>
                        <li><strong>Interaction Logs:</strong> {t.li2_3}</li>
                        <li><strong>Technical Data:</strong> {t.li2_4}</li>
                    </ul>

                    <h2>{t.h3}</h2>
                    <p>{t.p3}</p>
                    <ul>
                        <li>{t.li3_1}</li>
                        <li>{t.li3_2}</li>
                        <li>{t.li3_3}</li>
                    </ul>

                    <div style={{ background: c.bgCard, border: `1px solid ${c.border}`, padding: '1.5rem', borderRadius: '1rem', margin: '2rem 0', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <Lock size={24} color="#a855f7" />
                        <p style={{ margin: 0, color: c.textBody }}>{t.box2}</p>
                    </div>

                    <h2>{t.h4}</h2>
                    <p>{t.p4}</p>
                    <ul>
                        <li><strong>Data Residency (Sumobase):</strong> {t.li4_1}</li>
                        <li><strong>Vector Storage:</strong> {t.li4_2}</li>
                        <li><strong>LLM APIs:</strong> {t.li4_3}</li>
                    </ul>

                    <h2>{t.h5}</h2>
                    <p>{t.p5}</p>

                    <h2>{t.h6}</h2>
                    <p>{t.p6}</p>

                    <h2>{t.h7}</h2>
                    <p>{t.p7}</p>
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
