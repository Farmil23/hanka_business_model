from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Header, status, BackgroundTasks
from pydantic import BaseModel
from typing import Optional
import bcrypt
from app.services.auth.client_manager import get_db_connection, get_password_hash
from app.services.auth.jwt_handler import create_access_token, verify_token
from app.services.billing.plans import activate_tenant_plan, get_plan_spec
from app.config import settings
import uuid

router = APIRouter(prefix="/auth", tags=["auth"])

class RegisterRequest(BaseModel):
    username: str
    password: str
    tenant_id: str
    tenant_name: Optional[str] = None
    email: Optional[str] = None
    role: str = "regular_user"
    plan_id: Optional[str] = "starter"
    billing_cycle: Optional[str] = "monthly"

class LoginRequest(BaseModel):
    username: str
    password: str

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

class ForgotPasswordRequest(BaseModel):
    username: str

class ResetPasswordRequest(BaseModel):
    username: str
    reset_code: str
    new_password: str

def _get_auth_user(authorization: str = Header(...)):
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid token format")
    token = authorization.split(" ")[1]
    user = verify_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")
    return user

@router.post("/register")
def register(request: RegisterRequest, background_tasks: BackgroundTasks):
    print("DEBUG: Register endpoint hit", flush=True)
    try:
        print("DEBUG: Getting db connection", flush=True)
        with get_db_connection() as conn:
            print("DEBUG: Got db connection", flush=True)
            with conn.cursor() as cur:
                print("DEBUG: Checking if username exists", flush=True)
                cur.execute("SELECT id FROM users WHERE username = %s", (request.username,))
                print("DEBUG: Username check done", flush=True)
                if cur.fetchone():
                    raise HTTPException(status_code=400, detail="Username already registered")
                
                # Check if tenant exists
                cur.execute("SELECT id FROM tenants WHERE id = %s", (request.tenant_id,))
                existing_tenant = cur.fetchone()
                initial_status = "pending"
                created_new_tenant = False
                if not existing_tenant:
                    if request.role == "tenant_admin":
                        api_key = f"sk-rag-{uuid.uuid4().hex}"
                        t_name = request.tenant_name if request.tenant_name else request.tenant_id
                        spec = get_plan_spec(request.plan_id or "starter")
                        cycle = "yearly" if request.billing_cycle == "yearly" else "monthly"
                        cur.execute(
                            "INSERT INTO tenants (id, name, api_key, plan_id, billing_cycle, subscription_status) VALUES (%s, %s, %s, %s, %s, %s)",
                            (request.tenant_id, t_name, api_key, spec["id"], cycle, "active")
                        )
                        # Brand-new workspace owner can log into their dashboard right away
                        initial_status = "approved"
                        created_new_tenant = True
                    else:
                        raise HTTPException(status_code=400, detail="Tenant ID does not exist")
                
                hashed_pwd = get_password_hash(request.password)
                
                is_local = getattr(settings, "USE_LOCAL_DB", False)
                if is_local:
                    cur.execute(
                        "INSERT INTO users (username, password_hash, tenant_id, role, status) VALUES (%s, %s, %s, %s, %s)",
                        (request.username, hashed_pwd, request.tenant_id, request.role, initial_status)
                    )
                    new_user_id = cur.lastrowid
                else:
                    cur.execute(
                        "INSERT INTO users (username, password_hash, tenant_id, role, status) VALUES (%s, %s, %s, %s, %s) RETURNING id",
                        (request.username, hashed_pwd, request.tenant_id, request.role, initial_status)
                    )
                    new_user_id = cur.fetchone()[0]

                if created_new_tenant:
                    # Link any pre-signup checkout transaction by email to the finalized tenant_id
                    if request.email:
                        cur.execute(
                            "UPDATE transactions SET tenant_id = %s WHERE email = %s",
                            (request.tenant_id, request.email)
                        )
                
        if created_new_tenant:
            activate_tenant_plan(request.tenant_id, request.plan_id or "starter", request.billing_cycle or "monthly")

        msg = (
            "Workspace created and account activated! You can log in now."
            if initial_status == "approved"
            else "Registration successful. Please wait for an admin to approve your account."
        )
        return {"message": msg, "user_id": new_user_id, "status": initial_status, "tenant_id": request.tenant_id}
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@router.post("/login")
def login(request: LoginRequest):
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT password_hash, role, tenant_id, status FROM users WHERE username = %s", (request.username,))
                user = cur.fetchone()
                
                if not user or not bcrypt.checkpw(request.password.encode('utf-8'), user[0].encode('utf-8')):
                    raise HTTPException(status_code=401, detail="Incorrect username or password")
                
                role, tenant_id, user_status = user[1], user[2], user[3]
                
                if user_status == "pending":
                    raise HTTPException(status_code=403, detail="Akun Anda masih menunggu persetujuan (approval) dari Admin.")
                if user_status == "rejected":
                    raise HTTPException(status_code=403, detail="Akun Anda telah ditolak.")
                
                # Generate JWT
                access_token = create_access_token(data={"sub": request.username, "role": role, "tenant_id": tenant_id})
                
                return {
                    "access_token": access_token, 
                    "token_type": "bearer",
                    "role": role,
                    "tenant_id": tenant_id,
                    "username": request.username
                }
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@router.post("/demo")
def create_demo_session():
    try:
        demo_username = f"demo_{uuid.uuid4().hex[:8]}@enterprise.com"
        demo_password = "demo"
        hashed_pwd = get_password_hash(demo_password)
        tenant_id = "demo_company"
        role = "regular_user"
        
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT id FROM tenants WHERE id = %s", (tenant_id,))
                if not cur.fetchone():
                    api_key = f"sk-rag-{uuid.uuid4().hex}"
                    cur.execute(
                        "INSERT INTO tenants (id, name, api_key) VALUES (%s, %s, %s)",
                        (tenant_id, "Enterprise Demo", api_key)
                    )
                
                is_local = getattr(settings, "USE_LOCAL_DB", False)
                if is_local:
                    cur.execute(
                        "INSERT INTO users (username, password_hash, tenant_id, role, status) VALUES (%s, %s, %s, %s, %s)",
                        (demo_username, hashed_pwd, tenant_id, role, "approved")
                    )
                else:
                    cur.execute(
                        "INSERT INTO users (username, password_hash, tenant_id, role, status) VALUES (%s, %s, %s, %s, %s) RETURNING id",
                        (demo_username, hashed_pwd, tenant_id, role, "approved")
                    )
                    
        access_token = create_access_token(data={"sub": demo_username, "role": role, "tenant_id": tenant_id})
        
        return {
            "access_token": access_token, 
            "token_type": "bearer",
            "role": role,
            "tenant_id": tenant_id,
            "username": demo_username
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


@router.get("/me")
def get_my_profile(user: dict = Depends(_get_auth_user)):
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT u.username, u.role, u.tenant_id, u.status, t.name FROM users u LEFT JOIN tenants t ON u.tenant_id = t.id WHERE u.username = %s",
                    (user["username"],)
                )
                row = cur.fetchone()
                if not row:
                    raise HTTPException(status_code=404, detail="User not found")
                return {
                    "username": row[0],
                    "role": row[1],
                    "tenant_id": row[2],
                    "status": row[3],
                    "tenant_name": row[4] or row[2]
                }
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


