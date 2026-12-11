from flask import Blueprint, request, jsonify, session
from db import get_db

resources_bp = Blueprint("resources", __name__)

SELECT_RESOURCE = """
    SELECT r.resource_id, r.title, c.category_name AS category, r.isbn, r.course,
           r.semester, r.department, r.price, r.item_condition AS condition,
           r.description, r.image_path, r.status,
           s.name AS seller_name, r.student_id
    FROM Resources r
    JOIN Categories c ON r.category_id = c.category_id
    JOIN Students s ON r.student_id = s.student_id
"""


@resources_bp.route("/api/resources", methods=["POST"])
def add_resource():
    if "student_id" not in session:
        return jsonify({"success": False, "message": "Please login first"}), 401

    data = request.get_json() or {}
    title = data.get("title", "").strip()
    category = data.get("category", "").strip()
    price = data.get("price", 0)

    if not title or not category:
        return jsonify({"success": False, "message": "Title and category are required"}), 400

    try:
        price = float(price)
    except (TypeError, ValueError):
        return jsonify({"success": False, "message": "Price must be a number"}), 400

    conn = get_db()
    cat = conn.execute(
        "SELECT category_id FROM Categories WHERE category_name = ?", (category,)
    ).fetchone()
    if not cat:
        conn.close()
        return jsonify({"success": False, "message": "Invalid category"}), 400

    cur = conn.execute(
        """INSERT INTO Resources
           (student_id, title, category_id, isbn, course, semester, department,
            price, item_condition, description)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            session["student_id"], title, cat["category_id"],
            data.get("isbn", ""), data.get("course", ""), data.get("semester", ""),
            data.get("department", ""), price, data.get("condition", ""),
            data.get("description", ""),
        ),
    )
    conn.commit()
    new_id = cur.lastrowid
    conn.close()
    return jsonify({"success": True, "message": "Resource listed", "resource_id": new_id}), 201


@resources_bp.route("/api/resources", methods=["GET"])
def list_resources():
    query = SELECT_RESOURCE + " WHERE r.status = 'available'"
    params = []

    filters = {
        "dept": ("r.department = ?", None),
        "semester": ("r.semester = ?", None),
        "course": ("r.course = ?", None),
        "category": ("c.category_name = ?", None),
    }
    for key, (clause, _) in filters.items():
        value = request.args.get(key)
        if value:
            query += " AND " + clause
            params.append(value)

    max_price = request.args.get("max_price")
    if max_price:
        try:
            params.append(float(max_price))
            query += " AND r.price <= ?"
        except ValueError:
            return jsonify({"success": False, "message": "max_price must be a number"}), 400

    q = request.args.get("q")
    if q:
        query += " AND (r.title LIKE ? OR r.description LIKE ? OR r.isbn LIKE ?)"
        params.extend([f"%{q}%"] * 3)

    query += " ORDER BY r.resource_id DESC"

    conn = get_db()
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return jsonify({"success": True, "data": [dict(r) for r in rows]})


@resources_bp.route("/api/resources/<int:resource_id>", methods=["GET"])
def get_resource(resource_id):
    conn = get_db()
    row = conn.execute(SELECT_RESOURCE + " WHERE r.resource_id = ?", (resource_id,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"success": False, "message": "Resource not found"}), 404
    return jsonify({"success": True, "data": dict(row)})