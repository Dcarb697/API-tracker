from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from pathlib import Path
import httpx
import time
from datetime import datetime, timezone
import os
import json

app = FastAPI()

# Dynamically get the directory where this script is located
BASE_DIR = Path(__file__).parent.resolve()

# File to store targets (now points to the monitor folder)
TARGETS_FILE = BASE_DIR / "targets.json"

# Default targets (used if file doesn't exist)
DEFAULT_TARGETS = [
    {"name": "GitHub API", "url": "https://api.github.com"},
    {"name": "Google DNS", "url": "https://dns.google/resolve?name=google.com"},
    {"name": "Axum Test API", "url": "http://localhost:3000"}
]

def load_targets():
    """Load targets from JSON file or use defaults"""
    if os.path.exists(TARGETS_FILE):
        try:
            with open(TARGETS_FILE, "r") as f:
                targets = json.load(f)
                print(f"Loaded {len(targets)} targets from {TARGETS_FILE}")
                return targets
        except json.JSONDecodeError:
            print(f"Warning: {TARGETS_FILE} is corrupted, using defaults")
    
    print(f"No {TARGETS_FILE} found, using default targets")
    return DEFAULT_TARGETS.copy()

def save_targets(targets):
    """Save targets to JSON file"""
    with open(TARGETS_FILE, "w") as f:
        json.dump(targets, f, indent=2)
    print(f"Saved {len(targets)} targets to {TARGETS_FILE}")

# Initialize targets from file
TARGETS = load_targets()

class NewTarget(BaseModel):
    name: str
    url: str

class DeleteTarget(BaseModel):
    url: str

# Middleware to prevent caching of API endpoints
@app.middleware("http")
async def add_cache_headers(request: Request, call_next):
    response = await call_next(request)
    if request.url.path == "/api/status":
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response

@app.get("/api/status")
async def get_status():
    results = []
    headers = {"User-Agent": "API-Status-Monitor/1.0"}
    
    async with httpx.AsyncClient() as client:
        for target in TARGETS:
            start = time.time()
            try:
                response = await client.get(target["url"], timeout=5.0, headers=headers)
                status = "up" if response.status_code == 200 else "down"
                response_time = int((time.time() - start) * 1000)
            except:
                status = "down"
                response_time = -1
            results.append({
                "name": target["name"],
                "url": target["url"],
                "status": status,
                "response_time_ms": response_time,
                "last_checked": datetime.now(timezone.utc).isoformat(),
            })
    return results

@app.post("/api/targets")
async def add_target(target: NewTarget):
    if any(t["url"].lower() == target.url.lower() for t in TARGETS):
        return {"message": "URL is already being monitored.", "success": False}
    
    url = target.url if target.url.startswith("http") else f"https://{target.url}"
    
    TARGETS.append({"name": target.name, "url": url})
    save_targets(TARGETS)
    
    return {"message": f"Successfully added {target.name}!", "success": True}

@app.delete("/api/targets")
async def delete_target(target: DeleteTarget):
    global TARGETS
    initial_count = len(TARGETS)
    TARGETS = [t for t in TARGETS if t["url"] != target.url]
    
    if len(TARGETS) < initial_count:
        save_targets(TARGETS)
        return {"message": "Target removed successfully", "success": True}
    else:
        return {"message": "Target not found", "success": False}

# Mount static files (points to the monitor folder)
app.mount("/", StaticFiles(directory=str(BASE_DIR), html=True), name="static")

# Handle favicon requests to prevent 404 errors
@app.get("/favicon.ico")
async def favicon():
    return JSONResponse(status_code=204)