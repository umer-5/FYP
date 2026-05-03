import cron from 'node-cron';
import Driver from '../models/driver.js';
import sendSMS from '../utils/sendSMS.js';

/**
 * Runs every day at 8 AM server time
 * Sends reminders for documents expiring in 7 days
 */
const reminderScheduler = cron.schedule('0 8 * * *', async () => {
  try {
    const today = new Date();
    const upcomingDate = new Date(today);
    upcomingDate.setDate(today.getDate() + 7);

    const drivers = await Driver.find({}, 'fullName phoneNumber documents');

    for (const driver of drivers) {
      if (!driver.documents || driver.documents.length === 0) continue;

      for (const doc of driver.documents) {
        if (
          doc.expiryDate &&
          new Date(doc.expiryDate).toDateString() === upcomingDate.toDateString()
        ) {
          await sendSMS(
            driver.phoneNumber,
            `Reminder: Your ${doc.type} will expire in 7 days. Please update it to avoid deactivation.`
          );
          console.log(`Reminder sent to ${driver.fullName} for ${doc.type}`);
        }
      }
    }
  } catch (err) {
    console.error('Reminder Scheduler Error:', err.message);
  }
});

export default reminderScheduler;