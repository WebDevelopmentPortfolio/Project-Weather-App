import "./styles.css";

import sunnyIcon from "./images/day-sunny-color-icon.png";
import cloudyIcon from "./images/day-cloudy-color-icon.png";
import rainyIcon from "./images/day-cloud-rain-color-icon.png";
import snowWeatherIcon from "./images/day-cloud-snow-color-icon.png";
import stormIcon from "./images/day-cloud-rain-lightning-color-icon.png";
import clearNightIcon from "./images/moon.png";
import cloudyNightIcon from "./images/night-cloudy-color-icon.png";
import rainyNightIcon from "./images/night-cloud-rain-color-icon.png";
import snowNightIcon from "./images/night-cloud-snow-color-icon.png";
import stormNightIcon from "./images/night-cloud-rain-lightning-color-icon.png";
import tempIconImage from "./images/medium-temperature-icon.png";
import umbrellaIconImage from "./images/umbrella-color-icon.png";
import snowHatIcon from "./images/christmas-santa-cap-color-icon.png";
import windIcon from "./images/windmill.png";
import sunriseIcon from "./images/morning-icon.png";

const defaultItems = document.querySelector(".default-items");
const formSearch = document.getElementById("search");
const city = document.getElementById("search-city");
const weatherInfoToday = document.querySelector(".weather-info-today");
const hourlyForecastsContainer = document.querySelector(".hourly-forecasts-container");
const daysForecastContainer = document.querySelector(".days-forecast-container");
const showForecast = document.getElementById("show-forecast");
const hideForecast = document.querySelector(".hide-forecast");
const forecastsContainer = document.querySelector(".forecasts");

const savedCity = (function() {
    let enteredCity = "";
    
    return {
        saveEnteredCity: function(inputCity) {
            if (inputCity.length < 2 || !/^[\p{L}\s,.-]+$/u.test(inputCity)) return false;
             
            enteredCity = inputCity.toLowerCase().trim();
            return true;
        },
        getCity() {
            return enteredCity;
        }
    }
})();

formSearch.addEventListener('submit', async function(event) {
    event.preventDefault();

    if (!savedCity.saveEnteredCity(city.value)) {
        city.value = "";
        return;
    }
    
    const enteredCity = savedCity.getCity();
    
    if (!enteredCity) return;

    try {
        await getWeatherWithLocalStorage(enteredCity);
        defaultItems.replaceChildren();
        forecastsContainer.classList.add('hidden');
        forecastsContainer.replaceChildren();
        hideForecast.classList.add('hidden');
        daysForecastContainer.classList.remove('hidden');
        showForecast.value = "";
    } catch (error) {
        weatherInfoToday.replaceChildren();
        hourlyForecastsContainer.replaceChildren();
        daysForecastContainer.classList.add('hidden');
        console.error('Failed to get weather:', error.message);
    }

    city.value = "";
});

function displayWeatherToday(enteredCity, dateToday, tempInF, description, humidity, feelslikemax, tempmax, feelslikemin, tempmin, dewInF, preciptype, precipprob, precip, precipcover, snow, snowdepth, windspeed, windgust, conditions, sunrise, sunset, sunelevation) {    
    weatherInfoToday.replaceChildren();

    const city = document.createElement("p");
    city.className = "city";
    city.textContent = enteredCity.toUpperCase();

    const dateNow = document.createElement("p");
    dateNow.className = "date-now";
    const date = formatDate(dateToday);
    const day = dayOfWeek(date);
    dateNow.textContent = `Today is ${day}, ${date}`;
    
    const weatherTodayDetails = document.createElement("div");
    weatherTodayDetails.className = "weather-today-details";

    const label = document.createElement("h2");
    label.className = "weather-today-heading";
    label.textContent = `Today's Snapshot`;

    let weatherIcon = dayIcons(conditions.toLowerCase());
    
    if ((!sunrise || !sunset) && sunelevation < 0) {
        weatherIcon = nightIcons(conditions.toLowerCase());
    }

    const weatherIconContainer = displayWeatherIcon("weather-icon-container", weatherIcon);
    
    const temp = document.createElement("p");
    temp.className = "temp";
    const inCelsius = convertFahrenheit(tempInF);
    temp.textContent = `${tempInF}°F / ${inCelsius}°C`;

    const overall = document.createElement("p");
    overall.className = "summary";
    overall.textContent = `${description}`;

    const addtlTempInfo = addtlTempDetails(feelslikemax, tempmax, feelslikemin, tempmin, humidity, dewInF)

    const addtlRainInfo = addtlRainDetails(preciptype, precipprob, precip, precipcover, snow);

    const snowInfo = showSnowDetails(preciptype, precipprob, snow, snowdepth);

    const windInfo = showWindDescription(tempInF, windspeed, windgust);

    const sunriseInfo = showSunriseSunset(sunrise, sunset, sunelevation);

    weatherTodayDetails.append(label, weatherIconContainer, temp, overall, addtlTempInfo, addtlRainInfo, snowInfo, windInfo, sunriseInfo);

    weatherInfoToday.append(city, dateNow, weatherTodayDetails);
}

