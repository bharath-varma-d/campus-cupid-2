"""
Campus Cupid 2.0 — FastAPI Compatibility & Recommendation Engine
Optional Python microservice invoked by Next.js when MATCHING_SERVICE_URL is configured.
Run locally: uvicorn main:app --host 0.0.0.0 --port 8001 --reload
"""

from __future__ import annotations

import json
import math
import os
from typing import Dict, List, Optional, Tuple, Union

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel

app = FastAPI(title="Campus Cupid Matching Engine", version="2.0.0")

SERVICE_API_KEY = os.getenv("MATCHING_SERVICE_API_KEY", "")

COMPLEMENTARY_PAIRS: List[Tuple[str, str]] = [
    ("Introvert", "Extrovert"),
    ("Planner", "Spontaneous"),
    ("Homebody", "Adventurous"),
    ("Early Bird", "Night Owl"),
    ("Calm & Grounded", "Playful"),
]


class MatchableProfile(BaseModel):
    userId: str
    age: int
    gender: str = "PREFER_NOT_TO_SAY"
    university: str = ""
    department: str = ""
    yearOfStudy: str = ""
    city: str = ""
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    hobbies: Union[str, List[str]] = []
    favouriteMusic: Union[str, List[str]] = []
    favouriteMovies: Union[str, List[str]] = []
    favouriteSports: Union[str, List[str]] = []
    personalityTraits: Union[str, List[str]] = []
    lifestyle: Union[str, Dict[str, str]] = {}
    relationshipIntention: str = "OPEN_TO_BOTH"
    friendshipPreference: str = "STUDY_AND_SOCIAL"
    interests: List[str] = []


class MatchPreferences(BaseModel):
    minAge: int = 18
    maxAge: int = 35
    maxDistanceKm: int = 50
    preferredGenders: Union[str, List[str]] = ["ALL"]
    sameUniversityOnly: bool = False
    personalityFocus: str = "BALANCED"


class ScoreRequest(BaseModel):
    me: MatchableProfile
    other: MatchableProfile
    myPrefs: Optional[MatchPreferences] = None
    otherPrefs: Optional[MatchPreferences] = None
    mode: str = "DATING"


def norm_list(val: Union[str, List[str]]) -> List[str]:
    if isinstance(val, list):
        return list(dict.fromkeys([s.strip() for s in val if s and s.strip()]))
    try:
        parsed = json.loads(val)
        if isinstance(parsed, list):
            return list(dict.fromkeys([str(s).strip() for s in parsed if str(s).strip()]))
    except Exception:
        pass
    return []


def norm_map(val: Union[str, Dict[str, str]]) -> Dict[str, str]:
    if isinstance(val, dict):
        return val
    try:
        parsed = json.loads(val)
        if isinstance(parsed, dict):
            return {str(k): str(v) for k, v in parsed.items()}
    except Exception:
        pass
    return {}


def overlap(a: List[str], b: List[str]) -> List[str]:
    set_b = {x.lower() for x in b}
    return [x for x in a if x.lower() in set_b]


def overlap_ratio(a: List[str], b: List[str]) -> float:
    if not a or not b:
        return 0.0
    mutual = len(overlap(a, b))
    denom = min(len(a), len(b))
    union_size = len({x.lower() for x in a + b})
    jaccard = mutual / max(1, union_size)
    return min(1.0, 0.55 * (mutual / denom) + 0.45 * jaccard)


def haversine_km(lat1, lon1, lat2, lon2) -> Optional[int]:
    if None in (lat1, lon1, lat2, lon2):
        return None
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(d_lon / 2) ** 2
    )
    return round(r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a)))


@app.get("/health")
def health():
    return {"status": "ok", "service": "campus-cupid-matching-engine"}


