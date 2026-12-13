
 // ==========================================
 // HEALTHPULSE - MAIN JAVASCRIPT
 // ==========================================

let healthCharts = {};

// ==========================================
// ANDROID APP DETECTION
// ==========================================

function isAndroidApp() {
    return typeof window.AndroidHealthPulse !== "undefined";
}

// ==========================================
// FIND NEARBY DOCTORS
// ==========================================

function findDoctors() {
    const message = document.getElementById("mapMessage");
    const mapContainer = document.getElementById("doctorMap");

    if (!message || !mapContainer) return;

    message.textContent = "Requesting phone location...";

    window.onNativeLocationSuccess = function(latitude, longitude) {
        message.textContent = "Location detected! Finding nearby doctors...";

        mapContainer.style.display = "block";
        mapContainer.style.minHeight = "350px";

        mapContainer.innerHTML = `
            <iframe
                width="100%"
                height="350"
                style="border:0; border-radius:16px;"
                loading="lazy"
                allowfullscreen
                referrerpolicy="no-referrer-when-downgrade"
                src="https://www.google.com/maps?q=doctors+near+${latitude},${longitude}&output=embed">
            </iframe>
        `;

        message.textContent = "Nearby doctors displayed successfully.";
    };

    window.onNativeLocationError = function(error) {
        message.textContent = error;
    };

    if (
        isAndroidApp() &&
        typeof window.AndroidHealthPulse.requestLocation === "function"
    ) {
        window.AndroidHealthPulse.requestLocation();
        return;
    }

    if (!navigator.geolocation) {
        message.textContent = "Location is not supported by this browser.";
        return;
    }

    navigator.geolocation.getCurrentPosition(
        function(position) {
            window.onNativeLocationSuccess(
                position.coords.latitude,
                position.coords.longitude
            );
        },
        function() {
            message.textContent =
                "Unable to access location. Please check permissions.";
        },
        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
}

// ==========================================
// HEALTH INSIGHTS
// ==========================================

function generateHealthInsights(reading) {

    const insights = [];

    const heartRate = Number(
        reading.heart_rate ?? reading.heartRate ?? 0
    );

    const spo2 = Number(reading.spo2 ?? 0);
    const steps = Number(reading.steps ?? 0);
    const sleep = Number(reading.sleep ?? 0);

    function addInsight(title, message, status) {
        insights.push({ title, message, status });
    }

    if (heartRate > 0) {
        if (heartRate < 50 || heartRate > 120) {
            addInsight(
                "Heart Rate",
                `Your heart rate is ${heartRate} BPM, outside the expected range. Recheck the reading and seek medical advice if it persists or you have symptoms.`,
                "danger"
            );
        } else if (heartRate < 60 || heartRate > 100) {
            addInsight(
                "Heart Rate",
                `Your heart rate is ${heartRate} BPM. It is outside the typical resting range for many adults. Monitor it.`,
                "warning"
            );
        } else {
            addInsight(
                "Heart Rate",
                `Your heart rate is ${heartRate} BPM, within the typical adult resting range.`,
                "normal"
            );
        }
    }

    if (spo2 > 0) {
        if (spo2 < 92) {
            addInsight(
                "Oxygen Saturation",
                `Your oxygen saturation is ${spo2}%. This is low. Seek urgent medical advice, especially if you have breathing difficulty.`,
                "danger"
            );
        } else if (spo2 < 95) {
            addInsight(
                "Oxygen Saturation",
                `Your oxygen saturation is ${spo2}%. Recheck the reading and monitor it.`,
                "warning"
            );
        } else {
            addInsight(
                "Oxygen Saturation",
                `Your oxygen saturation is ${spo2}%, within the usual range.`,
                "normal"
            );
        }
    }

    if (sleep > 0) {
        if (sleep < 7) {
            addInsight(
                "Sleep",
                `You recorded ${sleep} hours of sleep, below the recommended 7–9 hours for most adults.`,
                "warning"
            );
        } else if (sleep <= 9) {
            addInsight(
                "Sleep",
                `You recorded ${sleep} hours of sleep, within the recommended range.`,
                "normal"
            );
        } else {
            addInsight(
                "Sleep",
                `You recorded ${sleep} hours of sleep. This is above the usual 7–9 hour target.`,
                "warning"
            );
        }
    }

    if (steps >= 0) {
        if (steps < 5000) {
            addInsight(
                "Daily Activity",
                `You recorded ${steps} steps. Consider gradually increasing your daily activity.`,
                "warning"
            );
        } else {
            addInsight(
                "Daily Activity",
                `Great! You recorded ${steps} steps. Keep maintaining your daily movement.`,
                "normal"
            );
        }
    }

    return insights;
}

// ==========================================
// ADVANCED HEALTH ANALYSIS
// ==========================================

function analyzeAdvancedHealth(reading) {

    const analysis = [];

    const heartRate = Number(
        reading.heart_rate ?? reading.heartRate ?? 0
    );

    const spo2 = Number(reading.spo2 ?? 0);
    const steps = Number(reading.steps ?? 0);
    const sleep = Number(reading.sleep ?? 0);

    if (heartRate > 0) {
        analysis.push(
            heartRate < 50 || heartRate > 120
                ? "Attention: Your heart rate is outside the expected range. Consider seeking medical advice, especially if you have symptoms."
                : "Heart rate analysis: No unusual value detected in this reading."
        );
    }

    if (spo2 > 0) {
        analysis.push(
            spo2 < 92
                ? "Attention: Your oxygen saturation reading is low. Recheck it and seek urgent medical advice if it remains low or you have breathing difficulty."
                : "Oxygen analysis: No low oxygen alert detected."
        );
    }

    if (sleep > 0 && sleep < 7) {
        analysis.push(
            "Sleep analysis: Your sleep duration is below the recommended range."
        );
    }

    if (steps < 5000) {
        analysis.push(
            "Activity analysis: Try gradually increasing your daily physical activity."
        );
    }

    return analysis;
}

// ==========================================
// HEALTH TREND PREDICTION
// ==========================================

function predictHealthTrends(readings) {

    if (!readings || readings.length < 3) {
        return [
            "At least 3 health readings are required to analyze trends."
        ];
    }

    const recentReadings = readings.slice(0, 5).reverse();

    const metrics = [
        { key: "heart_rate", alternate: "heartRate", name: "Heart Rate" },
        { key: "spo2", name: "Oxygen Saturation" },
        { key: "steps", name: "Daily Steps" },
        { key: "sleep", name: "Sleep Duration" }
    ];

    const predictions = [];

    metrics.forEach(metric => {

        const values = recentReadings
            .map(item => Number(
                item[metric.key] ?? item[metric.alternate] ?? 0
            ))
            .filter(value => Number.isFinite(value) && value > 0);

        if (values.length < 3) return;

        const changes = [];

        for (let i = 1; i < values.length; i++) {
            changes.push(values[i] - values[i - 1]);
        }

        const averageChange =
            changes.reduce((sum, value) => sum + value, 0) /
            changes.length;

        const estimatedValue =
            values[values.length - 1] + averageChange;

        predictions.push(
            `${metric.name}: Average change ${averageChange.toFixed(1)} per reading. Estimated next value: ${estimatedValue.toFixed(1)}.`
        );
    });

    if (predictions.length === 0) {
        predictions.push("Not enough valid readings to analyze trends.");
    }

    predictions.push(
        "These are simple estimates, not medical predictions or diagnoses."
    );

    return predictions;
}

// ==========================================
// HEALTH ALERTS
// ==========================================

function checkHealthAlerts(reading) {

    const alerts = [];

    const heartRate = Number(
        reading.heart_rate ?? reading.heartRate ?? 0
    );

    const spo2 = Number(reading.spo2 ?? 0);

    if (heartRate > 0 && (heartRate < 50 || heartRate > 120)) {
        alerts.push(
            `Heart rate alert: Your recorded heart rate is ${heartRate} BPM.`
        );
    }

    if (spo2 > 0 && spo2 < 92) {
        alerts.push(
            `Oxygen alert: Your recorded oxygen saturation is ${spo2}%.`
        );
    }

    const container = document.getElementById("healthAlerts");

    if (container) {
        container.innerHTML = alerts.length
            ? alerts.map(alert =>
                `<p class="health-alert">${alert}</p>`
              ).join("")
            : "<p>No critical alerts detected in this reading.</p>";
    }

    return alerts;
}

// ==========================================
// DISPLAY HEALTH INSIGHTS
// ==========================================

function displayInsights(reading) {

    const container = document.getElementById("healthInsights");

    if (!container) return;

    const insights = generateHealthInsights(reading);

    container.innerHTML = insights.map(item => {

        const labels = {
            danger: "HIGH",
            warning: "WARNING",
            normal: "NORMAL"
        };

        const icons = {
            danger: "🔴",
            warning: "🟠",
            normal: "🟢"
        };

        return `
            <div class="insight-item insight-${item.status}">
                <div class="insight-heading">
                    <span class="insight-icon">${icons[item.status]}</span>
                    <strong>${item.title}</strong>
                    <span class="insight-status">${labels[item.status]}</span>
                </div>
                <p>${item.message}</p>
            </div>
        `;

    }).join("");
}

// ==========================================
// DISPLAY ADVANCED ANALYSIS
// ==========================================

function displayAdvancedAnalysis(reading) {

    const container = document.getElementById("advancedAnalysis");

    if (!container) return;

    container.innerHTML = analyzeAdvancedHealth(reading)
        .map(item => `<p class="analysis-item">${item}</p>`)
        .join("");
}

// ==========================================
// DISPLAY HEALTH PREDICTIONS
// ==========================================

function displayHealthPredictions(readings) {

    const container = document.getElementById("healthPrediction");

    if (!container) return;

    container.innerHTML = predictHealthTrends(readings)
        .map(item => `<p class="prediction-item">${item}</p>`)
        .join("");
}

// ==========================================
// NOTIFICATIONS
// ==========================================

const notificationButton =
    document.getElementById("enableNotifications");

const notificationStatus =
    document.getElementById("notificationStatus");

window.onAndroidNotificationPermissionResult = function(granted) {

    if (notificationStatus) {
        notificationStatus.textContent = granted
            ? "Phone notifications enabled successfully."
            : "Notification permission denied. Enable it in app settings.";
    }

    if (notificationButton) {
        notificationButton.disabled = false;
    }
};

if (notificationButton) {

    notificationButton.addEventListener("click", async function() {

        notificationButton.disabled = true;

        try {

            if (isAndroidApp()) {

                notificationStatus.textContent =
                    "Requesting phone notification permission...";

                window.AndroidHealthPulse.requestNotificationPermission();
                return;
            }

            if (!("Notification" in window)) {
                notificationStatus.textContent =
                    "Browser notifications are not supported.";
                return;
            }

            if (!window.isSecureContext) {
                notificationStatus.textContent =
                    "Open HealthPulse using localhost or HTTPS.";
                return;
            }

            const permission = await Notification.requestPermission();

            notificationStatus.textContent =
                permission === "granted"
                    ? "Laptop notifications enabled successfully."
                    : "Please allow notifications in browser settings.";

        } catch (error) {

            console.error(error);

            notificationStatus.textContent =
                "Unable to enable notifications.";

        } finally {

            if (!isAndroidApp() && notificationButton) {
                notificationButton.disabled = false;
            }
        }
    });
}

// ==========================================
// SEND HEALTH NOTIFICATIONS
// ==========================================

function sendHealthNotifications(alerts) {

    if (!alerts || alerts.length === 0) return;

    if (isAndroidApp()) {

        alerts.forEach(alert => {
            window.AndroidHealthPulse.showNotification(
                "HealthPulse Health Alert",
                alert
            );
        });

        return;
    }

    if (
        "Notification" in window &&
        Notification.permission === "granted"
    ) {

        alerts.forEach(alert => {

            new Notification("HealthPulse Health Alert", {
                body: alert,
                icon: "/static/healthpulse-icon.png"
            });

        });
    }
}

// ==========================================
// CHART DATE HELPERS
// ==========================================

function parseHealthChartDate(value) {

    if (!value) return null;

    const text = String(value).trim();

    // Format: YYYY-MM-DD or YYYY-MM-DD HH:mm:ss
    const isoMatch = text.match(
        /^(\d{4})-(\d{2})-(\d{2})/
    );

    if (isoMatch) {
        const date = new Date(
            Number(isoMatch[1]),
            Number(isoMatch[2]) - 1,
            Number(isoMatch[3])
        );

        return Number.isNaN(date.getTime()) ? null : date;
    }

    // Format: DD/MM/YYYY
    const dmyMatch = text.match(
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})/
    );

    if (dmyMatch) {
        const date = new Date(
            Number(dmyMatch[3]),
            Number(dmyMatch[2]) - 1,
            Number(dmyMatch[1])
        );

        return Number.isNaN(date.getTime()) ? null : date;
    }

    const date = new Date(text);

    return Number.isNaN(date.getTime()) ? null : date;
}

