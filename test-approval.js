// test-approval.js - 승인 프로세스 테스트
require('dotenv').config();
const { connectDB, closeDB } = require('./src/config/db');
const submissionsService = require('./src/services/submissions.service');
const Restaurant = require('./src/models/restaurant.model');

async function testApproval() {
  try {
    await connectDB(process.env.MONGODB_URI, process.env.DB_NAME);

    console.log('\n=== Creating new submission ===');
    const submission = await submissionsService.createSubmission({
      restaurantName: '테스트 음식점',
      category: '한식',
      location: '서울',
      priceRange: '10000-20000',
      recommendedMenu: ['김치찌개'],
      review: '테스트',
      submitterName: '테스터',
      submitterEmail: 'test@test.com',
      status: 'pending'
    });
    console.log('Created submission:', submission.id, submission.restaurantName, submission.status);

    console.log('\n=== Before approval - checking restaurants ===');
    let restaurants = await Restaurant.find({}).lean();
    console.log(`Total restaurants: ${restaurants.length}`);
    const beforeCount = restaurants.length;

    console.log('\n=== Approving submission ===');
    const updated = await submissionsService.updateSubmission(submission.id, {
      status: 'approved'
    });
    console.log('Updated submission:', updated.id, updated.restaurantName, updated.status);

    console.log('\n=== After approval - checking restaurants ===');
    restaurants = await Restaurant.find({}).lean();
    console.log(`Total restaurants: ${restaurants.length}`);
    console.log(`New restaurants added: ${restaurants.length - beforeCount}`);

    restaurants.slice(beforeCount).forEach(r => {
      console.log(`  - ID: ${r.id}, Name: ${r.name}, SubmissionID: ${r.submissionId}`);
    });

    await closeDB();
  } catch (err) {
    console.error('Error:', err);
    await closeDB();
    process.exit(1);
  }
}

testApproval();
