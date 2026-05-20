import express from 'express';
import type { Request, Response } from 'express'; 
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();
const app = express();
app.use(cors()); 
app.use(express.json());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const MONGODB_URI = process.env.MONGODB_URI || "";
mongoose.connect(MONGODB_URI)
  .then(() => console.log("✅ Database Connected: cafedb"))
  .catch(err => console.error("❌ MongoDB Error:", err.message));

// --- MENU SCHEMA ---
const MenuSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: String, required: true },
  gst: String,
  type: { type: String, enum: ['Veg', 'Non-Veg'] },
  img: String,
  available: { type: Boolean, default: true }
}, { timestamps: true });
const Menu = mongoose.model('Menu', MenuSchema, 'menu');

// --- PHONE NUMBER SCHEMA ---
const PhoneSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now }
});
const PhoneNumber = mongoose.model('PhoneNumber', PhoneSchema, 'phonenumber');

// ✅ OTP STORE — temporary, auto-expires after 5 minutes
const OtpSchema = new mongoose.Schema({
  phone: { type: String, required: true },
  otp: { type: String, required: true },
  name: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } }
});
const OtpStore = mongoose.model('OtpStore', OtpSchema, 'otp_store');

// --- ORDER SCHEMA ---
const OrderSchema = new mongoose.Schema({
  table: { type: String, required: true },
  items: [{
    name: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, default: 1 },
    itemStatus: { type: String, default: 'pending', enum: ['pending', 'accepted'] }
  }],
  status: { type: String, default: 'pending', enum: ['pending', 'preparing', 'ready', 'served'] },
  createdAt: { type: Date, default: Date.now }
});
const Order = mongoose.model('Order', OrderSchema, 'cafedb');

// --- BILLING SCHEMA ---
const BillingSchema = new mongoose.Schema({
  table: { type: String, required: true },
  items: [{
    name: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true },
    subtotal: { type: Number, required: true }
  }],
  grandTotal: { type: Number, required: true },
  paymentMethod: { type: String, default: 'Cash' },
  createdAt: { type: Date, default: Date.now }
});
const Billing = mongoose.model('Billing', BillingSchema, 'billing');

// --- HISTORY SCHEMA ---
const HistorySchema = new mongoose.Schema({
  table: { type: String, required: true },
  items: [{
    name: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true },
    subtotal: { type: Number, required: true }
  }],
  grandTotal: { type: Number, required: true },
  subtotal: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  discountType: { type: String, default: '₹' },
  discountAmount: { type: Number, default: 0 },
  taxableAmount: { type: Number, required: true },
  cgst: { type: Number, required: true },
  sgst: { type: Number, required: true },
  netPayable: { type: Number, required: true },
  paymentMethod: { type: String, required: true },
  billedAt: { type: Date, default: Date.now }
});
const History = mongoose.model('History', HistorySchema, 'history');

app.get('/', (req, res) => res.send('Backend API is running on port 5001'));

// =============================================
// --- OTP AUTH ROUTES ---
// =============================================

// STEP 1: Generate and log OTP to terminal
app.post('/api/auth/send-otp', async (req: Request, res: Response) => {
  try {
    const { name, phone } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ error: "Please enter your full name." });
    }
    if (!phone || phone.trim().length !== 10) {
      return res.status(400).json({ error: "Enter a valid 10-digit phone number." });
    }

    const cleanPhone = phone.trim();

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Remove any existing OTP for this phone, then save new one
    await OtpStore.findOneAndDelete({ phone: cleanPhone });
    await OtpStore.create({ phone: cleanPhone, otp, name: name.trim(), expiresAt });

    // ✅ Print OTP clearly in terminal instead of sending SMS
    console.log('\n========================================');
    console.log(`📱 OTP REQUEST`);
    console.log(`   Name  : ${name.trim()}`);
    console.log(`   Phone : +91 ${cleanPhone}`);
    console.log(`   OTP   : ${otp}`);
    console.log(`   Expiry: 5 minutes`);
    console.log('========================================\n');

    res.status(200).json({ success: true, message: "OTP generated. Check backend terminal." });

  } catch (error) {
    console.error("Send OTP error:", error);
    res.status(500).json({ error: "Failed to generate OTP. Please try again." });
  }
});

// STEP 2: Verify OTP
app.post('/api/auth/verify-otp', async (req: Request, res: Response) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ error: "Phone and OTP are required." });
    }

    const cleanPhone = phone.trim();
    const otpRecord = await OtpStore.findOne({ phone: cleanPhone });

    if (!otpRecord) {
      return res.status(404).json({ error: "OTP expired or not found. Please request a new one." });
    }

    if (otpRecord.otp !== otp.trim()) {
      return res.status(401).json({ error: "Incorrect OTP. Please try again." });
    }

    if (new Date() > otpRecord.expiresAt) {
      await OtpStore.findOneAndDelete({ phone: cleanPhone });
      return res.status(410).json({ error: "OTP has expired. Please request a new one." });
    }

    // ✅ OTP verified — upsert user in phonenumber collection
    const user = await PhoneNumber.findOneAndUpdate(
      { phone: cleanPhone },
      { name: otpRecord.name, phone: cleanPhone },
      { upsert: true, new: true }
    );

    // Clean up OTP record
    await OtpStore.findOneAndDelete({ phone: cleanPhone });

    console.log(`✅ OTP verified for ${user.name} — +91${cleanPhone}`);
    res.status(200).json({
      success: true,
      message: "Verified successfully!",
      phone: user.phone,
      name: user.name
    });

  } catch (error) {
    console.error("Verify OTP error:", error);
    res.status(500).json({ error: "Verification failed. Please try again." });
  }
});

