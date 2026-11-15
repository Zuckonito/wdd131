
document.getElementById("currentyear").textContent = new Date().getFullYear();
document.getElementById("lastModified").textContent = `Last Modification: ${document.lastModified}`;

const temperature = 8; // °C
const windSpeed = 12;  // km/h

const calculateWindChill = (temp, speed) => 13.12 + 0.6215 * temp - 11.37 * Math.pow(speed, 0.16) + 0.3965 * temp * Math.pow(speed, 0.16);


const windChillElement = document.getElementById("windchill");

if (temperature <= 10 && windSpeed > 4.8) {
    const windChillValue = calculateWindChill(temperature, windSpeed);
    windChillElement.textContent = `${windChillValue.toFixed(1)} °C`;
} else {
    windChillElement.textContent = "N/A";
}