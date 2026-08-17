import resend
from app.config import settings
import logging

logger = logging.getLogger(__name__)
resend.api_key = getattr(settings, "RESEND_API_KEY", None)

def send_admin_notification(admin_email: str, new_user_name: str, tenant_name: str):
    if not resend.api_key:
        logger.info(f"Skipping email to {admin_email}: No RESEND_API_KEY set")
        return
        
    # Validation to prevent crash if username is not an email
    if "@" not in admin_email:
        logger.info(f"Skipping email, {admin_email} is not a valid email address.")
        return
        
    try:
        html_content = f"""
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
            <h2 style="color: #0f172a;">Permintaan Akses Pengguna Baru</h2>
            <p>Pengguna baru dengan username <strong>{new_user_name}</strong> baru saja mendaftar untuk bergabung dengan ruang kerja <strong>{tenant_name}</strong>.</p>
            <p>Silakan masuk ke Dashboard Admin Hanka Enterprise Anda untuk menyetujui (Approve) atau menolak (Reject) permintaan ini.</p>
            <hr style="border: 1px solid #eee; margin: 20px 0;">
            <p style="font-size: 12px; color: #888;">Email ini di-generate otomatis oleh sistem Hanka RAG.</p>
        </div>
        """
        r = resend.Emails.send({
            "from": "Hanka Enterprise <onboarding@resend.dev>",
            "to": admin_email,
            "subject": f"Member Baru: {new_user_name} menunggu persetujuan",
            "html": html_content
        })
        logger.info(f"Resend admin notification sent: {r}")
    except Exception as e:
        logger.error(f"Failed to send admin email: {e}")

def send_user_approval_notification(user_email: str, status: str, tenant_name: str):
    if not resend.api_key:
        logger.info(f"Skipping email to {user_email}: No RESEND_API_KEY set")
        return
        
    if "@" not in user_email:
        logger.info(f"Skipping email, {user_email} is not a valid email address.")
        return

    try:
        status_id = "Disetujui (Approved)" if status == "approved" else "Ditolak (Rejected)"
        color = "#16a34a" if status == "approved" else "#dc2626"
        
        html_content = f"""
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
            <h2 style="color: #0f172a;">Update Status Akun Anda</h2>
            <p>Permintaan Anda untuk bergabung dengan ruang kerja <strong>{tenant_name}</strong> telah <strong style="color:{color};">{status_id}</strong> oleh Administrator.</p>
        """
        if status == "approved":
            html_content += """
            <p>Anda sekarang sudah bisa masuk (log in) dan mulai menggunakan asisten AI Hanka Enterprise.</p>
            <a href="https://hanka-rag.com/login" style="display: inline-block; padding: 10px 20px; background: #2563eb; color: white; text-decoration: none; border-radius: 5px; margin-top: 10px;">Masuk ke Aplikasi</a>
            """
            
        html_content += """
            <hr style="border: 1px solid #eee; margin: 20px 0;">
            <p style="font-size: 12px; color: #888;">Email ini di-generate otomatis oleh sistem Hanka RAG.</p>
        </div>
        """
        r = resend.Emails.send({
            "from": "Hanka Enterprise <onboarding@resend.dev>",
            "to": user_email,
            "subject": f"Status Akun {tenant_name}: {status_id}",
            "html": html_content
        })
        logger.info(f"Resend user notification sent: {r}")
    except Exception as e:
        logger.error(f"Failed to send user email: {e}")
