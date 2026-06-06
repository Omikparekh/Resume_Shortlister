const axios = require('axios');

async function test() {
  try {
    const res = await axios.get('http://localhost:5000/api/hr/interviews', {
      headers: {
        Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJlY2M1Yjk5MC05MTk1LTRlNGUtYTNmMi0yMDU2YThjZDUyOGYiLCJ2ZXJpZmllZFRlbmFudElkIjoiODE0MzU4MTAtMmRjMC00YWFlLTg1MTUtZjlmZjM4OWNjMzgzIiwicm9sZSI6IkhSIiwiaWF0IjoxNzgwNzU1NTE3LCJleHAiOjE3ODA3OTg3MTd9.wuOzRUfWh81V7SaJ1nRMRuciDJ3IpLF0WH0wPdTTLGA'
      }
    });
    console.log("Success:", res.data);
  } catch (err) {
    console.error("Failed:", err.response ? err.response.data : err.message);
  }
}
test();
