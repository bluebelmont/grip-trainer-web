// initialization.js

// Set initial values for slider display elements
tailValue.innerHTML = tailSlider.value;
rep4Value.innerHTML = rep4Slider.value;
rep2Value.innerHTML = rep2Slider.value; 
restValue.innerHTML = restSlider.value; 
repCountValue.innerHTML = repCountSlider.value; 

// Initialize global coefficients
var a = 0.2;
var b = 0.01514;
var c = 0.2;
var d = 0.54275;
var f = 0.6;
var g = 2.8590;

// Initialize other global variables
window.divisor = 10;
window.hangFactors = {};
var scaleFactor = 1;
let scatterData = []; // For storing scatter plot data

// Initialize data for the chart
let dataPoints = []
let labels = dataPoints.map(point => point.x);
let data = dataPoints.map(point => point.y);

// Retrieve slider elements and their corresponding display elements
var slideCol4 = document.getElementById("rep2Slider");
var slideColTarget = document.getElementById("firsthangtarget");
var slideCol2 = document.getElementById("restSlider");
var slideCol3 = document.getElementById("repCountSlider");

var y3 = document.getElementById("repCountValue");
var y2 = document.getElementById("restValue");

// Initialize values from sliders
const rep2 = parseFloat(slideCol4.value);
const rep4 = parseFloat(rep4Slider.value);
// You can add similar lines for other sliders if their values are needed initially

// Initialize any additional variables if needed
var tail = null; // Ensure this is used correctly or initialize as needed

// Any additional initialization code...

rep2min = 0;
rep2max = 0;
rep4min = 0;
rep4max = 0;
tailmin = 0.05;
tailmax = 0.2;

let workoutTime = null;
let workoutVolume = null;

