import Driver from "../models/driver.js";

/**
 * @desc Driver adds or updates their bank account details
 * @route PUT /api/bank/driver/update
 * @access Private (Driver)
 */
export const updateDriverBankAccount = async (req, res) => {
  try {
    const driverId = req.user.id;
    const { accountHolderName, bankName, accountNumber, iban, swiftCode } = req.body;

    if (!accountHolderName || !bankName || !accountNumber) {
      return res.status(400).json({
        message: "Account holder name, bank name, and account number are required.",
      });
    }

    const driver = await Driver.findById(driverId);
    if (!driver) {
      return res.status(404).json({ message: "Driver not found" });
    }

    driver.bankAccount = { accountHolderName, bankName, accountNumber, iban, swiftCode };
    await driver.save();

    res.status(200).json({
      message: "Bank account details updated successfully",
      bankAccount: driver.bankAccount,
    });
  } catch (error) {
    console.error("❌ Error updating bank account:", error);
    res.status(500).json({ message: "Server error while updating bank details" });
  }
};

/**
 * @desc Driver views their own bank account details
 * @route GET /api/bank/driver
 * @access Private (Driver)
 */
export const getDriverBankAccount = async (req, res) => {
  try {
    const driverId = req.user.id;
    const driver = await Driver.findById(driverId).select("bankAccount");

    if (!driver) {
      return res.status(404).json({ message: "Driver not found" });
    }

    res.status(200).json({
      bankAccount: driver.bankAccount || {},
    });
  } catch (error) {
    console.error("❌ Error fetching bank account:", error);
    res.status(500).json({ message: "Server error while fetching bank details" });
  }
};

/**
 * @desc Admin views any driver's bank details for payout
 * @route GET /api/bank/admin/:driverId
 * @access Private (Admin)
 */
export const adminGetDriverBankAccount = async (req, res) => {
  try {
    const { driverId } = req.params;

    const driver = await Driver.findById(driverId).select("fullName email phoneNumber bankAccount");
    if (!driver) {
      return res.status(404).json({ message: "Driver not found" });
    }

    res.status(200).json({
      driver: {
        name: driver.fullName,
        email: driver.email,
        phoneNumber: driver.phoneNumber,
        bankAccount: driver.bankAccount,
      },
    });
  } catch (error) {
    console.error("❌ Admin error fetching driver bank account:", error);
    res.status(500).json({ message: "Server error while fetching driver bank details" });
  }
};

/**
 * @desc Admin clears or removes a driver's bank account (optional)
 * @route DELETE /api/bank/admin/:driverId
 * @access Private (Admin)
 */
export const adminClearDriverBankAccount = async (req, res) => {
  try {
    const { driverId } = req.params;

    const driver = await Driver.findById(driverId);
    if (!driver) {
      return res.status(404).json({ message: "Driver not found" });
    }

    driver.bankAccount = null;
    await driver.save();

    res.status(200).json({ message: "Driver bank account removed successfully" });
  } catch (error) {
    console.error("❌ Admin error removing driver bank account:", error);
    res.status(500).json({ message: "Failed to remove driver bank details" });
  }
};
