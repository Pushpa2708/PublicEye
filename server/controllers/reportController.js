const mongoose = require('mongoose');
const Report = require('../models/Report');
const User = require('../models/User');
const { uploadReportImage, deleteReportImage } = require('../config/cloudinary');

const statuses = ['Reported', 'Assigned', 'In Progress', 'Resolved'];

async function createReport(req, res, next) {
  let uploadedImage;

  try {
    const { title, description, category, photoUrl } = req.body;
    let { location } = req.body;

    if (typeof location === 'string') {
      try {
        location = JSON.parse(location);
      } catch {
        return res.status(400).json({ message: 'Location must be valid JSON.' });
      }
    }

    const lat = Number(location?.lat);
    const lng = Number(location?.lng);
    if (!title || !description || !category || !location ||
        !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({
        message: 'Title, description, category, and numeric location coordinates are required.'
      });
    }

    if (req.file) {
      try {
        uploadedImage = await uploadReportImage(req.file.buffer);
      } catch (error) {
        console.error('Cloudinary report image upload failed:', error);
        return res.status(502).json({ message: 'The report photo could not be uploaded. Please try again.' });
      }
    }

    try {
      const report = await Report.create({
        title,
        description,
        category,
        photoUrl: uploadedImage?.secureUrl || photoUrl,
        location: { ...location, lat, lng },
        createdBy: req.user.id,
        statusHistory: [{ status: 'Reported', note: 'Report submitted.' }]
      });
      return res.status(201).json({ report });
    } catch (error) {
      if (uploadedImage?.publicId) {
        try {
          await deleteReportImage(uploadedImage.publicId);
        } catch (cleanupError) {
          console.error('Failed to clean up an unlinked report image:', cleanupError);
        }
      }
      return next(error);
    }
  } catch (error) {
    return next(error);
  }
}

async function listReports(req, res, next) {
  try {
    const filter = req.user.role === 'admin' ? {} : { createdBy: req.user.id };
    if (req.query.status) {
      if (!statuses.includes(req.query.status)) {
        return res.status(400).json({ message: 'Invalid report status.' });
      }
      filter.status = req.query.status;
    }

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const [reports, total] = await Promise.all([
      Report.find(filter)
        .populate('createdBy', 'name')
        .populate('assignedTo', 'name department')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Report.countDocuments(filter)
    ]);

    return res.json({ reports, pagination: { page, limit, total } });
  } catch (error) {
    return next(error);
  }
}

async function trackReport(req, res, next) {
  try {
    const report = await Report.findOne({ trackingId: req.params.trackingId })
      .select('trackingId title description category photoUrl location status statusHistory createdAt updatedAt')
      .populate('assignedTo', 'name department');
    if (!report) {
      return res.status(404).json({ message: 'No report found with that tracking ID.' });
    }
    return res.json({ report });
  } catch (error) {
    return next(error);
  }
}

async function updateReportStatus(req, res, next) {
  try {
    const { status, note, assignedTo, priority } = req.body;
    if (!status || !statuses.includes(status)) {
      return res.status(400).json({ message: 'A valid report status is required.' });
    }
    if (priority !== undefined && !['Low', 'Medium', 'High'].includes(priority)) {
      return res.status(400).json({ message: 'Priority must be Low, Medium, or High.' });
    }
    if (note !== undefined && (typeof note !== 'string' || note.length > 1000)) {
      return res.status(400).json({ message: 'The update note must be 1000 characters or fewer.' });
    }
    if (assignedTo !== undefined && assignedTo !== null) {
      if (!mongoose.isValidObjectId(assignedTo)) {
        return res.status(400).json({ message: 'assignedTo must be a valid user ID.' });
      }
      const assignee = await User.findById(assignedTo);
      if (!assignee || assignee.role !== 'admin') {
        return res.status(400).json({ message: 'The assignee must be a registered municipal admin.' });
      }
    }

    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    report.status = status;
    if (priority !== undefined) report.priority = priority;
    if (assignedTo !== undefined) report.assignedTo = assignedTo;
    report.statusHistory.push({ status, note: typeof note === 'string' ? note.trim() : '' });
    await report.save();
    await report.populate([
      { path: 'createdBy', select: 'name' },
      { path: 'assignedTo', select: 'name department' }
    ]);

    return res.json({ report });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createReport, listReports, trackReport, updateReportStatus };
