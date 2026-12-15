from datetime import datetime
from bson import ObjectId

def serialize_doc(doc):
    """Recursively converts MongoDB document to JSON-serializable dict"""
    if doc is None:
        return None
    if isinstance(doc, list):
        return [serialize_doc(item) for item in doc]
    if isinstance(doc, dict):
        res = {}
        for k, v in doc.items():
            if k == "_id":
                res["id"] = str(v)
            elif isinstance(v, ObjectId):
                res[k] = str(v)
            elif isinstance(v, datetime):
                res[k] = v.isoformat()
            elif isinstance(v, (dict, list)):
                res[k] = serialize_doc(v)
            else:
                res[k] = v
        return res
    return doc

def serialize_user(user_doc):
    """Serialize user object without sensitive fields like password_hash"""
    if not user_doc:
        return None
    res = serialize_doc(user_doc)
    res.pop("password_hash", None)
    return res
