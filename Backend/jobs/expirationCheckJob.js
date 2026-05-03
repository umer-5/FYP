import cron from 'node-cron';
import Driver from '../models/driver.js';

const expirationCheckJob = cron.schedule('45 10 * * *', async () => {
  try {
    console.log('Running expirationCheckJob...');
    const drivers = await Driver.find({}, 'fullName documents status');

    for (const driver of drivers) {
      let updated = false;
      if (!driver.documents || driver.documents.length === 0) continue;

      driver.documents.forEach((doc) => {
        if (doc.expiryDate && new Date(doc.expiryDate) < new Date()) {
          if (doc.isApproved) {
            doc.isApproved = false;
            updated = true;
          }
        }
      });

      if (updated) {
        driver.status = 'pending';
        await driver.save();
        console.log(`Updated expired documents for driver ${driver.fullName}`);
      }
    }
  } catch (err) {
    console.error('Error running expirationCheckJob:', err.message);
  }
});

export default expirationCheckJob;
