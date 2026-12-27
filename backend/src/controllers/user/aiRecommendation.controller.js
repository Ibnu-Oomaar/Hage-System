import mongoose from 'mongoose';

import AIRecommendation from '../../schema/aiRecommendation.schema.js';
import AssessmentQuestion from '../../schema/assessmentQuestion.schema.js';
import AssessmentResult from '../../schema/assessmentResult.schema.js';
import Faculty from '../../schema/faculty.schema.js';
import { analyzeAssessment } from '../../services/assessmentAnalysis.service.js';
import { createAssessmentRecommendation } from '../../services/aiRecommendation.service.js';

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export const generateAIRecommendation = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { assessmentResultId } = req.params;

        if (!isValidObjectId(assessmentResultId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment result ID.',
            });
        }

        const assessmentResult = await AssessmentResult.findOne({
            _id: assessmentResultId,
            student: studentId,
        });

        if (!assessmentResult) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment result not found.',
            });
        }

        if (assessmentResult.status !== 'COMPLETED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Complete this assessment before generating recommendations.',
            });
        }

        if (!assessmentResult.answers?.length) {
            return res.status(400).json({
                isSuccess: false,
                message: 'This assessment result does not contain answers for recommendations.',
            });
        }

        const questions = await AssessmentQuestion.find({
            _id: { $in: assessmentResult.answers.map((answer) => answer.question) },
        });

        if (questions.length === 0) {
            return res.status(409).json({
                isSuccess: false,
                message: 'The questions for this assessment result are no longer available.',
            });
        }

        let analysis;
        try {
            analysis = await analyzeAssessment({
                answers: assessmentResult.answers,
                questions,
                riasecScores: assessmentResult.riasecScores?.toObject?.() || assessmentResult.riasecScores || {},
                sectionScores: assessmentResult.sectionScores?.toObject?.() || assessmentResult.sectionScores || {},
            });
        } catch (error) {
            console.error('Generate AI Recommendation Analysis Error:', error);
            return res.status(502).json({
                isSuccess: false,
                message: 'AI recommendations are temporarily unavailable. Your assessment result has not been changed.',
            });
        }

        const recommendation = await createAssessmentRecommendation({
            studentId,
            assessmentResultId: assessmentResult._id,
            analysis,
            riasecScores: assessmentResult.riasecScores?.toObject?.() || assessmentResult.riasecScores || {},
        });

        const savedRecommendation = await AIRecommendation.findOne({
            _id: recommendation._id,
            student: studentId,
        })
            .populate({
                path: 'recommendedFaculties.faculty',
                populate: { path: 'department', populate: { path: 'university' } },
            })
            .populate({
                path: 'recommendedFaculties.offeringFaculties',
                populate: { path: 'department', populate: { path: 'university' } },
            })
            .populate('selectedFaculty')
            .populate('selectedUniversity')
            .populate({
                path: 'assessmentResult',
                select: 'assessment resultSlug createdAt completedAt',
                populate: { path: 'assessment', select: 'title slug' },
            });

        return res.status(201).json({
            isSuccess: true,
            message: 'AI recommendations generated successfully.',
            data: { recommendation: savedRecommendation },
        });
    } catch (error) {
        console.error('Generate AI Recommendation Error:', error);
        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};

// ==========================================
// 1. GET ALL STUDENT RECOMMENDATIONS
// ==========================================

export const selectRecommendationUniversity = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { recommendationId } = req.params;
        const { facultyId } = req.body;

        if (!isValidObjectId(recommendationId) || !isValidObjectId(facultyId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid recommendation or faculty ID.',
            });
        }

        const recommendation = await AIRecommendation.findOne({
            _id: recommendationId,
            student: studentId,
        });

        if (!recommendation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'AI recommendation not found.',
            });
        }

        const facultyRecommendation = recommendation.recommendedFaculties.find((entry) =>
            entry.offeringFaculties?.some((id) => id.toString() === facultyId)
        );

        if (!facultyRecommendation) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Choose an active university offering for one of the recommended faculties.',
            });
        }

        if (!facultyRecommendation.faculty || !isValidObjectId(facultyRecommendation.faculty)) {
            return res.status(409).json({
                isSuccess: false,
                message: 'The recommended faculty is no longer available.',
            });
        }

        const faculty = await Faculty.findOne({ _id: facultyId, status: 'ACTIVE' })
            .populate({
                path: 'department',
                match: { status: 'ACTIVE' },
                populate: {
                    path: 'university',
                    match: { status: 'ACTIVE', 'location.country': /^somaliland$/i },
                },
            });

        if (!faculty?.department?.university) {
            return res.status(409).json({
                isSuccess: false,
                message: 'This university offering is no longer available.',
            });
        }

        const topFaculty = await Faculty.findOne({
            _id: facultyRecommendation.faculty,
            status: 'ACTIVE',
        }).select('name');

        if (!topFaculty || topFaculty.name.trim().toLocaleLowerCase() !== faculty.name.trim().toLocaleLowerCase()) {
            return res.status(409).json({
                isSuccess: false,
                message: 'The recommended faculty offering has changed. Refresh your recommendations before selecting a university.',
            });
        }

        recommendation.selectedFaculty = faculty._id;
        recommendation.selectedUniversity = faculty.department.university._id;
        await recommendation.save();

        const savedRecommendation = await AIRecommendation.findOne({
            _id: recommendation._id,
            student: studentId,
        })
            .populate({
                path: 'recommendedFaculties.faculty',
                populate: { path: 'department', populate: { path: 'university' } },
            })
            .populate({
                path: 'recommendedFaculties.offeringFaculties',
                populate: { path: 'department', populate: { path: 'university' } },
            })
            .populate({
                path: 'selectedFaculty',
                populate: { path: 'department', populate: { path: 'university' } },
            })
            .populate('selectedUniversity')
            .populate({
                path: 'assessmentResult',
                select: 'assessment resultSlug createdAt completedAt',
                populate: { path: 'assessment', select: 'title slug' },
            });

        return res.status(200).json({
            isSuccess: true,
            message: 'University selection saved successfully.',
            data: { recommendation: savedRecommendation },
        });
    } catch (error) {
        console.error('Select Recommendation University Error:', error);
        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};

