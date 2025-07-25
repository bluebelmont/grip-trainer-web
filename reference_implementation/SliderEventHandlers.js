// SliderEventHandlers.js

// Consolidated slider input handler
function handleSliderInput(sliderId, updateFunction) {
  document.getElementById(sliderId).addEventListener("input", function () {
      updateFunction(this);
  });
}

// Update function for all sliders
function updateSliderValues(sliderElement, dataArray) {
  // Update displayed values for all sliders
  tailValue.innerHTML = tailSlider.value;
  rep4Value.innerHTML = rep4Slider.value;
  rep2Value.innerHTML = rep2Slider.value;
  restValue.innerHTML = restSlider.value;
  repCountValue.innerHTML = repCountSlider.value;



  let rep4 = parseFloat(rep4Slider.value);
  let rep2 = parseFloat(rep2Slider.value);
  
  console.log("dataArray",dataArray);


  // Add code to update the display for the remaining sliders

  // Perform calculations based on which slider was moved
  switch (sliderElement.id) {
      case "rep4Slider":
        rep4 = parseFloat(rep4Slider.value);
        rep2 = parseFloat(rep2Slider.value);
        calculateTailRelatedValue();
        calculateRep4RelatedValue(rep4, b); // Recalculate related values
        calculateRep2RelatedValue(rep2,b,d);
          setSliderLimits("rep2Slider", () => calculateMinForRep2(), () => calculateMaxForRep2());
          rep4 = parseFloat(rep4Slider.value);
        rep2 = parseFloat(rep2Slider.value);
          calculateTailRelatedValue();
          calculateRep4RelatedValue(rep4, b); // Recalculate related values
          calculateRep2RelatedValue(rep2,b,d);
          break;
      case "rep2Slider":
        setSliderLimits("rep4Slider", () => calculateMinForRep4(), () => calculateMaxForRep4());
         
          break;
      case "tailSlider":
        rep4 = parseFloat(rep4Slider.value);
        rep2 = parseFloat(rep2Slider.value);
        calculateTailRelatedValue();
        calculateRep4RelatedValue(rep4, b); // Recalculate related values
        calculateRep2RelatedValue(rep2,b,d);
        setSliderLimits("rep4Slider", () => calculateMinForRep4(), () => calculateMaxForRep4());
        rep4 = parseFloat(rep4Slider.value);
        rep2 = parseFloat(rep2Slider.value);
        calculateTailRelatedValue();
        calculateRep4RelatedValue(rep4, b); // Recalculate related values
        calculateRep2RelatedValue(rep2,b,d);
        setSliderLimits("rep2Slider", () => calculateMinForRep2(), () => calculateMaxForRep2());
        rep4 = parseFloat(rep4Slider.value);
        rep2 = parseFloat(rep2Slider.value);
        calculateTailRelatedValue();
        calculateRep4RelatedValue(rep4, b); // Recalculate related values
        calculateRep2RelatedValue(rep2,b,d);

          break;
      case "restSlider":
          // Perform specific actions for this slider
          break;
      case "repCountSlider":
          // Perform specific actions for this slider
          break;
      
      }

      tailValue.innerHTML = tailSlider.value;
      rep4Value.innerHTML = rep4Slider.value;
      rep2Value.innerHTML = rep2Slider.value;
      restValue.innerHTML = restSlider.value;
      repCountValue.innerHTML = repCountSlider.value;
    
      rep4 = parseFloat(rep4Slider.value);
      rep2 = parseFloat(rep2Slider.value);

  // Common updates after any slider change
  calculateTailRelatedValue();
  calculateRep4RelatedValue(rep4, b); // Recalculate related values
  calculateRep2RelatedValue(rep2,b,d);
  updateConsole();
  updateChartData(); // Update chart data
  saveSliderValueToLocalStorage(sliderElement.id); // Save to localStorage
  calculateAndUpdateWorkoutTime();
 
}

// Assign event handlers to all sliders

handleSliderInput("rep2Slider", function(sliderElement) {
  updateSliderValues(sliderElement, hangFactors);});
handleSliderInput("rep4Slider", function(sliderElement) {
  updateSliderValues(sliderElement, hangFactors);});

handleSliderInput("tailSlider", updateSliderValues); 
handleSliderInput("restSlider", updateSliderValues); 
handleSliderInput("repCountSlider", updateSliderValues);

// Additional function to save slider values to localStorage
function saveSliderValueToLocalStorage(sliderId) {
  const sliderValue = document.getElementById(sliderId).value;
  localStorage.setItem(sliderId + "Value", sliderValue);
  console.log(sliderId + " storage", sliderValue);
}
