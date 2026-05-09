import mongoose from 'mongoose';
import Customer from '../models/customer.js';

const BOOKING_TEMPLATE_SERVICE_TYPES = ['airport', 'city-to-city', 'rent-a-car'];
const PAYMENT_METHODS = ['Cash', 'Card', 'Online'];
const MAX_EXTRA_FIELDS_JSON = 24000;

const sanitizeExtraFields = (value) => {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'object' || Array.isArray(value)) return undefined;
  try {
    const json = JSON.stringify(value);
    if (json.length > MAX_EXTRA_FIELDS_JSON) return undefined;
  } catch {
    return undefined;
  }
  return { ...value };
};

const pickTemplateBody = (body, { partial } = { partial: false }) => {
  const out = {};
  if (!body || typeof body !== 'object') return out;

  if (body.label !== undefined) {
    const label = typeof body.label === 'string' ? body.label.trim() : '';
    if (label) out.label = label;
    else if (!partial) throw new Error('INVALID_LABEL');
  }

  if (body.serviceType !== undefined) {
    if (!BOOKING_TEMPLATE_SERVICE_TYPES.includes(body.serviceType)) throw new Error('INVALID_SERVICE_TYPE');
    out.serviceType = body.serviceType;
  }

  ['pickupLocation', 'dropoffLocation', 'vehicleType', 'note', 'passengerName', 'passengerPhone'].forEach((key) => {
    if (body[key] !== undefined) {
      out[key] = body[key] === null || body[key] === '' ? '' : String(body[key]).trim();
    }
  });

  if (body.passengers !== undefined) {
    if (body.passengers === null || body.passengers === '') {
      out.passengers = undefined;
    } else {
      const n = Number(body.passengers);
      if (Number.isFinite(n) && n >= 0) out.passengers = Math.floor(n);
    }
  }

  if (body.paymentMethod !== undefined) {
    out.paymentMethod = PAYMENT_METHODS.includes(body.paymentMethod) ? body.paymentMethod : 'Online';
  }

  if (body.extraFields !== undefined) {
    const sanitized = sanitizeExtraFields(body.extraFields);
    out.extraFields = sanitized;
  }

  return out;
};

