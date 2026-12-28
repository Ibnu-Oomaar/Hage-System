import CareerPath from '../../schema/careerPath.schema.js';
import Faculty from '../../schema/faculty.schema.js';
import mongoose from 'mongoose';

// ==========================================
// 1. CREATE CAREER PATH
// ==========================================

export const createCareerPath = async (req, res) => {
    try {
        const {
            title,
            slug,
            description,
            faculty,
            requiredSkills,
            responsibilities,
            workSettings,
        } = req.body;

        // Validate required fields
        if (!title || !slug || !description || !faculty) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Title, slug, description, and faculty are required.',
            });
        }

        // Validate faculty ID
        if (!mongoose.Types.ObjectId.isValid(faculty)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid faculty ID.',
            });
        }

        // Check whether faculty exists and is active
        const existingFaculty = await Faculty.findOne({
            _id: faculty,
            status: 'ACTIVE',
        });

        if (!existingFaculty) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Active faculty not found.',
            });
        }

        // Check duplicate career path
        const existingCareerPath = await CareerPath.findOne({
            faculty,
            $or: [
                { title: title.trim() },
                { slug: slug.trim().toLowerCase() },
            ],
        });

        if (existingCareerPath) {
            return res.status(409).json({
                isSuccess: false,
                message: 'Career path with this title or slug already exists in this faculty.',
            });
        }

        // Create career path
        const careerPath = await CareerPath.create({
            title,
            slug,
            description,
            faculty,
            requiredSkills,
            responsibilities,
            workSettings,
            createdBy: req.user.id,
        });

        return res.status(201).json({
            isSuccess: true,
            message: 'Career path created successfully.',
            data: careerPath,
        });

    } catch (error) {
        console.error('Create Career Path Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};



// ==========================================
// 2. GET ALL CAREER PATHS
// ==========================================

export const getAllCareerPaths = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search,
            faculty,
            status,
        } = req.query;

        const pageNumber = Math.max(1, Number(page));
        const limitNumber = Math.min(100, Math.max(1, Number(limit)));

        const filter = {};

        // Search by career title
        if (search) {
            filter.title = {
                $regex: search,
                $options: 'i',
            };
        }

        // Filter by faculty
        if (faculty) {
            if (!mongoose.Types.ObjectId.isValid(faculty)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid faculty ID.',
                });
            }

            filter.faculty = faculty;
        }

        // Filter by status
        if (status) {
            const allowedStatuses = ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'DELETED'];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid career path status.',
                });
            }

            filter.status = status;
        }

        const totalCareerPaths = await CareerPath.countDocuments(filter);

        const careerPaths = await CareerPath.find(filter)
            .populate({
                path: 'faculty',
                select: 'name slug description department',
                populate: {
                    path: 'department',
                    select: 'name slug university',
                    populate: {
                        path: 'university',
                        select: 'name slug location',
                    },
                },
            })
            .populate('createdBy', 'firstName lastName email')
            .sort({ createdAt: -1 })
            .skip((pageNumber - 1) * limitNumber)
            .limit(limitNumber);

        return res.status(200).json({
            isSuccess: true,
            message: 'Career paths retrieved successfully.',
            results: careerPaths.length,
            pagination: {
                total: totalCareerPaths,
                page: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(totalCareerPaths / limitNumber),
            },
            data: {
                careerPaths,
            },
        });

    } catch (error) {
        console.error('Get All Career Paths Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};


// ==========================================
// 3. GET CAREER PATH BY ID
// ==========================================

export const getCareerPathById = async (req, res) => {
    try {
        const { careerPathId } = req.params;

        // Validate Career Path ID
        if (!mongoose.Types.ObjectId.isValid(careerPathId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid career path ID.',
            });
        }

        // Find Career Path
        const careerPath = await CareerPath.findById(careerPathId)
            .populate({
                path: 'faculty',
                select: 'name slug description department',
                populate: {
                    path: 'department',
                    select: 'name slug university',
                    populate: {
                        path: 'university',
                        select: 'name slug location',
                    },
                },
            })
            .populate('createdBy', 'firstName lastName email');

        if (!careerPath) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Career path not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Career path retrieved successfully.',
            data: {
                careerPath,
            },
        });

    } catch (error) {
        console.error('Get Career Path By ID Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};


// ==========================================
// 4. UPDATE CAREER PATH
// ==========================================

export const updateCareerPath = async (req, res) => {
    try {
        const { careerPathId } = req.params;

        const {
            title,
            slug,
            description,
            faculty,
            requiredSkills,
            responsibilities,
            workSettings,
        } = req.body;

        // Validate Career Path ID
        if (!mongoose.Types.ObjectId.isValid(careerPathId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid career path ID.',
            });
        }

        // Find Career Path
        const careerPath = await CareerPath.findById(careerPathId);

        if (!careerPath) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Career path not found.',
            });
        }

        // Validate Faculty if provided
        if (faculty !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(faculty)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid faculty ID.',
                });
            }

            const existingFaculty = await Faculty.findOne({
                _id: faculty,
                status: 'ACTIVE',
            });

            if (!existingFaculty) {
                return res.status(404).json({
                    isSuccess: false,
                    message: 'Active faculty not found.',
                });
            }
        }

        // Check duplicate title or slug
        const newFaculty = faculty ?? careerPath.faculty;
        const newTitle = title?.trim() ?? careerPath.title;
        const newSlug = slug?.trim().toLowerCase() ?? careerPath.slug;

        const duplicateCareerPath = await CareerPath.findOne({
            _id: { $ne: careerPathId },
            faculty: newFaculty,
            $or: [
                { title: newTitle },
                { slug: newSlug },
            ],
        });

        if (duplicateCareerPath) {
            return res.status(409).json({
                isSuccess: false,
                message: 'Another career path with this title or slug already exists in this faculty.',
            });
        }

        // Update fields
        if (title !== undefined) careerPath.title = title;
        if (slug !== undefined) careerPath.slug = slug;
        if (description !== undefined) careerPath.description = description;
        if (faculty !== undefined) careerPath.faculty = faculty;
        if (requiredSkills !== undefined) careerPath.requiredSkills = requiredSkills;
        if (responsibilities !== undefined) careerPath.responsibilities = responsibilities;
        if (workSettings !== undefined) careerPath.workSettings = workSettings;

        await careerPath.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Career path updated successfully.',
            data: {
                careerPath,
            },
        });

    } catch (error) {
        console.error('Update Career Path Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};



 // ==========================================
// 5. DEACTIVATE CAREER PATH
// ==========================================

export const deactivateCareerPath = async (req, res) => {
    try {
        const { careerPathId } = req.params;

        // Validate Career Path ID
        if (!mongoose.Types.ObjectId.isValid(careerPathId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid career path ID.',
            });
        }

        // Find Career Path
        const careerPath = await CareerPath.findById(careerPathId);

        if (!careerPath) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Career path not found.',
            });
        }

        // Check current status
        if (careerPath.status === 'INACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Career path is already inactive.',
            });
        }

        if (careerPath.status === 'DELETED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'A deleted career path cannot be deactivated.',
            });
        }

        // Deactivate Career Path
        careerPath.status = 'INACTIVE';

        await careerPath.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Career path deactivated successfully.',
            data: {
                careerPath,
            },
        });

    } catch (error) {
        console.error('Deactivate Career Path Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};

export const deleteCareerPath = async (req, res) => {
    try {
        const { careerPathId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(careerPathId)) {
            return res.status(400).json({ isSuccess: false, message: 'Invalid career path ID.' });
        }

        const careerPath = await CareerPath.findById(careerPathId);
        if (!careerPath) {
            return res.status(404).json({ isSuccess: false, message: 'Career path not found.' });
        }
        if (careerPath.status === 'DELETED') {
            return res.status(400).json({ isSuccess: false, message: 'Career path is already deleted.' });
        }

        careerPath.status = 'DELETED';
        await careerPath.save();
        return res.status(200).json({
            isSuccess: true,
            message: 'Career path deleted successfully.',
            data: { careerPath },
        });
    } catch (error) {
        console.error('Delete Career Path Error:', error);
        return res.status(500).json({ isSuccess: false, message: 'Failed to delete career path.' });
    }
};



 // ==========================================
// 6. SUSPEND CAREER PATH
// ==========================================

export const suspendCareerPath = async (req, res) => {
    try {
        const { careerPathId } = req.params;
        const { reason } = req.body;

        // Validate Career Path ID
        if (!mongoose.Types.ObjectId.isValid(careerPathId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid career path ID.',
            });
        }

        // Validate suspension reason
        if (!reason || !reason.trim()) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Suspension reason is required.',
            });
        }

        // Find Career Path
        const careerPath = await CareerPath.findById(careerPathId);

        if (!careerPath) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Career path not found.',
            });
        }

        // Check current status
        if (careerPath.status === 'SUSPENDED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Career path is already suspended.',
            });
        }
        if (careerPath.status === 'DELETED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'A deleted career path cannot be suspended.',
            });
        }

        // Suspend Career Path
        careerPath.status = 'SUSPENDED';

        await careerPath.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Career path suspended successfully.',
            reason: reason.trim(),
            data: {
                careerPath,
            },
        });

    } catch (error) {
        console.error('Suspend Career Path Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};


 // ==========================================
// 7. ACTIVATE CAREER PATH
// ==========================================

export const activateCareerPath = async (req, res) => {
    try {
        const { careerPathId } = req.params;

        // Validate Career Path ID
        if (!mongoose.Types.ObjectId.isValid(careerPathId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid career path ID.',
            });
        }

        // Find Career Path
        const careerPath = await CareerPath.findById(careerPathId);

        if (!careerPath) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Career path not found.',
            });
        }

        // Check current status
        if (careerPath.status === 'ACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Career path is already active.',
            });
        }

        if (careerPath.status === 'DELETED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'A deleted career path cannot be activated.',
            });
        }

        // Activate Career Path
        careerPath.status = 'ACTIVE';

        await careerPath.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Career path activated successfully.',
            data: {
                careerPath,
            },
        });

    } catch (error) {
        console.error('Activate Career Path Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};
