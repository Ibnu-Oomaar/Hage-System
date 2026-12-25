import mongoose from 'mongoose';

import AIRecommendation from '../../schema/aiRecommendation.schema.js';
import AssessmentResult from '../../schema/assessmentResult.schema.js';
import AssessmentQuestion from '../../schema/assessmentQuestion.schema.js';
import Faculty from '../../schema/faculty.schema.js';
import CareerPath from '../../schema/careerPath.schema.js';
import genAI from '../../config/gemini.config.js';
import { ensureCurrentAssessment } from '../../services/assessment.service.js';

// ==========================================
// HELPER 1: VALIDATE OBJECT ID
// ==========================================

const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};


// ==========================================
// HELPER 2: NORMALIZE TEXT
// ==========================================

const normalizeText = (value = '') => {
    return value
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((word) => word.length > 2);
};


// ==========================================
// HELPER 3: BUILD STUDENT PROFILE
// ==========================================

const buildStudentProfile = (answers, questions) => {
    const profile = {
        interests: [],
        skills: [],
        academicStrengths: [],
        careerPreferences: [],
        allKeywords: [],
    };

    const questionMap = new Map(
        questions.map((question) => [
            question._id.toString(),
            question,
        ])
    );

    for (const answer of answers) {
        const question = questionMap.get(
            answer.question.toString()
        );

        if (!question) continue;

        const selectedLabels = question.options
            .filter((option) =>
                answer.selectedOptions.includes(option.value)
            )
            .map((option) => option.label);

        const answerText = [
            ...selectedLabels,
            answer.textAnswer || '',
        ].join(' ');

        const category = question.category;

        if (category === 'INTEREST') {
            profile.interests.push(answerText);
        }

        if (category === 'SKILLS') {
            profile.skills.push(answerText);
        }

        if (category === 'ACADEMIC_STRENGTH') {
            profile.academicStrengths.push(answerText);
        }

        if (category === 'CAREER_PREFERENCE') {
            profile.careerPreferences.push(answerText);
        }

        profile.allKeywords.push(...normalizeText(answerText));
    }

    profile.allKeywords = [...new Set(profile.allKeywords)];

    return profile;
};


// ==========================================
// HELPER 4: CALCULATE FACULTY MATCH
// ==========================================

const calculateFacultyMatch = (profile, faculty, careerPaths) => {
    const facultyCareerPaths = careerPaths.filter(
        (careerPath) =>
            careerPath.faculty.toString() === faculty._id.toString()
    );

    const facultyContent = [
        faculty.name,
        faculty.description,
        ...facultyCareerPaths.map((careerPath) => careerPath.title),
        ...facultyCareerPaths.map((careerPath) => careerPath.description),
        ...facultyCareerPaths.flatMap((careerPath) => careerPath.requiredSkills),
        ...facultyCareerPaths.flatMap((careerPath) => careerPath.responsibilities),
    ].join(' ');

    const facultyKeywords = new Set(normalizeText(facultyContent));

    if (profile.allKeywords.length === 0 || facultyKeywords.size === 0) {
        return {
            matchPercentage: 0,
            matchedKeywords: [],
        };
    }

    const matchedKeywords = profile.allKeywords.filter(
        (keyword) => facultyKeywords.has(keyword)
    );

    const matchPercentage = Math.round(
        (matchedKeywords.length / profile.allKeywords.length) * 100
    );

    return {
        matchPercentage: Math.min(matchPercentage, 100),
        matchedKeywords,
    };
};


// ==========================================
// 1. GENERATE AI RECOMMENDATIONS
// ==========================================

