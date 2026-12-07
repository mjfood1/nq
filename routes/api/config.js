const express = require('express');
const config = require('../../config');

const router = express.Router();

router.get('/', (req, res) => {
    res.json({
        success: true,
        config: {
            appName: config.appName,
            colors: config.colors,
            apiVersion: 'v1'
        }
    });
});

module.exports = router;
