import mongoose from 'mongoose';

import SavedFaculty from '../../schema/savedFaculty.schema.js';
import Faculty from '../../schema/faculty.schema.js';

// ==========================================
// HELPER: VALIDATE OBJECT ID
// ==========================================

const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

// ==========================================
// 1. SAVE FACULTY
// ==========================================

export const saveFaculty = async (req, res) => {
    try {
        const { facultyId } = req.params;
        const studentId = req.user.id;

        if (!isValidObjectId(facultyId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid faculty ID.',
            });
        }

        const faculty = await Faculty.findOne({
            _id: facultyId,
            status: 'ACTIVE',
        }).populate({
            path: 'department',
            match: { status: 'ACTIVE' },
            populate: {
                path: 'university',
                match: { status: 'ACTIVE' },
            },
        });

        if (!faculty || !faculty.department || !faculty.department.university) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Active faculty, department, or university not found.',
            });
        }

        const existingSavedFaculty = await SavedFaculty.findOne({
            student: studentId,
            faculty: facultyId,
        });

        if (existingSavedFaculty) {
            return res.status(409).json({
                isSuccess: false,
                message: 'This faculty is already saved.',
            });
        }

        const savedFaculty = await SavedFaculty.create({
            student: studentId,
            faculty: facultyId,
        });

        return res.status(201).json({
            isSuccess: true,
            message: 'Faculty saved successfully.',
            data: {
                savedFaculty,
            },
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                isSuccess: false,
                message: 'This faculty is already saved.',
            });
        }

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to save faculty.',
            error: error.message,
        });
    }
};

// ==========================================
// 2. GET ALL SAVED FACULTIES
// ==========================================

export const getSavedFaculties = async (req, res) => {
    try {
        const studentId = req.user.id;

        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            100,
            Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
        );

        const skip = (page - 1) * limit;

        const filter = { student: studentId };

        const [savedFaculties, total] = await Promise.all([
            SavedFaculty.find(filter)
                .populate({
                    path: 'faculty',
                    populate: {
                        path: 'department',
                        populate: {
                            path: 'university',
                        },
                    },
                })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),

            SavedFaculty.countDocuments(filter),
        ]);

        return res.status(200).json({
            isSuccess: true,
            message: 'Saved faculties retrieved successfully.',
            results: savedFaculties.length,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
            data: {
                savedFaculties,
            },
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to retrieve saved faculties.',
            error: error.message,
        });
    }
};

// ==========================================
// 3. GET SAVED FACULTY BY FACULTY ID
// ==========================================

export const getSavedFacultyByFacultyId = async (req, res) => {
    try {
        const { facultyId } = req.params;
        const studentId = req.user.id;

        if (!isValidObjectId(facultyId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid faculty ID.',
            });
        }

        const savedFaculty = await SavedFaculty.findOne({
            student: studentId,
            faculty: facultyId,
        }).populate({
            path: 'faculty',
            populate: {
                path: 'department',
                populate: {
                    path: 'university',
                },
            },
        });

        if (!savedFaculty) {
            return res.status(404).json({
                isSuccess: false,
                message: 'This faculty is not in your saved list.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Saved faculty retrieved successfully.',
            data: {
                savedFaculty,
            },
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to retrieve saved faculty.',
            error: error.message,
        });
    }
};

// ==========================================
// 4. REMOVE SAVED FACULTY
// ==========================================

export const removeSavedFaculty = async (req, res) => {
    try {
        const { facultyId } = req.params;
        const studentId = req.user.id;

        if (!isValidObjectId(facultyId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid faculty ID.',
            });
        }

        const savedFaculty = await SavedFaculty.findOneAndDelete({
            student: studentId,
            faculty: facultyId,
        });

        if (!savedFaculty) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Saved faculty not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Faculty removed from your saved list successfully.',
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to remove saved faculty.',
            error: error.message,
        });
    }
};