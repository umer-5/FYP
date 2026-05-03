export const formatUser = (user, role) => {
  const formattedUser = {
    id: user._id,
    phoneNumber: user.phoneNumber,
    name: user.name || user.fullName,
    role,
    picture: user.picture  
  };

  // Include complianceStatus and rejectionReason for drivers
  if (role === 'Driver') {
    formattedUser.complianceStatus = user.complianceStatus;
    formattedUser.rejectionReason = user.rejectionReason;
    // Provide hasUploadedDocuments and optionally documents metadata to the frontend
    const requiredTypes = ['license', 'insurance', 'id_card'];
    const docTypes = (user.documents || []).map(d => d.type);
    formattedUser.hasUploadedDocuments = requiredTypes.every(t => docTypes.includes(t));
    formattedUser.documents = user.documents || [];
    // Bank / payment info
    formattedUser.bankAccount = user.bankAccount || null;
    formattedUser.hasPaymentMethod = !!(user.bankAccount && user.bankAccount.accountNumber);
    formattedUser.needsPaymentSetup = (user.complianceStatus === 'approved') && !formattedUser.hasPaymentMethod;
  }

  return formattedUser;
};