const twilio = require('twilio');
require('dotenv').config();

const client = twilio(
  process.env.TWILIO_API_KEY,
  process.env.TWILIO_API_SECRET,
  { accountSid: process.env.TWILIO_ACCOUNT_SID }
);

const sendWhatsAppMessage = async (to, message) => {
  try {
    const response = await client.messages.create({
      from: process.env.TWILIO_WHATSAPP_FROM,
      to: `whatsapp:+91${to}`,
      body: message
    });
    return { success: true, sid: response.sid };
  } catch (err) {
    console.error('WhatsApp error:', err.message);
    return { success: false, error: err.message };
  }
};

const sendBillMessage = (bill, shopName) => {
  let itemsList = '';
  bill.items.forEach(item => {
    itemsList += `  • ${item.product_name} x${item.quantity} = ₹${item.subtotal}\n`;
  });

  const message = `
🛍️ *${shopName}*
──────────────────
*Bill Receipt #${bill.bill_id}*

👤 Customer: ${bill.customer_name}
📅 Date: ${new Date().toLocaleDateString('en-IN')}

*Items:*
${itemsList}
──────────────────
Subtotal: ₹${bill.subtotal}
GST (5%): ₹${bill.gst_amount}
*Total: ₹${bill.total_amount}*

💳 Payment: ${bill.payment_mode.toUpperCase()}
${bill.payment_mode === 'udhar' ? '⚠️ Amount due within 30 days' : '✅ Payment received'}

Thank you for shopping with us! 🙏
  `.trim();

  return message;
};

const sendUdharReminder = (udhar, shopName) => {
  const message = `
🔔 *Payment Reminder*
──────────────────
*${shopName}*

Dear ${udhar.customer_name},

You have a pending payment of *₹${udhar.amount - udhar.paid_amount}*

📅 Due date: ${new Date(udhar.due_date).toLocaleDateString('en-IN')}

Please clear your dues at the earliest.

Thank you! 🙏
  `.trim();

  return message;
};

const sendLowStockAlert = (products, shopName) => {
  let productsList = '';
  products.forEach(p => {
    productsList += `  • ${p.name}: ${p.stock_quantity} units left\n`;
  });

  const message = `
⚠️ *Low Stock Alert*
──────────────────
*${shopName}*

The following products are running low:

${productsList}
Please restock soon!
  `.trim();

  return message;
};

module.exports = {
  sendWhatsAppMessage,
  sendBillMessage,
  sendUdharReminder,
  sendLowStockAlert
};