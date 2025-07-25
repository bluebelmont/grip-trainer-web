// WorkoutMain.js
function loadSliderValues() {
    const sliders = [
        { id: "rep2Slider", storageKey: "powerValue", displayId: "rep2Value" },
        { id: "restSlider", storageKey: "restValue", displayId: "restValue" },
        { id: "rep4Slider", storageKey: "anerobicValue", displayId: "rep4Value" },
        { id: "tailSlider", storageKey: "enduranceValue", displayId: "tailValue" },
        { id: "repCountSlider", storageKey: "repsValue", displayId: "repCountValue" }
    ];

    sliders.forEach(slider => {
        const sliderElement = document.getElementById(slider.id);
        const displayElement = document.getElementById(slider.displayId);
        const value = localStorage.getItem(slider.storageKey);

        if (sliderElement && displayElement && value) {
            sliderElement.value = value;
            displayElement.innerHTML = value;
        }
    });
}


function setupAnimatedText() {
    var element = document.getElementById('animatedText');
    if (!element) return;

    // Function to hide text
    var hideText = function() {
        element.style.opacity = 0;
        document.removeEventListener('touchstart', hideText);
        document.removeEventListener('click', hideText);
    };

    setTimeout(() => element.style.opacity = 1, 1000);
    setTimeout(hideText, 2000);
    document.addEventListener('touchstart', hideText);
    document.addEventListener('click', hideText);
}


window.onload = function() {
    loadScatterDataFromSessionStorage();
    updateChartData(); // Update chart data based on restored slider values
    loadSliderValues(); // Load slider values from localStorage
    setupAnimatedText(); // Setup the animated text functionality

    // Check if the page was reloaded as part of repeating a workout
    if (localStorage.getItem("reloading")) {
        localStorage.removeItem("reloading");
        repeatWorkout(); // Assuming repeatWorkout is defined elsewhere
    }

    calculateAndUpdateWorkoutTime();
}

document.addEventListener("DOMContentLoaded", function() {
    // Setup each slider with corresponding IDs, localStorage keys, and default values
    setupSlider("rep2Slider", "rep2Value", "powerValue", "0.4");
    setupSlider("restSlider", "restValue", "restValue", "20");
    setupSlider("rep4Slider", "rep4Value", "anerobicValue", "0.25");
    setupSlider("tailSlider", "tailValue", "enduranceValue", "0.15");
    setupSlider("repCountSlider", "repCountValue", "repsValue", "12");



        // Initialize the value on page load
        let firstHangTarget = localStorage.getItem('firsthangtarget') || '40';
        document.getElementById('firsthangtarget').value = firstHangTarget;
        document.getElementById('display2').innerText = firstHangTarget;

        // Update local storage and display2 when the firsthangtarget value changes
        document.getElementById('firsthangtarget').addEventListener('change', function() {
            localStorage.setItem('firsthangtarget', this.value);
            document.getElementById('display2').innerText = this.value;
        });

});

document.body.addEventListener('touchstart', function (e) {
    if (e.target === document.body) {
        // Prevent the default behavior of the touchstart event
        e.preventDefault();
    }
}, { passive: false });

document.body.addEventListener('touchmove', function (e) {
    if (e.target === document.body) {
        // Prevent the default behavior of the touchmove event
        e.preventDefault();
    }
}, { passive: false });

document.getElementById('firsthangtarget').addEventListener('input', function() {
    localStorage.setItem('firsthangtarget', this.value);
    document.getElementById('display2').innerText = this.value;
    calculateAndUpdateWorkoutTime(); // Calculate and update workout time when firsthangtarget changes
});
