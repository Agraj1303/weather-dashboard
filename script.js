console.log("Weather App Phase 3 🚀");

// ==========================
// DOM ELEMENTS
// ==========================
const forecastSection = document.getElementById("forecastSection");
const forecastContainer = document.getElementById("forecastContainer");
const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");
const cityInput = document.getElementById("cityInput");
const loader = document.getElementById("loader");
const errorMessage = document.getElementById("errorMessage");
const weatherInfo = document.getElementById("weatherInfo");
const themeToggle = document.getElementById("themeToggle");
const unitToggle = document.getElementById("unitToggle");
const historyDropdown = document.getElementById("historyDropdown");
const dashboard = document.querySelector(".dashboard");

const cityNameEl = document.getElementById("cityName");
const dateTimeEl = document.getElementById("dateTime");
const locationStatus = document.getElementById("locationStatus");
const temperatureEl = document.getElementById("temperature");
const descriptionEl = document.getElementById("description");
const humidityEl = document.getElementById("humidity");
const windSpeedEl = document.getElementById("windSpeed");
const feelsLikeEl = document.getElementById("feelsLike");
const pressureEl = document.getElementById("pressure");
const weatherIcon = document.getElementById("weatherIcon");

// ==========================
// CONFIG
// ==========================

const API_KEY = "9bf1859b5bdac8dd1d404eee32a16262"; // 🔴 Replace with your real API key
let isCelsius = true;
let currentTemp = null;
let searchHistory = JSON.parse(localStorage.getItem("weatherHistory")) || [];

// ==========================
// EVENT LISTENERS
// ==========================

// Search Button
searchBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();
    if (city === "") {
        showError("Please enter a city name.");
        return;
    }
    fetchWeatherByCity(city);
});

// Enter Key Support
cityInput.addEventListener("keyup", (e) => {
    if (e.key === "Enter") {
        searchBtn.click();
    }
});

cityInput.addEventListener("focus", renderSearchHistory);

// Theme Toggle
themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");

    if (document.body.classList.contains("dark")) {
        themeToggle.textContent = "☀️";
    } else {
        themeToggle.textContent = "🌙";
    }
});
// Unit Toggle (°C / °F)
unitToggle.addEventListener("click", () => {
    if (currentTemp === null) return;

    isCelsius = !isCelsius;

    if (isCelsius) {
        temperatureEl.textContent = `${currentTemp.toFixed(1)}°C`;
        feelsLikeEl.textContent = `${currentTemp.toFixed(1)}°C`;
        unitToggle.textContent = "°F";
    } else {
        const fahrenheit = (currentTemp * 9/5) + 32;
        temperatureEl.textContent = `${fahrenheit.toFixed(1)}°F`;
        unitToggle.textContent = "°C";
    }
});

if (cityNameEl.textContent !== "") {
    const city = cityNameEl.textContent.split(",")[0];
    fetchForecast(city);
}

// Geolocation Button
locationBtn.addEventListener("click", () => {
    locationBtn.textContent = "⏳"; // show loading icon
    detectUserLocation();

    setTimeout(() => {
        locationBtn.textContent = "📍";
    }, 2000);
});

// ==========================
// FETCH WEATHER BY CITY
// ==========================

async function fetchWeatherByCity(city) {
    showLoader();
    clearError();
    weatherInfo.classList.add("hidden");
    dashboard.classList.remove("two-column");
    forecastSection.classList.add("hidden");

    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`
        );

        if (!response.ok) {
            throw new Error("City not found.");
        }

        if (!searchHistory.includes(city)) {
            searchHistory.push(city);
            localStorage.setItem("weatherHistory", JSON.stringify(searchHistory));
        }

        const data = await response.json();
        locationStatus.textContent = "🔎 Searched Location";
        displayWeather(data);
        fetchForecast(city);

    } catch (error) {
        showError(error.message);
    } finally {
        hideLoader();
    }
}
async function fetchForecast(city) {
    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${API_KEY}&units=metric`
        );

        const data = await response.json();
        displayForecast(data);

    } catch (error) {
        console.error("Forecast error:", error);
    }
}
function displayForecast(data) {
    forecastContainer.innerHTML = "";

    const dailyData = data.list.filter(item => item.dt_txt.includes("12:00:00"));

    dailyData.slice(0, 5).forEach(day => {
        const date = new Date(day.dt_txt);
        const dayName = date.toLocaleDateString("en-US", { weekday: "short" });

        const card = document.createElement("div");
        card.classList.add("forecast-card");

        card.innerHTML = `
            <div class="forecast-day">${dayName}</div>
            <div class="forecast-icon">${getWeatherEmoji(day.weather[0].main)}</div>
            <div class="forecast-temp">
            ${isCelsius 
                ? day.main.temp.toFixed(1) + "°C" 
                : ((day.main.temp * 9/5) + 32).toFixed(1) + "°F"}
            </div>
        `;

        forecastContainer.appendChild(card);
    });

    forecastSection.classList.remove("hidden");
    dashboard.classList.add("two-column");

    // ✅ ADD THESE TWO LINES HERE
    forecastContainer.classList.remove("hidden");
    document.getElementById("forecastPlaceholder").classList.add("hidden");
}

