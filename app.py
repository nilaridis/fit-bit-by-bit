# =============================================================
#  Fit bit by bit — Flask REST API

#  Server: 127.0.0.1:5000
# =============================================================

from flask import Flask, request, jsonify, abort
from flask_pymongo import PyMongo
from flask_cors import CORS
from bson import ObjectId
from bson.errors import InvalidId
import numpy as np

app = Flask(__name__)
CORS(app)

app.config["MONGO_URI"] = "mongodb://localhost:27017/fitbitbybit"
mongo = PyMongo(app)

def _serialize(doc: dict) -> dict:
    doc["_id"] = str(doc["_id"])
    return doc


# =============================================================
#  DATABASE SEEDING
#  Call  GET /seed 
# =============================================================
SEED_ITEMS = [
    {
        "name": "The Legendary Bed Stretch",
        "photo": "images/stretch.png",
        "short_description": "Turn your morning groan into a full-body stretch before you even sit up.",
        "likes": 4821,
        "category": "stretch",
        "difficulty": "beginner",
        "duration_min": 2,
    },
    {
        "name": "Couch Potato Yoga",
        "photo": "images/yoga.png",
        "short_description": "A full yoga session designed entirely around your sofa. Namaste, comfortable one.",
        "likes": 3940,
        "category": "stretch",
        "difficulty": "beginner",
        "duration_min": 10,
    },
    {
        "name": "Sneaky Desk Moves",
        "photo": "images/desk.png",
        "short_description": "Burn calories while pretending to work. Your boss will never know.",
        "likes": 3105,
        "category": "office",
        "difficulty": "beginner",
        "duration_min": 5,
    },
    {
        "name": "The One-Rep Wonder",
        "photo": "images/curl.png",
        "short_description": "One bicep curl per day keeps the gym guilt away. Lying down is optional.",
        "likes": 2788,
        "category": "strength",
        "difficulty": "beginner",
        "duration_min": 1,
    },
    {
        "name": "The Fridge Lap",
        "photo": "images/walk.png",
        "short_description": "Walk from the couch to the fridge and back. That is cardio, technically.",
        "likes": 2400,
        "category": "cardio",
        "difficulty": "beginner",
        "duration_min": 1,
    },
    {
        "name": "Snack Squat",
        "photo": "images/squat.png",
        "short_description": "Do one squat every time you reach for a snack. By Netflix ep. 3 you might have done 4.",
        "likes": 1980,
        "category": "strength",
        "difficulty": "beginner",
        "duration_min": 1,
    },
    {
        "name": "Elevator Skip",
        "photo": "https://placehold.co/400x300/22223b/c8f135?text=Elevator+Skip",
        "short_description": "Take the stairs for one floor. You can absolutely take the elevator back down.",
        "likes": 1540,
        "category": "cardio",
        "difficulty": "beginner",
        "duration_min": 2,
    },
    {
        "name": "Commercial Break Sprint",
        "photo": "https://placehold.co/400x300/22223b/ff6b6b?text=Commercial+Break",
        "short_description": "March in place during TV ads. That is practically elite athlete behaviour.",
        "likes": 1120,
        "category": "cardio",
        "difficulty": "beginner",
        "duration_min": 3,
    },
    {
        "name": "Chair Spin Cooldown",
        "photo": "https://placehold.co/400x300/22223b/74d7ff?text=Chair+Spin",
        "short_description": "Spin once in your office chair and call it active recovery. Hydrate after.",
        "likes": 980,
        "category": "office",
        "difficulty": "beginner",
        "duration_min": 1,
    },
    {
        "name": "Netflix Plank Challenge",
        "photo": "https://placehold.co/400x300/22223b/b08fff?text=Plank+Challenge",
        "short_description": "Hold a plank for the duration of one show intro. Usually 10–30 seconds.",
        "likes": 870,
        "category": "strength",
        "difficulty": "intermediate",
        "duration_min": 1,
    },
    {
        "name": "Toothbrush Calf Raises",
        "photo": "https://placehold.co/400x300/22223b/ffd166?text=Calf+Raises",
        "short_description": "Rise on your toes while brushing teeth. Twice a day = two workouts you didn't skip.",
        "likes": 760,
        "category": "strength",
        "difficulty": "beginner",
        "duration_min": 2,
    },
    {
        "name": "Remote Control Curl",
        "photo": "https://placehold.co/400x300/22223b/c8f135?text=Remote+Curl",
        "short_description": "Use your TV remote as a micro-dumbbell. Channel surfing just became a sport.",
        "likes": 690,
        "category": "strength",
        "difficulty": "beginner",
        "duration_min": 1,
    },
    {
        "name": "Pillow Ab Crunch",
        "photo": "https://placehold.co/400x300/22223b/ff6b6b?text=Pillow+Crunch",
        "short_description": "Squeeze a pillow between your knees while sitting. Core activated. Victory claimed.",
        "likes": 620,
        "category": "strength",
        "difficulty": "beginner",
        "duration_min": 3,
    },
    {
        "name": "Standing Kettle-Mug Swing",
        "photo": "https://placehold.co/400x300/22223b/74d7ff?text=Kettle+Mug",
        "short_description": "Swing your full coffee mug like a kettlebell. Carefully. Very carefully.",
        "likes": 555,
        "category": "strength",
        "difficulty": "intermediate",
        "duration_min": 2,
    },
    {
        "name": "Staircase Lunge",
        "photo": "https://placehold.co/400x300/22223b/b08fff?text=Staircase+Lunge",
        "short_description": "Lunge up one flight of stairs. Slide down the bannister on the way back. Life is short.",
        "likes": 510,
        "category": "strength",
        "difficulty": "intermediate",
        "duration_min": 3,
    },
    {
        "name": "Seated Neck Roll",
        "photo": "https://placehold.co/400x300/22223b/ffd166?text=Neck+Roll",
        "short_description": "Slowly roll your neck to release tension. You deserve it after all that scrolling.",
        "likes": 445,
        "category": "stretch",
        "difficulty": "beginner",
        "duration_min": 2,
    },
    {
        "name": "Deep Sigh Breathing",
        "photo": "https://placehold.co/400x300/22223b/c8f135?text=Deep+Breathing",
        "short_description": "Inhale for 4 counts, exhale for 8. Counts as both meditation and cardio.",
        "likes": 390,
        "category": "wellness",
        "difficulty": "beginner",
        "duration_min": 5,
    },
    {
        "name": "Grocery Bag Deadlift",
        "photo": "https://placehold.co/400x300/22223b/ff6b6b?text=Bag+Deadlift",
        "short_description": "Lift grocery bags off the floor with a straight back. Gains delivered to your door.",
        "likes": 330,
        "category": "strength",
        "difficulty": "intermediate",
        "duration_min": 2,
    },
    {
        "name": "Waiting Room Wall Sit",
        "photo": "https://placehold.co/400x300/22223b/74d7ff?text=Wall+Sit",
        "short_description": "Whenever you are waiting for anything, slide down the wall and hold. Blend in.",
        "likes": 280,
        "category": "strength",
        "difficulty": "intermediate",
        "duration_min": 2,
    },
    {
        "name": "Power Nap Recovery",
        "photo": "https://placehold.co/400x300/22223b/b08fff?text=Power+Nap",
        "short_description": "20-minute strategic nap. Recovery is training. This is 100% science.",
        "likes": 5200,
        "category": "wellness",
        "difficulty": "beginner",
        "duration_min": 20,
    },
    {
        "name": "Wrist Rotation Warm-Up",
        "photo": "https://placehold.co/400x300/22223b/ffd166?text=Wrist+Rotation",
        "short_description": "Rotate your wrists before typing. RSI prevention counts as athletic training.",
        "likes": 210,
        "category": "office",
        "difficulty": "beginner",
        "duration_min": 1,
    },
    {
        "name": "Doorframe Chest Opener",
        "photo": "https://placehold.co/400x300/22223b/c8f135?text=Chest+Opener",
        "short_description": "Press your forearms on a doorframe and lean forward. Feel like a superhero immediately.",
        "likes": 175,
        "category": "stretch",
        "difficulty": "beginner",
        "duration_min": 1,
    },
]


