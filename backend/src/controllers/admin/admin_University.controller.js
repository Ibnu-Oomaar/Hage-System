import University from '../../schema/university.schema.js';

// ==========================================
// 1. CREATE UNIVERSITY
// ==========================================

export const createUniversity = async (req, res) => {
    try {
        const {
            name,
            slug,
            logo,
            coverImage,
            description,
            location,
            website,
            email,
            phone,
            establishedYear,
            ranking,
        } = req.body || {};

        // 1. VALIDATE REQUIRED FIELDS
        if (
            typeof name !== 'string' ||
            !name.trim() ||
            typeof slug !== 'string' ||
            !slug.trim() ||
            typeof description !== 'string' ||
            !description.trim() ||
            typeof location?.city !== 'string' ||
            !location.city.trim()
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Name, slug, description, and city are required.',
            });
        }

        // 2. VALIDATE ADMIN INFORMATION
        if (!req.user?.id) {
            return res.status(401).json({
                isSuccess: false,
                message: 'Admin authentication is required.',
            });
        }

        // 3. NORMALIZE UNIVERSITY DATA
        const universityName = name.trim();
        const universitySlug = slug.trim().toLowerCase();

        // 4. CHECK EXISTING UNIVERSITY
        const existingUniversity = await University.findOne({
            $or: [
                { name: universityName },
                { slug: universitySlug },
            ],
        });

        if (existingUniversity) {
            return res.status(409).json({
                isSuccess: false,
                message: 'A university with this name or slug already exists.',
            });
        }

        // 5. CREATE UNIVERSITY
        const university = await University.create({
            name: universityName,
            slug: universitySlug,
            logo,
            coverImage,
            description: description.trim(),

            location: {
                city: location.city.trim(),
                country: location.country?.trim() || 'Somaliland',
                address: location.address?.trim() || null,
            },

            website,
            email,
            phone,
            establishedYear,
            ranking,

            // ADMIN WHO CREATED THE UNIVERSITY
            createdBy: req.user.id,
        });

        // 6. SEND SUCCESS RESPONSE
        return res.status(201).json({
            isSuccess: true,
            message: 'University created successfully.',
            data: {
                university,
            },
        });

    } catch (error) {
        console.error('Create University Error:', error);

        // 7. HANDLE DUPLICATE KEY ERROR
        if (error.code === 11000) {
            return res.status(409).json({
                isSuccess: false,
                message: 'A university with this name or slug already exists.',
            });
        }

        // 8. HANDLE MONGOOSE VALIDATION ERRORS
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                isSuccess: false,
                message: error.message,
            });
        }

        // 9. HANDLE SERVER ERRORS
        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while creating the university.',
        });
    }
};
    


// ==========================================
// 2. GET ALL UNIVERSITIES
// ==========================================

export const getAllUniversities = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search,
            status,
        } = req.query;

        // 1. VALIDATE PAGINATION
        const currentPage = Math.max(1, parseInt(page, 10) || 1);
        const perPage = Math.min(
            100,
            Math.max(1, parseInt(limit, 10) || 10)
        );

        const skip = (currentPage - 1) * perPage;

        // 2. BUILD SEARCH FILTER
        const filter = {};

        if (search && search.trim()) {
            const escapedSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                '\\$&'
            );

            filter.$or = [
                { name: { $regex: escapedSearch, $options: 'i' } },
                { slug: { $regex: escapedSearch, $options: 'i' } },
                { 'location.city': { $regex: escapedSearch, $options: 'i' } },
            ];
        }

        // 3. FILTER BY STATUS
        if (status) {
            if (!['ACTIVE', 'INACTIVE', 'SUSPENDED', 'DELETED'].includes(status.toUpperCase())) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid university status.',
                });
            }

            filter.status = status.toUpperCase();
        }

        // 4. GET UNIVERSITIES AND TOTAL COUNT
        const [universities, totalUniversities] = await Promise.all([
            University.find(filter)
                .populate('createdBy', 'firstName lastName email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(perPage),

            University.countDocuments(filter),
        ]);

        // 5. CALCULATE PAGINATION
        const totalPages = Math.ceil(totalUniversities / perPage);

        // 6. SEND RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'Universities retrieved successfully.',
            data: {
                universities,
                pagination: {
                    currentPage,
                    perPage,
                    totalUniversities,
                    totalPages,
                    hasNextPage: currentPage < totalPages,
                    hasPrevPage: currentPage > 1,
                },
            },
        });

    } catch (error) {
        console.error('Get All Universities Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while retrieving universities.',
        });
    }
};



 // ==========================================
// 3. GET UNIVERSITY BY ID
// ==========================================

