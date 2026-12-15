import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  X, CheckCircle2, CreditCard, QrCode, Building2, Wallet,
  Copy, Check, ShieldCheck, ArrowRight, ArrowLeft, Download, Sparkles, Tag, Clock
} from 'lucide-react';
import { formatIDR, PROMO_CODES } from '../data/pricingPlans';
import { useTheme } from '../context/ThemeContext';

const BANKS = [
  { id: 'BCA', name: 'BCA Virtual Account', prefix: '88010' },
  { id: 'MANDIRI', name: 'Mandiri Virtual Account', prefix: '89022' },
  { id: 'BNI', name: 'BNI Virtual Account', prefix: '82410' }
];

const EWALLETS = [
  { id: 'GOPAY', name: 'GoPay' },
  { id: 'OVO', name: 'OVO' },
  { id: 'DANA', name: 'DANA' }
];

function SimulatedQR({ seed }) {
  // Deterministic 11x11 pattern for realistic QRIS preview
  const cells = [];
  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 11; c++) {
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c > 7;
      const inBottomLeft = r > 7 && c < 3;
      const isCorner = inTopLeft || inTopRight || inBottomLeft;
      const hash = ((r * 13 + c * 7 + seed.length * 17) % 5);
      const filled = isCorner ? !(r === 1 && c === 1) && !(r === 1 && c === 9) && !(r === 9 && c === 1) : hash < 2;
      if (filled) {
        cells.push(<rect key={`${r}-${c}`} x={c * 12 + 8} y={r * 12 + 8} width="10" height="10" rx="1.5" fill="#0f172a" />);
      }
    }
  }
  return (
    <svg width="148" height="148" viewBox="0 0 148 148" style={{ background: '#fff', borderRadius: '10px', padding: '4px' }}>
      {cells}
    </svg>
  );
}

