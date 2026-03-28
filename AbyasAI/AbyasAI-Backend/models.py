from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey
from database import Base

class User(Base):
    __tablename__ = 'users'
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    name = Column(String)
    password_hash = Column(String)
    exam_type = Column(String)  # JEE / NEET

class ConfidenceScore(Base):
    __tablename__ = 'confidence_scores'
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'))
    topic = Column(String)
    ci_score = Column(Float, default=50.0)
    total_attempts = Column(Integer, default=0)
    rolling_accuracy = Column(Float, default=0.0)
    avg_time_efficiency = Column(Float, default=0.0)

class TelemetryLog(Base):
    __tablename__ = 'telemetry_logs'
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'))
    event_type = Column(String)  # 'tab-switch', 'fullscreen-violation', 'answer-change'
    event_data = Column(String)