export const generateAIRecommendations = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { assessmentResultId } = req.body;

        // VALIDATE ASSESSMENT ID
        if (!isValidObjectId(assessmentResultId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment result ID.',
            });
        }

        await ensureCurrentAssessment();

        // FIND COMPLETED STUDENT ASSESSMENT
        const assessmentResult = await AssessmentResult.findOne({
            _id: assessmentResultId,
            student: studentId,
            status: 'COMPLETED',
        });

        if (!assessmentResult) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Completed assessment result not found.',
            });
        }

        // GET ANSWERED QUESTIONS
        const questionIds = assessmentResult.answers.map(
            (answer) => answer.question
        );

        const questions = await AssessmentQuestion.find({
            _id: { $in: questionIds },
            assessment: assessmentResult.assessment,
        });

        // BUILD STUDENT PROFILE
        const studentProfile = buildStudentProfile(
            assessmentResult.answers,
            questions
        );

        // GET ACTIVE FACULTIES
        const faculties = await Faculty.find({
            status: 'ACTIVE',
        }).populate({
            path: 'department',
            match: { status: 'ACTIVE' },
            populate: {
                path: 'university',
                match: { status: 'ACTIVE' },
            },
        });

        const availableFaculties = faculties.filter(
            (faculty) =>
                faculty.department &&
                faculty.department.university
        );

        if (availableFaculties.length === 0) {
            return res.status(404).json({
                isSuccess: false,
                message: 'No active faculties are currently available.',
            });
        }

        // GET ACTIVE CAREER PATHS
        const careerPaths = await CareerPath.find({
            status: 'ACTIVE',
            faculty: {
                $in: availableFaculties.map((faculty) => faculty._id),
            },
        });

        // CALCULATE FACULTY MATCH PERCENTAGES
        const scoredFaculties = availableFaculties.map((faculty) => {
            const match = calculateFacultyMatch(
                studentProfile,
                faculty,
                careerPaths
            );

            return {
                faculty: faculty._id,
                matchPercentage: match.matchPercentage,
                matchedKeywords: match.matchedKeywords,
                reason: match.matchedKeywords.length > 0
                    ? `This faculty matches some of your assessment responses: ${match.matchedKeywords.join(', ')}.`
                    : 'There is not enough direct keyword overlap to establish a strong match.',
            };
        });

        // SORT BY MATCH PERCENTAGE
        scoredFaculties.sort(
            (a, b) => b.matchPercentage - a.matchPercentage
        );

        // SELECT TOP 5
        const recommendedFaculties = scoredFaculties
            .slice(0, 5)
            .map(({ faculty, matchPercentage, reason }) => ({
                faculty,
                matchPercentage,
                reason,
            }));

        // GENERATE AI EXPLANATION
        let aiExplanation = null;

        try {
            const facultyDetails = recommendedFaculties.map((item) => {
                const faculty = availableFaculties.find(
                    (currentFaculty) =>
                        currentFaculty._id.toString() === item.faculty.toString()
                );

                return {
                    name: faculty.name,
                    description: faculty.description,
                    department: faculty.department.name,
                    university: faculty.department.university.name,
                    matchPercentage: item.matchPercentage,
                    matchedReason: item.reason,
                };
            });

            const prompt = `
You are HAGE, an educational and career guidance assistant.

Analyze this student's assessment profile and the available faculty data.

STUDENT PROFILE:
${JSON.stringify(studentProfile, null, 2)}

ASSESSMENT CATEGORY SCORES:
${JSON.stringify(assessmentResult.categoryScores, null, 2)}

AVAILABLE FACULTIES AND BACKEND MATCH SCORES:
${JSON.stringify(facultyDetails, null, 2)}

Write a clear explanation that:
1. Explains the student's interests and strengths.
2. Discusses the most relevant faculties.
3. Explains why each faculty may suit the student.
4. Mentions possible career opportunities based only on supplied data.
5. Identifies missing information where relevant.
6. Encourages the student to research further before making a final decision.

IMPORTANT:
- Do not invent university facts, admission requirements, salaries or job statistics.
- Do not change the backend match percentages.
- Do not claim that a recommendation guarantees career success.
- Be honest when the available information is insufficient.
`;

            const aiResponse = await genAI.models.generateContent({
                model: 'gemini-3.5-flash-lite',
                contents: prompt,
            });

            aiExplanation = aiResponse.text || null;
        } catch (aiError) {
            console.error('AI Recommendation Explanation Error:', aiError);
        }

        // SAVE RECOMMENDATION
        const recommendation = await AIRecommendation.create({
            student: studentId,
            assessmentResult: assessmentResult._id,
            recommendedFaculties,
            aiExplanation:
                aiExplanation ||
                'Recommendations were generated using the available assessment and faculty data. AI explanation is temporarily unavailable.',
            basedOn: {
                interests: studentProfile.interests,
                skills: studentProfile.skills,
                academicStrengths: studentProfile.academicStrengths,
                careerPreferences: studentProfile.careerPreferences,
            },
            model: 'gemini-3.5-flash-lite',
            status: 'GENERATED',
        });

        return res.status(201).json({
            isSuccess: true,
            message: 'AI recommendations generated successfully.',
            data: {
                recommendation,
            },
        });
    } catch (error) {
        console.error('Generate AI Recommendations Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};


// ==========================================
// 2. GET ALL STUDENT RECOMMENDATIONS
// ==========================================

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
                .populate('assessmentResult')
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
            .populate('assessmentResult');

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


// ==========================================
// 5. DELETE AI RECOMMENDATION
// ==========================================

export const deleteAIRecommendation = async (req, res) => {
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
        });

        if (!recommendation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'AI recommendation not found.',
            });
        }

        await AIRecommendation.deleteOne({
            _id: recommendationId,
            student: studentId,
        });

        return res.status(200).json({
            isSuccess: true,
            message: 'AI recommendation deleted successfully.',
        });
    } catch (error) {
        console.error('Delete AI Recommendation Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};