export default function DummyCheckoutModal({
  isOpen,
  onClose,
  plan,
  billingCycle = 'monthly',
  defaultCompanyName = '',
  defaultTenantId = '',
  defaultEmail = '',
  isAuthenticatedUpgrade = false,
  onPaymentSuccess = null
}) {
  const { i18n } = useTranslation();
  const { c, isLight } = useTheme();
  const isId = i18n.language.startsWith('id');
  const navigate = useNavigate();

  const [step, setStep] = useState('details'); // details | payment | receipt
  const [companyName, setCompanyName] = useState(defaultCompanyName);
  const [email, setEmail] = useState(defaultEmail);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoMsg, setPromoMsg] = useState('');

  const [paymentChannel, setPaymentChannel] = useState('qris'); // qris | va | ewallet
  const [selectedBank, setSelectedBank] = useState('BCA');
  const [selectedWallet, setSelectedWallet] = useState('GOPAY');
  const [isProcessing, setIsProcessing] = useState(false);
  const [copiedVa, setCopiedVa] = useState(false);
  const [countdown, setCountdown] = useState(900); // 15 minutes
  const [invoice, setInvoice] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setStep('details');
      setCompanyName(defaultCompanyName || '');
      setEmail(defaultEmail || '');
      setPromoMsg('');
      setAppliedPromo(null);
      setPromoInput('');
      setIsProcessing(false);
      setCountdown(900);
      setInvoice(null);
    }
  }, [isOpen, plan, defaultCompanyName, defaultEmail]);

  useEffect(() => {
    if (!isOpen || step !== 'payment') return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, step]);

  if (!isOpen || !plan) return null;

  const isYearly = billingCycle === 'yearly';
  const unitPrice = isYearly ? plan.yearlyPrice : plan.monthlyPrice;
  const multiplier = isYearly ? 12 : 1;
  const subtotal = unitPrice * multiplier;
  const discountAmount = appliedPromo ? Math.round((subtotal * appliedPromo.discountPercent) / 100) : 0;
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const taxAmount = afterDiscount > 0 ? Math.round(afterDiscount * 0.11) : 0;
  const totalAmount = afterDiscount + taxAmount;

  const currentBankObj = BANKS.find((b) => b.id === selectedBank) || BANKS[0];
  const simulatedVaNumber = `${currentBankObj.prefix}0812${String(Math.max(100000, (companyName.length * 13579) % 899999 + 100000))}`;

  const formatCountdown = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (PROMO_CODES[code]) {
      setAppliedPromo({ code, ...PROMO_CODES[code] });
      setPromoMsg(isId ? `Kode ${code} berhasil diterapkan (${PROMO_CODES[code].discountPercent}% OFF)` : `Promo ${code} applied (${PROMO_CODES[code].discountPercent}% OFF)`);
    } else {
      setAppliedPromo(null);
      setPromoMsg(isId ? 'Kode promo tidak ditemukan. Coba: UMKM20, KAMPUS50, HANKA10' : 'Invalid code. Try: UMKM20, KAMPUS50, HANKA10');
    }
  };

  const handleProceedToPayment = (e) => {
    e.preventDefault();
    if (totalAmount === 0) {
      finalizeDummyTransaction('FREE_TRIAL');
    } else {
      setStep('payment');
    }
  };

  const finalizeDummyTransaction = async (forcedMethod = null) => {
    setIsProcessing(true);
    const methodLabel =
      forcedMethod === 'FREE_TRIAL'
        ? 'Aktivasi Gratis (Trial)'
        : paymentChannel === 'qris'
        ? 'QRIS Instan (Simulasi)'
        : paymentChannel === 'va'
        ? `${currentBankObj.name} (Simulasi)`
        : `E-Wallet ${selectedWallet} (Simulasi)`;

    const resolvedTenantId = defaultTenantId || (companyName || 'demo_workspace').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'demo_workspace';
    const invoiceData = {
      invoice_id: `INV-HNK-${Date.now().toString().slice(-6)}`,
      plan_id: plan.id,
      plan_name: plan.name,
      billing_cycle: billingCycle,
      company_name: companyName || 'Demo Workspace',
      tenant_id: resolvedTenantId,
      email: email || 'admin@perusahaan.com',
      subtotal,
      discount: discountAmount,
      promo_code: appliedPromo?.code || null,
      tax: taxAmount,
      total: totalAmount,
      payment_method: methodLabel,
      status: 'PAID (SIMULATED)',
      paid_at: new Date().toISOString()
    };

    // Simulate gateway verification latency + optionally notify backend if available
    await new Promise((resolve) => setTimeout(resolve, 1100));

    try {
      const apiBase = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin);
      await fetch(`${apiBase}/billing/simulate-checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invoiceData)
      }).catch(() => {});
    } catch {
      // Non-blocking in prototype mode
    }

    // Store locally so onboarding & dashboard can reflect active plan
    const existing = JSON.parse(localStorage.getItem('hanka_demo_invoices') || '[]');
    localStorage.setItem('hanka_demo_invoices', JSON.stringify([invoiceData, ...existing]));
    if (!isAuthenticatedUpgrade) {
      localStorage.setItem('hanka_pending_checkout', JSON.stringify(invoiceData));
    }

    setInvoice(invoiceData);
    setIsProcessing(false);
    setStep('receipt');
    if (onPaymentSuccess) {
      onPaymentSuccess(invoiceData);
    }
  };

  const handleCopyVa = () => {
    navigator.clipboard.writeText(simulatedVaNumber);
    setCopiedVa(true);
    setTimeout(() => setCopiedVa(false), 2000);
  };

  const handleDownloadReceipt = () => {
    if (!invoice) return;
    const text = [
      '========================================',
      '        HANKA ENTERPRISE AI RAG         ',
      '      BUKTI PEMBAYARAN (SIMULASI)       ',
      '========================================',
      `No. Invoice   : ${invoice.invoice_id}`,
      `Tanggal       : ${new Date(invoice.paid_at).toLocaleString('id-ID')}`,
      `Status        : ${invoice.status}`,
      '----------------------------------------',
      `Perusahaan    : ${invoice.company_name}`,
      `Workspace ID  : ${invoice.tenant_id}`,
      `Email Admin   : ${invoice.email}`,
      `Paket         : ${invoice.plan_name} (${invoice.billing_cycle === 'yearly' ? 'Tahunan' : 'Bulanan'})`,
      `Metode Bayar  : ${invoice.payment_method}`,
      '----------------------------------------',
      `Subtotal      : ${formatIDR(invoice.subtotal)}`,
      `Diskon        : -${formatIDR(invoice.discount)}`,
      `PPN (11%)     : ${formatIDR(invoice.tax)}`,
      `TOTAL BAYAR   : ${formatIDR(invoice.total)}`,
      '========================================',
      'Catatan: Dokumen ini adalah bukti transaksi',
      'simulasi untuk prototype kewirausahaan.'
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoice.invoice_id}.txt`;
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    a.remove();
  };

  const handleContinueToLogin = () => {
    onClose();
    if (!isAuthenticatedUpgrade) {
      navigate('/login');
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: c.bgOverlay, backdropFilter: 'blur(8px)',
      zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
    }}>
      <div style={{
        background: c.bgModal, border: `1px solid ${c.border}`, borderRadius: '16px',
        width: '100%', maxWidth: '640px', maxHeight: '92vh', overflowY: 'auto',
        boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.35)', color: c.textMain, position: 'relative'
      }}>
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.75rem', borderBottom: `1px solid ${c.border}`,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          position: 'sticky', top: 0, background: c.bgModal, zIndex: 10
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: c.accentText, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              <Sparkles size={14} /> {isId ? 'Simulasi Pembayaran (Dummy Gateway)' : 'Simulated Payment (Dummy Gateway)'}
            </div>
            <h3 style={{ margin: '0.25rem 0 0 0', fontSize: '1.25rem', fontWeight: 600, color: c.textMain }}>
              {step === 'details' && (isId ? `Checkout Paket ${plan.name}` : `Checkout ${plan.name} Plan`)}
              {step === 'payment' && (isId ? 'Pilih Metode Pembayaran' : 'Choose Payment Method')}
              {step === 'receipt' && (isId ? 'Pembayaran Berhasil!' : 'Payment Confirmed!')}
            </h3>
          </div>
          <button onClick={onClose} style={{ background: c.bgSubtle, border: `1px solid ${c.border}`, color: c.textMuted, width: '34px', height: '34px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '1.75rem' }}>
          {step === 'details' && (
            <form onSubmit={handleProceedToPayment} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Plan Summary Card */}
              <div style={{ background: c.accentSoftBg, border: '1px solid rgba(59, 130, 246, 0.28)', borderRadius: '12px', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '1.05rem', color: c.textMain }}>
                    Hanka {plan.name} ({isYearly ? (isId ? 'Tahunan' : 'Yearly') : (isId ? 'Bulanan' : 'Monthly')})
                  </div>
                  <div style={{ fontSize: '0.82rem', color: c.textMuted, marginTop: '0.2rem' }}>
                    {plan.quotas.users === -1 ? 'Unlimited' : `${plan.quotas.users} User`} • {plan.quotas.documents === -1 ? 'Unlimited Dokumen' : `${plan.quotas.documents} Dokumen`} • {plan.quotas.queries.toLocaleString('id-ID')} Query/bln
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: c.accentText }}>{formatIDR(unitPrice)}</div>
                  <div style={{ fontSize: '0.75rem', color: c.textMuted }}>{isId ? '/bulan' : '/month'}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }} className="checkout-form-grid">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: c.textBody, marginBottom: '0.4rem' }}>
                    {isId ? 'Nama Perusahaan / Workspace' : 'Company / Workspace Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Contoh: Klinik Sehat Nusantara"
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: c.bgInputSolid, border: `1px solid ${c.borderStrong}`, color: c.textMain, fontSize: '0.9rem', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: c.textBody, marginBottom: '0.4rem' }}>
                    {isId ? 'Email Admin Perusahaan' : 'Admin Work Email'}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@perusahaan.com"
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: c.bgInputSolid, border: `1px solid ${c.borderStrong}`, color: c.textMain, fontSize: '0.9rem', outline: 'none' }}
                  />
                </div>
              </div>

              {/* Promo Code */}
              {subtotal > 0 && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: c.textBody, marginBottom: '0.4rem' }}>
                    {isId ? 'Kode Promo (Opsional — coba: UMKM20 atau KAMPUS50)' : 'Promo Code (Optional — try: UMKM20 or KAMPUS50)'}
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                      <Tag size={15} color={c.textMuted} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="UMKM20"
                        style={{ width: '100%', padding: '0.7rem 0.75rem 0.7rem 2.2rem', borderRadius: '8px', background: c.bgInputSolid, border: `1px solid ${c.borderStrong}`, color: c.textMain, fontSize: '0.88rem', outline: 'none', textTransform: 'uppercase' }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      style={{ padding: '0 1.1rem', borderRadius: '8px', background: c.bgSubtle, border: `1px solid ${c.borderStrong}`, color: c.textMain, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer' }}
                    >
                      {isId ? 'Pakai' : 'Apply'}
                    </button>
                  </div>
                  {promoMsg && (
                    <div style={{ fontSize: '0.78rem', marginTop: '0.4rem', color: appliedPromo ? '#10b981' : '#ef4444' }}>
                      {promoMsg}
                    </div>
                  )}
                </div>
              )}

              {/* Price Breakdown */}
              <div style={{ background: c.bgSubtle, borderRadius: '10px', padding: '1rem 1.25rem', border: `1px solid ${c.border}`, display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: c.textMuted }}>
                  <span>Subtotal ({isYearly ? '12 Bulan' : '1 Bulan'})</span>
                  <span>{formatIDR(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981' }}>
                    <span>Diskon ({appliedPromo?.code})</span>
                    <span>-{formatIDR(discountAmount)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', color: c.textMuted }}>
                  <span>PPN (11%)</span>
                  <span>{formatIDR(taxAmount)}</span>
                </div>
                <div style={{ borderTop: `1px solid ${c.border}`, paddingTop: '0.6rem', marginTop: '0.25rem', display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.08rem', color: c.textMain }}>
                  <span>{isId ? 'Total Pembayaran' : 'Total Due'}</span>
                  <span style={{ color: c.accentText }}>{formatIDR(totalAmount)}</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.8rem', color: c.textBody, background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.25)', padding: '0.75rem 1rem', borderRadius: '8px' }}>
                <ShieldCheck size={18} color="#10b981" style={{ flexShrink: 0 }} />
                <span>
                  {isId
                    ? 'Mode Prototype Kewirausahaan: Tidak ada penagihan kartu atau saldo sungguhan.'
                    : 'Entrepreneurship Prototype Mode: Simulated payment only, no real charges.'}
                </span>
              </div>

              <button
                type="submit"
                disabled={isProcessing}
                style={{
                  width: '100%', padding: '0.9rem', borderRadius: '8px', border: 'none',
                  background: '#2563eb', color: '#fff', fontWeight: 600, fontSize: '0.98rem',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
                }}
              >
                {totalAmount === 0
                  ? (isId ? 'Aktifkan Paket Gratis Sekarang' : 'Activate Free Plan')
                  : (isId ? 'Lanjut ke Pembayaran' : 'Continue to Payment')}
                <ArrowRight size={17} />
              </button>
            </form>
          )}

          {step === 'payment' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: c.bgSubtle, padding: '0.85rem 1rem', borderRadius: '10px', border: `1px solid ${c.border}` }}>
                <div>
                  <div style={{ fontSize: '0.78rem', color: c.textMuted }}>{isId ? 'Total Tagihan' : 'Total Amount'}</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: c.accentText }}>{formatIDR(totalAmount)}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: '#d97706', background: 'rgba(245, 158, 11, 0.14)', padding: '0.35rem 0.7rem', borderRadius: '99px', fontWeight: 600 }}>
                  <Clock size={14} /> {formatCountdown(countdown)}
                </div>
              </div>

              {/* Channel Tabs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem' }}>
                {[
                  { id: 'qris', label: 'QRIS', icon: QrCode },
                  { id: 'va', label: 'Virtual Account', icon: Building2 },
                  { id: 'ewallet', label: 'E-Wallet', icon: Wallet }
                ].map((ch) => {
                  const Icon = ch.icon;
                  const active = paymentChannel === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setPaymentChannel(ch.id)}
                      style={{
                        padding: '0.75rem 0.5rem', borderRadius: '10px', cursor: 'pointer',
                        background: active ? c.accentSoftBg : c.bgSubtle,
                        border: active ? '1px solid #3b82f6' : `1px solid ${c.border}`,
                        color: active ? c.textMain : c.textMuted, fontWeight: 600, fontSize: '0.85rem',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem'
                      }}
                    >
                      <Icon size={18} color={active ? c.accentText : c.textMuted} />
                      {ch.label}
                    </button>
                  );
                })}
              </div>

              {/* Channel Details */}
              <div style={{ background: c.bgSubtle, border: `1px solid ${c.border}`, borderRadius: '12px', padding: '1.25rem', textAlign: 'center' }}>
                {paymentChannel === 'qris' && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600, color: c.textMain }}>QRIS — HANKA AI ENTERPRISE</div>
                    <div style={{ border: `1px solid ${c.border}`, borderRadius: '12px', padding: '4px', background: '#fff' }}>
                      <SimulatedQR seed={companyName || plan.id} />
                    </div>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: c.textMuted, maxWidth: '360px' }}>
                      {isId
                        ? 'Ini adalah QRIS simulasi. Klik tombol "Simulasikan Pembayaran Berhasil" di bawah untuk mengaktifkan paket.'
                        : 'Simulated QRIS code. Click "Simulate Payment Success" below to complete checkout.'}
                    </p>
                  </div>
                )}

                {paymentChannel === 'va' && (
                  <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      {BANKS.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBank(b.id)}
                          style={{
                            flex: 1, padding: '0.5rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem',
                            background: selectedBank === b.id ? '#2563eb' : c.bgModal,
                            color: selectedBank === b.id ? '#fff' : c.textMain, border: `1px solid ${c.border}`
                          }}
                        >
                          {b.id}
                        </button>
                      ))}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.78rem', color: c.textMuted, marginBottom: '0.25rem' }}>{currentBankObj.name}</div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: c.bgInputSolid, padding: '0.75rem 1rem', borderRadius: '8px', border: `1px solid ${c.borderStrong}` }}>
                        <code style={{ fontSize: '1.08rem', fontWeight: 700, color: c.accentText, letterSpacing: '1px' }}>{simulatedVaNumber}</code>
                        <button type="button" onClick={handleCopyVa} style={{ background: 'transparent', border: 'none', color: copiedVa ? '#10b981' : c.textMuted, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}>
                          {copiedVa ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy</>}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {paymentChannel === 'ewallet' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      {EWALLETS.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setSelectedWallet(w.id)}
                          style={{
                            flex: 1, padding: '0.6rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem',
                            background: selectedWallet === w.id ? '#10b981' : c.bgModal,
                            color: selectedWallet === w.id ? '#fff' : c.textMain, border: `1px solid ${c.border}`
                          }}
                        >
                          {w.name}
                        </button>
                      ))}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: c.textMuted }}>
                      {isId
                        ? `Simulasi otorisasi pembayaran instan melalui aplikasi ${selectedWallet} untuk ${companyName || 'Workspace Anda'}.`
                        : `Simulated instant ${selectedWallet} payment authorization for ${companyName || 'your workspace'}.`}
                    </p>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  disabled={isProcessing}
                  style={{ flex: 1, padding: '0.85rem', borderRadius: '8px', background: 'transparent', border: `1px solid ${c.borderStrong}`, color: c.textMain, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontWeight: 500 }}
                >
                  <ArrowLeft size={16} /> {isId ? 'Kembali' : 'Back'}
                </button>
                <button
                  type="button"
                  onClick={() => finalizeDummyTransaction()}
                  disabled={isProcessing}
                  style={{ flex: 2, padding: '0.85rem', borderRadius: '8px', background: '#10b981', border: 'none', color: '#fff', cursor: isProcessing ? 'wait' : 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                >
                  <CreditCard size={17} />
                  {isProcessing
                    ? (isId ? 'Memverifikasi...' : 'Verifying...')
                    : (isId ? 'Simulasikan Pembayaran Berhasil' : 'Simulate Payment Success')}
                </button>
              </div>
            </div>
          )}

          {step === 'receipt' && invoice && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', textAlign: 'center' }}>
              <div style={{ width: '58px', height: '58px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
                <CheckCircle2 size={32} color="#10b981" />
              </div>

              <div>
                <div style={{ display: 'inline-block', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '0.25rem 0.75rem', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                  {invoice.status}
                </div>
                <h4 style={{ margin: 0, fontSize: '1.3rem', color: c.textMain }}>
                  {isId ? `Paket ${invoice.plan_name} Siap Digunakan` : `${invoice.plan_name} Plan Activated`}
                </h4>
                <p style={{ margin: '0.35rem 0 0 0', fontSize: '0.85rem', color: c.textMuted }}>
                  Invoice #{invoice.invoice_id}
                </p>
              </div>

              <div style={{ textAlign: 'left', background: c.bgSubtle, border: `1px solid ${c.border}`, borderRadius: '10px', padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.86rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: c.textMuted }}>{isId ? 'Perusahaan' : 'Company'}</span>
                  <strong style={{ color: c.textMain }}>{invoice.company_name}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: c.textMuted }}>Workspace ID</span>
                  <code style={{ color: c.accentText }}>{invoice.tenant_id}</code>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: c.textMuted }}>{isId ? 'Metode' : 'Method'}</span>
                  <span style={{ color: c.textBody }}>{invoice.payment_method}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px solid ${c.border}`, paddingTop: '0.55rem', marginTop: '0.2rem' }}>
                  <span style={{ color: c.textMuted }}>{isId ? 'Total Dibayar' : 'Amount Paid'}</span>
                  <strong style={{ color: '#10b981', fontSize: '1rem' }}>{formatIDR(invoice.total)}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleDownloadReceipt}
                  style={{ flex: 1, minWidth: '160px', padding: '0.85rem', borderRadius: '8px', background: c.bgSubtle, border: `1px solid ${c.borderStrong}`, color: c.textMain, cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
                >
                  <Download size={16} /> {isId ? 'Download Struk' : 'Download Receipt'}
                </button>
                <button
                  type="button"
                  onClick={handleContinueToLogin}
                  style={{ flex: 1, minWidth: '180px', padding: '0.85rem', borderRadius: '8px', background: '#2563eb', border: 'none', color: '#fff', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
                >
                  {isAuthenticatedUpgrade
                    ? (isId ? 'Kembali ke Dashboard' : 'Back to Dashboard')
                    : (isId ? 'Lanjut Buat Workspace' : 'Continue to Workspace')} <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      <style>{`
        @media (max-width: 600px) {
          .checkout-form-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
