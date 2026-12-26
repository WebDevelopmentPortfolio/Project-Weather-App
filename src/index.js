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

function displayWeatherToday(enteredCity, dateToday, timezone, tempInF, description, humidity, feelslike, dewInF, preciptype, precip, snow, snowdepth, windspeed, windgust, sunrise, sunset, sunelevation) {    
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
    label.textContent = `Snapshot At This Hour ${getTimeNowInAMPM(timezone)}`;

    let weatherIcon = dayIcons(description.toLowerCase());

    if ((sunrise !== null && sunset !== null) && (sunrise !== "00:00:00" && sunset !== "00:00:00")) {
        if (!isDayNightNow(timezone, sunrise, sunset)) {
            weatherIcon = nightIcons(description.toLowerCase());
        }
    }

    if ((!sunrise || !sunset) && sunelevation < 0) {
        weatherIcon = nightIcons(description.toLowerCase());
    }

    const weatherIconContainer = displayWeatherIcon("weather-icon-container", weatherIcon);
    
    const temp = document.createElement("p");
    temp.className = "temp";
    const inCelsius = convertFahrenheit(tempInF);
    temp.textContent = `${tempInF}°F / ${inCelsius}°C`;

    const overall = document.createElement("p");
    overall.className = "summary";
    overall.textContent = `${description}`;

    const addtlTempInfo = addtlTempDetails(tempInF, feelslike, windspeed, humidity, dewInF);

    const addtlRainInfo = addtlRainDetails(preciptype, precip);

    const snowInfo = showSnowDetails(preciptype, snow, snowdepth);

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
                displayWeatherInfo(data.resolvedAddress, data.timezone, data.days[0], data.currentConditions, data.days[1]);
                return;
            }
        }
    }

    const url = `https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${city}/next12days?unitGroup=us&include=current,days,hours&elements=datetime,temp,tempmax,tempmin,humidity,feelslike,feelslikemax,feelslikemin,windspeed,windgust,precipprob,precip,precipcover,conditions,description,dew,preciptype,snow,snowdepth,sunrise,sunset,sunelevation&appid=lucky-weather-up`;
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

        /**to take care of when user searches for same city by typing different ways, e.g. Paris, France and then Paris City - to at least reduce local storage for the same resolvedAddress*/
        localStorage.setItem(cachedInputKey, JSON.stringify({
            resolvedCachedKey: resolvedCachedKey
        }));

        displayWeatherInfo(data.resolvedAddress, data.timezone, data.days[0], data.currentConditions, data.days[1]);
    } 
}

function displayWeatherInfo(city, timezone, weatherDataToday, current, tomorrow) {    
    if (!weatherDataToday) {
        daysForecastContainer.classList.add('hidden');
        return;
    }

    const dateToday = weatherDataToday.datetime;
    const description = current.conditions;
    const weatherTodayTemp = current.temp;
    const humidity = current.humidity;
    const feelslike = current.feelslike;
    const dew = current.dew;
    const preciptype = current.preciptype || null;
    const rain = current.precip || null;
    const snow = current.snow;
    const snowdepth = weatherDataToday.snowdepth;
    const windspeed = current.windspeed;
    const windgust = current.windgust || null;
    const sunrise = weatherDataToday.sunrise || null;
    const sunset = weatherDataToday.sunset || null;
    const sunelevation = weatherDataToday.sunelevation || null;
    const hourlyForecastsToday = weatherDataToday?.hours;
    const hourlyForecastsTomorrow = tomorrow?.hours;
    
    displayWeatherToday(city, dateToday, timezone, weatherTodayTemp, description, humidity, feelslike, dew, preciptype, rain, snow, snowdepth, windspeed, windgust, sunrise, sunset, sunelevation);
    showHourlyForecastsContainer(timezone, hourlyForecastsToday, hourlyForecastsTomorrow, sunrise, sunset, sunelevation)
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
    if (text.includes('clear')) return clearIcon;
    if ((text.includes('cloudy') || (text.includes('overcast'))) && (!text.includes('rain')) && (!text.includes('storm')) && !text.includes('snow')) return cloudyIcon;
    if (text.includes('cloudy') && text.includes('rain') && !text.includes('storm') && !text.includes('snow')) return rainyIcon;
    if (text.includes('snow')) return snowIcon;
    if (text.includes('rain') && (!text.includes('cloudy'))) return rainyIcon;
    if (text.includes('thunderstorm') || (text.includes('storm'))) return stormIcon;
}