async function getWeatherWithLocalStorage(city) {
    const cacheInMinutes = 30;
    const cachedInputKey = `storage_input_${city}`;
    const cachedInputItem = localStorage.getItem(cachedInputKey);

    if (cachedInputItem) {
        const { resolvedCachedKey } = JSON.parse(cachedInputItem);
        const cachedWeatherEntry = localStorage.getItem(resolvedCachedKey);

        if (cachedWeatherEntry) {
            const { savedAt, data} = JSON.parse(cachedWeatherEntry);
            const timePassedInMinutes = (Date.now() - savedAt) / (1000 * 60);

            if (timePassedInMinutes < cacheInMinutes) {
                displayWeatherInfo(data.resolvedAddress, data.timezone, data.days[0]);
                return;
            }
        }
    }

    const url = `https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${city}/next12days?unitGroup=us&include=days,hours&elements=datetime,temp,tempmax,tempmin,humidity,feelslike,feelslikemax,feelslikemin,windspeed,windgust,precipprob,precip,precipcover,conditions,description,dew,preciptype,snow,snowdepth,sunrise,sunset,sunelevation&appid=lucky-weather-up`;
    const response = await fetch(url);

    if (response.status !== 200) {
        weatherInfoToday.replaceChildren();
        hourlyForecastsContainer.replaceChildren();
        daysForecastContainer.classList.add('hidden');
        throw new Error(`Weather API error: ${response.status}`);
    }
    
    if (response.status === 200) {
        const data = await response.json();
    
        const resolvedCachedKey = `storage_API_${data.resolvedAddress.toLowerCase()}`;

        localStorage.setItem(resolvedCachedKey, JSON.stringify({
            savedAt: Date.now(),
            data: data
        }));

        localStorage.setItem(cachedInputKey, JSON.stringify({
            resolvedCachedKey: resolvedCachedKey
        }));

        displayWeatherInfo(data.resolvedAddress, data.timezone, data.days[0]);
    } 
}

async function displayWeatherInfo(city, timezone, weatherDataToday) {    
    if (!weatherDataToday) {
        daysForecastContainer.classList.add('hidden');
        return;
    }

    const weatherTodayTemp = weatherDataToday.temp;
    const dateToday = weatherDataToday.datetime;
    const description = weatherDataToday.description;
    const humidity = weatherDataToday.humidity || null;
    const heatIndex = weatherDataToday.feelslikemax;
    const tempMax = weatherDataToday.tempmax;
    const tempMin = weatherDataToday.tempmin;
    const windchill = weatherDataToday.feelslikemin;
    const dew = weatherDataToday.dew;
    const preciptype = weatherDataToday.preciptype;
    const chanceOfRain = weatherDataToday.precipprob;
    const rain = weatherDataToday.precip;
    const hoursOfRain = weatherDataToday.precipcover;
    const snow = weatherDataToday.snow;
    const snowdepth = weatherDataToday.snowdepth;
    const windspeed = weatherDataToday.windspeed;
    const windgust = weatherDataToday.windgust;
    const conditions = weatherDataToday.conditions;
    const sunrise = weatherDataToday.sunrise || null;
    const sunset = weatherDataToday.sunset || null;
    const sunelevation = weatherDataToday.sunelevation || null;
    const hourlyForecasts = weatherDataToday.hours;
    
    displayWeatherToday(city, dateToday, weatherTodayTemp, description, humidity, heatIndex, tempMax, windchill, tempMin, dew, preciptype, chanceOfRain, rain, hoursOfRain, snow, snowdepth, windspeed, windgust, conditions, sunrise, sunset, sunelevation);
    showHourlyForecastsContainer(timezone, hourlyForecasts, sunrise, sunset, sunelevation);
}

function formatDate(date) {
    const [year, month, day] = date.split('-');
    const formattedDate = `${month}-${day}-${year}`;

    return formattedDate;
}

function dayOfWeek(date) {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    const dateToday = new Date(date);
    const dayIndex = dateToday.getDay();

    return days[dayIndex];
}

function convertFahrenheit(temp) {
    const celsisus = (temp - 32) * (5 / 9);
    
    return celsisus.toFixed(1);
}

function weatherIconsToDisplay(text, clearIcon, cloudyIcon, rainyIcon, snowIcon, stormIcon) {
    if (text.includes('clear') && (!text.includes('cloudy')) && (!text.includes('rain'))) return clearIcon;
    if ((text.includes('cloudy') || (text.includes('overcast'))) && (!text.includes('rain')) && (!text.includes('storm'))) return cloudyIcon;
    if (text.includes('cloudy') && text.includes('rain') && !text.includes('storm')) return rainyIcon;
    if (text.includes('snow')) return snowIcon;
    if (text.includes('rain') && (!text.includes('cloudy'))) return rainyIcon;
    if (text.includes('thunderstorm') || (text.includes('storm'))) return stormIcon;
}

function dayIcons(text) {
    let weatherIcon;
    const clear = sunnyIcon;
    const cloudy = cloudyIcon;
    const rainy = rainyIcon;
    const snow = snowWeatherIcon;
    const storm = stormIcon;
        
    weatherIcon = weatherIconsToDisplay(text, clear, cloudy, rainy, snow, storm);

    return weatherIcon;
}

function nightIcons(text) {
    let weatherIcon;
    const clear = clearNightIcon;
    const cloudy = cloudyNightIcon;
    const rainy = rainyNightIcon;
    const snow = snowNightIcon;
    const storm = stormNightIcon;
        
    weatherIcon = weatherIconsToDisplay(text, clear, cloudy, rainy, snow, storm);

    return weatherIcon;
}

function displayWeatherIcon(className, icon) {    
    const weatherIconContainer = document.createElement("div");
    weatherIconContainer.className = className;

    const weatherIcon = document.createElement("img");
    weatherIcon.src = icon;

    weatherIconContainer.append(weatherIcon);

    return weatherIconContainer;
}

