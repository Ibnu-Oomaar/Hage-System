import mongoose from 'mongoose';
import ExcelJS from 'exceljs';
import { Readable } from 'node:stream';

import Report from '../../schema/report.schema.js';

const GRIDFS_BUCKET_NAME = 'hageReports';
const MAX_RECORDS_PER_COLLECTION = 10000;

const SENSITIVE_FIELD_PATTERN =
    /password|token|secret|api.?key|credential|cookie|otp|verification.?code|reset.?code|salt|google.?id|hash/i;

const EXCLUDED_COLLECTIONS = [
    'reports',
    'system.indexes',
    'system.profile',
    'sessions'
];

// ==========================================
// HELPERS
// ==========================================

const getGridFSBucket = () => {
    const db = mongoose.connection.db;

    if (!db) {
        throw new Error('MongoDB connection is not available.');
    }

    return new mongoose.mongo.GridFSBucket(db, {
        bucketName: GRIDFS_BUCKET_NAME
    });
};

const getAdminId = (req) => {
    return req.user?._id || req.user?.id || null;
};

const getCollectionNames = async () => {
    const collections = await mongoose.connection.db
        .listCollections({}, { nameOnly: true })
        .toArray();

    return collections
        .map((collection) => collection.name)
        .filter((name) => {
            const normalizedName = name.toLowerCase();

            if (EXCLUDED_COLLECTIONS.includes(normalizedName)) {
                return false;
            }

            if (
                normalizedName.startsWith(`${GRIDFS_BUCKET_NAME.toLowerCase()}.`)
            ) {
                return false;
            }

            return !normalizedName.endsWith('.chunks') &&
                !normalizedName.endsWith('.files');
        });
};

const sanitizeObject = (value) => {
    if (value === null || value === undefined) {
        return value;
    }

    if (value instanceof Date) {
        return value;
    }

    if (value instanceof mongoose.Types.ObjectId) {
        return value.toString();
    }

    if (Array.isArray(value)) {
        return value.map(sanitizeObject);
    }

    if (typeof value === 'object') {
        const sanitized = {};

        for (const [key, item] of Object.entries(value)) {
            if (SENSITIVE_FIELD_PATTERN.test(key)) {
                continue;
            }

            sanitized[key] = sanitizeObject(item);
        }

        return sanitized;
    }

    return value;
};

const formatCellValue = (value) => {
    if (value === null || value === undefined) {
        return '';
    }

    if (value instanceof Date) {
        return value;
    }

    if (typeof value === 'object') {
        return JSON.stringify(value);
    }

    return value;
};

const applyReportFilters = (query, filters = {}) => {
    const {
        startDate,
        endDate,
        status,
        university,
        department,
        faculty
    } = filters;

    const dateFilter = {};

    if (startDate) {
        dateFilter.$gte = new Date(startDate);
    }

    if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.$lte = end;
    }

    if (Object.keys(dateFilter).length > 0) {
        query.createdAt = dateFilter;
    }

    if (status) {
        query.status = status;
    }

    if (university) {
        query.university = new mongoose.Types.ObjectId(university);
    }

    if (department) {
        query.department = new mongoose.Types.ObjectId(department);
    }

    if (faculty) {
        query.faculty = new mongoose.Types.ObjectId(faculty);
    }

    return query;
};

const createWorkbook = () => {
    const workbook = new ExcelJS.Workbook();

    workbook.creator = 'HAGE Administration';
    workbook.subject = 'HAGE System Report';
    workbook.title = 'HAGE System Report';
    workbook.created = new Date();

    return workbook;
};

const styleWorksheet = (worksheet) => {
    worksheet.views = [{ state: 'frozen', ySplit: 1 }];
    worksheet.autoFilter = {
        from: 'A1',
        to: worksheet.lastColumn?.letter
            ? `${worksheet.lastColumn.letter}1`
            : 'A1'
    };

    worksheet.getRow(1).height = 25;

    worksheet.getRow(1).eachCell((cell) => {
        cell.font = {
            bold: true,
            color: { argb: 'FFFFFFFF' },
            size: 11
        };

        cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF635BDB' }
        };

        cell.alignment = {
            vertical: 'middle',
            horizontal: 'left'
        };
    });

    worksheet.columns.forEach((column) => {
        column.width = 22;
    });

    worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1 && rowNumber % 2 === 0) {
            row.eachCell((cell) => {
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFF7F8FC' }
                };
            });
        }
    });
};

