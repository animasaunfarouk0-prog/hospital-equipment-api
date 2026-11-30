// src/middlewares/equipmentMiddleware.js

// Optional filter: GET /api/equipment?category=Imaging
export const validateEquipmentQuery = (req, res, next) => {
  const { category } = req.query;

  if (category !== undefined && (typeof category !== 'string' || !category.trim())) {
    return res.status(400).json({ error: 'Category must be text' });
  }
  next();
};

// Checks and cleans the body of POST /api/equipment
export const validateCreateEquipment = (req, res, next) => {
  const { name, category } = req.body ?? {};

  if (typeof name !== 'string') {
    return res.status(400).json({ error: 'Equipment name is required' });
  }

  // Trim and collapse extra spaces: "  Infusion   Pump " -> "Infusion Pump"
  const cleanName = name.trim().replace(/\s+/g, ' ');

  if (cleanName.length < 2 || cleanName.length > 60) {
    return res.status(400).json({ error: 'Name must be between 2 and 60 characters' });
  }
  if (!/^[\p{L}\p{N} ()\-/.,&']+$/u.test(cleanName)) {
    return res.status(400).json({ error: 'Name contains characters that are not allowed' });
  }

  if (category != null && (typeof category !== 'string' || category.trim().length > 40)) {
    return res.status(400).json({ error: 'Category must be text of 40 characters or less' });
  }

  req.body.name = cleanName;
  req.body.category = category ? category.trim() : null;
  next();
};