function tempDescription(temp) {
    /*this is in Fahrenheit*/
    if (temp < 32.0) return "It's freezing out.";
    if (temp < 51.0) return "It's cold out.";
    if (temp < 65.0) return "It's chilly / cool.";
    if (temp < 76.0) return "Neither humid nor chilly.";
    if (temp < 86.0) return "Weather's warm.";
    if (temp <= 95.0) return "It's hot out there.";
    return "It's scorching, extremely hot out there."
}

function heatIndexDescription(feelslikemaxInC, tempInF) {
    /*this is in Celsius because threshold descriptions are based on PAGASA*/
    if (feelslikemaxInC < 27.0) return tempDescription(tempInF);
    if (feelslikemaxInC < 33.0) return "Caution is advised; fatigue possible with prolonged exposure and activity.";
    if (feelslikemaxInC < 42.0) return " ⚠️ Extreme caution is advised; heat cramps and heat exhaustion possible.";
    if (feelslikemaxInC < 52.0) return "⚠️ Danger; heat cramps and heat exhaustion likely; heat stroke probable with continued exposure."
    if (feelslikemaxInC >= 52.0) return "⚠️ Extreme danger; heat stroke is imminent.";
}

function heatIndexWindChillDescription(feelslikemax, tempmax, feelslikemin, tempmin) {
    let heatIndexORWindChillDescription = "";
    
    const tempMaxInC = convertFahrenheit(tempmax);
    const heatIndexInC = convertFahrenheit(feelslikemax);
    const hasHeatIndex = Number(heatIndexInC) > Number(tempMaxInC);
    
    const windchillInC = convertFahrenheit(feelslikemin);
    const hasWindChill = Number(feelslikemin) < Number(tempmin);

    if (hasHeatIndex) {
        const heatIndexDesc = heatIndexDescription(heatIndexInC, feelslikemax);
        heatIndexORWindChillDescription = `Heat index: ${feelslikemax}°F / ${heatIndexInC}°C. ${heatIndexDesc}`;
    } else if (hasWindChill) {
        const heatIndexDesc = heatIndexDescription(heatIndexInC, feelslikemin);
        heatIndexORWindChillDescription = `Wind chill: ${feelslikemin}°F / ${windchillInC}°C. ${heatIndexDesc}`; 
    } else if (Number(tempmax) > 80) {
         heatIndexORWindChillDescription = `Feels like: ${feelslikemax}°F / ${heatIndexInC}°C. ${tempDescription(feelslikemax)}`;     
    } else if (Number(tempmin) < 50) {
        heatIndexORWindChillDescription = `Feels like: ${feelslikemin}°F / ${windchillInC}°C. ${tempDescription(feelslikemin)}`;
    } else {
        heatIndexORWindChillDescription = `Feels like max: ${feelslikemax}°F / ${heatIndexInC}°C. ${tempDescription(feelslikemax)}`;
    }
    
    return heatIndexORWindChillDescription; 
}

function dewDescription(dew) {
    /*this is in Fahrenheit*/
    if (dew < 55.0) return "dry and crisp";
    if (dew < 65.0) return "comfortable and pleasant with just a hint of moisture";
    if (dew < 70.0) return "muggy";
    if (dew <= 75.0) return "very humid / sticky";
    return "oppressive and steamy";
}

function addtlTempDetails(feelslikemax, tempmax, feelslikemin, tempmin, humidity, dewInF) {
    const addtlTempInfo = document.createElement("div");
    addtlTempInfo.className = "addtl-temp-info";

    const tempIconContainer = document.createElement("div");
    tempIconContainer.className = "temp-icon-container";

    const tempIcon = document.createElement("img");
    tempIcon.src = tempIconImage;

    tempIconContainer.append(tempIcon);

    const addtlTempDetails = document.createElement("p");
    addtlTempDetails.className = "descriptive-details";
    
    const heatIndexWindChillDesc = heatIndexWindChillDescription(feelslikemax, tempmax, feelslikemin, tempmin);
    addtlTempDetails.textContent = heatIndexWindChillDesc;

    const humidityDetails = document.createElement("p");
    humidityDetails.className = "humidity-details";
    const inCelsius = convertFahrenheit(dewInF); 
    humidityDetails.textContent = `Humidity is at ${humidity.toFixed(1)}% while dew point is at ${dewInF}°F / ${inCelsius}°C, which explains why air feels ${dewDescription(dewInF)}.`;
    
    addtlTempInfo.append(tempIconContainer, addtlTempDetails, humidityDetails);

    return addtlTempInfo;
}

function completeRainDescription(preciptype, precipprob, precip, precipcover, snow) {
    const precipType = preciptype || [];
    let rainDetails = rainDescription('Chance of rain', precipprob, precip, precipcover);
    let fullRainDescription = "";
    
    if (precipprob === 0 || precipprob === null) {
        fullRainDescription = "No rain today."
    } else if (precipprob > 0) {
        if (precipType.length === 1 && precipType.includes('rain')) {
            fullRainDescription = rainDetails;
        } else if (precipType.length === 0 && precip === 0) {
            if (snow > 0) {
                fullRainDescription = `Chance of rain/snow: ${precipprob}%.`;
            } else {
                fullRainDescription = `Chance of rain: ${precipprob}%.`;
            }
        } else if (precipType.length > 0) {
            if ((precipType.includes('rain') || precipType.includes('freezingrain')) && precipType.includes('snow')) {
                fullRainDescription = rainDescription('Chance of rain/snow', precipprob, precip, precipcover);
            }

            if (precipType.includes('freezingrain') && precipType.includes('snow')) {  
                const rainCondition = rainDescription('Chance of rain/snow', precipprob, precip, precipcover);
                const hasIceHazard = "⚠️ Caution: Sleet.";
                fullRainDescription = `${rainCondition} ${hasIceHazard}`;
            }

            if ((precipType.includes('rain') && precipType.includes('freezingrain')) && (!precipType.includes('snow'))) {
                const hasIceHazard = "⚠️ Caution: Sleet.";
                fullRainDescription = `${rainDetails} ${hasIceHazard}`;
            }
        }
    }
    
    return fullRainDescription;
}

