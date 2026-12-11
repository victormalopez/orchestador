const { randomUUID } = require('crypto');

const ACQUISITION_URL = process.env.ACQUISITION_URL || 'http://localhost:3001';
const PREDICTION_URL = process.env.PREDICTION_URL || 'http://localhost:3002';
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS) || 15000;

function httpError(status, code, message) {
    const error = new Error(message);
    error.status = status;
    error.code = code;
    return error;
}

/**
 * Hace un POST con JSON a otro microservicio.
 * - Si no responde a tiempo -> 504
 * - Si no se puede conectar o responde con error -> 502
 */
async function postJson(serviceName, url, body, correlationId) {
    let response;

    try {
        response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-correlation-id': correlationId
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
        });
    } catch (error) {
        if (error.name === 'TimeoutError') {
            throw httpError(504, `${serviceName}_TIMEOUT`,
                `${serviceName} no ha respondido a tiempo`);
        }
        throw httpError(502, `${serviceName}_UNREACHABLE`,
            `No se ha podido conectar con ${serviceName}: ${error.cause?.code || error.message}`);
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw httpError(502, `${serviceName}_BAD_STATUS`,
            `${serviceName} ha respondido ${response.status}: ${data?.message || data?.error || 'sin detalle'}`);
    }

    return data;
}

// Flujo completo: Acquire -> Predict -> respuesta compacta
async function execute() {
    const correlationId = randomUUID();

    // 1. Obtener una muestra nueva del servicio de adquisición
    const sample = await postJson(
        'acquisition-service',
        `${ACQUISITION_URL}/samples`,
        {},
        correlationId
    );

    // 2. Pedir la predicción con las features de esa muestra
    const prediction = await postJson(
        'prediction-service',
        `${PREDICTION_URL}/predictions`,
        {
            features: sample.features,
            meta: {
                featureCount: sample.featureCount,
                dataId: sample.dataId,
                source: 'orchestrator',
                correlationId
            }
        },
        correlationId
    );

    // 3. Respuesta para el frontend (según el contrato)
    return {
        dataId: sample.dataId,
        predictionId: prediction.predictionId,
        prediction: prediction.prediction,
        timestamp: prediction.timestamp
    };
}

module.exports = {
    execute
};
