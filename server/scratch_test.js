const axios = require('axios');

async function test() {
  try {
    const res = await axios.get('http://localhost:5000/api/hr/notifications', {
      headers: {
        Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI4MjFhMzZmYS0yYTljLTQ4ODgtODEyYS0xYjEyMWIxMzRhYWYiLCJ2ZXJpZmllZFRlbmFudElkIjoiNWFmMjljMGMtNDhlMi00NDAzLTg0YTktZWI5NjI3YzQ1ODE3Iiwicm9sZSI6IkhSIiwiaWF0IjoxNzgxNDYzMDA5LCJleHAiOjE3ODE1MDYyMDl9.p4s-iaF8Q-U2BAbfWiuO6gV9H1Cno8ODHOi5YgMZfXY'
      }
    });
    console.log("Success:", res.data);
  } catch (err) {
    console.error("Error status:", err.response?.status);
    console.error("Error data:", err.response?.data);
  }
}

test();