function rainDescription(chanceOfText, precipprob, precip, precipcover) {
    if (precip < 0.25) return `${chanceOfText}: ${precipprob}%. Light rain showers; ${moreRainInfo(precipcover)}.`;
    if (precip < 0.80) return `${chanceOfText}: ${precipprob}%. Moderate downpour; ${moreRainInfo(precipcover)}.`;
    if (precip < 2.00) return `${chanceOfText}: ${precipprob}%. Strong downpour; heavy puddles and low visibility.`;
    if (precip >= 2.00) return `${chanceOfText}: ${precipprob}%. ⚠️ Intense storm-level rain with flooding risk.`;
}

function moreRainInfo(precipcover) {
    if (precipcover <= 12.50) return "brief, isolated - quick then clearing";
    if (precipcover <= 25.00) return "intermittent rain showers across several hours of the day";
    if (precipcover < 50.00) return "frequent, recurring rain showers throughout much of the day"; 
    if (precipcover >= 50.00) return "widespread, prolonged rain for much of the day"
}

function addtlRainDetails(preciptype, precipprob, precip, precipcover, snow) {
    const addtlRainInfo = document.createElement("div");
    addtlRainInfo.className = "addtl-rain-info";

    const rainIconContainer = document.createElement("div");
    rainIconContainer.className = "rain-icon-container";

    const rainDetails = document.createElement("p");
    rainDetails.className = "rain-description";
    rainDetails.textContent = completeRainDescription(preciptype, precipprob, precip, precipcover, snow);
    
    if (rainDetails.textContent !== "") {
        const rainIcon = document.createElement("img");
        rainIcon.src = umbrellaIconImage;

        rainIconContainer.append(rainIcon);
    } 
    
    addtlRainInfo.append(rainIconContainer, rainDetails);

    return addtlRainInfo;
}

function snowDescription(preciptype, precipprob, snow, snowdepth) {
    const precipType = preciptype || [];
    let fullSnowCondition = "";
    let snowCondition = `Chance of snow: ${precipprob}%. ${moreSnowInfo(snow)} Depth of snow on ground: ${snowdepth} inches.`;
    if (precipType.length === 1 && precipType.includes('snow')) {
        if (precipprob > 0) {
            if (snow > 0 && snowdepth > 0) {
                fullSnowCondition = snowCondition;
            }
            
            if (snow === 0 && snowdepth > 0) {
                fullSnowCondition = `Chance of snow: ${precipprob}%. Depth of snow on ground: ${snowdepth} inches.`;
            }
        }
    }

    if (precipType.length > 0 && (precipType.includes('rain') || precipType.includes('freezingrain')) && precipType.includes('snow')) {
        if (snow > 0 || snowdepth > 0) {
            /**Chance of rain/snow statement is taken cared of in rain description */
            fullSnowCondition = `${moreSnowInfo(snow)} Depth of snow on ground: ${snowdepth} inches.`;
        }
    }

    if (precipType.length > 0 && (precipType.includes('snow') && precipType.includes('ice'))) {
        if (precipprob > 0) {
            const hasIceHazard = "⚠️ Caution: Icy conditions.";
            fullSnowCondition = `${snowCondition} ${hasIceHazard}`;
        }
    }

    if (snow < 0.1 && snowdepth >= 1.0) {
        if (precipprob === 0) {
            fullSnowCondition = `Depth of snow on ground: ${snowdepth} inches due to lingering snowpack.`;
        }
    }
    
    return fullSnowCondition;
}

function moreSnowInfo(snow) {
    if (snow >= 0.1 && snow < 0.5) return `Snowfall: Flurries / trace snow, light dusting on grass and rooftops.`;
    if (snow < 2.0) return `Snowfall: Light snow.`;
    if (snow < 4.0) return `Snowfall: Moderate snow, proceed with caution.`;
    if (snow < 8.0) return `Snowfall: ⚠️ Alarming / Heavy.`
    if (snow >= 8.0) return `Snowfall: ⚠️ Severe / Major storm.`
}

function showSnowDetails(preciptype, precipprob, snow, snowdepth) {
    const snowDetails = document.createElement("div");
    snowDetails.className = "snow-details";

    const snowIconContainer = document.createElement("div");
    snowIconContainer.className = "snow-icon-container";

    const snowDetailsDescription = document.createElement("p");
    snowDetailsDescription.className = "snow-details-description";
    snowDetailsDescription.textContent = snowDescription(preciptype, precipprob, snow, snowdepth);
    
    if (snowDetailsDescription.textContent !== "") {
        const snowIcon = document.createElement("img");
        snowIcon.src = snowHatIcon;

        snowIconContainer.append(snowIcon);
    }

    snowDetails.append(snowIconContainer, snowDetailsDescription);

    return snowDetails;
}

