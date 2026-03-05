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

  console.log("Initial Filter:", window.activeFilter);
  document.getElementById('add-habit-btn').click();
  document.getElementById('modal-input').value = "Dashboard Habit";
  document.getElementById('modal-save-btn').click();
  
  const body = document.getElementById('tracker-body').innerHTML;
  console.log("Tracker has Dashboard Habit:", body.includes('Dashboard Habit'));

}, 200);