const addCollectionWorksheet = async (
    workbook,
    collectionName,
    filters = {}
) => {
    const collection = mongoose.connection.db.collection(collectionName);

    const query = applyReportFilters({}, filters);

    const records = await collection
        .find(query)
        .limit(MAX_RECORDS_PER_COLLECTION)
        .toArray();

    const worksheet = workbook.addWorksheet(
        collectionName.substring(0, 31)
    );

    const sanitizedRecords = records.map(sanitizeObject);

    const allKeys = [
        ...new Set(
            sanitizedRecords.flatMap((record) => Object.keys(record))
        )
    ];

    if (allKeys.length === 0) {
        worksheet.addRow(['No records found']);
        return {
            moduleName: collectionName,
            recordCount: records.length
        };
    }

    worksheet.columns = allKeys.map((key) => ({
        header: key,
        key,
        width: 24
    }));

    for (const record of sanitizedRecords) {
        const row = {};

        for (const key of allKeys) {
            row[key] = formatCellValue(record[key]);
        }

        worksheet.addRow(row);
    }

    styleWorksheet(worksheet);

    return {
        moduleName: collectionName,
        recordCount: records.length
    };
};

const addSummaryWorksheet = (workbook, reportData) => {
    const worksheet = workbook.addWorksheet('Report Summary', {
        properties: { tabColor: { argb: 'FF20BFA9' } }
    });

    worksheet.columns = [
        { header: 'Field', key: 'field', width: 30 },
        { header: 'Value', key: 'value', width: 35 }
    ];

    worksheet.addRows([
        { field: 'Report Title', value: reportData.title },
        { field: 'Report Type', value: reportData.reportType },
        { field: 'Generated At', value: new Date() },
        { field: 'Total Records', value: reportData.recordCount },
        { field: 'Included Modules', value: reportData.includedModules.join(', ') }
    ]);

    worksheet.addRow([]);
    worksheet.addRow({
        field: 'Module',
        value: 'Records'
    });

    for (const module of reportData.moduleRecordCounts) {
        worksheet.addRow({
            field: module.moduleName,
            value: module.recordCount
        });
    }

    styleWorksheet(worksheet);

    return worksheet;
};

const saveWorkbookToGridFS = async (workbook, fileName) => {
    const buffer = await workbook.xlsx.writeBuffer();
    const bucket = getGridFSBucket();

    return new Promise((resolve, reject) => {
        const uploadStream = bucket.openUploadStream(fileName, {
            contentType:
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });

        uploadStream.on('finish', () => {
            resolve({
                fileId: uploadStream.id,
                fileSize: buffer.length
            });
        });

        uploadStream.on('error', reject);

        Readable.from(Buffer.from(buffer)).pipe(uploadStream);
    });
};

const generateReport = async ({
    req,
    title,
    description = '',
    reportType,
    collectionNames,
    filters = {}
}) => {
    let uploadedFileId = null;

    try {
        const adminId = getAdminId(req);

        if (!adminId) {
            throw new Error('Admin identity could not be identified.');
        }

        const availableCollections = await getCollectionNames();

        const selectedCollections = [
            ...new Set(collectionNames)
        ].filter((name) => availableCollections.includes(name));

        if (selectedCollections.length === 0) {
            throw new Error('No valid collections were selected.');
        }

        const workbook = createWorkbook();
        const moduleRecordCounts = [];

        for (const collectionName of selectedCollections) {
            const result = await addCollectionWorksheet(
                workbook,
                collectionName,
                filters
            );

            moduleRecordCounts.push(result);
        }

        const recordCount = moduleRecordCounts.reduce(
            (total, item) => total + item.recordCount,
            0
        );

        addSummaryWorksheet(workbook, {
            title,
            reportType,
            recordCount,
            includedModules: selectedCollections,
            moduleRecordCounts
        });

        const timestamp = new Date()
            .toISOString()
            .replace(/[:.]/g, '-');

        const fileName = `HAGE-${reportType}-${timestamp}.xlsx`;

        const uploadedFile = await saveWorkbookToGridFS(
            workbook,
            fileName
        );

        uploadedFileId = uploadedFile.fileId;

        const report = await Report.create({
            title,
            description,
            reportType,
            generatedBy: adminId,
            includedModules: selectedCollections,
            appliedFilters: filters,
            fileName,
            fileFormat: 'XLSX',
            mimeType:
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            fileSize: uploadedFile.fileSize,
            storageProvider: 'MONGODB_GRIDFS',
            storageFileId: uploadedFile.fileId,
            recordCount,
            moduleRecordCounts,
            generationStatus: 'COMPLETED',
            generatedAt: new Date()
        });

        return report;
    } catch (error) {
        if (uploadedFileId) {
            try {
                await getGridFSBucket().delete(uploadedFileId);
            } catch (cleanupError) {
                console.error(
                    'GridFS cleanup failed:',
                    cleanupError.message
                );
            }
        }

        throw error;
    }
};

// ==========================================
// 1. GET REPORT OVERVIEW
// ==========================================

export const getReportOverview = async (req, res) => {
    try {
        const collectionNames = await getCollectionNames();

        const collections = await Promise.all(
            collectionNames.map(async (name) => {
                const count = await mongoose.connection.db
                    .collection(name)
                    .countDocuments();

                return {
                    collectionName: name,
                    recordCount: count
                };
            })
        );

        const totalRecords = collections.reduce(
            (total, item) => total + item.recordCount,
            0
        );

        const totalReports = await Report.countDocuments();

        return res.status(200).json({
            isSuccess: true,
            message: 'Report overview retrieved successfully.',
            data: {
                totalCollections: collections.length,
                totalRecords,
                totalReports,
                collections
            }
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: error.message
        });
    }
};

