import express from "express";
import multer from "multer";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import OpenAI from "openai";

const app = express();
const upload = multer({ dest: "uploads/" });

app.use(cors());
app.use(express.json());

// =======================================
// FIX: Correct path resolution for static
// =======================================
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve static files (CSS, JS, HTML, IMAGES)
app.use(express.static(__dirname));

console.log("Static folder path:", __dirname);

// Redirect root to main app
app.get("/", (req, res) => {
  res.redirect("/main/index.html");
});

// ===============================
// 🔑 INSERT YOUR OPENAI API KEY
// ===============================
const client = new OpenAI({
  apiKey: "YOUR_OPENAI_API_KEY"
});

// ===============================
// 📌 ROUTE — Upload + AI Schedule
// ===============================
app.post("/api/generate-schedule", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded." });
    }

    const filePath = req.file.path;
    const fileData = fs.readFileSync(filePath, { encoding: "base64" });

    console.log("📸 File received:", req.file.originalname);

    const result = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are UniLife.AI — an expert timetable analyzer."
        },
        {
          role: "user",
          content: [
            { type: "text", text: "Extract timetable from this image." },
            {
              type: "image_url",
              image_url: `data:image/png;base64,${fileData}`
            }
          ]
        }
      ]
    });

    const aiSchedule = result.choices[0].message.content;

    fs.unlinkSync(filePath);

    res.json({ success: true, schedule: aiSchedule });

  } catch (err) {
    console.error("❌ AI Error:", err);
    res.status(500).json({ success: false, message: "AI error", error: err.message });
  }
});

// ===============================
// 🚀 START SERVER
// ===============================
const PORT = 3000;

app.listen(PORT, () => {
  console.log(`🔥 UniLife AI Server running at http://localhost:${PORT}`);
});
