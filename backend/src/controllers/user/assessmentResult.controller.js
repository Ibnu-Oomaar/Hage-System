import mongoose from 'mongoose';

import AIRecommendation from '../../schema/aiRecommendation.schema.js';
import Assessment from '../../schema/assessment.schema.js';
import AssessmentResult from '../../schema/assessmentResult.schema.js';
import AssessmentQuestion from '../../schema/assessmentQuestion.schema.js';
import { analyzeAssessment } from '../../services/assessmentAnalysis.service.js';
import { createAssessmentRecommendation } from '../../services/aiRecommendation.service.js';
import {
    createAssessmentAttempt,
    createAssessmentResultSlug,
    deleteStudentAssessmentAttempt,
    ensureAssessmentResultSlug,
    ensureCurrentAssessment,
    getCurrentAssessmentAccess,
} from '../../services/assessment.service.js';

const RIASEC_DIMENSIONS = ['REALISTIC', 'INVESTIGATIVE', 'ARTISTIC', 'SOCIAL', 'ENTERPRISING', 'CONVENTIONAL'];
const ASSESSMENT_SECTIONS = ['RIASEC', 'ACADEMIC_STRENGTH', 'PERSONAL_VALUES', 'PREFERENCES'];

// ==========================================
// HELPER: VALIDATE OBJECT ID
// ==========================================

const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

const populateAssessmentResult = (query) => query
    .populate({
        path: 'answers.question',
        select: 'question description category riasecDimension questionType options.label options.value isRequired order',
    });

const populateAttemptRecommendation = (query) => query
    .populate({
        path: 'recommendedFaculties.faculty',
        populate: { path: 'department', populate: { path: 'university' } },
    })
    .populate({
        path: 'recommendedFaculties.offeringFaculties',
        populate: { path: 'department', populate: { path: 'university' } },
    })
    .populate({ path: 'selectedFaculty', populate: { path: 'department', populate: { path: 'university' } } })
    .populate('selectedUniversity');

async function recommendationForAttempt(assessmentResult, studentId) {
    const linkedRecommendation = await populateAttemptRecommendation(AIRecommendation.findOne({
        student: studentId,
        assessmentResult: assessmentResult._id,
    }).sort({ createdAt: -1 }));
    if (linkedRecommendation) return linkedRecommendation;

    // Older records may have a student-owned pointer without an
    // assessmentResult link. Use it only when no other attempt points to it.
    const pointerId = assessmentResult.recommendation?._id || assessmentResult.recommendation;
    if (!pointerId) return null;
    const legacyRecommendation = await populateAttemptRecommendation(AIRecommendation.findOne({
        _id: pointerId,
        student: studentId,
        assessmentResult: null,
    }));
    if (!legacyRecommendation) return null;

    const otherAttemptReferences = await AssessmentResult.countDocuments({
        _id: { $ne: assessmentResult._id },
        student: studentId,
        recommendation: pointerId,
    });
    return otherAttemptReferences === 0 ? legacyRecommendation : null;
}

const snapshotQuestionsForAttempt = (assessmentResult) => (assessmentResult.questionSnapshot || [])
    .map((snapshot) => ({
        _id: snapshot.question?._id || snapshot.question,
        question: snapshot.prompt,
        description: snapshot.description,
        category: snapshot.category,
        riasecDimension: snapshot.riasecDimension,
        questionType: snapshot.questionType,
        options: snapshot.options || [],
        isRequired: snapshot.isRequired,
        order: snapshot.order,
    }))
    .sort((left, right) => left.order - right.order || left._id.toString().localeCompare(right._id.toString()));

const getQuestionsForAttempt = async (assessmentResult) => {
    if (assessmentResult.questionSnapshot?.length) return snapshotQuestionsForAttempt(assessmentResult);

    const answeredQuestionIds = (assessmentResult.answers || []).map((answer) =>
        answer.question?._id || answer.question
    ).filter(Boolean);
    const filters = [];

    if (assessmentResult.assessment) {
        filters.push({
            assessment: assessmentResult.assessment?._id || assessmentResult.assessment,
            category: { $in: ASSESSMENT_SECTIONS },
            ...(assessmentResult.createdAt ? { createdAt: { $lte: assessmentResult.createdAt } } : {}),
        });
    }
    if (answeredQuestionIds.length) filters.push({ _id: { $in: answeredQuestionIds } });
    if (filters.length === 0) return [];

    return AssessmentQuestion.find({ $or: filters })
        .select('question description category riasecDimension questionType options.label options.value isRequired order')
        .sort({ order: 1, _id: 1 });
};

