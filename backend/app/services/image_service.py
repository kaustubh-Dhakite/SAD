import os
import uuid
from werkzeug.utils import secure_filename
from PIL import Image
from app.config import Config

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}

def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

def save_uploaded_image(file_storage, subfolder="issues"):
    """
    Validates, sanitizes, and saves an uploaded image file.
    Returns the relative URL path or raises ValueError.
    """
    if not file_storage or file_storage.filename == "":
        raise ValueError("No file provided")

    original_filename = secure_filename(file_storage.filename)
    if not allowed_file(original_filename):
        raise ValueError(f"File format not allowed. Allowed types: {', '.join(ALLOWED_EXTENSIONS)}")

    ext = original_filename.rsplit(".", 1)[1].lower()
    unique_name = f"{uuid.uuid4().hex}_{int(os.times().system * 1000)}.{ext}"

    target_dir = os.path.join(Config.UPLOAD_FOLDER, subfolder)
    os.makedirs(target_dir, exist_ok=True)
    destination = os.path.join(target_dir, unique_name)

    # Save and verify integrity with Pillow
    file_storage.save(destination)
    try:
        with Image.open(destination) as img:
            img.verify() # Ensure it's a valid image
    except Exception as e:
        if os.path.exists(destination):
            os.remove(destination)
        raise ValueError(f"Uploaded file is not a valid image: {e}")

    # Return URL accessible by frontend
    return f"/uploads/{subfolder}/{unique_name}"

def save_multiple_images(file_list, subfolder="issues", max_count=3):
    if len(file_list) > max_count:
        raise ValueError(f"You can upload a maximum of {max_count} images.")

    saved_urls = []
    for f in file_list:
        if f and f.filename:
            url = save_uploaded_image(f, subfolder=subfolder)
            saved_urls.append(url)
    return saved_urls
