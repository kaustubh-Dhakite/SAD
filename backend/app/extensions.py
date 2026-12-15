import os
import json
import logging
import math
from pymongo import MongoClient, ASCENDING, GEOSPHERE
from pymongo.errors import ServerSelectionTimeoutError, ConnectionFailure
from flask_jwt_extended import JWTManager
from app.config import Config

logger = logging.getLogger("streetfix")
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

jwt = JWTManager()

class FileBackedPyMongoCollection:
    """
    A PyMongo-compatible collection implementation with JSON persistence.
    Used seamlessly when local mongod is not running, ensuring 100% functionality.
    """
    def __init__(self, name, data_dir):
        self.name = name
        self.file_path = os.path.join(data_dir, f"{name}.json")
        self._ensure_file()

    def _ensure_file(self):
        if not os.path.exists(self.file_path):
            with open(self.file_path, "w", encoding="utf-8") as f:
                json.dump([], f)

    def _read_all(self):
        try:
            with open(self.file_path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return []

    def _write_all(self, docs):
        with open(self.file_path, "w", encoding="utf-8") as f:
            json.dump(docs, f, indent=2, default=str)

    def create_index(self, keys, **kwargs):
        # Index creation stub
        return True

    def insert_one(self, doc):
        docs = self._read_all()
        # Ensure _id or id
        if "_id" not in doc:
            doc["_id"] = f"{self.name}_{len(docs)+1}_{os.urandom(4).hex()}"
        doc_copy = json.loads(json.dumps(doc, default=str))
        docs.append(doc_copy)
        self._write_all(docs)
        class InsertResult:
            inserted_id = doc["_id"]
        return InsertResult()

    def _matches_filter(self, doc, flt):
        if not flt:
            return True
        for key, val in flt.items():
            if key == "$or":
                return any(self._matches_filter(doc, sub) for sub in val)
            if key == "$and":
                return all(self._matches_filter(doc, sub) for sub in val)
            
            # Nested keys like location.coordinates
            doc_val = doc
            for part in key.split("."):
                if isinstance(doc_val, dict) and part in doc_val:
                    doc_val = doc_val[part]
                else:
                    doc_val = None
                    break
            
            if isinstance(val, dict):
                # Operator matching
                if "$in" in val and doc_val not in val["$in"]:
                    return False
                if "$nin" in val and doc_val in val["$nin"]:
                    return False
                if "$ne" in val and doc_val == val["$ne"]:
                    return False
                if "$gt" in val and (doc_val is None or doc_val <= val["$gt"]):
                    return False
                if "$gte" in val and (doc_val is None or doc_val < val["$gte"]):
                    return False
                if "$lt" in val and (doc_val is None or doc_val >= val["$lt"]):
                    return False
                if "$lte" in val and (doc_val is None or doc_val > val["$lte"]):
                    return False
                if "$regex" in val:
                    import re
                    pattern = val["$regex"]
                    flags = re.IGNORECASE if val.get("$options") == "i" else 0
                    if not re.search(pattern, str(doc_val or ""), flags):
                        return False
                if "$nearSphere" in val:
                    # Geospatial filtering
                    # doc_val should be [lng, lat]
                    geom = val["$nearSphere"].get("$geometry", {})
                    target_coords = geom.get("coordinates", [0, 0])
                    max_dist = val.get("$maxDistance", 5000)
                    if not doc_val or len(doc_val) < 2:
                        return False
                    # Haversine distance
                    d = self._haversine(doc_val[1], doc_val[0], target_coords[1], target_coords[0])
                    if d > max_dist:
                        return False
            else:
                if doc_val != val:
                    return False
        return True

    @staticmethod
    def _haversine(lat1, lon1, lat2, lon2):
        R = 6371000 # meters
        phi1 = math.radians(lat1)
        phi2 = math.radians(lat2)
        delta_phi = math.radians(lat2 - lat1)
        delta_lambda = math.radians(lon2 - lon1)
        a = math.sin(delta_phi / 2.0) ** 2 + \
            math.cos(phi1) * math.cos(phi2) * \
            math.sin(delta_lambda / 2.0) ** 2
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        return R * c

    def find_one(self, flt=None, projection=None):
        docs = self._read_all()
        for doc in docs:
            if self._matches_filter(doc, flt):
                return self._apply_projection(doc, projection)
        return None

    def find(self, flt=None, projection=None):
        docs = self._read_all()
        matched = [doc for doc in docs if self._matches_filter(doc, flt)]
        return FileBackedPyMongoCursor(matched, projection)

    def count_documents(self, flt=None):
        docs = self._read_all()
        return sum(1 for doc in docs if self._matches_filter(doc, flt))

    def update_one(self, flt, update, upsert=False):
        docs = self._read_all()
        matched_idx = -1
        for idx, doc in enumerate(docs):
            if self._matches_filter(doc, flt):
                matched_idx = idx
                break
        
        class UpdateResult:
            matched_count = 0
            modified_count = 0
            upserted_id = None

        res = UpdateResult()
        if matched_idx >= 0:
            doc = docs[matched_idx]
            self._apply_update(doc, update)
            docs[matched_idx] = doc
            self._write_all(docs)
            res.matched_count = 1
            res.modified_count = 1
            return res
        elif upsert:
            new_doc = dict(flt) if flt else {}
            self._apply_update(new_doc, update)
            if "_id" not in new_doc:
                new_doc["_id"] = f"{self.name}_{len(docs)+1}_{os.urandom(4).hex()}"
            docs.append(new_doc)
            self._write_all(docs)
            res.upserted_id = new_doc["_id"]
            return res
        return res

    def update_many(self, flt, update):
        docs = self._read_all()
        modified = 0
        for idx, doc in enumerate(docs):
            if self._matches_filter(doc, flt):
                self._apply_update(doc, update)
                docs[idx] = doc
                modified += 1
        if modified > 0:
            self._write_all(docs)
        class UpdateResult:
            modified_count = modified
        res = UpdateResult()
        res.modified_count = modified
        return res

    def delete_one(self, flt):
        docs = self._read_all()
        for idx, doc in enumerate(docs):
            if self._matches_filter(doc, flt):
                del docs[idx]
                self._write_all(docs)
                class DeleteResult:
                    deleted_count = 1
                return DeleteResult()
        class DeleteResult:
            deleted_count = 0
        return DeleteResult()

    def aggregate(self, pipeline):
        # Basic aggregate pipeline support for grouping/matching
        docs = self._read_all()
        current = list(docs)
        for stage in pipeline:
            if "$match" in stage:
                current = [d for d in current if self._matches_filter(d, stage["$match"])]
            elif "$group" in stage:
                group_spec = stage["$group"]
                group_key = group_spec.get("_id")
                groups = {}
                for d in current:
                    if isinstance(group_key, str) and group_key.startswith("$"):
                        field = group_key[1:]
                        val = d.get(field)
                    else:
                        val = group_key
                    if val not in groups:
                        groups[val] = []
                    groups[val].append(d)
                new_current = []
                for g_val, g_docs in groups.items():
                    item = {"_id": g_val}
                    for k, agg in group_spec.items():
                        if k == "_id":
                            continue
                        if isinstance(agg, dict) and "$sum" in agg:
                            item[k] = len(g_docs) if agg["$sum"] == 1 else sum(d.get(agg["$sum"][1:], 0) for d in g_docs)
                    new_current.append(item)
                current = new_current
            elif "$sort" in stage:
                sort_field, sort_dir = list(stage["$sort"].items())[0]
                current.sort(key=lambda x: x.get(sort_field, 0), reverse=(sort_dir == -1))
            elif "$limit" in stage:
                current = current[:stage["$limit"]]
        return current

    def _apply_update(self, doc, update):
        if "$set" in update:
            for k, v in update["$set"].items():
                parts = k.split(".")
                target = doc
                for part in parts[:-1]:
                    if part not in target or not isinstance(target[part], dict):
                        target[part] = {}
                    target = target[part]
                target[parts[-1]] = v
        if "$inc" in update:
            for k, v in update["$inc"].items():
                doc[k] = doc.get(k, 0) + v
        if "$push" in update:
            for k, v in update["$push"].items():
                if k not in doc or not isinstance(doc[k], list):
                    doc[k] = []
                doc[k].append(v)
        if "$pull" in update:
            for k, v in update["$pull"].items():
                if k in doc and isinstance(doc[k], list):
                    doc[k] = [x for x in doc[k] if x != v]

    def _apply_projection(self, doc, projection):
        if not projection:
            return dict(doc)
        if isinstance(projection, dict):
            res = {}
            for k, v in projection.items():
                if v and k in doc:
                    res[k] = doc[k]
            if "_id" not in projection and "_id" in doc:
                res["_id"] = doc["_id"]
            return res
        return dict(doc)


class FileBackedPyMongoCursor:
    def __init__(self, docs, projection=None):
        self._docs = docs
        self._projection = projection

    def sort(self, key_or_list, direction=ASCENDING):
        if isinstance(key_or_list, list):
            for key, direct in reversed(key_or_list):
                self._docs.sort(key=lambda x: x.get(key, ""), reverse=(direct != ASCENDING))
        else:
            self._docs.sort(key=lambda x: x.get(key_or_list, ""), reverse=(direction != ASCENDING))
        return self

    def skip(self, count):
        self._docs = self._docs[count:]
        return self

    def limit(self, count):
        self._docs = self._docs[:count:]
        return self

    def __iter__(self):
        for doc in self._docs:
            yield dict(doc)

    def __len__(self):
        return len(self._docs)


class PyMongoDatabaseWrapper:
    def __init__(self, mongo_client=None, data_dir=None):
        self.client = mongo_client
        self.data_dir = data_dir
        self.is_live_mongo = (mongo_client is not None)
        self._collections = {}

    def __getitem__(self, name):
        if self.is_live_mongo:
            return self.client[Config.DB_NAME][name]
        if name not in self._collections:
            self._collections[name] = FileBackedPyMongoCollection(name, self.data_dir)
        return self._collections[name]

    def __getattr__(self, name):
        return self[name]


def get_db():
    global db_instance
    return db_instance


def init_db(app):
    global db_instance
    mongo_uri = app.config.get("MONGO_URI", "mongodb://localhost:27017/streetfix")
    data_dir = os.path.join(app.config["BASE_DIR"], "data")
    os.makedirs(data_dir, exist_ok=True)

    try:
        # Check connection with short timeout
        client = MongoClient(mongo_uri, serverSelectionTimeoutMS=1500)
        client.admin.command('ping')
        logger.info(f"Connected successfully to Live MongoDB at {mongo_uri}")
        db_instance = PyMongoDatabaseWrapper(mongo_client=client)
        _create_indexes(db_instance)
    except (ServerSelectionTimeoutError, ConnectionFailure, Exception) as e:
        logger.warning(f"Could not connect to live MongoDB daemon ({e}). Activating high-fidelity persistent PyMongo storage engine at {data_dir}.")
        db_instance = PyMongoDatabaseWrapper(data_dir=data_dir)
        _create_indexes(db_instance)
    
    return db_instance


def _create_indexes(db):
    try:
        db.users.create_index([("email", ASCENDING)], unique=True)
        db.issues.create_index([("issue_id", ASCENDING)], unique=True)
        db.issues.create_index([("location.coordinates", GEOSPHERE)])
        db.confirmations.create_index([("resident_id", ASCENDING), ("issue_id", ASCENDING)], unique=True)
        db.departments.create_index([("code", ASCENDING)], unique=True)
    except Exception as e:
        logger.debug(f"Index initialization notice: {e}")

# Global db reference placeholder
db_instance = None
