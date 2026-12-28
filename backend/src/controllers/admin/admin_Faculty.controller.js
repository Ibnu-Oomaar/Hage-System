import Faculty from '../../schema/faculty.schema.js';
import Department from '../../schema/department.schema.js';
import mongoose from 'mongoose';

// ==========================================
// 1. CREATE FACULTY
// ==========================================

export const createFaculty = async (req, res) => {
    try {
        const {
            name,
            slug,
            description,
            department,
            image,
        } = req.body || {};

        // 1. VALIDATE REQUIRED FIELDS
        if (
            !name?.trim() ||
            !slug?.trim() ||
            !description?.trim() ||
            !department
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Name, slug, description and department are required.',
            });
        }

        // 2. VALIDATE FIELD TYPES
        if (
            typeof name !== 'string' ||
            typeof slug !== 'string' ||
            typeof description !== 'string' ||
            (image !== undefined &&
                image !== null &&
                typeof image !== 'string')
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid faculty field values.',
            });
        }

        // 3. VALIDATE FIELD LENGTHS
        if (
            name.trim().length > 150 ||
            slug.trim().length > 150 ||
            description.trim().length > 2000
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'One or more fields exceed the allowed length.',
            });
        }

        // 4. VALIDATE DEPARTMENT ID
        if (!mongoose.Types.ObjectId.isValid(department)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid department ID.',
            });
        }

        // 5. CHECK DEPARTMENT EXISTS AND IS ACTIVE
        const existingDepartment = await Department.findOne({
            _id: department,
            status: 'ACTIVE',
        });

        if (!existingDepartment) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Active department not found.',
            });
        }

        // 6. CHECK DUPLICATE FACULTY
        const existingFaculty = await Faculty.findOne({
            department,
            $or: [
                { name: name.trim() },
                { slug: slug.trim().toLowerCase() },
            ],
        });

        if (existingFaculty) {
            return res.status(409).json({
                isSuccess: false,
                message: 'Faculty with this name or slug already exists in this department.',
            });
        }

        // 7. CREATE FACULTY
        const faculty = await Faculty.create({
            name: name.trim(),
            slug: slug.trim().toLowerCase(),
            description: description.trim(),
            department,
            image: image?.trim() || null,
            createdBy: req.user.id,
        });

        return res.status(201).json({
            isSuccess: true,
            message: 'Faculty created successfully.',
            data: faculty,
        });

    } catch (error) {
        console.error('Create Faculty Error:', error);

        // 8. HANDLE DUPLICATE KEY ERROR
        if (error.code === 11000) {
            return res.status(409).json({
                isSuccess: false,
                message: 'Faculty with this name or slug already exists in this department.',
            });
        }

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to create faculty.',
        });
    }
};



// ==========================================
// 2. GET ALL FACULTIES
// ==========================================

export const getAllFaculties = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search,
            department,
            status,
        } = req.query;

        // 1. VALIDATE PAGINATION
        const currentPage = Math.max(
            1,
            parseInt(page, 10) || 1
        );

        const perPage = Math.min(
            100,
            Math.max(1, parseInt(limit, 10) || 10)
        );

        const skip = (currentPage - 1) * perPage;

        // 2. BUILD FILTER
        const filter = {};

        if (search && search.trim()) {
            filter.$or = [
                {
                    name: {
                        $regex: search.trim(),
                        $options: 'i',
                    },
                },
                {
                    description: {
                        $regex: search.trim(),
                        $options: 'i',
                    },
                },
            ];
        }

        if (department) {
            if (!mongoose.Types.ObjectId.isValid(department)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid department ID.',
                });
            }

            filter.department = department;
        }

        if (status) {
            const allowedStatuses = [
                'ACTIVE',
                'INACTIVE',
                'SUSPENDED',
                'DELETED',
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid faculty status.',
                });
            }

            filter.status = status;
        }

        // 3. GET FACULTIES AND TOTAL COUNT
        const [faculties, totalFaculties] = await Promise.all([
            Faculty.find(filter)
                .populate({
                    path: 'department',
                    select: 'name slug university',
                    populate: {
                        path: 'university',
                        select: 'name location',
                    },
                })
                .populate('createdBy', 'firstName lastName email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(perPage),

            Faculty.countDocuments(filter),
        ]);

        // 4. RETURN FACULTIES
        return res.status(200).json({
            isSuccess: true,
            message: 'Faculties retrieved successfully.',
            results: faculties.length,
            data: {
                faculties,
                pagination: {
                    totalFaculties,
                    currentPage,
                    totalPages: Math.ceil(
                        totalFaculties / perPage
                    ),
                    limit: perPage,
                },
            },
        });

    } catch (error) {
        console.error('Get All Faculties Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to retrieve faculties.',
        });
    }
};