export const getAssessmentAvailability = async (req, res) => {
    try {
        const { assessment, activeQuestionCount, isAvailable, isConfigured, missingSections, missingDimensions } =
            await getCurrentAssessmentAccess();

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment availability retrieved successfully.',
            data: {
                availability: {
                    isAvailable,
                    title: assessment.title,
                    slug: assessment.slug,
                    activeQuestionCount,
                    isConfigured,
                    missingSections,
                    missingDimensions,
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
            category: { $in: ASSESSMENT_SECTIONS },
        })
            .select('question description category riasecDimension questionType options.label options.value isRequired order')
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
        const forceNew = req.body?.forceNew === true;
        const { assessment, isAvailable } = await getCurrentAssessmentAccess();

        if (!isAvailable) {
            return res.status(403).json({
                isSuccess: false,
                message: 'The assessment is not currently published and open to students.',
            });
        }

        // The history page can resume a saved draft, but "Start another attempt"
        // from a completed result must create an independent result even when
        // the student also has an older unfinished attempt.
        const inProgressAttempt = forceNew ? null : await AssessmentResult.findOne({
            student: studentId,
            assessment: assessment._id,
            status: 'IN_PROGRESS',
        }).sort({ updatedAt: -1, createdAt: -1 });

        if (inProgressAttempt) {
            return res.status(200).json({
                isSuccess: true,
                message: 'Your in-progress assessment has been reopened.',
                data: {
                    assessmentResult: inProgressAttempt,
                    assessmentSlug: assessment.slug,
                    resumed: true,
                },
            });
        }

        const questions = await AssessmentQuestion.find({
            assessment: assessment._id,
            status: 'ACTIVE',
            category: { $in: ASSESSMENT_SECTIONS },
        }).sort({ order: 1, _id: 1 });
        const assessmentResult = await createAssessmentAttempt({ studentId, assessment, questions });

        return res.status(201).json({
            isSuccess: true,
            message: 'Assessment started successfully.',
            data: {
                assessmentResult,
                assessmentSlug: assessment.slug,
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
        if (!answers.every((answer) => answer && typeof answer === 'object' && !Array.isArray(answer))) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Each assessment answer must be an object.',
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
        const questions = assessmentResult.questionSnapshot?.length
            ? snapshotQuestionsForAttempt(assessmentResult).filter((question) => questionIds.includes(question._id.toString()))
            : await AssessmentQuestion.find({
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
            if (answer.textAnswer != null && typeof answer.textAnswer !== 'string') {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Text answers must be strings.',
                });
            }
            const textAnswer = typeof answer.textAnswer === 'string' ? answer.textAnswer.trim() : '';

            if (textAnswer.length > 2000) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Text answers cannot exceed 2000 characters.',
                });
            }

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
                    !textAnswer
                ) {
                    return res.status(400).json({
                        isSuccess: false,
                        message: 'A text answer is required.',
                    });
                }

                formattedAnswers.push({
                    question: question._id,
                    selectedOptions: [],
                    textAnswer: textAnswer || null,
                });

                continue;
            }

            // CHOICE QUESTIONS
            if (textAnswer) {
                return res.status(400).json({
                    isSuccess: false,
                    message: 'Choice questions cannot contain text answers.',
                });
            }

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

        const activeQuestions = assessmentResult.questionSnapshot?.length
            ? snapshotQuestionsForAttempt(assessmentResult)
            : await AssessmentQuestion.find({
                assessment: access.assessment._id,
                status: 'ACTIVE',
                category: { $in: ASSESSMENT_SECTIONS },
            });

        const answeredQuestionIds = new Set(
            assessmentResult.answers.map(
                (answer) => answer.question.toString()
            )
        );

        // CHECK REQUIRED ANSWERS
        const requiredQuestions = activeQuestions.filter((question) => question.isRequired);
        const unansweredQuestions = requiredQuestions.filter(
            (question) =>
                !answeredQuestionIds.has(question._id.toString())
        );

        const unansweredSections = ASSESSMENT_SECTIONS.filter((section) =>
            !activeQuestions.some((question) =>
                question.category === section && answeredQuestionIds.has(question._id.toString())
            )
        );
        const answeredRiasecTextQuestion = activeQuestions.some((question) =>
            question.category === 'RIASEC' &&
            question.questionType === 'TEXT' &&
            answeredQuestionIds.has(question._id.toString())
        );
        const unansweredDimensions = answeredRiasecTextQuestion
            ? []
            : RIASEC_DIMENSIONS.filter((dimension) =>
                !activeQuestions.some((question) =>
                    question.category === 'RIASEC' &&
                    question.riasecDimension === dimension &&
                    answeredQuestionIds.has(question._id.toString())
                )
            );

        if (unansweredQuestions.length > 0 || unansweredSections.length > 0 || unansweredDimensions.length > 0) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Complete every required question, all four assessment sections, and each RIASEC dimension.',
                data: {
                    unansweredQuestions: [
                        ...unansweredQuestions,
                        ...activeQuestions.filter((question) =>
                            (unansweredSections.includes(question.category) ||
                                (question.category === 'RIASEC' && unansweredDimensions.includes(question.riasecDimension))) &&
                            !answeredQuestionIds.has(question._id.toString())
                        ),
                    ].map(
                        (question) => ({
                            questionId: question._id,
                            question: question.question,
                        })
                    ),
                },
            });
        }

        // GET ANSWERED QUESTIONS
        const questionIds = assessmentResult.answers.map((answer) => answer.question);

        const questions = assessmentResult.questionSnapshot?.length
            ? snapshotQuestionsForAttempt(assessmentResult)
            : await AssessmentQuestion.find({
                _id: { $in: questionIds },
                assessment: access.assessment._id,
                status: 'ACTIVE',
            });

        let analysis;
        try {
            analysis = await analyzeAssessment({
                assessmentResult,
                studentId,
                questions,
            });
        } catch (aiError) {
            console.error('Assessment Analysis Error:', aiError);
            return res.status(502).json({
                isSuccess: false,
                message: 'AI analysis is temporarily unavailable. Your answers are saved and the assessment has not been completed.',
            });
        }

        const recommendation = await createAssessmentRecommendation({
            studentId,
            assessmentResultId: assessmentResult._id,
            analysis,
            riasecScores: analysis.riasecScores,
        });

        assessmentResult.riasecScores = analysis.riasecScores;
        assessmentResult.sectionScores = analysis.sectionScores;
        assessmentResult.scoreDetails = analysis.scoreDetails;
        assessmentResult.analysisStatus = 'SUCCEEDED';
        assessmentResult.assessmentVersion = 'CURRENT';
        assessmentResult.totalScore = analysis.totalScore;
        assessmentResult.aiAnalysis = analysis.aiAnalysis;
        assessmentResult.recommendation = recommendation._id;
        assessmentResult.status = 'COMPLETED';
        assessmentResult.completedAt = new Date();

        try {
            await assessmentResult.save();
        } catch (saveError) {
            await AIRecommendation.deleteOne({ _id: recommendation._id, student: studentId });
            throw saveError;
        }

        const completedResult = await AssessmentResult.findOne({
            _id: assessmentResult._id,
            student: studentId,
        })
            .populate({
                path: 'answers.question',
                select: 'question description category riasecDimension questionType options.label options.value isRequired order',
            })
            .populate({
                path: 'recommendation',
                populate: [
                    {
                        path: 'recommendedFaculties.faculty',
                        populate: { path: 'department', populate: { path: 'university' } },
                    },
                    {
                        path: 'recommendedFaculties.offeringFaculties',
                        populate: { path: 'department', populate: { path: 'university' } },
                    },
                    { path: 'selectedFaculty' },
                    { path: 'selectedUniversity' },
                ],
            });

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment completed successfully.',
            data: {
                assessmentResult: completedResult,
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

// Recalculate a completed result from its saved answers without creating a new
// attempt or changing those answers. Older results may have only choice totals.
export const reanalyzeAssessment = async (req, res) => {
    let createdRecommendationId = null;
    try {
        const studentId = req.user.id;
        const { assessmentId } = req.params;
        if (!isValidObjectId(assessmentId)) {
            return res.status(400).json({ isSuccess: false, message: 'Invalid assessment ID.' });
        }

        const assessmentResult = await AssessmentResult.findOne({ _id: assessmentId, student: studentId });
        if (!assessmentResult) {
            return res.status(404).json({ isSuccess: false, message: 'Assessment result not found.' });
        }
        if (assessmentResult.status !== 'COMPLETED') {
            return res.status(400).json({ isSuccess: false, message: 'Only completed assessment results can be rescored.' });
        }

        const questions = await getQuestionsForAttempt(assessmentResult);
        let analysis;
        try {
            analysis = await analyzeAssessment({ assessmentResult, studentId, questions });
        } catch (error) {
            console.error('Assessment Reanalysis Error:', error);
            return res.status(502).json({
                isSuccess: false,
                message: 'Assessment scores could not be recalculated. Your saved answers and previous results are unchanged.',
            });
        }

        let recommendation = await AIRecommendation.findOne({
            student: studentId,
            assessmentResult: assessmentResult._id,
        }).sort({ createdAt: -1 });
        if (!recommendation) {
            recommendation = await createAssessmentRecommendation({
                studentId,
                assessmentResultId: assessmentResult._id,
                analysis,
                riasecScores: analysis.riasecScores,
            });
            createdRecommendationId = recommendation._id;
        }

        assessmentResult.riasecScores = analysis.riasecScores;
        assessmentResult.sectionScores = analysis.sectionScores;
        assessmentResult.scoreDetails = analysis.scoreDetails;
        assessmentResult.totalScore = analysis.totalScore;
        assessmentResult.aiAnalysis = analysis.aiAnalysis;
        assessmentResult.recommendation = recommendation._id;
        assessmentResult.analysisStatus = 'SUCCEEDED';
        assessmentResult.assessmentVersion = 'CURRENT';
        await assessmentResult.save();

        const updatedResult = await AssessmentResult.findOne({ _id: assessmentId, student: studentId })
            .populate({
                path: 'answers.question',
                select: 'question description category riasecDimension questionType options.label options.value isRequired order',
            })
            .populate({
                path: 'recommendation',
                populate: [
                    {
                        path: 'recommendedFaculties.faculty',
                        populate: { path: 'department', populate: { path: 'university' } },
                    },
                    {
                        path: 'recommendedFaculties.offeringFaculties',
                        populate: { path: 'department', populate: { path: 'university' } },
                    },
                    { path: 'selectedFaculty' },
                    { path: 'selectedUniversity' },
                ],
            });
        const responseResult = updatedResult || assessmentResult;
        const resultWithQuestions = {
            ...responseResult.toObject(),
            assessmentQuestions: await getQuestionsForAttempt(responseResult),
        };

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment scores recalculated successfully.',
            data: { assessmentResult: resultWithQuestions },
        });
    } catch (error) {
        if (createdRecommendationId) {
            await AIRecommendation.deleteOne({ _id: createdRecommendationId, student: req.user.id }).catch(() => {});
        }
        console.error('Reanalyze Assessment Error:', error);
        return res.status(500).json({ isSuccess: false, message: 'Assessment scores could not be saved.' });
    }
};


