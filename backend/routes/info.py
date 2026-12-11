from flask import Blueprint, jsonify, session
from db import get_db

info_bp = Blueprint("info", __name__)


@info_bp.route("/api/account", methods=["GET"])
def account():
    if "student_id" not in session:
        return jsonify({"success": False, "message": "Please login first"}), 401

    me = session["student_id"]
    conn = get_db()

    profile = conn.execute(
        "SELECT student_id, name, email, department FROM Students WHERE student_id = ?", (me,)
    ).fetchone()

    listings = conn.execute(
        """SELECT r.resource_id, r.title, c.category_name AS category, r.price, r.status
           FROM Resources r
           JOIN Categories c ON r.category_id = c.category_id
           WHERE r.student_id = ?
           ORDER BY r.resource_id DESC""",
        (me,),
    ).fetchall()

    notifications = conn.execute(
        """SELECT notification_id, message, is_read FROM Notifications
           WHERE student_id = ? ORDER BY notification_id DESC LIMIT 20""",
        (me,),
    ).fetchall()
    conn.close()

    return jsonify({"success": True, "data": {
        "profile": dict(profile),
        "listings": [dict(r) for r in listings],
        "notifications": [dict(n) for n in notifications],
    }})


@info_bp.route("/api/home", methods=["GET"])
def home_data():
    conn = get_db()

    categories = conn.execute(
        """SELECT c.category_name AS category, COUNT(r.resource_id) AS count
           FROM Categories c
           LEFT JOIN Resources r
             ON r.category_id = c.category_id AND r.status = 'available'
           GROUP BY c.category_id"""
    ).fetchall()

    featured = conn.execute(
        """SELECT r.resource_id, r.title, c.category_name AS category,
                  r.price, r.department, r.image_path
           FROM Resources r
           JOIN Categories c ON r.category_id = c.category_id
           WHERE r.status = 'available'
           ORDER BY r.resource_id DESC LIMIT 6"""
    ).fetchall()

    total_resources = conn.execute(
        "SELECT COUNT(*) FROM Resources WHERE status = 'available'"
    ).fetchone()[0]
    total_students = conn.execute("SELECT COUNT(*) FROM Students").fetchone()[0]
    conn.close()

    return jsonify({"success": True, "data": {
        "categories": [dict(c) for c in categories],
        "featured": [dict(f) for f in featured],
        "counts": {"resources": total_resources, "students": total_students},
    }})


@info_bp.route("/api/faq", methods=["GET"])
def faq():
    conn = get_db()
    rows = conn.execute("SELECT faq_id, question, answer FROM FAQ").fetchall()
    conn.close()
    return jsonify({"success": True, "data": [dict(r) for r in rows]})