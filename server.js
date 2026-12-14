require("dotenv").config();
const express = require("express");
const twilio = require("twilio");
const fs = require("fs");
const path = require("path");

const app = express();
const DB = path.join(__dirname, "messages.json");
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(__dirname));

function readMessages() {
  try { return JSON.parse(fs.readFileSync(DB, "utf8")); }
  catch { return []; }
}
function saveMessages(items) {
  fs.writeFileSync(DB, JSON.stringify(items, null, 2));
}
function validPhone(phone) {
  return typeof phone === "string" && /^\+[1-9]\d{7,14}$/.test(phone);
}
function client() {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_PHONE_NUMBER) {
    throw new Error("Konfigurimi Twilio mungon në .env");
  }
  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

// Historiku i komunikimeve
app.get("/api/messages", (req, res) => res.json(readMessages()));

// Dërgimi i SMS nga trajneri/drejtori/prindi
app.post("/api/messages", async (req, res) => {
  try {
    const { sender, player, phone, category, message } = req.body;
    if (!sender || !player || !category || !message || !validPhone(phone)) {
      return res.status(400).json({ error: "Plotësoni fushat dhe përdorni numër ndërkombëtar, p.sh. +383..." });
    }
    if (message.length > 1200) return res.status(400).json({ error: "Mesazhi është tepër i gjatë." });

    const result = await client().messages.create({
      body: `Ardhmeria Academy | ${category} | ${player}\n${message}`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phone
    });
    const items = readMessages();
    items.push({
      id: result.sid, sender, player, phone, category, message,
      status: "Në pritje", direction: "outgoing", date: new Date().toISOString()
    });
    saveMessages(items);
    res.json({ success: true, sid: result.sid });
  } catch (err) {
    console.error("SMS send error:", err.message);
    res.status(500).json({ error: "SMS nuk u dërgua. Kontrolloni konfigurimin dhe llogarinë SMS." });
  }
});

// SMS hyrëse nga prindi. Konfiguro këtë URL në Twilio si Incoming Message webhook.
app.post("/webhooks/sms", (req, res) => {
  try {
    // Për prodhim duhet verifikuar edhe nënshkrimi Twilio përpara ruajtjes së kërkesës.
    const from = req.body.From;
    const body = req.body.Body;
    if (!validPhone(from) || !body) return res.status(400).send("Invalid SMS");

    const items = readMessages();
    const previous = [...items].reverse().find(m => m.phone === from);
    items.push({
      id: "in-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      sender: "Prindi",
      player: previous?.player || "Lojtar i paidentifikuar",
      phone: from,
      category: "Përgjigje nga prindi",
      message: body,
      status: "Në shqyrtim",
      direction: "incoming",
      date: new Date().toISOString()
    });
    saveMessages(items);

    if (process.env.COACH_PHONE && validPhone(process.env.COACH_PHONE)) {
      client().messages.create({
        body: `Ardhmeria Academy: Prindi ${from} u përgjigj: ${body}`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: process.env.COACH_PHONE
      }).catch(e => console.error("Coach notification error:", e.message));
    }

    const twiml = new twilio.twiml.MessagingResponse();
    res.type("text/xml").send(twiml.toString());
  } catch (err) {
    console.error("Incoming SMS error:", err.message);
    res.status(500).send("Webhook error");
  }
});

app.patch("/api/messages/:id/status", (req, res) => {
  const allowed = ["Në pritje", "Në shqyrtim", "E zgjidhur"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ error: "Status i pavlefshëm." });
  const items = readMessages();
  const item = items.find(m => m.id === req.params.id);
  if (!item) return res.status(404).json({ error: "Mesazhi nuk u gjet." });
  item.status = req.body.status;
  saveMessages(items);
  res.json({ success: true });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Ardhmeria Academy: http://localhost:${port}`));
