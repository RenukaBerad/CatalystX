from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
import time
import math

app = FastAPI(title="AbyasAI Adaptive Engine")

# --- ADAPTIVE MODELS ---

class TelemetryLog(BaseModel):
    user_id: str
    topic: str
    q_id: int
    dwell_time: int  # in seconds
    changes: int
    is_correct: bool
    ideal_time: int

class ConfidenceIndex:
    @staticmethod
    def calculate(log: TelemetryLog) -> float:
        """
        Calculates topic-wise Confidence Index (CI).
        Formula: CI = (AccuracyBase / (1 + Log(Dwell))) * ChangePenalty
        """
        # 1. Base Accuracy (50% weight)
        base = 50 if log.is_correct else 0
        
        # 2. Time Efficiency (30% weight)
        # Normalized: 1.0 if actual <= ideal, decreases as actual > ideal
        time_efficiency = min(1.0, log.ideal_time / max(1, log.dwell_time))
        time_score = time_efficiency * 30
        
        # 3. Stability/Change Penalty (20% weight)
        # 1.0 if no changes, decreases per change
        change_penalty = max(0.0, 1.0 - (log.changes * 0.15))
        stability_score = change_penalty * 20
        
        return round(base + time_score + stability_score, 2)

# --- IN-MEMORY STATE (SIMULATED DB FOR V2.0 PROTOTYPE) ---
# In production, these are Postgres & Redis
user_mastery = {} # {user_id: {topic: confidence_score}}
attempt_history = []

# --- ENDPOINTS ---

@app.post("/v2/telemetry")
async def record_telemetry(log: TelemetryLog):
    """
    Primary endpoint for real-time state sync.
    Computes CI and updates LSS (Longitudinal Student State).
    """
    ci_score = ConfidenceIndex.calculate(log)
    
    # Update Mastery Profile
    if log.user_id not in user_mastery:
        user_mastery[log.user_id] = {}
    
    current_ci = user_mastery[log.user_id].get(log.topic, 50.0) # Start at 50%
    # Exponential Moving Average for CI
    updated_ci = round((current_ci * 0.7) + (ci_score * 0.3), 2)
    user_mastery[log.user_id][log.topic] = updated_ci
    
    attempt_history.append({"log": log, "ci_calculated": ci_score})
    
    return {
        "status": "synchronized",
        "new_confidence": updated_ci,
        "classification": "OVERTHINKING" if log.dwell_time > log.ideal_time * 1.5 else "OPTIMAL"
    }

@app.get("/v2/recommendation/{user_id}/{topic}")
async def get_next_best_action(user_id: str, topic: str):
    """
    Deterministic recommendation engine based on Longitudinal Student State.
    """
    mastery = user_mastery.get(user_id, {}).get(topic, 50.0)
    
    if mastery < 40:
        return {"action": "CONCEPT_REINFORCEMENT", "difficulty_target": 0.3, "reason": "Low CI detected"}
    elif mastery < 70:
        return {"action": "TIMED_PRACTICE", "difficulty_target": 0.6, "reason": "Building speed & stability"}
    else:
        return {"action": "ADVANCED_MOCK", "difficulty_target": 0.9, "reason": "Mastery confirmed"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
