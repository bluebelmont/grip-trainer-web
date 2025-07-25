/**
 * Calculate and return CHART values based on exponential formulas.
 * Each value is computed using a combination of exponential decay functions.
 * @param {number} a - Coefficient for the first exponential term.
 * @param {number} b - Decay factor for the first exponential term.
 * @param {number} c - Coefficient for the second exponential term.
 * @param {number} d - Decay factor for the second exponential term.
 * @param {number} f - Coefficient for the third exponential term.
 * @param {number} g - Decay factor for the third exponential term.
 * @param {number} scaleFactor - Scale factor to adjust the result.
 * @returns {Object[]} An array of objects containing x and y values.
 */

function calculateValues(a, b, c, d, f, g, scaleFactor) {
    var repSlider = document.getElementById("repCountSlider");
    let rep20value = a * Math.exp(-b * 20) + c * Math.exp(-d * 20) + f * Math.exp(-g * 20);
    let reps = parseInt(repSlider.value, 10);
      let values = [];
      for (let x = 0; x <= (reps - 1); x++) {
          let y = a * Math.exp(-b * x) + c * Math.exp(-d * x) + f * Math.exp(-g * x);
          values.push({ x: x, y: y * scaleFactor }); // Multiply y value
      }
      
      localStorage.setItem("a", a.toString());
      localStorage.setItem("b", b.toString());
      localStorage.setItem("c", c.toString());
      localStorage.setItem("d", d.toString());
      localStorage.setItem("f", f.toString());
      localStorage.setItem("g", g.toString());
      localStorage.setItem("scaleFactor", scaleFactor.toString());
      
      console.log("values",values);  
      rep4ValueCalc.innerHTML = values[3].y.toFixed(2);
      rep2ValueCalc.innerHTML = values[1].y.toFixed(2);
      tailValueCalc.innerHTML = rep20value.toFixed(2);
      return values;

   
  }

  /**
 * Updates hang factors based on new data points.
 * Each hang factor is calculated and stored in the global 'hangFactors' object.
 * @param {Object[]} newDataPoints - Array of new data points to update hang factors.
 */

function updateHangFactors(newDataPoints) {

    // Clear the existing hangFactors object
    hangFactors = {};

    // Populate hangFactors with new values
    newDataPoints.forEach((point, index) => {
        hangFactors[`hang${index + 1}factor`] = point.y;
    });

    // Optionally, you can log or return the hangFactors here for debugging or further use
    console.log(hangFactors);
    // return hangFactors; // if needed
   
}

/**
 * Calculates and returns the 'Tail' related value based on the current slider value.
 * The function updates the global variable 'b'.
 * NO COEFFICIENTS ARE USED
 *
 * @returns {number} The calculated 'Tail' related value.
 */

function calculateTailRelatedValue() {
    let tailSlider = document.getElementById("tailSlider");
    let tail = parseFloat(tailSlider.value);
  
    // Calculate the "Tail" related value
    b = -((Math.log(tail/a)) / 19);
  
    return b;
  
  
  }
 
/**

 * The function updates the global variable 'd'. 
 * @param {number} b - The 'b' coefficient (tail) is used in calculation.
 * @param {number} d - The 'g' coefficient (power) is NOT used in calculation.
 */

  function calculateRep4RelatedValue(rep4, tailValue) {
    const x = 3;
  
  d = -((1 / x) * Math.log(1/c * (rep4 - a * Math.exp(-b * x))));
  let d_min = a * Math.exp(-b * x);
  
  let rep4RelatedValue = d;

  
  
  return d;
  
  }
  
 /**
 * Calculates and returns the 'Rep 2' related value.
 * The function updates the global variable 'g'.
 * @param {number} rep2 - The value of 'Rep 2'.
 * @param {number} b - The 'b' coefficient used in calculation.
 * @param {number} d - The 'd' coefficient used in calculation.
 * @returns {number} The calculated 'Rep 2' related value.
 */

  function calculateRep2RelatedValue(rep2,b,d) {
    const x = 1;
    
    // Calculate the "Rep 2" related value
    g = -(1 / x) * Math.log((1 / f)*(rep2 - (a * Math.exp(-b * x)) - (c * Math.exp(-d * x))));
    console.log("calculategfxn",g);
    return g;
  };
  
  



  /**
 * Sets the minimum and maximum values for a given slider based on specified coefficients or values.
 * The limits are set directly on the slider element.
 * @param {string} sliderId - The ID of the slider element.
 * @param {function} calculateMin - Function to calculate the minimum value.
 * @param {function} calculateMax - Function to calculate the maximum value.
 */
