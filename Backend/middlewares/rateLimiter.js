import rateLimit from 'express-rate-limit';

export const createRateLimiter = (options = {}) => rateLimit({
  windowMs: options.windowMs || 60 * 1000,
  max: options.max || 60,
  message: options.message || 'Too many requests, please try again later.'
});
