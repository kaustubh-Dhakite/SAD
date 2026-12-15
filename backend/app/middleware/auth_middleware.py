import functools
from flask import request, jsonify, g
import jwt
from app.config import Config
from app.extensions import get_db

def token_required(f):
    @functools.wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization")
        if not auth_header:
            return jsonify({"error": "Authorization header is missing"}), 401
        
        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != "bearer":
            return jsonify({"error": "Invalid token header format. Expected 'Bearer <token>'"}), 401
        
        token = parts[1]
        try:
            payload = jwt.decode(token, Config.JWT_SECRET_KEY, algorithms=["HS256"])
            user_id = payload.get("user_id")
            if not user_id:
                return jsonify({"error": "Invalid token payload"}), 401
            
            db = get_db()
            user = db.users.find_one({"$or": [{"_id": user_id}, {"id": user_id}, {"email": payload.get("email")}]})
            if not user:
                return jsonify({"error": "User not found or account deactivated"}), 401
            
            if not user.get("is_active", True):
                return jsonify({"error": "Your account has been deactivated. Please contact support."}), 403

            g.current_user = user
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token has expired. Please log in again."}), 401
        except jwt.InvalidTokenError as e:
            return jsonify({"error": f"Invalid token: {str(e)}"}), 401
        except Exception as e:
            return jsonify({"error": f"Authentication failed: {str(e)}"}), 401
        
        return f(*args, **kwargs)
    return decorated
