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

// --- PHONE NUMBER SCHEMA (updated with name) ---
const PhoneSchema = new mongoose.Schema({
  name: { type: String, required: true },       // ✅ Added name field
  phone: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now }
});

const PhoneNumber = mongoose.model('PhoneNumber', PhoneSchema, 'phonenumber');

// --- ORDER SCHEMA ---
const OrderSchema = new mongoose.Schema({
  table: { type: String, required: true },
  items: [
    {
      name: { type: String, required: true },
      price: { type: Number, required: true },
      qty: { type: Number, default: 1 },
      itemStatus: { type: String, default: 'pending', enum: ['pending', 'accepted'] }
    }
  ],
  status: { 
    type: String, 
    default: 'pending', 
    enum: ['pending', 'preparing', 'ready', 'served'] 
  },
  createdAt: { type: Date, default: Date.now }
});

const Order = mongoose.model('Order', OrderSchema, 'cafedb');

// --- BILLING SCHEMA ---
const BillingSchema = new mongoose.Schema({
  table: { type: String, required: true },
  items: [
    {
      name: { type: String, required: true },
      price: { type: Number, required: true },
      qty: { type: Number, required: true },
      subtotal: { type: Number, required: true }
    }
  ],
  grandTotal: { type: Number, required: true },
  paymentMethod: { type: String, default: 'Cash' },
  createdAt: { type: Date, default: Date.now }
});

const Billing = mongoose.model('Billing', BillingSchema, 'billing');

// --- HISTORY SCHEMA ---
const HistorySchema = new mongoose.Schema({
  table: { type: String, required: true },
  items: [
    {
      name: { type: String, required: true },
      price: { type: Number, required: true },
      qty: { type: Number, required: true },
      subtotal: { type: Number, required: true }
    }
  ],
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

// --- ROUTES ---

app.get('/', (req, res) => {
  res.send('Backend API is running on port 5001');
});

// =============================================
// --- AUTH ROUTES ---
// =============================================

// SIGNUP — save name + phone
app.post('/api/auth/signup', async (req: Request, res: Response) => {
  try {
    const { name, phone } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ error: "Please enter your full name" });
    }

    if (!phone || phone.trim().length < 10) {
      return res.status(400).json({ error: "Enter a valid 10-digit phone number" });
    }

    const existing = await PhoneNumber.findOne({ phone: phone.trim() });
    if (existing) {
      return res.status(409).json({ error: "This number is already registered. Please login." });
    }

    await PhoneNumber.create({ name: name.trim(), phone: phone.trim() });
    console.log(`✅ New user signed up: ${name} — ${phone}`);
    res.status(201).json({ success: true, message: "Signup successful! You can now login." });

  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ error: "Signup failed. Please try again." });
  }
});

// LOGIN — return name + phone on success
app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;

    if (!phone || phone.trim().length < 10) {
      return res.status(400).json({ error: "Enter a valid 10-digit phone number" });
    }

    const user = await PhoneNumber.findOne({ phone: phone.trim() });

    if (!user) {
      return res.status(404).json({ error: "Number not registered. Please signup first." });
    }

    console.log(`✅ User logged in: ${user.name} — ${phone}`);
    // ✅ Return name too so frontend can store it in session
    res.status(200).json({ success: true, message: "Login successful!", phone: user.phone, name: user.name });

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Login failed. Please try again." });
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

    const existingOrder = await Order.findOne({
      table,
      status: { $in: ['pending', 'preparing'] }
    });

    if (existingOrder) {
      const incomingAdditions = items.filter((incoming: any) => 
        !existingOrder.items.some(existing => existing.name === incoming.name && existing.itemStatus === 'accepted')
      );

      if (incomingAdditions.length > 0) {
        const addedItems = incomingAdditions.map((item: any) => ({
          name: item.name,
          price: Number(item.price),
          qty: Number(item.qty),
          itemStatus: 'pending'
        }));
        existingOrder.items.push(...addedItems);
        await existingOrder.save();
        console.log(`➕ Appended Add-Ons to Table ${table}`);
        return res.status(200).json(existingOrder);
      }
      return res.status(200).json(existingOrder);
    }

    const newOrder = await Order.create({
      table,
      items: items.map((item: any) => ({ 
        name: item.name,
        price: Number(item.price),
        qty: Number(item.qty),
        itemStatus: 'accepted'
      }))
    });
    
    console.log(`🆕 Created order for Table ${table}`);
    res.status(201).json(newOrder);

  } catch (error) {
    console.error("Order error:", error);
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
    if (status === 'preparing') {
      updateObj["items.$[].itemStatus"] = "accepted";
    }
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

    for (const item of items) {
      if (!item.name || typeof item.price !== 'number' || typeof item.qty !== 'number') {
        return res.status(400).json({ error: `Invalid item data: ${JSON.stringify(item)}` });
      }
    }

    const processedItems = items.map((item: any) => ({
      name: item.name,
      price: item.price,
      qty: item.qty,
      subtotal: item.price * item.qty
    }));

    const grandTotal = processedItems.reduce((acc, item) => acc + item.subtotal, 0);
    const newBill = await Billing.create({ table, items: processedItems, grandTotal });
    console.log(`✅ Bill created for Table ${table} | Total: ₹${grandTotal}`);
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

    const {
      paymentMethod = 'Cash',
      discount = 0,
      discountType = '₹',
      discountAmount = 0,
      taxableAmount,
      cgst,
      sgst,
      netPayable
    } = req.body;

    await History.create({
      table: bill.table,
      items: bill.items,
      grandTotal: bill.grandTotal,
      subtotal: bill.grandTotal,
      discount,
      discountType,
      discountAmount,
      taxableAmount,
      cgst,
      sgst,
      netPayable,
      paymentMethod,
      billedAt: new Date()
    });

    await Billing.findByIdAndDelete(id);
    console.log(`📋 Bill archived for Table ${bill.table} | ₹${netPayable} via ${paymentMethod}`);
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
app.listen(PORT,'0.0.0.0', () => console.log(`🚀 Backend live at http://localhost:${PORT}`));