export const getCustomerProfile = async (req, res) => {
  try {
    const customer = await Customer.findById(req.user._id);
    res.status(200).json(customer);
  } catch (err) {
    console.error('Fetch customer error:', err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

export const updateCustomerProfile = async (req, res) => {
  try {
    const updated = await Customer.findByIdAndUpdate(
      req.user._id,
      req.body,
      { new: true }
    );
    res.status(200).json(updated);
  } catch (err) {
    console.error('Update customer error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

export const getBookingTemplates = async (req, res) => {
  try {
    const customer = await Customer.findById(req.user._id).select("bookingTemplates");
    const raw = customer?.bookingTemplates || [];
    const data = raw.filter((t) => t.serviceType !== 'recreational-trip');
    res.status(200).json({ success: true, data });
  } catch (err) {
    console.error("Fetch templates error:", err);
    res.status(500).json({ success: false, error: "Failed to fetch booking templates" });
  }
};

const normLoc = (s) => String(s || '').trim().toLowerCase();

const isSamePickupDropoff = (pickup, dropoff) => {
  const a = normLoc(pickup);
  const b = normLoc(dropoff);
  return Boolean(a && b && a === b);
};

const allowsSamePickupDropoff = (serviceType) => serviceType === 'rent-a-car';

const hasDuplicateTemplate = (templates, payload, { excludeId } = {}) => {
  const p = normLoc(payload.pickupLocation);
  const d = normLoc(payload.dropoffLocation);
  const v = String(payload.vehicleType || '').trim();
  return templates.some((t) => {
    if (excludeId && String(t._id) === String(excludeId)) return false;
    return (
      t.serviceType === payload.serviceType &&
      normLoc(t.pickupLocation) === p &&
      normLoc(t.dropoffLocation) === d &&
      String(t.vehicleType || '').trim() === v
    );
  });
};

const finalizeBookingTemplatePayload = (payload) => {
  const out = { ...payload };
  if (out.note === undefined || out.note === null) out.note = '';
  else out.note = String(out.note).trim();
  out.paymentMethod = PAYMENT_METHODS.includes(out.paymentMethod) ? out.paymentMethod : 'Online';
  if (out.passengerName === undefined || out.passengerName === null) out.passengerName = '';
  else out.passengerName = String(out.passengerName).trim();
  if (out.passengerPhone === undefined || out.passengerPhone === null) out.passengerPhone = '';
  else out.passengerPhone = String(out.passengerPhone).trim();
  if (out.passengers !== undefined && out.passengers !== null) {
    const n = Number(out.passengers);
    out.passengers = Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
  }
  if (!Number.isFinite(out.passengers)) delete out.passengers;
  delete out.extraFields;
  return out;
};

export const createBookingTemplate = async (req, res) => {
  try {
    let payload;
    try {
      payload = pickTemplateBody(req.body, { partial: false });
    } catch (e) {
      const msg =
        e.message === 'INVALID_LABEL'
          ? 'label is required'
          : e.message === 'INVALID_SERVICE_TYPE'
            ? 'Invalid serviceType'
            : 'Invalid template payload';
      return res.status(400).json({ success: false, error: msg });
    }

    if (!payload.label || !payload.serviceType) {
      return res.status(400).json({ success: false, error: 'label and serviceType are required' });
    }

    const pickup = String(payload.pickupLocation || '').trim();
    const dropoff = String(payload.dropoffLocation || '').trim();
    const rentACar = payload.serviceType === 'rent-a-car';
    if (!pickup || (!rentACar && !dropoff)) {
      return res.status(400).json({
        success: false,
        error: rentACar ? 'Pickup location is required' : 'Pickup and drop-off locations are required',
      });
    }
    if (!allowsSamePickupDropoff(payload.serviceType) && isSamePickupDropoff(pickup, dropoff)) {
      return res.status(400).json({ success: false, error: 'Pickup and drop-off cannot be the same' });
    }

    if (!String(payload.vehicleType || '').trim()) {
      return res.status(400).json({ success: false, error: 'Vehicle type is required' });
    }

    payload = finalizeBookingTemplatePayload(payload);

    const customer = await Customer.findById(req.user._id);
    if (hasDuplicateTemplate(customer.bookingTemplates, payload)) {
      return res.status(400).json({
        success: false,
        error: 'A template with the same locations and vehicle type already exists',
      });
    }

    customer.bookingTemplates.push(payload);
    await customer.save();

    res.status(201).json({ success: true, data: customer.bookingTemplates });
  } catch (err) {
    console.error("Create template error:", err);
    res.status(500).json({ success: false, error: "Failed to create booking template" });
  }
};

export const updateBookingTemplate = async (req, res) => {
  try {
    const { templateId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(templateId)) {
      return res.status(400).json({ success: false, error: 'Invalid template id' });
    }

    let patch;
    try {
      patch = pickTemplateBody(req.body || {}, { partial: true });
    } catch (e) {
      return res.status(400).json({
        success: false,
        error: e.message === 'INVALID_SERVICE_TYPE' ? 'Invalid serviceType' : 'Invalid template payload',
      });
    }

    const customer = await Customer.findById(req.user._id);
    const template = customer.bookingTemplates.id(templateId);
    if (!template) {
      return res.status(404).json({ success: false, error: "Template not found" });
    }

    const mergedSvc = patch.serviceType !== undefined ? patch.serviceType : template.serviceType;
    const mergedPickup =
      patch.pickupLocation !== undefined ? patch.pickupLocation : template.pickupLocation;
    const mergedDropoff =
      patch.dropoffLocation !== undefined ? patch.dropoffLocation : template.dropoffLocation;
    const mergedVehicle =
      patch.vehicleType !== undefined ? patch.vehicleType : template.vehicleType;
    const mergedLabel = patch.label !== undefined ? patch.label : template.label;
    const mergedNote = patch.note !== undefined ? patch.note : template.note;
    const mergedPassengerName =
      patch.passengerName !== undefined ? patch.passengerName : template.passengerName;
    const mergedPassengerPhone =
      patch.passengerPhone !== undefined ? patch.passengerPhone : template.passengerPhone;
    const mergedPassengers =
      patch.passengers !== undefined ? patch.passengers : template.passengers;

    const pickup = String(mergedPickup || '').trim();
    const dropoff = String(mergedDropoff || '').trim();
    if (
      pickup &&
      dropoff &&
      !allowsSamePickupDropoff(mergedSvc) &&
      isSamePickupDropoff(pickup, dropoff)
    ) {
      return res.status(400).json({ success: false, error: 'Pickup and drop-off cannot be the same' });
    }

    if (mergedSvc === 'recreational-trip') {
      return res.status(400).json({
        success: false,
        error: 'Recreational trip booking templates are no longer supported.',
      });
    }

    const mergedPayload = finalizeBookingTemplatePayload({
      serviceType: mergedSvc,
      pickupLocation: mergedPickup,
      dropoffLocation: mergedDropoff,
      vehicleType: mergedVehicle,
      label: mergedLabel,
      note: mergedNote,
      passengerName: mergedPassengerName,
      passengerPhone: mergedPassengerPhone,
      passengers: mergedPassengers,
      paymentMethod: template.paymentMethod,
    });

    if (hasDuplicateTemplate(customer.bookingTemplates, mergedPayload, { excludeId: templateId })) {
      return res.status(400).json({
        success: false,
        error: 'Another template already uses these locations and vehicle type',
      });
    }

    Object.assign(template, mergedPayload);
    await customer.save();
    res.status(200).json({ success: true, data: customer.bookingTemplates });
  } catch (err) {
    console.error("Update template error:", err);
    res.status(500).json({ success: false, error: "Failed to update booking template" });
  }
};

export const deleteBookingTemplate = async (req, res) => {
  try {
    const { templateId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(templateId)) {
      return res.status(400).json({ success: false, error: 'Invalid template id' });
    }

    const customer = await Customer.findById(req.user._id);
    const template = customer.bookingTemplates.id(templateId);
    if (!template) {
      return res.status(404).json({ success: false, error: "Template not found" });
    }

    template.deleteOne();
    await customer.save();
    res.status(200).json({ success: true, data: customer.bookingTemplates });
  } catch (err) {
    console.error("Delete template error:", err);
    res.status(500).json({ success: false, error: "Failed to delete booking template" });
  }
};
