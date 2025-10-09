// src/services/submissions.service.js
const Submission = require('../models/submission.model');
const Restaurant = require('../models/restaurant.model');

async function getNextSubmissionId() {
  const max = await Submission.findOne().sort('-id').select('id').lean();
  return (max?.id || 0) + 1;
}

async function getNextRestaurantId() {
  const max = await Restaurant.findOne().sort('-id').select('id').lean();
  return (max?.id || 0) + 1;
}

async function listSubmissions(status) {
  const filter = status ? { status } : {};
  return await Submission.find(filter).sort({ createdAt: -1 }).lean();
}

async function getSubmissionById(id) {
  const numericId = Number(id);
  return await Submission.findOne({ id: numericId }).lean();
}

async function createSubmission(payload) {
  const nextId = await getNextSubmissionId();
  const doc = await Submission.create({ id: nextId, ...payload });
  return doc.toObject();
}

async function updateSubmission(id, payload) {
  const numericId = Number(id);

  // 기존 submission 조회
  const existingSubmission = await Submission.findOne({ id: numericId }).lean();
  if (!existingSubmission) {
    return null;
  }

  const oldStatus = existingSubmission.status;
  const newStatus = payload.status !== undefined ? payload.status : oldStatus;

  // 상태가 실제로 변경되었고, status 필드가 payload에 포함된 경우에만 처리
  if (payload.status !== undefined && oldStatus !== newStatus) {
    if (newStatus === 'approved' && oldStatus !== 'approved') {
      // approved로 변경: Restaurant에 추가 (중복 확인)
      const existingRestaurant = await Restaurant.findOne({ submissionId: numericId }).lean();

      if (!existingRestaurant) {
        const restaurantId = await getNextRestaurantId();

        // submission 데이터로 restaurant 생성
        await Restaurant.create({
          id: restaurantId,
          name: existingSubmission.restaurantName,
          category: existingSubmission.category,
          location: existingSubmission.location,
          priceRange: existingSubmission.priceRange || '정보 없음',
          rating: 0,
          description: existingSubmission.review || '',
          recommendedMenu: existingSubmission.recommendedMenu || [],
          likes: 0,
          image: '',
          submissionId: numericId  // submission과 연결
        });
      }
    } else if (oldStatus === 'approved' && newStatus !== 'approved') {
      // approved에서 다른 상태로 변경: Restaurant에서 삭제
      await Restaurant.findOneAndDelete({ submissionId: numericId });
    }
  }

  // submission 업데이트 (Restaurant 처리 후)
  const updated = await Submission.findOneAndUpdate(
    { id: numericId },
    { $set: payload },
    { new: true, runValidators: true, lean: true }
  );

  return updated;
}

async function deleteSubmission(id) {
  const numericId = Number(id);
  const submission = await Submission.findOne({ id: numericId }).lean();

  if (submission && submission.status === 'approved') {
    // approved된 submission을 삭제할 때 Restaurant도 함께 삭제
    await Restaurant.findOneAndDelete({ submissionId: numericId });
  }

  return await Submission.findOneAndDelete({ id: numericId }).lean();
}

module.exports = {
  listSubmissions,
  getSubmissionById,
  createSubmission,
  updateSubmission,
  deleteSubmission,
};