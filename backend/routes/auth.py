from flask import Blueprint, request, jsonify, session
from werkzeug.security import generate_password_hash, check_password_hash
from db import get_db

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/api/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    department = data.get("department", "").strip()

    if not name or not email or not password:
        return jsonify({"success": False, "message": "Name, email and password are required"}), 400

    conn = get_db()
    existing = conn.execute("SELECT 1 FROM Students WHERE email = ?", (email,)).fetchone()
    if existing:
        conn.close()
        return jsonify({"success": False, "message": "Email already registered"}), 409

    conn.execute(
        "INSERT INTO Students (name, email, password_hash, department) VALUES (?, ?, ?, ?)",
        (name, email, generate_password_hash(password), department),
    )
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Registration successful"}), 201


@auth_bp.route("/api/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    conn = get_db()
    student = conn.execute("SELECT * FROM Students WHERE email = ?", (email,)).fetchone()
    conn.close()

    if not student or not check_password_hash(student["password_hash"], password):
        return jsonify({"success": False, "message": "Invalid email or password"}), 401

    session["student_id"] = student["student_id"]
    return jsonify({
        "success": True,
        "message": "Login successful",
        "student_id": student["student_id"],
        "name": student["name"],
    })


@auth_bp.route("/api/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"success": True, "message": "Logged out"})