function setSliderLimits(sliderId, calculateMin, calculateMax) {
  let slider = document.getElementById(sliderId);
  if (!slider) return;

  let minValue = calculateMin();
  let maxValue = calculateMax();

  slider.min = minValue.toFixed(2);
  slider.max = maxValue.toFixed(2);

   // Store min and max values in localStorage
   localStorage.setItem(`${sliderId}_min`, minValue.toFixed(2));
   localStorage.setItem(`${sliderId}_max`, maxValue.toFixed(2));


  console.log(`${sliderId} limits`, { min: minValue, max: maxValue });
}



// ... and so on for other sliders

/**
* Example custom calculation functions
*/

function calculateMinForRep4() {
  // Replace with actual calculation logic for Rep 4 slider minimum value
  let tailValue = parseFloat(tailSlider.value);
  if(tailValue === 0.5){

    return 0.22;

   } else
{
  const x = 3;
  let b1 = -((Math.log(tailValue/a)) / 19);
  rep4min =  Math.ceil((a * Math.exp(-b1 * x)) * 100) / 100;
  return rep4min;
};

}

function calculateMaxForRep4() {
  // Replace with actual calculation logic for Rep 4 slider maximum value
  // ...
  let calculatec = -Math.log(0.1/c)/19;
  rep4max = Math.floor((c*Math.exp(-calculatec*3) + a)*100)/100;
  return rep4max;
}

function calculateMinForRep2() {
  // Replace with actual calculation logic for Rep 2 slider minimum value
  let tailatrep2 = a*Math.exp(-b*1);
  let middleatrep2 = c*Math.exp(-d*1);
  let tailValue = parseFloat(tailSlider.value);

  if(tailValue > 0.1){
    console.log("rep2minfunction",tailatrep2);
    return Math.ceil((tailatrep2 + middleatrep2)*100)/100+0.01;

   } else
{

  console.log("rep2minfunction",tailatrep2);
  return Math.ceil((tailatrep2 + middleatrep2)*100)/100;

}
}
function calculateMaxForRep2() {
  // Replace with actual calculation logic for Rep 2 slider maximum value
  // ...
  let tailatrep2 = a*Math.exp(-b*1);
  let middleatrep2 = c*Math.exp(-d*1);
  let calculateg = -Math.log(0.3/f)/3;
  rep2max =  tailatrep2 + middleatrep2 + Math.floor((f*Math.exp(-calculateg*1))*100)/100;
  return rep2max;
}


function calculateAndUpdateWorkoutTime() {
  let firstHangTarget = parseFloat(document.getElementById('firsthangtarget').value);
  let restValue = parseFloat(document.getElementById('restValue').innerText);
  let repCountValue = parseFloat(document.getElementById('repCountValue').innerText);

  let sumHangFactors = Object.values(hangFactors).reduce((acc, cur) => acc + cur, 0);
  workoutTime = (sumHangFactors * firstHangTarget) + (restValue * repCountValue);
  workoutVolume = (sumHangFactors * firstHangTarget)/firstHangTarget;

  document.getElementById('workout-time').innerText = (workoutTime/60).toFixed(0); // Assuming you want to show 2 decimal places
  document.getElementById('workout-volume').innerText = workoutVolume.toFixed(1);
}

function updateWorkoutTime () {
  if(workoutTime > 0){
  workoutTime--;
  document.getElementById('workout-time').innerText = (workoutTime/60).toFixed(1);
  document.getElementById('workout-volume').innerText = "";
  document.getElementById('workout-volume2').innerText = "";
  }
  else {document.getElementById('workout-time').innerText = "Good Job! Exceeded Target";
  document.getElementById('workout-volume').innerText = "";
  document.getElementById('workout-volume2').innerText = "";}
}