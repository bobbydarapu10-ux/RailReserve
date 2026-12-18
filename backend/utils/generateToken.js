import jwt from 'jsonwebtoken';

const generateToken = (id, role) => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET || 'railreserve_dev_secret_key',
    { expiresIn: '7d' }
  );
};

export default generateToken;
