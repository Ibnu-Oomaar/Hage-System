import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
// USER ROUTES
import userAuthRoutes from './routes/user/user_Auth.route.js';
import aiChatRoutes from './routes/user/aiChat.route.js';
import assessmentResultRoutes from './routes/user/assessmentResult.route.js';
import aiRecommendationRoutes from './routes/user/aiRecommendation.route.js';
import savedFacultyRoutes from './routes/user/savedFaculty.route.js';
import publicCatalogRoutes from './routes/public/catalog.route.js';


// ADMIN ROUTES
import adminAuthRoutes from './routes/admin/admin_Auth.route.js';
import adminUserRoutes from './routes/admin/admin_User.route.js';
import adminUniversityRoutes from './routes/admin/admin_University.route.js';
import adminDepartmentRoutes from './routes/admin/admin_Department.route.js';
import adminFacultyRoutes from './routes/admin/admin_Faculty.route.js';
import adminCareerPathRoutes from './routes/admin/admin_CareerPath.route.js';
import adminAssessmentQuestionRoutes from './routes/admin/admin_AssessmentQuestion.route.js';
import adminCareerAdvisorRoutes from './routes/admin/admin_CareerAdvisor.route.js';
import adminReportRoutes from './routes/admin/admin_Report.route.js';
import adminDashboardRoutes from './routes/admin/admin_Dashboard.route.js';

// ==========================================
    // ENVIRONMENT CONFIGURATION
    // ==========================================

    dotenv.config();

    // ==========================================
    // ROUTE IMPORTS
    // ==========================================
// ==========================================
    // EXPRESS SERVER
    // ==========================================

    const server = express();

    // ==========================================
    // GLOBAL MIDDLEWARES
    // ==========================================

    server.use(express.json());
    server.use(express.urlencoded({ extended: true }));

    server.use(
        cors({
            origin: process.env.CLIENT_URL || 'http://localhost:5173',
            credentials: true,
        })
    );

    server.use(helmet());
    server.use(cookieParser());

    // ==========================================
    // API ROUTES
    // ==========================================

    // USER
    server.use('/api/user/auth', userAuthRoutes);
    server.use('/api/user/ai', aiChatRoutes);
    server.use('/api/user/assessment-results', assessmentResultRoutes);
    server.use('/api/user/ai-recommendations', aiRecommendationRoutes);
    server.use('/api/user/saved-faculties', savedFacultyRoutes);
    server.use('/api/catalog', publicCatalogRoutes);


    // ADMIN
    server.use('/api/admin/auth', adminAuthRoutes);
    server.use('/api/admin/dashboard', adminDashboardRoutes);
    server.use('/api/admin/users', adminUserRoutes);
    server.use('/api/admin/universities', adminUniversityRoutes);
    server.use('/api/admin/departments', adminDepartmentRoutes);
    server.use('/api/admin/faculties', adminFacultyRoutes);
    server.use('/api/admin/career-paths', adminCareerPathRoutes);
    server.use('/api/admin/assessment-questions', adminAssessmentQuestionRoutes);
    server.use('/api/admin/career-advisors', adminCareerAdvisorRoutes);
    server.use('/api/admin/reports', adminReportRoutes);
    // ==========================================
    // 404 NOT FOUND
    // ==========================================

    server.use((req, res) => {
        return res.status(404).json({
            isSuccess: false,
            message: `Sorry, route ${req.originalUrl} was not found.`,
        });
    });

    // ==========================================
    // GLOBAL ERROR HANDLER
    // ==========================================

    server.use((error, req, res, next) => {
        console.error('Server Error:', error);

        if (res.headersSent) {
            return next(error);
        }

        const errorStatus = Number(error.status || error.statusCode);

        const statusCode =
            Number.isInteger(errorStatus) &&
            errorStatus >= 400 &&
            errorStatus < 600
                ? errorStatus
                : 500;

        return res.status(statusCode).json({
            isSuccess: false,
            message:
                statusCode >= 500
                    ? 'Oops! Something went wrong on the server.'
                    : 'The request could not be processed.',
        });
    });

    // ==========================================
    // DATABASE CONNECTION
    // ==========================================

    const connectToDatabase = async () => {
        try {
            await mongoose.connect(process.env.MONGODB_URI);

            console.log('Successfully connected database to MongoDB');

        } catch (error) {
            console.error('Error connecting to MongoDB:', error);
            throw error;
        }
    };

    // ==========================================
    // SERVER PORT
    // ==========================================

    const port = process.env.PORT || 4040;

    // ==========================================
    // START SERVER
    // ==========================================

    const listeningServer = async () => {
        try {
            await connectToDatabase();

            server.listen(port, () => {
                console.log(
                    `Hage Server successfully started on port ${port}`
                );
            });

        } catch (error) {
            console.error('Error starting the server:', error);
            process.exit(1);
        }
    };

    listeningServer();
