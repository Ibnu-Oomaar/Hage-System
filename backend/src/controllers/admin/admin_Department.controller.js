import Department from '../../schema/department.schema.js';
import University from '../../schema/university.schema.js';

// ==========================================
// 1. CREATE DEPARTMENT
// ==========================================

export const createDepartment = async (req, res) => {
    try {
        const {
            name,
            slug,
            description,
            university,
            image,
        } = req.body || {};

        // 1. VALIDATE REQUIRED FIELDS
        if (
            !name ||
            !slug ||
            !description ||
            !university
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Please provide all required department fields.',
            });
        }

        // 2. VALIDATE UNIVERSITY ID
        if (!/^[0-9a-fA-F]{24}$/.test(university)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid university ID.',
            });
        }

        // 3. CHECK UNIVERSITY EXISTS
        const universityExists = await University.findById(university);

        if (!universityExists) {
            return res.status(404).json({
                isSuccess: false,
                message: 'University not found.',
            });
        }

        // 4. CHECK UNIVERSITY STATUS
        if (universityExists.status !== 'ACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Departments cannot be added to an inactive or suspended university.',
            });
        }

        // 5. CHECK DUPLICATE DEPARTMENT
        const existingDepartment = await Department.findOne({
            university,
            $or: [
                { name: name.trim() },
                { slug: slug.trim().toLowerCase() },
            ],
        }).collation({ locale: 'en', strength: 2 });

        if (existingDepartment) {
            return res.status(409).json({
                isSuccess: false,
                message: 'A department with this name or slug already exists in this university.',
            });
        }

        // 6. CREATE DEPARTMENT
        const department = await Department.create({
            name,
            slug,
            description,
            university,
            image: image || null,
            createdBy: req.user.id,
        });

        // 7. SUCCESS RESPONSE
        return res.status(201).json({
            isSuccess: true,
            message: 'Department created successfully.',
            data: department,
        });

    } catch (error) {
        console.error('Create Department Error:', error);

        // HANDLE DUPLICATE KEY ERROR
        if (error.code === 11000) {
            return res.status(409).json({
                isSuccess: false,
                message: 'This department already exists in this university.',
            });
        }

        // HANDLE VALIDATION ERROR
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                isSuccess: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while creating the department.',
        });
    }
};



export const getAllDepartments = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search,
            status,
            university,
        } = req.query;

        // 1. VALIDATE PAGINATION
        const pageNumber = Number(page);
        const limitNumber = Number(limit);

        if (
            !Number.isInteger(pageNumber) ||
            !Number.isInteger(limitNumber) ||
            pageNumber < 1 ||
            limitNumber < 1 ||
            limitNumber > 100
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid pagination parameters.',
            });
        }

        // 2. BUILD FILTER
        const filter = {};

        if (search) {
            filter.$or = [
                { name: { $regex: search.trim(), $options: 'i' } },
                { slug: { $regex: search.trim(), $options: 'i' } },
                { description: { $regex: search.trim(), $options: 'i' } },
            ];
        }

        // 3. STATUS FILTER
        if (status) {
            const allowedStatuses = [
                'ACTIVE',
                'INACTIVE',
                'SUSPENDED',
                'DELETED',
            ];

            if (!allowedStatuses.includes(status.toUpperCase())) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid department status.',
                });
            }

            filter.status = status.toUpperCase();
        }

        // 4. UNIVERSITY FILTER
        if (university) {
            if (!/^[0-9a-fA-F]{24}$/.test(university)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid university ID.',
                });
            }

            filter.university = university;
        }

        // 5. FETCH DEPARTMENTS
        const skip = (pageNumber - 1) * limitNumber;

        const [departments, totalDepartments] = await Promise.all([
            Department.find(filter)
                .populate('university', 'name slug logo')
                .populate('createdBy', 'firstName lastName email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNumber),

            Department.countDocuments(filter),
        ]);

        // 6. CALCULATE PAGINATION
        const totalPages = Math.ceil(
            totalDepartments / limitNumber
        );

        // 7. SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'Departments retrieved successfully.',
            data: {
                departments,
                pagination: {
                    totalDepartments,
                    totalPages,
                    currentPage: pageNumber,
                    limit: limitNumber,
                    hasNextPage: pageNumber < totalPages,
                    hasPrevPage: pageNumber > 1,
                },
            },
        });

    } catch (error) {
        console.error('Get All Departments Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while retrieving departments.',
        });
    }
};



