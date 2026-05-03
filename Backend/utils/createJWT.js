import jwt from 'jsonwebtoken';

export const createJWT = (user, role) => {
  return jwt.sign(
    { id: user._id, role },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
};