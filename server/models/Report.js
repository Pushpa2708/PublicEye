const mongoose = require('mongoose');
const Counter = require('./Counter');

const statuses = ['Reported', 'Assigned', 'In Progress', 'Resolved'];
const priorities = ['Low', 'Medium', 'High'];

const reportSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      unique: true,
      immutable: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    photoUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2048
    },
    location: {
      lat: { type: Number, required: true, min: -90, max: 90 },
      lng: { type: Number, required: true, min: -180, max: 180 },
      address: { type: String, trim: true, default: '', maxlength: 500 }
    },
    status: {
      type: String,
      enum: statuses,
      default: 'Reported'
    },
    priority: {
      type: String,
      enum: priorities,
      default: 'Medium'
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    statusHistory: [
      {
        status: { type: String, enum: statuses, required: true },
        updatedAt: { type: Date, default: Date.now },
        note: { type: String, trim: true, default: '', maxlength: 1000 }
      }
    ]
  },
  { timestamps: true }
);

reportSchema.pre('validate', async function assignTrackingId() {
  if (this.trackingId) return;

  const counter = await Counter.findOneAndUpdate(
    { _id: 'reportTrackingId' },
    [{
      $set: {
        sequence: {
          $add: [{ $ifNull: ['$sequence', 1000] }, 1]
        }
      }
    }],
    { new: true, upsert: true }
  );
  this.trackingId = `PE-${counter.sequence}`;
});

reportSchema.index({ createdBy: 1, createdAt: -1 });
reportSchema.index({ status: 1 });
reportSchema.index({ 'location.lat': 1, 'location.lng': 1 });

module.exports = mongoose.model('Report', reportSchema);
