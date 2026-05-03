import Joi from 'joi';

export const validate = (schema) => (req, res, next) => {
  const body = req.body;
  const result = schema.validate(body, { abortEarly: false, allowUnknown: false });
  if (result.error) {
    return res.status(400).json({ error: result.error.details.map(d => d.message).join(', ') });
  }
  next();
};
