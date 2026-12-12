### Description

Project: Weather App from <a href="https://www.theodinproject.com/">The Odin Project</a> Full Stack JavaScript course.

Using HTML, CSS (Flexbox for layout) and vanilla JavaScript, and deployed using webpack.

My goal for the app: I try to make this a weather app that's unlike most weather apps in that it does not provide just numbers to the user. I want this app to have laymen descriptions for ordinary folks to understand what the numbers mean. In short, I want this app not for the weatherman but for everyone.

Features:

1. Weather data for all cities around the world. User can search for any city (case-insensitive typing). For a more accurate result, user may type both city and country. User can also search/type using longitude and latitude numbers.
2. API data are sourced from <a href="https://www.visualcrossing.com/weather-api/">Visual Crossing Weather API</a>.
3. Parameters fetched include forecasts for elements not limited to temperature, summary and description of conditions, feels like temperatures, humidity, dew point temperature, rain probability, rainfall measurement, rain cover, wind conditions.
4. User is not overwhelmed with many forecast numbers for different days on page load. So, first, user sees the current day's forecast with all the relevant numbers and descriptions.
5. User also first sees the hourly forecasts for the day starting from time now in the searched location timezone until 11PM of today.
6. If he chooses to, user can then select the number of days forecast (up to 12 days) from a select box.
7. Temperature numbers are shown, but descriptions are based on wind chill and heat index numbers which are based on feelslike numbers. For example, for the heat index, while the numbers are sourced from the API, the category range descriptions are loosely sourced from PAGASA (through google).
8. Same for rain descriptions, wind descriptions, and snow conditions. Numbers are from the API while category range descriptions based on these numbers are searched through google. All these of course can be read in the code.
9. User can see night and day distinctions in hourly forecasts according to sunrise and sunset times. This considers the edge case for polar days or nights, but only for current day because sunrise and sunset are not available for future days.
10. The search box is in the header, and the header is in a fixed position so when user scrolls up and down, header is still always up front for user to simply type another search.  

Screenshots:

<img src="image.png" height="300">

<img src="image-1.png" height="300">

<img src="image-2.png" height="300">

<img src="image-3.png" height="300">

<img src="image-4.png" height="300">

<p></p>
<a href="https://webdevelopmentportfolio.github.io/Project-Weather-App/">Live demo here.</a> 