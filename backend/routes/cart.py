from flask import Blueprint, request, jsonify, session
from db import get_db

cart_bp = Blueprint("cart", __name__)


@cart_bp.route("/api/cart", methods=["POST"])
def add_to_cart():
    if "student_id" not in session:
        return jsonify({"success": False, "message": "Please login first"}), 401

    data = request.get_json() or {}
    resource_id = data.get("resource_id")
    if not resource_id:
        return jsonify({"success": False, "message": "resource_id is required"}), 400

    conn = get_db()
    resource = conn.execute(
        "SELECT student_id, status FROM Resources WHERE resource_id = ?", (resource_id,)
    ).fetchone()

    if not resource:
        conn.close()
        return jsonify({"success": False, "message": "Resource not found"}), 404
    if resource["status"] != "available":
        conn.close()
        return jsonify({"success": False, "message": "Resource is not available"}), 400
    if resource["student_id"] == session["student_id"]:
        conn.close()
        return jsonify({"success": False, "message": "You can't add your own item"}), 400

    existing = conn.execute(
        "SELECT 1 FROM Cart WHERE student_id = ? AND resource_id = ?",
        (session["student_id"], resource_id),
    ).fetchone()
    if existing:
        conn.close()
        return jsonify({"success": False, "message": "Already in your cart"}), 409

    conn.execute(
        "INSERT INTO Cart (student_id, resource_id) VALUES (?, ?)",
        (session["student_id"], resource_id),
    )
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Added to cart"}), 201


@cart_bp.route("/api/cart", methods=["GET"])
def view_cart():
    if "student_id" not in session:
        return jsonify({"success": False, "message": "Please login first"}), 401

    conn = get_db()
    rows = conn.execute(
        """SELECT ct.cart_id, r.resource_id, r.title, r.price, r.image_path,
                  s.name AS seller_name
           FROM Cart ct
           JOIN Resources r ON ct.resource_id = r.resource_id
           JOIN Students s ON r.student_id = s.student_id
           WHERE ct.student_id = ?""",
        (session["student_id"],),
    ).fetchall()
    conn.close()

    items = [dict(r) for r in rows]
    total = sum(item["price"] or 0 for item in items)
    return jsonify({"success": True, "data": {"items": items, "total": total}})


@cart_bp.route("/api/cart/<int:cart_id>", methods=["DELETE"])
def remove_from_cart(cart_id):
    if "student_id" not in session:
        return jsonify({"success": False, "message": "Please login first"}), 401

    conn = get_db()
    cur = conn.execute(
        "DELETE FROM Cart WHERE cart_id = ? AND student_id = ?",
        (cart_id, session["student_id"]),
    )
    conn.commit()
    conn.close()

    if cur.rowcount == 0:
        return jsonify({"success": False, "message": "Cart item not found"}), 404
    return jsonify({"success": True, "message": "Removed from cart"})