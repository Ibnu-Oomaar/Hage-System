import mongoose from 'mongoose';
import User from '../../schema/user.schema.js';

// 1. GET ALL USERS
export const getAllUsers = async (req, res) => {
    try {
        const {
            search,
            status,
            authProvider,
            page = 1,
            limit = 10,
        } = req.query;

        // 1. VALIDATE PAGINATION
        const currentPage = Math.max(1, Number(page));
        const perPage = Math.min(100, Math.max(1, Number(limit)));

        if (!Number.isInteger(currentPage) || !Number.isInteger(perPage)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Invalid pagination values.',
            });
        }

        // 2. BUILD FILTER
        const filter = {
            role: 'USER',
        };

        if (status) {
            if (!['ACTIVE', 'SUSPENDED', 'DELETED'].includes(status)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Oops! Invalid user status.',
                });
            }

            filter.status = status;
        }

        if (authProvider) {
            if (!['LOCAL', 'GOOGLE', 'BOTH'].includes(authProvider)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Oops! Invalid authentication provider.',
                });
            }

            filter.authProvider = authProvider;
        }

        // 3. SEARCH USERS
        if (search && search.trim()) {
            const searchRegex = new RegExp(
                search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
                'i'
            );

            filter.$or = [
                { firstName: searchRegex },
                { lastName: searchRegex },
                { email: searchRegex },
                { phone: searchRegex },
            ];
        }

        // 4. GET TOTAL USERS
        const totalUsers = await User.countDocuments(filter);

        // 5. GET USERS WITH PAGINATION
        const users = await User.find(filter)
            .select(
                'firstName lastName email phone role status authProvider isEmailVerified profile lastLoginAt createdAt updatedAt'
            )
            .sort({ createdAt: -1 })
            .skip((currentPage - 1) * perPage)
            .limit(perPage)
            .lean();

        // 6. RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'Users retrieved successfully.',
            data: {
                users,
                pagination: {
                    totalUsers,
                    currentPage,
                    totalPages: Math.ceil(totalUsers / perPage),
                    limit: perPage,
                    hasNextPage: currentPage * perPage < totalUsers,
                    hasPreviousPage: currentPage > 1,
                },
            },
        });

    } catch (error) {
        console.error('Get All Users Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while retrieving users.',
        });
    }
};



// 2. GET USER BY ID
export const getUserById = async (req, res) => {
    try {
        const { userId } = req.params;

        // 1. VALIDATE USER ID
        if (!userId || !mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid user ID.',
            });
        }

        // 2. FIND USER
        const user = await User.findOne({
            _id: userId,
            role: 'USER',
        }).select(
            'firstName lastName email phone role status authProvider isEmailVerified profile studentPreferences savedFaculties lastLoginAt createdAt updatedAt'
        );

        // 3. CHECK USER EXISTENCE
        if (!user) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Sorry, the requested user could not be found.',
            });
        }

        // 4. SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'User details retrieved successfully.',
            data: {
                user,
            },
        });

    } catch (error) {
        console.error('Get User By ID Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while retrieving user details.',
        });
    }
};