function windGustTropicalClime(windgust) {
    /*this is in mph*/
    if (windgust < 18) return 'Light to moderate breeze.';
    if (windgust < 25) return 'Breezy, but normal gust.';
    if (windgust < 39) return 'Strong / windy; proceed with caution - noticeable crosswinds.';
    if (windgust < 58) return 'Alarming / high alert; ⚠️ driving can be hazardous.';
    if (windgust >= 58) return 'Severe / dangerous ⚠️';
}

function windGustCoolClime(windgust) {
    /*this is in mph*/
    if (windgust < 13) return 'Light to moderate breeze.';
    if (windgust < 25) return 'Breezy; wind is chilly and drafty.';
    if (windgust >= 25) return 'Strong / windy; wind is raw and blustery.';
}

function windGustColdClime(windgust) {
    /*this is in mph*/
    if (windgust < 11) return 'Light to moderate breeze.';
    if (windgust < 21) return 'Breezy; wind is biting.';
    if (windgust < 31) return 'Strong / windy; wind is piercing / bitter.';
    if (windgust >= 31) return 'Alarming / dangerous ⚠️';
}

function windGustDescription(temp, windspeed, windgust) {
    const windspeedkmph = windspeed * 1.60934;
    const windgustkmph = windgust * 1.60934;
    let windDescription = "";
    let hourlySummaryWindDesc = "";
    
    if (temp > 50) {
        windDescription = windGustTropicalClime(windgust);
    }

    if (temp <= 50) {
        windDescription = windGustCoolClime(windgust);
    }

    if (temp <= 32) {
        windDescription = windGustColdClime(windgust);
    }

    hourlySummaryWindDesc = windDescription.split(";")[0];

    return {
        windspeedkmph: windspeedkmph,
        windgustkmph: windgustkmph,
        windDescription: windDescription,
        hourlySummaryWindDesc: hourlySummaryWindDesc
    }
}

function showWindDescription(temp, windspeed, windgust) {
    const windDescContainer = document.createElement("div");
    windDescContainer.className = "wind-description-container";

    const windIconContainer = document.createElement("div");
    windIconContainer.className = "wind-icon-container";

    const windDescText = document.createElement("p");
    windDescText.className = "wind-description";
    
    const windGustDesc = windGustDescription(temp, windspeed, windgust);
    const windDesc = windGustDesc.windDescription;
    const windspeedkmph = windGustDesc.windspeedkmph;
    const windgustkmph = windGustDesc.windgustkmph;
    windDescText.textContent = `Wind speed is at ${windspeed} mph / ${windspeedkmph.toFixed(1)} kmph with gustiness of ${windgust} mph / ${windgustkmph.toFixed(1)} kmph - ${windDesc}`;

    if (windDescText.textContent !== "") {
        const windImage = document.createElement("img");
        windImage.src = windIcon;

        windIconContainer.append(windImage);
    }

    windDescContainer.append(windIconContainer, windDescText);

    return windDescContainer;
}

function showSunriseSunset(sunrise, sunset, sunelevation) {
    const sunContainer = document.createElement("div");
    sunContainer.className = "sun-container";

    const sunIconContainer = document.createElement("div");
    sunIconContainer.className = "sun-icon-container";

    const sunriseDescText = document.createElement("p");
    sunriseDescText.className = "sun-description";

    const sunIcon = document.createElement("img");
    sunIcon.src = sunriseIcon;

    sunriseDescText.textContent = sunriseSunset(sunrise, sunset);
    
    if ((!sunrise || !sunset) || (sunrise === "00:00:00" || sunset === "00:00:00")) {
       if (sunelevation > 0) {
            sunriseDescText.textContent = "Polar day.";
       } 
       
       if (sunelevation < 0) {
            sunriseDescText.textContent = "Polar night.";
            sunIcon.src = clearNightIcon;
       }
    }

    sunIconContainer.append(sunIcon);

    sunContainer.append(sunIconContainer, sunriseDescText);

    return sunContainer;
}

function sunriseSunset(sunrise, sunset) {
    let sunriseSunsetText = "";
    
    if (sunrise !== null && sunset !== null) {
        const sunriseTime = sunrise;
        let [sunriseHour, sunriseMinutes] = sunriseTime.split(":");
        const sunrisePeriod = formatTime(Number(sunriseHour));
        const sunriseAmPM = sunrisePeriod.period;
        const formattedSunriseHour = sunrisePeriod.hour;
        const sunriseFullTime = `${formattedSunriseHour}:${sunriseMinutes} ${sunriseAmPM}`;

        const sunsetTime = sunset;
        let [sunsetHour, sunsetMinutes] = sunsetTime.split(":");
        const sunsetPeriod = formatTime(Number(sunsetHour));
        const sunsetAmPM = sunsetPeriod.period;
        const formattedSunsetHour = sunsetPeriod.hour;
        const sunsetFullTime = `${formattedSunsetHour}:${sunsetMinutes} ${sunsetAmPM}`;

        sunriseSunsetText = `Sunrise is at ${sunriseFullTime}. Sunset is at ${sunsetFullTime}.`; 
    }

    return sunriseSunsetText;
}

function getTimeNow(timezone) {
    let now = new Date();
    const time = now.toLocaleTimeString('en-US', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        /*second: '2-digit',
        hour12: true*/
    });
   
    return time;
}

