from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional, List
import json
import os

app = FastAPI(title="Midas Touch API", description="Track the world's best venture capitalists")

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

# Load data - try multiple paths for local dev and production
def get_data_path():
    possible_paths = [
        os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "midas_complete.json"),
        os.path.join(os.path.dirname(os.path.dirname(__file__)), "..", "data", "midas_complete.json"),
        "/app/data/midas_complete.json",
    ]
    for path in possible_paths:
        if os.path.exists(path):
            return path
    return possible_paths[0]

DATA_PATH = get_data_path()

def load_data():
    with open(DATA_PATH, "r") as f:
        return json.load(f)

@app.get("/healthz")
async def healthz():
    return {"status": "ok"}

@app.get("/api/investors")
async def get_investors(
    search: Optional[str] = None,
    firm: Optional[str] = None,
    year: Optional[str] = None,
    featured: Optional[bool] = None,
    limit: int = Query(default=100, le=100),
    offset: int = 0
):
    """Get all investors with optional filtering"""
    data = load_data()
    investors = data["investors"]
    
    if search:
        search_lower = search.lower()
        investors = [i for i in investors if search_lower in i["name"].lower() or search_lower in i["currentFirm"].lower()]
    
    if firm:
        firm_lower = firm.lower()
        investors = [i for i in investors if firm_lower in i["currentFirm"].lower()]
    
    if year:
        investors = [i for i in investors if year in i["rankings"]]
    
    if featured is not None:
        investors = [i for i in investors if i.get("featured") == featured]
    
    # Sort by best rank across all years
    def get_best_rank(inv):
        if inv["rankings"]:
            return min(inv["rankings"].values())
        return 999
    
    investors = sorted(investors, key=get_best_rank)
    
    total = len(investors)
    investors = investors[offset:offset + limit]
    
    return {
        "investors": investors,
        "total": total,
        "limit": limit,
        "offset": offset
    }

@app.get("/api/investors/{investor_id}")
async def get_investor(investor_id: str):
    """Get a single investor by ID"""
    data = load_data()
    for investor in data["investors"]:
        if investor["id"] == investor_id:
            return investor
    return {"error": "Investor not found"}

@app.get("/api/rankings/{year}")
async def get_rankings(year: str):
    """Get rankings for a specific year"""
    data = load_data()
    rankings = []
    
    for investor in data["investors"]:
        if year in investor["rankings"]:
            rankings.append({
                "rank": investor["rankings"][year],
                "id": investor["id"],
                "name": investor["name"],
                "firm": investor["currentFirm"],
                "notableDeals": investor.get("notableDeals", [])[:3]
            })
    
    rankings = sorted(rankings, key=lambda x: x["rank"])
    return {"year": year, "rankings": rankings}

@app.get("/api/years")
async def get_years():
    """Get all available years"""
    data = load_data()
    return {"years": data["years"]}

@app.get("/api/playbooks")
async def get_playbooks(
    topic: Optional[str] = None,
    difficulty: Optional[str] = None,
    type: Optional[str] = None
):
    """Get investment playbooks and resources"""
    data = load_data()
    playbooks = data["playbooks"]
    
    if topic:
        playbooks = [p for p in playbooks if topic.lower() in [t.lower() for t in p.get("topics", [])]]
    
    if difficulty:
        playbooks = [p for p in playbooks if p.get("difficulty") == difficulty]
    
    if type:
        playbooks = [p for p in playbooks if p.get("type") == type]
    
    return {"playbooks": playbooks}

@app.get("/api/stories")
async def get_stories():
    """Get featured investment stories"""
    data = load_data()
    return {"stories": data["stories"]}

@app.get("/api/stories/{story_id}")
async def get_story(story_id: str):
    """Get a single story by ID"""
    data = load_data()
    for story in data["stories"]:
        if story["id"] == story_id:
            return story
    return {"error": "Story not found"}

@app.get("/api/firms")
async def get_firms():
    """Get all VC firms"""
    data = load_data()
    return {"firms": data["firms"]}

@app.get("/api/stats")
async def get_stats():
    """Get overall statistics"""
    data = load_data()
    
    total_investors = len(data["investors"])
    total_years = len(data["years"])
    total_firms = len(data["firms"])
    
    # Find most consistent performers (most years on list)
    top_consistent = sorted(
        data["investors"],
        key=lambda x: len(x["rankings"]),
        reverse=True
    )[:5]
    
    return {
        "totalInvestors": total_investors,
        "totalYears": total_years,
        "totalFirms": total_firms,
        "yearsRange": f"{data['years'][0]}-{data['years'][-1]}",
        "topConsistent": [{"name": i["name"], "yearsOnList": len(i["rankings"])} for i in top_consistent]
    }
