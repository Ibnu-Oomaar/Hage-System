import AIConversation from '../../schema/aiConversation.schema.js';
import genAI from '../../config/gemini.config.js';
import University from '../../schema/university.schema.js';
import Department from '../../schema/department.schema.js';
import mongoose from 'mongoose';

// ==========================================
// HELPER: VALIDATE MONGODB OBJECT ID
// ==========================================

const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};


// ==========================================
// HELPER: VALIDATE STUDENT INPUT
// ==========================================

const validateStudentInput = ({
    interests,
    strengths,
    favoriteSubjects = [],
    goals = [],
}) => {
    const groups = [
        interests,
        strengths,
        favoriteSubjects,
        goals,
    ];

    return groups.every(
        (group) =>
            Array.isArray(group) &&
            group.every(
                (item) =>
                    typeof item === 'string' &&
                    item.trim().length > 0 &&
                    item.length <= 200
            )
    );
};


// ==========================================
// HELPER: GENERATE GEMINI RESPONSE
// ==========================================

const generateAIResponse = async (contents) => {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const response = await genAI.models.generateContent({
                model: 'gemini-3.5-flash-lite',
                contents,
            });

            const text = response.text;

            if (!text || !text.trim()) {
                throw new Error('Gemini returned an empty response.');
            }

            return text.trim();

        } catch (error) {
            const status = error.status || error.code;

            if (
                (status === 503 || status === 429) &&
                attempt < maxAttempts
            ) {
                await new Promise((resolve) =>
                    setTimeout(resolve, attempt * 2000)
                );

                continue;
            }

            throw error;
        }
    }
};


// ==========================================
// 1. CREATE CONVERSATION
// ==========================================

export const createConversation = async (req, res) => {
    try {
        const userId = req.user.id;

        const conversation = await AIConversation.create({
            user: userId,
            title: 'New Conversation',
            messages: [],
        });

        return res.status(201).json({
            isSuccess: true,
            message: 'AI conversation created successfully.',
            data: conversation,
        });

    } catch (error) {
        console.error('Create AI Conversation Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to create AI conversation.',
        });
    }
};


// ==========================================
// 2. SEND MESSAGE
// ==========================================

export const sendMessage = async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;
        const { message } = req.body || {};

        // 1. VALIDATE CONVERSATION ID
        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid conversation ID.',
            });
        }

        // 2. VALIDATE MESSAGE
        if (
            typeof message !== 'string' ||
            !message.trim()
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Message is required.',
            });
        }

        if (message.trim().length > 10000) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Message cannot exceed 10000 characters.',
            });
        }

        // 3. FIND USER CONVERSATION
        const conversation = await AIConversation.findOne({
            _id: conversationId,
            user: userId,
        });

        if (!conversation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Conversation not found.',
            });
        }

        // 4. PREPARE CONVERSATION HISTORY
        const contents = conversation.messages.map((item) => ({
            role: item.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: item.content }],
        }));

        // 5. ADD NEW USER MESSAGE TO GEMINI INPUT
        contents.push({
            role: 'user',
            parts: [{ text: message.trim() }],
        });

        // 6. GENERATE AI RESPONSE
        const aiMessage = await generateAIResponse(contents);

        // 7. SAVE USER AND AI MESSAGES
        conversation.messages.push(
            {
                role: 'user',
                content: message.trim(),
            },
            {
                role: 'assistant',
                content: aiMessage,
            }
        );

        // 8. UPDATE LAST MESSAGE TIME
        conversation.lastMessageAt = new Date();

        // 9. SAVE CONVERSATION
        await conversation.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'AI response generated successfully.',
            data: {
                conversationId: conversation._id,
                userMessage: message.trim(),
                aiMessage,
                lastMessageAt: conversation.lastMessageAt,
            },
        });

    } catch (error) {
        console.error('Send AI Message Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to generate AI response.',
        });
    }
};


// ==========================================
// 3. GET ALL CONVERSATIONS
// ==========================================

