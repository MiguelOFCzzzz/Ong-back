const express = require('express');
const router = express.Router();

const teamRoutes = require('./teamRoutes');
const metricRoutes = require('./metricRoutes');
const testimonialRoutes = require('./testimonialRoutes');

router.use('/team', teamRoutes);
router.use('/metrics', metricRoutes);
router.use('/testimonials', testimonialRoutes);

module.exports = router;