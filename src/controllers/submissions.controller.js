// src/controllers/submissions.controller.js
const submissionsService = require('../services/submissions.service');
const asyncHandler = require('../utils/asyncHandler');

const normaliseMenu = (menu) => {
  if (!menu) return [];
  if (Array.isArray(menu)) return menu;
  if (typeof menu === 'string') {
    return menu.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
};

exports.list = asyncHandler(async (req, res) => {
  const items = await submissionsService.listSubmissions(req.query.status);
  res.json({ data: items });
});

exports.get = asyncHandler(async (req, res) => {
  const item = await submissionsService.getSubmissionById(req.params.id);
  if (!item) return res.status(404).json({ error: { message: 'Submission not found' } });
  res.json({ data: item });
});

exports.create = asyncHandler(async (req, res) => {
  const payload = {
    restaurantName: req.body.restaurantName,
    category: req.body.category,
    location: req.body.location,
    priceRange: req.body.priceRange ?? '',
    recommendedMenu: normaliseMenu(req.body.recommendedMenu),
    review: req.body.review ?? '',
    submitterName: req.body.submitterName ?? '',
    submitterEmail: req.body.submitterEmail ?? '',
    status: 'pending',
  };

  const required = ['restaurantName', 'category', 'location'];
  const missing = required.find((k) => !payload[k]);
  if (missing) {
    res.status(400).json({ error: { message: `'${missing}' is required` } });
    return;
  }

  const created = await submissionsService.createSubmission(payload);
  res.status(201).json({ data: created });
});

exports.update = asyncHandler(async (req, res) => {
  // undefined 값 제거 - 실제로 전달된 필드만 업데이트
  const payload = {};
  if (req.body.restaurantName !== undefined) payload.restaurantName = req.body.restaurantName;
  if (req.body.category !== undefined) payload.category = req.body.category;
  if (req.body.location !== undefined) payload.location = req.body.location;
  if (req.body.priceRange !== undefined) payload.priceRange = req.body.priceRange;
  if (Array.isArray(req.body.recommendedMenu)) payload.recommendedMenu = req.body.recommendedMenu;
  if (req.body.review !== undefined) payload.review = req.body.review;
  if (req.body.submitterName !== undefined) payload.submitterName = req.body.submitterName;
  if (req.body.submitterEmail !== undefined) payload.submitterEmail = req.body.submitterEmail;
  if (req.body.status !== undefined) payload.status = req.body.status;

  const updated = await submissionsService.updateSubmission(req.params.id, payload);
  if (!updated) return res.status(404).json({ error: { message: 'Submission not found' } });
  res.json({ data: updated });
});

exports.remove = asyncHandler(async (req, res) => {
  const deleted = await submissionsService.deleteSubmission(req.params.id);
  if (!deleted) return res.status(404).json({ error: { message: 'Submission not found' } });
  res.status(204).send();
});