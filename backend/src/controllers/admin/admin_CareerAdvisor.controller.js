import mongoose from 'mongoose';
import CareerAdvisor from '../../schema/careerAdvisor.schema.js';

// ==========================================
// HELPER: VALIDATE OBJECT ID
// ==========================================

const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

// ==========================================
// 1. CREATE CAREER ADVISOR
// ==========================================

export const createCareerAdvisor = async (req, res) => {
    try {
        const {
            fullName,
            email,
            phone,
            profileImage,
            specialization,
            qualifications,
            experienceYears,
            bio,
            languages,
        } = req.body;

        if (
            !fullName ||
            !email ||
            !phone ||
            !specialization ||
            !Array.isArray(specialization) ||
            specialization.length === 0 ||
            experienceYears === undefined ||
            !bio
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Please provide all required career advisor information.',
            });
        }

        if (
            !Number.isInteger(Number(experienceYears)) ||
            Number(experienceYears) < 0
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Experience years must be a non-negative integer.',
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingAdvisor = await CareerAdvisor.findOne({
            email: normalizedEmail,
        });

        if (existingAdvisor) {
            return res.status(409).json({
                isSuccess: false,
                message: 'An advisor with this email already exists.',
            });
        }

        const advisor = await CareerAdvisor.create({
            fullName,
            email: normalizedEmail,
            phone,
            profileImage,
            specialization,
            qualifications,
            experienceYears: Number(experienceYears),
            bio,
            languages,
            createdBy: req.user.id,
        });

        return res.status(201).json({
            isSuccess: true,
            message: 'Career advisor created successfully.',
            data: {
                advisor,
            },
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                isSuccess: false,
                message: 'An advisor with this email already exists.',
            });
        }

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to create career advisor.',
            error: error.message,
        });
    }
};

// ==========================================
// 2. GET ALL CAREER ADVISORS
// ==========================================

export const getAllCareerAdvisors = async (req, res) => {
    try {
        const page = Math.max(
            1,
            Number.parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
        );

        const skip = (page - 1) * limit;

        const filter = {};

        if (req.query.status) {
            const allowedStatuses = ['ACTIVE', 'INACTIVE', 'SUSPENDED'];

            if (!allowedStatuses.includes(req.query.status)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid advisor status.',
                });
            }

            filter.status = req.query.status;
        }

        if (req.query.specialization) {
            filter.specialization = {
                $in: [req.query.specialization.trim()],
            };
        }

        const [advisors, total] = await Promise.all([
            CareerAdvisor.find(filter)
                .populate('createdBy', 'firstName lastName email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),

            CareerAdvisor.countDocuments(filter),
        ]);

        return res.status(200).json({
            isSuccess: true,
            message: 'Career advisors retrieved successfully.',
            results: advisors.length,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
            data: {
                advisors,
            },
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to retrieve career advisors.',
            error: error.message,
        });
    }
};

// ==========================================
// 3. GET CAREER ADVISOR BY ID
// ==========================================

export const getCareerAdvisorById = async (req, res) => {
    try {
        const { advisorId } = req.params;

        if (!isValidObjectId(advisorId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid career advisor ID.',
            });
        }

        const advisor = await CareerAdvisor.findById(advisorId)
            .populate('createdBy', 'firstName lastName email');

        if (!advisor) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Career advisor not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Career advisor retrieved successfully.',
            data: {
                advisor,
            },
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to retrieve career advisor.',
            error: error.message,
        });
    }
};

// ==========================================
// 4. UPDATE CAREER ADVISOR
// ==========================================

export const updateCareerAdvisor = async (req, res) => {
    try {
        const { advisorId } = req.params;

        if (!isValidObjectId(advisorId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid career advisor ID.',
            });
        }

        const allowedFields = [
            'fullName',
            'email',
            'phone',
            'profileImage',
            'specialization',
            'qualifications',
            'experienceYears',
            'bio',
            'languages',
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Please provide at least one field to update.',
            });
        }

        if (updates.email !== undefined) {
            if (
                typeof updates.email !== 'string' ||
                !updates.email.trim()
            ) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'A valid email is required.',
                });
            }

            updates.email = updates.email.trim().toLowerCase();
        }

        if (updates.experienceYears !== undefined) {
            if (
                !Number.isInteger(Number(updates.experienceYears)) ||
                Number(updates.experienceYears) < 0
            ) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Experience years must be a non-negative integer.',
                });
            }

            updates.experienceYears = Number(updates.experienceYears);
        }

        if (updates.specialization !== undefined) {
            if (
                !Array.isArray(updates.specialization) ||
                updates.specialization.length === 0
            ) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'At least one specialization is required.',
                });
            }
        }

        const advisor = await CareerAdvisor.findByIdAndUpdate(
            advisorId,
            updates,
            {
                new: true,
                runValidators: true,
            }
        ).populate('createdBy', 'firstName lastName email');

        if (!advisor) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Career advisor not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Career advisor updated successfully.',
            data: {
                advisor,
            },
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                isSuccess: false,
                message: 'An advisor with this email already exists.',
            });
        }

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to update career advisor.',
            error: error.message,
        });
    }
};

// ==========================================
// 5. DEACTIVATE CAREER ADVISOR
// ==========================================

export const deactivateCareerAdvisor = async (req, res) => {
    try {
        const { advisorId } = req.params;

        if (!isValidObjectId(advisorId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid career advisor ID.',
            });
        }

        const advisor = await CareerAdvisor.findById(advisorId);

        if (!advisor) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Career advisor not found.',
            });
        }

        if (advisor.status === 'INACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Career advisor is already inactive.',
            });
        }

        advisor.status = 'INACTIVE';
        await advisor.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Career advisor deactivated successfully.',
            data: {
                advisor,
            },
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to deactivate career advisor.',
            error: error.message,
        });
    }
};

// ==========================================
// 6. SUSPEND CAREER ADVISOR
// ==========================================

export const suspendCareerAdvisor = async (req, res) => {
    try {
        const { advisorId } = req.params;
        const { reason } = req.body;

        if (!isValidObjectId(advisorId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid career advisor ID.',
            });
        }

        if (!reason || !reason.trim()) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Suspension reason is required.',
            });
        }

        const advisor = await CareerAdvisor.findById(advisorId);

        if (!advisor) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Career advisor not found.',
            });
        }

        if (advisor.status === 'SUSPENDED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Career advisor is already suspended.',
            });
        }

        advisor.status = 'SUSPENDED';
        await advisor.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Career advisor suspended successfully.',
            data: {
                advisor,
                reason: reason.trim(),
            },
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to suspend career advisor.',
            error: error.message,
        });
    }
};

// ==========================================
// 7. ACTIVATE CAREER ADVISOR
// ==========================================

export const activateCareerAdvisor = async (req, res) => {
    try {
        const { advisorId } = req.params;

        if (!isValidObjectId(advisorId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid career advisor ID.',
            });
        }

        const advisor = await CareerAdvisor.findById(advisorId);

        if (!advisor) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Career advisor not found.',
            });
        }

        if (advisor.status === 'ACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Career advisor is already active.',
            });
        }

        advisor.status = 'ACTIVE';
        await advisor.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Career advisor activated successfully.',
            data: {
                advisor,
            },
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to activate career advisor.',
            error: error.message,
        });
    }
};