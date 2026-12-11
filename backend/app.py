from flask import Flask, jsonify
from flask_cors import CORS
from db import init_db
from routes.auth import auth_bp
from routes.resources import resources_bp
from routes.cart import cart_bp
from routes.requests import requests_bp
from routes.info import info_bp
from routes.uploads import uploads_bp

app = Flask(__name__)
app.secret_key = "change-this-later"
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024  # 5 MB max upload
CORS(app, supports_credentials=True)

app.register_blueprint(auth_bp)
app.register_blueprint(resources_bp)
app.register_blueprint(cart_bp)
app.register_blueprint(requests_bp)
app.register_blueprint(info_bp)
app.register_blueprint(uploads_bp)
init_db()


@app.route("/")
def home():
    return jsonify({"message": "CampusShare API is running"})


@app.route("/api/ping")
def ping():
    return jsonify({"success": True, "message": "Backend is working!"})


if __name__ == "__main__":
    app.run(debug=True)