async function getRemainingHours(timezone, hourlyForecasts) {    
    const timeNow = getTimeNow(timezone);
    const timeHour = parseInt(timeNow.split(":")[0], 10);

    const remainingHours = hourlyForecasts.filter((hour) => {
        const forecastHours = parseInt(hour.datetime.split(":")[0], 10);
        return forecastHours >= timeHour;
    });

    const numberOfHours = await remainingHours.length;
    
    const hoursToDisplay = (numberOfHours <= 10) ? numberOfHours : 10;

    return  {
        timeNow: timeNow,
        remainingHoursArray: remainingHours,
        hoursToDisplay: hoursToDisplay,
    }
}

function formatTime(hour) {
    const amPM = hour >= 12 ? "PM" : "AM";
    if (hour === 0) {
        hour = 12;        
    } else if (hour > 12) {
        hour = hour - 12; 
    }

    return {
        period: amPM,
        hour: hour
    }
}

async function showHourlyForecastsContainer(timezone, hourlyForecasts, sunrise, sunset, sunelevation) {
    hourlyForecastsContainer.replaceChildren();
    
    const heading = document.createElement("p");
    heading.className = "hours-forecast-heading";
    heading.textContent = "Hourly Forecast from Now";

    const subHeading = document.createElement("p");
    subHeading.className = "hours-forecast-subheading";
    subHeading.textContent = "10-Hour Forecast Until 11PM Today";

    const remainingHours = await getRemainingHours(timezone, hourlyForecasts);
    
    const hoursToDisplay = await remainingHours.hoursToDisplay;
    const hoursForecast = await remainingHours.remainingHoursArray;

    const hoursCardContainer = await showHourlyForecasts(hoursToDisplay, hoursForecast, sunrise, sunset, sunelevation);

    hourlyForecastsContainer.append(heading, subHeading, hoursCardContainer);
}

async function showHourlyForecasts(hoursToDisplay, hoursForecast, sunrise, sunset, sunelevation) {    
    const hoursCardContainer = document.createElement("div");
    hoursCardContainer.className = "hours-card-container";
    
    for (let i = 0; i < hoursToDisplay; i++) {   
        const hourCard = document.createElement("div");
        hourCard.classList.add("hour-card");

        const timeText = document.createElement("p");
        timeText.className = "time-text";

        const weatherDescription = hoursForecast[i].conditions;

        const time = hoursForecast[i].datetime;

        const hourDayOrNight = showDayOrNight(time, sunrise, sunset, weatherDescription, hourCard, sunelevation);
        const amPM = hourDayOrNight.amPM;
        const everyHour = hourDayOrNight.everyHour;
        timeText.textContent = `${everyHour}${amPM}`;
        const weatherIconContainer = hourDayOrNight.weatherIconContainer;
        
        const feelslikeText = document.createElement("p");
        feelslikeText.className = "feels-like";
        const feelslike = hoursForecast[i].feelslike;
        const feelslikeInC = convertFahrenheit(feelslike);
        feelslikeText.textContent = `Feels like: ${feelslike}°F / ${feelslikeInC}°C`;

        const feelslikeDescText = document.createElement("p");
        feelslikeDescText.className = "feels-like-description";
        const feelslikeDesc = tempDescription(feelslike);
        feelslikeDescText.textContent = feelslikeDesc;

        const fullRainSnowText = document.createElement("p");
        fullRainSnowText.className = "chance-of-rain";
        
        const chanceOfRain = hoursForecast[i].precipprob;
        const typeOfPrecip = hoursForecast[i].preciptype;
        const precip = hoursForecast[i].precip;
        const precipcover = "";
        const snow = hoursForecast[i].snow;
        const snowdepth = hoursForecast[i].snowdepth;

        const fullRainSnowChance = chanceOfRainSnowHourly(typeOfPrecip, chanceOfRain, precip, precipcover, snow, snowdepth);
        fullRainSnowText.textContent = fullRainSnowChance;

        const windGustText = document.createElement("p");
        windGustText.className = "wind-gust-text";

        const temp = hoursForecast[i].temp;
        const windspeed = hoursForecast[i].windspeed;
        const windgust = hoursForecast[i].windgust;
        
        const windGustDesc = windGustDescription(temp, windspeed, windgust);
        const windgustkmph = windGustDesc.windgustkmph;
        const windgustSummary = windGustDesc.hourlySummaryWindDesc;

        windGustText.textContent = `Wind gust: ${windgust} mph / ${windgustkmph.toFixed(1)} kmph`;
        
        const windGustDescText = document.createElement("p");
        windGustDescText.className = "wind-gust-desc";
        windGustDescText.textContent = `${windgustSummary}`;

        hourCard.append(timeText, weatherIconContainer, feelslikeText, feelslikeDescText, fullRainSnowText, windGustText, windGustDescText);
        
        hoursCardContainer.append(hourCard);
    }
    
    return hoursCardContainer;
}

