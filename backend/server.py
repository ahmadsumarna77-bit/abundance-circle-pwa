from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import uuid
import os
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
from dotenv import load_dotenv

load_dotenv()

# Configuration
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'abundance_circle')
CORS_ORIGINS = os.environ.get('CORS_ORIGINS', '*').split(',')

app = FastAPI(title="Abundance Circle API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
client = None
db = None

@app.on_event("startup")
async def startup_event():
    global client, db
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    print(f"Connected to MongoDB: {DB_NAME}")

@app.on_event("shutdown")
async def shutdown_event():
    if client:
        client.close()

# Pydantic Models
class AffirmationCreate(BaseModel):
    text: str
    category: str = Field(..., description="Finance, Health, Peace, Leadership, Gratitude")
    voice_blob_url: Optional[str] = None
    background_music: Optional[str] = None
    language: str = "id"

class Affirmation(BaseModel):
    id: str
    user_id: Optional[str] = None
    text: str
    category: str
    voice_blob_url: Optional[str] = None
    background_music: Optional[str] = None
    language: str = "id"
    created_at: datetime
    updated_at: datetime

class JournalEntryCreate(BaseModel):
    text: str
    mood: int = Field(..., ge=1, le=5, description="Mood scale 1-5")
    photo_url: Optional[str] = None
    language: str = "id"

class JournalEntry(BaseModel):
    id: str
    user_id: Optional[str] = None
    date: str
    text: str
    mood: int
    photo_url: Optional[str] = None
    language: str = "id"
    created_at: datetime

class BreathSessionCreate(BaseModel):
    type: str = Field(..., description="4-7-8 or box")
    minutes: int = Field(..., ge=1, le=10)

class BreathSession(BaseModel):
    id: str
    user_id: Optional[str] = None
    type: str
    minutes: int
    completed_at: datetime

class Challenge(BaseModel):
    id: str
    code: str
    title_id: str
    title_en: str
    days: int
    description_id: str
    description_en: str
    category: str

class ChallengeParticipation(BaseModel):
    id: str
    user_id: Optional[str] = None
    challenge_id: str
    day_index: List[int] = []
    started_at: datetime
    completed_at: Optional[datetime] = None

class Course(BaseModel):
    id: str
    title_id: str
    title_en: str
    track: str
    description_id: str
    description_en: str
    order: int

class Lesson(BaseModel):
    id: str
    course_id: str
    title_id: str
    title_en: str
    content_md: str
    video_url: Optional[str] = None
    resources: List[Dict[str, str]] = []
    order: int

class VisionItem(BaseModel):
    id: str
    user_id: Optional[str] = None
    image_url: str
    caption: str
    goal_tag: str
    created_at: datetime

class PostTemplate(BaseModel):
    id: str
    name_id: str
    name_en: str
    platform: str
    max_chars: int
    template_id: str
    template_en: str
    variables: List[str] = []

# Helper functions
def generate_id():
    return str(uuid.uuid4())

async def init_seed_data():
    """Initialize seed data for the application"""
    
    # Seed Affirmations
    affirmations_count = await db.affirmations.count_documents({})
    if affirmations_count == 0:
        seed_affirmations = [
            {
                "id": generate_id(),
                "text": "Saya menjadi saluran rezeki yang jujur, sehat, dan bermanfaat.",
                "category": "Finance",
                "language": "id",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "id": generate_id(),
                "text": "Saya bertumbuh lewat syukur, cinta, dan pasrah yang terarah.",
                "category": "Peace",
                "language": "id",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "id": generate_id(),
                "text": "I am a channel of honest, healthy, and helpful prosperity.",
                "category": "Finance",
                "language": "en",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }
        ]
        await db.affirmations.insert_many(seed_affirmations)
    
    # Seed Challenges
    challenges_count = await db.challenges.count_documents({})
    if challenges_count == 0:
        seed_challenges = [
            {
                "id": generate_id(),
                "code": "grateful-breath-7",
                "title_id": "Sadar Napas Syukur 7 Hari",
                "title_en": "Grateful Breathing 7 Days",
                "days": 7,
                "description_id": "Latihan kesadaran napas dengan rasa syukur selama 7 hari berturut-turut.",
                "description_en": "Practice mindful breathing with gratitude for 7 consecutive days.",
                "category": "breath"
            },
            {
                "id": generate_id(),
                "code": "vibration-circle-21",
                "title_id": "Circle Vibrasi 21 Hari",
                "title_en": "Vibration Circle 21 Days",
                "days": 21,
                "description_id": "Berlatih afirmasi dan vibrasi positif dalam lingkaran selama 21 hari.",
                "description_en": "Practice affirmations and positive vibrations in circle for 21 days.",
                "category": "affirmation"
            }
        ]
        await db.challenges.insert_many(seed_challenges)
    
    # Seed Courses
    courses_count = await db.courses.count_documents({})
    if courses_count == 0:
        seed_courses = [
            {
                "id": generate_id(),
                "title_id": "Quantum Ma'rifat",
                "title_en": "Quantum Ma'rifat",
                "track": "spiritual",
                "description_id": "Memahami hukum quantum dalam spiritualitas dan pencapaian tujuan.",
                "description_en": "Understanding quantum laws in spirituality and goal achievement.",
                "order": 1
            },
            {
                "id": generate_id(),
                "title_id": "Wadah Rezeki",
                "title_en": "Prosperity Container",
                "track": "abundance",
                "description_id": "Mempersiapkan diri sebagai wadah rezeki yang berkah.",
                "description_en": "Preparing yourself as a container for blessed prosperity.",
                "order": 2
            },
            {
                "id": generate_id(),
                "title_id": "Prosumer Basics",
                "title_en": "Prosumer Basics",
                "track": "business",
                "description_id": "Dasar-dasar menjadi prosumer yang etis dan berkelanjutan.",
                "description_en": "Basics of becoming an ethical and sustainable prosumer.",
                "order": 3
            }
        ]
        await db.courses.insert_many(seed_courses)
    
    # Seed Post Templates
    templates_count = await db.post_templates.count_documents({})
    if templates_count == 0:
        seed_templates = [
            {
                "id": generate_id(),
                "name_id": "WA Status Inspirasi",
                "name_en": "WA Status Inspiration",
                "platform": "whatsapp",
                "max_chars": 100,
                "template_id": "Hari ini saya bersyukur untuk {gratitude_item}. Alhamdulillah! 🤲",
                "template_en": "Today I'm grateful for {gratitude_item}. Alhamdulillah! 🤲",
                "variables": ["gratitude_item"]
            },
            {
                "id": generate_id(),
                "name_id": "Instagram Motivasi",
                "name_en": "Instagram Motivation",
                "platform": "instagram",
                "max_chars": 200,
                "template_id": "Rezeki itu seperti air, ia akan mengalir ke wadah yang paling siap menerimanya. Siapkan hatimu dengan syukur dan keikhlasan. #AbundanceCircle #Syukur",
                "template_en": "Prosperity flows like water to the most prepared vessel. Prepare your heart with gratitude and sincerity. #AbundanceCircle #Gratitude",
                "variables": []
            }
        ]
        await db.post_templates.insert_many(seed_templates)

# API Routes

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "Abundance Circle API"}