def _ensure_index():
    existing = mongo.db.items.index_information()
    has_text = any(
        info.get("textIndexVersion") for info in existing.values()
    )
    if not has_text:
        mongo.db.items.create_index([("name", "text")], name="name_text_idx")


@app.route("/seed", methods=["GET"])
def seed():
    mongo.db.items.drop()
    mongo.db.items.insert_many(SEED_ITEMS)
    _ensure_index()

    count = int(np.int64(mongo.db.items.count_documents({})))
    return jsonify({"message": f"Database seeded with {count} items.", "count": count}), 201


# =============================================================
#  ENDPOINT 1 — GET /search
#  Query param: name (string)
#  - Empty / missing → return ALL items sorted by likes desc
#  - Non-empty      → full-text search on name, sorted by likes desc
# =============================================================
@app.route("/search", methods=["GET"])
def search():
    _ensure_index()
    name = request.args.get("name", "").strip()

    if name == "":
        cursor = mongo.db.items.find({}).sort("likes", -1)
    else:
        cursor = mongo.db.items.find(
            {"$text": {"$search": name}}
        ).sort("likes", -1)
        cursor = mongo.db.items.find(
            {"$text": {"$search": name}}
        ).sort("likes", -1)

    items = [_serialize(doc) for doc in cursor]
    return jsonify(items), 200


