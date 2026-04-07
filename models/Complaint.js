const mongoose = require('mongoose');

const ComplaintSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true,
            minlength: [5, 'Title must be at least 5 characters'],
            maxlength: [150, 'Title cannot exceed 150 characters'],
        },
        description: {
            type: String,
            required: [true, 'Description is required'],
            trim: true,
            minlength: [10, 'Description must be at least 10 characters'],
        },
        category: {
            type: String,
            required: [true, 'Category is required'],
            enum: [
                'Electricity',
                'Water',
                'Infrastructure',
                'Cleanliness',
                'Internet',
                'Safety',
                'Canteen',
                'Other',
            ],
        },
        image: {
            type: String, // Stores the file path/name
            default: null,
        },
        status: {
            type: String,
            enum: ['Pending', 'In Progress', 'Resolved'],
            default: 'Pending',
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        adminNote: {
            type: String,
            default: '',
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Complaint', ComplaintSchema);