export const getDepartmentById = async (req, res) => {
    try {
        const { departmentId } = req.params;

        // 1. VALIDATE DEPARTMENT ID
        if (!/^[0-9a-fA-F]{24}$/.test(departmentId || '')) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid department ID.',
            });
        }

        // 2. FIND DEPARTMENT
        const department = await Department.findById(departmentId)
            .populate('university', 'name slug logo coverImage description location website email phone establishedYear ranking status')
            .populate('createdBy', 'firstName lastName email');

        // 3. CHECK DEPARTMENT EXISTS
        if (!department) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Department not found.',
            });
        }

        // 4. SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'Department retrieved successfully.',
            data: department,
        });

    } catch (error) {
        console.error('Get Department By ID Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while retrieving department details.',
        });
    }
};



export const updateDepartment = async (req, res) => {
    try {
        const { departmentId } = req.params;

        const {
            name,
            slug,
            description,
            image,
            university,
        } = req.body || {};

        // 1. VALIDATE DEPARTMENT ID
        if (!/^[0-9a-fA-F]{24}$/.test(departmentId || '')) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid department ID.',
            });
        }

        // 2. FIND DEPARTMENT
        const department = await Department.findById(departmentId);

        if (!department) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Department not found.',
            });
        }

        // 3. CHECK REQUEST BODY
        const allowedFields = [
            'name',
            'slug',
            'description',
            'image',
            'university',
        ];

        const hasUpdateField = allowedFields.some(
            (field) => req.body?.[field] !== undefined
        );

        if (!hasUpdateField) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Please provide at least one field to update.',
            });
        }

        // 4. VALIDATE UNIVERSITY
        if (university !== undefined) {
            if (!/^[0-9a-fA-F]{24}$/.test(university)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid university ID.',
                });
            }

            const universityExists = await University.findById(university);

            if (!universityExists) {
                return res.status(404).json({
                    isSuccess: false,
                    message: 'University not found.',
                });
            }

            if (universityExists.status !== 'ACTIVE') {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Department cannot be assigned to an inactive or suspended university.',
                });
            }

            department.university = university;
        }

        // 5. UPDATE NAME
        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Department name must be a valid string.',
                });
            }

            department.name = name.trim();
        }

        // 6. UPDATE SLUG
        if (slug !== undefined) {
            if (typeof slug !== 'string' || !slug.trim()) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Department slug must be a valid string.',
                });
            }

            department.slug = slug.trim().toLowerCase();
        }

        // 7. UPDATE DESCRIPTION
        if (description !== undefined) {
            if (typeof description !== 'string' || !description.trim()) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Department description must be a valid string.',
                });
            }

            department.description = description.trim();
        }

        // 8. UPDATE IMAGE
        if (image !== undefined) {
            if (
                image !== null &&
                typeof image !== 'string'
            ) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Department image must be a valid string or null.',
                });
            }

            department.image = image?.trim() || null;
        }

        // 9. SAVE UPDATED DEPARTMENT
        await department.save();

        // 10. RETURN UPDATED DEPARTMENT
        const updatedDepartment = await Department.findById(department._id)
            .populate('university', 'name slug logo')
            .populate('createdBy', 'firstName lastName email');

        return res.status(200).json({
            isSuccess: true,
            message: 'Department updated successfully.',
            data: updatedDepartment,
        });

    } catch (error) {
        console.error('Update Department Error:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                isSuccess: false,
                message: 'A department with this name or slug already exists in this university.',
            });
        }

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                isSuccess: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while updating the department.',
        });
    }
};



