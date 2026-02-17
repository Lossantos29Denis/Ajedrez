const axios = require('axios');
require('dotenv').config();

const API_URL = process.env.API_URL || process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

async function run() {
  try {
    let playerId = process.argv[2];

    console.log('API URL:', API_URL);

    // If no playerId provided, create a test user via /api/auth/register
    if (!playerId) {
      const username = `test_auto_${Date.now()}`;
      const password = 'test123456';
      const email = `test_${Date.now()}@example.com`;

      console.log('No playerId provided — creating test user:', username);
      const regResp = await axios.post(`${API_URL}/api/auth/register`, {
        username,
        password,
        email,
      }, { headers: { 'Content-Type': 'application/json' } });

      if (regResp.data && regResp.data.success && regResp.data.user) {
        playerId = regResp.data.user.player_id;
        console.log('Created user with player_id:', playerId);
      } else {
        throw new Error('Failed to create test user');
      }
    }

    console.log('Using playerId:', playerId);

    // 1) Submit a test score
    const submitResp = await axios.post(`${API_URL}/api/leaderboard2048/submit-score`, {
      playerId,
      score: 1234,
      highestTile: 512,
      movesCount: 120,
      won: false,
      duration: 300,
    }, { headers: { 'Content-Type': 'application/json' } });

    console.log('Submit response:', submitResp.data);

    // 2) Fetch user stats
    const userResp = await axios.get(`${API_URL}/api/leaderboard2048/user/${playerId}`);
    console.log('User stats response:', userResp.data);

    // 3) Fetch global leaderboard (first 20)
    const globalResp = await axios.get(`${API_URL}/api/leaderboard2048/global?limit=20&offset=0`);
    console.log('Global leaderboard sample:', (globalResp.data && globalResp.data.data) ? globalResp.data.data.leaderboard.slice(0,10) : globalResp.data);

    console.log('Test script finished successfully');
  } catch (err) {
    if (err.response) {
      console.error('Error response from API:', err.response.status, err.response.data);
    } else {
      console.error('Request error:', err.message);
    }
    process.exit(1);
  }
}

run();
