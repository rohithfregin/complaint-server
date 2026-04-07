const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');
const protect = require('../middleware/auth');
const adminOnly = require('../middleware/admin');
const upload = require('../config/multer');

// @route   POST /api/complaints/create
// @desc    Student creates a new complaint with optional image
// @access  Private (Student/Admin)
router.post('/create', protect, upload.single('image'), async (req, res) => {
    try {
        const { title, description, category } = req.body;

        if (!title || !description || !category) {
            return res.status(400).json({ message: 'Title, description, and category are required' });
        }

        const complaint = await Complaint.create({
            title,
            description,
            category,
            image: req.file ? req.file.filename : null,
            createdBy: req.user._id,
        });

        // Populate creator info before sending response
        await complaint.populate('createdBy', 'name email role');

        res.status(201).json({
            message: 'Complaint submitted successfully',
            complaint,
        });
    } catch (error) {
        console.error('Create Complaint Error:', error.message);
        res.status(500).json({ message: error.message || 'Server error creating complaint' });
    }
});

// @route   GET /api/complaints/all
// @desc    Admin gets all complaints with optional status filter
// @access  Private (Admin)
router.get('/all', protect, adminOnly, async (req, res) => {
    try {
        const { status, category } = req.query;

        // Build query filter
        const filter = {};
        if (status && status !== 'All') filter.status = status;
        if (category && category !== 'All') filter.category = category;

        const complaints = await Complaint.find(filter)
            .populate('createdBy', 'name email role')
            .sort({ createdAt: -1 }); // Newest first

        // Build statistics summary
        const total = await Complaint.countDocuments();
        const pending = await Complaint.countDocuments({ status: 'Pending' });
        const inProgress = await Complaint.countDocuments({ status: 'In Progress' });
        const resolved = await Complaint.countDocuments({ status: 'Resolved' });

        res.status(200).json({
            complaints,
            stats: { total, pending, inProgress, resolved },
        });
    } catch (error) {
        console.error('Get All Complaints Error:', error.message);
        res.status(500).json({ message: error.message || 'Server error fetching complaints' });
    }
});

// @route   PUT /api/complaints/update-status
// @desc    Admin updates complaint status
// @access  Private (Admin)
router.put('/update-status', protect, adminOnly, async (req, res) => {
    try {
        const { complaintId, status, adminNote } = req.body;

        if (!complaintId || !status) {
            return res.status(400).json({ message: 'Complaint ID and status are required' });
        }

        const validStatuses = ['Pending', 'In Progress', 'Resolved'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status value' });
        }

        const complaint = await Complaint.findById(complaintId);
        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found' });
        }

        complaint.status = status;
        if (adminNote !== undefined) complaint.adminNote = adminNote;
        await complaint.save();

        await complaint.populate('createdBy', 'name email role');

        res.status(200).json({
            message: `Complaint status updated to "${status}"`,
            complaint,
        });
    } catch (error) {
        console.error('Update Status Error:', error.message);
        res.status(500).json({ message: error.message || 'Server error updating status' });
    }
});

// @route   GET /api/complaints/user
// @desc    Student gets their own complaints with optional status filter
// @access  Private (Student/Admin)
router.get('/user', protect, async (req, res) => {
    try {
        const { status } = req.query;

        const filter = { createdBy: req.user._id };
        if (status && status !== 'All') filter.status = status;

        const complaints = await Complaint.find(filter)
            .sort({ createdAt: -1 }); // Newest first

        // Calculate stats for this user's complaints
        const total = await Complaint.countDocuments({ createdBy: req.user._id });
        const pending = await Complaint.countDocuments({ createdBy: req.user._id, status: 'Pending' });
        const inProgress = await Complaint.countDocuments({ createdBy: req.user._id, status: 'In Progress' });
        const resolved = await Complaint.countDocuments({ createdBy: req.user._id, status: 'Resolved' });

        res.status(200).json({
            complaints,
            stats: { total, pending, inProgress, resolved },
        });
    } catch (error) {
        console.error('Get User Complaints Error:', error.message);
        res.status(500).json({ message: error.message || 'Server error fetching complaints' });
    }
});

module.exports = router;
