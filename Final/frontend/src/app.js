const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT;

const templatesFolder = path.join(__dirname, 'templates');

// Designate the static folder as serving static resources
app.use('/static', express.static(__dirname + '/static'));

// Serve the service worker at the root scope so it can control all pages
app.get('/service-worker.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'static', 'js', 'service-worker.js'));
});

// Serve manifest.json
app.get('/manifest.json', (req, res) => {
  res.sendFile(path.join(__dirname, 'static', 'manifest.json'));
});

// Serve all the HTML pages
app.get('/', (req, res) => {
  res.sendFile(path.join(templatesFolder, 'index.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(templatesFolder, 'dashboard.html'));
});

app.get('/chores', (req, res) => {
  res.sendFile(path.join(templatesFolder, 'chores.html'));
});

app.get('/bills', (req, res) => {
  res.sendFile(path.join(templatesFolder, 'bills.html'));
});

app.get('/supplies', (req, res) => {
  res.sendFile(path.join(templatesFolder, 'supplies.html'));
});

app.get('/tasks', (req, res) => {
  res.sendFile(path.join(templatesFolder, 'tasks.html'));
});

app.get('/agreements', (req, res) => {
  res.sendFile(path.join(templatesFolder, 'agreements.html'));
});

app.get('/roommates', (req, res) => {
  res.sendFile(path.join(templatesFolder, 'roommates.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(templatesFolder, 'register.html'));
});

app.get('/offline.html', (req, res) => {
  res.sendFile(path.join(templatesFolder, 'offline.html'));
});

// As our server to listen for incoming connections
app.listen(PORT, () => console.log(`Server listening on port: ${PORT}`));