@router.post("/change-password")
def change_password(req: ChangePasswordRequest, user: dict = Depends(_get_auth_user)):
    if len(req.new_password or "") < 4:
        raise HTTPException(status_code=400, detail="New password must be at least 4 characters.")
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT password_hash FROM users WHERE username = %s", (user["username"],))
                row = cur.fetchone()
                if not row:
                    raise HTTPException(status_code=404, detail="User not found")
                if not bcrypt.checkpw(req.current_password.encode("utf-8"), row[0].encode("utf-8")):
                    raise HTTPException(status_code=400, detail="Current password is incorrect.")
                new_hash = get_password_hash(req.new_password)
                cur.execute("UPDATE users SET password_hash = %s WHERE username = %s", (new_hash, user["username"]))
        return {"status": "success", "message": "Password updated successfully."}
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


@router.post("/forgot-password")
def forgot_password(req: ForgotPasswordRequest):
    username = (req.username or "").strip()
    if not username:
        raise HTTPException(status_code=400, detail="Username is required.")
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT username FROM users WHERE username = %s", (username,))
                if not cur.fetchone():
                    raise HTTPException(status_code=404, detail="Username not found.")
                reset_code = uuid.uuid4().hex[:6].upper()
                expires_at = datetime.utcnow() + timedelta(minutes=15)
                cur.execute("DELETE FROM password_resets WHERE username = %s", (username,))
                cur.execute(
                    "INSERT INTO password_resets (username, reset_code, expires_at) VALUES (%s, %s, %s)",
                    (username, reset_code, expires_at)
                )
        resp = {"status": "success", "message": "Reset code generated (valid for 15 minutes)."}
        if settings.is_prototype_mode or not getattr(settings, "RESEND_API_KEY", None):
            resp["demo_reset_code"] = reset_code
        return resp
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


@router.post("/reset-password")
def reset_password(req: ResetPasswordRequest):
    if len(req.new_password or "") < 4:
        raise HTTPException(status_code=400, detail="New password must be at least 4 characters.")
    username = (req.username or "").strip()
    code = (req.reset_code or "").strip().upper()
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT reset_code, expires_at FROM password_resets WHERE username = %s", (username,))
                row = cur.fetchone()
                if not row or row[0] != code:
                    raise HTTPException(status_code=400, detail="Invalid reset code.")
                exp = row[1]
                if isinstance(exp, str):
                    try:
                        exp = datetime.fromisoformat(exp)
                    except ValueError:
                        exp = datetime.strptime(exp.split(".")[0], "%Y-%m-%d %H:%M:%S")
                if exp < datetime.utcnow():
                    raise HTTPException(status_code=400, detail="Reset code has expired.")
                new_hash = get_password_hash(req.new_password)
                cur.execute("UPDATE users SET password_hash = %s WHERE username = %s", (new_hash, username))
                cur.execute("DELETE FROM password_resets WHERE username = %s", (username,))
        return {"status": "success", "message": "Password has been reset. You can log in now."}
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