function showDayOrNight(time, sunrise, sunset, weatherDescription, hourCard, sunelevation) {
    let [hourForecast] = time.split(":");
    const timePeriod = formatTime(Number(hourForecast));
    const amPM = timePeriod.period;
    const everyHour = timePeriod.hour;
    
    let unformattedHourForecast;
    let unformattedSunrise;
    let unformattedSunset;
    let weatherIcon;
    let weatherIconContainer;
    
    if ((sunrise !== null && sunset !== null) && (sunrise !== "00:00:00" && sunset !== "00:00:00")) {
        let [sunriseHour] = sunrise.split(":");
        let [sunsetHour] = sunset.split(":");
        unformattedHourForecast = Number(hourForecast);
        unformattedSunrise = Number(sunriseHour);
        unformattedSunset = Number(sunsetHour);
    
        if ((unformattedHourForecast < unformattedSunrise) || (unformattedHourForecast > unformattedSunset)) {
            hourCard.classList.add("is-night");
            weatherIcon = nightIcons(weatherDescription.toLowerCase());
            weatherIconContainer = displayWeatherIcon("forecast-icon-container", weatherIcon);
        } else {
            weatherIcon = dayIcons(weatherDescription.toLowerCase());
            weatherIconContainer = displayWeatherIcon("forecast-icon-container", weatherIcon);
        }
    } 

    if ((!sunrise || !sunset) || (sunrise === "00:00:00" && sunset === "00:00:00")) {
        if (sunelevation < 0) {
            hourCard.classList.add("is-night");
            weatherIcon = nightIcons(weatherDescription.toLowerCase());
            weatherIconContainer = displayWeatherIcon("forecast-icon-container", weatherIcon);
        }

        if (sunelevation > 0) {
            weatherIcon = dayIcons(weatherDescription.toLowerCase());
            weatherIconContainer = displayWeatherIcon("forecast-icon-container", weatherIcon);
        }
    }
    
    return {
        amPM,
        everyHour,
        hourCard,
        weatherIconContainer
    }
}

function chanceOfRainSnowHourly(typeOfPrecip, chanceOfRain, precip, precipcover, snow, snowdepth) {
    let fullRainSnowChanceText = "";
    const fullRainDescription = completeRainDescription(typeOfPrecip, chanceOfRain, precip, precipcover)
    const chanceOfRainDesc = fullRainDescription.split(".")[0];
    if (chanceOfRainDesc === "") {
        const fullSnowDesc = snowDescription(typeOfPrecip, chanceOfRain, snow, snowdepth);
        const chanceOfRainDesc = fullSnowDesc.split(".")[0];
        fullRainSnowChanceText = chanceOfRainDesc;
    } else {
        if (chanceOfRainDesc.includes('No rain')) {
        fullRainSnowChanceText = "No rain.";
        } else {
            fullRainSnowChanceText = chanceOfRainDesc;
        }
    }

    return fullRainSnowChanceText;
}

showForecast.addEventListener('change', async function(event) {
    event.preventDefault();
    forecastsContainer.classList.remove('hidden');
    forecastsContainer.replaceChildren();
    hideForecast.classList.remove('hidden');

    let selectedValue = showForecast.value;

    if (selectedValue !== "") {
        if (selectedValue === "tomorrow") {
            await getForecast(1);
        } 
        
        if (selectedValue === "next2days") {
            await getForecast(2);
        }

        if (selectedValue === "next5days") {
            await getForecast(5);
        }

        if (selectedValue === "next7days") {
            await getForecast(7);
        }

        if (selectedValue === "next10days") {
            await getForecast(10);
        }

        if (selectedValue === "next12days") {
            await getForecast(12);
        }
    }
});

async function getForecast(daysToShow) {    
    const city = savedCity.getCity();
    const cachedInputItem = localStorage.getItem(`storage_input_${city}`);

    const { resolvedCachedKey } = JSON.parse(cachedInputItem);
    const cachedWeatherEntry = localStorage.getItem(resolvedCachedKey);
      
    const weatherData = JSON.parse(cachedWeatherEntry).data;
    const futureWeather = weatherData.days.slice(1);
    
    await displayForecast(futureWeather.slice(0, daysToShow));
}

async function displayForecast(daysToShow) {
    for (const dayToShow of daysToShow) {
        const dayContainer = document.createElement("div");
        dayContainer.className = "day-container";

        const forecastDateText = document.createElement("p");
        forecastDateText.className = "forecast-date";
        
        const forecastDate = dayToShow.datetime;
        const date = formatDate(forecastDate);
        const day = dayOfWeek(date);
        forecastDateText.textContent = `${day}, ${date}`;

        const weatherDescription = dayToShow.conditions;
        
        let weatherIcon = dayIcons(weatherDescription.toLowerCase());

        const sunrise = dayToShow.sunrise;
        const sunset = dayToShow.sunset;
        const sunelevation = dayToShow.sunelevation;

        if ((!sunrise || !sunset) && sunelevation < 0) {
            weatherIcon = nightIcons(weatherDescription.toLowerCase());
        }

        const weatherIconContainer = displayWeatherIcon("forecast-icon-container", weatherIcon);

        const forecastTemp = dayToShow.temp;
        const tempText = displayDailyForecastTemp("date-temperature", forecastTemp);

        const forecastDesc = document.createElement("p");
        forecastDesc.className = "forecast-description";
        forecastDesc.textContent = weatherDescription;

        const forecastHeatIndex = dayToShow.feelslikemax;
        const forecastWindChill = dayToShow.feelslikemin;
        const forecastTempMax = dayToShow.tempmax;
        const forecastTempMin = dayToShow.tempmin;

        const heatIndexText = displayDailyForecastHeat(forecastHeatIndex, forecastTempMax, forecastWindChill, forecastTempMin);

        const chanceOfRainText = document.createElement("p");
        chanceOfRainText.className = "chance-of-rain";

        const snowText = document.createElement('p');
        snowText.className = "snow-text";
        
        const chanceOfRain = dayToShow.precipprob;
        const rain = dayToShow.precip;
        const hoursOfRain = dayToShow.precipcover;
        const precipType = dayToShow.preciptype;
        const snow = dayToShow.snow;

        const chanceOfRainSnow = chanceOfRainSnowDaily(precipType, chanceOfRain, rain, hoursOfRain, snow);
        chanceOfRainText.textContent = chanceOfRainSnow.chanceText;
        snowText.textContent = chanceOfRainSnow.snowText;
        
        dayContainer.append(forecastDateText, weatherIconContainer, tempText, forecastDesc, heatIndexText, chanceOfRainText, snowText);

        forecastsContainer.append(dayContainer);
    }
}

