import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());

// Initialize Gemini API
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
  aiClient = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// API endpoint for AI Insights & Data Science Chat
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, contextData } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Invalid messages payload." });
    }

    if (!aiClient) {
      // Graceful fallback if API key is not yet set
      return res.json({
        text: "I am ready to analyze! Please make sure to configure your Google Gemini API key in Settings > Secrets. In the meantime, I can simulate suggestions: TV has the highest impact on sales, while Newspaper shows a minor negative correlation. Try maximizing TV and Radio budgets or use the Optimizer tab!"
      });
    }

    // Standard data grounding in system instructions
    const systemInstruction = `You are a Senior Predictive Marketing Analyst and expert Data Scientist (Simulated Python environment solver).
Your job is to explain, interpret, and optimize sales prediction models based on statistical regression.

The user is interacting with an interactive Sales Prediction Dashboard. Here is the current trained Multiple Linear Regression model context:
- Target Variable: ${contextData?.target || "Sales"}
- Intercept (b0): ${contextData?.intercept || "N/A"}
- Coefficients: ${JSON.stringify(contextData?.coefficients || {})}
- Metric R² (R-squared): ${contextData?.rSquared || "N/A"}
- Adjusted R²: ${contextData?.adjustedRSquared || "N/A"}
- Mean Squared Error (MSE): ${contextData?.meanSquaredError || "N/A"}
- Feature Importances: ${JSON.stringify(contextData?.featureImportance || {})}

And their current scenario values are:
${JSON.stringify(contextData?.currentScenarios || {})}

Provide insightful, actionable answers. Highlight the physical significance of coefficients (e.g. \"Every $1,000 spent on TV increases sales by X units, keeping other channels constant\").
If asked Python questions, give clean Python snippet suggestions utilizing scikit-learn (e.g. "import pandas as pd", "from sklearn.linear_model import LinearRegression", "model = LinearRegression()"), matching what is shown in standard Python notebooks.
Keep explanations concise, crisp, and business-focused.`;

    // Map client messages to `@google/genai` contents schema
    const contents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }],
    }));

    // Call Gemini API
    const response = await aiClient.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      },
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error in backend:", error);
    res.status(500).json({
      error: "Error communicating with Gemini model.",
      details: error.message || String(error),
    });
  }
});

// Configure Vite or Static Assets handling
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode with static file hosting...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express Server listening on http://0.0.0.0:${PORT}`);
  });
}

setupServer().catch((err) => {
  console.error("Failed to start server:", err);
});