// ==========================================
// 3. GET FACULTY BY ID
// ==========================================

export const getFacultyById = async (req, res) => {
    try {
        const { facultyId } = req.params;

        // 1. VALIDATE FACULTY ID
        if (!mongoose.Types.ObjectId.isValid(facultyId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid faculty ID.',
            });
        }

        // 2. FIND FACULTY
        const faculty = await Faculty.findById(facultyId)
            .populate({
                path: 'department',
                select: 'name slug description university',
                populate: {
                    path: 'university',
                    select: 'name location website ranking',
                },
            })
            .populate('createdBy', 'firstName lastName email');

        // 3. CHECK FACULTY EXISTS
        if (!faculty) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Faculty not found.',
            });
        }

        // 4. RETURN FACULTY
        return res.status(200).json({
            isSuccess: true,
            message: 'Faculty retrieved successfully.',
            data: faculty,
        });

    } catch (error) {
        console.error('Get Faculty By ID Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to retrieve faculty.',
        });
    }
};



 // ==========================================
// 4. UPDATE FACULTY
// ==========================================

export const updateFaculty = async (req, res) => {
    try {
        const { facultyId } = req.params;

        const {
            name,
            slug,
            description,
            department,
            image,
        } = req.body || {};

        // 1. VALIDATE FACULTY ID
        if (!mongoose.Types.ObjectId.isValid(facultyId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid faculty ID.',
            });
        }

        // 2. FIND EXISTING FACULTY
        const faculty = await Faculty.findById(facultyId);

        if (!faculty) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Faculty not found.',
            });
        }

        // 3. VALIDATE NAME
        if (name !== undefined) {
            if (
                typeof name !== 'string' ||
                !name.trim() ||
                name.trim().length > 150
            ) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Faculty name must be between 1 and 150 characters.',
                });
            }

            faculty.name = name.trim();
        }

        // 4. VALIDATE SLUG
        if (slug !== undefined) {
            if (
                typeof slug !== 'string' ||
                !slug.trim() ||
                slug.trim().length > 150
            ) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Faculty slug must be between 1 and 150 characters.',
                });
            }

            faculty.slug = slug.trim().toLowerCase();
        }

        // 5. VALIDATE DESCRIPTION
        if (description !== undefined) {
            if (
                typeof description !== 'string' ||
                !description.trim() ||
                description.trim().length > 2000
            ) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Faculty description must be between 1 and 2000 characters.',
                });
            }

            faculty.description = description.trim();
        }

        // 6. VALIDATE DEPARTMENT
        if (department !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(department)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid department ID.',
                });
            }

            const existingDepartment = await Department.findOne({
                _id: department,
                status: 'ACTIVE',
            });

            if (!existingDepartment) {
                return res.status(404).json({
                    isSuccess: false,
                    message: 'Active department not found.',
                });
            }

            faculty.department = department;
        }

        // 7. VALIDATE IMAGE
        if (image !== undefined) {
            if (
                image !== null &&
                (typeof image !== 'string' ||
                    image.trim().length > 2000)
            ) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid faculty image.',
                });
            }

            faculty.image = image?.trim() || null;
        }

        // 8. SAVE UPDATED FACULTY
        await faculty.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Faculty updated successfully.',
            data: faculty,
        });

    } catch (error) {
        console.error('Update Faculty Error:', error);

        // 9. HANDLE DUPLICATE KEY ERROR
        if (error.code === 11000) {
            return res.status(409).json({
                isSuccess: false,
                message: 'Faculty with this name or slug already exists in this department.',
            });
        }

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to update faculty.',
        });
    }
};



// ==========================================
// 5. DELETE / DEACTIVATE FACULTY
// ==========================================