// ==========================================
// MONTH LABEL PLUGIN
// ==========================================

const healthPulseMonthPlugin = {

    id: "healthPulseMonth",

    afterDraw(chart, args, options) {

        const monthLabel = options.monthLabel;

        if (!monthLabel) return;

        const ctx = chart.ctx;

        ctx.save();

        ctx.font = "600 12px Arial";
        ctx.fillStyle = options.color || "#526477";
        ctx.textAlign = "right";
        ctx.textBaseline = "top";

        ctx.fillText(
            monthLabel,
            chart.width - 12,
            8
        );

        ctx.restore();
    }
};

// ==========================================
// UPDATE HEALTH CHARTS
// ==========================================

function updateHealthCharts(readings) {

    if (typeof Chart === "undefined") {
        console.error("Chart.js is not loaded.");
        return;
    }

    if (!readings || readings.length === 0) return;

    // Sort readings chronologically
    const orderedReadings = [...readings].reverse();

    // Find latest recorded date
    const validReadings = orderedReadings
        .map(reading => ({
            reading,
            date: parseHealthChartDate(reading.created_at)
        }))
        .filter(item => item.date !== null);

    if (validReadings.length === 0) return;

    const latestDate = validReadings[
        validReadings.length - 1
    ].date;

    // Latest recorded month and year
    const monthLabel =
        latestDate.toLocaleString("en-US", {
            month: "short"
        }) +
        " " +
        String(latestDate.getFullYear()).slice(-2);

    // Only show readings from the latest recorded month
    const monthlyReadings = validReadings.filter(item => {

        return (
            item.date.getMonth() === latestDate.getMonth() &&
            item.date.getFullYear() === latestDate.getFullYear()
        );

    });

    // Display date numbers only
    const labels = monthlyReadings.map(item =>
        item.date.getDate()
    );

    const chartConfigs = [

        {
            id: "heartRateChart",
            label: "Heart Rate (BPM)",
            key: "heart_rate",
            alternate: "heartRate",
            color: "#4776e6",
            type: "line"
        },

        {
            id: "spo2Chart",
            label: "Oxygen Saturation (%)",
            key: "spo2",
            color: "#28b8a5",
            type: "line"
        },

        {
            id: "stepsChart",
            label: "Daily Steps",
            key: "steps",
            color: "#f4a340",
            type: "bar"
        },

        {
            id: "sleepChart",
            label: "Sleep Duration (Hours)",
            key: "sleep",
            color: "#9874df",
            type: "line"
        }

    ];

    chartConfigs.forEach(config => {

        const canvas = document.getElementById(config.id);

        if (!canvas) return;

        // Destroy previous chart before refreshing
        if (healthCharts[config.id]) {
            healthCharts[config.id].destroy();
        }

        const values = monthlyReadings.map(item => {

            return Number(
                item.reading[config.key] ??
                item.reading[config.alternate] ??
                0
            );

        });

        healthCharts[config.id] = new Chart(canvas, {

            type: config.type,

            data: {

                labels: labels,

                datasets: [{

                    label: config.label,

                    data: values,

                    borderColor: config.color,

                    backgroundColor:
                        config.type === "bar"
                            ? config.color + "99"
                            : config.color + "22",

                    borderWidth: 2.5,

                    fill: config.type === "line",

                    tension: 0.35,

                    pointRadius: config.type === "line" ? 3 : 0,

                    pointHoverRadius: 6,

                    pointBackgroundColor: "#ffffff",

                    pointBorderColor: config.color,

                    pointBorderWidth: 2,

                    borderRadius: config.type === "bar" ? 7 : 0

                }]

            },

            plugins: [healthPulseMonthPlugin],

            options: {

                responsive: true,

                maintainAspectRatio: false,

                layout: {

                    padding: {
                        top: 25,
                        bottom: 5,
                        left: 5,
                        right: 5
                    }

                },

                plugins: {

                    legend: {

                        display: true,

                        position: "top",

                        align: "start",

                        labels: {

                            boxWidth: 12,

                            boxHeight: 8,

                            padding: 10,

                            font: {
                                size: 11
                            }

                        }

                    },

                    healthPulseMonth: {

                        monthLabel: monthLabel,

                        color: "#526477"

                    },

                    tooltip: {

                        callbacks: {

                            title: function(context) {

                                return (
                                    monthLabel +
                                    " - " +
                                    context[0].label
                                );

                            }

                        }

                    }

                },

                scales: {

                    x: {

                        ticks: {

                            color: "#687586",

                            font: {
                                size: 10
                            },

                            maxRotation: 0,

                            minRotation: 0,

                            autoSkip: true,

                            maxTicksLimit: 10

                        },

                        grid: {
                            display: false
                        }

                    },

                    y: {

                        beginAtZero: config.id === "stepsChart",

                        ticks: {

                            color: "#687586",

                            font: {
                                size: 10
                            }

                        },

                        grid: {

                            color: "rgba(120, 140, 160, 0.12)"

                        }

                    }

                }

            }

        });

    });
}

