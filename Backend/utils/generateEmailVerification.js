import { randomBytes } from 'crypto';
import sendEmail from './sendEmail.js';

export const generateEmailVerification = async (customer) => {
  const token = randomBytes(32).toString('hex');
  customer.emailVerificationToken = token;
  await customer.save();

  const link = `http://localhost:5000/api/verify/email?token=${token}`;
  await sendEmail(customer.email, 'Verify your Email', `Click to verify your email: ${link}`);
};
