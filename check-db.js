// check-db.js - 데이터베이스 상태 확인 스크립트
require('dotenv').config();
const { connectDB, closeDB } = require('./src/config/db');
const Restaurant = require('./src/models/restaurant.model');
const Submission = require('./src/models/submission.model');

async function checkDatabase() {
  try {
    await connectDB(process.env.MONGODB_URI, process.env.DB_NAME);

    console.log('\n=== Submissions ===');
    const submissions = await Submission.find({}).lean();
    console.log(`Total: ${submissions.length}`);
    submissions.forEach(s => {
      console.log(`  ID: ${s.id}, Name: ${s.restaurantName}, Status: ${s.status}`);
    });

    console.log('\n=== Restaurants ===');
    const restaurants = await Restaurant.find({}).lean();
    console.log(`Total: ${restaurants.length}`);
    restaurants.forEach(r => {
      console.log(`  ID: ${r.id}, Name: ${r.name}, SubmissionID: ${r.submissionId || 'N/A'}`);
    });

    // 중복 체크
    console.log('\n=== Checking for Duplicates ===');
    const submissionIds = {};
    restaurants.forEach(r => {
      if (r.submissionId) {
        if (submissionIds[r.submissionId]) {
          console.log(`  ⚠️  DUPLICATE: submissionId ${r.submissionId} appears multiple times!`);
          console.log(`     - Restaurant ID: ${submissionIds[r.submissionId]} and ${r.id}`);
        } else {
          submissionIds[r.submissionId] = r.id;
        }
      }
    });

    const nameCount = {};
    restaurants.forEach(r => {
      nameCount[r.name] = (nameCount[r.name] || 0) + 1;
    });
    Object.entries(nameCount).forEach(([name, count]) => {
      if (count > 1) {
        console.log(`  ⚠️  DUPLICATE NAME: "${name}" appears ${count} times`);
      }
    });

    await closeDB();
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

checkDatabase();