@app.post("/api/seed-data")
async def seed_data():
    """Initialize seed data"""
    try:
        await init_seed_data()
        return {"message": "Seed data initialized successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Affirmations
@app.get("/api/affirmations", response_model=List[Affirmation])
async def get_affirmations(user_id: Optional[str] = None, language: str = "id"):
    query = {"language": language}
    if user_id:
        query["$or"] = [{"user_id": user_id}, {"user_id": {"$exists": False}}]
    
    cursor = db.affirmations.find(query).sort("created_at", -1)
    affirmations = await cursor.to_list(length=100)
    return affirmations

@app.post("/api/affirmations", response_model=Affirmation)
async def create_affirmation(affirmation: AffirmationCreate, user_id: Optional[str] = None):
    affirmation_dict = affirmation.dict()
    affirmation_dict["id"] = generate_id()
    affirmation_dict["user_id"] = user_id
    affirmation_dict["created_at"] = datetime.utcnow()
    affirmation_dict["updated_at"] = datetime.utcnow()
    
    await db.affirmations.insert_one(affirmation_dict)
    return Affirmation(**affirmation_dict)

# Gratitude Journal
@app.get("/api/journal", response_model=List[JournalEntry])
async def get_journal_entries(user_id: Optional[str] = None, limit: int = 30):
    query = {}
    if user_id:
        query["user_id"] = user_id
    
    cursor = db.journal_entries.find(query).sort("created_at", -1).limit(limit)
    entries = await cursor.to_list(length=limit)
    return entries

@app.post("/api/journal", response_model=JournalEntry)
async def create_journal_entry(entry: JournalEntryCreate, user_id: Optional[str] = None):
    entry_dict = entry.dict()
    entry_dict["id"] = generate_id()
    entry_dict["user_id"] = user_id
    entry_dict["date"] = datetime.utcnow().strftime("%Y-%m-%d")
    entry_dict["created_at"] = datetime.utcnow()
    
    await db.journal_entries.insert_one(entry_dict)
    return JournalEntry(**entry_dict)

# Breath Sessions
@app.post("/api/breath-sessions", response_model=BreathSession)
async def create_breath_session(session: BreathSessionCreate, user_id: Optional[str] = None):
    session_dict = session.dict()
    session_dict["id"] = generate_id()
    session_dict["user_id"] = user_id
    session_dict["completed_at"] = datetime.utcnow()
    
    await db.breath_sessions.insert_one(session_dict)
    return BreathSession(**session_dict)

@app.get("/api/breath-sessions", response_model=List[BreathSession])
async def get_breath_sessions(user_id: Optional[str] = None, limit: int = 10):
    query = {}
    if user_id:
        query["user_id"] = user_id
    
    cursor = db.breath_sessions.find(query).sort("completed_at", -1).limit(limit)
    sessions = await cursor.to_list(length=limit)
    return sessions

# Challenges
@app.get("/api/challenges", response_model=List[Challenge])
async def get_challenges():
    cursor = db.challenges.find({})
    challenges = await cursor.to_list(length=100)
    return challenges

@app.post("/api/challenges/{challenge_id}/join")
async def join_challenge(challenge_id: str, user_id: Optional[str] = None):
    # Check if challenge exists
    challenge = await db.challenges.find_one({"id": challenge_id})
    if not challenge:
        raise HTTPException(status_code=404, detail="Challenge not found")
    
    # Check if already participating
    existing = await db.challenge_participations.find_one({
        "challenge_id": challenge_id,
        "user_id": user_id,
        "completed_at": {"$exists": False}
    })
    
    if existing:
        return {"message": "Already participating in this challenge"}
    
    participation = {
        "id": generate_id(),
        "user_id": user_id,
        "challenge_id": challenge_id,
        "day_index": [],
        "started_at": datetime.utcnow()
    }
    
    await db.challenge_participations.insert_one(participation)
    return {"message": "Successfully joined challenge"}

@app.post("/api/challenges/{challenge_id}/complete-day")
async def complete_challenge_day(challenge_id: str, day: int, user_id: Optional[str] = None):
    participation = await db.challenge_participations.find_one({
        "challenge_id": challenge_id,
        "user_id": user_id,
        "completed_at": {"$exists": False}
    })
    
    if not participation:
        raise HTTPException(status_code=404, detail="Challenge participation not found")
    
    if day not in participation.get("day_index", []):
        await db.challenge_participations.update_one(
            {"id": participation["id"]},
            {"$push": {"day_index": day}}
        )
    
    challenge = await db.challenges.find_one({"id": challenge_id})
    if len(participation.get("day_index", [])) + 1 >= challenge["days"]:
        await db.challenge_participations.update_one(
            {"id": participation["id"]},
            {"$set": {"completed_at": datetime.utcnow()}}
        )
    
    return {"message": f"Day {day} completed"}

# Courses and Lessons
@app.get("/api/courses", response_model=List[Course])
async def get_courses():
    cursor = db.courses.find({}).sort("order", 1)
    courses = await cursor.to_list(length=100)
    return courses

@app.get("/api/courses/{course_id}/lessons", response_model=List[Lesson])
async def get_course_lessons(course_id: str):
    cursor = db.lessons.find({"course_id": course_id}).sort("order", 1)
    lessons = await cursor.to_list(length=100)
    return lessons

# Post Templates
@app.get("/api/post-templates", response_model=List[PostTemplate])
async def get_post_templates(platform: Optional[str] = None, language: str = "id"):
    query = {}
    if platform:
        query["platform"] = platform
    
    cursor = db.post_templates.find(query)
    templates = await cursor.to_list(length=100)
    return templates

@app.post("/api/posts/generate")
async def generate_post(template_id: str, variables: Dict[str, str] = {}, language: str = "id"):
    template = await db.post_templates.find_one({"id": template_id})
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    template_text = template.get(f"template_{language}", template.get("template_id", ""))
    
    # Simple variable replacement
    for var, value in variables.items():
        template_text = template_text.replace(f"{{{var}}}", value)
    
    return {
        "generated_text": template_text,
        "platform": template["platform"],
        "character_count": len(template_text),
        "max_chars": template["max_chars"]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)