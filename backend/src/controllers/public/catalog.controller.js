import mongoose from 'mongoose'
import CareerAdvisor from '../../schema/careerAdvisor.schema.js'
import Department from '../../schema/department.schema.js'
import Faculty from '../../schema/faculty.schema.js'
import University from '../../schema/university.schema.js'

const UNIVERSITY_FIELDS = 'name slug logo coverImage description location website email phone establishedYear ranking'

function pagination(query) {
    const parse = (value, fallback) => {
        if (value === undefined) return fallback
        if (typeof value !== 'string' || !/^\d+$/.test(value)) return null
        const parsed = Number(value)
        return Number.isSafeInteger(parsed) ? parsed : null
    }

    const page = parse(query.page, 1)
    const limit = parse(query.limit, 10)
    if (page === null || limit === null || page < 1 || limit < 1 || limit > 100) return null
    const skip = (page - 1) * limit
    if (!Number.isSafeInteger(skip)) return null
    return { page, limit, skip }
}

function searchFilter(search, fields) {
    if (search === undefined || search === '') return {}
    if (typeof search !== 'string' || search.length > 100) return null
    const term = search.trim()
    if (!term) return {}
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return {
        $or: fields.map((field) => ({ [field]: { $regex: escaped, $options: 'i' } })),
    }
}

function invalidQuery(res) {
    return res.status(400).json({
        isSuccess: false,
        message: 'Invalid catalog query parameters.',
    })
}

function pageInfo(page, limit, total) {
    return {
        currentPage: page,
        perPage: limit,
        totalPages: Math.ceil(total / limit),
        total,
    }
}

function invalidId(res, label) {
    return res.status(400).json({
        isSuccess: false,
        message: `Invalid ${label} ID.`,
    })
}

export async function listUniversities(req, res) {
    try {
        const page = pagination(req.query)
        const search = searchFilter(req.query.search, ['name', 'slug', 'location.city'])
        if (!page || !search) return invalidQuery(res)

        const filter = { status: 'ACTIVE', ...search }
        const [universities, total] = await Promise.all([
            University.find(filter)
                .select(UNIVERSITY_FIELDS)
                .sort({ name: 1 })
                .skip(page.skip)
                .limit(page.limit)
                .lean(),
            University.countDocuments(filter),
        ])

        return res.status(200).json({
            isSuccess: true,
            message: 'Universities retrieved successfully.',
            data: {
                universities,
                pagination: { ...pageInfo(page.page, page.limit, total), totalUniversities: total },
            },
        })
    } catch (error) {
        console.error('Get Public Universities Error:', error)
        return res.status(500).json({ isSuccess: false, message: 'Could not retrieve universities.' })
    }
}

export async function getUniversity(req, res) {
    try {
        const { universityId } = req.params
        if (!mongoose.Types.ObjectId.isValid(universityId)) return invalidId(res, 'university')

        const university = await University.findOne({ _id: universityId, status: 'ACTIVE' })
            .select(UNIVERSITY_FIELDS)
            .lean()
        if (!university) {
            return res.status(404).json({ isSuccess: false, message: 'University not found.' })
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'University retrieved successfully.',
            data: { university },
        })
    } catch (error) {
        console.error('Get Public University Error:', error)
        return res.status(500).json({ isSuccess: false, message: 'Could not retrieve the university.' })
    }
}

export async function listDepartments(req, res) {
    try {
        const page = pagination(req.query)
        const search = searchFilter(req.query.search, ['name', 'slug', 'description'])
        if (!page || !search) return invalidQuery(res)
        if (req.query.university !== undefined && !mongoose.Types.ObjectId.isValid(req.query.university)) {
            return invalidQuery(res)
        }

        const activeUniversities = await University.find({ status: 'ACTIVE' }).distinct('_id')
        const filter = {
            status: 'ACTIVE',
            ...search,
            university: { $in: activeUniversities },
        }
        if (req.query.university !== undefined) {
            filter.university = activeUniversities.some((id) => String(id) === req.query.university)
                ? req.query.university
                : { $in: [] }
        }

        const [departments, total] = await Promise.all([
            Department.find(filter)
                .select('name slug description university image')
                .populate('university', 'name slug logo')
                .sort({ name: 1 })
                .skip(page.skip)
                .limit(page.limit)
                .lean(),
            Department.countDocuments(filter),
        ])

        return res.status(200).json({
            isSuccess: true,
            message: 'Departments retrieved successfully.',
            data: {
                departments,
                pagination: { ...pageInfo(page.page, page.limit, total), totalDepartments: total },
            },
        })
    } catch (error) {
        console.error('Get Public Departments Error:', error)
        return res.status(500).json({ isSuccess: false, message: 'Could not retrieve departments.' })
    }
}

