import mongoose from 'mongoose';

import AssessmentResult from '../../schema/assessmentResult.schema.js';
import AssessmentQuestion from '../../schema/assessmentQuestion.schema.js';
import genAI from '../../config/gemini.config.js';
import { getCurrentAssessmentAccess } from '../../services/assessment.service.js';

// ==========================================
// HELPER: VALIDATE OBJECT ID
// ==========================================

const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

export const getAssessmentAvailability = async (req, res) => {
    try {
        const { assessment, activeQuestionCount, isAvailable } =
            await getCurrentAssessmentAccess();

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment availability retrieved successfully.',
            data: {
                availability: {
                    isAvailable,
                    title: assessment.title,
                    activeQuestionCount,
                },
            },
        });
    } catch (error) {
        console.error('Get Assessment Availability Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};

export const getAssessmentQuestions = async (req, res) => {
    try {
        const { assessment, isAvailable } = await getCurrentAssessmentAccess();

        if (!isAvailable) {
            return res.status(403).json({
                isSuccess: false,
                message: 'The assessment is not currently published and open to students.',
            });
        }

        const assessmentQuestions = await AssessmentQuestion.find({
            assessment: assessment._id,
            status: 'ACTIVE',
        })
            .select('question description category questionType options.label options.value isRequired order')
            .sort({ order: 1, _id: 1 });

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment questions retrieved successfully.',
            data: {
                assessmentQuestions,
            },
        });
    } catch (error) {
        console.error('Get Student Assessment Questions Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};

// ==========================================
// 1. CREATE ASSESSMENT RESULT
// ==========================================

export const createAssessmentResult = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { assessment, isAvailable } = await getCurrentAssessmentAccess();

        if (!isAvailable) {
            return res.status(403).json({
                isSuccess: false,
                message: 'The assessment is not currently published and open to students.',
            });
        }

        const assessmentResult = await AssessmentResult.create({
            assessment: assessment._id,
            student: studentId,
            status: 'IN_PROGRESS',
        });

        return res.status(201).json({
            isSuccess: true,
            message: 'Assessment started successfully.',
            data: {
                assessmentResult,
            },
        });
    } catch (error) {
        console.error('Create Assessment Result Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};


// ==========================================
// 2. SUBMIT ASSESSMENT ANSWERS
// ==========================================

export const submitAssessmentAnswers = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { assessmentId } = req.params;
        const { answers } = req.body;

        // VALIDATE ASSESSMENT ID
        if (!isValidObjectId(assessmentId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment ID.',
            });
        }

        // VALIDATE ANSWERS
        if (!Array.isArray(answers) || answers.length === 0) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Please provide assessment answers.',
            });
        }

        const access = await getCurrentAssessmentAccess();

        if (!access.isAvailable) {
            return res.status(403).json({
                isSuccess: false,
                message: 'The assessment is not currently published and open to students.',
            });
        }

        // FIND STUDENT ASSESSMENT
        const assessmentResult = await AssessmentResult.findOne({
            _id: assessmentId,
            student: studentId,
        });

        if (!assessmentResult) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment result not found.',
            });
        }

        if (assessmentResult.assessment?.toString() !== access.assessment._id.toString()) {
            return res.status(403).json({
                isSuccess: false,
                message: 'This assessment result does not belong to the currently open assessment.',
            });
        }

        if (assessmentResult.status === 'COMPLETED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'This assessment has already been completed.',
            });
        }

        // CHECK DUPLICATE QUESTIONS
        const questionIds = answers.map((answer) => answer.question);

        if (new Set(questionIds).size !== questionIds.length) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Duplicate assessment questions are not allowed.',
            });
        }

        // VALIDATE QUESTION IDS
        if (!questionIds.every(isValidObjectId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'One or more assessment question IDs are invalid.',
            });
        }

        // GET ACTIVE QUESTIONS
        const questions = await AssessmentQuestion.find({
            _id: { $in: questionIds },
            assessment: access.assessment._id,
            status: 'ACTIVE',
        });

        if (questions.length !== questionIds.length) {
            return res.status(400).json({
                isSuccess: false,
                message: 'One or more questions are unavailable.',
            });
        }

        const questionMap = new Map(
            questions.map((question) => [
                question._id.toString(),
                question,
            ])
        );

        const formattedAnswers = [];

        for (const answer of answers) {
            const question = questionMap.get(answer.question);

            if (!question) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Invalid assessment question.',
                });
            }

            const selectedOptions = answer.selectedOptions || [];
            const textAnswer = answer.textAnswer || null;

            if (!Array.isArray(selectedOptions)) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Selected options must be an array.',
                });
            }

            // TEXT QUESTION
            if (question.questionType === 'TEXT') {
                if (selectedOptions.length > 0) {
                    return res.status(400).json({
                        isSuccess: false,
                        message: 'Text questions cannot contain selected options.',
                    });
                }

                if (
                    question.isRequired &&
                    (!textAnswer || !textAnswer.trim())
                ) {
                    return res.status(400).json({
                        isSuccess: false,
                        message: 'A text answer is required.',
                    });
                }

                formattedAnswers.push({
                    question: question._id,
                    selectedOptions: [],
                    textAnswer,
                });

                continue;
            }

            // CHOICE QUESTIONS
            if (question.questionType === 'SINGLE_CHOICE') {
                if (
                    selectedOptions.length !== 1
                ) {
                    return res.status(400).json({
                        isSuccess: false,
                        message: 'Single choice questions require exactly one answer.',
                    });
                }
            }

            if (question.questionType === 'MULTIPLE_CHOICE') {
                if (
                    question.isRequired &&
                    selectedOptions.length === 0
                ) {
                    return res.status(400).json({
                        isSuccess: false,
                        message: 'Please select at least one answer.',
                    });
                }
            }

            // VALIDATE SELECTED OPTION VALUES
            const allowedValues = question.options.map(
                (option) => option.value
            );

            const invalidOptions = selectedOptions.some(
                (value) => !allowedValues.includes(value)
            );

            if (invalidOptions) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'One or more selected options are invalid.',
                });
            }

            formattedAnswers.push({
                question: question._id,
                selectedOptions,
                textAnswer: null,
            });
        }

        // SAVE ANSWERS
        assessmentResult.answers = formattedAnswers;

        await assessmentResult.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment answers submitted successfully.',
            data: {
                assessmentResult,
            },
        });
    } catch (error) {
        console.error('Submit Assessment Answers Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};


// ==========================================
// 3. COMPLETE ASSESSMENT
// ==========================================

export const completeAssessment = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { assessmentId } = req.params;

        // VALIDATE ASSESSMENT ID
        if (!isValidObjectId(assessmentId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment ID.',
            });
        }

        const access = await getCurrentAssessmentAccess();

        if (!access.isAvailable) {
            return res.status(403).json({
                isSuccess: false,
                message: 'The assessment is not currently published and open to students.',
            });
        }

        // FIND ASSESSMENT
        const assessmentResult = await AssessmentResult.findOne({
            _id: assessmentId,
            student: studentId,
        });

        if (!assessmentResult) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment result not found.',
            });
        }

        if (assessmentResult.assessment?.toString() !== access.assessment._id.toString()) {
            return res.status(403).json({
                isSuccess: false,
                message: 'This assessment result does not belong to the currently open assessment.',
            });
        }

        if (assessmentResult.status === 'COMPLETED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Assessment has already been completed.',
            });
        }

        // GET ALL ACTIVE REQUIRED QUESTIONS FOR THIS ASSESSMENT
        const requiredQuestions = await AssessmentQuestion.find({
            assessment: access.assessment._id,
            status: 'ACTIVE',
            isRequired: true,
        });

        const answeredQuestionIds = new Set(
            assessmentResult.answers.map(
                (answer) => answer.question.toString()
            )
        );

        // CHECK REQUIRED ANSWERS
        const unansweredQuestions = requiredQuestions.filter(
            (question) =>
                !answeredQuestionIds.has(question._id.toString())
        );

        if (unansweredQuestions.length > 0) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Please answer all required assessment questions.',
                data: {
                    unansweredQuestions: unansweredQuestions.map(
                        (question) => ({
                            questionId: question._id,
                            question: question.question,
                        })
                    ),
                },
            });
        }

        // GET ANSWERED QUESTIONS
        const questionIds = assessmentResult.answers.map(
            (answer) => answer.question
        );

        const questions = await AssessmentQuestion.find({
            _id: { $in: questionIds },
            assessment: access.assessment._id,
            status: 'ACTIVE',
        });

        const questionMap = new Map(
            questions.map((question) => [
                question._id.toString(),
                question,
            ])
        );

        // INITIALIZE CATEGORY SCORES
        const categoryScores = {
            INTEREST: 0,
            SKILLS: 0,
            ACADEMIC_STRENGTH: 0,
            PERSONALITY: 0,
            CAREER_PREFERENCE: 0,
        };

        let totalScore = 0;

        // CALCULATE SCORES FROM SAVED ANSWERS
        for (const answer of assessmentResult.answers) {
            const question = questionMap.get(
                answer.question.toString()
            );

            if (!question) continue;

            const selectedScores = question.options
                .filter((option) =>
                    answer.selectedOptions.includes(option.value)
                )
                .reduce((total, option) => total + option.score, 0);

            categoryScores[question.category] += selectedScores;
            totalScore += selectedScores;
        }

        // PREPARE AI ANALYSIS DATA
        const analysisData = assessmentResult.answers.map((answer) => {
            const question = questionMap.get(
                answer.question.toString()
            );

            if (!question) return null;

            const selectedLabels = question.options
                .filter((option) =>
                    answer.selectedOptions.includes(option.value)
                )
                .map((option) => option.label);

            return {
                question: question.question,
                category: question.category,
                selectedAnswers: selectedLabels,
                textAnswer: answer.textAnswer,
            };
        }).filter(Boolean);

        // GENERATE AI ANALYSIS
        let aiAnalysis = null;

        try {
            const prompt = `
You are HAGE, an educational and career guidance assistant.

Analyze the student's assessment answers.

Assessment answers:
${JSON.stringify(analysisData, null, 2)}

Category scores:
${JSON.stringify(categoryScores, null, 2)}

Total score:
${totalScore}

Provide:
1. Student interests.
2. Identified skills and strengths.
3. Academic strengths.
4. Personality observations based on the answers.
5. Career preferences.
6. Areas where the student may need improvement.
7. Practical educational guidance.

Important:
- Base your analysis on the supplied answers.
- Do not invent information about the student.
- Do not make a final faculty recommendation without considering actual HAGE faculty data.
- Explain uncertainty where information is insufficient.
`;

            const aiResponse = await genAI.models.generateContent({
                model: 'gemini-3.5-flash-lite',
                contents: prompt,
            });

            aiAnalysis = aiResponse.text || null;
        } catch (aiError) {
            console.error('Assessment AI Analysis Error:', aiError);
        }

        // SAVE FINAL RESULT
        assessmentResult.categoryScores = categoryScores;
        assessmentResult.totalScore = totalScore;
        assessmentResult.aiAnalysis = aiAnalysis;
        assessmentResult.status = 'COMPLETED';
        assessmentResult.completedAt = new Date();

        await assessmentResult.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment completed successfully.',
            data: {
                assessmentResult,
            },
        });
    } catch (error) {
        console.error('Complete Assessment Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};


// ==========================================
// 4. GET ALL STUDENT ASSESSMENT RESULTS
// ==========================================

export const getAllAssessmentResults = async (req, res) => {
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
        if (
            status &&
            !['IN_PROGRESS', 'COMPLETED'].includes(status)
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment status.',
            });
        }

        const filter = {
            student: studentId,
        };

        if (status) {
            filter.status = status;
        }

        const skip = (pageNumber - 1) * limitNumber;

        const [assessmentResults, total] = await Promise.all([
            AssessmentResult.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNumber),

            AssessmentResult.countDocuments(filter),
        ]);

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment results retrieved successfully.',
            results: assessmentResults.length,
            pagination: {
                total,
                page: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(total / limitNumber),
            },
            data: {
                assessmentResults,
            },
        });
    } catch (error) {
        console.error('Get All Assessment Results Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};


// ==========================================
// 5. GET ASSESSMENT RESULT BY ID
// ==========================================

export const getAssessmentResultById = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { assessmentId } = req.params;

        // VALIDATE ID
        if (!isValidObjectId(assessmentId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment ID.',
            });
        }

        // FIND STUDENT ASSESSMENT
        const assessmentResult = await AssessmentResult.findOne({
            _id: assessmentId,
            student: studentId,
        })
            .populate({
                path: 'answers.question',
                select: 'question description category questionType options.label options.value isRequired order',
            });

        if (!assessmentResult) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment result not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment result retrieved successfully.',
            data: {
                assessmentResult,
            },
        });
    } catch (error) {
        console.error('Get Assessment Result By ID Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};


// ==========================================
// 6. DELETE ASSESSMENT RESULT
// ==========================================

export const deleteAssessmentResult = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { assessmentId } = req.params;

        // VALIDATE ID
        if (!isValidObjectId(assessmentId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment ID.',
            });
        }

        // FIND STUDENT ASSESSMENT
        const assessmentResult = await AssessmentResult.findOne({
            _id: assessmentId,
            student: studentId,
        });

        if (!assessmentResult) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment result not found.',
            });
        }

        // PROTECT COMPLETED RESULTS
        if (assessmentResult.status === 'COMPLETED') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Completed assessment results cannot be deleted.',
            });
        }

        await AssessmentResult.deleteOne({
            _id: assessmentId,
            student: studentId,
        });

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment result deleted successfully.',
        });
    } catch (error) {
        console.error('Delete Assessment Result Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};