export const getUniversityById = async (req, res) => {
    try {
        const { universityId } = req.params;

        // 1. VALIDATE UNIVERSITY ID
        if (!universityId || !/^[0-9a-fA-F]{24}$/.test(universityId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid university ID.',
            });
        }

        // 2. FIND UNIVERSITY
        const university = await University.findById(universityId)
            .populate('createdBy', 'firstName lastName email');

        // 3. CHECK IF UNIVERSITY EXISTS
        if (!university) {
            return res.status(404).json({
                isSuccess: false,
                message: 'University not found.',
            });
        }

        // 4. SEND SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'University retrieved successfully.',
            data: {
                university,
            },
        });

    } catch (error) {
        console.error('Get University By ID Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while retrieving the university.',
        });
    }
};



 // ==========================================
// 4. UPDATE UNIVERSITY
// ==========================================

export const updateUniversity = async (req, res) => {
    try {
        const { universityId } = req.params;

        const {
            name,
            slug,
            logo,
            coverImage,
            description,
            location,
            website,
            email,
            phone,
            establishedYear,
            ranking,
            status,
        } = req.body || {};

        // 1. VALIDATE UNIVERSITY ID
        if (!/^[0-9a-fA-F]{24}$/.test(universityId || '')) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid university ID.',
            });
        }

        // 2. FIND UNIVERSITY
        const university = await University.findById(universityId);

        if (!university) {
            return res.status(404).json({
                isSuccess: false,
                message: 'University not found.',
            });
        }

        // 3. VALIDATE AND UPDATE NAME
        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'University name must be a valid string.',
                });
            }
            university.name = name.trim();
        }

        // 4. VALIDATE AND UPDATE SLUG
        if (slug !== undefined) {
            if (typeof slug !== 'string' || !slug.trim()) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'University slug must be a valid string.',
                });
            }
            university.slug = slug.trim().toLowerCase();
        }

        // 5. UPDATE OPTIONAL TEXT FIELDS
        const textFields = [
            'logo',
            'coverImage',
            'website',
            'email',
            'phone',
        ];

        for (const field of textFields) {
            if (req.body[field] !== undefined) {
                if (
                    req.body[field] !== null &&
                    typeof req.body[field] !== 'string'
                ) {
                    return res.status(400).json({
                        isSuccess: false,
                        message: `${field} must be a string or null.`,
                    });
                }

                university[field] = req.body[field]?.trim() || null;
            }
        }

        // 6. UPDATE DESCRIPTION
        if (description !== undefined) {
            if (
                typeof description !== 'string' ||
                !description.trim()
            ) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Description must be a valid string.',
                });
            }
            university.description = description.trim();
        }

        // 7. UPDATE LOCATION
        if (location !== undefined) {
            if (
                !location ||
                typeof location !== 'object' ||
                Array.isArray(location)
            ) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Location must be a valid object.',
                });
            }

            if (location.city !== undefined) {
                if (
                    typeof location.city !== 'string' ||
                    !location.city.trim()
                ) {
                    return res.status(400).json({
                        isSuccess: false,
                        message: 'City must be a valid string.',
                    });
                }
                university.location.city = location.city.trim();
            }

            if (location.country !== undefined) {
                university.location.country =
                    location.country?.trim() || 'Somaliland';
            }

            if (location.address !== undefined) {
                university.location.address =
                    location.address?.trim() || null;
            }
        }

        // 8. UPDATE ESTABLISHED YEAR
        if (establishedYear !== undefined) {
            university.establishedYear = establishedYear;
        }

        // 9. UPDATE RANKING
        if (ranking !== undefined) {
            university.ranking = ranking;
        }

        // 10. UPDATE STATUS
        if (status !== undefined) {
            if (!['ACTIVE', 'INACTIVE'].includes(status)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Status must be ACTIVE or INACTIVE.',
                });
            }
            university.status = status;
        }

        // 11. SAVE UPDATED UNIVERSITY
        await university.save();

        // 12. SEND RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'University updated successfully.',
            data: {
                university,
            },
        });

    } catch (error) {
        console.error('Update University Error:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                isSuccess: false,
                message: 'A university with this name or slug already exists.',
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
            message: 'Oops! Something went wrong while updating the university.',
        });
    }
};



// ==========================================
// 5. DELETE UNIVERSITY
// ==========================================

export const deleteUniversity = async (req, res) => {
    try {
        const { universityId } = req.params;

        // 1. VALIDATE UNIVERSITY ID
        if (!/^[0-9a-fA-F]{24}$/.test(universityId || '')) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid university ID.',
            });
        }

        // 2. FIND UNIVERSITY
        const university = await University.findById(universityId);

        if (!university) {
            return res.status(404).json({
                isSuccess: false,
                message: 'University not found.',
            });
        }

        // 3. CHECK IF ALREADY DELETED
        if (university.status === 'DELETED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'This university is already deleted.',
            });
        }

        // 4. SOFT DELETE UNIVERSITY
        university.status = 'DELETED';

        await university.save();

        // 5. SEND RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'University deleted successfully.',
            data: {
                universityId: university._id,
                status: university.status,
            },
        });

    } catch (error) {
        console.error('Delete University Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while deleting the university.',
        });
    }
};

