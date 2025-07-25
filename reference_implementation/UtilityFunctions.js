function clearSessionStorage() {
    // Clear local storage
    localStorage.clear();
 
    // Append a unique timestamp to the URL query string to bypass cache
    const currentUrl = window.location.href;
    const newUrl = currentUrl.includes("?") ? 
                   currentUrl + "&_=" + new Date().getTime() : 
                   currentUrl + "?_=" + new Date().getTime();
 
    // Redirect to the new URL
    window.location.href = newUrl;
 }
 
 function clearSessionStorageAndReset() {
     clearSessionStorage();
 
     // Reset variables to default values
     // Example:

     // ... and so on for other variables
 
     // Reset UI elements
     // Example for sliders:
     document.getElementById("tailSlider").value = "defaultValue";
     // ... and so on for other sliders
 
     // Redraw or reset the chart
     updateChartData(); // Assuming this function redraws the chart with default values
 }
 
function updateConsole(){
    console.log("global b",b);
    console.log("global d",d);
    console.log("global g",g);
    };