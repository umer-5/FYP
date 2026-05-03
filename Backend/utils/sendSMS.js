// import dotenv from "dotenv"
// dotenv.config()
// import twilio from 'twilio';

// const client = new twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
// const TWILIO_VERIFIED_TO = "+923285293773";

// const ROLE_LABELS = {
//   user: "User",
//   customer: "Customer",
//   driver: "Driver",
//   admin: "Admin",
// };

// const sanitizeText = (value = "") =>
//   String(value)
//     .replace(/\bundefined\b/gi, "")
//     .replace(/\bnull\b/gi, "")
//     .replace(/\s+/g, " ")
//     .trim();

// const buildDetailsLine = (details) => {
//   if (!details || typeof details !== "object") return "";

//   const entries = Object.entries(details)
//     .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "")
//     .map(([key, value]) => `${key}: ${sanitizeText(value)}`);

//   return entries.length ? entries.join(" | ") : "";
// };

// const normalizeArgs = (toOrPayload, message, options = {}) => {
//   if (typeof toOrPayload === "object" && toOrPayload !== null) {
//     return {
//       to: toOrPayload.to,
//       message: toOrPayload.message,
//       audience: toOrPayload.audience,
//       reference: toOrPayload.reference,
//       details: toOrPayload.details,
//       category: toOrPayload.category,
//     };
//   }

//   return {
//     to: toOrPayload,
//     message,
//     audience: options.audience,
//     reference: options.reference,
//     details: options.details,
//     category: options.category,
//   };
// };

// const composeMessage = ({ message, audience, reference, details, category }) => {
//   const cleanMessage = sanitizeText(message);
//   if (!cleanMessage) return "";

//   const role = ROLE_LABELS[String(audience || "").toLowerCase()] || null;
//   const cleanReference = sanitizeText(reference || "");
//   const detailLine = buildDetailsLine(details);
//   const categoryLabel = sanitizeText(category || "");

//   const segments = [
//     role ? `[SkyMove ${role}]` : "[SkyMove]",
//     categoryLabel ? `${categoryLabel}:` : "",
//     cleanMessage,
//     cleanReference ? `Ref: ${cleanReference}` : "",
//     detailLine,
//   ].filter(Boolean);

//   return sanitizeText(segments.join(" "));
// };

// const sendSMS = async (toOrPayload, message, options = {}) => {
//   try {
//     const payload = normalizeArgs(toOrPayload, message, options);
//     //  const to = sanitizeText(payload.to);
//     const to = TWILIO_VERIFIED_TO;
//     const body = composeMessage(payload);

//     if (!to) {
//       throw new Error("SMS recipient phone number is missing.");
//     }

//     if (!body) {
//       throw new Error("SMS body is empty after sanitization.");
//     }

//     await client.messages.create({
//       body,
//       from: process.env.TWILIO_PHONE,
//       to,
//     });
//   } catch (error) {
//     console.error("Failed to send SMS:", error);
//     throw new Error('SMS sending failed');
//   }
// };

// export default sendSMS;


import dotenv from "dotenv"
dotenv.config()
import twilio from 'twilio';

const client = new twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
const TWILIO_VERIFIED_TO = "+923285293773";

const ROLE_LABELS = {
  user: "User",
  customer: "Customer",
  driver: "Driver",
  admin: "Admin",
};

const sanitizeText = (value = "") =>
  String(value)
    .replace(/\bundefined\b/gi, "")
    .replace(/\bnull\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

const buildDetailsLine = (details) => {
  if (!details || typeof details !== "object") return "";

  const entries = Object.entries(details)
    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "")
    .map(([key, value]) => `${key}: ${sanitizeText(value)}`);

  return entries.length ? entries.join(" | ") : "";
};

const normalizeArgs = (toOrPayload, message, options = {}) => {
  if (typeof toOrPayload === "object" && toOrPayload !== null) {
    return {
      to: toOrPayload.to,
      message: toOrPayload.message,
      audience: toOrPayload.audience,
      reference: toOrPayload.reference,
      details: toOrPayload.details,
      category: toOrPayload.category,
    };
  }

  return {
    to: toOrPayload,
    message,
    audience: options.audience,
    reference: options.reference,
    details: options.details,
    category: options.category,
  };
};

const composeMessage = ({ message, audience, reference, details, category }) => {
  const cleanMessage = sanitizeText(message);
  if (!cleanMessage) return "";

  const role = ROLE_LABELS[String(audience || "").toLowerCase()] || null;
  const cleanReference = sanitizeText(reference || "");
  const detailLine = buildDetailsLine(details);
  const categoryLabel = sanitizeText(category || "");

  const segments = [
    role ? `[SkyMove ${role}]` : "[SkyMove]",
    categoryLabel ? `${categoryLabel}:` : "",
    cleanMessage,
    cleanReference ? `Ref: ${cleanReference}` : "",
    detailLine,
  ].filter(Boolean);

  return sanitizeText(segments.join(" "));
};

const sendSMS = async (toOrPayload, message, options = {}) => {
  try {
    const payload = normalizeArgs(toOrPayload, message, options);
    //  const to = sanitizeText(payload.to); For testing purposes we are using the verified to number instead of the phone number from the payload
    const to = TWILIO_VERIFIED_TO;
    const body = composeMessage(payload);

    if (!to) {
      return false; //for testing purposes we are returning false instead of throwing an error
    }

    if (!body) {
      return false; //for testing purposes we are returning false instead of throwing an error
    }

    console.log(body);

    await client.messages.create({
      body,
      from: process.env.TWILIO_PHONE,
      to,
    });
    return true; //for testing purposes we are returning true instead of throwing an error
  } catch (error) {
    // Keep SMS failures non-blocking so core flows continue.
    console.warn("Twilio SMS failed (suppressed):", error?.message || error);
    return false; //for testing purposes we are returning false instead of throwing an error
  }
};

export default sendSMS;