export const deleteDepartment = async (req, res) => {
    try {
        const { departmentId } = req.params;

        // 1. VALIDATE DEPARTMENT ID
        if (!/^[0-9a-fA-F]{24}$/.test(departmentId || '')) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid department ID.',
            });
        }

        // 2. FIND DEPARTMENT
        const department = await Department.findById(departmentId);

        if (!department) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Department not found.',
            });
        }

        // 3. CHECK IF ALREADY DELETED
        if (department.status === 'DELETED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'This department is already deleted.',
            });
        }

        // 4. SOFT DELETE DEPARTMENT
        department.status = 'DELETED';

        await department.save();

        // 5. SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'Department deleted successfully.',
            data: {
                departmentId: department._id,
                status: department.status,
            },
        });

    } catch (error) {
        console.error('Delete Department Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while deleting the department.',
        });
    }
};

export const deactivateDepartment = async (req, res) => {
    try {
        const { departmentId } = req.params;
        if (!/^[0-9a-fA-F]{24}$/.test(departmentId || '')) {
            return res.status(400).json({ isSuccess: false, message: 'Invalid department ID.' });
        }

        const department = await Department.findById(departmentId);
        if (!department) {
            return res.status(404).json({ isSuccess: false, message: 'Department not found.' });
        }
        if (department.status === 'DELETED') {
            return res.status(400).json({ isSuccess: false, message: 'A deleted department cannot be deactivated.' });
        }
        if (department.status === 'INACTIVE') {
            return res.status(400).json({ isSuccess: false, message: 'This department is already inactive.' });
        }

        department.status = 'INACTIVE';
        await department.save();
        return res.status(200).json({
            isSuccess: true,
            message: 'Department deactivated successfully.',
            data: { departmentId: department._id, status: department.status },
        });
    } catch (error) {
        console.error('Deactivate Department Error:', error);
        return res.status(500).json({ isSuccess: false, message: 'Oops! Something went wrong while deactivating the department.' });
    }
};



export const suspendDepartment = async (req, res) => {
    try {
        const { departmentId } = req.params;

        // 1. VALIDATE DEPARTMENT ID
        if (!/^[0-9a-fA-F]{24}$/.test(departmentId || '')) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid department ID.',
            });
        }

        // 2. FIND DEPARTMENT
        const department = await Department.findById(departmentId);

        if (!department) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Department not found.',
            });
        }

        // 3. CHECK CURRENT STATUS
        if (department.status === 'SUSPENDED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'This department is already suspended.',
            });
        }

        if (department.status === 'INACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'An inactive department cannot be suspended.',
            });
        }
        if (department.status === 'DELETED') {
            return res.status(400).json({ isSuccess: false, message: 'A deleted department cannot be suspended.' });
        }

        // 4. SUSPEND DEPARTMENT
        department.status = 'SUSPENDED';

        await department.save();

        // 5. SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'Department suspended successfully.',
            data: {
                departmentId: department._id,
                status: department.status,
            },
        });

    } catch (error) {
        console.error('Suspend Department Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while suspending the department.',
        });
    }
};



export const activateDepartment = async (req, res) => {
    try {
        const { departmentId } = req.params;

        // 1. VALIDATE DEPARTMENT ID
        if (!/^[0-9a-fA-F]{24}$/.test(departmentId || '')) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid department ID.',
            });
        }

        // 2. FIND DEPARTMENT
        const department = await Department.findById(departmentId);

        if (!department) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Department not found.',
            });
        }

        // 3. CHECK CURRENT STATUS
        if (department.status === 'ACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'This department is already active.',
            });
        }

        if (department.status === 'DELETED') {
            return res.status(400).json({ isSuccess: false, message: 'A deleted department cannot be activated.' });
        }

        // 4. ACTIVATE DEPARTMENT
        department.status = 'ACTIVE';

        await department.save();

        // 5. SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'Department activated successfully.',
            data: {
                departmentId: department._id,
                status: department.status,
            },
        });

    } catch (error) {
        console.error('Activate Department Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while activating the department.',
        });
    }
};
