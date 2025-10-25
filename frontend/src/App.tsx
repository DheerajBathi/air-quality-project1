import React, { useEffect, useState } from "react";
import axios from "axios";
import "chart.js/auto";
import { FaGithub, FaLinkedin, FaMoon, FaSun, FaBell } from "react-icons/fa";
import Chart from "react-apexcharts";

interface SensorData {
  pm25: number;
  temperature?: number;
  humidity?: number;
  timestamp?: string;
}

interface PredictionData {
  pred_pm25: number;
  pred_aqi: number;
}

const API = "http://127.0.0.1:8000";

const getAQIStatus = (aqi: number) => {
  if (aqi <= 50) return { text: "Good", color: "#4caf50" };
  if (aqi <= 100) return { text: "Moderate", color: "#ffeb3b", textColor: "#000" };
  if (aqi <= 150) return { text: "Unhealthy for Sensitive Groups", color: "#ff9800" };
  if (aqi <= 200) return { text: "Unhealthy", color: "#f44336" };
  if (aqi <= 300) return { text: "Very Unhealthy", color: "#9c27b0" };
  return { text: "Hazardous", color: "#7b1fa2" };
};

const pm25ToAQI = (pm25: number): number => {
  if (pm25 <= 12) return Math.round((50 / 12) * pm25);
  if (pm25 <= 35.4) return Math.round(((100 - 51) / (35.4 - 12.1)) * (pm25 - 12.1) + 51);
  if (pm25 <= 55.4) return Math.round(((150 - 101) / (55.4 - 35.5)) * (pm25 - 35.5) + 101);
  if (pm25 <= 150.4) return Math.round(((200 - 151) / (150.4 - 55.5)) * (pm25 - 55.5) + 151);
  if (pm25 <= 250.4) return Math.round(((300 - 201) / (250.4 - 150.5)) * (pm25 - 150.5) + 201);
  if (pm25 <= 350.4) return Math.round(((400 - 301) / (350.4 - 250.5)) * (pm25 - 250.5) + 301);
  if (pm25 <= 500.4) return Math.round(((500 - 401) / (500.4 - 350.5)) * (pm25 - 350.5) + 401);
  return 500;
};

interface Developer {
  name: string;
  role: string;
  description: string;
  image: string;
  github: string;
  linkedin: string;
}

const developers: Developer[] = [
  {
    name: "M Siva Mani",
    role: "Frontend Developer",
    description: "Designs UI components and ensures responsive layout.",
    image: "https://i.pravatar.cc/150?img=1",
    github: "https://github.com/MosaSivaMani",
    linkedin: "https://linkedin.com/in/alicejohnson",
  },
  {
    name: "Dheeraj",
    role: "Backend & Cloud",
    description: "Builds API endpoints and manages database connectivity.",
    image: "/PS.jpg",
    github: "https://github.com/DheerajBathi",
    linkedin: "https://linkedin.com/in/bobsmith",
  },
  {
    name: "Bhargav Rajesh",
    role: "ML Engineer",
    description: "Trains predictive models and integrates ML into backend.",
    image: "https://i.pravatar.cc/150?img=3",
    github: "https://github.com/Bhargav6161",
    linkedin: "https://linkedin.com/in/carollee",
  },
  {
    name: "Rohit Varma",
    role: "UI/UX Designer",
    description: "Creates design mockups and enhances user experience.",
    image: "https://i.pravatar.cc/150?img=4",
    github: "https://github.com/varmarohit880",
    linkedin: "https://linkedin.com/in/davidkim",
  },
];

type AlertItem = { time: string; aqi: number; pm25: number; message: string };

