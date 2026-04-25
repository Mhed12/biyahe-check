# 🚗 Biyahe-Check: Manila Traffic Optimizer

![Biyahe-Check Banner](https://img.shields.io/badge/Traffic-Optimizer-emerald?style=for-the-badge)
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Gemini AI](https://img.shields.io/badge/Google%20Gemini-8E75B2?style=for-the-badge&logo=google&logoColor=white)

**Biyahe-Check** is a mobile-first, smart traffic decision dashboard built specifically for Metro Manila commuters. Instead of just showing you a red line on a map, it acts as your personal travel consultant by calculating if it's better to **"LEAVE NOW"** or **"STAY & CHILL"**. 

It works by querying real-time traffic data to compare your *current* travel time against what your travel time will likely be if you wait an hour.

---

## ✨ Key Features

- 🚦 **Time-Value Engine:** Automatically calculates current vs. future travel times and provides actionable advice based on time-savings thresholds.
- 🗺️ **Real-Time Data Integration:** Uses the **Google Maps Directions API** to pull live, highly accurate traffic congestion data across all 16 cities and 1 municipality of Metro Manila.
- 🤖 **Gemini AI Traffic Assistant:** A built-in, context-aware chatbot powered by **Google Gemini 2.5 Pro**. Ask the AI about alternate routes, weather conditions, or why it made its recommendation—it already knows your selected route!
- 📍 **Smart Geolocation:** Uses browser geolocation (`navigator.geolocation`) to automatically set your current location as the starting point.
- 🎨 **Premium UI/UX:** Features a stunning dark-mode, glassmorphic design utilizing Tailwind CSS and animated data visualizations.

---

## 🛠️ Technology Stack

- **Framework:** React + Vite
- **Styling:** Tailwind CSS (Custom Tokens, Glassmorphism)
- **Icons:** Lucide React
- **Maps Engine:** `@react-google-maps/api`
- **AI Engine:** `@google/generative-ai`

---

## 🚀 Getting Started

Follow these instructions to set up the project locally on your machine.

### Prerequisites
Make sure you have Node.js and npm installed. You will also need active API keys for:
1. Google Maps Platform (Directions API enabled)
2. Google AI Studio (Gemini API)

### 1. Clone the repository
```bash
git clone https://github.com/Mhed12/biyahe-check.git
cd biyahe-check
```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up Environment Variables
Create a `.env` file in the root of the project and add your API keys. Make sure your `.env` is listed in your `.gitignore` so you don't leak your keys!

```env
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. Start the Development Server
```bash
npm run dev
```
Your app will be running at `http://localhost:5173`.

---

## 🧠 How the "Decision Logic" Works

The app runs queries for `DepartureTime: NOW` and `DepartureTime: NOW + 1 HOUR` via the Maps API. 
1. If the future travel time saves you **more than 30 minutes** compared to the current travel time, the UI turns Emerald and tells you to **STAY & CHILL**.
2. If the traffic is mostly identical or getting worse, the UI turns Amber/Red and advises you to **LEAVE NOW**.

---

## 🛡️ Security Note

When deploying this to production (e.g., GitHub Pages, Vercel), it is highly recommended that you go to the [Google Cloud Console](https://console.cloud.google.com/) and **restrict your API Key** to only accept HTTP Referrers from your specific deployed domain. This prevents unauthorized usage of your Google Maps quota.

---

> Built with ❤️ by [Mhed12](https://github.com/Mhed12)