// =============================================
// --- MENU ROUTES ---
// =============================================

app.get('/api/menu', async (req: Request, res: Response) => {
  try {
    const items = await Menu.find({});
    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({ error: "Could not fetch menu items" });
  }
});

app.patch('/api/menu/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { available } = req.body;
    const updatedItem = await Menu.findByIdAndUpdate(id, { available }, { new: true });
    if (!updatedItem) return res.status(404).json({ error: "Menu item not found" });
    res.json(updatedItem);
  } catch (error) {
    res.status(500).json({ error: "Failed to update availability" });
  }
});

// =============================================
// --- ORDER ROUTES ---
// =============================================

app.get('/api/orders', async (req: Request, res: Response) => {
  try {
    const orders = await Order.find({ 
      status: { $in: ['pending', 'preparing', 'ready'] } 
    }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: "Could not fetch orders" });
  }
});

app.post('/api/orders', async (req: Request, res: Response) => {
  try {
    const { table, items } = req.body;
    const existingOrder = await Order.findOne({ table, status: { $in: ['pending', 'preparing'] } });

    if (existingOrder) {
      const incomingAdditions = items.filter((incoming: any) => 
        !existingOrder.items.some(existing => existing.name === incoming.name && existing.itemStatus === 'accepted')
      );
      if (incomingAdditions.length > 0) {
        const addedItems = incomingAdditions.map((item: any) => ({
          name: item.name, price: Number(item.price), qty: Number(item.qty), itemStatus: 'pending'
        }));
        existingOrder.items.push(...addedItems);
        await existingOrder.save();
        return res.status(200).json(existingOrder);
      }
      return res.status(200).json(existingOrder);
    }

    const newOrder = await Order.create({
      table,
      items: items.map((item: any) => ({
        name: item.name, price: Number(item.price), qty: Number(item.qty), itemStatus: 'accepted'
      }))
    });
    res.status(201).json(newOrder);
  } catch (error) {
    res.status(500).json({ error: "Failed to process order" });
  }
});

app.patch('/api/orders/:orderId/item/:itemName/accept', async (req: Request, res: Response) => {
  try {
    const { orderId, itemName } = req.params;
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: orderId, "items.name": itemName, "items.itemStatus": "pending" },
      { $set: { "items.$.itemStatus": "accepted" } },
      { new: true }
    );
    if (!updatedOrder) return res.status(404).json({ error: "Item or order mismatch" });
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ error: "Could not accept item" });
  }
});

app.patch('/api/orders/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const updateObj: any = { status };
    if (status === 'preparing') updateObj["items.$[].itemStatus"] = "accepted";
    const updatedOrder = await Order.findByIdAndUpdate(id, updateObj, { new: true });
    if (!updatedOrder) return res.status(404).json({ error: "Order not found" });
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ error: "Update failed" });
  }
});

// =============================================
// --- BILLING ROUTES ---
// =============================================

app.get('/api/billing', async (req: Request, res: Response) => {
  try {
    const bills = await Billing.find({}).sort({ createdAt: -1 });
    res.status(200).json(bills);
  } catch (error) {
    res.status(500).json({ error: "Could not fetch bills" });
  }
});

app.post('/api/billing', async (req: Request, res: Response) => {
  try {
    const { table, items } = req.body;
    if (!table) return res.status(400).json({ error: "Table number is required" });
    if (!Array.isArray(items) || items.length === 0)
      return res.status(400).json({ error: "Items array is required" });

    const processedItems = items.map((item: any) => ({
      name: item.name, price: item.price, qty: item.qty, subtotal: item.price * item.qty
    }));
    const grandTotal = processedItems.reduce((acc, item) => acc + item.subtotal, 0);
    const newBill = await Billing.create({ table, items: processedItems, grandTotal });
    res.status(201).json(newBill);
  } catch (error) {
    res.status(500).json({ error: "Billing failed" });
  }
});

app.delete('/api/billing/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const bill = await Billing.findById(id);
    if (!bill) return res.status(404).json({ error: "Bill not found" });

    const { paymentMethod = 'Cash', discount = 0, discountType = '₹', discountAmount = 0, taxableAmount, cgst, sgst, netPayable } = req.body;

    await History.create({
      table: bill.table, items: bill.items, grandTotal: bill.grandTotal,
      subtotal: bill.grandTotal, discount, discountType, discountAmount,
      taxableAmount, cgst, sgst, netPayable, paymentMethod, billedAt: new Date()
    });
    await Billing.findByIdAndDelete(id);
    res.json({ success: true, message: "Bill closed and saved to history" });
  } catch (error) {
    res.status(500).json({ error: "Could not close bill" });
  }
});

// =============================================
// --- HISTORY ROUTES ---
// =============================================

app.get('/api/history', async (req: Request, res: Response) => {
  try {
    const records = await History.find({}).sort({ billedAt: -1 });
    res.status(200).json(records);
  } catch (error) {
    res.status(500).json({ error: "Could not fetch history" });
  }
});

const PORT = 5001;
app.listen(PORT, '0.0.0.0', () => console.log(`🚀 Backend live at http://localhost:${PORT}`));