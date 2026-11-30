// src/controllers/equipmentController.js
import prisma from '../config/db.js';

// All equipment types, optionally filtered: /api/equipment?category=Imaging
export const listEquipment = async (req, res) => {
  const { category } = req.query;

  const items = await prisma.equipment.findMany({
    where: category
      ? { category: { equals: category.trim(), mode: 'insensitive' } }
      : {},
    orderBy: { name: 'asc' },
  });

  res.json(items);
};

// A verified hospital adds a new equipment type. Input was checked by
// validateCreateEquipment.
export const createEquipment = async (req, res) => {
  const { name, category } = req.body;

  // Only verified hospitals may add to the shared list
  const hospital = await prisma.hospital.findUnique({
    where: { id: req.user.hospitalId },
  });
  if (!hospital || !hospital.verified) {
    return res.status(403).json({
      error: 'Your hospital must be verified before it can add equipment',
    });
  }

  // Stops "oxygen cylinder" and "Oxygen Cylinder" becoming two items
  const existing = await prisma.equipment.findFirst({
    where: { name: { equals: name, mode: 'insensitive' } },
  });
  if (existing) {
    return res.status(409).json({
      error: 'That equipment is already on the list',
      equipment: existing, // the page can use this one instead
    });
  }

  const equipment = await prisma.equipment.create({ data: { name, category } });
  res.status(201).json(equipment);
};