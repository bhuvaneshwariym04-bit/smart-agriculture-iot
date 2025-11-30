document.addEventListener("DOMContentLoaded", () => {
  // ✅ Firebase setup using compat SDK
  const firebaseConfig = {
    apiKey: "AIzaSyBAKQPyVIdNmN9O5hYTbRGcUbaIIacJqIE",
    authDomain: "smart-agriculture-iot-97b2b.firebaseapp.com",
    projectId: "smart-agriculture-iot-97b2b",
    storageBucket: "smart-agriculture-iot-97b2b.appspot.com",
    messagingSenderId: "760290492592",
    appId: "1:760290492592:web:f0ff0b59ce79196b64fb75",
    measurementId: "G-ZSTXRP68CQ"
  };

  firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();

  // ✅ Redirect if not logged in
  auth.onAuthStateChanged(user => {
    if (!user) {
      window.location.href = "login.html";
    } else {
      console.log("Logged in as:", user.email);
      const nav = document.querySelector("nav");
      const userInfo = document.createElement("span");
      userInfo.textContent = `👤 ${user.email}`;
      userInfo.style.marginLeft = "20px";
      nav.appendChild(userInfo);
    }
  });

  // ✅ Logout button
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      auth.signOut()
        .then(() => window.location.href = "login.html")
        .catch(error => alert("Logout failed: " + error.message));
    });
  }

  // Dummy sensor values (used until Bluetooth connects)
  let temp = 25;
  let humidity = 60;
  let soil = 300;

  // Update live sensor data on dashboard
  function updateDashboard() {
    document.getElementById("tempValue").textContent = temp;
    document.getElementById("humidityValue").textContent = humidity;
    document.getElementById("soilValue").textContent = soil;
  }

  // Motor control buttons
  document.getElementById("motorOnBtn").onclick = () => {
    document.getElementById("motorStatus").textContent = "Motor ON";
    // TODO: Send ON command to ESP32 via Bluetooth
  };

  document.getElementById("motorOffBtn").onclick = () => {
    document.getElementById("motorStatus").textContent = "Motor OFF";
    // TODO: Send OFF command to ESP32 via Bluetooth
  };

  // History table (dummy data)
  const historyData = [
    { time: "10:00", temp: 24, humidity: 58, soil: 310 },
    { time: "11:00", temp: 25, humidity: 60, soil: 300 },
    { time: "12:00", temp: 26, humidity: 62, soil: 290 },
  ];

  const historyTable = document.getElementById("historyTable");
  historyData.forEach(row => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${row.time}</td><td>${row.temp}</td><td>${row.humidity}</td><td>${row.soil}</td>`;
    historyTable.appendChild(tr);
  });

  // Chart.js for live graph
  const ctx = document.getElementById("sensorChart").getContext("2d");
  const sensorChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: historyData.map(d => d.time),
      datasets: [
        {
          label: "Temperature (°C)",
          data: historyData.map(d => d.temp),
          borderColor: "red",
          fill: false,
        },
        {
          label: "Humidity (%)",
          data: historyData.map(d => d.humidity),
          borderColor: "blue",
          fill: false,
        },
        {
          label: "Soil Moisture",
          data: historyData.map(d => d.soil),
          borderColor: "green",
          fill: false,
        },
      ],
    },
  });

  updateDashboard();

  // 🔗 Bluetooth connection to ESP32
  document.getElementById("connectBtn").onclick = async () => {
    try {
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ namePrefix: "SmartAgriESP32" }],
        optionalServices: ["12345678-1234-1234-1234-123456789abc"]
      });

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService("12345678-1234-1234-1234-123456789abc");
      const characteristic = await service.getCharacteristic("abcd1234-abcd-1234-abcd-123456789abc");

      const value = await characteristic.readValue();
      const decoder = new TextDecoder("utf-8");
      const sensorData = decoder.decode(value); // e.g., "25,60,300"

      const [newTemp, newHumidity, newSoil] = sensorData.split(",");
      temp = parseInt(newTemp) || temp;
      humidity = parseInt(newHumidity) || humidity;
      soil = parseInt(newSoil) || soil;

      updateDashboard();

      // Optionally update chart with new data
      const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      sensorChart.data.labels.push(currentTime);
      sensorChart.data.datasets[0].data.push(temp);
      sensorChart.data.datasets[1].data.push(humidity);
      sensorChart.data.datasets[2].data.push(soil);
      sensorChart.update();

    } catch (error) {
      console.error("Bluetooth error:", error);
      alert("Failed to connect to ESP32");
    }
  };
});