
    
  })(this, function (module) {
      'use strict';
    
      function _defineProperty(obj, key, value) {
        if (key in obj) {
          Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
          });
        } else {
          obj[key] = value;
        }
    
        return obj;
      }
    
      var _extends = Object.assign || function (target) {
        for (var i = 1; i < arguments.length; i++) {
          var source = arguments[i];
    
          for (var key in source) {
            if (Object.prototype.hasOwnProperty.call(source, key)) {
              target[key] = source[key];
            }
          }
        }
    
        return target;
      };
    
      function _toConsumableArray(arr) {
        if (Array.isArray(arr)) {
          for (var i = 0, arr2 = Array(arr.length); i < arr.length; i++) {
            arr2[i] = arr[i];
          }
    
          return arr2;
        } else {
          return Array.from(arr);
        }
      }
    
      var DEFAULT_OPTIONS = { order: 2, precision: 2, period: null };
    
      /**
      * Determine the coefficient of determination (r^2) of a fit from the observations
      * and predictions.
      *
      * @param {Array<Array<number>>} data - Pairs of observed x-y values
      * @param {Array<Array<number>>} results - Pairs of observed predicted x-y values
      *
      * @return {number} - The r^2 value, or NaN if one cannot be calculated.
      */
      function determinationCoefficient(data, results) {
        var predictions = [];
        var observations = [];
    
        data.forEach(function (d, i) {
          if (d[1] !== null) {
            observations.push(d);
            predictions.push(results[i]);
          }
        });
    
        var sum = observations.reduce(function (a, observation) {
          return a + observation[1];
        }, 0);
        var mean = sum / observations.length;
    
        var ssyy = observations.reduce(function (a, observation) {
          var difference = observation[1] - mean;
          return a + difference * difference;
        }, 0);
    
        var sse = observations.reduce(function (accum, observation, index) {
          var prediction = predictions[index];
          var residual = observation[1] - prediction[1];
          return accum + residual * residual;
        }, 0);
    
        return 1 - sse / ssyy;
      }
    
      /**
      * Determine the solution of a system of linear equations A * x = b using
      * Gaussian elimination.
      *
      * @param {Array<Array<number>>} input - A 2-d matrix of data in row-major form [ A | b ]
      * @param {number} order - How many degrees to solve for
      *
      * @return {Array<number>} - Vector of normalized solution coefficients matrix (x)
      */
      function gaussianElimination(input, order) {
        var matrix = input;
        var n = input.length - 1;
        var coefficients = [order];
    
        for (var i = 0; i < n; i++) {
          var maxrow = i;
          for (var j = i + 1; j < n; j++) {
            if (Math.abs(matrix[i][j]) > Math.abs(matrix[i][maxrow])) {
              maxrow = j;
            }
          }
    
          for (var k = i; k < n + 1; k++) {
            var tmp = matrix[k][i];
            matrix[k][i] = matrix[k][maxrow];
            matrix[k][maxrow] = tmp;
          }
    
          for (var _j = i + 1; _j < n; _j++) {
            for (var _k = n; _k >= i; _k--) {
              matrix[_k][_j] -= matrix[_k][i] * matrix[i][_j] / matrix[i][i];
            }
          }
        }
    
        for (var _j2 = n - 1; _j2 >= 0; _j2--) {
          var total = 0;
          for (var _k2 = _j2 + 1; _k2 < n; _k2++) {
            total += matrix[_k2][_j2] * coefficients[_k2];
          }
    
          coefficients[_j2] = (matrix[n][_j2] - total) / matrix[_j2][_j2];
        }
    
        return coefficients;
      }
    
      /**
      * Round a number to a precision, specificed in number of decimal places
      *
      * @param {number} number - The number to round
      * @param {number} precision - The number of decimal places to round to:
      *                             > 0 means decimals, < 0 means powers of 10
      *
      *
      * @return {numbr} - The number, rounded
      */
      function round(number, precision) {
        var factor = Math.pow(10, precision);
        return Math.round(number * factor) / factor;
      }
    
      /**
      * The set of all fitting methods
      *
      * @namespace
      */
      var methods = {
        linear: function linear(data, options) {
          var sum = [0, 0, 0, 0, 0];
          var len = 0;
    
          for (var n = 0; n < data.length; n++) {
            if (data[n][1] !== null) {
              len++;
              sum[0] += data[n][0];
              sum[1] += data[n][1];
              sum[2] += data[n][0] * data[n][0];
              sum[3] += data[n][0] * data[n][1];
              sum[4] += data[n][1] * data[n][1];
            }
          }
    
          var run = len * sum[2] - sum[0] * sum[0];
          var rise = len * sum[3] - sum[0] * sum[1];
          var gradient = run === 0 ? 0 : round(rise / run, options.precision);
          var intercept = round(sum[1] / len - gradient * sum[0] / len, options.precision);
    
          var predict = function predict(x) {
            return [round(x, options.precision), round(gradient * x + intercept, options.precision)];
          };
    
          var points = data.map(function (point) {
            return predict(point[0]);
          });
    
          return {
            points: points,
            predict: predict,
            equation: [gradient, intercept],
            r2: round(determinationCoefficient(data, points), options.precision),
            string: intercept === 0 ? 'y = ' + gradient + 'x' : 'y = ' + gradient + 'x + ' + intercept
          };
        },
        exponential: function exponential(data, options) {
          var sum = [0, 0, 0, 0, 0, 0];
    
          for (var n = 0; n < data.length; n++) {
            if (data[n][1] !== null) {
              sum[0] += data[n][0];
              sum[1] += data[n][1];
              sum[2] += data[n][0] * data[n][0] * data[n][1];
              sum[3] += data[n][1] * Math.log(data[n][1]);
              sum[4] += data[n][0] * data[n][1] * Math.log(data[n][1]);
              sum[5] += data[n][0] * data[n][1];
            }
          }
    
          var denominator = sum[1] * sum[2] - sum[5] * sum[5];
          var a = Math.exp((sum[2] * sum[3] - sum[5] * sum[4]) / denominator);
          var b = (sum[1] * sum[4] - sum[5] * sum[3]) / denominator;
          var coeffA = round(a, options.precision);
          var coeffB = round(b, options.precision);
          var predict = function predict(x) {
            return [round(x, options.precision), round(coeffA * Math.exp(coeffB * x), options.precision)];
          };
    
          var points = data.map(function (point) {
            return predict(point[0]);
          });
    
          return {
            points: points,
            predict: predict,
            equation: [coeffA, coeffB],
            string: 'y = ' + coeffA + 'e^(' + coeffB + 'x)',
            r2: round(determinationCoefficient(data, points), options.precision)
          };
        },
        logarithmic: function logarithmic(data, options) {
          var sum = [0, 0, 0, 0];
          var len = data.length;
    
          for (var n = 0; n < len; n++) {
            if (data[n][1] !== null) {
              sum[0] += Math.log(data[n][0]);
              sum[1] += data[n][1] * Math.log(data[n][0]);
              sum[2] += data[n][1];
              sum[3] += Math.pow(Math.log(data[n][0]), 2);
            }
          }
    
          var a = (len * sum[1] - sum[2] * sum[0]) / (len * sum[3] - sum[0] * sum[0]);
          var coeffB = round(a, options.precision);
          var coeffA = round((sum[2] - coeffB * sum[0]) / len, options.precision);
    
          var predict = function predict(x) {
            return [round(x, options.precision), round(round(coeffA + coeffB * Math.log(x), options.precision), options.precision)];
          };
    
          var points = data.map(function (point) {
            return predict(point[0]);
          });
    
          return {
            points: points,
            predict: predict,
            equation: [coeffA, coeffB],
            string: 'y = ' + coeffA + ' + ' + coeffB + ' ln(x)',
            r2: round(determinationCoefficient(data, points), options.precision)
          };
        },
        power: function power(data, options) {
          var sum = [0, 0, 0, 0, 0];
          var len = data.length;
    
          for (var n = 0; n < len; n++) {
            if (data[n][1] !== null) {
              sum[0] += Math.log(data[n][0]);
              sum[1] += Math.log(data[n][1]) * Math.log(data[n][0]);
              sum[2] += Math.log(data[n][1]);
              sum[3] += Math.pow(Math.log(data[n][0]), 2);
            }
          }
    
          var b = (len * sum[1] - sum[0] * sum[2]) / (len * sum[3] - Math.pow(sum[0], 2));
          var a = (sum[2] - b * sum[0]) / len;
          var coeffA = round(Math.exp(a), options.precision);
          var coeffB = round(b, options.precision);
    
          var predict = function predict(x) {
            return [round(x, options.precision), round(round(coeffA * Math.pow(x, coeffB), options.precision), options.precision)];
          };
    
          var points = data.map(function (point) {
            return predict(point[0]);
          });
    
          return {
            points: points,
            predict: predict,
            equation: [coeffA, coeffB],
            string: 'y = ' + coeffA + 'x^' + coeffB,
            r2: round(determinationCoefficient(data, points), options.precision)
          };
        },
        polynomial: function polynomial(data, options) {
          var lhs = [];
          var rhs = [];
          var a = 0;
          var b = 0;
          var len = data.length;
          var k = options.order + 1;
    
          for (var i = 0; i < k; i++) {
            for (var l = 0; l < len; l++) {
              if (data[l][1] !== null) {
                a += Math.pow(data[l][0], i) * data[l][1];
              }
            }
    
            lhs.push(a);
            a = 0;
    
            var c = [];
            for (var j = 0; j < k; j++) {
              for (var _l = 0; _l < len; _l++) {
                if (data[_l][1] !== null) {
                  b += Math.pow(data[_l][0], i + j);
                }
              }
              c.push(b);
              b = 0;
            }
            rhs.push(c);
          }
          rhs.push(lhs);
    
          var coefficients = gaussianElimination(rhs, k).map(function (v) {
            return round(v, options.precision);
          });
    
          var predict = function predict(x) {
            return [round(x, options.precision), round(coefficients.reduce(function (sum, coeff, power) {
              return sum + coeff * Math.pow(x, power);
            }, 0), options.precision)];
          };
    
          var points = data.map(function (point) {
            return predict(point[0]);
          });
    
          var string = 'y = ';
          for (var _i = coefficients.length - 1; _i >= 0; _i--) {
            if (_i > 1) {
              string += coefficients[_i] + 'x^' + _i + ' + ';
            } else if (_i === 1) {
              string += coefficients[_i] + 'x + ';
            } else {
              string += coefficients[_i];
            }
          }
    
          return {
            string: string,
            points: points,
            predict: predict,
            equation: [].concat(_toConsumableArray(coefficients)).reverse(),
            r2: round(determinationCoefficient(data, points), options.precision)
          };
        }
      };
    
      function createWrapper() {
        var reduce = function reduce(accumulator, name) {
          return _extends({
            _round: round
          }, accumulator, _defineProperty({}, name, function (data, supplied) {
            return methods[name](data, _extends({}, DEFAULT_OPTIONS, supplied));
          }));
        };
    
        return Object.keys(methods).reduce(reduce, {});
      }
    
      module.exports = createWrapper();
    });
    
    },{}],6:[function(require,module,exports){
    let regression = require ('regression');
    window.hangFactors = {};
    
    // define vars to hold time values
    let speed = 1000;
    let rest1set = null;
    let targetSeconds = null;
    let targetTotal = null;
    let repcounter = 0;
    let repstotal = null;
    let tailaverage = null;
    let fails = 0;
    let attemptedtail = null;
    let tailRaw = 1;
    let tailValue = null;
    let taildata = [];
    let intervalDuration = 1000; // Interval duration in milliseconds
    let lastIntervalTime = Date.now(); // Tracks the last time the interval function was called
    let leadTime = 50;
    
    let prepare = 20;
    let hang1 = 400;
    let hang2 = Math.round(window.hangFactors.hang2factor);
    let hang3 = Math.round(window.hangFactors.hang3factor);
    let hang4 = Math.round(window.hangFactors.hang4factor);
    let hang5 = Math.round(window.hangFactors.hang5factor);
    let hang6 = Math.round(window.hangFactors.hang6factor);
    let hang7 = Math.round(window.hangFactors.hang7factor);
    let hang8 = Math.round(window.hangFactors.hang8factor);
    let hang9 = Math.round(window.hangFactors.hang9factor);
    let hang10 = Math.round(window.hangFactors.hang10factor);
    let hang11 = Math.round(window.hangFactors.hang11factor);
    let hang12 = Math.round(window.hangFactors.hang12factor);
    let hang13 = Math.round(window.hangFactors.hang13factor);
    let hang14 = Math.round(window.hangFactors.hang14factor);
    let hang15 = Math.round(window.hangFactors.hang15factor);
    let hang16 = Math.round(window.hangFactors.hang16factor);
    let hang17 = Math.round(window.hangFactors.hang17factor);
    let hang18 = Math.round(window.hangFactors.hang18factor);
    let hang19 = Math.round(window.hangFactors.hang19factor);
    let hang20 = Math.round(window.hangFactors.hang20factor);
    
    let rest1 = null;
    let rest2 = null;
    let rest3 = null;
    let rest4 = null;
    let rest5 = null;
    let rest6 = null;
    let rest7 = null;
    let rest8 = null;
    let rest9 = null;
    let rest10 = null;
    let rest11 = null;
    let rest12 = null;
    let rest13 = null;
    let rest14 = null;
    let rest15 = null;
    let rest16 = null;
    let rest17 = null;
    let rest18 = null;
    let rest19 = null;
    
    let currentrep = "prepare";
    let target = prepare;
    let displaySeconds = prepare;
    
    let fulltotal = 0;
    let attemptedtotal = 0;
    let attemptedtotal3to6 = 0;
    let actualtotal = 0;
    let scaleFactor = 1;
    let tailAttempted = null;
    
    //var to hold setinterval function
    
    let interval = null;
    let status ="stopped";
    
    // countup function
    
    window.startStop = function(){
      
      tailAttempted = document.getElementById("tailValue").innerText;
      targetSeconds = document.getElementById("display2").innerText;
      repeattargetSeconds = targetSeconds;
      targetTotal = parseInt(targetSeconds);
      repeattargetTotal = targetTotal;
      repstotal = parseInt(document.getElementById("repCountValue").innerText, 10);
      repeatrepstotal = repstotal;
      rest1set = document.getElementById("restValue").innerText;
      repeatrest1set = rest1set;
    
    
    
    
        if(status === "stopped"){
    
            interval = window.setInterval(() => {
              stopWatch();
              updateWorkoutTime();
              lastIntervalTime = Date.now(); // Update the last time the interval function was called
          }, speed);
    
            document.getElementById("startStophtml").outerHTML = "<button class='w3-padding-xl' id='reset' onclick='next()''>WAIT</button>";
            status = "started";
            if (window.window.hangFactors) {
              console.log(window.hangFactors.hang2factor);
              // You can now use window.window.hangFactors as needed
          }
        }
    else{
    
        window.clearInterval(interval);
        document.getElementById("startStophtml").innerHTML = "Start";
        status = "stopped";
    }
    }
    
    window.repeatWorkout = function(){
    
        repcounter = 0;
        repstotal = parseInt(localStorage.getItem("repstotal"), 10);
        repeatrepstotal = repstotal;  
        rest1set = localStorage.getItem("rest1set");
        repeatrest1set = rest1set;
    
        targetSeconds = localStorage.getItem("targetseconds");
        repeattargetSeconds = targetSeconds;
        targetTotal = parseInt(localStorage.getItem("targettotal"));
        repeattargetTotal = targetTotal;
    
        
        
       
    
        if(status === "stopped"){
    console.log(document.getElementById("startStophtml").outerHTML);
    interval = window.setInterval(() => {
      stopWatch();
      updateWorkoutTime();
      lastIntervalTime = Date.now(); // Update the last time the interval function was called
    }, speed);
            document.getElementById("startStophtml").outerHTML = "<button class='w3-padding-xl' id='reset' onclick='next()''>WAIT</button>";
            status = "started";
        }
    else{
    
        window.clearInterval(interval);
        document.getElementById("startStophtml").innerHTML = "Start";
        status = "stopped";
    }
    
    
    }
    
    function stopWatch(){
    
      if (currentrep === "prepare"){
            displaySeconds--;
            target--;
            document.getElementById("workoutlog").innerHTML = "";
            document.getElementById("reset").innerHTML = "WAIT";
            document.getElementById("settitle").innerHTML = "Prepare";
            if (target === -1){
              console.log(rest1set);
            rest1 = parseInt(rest1set);
            rest2 = rest1;
            rest3 = rest1;
            rest4 = rest1;
            rest5 = rest1;
            rest6 = rest1;
            rest7 = rest1;
            rest8 = rest1;
            rest9 = rest1;
            rest10 = rest1;
            rest11 = rest1;
            rest12 = rest1;
            rest13 = rest1;
            rest14 = rest1;
            rest15 = rest1;
            rest16 = rest1;
            rest17 = rest1;
            rest18 = rest1;
            rest19 = rest1;
            
    console.log(rest10);
                currentrep = "hang1";
                target = hang1;
                document.getElementById("reset").innerHTML = "GO TO FAILURE!";
                document.getElementById("settitle").innerHTML = "Hang 1 - GO TO FAILURE!";
            }
    
        }
    
      if (currentrep === "hang1"){
    
          document.getElementById("targetsecondsdisplay").innerHTML = "<span style='position:absolute; top: 0;' class='w3-xxlarge' id='display2' value='40'></span>"
          displaySeconds++;
    
          if(displaySeconds > 0 && displaySeconds < (targetTotal + 1)){
          targetSeconds--;} else if (displaySeconds > 0 && displaySeconds >= (targetTotal + 1)){
            targetSeconds++;
            document.getElementById("targetsecondsdisplay").innerHTML = "+<span style='position:absolute; top: 0;' class='w3-xxlarge' id='display2' value='40'></span>";
          }
    
          if(displaySeconds === target +1){
            currentrep = "rest1";
            target = rest1 + 1;
            displaySeconds = rest1 + 1;
            document.getElementById("settitle").innerHTML = "Rest 1";
    
            document.getElementById("reset").innerHTML = "WAIT";
            document.getElementById("targetsecondsdisplay").outerHTML = "<span class='w3-hide'></span>";
            
          }
      }
    
      if (currentrep === "rest1"){
    
        if(target === rest1){
          console.log("rest1fxn",target);
        scaleFactor = hang1;
        console.log("Before reversing scaling:", scatterData);
        reverseScatterScaling();
        console.log("After reversing scaling:", scatterData);
        scaleChartData(myLineChart.data.datasets[0].data, scaleFactor);
        let newPoints = [{x: 0, y: hang1}]; // Replace with actual data generation logic
        addScatterDataPoints(newPoints, 1);
        console.log("newpoints",newPoints)}
        
        displaySeconds--;
        target--;
        if(target === -1){
          repcounter++;
    clickcount = 0;
          currentrep = "hang2";
          target = hang2 + 1;
          displaySeconds = hang2 + 1;
          document.getElementById("settitle").innerHTML = "Hang 2 - " + hang2 + " secs";
          document.getElementById("reset").innerHTML = "EARLY FAILURE";
          document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
    
        }
    }
    
      if (currentrep === "hang2" && (repstotal - 1) != repcounter){
        displaySeconds--;
        target--;
        if(target === -1){
        
          currentrep = "rest2";
          target = rest2 + 1;
          displaySeconds = rest2 + 1;
          actualtotal = actualtotal + hang2;
          hang2adj = hang2;
          document.getElementById("settitle").innerHTML = "Rest 2";
          document.getElementById("reset").innerHTML = "WAIT";
          document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
    }
      }
    
    if (currentrep === "rest2"){
    
      if(target === rest2 + 1){
        let newPoints = [{x: 1, y: hang2}]; // Replace with actual data generation logic
        addScatterDataPoints(newPoints, 1);
        console.log("scatterData",scatterData);
        
      }
    
        displaySeconds--;
        target--;
        if(target === -1){
          repcounter++;
    clickcount = 0;
          currentrep = "hang3";
          target = hang3 + 1;
          displaySeconds = hang3 + 1;
          document.getElementById("settitle").innerHTML = "Hang 3 - " + hang3 + " secs";
          document.getElementById("reset").innerHTML = "EARLY FAILURE";
          document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
    
          
        }
    }
    
    if (currentrep === "hang3" && (repstotal - 1) != repcounter){
        displaySeconds--;
        target--;
        if(target === -1){
         
          currentrep = "rest3";
          target = rest3 + 1;
          displaySeconds = rest3 + 1;
          actualtotal = actualtotal + hang3;
          hang3adj = hang3;
          document.getElementById("settitle").innerHTML = "Rest 3";
    
          document.getElementById("reset").innerHTML = "WAIT";
          document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        }
      }
    
    if (currentrep === "rest3"){
     if(target === rest3 + 1){
        let newPoints = [{x: 2, y: hang3}]; // Replace with actual data generation logic
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
        displaySeconds--;
        target--;
        if(target === -1){
          repcounter++;
    clickcount = 0;
          currentrep = "hang4";
          target = hang4 + 1;
          displaySeconds = hang4 + 1;
          document.getElementById("settitle").innerHTML = "Hang 4 - " + hang4 + " secs";
          document.getElementById("reset").innerHTML = "EARLY FAILURE";
          document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
        }
    }
    
    if (currentrep === "hang4" && (repstotal - 1) != repcounter){
        displaySeconds--;
        target--;
        if(target === -1){
          
          currentrep = "rest4";
          target = rest4 + 1;
          displaySeconds = rest4 + 1;
          actualtotal = actualtotal + hang4;
          document.getElementById("settitle").innerHTML = "Rest 4";
    
          document.getElementById("reset").innerHTML = "WAIT";
          document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        }
      }
    
    if (currentrep === "rest4"){
      if(target === rest4 + 1){
        let newPoints = [{x: 3, y: hang4}]; // Replace with actual data generation logic
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
        
      }
        displaySeconds--;
        target--;
        if(target === -1){
          repcounter++;
    clickcount = 0;
          currentrep = "hang5";
          target = hang5 + 1 ;
          displaySeconds = hang5 + 1;
          document.getElementById("settitle").innerHTML = "Hang 5 - " + hang5 + " secs";
          document.getElementById("reset").innerHTML = "EARLY FAILURE";
          document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
        }
    }
    
    if (currentrep === "hang5" && (repstotal - 1) != repcounter){
        displaySeconds--;
        target--;
        if(target === -1){
         
          currentrep = "rest5";
          target = rest5 + 1;
          displaySeconds = rest5 + 1;
          actualtotal = actualtotal + hang5
          document.getElementById("settitle").innerHTML = "Rest 5";
          document.getElementById("reset").innerHTML = "WAIT";
          document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        }
      }
    
    if (currentrep === "rest5"){
      if(target === rest5 + 1){
        let newPoints = [{x: 4, y: hang5}]; // Replace with actual data generation logic
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
        displaySeconds--;
        target--;
        if(target === -1){
    
          repcounter++;
          clickcount = 0;
          currentrep = "hang6";
          target = hang6 + 1;
          displaySeconds = hang6 + 1;
          document.getElementById("settitle").innerHTML = "Hang 6 - " + hang6 + " secs";
          document.getElementById("reset").innerHTML = "EARLY FAILURE";
          document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
        }
    }
    
    if (currentrep === "hang6" && (repstotal - 1) != repcounter){
        displaySeconds--;
        target--;
        if(target === -1){
         
          currentrep = "rest6";
          target = rest6 + 1;
          displaySeconds = rest6 + 1;
          actualtotal = actualtotal + hang6;
          document.getElementById("settitle").innerHTML = "Rest 6";
          document.getElementById("reset").innerHTML = "WAIT";
          document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
       
        }
      }
    
    if (currentrep === "rest6"){
      if(target === rest6 + 1){
        let newPoints = [{x: 5, y: hang6}]; // Replace with actual data generation logic
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
        displaySeconds--;
        target--;
    
        if(target === -1){
    
          repcounter++;
          clickcount = 0;
          currentrep = "hang7";
          target = hang7 + 1;
          displaySeconds = hang7 + 1;
          document.getElementById("settitle").innerHTML = "Hang 7 - " + hang7 + " secs";
          document.getElementById("reset").innerHTML = "EARLY FAILURE";
          document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
        }
    }
    
    if (currentrep === "hang7" && (repstotal - 1) != repcounter){
        displaySeconds--;
        target--;
        if(target === -1){
     
          currentrep = "rest7";
          target = rest7 + 1;
          displaySeconds = rest7 + 1;
          actualtotal = actualtotal + hang7;
          document.getElementById("settitle").innerHTML = "Rest 7";
          document.getElementById("reset").innerHTML = "WAIT";
          document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        }
    }
    
    if (currentrep === "rest7"){
      if(target === rest7 + 1){
        let newPoints = [{x: 6, y: hang7}]; // Replace with actual data generation logic
    
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
        displaySeconds--;
        target--;
        if(target === -1){
          repcounter++;
    clickcount = 0;
          currentrep = "hang8";
          target = hang8 + 1;
          displaySeconds = hang8 + 1;
          document.getElementById("settitle").innerHTML = "Hang 8 - " + hang8 + " secs";
          document.getElementById("reset").innerHTML = "EARLY FAILURE";
          document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
        }
    }
    
    if (currentrep === "hang8" && (repstotal - 1) != repcounter){
        displaySeconds--;
        target--;
        if(target === -1){
         
          currentrep = "rest8";
          target = rest8 + 1;
          displaySeconds = rest8 + 1;
          actualtotal = actualtotal + hang8;
          document.getElementById("settitle").innerHTML = "Rest 8";
          document.getElementById("reset").innerHTML = "WAIT";
          document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        }
    }
    
    if (currentrep === "rest8"){
      if(target === rest8 + 1){
        let newPoints = [{x: 7, y: hang8}]; // Replace with actual data generation logic
    
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
        displaySeconds--;
        target--;
        if(target === -1){
          repcounter++;
    clickcount = 0;
          currentrep = "hang9";
          target = hang9 + 1;
          displaySeconds = hang9 + 1;
          document.getElementById("settitle").innerHTML = "Hang 9 - " + hang9 + " secs";
          document.getElementById("reset").innerHTML = "EARLY FAILURE";
          document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
        }
    }
    
    if (currentrep === "hang9" && (repstotal - 1) != repcounter){
        displaySeconds--;
        target--;
        if(target === -1){
        
          currentrep = "rest9";
          target = rest9 + 1;
          displaySeconds = rest9 + 1;
          actualtotal = actualtotal + hang9;
          document.getElementById("settitle").innerHTML = "Rest 9";
          document.getElementById("reset").innerHTML = "WAIT";
          document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        }
    }
    
    if (currentrep === "rest9"){
      if(target === rest9 + 1){
        let newPoints = [{x: 8, y: hang9}]; // Replace with actual data generation logic
        taildata = [[7,hang8],[8,hang9]];
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
        displaySeconds--;
        target--;
        if(target === -1){
          repcounter++;
    clickcount = 0;
          currentrep = "hang10";
          target = hang10 + 1;
          displaySeconds = hang10 + 1;
          document.getElementById("settitle").innerHTML = "Hang 10 - " + hang10 + " secs";
          document.getElementById("reset").innerHTML = "EARLY FAILURE";
          document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
        }
    }
    
    if (currentrep === "hang10" && (repstotal - 1) != repcounter){
        displaySeconds--;
        target--;
        if(target === -1){
       
          currentrep = "rest10";
          target = rest10 + 1;
          displaySeconds = rest10 + 1;
          actualtotal = actualtotal + hang10;
          document.getElementById("settitle").innerHTML = "Rest 10";
          document.getElementById("reset").innerHTML = "WAIT";
          document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
          
        }
    }
    
    if (currentrep === "rest10"){
      if(target === rest10 + 1){
        let newPoints = [{x: 9, y: hang10}]; // Replace with actual data generation logic
        taildata = [[7,hang8],[8,hang9],[9,hang10]];
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
        displaySeconds--;
        target--;
        if(target === -1){
          repcounter++;
    clickcount = 0;
          currentrep = "hang11";
          target = hang11 + 1;
          displaySeconds = hang11 + 1;
          document.getElementById("settitle").innerHTML = "Hang 11 - " + hang11 + " secs";
          document.getElementById("reset").innerHTML = "EARLY FAILURE";
          document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
        }
    }
    
    if (currentrep === "hang11" && (repstotal - 1) != repcounter){
        displaySeconds--;
        target--;
        if(target === -1){
       
          currentrep = "rest11";
          target = rest11 + 1;
          displaySeconds = rest11 + 1;
          actualtotal = actualtotal + hang11;
          document.getElementById("settitle").innerHTML = "Rest 11";
          document.getElementById("reset").innerHTML = "WAIT";
          document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
          
        }
    }
    
    if (currentrep === "rest11"){
      if(target === rest11 + 1){
        let newPoints = [{x: 10, y: hang11}]; // Replace with actual data generation logic
        taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11]];
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
        displaySeconds--;
        target--;
        if(target === -1){
          repcounter++;
    clickcount = 0;
          currentrep = "hang12";
          target = hang12 + 1;
          displaySeconds = hang12 + 1;
          document.getElementById("settitle").innerHTML = "Hang 12 - " + hang12 + " secs";
          document.getElementById("reset").innerHTML = "EARLY FAILURE";
          document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
        }
    }
    
    if (currentrep === "hang12" && (repstotal - 1) != repcounter){
      displaySeconds--;
      target--;
      if(target === -1){
        
        currentrep = "rest12";
        target = rest12 + 1;
        displaySeconds = rest12 + 1;
        actualtotal = actualtotal + hang12;
        document.getElementById("settitle").innerHTML = "Rest 12";
        document.getElementById("reset").innerHTML = "WAIT";
        document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        
      }
    }
    
    if (currentrep === "rest12"){
      if(target === rest12 + 1){
        let newPoints = [{x: 11, y: hang12}]; // Replace with actual data generation logic
        taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12]];
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest12",newPoints);
      }
      displaySeconds--;
      target--;
    if(target === -1){
          repcounter++;
          clickcount = 0;
        currentrep = "hang13";
        target = hang13 + 1;
        displaySeconds = hang13 + 1;
        document.getElementById("settitle").innerHTML = "Hang 13 - " + hang13 + " secs";
        document.getElementById("reset").innerHTML = "EARLY FAILURE";
        document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
      }
    }
    
    if (currentrep === "hang13" && (repstotal - 1) != repcounter){
      displaySeconds--;
      target--;
      if(target === -1){
        
        currentrep = "rest13";
        target = rest13 + 1;
        displaySeconds = rest13 + 1;
        actualtotal = actualtotal + hang13;
        document.getElementById("settitle").innerHTML = "Rest 13";
        document.getElementById("reset").innerHTML = "WAIT";
        document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        
      }
    }
    
    if (currentrep === "rest13"){
      if(target === rest13 + 1){
        let newPoints = [{x: 12, y: hang13}]; // Replace with actual data generation logic
        taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13]];
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest13",newPoints);
      }
      displaySeconds--;
      target--;
    if(target === -1){
          repcounter++;
          clickcount = 0;
        currentrep = "hang14";
        target = hang14 + 1;
        displaySeconds = hang14 + 1;
        document.getElementById("settitle").innerHTML = "Hang 14 - " + hang14 + " secs";
        document.getElementById("reset").innerHTML = "EARLY FAILURE";
        document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
      }
    }
    
    if (currentrep === "hang14" && (repstotal - 1) != repcounter){
      displaySeconds--;
      target--;
      if(target === -1){
        
        currentrep = "rest14";
        target = rest11 + 1;
        displaySeconds = rest11 + 1;
        actualtotal = actualtotal + hang14;
        document.getElementById("settitle").innerHTML = "Rest 14";
        document.getElementById("reset").innerHTML = "WAIT";
        document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        
      }
    }
    
    if (currentrep === "rest14"){
      if(target === rest14 + 1){
        let newPoints = [{x: 13, y: hang14}]; // Replace with actual data generation logic
        taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13],[13,hang14]];
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
      displaySeconds--;
      target--;
    if(target === -1){
          repcounter++;
          clickcount = 0;
        currentrep = "hang15";
        target = hang15 + 1;
        displaySeconds = hang15 + 1;
        document.getElementById("settitle").innerHTML = "Hang 15 - " + hang15 + " secs";
        document.getElementById("reset").innerHTML = "EARLY FAILURE";
        document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
      }
    }
    
    if (currentrep === "hang15" && (repstotal - 1) != repcounter){
      displaySeconds--;
      target--;
      if(target === -1){
      
        currentrep = "rest15";
        target = rest11 + 1;
        displaySeconds = rest11 + 1;
        actualtotal = actualtotal + hang15;
        document.getElementById("settitle").innerHTML = "Rest 15";
        document.getElementById("reset").innerHTML = "WAIT";
        document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        
      }
    }
    
    if (currentrep === "rest15"){
      if(target === rest15 + 1){
        let newPoints = [{x: 14, y: hang15}]; // Replace with actual data generation logic
        taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13],[13,hang14],[14,hang15]];
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
      displaySeconds--;
      target--;
    if(target === -1){
          repcounter++;
          clickcount = 0;
        currentrep = "hang16";
        target = hang16 + 1;
        displaySeconds = hang16 + 1;
        document.getElementById("settitle").innerHTML = "Hang 16 - " + hang16 + " secs";
        document.getElementById("reset").innerHTML = "EARLY FAILURE";
        document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
      }
    }
    
    if (currentrep === "hang16" && (repstotal - 1) != repcounter){
      displaySeconds--;
      target--;
      if(target === -1){
       
        currentrep = "rest16";
        target = rest11 + 1;
        displaySeconds = rest11 + 1;
        actualtotal = actualtotal + hang16;
        document.getElementById("settitle").innerHTML = "Rest 16";
        document.getElementById("reset").innerHTML = "WAIT";
        document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        
      }
    }
    
    if (currentrep === "rest16"){
      if(target === rest16 + 1){
        let newPoints = [{x: 15, y: hang16}]; // Replace with actual data generation logic
        taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13],[13,hang14],[14,hang15],[15,hang16]];
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
      displaySeconds--;
      target--;
    if(target === -1){
          repcounter++;
          clickcount = 0;
        currentrep = "hang17";
        target = hang17 + 1;
        displaySeconds = hang17 + 1;
        document.getElementById("settitle").innerHTML = "Hang 17 - " + hang17 + " secs";
        document.getElementById("reset").innerHTML = "EARLY FAILURE";
        document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
      }
    }
    
    if (currentrep === "hang17" && (repstotal - 1) != repcounter){
      displaySeconds--;
      target--;
      if(target === -1){
       
        currentrep = "rest17";
        target = rest11 + 1;
        displaySeconds = rest11 + 1;
        actualtotal = actualtotal + hang17;
        document.getElementById("settitle").innerHTML = "Rest 17";
        document.getElementById("reset").innerHTML = "WAIT";
        document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        
      }
    }
    
    if (currentrep === "rest17"){
      if(target === rest17 + 1){
        let newPoints = [{x: 16, y: hang17}]; // Replace with actual data generation logic
        taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13],[13,hang14],[14,hang15],[15,hang16],[16,hang17]];
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
      displaySeconds--;
      target--;
    if(target === -1){
          repcounter++;
          clickcount = 0;
        currentrep = "hang18";
        target = hang18 + 1;
        displaySeconds = hang18 + 1;
        document.getElementById("settitle").innerHTML = "Hang 18 - " + hang18 + " secs";
        document.getElementById("reset").innerHTML = "EARLY FAILURE";
        document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
      }
    }
    
    if (currentrep === "hang18" && (repstotal - 1) != repcounter){
      displaySeconds--;
      target--;
      if(target === -1){
        currentrep = "rest18";
        target = rest11 + 1;
        displaySeconds = rest11 + 1;
        actualtotal = actualtotal + hang18;
        document.getElementById("settitle").innerHTML = "Rest 18";
        document.getElementById("reset").innerHTML = "WAIT";
        document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        
      }
    }
    
    if (currentrep === "rest18"){
      if(target === rest18 + 1){
        let newPoints = [{x: 17, y: hang18}]; // Replace with actual data generation logic
        taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13],[13,hang14],[14,hang15],[15,hang16],[16,hang17],[17,hang18]];
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
      displaySeconds--;
      target--;
    if(target === -1){
          repcounter++;
          clickcount = 0;
        currentrep = "hang19";
        target = hang19 + 1;
        displaySeconds = hang19 + 1;
        document.getElementById("settitle").innerHTML = "Hang 19 - " + hang19 + " secs";
        document.getElementById("reset").innerHTML = "EARLY FAILURE";
        document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
      }
    }
    
    if (currentrep === "hang19" && (repstotal - 1) != repcounter){
      displaySeconds--;
      target--;
      if(target === -1){
        currentrep = "rest19";
        target = rest11 + 1;
        displaySeconds = rest11 + 1;
        actualtotal = actualtotal + hang19;
        document.getElementById("settitle").innerHTML = "Rest 19";
        document.getElementById("reset").innerHTML = "WAIT";
        document.getElementById("addsecond1").innerHTML ="<button class='button' onclick='addsecond()'>- 1 sec</button>&nbsp&nbsp&nbsp&nbsp";
    document.getElementById("addsecond2").innerHTML ="<button class='button' onclick='delayedOnInput(event)'>+ 1 sec</button>";
        
      }
    }
    
    if (currentrep === "rest19"){
      if(target === rest19 + 1){
        let newPoints = [{x: 18, y: hang19}]; // Replace with actual data generation logic
        taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13],[13,hang14],[14,hang15],[15,hang16],[16,hang17],[17,hang18],[18,hang19]];
        addScatterDataPoints(newPoints, 1);
        console.log("newpointstest",myLineChart.data.datasets[0].data);
      }
      displaySeconds--;
      target--;
    if(target === -1){
          repcounter++;
          clickcount = 0;
        currentrep = "hang20";
        target = hang20 + 1;
        displaySeconds = hang20 + 1;
        document.getElementById("settitle").innerHTML = "Hang 20 - " + hang20 + " secs";
        document.getElementById("reset").innerHTML = "EARLY FAILURE";
        document.getElementById("addsecond1").innerHTML =""
    document.getElementById("addsecond2").innerHTML =""
      }
    }
    
       if ((repstotal - 1) === repcounter){
       
        console.log(repstotal);
        currentrep = "hang20";
        displaySeconds--;
        target--;
        if(target === -1){
          if (repstotal === 3 ){let newPoints = [{x: 2, y: hang3}]; addScatterDataPoints(newPoints, 1); 
          hang4 = 0; hang5 = 0; hang6 = 0; hang7 = 0;hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 4 ){let newPoints = [{x: 3, y: hang4}]; addScatterDataPoints(newPoints, 1); hang5 = 0; hang6 = 0; hang7 = 0;hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 5 ){let newPoints = [{x: 4, y: hang5}]; addScatterDataPoints(newPoints, 1); hang6 = 0; hang7 = 0; hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 6 ){let newPoints = [{x: 5, y: hang6}]; addScatterDataPoints(newPoints, 1); hang7 = 0;hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 7 ){let newPoints = [{x: 6, y: hang7}]; addScatterDataPoints(newPoints, 1); hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 8 ){let newPoints = [{x: 7, y: hang8}]; addScatterDataPoints(newPoints, 1); hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 9 ){let newPoints = [{x: 8, y: hang9}]; addScatterDataPoints(newPoints, 1); hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 10 ){let newPoints = [{x: 9, y: hang10}]; addScatterDataPoints(newPoints, 1);  hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 11 ){let newPoints = [{x: 10, y: hang11}]; addScatterDataPoints(newPoints, 1); hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 12 ){let newPoints = [{x: 11, y: hang12}]; addScatterDataPoints(newPoints, 1); hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 13 ){let newPoints = [{x: 12, y: hang13}]; addScatterDataPoints(newPoints, 1); hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 14 ){let newPoints = [{x: 13, y: hang14}]; addScatterDataPoints(newPoints, 1); hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 15 ){let newPoints = [{x: 14, y: hang15}]; addScatterDataPoints(newPoints, 1); hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 16 ){let newPoints = [{x: 15, y: hang16}]; addScatterDataPoints(newPoints, 1); hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 17 ){let newPoints = [{x: 16, y: hang17}]; addScatterDataPoints(newPoints, 1); hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 18 ){let newPoints = [{x: 17, y: hang18}]; addScatterDataPoints(newPoints, 1); hang19 = 0; hang20 = 0;};
          if (repstotal === 19 ){let newPoints = [{x: 18, y: hang19}]; addScatterDataPoints(newPoints, 1); hang20 = 0;};
          if (repstotal === 20 ){let newPoints = [{x: 19, y: hang20}]; addScatterDataPoints(newPoints, 1);};
    
          const tailregression = regression.exponential(taildata);
          const predictedValue = tailregression.predict(repstotal+((20-repstotal)/1.75));
          const adjustedValue = predictedValue[1]/hang1;
          console.log("predictedValue",adjustedValue);
          tailaverage = tail;
          window.divisor = hang1;
          saveScatterDataToSessionStorage();
          window.clearInterval(interval);
          actualtotal = hang1 + hang2 + hang3 + hang4 + hang5 + hang6 + hang7 + hang8  + hang9 + hang10 + hang11 + hang12 + hang13 + hang14 + hang15 + hang16 + hang17 + hang18 + hang19 + hang20;
          document.getElementById("display").outerHTML = "<h4><div id='display'></div></h4>";
          displaySeconds = Math.floor(actualtotal/attemptedtotal*100) + "% Success";
          document.getElementById("repeatbuttons").outerHTML = "<div class='buttons w3-btn w3-margin-top w3-center' id='repeatbuttons'><button id='reload' onclick='reload()'>Adjust Workout</button> <button id='repeat' onclick='repeat()''>Repeat Workout</button></div>";
          document.getElementById("startstopbutton").outerHTML = "";
          document.getElementById("settitle").innerHTML = "Finished";
     
          document.getElementById("copybutton").innerHTML = "<button id='btn-copy-table'>Copy Stats</button>"
          document.getElementById("detailedstats").innerHTML =         
          '<h4><span>Workout Stats</span></h4>' +
          '<table style=\'width:100%\' class=\'w3-center w3-padding-small\'>' +
              '<tr style=\'font-size: smaller;\'>' +
                  '<th>Date</th>' +
                  '<th>Reps</th>' +
                  '<th>Rest</th>' +
                  '<th>Power</th>' +
                  '<th>Anerobic</th>' +
                  '<th>Endurance</th>' +
                  '<th>Max</th>' +
                  '<th>Success<sup>P</sup></th>' +
                  '<th>Success<sup>A</sup></th>' +
                  '<th>Success Endurance</th>' +
                  '<th>Fails</th>' +
                  '<th>Volume</th>' +
                  '<th>Wt</th>' +
              '</tr>' +
              '<tr>' +
                  '<td id=\'tabledate\'></td>' +
                  '<td id=\'tablerepstotal\'></td>' +
                  '<td id=\'tablerest\'></td>' +
                  '<td id=\'tablerep2dif\'></td>' +
                  '<td id=\'tabledif\'></td>' +
                  '<td id=\'tabletail\'></td>' +
                  '<td id=\'tablemax\'></td>' +
                  '<td id=\'tablerep2success\'></td>' +
                  '<td id=\'tablesuccess\'></td>' +
                  '<td id=\'tablesuccessendurance\'></td>' + // Ensure these IDs match your data
                  '<td id=\'tablefails\'></td>' +
                  '<td id=\'tablevolume\'></td>' + // Ensure these IDs match your data
                  '<td id=\'tablewt\'></td>' + // Ensure these IDs match your data
              '</tr>' +
          '</table>';
    
          const btnCopyTable = document.querySelector('#btn-copy-table');
    
    const elTable = document.getElementById('table-to-copied');
    
    
    const copyEl = (elToBeCopied) => {
      let range, sel;
      
      // Ensure that range and selection are supported by the browsers
      if (document.createRange && window.getSelection) {
        
        range = document.createRange();
        sel = window.getSelection();
        // unselect any element in the page
        sel.removeAllRanges();
    
        try {
          range.selectNodeContents(elToBeCopied);
          sel.addRange(range);
        } catch (e) {
          range.selectNode(elToBeCopied);
          sel.addRange(range);
        }
    
        document.execCommand('copy');
      }
    
      sel.removeAllRanges();
    
      console.log('Element Copied! Paste it in a file')
    };
    
    
    btnCopyTable.addEventListener('click', () => copyEl(elTable));
    
    
    let result;
    if (hang7 === 0) {
      result = 100;
    } else {
      result = (Math.floor(((hang7 + hang8 + hang9 + hang10 + hang11 + hang12 + hang13 + hang14 + hang15 + hang16 + hang17 + hang18 + hang19 + hang20)/attemptedtail) * 100)).toFixed(0);
    
    }
    document.getElementById("tablesuccessendurance").innerHTML = result;
    
    
            document.getElementById("tablesuccess").innerHTML = Math.floor((hang3 + hang4 + hang5 + hang6)/attemptedtotal3to6*100);
            document.getElementById("tablerepstotal").innerHTML = repstotal;
       
            document.getElementById("tablemax").innerHTML = hang1;
    
        
            if (repstotal < 20 && repstotal <10) {
              tailValue = tailAttempted;
          } else {
          if(repstotal < 20 && (result < 95 || result > 105)){tailValue = adjustedValue.toFixed(2);
          }
          else{
            if(repstotal < 20){tailValue = tailAttempted;
            }
            else{
              tailValue = (hang20/hang1).toFixed(2);
            }
          }
          }
    
    document.getElementById("tabletail").innerHTML = tailValue;
    
            document.getElementById("tabledif").innerHTML = Math.floor(hang4/hang1*100)/100;
            document.getElementById("tablerep2dif").innerHTML = (hang2/hang1).toFixed(2);
            document.getElementById("tablerep2success").innerHTML = Math.floor(hang2/hang2attempted*100);
            document.getElementById("tablefails").innerHTML = fails;
            document.getElementById("tablerest").innerHTML = rest1;
            document.getElementById("tablevolume").innerHTML = Math.floor(actualtotal/hang1*100)/100;
    
    
            let result2;
            if (hang7 === 0) {
              result2 = 100;
            } else {
              result2 = (Math.floor(((hang7 + hang8 + hang9 + hang10 + hang11 + hang12 + hang13 + hang14 + hang15 + hang16 + hang17 + hang18 + hang19 + hang20)/attemptedtail) * 100)).toFixed(0);
             
            }
            document.getElementById("tablesuccessendurance2").innerHTML = result2;
            
            
                    document.getElementById("tablesuccess2").innerHTML = Math.floor((hang3 + hang4 + hang5 + hang6)/attemptedtotal3to6*100);
                    document.getElementById("tablerepstotal2").innerHTML = repstotal;
               
                    document.getElementById("tablemax2").innerHTML = hang1;
            
                
            
                    if (repstotal < 20 && repstotal <10) {
                      tailValue = tailAttempted;
                  } else {
                  if(repstotal < 20 && (result < 95 || result > 105)){tailValue = adjustedValue.toFixed(2);
                  }
                  else{
                    if(repstotal < 20){tailValue = tailAttempted;
                    }
                    else{
                      tailValue = (hang20/hang1).toFixed(2);
                    }
                  }
                  }
            
            document.getElementById("tabletail2").innerHTML = tailValue;
            
                    document.getElementById("tabledif2").innerHTML = Math.floor(hang4/hang1*100)/100;
                    document.getElementById("tablerep2dif2").innerHTML = (hang2/hang1).toFixed(2);
                    document.getElementById("tablerep2success2").innerHTML = Math.floor(hang2/hang2attempted*100);
                    document.getElementById("tablefails2").innerHTML = fails;
                    document.getElementById("tablerest2").innerHTML = rest1;
                    document.getElementById("tablevolume2").innerHTML = Math.floor(actualtotal/hang1*100)/100;
            
            
            let today = new Date();
    let dd = today.getDate();
    
    let mm = today.getMonth()+1; 
    const yyyy = today.getFullYear();
    if(dd<10) 
    {
        dd=`0${dd}`;
    } 
    
    if(mm<10) 
    {
        mm=`0${mm}`;
    } 
    today = `${mm}/${dd}/${yyyy}`;
            document.getElementById("tabledate").innerHTML = today;
            document.getElementById("tabledate2").innerHTML = today;
    
    
            
    
        }
       
    
    }
    
    
     
    
        //logic to determin when to switch to next hang
    
    //display updated timevalues to user
    
    document.getElementById("display2").innerHTML = targetSeconds;
    document.getElementById("display").innerHTML = displaySeconds;
    
    }
    
    
    let clickcount = 0;
    
    
    
    
    
    
    // Interval function
    
    
    window.delayedOnInput = function(event) {
    
      let currentTime = Date.now();
      let timeSinceLastInterval = currentTime - lastIntervalTime;
      let delay = intervalDuration - timeSinceLastInterval - leadTime;;
    
      if (delay < 0) {
          delay = 0; // If the delay is negative, set it to 0 to run immediately
      }
    
      setTimeout(() => {
          
    
    
          if (currentrep === "rest2") {
            console.log("displaySecondspre",displaySeconds);
            displaySeconds++;
            target++;
            console.log("displaySecondspost",displaySeconds);
            actualtotal++;
        
            hang2 = hang2 + 1;
            let newPoints = hang2; 
            replaceScatterDataPoint(newPoints,1);
        
    
          }
        
          if (currentrep === "rest3") {
        
            displaySeconds++;
            target++;
        
            actualtotal++;
        
            
            hang3 = hang3 + 1;
          
            let newPoints = hang3;
            replaceScatterDataPoint(newPoints, 2);
          
            hang4 = hang4 + 1;
            hang5 = hang5 + 1;
            hang6 = hang6 + 1;
            hang7 = hang7 + 1;
            hang8 = hang8 + 1;
            hang9 = hang9 + 1;
            hang10 = hang10 + 1;
            hang11 = hang11 + 1;
            hang12 = hang12 + 1;
            hang13 = hang13 + 1;
            hang14 = hang14 + 1;
            hang15 = hang15 + 1;
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          if (currentrep === "rest4") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang4 = hang4 + 1;
          
            let newPoints = hang4;
            replaceScatterDataPoint(newPoints, 3);
          
            hang5 = hang5 + 1;
            hang6 = hang6 + 1;
            hang7 = hang7 + 1;
            hang8 = hang8 + 1;
            hang9 = hang9 + 1;
            hang10 = hang10 + 1;
            hang11 = hang11 + 1;
            hang12 = hang12 + 1;
            hang13 = hang13 + 1;
            hang14 = hang14 + 1;
            hang15 = hang15 + 1;
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest5") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang5 = hang5 + 1;
          
            let newPoints = hang5;
            replaceScatterDataPoint(newPoints, 4);
          
            hang6 = hang6 + 1;
            hang7 = hang7 + 1;
            hang8 = hang8 + 1;
            hang9 = hang9 + 1;
            hang10 = hang10 + 1;
            hang11 = hang11 + 1;
            hang12 = hang12 + 1;
            hang13 = hang13 + 1;
            hang14 = hang14 + 1;
            hang15 = hang15 + 1;
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
        
          if (currentrep === "rest6") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang6 = hang6 + 1;
          
            let newPoints = hang6;
            replaceScatterDataPoint(newPoints, 5);
          
            hang7 = hang7 + 1;
            hang8 = hang8 + 1;
            hang9 = hang9 + 1;
            hang10 = hang10 + 1;
            hang11 = hang11 + 1;
            hang12 = hang12 + 1;
            hang13 = hang13 + 1;
            hang14 = hang14 + 1;
            hang15 = hang15 + 1;
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest7") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang7 = hang7 + 1;
          
            let newPoints = hang7;
            replaceScatterDataPoint(newPoints, 6);
          
            hang8 = hang8 + 1;
            hang9 = hang9 + 1;
            hang10 = hang10 + 1;
            hang11 = hang11 + 1;
            hang12 = hang12 + 1;
            hang13 = hang13 + 1;
            hang14 = hang14 + 1;
            hang15 = hang15 + 1;
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest8") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang8 = hang8 + 1;
          
            let newPoints = hang8;
            replaceScatterDataPoint(newPoints, 7);
          
            hang9 = hang9 + 1;
            hang10 = hang10 + 1;
            hang11 = hang11 + 1;
            hang12 = hang12 + 1;
            hang13 = hang13 + 1;
            hang14 = hang14 + 1;
            hang15 = hang15 + 1;
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest9") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang9 = hang9 + 1;
          
            let newPoints = hang9;
            replaceScatterDataPoint(newPoints, 8);
          
            hang10 = hang10 + 1;
            hang11 = hang11 + 1;
            hang12 = hang12 + 1;
            hang13 = hang13 + 1;
            hang14 = hang14 + 1;
            hang15 = hang15 + 1;
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest10") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang10 = hang10 + 1;
          
            let newPoints = hang10;
            replaceScatterDataPoint(newPoints, 9);
          
            hang11 = hang11 + 1;
            hang12 = hang12 + 1;
            hang13 = hang13 + 1;
            hang14 = hang14 + 1;
            hang15 = hang15 + 1;
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest11") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang11 = hang11 + 1;
          
            let newPoints = hang11;
            replaceScatterDataPoint(newPoints, 10);
          
            hang12 = hang12 + 1;
            hang13 = hang13 + 1;
            hang14 = hang14 + 1;
            hang15 = hang15 + 1;
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest12") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang12 = hang12 + 1;
          
            let newPoints = hang12;
            replaceScatterDataPoint(newPoints, 11);
          
            hang13 = hang13 + 1;
            hang14 = hang14 + 1;
            hang15 = hang15 + 1;
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest13") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang13 = hang13 + 1;
          
            let newPoints = hang13;
            replaceScatterDataPoint(newPoints, 12);
          
            hang14 = hang14 + 1;
            hang15 = hang15 + 1;
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest14") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang14 = hang14 + 1;
          
            let newPoints = hang14;
            replaceScatterDataPoint(newPoints, 13);
          
            hang15 = hang15 + 1;
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest15") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang15 = hang15 + 1;
          
            let newPoints = hang15;
            replaceScatterDataPoint(newPoints, 14);
          
            hang16 = hang16 + 1;
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest16") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang16 = hang16 + 1;
          
            let newPoints = hang16;
            replaceScatterDataPoint(newPoints, 15);
          
            hang17 = hang17 + 1;
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest17") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang17 = hang17 + 1;
          
            let newPoints = hang17;
            replaceScatterDataPoint(newPoints, 16);
          
            hang18 = hang18 + 1;
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest18") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang18 = hang18 + 1;
          
            let newPoints = hang18;
            replaceScatterDataPoint(newPoints, 17);
          
            hang19 = hang19 + 1;
            hang20 = hang20 + 1;
          }
          
          // ... Continue the pattern ...
          
          if (currentrep === "rest19") {
        
            actualtotal++;
            displaySeconds++;
            target++;
            hang19 = hang19 + 1;
          
            let newPoints = hang19;
            replaceScatterDataPoint(newPoints, 18);
          
            hang20 = hang20 + 1;
          }
    
            // Your oninput handling code goes here
            // For example: console.log(event.target.value);
        }, delay);
    }
    
    
    
    
    window.removesecond = function(){
    
    
      if (currentrep === "rest2") {
        console.log("displaySecondspre",displaySeconds);
        displaySeconds++;
        target++;
        console.log("displaySecondspost",displaySeconds);
    
    
        hang2 = hang2 + 1;
        let newPoints = hang2; 
        replaceScatterDataPoint(newPoints,1);
    
    
      }
    
      if (currentrep === "rest3") {
    
        displaySeconds++;
        target++;
    
    
    
        
        hang3 = hang3 + 1;
      
        let newPoints = hang3;
        replaceScatterDataPoint(newPoints, 2);
      
        hang4 = hang4 + 1;
        hang5 = hang5 + 1;
        hang6 = hang6 + 1;
        hang7 = hang7 + 1;
        hang8 = hang8 + 1;
        hang9 = hang9 + 1;
        hang10 = hang10 + 1;
        hang11 = hang11 + 1;
        hang12 = hang12 + 1;
        hang13 = hang13 + 1;
        hang14 = hang14 + 1;
        hang15 = hang15 + 1;
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      if (currentrep === "rest4") {
    
    
        displaySeconds++;
        target++;
        hang4 = hang4 + 1;
      
        let newPoints = hang4;
        replaceScatterDataPoint(newPoints, 3);
      
        hang5 = hang5 + 1;
        hang6 = hang6 + 1;
        hang7 = hang7 + 1;
        hang8 = hang8 + 1;
        hang9 = hang9 + 1;
        hang10 = hang10 + 1;
        hang11 = hang11 + 1;
        hang12 = hang12 + 1;
        hang13 = hang13 + 1;
        hang14 = hang14 + 1;
        hang15 = hang15 + 1;
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest5") {
    
    
        displaySeconds++;
        target++;
        hang5 = hang5 + 1;
      
        let newPoints = hang5;
        replaceScatterDataPoint(newPoints, 4);
      
        hang6 = hang6 + 1;
        hang7 = hang7 + 1;
        hang8 = hang8 + 1;
        hang9 = hang9 + 1;
        hang10 = hang10 + 1;
        hang11 = hang11 + 1;
        hang12 = hang12 + 1;
        hang13 = hang13 + 1;
        hang14 = hang14 + 1;
        hang15 = hang15 + 1;
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
    
      if (currentrep === "rest6") {
    
        displaySeconds++;
        target++;
        hang6 = hang6 + 1;
      
        let newPoints = hang6;
        replaceScatterDataPoint(newPoints, 5);
      
        hang7 = hang7 + 1;
        hang8 = hang8 + 1;
        hang9 = hang9 + 1;
        hang10 = hang10 + 1;
        hang11 = hang11 + 1;
        hang12 = hang12 + 1;
        hang13 = hang13 + 1;
        hang14 = hang14 + 1;
        hang15 = hang15 + 1;
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest7") {
    
    
        displaySeconds++;
        target++;
        hang7 = hang7 + 1;
      
        let newPoints = hang7;
        replaceScatterDataPoint(newPoints, 6);
      
        hang8 = hang8 + 1;
        hang9 = hang9 + 1;
        hang10 = hang10 + 1;
        hang11 = hang11 + 1;
        hang12 = hang12 + 1;
        hang13 = hang13 + 1;
        hang14 = hang14 + 1;
        hang15 = hang15 + 1;
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest8") {
    
       
        displaySeconds++;
        target++;
        hang8 = hang8 + 1;
      
        let newPoints = hang8;
        replaceScatterDataPoint(newPoints, 7);
      
        hang9 = hang9 + 1;
        hang10 = hang10 + 1;
        hang11 = hang11 + 1;
        hang12 = hang12 + 1;
        hang13 = hang13 + 1;
        hang14 = hang14 + 1;
        hang15 = hang15 + 1;
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest9") {
    
        displaySeconds++;
        target++;
        hang9 = hang9 + 1;
      
        let newPoints = hang9;
        replaceScatterDataPoint(newPoints, 8);
      
        hang10 = hang10 + 1;
        hang11 = hang11 + 1;
        hang12 = hang12 + 1;
        hang13 = hang13 + 1;
        hang14 = hang14 + 1;
        hang15 = hang15 + 1;
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest10") {
    
        displaySeconds++;
        target++;
        hang10 = hang10 + 1;
      
        let newPoints = hang10;
        replaceScatterDataPoint(newPoints, 9);
      
        hang11 = hang11 + 1;
        hang12 = hang12 + 1;
        hang13 = hang13 + 1;
        hang14 = hang14 + 1;
        hang15 = hang15 + 1;
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest11") {
    
     
        displaySeconds++;
        target++;
        hang11 = hang11 + 1;
      
        let newPoints = hang11;
        replaceScatterDataPoint(newPoints, 10);
      
        hang12 = hang12 + 1;
        hang13 = hang13 + 1;
        hang14 = hang14 + 1;
        hang15 = hang15 + 1;
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest12") {
    
    
        displaySeconds++;
        target++;
        hang12 = hang12 + 1;
      
        let newPoints = hang12;
        replaceScatterDataPoint(newPoints, 11);
      
        hang13 = hang13 + 1;
        hang14 = hang14 + 1;
        hang15 = hang15 + 1;
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest13") {
    
    
        displaySeconds++;
        target++;
        hang13 = hang13 + 1;
      
        let newPoints = hang13;
        replaceScatterDataPoint(newPoints, 12);
      
        hang14 = hang14 + 1;
        hang15 = hang15 + 1;
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest14") {
    
     
        displaySeconds++;
        target++;
        hang14 = hang14 + 1;
      
        let newPoints = hang14;
        replaceScatterDataPoint(newPoints, 13);
      
        hang15 = hang15 + 1;
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest15") {
    
    
        displaySeconds++;
        target++;
        hang15 = hang15 + 1;
      
        let newPoints = hang15;
        replaceScatterDataPoint(newPoints, 14);
      
        hang16 = hang16 + 1;
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest16") {
    
     
        displaySeconds++;
        target++;
        hang16 = hang16 + 1;
      
        let newPoints = hang16;
        replaceScatterDataPoint(newPoints, 15);
      
        hang17 = hang17 + 1;
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest17") {
    
    
        displaySeconds++;
        target++;
        hang17 = hang17 + 1;
      
        let newPoints = hang17;
        replaceScatterDataPoint(newPoints, 16);
      
        hang18 = hang18 + 1;
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest18") {
    
    
        displaySeconds++;
        target++;
        hang18 = hang18 + 1;
      
        let newPoints = hang18;
        replaceScatterDataPoint(newPoints, 17);
      
        hang19 = hang19 + 1;
        hang20 = hang20 + 1;
      }
      
      // ... Continue the pattern ...
      
      if (currentrep === "rest19") {
    
    
        displaySeconds++;
        target++;
        hang19 = hang19 + 1;
      
        let newPoints = hang19;
        replaceScatterDataPoint(newPoints, 18);
      
        hang20 = hang20 + 1;
      }
      
    
    
    
    
    }
    
    window.addsecond = function(){
    
      if(currentrep === "rest1"){
        fails++;
    clickcount++;
        actualtotal--;
        hang1 = hang1 -1;
        
        if(clickcount === 2){
        fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        console.log(clickcount);
        }
    
      }
    
    
      if(currentrep === "rest2"){
       
        hang2attempted = hang2;
        fails++;
    clickcount++;
        actualtotal--;
        hang2 = hang2 -1;
        let newPoints = hang2; // Replace with actual data generation logic
        replaceScatterDataPoint(newPoints,1);
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        console.log(clickcount);
        }
    
      }
    
      if(currentrep === "rest3"){
        
        fails++;
    clickcount++;
    actualtotal--;
            hang3 = hang3 -1;
    
            let newPoints = hang3; // Replace with actual data generation logic
            replaceScatterDataPoint(newPoints,2);
    
            hang4 = hang4 -1;
            hang5 = hang5 -1;
            hang6 = hang6 -1;
            hang7 = hang7 -1;
            hang8 = hang8 -1;
            hang9 = hang9 -1;
            hang10 = hang10 -1;
            hang11 = hang11 -1;
            hang12 = hang12 -1;
            hang13 = hang13 -1;
            hang14 = hang14 -1;
            hang15 = hang15 -1;
            hang16 = hang16 -1;
            hang17 = hang17 -1;
            hang18 = hang18 -1;
            hang19 = hang19 -1;
            hang20 = hang20 -1;
    
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        console.log(clickcount);
        }
    
      }
    
      if(currentrep === "rest4"){
        
        fails++;
    clickcount++;
    actualtotal--;
    hang4 = hang4 -1;
    
    let newPoints = hang4; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,3);
    
    hang5 = hang5 -1;
    hang6 = hang6 -1;
    hang7 = hang7 -1;
    hang8 = hang8 -1;
    hang9 = hang9 -1;
    hang10 = hang10 -1;
    hang11 = hang11 -1;
    hang12 = hang12 -1;
    hang13 = hang13 -1;
    hang14 = hang14 -1;
    hang15 = hang15 -1;
    hang16 = hang16 -1;
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
    
      if(currentrep === "rest5"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang5 = hang5 -1;
    
    let newPoints = hang5 // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,4);
    
    hang6 = hang6 -1;
    hang7 = hang7 -1;
    hang8 = hang8 -1;
    hang9 = hang9 -1;
    hang10 = hang10 -1;
    hang11 = hang11 -1;
    hang12 = hang12 -1;
    hang13 = hang13 -1;
    hang14 = hang14 -1;
    hang15 = hang15 -1;
    hang16 = hang16 -1;
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
    
      if(currentrep === "rest6"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang6 = hang6 -1;
    
    let newPoints = hang6; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,5);
    
    hang7 = hang7 -1;
    hang8 = hang8 -1;
    hang9 = hang9 -1;
    hang10 = hang10 -1;
    hang11 = hang11 -1;
    hang12 = hang12 -1;
    hang13 = hang13 -1;
    hang14 = hang14 -1;
    hang15 = hang15 -1;
    hang16 = hang16 -1;
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
    
      if(currentrep === "rest7"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang7 = hang7 -1;
    
    let newPoints = hang7; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,6);
    
    hang8 = hang8 -1;
    hang9 = hang9 -1;
    hang10 = hang10 -1;
    hang11 = hang11 -1;
    hang12 = hang12 -1;
    hang13 = hang13 -1;
    hang14 = hang14 -1;
    hang15 = hang15 -1;
    hang16 = hang16 -1;
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
    
      if(currentrep === "rest8"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang8 = hang8 -1;
    
    let newPoints = hang8; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,7);
    
    hang9 = hang9 -1;
    hang10 = hang10 -1;
    hang11 = hang11 -1;
    hang12 = hang12 -1;
    hang13 = hang13 -1;
    hang14 = hang14 -1;
    hang15 = hang15 -1;
    hang16 = hang16 -1;
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
    
      if(currentrep === "rest9"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang9 = hang9 -1;
    
    let newPoints = hang9; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,8);
    
    hang10 = hang10 -1;
    hang11 = hang11 -1;
    hang12 = hang12 -1;
    hang13 = hang13 -1;
    hang14 = hang14 -1;
    hang15 = hang15 -1;
    hang16 = hang16 -1;
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        console.log(clickcount);
        }
    
      }
    
      if(currentrep === "rest10"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang10 = hang10 -1;
    
    let newPoints = hang10; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,9);
    
    hang11 = hang11 -1;
    hang12 = hang12 -1;
    hang13 = hang13 -1;
    hang14 = hang14 -1;
    hang15 = hang15 -1;
    hang16 = hang16 -1;
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
    
      if(currentrep === "rest11"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang11 = hang11 -1;
    
    let newPoints = hang11; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,10);
    
    hang12 = hang12 -1;
    hang13 = hang13 -1;
    hang14 = hang14 -1;
    hang15 = hang15 -1;
    hang16 = hang16 -1;
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
    
      if(currentrep === "rest12"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang12 = hang12 -1;
    
    let newPoints = hang12; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,11);
    
    hang13 = hang13 -1;
    hang14 = hang14 -1;
    hang15 = hang15 -1;
    hang16 = hang16 -1;
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
      if(currentrep === "rest13"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang13 = hang13 -1;
    
    let newPoints = hang13; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,12);
    
    hang14 = hang14 -1;
    hang15 = hang15 -1;
    hang16 = hang16 -1;
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
      if(currentrep === "rest14"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang14 = hang14 -1;
    
    let newPoints = hang14; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,13);
    
    hang15 = hang15 -1;
    hang16 = hang16 -1;
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
      if(currentrep === "rest15"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang15 = hang15 -1;
    
    let newPoints = hang15; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,14);
    
    hang16 = hang16 -1;
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
      if(currentrep === "rest16"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang16 = hang16 -1;
    
    let newPoints = hang16; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,15);
    
    hang17 = hang17 -1;
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
      if(currentrep === "rest17"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang17 = hang17 -1;
    
    let newPoints = hang17; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,16);
    
    hang18 = hang18 -1;
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
      if(currentrep === "rest18"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang18 = hang18 -1;
    
    let newPoints = hang18; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,17);
    
    hang19 = hang19 -1;
    hang20 = hang20 -1;
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
      if(currentrep === "rest19"){
        
        fails++;
    clickcount++;
    actualtotal--;
    
    hang19 = hang19 -1;
    
    let newPoints = hang19; // Replace with actual data generation logic
    replaceScatterDataPoint(newPoints,18);
    
    hang20 = hang20 -1;
    
    
        if(clickcount === 2){
    fails--;
        document.getElementById("addsecond1").innerHTML = "";
        clickcount = 0;
        }
    
      }
      
    
    
    }
    
    window.next = function(){
    
        if (currentrep === "hang1"){
     
            hang1 = displaySeconds - 2;        
            hang2 = Math.ceil(window.hangFactors.hang2factor*hang1);
            hang3 = Math.ceil(window.hangFactors.hang3factor*hang1);
            hang4 = Math.ceil(window.hangFactors.hang4factor*hang1);
            hang5 = Math.ceil(window.hangFactors.hang5factor*hang1);
            hang6 = Math.ceil(window.hangFactors.hang6factor*hang1);
            hang7 = Math.ceil(window.hangFactors.hang7factor*hang1);
            hang8 = Math.ceil(window.hangFactors.hang8factor*hang1);
            hang9 = Math.ceil(window.hangFactors.hang9factor*hang1);
            hang10 = Math.ceil(window.hangFactors.hang10factor*hang1);
            hang11 = Math.ceil(window.hangFactors.hang11factor*hang1);
            hang12 = Math.ceil(window.hangFactors.hang12factor*hang1);
            hang13 = Math.ceil(window.hangFactors.hang13factor*hang1);
            hang14 = Math.ceil(window.hangFactors.hang14factor*hang1);
            hang15 = Math.ceil(window.hangFactors.hang15factor*hang1);
            hang16 = Math.ceil(window.hangFactors.hang16factor*hang1);
            hang17 = Math.ceil(window.hangFactors.hang17factor*hang1);
            hang18 = Math.ceil(window.hangFactors.hang18factor*hang1);
            hang19 = Math.ceil(window.hangFactors.hang19factor*hang1);
            hang20 = Math.ceil(window.hangFactors.hang20factor*hang1);
            hang2attempted = hang2;
            console.log("hang20factor", window.hangFactors.hang20factor);
    console.log("hang1", hang1);
    hang20 = Math.ceil(window.hangFactors.hang20factor * hang1);
    console.log("hang20", hang20);
            console.log("hang20",parseFloat(hang20));
            tailRaw = parseFloat(hang20);
            console.log("hang2factor",window.hangFactors.hang2factor);
            console.log("hang2",hang2);
            currentrep = "rest1";
            target = rest1 +1;
            displaySeconds = rest1 +1;
            if (repstotal === 3 ){hang4 = 0; hang5 = 0; hang6 = 0; hang7 = 0;hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 4 ){hang5 = 0; hang6 = 0; hang7 = 0;hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 5 ){hang6 = 0; hang7 = 0; hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 6 ){hang7 = 0; hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 7 ){hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 8 ){hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 9 ){hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 10 ){ hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 11 ){hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 12 ){hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 13 ){hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 14 ){hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 15 ){hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 16 ){hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 17 ){hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 18 ){hang19 = 0; hang20 = 0;};
            if (repstotal === 19 ){hang20 = 0;};
            fulltotal = hang1 + hang2 + hang3 + hang4 + hang5 + hang6 + hang7 + hang8  + hang9 + hang10 + hang11 + hang12 + hang13 + hang14 + hang15 + hang16 + hang17 + hang18 + hang19 + hang20;
            attemptedtotal3to6 = hang3 + hang4 + hang5 + hang6;
            attemptedtail = hang7 + hang8 + hang9 + hang10 + hang11 + hang12 + hang13 + hang14 + hang15 + hang16 + hang17 + hang18 + hang19 + hang20;
            attemptedtotal = hang1 + hang2 + hang3 + hang4 + hang5 + hang6 + hang7 + hang8 + hang9 + hang10 + hang11 + hang12 + hang13 + hang14 + hang15 + hang16 + hang17 + hang18 + hang19 + hang20;
            document.getElementById("settitle").innerHTML = "Rest 1";
            document.getElementById("reset").innerHTML = "WAIT";
            document.getElementById("targetsecondsdisplay").outerHTML = "<span style='position:absolute; top: 0; transform: translate(-9999px,0);' id='targetsecondsdisplay'><span style='position:absolute; top: 0;' id='display2'></span></span>";
            
            
         
        }
    
        if (currentrep === "hang2"){
            fails++;
            hang2attempted = hang2;
            attemptedrep = hang2;
            hang2 = hang2 - (displaySeconds + 2);
            failseconds = Math.round((hang2attempted-hang2));
    
    if (repstotal === 3 ){hang4 = 0; hang5 = 0; hang6 = 0; hang7 = 0;hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 4 ){hang5 = 0; hang6 = 0; hang7 = 0;hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 5 ){hang6 = 0; hang7 = 0; hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 6 ){hang7 = 0; hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 7 ){hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 8 ){hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 9 ){hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 10 ){ hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 11 ){hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 12 ){hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 13 ){hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 14 ){hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 15 ){hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 16 ){hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 17 ){hang18 = 0; hang19 = 0; hang20 = 0;};
    if (repstotal === 18 ){hang19 = 0; hang20 = 0;};
    if (repstotal === 19 ){hang20 = 0;};
            fulltotal = hang1 + hang2 + hang3 + hang4 + hang5 + hang6 + hang7 + hang8  + hang9 + hang10 + hang11 + hang12 + hang13 + hang14 + hang15 + hang16 + hang17 + hang18 + hang19 + hang20;
            attemptedtotal = hang1 + hang2 + hang3 + hang4 + hang5 + hang6 + hang7 + hang8 + hang9 + hang10 + hang11 + hang12 + hang13 + hang14 + hang15 + hang16 + hang17 + hang18 + hang19 + hang20;
      
            attemptedtotal3to6 = hang3 + hang4 + hang5 + hang6;
            currentrep = "rest2";
            target = rest2 +1;
            displaySeconds = rest2 +1;
            actualtotal = actualtotal + hang2;
            document.getElementById("settitle").innerHTML = "Rest 2";
            document.getElementById("reset").innerHTML = "WAIT";
     
         
        }
    
        if (currentrep === "hang3"){
          fails++;
            attemptedrep = hang3;
            hang3 = hang3 - (displaySeconds + 2);
            failseconds = Math.round((attemptedrep-hang3));
            hang4 = hang4 - failseconds;
            hang5 = hang5 - failseconds;
            hang6 = hang6 - failseconds;
            hang7 = hang7 - failseconds;
            hang8 = hang8 - failseconds;
            hang9 = hang9 - failseconds;
            hang10 = hang10 - failseconds;
            hang11 = hang11 - failseconds;
            hang12 = hang12 - failseconds;
            hang13 = hang13 - failseconds;
            hang14 = hang14 - failseconds;
            hang15 = hang15 - failseconds;
            hang16 = hang16 - failseconds;
            hang17 = hang17 - failseconds;
            hang18 = hang18 - failseconds;
            hang19 = hang19 - failseconds;
            hang20 = hang20 - failseconds;
      
    
    
            currentrep = "rest3";
            target = rest3 +1;
            displaySeconds = rest3 +1;
            actualtotal = actualtotal + hang3;
            document.getElementById("settitle").innerHTML = "Rest 3";
    
            document.getElementById("reset").innerHTML = "WAIT";
        
         
        }
    
        if (currentrep === "hang4"){
          fails++;
          attemptedrep = hang4;
          hang4 = hang4 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep-hang4));
    
          hang5 = hang5 - failseconds;
          hang6 = hang6 - failseconds;
          hang7 = hang7 - failseconds;
          hang8 = hang8 - failseconds;
          hang9 = hang9 - failseconds;
          hang10 = hang10 - failseconds;
          hang11 = hang11 - failseconds;
          hang12 = hang12 - failseconds;
          hang13 = hang13 - failseconds;
          hang14 = hang14 - failseconds;
          hang15 = hang15 - failseconds;
          hang16 = hang16 - failseconds;
          hang17 = hang17 - failseconds;
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
    
    
    
            currentrep = "rest4";
            target = rest4 + 1;
            displaySeconds = rest4 + 1;
            actualtotal = actualtotal + hang4;
            document.getElementById("settitle").innerHTML = "Rest 4";
    
            document.getElementById("reset").innerHTML = "WAIT";
      
         
        }
    
        if (currentrep === "hang5"){
          fails++;
          attemptedrep =  hang5
          hang5 = hang5 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang5));
    
          hang6 = hang6 - failseconds;
          hang7 = hang7 - failseconds;
          hang8 = hang8 - failseconds;
          hang9 = hang9 - failseconds;
          hang10 = hang10 - failseconds;
          hang11 = hang11 - failseconds;
          hang12 = hang12 - failseconds;
          hang13 = hang13 - failseconds;
          hang14 = hang14 - failseconds;
          hang15 = hang15 - failseconds;
          hang16 = hang16 - failseconds;
          hang17 = hang17 - failseconds;
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
    
    
    
            currentrep = "rest5";
            target = rest5 + 1;
            displaySeconds = rest5 + 1;
            actualtotal = actualtotal + hang5
            document.getElementById("settitle").innerHTML = "Rest 5";
            document.getElementById("reset").innerHTML = "WAIT";
     
         
        }
    
        if (currentrep === "hang6"){
          fails++;
            attemptedrep =  hang6;
            hang6 = hang6 - (displaySeconds + 2);
    
            failseconds = Math.round((attemptedrep - hang6));
    
            hang7 = hang7 - failseconds;
            hang8 = hang8 - failseconds;
            hang9 = hang9 - failseconds;
            hang10 = hang10 - failseconds;
            hang11 = hang11 - failseconds;
            hang12 = hang12 - failseconds;
            hang13 = hang13 - failseconds;
            hang14 = hang14 - failseconds;
            hang15 = hang15 - failseconds;
            hang16 = hang16 - failseconds;
            hang17 = hang17 - failseconds;
            hang18 = hang18 - failseconds;
            hang19 = hang19 - failseconds;
            hang20 = hang20 - failseconds;
    
    
            currentrep = "rest6";
            target = rest6 + 1;
            displaySeconds = rest6 + 1;
            actualtotal = actualtotal + hang6;
            document.getElementById("settitle").innerHTML = "Rest 6";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang7"){
          fails++;
          attemptedrep =  hang7;
          hang7 = hang7 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang7));
    
          hang8 = hang8 - failseconds;
          hang9 = hang9 - failseconds;
          hang10 = hang10 - failseconds;
          hang11 = hang11 - failseconds;
          hang12 = hang12 - failseconds;
          hang13 = hang13 - failseconds;
          hang14 = hang14 - failseconds;
          hang15 = hang15 - failseconds;
          hang16 = hang16 - failseconds;
          hang17 = hang17 - failseconds;
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
    
    
            currentrep = "rest7";
            target = rest7 + 1;
            displaySeconds = rest7 + 1;
            actualtotal = actualtotal + hang7;
            document.getElementById("settitle").innerHTML = "Rest 7";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang8"){
          fails++;
          attemptedrep =  hang8;
          hang8 = hang8 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang8));
    
          hang9 = hang9 - failseconds;
          hang10 = hang10 - failseconds;
          hang11 = hang11 - failseconds;
          hang12 = hang12 - failseconds;
          hang13 = hang13 - failseconds;
          hang14 = hang14 - failseconds;
          hang15 = hang15 - failseconds;
          hang16 = hang16 - failseconds;
          hang17 = hang17 - failseconds;
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
    
    
            currentrep = "rest8";
            target = rest8 + 1;
            displaySeconds = rest8 + 1;
            actualtotal = actualtotal + hang8;
            document.getElementById("settitle").innerHTML = "Rest 8";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang9"){
          fails++;
          attemptedrep =  hang9;
          hang9 = hang9 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang9));
    
          hang10 = hang10 - failseconds;
          hang11 = hang11 - failseconds;
          hang12 = hang12 - failseconds;
          hang13 = hang13 - failseconds;
          hang14 = hang14 - failseconds;
          hang15 = hang15 - failseconds;
          hang16 = hang16 - failseconds;
          hang17 = hang17 - failseconds;
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
    
          taildata = [[7,hang8],[8,hang9]];
    
            currentrep = "rest9";
            target = rest9 + 1;
            displaySeconds = rest9 + 1;
            actualtotal = actualtotal + hang9;
            document.getElementById("settitle").innerHTML = "Rest 9";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang10"){
          fails++;
          attemptedrep =  hang10;
          hang10 = hang10 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang10));
    
          hang11 = hang11 - failseconds;
          hang12 = hang12 - failseconds;
          hang13 = hang13 - failseconds;
          hang14 = hang14 - failseconds;
          hang15 = hang15 - failseconds;
          hang16 = hang16 - failseconds;
          hang17 = hang17 - failseconds;
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
    
          taildata = [[7,hang8],[8,hang9],[9,hang10]];
    
            currentrep = "rest10";
            target = rest10 + 1;
            displaySeconds = rest10 + 1;
            actualtotal = actualtotal + hang10;
            document.getElementById("settitle").innerHTML = "Rest 10";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang11"){
          fails++;
          attemptedrep = hang11;
          hang11 = hang11 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang11));
    
          hang12 = hang12 - failseconds;
          hang13 = hang13 - failseconds;
          hang14 = hang14 - failseconds;
          hang15 = hang15 - failseconds;
          hang16 = hang16 - failseconds;
          hang17 = hang17 - failseconds;
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
    
          taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11]];
    
            currentrep = "rest11";
            target = rest11 + 1;
            displaySeconds = rest11 + 1;
            actualtotal = actualtotal + hang11;
            document.getElementById("settitle").innerHTML = "Rest 11";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang12"){
          fails++;
          attemptedrep = hang12;
          hang12 = hang12 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang12));
    
          hang13 = hang13 - failseconds;
          hang14 = hang14 - failseconds;
          hang15 = hang15 - failseconds;
          hang16 = hang16 - failseconds;
          hang17 = hang17 - failseconds;
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
          
          taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12]];
    
            currentrep = "rest12";
            target = rest12 + 1;
            displaySeconds = rest12 + 1;
            actualtotal = actualtotal + hang12;
            document.getElementById("settitle").innerHTML = "Rest 12";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang13"){
          fails++;
          attemptedrep = hang13;
          hang13 = hang13 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang13));
    
          hang14 = hang14 - failseconds;
          hang15 = hang15 - failseconds;
          hang16 = hang16 - failseconds;
          hang17 = hang17 - failseconds;
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
    
          taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13]];
            
            currentrep = "rest13";
            target = rest13 + 1;
            displaySeconds = rest13 + 1;
            actualtotal = actualtotal + hang13;
            document.getElementById("settitle").innerHTML = "Rest 13";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang14"){
          fails++;
          attemptedrep = hang14;
          hang14 = hang14 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang14));
    
          hang15 = hang15 - failseconds;
          hang16 = hang16 - failseconds;
          hang17 = hang17 - failseconds;
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
    
          taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13],[13,hang14]];
            
            currentrep = "rest14";
            target = rest14 + 1;
            displaySeconds = rest14 + 1;
            actualtotal = actualtotal + hang14;
            document.getElementById("settitle").innerHTML = "Rest 14";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang15"){
          fails++;
          attemptedrep = hang15;
          hang15 = hang15 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang15));
    
          hang16 = hang16 - failseconds;
          hang17 = hang17 - failseconds;
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
            
          taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13],[13,hang14],[14,hang15]];
    
            currentrep = "rest15";
            target = rest15 + 1;
            displaySeconds = rest15 + 1;
            actualtotal = actualtotal + hang15;
            document.getElementById("settitle").innerHTML = "Rest 15";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang16"){
          fails++;
          attemptedrep = hang16;
          hang16 = hang16 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang16));
    
          hang17 = hang17 - failseconds;
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
            
          taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13],[13,hang14],[14,hang15],[15,hang16]];
    
            currentrep = "rest16";
            target = rest16 + 1;
            displaySeconds = rest16 + 1;
            actualtotal = actualtotal + hang16;
            document.getElementById("settitle").innerHTML = "Rest 16";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang17"){
          fails++;
          attemptedrep = hang17;
          hang17 = hang17 - (displaySeconds + 2);
          hang16 = hang16 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang17));
    
          hang18 = hang18 - failseconds;
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
            
          taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13],[13,hang14],[14,hang15],[15,hang16],[16,hang17]];
    
            currentrep = "rest17";
            target = rest17 + 1;
            displaySeconds = rest17 + 1;
            actualtotal = actualtotal + hang17;
            document.getElementById("settitle").innerHTML = "Rest 17";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang18"){
          fails++;
          attemptedrep = hang18;
          hang18 = hang18 - (displaySeconds + 2);
          hang16 = hang16 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang18));
    
          hang19 = hang19 - failseconds;
          hang20 = hang20 - failseconds;
            
          taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13],[13,hang14],[14,hang15],[15,hang16],[16,hang17],[17,hang18]];
    
            currentrep = "rest18";
            target = rest18 + 1;
            displaySeconds = rest18 + 1;
            actualtotal = actualtotal + hang18;
            document.getElementById("settitle").innerHTML = "Rest 18";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
        if (currentrep === "hang19"){
          fails++;
          attemptedrep = hang19;
          hang19 = hang19 - (displaySeconds + 2);
    
          failseconds = Math.round((attemptedrep - hang19));
    
          hang20 = hang20 - failseconds;
            
          taildata = [[7,hang8],[8,hang9],[9,hang10],[10,hang11],[11,hang12],[12,hang13],[13,hang14],[14,hang15],[15,hang16],[16,hang17],[17,hang18],[18,hang19]];
    
            currentrep = "rest19";
            target = rest19 + 1;
            displaySeconds = rest19 + 1;
            actualtotal = actualtotal + hang19;
            document.getElementById("settitle").innerHTML = "Rest 19";
            document.getElementById("reset").innerHTML = "WAIT";
    
         
        }
    
    
        
    
        if ((repstotal - 1) === repcounter){
          target = 0;
          displaySeconds = 0;
          fails++;
          window.divisor = hang1;
    
    
          if (repstotal === 3){hang3 = hang3 - (displaySeconds + 2);
            let newPoints = hang3; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 2);}
          if (repstotal === 4){hang4 = hang4 - (displaySeconds + 2);
            let newPoints = hang4; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 3);}
          if (repstotal === 5){hang5 = hang5 - (displaySeconds + 2);
            let newPoints = hang5; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 4);}
          if (repstotal === 6){hang6 = hang6 - (displaySeconds + 2);
            let newPoints = hang6; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 5);}
          if (repstotal === 7){hang7 = hang7 - (displaySeconds + 2);
            let newPoints = hang7; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 6);}
          if (repstotal === 8){hang8 = hang8 - (displaySeconds + 2);
            let newPoints = hang8; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 7);}
          if (repstotal === 9){hang9 = hang9 - (displaySeconds + 2);
            let newPoints = hang9; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 8);}
          if (repstotal === 10){hang10 = hang10 - (displaySeconds + 2);
            let newPoints = hang10; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 9);}
          if (repstotal === 11){hang11 = hang11 - (displaySeconds + 2);
            let newPoints = hang11; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 10);}
          if (repstotal === 12){hang12 = hang12 - (displaySeconds + 2);
            let newPoints = hang12; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 11);}
          if (repstotal === 13){hang13 = hang13 - (displaySeconds + 2);
            let newPoints = hang13; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 12); }
          if (repstotal === 14){hang14 = hang14 - (displaySeconds + 2);
            let newPoints = hang14; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 13);}
          if (repstotal === 15){hang15 = hang15 - (displaySeconds + 2);
            let newPoints = hang15; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 14);}
          if (repstotal === 16){hang16 = hang16 - (displaySeconds + 2);
            let newPoints = hang16; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 15);}
          if (repstotal === 17){hang17 = hang17 - (displaySeconds + 2);
            let newPoints = hang17; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 16); }
          if (repstotal === 18){hang18 = hang18 - (displaySeconds + 2);
            let newPoints = hang18; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 17);}
          if (repstotal === 19){hang19 = hang19 - (displaySeconds + 2);
            let newPoints = hang19; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 18);}
          if (repstotal === 20){hang20 = hang20 - (displaySeconds + 2);
            let newPoints = hang20; // Replace with actual data generation logic
            addScatterDataPoints(newPoints, 19);}
    
                    
          saveScatterDataToSessionStorage();
    
          if (repstotal === 3 ){hang4 = 0; hang5 = 0; hang6 = 0; hang7 = 0;hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 4 ){hang5 = 0; hang6 = 0; hang7 = 0;hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 5 ){hang6 = 0; hang7 = 0; hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 6 ){hang7 = 0; hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
          if (repstotal === 7 ){hang8 = 0; hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 8 ){hang9 = 0; hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 9 ){hang10 = 0; hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 10 ){ hang11 = 0; hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 11 ){hang12 = 0; hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 12 ){hang13 = 0; hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 13 ){hang14 = 0; hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 14 ){hang15 = 0; hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 15 ){hang16 = 0; hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 16 ){hang17 = 0; hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 17 ){hang18 = 0; hang19 = 0; hang20 = 0;};
            if (repstotal === 18 ){hang19 = 0; hang20 = 0;};
            if (repstotal === 19 ){hang20 = 0;};
            const tailregression = regression.exponential(taildata);
            const predictedValue = tailregression.predict(repstotal+((20-repstotal)/1.75));
            const adjustedValue = predictedValue[1]/hang1;
            console.log("predictedValue",adjustedValue);
            tailaverage = tail;
            window.clearInterval(interval);
            actualtotal = hang1 + hang2 + hang3 + hang4 + hang5 + hang6 + hang7 + hang8  + hang9 + hang10 + hang11 + hang12 + hang13 + hang14 + hang15 + hang16 + hang17 + hang18 + hang19 + hang20;
            document.getElementById("display").outerHTML = "<h4><div id='display'></div></h4>";
            displaySeconds = Math.floor(actualtotal/attemptedtotal*100) + "% Success";
            document.getElementById("repeatbuttons").outerHTML = "<div class='buttons w3-btn w3-margin-top w3-center' id='repeatbuttons'><button id='reload' onclick='reload()'>Adjust Workout</button> <button id='repeat' onclick='repeat()''>Repeat Workout</button></div>";
            document.getElementById("startstopbutton").outerHTML = "";
            document.getElementById("settitle").innerHTML = "Finished";
            document.getElementById("copybutton").innerHTML = "<button id='btn-copy-table'>Copy Stats</button>"
            document.getElementById("detailedstats").innerHTML = 
            '<h4><span>Workout Stats</span></h4>' +
            '<table style=\'width:100%\' class=\'w3-center w3-padding-small\'>' +
                '<tr style=\'font-size: smaller;\'>' +
                    '<th>Date</th>' +
                    '<th>Reps</th>' +
                    '<th>Rest</th>' +
                    '<th>Power</th>' +
                    '<th>Anerobic</th>' +
                    '<th>Endurance</th>' +
                    '<th>Max</th>' +
                    '<th>Success<sup>P</sup></th>' +
                    '<th>Success<sup>A</sup></th>' +
                    '<th>Success Endurance</th>' +
                    '<th>Fails</th>' +
                    '<th>Volume</th>' +
                    '<th>Wt</th>' +
                '</tr>' +
                '<tr>' +
                    '<td id=\'tabledate\'></td>' +
                    '<td id=\'tablerepstotal\'></td>' +
                    '<td id=\'tablerest\'></td>' +
                    '<td id=\'tablerep2dif\'></td>' +
                    '<td id=\'tabledif\'></td>' +
                    '<td id=\'tabletail\'></td>' +
                    '<td id=\'tablemax\'></td>' +
                    '<td id=\'tablerep2success\'></td>' +
                    '<td id=\'tablesuccess\'></td>' +
                    '<td id=\'tablesuccessendurance\'></td>' + // Ensure these IDs match your data
                    '<td id=\'tablefails\'></td>' +
                    '<td id=\'tablevolume\'></td>' + // Ensure these IDs match your data
                    '<td id=\'tablewt\'></td>' + // Ensure these IDs match your data
                '</tr>' +
            '</table>';
            
          const btnCopyTable = document.querySelector('#btn-copy-table');
    
    const elTable = document.getElementById('table-to-copied');
    
    
    const copyEl = (elToBeCopied) => {
      let range, sel;
      
      // Ensure that range and selection are supported by the browsers
      if (document.createRange && window.getSelection) {
        
        range = document.createRange();
        sel = window.getSelection();
        // unselect any element in the page
        sel.removeAllRanges();
    
        try {
          range.selectNodeContents(elToBeCopied);
          sel.addRange(range);
        } catch (e) {
          range.selectNode(elToBeCopied);
          sel.addRange(range);
        }
    
        document.execCommand('copy');
      }
    
      sel.removeAllRanges();
    
      console.log('Element Copied! Paste it in a file')
    };
    
    
    btnCopyTable.addEventListener('click', () => copyEl(elTable));
    
    
    
    let result;
    if (hang7 === 0) {
      result = 100;
    } else {
      result = (Math.floor(((hang7 + hang8 + hang9 + hang10 + hang11 + hang12 + hang13 + hang14 + hang15 + hang16 + hang17 + hang18 + hang19 + hang20)/attemptedtail) * 100)).toFixed(0);
    
    }
    document.getElementById("tablesuccessendurance").innerHTML = result;
    
    
            document.getElementById("tablesuccess").innerHTML = Math.floor((hang3 + hang4 + hang5 + hang6)/attemptedtotal3to6*100);
            document.getElementById("tablerepstotal").innerHTML = repstotal;
       
            document.getElementById("tablemax").innerHTML = hang1;
    
        
    
            if (repstotal < 20 && repstotal <10) {
              tailValue = tailAttempted;
          } else {
          if(repstotal < 20 && (result < 95 || result > 105)){tailValue = adjustedValue.toFixed(2);
          }
          else{
            if(repstotal < 20){tailValue = tailAttempted;
            }
            else{
              tailValue = (hang20/hang1).toFixed(2);
            }
          }
          }
    
    document.getElementById("tabletail").innerHTML = tailValue;
    
            document.getElementById("tabledif").innerHTML = Math.floor(hang4/hang1*100)/100;
            document.getElementById("tablerep2dif").innerHTML = (hang2/hang1).toFixed(2);
            document.getElementById("tablerep2success").innerHTML = Math.floor(hang2/hang2attempted*100);
            document.getElementById("tablefails").innerHTML = fails;
            document.getElementById("tablerest").innerHTML = rest1;
            document.getElementById("tablevolume").innerHTML = Math.floor(actualtotal/hang1*100)/100;
    
    
    
    
            let result2;
            if (hang7 === 0) {
              result2 = 100;
            } else {
              result2 = (Math.floor(((hang7 + hang8 + hang9 + hang10 + hang11 + hang12 + hang13 + hang14 + hang15 + hang16 + hang17 + hang18 + hang19 + hang20)/attemptedtail) * 100)).toFixed(0);
          
            }
            document.getElementById("tablesuccessendurance2").innerHTML = result2;
            
            
                    document.getElementById("tablesuccess2").innerHTML = Math.floor((hang3 + hang4 + hang5 + hang6)/attemptedtotal3to6*100);
                    document.getElementById("tablerepstotal2").innerHTML = repstotal;
               
                    document.getElementById("tablemax2").innerHTML = hang1;
            
                
            
                    if (repstotal < 20 && repstotal <10) {
                      tailValue = tailAttempted;
                  } else {
                  if(repstotal < 20 && (result < 95 || result > 105)){tailValue = adjustedValue.toFixed(2);
                  }
                  else{
                    if(repstotal < 20){tailValue = tailAttempted;
                    }
                    else{
                      tailValue = (hang20/hang1).toFixed(2);
                    }
                  }
                  }
            
            document.getElementById("tabletail2").innerHTML = tailValue;
    
            
                    document.getElementById("tabledif2").innerHTML = Math.floor(hang4/hang1*100)/100;
                    document.getElementById("tablerep2dif2").innerHTML = (hang2/hang1).toFixed(2);
                    document.getElementById("tablerep2success2").innerHTML = Math.floor(hang2/hang2attempted*100);
                    document.getElementById("tablefails2").innerHTML = fails;
                    document.getElementById("tablerest2").innerHTML = rest1;
                    document.getElementById("tablevolume2").innerHTML = Math.floor(actualtotal/hang1*100)/100;
    
            let today = new Date();
    let dd = today.getDate();
    
    let mm = today.getMonth()+1; 
    const yyyy = today.getFullYear();
    if(dd<10) 
    {
        dd=`0${dd}`;
    } 
    
    if(mm<10) 
    {
        mm=`0${mm}`;
    } 
    today = `${mm}/${dd}/${yyyy}`;
            document.getElementById("tabledate").innerHTML = today;
            document.getElementById("tabledate2").innerHTML = today;
    
       
            
    
        }
    
      
    }
    
    // reload button
    
    
    
    window.reload = function(){
     
      window.location.reload();
    };
    
    window.repeat = function(){
     
      localStorage.setItem("repstotal", repeatrepstotal);
      localStorage.setItem("rest1set", repeatrest1set);
      localStorage.setItem("targetseconds", repeattargetSeconds);
      localStorage.setItem("targettotal", repeattargetTotal);
    
    
    
    
      window.location.reload();
      localStorage.setItem("reloading", "true");
    };
     
         
    
    
    module.exports = {startStop, next, stopWatch, repeatWorkout};
    
    },{"regression":5}]},{},[1]);
    