from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
import uuid
from app.services.auth.client_manager import get_db_connection
from app.services.billing.plans import PLAN_CATALOG, activate_tenant_plan, get_tenant_subscription
from app.routers.admin import get_current_user, require_super_admin

router = APIRouter(prefix="/billing", tags=["billing"])


class SimulateCheckoutRequest(BaseModel):
    invoice_id: Optional[str] = None
    tenant_id: str
    company_name: str
    email: str
    plan_id: str
    plan_name: str
    billing_cycle: str = "monthly"
    total: int = 0
    payment_method: str = "QRIS Instan (Simulasi)"
    status: str = "PAID (SIMULATED)"


@router.get("/plans")
def get_plans():
    return {"plans": list(PLAN_CATALOG.values())}


@router.post("/simulate-checkout")
def simulate_checkout(req: SimulateCheckoutRequest):
    invoice_id = req.invoice_id or f"INV-HNK-{uuid.uuid4().hex[:8].upper()}"
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO transactions (
                        invoice_id, tenant_id, company_name, email,
                        plan_id, plan_name, billing_cycle, amount, payment_method, status
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        invoice_id,
                        req.tenant_id,
                        req.company_name,
                        req.email,
                        req.plan_id,
                        req.plan_name,
                        req.billing_cycle,
                        req.total,
                        req.payment_method,
                        req.status,
                    ),
                )

        # If tenant already exists (in-app upgrade), activate the plan immediately
        activated = activate_tenant_plan(req.tenant_id, req.plan_id, req.billing_cycle)

        return {
            "status": "success",
            "invoice_id": invoice_id,
            "tenant_upgraded": activated,
            "message": "Simulated checkout recorded successfully.",
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Billing error: {str(e)}")


@router.get("/subscription")
def get_my_subscription(user: dict = Depends(get_current_user)):
    tenant_id = user["tenant_id"]
    try:
        sub = get_tenant_subscription(tenant_id)
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT invoice_id, tenant_id, company_name, email, plan_id,
                           plan_name, billing_cycle, amount, payment_method, status, created_at
                    FROM transactions
                    WHERE tenant_id = %s
                    ORDER BY created_at DESC
                    LIMIT 25
                    """,
                    (tenant_id,),
                )
                rows = cur.fetchall()
                txs = [
                    {
                        "invoice_id": r[0],
                        "tenant_id": r[1],
                        "company_name": r[2],
                        "email": r[3],
                        "plan_id": r[4],
                        "plan_name": r[5],
                        "billing_cycle": r[6],
                        "amount": r[7],
                        "payment_method": r[8],
                        "status": r[9],
                        "created_at": r[10],
                    }
                    for r in rows
                ]
        return {"subscription": sub, "transactions": txs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/transactions")
def list_transactions(user: dict = Depends(require_super_admin)):
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT invoice_id, tenant_id, company_name, email, plan_id,
                           plan_name, billing_cycle, amount, payment_method, status, created_at
                    FROM transactions
                    ORDER BY created_at DESC
                    LIMIT 100
                    """
                )
                rows = cur.fetchall()
                return {
                    "transactions": [
                        {
                            "invoice_id": r[0],
                            "tenant_id": r[1],
                            "company_name": r[2],
                            "email": r[3],
                            "plan_id": r[4],
                            "plan_name": r[5],
                            "billing_cycle": r[6],
                            "amount": r[7],
                            "payment_method": r[8],
                            "status": r[9],
                            "created_at": r[10],
                        }
                        for r in rows
                    ]
                }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/super/overview")
def super_billing_overview(user: dict = Depends(require_super_admin)):
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT id, name, plan_id, billing_cycle, subscription_status FROM tenants WHERE id != 'master'")
                tenant_rows = cur.fetchall()

                plan_counts = {"starter": 0, "business": 0, "enterprise": 0}
                estimated_mrr = 0
                paid_tenants = 0
                for _, _, p_id, cycle, sub_status in tenant_rows:
                    key = (p_id or "starter").lower()
                    if key not in plan_counts:
                        key = "starter"
                    plan_counts[key] += 1
                    if key != "starter" and (sub_status or "active") == "active":
                        paid_tenants += 1
                        spec = PLAN_CATALOG[key]
                        estimated_mrr += spec["yearly_price"] if cycle == "yearly" else spec["monthly_price"]

                cur.execute("SELECT COALESCE(SUM(amount), 0), COUNT(*) FROM transactions")
                tx_agg = cur.fetchone()
                total_revenue = int(tx_agg[0] or 0)
                total_transactions = int(tx_agg[1] or 0)

                cur.execute(
                    """
                    SELECT invoice_id, tenant_id, company_name, email, plan_id,
                           plan_name, billing_cycle, amount, payment_method, status, created_at
                    FROM transactions
                    ORDER BY created_at DESC
                    LIMIT 50
                    """
                )
                tx_rows = cur.fetchall()
                transactions = [
                    {
                        "invoice_id": r[0],
                        "tenant_id": r[1],
                        "company_name": r[2],
                        "email": r[3],
                        "plan_id": r[4],
                        "plan_name": r[5],
                        "billing_cycle": r[6],
                        "amount": r[7],
                        "payment_method": r[8],
                        "status": r[9],
                        "created_at": r[10],
                    }
                    for r in tx_rows
                ]

        return {
            "total_revenue": total_revenue,
            "estimated_mrr": estimated_mrr,
            "paid_tenants": paid_tenants,
            "total_transactions": total_transactions,
            "plan_distribution": [
                {"plan": "Starter", "count": plan_counts["starter"]},
                {"plan": "Business", "count": plan_counts["business"]},
                {"plan": "Enterprise", "count": plan_counts["enterprise"]},
            ],
            "transactions": transactions,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
