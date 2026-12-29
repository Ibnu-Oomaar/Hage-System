import User from '../../schema/user.schema.js'
import University from '../../schema/university.schema.js'
import Department from '../../schema/department.schema.js'
import Faculty from '../../schema/faculty.schema.js'
import CareerPath from '../../schema/careerPath.schema.js'
import AssessmentQuestion from '../../schema/assessmentQuestion.schema.js'
import CareerAdvisor from '../../schema/careerAdvisor.schema.js'

const DEFAULT_RECENT_LIMIT = 100

function validDate(value, fallback) {
    const date = value ? new Date(value) : fallback;
    return Number.isNaN(date.getTime()) ? fallback : date;
}

function validTimeZone(value) {
    try {
        if (value) new Intl.DateTimeFormat('en', { timeZone: value }).format();
        return value || 'UTC';
    } catch {
        return 'UTC';
    }
}

async function summarize(model, { filter = {}, projection, since, monthStart, timeZone, includeMonthly = false }) {
    const facets = {
        counts: [
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    active: { $sum: { $cond: [{ $eq: ['$status', 'ACTIVE'] }, 1, 0] } },
                    newThisMonth: { $sum: { $cond: [{ $gte: ['$createdAt', monthStart] }, 1, 0] } },
                },
            },
        ],
        items: [
            { $sort: { createdAt: -1 } },
            { $limit: DEFAULT_RECENT_LIMIT },
            { $project: projection },
        ],
    };

    if (includeMonthly) {
        facets.monthly = [
            { $match: { createdAt: { $gte: since } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: timeZone } },
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
            { $project: { _id: 0, month: '$_id', count: 1 } },
        ];
    }

    const [result = {}] = await model.aggregate([
        { $match: filter },
        { $facet: facets },
    ]);
    const counts = result.counts?.[0] || { total: 0, active: 0, newThisMonth: 0 };

    return {
        total: counts.total,
        active: counts.active,
        newThisMonth: counts.newThisMonth,
        items: result.items || [],
        ...(includeMonthly ? { monthly: result.monthly || [] } : {}),
    };
}

export async function getAdminDashboard(req, res) {
    try {
        const now = new Date();
        const monthStart = validDate(req.query.monthStart, new Date(now.getFullYear(), now.getMonth(), 1));
        const since = validDate(req.query.since, new Date(now.getFullYear(), now.getMonth() - 11, 1));
        const timeZone = validTimeZone(req.query.timeZone);

        const results = await Promise.allSettled([
            summarize(User, {
                filter: { role: 'USER' },
                projection: { _id: 1, firstName: 1, lastName: 1, email: 1, status: 1, isEmailVerified: 1, createdAt: 1 },
                since,
                monthStart,
                timeZone,
                includeMonthly: true,
            }),
            summarize(University, {
                projection: { _id: 1, name: 1, city: '$location.city', status: 1, createdAt: 1 },
                since,
                monthStart,
                timeZone,
            }),
            summarize(Department, {
                projection: { _id: 1, name: 1, status: 1, createdAt: 1 },
                since,
                monthStart,
                timeZone,
            }),
            summarize(Faculty, {
                projection: { _id: 1, name: 1, status: 1, createdAt: 1 },
                since,
                monthStart,
                timeZone,
                includeMonthly: true,
            }),
            summarize(CareerPath, {
                projection: { _id: 1, name: '$title', status: 1, createdAt: 1 },
                since,
                monthStart,
                timeZone,
            }),
            summarize(AssessmentQuestion, {
                projection: { _id: 1, name: '$question', status: 1, createdAt: 1 },
                since,
                monthStart,
                timeZone,
            }),
            summarize(CareerAdvisor, {
                projection: { _id: 1, name: '$fullName', status: 1, createdAt: 1 },
                since,
                monthStart,
                timeZone,
            }),
        ]);

        if (results.every((result) => result.status === 'rejected')) {
            throw results[0].reason;
        }
        const [students, universities, departments, faculties, careerPaths, questions, advisors] = results.map(
            (result) => (result.status === 'fulfilled' ? result.value : null)
        );
        return res.status(200).json({
            isSuccess: true,
            message: 'Dashboard summary retrieved successfully.',
            data: { students, universities, departments, faculties, careerPaths, questions, advisors },
        });
    } catch (error) {
        console.error('Get Admin Dashboard Error:', error);
        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while loading the dashboard.',
        });
    }
}
