// tests/submissions.integration.test.js
const request = require('supertest');
const createApp = require('../src/app');
const Submission = require('../src/models/submission.model');
const Restaurant = require('../src/models/restaurant.model');

let app;

beforeAll(() => {
  app = createApp();
});

beforeEach(async () => {
  // 테스트 전 데이터 정리
  await Submission.deleteMany({});
  await Restaurant.deleteMany({});
});

describe('Submission to Restaurant Integration', () => {
  test('승인 시 Restaurant가 한 번만 생성되어야 함', async () => {
    // 1. Submission 생성 (pending 상태)
    const createRes = await request(app)
      .post('/api/submissions')
      .send({
        restaurantName: '테스트 음식점',
        category: '한식',
        location: '서울',
        priceRange: '10000-20000',
        recommendedMenu: ['김치찌개', '된장찌개'],
        review: '맛있어요',
        submitterName: '테스터',
        submitterEmail: 'test@test.com'
      });

    expect(createRes.status).toBe(201);
    const submissionId = createRes.body.data.id;

    // 2. Restaurant가 아직 없는지 확인
    let restaurants = await Restaurant.find({}).lean();
    expect(restaurants.length).toBe(0);

    // 3. 승인으로 변경
    const updateRes = await request(app)
      .put(`/api/submissions/${submissionId}`)
      .send({ status: 'approved' });

    expect(updateRes.status).toBe(200);

    // 4. Restaurant가 정확히 하나만 생성되었는지 확인
    restaurants = await Restaurant.find({}).lean();
    expect(restaurants.length).toBe(1);
    expect(restaurants[0].name).toBe('테스트 음식점');
    expect(restaurants[0].submissionId).toBe(submissionId);
  });

  test('승인 후 거절로 변경 시 Restaurant가 삭제되어야 함', async () => {
    // 1. Submission 생성 및 승인
    const createRes = await request(app)
      .post('/api/submissions')
      .send({
        restaurantName: '테스트 음식점2',
        category: '중식',
        location: '부산'
      });

    const submissionId = createRes.body.data.id;

    await request(app)
      .put(`/api/submissions/${submissionId}`)
      .send({ status: 'approved' });

    // 2. Restaurant가 생성되었는지 확인
    let restaurants = await Restaurant.find({}).lean();
    expect(restaurants.length).toBe(1);

    // 3. 거절로 변경
    await request(app)
      .put(`/api/submissions/${submissionId}`)
      .send({ status: 'rejected' });

    // 4. Restaurant가 삭제되었는지 확인
    restaurants = await Restaurant.find({}).lean();
    expect(restaurants.length).toBe(0);
  });

  test('같은 submission을 여러 번 승인해도 Restaurant는 하나만 생성되어야 함', async () => {
    // 1. Submission 생성
    const createRes = await request(app)
      .post('/api/submissions')
      .send({
        restaurantName: '테스트 음식점3',
        category: '일식',
        location: '대구'
      });

    const submissionId = createRes.body.data.id;

    // 2. 첫 번째 승인
    await request(app)
      .put(`/api/submissions/${submissionId}`)
      .send({ status: 'approved' });

    let restaurants = await Restaurant.find({}).lean();
    expect(restaurants.length).toBe(1);

    // 3. 다시 승인 (이미 approved 상태)
    await request(app)
      .put(`/api/submissions/${submissionId}`)
      .send({ status: 'approved' });

    // 4. 여전히 하나만 있어야 함
    restaurants = await Restaurant.find({}).lean();
    expect(restaurants.length).toBe(1);
  });
});
