import mongoose, { Schema, model, models } from 'mongoose';

const OrderSchema = new Schema({
  table: { type: String, required: true },
  items: [{ name: String, price: Number }],
  status: { type: String, enum: ['pending', 'ready', 'paid'], default: 'pending' },
  createdAt: { type: Date, default: Date.now },
});

export const Order = models.Order || model('Order', OrderSchema);