export const getAllConversations = async (req, res) => {
    try {
        const userId = req.user.id;

        const conversations = await AIConversation.find({
            user: userId,
        })
            .select('title lastMessageAt createdAt updatedAt')
            .sort({ lastMessageAt: -1 });

        return res.status(200).json({
            isSuccess: true,
            message: 'Conversations retrieved successfully.',
            results: conversations.length,
            data: conversations,
        });

    } catch (error) {
        console.error('Get All AI Conversations Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to retrieve conversations.',
        });
    }
};


// ==========================================
// 4. GET CONVERSATION BY ID
// ==========================================

export const getConversationById = async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;

        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid conversation ID.',
            });
        }

        const conversation = await AIConversation.findOne({
            _id: conversationId,
            user: userId,
        });

        if (!conversation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Conversation not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Conversation retrieved successfully.',
            data: conversation,
        });

    } catch (error) {
        console.error('Get AI Conversation By ID Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to retrieve conversation.',
        });
    }
};


// ==========================================
// 5. DELETE CONVERSATION
// ==========================================

export const deleteConversation = async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;

        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid conversation ID.',
            });
        }

        const conversation = await AIConversation.findOneAndDelete({
            _id: conversationId,
            user: userId,
        });

        if (!conversation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Conversation not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Conversation deleted successfully.',
        });

    } catch (error) {
        console.error('Delete AI Conversation Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to delete conversation.',
        });
    }
};


// ==========================================
// 6. RENAME CONVERSATION
// ==========================================

export const renameConversation = async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;
        const { title } = req.body || {};

        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid conversation ID.',
            });
        }

        if (
            typeof title !== 'string' ||
            !title.trim()
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Conversation title is required.',
            });
        }

        if (title.trim().length > 100) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Conversation title cannot exceed 100 characters.',
            });
        }

        const conversation = await AIConversation.findOne({
            _id: conversationId,
            user: userId,
        });

        if (!conversation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Conversation not found.',
            });
        }

        conversation.title = title.trim();

        await conversation.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Conversation renamed successfully.',
            data: conversation,
        });

    } catch (error) {
        console.error('Rename AI Conversation Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to rename conversation.',
        });
    }
};


// ==========================================
// 7. CLEAR CONVERSATION
// ==========================================

export const clearConversation = async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;

        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid conversation ID.',
            });
        }

        const conversation = await AIConversation.findOne({
            _id: conversationId,
            user: userId,
        });

        if (!conversation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Conversation not found.',
            });
        }

        conversation.messages = [];
        conversation.lastMessageAt = new Date();

        await conversation.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Conversation cleared successfully.',
            data: conversation,
        });

    } catch (error) {
        console.error('Clear AI Conversation Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to clear conversation.',
        });
    }
};


// ==========================================
// 8. REGENERATE RESPONSE
// ==========================================

export const regenerateResponse = async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;

        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid conversation ID.',
            });
        }

        const conversation = await AIConversation.findOne({
            _id: conversationId,
            user: userId,
        });

        if (!conversation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Conversation not found.',
            });
        }

        // 1. FIND LAST USER MESSAGE
        const lastUserMessageIndex = conversation.messages
            .map((item) => item.role)
            .lastIndexOf('user');

        if (lastUserMessageIndex === -1) {
            return res.status(400).json({
                isSuccess: false,
                message: 'No user message found to regenerate.',
            });
        }

        // 2. GET HISTORY BEFORE LAST USER MESSAGE
        const history = conversation.messages.slice(
            0,
            lastUserMessageIndex
        );

        const lastUserMessage =
            conversation.messages[lastUserMessageIndex];

        // 3. PREPARE GEMINI CONTENTS
        const contents = [
            ...history.map((item) => ({
                role: item.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: item.content }],
            })),
            {
                role: 'user',
                parts: [{ text: lastUserMessage.content }],
            },
        ];

        // 4. GENERATE NEW RESPONSE
        const aiMessage = await generateAIResponse(contents);

        // 5. REMOVE OLD MESSAGES AFTER LAST USER MESSAGE
        conversation.messages = conversation.messages.slice(
            0,
            lastUserMessageIndex + 1
        );

        // 6. SAVE NEW AI RESPONSE
        conversation.messages.push({
            role: 'assistant',
            content: aiMessage,
        });

        conversation.lastMessageAt = new Date();

        await conversation.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'AI response regenerated successfully.',
            data: {
                conversationId: conversation._id,
                aiMessage,
                lastMessageAt: conversation.lastMessageAt,
            },
        });

    } catch (error) {
        console.error('Regenerate AI Response Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to regenerate AI response.',
        });
    }
};