// ==========================================
// LOAD DASHBOARD
// ==========================================

async function loadDashboard() {

    try {

        const response = await fetch("/history");

        if (!response.ok) {
            throw new Error("Unable to load health history.");
        }

        const readings = await response.json();

        if (!Array.isArray(readings) || readings.length === 0) {
            return;
        }

        const latest = readings[0];

        updateDashboardCards(latest);

        displayInsights(latest);

        displayAdvancedAnalysis(latest);

        displayHealthPredictions(readings);

        checkHealthAlerts(latest);

        updateHealthCharts(readings);

    } catch (error) {

        console.error("Dashboard error:", error);

    }
}

// ==========================================
// UPDATE DASHBOARD CARDS
// ==========================================

function updateDashboardCards(reading) {

    const values = {

        dashboardHeartRate:
            reading.heart_rate ?? reading.heartRate ?? "--",

        dashboardSpo2:
            reading.spo2 ?? "--",

        dashboardSteps:
            reading.steps ?? "--",

        dashboardSleep:
            reading.sleep ?? "--"

    };

    Object.entries(values).forEach(([id, value]) => {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }

    });
}

// ==========================================
// SAVE HEALTH READING
// ==========================================

const healthForm = document.getElementById("healthForm");

if (healthForm) {

    healthForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const heartRate = Number(
            document.getElementById("heartRate")?.value
        );

        const spo2 = Number(
            document.getElementById("spo2")?.value
        );

        const steps = Number(
            document.getElementById("steps")?.value
        );

        const sleep = Number(
            document.getElementById("sleep")?.value
        );

        if (
            !Number.isFinite(heartRate) ||
            !Number.isFinite(spo2) ||
            !Number.isFinite(steps) ||
            !Number.isFinite(sleep) ||
            heartRate <= 0 ||
            spo2 <= 0 ||
            spo2 > 100 ||
            steps < 0 ||
            sleep <= 0
        ) {

            alert("Please enter valid health readings.");

            return;
        }

        const reading = {
            heartRate,
            spo2,
            steps,
            sleep
        };

        try {

            const response = await fetch("/save-reading", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(reading)

            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Unable to save reading."
                );
            }

            const alerts = checkHealthAlerts(reading);

            sendHealthNotifications(alerts);

            // Refresh dashboard and all four charts
            await loadDashboard();

            healthForm.reset();

            alert("Health reading saved successfully!");

        } catch (error) {

            console.error("Save error:", error);

            alert(
                error.message ||
                "Unable to save health reading."
            );

        }

    });

}

// ==========================================
// INITIALIZE DASHBOARD
// ==========================================

document.addEventListener("DOMContentLoaded", function() {

    loadDashboard();

});

// ==========================================
// ANDROID NOTIFICATION CALLBACK
// ==========================================

window.onNativeNotificationPermissionResult = function(granted) {

    const status = document.getElementById("notificationStatus");

    if (status) {

        status.textContent = granted
            ? "Phone notifications enabled successfully."
            : "Notification permission denied. Enable it in app settings.";

    }

    if (notificationButton) {
        notificationButton.disabled = false;
    }

};