// ==========================================
// 4. GET ALL STUDENT ASSESSMENT RESULTS
// ==========================================

export const getAllAssessmentResults = async (req, res) => {
    try {
        const studentId = req.user.id;

        // Also backfills Assessment slugs and legacy result references in place.
        const currentAssessment = await ensureCurrentAssessment();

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

        const relatedAssessmentIds = [...new Set(assessmentResults
            .map((result) => result.assessment?.toString())
            .filter(Boolean))];
        const relatedAssessments = relatedAssessmentIds.length
            ? await Assessment.find({ _id: { $in: relatedAssessmentIds } }).select('title slug')
            : [];
        const assessmentById = new Map(relatedAssessments.map((item) => [item._id.toString(), item]));
        if (!assessmentById.has(currentAssessment._id.toString())) {
            assessmentById.set(currentAssessment._id.toString(), currentAssessment);
        }
        await Promise.all(assessmentResults.map((result) => {
            const assessment = assessmentById.get(result.assessment?.toString());
            return ensureAssessmentResultSlug(result, assessment);
        }));
        const resultsWithSlugs = assessmentResults.map((result) => ({
            ...result.toObject(),
            assessmentSlug: assessmentById.get(result.assessment?.toString())?.slug || null,
            assessmentTitle: assessmentById.get(result.assessment?.toString())?.title || 'Assessment',
        }));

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
                assessmentResults: resultsWithSlugs,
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

        // Ensure legacy results have an Assessment relationship and public slugs.
        await ensureCurrentAssessment();

        // FIND STUDENT ASSESSMENT (ObjectId route retained temporarily for old links).
        const assessmentResult = await populateAssessmentResult(AssessmentResult.findOne({
            _id: assessmentId,
            student: studentId,
        }));

        if (!assessmentResult) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment result not found.',
            });
        }

        const assessment = await Assessment.findById(assessmentResult.assessment).select('title slug');
        await ensureAssessmentResultSlug(assessmentResult, assessment);
        const assessmentQuestions = await getQuestionsForAttempt(assessmentResult);
        const recommendation = await recommendationForAttempt(assessmentResult, studentId);

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment result retrieved successfully.',
            data: {
                assessmentResult: {
                    ...assessmentResult.toObject(),
                    assessmentSlug: assessment?.slug || null,
                    assessmentTitle: assessment?.title || 'Assessment',
                    assessmentQuestions,
                    recommendation,
                },
                assessment: assessment
                    ? { _id: assessment._id, title: assessment.title, slug: assessment.slug }
                    : null,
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

// Resolve a student's attempt using the readable Assessment slug. A root slug
// URL opens the newest attempt, while a resultSlug keeps older attempts distinct.
export const getAssessmentResultBySlug = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { slug, resultSlug } = req.params;
        await ensureCurrentAssessment();
        const assessment = await Assessment.findOne({ slug });

        if (!assessment) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment not found.',
            });
        }

        const filter = { student: studentId, assessment: assessment._id };
        if (resultSlug) filter.resultSlug = resultSlug;

        let query = AssessmentResult.findOne(filter);
        if (!resultSlug) query = query.sort({ createdAt: -1 });
        const assessmentResult = await populateAssessmentResult(query);

        if (!assessmentResult && resultSlug) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment result not found.',
            });
        }

        if (assessmentResult) {
            await ensureAssessmentResultSlug(assessmentResult, assessment);
        }

        const assessmentQuestions = assessmentResult
            ? await getQuestionsForAttempt(assessmentResult)
            : [];
        const recommendation = assessmentResult
            ? await recommendationForAttempt(assessmentResult, studentId)
            : null;

        const resultWithSlug = assessmentResult
            ? {
                ...assessmentResult.toObject(),
                assessmentSlug: assessment.slug,
                assessmentTitle: assessment.title,
                assessmentQuestions,
                recommendation,
            }
            : null;

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment retrieved successfully.',
            data: {
                assessment: { _id: assessment._id, title: assessment.title, slug: assessment.slug },
                assessmentResult: resultWithSlug,
            },
        });
    } catch (error) {
        console.error('Get Assessment Result By Slug Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};

export const deleteAssessmentResult = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { assessmentId } = req.params;

        if (!isValidObjectId(assessmentId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment ID.',
            });
        }

        const deleted = await deleteStudentAssessmentAttempt({
            studentId,
            assessmentResultId: assessmentId,
        });

        if (!deleted) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment result not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment attempt and its recommendations were deleted successfully.',
        });
    } catch (error) {
        console.error('Delete Assessment Result Error:', error);
        return res.status(500).json({
            isSuccess: false,
            message: 'Assessment attempt could not be deleted safely.',
        });
    }
};
