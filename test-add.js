const fs = require('fs');
const jsdom = require('jsdom');
const { JSDOM } = jsdom;

const html = fs.readFileSync('index.html', 'utf8');
const script = fs.readFileSync('script.js', 'utf8');

const dom = new JSDOM(html, { runScripts: "dangerously" });
dom.window.eval(script);

setTimeout(() => {
  const window = dom.window;
  const document = window.document;

  // Add habit
  document.getElementById('add-habit-btn').click();
  document.getElementById('modal-input').value = "Test Habit";
  
  try {
     document.getElementById('modal-save-btn').click();
     console.log("Save clicked.");
     const renderedBody = document.getElementById('tracker-body').innerHTML;
     console.log("Tracker Body contains Test Habit:", renderedBody.includes("Test Habit"));
  } catch (e) {
     console.log("Error:", e);
  }

}, 100);
