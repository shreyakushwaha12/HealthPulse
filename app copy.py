
from flask import Flask, render_template, request, jsonify
import sqlite3

app = Flask(__name__)

# Database connection
def get_db_connection():
    conn = sqlite3.connect("healthpulse.db")
    conn.row_factory = sqlite3.Row
    return conn

# Create database table
def create_table():
    conn = get_db_connection()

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

    conn.commit()
    conn.close()

# Homepage
@app.route("/")
def home():
    return render_template("index.html")

# Save health readings
@app.route("/save-reading", methods=["POST"])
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
            raise ValueError("Invalid heart rate")

        if not 1 <= spo2 <= 100:
            raise ValueError("Invalid oxygen level")

        if steps < 0 or not 0 <= sleep <= 24:
            raise ValueError("Invalid steps or sleep")

        conn = get_db_connection()

        conn.execute("""
            INSERT INTO health_readings
            (heart_rate, spo2, steps, sleep)
            VALUES (?, ?, ?, ?)
        """, (heart_rate, spo2, steps, sleep))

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

# View saved health history
@app.route("/history", methods=["GET"])
def health_history():
    conn = get_db_connection()

    readings = conn.execute("""
        SELECT * FROM health_readings
        ORDER BY id DESC
    """).fetchall()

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