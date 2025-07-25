function updateChartData() {
    // Calculate new data based on slider values
    // Assuming you have functions to calculate the data points based on sliders' values
    let rep2Value = parseFloat(document.getElementById("rep2Slider").value);
    let rep4Value = parseFloat(document.getElementById("rep4Slider").value);
    let lastRepValue = parseFloat(document.getElementById("tailSlider").value);
    let repsValue = parseInt(document.getElementById("repCountSlider").value, 10);
  
    let newDataPoints = calculateValues(a, b, c, d, f, g, scaleFactor); // Modify 'calculateValues' as needed
    let newLabels = newDataPoints.map(point => point.x);
    let newData = newDataPoints.map(point => point.y);
  
    // Update chart data
    myLineChart.data.labels = newLabels;
    myLineChart.data.datasets[0].data = newData;
    myLineChart.data.datasets[1].data = scatterData;
    myLineChart.update();
    updateHangFactors(newDataPoints);
 
  }
  
  function scaleChartData(yValues, scaleFactor,dataset) {
      let scaledYValues = yValues.map(y => y * scaleFactor);
  
      // Assuming the x values are indices (0, 1, 2, ...) or remain constant
      // Replace the dataset with scaled y values
      myLineChart.data.datasets[0].data = scaledYValues.map((y, index) => ({
          x: index, // or use the original x value if applicable
          y: y
      }));
  
      myLineChart.update();
  
      console.log("Scaled chart data:", myLineChart.data.datasets[0].data);
  }
  
  function reverseScatterScaling() {
      if (scatterData && scatterData.length > 0) {
          scatterData = scatterData.map(point => ({
              x: point.x,
              y: point.y * window.divisor  // Multiply the y value by the divisor
          }));
  
          console.log("Scatter data after reversing scaling:", scatterData);
  
       // Update the chart's dataset
       let scatterDataset = myLineChart.data.datasets.find(dataset => dataset.type === 'scatter');
       if (scatterDataset) {
           scatterDataset.data = scatterData;
           myLineChart.update();
       }
   } else {
       console.error("No scatter data available to reverse scale.");
   }
  }

  function addScatterDataPoints(newDataPoints, scaleFactor) {
    
    let scaledDataPoints = newDataPoints.map(point => ({
        x: point.x,
        y: point.y * scaleFactor // Multiply y value
    }));
    
    scatterData.push(...scaledDataPoints);
    myLineChart.update();
}


function replaceScatterDataPoint(newY, xvalue) {
    // Find the index of the newest entry with the given x value
    let indexToReplace = -1;
    for (let i = scatterData.length - 1; i >= 0; i--) {
        if (scatterData[i].x === xvalue) {
            indexToReplace = i;
            break;
        }
    }

    // If an entry was found, replace its y value
    if (indexToReplace !== -1) {
        scatterData[indexToReplace].y = newY;
        myLineChart.update();
    } else {
        console.log("No entry found for x =", xvalue);
    }
}


var ctx = document.getElementById('myLineChart').getContext('2d');

var myLineChart = new Chart(ctx, {
    type: 'line',
    data: {
        labels: labels,
        datasets: [{
            data: data,
            fill: false,
            borderColor: 'rgb(75, 192, 192)',
            borderWidth: 5, // Increase line thickness
            pointRadius: 0, // Remove data point circles
            tension: 0.1
        },
        {   // New scatter plot dataset
            type: 'scatter', // Specify scatter type for this dataset
            data: scatterData,
            borderColor: 'rgb(255, 99, 132)', // Set a different color for distinction
            borderWidth: 1,
            pointRadius: 5, // Define the radius of scatter points
            showLine: false // Ensure this dataset does not form a line
        }
    
    ]
    },
    options: {
        // Background color for the entire chart area
        background: {
            color: 'black' // Set your desired color
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            // ... other options ...
        },
        scales: {
            y: {
                beginAtZero: true,
                ticks: {
                    font: {
                        size: 14,
                        family: 'Arial', // example font family
                        style: 'normal', // example font style
                        weight: 'bold'
                    }
                }
            },
            x: {
                ticks: {
                    font: {
                        size: 14,
                        family: 'Arial',
                        style: 'normal',
                        weight: 'bold'
                    }
                }
            }
        },
        plugins: {
            
            legend: {
                display: false
            }
        }
        
    }
});

function initializeChart() {
    updateChartData(); // Ensure the initial chart data is set correctly
  }



function clearScatterData (){

    scatterData = [];
    updateChartData();
  

}