export async function getDepartment(req, res) {
    try {
        const { departmentId } = req.params
        if (!mongoose.Types.ObjectId.isValid(departmentId)) return invalidId(res, 'department')

        const department = await Department.findOne({ _id: departmentId, status: 'ACTIVE' })
            .select('name slug description university image')
            .populate({
                path: 'university',
                match: { status: 'ACTIVE' },
                select: UNIVERSITY_FIELDS,
            })
            .lean()
        if (!department || !department.university) {
            return res.status(404).json({ isSuccess: false, message: 'Department not found.' })
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Department retrieved successfully.',
            data: department,
        })
    } catch (error) {
        console.error('Get Public Department Error:', error)
        return res.status(500).json({ isSuccess: false, message: 'Could not retrieve the department.' })
    }
}

async function activeDepartmentIds() {
    const departments = await Department.find({ status: 'ACTIVE' })
        .populate({ path: 'university', match: { status: 'ACTIVE' }, select: '_id' })
        .select('_id university')
        .lean()
    return departments.filter((department) => department.university).map((department) => department._id)
}

export async function listFaculties(req, res) {
    try {
        const page = pagination(req.query)
        const search = searchFilter(req.query.search, ['name', 'description'])
        if (!page || !search) return invalidQuery(res)
        if (req.query.department !== undefined && !mongoose.Types.ObjectId.isValid(req.query.department)) {
            return invalidQuery(res)
        }

        const activeDepartments = await activeDepartmentIds()
        const filter = {
            status: 'ACTIVE',
            ...search,
            department: { $in: activeDepartments },
        }
        if (req.query.department !== undefined) {
            filter.department = activeDepartments.some((id) => String(id) === req.query.department)
                ? req.query.department
                : { $in: [] }
        }

        const [faculties, total] = await Promise.all([
            Faculty.find(filter)
                .select('name slug description department image')
                .populate({
                    path: 'department',
                    select: 'name slug university',
                    populate: { path: 'university', select: 'name location' },
                })
                .sort({ name: 1 })
                .skip(page.skip)
                .limit(page.limit)
                .lean(),
            Faculty.countDocuments(filter),
        ])

        return res.status(200).json({
            isSuccess: true,
            message: 'Faculties retrieved successfully.',
            data: {
                faculties,
                pagination: { ...pageInfo(page.page, page.limit, total), totalFaculties: total },
            },
        })
    } catch (error) {
        console.error('Get Public Faculties Error:', error)
        return res.status(500).json({ isSuccess: false, message: 'Could not retrieve faculties.' })
    }
}

export async function getFaculty(req, res) {
    try {
        const { facultyId } = req.params
        if (!mongoose.Types.ObjectId.isValid(facultyId)) return invalidId(res, 'faculty')

        const faculty = await Faculty.findOne({ _id: facultyId, status: 'ACTIVE' })
            .select('name slug description department image')
            .populate({
                path: 'department',
                match: { status: 'ACTIVE' },
                select: 'name slug description university',
                populate: {
                    path: 'university',
                    match: { status: 'ACTIVE' },
                    select: 'name location website ranking',
                },
            })
            .lean()
        if (!faculty || !faculty.department || !faculty.department.university) {
            return res.status(404).json({ isSuccess: false, message: 'Faculty not found.' })
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Faculty retrieved successfully.',
            data: { faculty },
        })
    } catch (error) {
        console.error('Get Public Faculty Error:', error)
        return res.status(500).json({ isSuccess: false, message: 'Could not retrieve the faculty.' })
    }
}

export async function listCareerAdvisors(req, res) {
    try {
        const page = pagination(req.query)
        const specialization = req.query.specialization
        if (
            !page
            || (specialization !== undefined && typeof specialization !== 'string')
            || (typeof specialization === 'string' && specialization.length > 100)
        ) {
            return invalidQuery(res)
        }

        const filter = { status: 'ACTIVE' }
        if (specialization?.trim()) {
            filter.specialization = { $in: [specialization.trim()] }
        }

        const [advisors, total] = await Promise.all([
            CareerAdvisor.find(filter)
                .select('fullName email phone profileImage specialization qualifications experienceYears bio languages')
                .sort({ fullName: 1 })
                .skip(page.skip)
                .limit(page.limit)
                .lean(),
            CareerAdvisor.countDocuments(filter),
        ])

        return res.status(200).json({
            isSuccess: true,
            message: 'Career advisors retrieved successfully.',
            results: advisors.length,
            pagination: {
                total,
                page: page.page,
                limit: page.limit,
                totalPages: Math.ceil(total / page.limit),
            },
            data: { advisors },
        })
    } catch (error) {
        console.error('Get Public Career Advisors Error:', error)
        return res.status(500).json({ isSuccess: false, message: 'Could not retrieve career advisors.' })
    }
}
