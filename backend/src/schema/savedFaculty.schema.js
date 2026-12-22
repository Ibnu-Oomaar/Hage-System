import mongoose from 'mongoose';

const savedFacultySchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Student is required.'],
            index: true,
        },

        faculty: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Faculty',
            required: [true, 'Faculty is required.'],
            index: true,
        },
    },
    {
        timestamps: true,
    }
);

savedFacultySchema.index(
    { student: 1, faculty: 1 },
    { unique: true }
);

const SavedFaculty = mongoose.model(
    'SavedFaculty',
    savedFacultySchema
);

export default SavedFaculty;