// 3. UPDATE USER
export const updateUser = async (req, res) => {
    try {
        const { userId } = req.params;

        const {
            firstName,
            lastName,
            phone,
            city,
            country,
            bio,
        } = req.body;

        // 1. VALIDATE USER ID
        if (!userId || !mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid user ID.',
            });
        }

        // 2. FIND USER
        const user = await User.findOne({
            _id: userId,
            role: 'USER',
        });

        if (!user) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Sorry, the requested user could not be found.',
            });
        }

        // 3. VALIDATE INPUT
        if (
            firstName === undefined &&
            lastName === undefined &&
            phone === undefined &&
            city === undefined &&
            country === undefined &&
            bio === undefined
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide at least one field to update.',
            });
        }

        // 4. UPDATE BASIC INFORMATION
        if (firstName !== undefined) {
            if (typeof firstName !== 'string' || firstName.trim().length < 2 || firstName.trim().length > 50) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Oops! First name must contain 2 to 50 characters.',
                });
            }

            user.firstName = firstName.trim();
        }

        if (lastName !== undefined) {
            if (typeof lastName !== 'string' || lastName.trim().length < 2 || lastName.trim().length > 50) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Oops! Last name must contain 2 to 50 characters.',
                });
            }

            user.lastName = lastName.trim();
        }

        if (phone !== undefined) {
            if (typeof phone !== 'string' || phone.trim().length < 7 || phone.trim().length > 20) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Oops! Please provide a valid phone number.',
                });
            }

            user.phone = phone.trim();
        }

        // 5. UPDATE PROFILE INFORMATION
        if (city !== undefined) {
            if (typeof city !== 'string' || city.trim().length > 100) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Oops! Please provide a valid city.',
                });
            }

            user.profile.city = city.trim();
        }

        if (country !== undefined) {
            if (typeof country !== 'string' || country.trim().length > 100) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Oops! Please provide a valid country.',
                });
            }

            user.profile.country = country.trim();
        }

        if (bio !== undefined) {
            if (typeof bio !== 'string' || bio.trim().length > 500) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Oops! Bio cannot exceed 500 characters.',
                });
            }

            user.profile.bio = bio.trim();
        }

        // 6. SAVE UPDATED USER
        await user.save();

        // 7. SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'User information updated successfully.',
            data: {
                user: {
                    id: user._id,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email,
                    phone: user.phone,
                    profile: user.profile,
                    status: user.status,
                },
            },
        });

    } catch (error) {
        console.error('Update User Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while updating user information.',
        });
    }
};



// 4. SUSPEND USER
export const suspendUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const { reason } = req.body;

        // 1. VALIDATE USER ID
        if (!userId || !mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid user ID.',
            });
        }

        // 2. VALIDATE SUSPENSION REASON
        if (
            typeof reason !== 'string' ||
            reason.trim().length < 5 ||
            reason.trim().length > 500
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a suspension reason between 5 and 500 characters.',
            });
        }

        // 3. FIND USER
        const user = await User.findOne({
            _id: userId,
            role: 'USER',
        });

        if (!user) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Sorry, the requested user could not be found.',
            });
        }

        // 4. CHECK CURRENT STATUS
        if (user.status === 'DELETED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! A deleted account cannot be suspended.',
            });
        }

        if (user.status === 'SUSPENDED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'This user account is already suspended.',
            });
        }

        // 5. SUSPEND USER
        user.status = 'SUSPENDED';

        await user.save();

        // 6. SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'User account suspended successfully.',
            data: {
                userId: user._id,
                status: user.status,
                reason: reason.trim(),
            },
        });

    } catch (error) {
        console.error('Suspend User Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while suspending the user account.',
        });
    }
};



// 5. ACTIVATE USER
export const activateUser = async (req, res) => {
    try {
        const { userId } = req.params;

        // 1. VALIDATE USER ID
        if (!userId || !mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid user ID.',
            });
        }

        // 2. FIND USER
        const user = await User.findOne({
            _id: userId,
            role: 'USER',
        });

        if (!user) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Sorry, the requested user could not be found.',
            });
        }

        // 3. CHECK CURRENT STATUS
        if (user.status === 'DELETED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! A deleted account cannot be activated.',
            });
        }

        if (user.status === 'ACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'This user account is already active.',
            });
        }

        // 4. ACTIVATE USER
        user.status = 'ACTIVE';

        await user.save();

        // 5. SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'User account activated successfully.',
            data: {
                userId: user._id,
                status: user.status,
            },
        });

    } catch (error) {
        console.error('Activate User Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while activating the user account.',
        });
    }
};



// 6. DELETE USER (SOFT DELETE)
export const deleteUser = async (req, res) => {
    try {
        const { userId } = req.params;

        // 1. VALIDATE USER ID
        if (!userId || !mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid user ID.',
            });
        }

        // 2. FIND USER
        const user = await User.findOne({
            _id: userId,
            role: 'USER',
        });

        if (!user) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Sorry, the requested user could not be found.',
            });
        }

        // 3. CHECK CURRENT STATUS
        if (user.status === 'DELETED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'This user account has already been deleted.',
            });
        }

        // 4. SOFT DELETE USER
        user.status = 'DELETED';

        await user.save();

        // 5. SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'User account deleted successfully.',
            data: {
                userId: user._id,
                status: user.status,
            },
        });

    } catch (error) {
        console.error('Delete User Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while deleting the user account.',
        });
    }
};
