// server/src/index.js
require('dotenv').config(); // must be first so process.env is filled in
const app = require('./app');

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Server listening on port ${port}`));