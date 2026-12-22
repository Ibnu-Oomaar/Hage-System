
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../../schema/user.schema.js';

// USER AUTHENTICATION MIDDLEWARE
const authMiddleware = async (req, res, next) => {
    try {
        // 1. GET USER TOKEN FROM COOKIE
        const token = req.cookies?.hageToken;

        if (!token) {
            return res.status(401).json({
                isSuccess: false,
                message: 'Sorry, authentication is required. Please log in.',
            });
        }

        // 2. VERIFY JWT TOKEN
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (
            !decoded ||
            typeof decoded.id !== 'string' ||
            !mongoose.Types.ObjectId.isValid(decoded.id)
        ) {
            return res.status(401).json({
                isSuccess: false,
                message: 'Oops! Your authentication token is invalid.',
            });
        }

        // 3. FIND USER ACCOUNT
        const user = await User.findById(decoded.id).select(
            '_id role status isEmailVerified'
        );

        if (!user) {
            return res.status(401).json({
                isSuccess: false,
                message: 'Sorry, this account could not be authenticated.',
            });
        }

        // 4. CHECK THE TOKEN AND DATABASE ROLES
        if (decoded.role !== 'USER' || user.role !== 'USER') {
            return res.status(403).json({
                isSuccess: false,
                message: 'Oops! You do not have permission to access this resource.',
            });
        }

        // 5. CHECK ACCOUNT STATUS
        if (user.status !== 'ACTIVE') {
            return res.status(403).json({
                isSuccess: false,
                message: 'Sorry, your account is not currently active.',
            });
        }

        // 6. CHECK EMAIL VERIFICATION
        if (!user.isEmailVerified) {
            return res.status(403).json({
                isSuccess: false,
                message: 'Please verify your email before accessing this resource.',
            });
        }

        // 7. ATTACH USER INFORMATION TO REQUEST
        req.user = {
            id: user._id.toString(),
            role: user.role,
        };

        // 8. CONTINUE TO NEXT MIDDLEWARE OR CONTROLLER
        next();

    } catch (error) {

        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                isSuccess: false,
                message: 'Your session has expired. Please log in again.',
            });
        }

        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                isSuccess: false,
                message: 'Oops! Your authentication token is invalid.',
            });
        }

        console.error('User Authentication Middleware Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong during authentication.',
        });
    }
};

export default authMiddleware;