// ==========================================
// 2. GENERATE FULL SYSTEM REPORT
// ==========================================

export const generateFullSystemReport = async (req, res) => {
    try {
        const collectionNames = await getCollectionNames();

        const report = await generateReport({
            req,
            title: req.body.title || 'HAGE Full System Report',
            description: req.body.description || '',
            reportType: 'FULL_SYSTEM',
            collectionNames,
            filters: {}
        });

        return res.status(201).json({
            isSuccess: true,
            message: 'Full system report generated successfully.',
            data: report
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: error.message
        });
    }
};

// ==========================================
// 3. GENERATE MODULE REPORT
// ==========================================

export const generateModuleReport = async (req, res) => {
    try {
        const { collectionName, title, description, filters } = req.body;

        if (!collectionName) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Collection name is required.'
            });
        }

        const report = await generateReport({
            req,
            title: title || `${collectionName} Report`,
            description,
            reportType: 'MODULE',
            collectionNames: [collectionName],
            filters: filters || {}
        });

        return res.status(201).json({
            isSuccess: true,
            message: 'Module report generated successfully.',
            data: report
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: error.message
        });
    }
};

// ==========================================
// 4. GENERATE CUSTOM REPORT
// ==========================================

export const generateCustomReport = async (req, res) => {
    try {
        const {
            title,
            description,
            collectionNames,
            filters
        } = req.body;

        if (!title || !Array.isArray(collectionNames) || collectionNames.length === 0) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Title and at least one collection are required.'
            });
        }

        const report = await generateReport({
            req,
            title,
            description,
            reportType: 'CUSTOM',
            collectionNames,
            filters: filters || {}
        });

        return res.status(201).json({
            isSuccess: true,
            message: 'Custom report generated successfully.',
            data: report
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: error.message
        });
    }
};

// ==========================================
// 5. GET ALL REPORTS
// ==========================================

export const getAllReports = async (req, res) => {
    try {
        const page = Math.max(Number(req.query.page) || 1, 1);
        const limit = Math.min(
            Math.max(Number(req.query.limit) || 10, 1),
            100
        );

        const skip = (page - 1) * limit;

        const filter = {};

        if (req.query.reportType) {
            filter.reportType = req.query.reportType;
        }

        if (req.query.generationStatus) {
            filter.generationStatus = req.query.generationStatus;
        }

        const [reports, total] = await Promise.all([
            Report.find(filter)
                .populate('generatedBy', 'firstName lastName email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),

            Report.countDocuments(filter)
        ]);

        return res.status(200).json({
            isSuccess: true,
            message: 'Reports retrieved successfully.',
            results: reports.length,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            },
            data: { reports }
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: error.message
        });
    }
};

// ==========================================
// 6. GET REPORT BY ID
// ==========================================

export const getReportById = async (req, res) => {
    try {
        const report = await Report.findById(req.params.reportId)
            .populate('generatedBy', 'firstName lastName email');

        if (!report) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Report not found.'
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Report retrieved successfully.',
            data: { report }
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: error.message
        });
    }
};

// ==========================================
// 7. DOWNLOAD REPORT
// ==========================================

export const downloadReport = async (req, res) => {
    try {
        const report = await Report.findById(req.params.reportId);

        if (!report) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Report not found.'
            });
        }

        if (!report.storageFileId) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Report file is not available.'
            });
        }

        const bucket = getGridFSBucket();

        const fileId = new mongoose.Types.ObjectId(
            report.storageFileId
        );

        const downloadStream = bucket.openDownloadStream(fileId);

        res.setHeader(
            'Content-Type',
            report.mimeType
        );

        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${report.fileName}"`
        );

        downloadStream.on('error', (error) => {
            if (!res.headersSent) {
                res.status(404).json({
                    isSuccess: false,
                    message: 'Unable to download report file.',
                    error: error.message
                });
            } else {
                res.destroy(error);
            }
        });

        downloadStream.pipe(res);
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: error.message
        });
    }
};

// ==========================================
// 8. DELETE REPORT
// ==========================================

export const deleteReport = async (req, res) => {
    try {
        const report = await Report.findById(req.params.reportId);

        if (!report) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Report not found.'
            });
        }

        if (report.storageFileId) {
            try {
                await getGridFSBucket().delete(
                    new mongoose.Types.ObjectId(report.storageFileId)
                );
            } catch (error) {
                if (error.code !== 'ENOENT') {
                    throw error;
                }
            }
        }

        await Report.findByIdAndDelete(report._id);

        return res.status(200).json({
            isSuccess: true,
            message: 'Report and its archived file deleted successfully.'
        });
    } catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: error.message
        });
    }
};