// ==========================================
// 9. GET CONVERSATION HISTORY
// ==========================================

export const getConversationHistory = async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;

        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid conversation ID.',
            });
        }

        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 20)
        );

        const conversation = await AIConversation.findOne({
            _id: conversationId,
            user: userId,
        }).select('messages title');

        if (!conversation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Conversation not found.',
            });
        }

        // Return newest messages first
        const allMessages = conversation.messages
            .slice()
            .reverse();

        const totalMessages = allMessages.length;
        const skip = (page - 1) * limit;

        const messages = allMessages.slice(
            skip,
            skip + limit
        );

        return res.status(200).json({
            isSuccess: true,
            message: 'Conversation history retrieved successfully.',
            data: {
                conversationId,
                title: conversation.title,
                messages,
                pagination: {
                    totalMessages,
                    currentPage: page,
                    totalPages: Math.ceil(totalMessages / limit),
                    limit,
                },
            },
        });

    } catch (error) {
        console.error('Get AI Conversation History Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to retrieve conversation history.',
        });
    }
};


// ==========================================
// 10. ANALYZE STUDENT
// ==========================================

export const analyzeStudent = async (req, res) => {
    try {
        const {
            interests,
            strengths,
            favoriteSubjects = [],
            goals = [],
        } = req.body || {};

        // 1. VALIDATE STUDENT INPUT
        if (
            !Array.isArray(interests) ||
            interests.length === 0 ||
            !Array.isArray(strengths) ||
            strengths.length === 0 ||
            !validateStudentInput({
                interests,
                strengths,
                favoriteSubjects,
                goals,
            })
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Valid student interests and strengths are required.',
            });
        }

        // 2. PREPARE STUDENT INFORMATION
        const studentInformation = {
            interests,
            strengths,
            favoriteSubjects,
            goals,
        };

        // 3. CREATE ANALYSIS PROMPT
        const prompt = `
You are an experienced student guidance and career advisor.

Analyze the following student information carefully:

${JSON.stringify(studentInformation, null, 2)}

Provide a thoughtful analysis covering:

1. Student interests and preferences.
2. Identified strengths and abilities.
3. Possible areas of academic interest.
4. Potential challenges or missing information.
5. Suitable career directions to explore.
6. Questions that could help improve the analysis.

Important instructions:
- Do not invent information about the student.
- Do not make guaranteed claims about future success.
- Do not treat this analysis as a psychological or professional assessment.
- Explain your reasoning clearly.
- Give balanced and practical recommendations.
- Respond in the same language used by the student.
`;

        // 4. GENERATE STUDENT ANALYSIS
        const analysis = await generateAIResponse(prompt);

        return res.status(200).json({
            isSuccess: true,
            message: 'Student analysis generated successfully.',
            data: {
                studentInformation,
                analysis,
            },
        });

    } catch (error) {
        console.error('Analyze Student Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to analyze student information.',
        });
    }
};


// ==========================================
// 11. RECOMMEND DEPARTMENTS
// ==========================================