function dayIcons(text) {
    const clear = sunnyIcon;
    const cloudy = cloudyIcon;
    const rainy = rainyIcon;
    const snow = snowWeatherIcon;
    const storm = stormIcon;
        
    const weatherIcon = weatherIconsToDisplay(text, clear, cloudy, rainy, snow, storm);
    
    return weatherIcon;
}

function nightIcons(text) {
    const clear = clearNightIcon;
    const cloudy = cloudyNightIcon;
    const rainy = rainyNightIcon;
    const snow = snowNightIcon;
    const storm = stormNightIcon;
        
    const weatherIcon = weatherIconsToDisplay(text, clear, cloudy, rainy, snow, storm);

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

function heatIndexDescription(feelslikeInC, tempInF) {
    /*this is in Celsius because threshold descriptions are based on PAGASA*/
    if (feelslikeInC < 27.0) return tempDescription(tempInF);
    if (feelslikeInC < 33.0) return "Caution is advised; fatigue possible with prolonged outdoor activity.";
    if (feelslikeInC < 42.0) return " ⚠️ Extreme caution is advised; heat cramps and heat exhaustion possible.";
    if (feelslikeInC < 52.0) return "⚠️ Danger; heat cramps and heat exhaustion likely; heat stroke probable in prolonged heat."
    if (feelslikeInC >= 52.0) return "⚠️ Extreme danger; heat stroke is imminent.";
}

/**use for snapshot and hourlyforecasts*/
function heatIndexWindChillDescToday(temp, feelslike, windspeed) {
    let heatIndexORWindChill = "";
    let description = "";

    const tempInC = convertFahrenheit(temp);
    const feelslikeInC = convertFahrenheit(feelslike);
    const heatIndexDesc = heatIndexDescription(feelslikeInC, temp);

    const hasHeatIndex = (Number(tempInC) >= 27 && (Number(feelslikeInC) > Number(tempInC)));
    const hasWindChill = (Number(temp) <= 50 && (Number(feelslike) < Number(temp)) && (Number(windspeed) > 3));

    if (hasHeatIndex) {
        heatIndexORWindChill = `Heat index: ${feelslike}°F / ${feelslikeInC}°C.`;
        description = heatIndexDesc;
    } else if (hasWindChill) {
        heatIndexORWindChill = `Wind chill: ${feelslike}°F / ${feelslikeInC}°C`;
        description = heatIndexDesc;
    } else {
        heatIndexORWindChill = `Feels like: ${feelslike}°F / ${feelslikeInC}°C.`;
        description = tempDescription(feelslike);
    }

    return {
        heatIndexORWindChill,
        description
    };
}

/**use for next days forecasts*/
function heatIndexWindChillDescription(feelslikemax, tempmax, feelslikemin, tempmin, feelslike) {    
    let heatIndexORWindChillDescription = "";
    
    const tempMaxInC = convertFahrenheit(tempmax);

    const heatIndexInC = convertFahrenheit(feelslikemax);
    const hasHeatIndex = (Number(tempMaxInC) >= 27 && (Number(heatIndexInC) > Number(tempMaxInC)));
    
    const windchillInC = convertFahrenheit(feelslikemin);
    const hasWindChill = (Number(tempmin) <= 50 && (Number(feelslikemin) < Number(tempmin)));

    const feelslikeInC = convertFahrenheit(feelslike);

    if (hasHeatIndex) {
        const heatIndexDesc = heatIndexDescription(heatIndexInC, feelslikemax);
        heatIndexORWindChillDescription = `Heat index: ${feelslikemax}°F / ${heatIndexInC}°C. ${heatIndexDesc}`;
    } else if (hasWindChill) {
        const heatIndexDesc = heatIndexDescription(heatIndexInC, feelslikemin);
        heatIndexORWindChillDescription = `Wind chill: ${feelslikemin}°F / ${windchillInC}°C. ${heatIndexDesc}`; 
    } else {
        heatIndexORWindChillDescription = `Feels like: ${feelslike}°F / ${feelslikeInC}°C. ${tempDescription(feelslike)}`;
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

function addtlTempDetails(temp, feelslike, windspeed, humidity, dewInF) {    
    const addtlTempInfo = document.createElement("div");
    addtlTempInfo.className = "addtl-temp-info";

    const tempIconContainer = document.createElement("div");
    tempIconContainer.className = "temp-icon-container";

    const tempIcon = document.createElement("img");
    tempIcon.src = tempIconImage;

    tempIconContainer.append(tempIcon);

    const addtlTempDetails = document.createElement("p");
    addtlTempDetails.className = "descriptive-details";
    
    const heatIndexWindChillDesc = heatIndexWindChillDescToday(temp, feelslike, windspeed);
    const heatIndexWindChill = heatIndexWindChillDesc.heatIndexORWindChill;
    const description = heatIndexWindChillDesc.description;
    addtlTempDetails.textContent = `${heatIndexWindChill} ${description}`;

    const humidityDetails = document.createElement("p");
    humidityDetails.className = "humidity-details";
    const inCelsius = convertFahrenheit(dewInF); 
    humidityDetails.textContent = `Humidity is at ${humidity.toFixed(1)}% while dew point is at ${dewInF}°F / ${inCelsius}°C, which explains why air feels ${dewDescription(dewInF)}.`;
    
    addtlTempInfo.append(tempIconContainer, addtlTempDetails, humidityDetails);

    return addtlTempInfo;
}

/**use for snapshot*/
function rainDescAtThisHour(preciptype, precip) {
    const precipType = preciptype || [];
    let activeRainText = "";
    const rainDescText = rainDescription(precip);
    const hasIceHazard = "⚠️ Caution: Sleet.";

    if (precipType.length > 0) {   
        if (precip >= 0.02) {
            if (precipType.includes('rain') && (!precipType.includes('freezingrain'))) {
                activeRainText = `Raining now. ${rainDescText}`;
            } else if (precipType.includes('freezingrain')) {
                activeRainText = `Raining now. ${rainDescText} ${hasIceHazard}`;
            }
        } else {
            if (!precipType.includes('rain')) {
                activeRainText = "No rain at this hour.";
            } else {
                activeRainText = "Light drizzle now.";
            }      
        }
    } 

    if (precipType.length === 0 || (precipType.length > 0 && (!precipType.includes('rain')))) {
        activeRainText = "No rain at this hour.";
    }

    return activeRainText;
}

/**use for snapshot*/
function snowDescAtThisHour(preciptype, snow, snowdepth) {
    const precipType = preciptype || [];
    let activeSnowText = "";
    const snowDescription = moreSnowInfo(snow);
    const hasIceHazard = "⚠️ Caution: Icy conditions.";

    if (precipType.length > 0) {
        if ((snow >= 0.15 || precipType.includes('snow')) && (!precipType.includes('ice'))) {
            if (snowdepth > 1.0) {
                activeSnowText = `Snowing now. ${snowDescription} Expected depth of snow today: ${snowdepth} inches.`;
            } else {
                activeSnowText = `Snowing now. ${snowDescription}`;
            }   
        }
        
        if ((snow >= 0.15 || precipType.includes('snow')) && (precipType.includes('ice'))) {
            if (snowdepth > 1.0) {
                activeSnowText = `Snowing now. ${snowDescription} ${hasIceHazard} Expected depth of snow today: ${snowdepth} inches.`;
            } else {
                activeSnowText = `Snowing now. ${snowDescription} ${hasIceHazard}`;
            }   
        }
    } else {
        if (snow < 0.1 && snowdepth >= 1.0) {
            activeSnowText = `Expected depth of snow on ground: ${snowdepth} inches due to lingering snowpack.`;
        }
    }

    return activeSnowText;
}

/**use for next hours and next days forecasts*/
function completeRainDescription(preciptype, precipprob, precip, snow) {
    const precipType = preciptype || [];
    let rainDetails = rainDescription(precip);
    let fullRainDescription = "";
    const hasIceHazard = "⚠️ Caution: Sleet.";
    
    if (precipprob === 0 || precipprob === null) {
        fullRainDescription = "No rain on this day.";
    } else if (precipprob > 0) {
        if (precipType.length === 1 && precipType.includes('rain')) {
            if (precip >= 0.02) {
                fullRainDescription = `Chance of rain: ${precipprob}%. ${rainDetails}`;
            } else if (precip < 0.02 && precip > 0) {
                fullRainDescription = `Chance of rain: ${precipprob}%. Light drizzle.`;
            } else {
                fullRainDescription = `Chance of rain: ${precipprob}%.`;
            }
        } else if (precipType.length === 0 && precip === 0) {
            if (snow > 0) {
                fullRainDescription = `Chance of rain/snow: ${precipprob}%.`;
            } else {
                fullRainDescription = `Chance of rain: ${precipprob}%.`;
            }
        } else if (precipType.length > 0) {
            if ((precipType.includes('rain') || precipType.includes('freezingrain')) && precipType.includes('snow')) {
                fullRainDescription = `Chance of rain/snow: ${precipprob}%. ${rainDetails}`;
            }

            if (precipType.includes('freezingrain') && precipType.includes('snow')) {  
                const rainCondition = `Chance of rain/snow: ${precipprob}%. ${rainDetails}`;
                fullRainDescription = `${rainCondition} ${hasIceHazard}`;
            }

            if ((precipType.includes('rain') && (precipType.includes('freezingrain')) || precipType.includes('ice')) && (!precipType.includes('snow'))) {
                fullRainDescription = `Chance of rain: ${precipprob}%. ${rainDetails} ${hasIceHazard}`;
            }
        }
    }
    
    return fullRainDescription;
}

function rainDescription(precip) {
    if (precip < 0.25) return `Light rain showers.`;
    if (precip < 0.80) return `Moderate downpour.`;
    if (precip < 2.00) return `⚠️ Strong downpour, heavy puddles and low visibility.`;
    if (precip >= 2.00) return `⚠️ Intense storm-level rain with flooding risk.`;
}

function addtlRainDetails(preciptype, precip) {    
    const addtlRainInfo = document.createElement("div");
    addtlRainInfo.className = "addtl-rain-info";

    const rainIconContainer = document.createElement("div");
    rainIconContainer.className = "rain-icon-container";

    const rainDetails = document.createElement("p");
    rainDetails.className = "rain-description";
    rainDetails.textContent = rainDescAtThisHour(preciptype, precip)
    
    if (rainDetails.textContent !== "") {
        const rainIcon = document.createElement("img");
        rainIcon.src = umbrellaIconImage;

        rainIconContainer.append(rainIcon);
    } 
    
    addtlRainInfo.append(rainIconContainer, rainDetails);

    return addtlRainInfo;
}

function moreSnowInfo(snow) {
    if (snow < 0.5) return `Snowfall: Flurries / trace snow, light dusting on grass and rooftops.`;
    if (snow < 2.0) return `Snowfall: Light snow.`;
    if (snow < 4.0) return `Snowfall: Moderate snow, proceed with caution.`;
    if (snow < 8.0) return `Snowfall: ⚠️ Alarming / Heavy.`
    if (snow >= 8.0) return `Snowfall: ⚠️ Severe / Major storm.`
}

function showSnowDetails(preciptype, snow, snowdepth) {
    const snowDetails = document.createElement("div");
    snowDetails.className = "snow-details";

    const snowIconContainer = document.createElement("div");
    snowIconContainer.className = "snow-icon-container";

    const snowDetailsDescription = document.createElement("p");
    snowDetailsDescription.className = "snow-details-description";
    snowDetailsDescription.textContent = snowDescAtThisHour(preciptype, snow, snowdepth)
    
    if (snowDetailsDescription.textContent !== "") {
        const snowIcon = document.createElement("img");
        snowIcon.src = snowHatIcon;

        snowIconContainer.append(snowIcon);
    }

    snowDetails.append(snowIconContainer, snowDetailsDescription);

    return snowDetails;
}

function windGustTropicalClime(windgust, windspeed) {
    /*this is in mph*/
    const windGust = (windgust === null) ? windspeed : windgust;
    if (windGust < 18) return 'Light to moderate breeze.';
    if (windGust < 25) return 'Breezy, but normal gust.';
    if (windGust < 39) return 'Strong / windy; proceed with caution - noticeable crosswinds.';
    if (windGust < 58) return ' ⚠️ Strong winds, alarming / high alert; driving can be hazardous.';
    if (windGust >= 58) return '⚠️ Strong winds, severe / dangerous ';
}

function windGustCoolClime(windgust, windspeed) {
    /*this is in mph*/
    const windGust = (windgust === null) ? windspeed : windgust;
    if (windGust < 13) return 'Light to moderate breeze.';
    if (windGust < 25) return 'Breezy; wind is chilly and drafty.';
    if (windGust >= 25) return 'Strong / windy; wind is raw and blustery.';
}

function windGustColdClime(windgust, windspeed) {
    /*this is in mph*/
    const windGust = (windgust === null) ? windspeed : windgust;
    if (windGust < 11) return 'Light to moderate breeze.';
    if (windGust < 21) return 'Breezy; wind is biting.';
    if (windGust < 31) return 'Strong / windy; wind is piercing / bitter.';
    if (windGust >= 31) return '⚠️ Strong winds, alarming / dangerous';
}

function windGustDescription(temp, windspeed, windgust) {
    const windspeedkmph = windspeed * 1.60934;
    const windgustkmph = windgust * 1.60934;
    let windDescription = "";
    let summaryWindDesc = "";
    
    if (temp > 50) {
        windDescription = windGustTropicalClime(windgust, windspeed);
    }

    if (temp <= 50) {
        windDescription = windGustCoolClime(windgust, windspeed);
    }

    if (temp <= 32) {
        windDescription = windGustColdClime(windgust, windspeed);
    }

    summaryWindDesc = windDescription.split(";")[0];

    return {
        windspeedkmph: windspeedkmph,
        windgustkmph: windgustkmph,
        windDescription: windDescription,
        summaryWindDesc: summaryWindDesc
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

    if (windspeed > 0) {
        if (windgust === null) {
            windDescText.textContent = `Wind speed is at ${windspeed} mph / ${windspeedkmph.toFixed(1)} kmph - ${windDesc}`;
        } else {
            windDescText.textContent = `Wind speed is at ${windspeed} mph / ${windspeedkmph.toFixed(1)} kmph with gustiness of ${windgust} mph / ${windgustkmph.toFixed(1)} kmph - ${windDesc}`;
        }    
    } else if (windspeed === 0 && windgust !== null) {
        windDescText.textContent = `Wind gust is at ${windgust} mph / ${windgustkmph.toFixed(1)} kmph - ${windDesc}`;
    }
    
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
        let [sunriseHour, sunriseMinutes] = sunrise.split(":");
        const sunrisePeriod = formatTime(Number(sunriseHour));
        const sunriseAmPM = sunrisePeriod.period;
        const formattedSunriseHour = sunrisePeriod.hour;
        const sunriseFullTime = `${formattedSunriseHour}:${sunriseMinutes} ${sunriseAmPM}`;

        let [sunsetHour, sunsetMinutes] = sunset.split(":");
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

function getTimeNowInAMPM(timezone) {
    const time = getTimeNow(timezone)
    let [hour, minute] = time.split(":");
    const timePeriod = formatTime(Number(hour));
    const amPM = timePeriod.period;
    const formattedHour = timePeriod.hour;

    return `${formattedHour}:${minute} ${amPM}`;
}

function isDayNightNow(timezone, sunrise, sunset) {
    const timeNow = getTimeNow(timezone)
    let hourNow = timeNow.split(":")[0];

    let sunriseHour = sunrise.split(":")[0];
    let sunsetHour = sunset.split(":")[0];

    const isDay = ((hourNow >= sunriseHour) && (hourNow <= sunsetHour)) ? true : false;

    return isDay;
    
}

function getRemainingHours(timezone, hourlyForecastsToday, hourlyForecastsTomorrow) {    
    const timeNow = getTimeNow(timezone);
    const timeHour = parseInt(timeNow.split(":")[0], 10);

    const remainingHoursToday = hourlyForecastsToday
    .filter((hour) => {
        const forecastHours = parseInt(hour.datetime.split(":")[0], 10);
        return forecastHours > timeHour;
    });
    
    const numberOfHoursToday = remainingHoursToday.length;
    let hoursToDisplayTomorrow = 0;
    let tomorrowForecast = [];
    
    const hoursToDisplayToday = (numberOfHoursToday <= 10) ? numberOfHoursToday : 10;

    if (hoursToDisplayToday < 10) {
        hoursToDisplayTomorrow = 10 - hoursToDisplayToday;
    }

    if (hoursToDisplayTomorrow > 0) {
        for (let i = 0; i < hoursToDisplayTomorrow; i++) {
            tomorrowForecast.push(hourlyForecastsTomorrow[i]);
        }
    }

    const allHourlyForecasts = [
        ...(remainingHoursToday || []),
        ...(tomorrowForecast || [])
    ];
        
    return  {
        timeNow: timeNow,
        remainingHoursArray: allHourlyForecasts,
        hoursToDisplay: hoursToDisplayToday + hoursToDisplayTomorrow,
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

function showHourlyForecastsContainer(timezone, hourlyForecastsToday, hourlyForecastsTomorrow, sunrise, sunset, sunelevation) {    
    hourlyForecastsContainer.replaceChildren();
    
    const heading = document.createElement("p");
    heading.className = "hours-forecast-heading";
    heading.textContent = "Hourly Forecast in the Next Hours";

    const subHeading = document.createElement("p");
    subHeading.className = "hours-forecast-subheading";
    subHeading.textContent = "10-Hour Forecast";

    const remainingHours =  getRemainingHours(timezone, hourlyForecastsToday, hourlyForecastsTomorrow);       
    
    const hoursToDisplay = remainingHours.hoursToDisplay;
    const hoursForecast = remainingHours.remainingHoursArray;

    const hoursCardContainer = showHourlyForecasts(hoursToDisplay, hoursForecast, sunrise, sunset, sunelevation);
    
    hourlyForecastsContainer.append(heading, subHeading, hoursCardContainer);
}

function showHourlyForecasts(hoursToDisplay, hoursForecast, sunrise, sunset, sunelevation) {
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
        
        const temp = hoursForecast[i].temp;
        const feelslike = hoursForecast[i].feelslike;
        const windspeed = hoursForecast[i].windspeed;
        const heatIndexWindChillDesc = heatIndexWindChillDescToday(temp, feelslike, windspeed);
        feelslikeText.textContent = `${heatIndexWindChillDesc.heatIndexORWindChill}`;

        const feelslikeDescText = document.createElement("p");
        feelslikeDescText.className = "feels-like-description";
        const description = heatIndexWindChillDesc.description;
        feelslikeDescText.textContent = `${description.split(";")[0]}`;

        const chanceOfRainSnowText = document.createElement("p");
        chanceOfRainSnowText.className = "chance-of-rain-snow";
        const rainSnowDescription = document.createElement("p");
        rainSnowDescription.className = "rain-snow-description"; 
        
        const chanceOfRain = hoursForecast[i].precipprob;
        const typeOfPrecip = hoursForecast[i].preciptype;
        const precip = hoursForecast[i].precip;
        const snow = hoursForecast[i].snow;
        
        const chanceOfRainSnow = chanceOfRainSnowDaily(typeOfPrecip, chanceOfRain, precip, snow);
        
        if (Number(chanceOfRain) > 50) { /*Show more descriptions IF above 50% probability*/
            chanceOfRainSnowText.textContent = chanceOfRainSnow.chanceText.replace('No rain on this day.', 'No rain.');
            rainSnowDescription.textContent = chanceOfRainSnow.snowText;
        } else {
            chanceOfRainSnowText.textContent = `${chanceOfRainSnow.chanceText.replace('No rain on this day.', 'No rain.').split(".")[0]}.`;
        }
        
        const windGustText = document.createElement("p");
        windGustText.className = "wind-gust-text";
        const windgust = hoursForecast[i].windgust;
        const windGustDesc = windGustDescription(temp, windspeed, windgust);
        const windgustkmph = windGustDesc.windgustkmph;
        const windgustSummary = windGustDesc.summaryWindDesc;

        windGustText.textContent = `Wind gust: ${windgust} mph / ${windgustkmph.toFixed(1)} kmph`;
        
        const windGustDescText = document.createElement("p");
        windGustDescText.className = "wind-gust-desc";
        windGustDescText.textContent = `${windgustSummary}`;

        hourCard.append(timeText, weatherIconContainer, feelslikeText, feelslikeDescText, chanceOfRainSnowText, rainSnowDescription, windGustText, windGustDescText);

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

showForecast.addEventListener('change', function(event) {
    event.preventDefault();
    forecastsContainer.classList.remove('hidden');
    forecastsContainer.replaceChildren();
    hideForecast.classList.remove('hidden');

    let selectedValue = showForecast.value;

    if (selectedValue !== "") {
        if (selectedValue === "tomorrow") {
            getForecast(1);
        } 
        
        if (selectedValue === "next2days") {
            getForecast(2);
        }

        if (selectedValue === "next5days") {
            getForecast(5);
        }

        if (selectedValue === "next7days") {
            getForecast(7);
        }

        if (selectedValue === "next10days") {
            getForecast(10);
        }

        if (selectedValue === "next12days") {
            getForecast(12);
        }
    }
});

function getForecast(daysToShow) {    
    const city = savedCity.getCity();
    const cachedInputItem = localStorage.getItem(`storage_input_${city}`);

    const { resolvedCachedKey } = JSON.parse(cachedInputItem);
    const cachedWeatherEntry = localStorage.getItem(resolvedCachedKey);
      
    const weatherData = JSON.parse(cachedWeatherEntry).data;
    const futureWeather = weatherData.days.slice(1);
    
    displayForecast(futureWeather.slice(0, daysToShow));
}

function displayForecast(daysToShow) {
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
        const forecastFeelslike = dayToShow.feelslike;
        
        const heatIndexText = displayDailyForecastHeat(forecastHeatIndex, forecastTempMax, forecastWindChill, forecastTempMin, forecastFeelslike);

        const chanceOfRainText = document.createElement("p");
        chanceOfRainText.className = "chance-of-rain";

        const snowText = document.createElement('p');
        snowText.className = "snow-text";
        
        const chanceOfRain = dayToShow.precipprob;
        const rain = dayToShow.precip;
        const precipType = dayToShow.preciptype;
        const snow = dayToShow.snow;

        const chanceOfRainSnow = chanceOfRainSnowDaily(precipType, chanceOfRain, rain, snow);

        if (Number(chanceOfRain) > 50) { /*Show more descriptions IF above 50% probability*/
            chanceOfRainText.textContent = chanceOfRainSnow.chanceText;
            snowText.textContent = chanceOfRainSnow.snowText;
        } else {
            chanceOfRainText.textContent = `${chanceOfRainSnow.chanceText.split(".")[0]}`;
        }

        const windGustText = document.createElement("p");
        windGustText.className = "wind-gust-text";
        const windspeed = dayToShow.windspeed;
        const windgust = dayToShow.windgust;
        const windGustDesc = windGustDescription(forecastTemp, windspeed, windgust);
        const windgustkmph = windGustDesc.windgustkmph;
        const windgustSummary = windGustDesc.summaryWindDesc;

        windGustText.textContent = `Wind gust: ${windgust} mph / ${windgustkmph.toFixed(1)} kmph - ${windgustSummary}`;
        
        dayContainer.append(forecastDateText, weatherIconContainer, tempText, forecastDesc, heatIndexText, chanceOfRainText, snowText, windGustText);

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

function displayDailyForecastHeat(feelslikemax, tempmax, feelslikemin, tempmin, feelslike) {        
    let heatIndexSummary = "";
    const heatIndexText = document.createElement("p");
    heatIndexText.className = "heat-index";
    
    const heatIndexWindChillDesc = heatIndexWindChillDescription(feelslikemax, tempmax, feelslikemin, tempmin, feelslike);
    const heatIndexFullDesc = heatIndexWindChillDesc;
    
    if (heatIndexFullDesc.includes(';')) {
        heatIndexSummary = `${heatIndexFullDesc.split(';')[0]}`;
    } else {
        heatIndexSummary = heatIndexFullDesc;
    }
    
    heatIndexText.textContent = heatIndexSummary;
    
    return heatIndexText;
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

/**now used for next hours forecasts too */
function chanceOfRainSnowDaily(precipType, chanceOfRain, rain, snow) {    
    const kindOfPrecip = precipType || [];
    const rainSummary = completeRainDescription(precipType, chanceOfRain, rain, snow);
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