function renderSearchHistory() {
    historyDropdown.innerHTML = "";

    if (searchHistory.length === 0) return;

    searchHistory.slice().reverse().forEach(city => {
        const item = document.createElement("div");
        item.classList.add("history-item");
        item.textContent = city;

        item.addEventListener("click", () => {
            fetchWeatherByCity(city);
            historyDropdown.classList.add("hidden");
        });

        historyDropdown.appendChild(item);
    });

    historyDropdown.classList.remove("hidden");
}
// ==========================
// FETCH WEATHER BY COORDS
// ==========================

async function fetchWeatherByCoords(lat, lon) {
    showLoader();
    clearError();
    weatherInfo.classList.add("hidden");

    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
        );

        if (!response.ok) {
            throw new Error("Unable to fetch location weather.");
        }

        const data = await response.json();
        displayWeather(data);

    } catch (error) {
        showError(error.message);
    } finally {
        hideLoader();
    }
}

function detectUserLocation() {
    if (!navigator.geolocation) {
        showError("Geolocation not supported by your browser.");
        return;
    }

    showLoader();
    clearError();
    weatherInfo.classList.add("hidden");

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            fetchWeatherByCoords(lat, lon);
        },
        (error) => {
            hideLoader();

            if (error.code === error.PERMISSION_DENIED) {
                showError("Location access denied. Please search manually.");
                // fetchWeatherByCity("Delhi");
            } else {
                showError("Unable to detect location.");
            }
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
}

// ==========================
// DISPLAY WEATHER DATA
// ==========================

function displayWeather(data) {

    // 🔥 Switch to 2 column layout
    const dashboard = document.querySelector(".dashboard");
    dashboard.classList.add("two-column");

    currentTemp = data.main.temp;

    cityNameEl.textContent = `${data.name}, ${data.sys.country}`;
    locationStatus.textContent = "📍 Live Location Weather";
    animateTemperature(data.main.temp);
    descriptionEl.textContent = data.weather[0].description;

    humidityEl.textContent = `${data.main.humidity}%`;
    windSpeedEl.textContent = `${data.wind.speed} m/s`;
    feelsLikeEl.textContent = `${data.main.feels_like.toFixed(1)}°C`;
    pressureEl.textContent = `${data.main.pressure} hPa`;

    const now = new Date();
    dateTimeEl.textContent = now.toLocaleString();

    weatherIcon.textContent = getWeatherEmoji(data.weather[0].main);

    // Dynamic Background
    updateBackground(data.weather[0].main);

    weatherInfo.classList.remove("hidden");
}

function animateTemperature(temp) {
    let start = 0;
    const duration = 800;
    const increment = temp / (duration / 16);

    const counter = setInterval(() => {
        start += increment;
        if (start >= temp) {
            start = temp;
            clearInterval(counter);
        }

        temperatureEl.textContent = isCelsius
            ? `${start.toFixed(1)}°C`
            : `${((start * 9/5) + 32).toFixed(1)}°F`;

    }, 16);
}

// ==========================
// BACKGROUND CHANGER
// ==========================

function updateBackground(condition) {
    condition = condition.toLowerCase();

    // Remove all weather background classes first
    document.body.classList.remove(
        "clear-bg",
        "clouds-bg",
        "rain-bg",
        "snow-bg"
    );

    // Add appropriate class
    if (condition.includes("clear")) {
        document.body.classList.add("clear-bg");
    } 
    else if (condition.includes("cloud")) {
        document.body.classList.add("clouds-bg");
    } 
    else if (condition.includes("rain") || condition.includes("drizzle")) {
        document.body.classList.add("rain-bg");
    } 
    else if (condition.includes("snow")) {
        document.body.classList.add("snow-bg");
    } 
    else {
        document.body.classList.add("clear-bg");
    }
}

function getWeatherEmoji(condition) {
    condition = condition.toLowerCase();

    if (condition.includes("clear")) return "☀️";
    if (condition.includes("cloud")) return "☁️";
    if (condition.includes("rain")) return "🌧️";
    if (condition.includes("drizzle")) return "🌦️";
    if (condition.includes("thunder")) return "⛈️";
    if (condition.includes("snow")) return "❄️";
    if (condition.includes("mist") || condition.includes("fog")) return "🌫️";

    return "🌤️";
}

// ==========================
// UI HELPERS
// ==========================

function showLoader() {
    loader.classList.remove("hidden");
}

function hideLoader() {
    loader.classList.add("hidden");
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove("hidden");
    weatherInfo.classList.add("hidden");

    forecastSection.classList.add("hidden"); // 🔥 important
    dashboard.classList.remove("two-column");
}

function clearError() {
    errorMessage.classList.add("hidden");
}

// ==========================
// AUTO LOAD USER LOCATION
// ==========================

window.addEventListener("load", () => {

    const dashboard = document.querySelector(".dashboard");

    // First page = single column
    dashboard.classList.remove("two-column");

    detectUserLocation();
});