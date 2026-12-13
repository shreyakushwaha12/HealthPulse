
from flask import (
    Flask, render_template, request, jsonify,
    redirect, url_for, session
)
import sqlite3
from functools import wraps
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)

# Session security (change this key before public deployment)
app.secret_key = "healthpulse-development-secret-key"

# Database connection
def get_db_connection():
    conn = sqlite3.connect("healthpulse.db")
    conn.row_factory = sqlite3.Row
    return conn


# Create and update database tables
def create_table():
    conn = get_db_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            email TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL
        )
    """)

    conn.execute("""
        CREATE TABLE IF NOT EXISTS health_readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            heart_rate INTEGER NOT NULL,
            spo2 INTEGER NOT NULL,
            steps INTEGER NOT NULL,
            sleep REAL NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Add user_id to an existing health_readings table
    columns = conn.execute(
        "PRAGMA table_info(health_readings)"
    ).fetchall()

    column_names = [column["name"] for column in columns]

    if "user_id" not in column_names:
        conn.execute("""
            ALTER TABLE health_readings
            ADD COLUMN user_id INTEGER
        """)

    conn.commit()
    conn.close()


# Login protection
def login_required(route_function):
    @wraps(route_function)
    def wrapper(*args, **kwargs):
        if "user_id" not in session:
            if request.path.startswith("/save-reading") or request.path.startswith("/history"):
                return jsonify({"error": "Please log in first."}), 401

            return redirect(url_for("login"))

        return route_function(*args, **kwargs)

    return wrapper


# Registration page
@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        if not username or not email or not password:
            return render_template(
                "register.html",
                error="Please fill in all fields."
            )

        if len(password) < 8:
            return render_template(
                "register.html",
                error="Password must contain at least 8 characters."
            )

        hashed_password = generate_password_hash(password)

        conn = get_db_connection()

        try:
            conn.execute("""
                INSERT INTO users (username, email, password)
                VALUES (?, ?, ?)
            """, (username, email, hashed_password))

            conn.commit()

        except sqlite3.IntegrityError:
            conn.close()
            return render_template(
                "register.html",
                error="Username or email already exists."
            )

        conn.close()
        return redirect(url_for("login"))

    return render_template("register.html")


# Login page
@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        conn = get_db_connection()

        user = conn.execute("""
            SELECT * FROM users WHERE email = ?
        """, (email,)).fetchone()

        conn.close()

        if user and check_password_hash(user["password"], password):
            session.clear()
            session["user_id"] = user["id"]
            session["username"] = user["username"]

            return redirect(url_for("home"))

        return render_template(
            "login.html",
            error="Invalid email or password."
        )

    return render_template("login.html")


# Logout
@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


# Homepage
@app.route("/")
@login_required
def home():
    return render_template("index.html")


# Save health readings
@app.route("/save-reading", methods=["POST"])
@login_required
def save_reading():
    data = request.get_json()

    if not data:
        return jsonify({"error": "No data received"}), 400

    try:
        heart_rate = int(data["heartRate"])
        spo2 = int(data["spo2"])
        steps = int(data["steps"])
        sleep = float(data["sleep"])

        if not 1 <= heart_rate <= 250:
            raise ValueError()

        if not 1 <= spo2 <= 100:
            raise ValueError()

        if steps < 0 or not 0 <= sleep <= 24:
            raise ValueError()

        conn = get_db_connection()

        conn.execute("""
            INSERT INTO health_readings
            (heart_rate, spo2, steps, sleep, user_id)
            VALUES (?, ?, ?, ?, ?)
        """, (
            heart_rate,
            spo2,
            steps,
            sleep,
            session["user_id"]
        ))

        conn.commit()
        conn.close()

        return jsonify({
            "message": "Health readings saved successfully!",
            "insights": {
                "heart_rate": heart_rate,
                "spo2": spo2,
                "steps": steps,
                "sleep": sleep
            }
        })

    except (ValueError, TypeError, KeyError):
        return jsonify({
            "error": "Please enter valid health readings."
        }), 400


# View only the logged-in user's health history
@app.route("/history", methods=["GET"])
@login_required
def health_history():
    conn = get_db_connection()

    readings = conn.execute("""
        SELECT * FROM health_readings
        WHERE user_id = ?
        ORDER BY id DESC
    """, (session["user_id"],)).fetchall()

    conn.close()

    return jsonify([
        {
            "id": row["id"],
            "heart_rate": row["heart_rate"],
            "spo2": row["spo2"],
            "steps": row["steps"],
            "sleep": row["sleep"],
            "created_at": row["created_at"]
        }
        for row in readings
    ])


if __name__ == "__main__":
    create_table()
    app.run(host="0.0.0.0", port=5000, debug=True)