@app.post("/api/score")
def score_pair(req: ScoreRequest, x_service_key: Optional[str] = Header(default=None)):
    if SERVICE_API_KEY and x_service_key != SERVICE_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid service key")

    me, other, mode = req.me, req.other, req.mode.upper()
    my_int, th_int = norm_list(me.interests), norm_list(other.interests)
    mut_int = overlap(my_int, th_int)
    int_r = overlap_ratio(my_int, th_int)

    my_hob, th_hob = norm_list(me.hobbies), norm_list(other.hobbies)
    mut_hob = overlap(my_hob, th_hob)
    hob_r = overlap_ratio(my_hob, th_hob)

    my_mus, th_mus = norm_list(me.favouriteMusic), norm_list(other.favouriteMusic)
    mut_mus = overlap(my_mus, th_mus)
    my_mov, th_mov = norm_list(me.favouriteMovies), norm_list(other.favouriteMovies)
    mut_mov = overlap(my_mov, th_mov)
    my_spt, th_spt = norm_list(me.favouriteSports), norm_list(other.favouriteSports)
    mut_spt = overlap(my_spt, th_spt)

    my_tr, th_tr = norm_list(me.personalityTraits), norm_list(other.personalityTraits)
    sh_tr = overlap(my_tr, th_tr)
    comp_hits = sum(
        1 for x, y in COMPLEMENTARY_PAIRS if (x in my_tr and y in th_tr) or (y in my_tr and x in th_tr)
    )
    focus = req.myPrefs.personalityFocus if req.myPrefs else "BALANCED"
    if my_tr and th_tr:
        sim = len(sh_tr) / max(1, min(len(my_tr), len(th_tr)))
        comp = min(1.0, comp_hits / 2.0)
        pers_r = 0.85 * sim + 0.15 * comp if focus == "SIMILAR" else 0.3 * sim + 0.7 * comp if focus == "COMPLEMENTARY" else 0.6 * sim + 0.4 * comp
    else:
        pers_r = 0.35

    my_life, th_life = norm_map(me.lifestyle), norm_map(other.lifestyle)
    common_keys = [k for k in my_life if k in th_life]
    matched_life = [my_life[k] for k in common_keys if my_life[k].lower() == th_life[k].lower()]
    life_r = len(matched_life) / len(common_keys) if common_keys else 0.4

    intent_r = 0.85 if me.relationshipIntention == other.relationshipIntention else 0.65
    if mode == "FRIENDSHIP":
        intent_r = 1.0 if me.friendshipPreference == other.friendshipPreference else 0.7

    taste_r = (
        overlap_ratio(my_mus, th_mus) * 0.45
        + overlap_ratio(my_mov, th_mov) * 0.30
        + overlap_ratio(my_spt, th_spt) * 0.25
    ) or 0.2

    same_uni = me.university.strip().lower() == other.university.strip().lower()
    same_dept = me.department.strip().lower() == other.department.strip().lower()
    dist_km = haversine_km(me.latitude, me.longitude, other.latitude, other.longitude)
    campus_r = 1.0 if (same_uni and same_dept) else 0.85 if same_uni else 0.5

    w = (
        dict(interests=24, hobbies=10, personality=14, intentions=16, lifestyle=12, taste=10, campus=8, mutual=6)
        if mode == "DATING"
        else dict(interests=28, hobbies=14, personality=12, intentions=12, lifestyle=12, taste=8, campus=10, mutual=4)
    )
    breakdown = {
        "interests": round(int_r * w["interests"]),
        "hobbies": round(hob_r * w["hobbies"]),
        "personality": round(pers_r * w["personality"]),
        "intentions": round(intent_r * w["intentions"]),
        "lifestyle": round(life_r * w["lifestyle"]),
        "taste": round(taste_r * w["taste"]),
        "campusDistance": round(campus_r * w["campus"]),
        "mutualPreferences": round(0.8 * w["mutual"]),
    }
    raw_total = sum(breakdown.values())
    score = max(38, min(97, round(raw_total * 0.72 + 27)))

    explanations = []
    if mut_int:
        pct = min(96, max(35, round(int_r * 100)))
        explanations.append({"category": "interests", "label": f"{pct}% shared interests ({', '.join(mut_int[:3])})", "percentage": pct})
    if mut_hob:
        explanations.append({"category": "hobbies", "label": f"Both enjoy {' & '.join(mut_hob[:2]).lower()}"})
    if mut_mus:
        explanations.append({"category": "music", "label": f"Similar music taste ({', '.join(mut_mus[:2])})"})
    if same_uni:
        explanations.append({"category": "campus", "label": f"Both studying at {me.university}"})

    return {
        "score": score,
        "distanceKm": dist_km,
        "mutualInterests": mut_int,
        "mutualHobbies": mut_hob,
        "mutualMusic": mut_mus,
        "mutualMovies": mut_mov,
        "mutualSports": mut_spt,
        "explanations": explanations[:6],
        "breakdown": breakdown,
        "disclaimer": "Compatibility scores reflect profile overlap and stated preferences—not scientifically proven predictions.",
    }
