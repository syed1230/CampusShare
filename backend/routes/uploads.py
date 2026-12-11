import os
import uuid
from flask import Blueprint, request, jsonify, session, send_from_directory
from db import get_db

uploads_bp = Blueprint("uploads", __name__)

UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads")
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


@uploads_bp.route("/api/resources/<int:resource_id>/image", methods=["POST"])
def upload_image(resource_id):
    if "student_id" not in session:
        return jsonify({"success": False, "message": "Please login first"}), 401

    file = request.files.get("image")
    if not file or file.filename == "":
        return jsonify({"success": False, "message": "No image file sent"}), 400

    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        return jsonify({"success": False, "message": "Only png, jpg, jpeg, webp allowed"}), 400

    conn = get_db()
    row = conn.execute(
        "SELECT student_id FROM Resources WHERE resource_id = ?", (resource_id,)
    ).fetchone()
    if not row:
        conn.close()
        return jsonify({"success": False, "message": "Resource not found"}), 404
    if row["student_id"] != session["student_id"]:
        conn.close()
        return jsonify({"success": False, "message": "Only the owner can add an image"}), 403

    filename = f"{uuid.uuid4().hex}.{ext}"
    file.save(os.path.join(UPLOAD_FOLDER, filename))
    image_path = f"/uploads/{filename}"

    conn.execute("UPDATE Resources SET image_path = ? WHERE resource_id = ?", (image_path, resource_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Image uploaded", "image_path": image_path}), 201


@uploads_bp.route("/uploads/<filename>")
def serve_image(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)