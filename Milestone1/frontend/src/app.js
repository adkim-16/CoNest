const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT;

const templatesFolder = path.join(__dirname, 'templates');

// Designate the static folder as serving static resources
app.use(express.static(__dirname + '/static'));

// Serve the payment form
app.get('/', (req, res) => {
  res.sendFile(path.join(templatesFolder, 'index.html'));
});

// As our server to listen for incoming connections
app.listen(PORT, () => console.log(`Server listening on port: ${PORT}`));