export const deactivateFaculty = async (req, res) => {
    try {
        const { facultyId } = req.params;

        // 1. VALIDATE FACULTY ID
        if (!mongoose.Types.ObjectId.isValid(facultyId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid faculty ID.',
            });
        }

        // 2. FIND FACULTY
        const faculty = await Faculty.findById(facultyId);

        if (!faculty) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Faculty not found.',
            });
        }

        // 3. CHECK CURRENT STATUS
        if (faculty.status === 'INACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Faculty is already inactive.',
            });
        }

        if (faculty.status === 'DELETED') {
            return res.status(400).json({ isSuccess: false, message: 'A deleted faculty cannot be deactivated.' });
        }

        // 4. DEACTIVATE FACULTY
        faculty.status = 'INACTIVE';

        await faculty.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Faculty deactivated successfully.',
            data: faculty,
        });

    } catch (error) {
        console.error('Deactivate Faculty Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to deactivate faculty.',
        });
    }
};

export const deleteFaculty = async (req, res) => {
    try {
        const { facultyId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(facultyId)) {
            return res.status(400).json({ isSuccess: false, message: 'Invalid faculty ID.' });
        }

        const faculty = await Faculty.findById(facultyId);
        if (!faculty) {
            return res.status(404).json({ isSuccess: false, message: 'Faculty not found.' });
        }
        if (faculty.status === 'DELETED') {
            return res.status(400).json({ isSuccess: false, message: 'Faculty is already deleted.' });
        }

        faculty.status = 'DELETED';
        await faculty.save();
        return res.status(200).json({
            isSuccess: true,
            message: 'Faculty deleted successfully.',
            data: faculty,
        });
    } catch (error) {
        console.error('Delete Faculty Error:', error);
        return res.status(500).json({ isSuccess: false, message: 'Failed to delete faculty.' });
    }
};



// ==========================================
// 6. SUSPEND FACULTY
// ==========================================

export const suspendFaculty = async (req, res) => {
    try {
        const { facultyId } = req.params;
        const { reason } = req.body || {};

        // 1. VALIDATE FACULTY ID
        if (!mongoose.Types.ObjectId.isValid(facultyId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid faculty ID.',
            });
        }

        // 2. VALIDATE REASON
        if (
            typeof reason !== 'string' ||
            !reason.trim()
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Suspension reason is required.',
            });
        }

        // 3. FIND FACULTY
        const faculty = await Faculty.findById(facultyId);

        if (!faculty) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Faculty not found.',
            });
        }

        // 4. CHECK CURRENT STATUS
        if (faculty.status === 'SUSPENDED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Faculty is already suspended.',
            });
        }
        if (faculty.status === 'DELETED') {
            return res.status(400).json({ isSuccess: false, message: 'A deleted faculty cannot be suspended.' });
        }

        // 5. SUSPEND FACULTY
        faculty.status = 'SUSPENDED';

        await faculty.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Faculty suspended successfully.',
            data: {
                faculty,
                suspensionReason: reason.trim(),
            },
        });

    } catch (error) {
        console.error('Suspend Faculty Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to suspend faculty.',
        });
    }
};



// ==========================================
// 7. ACTIVATE FACULTY
// ==========================================

export const activateFaculty = async (req, res) => {
    try {
        const { facultyId } = req.params;

        // 1. VALIDATE FACULTY ID
        if (!mongoose.Types.ObjectId.isValid(facultyId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid faculty ID.',
            });
        }

        // 2. FIND FACULTY
        const faculty = await Faculty.findById(facultyId);

        if (!faculty) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Faculty not found.',
            });
        }

        // 3. CHECK CURRENT STATUS
        if (faculty.status === 'ACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Faculty is already active.',
            });
        }

        if (faculty.status === 'DELETED') {
            return res.status(400).json({ isSuccess: false, message: 'A deleted faculty cannot be activated.' });
        }

        // 4. CHECK PARENT DEPARTMENT
        const department = await Department.findById(
            faculty.department
        );

        if (!department || department.status !== 'ACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Cannot activate faculty because its department is not active.',
            });
        }

        // 5. ACTIVATE FACULTY
        faculty.status = 'ACTIVE';

        await faculty.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Faculty activated successfully.',
            data: faculty,
        });

    } catch (error) {
        console.error('Activate Faculty Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to activate faculty.',
        });
    }
};