export const getAllAIRecommendations = async (req, res) => {
    try {
        const studentId = req.user.id;

        const {
            page = 1,
            limit = 10,
            status,
        } = req.query;

        const pageNumber = Number(page);
        const limitNumber = Number(limit);

        // VALIDATE PAGINATION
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

        // VALIDATE STATUS
        const allowedStatuses = [
            'GENERATED',
            'VIEWED',
            'ACCEPTED',
            'REJECTED',
        ];

        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid recommendation status.',
            });
        }

        const filter = {
            student: studentId,
        };

        if (status) {
            filter.status = status;
        }

        const skip = (pageNumber - 1) * limitNumber;

        const [recommendations, total] = await Promise.all([
            AIRecommendation.find(filter)
                .populate({
                    path: 'recommendedFaculties.faculty',
                    select: 'name slug description image department',
                    populate: {
                        path: 'department',
                        select: 'name university',
                        populate: {
                            path: 'university',
                            select: 'name logo location',
                        },
                    },
                })
                .populate({
                    path: 'recommendedFaculties.offeringFaculties',
                    select: 'name slug description image department',
                    populate: {
                        path: 'department',
                        select: 'name university',
                        populate: { path: 'university', select: 'name logo location website description' },
                    },
                })
                .populate('selectedFaculty')
                .populate('selectedUniversity')
                .populate({
                    path: 'assessmentResult',
                    select: 'assessment resultSlug createdAt completedAt',
                    populate: { path: 'assessment', select: 'title slug' },
                })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNumber),

            AIRecommendation.countDocuments(filter),
        ]);

        return res.status(200).json({
            isSuccess: true,
            message: 'AI recommendations retrieved successfully.',
            results: recommendations.length,
            pagination: {
                total,
                page: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(total / limitNumber),
            },
            data: {
                recommendations,
            },
        });
    } catch (error) {
        console.error('Get All AI Recommendations Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};


// ==========================================
// 3. GET RECOMMENDATION BY ID
// ==========================================

export const getAIRecommendationById = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { recommendationId } = req.params;

        // VALIDATE ID
        if (!isValidObjectId(recommendationId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid recommendation ID.',
            });
        }

        // FIND STUDENT RECOMMENDATION
        const recommendation = await AIRecommendation.findOne({
            _id: recommendationId,
            student: studentId,
        })
            .populate({
                path: 'recommendedFaculties.faculty',
                populate: {
                    path: 'department',
                    populate: {
                        path: 'university',
                    },
                },
            })
            .populate({
                path: 'recommendedFaculties.offeringFaculties',
                populate: {
                    path: 'department',
                    populate: { path: 'university' },
                },
            })
            .populate({
                path: 'selectedFaculty',
                populate: { path: 'department', populate: { path: 'university' } },
            })
            .populate('selectedUniversity')
            .populate({
                path: 'assessmentResult',
                select: 'assessment resultSlug createdAt completedAt',
                populate: { path: 'assessment', select: 'title slug' },
            });

        if (!recommendation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'AI recommendation not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'AI recommendation retrieved successfully.',
            data: {
                recommendation,
            },
        });
    } catch (error) {
        console.error('Get AI Recommendation By ID Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};


// ==========================================
// 4. UPDATE RECOMMENDATION STATUS
// ==========================================

export const updateAIRecommendationStatus = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { recommendationId } = req.params;
        const { status } = req.body;

        // VALIDATE ID
        if (!isValidObjectId(recommendationId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid recommendation ID.',
            });
        }

        // VALIDATE STATUS
        const allowedStatuses = [
            'VIEWED',
            'ACCEPTED',
            'REJECTED',
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid recommendation status.',
            });
        }

        // FIND STUDENT RECOMMENDATION
        const recommendation = await AIRecommendation.findOne({
            _id: recommendationId,
            student: studentId,
        });

        if (!recommendation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'AI recommendation not found.',
            });
        }

        recommendation.status = status;

        await recommendation.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Recommendation status updated successfully.',
            data: {
                recommendation,
            },
        });
    } catch (error) {
        console.error('Update AI Recommendation Status Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};
