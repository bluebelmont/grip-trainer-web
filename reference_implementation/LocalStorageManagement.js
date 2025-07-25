
// Retrieve values from local storage or use defaults

a = parseFloat(localStorage.getItem("a")) || a;
b = parseFloat(localStorage.getItem("b")) || b;
c = parseFloat(localStorage.getItem("c")) || c;
d = parseFloat(localStorage.getItem("d")) || d;
f = parseFloat(localStorage.getItem("f")) || f;
g = parseFloat(localStorage.getItem("g")) || g;
scaleFactor = parseFloat(localStorage.getItem("scaleFactor")) || scaleFactor;

function saveScatterDataToSessionStorage() {
    localStorage.setItem("divisor", window.divisor);
    if (scatterData && scatterData.length > 0) {
        try {
            const scatterDataString = JSON.stringify(scatterData);
            localStorage.setItem("scatterData", scatterDataString);
            console.log("Scatter data saved:", scatterData);
        } catch (error) {
            console.error("Error saving scatter data:", error);
        }
    } else {
        console.error("No scatter data to save.");
    }
}

function loadScatterDataFromSessionStorage() {
    window.divisor = parseFloat(localStorage.getItem("divisor")) || window.divisor;
    const scatterDataString = localStorage.getItem("scatterData");
    if (scatterDataString) {
        try {
            scatterData = JSON.parse(scatterDataString);
            console.log("divisorcheck", window.divisor);

            // Transform the data
            scatterData = scatterData.map(point => ({
                x: point.x,
                y: point.y / window.divisor  // Divide the y value by the divisor
            }));

            console.log("Transformed scatter data:", scatterData);
        } catch (error) {
            console.error("Error loading scatter data:", error);
        }
    } else {
        console.error("No scatter data found in local storage.");
    }
}

function setupSlider(sliderId, displayId, localStorageKey, defaultValue) {
    var slider = document.getElementById(sliderId);
    var display = document.getElementById(displayId);
    if (!slider || !display) {
        console.error("Slider or display element not found:", sliderId, displayId);
        return;
    }

    var storedValue = localStorage.getItem(localStorageKey);
    var storedMin = localStorage.getItem(`${sliderId}_min`);
    var storedMax = localStorage.getItem(`${sliderId}_max`);

    console.log("Stored values for", sliderId, { storedValue, storedMin, storedMax });


    slider.value = storedValue || defaultValue;
    display.innerHTML = slider.value;

    if (storedMin !== null) slider.min = storedMin;
    if (storedMax !== null) slider.max = storedMax;

    slider.addEventListener("input", function() {
        display.innerHTML = this.value;
        localStorage.setItem(localStorageKey, this.value);
    });
}