export const recommendFaculties = async (req, res) => {
    try {
        const {
            interests,
            strengths,
            favoriteSubjects = [],
            goals = [],
        } = req.body || {};

        // 1. VALIDATE STUDENT INPUT
        if (
            !Array.isArray(interests) ||
            interests.length === 0 ||
            !Array.isArray(strengths) ||
            strengths.length === 0 ||
            !validateStudentInput({
                interests,
                strengths,
                favoriteSubjects,
                goals,
            })
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Valid student interests and strengths are required.',
            });
        }

        // 2. GET ACTIVE UNIVERSITIES
        const universities = await University.find({
            status: 'ACTIVE',
        }).select('name location ranking');

        // 3. GET ACTIVE DEPARTMENTS
        const departments = await Department.find({
            status: 'ACTIVE',
        })
            .populate({
                path: 'university',
                match: { status: 'ACTIVE' },
                select: 'name location ranking',
            })
            .select('name description university');

        // 4. PREPARE ACTUAL HAGE DATABASE DATA
        const availableData = departments
            .filter((department) => department.university)
            .map((department) => ({
                departmentId: department._id,
                departmentName: department.name,
                description: department.description,
                universityId: department.university._id,
                universityName: department.university.name,
                location: department.university.location,
                ranking: department.university.ranking,
            }));

        if (!universities.length || !availableData.length) {
            return res.status(404).json({
                isSuccess: false,
                message: 'University and department data is not available.',
            });
        }

        // 5. PREPARE STUDENT INFORMATION
        const studentInformation = {
            interests,
            strengths,
            favoriteSubjects,
            goals,
        };

        // 6. CREATE RECOMMENDATION PROMPT
        const prompt = `
You are an experienced university and career guidance advisor.

Analyze this student's information:

${JSON.stringify(studentInformation, null, 2)}

These are the actual available universities and departments
in the HAGE database:

${JSON.stringify(availableData, null, 2)}

Recommend the most suitable departments based on the student's
interests, strengths, subjects and goals.

Important rules:
- Recommend ONLY departments provided in the database.
- Never invent universities or departments.
- Explain why each recommendation matches the student.
- Identify possible career directions without guaranteeing employment.
- If there is insufficient information, explain what is missing.
- Do not invent faculty names because Faculty Management
  has not yet been implemented.
- Respond in the same language used by the student.
`;

        // 7. GENERATE RECOMMENDATIONS
        const recommendations = await generateAIResponse(prompt);

        return res.status(200).json({
            isSuccess: true,
            message: 'Department recommendations generated successfully.',
            data: {
                recommendations,
                availableUniversities: universities.length,
                availableDepartments: availableData.length,
            },
        });

    } catch (error) {
        console.error('Recommend Departments Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to generate department recommendations.',
        });
    }
};


// ==========================================
// 12. COMPARE DEPARTMENTS
// ==========================================

export const compareFaculties = async (req, res) => {
    try {
        const { departmentIds } = req.body || {};

        // 1. VALIDATE DEPARTMENT IDS
        if (
            !Array.isArray(departmentIds) ||
            departmentIds.length < 2 ||
            departmentIds.length > 4
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Provide between 2 and 4 department IDs to compare.',
            });
        }

        // 2. CHECK DUPLICATE IDS
        const uniqueIds = [...new Set(departmentIds)];

        if (uniqueIds.length !== departmentIds.length) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Duplicate department IDs are not allowed.',
            });
        }

        // 3. VALIDATE OBJECT IDS
        const invalidIds = uniqueIds.some(
            (id) => !isValidObjectId(id)
        );

        if (invalidIds) {
            return res.status(400).json({
                isSuccess: false,
                message: 'One or more department IDs are invalid.',
            });
        }

        // 4. GET ACTIVE DEPARTMENTS
        const departments = await Department.find({
            _id: { $in: uniqueIds },
            status: 'ACTIVE',
        }).populate({
            path: 'university',
            match: { status: 'ACTIVE' },
            select: 'name location',
        });

        if (
            departments.length !== uniqueIds.length ||
            departments.some((department) => !department.university)
        ) {
            return res.status(404).json({
                isSuccess: false,
                message: 'One or more departments or their universities were not found or are inactive.',
            });
        }

        // 5. PREPARE REAL DATABASE INFORMATION
        const comparisonData = departments.map((department) => ({
            departmentId: department._id,
            departmentName: department.name,
            description: department.description,
            university: department.university.name,
            location: department.university.location,
        }));

        // 6. CREATE COMPARISON PROMPT
        const prompt = `
You are an experienced academic and career guidance advisor.

Compare these actual departments from the HAGE database:

${JSON.stringify(comparisonData, null, 2)}

Provide a balanced comparison covering:

1. What each department focuses on.
2. Main areas of study, only where supported by available information.
3. Possible career directions.
4. Skills students may develop.
5. Differences between the departments.
6. Which student interests may fit each department.
7. Important information that is missing.

Important rules:
- Do not invent courses, tuition fees, salaries, or employment statistics.
- Do not claim one department is universally better.
- Clearly identify missing information.
- Give balanced and practical guidance.
- Respond in the same language used by the student.
`;

        // 7. GENERATE COMPARISON
        const comparison = await generateAIResponse(prompt);

        return res.status(200).json({
            isSuccess: true,
            message: 'Department comparison generated successfully.',
            data: {
                departments: comparisonData,
                comparison,
            },
        });

    } catch (error) {
        console.error('Compare Departments Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to compare departments.',
        });
    }
};


