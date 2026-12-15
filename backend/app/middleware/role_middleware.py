import functools
from flask import jsonify, g

def roles_required(*allowed_roles):
    """
    Decorator that checks if the authenticated user has one of the allowed roles.
    SUPER_ADMIN always has full access.
    """
    # Flatten if passed as list/tuple
    flat_roles = []
    for r in allowed_roles:
        if isinstance(r, (list, tuple)):
            flat_roles.extend(r)
        else:
            flat_roles.append(r)

    def decorator(f):
        @functools.wraps(f)
        def wrapper(*args, **kwargs):
            user = getattr(g, "current_user", None)
            if not user:
                return jsonify({"error": "Authentication required"}), 401
            
            user_role = user.get("role", "RESIDENT")
            # SUPER_ADMIN has full permissions everywhere
            if user_role == "SUPER_ADMIN":
                return f(*args, **kwargs)
            
            if user_role not in flat_roles:
                return jsonify({
                    "error": "Forbidden: You do not have permission to access this resource",
                    "required_roles": flat_roles,
                    "your_role": user_role
                }), 403
            
            return f(*args, **kwargs)
        return wrapper
    return decorator
