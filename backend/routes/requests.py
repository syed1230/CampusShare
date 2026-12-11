from flask import Blueprint, request, jsonify, session
from db import get_db

requests_bp = Blueprint("requests", __name__)


def notify(conn, student_id, message):
    conn.execute(
        "INSERT INTO Notifications (student_id, message) VALUES (?, ?)",
        (student_id, message),
    )


@requests_bp.route("/api/requests", methods=["POST"])
def create_request():
    if "student_id" not in session:
        return jsonify({"success": False, "message": "Please login first"}), 401

    data = request.get_json() or {}
    resource_id = data.get("resource_id")
    request_type = data.get("request_type", "").strip().lower()

    if not resource_id or request_type not in ("buy", "borrow"):
        return jsonify({"success": False,
                        "message": "resource_id and request_type (buy/borrow) are required"}), 400

    conn = get_db()
    res = conn.execute(
        "SELECT student_id, title, status FROM Resources WHERE resource_id = ?",
        (resource_id,),
    ).fetchone()

    if not res:
        conn.close()
        return jsonify({"success": False, "message": "Resource not found"}), 404
    if res["status"] != "available":
        conn.close()
        return jsonify({"success": False, "message": "Resource is not available"}), 400
    if res["student_id"] == session["student_id"]:
        conn.close()
        return jsonify({"success": False, "message": "You can't request your own item"}), 400

    duplicate = conn.execute(
        """SELECT 1 FROM Requests
           WHERE student_id = ? AND resource_id = ? AND status = 'pending'""",
        (session["student_id"], resource_id),
    ).fetchone()
    if duplicate:
        conn.close()
        return jsonify({"success": False, "message": "You already have a pending request"}), 409

    cur = conn.execute(
        "INSERT INTO Requests (student_id, resource_id, request_type) VALUES (?, ?, ?)",
        (session["student_id"], resource_id, request_type),
    )
    notify(conn, res["student_id"], f"New {request_type} request for '{res['title']}'")
    conn.commit()
    new_id = cur.lastrowid
    conn.close()
    return jsonify({"success": True, "message": "Request sent", "request_id": new_id}), 201


@requests_bp.route("/api/requests", methods=["GET"])
def list_requests():
    if "student_id" not in session:
        return jsonify({"success": False, "message": "Please login first"}), 401

    me = session["student_id"]
    conn = get_db()

    sent = conn.execute(
        """SELECT q.request_id, q.request_type, q.status, r.resource_id, r.title,
                  s.name AS owner_name
           FROM Requests q
           JOIN Resources r ON q.resource_id = r.resource_id
           JOIN Students s ON r.student_id = s.student_id
           WHERE q.student_id = ?
           ORDER BY q.request_id DESC""",
        (me,),
    ).fetchall()

    received = conn.execute(
        """SELECT q.request_id, q.request_type, q.status, r.resource_id, r.title,
                  s.name AS requester_name
           FROM Requests q
           JOIN Resources r ON q.resource_id = r.resource_id
           JOIN Students s ON q.student_id = s.student_id
           WHERE r.student_id = ?
           ORDER BY q.request_id DESC""",
        (me,),
    ).fetchall()
    conn.close()

    return jsonify({"success": True, "data": {
        "sent": [dict(r) for r in sent],
        "received": [dict(r) for r in received],
    }})


@requests_bp.route("/api/requests/<int:request_id>", methods=["PUT"])
def update_request(request_id):
    if "student_id" not in session:
        return jsonify({"success": False, "message": "Please login first"}), 401

    data = request.get_json() or {}
    new_status = data.get("status", "").strip().lower()
    if new_status not in ("accepted", "rejected", "completed"):
        return jsonify({"success": False,
                        "message": "status must be accepted, rejected or completed"}), 400

    conn = get_db()
    row = conn.execute(
        """SELECT q.student_id AS requester_id, q.request_type, q.status,
                  r.resource_id, r.title, r.student_id AS owner_id
           FROM Requests q
           JOIN Resources r ON q.resource_id = r.resource_id
           WHERE q.request_id = ?""",
        (request_id,),
    ).fetchone()

    if not row:
        conn.close()
        return jsonify({"success": False, "message": "Request not found"}), 404
    if row["owner_id"] != session["student_id"]:
        conn.close()
        return jsonify({"success": False, "message": "Only the owner can update this request"}), 403
    if new_status in ("accepted", "rejected") and row["status"] != "pending":
        conn.close()
        return jsonify({"success": False, "message": "Request is already " + row["status"]}), 400
    if new_status == "completed" and row["status"] != "accepted":
        conn.close()
        return jsonify({"success": False, "message": "Only accepted requests can be completed"}), 400

    conn.execute("UPDATE Requests SET status = ? WHERE request_id = ?", (new_status, request_id))

    if new_status == "completed" and row["request_type"] == "buy":
        conn.execute("UPDATE Resources SET status = 'sold' WHERE resource_id = ?", (row["resource_id"],))

    notify(conn, row["requester_id"], f"Your request for '{row['title']}' was {new_status}")
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": f"Request {new_status}"})