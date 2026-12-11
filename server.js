require('dotenv').config();

const app = require('./src/app');

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
    console.log(`Servidor en http://localhost:${PORT}`);
    console.log(`Acquisition: ${process.env.ACQUISITION_URL}`);
    console.log(`Prediction:  ${process.env.PREDICTION_URL}`);
});
