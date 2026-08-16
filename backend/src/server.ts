import "dotenv/config";
import { app } from "./app.js";

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, () => {
  console.log(`🚀 Health Tracking Backend Server running on http://localhost:${PORT}`);
  console.log(`📡 Health endpoint: http://localhost:${PORT}/api/health`);
  console.log(`📋 Habits API: http://localhost:${PORT}/api/habits`);
});
