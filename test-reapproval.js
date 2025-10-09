// test-reapproval.js - 이미 approved된 submission 재승인 테스트
require('dotenv').config();
const { connectDB, closeDB } = require('./src/config/db');
const submissionsService = require('./src/services/submissions.service');
const Restaurant = require('./src/models/restaurant.model');

async function testReapproval() {
  try {
    await connectDB(process.env.MONGODB_URI, process.env.DB_NAME);

    console.log('\n=== Testing re-approval of submission ID 1 ===');

    console.log('\n1. Current state:');
    const before = await submissionsService.getSubmissionById(1);
    console.log(`   Submission: ID=${before.id}, Name=${before.restaurantName}, Status=${before.status}`);

    let restaurants = await Restaurant.find({ submissionId: 1 }).lean();
    console.log(`   Restaurants with submissionId=1: ${restaurants.length}`);

    console.log('\n2. Total restaurants before:');
    let allRestaurants = await Restaurant.find({}).lean();
    console.log(`   Total: ${allRestaurants.length}`);

    console.log('\n3. Approving (already approved -> approved):');
    await submissionsService.updateSubmission(1, { status: 'approved' });

    console.log('\n4. Total restaurants after:');
    allRestaurants = await Restaurant.find({}).lean();
    console.log(`   Total: ${allRestaurants.length}`);

    restaurants = await Restaurant.find({ submissionId: 1 }).lean();
    console.log(`   Restaurants with submissionId=1: ${restaurants.length}`);
    if (restaurants.length > 0) {
      restaurants.forEach(r => {
        console.log(`     - ID: ${r.id}, Name: ${r.name}`);
      });
    }

    await closeDB();
  } catch (err) {
    console.error('Error:', err);
    await closeDB();
    process.exit(1);
  }
}

testReapproval();
