const orchestratorService = require('../services/orchestrator.service');

function health(req, res) {
    res.status(200).json({
        status: 'ok',
        service: 'orchestrator-service'
    });
}

async function createExecution(req, res) {
    try {
        const result = await orchestratorService.execute();

        res.status(200).json(result);

    } catch (error) {
        // 502: error en Acquire o Predict. 504: el flujo ha tardado demasiado.
        if (error.status === 502 || error.status === 504) {
            console.error(`[${error.code}] ${error.message}`);
            return res.status(error.status).json({
                message: error.message
            });
        }

        console.error(error);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
}

module.exports = {
    health,
    createExecution
};