function displayDailyForecastTemp(className, weatherTemp) {
    const tempText = document.createElement("p");
    tempText.className = className;
    const tempInF = weatherTemp;
    const tempInC = convertFahrenheit(tempInF);
    tempText.textContent = `${tempInF}°F / ${tempInC}°C`;

    return tempText;
}

function displayDailyForecastHeat(feelslikemax, tempmax, feelslikemin, tempmin) {
    let heatIndexSummary = "";
    const heatIndexText = document.createElement("p");
    heatIndexText.className = "heat-index";
    
    const heatIndexWindChillDesc = heatIndexWindChillDescription(feelslikemax, tempmax, feelslikemin, tempmin);
    const heatIndexFullDesc = heatIndexWindChillDesc;
    
    if (heatIndexFullDesc.includes(';')) {
        heatIndexSummary = `${heatIndexFullDesc.split(';')[0]}`;
    } else {
        heatIndexSummary = heatIndexFullDesc;
    }
    
    heatIndexText.textContent = heatIndexSummary;
    
    return heatIndexText;
}

function displayDailyForecastRain(preciptype, precipprob, precip, precipcover) {
    let rainSummary = "";
    const kindOfPrecip = preciptype || [];
    const rainFullDesc = completeRainDescription(preciptype, precipprob, precip, precipcover);
    const isRainHazard = "⚠️ Caution: Sleet.";

    if (precipprob === 0 || precipprob === null) {
        rainSummary = "No rain on this day.";
    } else {
        if (rainFullDesc.includes(';')) {
            if (kindOfPrecip.includes('freezingrain')) {
                rainSummary = `${rainFullDesc.split(';')[0]}. ${isRainHazard}`;
            } else {
                rainSummary = `${rainFullDesc.split(';')[0]}.`;
            }
        } else {
            if (kindOfPrecip.includes('freezingrain')) {
                rainSummary = `${rainFullDesc} ${isRainHazard}`;
            } else {
                rainSummary = rainFullDesc;
            }
        }
    }
    
    return rainSummary;
}

function displayDailyForecastSnow(preciptype, snow) {
    let snowSummary = "";
    const kindOfPrecip = preciptype || [];
    const hasIceHazard = "⚠️ Caution: Icy conditions.";
    const snowFullDesc = moreSnowInfo(snow);

    if (snowFullDesc.includes(',')) {
        if (kindOfPrecip.includes('ice')) {
            snowSummary = `${snowFullDesc.split(',')[0]} ${hasIceHazard}`;
        } else {
            snowSummary = snowFullDesc.split(',')[0];
        }
    } else {
        if (kindOfPrecip.includes('ice')) {
            snowSummary = `${snowFullDesc} ${hasIceHazard}`;
        } else {
            snowSummary = snowFullDesc;
        }
    }
    
    return snowSummary;
}

function chanceOfRainSnowDaily(precipType, chanceOfRain, rain, hoursOfRain,snow) {
    const kindOfPrecip = precipType || [];
    const rainSummary = displayDailyForecastRain(precipType, chanceOfRain, rain, hoursOfRain);
    const snowDescription = displayDailyForecastSnow(kindOfPrecip, snow)
    let chanceText = "";
    let snowText = "";

    if (kindOfPrecip.length === 1 && kindOfPrecip.includes('snow')) {
        if (chanceOfRain > 0) {
            chanceText = `Chance of snow: ${chanceOfRain}%.`;
            snowText = `${snowDescription}`;
        } else {
            chanceText = rainSummary;
        }
    } else if (kindOfPrecip.includes('snow') || snow > 0) {
        chanceText = rainSummary;
        snowText = `${snowDescription}`;
    } else {
        chanceText = rainSummary;
    }

    return {
        chanceText,
        snowText
    }
}

hideForecast.addEventListener('click', (event) => {
    event.preventDefault();
    forecastsContainer.classList.add('hidden');
    forecastsContainer.replaceChildren();
    showForecast.value = "";
});

function clearExpiredWeatherStorage(cacheInMinutes = 30) {
    Object.keys(localStorage).forEach((key) => {
        if (key.startsWith("storage_API_")) {
            try {
                const item = JSON.parse(localStorage.getItem(key));
                const timePassedInMinutes = (Date.now() - item.savedAt) / (1000 * 60);

                if (timePassedInMinutes > cacheInMinutes) {
                    localStorage.removeItem(key);
                }
            } catch (error) {
                localStorage.removeItem(key);
            }
        } 
    });

    Object.keys(localStorage).forEach((key) => {
        if (key.startsWith("storage_input_")) {
            const item = JSON.parse(localStorage.getItem(key));
            const targetStorageAPI = item.resolvedCachedKey;

            if (!localStorage.getItem(targetStorageAPI)) {
                localStorage.removeItem(key);
            }
        }
    });
}

clearExpiredWeatherStorage();
city.value = "";