export const deactivateUniversity = async (req, res) => {
    try {
        const { universityId } = req.params;
        if (!/^[0-9a-fA-F]{24}$/.test(universityId || '')) {
            return res.status(400).json({ isSuccess: false, message: 'Invalid university ID.' });
        }

        const university = await University.findById(universityId);
        if (!university) {
            return res.status(404).json({ isSuccess: false, message: 'University not found.' });
        }
        if (university.status === 'DELETED') {
            return res.status(400).json({ isSuccess: false, message: 'A deleted university cannot be deactivated.' });
        }
        if (university.status === 'INACTIVE') {
            return res.status(400).json({ isSuccess: false, message: 'This university is already inactive.' });
        }

        university.status = 'INACTIVE';
        await university.save();
        return res.status(200).json({
            isSuccess: true,
            message: 'University deactivated successfully.',
            data: { universityId: university._id, status: university.status },
        });
    } catch (error) {
        console.error('Deactivate University Error:', error);
        return res.status(500).json({ isSuccess: false, message: 'Oops! Something went wrong while deactivating the university.' });
    }
};



// ==========================================
// 6. SUSPEND UNIVERSITY
// ==========================================

export const suspendUniversity = async (req, res) => {
    try {
        const { universityId } = req.params;

        // 1. VALIDATE UNIVERSITY ID
        if (!/^[0-9a-fA-F]{24}$/.test(universityId || '')) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid university ID.',
            });
        }

        // 2. FIND UNIVERSITY
        const university = await University.findById(universityId);

        if (!university) {
            return res.status(404).json({
                isSuccess: false,
                message: 'University not found.',
            });
        }

        // 3. CHECK CURRENT STATUS
        if (university.status === 'SUSPENDED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'This university is already suspended.',
            });
        }

        if (university.status === 'INACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'An inactive university cannot be suspended.',
            });
        }
        if (university.status === 'DELETED') {
            return res.status(400).json({ isSuccess: false, message: 'A deleted university cannot be suspended.' });
        }

        // 4. SUSPEND UNIVERSITY
        university.status = 'SUSPENDED';
        await university.save();

        // 5. SEND SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'University suspended successfully.',
            data: {
                universityId: university._id,
                status: university.status,
            },
        });

    } catch (error) {
        console.error('Suspend University Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while suspending the university.',
        });
    }
};


// ==========================================
// 7. ACTIVATE UNIVERSITY
// ==========================================

export const activate_University = async (req, res) => {
    try {
        const { universityId } = req.params;

        // 1. VALIDATE UNIVERSITY ID
        if (!/^[0-9a-fA-F]{24}$/.test(universityId || '')) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid university ID.',
            });
        }

        // 2. FIND UNIVERSITY
        const university = await University.findById(universityId);

        if (!university) {
            return res.status(404).json({
                isSuccess: false,
                message: 'University not found.',
            });
        }

        // 3. CHECK CURRENT STATUS
        if (university.status === 'ACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'This university is already active.',
            });
        }

        // 4. ACTIVATE UNIVERSITY
        university.status = 'ACTIVE';
        await university.save();

        // 5. SEND SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'University activated successfully.',
            data: {
                universityId: university._id,
                status: university.status,
            },
        });

    } catch (error) {
        console.error('Activate University Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while activating the university.',
        });
    }
};


// ==========================================
// 7. ACTIVATE UNIVERSITY
// ==========================================

export const activateUniversity = async (req, res) => {
    try {
        const { universityId } = req.params;

        // 1. VALIDATE UNIVERSITY ID
        if (!/^[0-9a-fA-F]{24}$/.test(universityId || '')) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid university ID.',
            });
        }

        // 2. FIND UNIVERSITY
        const university = await University.findById(universityId);

        if (!university) {
            return res.status(404).json({
                isSuccess: false,
                message: 'University not found.',
            });
        }

        // 3. CHECK CURRENT STATUS
        if (university.status === 'ACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'This university is already active.',
            });
        }

        if (university.status === 'DELETED') {
            return res.status(400).json({ isSuccess: false, message: 'A deleted university cannot be activated.' });
        }

        // 4. ACTIVATE UNIVERSITY
        university.status = 'ACTIVE';

        await university.save();

        // 5. SEND SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'University activated successfully.',
            data: {
                universityId: university._id,
                status: university.status,
            },
        });

    } catch (error) {
        console.error('Activate University Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while activating the university.',
        });
    }
};
