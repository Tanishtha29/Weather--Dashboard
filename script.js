const API_KEY = "YOUR_OPENWEATHER_API_KEY";
const RECENT_KEY = "weather_recent_searches_v1";

let isCelsius = true;
let lastWeatherData = null;

const cityInput = document.getElementById("cityInput");
const weatherResult = document.getElementById("weatherResult");
const loadingSpinner = document.getElementById("loadingSpinner");
const recentSearches = document.getElementById("recentSearches");

function setLoading(show) {
  if (!loadingSpinner) return;
  loadingSpinner.classList.toggle("show", show);
}

function tempToDisplay(celsiusValue) {
  if (isCelsius) return `${Math.round(celsiusValue)}°C`;
  return `${Math.round((celsiusValue * 9) / 5 + 32)}°F`;
}

function windToDisplay(ms) {
  if (isCelsius) return `${ms.toFixed(1)} m/s`;
  return `${(ms * 2.23694).toFixed(1)} mph`;
}

function saveRecentCity(city) {
  const normalized = city.trim();
  if (!normalized) return;

  const current = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  const dedup = [normalized, ...current.filter(c => c.toLowerCase() !== normalized.toLowerCase())];
  localStorage.setItem(RECENT_KEY, JSON.stringify(dedup.slice(0, 8)));
  renderRecentSearches();
}

function renderRecentSearches() {
  if (!recentSearches) return;
  const list = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  recentSearches.innerHTML = "";

  if (!list.length) {
    recentSearches.innerHTML = "<small>No recent searches yet.</small>";
    return;
  }

  list.forEach(city => {
    const btn = document.createElement("button");
    btn.className = "recent-chip";
    btn.textContent = city;
    btn.onclick = () => getWeather(city);
    recentSearches.appendChild(btn);
  });
}

function renderError(message) {
  if (!weatherResult) return;
  weatherResult.innerHTML = `<div class="error fade-in">${message}</div>`;
}

function renderWeather(data) {
  if (!weatherResult) return;

  const city = data.name;
  const country = data.sys?.country || "";
  const tempC = data.main.temp;
  const feelsLikeC = data.main.feels_like;
  const humidity = data.main.humidity;
  const windMs = data.wind.speed;
  const weatherMain = data.weather?.[0]?.main || "Weather";
  const description = data.weather?.[0]?.description || "";
  const icon = data.weather?.[0]?.icon || "01d";
  const iconUrl = `https://openweathermap.org/img/wn/${icon}@4x.png`;

  weatherResult.innerHTML = `
    <div class="weather-card fade-in">
      <img class="weather-icon" src="${iconUrl}" alt="${description}" />
      <div>
        <h2 class="weather-main">${city}${country ? `, ${country}` : ""}</h2>
        <p class="weather-meta">
          <strong>${weatherMain}</strong> (${description})<br />
          Temperature: <strong>${tempToDisplay(tempC)}</strong><br />
          Feels Like: <strong>${tempToDisplay(feelsLikeC)}</strong><br />
          Humidity: <strong>${humidity}%</strong><br />
          Wind: <strong>${windToDisplay(windMs)}</strong>
        </p>
      </div>
    </div>
  `;
}

async function getWeather(cityFromChip) {
  const city = (cityFromChip || cityInput?.value || "").trim();

  if (!city) {
    renderError("Please enter a city name.");
    return;
  }

  if (!API_KEY || API_KEY === "YOUR_OPENWEATHER_API_KEY ") {
    renderError("Add your OpenWeather API key in script.js first.");
    return;
  }

  try {
    setLoading(true);
    if (weatherResult) weatherResult.innerHTML = "";

    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    const response = await fetch(url);

    if (!response.ok) throw new Error("City not found. Try another city.");

    const data = await response.json();
    lastWeatherData = data;
    renderWeather(data);
    saveRecentCity(data.name);
  } catch (error) {
    renderError(error.message || "Unable to fetch weather right now.");
  } finally {
    setLoading(false);
  }
}

function toggleTemp() {
  isCelsius = !isCelsius;
  if (lastWeatherData) renderWeather(lastWeatherData);
}

if (cityInput) {
  cityInput.addEventListener("keydown", e => {
    if (e.key === "Enter") getWeather();
  });
}

renderRecentSearches();

window.getWeather = getWeather;
window.toggleTemp = toggleTemp;