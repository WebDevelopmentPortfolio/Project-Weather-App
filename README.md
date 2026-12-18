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
9. User can see night and day distinctions in hourly forecasts according to sunrise and sunset times. This considers the edge case for polar days or nights.
10. The search box is in the header, and the header is in a fixed position so when user scrolls up and down, header is still always up front for user to simply type another search.
11. Local storage/caching for 30 minutes.
12. Installable for laptop or mobile.


Screenshots:

<img src="image.png" height="300">

<img src="image-1.png" height="300">

<img src="image-2.png" height="300">

<img src="image-3.png" height="300">

<img src="image-4.png" height="300">

<p></p>
<a href="https://webdevelopmentportfolio.github.io/Project-Weather-App/">Live demo here.</a>

<p></p>
To install the app in mobile:
<p></p>

On Android:
1. Open the live site above in Chrome, Edge, or Samsung Internet.
2. Either tap the automatic "Add WeatherUp!" / "Install app" banner at the bottom, or tap the three dots (⋮) in the top-right corner → Install and create shortcut → Install.

On iPhone / iPad:
1. Open the live site above in Safari.
2. Tap the Share button (the square with an arrow pointing up at the bottom of the screen).
3. Scroll down and tap Add to Home Screen → tap Add.

To install the app as a desktop app on a Windows laptop:
1. Open the live site above in Chrome.
2. Either click the automatic "Add WeatherUp!" / "Install app" banner at the top, or click the three dots (⋮) in the top-right corner → Cast, save and share → Install WeatherUp! → Next → Install.

On a Mac:
1. Open the live site above in Safari.
2. Click File in the top Mac menu bar → Add to Dock... (or click the Share button in the toolbar → Add to Dock).
3. Confirm the app name and icon, then click Add.
4. If using Chrome, follow the same steps as in installing on Windows.