const App: React.FC = () => {
  const [latest, setLatest] = useState<SensorData | null>(null);
  const [history, setHistory] = useState<SensorData[]>([]);
  const [prediction, setPrediction] = useState<PredictionData | null>(null);
  const [activeTab, setActiveTab] = useState<"dashboard" | "history" | "developers" | "about" | "alerts">("dashboard");
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  const fetchHistory = async () => {
    try {
      const res = await axios.get<SensorData[]>(`${API}/history?limit=24`);
      setHistory(res.data.filter(Boolean));
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLatest = async () => {
    try {
      const res = await axios.get<SensorData>(`${API}/latest`);
      setLatest(res.data);
      setHistory((prev) => [...prev.slice(-23), res.data].filter(Boolean));

      // Create an alert if hazardous (AQI > 300)
      const aqi = pm25ToAQI(res.data.pm25);
      if (aqi > 300) {
        const alert: AlertItem = {
          time: res.data.timestamp ? new Date(res.data.timestamp).toLocaleString() : new Date().toLocaleString(),
          aqi,
          pm25: res.data.pm25,
          message: "Hazardous air quality detected",
        };
        setAlerts((prev) => {
          // avoid duplicate consecutive identical alerts
          const last = prev[prev.length - 1];
          if (last && last.aqi === alert.aqi && last.pm25 === alert.pm25 && last.message === alert.message) return prev;
          return [...prev, alert];
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPrediction = async () => {
    try {
      const res = await axios.get<PredictionData>(`${API}/predict`);
      setPrediction(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchHistory();
    fetchLatest();
    fetchPrediction();
    const interval = setInterval(() => {
      fetchHistory();
      fetchLatest();
      fetchPrediction();
    }, 10000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const backgroundColor = darkMode ? "#121212" : "#f5f5f5";
  const textColor = darkMode ? "#fff" : "#000";

  return (
    <div style={{ fontFamily: "'Roboto', Arial, sans-serif", background: backgroundColor, color: textColor, minHeight: "100vh", width: "100vw" }}>
      {/* Navbar */}
      <nav
        style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          padding: "15px 30px",
          background: darkMode ? "#1f1f1f" : "#1e88e5",
          color: "#fff",
          fontWeight: 600,
          boxShadow: "0 4px 6px rgba(0,0,0,0.2)",
          gap: 20,
        }}
      >
        <span style={{ cursor: "pointer" }} onClick={() => setActiveTab("dashboard")}>
          Dashboard
        </span>
        <span style={{ cursor: "pointer" }} onClick={() => setActiveTab("history")}>
          History
        </span>

        {/* Alerts icon (bell) */}
        <button
          aria-label="Alerts"
          title="Alerts"
          onClick={() => setActiveTab("alerts")}
          style={{
            background: "transparent",
            border: "none",
            color: "#fff",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: 6,
          }}
        >
          <FaBell />
          {/* small badge for unread/hazard count */}
          {alerts.length > 0 && (
            <span
              style={{
                background: "#d32f2f",
                color: "#fff",
                borderRadius: 999,
                padding: "2px 7px",
                fontSize: 12,
                marginLeft: 4,
                fontWeight: 700,
              }}
            >
              {alerts.length}
            </span>
          )}
        </button>

        <span style={{ cursor: "pointer" }} onClick={() => setActiveTab("developers")}>
          Developers
        </span>
        <span style={{ cursor: "pointer" }} onClick={() => setActiveTab("about")}>
          About
        </span>
        <button
          onClick={() => setDarkMode(!darkMode)}
          style={{
            marginLeft: 20,
            padding: "6px 12px",
            borderRadius: 6,
            border: "none",
            cursor: "pointer",
            fontWeight: 600,
            background: darkMode ? "#fff" : "#1f1f1f",
            color: darkMode ? "#000" : "#fff",
          }}
        >
          {darkMode ? <FaSun /> : <FaMoon />}
        </button>
      </nav>

      {/* Render Tabs */}
      {activeTab === "dashboard" && <Dashboard latest={latest} prediction={prediction} history={history} darkMode={darkMode} />}
      {activeTab === "history" && <HistoryTable history={history} darkMode={darkMode} />}
      {activeTab === "developers" && <DevelopersSection developers={developers} darkMode={darkMode} />}
      {activeTab === "about" && <AboutPage darkMode={darkMode} />}
      {activeTab === "alerts" && <AlertsPage alerts={alerts} darkMode={darkMode} />}
    </div>
  );
};

// -----------------------------
// Dashboard (combined ApexChart)
// -----------------------------
const Dashboard = ({ latest, prediction, history, darkMode }: any) => {
  const pm25Series = history.map((h: SensorData) => (h.pm25 != null ? h.pm25 : 0));
  const tempSeries = history.map((h: SensorData) => (h.temperature != null ? h.temperature : 0));
  const humSeries = history.map((h: SensorData) => (h.humidity != null ? h.humidity : 0));
  const categories = history.map((h: SensorData) =>
    h.timestamp ? new Date(h.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""
  );

  const colors = ["#1e88e5", "#c62828", "#00796b"];

  const series = [
    { name: "PM2.5 (µg/m³)", data: pm25Series, type: "area" },
    { name: "Temperature (°C)", data: tempSeries, type: "line" },
    { name: "Humidity (%)", data: humSeries, type: "line" },
  ];

  const options: any = {
    chart: {
      id: "combined-aqi-chart",
      type: "line",
      toolbar: { show: false },
      zoom: { enabled: false },
      animations: { enabled: true },
    },
    stroke: { curve: "smooth", width: [3, 2, 2] },
    colors,
    markers: { size: 4 },
    fill: {
      type: ["gradient", "solid", "solid"],
      gradient: {
        shade: "light",
        type: "vertical",
        shadeIntensity: 0.3,
        opacityFrom: 0.6,
        opacityTo: 0.05,
        stops: [0, 90, 100],
      },
    },
    xaxis: { categories, labels: { rotate: -45 }, title: { text: "Time" }, tooltip: { enabled: false } },
    yaxis: [
      {
        title: { text: "PM2.5 (µg/m³)" },
        min: 0,
        max: Math.max(100, Math.ceil((Math.max(...pm25Series, 0) + 10) / 10) * 10),
        labels: { style: { color: colors[0] } },
      },
      {
        opposite: true,
        title: { text: "Temperature (°C)" },
        min: 0,
        max: Math.max(50, Math.ceil((Math.max(...tempSeries, 0) + 5) / 5) * 5),
        labels: { style: { color: colors[1] } },
      },
      {
        opposite: true,
        title: { text: "Humidity (%)" },
        min: 0,
        max: 100,
        labels: { style: { color: colors[2] } },
      },
    ],
    tooltip: {
      shared: true,
      intersect: false,
      y: {
        formatter: function (val: number, opts: any) {
          const seriesName = opts.seriesName;
          if (seriesName?.includes("PM2.5")) {
            const aqi = pm25ToAQI(val);
            const cat = getAQIStatus(aqi).text;
            return `${val} µg/m³ — AQI ${aqi} (${cat})`;
          }
          if (seriesName?.includes("Temperature")) return `${val} °C`;
          if (seriesName?.includes("Humidity")) return `${val} %`;
          return val;
        },
      },
    },
    legend: { position: "top" },
    grid: { borderColor: darkMode ? "#333" : "#e6e6e6" },
  };

  return (
    <div style={{ display: "flex", flexDirection: "row", padding: 30, gap: 30, flexWrap: "wrap" }}>
      <div style={{ flex: "1 1 350px", display: "flex", flexDirection: "column", gap: 20, minWidth: 320 }}>
        <h1 style={{ fontFamily: "'Montserrat', sans-serif", fontSize: 48, marginBottom: 20, color: darkMode ? "#fff" : "#1e1e1e", textShadow: "1px 1px 2px rgba(0,0,0,0.2)" }}>
          Air Quality 
        </h1>

        {/* Latest AQI Card */}
        {latest && (
          <div style={{ padding: 25, background: "#1f1f1f", color: "#fff", borderRadius: 12, transition: "all 0.3s", cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}>
            <h2>Latest AQI</h2>
            <p style={{ fontSize: 36, margin: "10px 0" }}>{latest.aqi}</p>
            {latest.aqi && <span style={{ padding: "5px 12px", borderRadius: 6, backgroundColor: getAQIStatus(latest.aqi).color, color: getAQIStatus(latest.aqi).textColor || "#fff", fontWeight: 600 }}>{getAQIStatus(latest.aqi).text}</span>}
            <p style={{ marginTop: 10 }}>PM2.5: {latest.pm25} µg/m³</p>
            <p>Temp: {latest.temperature}°C | Humidity: {latest.humidity}%</p>
          </div>
        )}

        {prediction && (
          <div style={{ padding: 25, background: "#1f1f1f", color: "#fff", borderRadius: 12, transition: "all 0.3s", cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}>
            <h2>Predicted AQI</h2>
            <p style={{ fontSize: 36, margin: "10px 0" }}>{prediction.pred_aqi}</p>
            <span style={{ padding: "5px 12px", borderRadius: 6, backgroundColor: getAQIStatus(prediction.pred_aqi).color, color: getAQIStatus(prediction.pred_aqi).textColor || "#fff", fontWeight: 600 }}>
              {getAQIStatus(prediction.pred_aqi).text}
            </span>
            <p style={{ marginTop: 10 }}>PM2.5: {prediction.pred_pm25} µg/m³</p>
          </div>
        )}
      </div>

      <div style={{ flex: "2 1 600px", background: "#fff", padding: 20, borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.15)", display: "flex", flexDirection: "column", minHeight: 0, maxHeight: "70vh" }}>
        <h2 style={{ marginBottom: 20, fontFamily: "'Montserrat', sans-serif", color: "#1e1e1e" }}>Air Quality • Temperature • Humidity</h2>
        <div style={{ flex: 1, minHeight: 0 }}>
          <Chart options={options} series={series as any} type="line" height="100%" />
        </div>
      </div>
    </div>
  );
};

// -----------------------------
// History table, Developers and About (unchanged)
// -----------------------------
const HistoryTable = ({ history, darkMode }: any) => (
  <div style={{ padding: 30 }}>
    <h1 style={{ fontFamily: "'Montserrat', sans-serif", fontSize: 36, marginBottom: 20 }}>History</h1>
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", color: darkMode ? "#fff" : "#000" }}>
        <thead>
          <tr>
            <th style={{ border: "1px solid #ccc", padding: 8 }}>Time</th>
            <th style={{ border: "1px solid #ccc", padding: 8 }}>PM2.5 (µg/m³)</th>
            <th style={{ border: "1px solid #ccc", padding: 8 }}>Temperature (°C)</th>
            <th style={{ border: "1px solid #ccc", padding: 8 }}>Humidity (%)</th>
            <th style={{ border: "1px solid #ccc", padding: 8 }}>Category</th>
          </tr>
        </thead>
        <tbody>
          {history.map((h: SensorData, idx: number) => {
            const aqi = pm25ToAQI(h.pm25);
            const category = getAQIStatus(aqi).text;
            return (
              <tr key={idx}>
                <td style={{ border: "1px solid #ccc", padding: 8 }}>{h.timestamp ? new Date(h.timestamp).toLocaleTimeString() : ""}</td>
                <td style={{ border: "1px solid #ccc", padding: 8 }}>{h.pm25}</td>
                <td style={{ border: "1px solid #ccc", padding: 8 }}>{h.temperature}</td>
                <td style={{ border: "1px solid #ccc", padding: 8 }}>{h.humidity}</td>
                <td style={{ border: "1px solid #ccc", padding: 8 }}>{category}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);

const DevelopersSection = ({ developers, darkMode }: any) => (
  <div style={{ display: "flex", flexWrap: "wrap", padding: 30, gap: 30, justifyContent: "center" }}>
    {developers.map((dev: Developer, idx: number) => (
      <div
        key={idx}
        style={{
          width: 250,
          padding: 20,
          borderRadius: 12,
          background: "#fff",
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          textAlign: "center",
          transition: "transform 0.3s",
          cursor: "pointer",
          position: "relative",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.1)")}
        onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
      >
        {/* Social Icons */}
        <div style={{ position: "absolute", top: 12, right: 12, display: "flex", gap: 8 }}>
          <a href={dev.github} target="_blank" rel="noopener noreferrer">
            <FaGithub color="#000" size={20} />
          </a>
          <a href={dev.linkedin} target="_blank" rel="noopener noreferrer">
            <FaLinkedin color="#0e76a8" size={20} />
          </a>
        </div>
        <img src={dev.image} alt={dev.name} style={{ width: 120, height: 120, borderRadius: "50%", marginBottom: 12 }} />
        <h3 style={{ color: "#000" }}>{dev.name}</h3>
        <p style={{ fontWeight: 600 }}>{dev.role}</p>
        <p style={{ fontSize: 14, color: "#555" }}>{dev.description}</p>
      </div>
    ))}
  </div>
);

const AboutPage = ({ darkMode }: any) => (
  <div style={{ padding: 30 }}>
    <h1 style={{ fontFamily: "'Montserrat', sans-serif", fontSize: 36, marginBottom: 20 }}>About This Project</h1>
    <p style={{ marginBottom: 10 }}>
      This Air Quality Monitoring System predicts PM2.5 levels and AQI in real-time using IoT sensor data, ML prediction, and cloud database storage. The dashboard shows latest readings, predictions, and historical data.
    </p>
    <p>
      Air Quality Index (AQI) is an indicator of how clean or polluted the air is. Categories range from Good to Hazardous. The system helps users monitor air pollution and take precautionary measures when AQI is high.
    </p>
  </div>
);

const AlertsPage = ({ alerts, darkMode }: any) => (
  <div style={{ padding: 30 }}>
    <h1 style={{ fontFamily: "'Montserrat', sans-serif", fontSize: 36, marginBottom: 20 }}>Alerts</h1>
    {alerts.length === 0 ? (
      <p>No hazardous alerts detected yet.</p>
    ) : (
      <table style={{ width: "100%", borderCollapse: "collapse", color: darkMode ? "#fff" : "#000" }}>
        <thead>
          <tr>
            <th style={{ border: "1px solid #ccc", padding: 8 }}>Time</th>
            <th style={{ border: "1px solid #ccc", padding: 8 }}>PM2.5 (µg/m³)</th>
            <th style={{ border: "1px solid #ccc", padding: 8 }}>AQI</th>
            <th style={{ border: "1px solid #ccc", padding: 8 }}>Message</th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((a: AlertItem, i: number) => (
            <tr key={i}>
              <td style={{ border: "1px solid #ccc", padding: 8 }}>{a.time}</td>
              <td style={{ border: "1px solid #ccc", padding: 8 }}>{a.pm25}</td>
              <td style={{ border: "1px solid #ccc", padding: 8 }}>{a.aqi}</td>
              <td style={{ border: "1px solid #ccc", padding: 8 }}>{a.message}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </div>
);

export default App;
