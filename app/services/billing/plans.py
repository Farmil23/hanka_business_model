from datetime import datetime, timedelta
from fastapi import HTTPException
from app.services.auth.client_manager import get_db_connection

PLAN_CATALOG = {
    "starter": {
        "id": "starter",
        "name": "Starter",
        "monthly_price": 0,
        "yearly_price": 0,
        "max_users": 3,
        "max_documents": 5,
        "max_queries": 100,
        "api_access": False,
    },
    "business": {
        "id": "business",
        "name": "Business",
        "monthly_price": 299000,
        "yearly_price": 239000,
        "max_users": 25,
        "max_documents": 100,
        "max_queries": 3000,
        "api_access": False,
    },
    "enterprise": {
        "id": "enterprise",
        "name": "Enterprise",
        "monthly_price": 999000,
        "yearly_price": 799000,
        "max_users": -1,
        "max_documents": -1,
        "max_queries": 25000,
        "api_access": True,
    },
}


def get_plan_spec(plan_id: str) -> dict:
    return PLAN_CATALOG.get((plan_id or "starter").lower(), PLAN_CATALOG["starter"])


def get_tenant_subscription(tenant_id: str) -> dict:
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, name, api_key, plan_id, billing_cycle, subscription_status, plan_expires_at FROM tenants WHERE id = %s",
                (tenant_id,),
            )
            row = cur.fetchone()
            if not row:
                plan = PLAN_CATALOG["starter"]
                return {
                    "tenant_id": tenant_id,
                    "tenant_name": tenant_id,
                    "api_key": None,
                    "plan_id": "starter",
                    "plan_name": plan["name"],
                    "billing_cycle": "monthly",
                    "subscription_status": "active",
                    "plan_expires_at": None,
                    "limits": {
                        "max_users": plan["max_users"],
                        "max_documents": plan["max_documents"],
                        "max_queries": plan["max_queries"],
                        "api_access": plan["api_access"],
                    },
                    "usage": {"users": 0, "documents": 0, "queries": 0},
                }

            plan_id = row[3] or ("enterprise" if tenant_id == "master" else "starter")
            plan = get_plan_spec(plan_id)

            cur.execute(
                "SELECT COUNT(*) FROM users WHERE tenant_id = %s AND status = 'approved'",
                (tenant_id,),
            )
            used_users = cur.fetchone()[0]

            cur.execute(
                "SELECT COUNT(*) FROM tenant_files WHERE tenant_id = %s",
                (tenant_id,),
            )
            used_documents = cur.fetchone()[0]

            cur.execute(
                "SELECT COUNT(*) FROM usage_logs WHERE tenant_id = %s",
                (tenant_id,),
            )
            used_queries = cur.fetchone()[0]

            return {
                "tenant_id": row[0],
                "tenant_name": row[1],
                "api_key": row[2] if plan["api_access"] or tenant_id == "master" else None,
                "plan_id": plan["id"],
                "plan_name": plan["name"],
                "billing_cycle": row[4] or "monthly",
                "subscription_status": row[5] or "active",
                "plan_expires_at": row[6],
                "limits": {
                    "max_users": plan["max_users"],
                    "max_documents": plan["max_documents"],
                    "max_queries": plan["max_queries"],
                    "api_access": plan["api_access"],
                },
                "usage": {
                    "users": used_users,
                    "documents": used_documents,
                    "queries": used_queries,
                },
            }


def activate_tenant_plan(tenant_id: str, plan_id: str, billing_cycle: str = "monthly") -> bool:
    plan = get_plan_spec(plan_id)
    cycle = "yearly" if billing_cycle == "yearly" else "monthly"
    days = 365 if cycle == "yearly" else 30
    expires_at = datetime.utcnow() + timedelta(days=days)

    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id FROM tenants WHERE id = %s", (tenant_id,))
            if not cur.fetchone():
                return False
            cur.execute(
                """
                UPDATE tenants
                SET plan_id = %s, billing_cycle = %s, subscription_status = 'active', plan_expires_at = %s
                WHERE id = %s
                """,
                (plan["id"], cycle, expires_at, tenant_id),
            )
            return True


def check_tenant_quota(tenant_id: str, resource: str):
    """Raises HTTP 402 if the tenant has reached its active plan limit for resource ('queries'|'documents'|'users')."""
    if not tenant_id or tenant_id == "master":
        return
    sub = get_tenant_subscription(tenant_id)
    limits = sub["limits"]
    usage = sub["usage"]

    mapping = {
        "queries": ("max_queries", "queries", "kuota query AI"),
        "documents": ("max_documents", "documents", "batas dokumen Knowledge Base"),
        "users": ("max_users", "users", "batas pengguna aktif"),
    }
    if resource not in mapping:
        return

    limit_key, usage_key, label = mapping[resource]
    limit_val = limits[limit_key]
    used_val = usage[usage_key]

    if limit_val != -1 and used_val >= limit_val:
        raise HTTPException(
            status_code=402,
            detail=f"Paket {sub['plan_name']} Anda telah mencapai {label} ({used_val}/{limit_val}). Silakan upgrade paket di menu Billing.",
        )