// ==========================================
// 13. COMPARE UNIVERSITIES
// ==========================================

export const compareUniversities = async (req, res) => {
    try {
        const { universityIds } = req.body || {};

        // 1. VALIDATE UNIVERSITY IDS
        if (
            !Array.isArray(universityIds) ||
            universityIds.length < 2 ||
            universityIds.length > 4
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Provide between 2 and 4 university IDs to compare.',
            });
        }

        // 2. CHECK DUPLICATE IDS
        const uniqueIds = [...new Set(universityIds)];

        if (uniqueIds.length !== universityIds.length) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Duplicate university IDs are not allowed.',
            });
        }

        // 3. VALIDATE OBJECT IDS
        const invalidIds = uniqueIds.some(
            (id) => !isValidObjectId(id)
        );

        if (invalidIds) {
            return res.status(400).json({
                isSuccess: false,
                message: 'One or more university IDs are invalid.',
            });
        }

        // 4. GET ACTIVE SOMALILAND UNIVERSITIES
        const universities = await University.find({
            _id: { $in: uniqueIds },
            status: 'ACTIVE',
            'location.country': 'Somaliland',
        }).select(
            'name description location website establishedYear ranking'
        );

        if (universities.length !== uniqueIds.length) {
            return res.status(404).json({
                isSuccess: false,
                message: 'One or more universities were not found, are inactive, or are not listed in Somaliland.',
            });
        }

        // 5. GET ACTIVE DEPARTMENTS FOR THESE UNIVERSITIES
        const departments = await Department.find({
            university: { $in: uniqueIds },
            status: 'ACTIVE',
        }).select('name description university');

        // 6. PREPARE REAL UNIVERSITY DATABASE INFORMATION
        const comparisonData = universities.map((university) => {
            const universityDepartments = departments
                .filter(
                    (department) =>
                        department.university.toString() ===
                        university._id.toString()
                )
                .map((department) => ({
                    departmentName: department.name,
                    description: department.description,
                }));

            return {
                universityId: university._id,
                universityName: university.name,
                description: university.description,
                location: university.location,
                website: university.website,
                establishedYear: university.establishedYear,
                ranking: university.ranking,
                departments: universityDepartments,
            };
        });

        // 7. CREATE UNIVERSITY COMPARISON PROMPT
        const prompt = `
You are an experienced university comparison and academic
guidance advisor specializing in universities in Somaliland.

Compare the following actual universities from the HAGE database:

${JSON.stringify(comparisonData, null, 2)}

Provide a detailed and balanced comparison covering:

1. University overview and location.
2. Somaliland ranking, if available in the supplied data.
3. Available departments.
4. Academic opportunities based on available information.
5. Differences and similarities between the universities.
6. Which type of student may prefer each university.
7. Important information that is missing.
8. Practical questions students should ask before choosing.

IMPORTANT RULES:

- Compare ONLY the universities provided in the database.
- Do not invent rankings or claim that a ranking is officially verified.
- Do not invent tuition fees, admission requirements, facilities,
  scholarships, academic programs or employment statistics.
- Clearly identify information that is missing.
- Do not assume that a university is better simply because
  its ranking number is lower.
- Explain that ranking values depend on their source and methodology.
- Do not make unsupported claims about academic quality.
- Give balanced and practical guidance.
- Respond in the same language used by the student.
`;

        // 8. GENERATE AI COMPARISON
        const comparison = await generateAIResponse(prompt);

        return res.status(200).json({
            isSuccess: true,
            message: 'University comparison generated successfully.',
            data: {
                universities: comparisonData,
                comparison,
            },
        });

    } catch (error) {
        console.error('Compare Universities Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to compare universities.',
        });
    }
};
 