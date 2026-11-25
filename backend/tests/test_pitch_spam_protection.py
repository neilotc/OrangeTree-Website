# Pitch form spam protection: honeypot, min-fill-time, IP rate limit, turnstile, known 502 storage failure
import os
import uuid
import pytest
import requests
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv("/app/frontend/.env")
load_dotenv("/app/backend/.env")
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
PITCH = f"{BASE_URL}/api/pitch"

mongo = MongoClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]

PDF_BYTES = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"


def form(**over):
    d = {
        "name": "TEST_Founder", "email": "delivered@resend.dev", "company": "TEST_Co",
        "website": "", "sector": "AI", "stage": "Seed", "one_liner": "TEST one liner",
        "turnstile_token": "XXXX.DUMMY.TOKEN.XXXX", "fax_number": "", "elapsed_ms": "5000",
    }
    d.update(over)
    return d


def pdf():
    return {"deck": ("TEST_deck.pdf", PDF_BYTES, "application/pdf")}


def txt():
    # non-PDF deck: passes rate-limit + turnstile, then rejected with 400 (never stores / never emails)
    return {"deck": ("TEST_deck.txt", b"hello", "text/plain")}


@pytest.fixture
def test_ip():
    ip = f"203.0.113.{uuid.uuid4().int % 250 + 1}-{uuid.uuid4().hex[:6]}"
    yield ip
    mongo.pitch_attempts.delete_many({"ip": ip})


# Health
def test_health():
    r = requests.get(f"{BASE_URL}/api/health")
    assert r.status_code == 200 and r.json()["status"] == "ok"


# Honeypot trap: silent success, nothing stored
def test_honeypot_silent_success(test_ip):
    subs = mongo.pitch_submissions.count_documents({})
    att = mongo.pitch_attempts.count_documents({})
    r = requests.post(PITCH, data=form(fax_number="555-1234"), files=pdf(), headers={"X-Forwarded-For": test_ip})
    assert r.status_code == 200
    assert r.json()["status"] == "success"
    assert mongo.pitch_submissions.count_documents({}) == subs
    assert mongo.pitch_attempts.count_documents({}) == att


# Min fill time trap
def test_too_fast_silent_success(test_ip):
    subs = mongo.pitch_submissions.count_documents({})
    r = requests.post(PITCH, data=form(elapsed_ms="1200"), files=pdf(), headers={"X-Forwarded-For": test_ip})
    assert r.status_code == 200 and r.json()["status"] == "success"
    assert mongo.pitch_submissions.count_documents({}) == subs


def test_elapsed_missing_defaults_to_trap(test_ip):
    d = form()
    d.pop("elapsed_ms")
    r = requests.post(PITCH, data=d, files=pdf(), headers={"X-Forwarded-For": test_ip})
    assert r.status_code == 200 and r.json()["status"] == "success"


# Turnstile: empty token rejected
def test_empty_turnstile_token_rejected(test_ip):
    r = requests.post(PITCH, data=form(turnstile_token=""), files=txt(), headers={"X-Forwarded-For": test_ip})
    assert r.status_code == 400
    assert "verification" in r.json()["detail"].lower()


# Non-pdf rejected server side
def test_non_pdf_rejected(test_ip):
    r = requests.post(PITCH, data=form(), files=txt(), headers={"X-Forwarded-For": test_ip})
    assert r.status_code == 400
    assert "pdf" in r.json()["detail"].lower()


# Rate limit: 4th attempt within hour -> 429
def test_rate_limit_429(test_ip):
    codes = []
    for _ in range(4):
        r = requests.post(PITCH, data=form(), files=txt(), headers={"X-Forwarded-For": test_ip})
        codes.append(r.status_code)
    print("codes", codes)
    assert codes[:3] == [400, 400, 400]
    assert codes[3] == 429
    stored = mongo.pitch_attempts.count_documents({"ip": test_ip})
    assert stored == 3


# Which IP does backend record (is X-Forwarded-For client-spoofable through ingress?)
def test_xff_spoofable(test_ip):
    requests.post(PITCH, data=form(), files=txt(), headers={"X-Forwarded-For": test_ip})
    rec = mongo.pitch_attempts.find_one({"ip": test_ip})
    print("recorded spoofed ip?", bool(rec))
    # documents the finding; spoofed IP being recorded == rate-limit bypass
    assert rec is None, "Rate limit keyed on client-controlled X-Forwarded-For first hop (bypassable)"


# Known: valid submission -> 502 storage failure (stale key). No email is sent because it fails before emails.
def test_valid_submission_known_502(test_ip):
    r = requests.post(PITCH, data=form(), files=pdf(), headers={"X-Forwarded-For": test_ip})
    if r.status_code == 200:
        pid = r.json().get("id")
        mongo.pitch_submissions.delete_one({"id": pid, "company": "TEST_Co"})
    assert r.status_code == 502
    # NOTE: through the public edge (Cloudflare) the origin 502 JSON body is replaced by an HTML error page
    print("content-type:", r.headers.get("content-type"))