# =============================================================
#  ENDPOINT 2 — POST /like
#  Query param: id (MongoDB ObjectId string)
#  Increments the Likes field by 1.
#  Returns: updated document
# =============================================================
@app.route("/like", methods=["POST"])
def like():
    item_id = request.args.get("id", "").strip()
    if not item_id:
        abort(400, description="Missing query parameter: id")

    try:
        oid = ObjectId(item_id)
    except InvalidId:
        abort(400, description=f"Invalid ObjectId format: '{item_id}'")

    result = mongo.db.items.find_one_and_update(
        {"_id": oid},
        {"$inc": {"likes": 1}},
        return_document=True          # PyMongo returns the updated doc
    )

    if result is None:
        abort(404, description=f"No item found with id '{item_id}'")

    return jsonify(_serialize(result)), 200


# =============================================================
#  ENDPOINT 3 — GET /popular
#  Returns: JSON list of top 5 items sorted by Likes descending
# =============================================================
@app.route("/popular", methods=["GET"])
def popular():
    cursor = mongo.db.items.find({}).sort("likes", -1).limit(5)
    items = [_serialize(doc) for doc in cursor]

    # Use numpy to compute a simple normalised popularity score (bonus metadata)
    if items:
        likes_arr = np.array([doc["likes"] for doc in items], dtype=np.float64)
        max_likes  = likes_arr.max()
        scores     = (likes_arr / max_likes * 100).round(1).tolist() if max_likes else [0.0] * len(items)
        for doc, score in zip(items, scores):
            doc["popularity_score"] = score   # 0–100 relative to #1 item

    return jsonify(items), 200


# =============================================================
#  ERROR HANDLERS
# =============================================================
@app.errorhandler(400)
def bad_request(e):
    return jsonify({"error": "Bad Request", "message": str(e.description)}), 400

@app.errorhandler(404)
def not_found(e):
    return jsonify({"error": "Not Found", "message": str(e.description)}), 404

@app.errorhandler(500)
def server_error(e):
    return jsonify({"error": "Internal Server Error", "message": str(e.description)}), 500


# =============================================================
#  ENTRY POINT
# =============================================================
if __name__ == "__main__":
    with app.app_context():
        _ensure_index()
    app.run(host="127.0.0.1", port=5000, debug=True)
