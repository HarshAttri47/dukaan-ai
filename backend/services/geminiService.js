const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const routeIntent = async (userCommand, retries = 3) => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });

    const prompt = `
You are an AI assistant for an Indian Kirana shop management system called Dukaan-AI.
Your job is to analyze the shop owner's command (in Hindi or English) and return ONLY a valid JSON object.

The command can be one of three intents:
1. ADD - Adding a product to inventory
2. BILL - Generating a bill / selling items
3. POSTER - Creating a promotional poster

Rules:
- Return ONLY raw JSON. No explanation, no markdown, no backticks.
- For ADD intent, extract: name, category, price, stock_quantity, expiry_date (null if not mentioned)
- For BILL intent, extract an array of items with: name, quantity
- For POSTER intent, extract: title, description, discount

Examples:

Command: "Add 10 packets of Amul Milk at 26 rupees"
Response: {"intent":"ADD","data":{"name":"Amul Milk","category":"Dairy","price":26,"stock_quantity":10,"expiry_date":null}}

Command: "2 kg sugar 45 rupay mein becho"
Response: {"intent":"BILL","data":{"items":[{"name":"sugar","quantity":2}],"customer_name":null,"payment_mode":"cash"}}

Command: "Sell 3 Parle-G and 2 Amul Milk to Rajesh, he will pay by UPI"
Response: {"intent":"BILL","data":{"items":[{"name":"Parle-G","quantity":3},{"name":"Amul Milk","quantity":2}],"customer_name":"Rajesh","payment_mode":"upi"}}

Command: "Create a poster for 20% off on all dairy products"
Response: {"intent":"POSTER","data":{"title":"Special Offer on Dairy","description":"Get 20% off on all dairy products","discount":"20%"}}

Now process this command: "${userCommand}"
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const clean = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    return parsed;

  } catch (err) {
    if (err.status === 429 && retries > 0) {
      console.log(`Rate limited. Waiting 60 seconds before retry... (${retries} retries left)`);
      await new Promise(resolve => setTimeout(resolve, 60000));
      return routeIntent(userCommand, retries - 1);
    }
    throw err;
  }
};

const generatePoster = async (title, description, discount, shopName, retries = 3) => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });

    const prompt = `
Create a promotional poster text content for an Indian Kirana shop.
Shop Name: ${shopName}
Offer Title: ${title}
Description: ${description}
Discount: ${discount}

Return ONLY a JSON object with these fields:
- headline: catchy main headline (max 8 words)
- subheadline: supporting text (max 15 words)
- offer_text: the offer details
- footer: shop tagline or call to action
- suggested_colors: array of 2 hex color codes that suit the offer

No markdown, no explanation, just raw JSON.
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);

  } catch (err) {
    if (err.status === 429 && retries > 0) {
      console.log(`Rate limited. Waiting 60 seconds... (${retries} retries left)`);
      await new Promise(resolve => setTimeout(resolve, 60000));
      return generatePoster(title, description, discount, shopName, retries - 1);
    }
    throw err;
  }
};

module.exports = { routeIntent, generatePoster };