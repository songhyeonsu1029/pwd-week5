// test-pending-to-approved.js - pending에서 approved로 변경 시나리오 테스트
require('dotenv').config();
const { connectDB, closeDB } = require('./src/config/db');
const submissionsService = require('./src/services/submissions.service');
const Restaurant = require('./src/models/restaurant.model');

async function testPendingToApproved() {
  try {
    await connectDB(process.env.MONGODB_URI, process.env.DB_NAME);

    console.log('\n=== Creating pending submission ===');
    const submission = await submissionsService.createSubmission({
      restaurantName: '중복테스트 음식점',
      category: '중식',
      location: '부산',
      priceRange: '20000-30000',
      recommendedMenu: ['짜장면', '짬뽕'],
      review: '중복 테스트',
      submitterName: '테스터2',
      submitterEmail: 'test2@test.com',
      status: 'pending'
    });
    console.log(`Created submission: ID=${submission.id}, Status=${submission.status}`);

    console.log('\n=== Before approval ===');
    let restaurants = await Restaurant.find({}).lean();
    console.log(`Total restaurants: ${restaurants.length}`);
    const beforeCount = restaurants.length;

    console.log('\n=== First approval (pending -> approved) ===');
    await submissionsService.updateSubmission(submission.id, { status: 'approved' });

    restaurants = await Restaurant.find({}).lean();
    console.log(`Total restaurants: ${restaurants.length}`);
    console.log(`Added: ${restaurants.length - beforeCount}`);

    const newRestaurants = await Restaurant.find({ submissionId: submission.id }).lean();
    console.log(`Restaurants with submissionId=${submission.id}: ${newRestaurants.length}`);
    newRestaurants.forEach(r => {
      console.log(`  - Restaurant ID: ${r.id}, Name: ${r.name}`);
    });

    console.log('\n=== Second approval call (approved -> approved) ===');
    const beforeSecond = restaurants.length;
    await submissionsService.updateSubmission(submission.id, { status: 'approved' });

    restaurants = await Restaurant.find({}).lean();
    console.log(`Total restaurants: ${restaurants.length}`);
    console.log(`Added: ${restaurants.length - beforeSecond}`);

    await closeDB();
  } catch (err) {
    console.error('Error:', err);
    await closeDB();
    process.exit(1);
  }
}

testPendingToApproved();
